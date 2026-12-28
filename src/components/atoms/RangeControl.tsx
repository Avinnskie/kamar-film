import type { CSSProperties } from "react";
import { cx } from "@/lib/media";

interface RangeControlProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  displayValue?: string;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  /** Value restored by double-clicking the scale. */
  origin?: number;
  /** Fill the scale from `origin` instead of from the left end. */
  centered?: boolean;
  /** One line: label, scale and value side by side. */
  inline?: boolean;
  onChange: (value: number) => void;
  className?: string;
}

export function RangeControl({
  id, label, hint, value, displayValue, min, max, step = 1, disabled = false, origin, centered = min < 0, inline = false, onChange, className,
}: RangeControlProps) {
  const share = (point: number) => (max > min ? ((point - min) / (max - min)) * 100 : 0);
  const at = share(value);
  const from = centered && origin !== undefined ? share(origin) : 0;
  const scale = (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={inline ? label : undefined}
      aria-valuetext={displayValue}
      onChange={(event) => onChange(Number(event.target.value))}
      onDoubleClick={origin === undefined ? undefined : () => onChange(origin)}
      style={{ "--from": `${Math.min(from, at)}%`, "--fill": `${Math.max(from, at)}%` } as CSSProperties}
      className="df-ruler"
    />
  );
  const output = (
    <output htmlFor={id} className="shrink-0 text-right text-[13px] font-semibold tabular-nums text-film">
      {displayValue ?? value}
    </output>
  );

  if (inline) {
    return (
      <div className={cx("flex items-center gap-3", className)}>
        <span className="w-[72px] shrink-0 truncate text-[13px] font-medium text-paper">{label}</span>
        {scale}
        <span className="w-11 shrink-0">{output}</span>
      </div>
    );
  }
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-paper">
          {label}
          {hint && <span className="ml-2 font-normal text-faint">{hint}</span>}
        </label>
        {output}
      </div>
      {scale}
    </div>
  );
}
