"use client";

import { FilmCanister, Icon, IconButton, StatusDot } from "@/components/atoms";
import { ModeSwitcher } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { useFullscreen } from "@/hooks/useFullscreen";
import { formatClock } from "@/lib/media";
import {
  FlashControl, FlipControl, GalleryControl, MenuControl, ShutterControl, SourceControl, TimerControl, useClipClock,
} from "./CameraControls";

interface CameraRailProps {
  onImportClick: () => void;
}

/**
 * Desktop controls while the panel is hidden: one narrow column on the right,
 * so the viewfinder gets the full height of the window.
 */
export function CameraRail({ onImportClick }: CameraRailProps) {
  const camera = useCamera();
  const clip = useClipClock();
  const fullscreen = useFullscreen();
  const showPanel = () => camera.setOption("panelHidden", false);

  return (
    <section aria-label="Kontrol kamera" className="no-scrollbar flex w-[148px] shrink-0 flex-col items-center justify-between gap-5 overflow-y-auto py-4">
      <div className="grid grid-cols-2 gap-1">
        <IconButton tone="ghost" onClick={showPanel} title="Tampilkan panel film (P)" aria-label="Tampilkan panel film dan efek">
          <Icon name="panel-show" className="h-5 w-5" />
        </IconButton>
        {fullscreen.supported ? (
          <IconButton
            tone="ghost"
            onClick={fullscreen.toggle}
            title={fullscreen.active ? "Keluar dari layar penuh" : "Layar penuh"}
            aria-label={fullscreen.active ? "Keluar dari layar penuh" : "Layar penuh"}
          >
            <Icon name={fullscreen.active ? "shrink" : "expand"} className="h-5 w-5" />
          </IconButton>
        ) : <span />}
        <FlashControl />
        <TimerControl />
      </div>

      <div className="flex flex-col items-center gap-4">
        {clip !== null ? (
          <p className="flex h-10 items-center gap-2 font-mono text-[15px] font-semibold tabular-nums text-rec">
            <StatusDot tone="recording" />
            {formatClock(clip)}
          </p>
        ) : (
          <ModeSwitcher mode={camera.mode} disabled={camera.locked} onChange={camera.setMode} />
        )}
        <ShutterControl />
        <div className="flex gap-3">
          <GalleryControl />
          <FlipControl />
        </div>
      </div>

      <div className="flex w-full flex-col items-center gap-2 px-2">
        <button
          type="button"
          disabled={camera.locked}
          onClick={() => {
            camera.setTray("film");
            showPanel();
          }}
          title="Ganti film"
          className="group flex w-full flex-col items-center gap-1.5 disabled:opacity-40"
        >
          <FilmCanister preset={camera.preset} className="transition-transform duration-150 group-hover:-translate-y-0.5" />
          <span className="line-clamp-2 text-center text-[13px] font-semibold leading-tight text-film">{camera.preset.name}</span>
        </button>
        <div className="flex gap-1">
          <SourceControl onImportClick={onImportClick} />
          <MenuControl />
        </div>
      </div>
    </section>
  );
}
