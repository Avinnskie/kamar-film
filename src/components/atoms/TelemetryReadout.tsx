import { cx } from "@/lib/media";

interface TelemetryReadoutProps {
  label: string;
  value: string;
  active?: boolean;
  dimmed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** Single camera telemetry cell (e.g., "200 / ISO" or "1/125 / SS"). */
export function TelemetryReadout({
  label,
  value,
  active = false,
  dimmed = false,
  disabled = false,
  onClick,
}: TelemetryReadoutProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cx(
        "group flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all duration-150",
        "select-none active:scale-95 disabled:pointer-events-none disabled:opacity-35",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E2B86B]/70",
        active ? "bg-[#E2B86B]/[0.11]" : "hover:bg-white/[0.045]",
      )}
    >
      <span
        className={cx(
          "font-mono text-[13px] font-medium leading-tight tracking-tight tabular-nums transition-colors sm:text-[14px]",
          active ? "text-[#E2B86B]" : dimmed ? "text-[#9A958B]" : "text-[#F5F3EE]",
        )}
      >
        {value}
      </span>
      <span
        className={cx(
          "mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] transition-colors",
          active ? "text-[#E2B86B]/85" : "text-[#6D6960] group-hover:text-[#969187]",
        )}
      >
        {label}
      </span>
    </button>
  );
}
