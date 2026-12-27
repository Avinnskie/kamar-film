import type {
  CameraOptions, CameraValues, DialKey, DialSpec, EffectSettings, FlashMode, FrameStyle, LeakStyle, LensStyle, AspectChoice,
} from "./types";

export const formatEV = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(1)}`;

export const cameraDefaults: CameraValues = {
  aperture: 5.6, iso: 200, shutter: 125, exposure: 0, kelvin: 5600, zoom: 1,
};

export const dials: Record<DialKey, DialSpec> = {
  aperture: { label: "Bukaan lensa", short: "ƒ", values: [1.4, 2, 2.8, 4, 5.6, 8, 11, 16], format: (value) => `ƒ/${value}` },
  iso: { label: "ISO", short: "ISO", values: [50, 100, 200, 400, 800, 1600, 3200, 6400], format: String },
  shutter: { label: "Kecepatan rana", short: "Rana", values: [1, 2, 4, 8, 15, 30, 60, 125, 250, 500, 1000, 2000], format: (value) => value === 1 ? "1s" : `1/${value}` },
  exposure: { label: "Kompensasi eksposur", short: "EV", values: [-3, -2.7, -2.3, -2, -1.7, -1.3, -1, -.7, -.3, 0, .3, .7, 1, 1.3, 1.7, 2, 2.3, 2.7, 3], format: (value) => formatEV(value) },
  kelvin: { label: "White balance", short: "WB", values: [2800, 3200, 4000, 4800, 5200, 5600, 6000, 6500, 7500, 8500], format: (value) => `${(value / 1000).toFixed(1)}K` },
  zoom: { label: "Zoom", short: "Zoom", values: [1, 1.2, 1.5, 1.8, 2, 2.5, 3], format: (value) => `${Number(value.toFixed(1))}×` },
};

/** Dials shown in the readout strip, in order. Zoom lives on the viewfinder. */
export const readoutDials: DialKey[] = ["exposure", "kelvin", "iso", "shutter", "aperture"];
export const manualDials: DialKey[] = ["aperture", "iso", "shutter"];
export const zoomStops = [1, 2, 3];
export const MAX_ZOOM = 6;

export const bracketCounts = [3, 5, 7];
export const bracketSteps = [.3, .7, 1];

export const effectDefaults: EffectSettings = {
  intensity: 100, filter: "none", filterAmount: 80, tint: 0,
  halation: 0, glow: 0, grain: 0, dust: 0, fade: 0, vignette: 0, sharpen: 0, fringe: 0,
  leak: 0, leakStyle: "classic", lens: "none", frame: "auto", aspect: "auto",
  timer: 0, stamp: false, jitter: false, grid: false, audio: false,
};

export const optionDefaults: CameraOptions = { fullRes: false, smooth: false, haptics: true, stats: false, panelHidden: false };

export const flashCycle: FlashMode[] = ["off", "on", "torch"];

type SliderKey = {
  [K in keyof EffectSettings]: EffectSettings[K] extends number ? K : never
}[keyof EffectSettings];

export interface EffectSlider { key: SliderKey; label: string; hint: string; min: number; max: number }

/** Sliders in the effects tray, ordered by how often they are reached for. */
export const effectSliders: EffectSlider[] = [
  { key: "intensity", label: "Film", hint: "Kekuatan karakter film", min: 0, max: 100 },
  { key: "halation", label: "Halasi", hint: "Pendar merah di tepi cahaya terang", min: 0, max: 100 },
  { key: "glow", label: "Glow", hint: "Cahaya melebar lembut", min: 0, max: 100 },
  { key: "grain", label: "Grain", hint: "Butiran perak tambahan", min: 0, max: 100 },
  { key: "leak", label: "Light leak", hint: "Cahaya bocor ke badan kamera", min: 0, max: 100 },
  { key: "dust", label: "Debu", hint: "Debu, rambut, dan goresan hasil scan", min: 0, max: 100 },
  { key: "fade", label: "Fade", hint: "Hitam memudar seperti cetakan lama", min: 0, max: 100 },
  { key: "vignette", label: "Vignet", hint: "Sudut menggelap", min: 0, max: 100 },
  { key: "sharpen", label: "Tajam", hint: "Tepi tegas ala sensor CCD", min: 0, max: 100 },
  { key: "fringe", label: "Fringe", hint: "Pinggiran warna lensa murah", min: 0, max: 100 },
  { key: "tint", label: "Tint", hint: "Geser hijau ke magenta", min: -50, max: 50 },
];

export const leakOptions: { value: LeakStyle; label: string }[] = [
  { value: "classic", label: "Oranye" },
  { value: "red", label: "Merah" },
  { value: "rainbow", label: "Pelangi" },
  { value: "burn", label: "Ujung rol" },
  { value: "random", label: "Acak tiap foto" },
];

export interface LensOption { value: LensStyle; label: string; group: "Lensa" | "Flash warna"; swatch?: string }

export const lensOptions: LensOption[] = [
  { value: "none", label: "Standar", group: "Lensa" },
  { value: "fish-wide", label: "Fisheye", group: "Lensa" },
  { value: "fish-circle", label: "Fisheye bulat", group: "Lensa" },
  { value: "prism", label: "Prisma", group: "Lensa" },
  { value: "kaleido", label: "Kaleidoskop", group: "Lensa" },
  { value: "star", label: "Starburst", group: "Lensa" },
  { value: "streak", label: "Anamorfik", group: "Lensa" },
  { value: "mist", label: "Black mist", group: "Lensa" },
  { value: "tilt", label: "Tilt-shift", group: "Lensa" },
  { value: "nd", label: "ND", group: "Lensa" },
  { value: "red", label: "Merah", group: "Flash warna", swatch: "#ff4a3d" },
  { value: "orange", label: "Oranye", group: "Flash warna", swatch: "#ff9a3c" },
  { value: "yellow", label: "Kuning", group: "Flash warna", swatch: "#ffd84a" },
  { value: "green", label: "Hijau", group: "Flash warna", swatch: "#54d67c" },
  { value: "blue", label: "Biru", group: "Flash warna", swatch: "#4c8dff" },
  { value: "purple", label: "Ungu", group: "Flash warna", swatch: "#b36bff" },
  { value: "duo", label: "Merah + biru", group: "Flash warna", swatch: "linear-gradient(90deg,#ff3d5a 50%,#3d7bff 50%)" },
];

export const frameOptions: { value: FrameStyle | "auto"; label: string }[] = [
  { value: "auto", label: "Bawaan" },
  { value: "none", label: "Tanpa" },
  { value: "rounded", label: "Sudut bulat" },
  { value: "white", label: "Putih" },
  { value: "black", label: "Hitam" },
  { value: "instant", label: "Instan" },
  { value: "strip", label: "Tepi film" },
  { value: "sprocket", label: "Perforasi" },
  { value: "slide", label: "Slide" },
  { value: "paper", label: "Kertas" },
];

export const aspectOptions: { value: AspectChoice; label: string; ratio: number }[] = [
  { value: "auto", label: "Bawaan", ratio: 0 },
  { value: "4:3", label: "4:3", ratio: 4 / 3 },
  { value: "3:2", label: "3:2", ratio: 3 / 2 },
  { value: "1:1", label: "1:1", ratio: 1 },
  { value: "16:9", label: "16:9", ratio: 16 / 9 },
];

export const timerOptions = [0, 3, 10];

export const CLIP_LIMIT_MS = 60_000;
