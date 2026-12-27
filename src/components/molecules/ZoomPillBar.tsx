import { cx } from "@/lib/media";

interface ZoomPillBarProps {
  zoom: number;
  stops: number[];
  disabled?: boolean;
  onChange: (value: number) => void;
}

const format = (value: number) => String(Number(value.toFixed(1))).replace(/^0/, "").replace(".", ",");

/** Focal stops. The nearest one shows the exact value while pinching. */
export function ZoomPillBar({ zoom, stops, disabled = false, onChange }: ZoomPillBarProps) {
  const active = stops.reduce((best, stop) => (stop <= zoom + .05 ? stop : best), stops[0]);
  return (
    <div role="group" aria-label="Zoom" className="inline-flex items-center gap-1 rounded-full bg-black/45 p-1">
      {stops.map((stop) => {
        const current = stop === active;
        return (
          <button
            key={stop}
            type="button"
            disabled={disabled}
            aria-pressed={current}
            aria-label={`Zoom ${stop} kali`}
            onClick={() => onChange(stop)}
            className={cx(
              "flex items-center justify-center rounded-full font-semibold tabular-nums transition-all duration-150",
              current ? "h-9 min-w-9 bg-black/60 px-1.5 text-[13px] text-film" : "h-8 w-8 text-xs text-paper hover:bg-white/10",
            )}
          >
            {current ? `${format(zoom)}×` : format(stop)}
          </button>
        );
      })}
    </div>
  );
}
