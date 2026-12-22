"use client";

import { useEffect, useState } from "react";
import { Icon, IconButton, PillButton, StatusDot } from "@/components/atoms";
import { FlashIndicator, TopTelemetryPill } from "@/components/molecules";
import { useCamera, useDrive } from "@/components/providers";
import { formatClock } from "@/lib/media";

interface CameraTopBarProps {
  onImportClick: () => void;
}

/**
 * Top camera telemetry & quick-control bar:
 * [Flash] [Foto/Video]  |  [Center BKT / Film / REC Pill]  |  [Mic or Import] [Menu ...]
 */
export function CameraTopBar({ onImportClick }: CameraTopBarProps) {
  const camera = useCamera();
  const drive = useDrive();
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!camera.recording || camera.recording.still) {
      setElapsedMs(0);
      return;
    }
    const start = camera.recording.start;
    const update = () => setElapsedMs(performance.now() - start);
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [camera.recording]);

  const halfRange = (Math.floor(camera.bracket.count / 2) * camera.bracket.step).toFixed(1);
  const isRecordingVideo = Boolean(camera.recording && !camera.recording.still);

  let pillTitle = camera.preset.name;
  let pillSubtitle = `${camera.preset.group} · ${camera.preset.reference}`;
  if (isRecordingVideo) {
    pillTitle = `REC ${formatClock(elapsedMs)}`;
    pillSubtitle = camera.preset.name;
  } else if (camera.recording?.still) {
    pillTitle = "PROSES 3D";
    pillSubtitle = camera.preset.name;
  } else if (camera.bracketActive) {
    pillTitle = "BKT";
    pillSubtitle = `±${halfRange} EV · ${camera.bracket.count} SHOTS`;
  }

  return (
    <div className="flex items-center justify-between gap-2 px-1 py-1">
      {/* Left: Flashlight (front & rear) + Foto/Video quick toggle */}
      <div className="flex items-center gap-2">
        <FlashIndicator
          mode={camera.flashMode}
          facing={camera.facing}
          hardwareTorch={camera.flashSource === "torch"}
          cameraLive={camera.live}
          disabled={camera.busy && !camera.live}
          onCycle={camera.cycleFlash}
        />

        <PillButton
          size="sm"
          active={camera.mode === "video"}
          disabled={camera.locked}
          onClick={() => camera.setMode(camera.mode === "photo" ? "video" : "photo")}
          aria-label={camera.mode === "photo" ? "Pindah ke mode Video" : "Pindah ke mode Foto"}
          title={camera.mode === "photo" ? "Mode Foto (ketuk untuk Video)" : "Mode Video (ketuk untuk Foto)"}
          className="h-10 px-3 text-[10px] tracking-[0.12em]"
        >
          {camera.mode === "photo" ? "FOTO" : "VID"}
        </PillButton>
      </div>

      {/* Center: Telemetry display (BKT / REC / Active Film Stock) */}
      <TopTelemetryPill
        title={pillTitle}
        subtitle={pillSubtitle}
        accent={camera.bracketActive}
        recording={Boolean(camera.recording)}
        disabled={camera.locked}
        onClick={() => camera.openSheet("library")}
      />

      {/* Right: Audio/Import action + More Menu */}
      <div className="flex items-center gap-2">
        {camera.mode === "video" ? (
          <IconButton
            size="md"
            active={camera.effects.audio}
            disabled={camera.locked}
            onClick={() => {
              const next = !camera.effects.audio;
              camera.setEffect("audio", next);
              camera.notify(next ? "Mikrofon video aktif" : "Mikrofon video mati");
            }}
            title={camera.effects.audio ? "Mikrofon aktif" : "Mikrofon mati"}
            aria-label={camera.effects.audio ? "Matikan mikrofon video" : "Nyalakan mikrofon video"}
          >
            <Icon name="waveform" className="h-[17px] w-[17px]" />
          </IconButton>
        ) : (
          <IconButton
            size="md"
            disabled={camera.locked}
            onClick={onImportClick}
            title="Impor foto dari perangkat"
            aria-label="Impor foto dari perangkat"
          >
            <Icon name="upload" className="h-[17px] w-[17px]" />
          </IconButton>
        )}

        <div className="relative">
          <IconButton
            size="md"
            disabled={camera.locked}
            onClick={() => camera.openSheet("menu")}
            title="Menu & Google Drive"
            aria-label="Buka menu kamera"
          >
            <Icon name="more" className="h-[18px] w-[18px]" />
          </IconButton>
          {drive.connected && (
            <StatusDot
              tone="live"
              className="pointer-events-none absolute right-0.5 top-0.5 h-2 w-2 ring-2 ring-[#090908]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
