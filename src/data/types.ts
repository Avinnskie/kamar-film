export type CaptureMode = "photo" | "video";
export type Facing = "user" | "environment";
export type SourceKind = "none" | "camera" | "file";
export type FlashMode = "off" | "on" | "torch";

export type FrameStyle = "none" | "black" | "instant" | "slide" | "sprocket" | "paper";
export type LensStyle =
  | "none" | "fish-wide" | "fish-circle" | "prism" | "star" | "nd"
  | "red" | "blue" | "yellow" | "green";

export type PresetEffect =
  | "rangefinder" | "compact" | "infrared"
  | "clean" | "film" | "super8" | "vhs" | "stop" | "dv" | "projector";

/** Saturation, contrast, lift, warmth, tint, grain, vignette, light leak. */
export type Look = number[];

export interface Preset {
  id: string;
  name: string;
  group: string;
  reference: string;
  look: Look;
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
}

export interface EffectSettings {
  intensity: number;
  tint: number;
  leak: number;
  lens: LensStyle;
  frame: FrameStyle | "auto";
  timer: number;
  stamp: boolean;
  jitter: boolean;
  grid: boolean;
  audio: boolean;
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
}

export type DialKey = "aperture" | "iso" | "shutter" | "exposure" | "kelvin" | "zoom";
export type CameraValues = Record<DialKey, number>;

export interface DialSpec {
  label: string;
  short: string;
  values: number[];
  format: (value: number) => string;
}

export type Drawable = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement;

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
