import type { CaptureMode } from "@/data/types";
import { cx } from "@/lib/media";

interface ShutterButtonProps {
  mode: CaptureMode;
  recording: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/** Studio double-ring shutter button for photo capture & video recording. */
export function ShutterButton({ mode, recording, disabled = false, onPress }: ShutterButtonProps) {
  const label = recording ? "Hentikan rekaman" : mode === "video" ? "Mulai rekaman" : "Jepret foto";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPress}
      aria-label={label}
      title={label}
      className={cx(
        "group relative flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full border-[2.5px] transition-all duration-150",
        "select-none active:scale-95 disabled:pointer-events-none disabled:opacity-35",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B86B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090908]",
        recording ? "border-[#E5484D]/90" : "border-[#F5F3EE]/90 hover:border-white",
      )}
    >
      <span
        className={cx(
          "block transition-all duration-200",
          mode === "photo" && "h-[56px] w-[56px] rounded-full bg-[#F6F4EE] group-hover:bg-white group-active:scale-[0.92]",
          mode === "video" && !recording && "h-[54px] w-[54px] rounded-full bg-[#E5484D] group-hover:bg-[#EE565B] group-active:scale-[0.92]",
          mode === "video" && recording && "h-[26px] w-[26px] rounded-[7px] bg-[#E5484D] shadow-[0_0_16px_rgba(229,72,77,0.55)]",
        )}
      />
    </button>
  );
}
