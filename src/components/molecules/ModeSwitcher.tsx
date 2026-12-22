import type { CaptureMode } from "@/data/types";
import { cx } from "@/lib/media";

interface ModeSwitcherProps {
  mode: CaptureMode;
  disabled?: boolean;
  onChange: (mode: CaptureMode) => void;
}

const modes: { id: CaptureMode; label: string }[] = [
  { id: "photo", label: "FOTO" },
  { id: "video", label: "VIDEO" },
];

export function ModeSwitcher({ mode, disabled = false, onChange }: ModeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Mode kamera"
      className="inline-flex items-center rounded-full border border-white/[0.10] bg-white/[0.03] p-0.5"
    >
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
              "rounded-full px-3 py-1 font-mono text-[10px] font-medium tracking-[0.12em] transition-all",
              "disabled:pointer-events-none disabled:opacity-40",
              active
                ? "bg-[#E2B86B]/[0.16] text-[#E2B86B] shadow-[inset_0_0_0_1px_rgba(226,184,107,0.5)]"
                : "text-[#8A867D] hover:text-[#ECE8DF]",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
