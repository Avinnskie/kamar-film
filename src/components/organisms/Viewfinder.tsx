"use client";

import { useRef, type PointerEvent, type WheelEvent } from "react";
import { FilmCanister, Icon, PillButton } from "@/components/atoms";
import { BracketPreviewStrip, FocusReticle, PerfBadge, ZoomPillBar } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { dials } from "@/data/camera";
import { cx } from "@/lib/media";

interface ViewfinderProps {
  onImportClick: () => void;
}

interface Gesture {
  pointers: Map<number, { x: number; y: number }>;
  start: { x: number; y: number; time: number };
  moved: boolean;
  exposure: number | null;
  pinch: { distance: number; zoom: number } | null;
}

const idle = (): Gesture => ({ pointers: new Map(), start: { x: 0, y: 0, time: 0 }, moved: false, exposure: null, pinch: null });
const nearestExposure = (value: number) =>
  dials.exposure.values.reduce((best, item) => (Math.abs(item - value) < Math.abs(best - value) ? item : best));

/**
 * The print as it will be saved: the stage is resized to the exact output ratio.
 * Tap to focus and meter, drag vertically for exposure, pinch or scroll to zoom.
 */
export function Viewfinder({ onImportClick }: ViewfinderProps) {
  const camera = useCamera();
  const gesture = useRef<Gesture>(idle());
  const hasSource = camera.sourceKind !== "none";
  const opening = camera.busy && !camera.live && camera.sourceKind !== "file";

  const spread = () => {
    const [a, b] = [...gesture.current.pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const state = gesture.current;
    if (!state.pointers.size) {
      state.start = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      state.moved = false;
      state.exposure = null;
    }
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (state.pointers.size === 2) {
      state.pinch = { distance: Math.max(24, spread()), zoom: camera.camera.zoom };
      state.moved = true;
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = gesture.current;
    if (!state.pointers.has(event.pointerId)) return;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pinch && state.pointers.size === 2) {
      camera.setZoom(state.pinch.zoom * spread() / state.pinch.distance);
      return;
    }
    const dx = event.clientX - state.start.x;
    const dy = event.clientY - state.start.y;
    if (!state.moved && Math.hypot(dx, dy) > 10) {
      state.moved = true;
      if (camera.reticle && Math.abs(dy) > Math.abs(dx)) state.exposure = camera.camera.exposure;
    }
    if (state.exposure !== null) {
      camera.holdReticle();
      const next = nearestExposure(state.exposure - dy / 70);
      if (next !== camera.camera.exposure) camera.setDialValue("exposure", next);
    }
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = gesture.current;
    if (!state.pointers.delete(event.pointerId)) return;
    if (state.pointers.size < 2) state.pinch = null;
    if (event.type === "pointerup" && !state.moved && !state.pointers.size && event.timeStamp - state.start.time < 500) {
      const box = event.currentTarget.getBoundingClientRect();
      camera.focus((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
    }
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => camera.setZoom(camera.camera.zoom * Math.exp(-event.deltaY * .0022));

  return (
    <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
      {/* Kept rendered but invisible: phones stop decoding a video that is display: none. */}
      <video ref={camera.videoRef} autoPlay playsInline muted disablePictureInPicture aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute left-1/2 top-1/2 h-px w-px opacity-[0.01]" />

      <div className={cx("absolute inset-0 flex items-center justify-center", !hasSource && "invisible")}>
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onWheel={onWheel}
          className={cx("relative touch-none select-none overflow-hidden rounded-lg transition-[filter,opacity] duration-200", opening && "opacity-60 blur-md")}
        >
          <canvas ref={camera.registerPreview} aria-label="Pratinjau kamera" className="block h-full w-full" />
          {camera.effects.grid && (
            <svg aria-hidden="true" viewBox="0 0 3 3" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
              <path d="M1 0v3M2 0v3M0 1h3M0 2h3" stroke="#fff" strokeOpacity=".4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          {camera.reticle && <FocusReticle key={camera.reticle.id} x={camera.reticle.x} y={camera.reticle.y} exposure={camera.camera.exposure} />}
          {camera.shutterTick > 0 && <div key={camera.shutterTick} aria-hidden="true" className="df-curtain pointer-events-none absolute inset-0 bg-black" />}
        </div>
      </div>

      {!hasSource && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <FilmCanister preset={camera.preset} className={cx("h-28 w-[104px]", camera.busy && "animate-pulse")} />
          <h2 className="mt-5 text-xl font-semibold tracking-tight text-paper">
            {camera.busy ? "Membuka kamera" : `${camera.preset.name} terpasang`}
          </h2>
          <p role={camera.cameraError ? "alert" : undefined} className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-muted">
            {camera.cameraError || "Nyalakan kamera untuk memotret, atau cetak foto yang sudah ada dengan film ini."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <PillButton variant="solid" size="md" disabled={camera.busy} onClick={() => camera.startCamera()}>Nyalakan kamera</PillButton>
            <PillButton size="md" disabled={camera.busy} onClick={onImportClick}>Impor foto</PillButton>
          </div>
        </div>
      )}

      {hasSource && (
        <>
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
            {camera.options.stats ? <PerfBadge statsRef={camera.statsRef} /> : <span />}
            <div className={cx("flex flex-col items-end gap-2 transition-opacity", camera.status ? "opacity-0" : "pointer-events-auto")}>
              {camera.sourceKind === "file" && (
                <PillButton size="xs" className="bg-black/55" onClick={() => camera.startCamera()}>
                  <Icon name="camera" className="h-4 w-4" />
                  Kembali ke kamera
                </PillButton>
              )}
              {camera.sequenceTotal > 0 && (
                <span className="rounded-full bg-black/55 px-3 py-1.5 text-[13px] font-semibold tabular-nums text-film">
                  Frame {Math.min(camera.shotCount + 1, camera.sequenceTotal)} dari {camera.sequenceTotal}
                </span>
              )}
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2">
            <div className="pointer-events-auto relative pb-2.5">
              <ZoomPillBar zoom={camera.camera.zoom} stops={camera.zoomRange.stops} disabled={camera.busy} onChange={camera.setZoom} />
              <button
                type="button"
                disabled={camera.locked}
                aria-pressed={camera.compare}
                onClick={camera.toggleCompare}
                title="Bandingkan dengan gambar asli"
                aria-label="Bandingkan dengan gambar asli"
                className={cx(
                  "absolute left-full top-0 ml-2 flex h-11 w-11 items-center justify-center rounded-full transition-colors disabled:opacity-40",
                  camera.compare ? "bg-film text-black" : "bg-black/45 text-paper hover:bg-black/70",
                )}
              >
                <Icon name="compare" className="h-5 w-5" />
              </button>
            </div>
            {camera.bracketActive && (
              <div className="pointer-events-auto w-full">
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
              </div>
            )}
          </div>
        </>
      )}

      {camera.countdown > 0 && (
        <div role="status" aria-live="assertive" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span key={camera.countdown} className="df-sheet text-[112px] font-semibold leading-none tabular-nums text-paper [text-shadow:0_4px_32px_rgb(0_0_0/0.6)]">
            {camera.countdown}
          </span>
        </div>
      )}

      {camera.status && (
        <p role="status" aria-live="polite" className="pointer-events-none absolute left-1/2 top-3 w-max max-w-[86%] -translate-x-1/2 rounded-full bg-black/75 px-4 py-2 text-center text-[13px] text-paper">
          {camera.status}
        </p>
      )}
    </div>
  );
}
