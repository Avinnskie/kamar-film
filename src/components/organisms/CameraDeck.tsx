"use client";

import { Icon, IconButton } from "@/components/atoms";
import { GalleryThumbButton, ModeSwitcher, ShutterButton } from "@/components/molecules";
import { useCamera, useGallery } from "@/components/providers";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { CameraTray, ExposureTray } from "./CameraTray";

/** Controls under the viewfinder: the picture tray, then the shutter row. */
export function CameraDeck() {
  const camera = useCamera();
  const gallery = useGallery();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const counting = camera.countdown > 0;
  const canShoot = counting || (camera.recording
    ? !camera.recording.still
    : !camera.busy && camera.sourceKind !== "none" && (camera.mode === "photo" || camera.live));

  return (
    <section aria-label="Kontrol kamera" className="shrink-0 pt-1">
      {/* On desktop the picture tray lives in the sidebar. */}
      {isDesktop ? <div className="px-3"><ExposureTray /></div> : <CameraTray />}

      <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 pb-1 pt-2">
        <div className="flex items-center justify-between pr-3">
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
        </div>
        <ShutterButton mode={camera.mode} recording={Boolean(camera.recording)} counting={counting} disabled={!canShoot} onPress={camera.capture} />
        <div className="flex items-center justify-end gap-3 pl-3">
          <IconButton
            size="lg"
            disabled={!camera.live || camera.locked || !camera.canFlip}
            onClick={camera.flip}
            title={camera.facing === "user" ? "Pindah ke kamera belakang" : "Pindah ke kamera depan"}
            aria-label="Balik kamera depan dan belakang"
          >
            <Icon name="flip" className="h-[22px] w-[22px]" />
          </IconButton>
        </div>
      </div>
      <div className="flex justify-center pb-1 pt-1.5">
        <ModeSwitcher mode={camera.mode} disabled={camera.locked} onChange={camera.setMode} />
      </div>
    </section>
  );
}
