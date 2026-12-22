"use client";

import { useRef } from "react";
import { DialogSheet, Icon, PillButton, RangeControl, ToggleSwitch } from "@/components/atoms";
import { useCamera } from "@/components/providers";
import { frameOptions, lensOptions, timerOptions } from "@/data/camera";
import type { FrameStyle, LensStyle } from "@/data/types";

/** Modal sheet for film effects, optical lens filters, borders, self-timer, and double exposure. */
export function EffectsSheet() {
  const camera = useCamera();
  const overlayInput = useRef<HTMLInputElement | null>(null);

  return (
    <DialogSheet
      open={camera.sheet === "effects"}
      title="Efek & Lensa"
      subtitle={`${camera.preset.name} · ${camera.preset.reference}`}
      onClose={camera.closeSheet}
      headerActions={
        <PillButton size="xs" variant="subtle" onClick={camera.resetEffects}>
          <Icon name="reset" className="h-3 w-3" />
          Reset
        </PillButton>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Tone & Light sliders */}
        <div className="flex flex-col gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
          <RangeControl
            id="effect-intensity"
            label="Intensitas film"
            value={camera.effects.intensity}
            displayValue={`${camera.effects.intensity}%`}
            min={0}
            max={100}
            onChange={(value) => camera.setEffect("intensity", value)}
          />
          <RangeControl
            id="effect-tint"
            label="Tint warna"
            value={camera.effects.tint}
            displayValue={camera.effects.tint > 0 ? `+${camera.effects.tint}` : String(camera.effects.tint)}
            min={-50}
            max={50}
            onChange={(value) => camera.setEffect("tint", value)}
          />
          <RangeControl
            id="effect-leak"
            label="Light leak"
            value={camera.effects.leak}
            displayValue={`${camera.effects.leak}%`}
            min={0}
            max={100}
            onChange={(value) => camera.setEffect("leak", value)}
          />
        </div>

        {/* Lens & color gels */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#847F76]">
            Lensa & Filter Gel
          </span>
          <div className="flex flex-wrap gap-1.5">
            {lensOptions.map((option) => (
              <PillButton
                key={option.value}
                size="xs"
                variant="subtle"
                active={camera.effects.lens === option.value}
                onClick={() => camera.setEffect("lens", option.value as LensStyle)}
              >
                {option.label}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Film frame borders */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#847F76]">
            Bingkai Cetak
          </span>
          <div className="flex flex-wrap gap-1.5">
            {frameOptions.map((option) => (
              <PillButton
                key={option.value}
                size="xs"
                variant="subtle"
                active={camera.effects.frame === option.value}
                onClick={() => camera.setEffect("frame", option.value as FrameStyle | "auto")}
              >
                {option.label}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Self-timer */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#847F76]">
            Timer Jepret
          </span>
          <div className="flex gap-1.5">
            {timerOptions.map((seconds) => (
              <PillButton
                key={seconds}
                size="xs"
                variant="subtle"
                active={camera.effects.timer === seconds}
                onClick={() => camera.setEffect("timer", seconds)}
              >
                {seconds === 0 ? "Mati" : `${seconds} detik`}
              </PillButton>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-col gap-2">
          <ToggleSwitch
            label="Cap tanggal analog"
            description="Cetak tanggal jepret di sudut kanan bawah"
            checked={camera.effects.stamp}
            onChange={(value) => camera.setEffect("stamp", value)}
          />
          <ToggleSwitch
            label="Film jitter"
            description="Simulasi goyangan proyektor mekanis"
            checked={camera.effects.jitter}
            onChange={(value) => camera.setEffect("jitter", value)}
          />
          <ToggleSwitch
            label="Grid komposisi"
            description="Garis bantu rule of thirds di viewfinder"
            checked={camera.effects.grid}
            onChange={(value) => camera.setEffect("grid", value)}
          />
          <ToggleSwitch
            label="Mikrofon video"
            description="Rekam suara saat menggunakan mode video"
            checked={camera.effects.audio}
            onChange={(value) => camera.setEffect("audio", value)}
          />
        </div>

        {/* Double exposure overlay */}
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#847F76]">
            Eksposur Ganda
          </span>
          <input
            ref={overlayInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) camera.pickOverlay(file);
            }}
          />
          {camera.hasOverlay ? (
            <PillButton size="md" variant="danger" onClick={camera.clearOverlay} className="w-full">
              <Icon name="trash" className="h-4 w-4" />
              Hapus Foto Eksposur Ganda
            </PillButton>
          ) : (
            <PillButton
              size="md"
              variant="outline"
              onClick={() => overlayInput.current?.click()}
              className="w-full"
            >
              <Icon name="layers" className="h-4 w-4" />
              Pilih Foto untuk Eksposur Ganda
            </PillButton>
          )}
        </div>
      </div>
    </DialogSheet>
  );
}
