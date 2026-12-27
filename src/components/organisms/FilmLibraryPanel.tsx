"use client";

import { PillButton } from "@/components/atoms";
import { FilmStockCard } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { inGroup, presetGroups } from "@/data/presets";

interface FilmLibraryPanelProps {
  /** Called after picking a preset (e.g. to close the mobile sheet). */
  onPick?: () => void;
}

/** The whole film rack, filtered by format. */
export function FilmLibraryPanel({ onPick }: FilmLibraryPanelProps) {
  const camera = useCamera();
  const groups = presetGroups(camera.mode);
  const visible = camera.presets.filter((item) => inGroup(item, camera.group));

  return (
    <div>
      <div role="group" aria-label="Format film" className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
        {groups.map((item) => (
          <PillButton key={item} size="xs" variant="subtle" active={camera.group === item} disabled={camera.locked} onClick={() => camera.setGroup(item)}>
            {item}
          </PillButton>
        ))}
      </div>

      {camera.preset.profiles && camera.preset.profiles.length > 1 && (
        <label className="mb-4 flex items-center justify-between gap-3 text-[13px] text-muted">
          Profil {camera.preset.name}
          <select
            disabled={camera.locked}
            value={camera.profile}
            onChange={(event) => camera.setProfile(event.target.value)}
            className="h-9 max-w-[180px] rounded-full bg-raised px-3 text-[13px] font-medium text-film"
          >
            {camera.preset.profiles.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>
      )}

      <div role="group" aria-label="Daftar film" className="grid grid-cols-2 gap-x-3 gap-y-5 p-0.5 pb-2">
        {visible.map((item) => (
          <FilmStockCard
            key={item.id}
            preset={item}
            selected={item.id === camera.preset.id}
            disabled={camera.locked}
            thumbSource={camera.thumbSource}
            onSelect={() => {
              camera.selectPreset(item);
              onPick?.();
            }}
          />
        ))}
      </div>
    </div>
  );
}
