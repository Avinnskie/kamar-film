"use client";

import { useEffect, useRef } from "react";
import { ApertureMark, DialogSheet, Icon, PillButton, StatusDot } from "@/components/atoms";
import {
  CameraDeck,
  CameraTopBar,
  DriveSheet,
  EffectsSheet,
  FilmLibraryPanel,
  GallerySheet,
  QuickMenuSheet,
  ScreenFlashOverlay,
  Viewfinder,
} from "@/components/organisms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/**
 * Primary Kamar Film workspace template:
 * - Mobile: full-viewport obsidian darkroom camera shell with bottom sheets.
 * - Desktop: balanced two-column camera console + live Film Library sidebar.
 */
export function StudioTemplate() {
  const camera = useCamera();
  const drive = useDrive();
  const gallery = useGallery();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const triggerImport = () => importInputRef.current?.click();

  // Close mobile library sheet automatically if resized to desktop where sidebar is visible.
  useEffect(() => {
    if (isDesktop && camera.sheet === "library") {
      camera.closeSheet();
    }
  }, [isDesktop, camera]);

  // Register lightweight PWA service worker.
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  // Notify when Drive OAuth callback returns a status message.
  useEffect(() => {
    if (drive.message) {
      camera.notify(drive.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drive.message]);

  // Desktop keyboard shortcuts when no sheet or input is active.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (camera.sheet) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.code === "Space") {
        event.preventDefault();
        camera.capture();
      } else if (event.key.toLowerCase() === "f") {
        camera.cycleFlash();
      } else if (event.key.toLowerCase() === "b" && camera.bracketAvailable) {
        camera.toggleBracket();
      } else if (event.key.toLowerCase() === "g") {
        camera.setEffect("grid", !camera.effects.grid);
      } else if (event.key.toLowerCase() === "c" && camera.sourceKind !== "none") {
        camera.toggleCompare();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [camera]);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#090908] text-[#F5F3EE]">
      {/* Front-camera / fallback Retina Flash & Ring Light illumination */}
      <ScreenFlashOverlay />

      {/* Hidden real photo importer */}
      <input
        ref={importInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) camera.importPhoto(file);
        }}
      />

      <div className="mx-auto flex h-full w-full max-w-[520px] flex-col px-3 [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] [padding-top:max(0.5rem,env(safe-area-inset-top))] lg:max-w-[1320px] lg:px-6 lg:py-4">
        {/* Desktop Studio Header */}
        <header className="hidden items-center justify-between pb-3.5 lg:flex">
          <div className="flex items-center gap-2.5">
            <ApertureMark className="h-6 w-6 text-[#F5F3EE]" />
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-[15px] font-semibold tracking-tight text-[#F5F3EE]">Kamar Film</h1>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#7A766E]">
                Kamera Analog
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PillButton size="sm" variant="outline" disabled={camera.locked} onClick={triggerImport}>
              <Icon name="upload" className="h-3.5 w-3.5" />
              Impor Foto
            </PillButton>

            <PillButton
              size="sm"
              variant="outline"
              disabled={Boolean(camera.recording)}
              onClick={() => {
                if (gallery.latest) gallery.open(gallery.latest.id);
                camera.openSheet("gallery");
              }}
            >
              <Icon name="gallery" className="h-3.5 w-3.5" />
              Galeri
              {gallery.shots.length > 0 && (
                <span className="rounded-full bg-[#E2B86B]/20 px-1.5 py-0.5 text-[9px] text-[#E2B86B] tabular-nums">
                  {gallery.shots.length}
                </span>
              )}
            </PillButton>

            <PillButton
              size="sm"
              variant="outline"
              active={drive.connected}
              onClick={() => camera.openSheet("drive")}
            >
              <StatusDot tone={drive.connected ? "live" : "muted"} />
              Google Drive
            </PillButton>
          </div>
        </header>

        {/* Main Studio Grid */}
        <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_368px] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_396px]">
          {/* Primary Camera Console */}
          <section
            aria-label="Kamera utama"
            className="flex min-h-0 flex-col lg:rounded-[28px] lg:border lg:border-white/[0.08] lg:bg-[#0E0E0C] lg:p-3.5 lg:shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
          >
            <CameraTopBar onImportClick={triggerImport} />
            <div className="mt-1.5 flex min-h-0 flex-1 flex-col">
              <Viewfinder onImportClick={triggerImport} />
            </div>
            <CameraDeck />
          </section>

          {/* Desktop Persistent Film Library Sidebar */}
          <aside
            aria-label="Rak film"
            className="hidden min-h-0 flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0E0E0C] shadow-[0_24px_70px_rgba(0,0,0,0.55)] lg:flex"
          >
            <FilmLibraryPanel />
          </aside>
        </main>
      </div>

      {/* Mobile Film Library Sheet */}
      {!isDesktop && (
        <DialogSheet
          open={camera.sheet === "library"}
          size="md"
          title="Rak Film"
          subtitle={`${camera.preset.name} · ${camera.preset.reference}`}
          onClose={camera.closeSheet}
        >
          <FilmLibraryPanel compactHeader onPick={camera.closeSheet} />
        </DialogSheet>
      )}

      {/* Modal Sheets */}
      <EffectsSheet />
      <GallerySheet />
      <DriveSheet />
      <QuickMenuSheet onImportClick={triggerImport} />
    </div>
  );
}
