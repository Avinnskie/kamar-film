"use client";

import { TopTelemetryPill } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { formatClock } from "@/lib/media";
import { FlashControl, MenuControl, SourceControl, TimerControl, useClipClock } from "./CameraControls";

interface CameraTopBarProps {
  onImportClick: () => void;
}

/** Flash and timer, the loaded film, import or microphone, and the menu. */
export function CameraTopBar({ onImportClick }: CameraTopBarProps) {
  const camera = useCamera();
  const clip = useClipClock();
  const half = (Math.floor(camera.bracket.count / 2) * camera.bracket.step).toFixed(1);
  const subtitle = camera.recording?.still ? "Membuat klip 3D"
    : clip !== null ? camera.preset.name
      : camera.bracketActive ? `${camera.bracket.count} foto, ±${half} EV`
        : camera.preset.profiles && camera.preset.profiles.length > 1 ? camera.profile : camera.preset.reference;

  return (
    <div className="flex h-12 shrink-0 items-center px-1">
      <div className="flex w-[92px]">
        <FlashControl />
        <TimerControl />
      </div>
      <TopTelemetryPill
        title={clip !== null ? formatClock(clip) : camera.preset.name}
        subtitle={subtitle}
        recording={clip !== null}
        disabled={camera.locked}
        onClick={() => camera.openSheet("library")}
      />
      <div className="flex w-[92px] justify-end">
        <SourceControl onImportClick={onImportClick} />
        <MenuControl />
      </div>
    </div>
  );
}
