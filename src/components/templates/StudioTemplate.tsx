"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { DialogSheet, DiscMark, PillButton, StatusDot } from "@/components/atoms";
import {
  CameraDeck, CameraRail, CameraTopBar, DriveSheet, EffectsSheet, FilmLibraryPanel, GallerySheet, QuickMenuSheet,
  ScreenFlashOverlay, StudioSidebar, Viewfinder,
} from "@/components/organisms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { brand } from "@/data/brand";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cx } from "@/lib/media";

/** Offline support in production only; in development a cached bundle would hide code changes. */
function useServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      // Browsers postpone their own update check while the camera keeps the page busy.
      navigator.serviceWorker.register("/sw.js").then((registration) => registration.update()).catch(() => undefined);
      return;
    }
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => registrations.forEach((registration) => registration.unregister()))
      .catch(() => undefined);
  }, []);
}

/**
 * One screen: viewfinder, then controls. On wide screens the film rack and
 * effects move into a sidebar that can be hidden, which hands the whole window
 * to the viewfinder. The accent colour is the label of the loaded film.
 */
export function StudioTemplate() {
  const camera = useCamera();
  const drive = useDrive();
  const gallery = useGallery();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const triggerImport = () => importInputRef.current?.click();
  const immersive = isDesktop && camera.options.panelHidden;

  useServiceWorker();

  // The rack and effects are part of the sidebar on desktop, so their sheets are redundant there.
  const { sheet, closeSheet, setTray, setOption } = camera;
  useEffect(() => {
    if (!isDesktop || (sheet !== "library" && sheet !== "effects")) return;
    setTray(sheet === "library" ? "film" : "effects");
    setOption("panelHidden", false);
    closeSheet();
  });

  // Notify when Drive OAuth callback returns a status message.
  useEffect(() => {
    if (drive.message) camera.notify(drive.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drive.message]);

  // Keyboard shortcuts when no sheet or input is active.
  const cameraRef = useRef(camera);
  useEffect(() => { cameraRef.current = camera; });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const current = cameraRef.current;
      if (current.sheet || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName ?? "";
      const key = event.key.toLowerCase();
      if (key === "v" && tag !== "SELECT") current.setMode(current.mode === "photo" ? "video" : "photo");
      else if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      else if (event.code === "Space" && tag !== "BUTTON") {
        event.preventDefault();
        current.capture();
      } else if (key === "f") current.cycleFlash();
      else if (key === "b" && current.bracketAvailable) current.toggleBracket();
      else if (key === "p") current.setOption("panelHidden", !current.options.panelHidden);
      else if (key === "g") current.setEffect("grid", !current.effects.grid);
      else if (key === "c" && current.sourceKind !== "none") current.toggleCompare();
      else if (key === "arrowright" || key === "arrowleft") {
        const index = current.presets.indexOf(current.preset) + (key === "arrowright" ? 1 : -1);
        const next = current.presets[(index + current.presets.length) % current.presets.length];
        if (!current.locked) current.selectPreset(next);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div style={{ "--film": camera.preset.color } as CSSProperties} className="relative flex h-dvh w-full flex-col overflow-hidden bg-black text-paper">
      <ScreenFlashOverlay />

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

      <div
        className={cx(
          "mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col [padding-bottom:max(0.5rem,env(safe-area-inset-bottom))] [padding-left:env(safe-area-inset-left)] [padding-right:env(safe-area-inset-right)] [padding-top:env(safe-area-inset-top)]",
          immersive ? "lg:max-w-none lg:pb-0" : "lg:max-w-[1440px] lg:px-5 lg:pb-5",
        )}
      >
        <header className={cx("hidden h-16 shrink-0 items-center justify-between", !immersive && "lg:flex")}>
          <div className="flex items-center gap-3">
            <DiscMark className="text-paper" />
            <h1 className="text-lg font-semibold tracking-tight">{brand.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <PillButton disabled={camera.locked} onClick={triggerImport}>Impor foto</PillButton>
            <PillButton
              disabled={Boolean(camera.recording)}
              onClick={() => {
                if (gallery.latest) gallery.open(gallery.latest.id);
                camera.openSheet("gallery");
              }}
            >
              Galeri
              {gallery.shots.length > 0 && <span className="tabular-nums text-film">{gallery.shots.length}</span>}
            </PillButton>
            {drive.owner && (
              <PillButton onClick={() => camera.openSheet("drive")}>
                <StatusDot tone={drive.connected ? "live" : "muted"} />
                Google Drive
              </PillButton>
            )}
          </div>
        </header>

        {/* The viewfinder keeps its place in the tree in both layouts, so toggling never restarts the camera. */}
        <main className={cx("grid min-h-0 flex-1 grid-cols-1 gap-5", !immersive && "lg:grid-cols-[minmax(0,1fr)_400px]")}>
          <section aria-label="Kamera" className={cx("flex min-h-0", immersive ? "flex-row" : "flex-col")}>
            {!immersive && <CameraTopBar onImportClick={triggerImport} />}
            <Viewfinder onImportClick={triggerImport} />
            {immersive
              ? <CameraRail onImportClick={triggerImport} />
              : <div className="lg:mx-auto lg:w-full lg:max-w-[620px]"><CameraDeck /></div>}
          </section>
          {!immersive && <StudioSidebar />}
        </main>
      </div>

      {!isDesktop && (
        <DialogSheet open={camera.sheet === "library"} title="Rak film" subtitle={`${camera.presets.length} film untuk ${camera.mode === "photo" ? "foto" : "video"}`} onClose={camera.closeSheet}>
          <FilmLibraryPanel onPick={camera.closeSheet} />
        </DialogSheet>
      )}
      <EffectsSheet />
      <GallerySheet />
      <DriveSheet />
      <QuickMenuSheet onImportClick={triggerImport} />
    </div>
  );
}
