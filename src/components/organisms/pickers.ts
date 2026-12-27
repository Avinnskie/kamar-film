import type { ThumbOption } from "@/components/molecules";
import { effectDefaults, effectSliders, lensOptions } from "@/data/camera";
import { colorFilters } from "@/data/filters";
import type { EffectSettings } from "@/data/types";

/* Option lists shared by the mobile tray and the desktop sidebar. */

export const filterThumbs: ThumbOption[] = colorFilters.map(({ id, name }) => ({ id, label: name, change: { filter: id } }));

const lenses = (group: "Lensa" | "Flash warna"): ThumbOption[] => lensOptions
  .filter((option) => option.group === group)
  .map(({ value, label, swatch }) => ({ id: value, label, swatch, change: { lens: value } }));

export const lensThumbs = lenses("Lensa");
export const gelThumbs = lenses("Flash warna");

export const slidersTouched = (effects: EffectSettings) =>
  effectSliders.some(({ key }) => effects[key] !== effectDefaults[key]);

export const formatSlider = (value: number, min: number) => (min < 0 && value > 0 ? `+${value}` : String(value));
