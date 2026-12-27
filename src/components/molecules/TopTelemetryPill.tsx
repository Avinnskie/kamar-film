import { StatusDot } from "@/components/atoms";
import { cx } from "@/lib/media";

interface TopTelemetryPillProps {
  title: string;
  subtitle: string;
  recording?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** Name of the loaded film, or the running clock while recording. */
export function TopTelemetryPill({ title, subtitle, recording = false, disabled = false, onClick }: TopTelemetryPillProps) {
  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className="flex min-w-0 flex-1 select-none flex-col items-center justify-center rounded-xl px-2 py-1 transition-colors hover:bg-white/5"
    >
      <span className={cx("flex max-w-full items-center gap-2 text-[15px] font-semibold leading-tight", recording ? "font-mono tabular-nums text-rec" : "text-film")}>
        {recording && <StatusDot tone="recording" />}
        <span className="truncate">{title}</span>
      </span>
      <span className="max-w-full truncate text-xs text-faint">{subtitle}</span>
    </button>
  );
}
