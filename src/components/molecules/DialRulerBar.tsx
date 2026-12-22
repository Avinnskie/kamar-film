import { Icon, IconButton, PillButton } from "@/components/atoms";
import { dials } from "@/data/camera";
import type { DialKey } from "@/data/types";

interface DialRulerBarProps {
  dial: DialKey;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onStep: (direction: 1 | -1) => void;
  onReset: () => void;
  onClose: () => void;
}

/** Tactile stop-by-stop manual parameter ruler strip. */
export function DialRulerBar({
  dial,
  value,
  disabled = false,
  onChange,
  onStep,
  onReset,
  onClose,
}: DialRulerBarProps) {
  const spec = dials[dial];
  const index = Math.max(0, spec.values.indexOf(value));
  const max = spec.values.length - 1;
  const ratio = max > 0 ? (index / max) * 100 : 0;
  const formatted = spec.format(spec.values[index]);

  return (
    <div
      role="region"
      aria-label={`Pengaturan ${spec.label}`}
      className="flex flex-col gap-2 rounded-2xl border border-white/[0.09] bg-[#121210]/95 px-3 py-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-[#8A857C]">
            {spec.label}
          </span>
          <output className="font-mono text-xs font-semibold text-[#E2B86B] tabular-nums">
            {formatted}
          </output>
        </div>
        <div className="flex items-center gap-1.5">
          <PillButton size="xs" variant="subtle" disabled={disabled} onClick={onReset}>
            <Icon name="reset" className="h-3 w-3" />
            Reset
          </PillButton>
          <IconButton size="sm" tone="ghost" onClick={onClose} aria-label="Tutup panel dial" className="h-7 w-7">
            <Icon name="close" className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <IconButton
          size="sm"
          disabled={disabled || index <= 0}
          onClick={() => onStep(-1)}
          aria-label="Turunkan satu langkah"
          className="h-7 w-7"
        >
          <Icon name="minus" className="h-3.5 w-3.5" />
        </IconButton>

        <div className="relative flex flex-1 items-center py-1">
          <input
            type="range"
            min={0}
            max={max}
            step={1}
            value={index}
            disabled={disabled}
            aria-label={spec.label}
            aria-valuetext={formatted}
            onChange={(event) => onChange(spec.values[Number(event.target.value)])}
            style={{
              background: `linear-gradient(to right, #E2B86B 0%, #E2B86B ${ratio}%, rgba(255,255,255,0.14) ${ratio}%, rgba(255,255,255,0.14) 100%)`,
            }}
            className="kf-range h-1 w-full cursor-pointer appearance-none rounded-full"
          />
        </div>

        <IconButton
          size="sm"
          disabled={disabled || index >= max}
          onClick={() => onStep(1)}
          aria-label="Naikkan satu langkah"
          className="h-7 w-7"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
        </IconButton>
      </div>
    </div>
  );
}
