/* GLSL for the film engine. Coordinates run top-left → bottom-right everywhere. */

const head = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;

export const vertexShader = `${head}
out vec2 v;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v = p;
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

const noise = `
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

/** Pass 1: lens geometry, multi-frame layouts, double exposure, exposure and white balance. */
export const sceneShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_src, u_ovl, u_s0, u_s1, u_s2, u_s3;
uniform vec4 u_map, u_ovlMap;
uniform float u_lod, u_ovlLod, u_ovlOn;
uniform int u_count;
uniform vec4 u_cells[4];
uniform vec4 u_cellMap[4];
uniform float u_cellLod[4];
uniform int u_kind[4];
uniform int u_lens, u_effect;
uniform float u_aspect, u_warp, u_fringe, u_time, u_amount;
uniform float u_gain;
uniform vec3 u_wb;
${noise}

vec3 shot(int i, vec2 t) {
  vec2 q = u_cellMap[i].xy + t * u_cellMap[i].zw;
  float l = u_cellLod[i];
  if (u_kind[i] == 2) return textureLod(u_src, q, l).rgb;
  if (i == 0) return textureLod(u_s0, q, l).rgb;
  if (i == 1) return textureLod(u_s1, q, l).rgb;
  if (i == 2) return textureLod(u_s2, q, l).rgb;
  return textureLod(u_s3, q, l).rgb;
}

vec3 pick(vec2 q) {
  if (u_count == 0) return textureLod(u_src, u_map.xy + clamp(q, 0., 1.) * u_map.zw, u_lod).rgb;
  for (int i = 0; i < 4; i++) {
    if (i >= u_count) break;
    vec2 t = (q - u_cells[i].xy) / u_cells[i].zw;
    if (t.x >= 0. && t.y >= 0. && t.x <= 1. && t.y <= 1.) return u_kind[i] == 0 ? vec3(.075, .07, .062) : shot(i, t);
  }
  return vec3(.045);
}

vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }

void main() {
  vec2 q = v;
  if (u_effect == 8) q = (floor(q * vec2(160., 144.)) + .5) / vec2(160., 144.);
  vec2 d = q * 2. - 1.;
  float mask = 1.;

  if (u_lens == 1) {
    vec2 k = vec2(u_aspect, 1.);
    float r = length(d * k) / length(k);
    d *= tan(r * 1.16) / tan(1.16) / max(r, 1e-4);
  } else if (u_lens == 2) {
    vec2 k = vec2(u_aspect, 1.) / min(u_aspect, 1.);
    float r = length(d * k);
    mask = 1. - smoothstep(.955, .972, r);
    r = min(r, 1.);
    d *= tan(r * 1.24) / tan(1.24) / max(r, 1e-4);
  } else if (u_lens == 4) {
    vec2 k = vec2(u_aspect, 1.);
    vec2 p = d * k;
    float slice = 1.0471976;
    float a = abs(mod(atan(p.y, p.x) + .26, slice) - slice * .5);
    p = length(p) * vec2(cos(a), sin(a)) * .9 / k + .12;
    d = 1. - 2. * abs(1. - mod(p * .5 + .5, 2.));
  } else if (u_warp != 0.) {
    d *= (1. + u_warp * dot(d, d) * .5) / (1. + max(0., u_warp));
  }
  q = d * .5 + .5;

  if (u_effect == 1) {
    q.x += sin(q.y * 43. + u_time * .014) * .0022 * u_amount;
    float band = smoothstep(.965, .985, q.y);
    q.x += band * (hash(vec2(floor(q.y * 260.), floor(u_time / 40.))) - .35) * .16 * u_amount;
    float tear = step(.985, hash(vec2(floor(q.y * 90.), floor(u_time / 90.))));
    q.x += tear * .008 * u_amount;
  }

  vec3 c;
  if (u_lens == 3) {
    float r = length(d);
    float side = smoothstep(.28, .85, r);
    vec2 off = vec2(.055, .012);
    vec3 a = pick(q);
    vec3 b = vec3(pick(q - off * 1.25).r, pick(q - off).g, pick(q - off * .8).b);
    vec3 e = vec3(pick(q + off * .8).r, pick(q + off).g, pick(q + off * 1.25).b);
    c = mix(a, a * .42 + b * .36 + e * .36, side);
  } else if (u_fringe > 0. || u_effect == 1) {
    vec2 off = d * dot(d, d) * u_fringe * .0042;
    if (u_effect == 1) off.x += .0045 * u_amount;
    c = vec3(pick(q - off).r, pick(q).g, pick(q + off).b);
  } else c = pick(q);

  if (u_ovlOn > 0.) {
    vec3 layer = textureLod(u_ovl, u_ovlMap.xy + v * u_ovlMap.zw, u_ovlLod).rgb;
    c = 1. - (1. - c) * (1. - layer * .6);
  }
  if (u_gain != 1. || u_wb != vec3(1.)) {
    vec3 l = toLinear(c) * u_gain * u_wb;
    c = toSRGB(l / (1. + toLinear(c) * max(0., u_gain - 1.)));
  }
  o = vec4(clamp(c, 0., 1.) * mask, mask);
}`;

const mask = `
float bright(vec3 c) {
  return smoothstep(.68, .96, max(c.r, max(c.g, c.b)) * .5 + dot(c, vec3(.213, .715, .072)) * .5);
}`;

/** Pass 2: shrink the scene and keep a highlight mask in alpha. */
export const shrinkShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_tex;
uniform float u_lod, u_extract;
uniform vec2 u_dir;
${mask}
void main() {
  if (u_extract < .5) { o = textureLod(u_tex, v, u_lod); return; }
  // Threshold before averaging, so small lamps are not lost on the way down.
  vec4 sum = vec4(0.);
  for (int i = 0; i < 4; i++) {
    vec3 c = textureLod(u_tex, v + u_dir * vec2(float(i & 1) - .5, float(i >> 1) - .5), max(0., u_lod - 1.)).rgb;
    sum += vec4(c, bright(c));
  }
  o = sum * .25;
}`;

/** Isolated points of light only: big bright areas such as sky or walls grow no rays. */
export const sparkShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_tex, u_near;
uniform float u_lod;
${mask}
void main() {
  vec3 c = textureLod(u_tex, v, u_lod).rgb;
  float lonely = 1. - smoothstep(.14, .56, texture(u_near, v).a);
  o = vec4(mix(c, vec3(1.), .35) * smoothstep(.45, 1., bright(c)) * lonely, 1.);
}`;

/** One step of a Kawase light streak along u_dir. */
export const streakShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_tex;
uniform vec2 u_dir;
uniform float u_reach, u_decay, u_gain;
void main() {
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) {
    float at = float(i) * u_reach;
    sum += texture(u_tex, v - u_dir * at).rgb * pow(u_decay, at);
  }
  o = vec4(sum * u_gain, 1.);
}`;

export const blurShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_tex;
uniform vec2 u_dir;
void main() {
  o = texture(u_tex, v) * .1964825
    + (texture(u_tex, v + u_dir * 1.4117647) + texture(u_tex, v - u_dir * 1.4117647)) * .2969069
    + (texture(u_tex, v + u_dir * 3.2941176) + texture(u_tex, v - u_dir * 3.2941176)) * .0944704
    + (texture(u_tex, v + u_dir * 5.1764706) + texture(u_tex, v - u_dir * 5.1764706)) * .0103814;
}`;

/** Pass 3: everything chemical — colour, halation, grain, leaks, dust, tape — plus the border layer. */
export const printShader = `${head}
in vec2 v;
out vec4 o;
uniform sampler2D u_tex, u_near, u_wide, u_deco, u_dust, u_rays;
uniform vec4 u_area;
uniform vec2 u_res, u_texel, u_seed, u_grainSeed, u_dustSeed;
uniform float u_decoOn, u_unit, u_time, u_grainPx;
uniform int u_lens, u_effect;

uniform float u_sharpen, u_aperture, u_trail, u_glow, u_halation, u_flash, u_fade;
uniform float u_grain, u_mono, u_vignette, u_dustOn, u_scratches, u_amount;
uniform float u_leak, u_ochre;
uniform int u_leakKind;
uniform vec2 u_leakFlip;
uniform vec3 u_gel, u_gelAlt;
uniform float u_gelOn;
uniform vec2 u_tone[8];

uniform vec4 u_a[2];
uniform vec4 u_b[2];
uniform mat3 u_mix[2];
uniform vec3 u_shadows[2], u_highlights[2], u_greens[2], u_blues[2];
${noise}

${mask}
const vec3 W = vec3(.213, .715, .072);

float curve(float l) {
  for (int i = 1; i < 8; i++) {
    if (l <= u_tone[i].x) return mix(u_tone[i - 1].y, u_tone[i].y, (l - u_tone[i - 1].x) / (u_tone[i].x - u_tone[i - 1].x)) - l;
  }
  return u_tone[7].y - 255.;
}

/* a = amount, saturation, contrast, lift · b = warmth, tint, roll */
vec3 develop(vec3 c, int i, bool primary) {
  float amt = u_a[i].x;
  if (amt <= 0.) return c;
  c = mix(c, u_mix[i] * c, amt);
  float green = max(0., c.g - max(c.r, c.b)) / 255.;
  float blue = max(0., c.b - max(c.r, c.g)) / 255.;
  c += amt * 2.6 * (green * u_greens[i] + blue * u_blues[i]);

  float luma = dot(c, W);
  float s = 1. + (u_a[i].y - 1.) * amt;
  float k = 1. + (u_a[i].z - 1.) * amt;
  float grade = 0., bias = 0.;
  if (primary && u_effect == 10) {
    float reds = max(0., c.r - max(c.g, c.b)) / 255.;
    float yellows = max(0., min(c.r, c.g) - c.b) / 255.;
    s += amt * (.56 * reds + .52 * blue - .16 * yellows - .1 * max(0., luma - 185.) / 70.);
    grade = amt * (curve(clamp(luma, 0., 255.)) - 5. * reds - 15. * blue + 16. * yellows);
  } else if (primary && u_effect == 11) {
    s -= amt * .1 * max(0., (luma - 150.) / 105.);
    grade = amt * curve(clamp(luma, 0., 255.));
    bias = amt * 5. * (1. - abs(luma / 128. - 1.));
  }
  c = (luma + grade + (c - luma) * s - 128.) * k + 128. + u_a[i].w * amt;
  float w = u_b[i].x * amt, t = u_b[i].y * amt;
  c += vec3(w + t * .55, bias - t, -w + t * .32);

  float l = clamp(dot(c, W), 0., 255.);
  c += amt * ((1. - smoothstep(0., 150., l)) * u_shadows[i] + smoothstep(95., 255., l) * u_highlights[i]);
  // Film shoulder: highlights ease towards paper white instead of clipping.
  float roll = u_b[i].z * amt;
  if (roll > 0.) {
    vec3 x = max(vec3(0.), c - 176.) / 79.;
    vec3 soft = 176. + 79. * (x / (1. + x * .42 * roll)) * (1. + .16 * roll);
    c = mix(c, min(soft, vec3(251.)), step(176., c));
  }
  return c;
}

vec3 screenOn(vec3 c, vec3 l) { return 255. - (255. - c) * (1. - clamp(l, 0., 1.)); }

vec3 leakLight(vec2 uv) {
  uv = mix(uv, 1. - uv, u_leakFlip);
  vec2 s = u_seed * .013;
  if (u_leakKind == 1) {
    vec2 dir = vec2(.64, -.81);
    float t = dot(uv - vec2(0., 1.), dir) / dot(dir, dir);
    float a = t < .37 ? mix(1., .48, clamp(t / .37, 0., 1.)) : .48 * (1. - clamp((t - .37) / .63, 0., 1.));
    return mix(vec3(1., .28, .055), vec3(1., .54, .2), clamp(t / .37, 0., 1.)) * a;
  }
  if (u_leakKind == 2) {
    float x = 1. - uv.x + .16 * (vnoise(vec2(uv.y * 2.4 + s.x, s.y)) - .5);
    float a = exp(-x * x * 26.);
    float b = exp(-pow(uv.x - .2 - .1 * vnoise(vec2(uv.y * 1.7, s.x)), 2.) * 90.) * .28;
    return vec3(1., .1, .05) * (a + b) + vec3(1., .55, .25) * a * a * .8;
  }
  if (u_leakKind == 3) {
    float t = uv.x * .85 + uv.y * .5 + .12 * vnoise(uv * 1.6 + s) - .82;
    float a = exp(-t * t * 34.) * (.55 + .45 * vnoise(uv * 1.3 + s.yx));
    vec3 hue = .5 + .5 * cos(6.2831 * (t * 1.9 + vec3(.02, .36, .68)));
    return hue * a * 1.05;
  }
  float x = uv.x + .13 * (vnoise(vec2(uv.y * 2.1 + s.x, s.y)) - .5);
  float a = 1. - smoothstep(0., .46, x);
  return vec3(1., .16, .04) * a + vec3(.2, .7, .3) * pow(a, 3.) + vec3(0., .2, .6) * pow(a, 8.);
}

void main() {
  vec2 cv = vec2(v.x, 1. - v.y);
  vec4 deco = u_decoOn > .5 ? texture(u_deco, cv) : vec4(0.);
  vec2 uv = (cv - u_area.xy) / u_area.zw;
  if (deco.a > .998 || uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) { o = vec4(deco.rgb, 1.); return; }

  vec4 base = textureLod(u_tex, uv, 0.);
  vec3 c = base.rgb;
  vec2 d = uv * 2. - 1.;
  float edge = dot(d, d);
  vec2 px = u_texel * u_unit;

  if (u_effect == 8) {
    // 2-bit handheld camera: Bayer dither into four LCD greens.
    vec2 cell = floor(uv * vec2(160., 144.));
    float l = (dot(c, W) - .5) * 1.35 + .52;
    int bx = int(mod(cell.x, 4.)), by = int(mod(cell.y, 4.));
    int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    float level = floor(clamp(l * 3. + (float(m[by * 4 + bx]) + .5) / 16., 0., 3.));
    vec3 lcd = level < .5 ? vec3(15., 56., 15.) : level < 1.5 ? vec3(48., 98., 48.) : level < 2.5 ? vec3(139., 172., 15.) : vec3(185., 208., 72.);
    vec2 grid = abs(fract(uv * vec2(160., 144.)) - .5);
    lcd *= 1. - .1 * step(.44, max(grid.x, grid.y)) * step(480., u_res.y);
    lcd = mix(textureLod(u_tex, uv, 0.).rgb * 255., lcd, u_amount);
    o = vec4(lcd / 255. * (1. - deco.a) + deco.rgb, 1.);
    return;
  }

  if (u_trail > 0.) {
    vec3 sum = c;
    for (int i = 1; i <= 6; i++) {
      float x = float(i) * u_trail * .0011;
      sum += texture(u_tex, uv + vec2(x, x * .15)).rgb + texture(u_tex, uv - vec2(x, x * .15)).rgb;
    }
    c = sum / 13.;
  }
  if (u_effect == 1) {
    // Tape stores colour at a fraction of the brightness bandwidth.
    vec3 chroma = vec3(0.);
    for (int i = -2; i <= 3; i++) chroma += texture(u_tex, uv + vec2(float(i) * .0038, 0.)).rgb;
    chroma /= 6.;
    float soft = dot(c * .5 + (texture(u_tex, uv + vec2(.0014, 0.)).rgb + texture(u_tex, uv - vec2(.0014, 0.)).rgb) * .25, W);
    c = mix(c, vec3(soft) + (chroma - dot(chroma, W)) * 1.12, u_amount);
  }
  if (u_sharpen > 0.) {
    vec3 around = (texture(u_tex, uv + vec2(px.x, 0.)).rgb + texture(u_tex, uv - vec2(px.x, 0.)).rgb
      + texture(u_tex, uv + vec2(0., px.y)).rgb + texture(u_tex, uv - vec2(0., px.y)).rgb) * .25;
    c = clamp(c + clamp((base.rgb - around) * u_sharpen * 1.5, -.16, .16), 0., 1.);
  }
  if (u_aperture > 0. || u_lens == 8) {
    float m = u_lens == 8 ? smoothstep(.14, .5, abs(uv.y - .54)) : u_aperture * smoothstep(.12, 1.1, edge);
    c = mix(c, texture(u_near, uv).rgb, clamp(m, 0., 1.));
    if (u_lens == 8) { float l = dot(c, W); c = l + (c - l) * 1.18; }
  }
  c *= 255.;

  if (u_glow > 0. || u_halation > 0. || u_lens == 7) {
    vec4 near = texture(u_near, uv);
    vec4 wide = texture(u_wide, uv);
    if (u_glow > 0.) c = screenOn(c, (near.rgb * .5 + wide.rgb * .5) * (.32 + .6 * max(near.a, wide.a)) * u_glow);
    if (u_lens == 7) c = (c - 128.) * .95 + 131.;
    if (u_halation > 0.) {
      float core = bright(base.rgb);
      float ring = pow(near.a, .6) * (1. - core * .85) + wide.a * .35;
      c = screenOn(c, vec3(1., .2, .04) * ring * u_halation);
    }
  }
  if (u_lens == 5) c = screenOn(c, texture(u_rays, uv).rgb * 1.2);
  if (u_lens == 6) c = screenOn(c, dot(texture(u_rays, uv).rgb, vec3(.34)) * vec3(.5, 1.15, 2.6));
  if (u_flash > 0.) {
    float f = exp(-edge * 1.7);
    c = c * (1. + u_flash * (.42 * f - .5 * (1. - f))) + u_flash * f * 9.;
  }
  if (u_gelOn > 0.) {
    vec3 gel = mix(u_gel, u_gelAlt, smoothstep(-.35, .35, d.x));
    float f = .3 + .62 * exp(-edge * .8);
    c = mix(c, c * (gel * 1.28 + .1) + gel * 30., f);
  }
  if (u_effect == 9) {
    float foliage = max(0., c.g - c.b) * u_amount;
    c += foliage * mix(vec3(1.2, -.93, .66), vec3(.84, -.58, .04), u_ochre);
  }

  c = develop(c, 0, true);
  c = develop(c, 1, false);
  if (u_fade > 0.) c = c * (1. - u_fade * .26) + u_fade * vec3(43., 41., 44.);

  c *= 1. - max(0., edge - .12) * .5 * u_vignette;
  if (u_effect >= 3 && u_effect <= 6) {
    float beat = u_effect == 6 ? 9. * (vnoise(vec2(u_time * .012, 3.)) - .5) * 2. : sin(u_time * .082) * (u_effect == 4 ? 9. : 3.5);
    c += beat * u_amount;
  }

  float luma = dot(c, W);
  if (u_grain > 0.) {
    vec2 gp = cv * u_res / u_grainPx + u_grainSeed;
    float g = (vnoise(gp) - .5) * 1.9 + (hash(floor(gp * 1.7) + 7.) - .5) * .85;
    vec3 tex = vec3(g);
    if (u_mono < .5) tex = mix(tex, vec3(vnoise(gp + 31.7), vnoise(gp + 67.1), vnoise(gp + 113.9)) * 2.4 - 1.2, .38);
    c += tex * u_grain * clamp(1.3 - luma / 330., .3, 1.25);
  }
  if (u_effect == 1 || u_effect == 2 || u_effect == 7) {
    float lines = u_effect == 2 ? 288. : 240.;
    float scan = .5 + .5 * sin(uv.y * lines * 6.2831853);
    c -= scan * (u_effect == 2 ? 7. : 13.) * u_amount * smoothstep(420., 700., u_res.y * u_area.w);
    if (u_effect == 1) {
      float row = floor(uv.y * 240.);
      float drop = step(.994, hash(vec2(row, floor(u_time / 50.))));
      float dash = step(.72, vnoise(vec2(uv.x * 26. + u_time * .03, row)));
      c += drop * dash * 80. * u_amount;
      c += smoothstep(.965, .985, uv.y) * (hash(floor(cv * u_res / 2.) + u_grainSeed) - .3) * 90. * u_amount;
    }
  }

  if (u_leak > 0.) c = screenOn(c, leakLight(uv) * u_leak);
  if (u_dustOn > 0.) {
    vec2 aspect = vec2(u_area.z * u_res.x / (u_area.w * u_res.y), 1.);
    vec4 speck = textureLod(u_dust, uv * aspect * .82 / max(aspect.x, 1.) + u_dustSeed * .0171, max(0., log2(820. / max(u_res.x, u_res.y))));
    float shown = smoothstep(1. - u_dustOn, 1. - u_dustOn + .08, speck.r) * speck.a;
    c = mix(c, vec3(243., 238., 226.), shown * .9);
  }
  if (u_scratches > 0.) {
    float tick = floor(u_time / 85.);
    for (int i = 0; i < 3; i++) {
      float n = float(i) + u_seed.x;
      float x = hash(vec2(n, floor(tick / (3. + float(i) * 4.)))) + sin(uv.y * 5. + n) * .0016;
      float on = step(.38, hash(vec2(tick, n + 5.)));
      float line = smoothstep(.0014, 0., abs(uv.x - x)) * smoothstep(.25, .6, vnoise(vec2(n, uv.y * 7. + tick)));
      c += (i == 1 ? -70. : 95.) * line * on * u_scratches;
    }
  }

  c = clamp(c / 255., 0., 1.);
  if (u_lens == 2) c = mix(vec3(.04), c, base.a);
  o = vec4(c * (1. - deco.a) + deco.rgb, 1.);
}`;
