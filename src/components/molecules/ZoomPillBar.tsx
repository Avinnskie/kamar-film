import { zoomStops } from "@/data/camera";
import { cx } from "@/lib/media";

interface ZoomPillBarProps {
  zoom: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/** Compact floating optical/digital zoom stop selector inside the viewfinder. */
export function ZoomPillBar({ zoom, disabled = false, onChange }: ZoomPillBarProps) {
  return (
    <div
      role="group"
      aria-label="Zoom lensa"
      className="inline-flex items-center gap-0.5 rounded-full border border-white/[0.14] bg-black/55 p-0.5 backdrop-blur-md"
    >
      {zoomStops.map((stop) => {
        const active = Math.abs(zoom - stop) < 0.05;
        return (
          <button
            key={stop}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(stop)}
            className={cx(
              "flex h-6 min-w-[28px] items-center justify-center rounded-full px-1.5 font-mono text-[10px] tabular-nums transition-all",
              active ? "bg-[#E2B86B]/20 font-semibold text-[#E2B86B]" : "text-white/70 hover:text-white",
            )}
          >
            {stop}×
          </button>
        );
      })}
    </div>
  );
}
