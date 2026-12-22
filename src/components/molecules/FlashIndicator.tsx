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

/**
 * Flashlight control for both front and rear cameras:
 * - Off -> Flash (fires LED or Screen Retina Flash on capture) -> Torch (continuous LED or Front Ring Light).
 */
export function FlashIndicator({
  mode,
  facing,
  hardwareTorch,
  cameraLive,
  disabled = false,
  onCycle,
}: FlashIndicatorProps) {
  const active = mode !== "off";
  const icon = mode === "off" ? "flash-off" : mode === "on" ? "flash-on" : "flash-torch";
  const medium = hardwareTorch ? "LED" : facing === "user" ? "Layar Depan" : "Layar";
  const label = !cameraLive
    ? "Flash (aktifkan kamera dulu)"
    : mode === "off"
      ? `Flash mati (${medium})`
      : mode === "on"
        ? `Flash aktif saat jepret (${medium})`
        : hardwareTorch
          ? "Senter LED menyala terus"
          : "Lampu layar menyala terus";

  return (
    <div className="relative flex items-center">
      <IconButton
        size="md"
        active={active}
        disabled={disabled}
        onClick={onCycle}
        title={label}
        aria-label={label}
        className={
          mode === "torch"
            ? "border-[#E2B86B] bg-[#E2B86B]/25 text-[#F6D58E] shadow-[0_0_20px_rgba(226,184,107,0.35)]"
            : undefined
        }
      >
        <Icon name={icon} className="h-[17px] w-[17px]" />
      </IconButton>
      {mode === "torch" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-[#E2B86B] px-1 font-mono text-[7px] font-bold uppercase tracking-wider text-[#0B0B0A]"
        >
          ON
        </span>
      )}
    </div>
  );
}
