import { cameraDefaults } from "@/data/camera";
import type { CameraValues, EffectSettings, Preset, RenderSettings } from "@/data/types";

/**
 * Converts camera dial values into render-engine adjustments.
 * `hardwareZoom` is the zoom factor already applied by the camera itself.
 */
export function lookControls(values: CameraValues, isManual: boolean, hardwareZoom = 1) {
  const { aperture, iso, shutter, exposure, kelvin, zoom } = values;
  const stops = isManual ? Math.log2(
    (iso / cameraDefaults.iso) * (cameraDefaults.shutter / shutter) *
    (cameraDefaults.aperture / aperture) ** 2,
  ) : 0;
  return {
    exposure: 100 * (exposure + Math.max(-4, Math.min(4, stops))),
    warmth: (kelvin - cameraDefaults.kelvin) / 68,
    apertureBlur: isManual ? Math.max(0, 1 - aperture / cameraDefaults.aperture) : 0,
    shutterTrail: isManual ? Math.max(0, Math.log2(60 / shutter)) : 0,
    isoNoise: isManual ? Math.max(0, Math.log2(iso / cameraDefaults.iso)) * 5 : 0,
    zoom: Math.max(1, zoom / hardwareZoom),
  };
}

export function renderSettings(
  effects: EffectSettings, camera: CameraValues, manual: boolean, profile: string, hardwareZoom = 1, seed = 1,
): RenderSettings {
  const { timer: _timer, grid: _grid, audio: _audio, ...look } = effects;
  return { ...look, profile, seed, ...lookControls(camera, manual, hardwareZoom) };
}

export function bracketOffsets(count: number, step: number) {
  const half = Math.floor(count / 2);
  return Array.from({ length: count }, (_, index) => Number(((index - half) * step).toFixed(2)));
}

export const neutralLook: Preset = {
  id: "raw", name: "Asli", group: "", reference: "", color: "#f2f2ef", medium: "card", look: [1, 1, 0, 0, 0, 0, 0],
};
