"use client";

import { useMemo, type CSSProperties } from "react";
import { FilmCanister, LookThumb } from "@/components/atoms";
import { cameraDefaults, effectDefaults } from "@/data/camera";
import type { Drawable, Preset } from "@/data/types";
import { renderSettings } from "@/lib/exposure";
import { cx } from "@/lib/media";

interface FilmStockCardProps {
  preset: Preset;
  selected: boolean;
  disabled?: boolean;
  thumbSource: Drawable | null;
  onSelect: () => void;
}

function trait(preset: Preset) {
  if (preset.motion) return "3D bergerak";
  if (preset.burst) return `${preset.sequence} foto beruntun`;
  if (preset.sequence) return `${preset.sequence} frame`;
  if (preset.ratio && preset.ratio >= 2) return "Lebar";
  return "";
}

/** One film on the rack: its packaging next to a real print of the current scene. */
export function FilmStockCard({ preset, selected, disabled = false, thumbSource, onSelect }: FilmStockCardProps) {
  const settings = useMemo(() => renderSettings(effectDefaults, cameraDefaults, false, preset.profiles?.[0] ?? ""), [preset]);
  const note = trait(preset);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      className="group flex select-none flex-col text-left transition-transform duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40"
    >
      <span
        className={cx(
          "relative block aspect-[4/3] w-full overflow-hidden rounded-xl",
          selected ? "ring-2 ring-offset-2 ring-offset-body" : "",
        )}
        style={{ "--tw-ring-color": preset.color, background: `color-mix(in srgb, ${preset.color} 26%, #1c1c20)` } as CSSProperties}
      >
        {thumbSource ? (
          <>
            <LookThumb source={thumbSource} preset={preset} settings={settings} width={224} height={168} />
            <FilmCanister preset={preset} className="absolute -bottom-1.5 left-1 h-12 w-11 [filter:drop-shadow(0_2px_4px_rgb(0_0_0/0.55))]" />
          </>
        ) : (
          <FilmCanister preset={preset} className="absolute inset-0 m-auto h-[72%] w-auto transition-transform duration-200 group-hover:-translate-y-0.5" />
        )}
        {preset.isNew && (
          <span className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold text-black" style={{ background: preset.color }}>Baru</span>
        )}
      </span>
      <span className={cx("mt-2 truncate text-[13px] font-semibold leading-tight", selected ? "text-film" : "text-paper")}>{preset.name}</span>
      <span className="mt-0.5 truncate text-xs text-faint">{note || preset.reference}</span>
    </button>
  );
}
