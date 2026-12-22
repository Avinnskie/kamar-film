import type { CameraValues, DialKey, DialSpec, EffectSettings, FlashMode } from "./types";

export const formatEV = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(1)}`;

export const cameraDefaults: CameraValues = {
  aperture: 5.6, iso: 200, shutter: 125, exposure: 0, kelvin: 5600, zoom: 1,
};

export const dials: Record<DialKey, DialSpec> = {
  aperture: { label: "Bukaan lensa", short: "ƒ", values: [1.4, 2, 2.8, 4, 5.6, 8, 11, 16], format: (value) => `ƒ/${value}` },
  iso: { label: "ISO", short: "ISO", values: [50, 100, 200, 400, 800, 1600, 3200, 6400], format: String },
  shutter: { label: "Kecepatan rana", short: "SS", values: [1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000], format: (value) => value === 1 ? "1s" : `1/${value}` },
  exposure: { label: "Kompensasi eksposur", short: "EV", values: [-3, -2.7, -2.3, -2, -1.7, -1.3, -1, -.7, -.3, 0, .3, .7, 1, 1.3, 1.7, 2, 2.3, 2.7, 3], format: (value) => formatEV(value) },
  kelvin: { label: "White balance", short: "WB", values: [2800, 3200, 4000, 4800, 5200, 5600, 6000, 6500, 7500, 8500], format: (value) => `${(value / 1000).toFixed(1)}K` },
  zoom: { label: "Zoom", short: "ZOOM", values: [1, 1.2, 1.5, 1.8, 2, 2.5, 3], format: (value) => `${value}×` },
};

/** Dials shown in the readout strip, in order. Zoom lives on the viewfinder. */
export const readoutDials: DialKey[] = ["aperture", "iso", "shutter", "exposure", "kelvin"];
export const manualDials: DialKey[] = ["aperture", "iso", "shutter"];
export const zoomStops = [1, 2, 3];

export const bracketCounts = [3, 5, 7];
export const bracketSteps = [.3, .7, 1];

export const effectDefaults: EffectSettings = {
  intensity: 100, tint: 0, leak: 0, lens: "none", frame: "auto",
  timer: 0, stamp: false, jitter: false, grid: false, audio: false,
};

export const flashCycle: FlashMode[] = ["off", "on", "torch"];

export const lensOptions = [
  { value: "none", label: "Standar" },
  { value: "fish-wide", label: "Fisheye lebar" },
  { value: "fish-circle", label: "Fisheye bulat" },
  { value: "prism", label: "Prisma" },
  { value: "star", label: "Starburst" },
  { value: "nd", label: "ND" },
  { value: "red", label: "Gel merah" },
  { value: "blue", label: "Gel biru" },
  { value: "yellow", label: "Gel kuning" },
  { value: "green", label: "Gel hijau" },
] as const;

export const frameOptions = [
  { value: "auto", label: "Sesuai preset" },
  { value: "none", label: "Tanpa bingkai" },
  { value: "black", label: "Hitam" },
  { value: "instant", label: "Instan" },
  { value: "slide", label: "Slide" },
  { value: "sprocket", label: "Perforasi" },
  { value: "paper", label: "Kertas" },
] as const;

export const timerOptions = [0, 3, 10];

export const CLIP_LIMIT_MS = 30_000;
