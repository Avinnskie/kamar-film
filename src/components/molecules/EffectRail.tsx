"use client";

import { Icon } from "@/components/atoms";
import { effectDefaults, effectSliders } from "@/data/camera";
import type { EffectSettings } from "@/data/types";
import { cx } from "@/lib/media";

interface EffectRailProps {
  effects: EffectSettings;
  active: string;
  disabled?: boolean;
  onSelect: (key: string) => void;
  onOpenAll: () => void;
}

const RADIUS = 21;
const LENGTH = 2 * Math.PI * RADIUS;

/** Round knobs: the ring shows how far each effect is turned up. */
export function EffectRail({ effects, active, disabled = false, onSelect, onOpenAll }: EffectRailProps) {
  return (
    <div role="group" aria-label="Pilih efek" className="no-scrollbar -mx-3 flex h-20 items-end gap-0.5 overflow-x-auto overscroll-x-contain px-3">
      {effectSliders.map(({ key, label, min, max }) => {
        const value = effects[key];
        const selected = key === active;
        const touched = value !== effectDefaults[key];
        const share = min < 0 ? Math.abs(value) / max : value / max;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            aria-label={`${label}: ${value}`}
            onClick={() => onSelect(key)}
            className="flex w-[62px] shrink-0 flex-col items-center gap-1.5 disabled:pointer-events-none disabled:opacity-40"
          >
            <span className="relative flex h-[50px] w-[50px] items-center justify-center">
              <svg viewBox="0 0 50 50" aria-hidden="true" className="absolute inset-0 -rotate-90">
                <circle cx="25" cy="25" r={RADIUS} fill={selected ? "#26262a" : "none"} stroke="#3a3a40" strokeWidth="2.5" />
                <circle
                  cx="25" cy="25" r={RADIUS} fill="none" strokeWidth="2.5" strokeLinecap="round"
                  stroke={touched || key === "intensity" ? "var(--film)" : "transparent"}
                  strokeDasharray={`${LENGTH * share} ${LENGTH}`}
                />
              </svg>
              <span className={cx("relative text-[13px] font-semibold tabular-nums", touched ? "text-film" : selected ? "text-paper" : "text-muted")}>
                {value}
              </span>
            </span>
            <span className={cx("w-full truncate text-center text-[11px] leading-none", selected ? "font-semibold text-paper" : "text-muted")}>{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        disabled={disabled}
        onClick={onOpenAll}
        className="flex w-[62px] shrink-0 flex-col items-center gap-1.5 text-muted transition-colors hover:text-paper disabled:opacity-40"
      >
        <span className="flex h-[50px] w-[50px] items-center justify-center"><Icon name="more" className="h-6 w-6" /></span>
        <span className="text-[11px] leading-none">Lainnya</span>
      </button>
    </div>
  );
}
