import { Icon, IconButton, RangeControl } from "@/components/atoms";
import { cameraDefaults, dials } from "@/data/camera";
import type { DialKey } from "@/data/types";

interface DialRulerBarProps {
  dial: DialKey;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onReset: () => void;
}

/** Scale for the selected exposure dial, one notch per stop. */
export function DialRulerBar({ dial, value, disabled = false, onChange, onReset }: DialRulerBarProps) {
  const spec = dials[dial];
  const nearest = (target: number) => spec.values.reduce((best, item, index) =>
    (Math.abs(item - target) < Math.abs(spec.values[best] - target) ? index : best), 0);

  return (
    <div className="flex items-center gap-1">
      <RangeControl
        id={`dial-${dial}`}
        inline
        label={spec.short}
        value={nearest(value)}
        displayValue={spec.format(value)}
        min={0}
        max={spec.values.length - 1}
        origin={nearest(cameraDefaults[dial])}
        centered
        disabled={disabled}
        onChange={(index) => onChange(spec.values[index])}
        className="min-w-0 flex-1"
      />
      <IconButton size="sm" tone="ghost" disabled={disabled} onClick={onReset} title="Kembalikan semua eksposur" aria-label="Kembalikan semua eksposur">
        <Icon name="reset" className="h-4 w-4" />
      </IconButton>
    </div>
  );
}
