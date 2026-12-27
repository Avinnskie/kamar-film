import { getFilter } from "@/data/filters";
import { getGrade, getLook } from "@/data/presets";
import type { Grade, LeakStyle, LensStyle, Look, Preset, PresetEffect, RenderSettings, RGB } from "@/data/types";

/* Turns a preset + user settings into the flat numbers both renderers consume. */

export interface LookParams {
  amount: number;
  saturation: number;
  contrast: number;
  lift: number;
  warmth: number;
  tint: number;
  roll: number;
  /** Row-major 3×3. */
  mix: number[];
  shadows: RGB;
  highlights: RGB;
  greens: RGB;
  blues: RGB;
}

export interface FilmParams {
  base: LookParams;
  filter: LookParams;
  exposure: number;
  warmth: number;
  grain: number;
  grainSize: number;
  mono: number;
  vignette: number;
  halation: number;
  glow: number;
  sharpen: number;
  dust: number;
  scratches: number;
  fringe: number;
  flash: number;
  fade: number;
  aperture: number;
  trail: number;
  warp: number;
  leak: number;
  leakKind: number;
  leakFlip: [number, number];
  lens: number;
  effect: number;
  gel: RGB;
  gelAlt: RGB;
  gelAmount: number;
}

const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const zero: RGB = [0, 0, 0];

function lookParams(look: Look, grade: Grade | undefined, amount: number): LookParams {
  const [saturation, contrast, lift, warmth, tint] = look;
  return {
    amount, saturation, contrast, lift, warmth, tint, roll: grade?.roll ?? 0,
    mix: grade?.mix ?? identity, shadows: grade?.shadows ?? zero, highlights: grade?.highlights ?? zero,
    greens: grade?.greens ?? zero, blues: grade?.blues ?? zero,
  };
}

export const lensCodes: Partial<Record<LensStyle, number>> = {
  "fish-wide": 1, "fish-circle": 2, prism: 3, kaleido: 4, star: 5, streak: 6, mist: 7, tilt: 8, nd: 9,
};

export const effectCodes: Partial<Record<PresetEffect, number>> = {
  vhs: 1, dv: 2, super8: 3, projector: 4, film: 5, silent: 6, cctv: 7, pixel: 8, infrared: 9, compact: 10, rangefinder: 11,
};

const gels: Partial<Record<LensStyle, RGB>> = {
  red: [1, .16, .12], orange: [1, .52, .12], yellow: [1, .84, .2], green: [.2, .95, .4],
  blue: [.16, .4, 1], purple: [.66, .28, 1], duo: [1, .14, .3],
};

const leakKinds: Exclude<LeakStyle, "random">[] = ["classic", "red", "rainbow", "burn"];

export function filmParams(preset: Preset, settings: RenderSettings): FilmParams {
  const look = getLook(preset, settings.profile);
  const grade = getGrade(preset, settings.profile);
  const filter = getFilter(settings.filter);
  const amount = settings.intensity / 100;
  const filterAmount = filter.id === "none" ? 0 : settings.filterAmount / 100;
  const [, , , , , grain = 0, vignette = 0, leak = 0] = look;
  const extra = (own: number | undefined, filtered: number | undefined, slider: number, scale = 1) =>
    (own ?? 0) * amount + (filtered ?? 0) * filterAmount + slider / 100 * scale;
  const { lens } = settings;
  const effect = preset.effect ? effectCodes[preset.effect] ?? 0 : 0;
  const random = settings.leakStyle === "random";
  const seed = Math.abs(Math.round(settings.seed));

  return {
    base: lookParams(look, grade, amount),
    filter: lookParams(filter.look, filter.grade, filterAmount),
    exposure: settings.exposure / 100 - (lens === "nd" ? .8 : 0),
    warmth: settings.warmth,
    grain: grain * amount + settings.isoNoise + settings.grain * .3,
    grainSize: grade.grainSize ?? 1,
    mono: look[0] === 0 && amount > .5 ? 1 : 0,
    vignette: vignette * amount + settings.vignette / 100 * 1.15,
    halation: extra(grade.halation, filter.grade?.halation, settings.halation, 1.25),
    glow: extra(preset.bloom, 0, settings.glow) + (lens === "mist" ? .55 : 0),
    sharpen: extra(grade.sharpen, filter.grade?.sharpen, settings.sharpen, 1.3),
    dust: Math.min(1, extra(grade.dust, 0, settings.dust)),
    scratches: effect === 6 ? 1 * amount : effect === 3 || effect === 4 ? .45 * amount : settings.dust > 60 ? .2 : 0,
    fringe: extra(grade.fringe, 0, settings.fringe, 1.2),
    flash: (grade.flash ?? 0) * amount,
    fade: settings.fade / 100,
    aperture: settings.apertureBlur,
    trail: settings.shutterTrail + (lens === "nd" ? 1.5 : 0),
    warp: (preset.warp ?? 0) * amount,
    leak: Math.min(.95, leak * amount + settings.leak / 110),
    leakKind: random ? seed % 4 + 1 : leakKinds.indexOf(settings.leakStyle as "classic") + 1,
    leakFlip: random ? [seed >> 2 & 1, seed >> 3 & 1] : [0, 0],
    lens: lensCodes[lens] ?? 0,
    effect,
    gel: gels[lens] ?? zero,
    gelAlt: lens === "duo" ? [.14, .38, 1] : gels[lens] ?? zero,
    gelAmount: gels[lens] ? 1 : 0,
  };
}
