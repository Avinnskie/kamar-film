"use client";

import { DialogSheet, PillButton } from "@/components/atoms";
import { useCamera } from "@/components/providers";
import { EffectsPanel } from "./EffectsPanel";

/** Remaining effect options on small screens. Half height, so the picture stays in view. */
export function EffectsSheet() {
  const camera = useCamera();
  return (
    <DialogSheet
      open={camera.sheet === "effects"}
      peek
      title="Efek lainnya"
      onClose={camera.closeSheet}
      headerActions={<PillButton size="xs" variant="subtle" onClick={camera.resetEffects}>Reset semua efek</PillButton>}
    >
      <EffectsPanel sliders={false} />
    </DialogSheet>
  );
}
