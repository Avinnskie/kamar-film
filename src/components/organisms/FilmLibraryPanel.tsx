"use client";

import { PillButton } from "@/components/atoms";
import { FilmStockCard, ModeSwitcher } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { ALL_GROUP, presetGroups } from "@/data/presets";

interface FilmLibraryPanelProps {
  /** Called after picking a preset (e.g. to close the mobile sheet). */
  onPick?: () => void;
  compactHeader?: boolean;
}

/** Browsable catalog of 34 photo film stocks and 12 video camera presets. */
export function FilmLibraryPanel({ onPick, compactHeader = false }: FilmLibraryPanelProps) {
  const camera = useCamera();
  const groups = presetGroups(camera.mode);
  const visible = camera.presets.filter(
    (item) => camera.group === ALL_GROUP || item.group === camera.group,
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      {!compactHeader && (
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <div>
            <h2 className="text-[14px] font-medium tracking-tight text-[#F5F3EE]">Rak Film</h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7D7970]">
              {camera.presets.length} preset {camera.mode === "photo" ? "foto" : "video"}
            </p>
          </div>
          <ModeSwitcher mode={camera.mode} disabled={camera.locked} onChange={camera.setMode} />
        </div>
      )}

      {/* Mode switcher inside mobile sheet */}
      {compactHeader && (
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#7D7970]">
            {camera.presets.length} preset {camera.mode === "photo" ? "foto" : "video"}
          </p>
          <ModeSwitcher mode={camera.mode} disabled={camera.locked} onChange={camera.setMode} />
        </div>
      )}

      {/* Category filters */}
      {groups.length > 1 && (
        <div
          role="group"
          aria-label="Kategori film"
          className={
            compactHeader
              ? "mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]"
              : "flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.06] px-4 py-2.5 [scrollbar-width:none]"
          }
        >
          {groups.map((item) => (
            <PillButton
              key={item}
              size="xs"
              variant="subtle"
              active={camera.group === item}
              disabled={camera.locked}
              onClick={() => camera.setGroup(item)}
            >
              {item}
            </PillButton>
          ))}
        </div>
      )}

      {/* Active film stock summary & profile picker */}
      <div
        className={
          compactHeader
            ? "mb-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3"
            : "mx-4 mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3"
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-[#F5F3EE]">{camera.preset.name}</p>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#837F76]">
              Referensi {camera.preset.reference} · {camera.preset.group}
            </p>
          </div>
          {camera.preset.profiles && camera.preset.profiles.length > 0 && (
            <select
              aria-label="Profil warna"
              disabled={camera.locked}
              value={camera.profile}
              onChange={(event) => camera.setProfile(event.target.value)}
              className="max-w-[140px] rounded-full border border-[#E2B86B]/50 bg-[#171613] px-2.5 py-1 font-mono text-[10px] text-[#E2B86B] focus:outline-none focus:ring-1 focus:ring-[#E2B86B]"
            >
              {camera.preset.profiles.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Film stock grid */}
      <div
        role="group"
        aria-label="Daftar preset film"
        className={
          compactHeader
            ? "grid grid-cols-2 gap-2.5 pb-2 sm:grid-cols-3"
            : "grid min-h-0 flex-1 grid-cols-2 content-start gap-2.5 overflow-y-auto p-4"
        }
      >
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
