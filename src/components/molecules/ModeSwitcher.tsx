import type { CaptureMode } from "@/data/types";
import { cx } from "@/lib/media";

interface ModeSwitcherProps {
  mode: CaptureMode;
  disabled?: boolean;
  onChange: (mode: CaptureMode) => void;
}

const modes: { id: CaptureMode; label: string }[] = [
  { id: "photo", label: "Foto" },
  { id: "video", label: "Video" },
];

export function ModeSwitcher({ mode, disabled = false, onChange }: ModeSwitcherProps) {
  return (
    <div role="group" aria-label="Mode kamera" className="relative inline-grid grid-cols-2 rounded-full bg-raised p-1">
      <span
        aria-hidden="true"
        className={cx("absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#46464d] transition-transform duration-200", mode === "video" && "translate-x-full")}
      />
      {modes.map((item) => {
        const active = item.id === mode;
        return (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={cx(
              "relative h-8 rounded-full px-3 text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-40",
              active ? "font-semibold text-paper" : "text-muted hover:text-paper",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
