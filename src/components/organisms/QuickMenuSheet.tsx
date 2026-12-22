"use client";

import { DialogSheet, Icon, PillButton, StatusDot, ToggleSwitch } from "@/components/atoms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { timerOptions } from "@/data/camera";

interface QuickMenuSheetProps {
  onImportClick: () => void;
}

/** Clean secondary menu sheet for Drive sync, photo import, grid, timer, and camera restart. */
export function QuickMenuSheet({ onImportClick }: QuickMenuSheetProps) {
  const camera = useCamera();
  const drive = useDrive();
  const gallery = useGallery();

  return (
    <DialogSheet
      open={camera.sheet === "menu"}
      size="sm"
      title="Menu Kamera"
      subtitle="Kamar Film Studio"
      onClose={camera.closeSheet}
    >
      <div className="flex flex-col gap-3">
        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              camera.closeSheet();
              onImportClick();
            }}
            className="flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
          >
            <Icon name="upload" className="h-4 w-4 text-[#E2B86B]" />
            <span className="text-xs font-medium text-[#ECE8DF]">Impor Foto</span>
          </button>

          <button
            type="button"
            onClick={() => camera.openSheet("drive")}
            className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
          >
            <span className="flex items-center gap-2">
              <Icon name="cloud" className="h-4 w-4 text-[#E2B86B]" />
              <span className="text-xs font-medium text-[#ECE8DF]">Drive</span>
            </span>
            <StatusDot tone={drive.connected ? "live" : "muted"} />
          </button>

          <button
            type="button"
            onClick={() => {
              if (gallery.latest) gallery.open(gallery.latest.id);
              camera.openSheet("gallery");
            }}
            className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
          >
            <span className="flex items-center gap-2">
              <Icon name="gallery" className="h-4 w-4 text-[#E2B86B]" />
              <span className="text-xs font-medium text-[#ECE8DF]">Galeri</span>
            </span>
            <span className="font-mono text-[10px] text-[#8E8A82] tabular-nums">
              {gallery.shots.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              camera.closeSheet();
              camera.startCamera();
            }}
            className="flex items-center gap-2.5 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-3 text-left transition hover:border-white/20 hover:bg-white/[0.06]"
          >
            <Icon name="camera" className="h-4 w-4 text-[#E2B86B]" />
            <span className="text-xs font-medium text-[#ECE8DF]">
              {camera.live ? "Muat Ulang" : "Buka Kamera"}
            </span>
          </button>
        </div>

        {/* Self-timer */}
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
          <span className="flex items-center gap-2 text-xs text-[#DDD9D0]">
            <Icon name="timer" className="h-4 w-4 text-[#9A958B]" />
            Timer Jepret
          </span>
          <div className="flex gap-1">
            {timerOptions.map((sec) => (
              <PillButton
                key={sec}
                size="xs"
                variant="subtle"
                active={camera.effects.timer === sec}
                onClick={() => camera.setEffect("timer", sec)}
              >
                {sec === 0 ? "Mati" : `${sec}d`}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Essential toggles */}
        {drive.connected && (
          <ToggleSwitch
            label="Auto-simpan ke Google Drive"
            description={drive.email || "Folder Kamar Film"}
            checked={drive.autoUpload}
            onChange={drive.setAutoUpload}
          />
        )}
        <ToggleSwitch
          label="Grid komposisi"
          checked={camera.effects.grid}
          onChange={(value) => camera.setEffect("grid", value)}
        />
        <ToggleSwitch
          label="Cap tanggal analog"
          checked={camera.effects.stamp}
          onChange={(value) => camera.setEffect("stamp", value)}
        />
        <ToggleSwitch
          label="Mikrofon video"
          checked={camera.effects.audio}
          onChange={(value) => camera.setEffect("audio", value)}
        />
      </div>
    </DialogSheet>
  );
}
