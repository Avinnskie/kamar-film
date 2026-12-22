"use client";

import { useEffect, useRef } from "react";
import { cameraDefaults, effectDefaults } from "@/data/camera";
import type { Drawable, Preset } from "@/data/types";
import { renderSettings } from "@/lib/exposure";
import { render } from "@/lib/film";
import { cx } from "@/lib/media";

interface FilmStockCardProps {
  preset: Preset;
  selected: boolean;
  disabled?: boolean;
  thumbSource: Drawable | null;
  onSelect: () => void;
}

const previewRenderSet = renderSettings(effectDefaults, cameraDefaults, false, "");

/** Derives a visual emulsion swatch gradient directly from the preset's real color-grading look. */
function emulsionGradient(preset: Preset) {
  const [sat, contrast, lift, warmth, tint] = preset.look;
  if (sat === 0) {
    const low = Math.max(8, Math.min(48, 22 + lift));
    const high = Math.max(140, Math.min(235, 195 + (contrast - 1) * 45));
    return `linear-gradient(135deg, rgb(${low},${low},${low}) 0%, rgb(${Math.round((low + high) / 2)},${Math.round((low + high) / 2)},${Math.round((low + high) / 2)}) 58%, rgb(${high},${high},${high}) 100%)`;
  }
  const r1 = Math.max(15, Math.min(240, Math.round(52 + lift * 1.4 + warmth * 2.1 + tint * 1.2)));
  const g1 = Math.max(15, Math.min(240, Math.round(50 + lift * 1.3 - tint * 1.6)));
  const b1 = Math.max(15, Math.min(240, Math.round(58 + lift * 1.2 - warmth * 2.1)));

  const r2 = Math.max(40, Math.min(248, Math.round(168 + warmth * 2.6 + (sat - 1) * 35)));
  const g2 = Math.max(40, Math.min(248, Math.round(148 + warmth * 0.7 - tint * 1.9)));
  const b2 = Math.max(40, Math.min(248, Math.round(132 - warmth * 2.4 + (sat - 1) * 20)));

  return `linear-gradient(135deg, rgb(${r1},${g1},${b1}) 0%, rgb(${r2},${g2},${b2}) 100%)`;
}

function stockBadge(preset: Preset) {
  if (preset.motion) return "3D";
  if (preset.burst) return `${preset.sequence}× BURST`;
  if (preset.sequence) return `${preset.sequence} FRAME`;
  if (preset.ratio && preset.ratio >= 2) return "WIDE";
  if (preset.ratio === 1) return "1:1";
  if (preset.frame === "instant") return "INSTAN";
  return preset.group;
}

export function FilmStockCard({
  preset,
  selected,
  disabled = false,
  thumbSource,
  onSelect,
}: FilmStockCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !thumbSource) return;
    const shots = preset.sequence ? Array(preset.sequence).fill(thumbSource) : [];
    render(canvas, thumbSource, preset, previewRenderSet, { shots });
  }, [preset, thumbSource]);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      className={cx(
        "group flex flex-col overflow-hidden rounded-2xl border p-1.5 text-left transition-all duration-150",
        "select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E2B86B]/70",
        selected
          ? "border-[#E2B86B]/85 bg-[#E2B86B]/[0.09] shadow-[0_0_20px_rgba(226,184,107,0.12)]"
          : "border-white/[0.08] bg-white/[0.025] hover:border-white/[0.18] hover:bg-white/[0.05]",
      )}
    >
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[11px] bg-[#161513]">
        {thumbSource ? (
          <canvas
            ref={canvasRef}
            width={168}
            height={112}
            aria-hidden="true"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            style={{ background: emulsionGradient(preset) }}
            className="relative flex h-full w-full flex-col justify-between p-2.5"
          >
            <span className="self-end rounded bg-black/45 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-white/85 backdrop-blur-sm">
              {stockBadge(preset)}
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90 drop-shadow">
              {preset.reference}
            </span>
          </div>
        )}

        {thumbSource && (
          <span className="absolute right-1.5 top-1.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-white/85 backdrop-blur-sm">
            {stockBadge(preset)}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex flex-col px-1 pb-0.5">
        <span
          className={cx(
            "truncate text-[12px] font-medium leading-tight",
            selected ? "text-[#E2B86B]" : "text-[#ECE8DF]",
          )}
        >
          {preset.name}
        </span>
        <span className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.11em] text-[#7A766E]">
          {preset.reference}
        </span>
      </div>
    </button>
  );
}
