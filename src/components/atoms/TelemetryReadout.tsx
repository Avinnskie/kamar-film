import { cx } from "@/lib/media";

interface TelemetryReadoutProps {
  label: string;
  value: string;
  active?: boolean;
  dimmed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** One exposure value; tapping it hands the scale above to this dial. */
export function TelemetryReadout({ label, value, active = false, dimmed = false, disabled = false, onClick }: TelemetryReadoutProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cx(
        "flex h-14 min-w-0 flex-1 select-none flex-col items-center justify-center rounded-xl transition-colors duration-150",
        "disabled:pointer-events-none disabled:opacity-40",
        active ? "bg-raised" : "hover:bg-white/5",
      )}
    >
      <span className={cx("text-sm font-semibold tabular-nums leading-tight", active ? "text-film" : dimmed ? "text-faint" : "text-paper")}>{value}</span>
      <span className="mt-0.5 text-[11px] text-faint">{label}</span>
    </button>
  );
}
