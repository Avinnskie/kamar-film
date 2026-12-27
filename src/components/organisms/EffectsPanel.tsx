"use client";

import { useRef, type ReactNode } from "react";
import { Icon, PillButton, RangeControl, ToggleSwitch } from "@/components/atoms";
import { ThumbPicker } from "@/components/molecules";
import { useCamera } from "@/components/providers";
import { aspectOptions, effectDefaults, effectSliders, frameOptions, leakOptions } from "@/data/camera";
import { filterThumbs, formatSlider, gelThumbs, lensThumbs } from "./pickers";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[15px] font-semibold text-paper">{title}</h3>
      {children}
    </section>
  );
}

function Choices<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <PillButton key={option.value} size="xs" variant="subtle" active={value === option.value} onClick={() => onChange(option.value)}>
          {option.label}
        </PillButton>
      ))}
    </div>
  );
}

const usePicker = () => {
  const camera = useCamera();
  return { disabled: camera.locked, source: camera.thumbSource, preset: camera.preset, settings: camera.renderSet, layout: "grid" as const };
};

/** Colour filters with their strength (desktop sidebar). */
export function FilterPanel() {
  const camera = useCamera();
  const picker = usePicker();
  return (
    <div className="space-y-5">
      <RangeControl
        id="panel-filter" label="Kekuatan filter" value={camera.effects.filterAmount} min={0} max={100}
        origin={effectDefaults.filterAmount} disabled={camera.locked || camera.effects.filter === "none"}
        onChange={(value) => camera.setEffect("filterAmount", value)}
      />
      <ThumbPicker label="Pilih filter" options={filterThumbs} selected={camera.effects.filter} onSelect={(id) => camera.setEffect("filter", id)} {...picker} />
    </div>
  );
}

/** Lens attachments and flash gels (desktop sidebar). */
export function LensPanel() {
  const camera = useCamera();
  const picker = usePicker();
  const select = (id: string) => camera.setEffect("lens", id as typeof camera.effects.lens);
  return (
    <div className="space-y-7">
      <Section title="Lensa tempel">
        <ThumbPicker label="Pilih lensa" options={lensThumbs} selected={camera.effects.lens} onSelect={select} {...picker} />
      </Section>
      <Section title="Flash warna">
        <ThumbPicker label="Pilih warna flash" options={gelThumbs} selected={camera.effects.lens} onSelect={select} {...picker} />
      </Section>
    </div>
  );
}

/** Every effect control. On mobile the sliders already live in the tray, so the sheet starts with the rest. */
export function EffectsPanel({ sliders = true }: { sliders?: boolean }) {
  const camera = useCamera();
  const { effects, setEffect } = camera;
  const overlayInput = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-7">
      {sliders && (
        <div className="space-y-3">
          {effectSliders.map(({ key, label, hint, min, max }) => (
            <RangeControl
              key={key} id={`effect-${key}`} label={label} hint={hint} value={effects[key]} min={min} max={max}
              displayValue={formatSlider(effects[key], min)} origin={effectDefaults[key]} disabled={camera.locked}
              onChange={(value) => setEffect(key, value)}
            />
          ))}
        </div>
      )}
      <Section title="Bentuk light leak">
        <Choices
          label="Bentuk light leak" options={leakOptions} value={effects.leakStyle}
          onChange={(value) => {
            setEffect("leakStyle", value);
            if (!effects.leak) setEffect("leak", 60);
          }}
        />
      </Section>
      <Section title="Bingkai">
        <Choices label="Bingkai" options={frameOptions} value={effects.frame} onChange={(value) => setEffect("frame", value)} />
      </Section>
      <Section title="Rasio foto">
        <Choices label="Rasio foto" options={aspectOptions} value={effects.aspect} onChange={(value) => setEffect("aspect", value)} />
      </Section>
      <div className="divide-y divide-white/8">
        <ToggleSwitch label="Cap tanggal" description="Angka LED oranye di sudut foto" checked={effects.stamp} onChange={(value) => setEffect("stamp", value)} />
        <ToggleSwitch label="Goyangan film" description="Gerak kecil seperti proyektor lama" checked={effects.jitter} onChange={(value) => setEffect("jitter", value)} />
      </div>
      <Section title="Eksposur ganda">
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
            Hapus foto kedua
          </PillButton>
        ) : (
          <PillButton size="md" onClick={() => overlayInput.current?.click()} className="w-full">
            <Icon name="layers" className="h-4 w-4" />
            Pilih foto kedua
          </PillButton>
        )}
      </Section>
    </div>
  );
}
