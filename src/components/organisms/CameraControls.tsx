"use client";

import { useEffect, useState } from "react";
import { Icon, IconButton, StatusDot } from "@/components/atoms";
import { FlashIndicator, GalleryThumbButton, ShutterButton } from "@/components/molecules";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { timerOptions } from "@/data/camera";

/* Single controls wired to the camera, shared by the bar layout and the full-height layout. */

/** Milliseconds since the current clip started, or null when not filming. */
export function useClipClock() {
  const { recording } = useCamera();
  const start = recording && !recording.still ? recording.start : null;
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (start === null) return;
    const update = () => setElapsed(performance.now() - start);
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [start]);

  return start === null ? null : elapsed;
}

export function FlashControl() {
  const camera = useCamera();
  return (
    <FlashIndicator
      mode={camera.flashMode}
      facing={camera.facing}
      hardwareTorch={camera.flashSource === "torch"}
      cameraLive={camera.live}
      disabled={camera.busy && !camera.live}
      onCycle={camera.cycleFlash}
    />
  );
}

export function TimerControl() {
  const camera = useCamera();
  const { timer } = camera.effects;
  const label = timer ? `Timer ${timer} detik` : "Timer mati";
  return (
    <IconButton
      tone="ghost"
      disabled={camera.locked}
      onClick={() => {
        const next = timerOptions[(timerOptions.indexOf(timer) + 1) % timerOptions.length];
        camera.setEffect("timer", next);
        camera.notify(next ? `Timer ${next} detik` : "Timer mati");
      }}
      title={label}
      aria-label={label}
    >
      {timer ? <span className="text-[15px] font-semibold tabular-nums text-film">{timer}s</span> : <Icon name="timer" className="h-5 w-5" />}
    </IconButton>
  );
}

/** Microphone while filming, photo import otherwise. */
export function SourceControl({ onImportClick }: { onImportClick: () => void }) {
  const camera = useCamera();
  const { audio } = camera.effects;
  if (camera.mode === "photo") {
    return (
      <IconButton tone="ghost" disabled={camera.locked} onClick={onImportClick} title="Impor foto" aria-label="Impor foto dari perangkat">
        <Icon name="upload" className="h-5 w-5" />
      </IconButton>
    );
  }
  return (
    <IconButton
      tone="ghost"
      disabled={camera.locked}
      onClick={() => {
        camera.setEffect("audio", !audio);
        camera.notify(audio ? "Video direkam tanpa suara" : "Video direkam dengan suara");
      }}
      aria-pressed={audio}
      title={audio ? "Mikrofon aktif" : "Mikrofon mati"}
      aria-label={audio ? "Matikan mikrofon" : "Nyalakan mikrofon"}
    >
      <Icon name={audio ? "mic" : "mic-off"} className={audio ? "h-5 w-5 text-film" : "h-5 w-5"} />
    </IconButton>
  );
}

export function MenuControl() {
  const camera = useCamera();
  const drive = useDrive();
  return (
    <span className="relative">
      <IconButton tone="ghost" disabled={camera.locked} onClick={() => camera.openSheet("menu")} title="Menu" aria-label="Buka menu">
        <Icon name="more" className="h-6 w-6" />
      </IconButton>
      {drive.connected && <StatusDot tone="live" className="pointer-events-none absolute right-2 top-2" />}
    </span>
  );
}

export function GalleryControl() {
  const camera = useCamera();
  const gallery = useGallery();
  return (
    <GalleryThumbButton
      latest={gallery.latest}
      count={gallery.shots.length}
      pending={camera.pending}
      disabled={Boolean(camera.recording)}
      onClick={() => {
        if (gallery.latest) gallery.open(gallery.latest.id);
        camera.openSheet("gallery");
      }}
    />
  );
}

export function ShutterControl() {
  const camera = useCamera();
  const counting = camera.countdown > 0;
  const canShoot = counting || (camera.recording
    ? !camera.recording.still
    : !camera.busy && camera.sourceKind !== "none" && (camera.mode === "photo" || camera.live));
  return <ShutterButton mode={camera.mode} recording={Boolean(camera.recording)} counting={counting} disabled={!canShoot} onPress={camera.capture} />;
}

export function FlipControl() {
  const camera = useCamera();
  return (
    <IconButton
      size="lg"
      disabled={!camera.live || camera.locked || !camera.canFlip}
      onClick={camera.flip}
      title={camera.facing === "user" ? "Pindah ke kamera belakang" : "Pindah ke kamera depan"}
      aria-label="Balik kamera depan dan belakang"
    >
      <Icon name="flip" className="h-[22px] w-[22px]" />
    </IconButton>
  );
}
