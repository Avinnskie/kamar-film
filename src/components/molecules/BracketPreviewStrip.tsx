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

function BracketThumb({ offset, selected, disabled, onSelect, registerThumb }: {
  offset: number; selected: boolean; disabled?: boolean; onSelect: () => void; registerThumb: BracketPreviewStripProps["registerThumb"];
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    registerThumb(offset, ref.current);
    return () => registerThumb(offset, null);
  }, [offset, registerThumb]);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      className="flex min-w-0 max-w-[76px] flex-1 flex-col items-center gap-1.5 disabled:opacity-45"
    >
      <span className={cx("text-[11px] leading-none tabular-nums", selected ? "font-semibold text-film" : "text-paper")}>
        {offset === 0 ? "0" : formatEV(offset)}
      </span>
      <canvas
        ref={ref}
        width={120}
        height={90}
        aria-hidden="true"
        className={cx("aspect-[4/3] w-full rounded-md", selected ? "ring-2 ring-film" : "opacity-80")}
      />
    </button>
  );
}

/** Live preview of every bracketed exposure. */
export function BracketPreviewStrip({ offsets, selectedOffset, disabled = false, onSelect, registerThumb }: BracketPreviewStripProps) {
  if (!offsets.length) return null;
  return (
    <div role="group" aria-label="Pratinjau bracketing" className="flex w-full justify-center gap-1.5 bg-gradient-to-t from-black/85 to-transparent px-3 pb-3 pt-8">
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
  );
}
