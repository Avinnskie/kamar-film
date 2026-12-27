import type { AspectChoice, Drawable, Preset, RenderSettings } from "@/data/types";
import { drawDecor, decorKey } from "./film-decor";
import { FilmEngine } from "./film-gl";
import { cameraShake, composeLayout, coverMap, isDrawable, outputRatio, sizeFor, sourceSize } from "./film-layout";
import { filmParams, type LookParams } from "./film-params";

export { isDrawable, outputRatio, sizeFor, sourceSize };

type Ctx = CanvasRenderingContext2D;

export interface RenderOptions {
  time?: number;
  shots?: Drawable[];
  overlay?: Drawable | null;
  mirror?: boolean;
  date?: Date;
  /** Identifies the current video frame, so it is uploaded to the GPU only once. */
  frame?: number;
}

export const context = (canvas: HTMLCanvasElement) => canvas.getContext("2d", { alpha: false }) as Ctx;

/* ---------- GPU lab: prints, thumbnails and recordings ---------- */

let lab: FilmEngine | null | undefined;

function getLab() {
  if (lab === undefined) lab = FilmEngine.create(document.createElement("canvas"));
  return lab;
}

export const hasGPU = () => Boolean(getLab());

/** Renders one finished frame into a 2D canvas, on the GPU when possible. */
export function render(canvas: HTMLCanvasElement, source: Drawable, preset: Preset, settings: RenderSettings, options: RenderOptions = {}) {
  const { width, height } = canvas;
  const engine = getLab();
  if (engine?.draw(width, height, source, preset, settings, options)) {
    context(canvas).drawImage(engine.canvas, 0, engine.canvas.height - height, width, height, 0, 0, width, height);
    return;
  }
  renderSoftware(canvas, source, preset, settings, options);
}

/** Releases the large buffers a full-size print needed. */
export function releasePrint(source?: Drawable) {
  lab?.trim(source);
}

/* ---------- viewfinder ---------- */

export interface Surface {
  kind: "gpu" | "cpu";
  draw: (width: number, height: number, source: Drawable, preset: Preset, settings: RenderSettings, options: RenderOptions) => void;
}

const surfaces = new WeakMap<HTMLCanvasElement, Surface>();

/** Binds the visible canvas straight to the GPU: no copies between the sensor and the screen. */
export function surfaceFor(canvas: HTMLCanvasElement): Surface {
  const existing = surfaces.get(canvas);
  if (existing) return existing;
  const engine = FilmEngine.create(canvas);
  const resize = (width: number, height: number) => {
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  };
  const surface: Surface = engine
    ? { kind: "gpu", draw: (width, height, ...rest) => { if (engine.ready) { resize(width, height); engine.draw(width, height, ...rest); } } }
    : { kind: "cpu", draw: (width, height, ...rest) => { resize(width, height); renderSoftware(canvas, ...rest); } };
  surfaces.set(canvas, surface);
  return surface;
}

/* ---------- stills ---------- */

/** Copies the current frame of a source into a standalone canvas. */
export function snapshot(source: Drawable, mirror: boolean, maxEdge = 4096) {
  const canvas = document.createElement("canvas");
  const { width, height } = sourceSize(source);
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  canvas.width = Math.max(2, Math.round(width * scale));
  canvas.height = Math.max(2, Math.round(height * scale));
  const ctx = context(canvas);
  ctx.imageSmoothingQuality = "high";
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Average brightness (0–1) around a point of the source, for tap metering. */
export function meterAt(source: Drawable, x: number, y: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!ctx) return .45;
  const { width, height } = sourceSize(source);
  const side = Math.min(width, height) * .16;
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max - side, value - side / 2));
  ctx.drawImage(source, clamp(x * width, width), clamp(y * height, height), side, side, 0, 0, 16, 16);
  const { data } = ctx.getImageData(0, 0, 16, 16);
  let sum = 0;
  for (let index = 0; index < data.length; index += 4) sum += data[index] * .213 + data[index + 1] * .715 + data[index + 2] * .072;
  return sum / (16 * 16 * 255);
}

/* ---------- Canvas 2D fallback ---------- */

function toLinear(value: number) {
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
}

function exposureTable(gain: number, balance: number) {
  const table = new Float32Array(256);
  for (let level = 0; level < 256; level++) {
    const linear = toLinear(level / 255);
    const exposed = Math.min(1, linear * gain * balance / (1 + linear * Math.max(0, gain - 1)));
    table[level] = 255 * (exposed <= .0031308 ? exposed * 12.92 : 1.055 * exposed ** (1 / 2.4) - .055);
  }
  return table;
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function developPixel(rgb: Float32Array, look: LookParams) {
  const { amount, mix, shadows, highlights, greens, blues } = look;
  if (amount <= 0) return;
  let [r, g, b] = rgb;
  const blend = 1 - amount;
  [r, g, b] = [
    r * blend + (mix[0] * r + mix[1] * g + mix[2] * b) * amount,
    g * blend + (mix[3] * r + mix[4] * g + mix[5] * b) * amount,
    b * blend + (mix[6] * r + mix[7] * g + mix[8] * b) * amount,
  ];
  const green = Math.max(0, g - Math.max(r, b)) / 255 * 2.6 * amount;
  const blue = Math.max(0, b - Math.max(r, g)) / 255 * 2.6 * amount;
  r += green * greens[0] + blue * blues[0];
  g += green * greens[1] + blue * blues[1];
  b += green * greens[2] + blue * blues[2];
  const luma = r * .213 + g * .715 + b * .072;
  const s = 1 + (look.saturation - 1) * amount;
  const k = 1 + (look.contrast - 1) * amount;
  const base = (luma - 128) * k + 128 + look.lift * amount;
  const warm = look.warmth * amount;
  const tint = look.tint * amount;
  const low = (1 - smooth(0, 150, base)) * amount;
  const high = smooth(95, 255, base) * amount;
  rgb[0] = base + (r - luma) * s * k + warm + tint * .55 + low * shadows[0] + high * highlights[0];
  rgb[1] = base + (g - luma) * s * k - tint + low * shadows[1] + high * highlights[1];
  rgb[2] = base + (b - luma) * s * k - warm + tint * .32 + low * shadows[2] + high * highlights[2];
}

const scratch = { canvas: null as HTMLCanvasElement | null };

/** Same colour science with lens warps, glow, leaks and tape effects reduced to what a CPU can afford. */
function renderSoftware(canvas: HTMLCanvasElement, source: Drawable, preset: Preset, settings: RenderSettings, options: RenderOptions) {
  const { time = 0, shots = [], overlay, mirror = false, date = new Date() } = options;
  const { width, height } = canvas;
  const ctx = context(canvas);
  const layout = composeLayout(width, height, preset, settings);
  const { area, cells } = layout;
  const film = filmParams(preset, settings);
  const { shift, zoom } = cameraShake(preset, settings, time);
  scratch.canvas ??= document.createElement("canvas");
  const work = scratch.canvas;
  if (work.width !== area.w || work.height !== area.h) {
    work.width = area.w;
    work.height = area.h;
  }
  const paint = work.getContext("2d", { alpha: false, willReadFrequently: true }) as Ctx;
  const place = (item: Drawable, x: number, y: number, w: number, h: number, flip: boolean, scale: number) => {
    const size = sourceSize(item);
    const [mx, my, mw, mh] = coverMap(item, w / h, { zoom: scale, shift });
    paint.save();
    if (flip) {
      paint.translate(x * 2 + w, 0);
      paint.scale(-1, 1);
    }
    paint.drawImage(item, mx * size.width, my * size.height, mw * size.width, mh * size.height, x, y, w, h);
    paint.restore();
  };
  paint.fillStyle = "#131210";
  paint.fillRect(0, 0, area.w, area.h);
  if (cells.length) {
    cells.forEach(([x, y, w, h], index) => {
      const shot = shots[index];
      if (shot || index === shots.length) place(shot ?? source, x * area.w, y * area.h, w * area.w, h * area.h, shot ? false : mirror, shot ? 1 : zoom);
    });
  } else place(source, 0, 0, area.w, area.h, mirror, zoom);
  if (overlay) {
    paint.globalCompositeOperation = "screen";
    paint.globalAlpha = .6;
    place(overlay, 0, 0, area.w, area.h, false, 1);
    paint.globalAlpha = 1;
    paint.globalCompositeOperation = "source-over";
  }

  const image = paint.getImageData(0, 0, area.w, area.h);
  const { data } = image;
  const gain = 2 ** film.exposure;
  const tables = [2 ** (film.warmth * .0105), 1, 2 ** (-film.warmth * .0125)].map((balance) => exposureTable(gain, balance));
  const pixel = new Float32Array(3);
  let noise = (104729 + Math.floor(time / 62) * 7507) | 0;
  for (let row = 0, at = 0; row < area.h; row++) {
    const dy = row / (area.h - 1) * 2 - 1;
    for (let col = 0; col < area.w; col++, at += 4) {
      const dx = col / (area.w - 1) * 2 - 1;
      const edge = dx * dx + dy * dy;
      pixel[0] = tables[0][data[at]];
      pixel[1] = tables[1][data[at + 1]];
      pixel[2] = tables[2][data[at + 2]];
      if (film.gelAmount) {
        const force = .3 + .62 * Math.exp(-edge * .8);
        const side = smooth(-.35, .35, dx);
        for (let c = 0; c < 3; c++) {
          const gel = film.gel[c] * (1 - side) + film.gelAlt[c] * side;
          pixel[c] = pixel[c] * (1 - force) + (pixel[c] * (gel * 1.28 + .1) + gel * 30) * force;
        }
      }
      developPixel(pixel, film.base);
      developPixel(pixel, film.filter);
      noise = (Math.imul(noise, 1664525) + 1013904223) | 0;
      const grain = ((noise >>> 21) / 1024 - 1) * film.grain;
      const light = 1 - Math.max(0, edge - .12) * .5 * film.vignette;
      for (let c = 0; c < 3; c++) {
        data[at + c] = (pixel[c] * (1 - film.fade * .26) + film.fade * 42) * light + grain;
      }
    }
  }
  paint.putImageData(image, 0, 0);
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(work, area.x, area.y);
  if (film.leak > 0) {
    const { x, y, w, h } = area;
    const gradient = ctx.createLinearGradient(x, y + h, x + w * .64, y + h * .19);
    gradient.addColorStop(0, `rgba(255,72,14,${film.leak})`);
    gradient.addColorStop(.37, `rgba(255,138,52,${film.leak * .48})`);
    gradient.addColorStop(1, "rgba(255,139,9,0)");
    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  const decor = { width, height, layout, preset, settings, date, filled: shots.length };
  const key = decorKey(decor);
  if (key) {
    if (softDecor.key !== key) {
      softDecor.canvas = drawDecor(decor);
      softDecor.key = key;
    }
    ctx.drawImage(softDecor.canvas!, 0, 0);
  }
}

const softDecor = { key: "", canvas: null as HTMLCanvasElement | null };

export type { AspectChoice };
