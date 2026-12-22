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

/** Tactile exposure bracketing configuration strip (Range | 3 / 5 / 7 | Step). */
export function BracketControlBar({
  count,
  step,
  disabled = false,
  onCountChange,
  onShiftStep,
}: BracketControlBarProps) {
  const halfRange = (Math.floor(count / 2) * step).toFixed(1);
  const stepIndex = bracketSteps.indexOf(step);
  const atMin = stepIndex <= 0;
  const atMax = stepIndex >= bracketSteps.length - 1;

  return (
    <div
      role="region"
      aria-label="Pengaturan bracketing"
      className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#121210]/95 px-2 py-2"
    >
      <IconButton
        size="sm"
        tone="ghost"
        disabled={disabled || atMin}
        onClick={() => onShiftStep(-1)}
        aria-label="Perkecil langkah EV"
      >
        <Icon name="chevron-left" className="h-4 w-4" />
      </IconButton>

      <div className="flex min-w-0 flex-col items-start">
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6E6A61]">RANGE</span>
        <span className="font-mono text-xs font-medium text-[#E2B86B] tabular-nums">±{halfRange} EV</span>
      </div>

      <div
        role="group"
        aria-label="Jumlah foto bracketing"
        className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/40 p-0.5"
      >
        {bracketCounts.map((option) => {
          const active = option === count;
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onCountChange(option)}
              className={cx(
                "flex h-7 w-8 items-center justify-center rounded-full font-mono text-xs tabular-nums transition-all",
                "disabled:pointer-events-none disabled:opacity-40",
                active
                  ? "border border-[#E2B86B]/85 bg-[#E2B86B]/[0.14] font-semibold text-[#E2B86B] shadow-[0_0_12px_rgba(226,184,107,0.18)]"
                  : "border border-transparent text-[#8E8A82] hover:text-[#F5F3EE]",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-col items-end">
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6E6A61]">STEP</span>
        <span className="font-mono text-xs font-medium text-[#E2B86B] tabular-nums">{step.toFixed(1)} EV</span>
      </div>

      <IconButton
        size="sm"
        tone="ghost"
        disabled={disabled || atMax}
        onClick={() => onShiftStep(1)}
        aria-label="Perbesar langkah EV"
      >
        <Icon name="chevron-right" className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
