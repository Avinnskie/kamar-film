"use client";

import { useEffect, useRef } from "react";
import type { Drawable, Preset, RenderSettings } from "@/data/types";
import { render } from "@/lib/film";
import { queueThumb } from "@/lib/thumbs";
import { cx } from "@/lib/media";

interface LookThumbProps {
  source: Drawable | null;
  preset: Preset;
  settings: RenderSettings;
  width?: number;
  height?: number;
  className?: string;
}

/** Small print of the current scene through a given film, filter or lens. */
export function LookThumb({ source, preset, settings, width = 128, height = 128, className }: LookThumbProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !source) return;
    return queueThumb(canvas, () => {
      const shots = preset.sequence ? Array<Drawable>(preset.sequence).fill(source) : [];
      render(canvas, source, preset, settings, { shots });
    });
  }, [source, preset, settings]);

  return <canvas ref={ref} width={width} height={height} aria-hidden="true" className={cx("block h-full w-full object-cover", className)} />;
}
