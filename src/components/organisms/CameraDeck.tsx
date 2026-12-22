"use client";

import { Icon, IconButton, PillButton } from "@/components/atoms";
import {
  BracketControlBar, DialRulerBar, ExposureReadoutBar, GalleryThumbButton, ShutterButton,
} from "@/components/molecules";
import { useCamera, useGallery } from "@/components/providers";
import { effectDefaults } from "@/data/camera";
import { cx } from "@/lib/media";

/**
 * Lower camera instrument deck:
 * 1. Dynamic Context Strip (Dial Ruler, BKT Range/Count/Step, or Film Profile Strip)
 * 2. Exposure Telemetry Bar (A/M · ƒ · ISO · SS · EV · WB · Effects)
 * 3. Primary Shutter Deck (Gallery · Film Roll · Shutter · Flip Camera · BKT)
 */
export function CameraDeck() {
  const camera = useCamera();
  const gallery = useGallery();

  const effectsActive =
    camera.hasOverlay ||
    camera.effects.intensity !== effectDefaults.intensity ||
    camera.effects.tint !== effectDefaults.tint ||
    camera.effects.leak !== effectDefaults.leak ||
    camera.effects.lens !== effectDefaults.lens ||
    camera.effects.frame !== effectDefaults.frame ||
    camera.effects.stamp !== effectDefaults.stamp ||
    camera.effects.jitter !== effectDefaults.jitter ||
    camera.effects.timer !== effectDefaults.timer;

  const canShoot = camera.recording
    ? !camera.recording.still
    : !camera.busy &&
      camera.sourceKind !== "none" &&
      (camera.mode === "photo" || camera.live);

  return (
    <section aria-label="Kontrol kamera" className="flex flex-col gap-2.5 pt-2">
      {/* 1. Dynamic context strip */}
      {camera.activeDial ? (
        <DialRulerBar
          dial={camera.activeDial}
          value={camera.camera[camera.activeDial]}
          disabled={camera.locked}
          onChange={(value) => camera.setDialValue(camera.activeDial!, value)}
          onStep={(dir) => camera.stepDial(camera.activeDial!, dir)}
          onReset={camera.resetCamera}
          onClose={camera.closeDial}
        />
      ) : camera.bracketActive ? (
        <BracketControlBar
          count={camera.bracket.count}
          step={camera.bracket.step}
          disabled={camera.locked}
          onCountChange={camera.setBracketCount}
          onShiftStep={camera.shiftBracketStep}
        />
      ) : camera.preset.profiles && camera.preset.profiles.length > 1 ? (
        <div
          role="group"
          aria-label="Profil warna film"
          className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/[0.07] bg-[#121210]/90 px-2.5 py-2 [scrollbar-width:none]"
        >
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[#6E6A61]">
            PROFIL
          </span>
          {camera.preset.profiles.map((name) => (
            <button
              key={name}
              type="button"
              disabled={camera.locked}
              aria-pressed={camera.profile === name}
              onClick={() => camera.setProfile(name)}
              className={cx(
                "shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] transition-all",
                camera.profile === name
                  ? "border-[#E2B86B]/80 bg-[#E2B86B]/15 text-[#E2B86B]"
                  : "border-white/[0.08] bg-white/[0.025] text-[#9C978E] hover:text-[#F5F3EE]",
              )}
            >
              {name}
            </button>
          ))}
        </div>
      ) : null}

      {/* 2. Exposure readout bar (A/M | ƒ ISO SS EV WB | Effects) */}
      <ExposureReadoutBar
        camera={camera.camera}
        manual={camera.manual}
        activeDial={camera.activeDial}
        effectsActive={effectsActive}
        disabled={camera.locked}
        onToggleManual={camera.toggleManual}
        onSelectDial={camera.toggleDial}
        onOpenEffects={() => camera.openSheet("effects")}
      />

      {/* 3. Shutter row */}
      <div className="flex items-center justify-between gap-2 px-1 pb-1 pt-0.5">
        {/* Left cluster: Real Gallery thumb + Mobile Film Library button */}
        <div className="flex flex-1 items-center gap-2.5">
          <GalleryThumbButton
            latest={gallery.latest}
            count={gallery.shots.length}
            disabled={Boolean(camera.recording)}
            onClick={() => {
              if (gallery.latest) gallery.open(gallery.latest.id);
              camera.openSheet("gallery");
            }}
          />

          <IconButton
            size="md"
            disabled={camera.locked}
            onClick={() => camera.openSheet("library")}
            title={`Rak film (${camera.preset.name})`}
            aria-label="Buka rak film"
            className="lg:hidden"
          >
            <Icon name="film" className="h-[17px] w-[17px]" />
          </IconButton>
        </div>

        {/* Center: Primary shutter / record button */}
        <ShutterButton
          mode={camera.mode}
          recording={Boolean(camera.recording)}
          disabled={!canShoot}
          onPress={camera.capture}
        />

        {/* Right cluster: Flip camera (front/rear) + BKT mode pill */}
        <div className="flex flex-1 items-center justify-end gap-2.5">
          <IconButton
            size="md"
            disabled={!camera.live || camera.locked || !camera.canFlip}
            onClick={camera.flip}
            title={camera.facing === "user" ? "Pindah ke kamera belakang" : "Pindah ke kamera depan"}
            aria-label="Balik kamera depan dan belakang"
          >
            <Icon name="flip" className="h-[17px] w-[17px]" />
          </IconButton>

          <PillButton
            size="md"
            active={camera.bracketActive}
            disabled={camera.locked || !camera.bracketAvailable}
            onClick={camera.toggleBracket}
            aria-label="Mode bracketing eksposur"
            title={
              camera.bracketAvailable
                ? "Bracketing eksposur (3, 5, atau 7 EV)"
                : "Bracketing hanya tersedia untuk preset foto diam"
            }
            className="h-11 min-w-[60px] px-3.5 text-xs font-semibold tracking-[0.12em]"
          >
            BKT
          </PillButton>
        </div>
      </div>
    </section>
  );
}
