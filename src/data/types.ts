export type CaptureMode = "photo" | "video";
export type Facing = "user" | "environment";
export type SourceKind = "none" | "camera" | "file";
export type FlashMode = "off" | "on" | "torch";

export type FrameStyle =
  | "none" | "black" | "white" | "instant" | "slide" | "sprocket" | "strip" | "paper" | "rounded";

export type LensStyle =
  | "none" | "fish-wide" | "fish-circle" | "prism" | "kaleido" | "star" | "streak" | "mist" | "tilt" | "nd"
  | "red" | "orange" | "yellow" | "green" | "blue" | "purple" | "duo";

export type LeakStyle = "classic" | "red" | "rainbow" | "burn" | "random";

export type AspectChoice = "auto" | "4:3" | "3:2" | "1:1" | "16:9";

export type PresetEffect =
  | "rangefinder" | "compact" | "infrared" | "pixel"
  | "clean" | "film" | "super8" | "vhs" | "stop" | "dv" | "projector" | "silent" | "cctv";

/** Physical medium the preset is packaged as in the film rack. */
export type Medium = "cartridge" | "roll" | "pack" | "card" | "tape" | "reel";

/** Saturation, contrast, lift, warmth, tint, grain, vignette, light leak. */
export type Look = number[];

/** Red, green, blue offsets on a 0–255 scale. */
export type RGB = [number, number, number];

/** Optional film chemistry layered on top of the eight basic look values. */
export interface Grade {
  /** Colour pushed into the shadows / highlights (split toning). */
  shadows?: RGB;
  highlights?: RGB;
  /** Row-major 3×3 colour matrix: how each dye layer reacts to R, G and B light. */
  mix?: number[];
  /** Selective colour: pushes only foliage-like or sky-like pixels. */
  greens?: RGB;
  blues?: RGB;
  /** Highlight roll-off, 0–1. */
  roll?: number;
  /** Red glow around bright edges, 0–1. */
  halation?: number;
  sharpen?: number;
  dust?: number;
  /** On-camera flash falloff: bright centre, dark background. */
  flash?: number;
  /** Colour fringing towards the corners. */
  fringe?: number;
  /** Grain clump size relative to one output pixel at 1000 px. */
  grainSize?: number;
}

export interface Preset {
  id: string;
  name: string;
  group: string;
  reference: string;
  look: Look;
  /** Label colour on the film packaging; also tints the interface while loaded. */
  color: string;
  medium: Medium;
  grade?: Grade;
  effect?: PresetEffect;
  profiles?: string[];
  frame?: FrameStyle;
  sequence?: number;
  burst?: boolean;
  ratio?: number;
  warp?: number;
  bloom?: number;
  stamp?: boolean;
  motion?: boolean;
  isNew?: boolean;
}

/** Colour filter that can be stacked on top of any camera preset. */
export interface ColorFilter {
  id: string;
  name: string;
  /** Saturation, contrast, lift, warmth, tint. */
  look: Look;
  grade?: Grade;
}

export interface EffectSettings {
  intensity: number;
  filter: string;
  filterAmount: number;
  tint: number;
  halation: number;
  glow: number;
  grain: number;
  dust: number;
  fade: number;
  vignette: number;
  sharpen: number;
  fringe: number;
  leak: number;
  leakStyle: LeakStyle;
  lens: LensStyle;
  frame: FrameStyle | "auto";
  aspect: AspectChoice;
  timer: number;
  stamp: boolean;
  jitter: boolean;
  grid: boolean;
  audio: boolean;
}

/** Camera and screen preferences that do not change the picture itself. */
export interface CameraOptions {
  /** Use the sensor's still-photo path when the browser offers it (slower shutter). */
  fullRes: boolean;
  /** Ask the sensor for 60 fps. */
  smooth: boolean;
  haptics: boolean;
  stats: boolean;
  /** Desktop: hide the film and effects panel so the viewfinder fills the window. */
  panelHidden: boolean;
}

/** Values fed into the render engine on top of the effect settings. */
export interface RenderSettings extends Omit<EffectSettings, "timer" | "grid" | "audio"> {
  exposure: number;
  warmth: number;
  zoom: number;
  apertureBlur: number;
  shutterTrail: number;
  isoNoise: number;
  profile: string;
  /** Changes per shot so dust and random light leaks never repeat. */
  seed: number;
}

export type DialKey = "aperture" | "iso" | "shutter" | "exposure" | "kelvin" | "zoom";
export type CameraValues = Record<DialKey, number>;

export interface DialSpec {
  label: string;
  short: string;
  values: number[];
  format: (value: number) => string;
}

export type Drawable = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap;

export interface CaptureVariant {
  file: File;
  url: string;
  label: string;
  savedLink?: string;
}

export interface CaptureShot {
  id: string;
  kind: "image" | "video";
  presetName: string;
  createdAt: number;
  variants: CaptureVariant[];
  selected: number;
}
