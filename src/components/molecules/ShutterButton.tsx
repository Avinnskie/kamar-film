import type { CaptureMode } from "@/data/types";
import { cx } from "@/lib/media";

interface ShutterButtonProps {
  mode: CaptureMode;
  recording: boolean;
  counting: boolean;
  disabled?: boolean;
  onPress: () => void;
}

/** Shutter release. Reacts on finger-down, not on lift, so the picture is the moment that was seen. */
export function ShutterButton({ mode, recording, counting, disabled = false, onPress }: ShutterButtonProps) {
  const label = counting ? "Batalkan timer" : recording ? "Hentikan rekaman" : mode === "video" ? "Mulai rekaman" : "Jepret foto";
  const stop = recording || counting;

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(event) => {
        if (event.button === 0) onPress();
      }}
      onClick={(event) => {
        // Keyboard and assistive clicks arrive without a pointer (detail 0).
        if (event.detail === 0) onPress();
      }}
      onContextMenu={(event) => event.preventDefault()}
      aria-label={label}
      title={label}
      className={cx(
        "group flex h-[76px] w-[76px] shrink-0 touch-none select-none items-center justify-center rounded-full border-[3px] transition-[opacity,border-color] duration-150",
        "disabled:pointer-events-none disabled:opacity-35",
        recording ? "border-rec" : "border-paper",
      )}
    >
      <span
        className={cx(
          "block transition-all duration-150 group-active:scale-90",
          stop ? "h-7 w-7 rounded-lg" : "h-[62px] w-[62px] rounded-full",
          mode === "video" || recording ? "bg-rec" : counting ? "bg-film" : "bg-paper",
        )}
      />
    </button>
  );
}
