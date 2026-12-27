"use client";

import { ModeSwitcher } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { FlipControl, GalleryControl, ShutterControl } from "./CameraControls";
import { CameraTray, ExposureTray } from "./CameraTray";

/** Controls under the viewfinder: the picture tray, then the shutter row. */
export function CameraDeck() {
  const camera = useCamera();
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  return (
    <section aria-label="Kontrol kamera" className="shrink-0 pt-1">
      {/* On desktop the picture tray lives in the sidebar. */}
      {isDesktop ? <div className="px-3"><ExposureTray /></div> : <CameraTray />}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center px-4 pb-1 pt-2">
        <GalleryControl />
        <ShutterControl />
        <div className="flex justify-end"><FlipControl /></div>
      </div>
      <div className="flex justify-center pb-1 pt-1.5">
        <ModeSwitcher mode={camera.mode} disabled={camera.locked} onChange={camera.setMode} />
      </div>
    </section>
  );
}
