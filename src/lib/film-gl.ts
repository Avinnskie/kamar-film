import type { Drawable, Preset, RenderSettings } from "@/data/types";
import { decorKey, drawDecor, drawDustSheet } from "./film-decor";
import { cameraShake, composeLayout, coverMap, sourceSize } from "./film-layout";
import { filmParams, type LookParams } from "./film-params";
import { blurShader, printShader, sceneShader, shrinkShader, sparkShader, streakShader, vertexShader } from "./film-shaders";
import type { RenderOptions } from "./film";

interface Program { handle: WebGLProgram; uniforms: Map<string, WebGLUniformLocation | null> }
interface Target { texture: WebGLTexture; buffer: WebGLFramebuffer; width: number; height: number; mips: boolean; used: number }

const compactTone = [0, 0, 24, 13, 55, 39, 100, 85, 148, 142, 195, 195, 232, 230, 255, 247];
const rangefinderTone = [0, 3, 30, 26, 64, 62, 110, 111, 160, 164, 200, 201, 233, 227, 255, 244];

/** Units reserved per purpose so binding never has to be tracked. */
const UNIT = { source: 0, overlay: 1, shot: 2, scene: 6, near: 7, wide: 8, decor: 9, dust: 10, setup: 11, rays: 12, streak: 13 };

/**
 * WebGL2 film engine. A frame costs one texture upload and a handful of
 * full-screen passes, so the viewfinder keeps up with the sensor.
 */
export class FilmEngine {
  private gl: WebGL2RenderingContext;
  private programs!: Record<"scene" | "shrink" | "blur" | "spark" | "streak" | "print", Program>;
  private targets = new Map<string, Target>();
  private stills = new Map<Drawable, WebGLTexture>();
  private video: { texture: WebGLTexture; owner: Drawable | null; frame: number; mips: boolean } | null = null;
  private decor: { key: string; texture: WebGLTexture } | null = null;
  private dust: WebGLTexture | null = null;
  private tick = 0;
  private lost = false;

  static create(canvas: HTMLCanvasElement) {
    if (typeof WebGL2RenderingContext === "undefined") return null;
    const gl = canvas.getContext("webgl2", {
      alpha: false, antialias: false, depth: false, stencil: false,
      powerPreference: "high-performance", preserveDrawingBuffer: false,
    });
    if (!gl) return null;
    try {
      return new FilmEngine(canvas, gl);
    } catch (error) {
      console.warn("Mesin film GPU gagal dimulai, memakai Canvas 2D.", error);
      return null;
    }
  }

  private constructor(readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.setup();
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      this.targets.clear();
      this.stills.clear();
      this.video = this.decor = this.dust = null;
      try {
        this.setup();
        this.lost = false;
      } catch { /* stay on the last frame; the CPU path still serves stills */ }
    });
  }

  get ready() { return !this.lost; }

  private setup() {
    const { gl } = this;
    gl.bindVertexArray(gl.createVertexArray());
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.programs = {
      scene: this.compile(sceneShader), shrink: this.compile(shrinkShader),
      blur: this.compile(blurShader), spark: this.compile(sparkShader), streak: this.compile(streakShader), print: this.compile(printShader),
    };
  }

  private compile(fragment: string): Program {
    const { gl } = this;
    const handle = gl.createProgram();
    const parts = ([[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, code]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
      return shader;
    });
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const log = parts.map((shader) => gl.getShaderInfoLog(shader)).join("\n") + gl.getProgramInfoLog(handle);
      throw new Error(gl.isContextLost() ? "Konteks GPU hilang." : log);
    }
    parts.forEach((shader) => gl.deleteShader(shader));
    return { handle, uniforms: new Map() };
  }

  /* ---------- uniforms ---------- */
  private active!: Program;

  private use(name: keyof FilmEngine["programs"]) {
    this.active = this.programs[name];
    this.gl.useProgram(this.active.handle);
  }

  private at(name: string) {
    const { uniforms, handle } = this.active;
    if (!uniforms.has(name)) uniforms.set(name, this.gl.getUniformLocation(handle, name));
    return uniforms.get(name) ?? null;
  }

  private f(name: string, ...values: number[]) {
    const { gl } = this;
    const location = this.at(name);
    if (!location) return;
    if (values.length === 1) gl.uniform1f(location, values[0]);
    else if (values.length === 2) gl.uniform2f(location, values[0], values[1]);
    else if (values.length === 3) gl.uniform3f(location, values[0], values[1], values[2]);
    else gl.uniform4f(location, values[0], values[1], values[2], values[3]);
  }

  private i(name: string, value: number) {
    const location = this.at(name);
    if (location) this.gl.uniform1i(location, value);
  }

  /* ---------- textures ---------- */
  private bind(unit: number, texture: WebGLTexture | null) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  private sampling(min: number, wrap: number = this.gl.CLAMP_TO_EDGE) {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  }

  private upload(source: Drawable) {
    const { gl } = this;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  /** Binds a source and returns the mip level that matches the drawn size. */
  private bindSource(unit: number, source: Drawable, frame: number, texelsPerPixel: number) {
    const { gl } = this;
    const lod = Math.max(0, Math.log2(Math.max(1, texelsPerPixel)));
    if (source instanceof HTMLVideoElement) {
      const fresh = !this.video;
      this.video ??= { texture: gl.createTexture(), owner: null, frame: -1, mips: false };
      const state = this.video;
      this.bind(unit, state.texture);
      if (fresh) this.sampling(gl.LINEAR);
      if (state.owner !== source || state.frame !== frame || frame < 0) {
        this.upload(source);
        state.owner = source;
        state.frame = frame;
        state.mips = false;
      }
      const wantsMips = lod > 1.2;
      if (wantsMips && !state.mips) {
        gl.generateMipmap(gl.TEXTURE_2D);
        state.mips = true;
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, wantsMips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      return wantsMips ? lod : 0;
    }
    let texture = this.stills.get(source);
    if (texture) this.bind(unit, texture);
    else {
      texture = gl.createTexture();
      this.bind(unit, texture);
      this.upload(source);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.sampling(gl.LINEAR_MIPMAP_LINEAR);
      this.stills.set(source, texture);
      // Stills are immutable snapshots; keep only the ones still in rotation.
      if (this.stills.size > 12) {
        const [oldest, stale] = this.stills.entries().next().value!;
        this.gl.deleteTexture(stale);
        this.stills.delete(oldest);
      }
    }
    return lod;
  }

  private target(name: string, width: number, height: number, mips = false) {
    const { gl } = this;
    const key = `${name}:${width}x${height}:${mips}`;
    let target = this.targets.get(key);
    if (!target) {
      const texture = gl.createTexture();
      const buffer = gl.createFramebuffer();
      this.bind(UNIT.setup, texture);
      gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(width, height))) + 1 : 1, gl.RGBA8, width, height);
      this.sampling(mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      target = { texture, buffer, width, height, mips, used: 0 };
      this.targets.set(key, target);
      if (this.targets.size > 18) {
        const [staleKey, stale] = [...this.targets].reduce((a, b) => (a[1].used <= b[1].used && a[0] !== key ? a : b));
        if (staleKey !== key) this.drop(staleKey, stale);
      }
    }
    target.used = ++this.tick;
    return target;
  }

  private drop(key: string, target: Target) {
    this.gl.deleteTexture(target.texture);
    this.gl.deleteFramebuffer(target.buffer);
    this.targets.delete(key);
  }

  private pass(target: Target | null, width: number, height: number) {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    gl.viewport(0, 0, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Frees full-size buffers after a high-resolution print. */
  trim(source?: Drawable) {
    if (this.lost) return;
    const texture = source && this.stills.get(source);
    if (source && texture) {
      this.gl.deleteTexture(texture);
      this.stills.delete(source);
    }
    for (const [key, target] of this.targets) if (target.width * target.height > 1_600_000) this.drop(key, target);
    if (this.canvas.width * this.canvas.height > 2_400_000) this.canvas.width = this.canvas.height = 2;
  }

  dispose() {
    if (!this.lost) for (const [key, target] of this.targets) this.drop(key, target);
    this.stills.clear();
  }

  private look(index: number, look: LookParams) {
    const { gl } = this;
    this.f(`u_a[${index}]`, look.amount, look.saturation, look.contrast, look.lift);
    this.f(`u_b[${index}]`, look.warmth, look.tint, look.roll, 0);
    const m = look.mix;
    gl.uniformMatrix3fv(this.at(`u_mix[${index}]`), false, [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
    this.f(`u_shadows[${index}]`, ...look.shadows);
    this.f(`u_highlights[${index}]`, ...look.highlights);
    this.f(`u_greens[${index}]`, ...look.greens);
    this.f(`u_blues[${index}]`, ...look.blues);
  }

  /** Star and anamorphic flares: every light point is smeared along each direction, then summed. */
  private streaks([w, h]: number[], area: { w: number; h: number }, directions: number[][], decay: number, steps: number) {
    const { gl } = this;
    const spark = this.target("spark", w, h);
    this.use("spark");
    this.i("u_tex", UNIT.scene);
    this.i("u_near", UNIT.near);
    this.f("u_lod", Math.max(0, Math.log2(Math.max(area.w, area.h) / 512)));
    this.pass(spark, w, h);
    const rays = this.target("rays", w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rays.buffer);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const swap = [this.target("streak0", w, h), this.target("streak1", w, h)];
    this.use("streak");
    this.i("u_tex", UNIT.streak);
    this.f("u_decay", decay);
    for (const [dx, dy] of directions) {
      this.f("u_dir", dx / w, dy / h);
      let input = spark;
      for (let step = 0; step < steps; step++) {
        const last = step === steps - 1;
        this.bind(UNIT.streak, input.texture);
        this.f("u_reach", 4 ** step);
        // Diagonal rays are fainter than the main cross.
        this.f("u_gain", last ? .6 * (dx && dy ? .5 : 1) : .62);
        const output = last ? rays : swap[step % 2];
        if (last) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
        }
        this.pass(output, w, h);
        input = output;
      }
      gl.disable(gl.BLEND);
    }
    this.bind(UNIT.rays, rays.texture);
  }

  /** Renders into the lower-left `width × height` of the engine's canvas. */
  draw(width: number, height: number, source: Drawable, preset: Preset, settings: RenderSettings, options: RenderOptions = {}) {
    const { gl } = this;
    if (this.lost || gl.isContextLost()) return false;
    const { time = 0, shots = [], overlay, mirror = false, date = new Date(), frame = -1 } = options;
    const layout = composeLayout(width, height, preset, settings);
    const { area, edge, cells } = layout;
    const film = filmParams(preset, settings);
    const { shift, zoom } = cameraShake(preset, settings, time);
    const ratio = area.w / area.h;
    const needsBlur = film.glow > 0 || film.halation > 0 || film.aperture > 0 || film.lens >= 5 && film.lens <= 8;
    const needsMips = needsBlur;

    /* 1. Scene */
    this.use("scene");
    const size = sourceSize(source);
    if (cells.length) {
      cells.forEach(([x, y, w, h], index) => {
        const shot = shots[index];
        const live = !shot && index === shots.length;
        const used = shot ?? source;
        const cellRatio = (w * area.w) / (h * area.h);
        const map = coverMap(used, cellRatio, { zoom: shot ? 1 : zoom, shift, mirror: shot ? false : mirror });
        const density = Math.abs(map[2]) * sourceSize(used).width / (w * area.w);
        const lod = shot ? this.bindSource(UNIT.shot + index, shot, 0, density)
          : live ? this.bindSource(UNIT.source, source, frame, density) : 0;
        this.f(`u_cells[${index}]`, x, y, w, h);
        this.f(`u_cellMap[${index}]`, ...map);
        this.f(`u_cellLod[${index}]`, lod);
        this.i(`u_kind[${index}]`, shot ? 1 : live ? 2 : 0);
      });
    } else {
      const map = coverMap(source, ratio, { zoom, shift, mirror });
      this.f("u_map", ...map);
      this.f("u_lod", this.bindSource(UNIT.source, source, frame, Math.abs(map[2]) * size.width / area.w));
    }
    this.i("u_count", cells.length);
    this.i("u_src", UNIT.source);
    this.i("u_ovl", UNIT.overlay);
    for (let index = 0; index < 4; index++) this.i(`u_s${index}`, UNIT.shot + index);
    this.f("u_ovlOn", overlay ? 1 : 0);
    if (overlay) {
      const map = coverMap(overlay, ratio);
      this.f("u_ovlMap", ...map);
      this.f("u_ovlLod", this.bindSource(UNIT.overlay, overlay, 0, map[2] * sourceSize(overlay).width / area.w));
    }
    this.i("u_lens", film.lens);
    this.i("u_effect", film.effect);
    this.f("u_aspect", ratio);
    this.f("u_warp", film.warp);
    this.f("u_fringe", film.fringe);
    this.f("u_time", time % 600_000);
    this.f("u_amount", film.base.amount);
    this.f("u_gain", 2 ** film.exposure);
    this.f("u_wb", 2 ** (film.warmth * .0105), 1, 2 ** (-film.warmth * .0125));
    const scene = this.target("scene", area.w, area.h, needsMips);
    this.pass(scene, area.w, area.h);
    this.bind(UNIT.scene, scene.texture);
    if (needsMips) gl.generateMipmap(gl.TEXTURE_2D);

    /* 2. Highlight pyramid. Fixed sizes, so blur looks the same at any resolution. */
    if (needsBlur) {
      const sized = (long: number) => ratio >= 1 ? [long, Math.max(2, Math.round(long / ratio))] : [Math.max(2, Math.round(long * ratio)), long];
      const blurInto = (name: string, unit: number, from: number, [w, h]: number[], lod: number, extract: boolean) => {
        const front = this.target(`${name}a`, w, h);
        const back = this.target(`${name}b`, w, h);
        this.use("shrink");
        this.i("u_tex", from);
        this.f("u_lod", lod);
        this.f("u_extract", extract ? 1 : 0);
        this.f("u_dir", 1 / w, 1 / h);
        this.pass(front, w, h);
        this.use("blur");
        this.i("u_tex", unit);
        for (const [input, output, dx, dy] of [[front, back, 1.15 / w, 0], [back, front, 0, 1.15 / h]] as const) {
          this.bind(unit, input.texture);
          this.f("u_dir", dx, dy);
          this.pass(output, w, h);
        }
        this.bind(unit, front.texture);
      };
      const near = sized(300);
      blurInto("near", UNIT.near, UNIT.scene, near, Math.max(0, Math.log2(Math.max(area.w, area.h) / 300)), true);
      blurInto("wide", UNIT.wide, UNIT.near, sized(84), 0, false);
      if (film.lens === 5) this.streaks(sized(512), area, [[1, 0], [-1, 0], [0, 1], [0, -1], [.6, .6], [-.6, -.6], [.6, -.6], [-.6, .6]], .93, 3);
      if (film.lens === 6) this.streaks(sized(512), area, [[1, 0], [-1, 0]], .984, 4);
    }

    /* 3. Border layer */
    const decorInput = { width, height, layout, preset, settings, date, filled: shots.length };
    const key = decorKey(decorInput);
    if (key && this.decor?.key !== key) {
      const texture = this.decor?.texture ?? gl.createTexture();
      this.bind(UNIT.decor, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.upload(drawDecor(decorInput));
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      this.sampling(gl.LINEAR);
      this.decor = { key, texture };
    }
    if (film.dust > 0 && !this.dust) {
      this.dust = gl.createTexture();
      this.bind(UNIT.dust, this.dust);
      this.upload(drawDustSheet());
      gl.generateMipmap(gl.TEXTURE_2D);
      this.sampling(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
    }

    /* 4. Print */
    const { canvas } = this;
    if (canvas.width < width || canvas.height < height) {
      canvas.width = Math.max(canvas.width, width);
      canvas.height = Math.max(canvas.height, height);
    }
    this.use("print");
    this.i("u_tex", UNIT.scene);
    this.i("u_near", UNIT.near);
    this.i("u_wide", UNIT.wide);
    this.i("u_deco", UNIT.decor);
    this.i("u_dust", UNIT.dust);
    this.i("u_rays", UNIT.rays);
    if (key) this.bind(UNIT.decor, this.decor!.texture);
    this.f("u_decoOn", key ? 1 : 0);
    this.f("u_area", area.x / width, area.y / height, area.w / width, area.h / height);
    this.f("u_res", width, height);
    this.f("u_texel", 1 / area.w, 1 / area.h);
    this.f("u_unit", Math.max(1, edge / 1000));
    this.f("u_time", time % 600_000);
    // Grain changes every frame; dust only between movie frames; leaks stay for the whole shot.
    const seedX = settings.seed * 37 % 811;
    const seedY = settings.seed * 53 % 673;
    const grainStep = Math.floor(time / 45) % 997;
    const dustStep = film.scratches > 0 ? Math.floor(time / 110) % 997 : 0;
    this.f("u_seed", seedX, seedY);
    this.f("u_grainSeed", (seedX + grainStep * 61) % 811, (seedY + grainStep * 89) % 673);
    this.f("u_dustSeed", (seedX + dustStep * 67) % 811, (seedY + dustStep * 43) % 673);
    this.f("u_grainPx", Math.max(1, edge / 1000 * film.grainSize));
    this.i("u_lens", film.lens);
    this.i("u_effect", film.effect);
    this.f("u_amount", film.base.amount);
    this.f("u_sharpen", film.sharpen);
    this.f("u_aperture", film.aperture);
    this.f("u_trail", film.trail);
    this.f("u_glow", film.glow);
    this.f("u_halation", film.halation);
    this.f("u_flash", film.flash);
    this.f("u_fade", film.fade);
    // Small thumbnails cannot resolve grain; keep it from turning into static.
    this.f("u_grain", film.grain * Math.max(.3, Math.min(1, edge / 700)));
    this.f("u_mono", film.mono);
    this.f("u_vignette", film.vignette);
    this.f("u_dustOn", film.dust);
    this.f("u_scratches", film.scratches);
    this.f("u_leak", film.leak);
    this.i("u_leakKind", film.leakKind);
    this.f("u_leakFlip", ...film.leakFlip);
    this.f("u_gel", ...film.gel);
    this.f("u_gelAlt", ...film.gelAlt);
    this.f("u_gelOn", film.gelAmount);
    this.f("u_ochre", settings.profile === "Earth IR" ? 1 : 0);
    gl.uniform2fv(this.at("u_tone[0]"), film.effect === 11 ? rangefinderTone : compactTone);
    this.look(0, film.base);
    this.look(1, film.filter);
    this.pass(null, width, height);
    return true;
  }
}
