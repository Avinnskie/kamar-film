import { getLook } from "@/data/presets";
import type { Drawable, FrameStyle, Preset, RenderSettings } from "@/data/types";

type Ctx = CanvasRenderingContext2D;
type Area = { x: number; y: number; w: number; h: number; edge: number };

export interface RenderOptions {
  time?: number;
  shots?: Drawable[];
  overlay?: Drawable | null;
  mirror?: boolean;
  date?: Date;
  /** Letterbox the image into the preset aspect ratio inside the canvas. */
  aspect?: boolean;
}

export const context = (canvas: HTMLCanvasElement) =>
  canvas.getContext("2d", { alpha: false, willReadFrequently: true }) as Ctx;

export function sourceSize(source: Drawable) {
  const media = source as HTMLVideoElement & HTMLImageElement;
  return {
    width: media.videoWidth || media.naturalWidth || source.width,
    height: media.videoHeight || media.naturalHeight || source.height,
  };
}

export function isDrawable(source: Drawable | null | undefined): source is Drawable {
  if (!source) return false;
  if (source instanceof HTMLVideoElement) return source.readyState >= 2 && source.videoWidth > 0;
  const { width, height } = sourceSize(source);
  return width > 0 && height > 0;
}

function presetRatio(preset: Preset, width: number, height: number) {
  if (preset.sequence) return preset.sequence === 2 ? 1.45 : preset.sequence === 3 ? .8 : 1;
  return preset.ratio || width / height;
}

export function sizeFor(source: Drawable, preset: Preset, maxEdge: number): [number, number] {
  const { width, height } = sourceSize(source);
  const ratio = presetRatio(preset, width, height);
  const long = Math.min(maxEdge, Math.max(width, height));
  // Even dimensions are compatible with video encoders.
  return [ratio >= 1 ? long : long * ratio, ratio >= 1 ? long / ratio : long]
    .map((value) => Math.max(2, Math.floor(value / 2) * 2)) as [number, number];
}

function cover(ctx: Ctx, source: Drawable, x: number, y: number, width: number, height: number,
  { zoom = 1, shift = 0, mirror = false } = {}) {
  const size = sourceSize(source);
  const scale = Math.max(width / size.width, height / size.height) * zoom;
  const sw = width / scale;
  const sh = height / scale;
  const sx = Math.max(0, Math.min(size.width - sw, (size.width - sw) * (.5 + shift)));
  const sy = (size.height - sh) / 2;
  ctx.save();
  if (mirror) {
    ctx.translate(x * 2 + width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, x, y, width, height);
  ctx.restore();
}

function frameArea(width: number, height: number, frame: FrameStyle | undefined): Area {
  const edge = Math.min(width, height);
  const ratios: Partial<Record<FrameStyle, number>> = { instant: .065, slide: .095, sprocket: .105, black: .032, paper: .045 };
  const border = edge * (frame ? ratios[frame] || 0 : 0);
  const bottom = frame === "instant" ? edge * .17 : border;
  return { x: border, y: border, w: width - 2 * border, h: height - border - bottom, edge };
}

function positions(area: Area, count: number) {
  const { x, y, w, h, edge } = area;
  const columns = count === 3 ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const gap = edge * .018;
  const cellWidth = (w - (columns - 1) * gap) / columns;
  const cellHeight = (h - (rows - 1) * gap) / rows;
  return Array.from({ length: count }, (_, index) => [
    x + (index % columns) * (cellWidth + gap),
    y + Math.floor(index / columns) * (cellHeight + gap),
    cellWidth, cellHeight,
  ] as [number, number, number, number]);
}

function toneTable(points: [number, number][]) {
  const table = new Float32Array(256);
  for (let i = 1; i < points.length; i++) {
    const [inputStart, outputStart] = points[i - 1];
    const [inputEnd, outputEnd] = points[i];
    const slope = (outputEnd - outputStart) / (inputEnd - inputStart);
    for (let input = inputStart; input <= inputEnd; input++) {
      table[input] = outputStart + (input - inputStart) * slope - input;
    }
  }
  return table;
}

const compactTone = toneTable([[0, 0], [24, 13], [55, 39], [100, 85], [148, 142], [195, 195], [232, 230], [255, 247]]);
const rangefinderTone = toneTable([[0, 3], [30, 26], [64, 62], [110, 111], [160, 164], [200, 201], [233, 227], [255, 244]]);

const exposureCache = new Map<number, Float32Array>();
function exposureTable(exposure: number) {
  const cached = exposureCache.get(exposure);
  if (cached) return cached;
  const gain = 2 ** (exposure / 100);
  const table = new Float32Array(256);
  for (let level = 0; level < table.length; level++) {
    const sRGB = level / 255;
    const linear = sRGB <= .04045 ? sRGB / 12.92 : ((sRGB + .055) / 1.055) ** 2.4;
    const exposed = linear * gain / (1 + linear * Math.max(0, gain - 1));
    table[level] = 255 * (exposed <= .0031308 ? exposed * 12.92 : 1.055 * exposed ** (1 / 2.4) - .055);
  }
  if (exposureCache.size > 64) exposureCache.clear();
  exposureCache.set(exposure, table);
  return table;
}

const gels: Record<string, [number, number, number]> = {
  red: [25, -5, -5], blue: [-8, 4, 25], green: [-8, 22, -5], yellow: [18, 12, -10],
};

function stylePixels(ctx: Ctx, area: Area, preset: Preset, settings: RenderSettings, time: number) {
  const x = Math.ceil(area.x);
  const y = Math.ceil(area.y);
  const width = Math.floor(area.w) - 1;
  const height = Math.floor(area.h) - 1;
  if (width < 4 || height < 4) return;

  const data = ctx.getImageData(x, y, width, height);
  const pixels = data.data;
  const [saturation, contrast, lift, warmth, tint, grain, vignette] = getLook(preset, settings.profile);
  const amount = settings.intensity / 100;
  const lens = settings.lens;
  const compact = preset.effect === "compact" && amount > 0;
  const rangefinder = preset.effect === "rangefinder" && amount > 0;
  const infrared = preset.effect === "infrared";
  const vhs = preset.effect === "vhs";
  const dv = preset.effect === "dv";
  const prism = lens === "prism";
  const fisheye = lens === "fish-wide" || lens === "fish-circle";
  const warp = fisheye ? -.64 : (preset.warp || 0) * amount;
  const apertureBlur = (settings.apertureBlur || 0) * width * .012;
  const shutterTrail = Math.round((settings.shutterTrail || 0) * width * .002);
  const grainScale = grain * amount + (settings.isoNoise || 0);
  const original = prism || warp || vhs || dv || apertureBlur || shutterTrail ? new Uint8ClampedArray(pixels) : pixels;
  const c = 1 + (contrast - 1) * amount - (lens === "nd" ? .17 : 0);
  const s = 1 + (saturation - 1) * amount;
  const exposure = settings.exposure ? exposureTable(Math.round(settings.exposure)) : null;
  const temp = warmth * amount + settings.warmth * .4;
  const tone = tint * amount + settings.tint * .35;
  const black = lift * amount + (lens === "nd" ? 8 : 0);
  const sep = Math.max(2, Math.round(width * (prism ? .018 : .009)));
  const flash = gels[lens] || [0, 0, 0];
  const filmFlicker = preset.effect && ["film", "super8", "projector"].includes(preset.effect)
    ? Math.sin(time * .082) * (preset.effect === "projector" ? 12 : 5) * amount : 0;
  let noise = (104729 + Math.floor(time / 62) * 7507) | 0;

  for (let row = 0; row < height; row++) {
    const dy = row / (height - 1) * 2 - 1;
    const lineShift = vhs ? Math.round(Math.sin(row * .071 + time * .014) * width * .014 * amount) : 0;
    const scan = (vhs || dv) && row % (vhs ? 3 : 2) === 0 ? -17 * amount : 0;
    const rowOffset = row * width * 4;
    for (let col = 0; col < width; col++) {
      const dx = col / (width - 1) * 2 - 1;
      const edge = dx * dx + dy * dy;
      const target = rowOffset + col * 4;
      if (lens === "fish-circle" && edge > .96) {
        pixels[target] = 12;
        pixels[target + 1] = 12;
        pixels[target + 2] = 12;
        continue;
      }
      const scale = warp ? 1 + warp * (edge / 2) : 1;
      const iy = warp ? Math.max(0, Math.min(height - 1, Math.round((dy * scale + 1) * (height - 1) / 2))) : row;
      const ix = warp || lineShift
        ? Math.max(0, Math.min(width - 1, Math.round((dx * scale + 1) * (width - 1) / 2) + lineShift))
        : col;
      const chroma = prism || vhs ? Math.round(sep * Math.min(1, edge) * (prism ? 1 : amount)) : 0;
      const base = iy * width * 4;
      let red = original[base + Math.max(0, ix - chroma) * 4];
      let green = original[base + ix * 4 + 1];
      let blue = original[base + Math.min(width - 1, ix + chroma) * 4 + 2];
      if (apertureBlur || shutterTrail) {
        const radialBlur = Math.round(Math.max(0, edge - .12) * apertureBlur);
        const spread = radialBlur + shutterTrail;
        if (spread) {
          const left = (Math.max(0, iy - radialBlur) * width + Math.max(0, ix - spread)) * 4;
          const right = (Math.min(height - 1, iy + radialBlur) * width + Math.min(width - 1, ix + spread)) * 4;
          red = .50 * red + .25 * (original[left] + original[right]);
          green = .50 * green + .25 * (original[left + 1] + original[right + 1]);
          blue = .50 * blue + .25 * (original[left + 2] + original[right + 2]);
        }
      }
      if (exposure) {
        red = exposure[Math.round(red)];
        green = exposure[Math.round(green)];
        blue = exposure[Math.round(blue)];
      }
      if (infrared) {
        const foliage = Math.max(0, green - blue) * amount;
        const ochre = settings.profile === "Earth IR";
        red += foliage * (ochre ? .84 : 1.20);
        green -= foliage * (ochre ? .58 : .93);
        blue += foliage * (ochre ? .04 : .66);
      }
      const luma = red * .213 + green * .715 + blue * .072;
      let color = s;
      let grade = 0;
      let greenBias = 0;
      if (compact) {
        const reds = Math.max(0, red - Math.max(green, blue)) / 255;
        const blues = Math.max(0, blue - Math.max(red, green)) / 255;
        const yellows = Math.max(0, Math.min(red, green) - blue) / 255;
        const highlights = Math.max(0, luma - 185) / 70;
        color += amount * (.56 * reds + .52 * blues - .16 * yellows - .10 * highlights);
        grade = amount * (compactTone[Math.max(0, Math.min(255, Math.round(luma)))] - 5 * reds - 15 * blues + 16 * yellows);
      } else if (rangefinder) {
        const midtones = 1 - Math.abs(luma / 128 - 1);
        color -= amount * .10 * Math.max(0, (luma - 150) / 105);
        grade = amount * rangefinderTone[Math.max(0, Math.min(255, Math.round(luma)))];
        greenBias = amount * 5 * midtones;
      }
      noise = (Math.imul(noise, 1664525) + 1013904223) | 0;
      const texture = ((noise >>> 21) / 1024 - 1) * grainScale * (1.3 - luma / 410);
      const light = 1 - Math.max(0, edge - .12) * .5 * vignette * amount;
      const offset = black + texture + scan + filmFlicker;
      const gradedLuma = luma + grade;
      pixels[target] = ((gradedLuma + (red - luma) * color - 128) * c + 128) * light + offset + temp + tone * .55 + flash[0];
      pixels[target + 1] = ((gradedLuma + (green - luma) * color - 128) * c + 128) * light + offset - tone + flash[1] + greenBias;
      pixels[target + 2] = ((gradedLuma + (blue - luma) * color - 128) * c + 128) * light + offset - temp + tone * .32 + flash[2];
    }
  }
  ctx.putImageData(data, x, y);

  if (lens === "star") {
    const step = Math.max(1, Math.floor(Math.min(width, height) / 14));
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let row = step; row < height - step; row += step) {
      for (let col = step; col < width - step; col += step) {
        const i = (row * width + col) * 4;
        if (pixels[i] < 232 || pixels[i + 1] < 225 || pixels[i + 2] < 210) continue;
        if (pixels[i - 4 * step] > 218 && pixels[i + 4 * step] > 218) continue;
        const radius = step * .7;
        const glow = ctx.createRadialGradient(x + col, y + row, 0, x + col, y + row, radius);
        glow.addColorStop(0, "#fff6cf");
        glow.addColorStop(1, "#fff6cf00");
        ctx.strokeStyle = glow;
        ctx.lineWidth = Math.max(1, step / 14);
        ctx.beginPath();
        ctx.moveTo(x + col - radius, y + row);
        ctx.lineTo(x + col + radius, y + row);
        ctx.moveTo(x + col, y + row - radius);
        ctx.lineTo(x + col, y + row + radius);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function render(canvas: HTMLCanvasElement, source: Drawable, preset: Preset, settings: RenderSettings, options: RenderOptions = {}) {
  const { time = 0, shots = [], overlay, mirror = false, date = new Date(), aspect = false } = options;
  const { width, height } = canvas;
  const ctx = context(canvas);
  const frame = settings.frame === "auto" ? preset.frame : settings.frame;
  const area = frameArea(width, height, frame);
  if (aspect) {
    const size = sourceSize(source);
    const ratio = presetRatio(preset, size.width, size.height);
    if (area.w / area.h > ratio) {
      const newWidth = area.h * ratio;
      area.x += (area.w - newWidth) / 2;
      area.w = newWidth;
    } else {
      const newHeight = area.w / ratio;
      area.y += (area.h - newHeight) / 2;
      area.h = newHeight;
    }
  }
  const { x, y, w, h, edge } = area;
  ctx.fillStyle = frame && ["instant", "slide", "paper"].includes(frame) ? "#eee6d4" : "#0b0b0a";
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const shift = preset.motion && time ? Math.sin(time / 175) * .43
    : settings.jitter || (preset.effect && ["super8", "projector"].includes(preset.effect)) ? Math.sin(time / 47) * .15 : 0;
  const zoom = (preset.motion ? 1.18 : shift ? 1.07 : 1) * (settings.zoom || 1);
  if (preset.sequence) {
    positions(area, preset.sequence).forEach((rect, i) => {
      const shot = shots[i];
      if (shot || i === shots.length) cover(ctx, shot || source, ...rect, { zoom, shift, mirror: shot ? false : mirror });
      else {
        ctx.fillStyle = "#1c1b18";
        ctx.fillRect(...rect);
        ctx.font = `${edge * .055}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#77715f";
        ctx.fillText(String(i + 1).padStart(2, "0"), rect[0] + rect[2] / 2, rect[1] + rect[3] / 2);
      }
    });
  } else {
    cover(ctx, source, x, y, w, h, { zoom, shift, mirror });
  }
  if (overlay) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = .55;
    cover(ctx, overlay, x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  if (preset.bloom && !preset.sequence) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = preset.bloom * .4 * settings.intensity / 100;
    ctx.filter = `blur(${Math.max(1, edge * .008)}px)`;
    cover(ctx, source, x, y, w, h, { zoom: zoom + .03, shift, mirror });
    ctx.restore();
  }
  stylePixels(ctx, area, preset, settings, time);
  const leak = Math.min(.85, (preset.look[7] || 0) * settings.intensity / 100 + settings.leak / 125);
  if (leak) {
    const gradient = ctx.createLinearGradient(x, y + h, x + w * .64, y + h * .19);
    gradient.addColorStop(0, `rgba(255, 72, 14, ${leak})`);
    gradient.addColorStop(.37, `rgba(255, 138, 52, ${leak * .48})`);
    gradient.addColorStop(1, "#ff8b0900");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  if (settings.stamp || preset.stamp) {
    ctx.fillStyle = "#ffb068";
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.font = `600 ${Math.round(edge * .041)}px ui-monospace, monospace`;
    const stamp = date.toLocaleDateString("en-GB", { year: "2-digit", month: "2-digit", day: "2-digit" }).replaceAll("/", "·");
    ctx.fillText(stamp, x + w - edge * .043, y + h - edge * .043);
  }
  ctx.restore();
  if (frame === "sprocket") {
    ctx.fillStyle = "#b2a897";
    for (let i = 0; i < 8; i++) {
      const left = (i + .28) * width / 8;
      const hole = Math.max(2, width / 16);
      ctx.fillRect(left, y * .26, hole, y * .31);
      ctx.fillRect(left, height - y * .57, hole, y * .31);
    }
  }
}

/** Copies the current frame of a source into a standalone canvas. */
export function snapshot(source: Drawable, mirror: boolean, maxEdge = 2048) {
  const canvas = document.createElement("canvas");
  const { width, height } = sourceSize(source);
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  canvas.width = Math.max(2, Math.round(width * scale));
  canvas.height = Math.max(2, Math.round(height * scale));
  cover(context(canvas), source, 0, 0, canvas.width, canvas.height, { mirror });
  return canvas;
}

/** Draws a canvas into another canvas with object-fit: cover. */
export function drawCover(target: HTMLCanvasElement, source: Drawable) {
  cover(context(target), source, 0, 0, target.width, target.height);
}
