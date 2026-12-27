"use client";

import { useState } from "react";
import { RangeControl } from "@/components/atoms";
import {
  BracketControlBar, DialRulerBar, EffectRail, ExposureReadoutBar, FilmRail, ThumbPicker, TrayTabs, type TrayTab,
} from "@/components/molecules";
import { useCamera, type TrayName } from "@/components/providers";
import { cameraDefaults, effectDefaults, effectSliders } from "@/data/camera";
import { getFilter } from "@/data/filters";
import { describePreset } from "@/data/presets";
import { cx } from "@/lib/media";
import { filterThumbs, formatSlider, gelThumbs, lensThumbs, slidersTouched } from "./pickers";

const lensAndGels = [...lensThumbs, ...gelThumbs.map((option) => ({ ...option, label: `Flash ${option.label.toLowerCase()}` }))];

function ProfileChips() {
  const { preset, profile, setProfile, locked } = useCamera();
  if (!preset.profiles || preset.profiles.length < 2) {
    return <p className="truncate text-[13px] text-faint">{describePreset(preset)}</p>;
  }
  return (
    <div role="group" aria-label="Profil warna" className="no-scrollbar -mx-3 flex items-center gap-1 overflow-x-auto px-3">
      {preset.profiles.map((name) => (
        <button
          key={name}
          type="button"
          disabled={locked}
          aria-pressed={profile === name}
          onClick={() => setProfile(name)}
          className={cx(
            "h-8 shrink-0 rounded-full px-3 text-[13px] transition-colors disabled:opacity-40",
            profile === name ? "bg-raised font-semibold text-film" : "text-muted hover:text-paper",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** Exposure controls, also used on their own below the desktop viewfinder. */
export function ExposureTray() {
  const camera = useCamera();
  const dial = camera.activeDial ?? "exposure";
  return (
    <>
      <div className="flex h-10 flex-col justify-center">
        {camera.bracketActive && !camera.activeDial ? (
          <BracketControlBar
            count={camera.bracket.count}
            step={camera.bracket.step}
            disabled={camera.locked}
            onCountChange={camera.setBracketCount}
            onShiftStep={camera.shiftBracketStep}
          />
        ) : (
          <DialRulerBar
            dial={dial}
            value={camera.camera[dial]}
            disabled={camera.locked}
            onChange={(value) => camera.setDialValue(dial, value)}
            onReset={camera.resetCamera}
          />
        )}
      </div>
      <ExposureReadoutBar
        camera={camera.camera}
        manual={camera.manual}
        activeDial={camera.bracketActive ? camera.activeDial : dial}
        bracketActive={camera.bracketActive}
        bracketAvailable={camera.bracketAvailable}
        disabled={camera.locked}
        onToggleManual={camera.toggleManual}
        onSelectDial={camera.toggleDial}
        onToggleBracket={camera.toggleBracket}
      />
    </>
  );
}

/**
 * Everything that changes the picture, in one fixed-height strip under the
 * viewfinder, so the result is always visible while adjusting.
 */
export function CameraTray() {
  const camera = useCamera();
  const { effects, tray } = camera;
  const [slider, setSlider] = useState("halation");
  const [open, setOpen] = useState(true);
  const active = effectSliders.find((item) => item.key === slider) ?? effectSliders[0];
  const filter = getFilter(effects.filter);

  const tabs: TrayTab<TrayName>[] = [
    { id: "film", label: "Film" },
    { id: "filter", label: "Filter", marked: effects.filter !== "none" },
    { id: "effects", label: "Efek", marked: slidersTouched(effects) },
    { id: "lens", label: "Lensa", marked: effects.lens !== "none" },
    {
      id: "manual", label: "Eksposur",
      marked: camera.manual || camera.bracketActive || camera.camera.exposure !== 0 || camera.camera.kelvin !== cameraDefaults.kelvin,
    },
  ];
  const picker = { disabled: camera.locked, source: camera.thumbSource, preset: camera.preset, settings: camera.renderSet };

  return (
    <div>
      <div role="tabpanel" aria-label={tabs.find((tab) => tab.id === tray)?.label} hidden={!open} className="px-3">
        {tray === "film" && (
          <>
            <div className="flex h-10 flex-col justify-center"><ProfileChips /></div>
            <FilmRail
              presets={camera.presets}
              selected={camera.preset.id}
              disabled={camera.locked}
              onSelect={camera.selectPreset}
              onOpenRack={() => camera.openSheet("library")}
            />
          </>
        )}
        {tray === "filter" && (
          <>
            <div className="flex h-10 flex-col justify-center">
              {effects.filter === "none" ? (
                <p className="text-[13px] text-faint">Filter warna ditumpuk di atas film yang terpasang</p>
              ) : (
                <RangeControl
                  id="tray-filter" inline label={filter.name} value={effects.filterAmount} min={0} max={100}
                  origin={effectDefaults.filterAmount} disabled={camera.locked}
                  onChange={(value) => camera.setEffect("filterAmount", value)}
                />
              )}
            </div>
            <ThumbPicker label="Pilih filter" options={filterThumbs} selected={effects.filter} onSelect={(id) => camera.setEffect("filter", id)} {...picker} />
          </>
        )}
        {tray === "effects" && (
          <>
            <div className="flex h-10 flex-col justify-center">
              <RangeControl
                id="tray-effect" inline label={active.label} value={effects[active.key]} min={active.min} max={active.max}
                displayValue={formatSlider(effects[active.key], active.min)} origin={effectDefaults[active.key]}
                disabled={camera.locked} onChange={(value) => camera.setEffect(active.key, value)}
              />
            </div>
            <EffectRail effects={effects} active={active.key} disabled={camera.locked} onSelect={setSlider} onOpenAll={() => camera.openSheet("effects")} />
          </>
        )}
        {tray === "lens" && (
          <>
            <div className="flex h-10 flex-col justify-center">
              <p className="text-[13px] text-faint">Lensa tempel dan gel warna untuk flash</p>
            </div>
            <ThumbPicker
              label="Pilih lensa" options={lensAndGels} selected={effects.lens}
              onSelect={(id) => camera.setEffect("lens", id as typeof effects.lens)} {...picker}
            />
          </>
        )}
        {tray === "manual" && <ExposureTray />}
      </div>
      {/* Tapping the open tab folds the tray away for a larger viewfinder. */}
      <TrayTabs
        tabs={tabs}
        value={tray}
        label="Pengaturan gambar"
        onChange={(next) => {
          setOpen(next !== tray || !open);
          camera.setTray(next);
        }}
        className="mt-1.5 px-1"
      />
    </div>
  );
}
