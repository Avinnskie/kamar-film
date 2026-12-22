import { cx } from "@/lib/media";

interface ToggleSwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleSwitch({ label, description, checked, disabled = false, onChange }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "flex w-full items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-left transition-colors",
        "hover:border-white/[0.14] hover:bg-white/[0.045] disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E2B86B]/70",
      )}
    >
      <span className="min-w-0">
        <span className="block text-[13px] text-[#ECE8DF]">{label}</span>
        {description && <span className="block text-[11px] text-[#7E7A71]">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
          checked ? "border-[#E2B86B]/80 bg-[#E2B86B]/25" : "border-white/[0.14] bg-white/[0.06]",
        )}
      >
        <span
          className={cx(
            "h-3.5 w-3.5 rounded-full transition-transform duration-150",
            checked ? "translate-x-[17px] bg-[#E2B86B]" : "translate-x-[2px] bg-[#8E8A82]",
          )}
        />
      </span>
    </button>
  );
}
