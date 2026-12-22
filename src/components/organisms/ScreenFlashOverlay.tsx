"use client";

import { useCamera } from "@/components/providers";

/**
 * Full-screen illumination layer for front camera (and non-LED fallback) flash:
 * - `screenFlash`: brief pure high-luminance Retina Flash burst during photo capture.
 * - `screenLight`: continuous luminous ring-light border in Torch mode that lights
 *   the subject's face while keeping the viewfinder unobstructed.
 */
export function ScreenFlashOverlay() {
  const { screenFlash, screenLight } = useCamera();

  return (
    <>
      {screenLight && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-200"
          style={{
            boxShadow:
              "inset 0 0 0 22px #FFFBF2, inset 0 0 84px 28px rgba(255, 250, 236, 0.92)",
          }}
        >
          <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#FFFDF7] via-[#FFF9EC]/90 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#FFFDF7]/90 via-[#FFF9EC]/50 to-transparent" />
        </div>
      )}

      {screenFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 bg-[#FFFDF6]"
        />
      )}
    </>
  );
}
