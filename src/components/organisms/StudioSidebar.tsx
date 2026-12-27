"use client";

import { PillButton } from "@/components/atoms";
import { TrayTabs, type TrayTab } from "@/components/molecules";
import { useCamera, type TrayName } from "@/components/providers";
import { EffectsPanel, FilterPanel, LensPanel } from "./EffectsPanel";
import { FilmLibraryPanel } from "./FilmLibraryPanel";
import { slidersTouched } from "./pickers";

/** Desktop counterpart of the tray: the same sections with room to breathe. */
export function StudioSidebar() {
  const camera = useCamera();
  const { effects } = camera;
  const value = camera.tray === "manual" ? "film" : camera.tray;
  const tabs: TrayTab<TrayName>[] = [
    { id: "film", label: "Film" },
    { id: "filter", label: "Filter", marked: effects.filter !== "none" },
    { id: "effects", label: "Efek", marked: slidersTouched(effects) },
    { id: "lens", label: "Lensa", marked: effects.lens !== "none" },
  ];

  return (
    <aside aria-label="Film dan efek" className="hidden min-h-0 flex-col overflow-hidden rounded-[22px] bg-body lg:flex">
      <TrayTabs tabs={tabs} value={value} label="Film dan efek" onChange={camera.setTray} className="shrink-0 px-3 pt-2" />
      <div key={value} className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">
        {value === "film" && <FilmLibraryPanel />}
        {value === "filter" && <FilterPanel />}
        {value === "effects" && (
          <>
            <EffectsPanel />
            <PillButton size="md" variant="subtle" onClick={camera.resetEffects} className="mt-6 w-full">Reset semua efek</PillButton>
          </>
        )}
        {value === "lens" && <LensPanel />}
      </div>
    </aside>
  );
}
