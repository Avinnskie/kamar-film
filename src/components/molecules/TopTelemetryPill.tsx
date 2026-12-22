import { StatusDot } from "@/components/atoms";
import { cx } from "@/lib/media";

interface TopTelemetryPillProps {
  title: string;
  subtitle: string;
  accent?: boolean;
  recording?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** Center top-bar instrument display (BKT range/shots, REC timer, or active Film Stock). */
export function TopTelemetryPill({
  title,
  subtitle,
  accent = false,
  recording = false,
  disabled = false,
  onClick,
}: TopTelemetryPillProps) {
  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={cx(
        "flex min-w-[138px] max-w-[220px] flex-col items-center justify-center rounded-2xl border px-3.5 py-1.5 transition-all duration-150",
        "select-none active:scale-[0.98] disabled:opacity-70",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E2B86B]/70",
        recording
          ? "border-[#E5484D]/55 bg-[#E5484D]/[0.12]"
          : accent
            ? "border-[#E2B86B]/35 bg-[#151411] hover:border-[#E2B86B]/60"
            : "border-white/[0.11] bg-[#141412]/90 hover:border-white/[0.22]",
      )}
    >
      <span className="flex items-center gap-1.5">
        {recording && <StatusDot tone="recording" />}
        <span
          className={cx(
            "truncate font-mono text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums",
            recording ? "text-[#F88387]" : accent ? "text-[#E2B86B]" : "text-[#F5F3EE]",
          )}
        >
          {title}
        </span>
      </span>
      <span className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.1em] text-[#848077] tabular-nums">
        {subtitle}
      </span>
    </button>
  );
}
