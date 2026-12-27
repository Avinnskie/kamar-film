"use client";

import { useEffect, useMemo, useRef } from "react";
import { LookThumb } from "@/components/atoms";
import type { Drawable, Preset, RenderSettings } from "@/data/types";
import { cx } from "@/lib/media";
import { colorChart } from "@/lib/thumbs";

export interface ThumbOption { id: string; label: string; swatch?: string; change: Partial<RenderSettings> }

interface ThumbPickerProps {
  label: string;
  options: ThumbOption[];
  selected: string;
  disabled?: boolean;
  source: Drawable | null;
  preset: Preset;
  settings: RenderSettings;
  layout?: "rail" | "grid";
  onSelect: (id: string) => void;
}

function ThumbButton({ option, active, disabled, source, preset, settings, layout, onSelect }: {
  option: ThumbOption; active: boolean;
} & Pick<ThumbPickerProps, "disabled" | "source" | "preset" | "settings" | "layout" | "onSelect">) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const applied = useMemo(() => ({ ...settings, ...option.change }), [settings, option]);

  useEffect(() => {
    if (active && layout === "rail") ref.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active, layout]);

  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled}
      aria-pressed={active}
      onClick={() => onSelect(option.id)}
      className={cx(
        "flex shrink-0 flex-col items-center gap-1.5 transition-opacity duration-150 disabled:pointer-events-none disabled:opacity-40",
        layout === "rail" ? "w-[62px]" : "w-full",
      )}
    >
      <span
        className={cx(
          "relative block aspect-square overflow-hidden rounded-xl bg-raised transition-shadow duration-150",
          layout === "rail" ? "w-[54px]" : "w-full",
          active && "ring-2 ring-film ring-offset-2 ring-offset-black",
        )}
      >
        <LookThumb source={source ?? colorChart()} preset={preset} settings={applied} />
        {option.swatch && (
          <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 rounded-full ring-2 ring-black/60" style={{ background: option.swatch }} />
        )}
      </span>
      <span className={cx("w-full truncate text-center leading-none", layout === "rail" ? "text-[11px]" : "text-xs", active ? "font-semibold text-film" : "text-muted")}>
        {option.label}
      </span>
    </button>
  );
}

/** Picker whose choices are shown on the actual scene, not as abstract icons. */
export function ThumbPicker({ label, options, selected, layout = "rail", settings, preset, ...rest }: ThumbPickerProps) {
  // Borders and stamps are noise at this size; exposure and grain settings do not matter either.
  const { filter, filterAmount, lens, intensity, profile } = settings;
  const plain = useMemo<RenderSettings>(() => ({
    ...settings, frame: "none", stamp: false, aspect: "1:1", zoom: 1, dust: 0, leak: 0, jitter: false, apertureBlur: 0, shutterTrail: 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [filter, filterAmount, lens, intensity, profile]);
  const still = useMemo<Preset>(() => ({ ...preset, frame: undefined, stamp: false, sequence: undefined, motion: false, ratio: 1 }), [preset]);

  return (
    <div
      role="group"
      aria-label={label}
      className={layout === "rail"
        ? "no-scrollbar -mx-3 flex h-20 items-end gap-1 overflow-x-auto overscroll-x-contain px-3 pt-1"
        : "grid grid-cols-4 gap-x-3 gap-y-4 p-0.5"}
    >
      {options.map((option) => (
        <ThumbButton
          key={option.id}
          option={option}
          active={option.id === selected}
          layout={layout}
          preset={still}
          settings={plain}
          {...rest}
        />
      ))}
    </div>
  );
}
