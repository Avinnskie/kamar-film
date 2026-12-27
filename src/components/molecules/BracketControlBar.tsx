import { Icon, IconButton } from "@/components/atoms";
import { bracketCounts, bracketSteps } from "@/data/camera";
import { cx } from "@/lib/media";

interface BracketControlBarProps {
  count: number;
  step: number;
  disabled?: boolean;
  onCountChange: (count: number) => void;
  onShiftStep: (direction: 1 | -1) => void;
}

/** Number of frames and the distance between them. */
export function BracketControlBar({ count, step, disabled = false, onCountChange, onShiftStep }: BracketControlBarProps) {
  const index = bracketSteps.indexOf(step);
  return (
    <div role="group" aria-label="Pengaturan bracketing" className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-1">
        <span className="mr-1 text-[13px] text-faint">Foto</span>
        {bracketCounts.map((option) => (
          <button
            key={option}
            type="button"
            disabled={disabled}
            aria-pressed={option === count}
            onClick={() => onCountChange(option)}
            className={cx(
              "h-8 w-8 rounded-full text-sm tabular-nums transition-colors disabled:opacity-40",
              option === count ? "bg-film font-semibold text-black" : "text-muted hover:text-paper",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="flex items-center">
        <span className="mr-1 text-[13px] text-faint">Jarak</span>
        <IconButton size="sm" tone="ghost" disabled={disabled || index <= 0} onClick={() => onShiftStep(-1)} aria-label="Perkecil jarak EV">
          <Icon name="minus" className="h-4 w-4" />
        </IconButton>
        <output className="w-14 text-center text-[13px] font-semibold tabular-nums text-film">{step.toFixed(1)} EV</output>
        <IconButton size="sm" tone="ghost" disabled={disabled || index >= bracketSteps.length - 1} onClick={() => onShiftStep(1)} aria-label="Perbesar jarak EV">
          <Icon name="plus" className="h-4 w-4" />
        </IconButton>
      </div>
    </div>
  );
}
