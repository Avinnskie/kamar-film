"use client";

import { useEffect, useRef } from "react";
import { FilmCanister, Icon } from "@/components/atoms";
import type { Preset } from "@/data/types";
import { cx } from "@/lib/media";

interface FilmRailProps {
  presets: Preset[];
  selected: string;
  disabled?: boolean;
  onSelect: (preset: Preset) => void;
  onOpenRack: () => void;
}

/** Film cases lined up on a shelf; the loaded one stands proud of the row. */
export function FilmRail({ presets, selected, disabled = false, onSelect, onOpenRack }: FilmRailProps) {
  const active = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    active.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [selected]);

  return (
    <div role="group" aria-label="Pilih film" className="no-scrollbar -mx-3 flex h-20 items-end overflow-x-auto overscroll-x-contain px-3">
      <button
        type="button"
        disabled={disabled}
        onClick={onOpenRack}
        className="mr-1 flex h-[72px] w-14 shrink-0 flex-col items-center justify-end gap-2.5 text-muted transition-colors hover:text-paper disabled:opacity-40"
      >
        <Icon name="rack" className="mb-1 h-7 w-7" />
        <span className="text-[11px] leading-none">Semua</span>
      </button>
      {presets.map((preset) => {
        const loaded = preset.id === selected;
        return (
          <button
            key={preset.id}
            ref={loaded ? active : undefined}
            type="button"
            disabled={disabled}
            aria-pressed={loaded}
            title={`${preset.name}, ${preset.reference}`}
            onClick={() => onSelect(preset)}
            className={cx(
              "flex h-20 w-[86px] shrink-0 flex-col items-center justify-end gap-1.5 px-0.5 transition-opacity duration-150 disabled:pointer-events-none",
              loaded ? "opacity-100" : "opacity-60 hover:opacity-90",
            )}
          >
            <FilmCanister
              preset={preset}
              className={cx("h-[50px] w-[47px] origin-bottom transition-transform duration-200", loaded && "-translate-y-0.5 scale-[1.16]")}
            />
            <span className={cx("w-full truncate text-center text-[11px] leading-none", loaded ? "font-semibold text-film" : "text-muted")}>
              {preset.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
