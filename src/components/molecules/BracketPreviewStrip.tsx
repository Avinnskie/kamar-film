"use client";

import { useEffect, useRef } from "react";
import { formatEV } from "@/data/camera";
import { cx } from "@/lib/media";

interface BracketPreviewStripProps {
  offsets: number[];
  selectedOffset: number;
  disabled?: boolean;
  onSelect: (offset: number) => void;
  registerThumb: (offset: number, canvas: HTMLCanvasElement | null) => void;
}

function BracketThumb({
  offset,
  selected,
  disabled,
  onSelect,
  registerThumb,
}: {
  offset: number;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  registerThumb: (offset: number, canvas: HTMLCanvasElement | null) => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    registerThumb(offset, ref.current);
    return () => registerThumb(offset, null);
  }, [offset, registerThumb]);

  const label = offset === 0 ? "0" : formatEV(offset);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      className="group flex min-w-0 flex-1 flex-col items-center gap-1.5 focus-visible:outline-none disabled:opacity-45"
    >
      <span
        className={cx(
          "font-mono text-[10px] leading-none tabular-nums transition-colors",
          selected ? "font-semibold text-[#E2B86B]" : "text-white/75 group-hover:text-white",
        )}
      >
        {label}
      </span>
      <span
        className={cx(
          "relative block aspect-[16/11] w-full max-w-[74px] overflow-hidden rounded-[9px] bg-[#161513] transition-all duration-150",
          selected
            ? "ring-[1.75px] ring-[#E2B86B] shadow-[0_0_14px_rgba(226,184,107,0.32)] scale-[1.03]"
            : "ring-1 ring-white/20 opacity-80 group-hover:opacity-100 group-hover:ring-white/40",
        )}
      >
        <canvas ref={ref} width={112} height={77} className="h-full w-full object-cover" aria-hidden="true" />
      </span>
    </button>
  );
}

/** Live exposure-bracketing thumbnail strip overlaid inside the viewfinder. */
export function BracketPreviewStrip({
  offsets,
  selectedOffset,
  disabled = false,
  onSelect,
  registerThumb,
}: BracketPreviewStripProps) {
  if (!offsets.length) return null;

  return (
    <div
      role="group"
      aria-label="Pratinjau bracketing eksposur"
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pb-2.5 pt-8"
    >
      <div className="mx-auto flex max-w-[440px] items-end justify-center gap-1.5 sm:gap-2">
        {offsets.map((offset) => (
          <BracketThumb
            key={offset}
            offset={offset}
            selected={offset === selectedOffset}
            disabled={disabled}
            onSelect={() => onSelect(offset)}
            registerThumb={registerThumb}
          />
        ))}
      </div>

      {/* Precision EV tick / dot rail matching studio bracketing indicator */}
      <div aria-hidden="true" className="mx-auto mt-2 flex max-w-[380px] items-center justify-between px-3">
        {offsets.map((offset, idx) => {
          const active = offset === selectedOffset;
          return (
            <div key={offset} className="flex flex-1 items-center justify-center first:justify-start last:justify-end">
              {idx > 0 && <span className="mx-1 h-px flex-1 border-t border-dotted border-white/20" />}
              <span
                className={cx(
                  "h-1.5 w-1.5 shrink-0 rounded-full transition-all",
                  active
                    ? "scale-125 bg-[#E2B86B] shadow-[0_0_8px_rgba(226,184,107,0.85)]"
                    : "bg-white/30",
                )}
              />
              {idx < offsets.length - 1 && (
                <span className="mx-1 h-px flex-1 border-t border-dotted border-white/20" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
