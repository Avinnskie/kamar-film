import { cx } from "@/lib/media";

interface RangeControlProps {
  id: string;
  label: string;
  value: number;
  displayValue?: string;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  className?: string;
}

export function RangeControl({
  id,
  label,
  value,
  displayValue,
  min,
  max,
  step = 1,
  disabled = false,
  onChange,
  className,
}: RangeControlProps) {
  const ratio = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="text-[#CBC6BC]">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-[11px] text-[#E2B86B] tabular-nums">
          {displayValue ?? value}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{
          background: `linear-gradient(to right, #E2B86B 0%, #E2B86B ${ratio}%, rgba(255,255,255,0.12) ${ratio}%, rgba(255,255,255,0.12) 100%)`,
        }}
        className="kf-range h-1 w-full cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed disabled:opacity-40"
      />
    </div>
  );
}
