import { aspectOptions } from "@/data/camera";
import type { AspectChoice, Drawable, FrameStyle, Preset, RenderSettings } from "@/data/types";

/* Geometry shared by the GPU engine, the CPU fallback and the viewfinder. */

export interface Area { x: number; y: number; w: number; h: number }
export type Cell = [x: number, y: number, w: number, h: number];

export interface Layout {
  frame: FrameStyle;
  /** Picture window inside the output, in output pixels. */
  area: Area;
  /** Short edge of the output; every border, font and grain size scales from it. */
  edge: number;
  radius: number;
  background: string;
  /** Sequence cells relative to the picture window (0–1). */
  cells: Cell[];
}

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

/** Width ÷ height of the finished print for a given source. */
export function outputRatio(source: Drawable, preset: Preset, aspect: AspectChoice = "auto") {
  const { width, height } = sourceSize(source);
  const portrait = height > width;
  if (preset.sequence) return preset.sequence === 2 ? 1.45 : preset.sequence === 3 ? .72 : 1;
  const chosen = aspectOptions.find((item) => item.value === aspect)?.ratio;
  if (chosen) return portrait ? 1 / chosen : chosen;
  if (preset.ratio) {
    // Still cameras turn with the photographer; cinema and TV formats stay landscape.
    const turns = preset.medium !== "tape" && preset.medium !== "reel" && preset.ratio > 1 && preset.ratio <= 1.6;
    return portrait && turns ? 1 / preset.ratio : preset.ratio;
  }
  return width / height;
}

export function sizeFor(source: Drawable, preset: Preset, maxEdge: number, aspect: AspectChoice = "auto"): [number, number] {
  const { width, height } = sourceSize(source);
  const ratio = outputRatio(source, preset, aspect);
  // Crop inside the source instead of enlarging it; framed prints get a sensible minimum.
  const cropWidth = Math.min(width, height * ratio);
  const native = Math.max(cropWidth, cropWidth / ratio);
  const long = Math.min(maxEdge, preset.sequence || preset.frame ? Math.max(native, Math.min(1600, maxEdge)) : native);
  // Even dimensions are compatible with video encoders.
  return [ratio >= 1 ? long : long * ratio, ratio >= 1 ? long / ratio : long]
    .map((value) => Math.max(2, Math.round(value / 2) * 2)) as [number, number];
}

const paper = "#f1ebdd";
const film = "#0c0b0a";

function frameSpec(frame: FrameStyle, landscape: boolean) {
  const all = (size: number) => ({ l: size, t: size, r: size, b: size });
  const rails = (size: number, side: number) => landscape
    ? { l: side, r: side, t: size, b: size } : { l: size, r: size, t: side, b: side };
  switch (frame) {
    case "black": return { ...all(.035), radius: 0, background: film };
    case "white": return { ...all(.05), radius: 0, background: "#fbfaf7" };
    case "instant": return { ...all(.065), b: .19, radius: .008, background: paper };
    case "slide": return { ...all(.105), radius: .03, background: "#ebe5d6" };
    case "paper": return { ...all(.045), radius: 0, background: paper };
    case "rounded": return { ...all(.016), radius: .055, background: film };
    case "sprocket": return { ...rails(.125, 0), radius: 0, background: film };
    case "strip": return { ...rails(.075, .014), radius: 0, background: film };
    default: return { ...all(0), radius: 0, background: film };
  }
}

function sequenceCells(count: number, ratio: number): Cell[] {
  const columns = count === 3 ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const gapX = columns > 1 ? .018 / Math.max(1, ratio) : 0;
  const gapY = rows > 1 ? .018 * Math.min(1, ratio) : 0;
  const w = (1 - (columns - 1) * gapX) / columns;
  const h = (1 - (rows - 1) * gapY) / rows;
  return Array.from({ length: count }, (_, index) => [
    (index % columns) * (w + gapX), Math.floor(index / columns) * (h + gapY), w, h,
  ]);
}

export function composeLayout(width: number, height: number, preset: Preset, settings: Pick<RenderSettings, "frame">): Layout {
  const frame = settings.frame === "auto" ? preset.frame ?? "none" : settings.frame;
  const edge = Math.min(width, height);
  const spec = frameSpec(frame, width >= height);
  const x = Math.round(spec.l * edge);
  const y = Math.round(spec.t * edge);
  const w = Math.max(2, width - x - Math.round(spec.r * edge));
  const h = Math.max(2, height - y - Math.round(spec.b * edge));
  return {
    frame, edge, area: { x, y, w, h }, radius: spec.radius * edge, background: spec.background,
    cells: preset.sequence ? sequenceCells(preset.sequence, w / h) : [],
  };
}

/** Handheld drift for motion presets, expressed as zoom + horizontal shift. */
export function cameraShake(preset: Preset, settings: RenderSettings, time: number) {
  const gate = settings.jitter || preset.effect === "super8" || preset.effect === "projector" || preset.effect === "silent";
  const shift = preset.motion && time ? Math.sin(time / 175) * .43 : gate ? Math.sin(time / 47) * .15 : 0;
  return { shift, zoom: (preset.motion ? 1.18 : shift ? 1.03 : 1) * (settings.zoom || 1) };
}

/**
 * object-fit: cover as a texture transform: `offset + uv * scale` maps the
 * destination (0–1) onto the source (0–1).
 */
export function coverMap(source: Drawable, ratio: number, { zoom = 1, shift = 0, mirror = false } = {}): [number, number, number, number] {
  const { width, height } = sourceSize(source);
  const sourceRatio = width / height;
  const sw = Math.min(1, ratio / sourceRatio) / zoom;
  const sh = Math.min(1, sourceRatio / ratio) / zoom;
  const x = Math.max(0, Math.min(1 - sw, (1 - sw) * (.5 + shift)));
  const y = (1 - sh) / 2;
  return mirror ? [x + sw, y, -sw, sh] : [x, y, sw, sh];
}
