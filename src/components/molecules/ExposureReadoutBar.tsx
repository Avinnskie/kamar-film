import { TelemetryReadout } from "@/components/atoms";
import { dials, manualDials, readoutDials } from "@/data/camera";
import type { CameraValues, DialKey } from "@/data/types";
import { cx } from "@/lib/media";

interface ExposureReadoutBarProps {
  camera: CameraValues;
  manual: boolean;
  activeDial: DialKey | null;
  bracketActive: boolean;
  bracketAvailable: boolean;
  disabled?: boolean;
  onToggleManual: () => void;
  onSelectDial: (dial: DialKey) => void;
  onToggleBracket: () => void;
}

/** Program/manual switch, the five exposure dials and exposure bracketing. */
export function ExposureReadoutBar({
  camera, manual, activeDial, bracketActive, bracketAvailable, disabled = false, onToggleManual, onSelectDial, onToggleBracket,
}: ExposureReadoutBarProps) {
  const cap = "flex h-14 w-11 shrink-0 select-none flex-col items-center justify-center rounded-xl transition-colors disabled:pointer-events-none disabled:opacity-40";
  return (
    <div className="flex h-20 items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        aria-pressed={manual}
        onClick={onToggleManual}
        aria-label={manual ? "Mode manual, ketuk untuk otomatis" : "Mode otomatis, ketuk untuk manual"}
        className={cx(cap, manual ? "bg-film text-black" : "bg-raised text-paper")}
      >
        <span className="text-lg font-bold leading-tight">{manual ? "M" : "A"}</span>
        <span className={cx("text-[11px]", manual ? "text-black/70" : "text-faint")}>{manual ? "Manual" : "Auto"}</span>
      </button>
      <div role="group" aria-label="Parameter eksposur" className="flex min-w-0 flex-1">
        {readoutDials.map((key) => (
          <TelemetryReadout
            key={key}
            label={dials[key].short}
            value={dials[key].format(camera[key])}
            active={!bracketActive && activeDial === key}
            dimmed={!manual && manualDials.includes(key)}
            disabled={disabled}
            onClick={() => onSelectDial(key)}
          />
        ))}
      </div>
      <button
        type="button"
        disabled={disabled || !bracketAvailable}
        aria-pressed={bracketActive}
        onClick={onToggleBracket}
        title={bracketAvailable ? "Bracketing eksposur" : "Bracketing hanya untuk foto diam"}
        className={cx(cap, bracketActive ? "bg-film text-black" : "bg-raised text-paper")}
      >
        <span className="text-[13px] font-bold leading-tight">BKT</span>
        <span className={cx("text-[11px]", bracketActive ? "text-black/70" : "text-faint")}>{bracketActive ? "Aktif" : "Mati"}</span>
      </button>
    </div>
  );
}
