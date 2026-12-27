"use client";

import { useEffect, useState } from "react";
import { Icon, IconButton, StatusDot } from "@/components/atoms";
import { FlashIndicator, TopTelemetryPill } from "@/components/molecules";
import { useCamera, useDrive } from "@/components/providers";
import { timerOptions } from "@/data/camera";
import { formatClock } from "@/lib/media";

interface CameraTopBarProps {
  onImportClick: () => void;
}

/** Flash and timer, the loaded film, import or microphone, and the menu. */
export function CameraTopBar({ onImportClick }: CameraTopBarProps) {
  const camera = useCamera();
  const drive = useDrive();
  const { recording, effects } = camera;
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!recording || recording.still) {
      setElapsedMs(0);
      return;
    }
    const update = () => setElapsedMs(performance.now() - recording.start);
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const filming = Boolean(recording && !recording.still);
  const half = (Math.floor(camera.bracket.count / 2) * camera.bracket.step).toFixed(1);
  const subtitle = recording?.still ? "Membuat klip 3D"
    : filming ? camera.preset.name
      : camera.bracketActive ? `${camera.bracket.count} foto, ±${half} EV`
        : camera.preset.profiles && camera.preset.profiles.length > 1 ? camera.profile : camera.preset.reference;

  return (
    <div className="flex h-12 shrink-0 items-center px-1">
      <div className="flex w-[92px]">
        <FlashIndicator
          mode={camera.flashMode}
          facing={camera.facing}
          hardwareTorch={camera.flashSource === "torch"}
          cameraLive={camera.live}
          disabled={camera.busy && !camera.live}
          onCycle={camera.cycleFlash}
        />
        <IconButton
          tone="ghost"
          disabled={camera.locked}
          onClick={() => {
            const next = timerOptions[(timerOptions.indexOf(effects.timer) + 1) % timerOptions.length];
            camera.setEffect("timer", next);
            camera.notify(next ? `Timer ${next} detik` : "Timer mati");
          }}
          title={effects.timer ? `Timer ${effects.timer} detik` : "Timer mati"}
          aria-label={effects.timer ? `Timer ${effects.timer} detik` : "Timer mati"}
        >
          {effects.timer ? <span className="text-[15px] font-semibold tabular-nums text-film">{effects.timer}s</span> : <Icon name="timer" className="h-5 w-5" />}
        </IconButton>
      </div>

      <TopTelemetryPill
        title={filming ? formatClock(elapsedMs) : camera.preset.name}
        subtitle={subtitle}
        recording={filming}
        disabled={camera.locked}
        onClick={() => camera.openSheet("library")}
      />

      <div className="flex w-[92px] justify-end">
        {camera.mode === "video" ? (
          <IconButton
            tone="ghost"
            disabled={camera.locked}
            onClick={() => {
              camera.setEffect("audio", !effects.audio);
              camera.notify(effects.audio ? "Video direkam tanpa suara" : "Video direkam dengan suara");
            }}
            aria-pressed={effects.audio}
            title={effects.audio ? "Mikrofon aktif" : "Mikrofon mati"}
            aria-label={effects.audio ? "Matikan mikrofon" : "Nyalakan mikrofon"}
          >
            <Icon name={effects.audio ? "mic" : "mic-off"} className={effects.audio ? "h-5 w-5 text-film" : "h-5 w-5"} />
          </IconButton>
        ) : (
          <IconButton tone="ghost" disabled={camera.locked} onClick={onImportClick} title="Impor foto" aria-label="Impor foto dari perangkat">
            <Icon name="upload" className="h-5 w-5" />
          </IconButton>
        )}
        <span className="relative">
          <IconButton tone="ghost" disabled={camera.locked} onClick={() => camera.openSheet("menu")} title="Menu" aria-label="Buka menu">
            <Icon name="more" className="h-6 w-6" />
          </IconButton>
          {drive.connected && <StatusDot tone="live" className="pointer-events-none absolute right-2 top-2" />}
        </span>
      </div>
    </div>
  );
}
