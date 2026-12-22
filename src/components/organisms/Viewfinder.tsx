"use client";

import { useEffect, useState } from "react";
import { ApertureMark, Icon, PillButton, StatusDot } from "@/components/atoms";
import { BracketPreviewStrip, ZoomPillBar } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { cx } from "@/lib/media";

interface ViewfinderProps {
  onImportClick: () => void;
}

/**
 * Primary optical viewfinder canvas:
 * - Real live MediaDevices feed or real imported image (zero dummy sample photo)
 * - Rule-of-thirds grid, countdown, shutter blink, zoom pills, original compare,
 *   and live exposure bracketing strip.
 */
export function Viewfinder({ onImportClick }: ViewfinderProps) {
  const camera = useCamera();
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!camera.shutterTick) return;
    setBlink(true);
    const timer = setTimeout(() => setBlink(false), 110);
    return () => clearTimeout(timer);
  }, [camera.shutterTick]);

  const hasSource = camera.sourceKind !== "none";
  const sourceLabel = camera.live
    ? camera.facing === "user"
      ? "DEPAN"
      : "BELAKANG"
    : camera.sourceKind === "file"
      ? "IMPOR"
      : "";

  const torchBadge =
    camera.live && camera.flashMode === "torch"
      ? camera.flashSource === "torch"
        ? "SENTER LED"
        : "LAMPU LAYAR"
      : null;

  return (
    <div
      className={cx(
        "relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-[24px]",
        "border border-white/[0.09] bg-[#0B0B0A] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.03)]",
      )}
    >
      {/* Hidden source video element fed into the film canvas engine */}
      <video ref={camera.videoRef} autoPlay playsInline muted className="hidden" />

      {/* Live graded preview canvas */}
      <canvas
        ref={camera.registerPreview}
        aria-label="Pratinjau kamera Kamar Film"
        className={cx("h-full w-full object-contain", !hasSource && "hidden")}
      />

      {/* Empty camera state — authentic darkroom viewfinder reticle, zero dummy photo */}
      {!hasSource && (
        <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
          {/* Precision optical corner brackets */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-5">
            <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-white/20" />
            <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-white/20" />
            <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/20" />
            <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/20" />
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.03] text-[#E6E2DA]">
            <ApertureMark className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-[15px] font-medium tracking-tight text-[#F5F3EE]">
            {camera.busy ? "Membuka kamera…" : "Kamera siap digunakan"}
          </h2>

          <p className="mt-1.5 max-w-[280px] text-xs leading-relaxed text-[#8B867D]">
            {camera.cameraError
              ? camera.cameraError
              : "Aktifkan kamera depan atau belakang, atau impor foto dari perangkat untuk menerapkan preset film."}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <PillButton
              variant="solid"
              size="md"
              disabled={camera.busy}
              onClick={() => camera.startCamera()}
            >
              <Icon name="camera" className="h-4 w-4" />
              {camera.busy ? "Menghubungkan…" : "Aktifkan Kamera"}
            </PillButton>

            <PillButton
              variant="outline"
              size="md"
              disabled={camera.busy}
              onClick={onImportClick}
            >
              <Icon name="upload" className="h-4 w-4" />
              Impor Foto
            </PillButton>
          </div>
        </div>
      )}

      {/* Rule-of-thirds grid overlay */}
      {hasSource && camera.effects.grid && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/20" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/20" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/20" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/20" />
        </div>
      )}

      {/* Subtle top HUD badges inside viewfinder */}
      {hasSource && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-black/55 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-[#ECE8DF] backdrop-blur-md">
              <StatusDot tone={camera.live ? "live" : "accent"} />
              {sourceLabel}
            </span>

            {torchBadge && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E2B86B]/55 bg-[#E2B86B]/20 px-2.5 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#F7DA97] backdrop-blur-md">
                <StatusDot tone="accent" />
                {torchBadge}
              </span>
            )}

            {camera.sourceKind === "file" && (
              <button
                type="button"
                onClick={() => camera.startCamera()}
                className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-[#DDD9D0] backdrop-blur-md transition hover:border-white/35 hover:text-white"
              >
                <Icon name="camera" className="h-3 w-3" />
                Buka Kamera
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {camera.sequenceTotal > 0 && (
              <span className="rounded-full border border-[#E2B86B]/50 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#E2B86B] tabular-nums backdrop-blur-md">
                FRAME {Math.min(camera.shotCount + 1, camera.sequenceTotal)}/{camera.sequenceTotal}
              </span>
            )}

            <button
              type="button"
              disabled={camera.locked}
              aria-pressed={camera.compare}
              onClick={camera.toggleCompare}
              className={cx(
                "rounded-full border px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.12em] backdrop-blur-md transition-all",
                "disabled:pointer-events-none disabled:opacity-40",
                camera.compare
                  ? "border-[#E2B86B]/85 bg-[#E2B86B]/20 text-[#E2B86B]"
                  : "border-white/[0.14] bg-black/55 text-white/80 hover:border-white/30 hover:text-white",
              )}
            >
              {camera.compare ? "ASLI" : "BANDING"}
            </button>
          </div>
        </div>
      )}

      {/* Floating zoom selector */}
      {hasSource && (
        <div
          className={cx(
            "pointer-events-auto absolute left-1/2 z-20 -translate-x-1/2 transition-all duration-200",
            camera.bracketActive ? "bottom-[106px] sm:bottom-[114px]" : "bottom-3",
          )}
        >
          <ZoomPillBar
            zoom={camera.camera.zoom}
            disabled={camera.locked}
            onChange={(value) => camera.setDialValue("zoom", value)}
          />
        </div>
      )}

      {/* Live exposure bracketing preview strip (inside bottom of viewfinder) */}
      {hasSource && camera.bracketActive && (
        <BracketPreviewStrip
          offsets={camera.offsets}
          selectedOffset={camera.bracketOffset}
          disabled={camera.locked}
          onSelect={(offset) => {
            camera.setBracketOffset(offset);
            if (camera.compare) camera.toggleCompare();
          }}
          registerThumb={camera.registerBracketThumb}
        />
      )}

      {/* Self-timer countdown overlay */}
      {camera.countdown > 0 && (
        <div
          role="status"
          aria-live="assertive"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/35 backdrop-blur-[2px]"
        >
          <span className="font-mono text-7xl font-light tracking-tight text-[#F5F3EE] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            {camera.countdown}
          </span>
        </div>
      )}

      {/* Mechanical shutter blink feedback */}
      {blink && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 bg-black/75" />
      )}

      {/* Transient toast notification inside viewfinder */}
      {camera.status && (
        <div
          role="status"
          aria-live="polite"
          className={cx(
            "pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/15 bg-black/80 px-3.5 py-1.5 text-center font-mono text-[11px] text-[#F5F3EE] shadow-lg backdrop-blur-md",
            camera.bracketActive ? "top-12" : "top-12",
          )}
        >
          {camera.status}
        </div>
      )}
    </div>
  );
}
