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
      className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-sm text-paper">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-snug text-faint">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={cx(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-150",
          checked ? "bg-film" : "bg-[#3a3a40]",
        )}
      >
        <span className={cx("h-[22px] w-[22px] rounded-full bg-white transition-transform duration-150", checked ? "translate-x-[23px]" : "translate-x-[3px]")} />
      </span>
    </button>
  );
}
