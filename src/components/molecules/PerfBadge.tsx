"use client";

import { useEffect, useState, type RefObject } from "react";
import type { PreviewStats } from "@/hooks/useFilmPreview";

/** Live numbers from the viewfinder loop, for checking a device. */
export function PerfBadge({ statsRef }: { statsRef: RefObject<PreviewStats> }) {
  const [stats, setStats] = useState<PreviewStats>(statsRef.current);

  useEffect(() => {
    const timer = setInterval(() => setStats(statsRef.current), 500);
    return () => clearInterval(timer);
  }, [statsRef]);

  return (
    <p className="pointer-events-none rounded-lg bg-black/65 px-2.5 py-1.5 font-mono text-[11px] leading-snug tabular-nums text-paper">
      {stats.engine} {stats.fps.toFixed(0)} fps, {stats.latency.toFixed(0)} ms
      <br />
      <span className="text-muted">{stats.source} → {stats.width}×{stats.height}</span>
    </p>
  );
}
