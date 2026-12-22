import { Icon, IconButton, TelemetryReadout } from "@/components/atoms";
import { dials, manualDials, readoutDials } from "@/data/camera";
import type { CameraValues, DialKey } from "@/data/types";

interface ExposureReadoutBarProps {
  camera: CameraValues;
  manual: boolean;
  activeDial: DialKey | null;
  effectsActive: boolean;
  disabled?: boolean;
  onToggleManual: () => void;
  onSelectDial: (dial: DialKey) => void;
  onOpenEffects: () => void;
}

/** Exposure telemetry strip: A/M button | ƒ · ISO · SS · EV · WB | Effects button. */
export function ExposureReadoutBar({
  camera,
  manual,
  activeDial,
  effectsActive,
  disabled = false,
  onToggleManual,
  onSelectDial,
  onOpenEffects,
}: ExposureReadoutBarProps) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <IconButton
        size="md"
        active={manual}
        disabled={disabled}
        onClick={onToggleManual}
        title={manual ? "Mode Manual (ketuk untuk Otomatis)" : "Mode Otomatis (ketuk untuk Manual)"}
        aria-label={manual ? "Mode Manual" : "Mode Otomatis"}
        className="font-mono text-xs font-semibold"
      >
        {manual ? "M" : "A"}
      </IconButton>

      <div
        role="group"
        aria-label="Parameter eksposur kamera"
        className="flex min-w-0 flex-1 items-center justify-between gap-0.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-1 py-0.5"
      >
        {readoutDials.map((key) => {
          const spec = dials[key];
          const isManualOnly = manualDials.includes(key);
          return (
            <TelemetryReadout
              key={key}
              label={spec.short}
              value={spec.format(camera[key])}
              active={activeDial === key}
              dimmed={!manual && isManualOnly}
              disabled={disabled}
              onClick={() => onSelectDial(key)}
            />
          );
        })}
      </div>

      <div className="relative">
        <IconButton
          size="md"
          active={effectsActive}
          disabled={disabled}
          onClick={onOpenEffects}
          title="Efek & Lensa Film"
          aria-label="Buka efek dan lensa film"
        >
          <Icon name="sliders" className="h-[17px] w-[17px]" />
        </IconButton>
        {effectsActive && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#E2B86B] ring-2 ring-[#090908]"
          />
        )}
      </div>
    </div>
  );
}
