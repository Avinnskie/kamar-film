import { Icon, IconButton } from "@/components/atoms";
import type { Facing, FlashMode } from "@/data/types";

interface FlashIndicatorProps {
  mode: FlashMode;
  facing: Facing;
  hardwareTorch: boolean;
  cameraLive: boolean;
  disabled?: boolean;
  onCycle: () => void;
}

/** Cycles off → flash on capture → continuous light, on the LED or on the screen. */
export function FlashIndicator({ mode, facing, hardwareTorch, cameraLive, disabled = false, onCycle }: FlashIndicatorProps) {
  const icon = mode === "off" ? "flash-off" : mode === "on" ? "flash-on" : "flash-torch";
  const medium = hardwareTorch ? "LED" : facing === "user" ? "layar depan" : "layar";
  const label = !cameraLive ? "Flash (nyalakan kamera dulu)"
    : mode === "off" ? `Flash mati (${medium})`
      : mode === "on" ? `Flash saat jepret (${medium})`
        : `Lampu menyala terus (${medium})`;

  return (
    <IconButton tone={mode === "off" ? "ghost" : "default"} active={mode !== "off"} disabled={disabled} onClick={onCycle} title={label} aria-label={label}>
      <Icon name={icon} className="h-5 w-5" />
    </IconButton>
  );
}
