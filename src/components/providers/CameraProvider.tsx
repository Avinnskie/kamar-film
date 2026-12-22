"use client";

import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import {
  bracketCounts, bracketSteps, cameraDefaults, CLIP_LIMIT_MS, dials, effectDefaults, flashCycle, formatEV, manualDials,
} from "@/data/camera";
import { ALL_GROUP, presetsFor } from "@/data/presets";
import type {
  CameraValues, CaptureMode, DialKey, Drawable, EffectSettings, Facing, FlashMode, Preset, RenderSettings, SourceKind,
} from "@/data/types";
import { useCameraStream } from "@/hooks/useCameraStream";
import { bracketOffsets, neutralLook, renderSettings } from "@/lib/exposure";
import { context, isDrawable, render, sizeFor, snapshot } from "@/lib/film";
import { delay, encodeJPEG, readImage, timestamp } from "@/lib/media";
import { canRecord, recordCanvas, type CanvasRecorder } from "@/lib/recorder";
import { useDrive } from "./DriveProvider";
import { useGallery } from "./GalleryProvider";

export type SheetName = "library" | "effects" | "drive" | "menu" | "gallery";
export type FlashSource = "torch" | "screen" | null;

interface BracketConfig { enabled: boolean; count: number; step: number }
interface RecordingState { start: number; still: boolean }
interface ActiveRecording extends RecordingState {
  canvas: HTMLCanvasElement;
  photo: HTMLCanvasElement | null;
  recorder: CanvasRecorder | null;
}

const PREFS_KEY = "kamar-film.prefs";
const neutralSettings = renderSettings({ ...effectDefaults, frame: "none" }, cameraDefaults, false, "");

function useCameraController() {
  const gallery = useGallery();
  const drive = useDrive();

  /* ---------- UI state ---------- */
  const [mode, setModeState] = useState<CaptureMode>("photo");
  const [group, setGroup] = useState(ALL_GROUP);
  const [presetIds, setPresetIds] = useState<Record<CaptureMode, string>>({
    photo: presetsFor("photo")[0].id, video: presetsFor("video")[0].id,
  });
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [effects, setEffects] = useState<EffectSettings>(effectDefaults);
  const [camera, setCamera] = useState<CameraValues>(cameraDefaults);
  const [manual, setManual] = useState(false);
  const [compare, setCompare] = useState(false);
  const [activeDial, setActiveDial] = useState<DialKey | null>(null);
  const [bracket, setBracket] = useState<BracketConfig>({ enabled: false, count: 5, step: 1 });
  const [bracketOffset, setBracketOffset] = useState(0);
  const [flashMode, setFlashMode] = useState<FlashMode>("off");
  const [sourceKind, setSourceKind] = useState<SourceKind>("none");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState<RecordingState | null>(null);
  const [shotCount, setShotCount] = useState(0);
  const [status, setStatus] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [screenFlash, setScreenFlash] = useState(false);
  const [shutterTick, setShutterTick] = useState(0);
  const [hasOverlay, setHasOverlay] = useState(false);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [thumbSource, setThumbSource] = useState<Drawable | null>(null);
  const [hwZoom, setHwZoom] = useState(1);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  /* ---------- imperative refs ---------- */
  const sourceRef = useRef<Drawable | null>(null);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const bracketThumbs = useRef(new Map<number, HTMLCanvasElement>());
  const shotsRef = useRef<HTMLCanvasElement[]>([]);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<ActiveRecording | null>(null);
  const dirtyRef = useRef(true);
  const notifyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setStatus(message);
    clearTimeout(notifyTimer.current);
    if (message) notifyTimer.current = setTimeout(() => setStatus(""), 2800);
  }, []);

  const handleStreamEnded = useCallback(() => {
    recorderRef.current?.recorder?.finish();
    sourceRef.current = null;
    setSourceKind("none");
    setCameraError("Kamera terputus. Aktifkan lagi untuk melanjutkan.");
  }, []);

  const stream = useCameraStream(handleStreamEnded);

  /* ---------- derived ---------- */
  const presets = presetsFor(mode);
  const preset: Preset = presets.find((item) => item.id === presetIds[mode]) ?? presets[0];
  const profile = profiles[preset.id] ?? preset.profiles?.[0] ?? "";
  const appliedHwZoom = sourceKind === "camera" ? hwZoom : 1;
  const renderSet: RenderSettings = useMemo(
    () => renderSettings(effects, camera, manual, profile, appliedHwZoom),
    [effects, camera, manual, profile, appliedHwZoom],
  );
  const bracketAvailable = mode === "photo" && !preset.motion;
  const bracketActive = bracketAvailable && bracket.enabled;
  const offsets = useMemo(
    () => bracketActive ? bracketOffsets(bracket.count, bracket.step) : [],
    [bracketActive, bracket.count, bracket.step],
  );

  /**
   * Flashlight works on BOTH front & rear cameras:
   * - Hardware LED torch whenever exposed by the track (rear LED on Android/PWA, or front LED if present).
   * - Screen Retina Flash / Ring Light on front camera (and as graceful fallback when a browser hides rear LED).
   */
  const flashSource: FlashSource = sourceKind !== "camera" ? null
    : stream.capabilities.torch ? "torch" : "screen";
  const lightOn = stream.live && flashSource !== null
    && (flashMode === "torch" || (flashMode === "on" && recording !== null && !recording.still));
  const screenLight = flashSource === "screen" && lightOn;
  const sequenceTotal = preset.sequence && !preset.burst ? preset.sequence : 0;

  /* Latest values for async flows and the render loop. */
  const latest = useRef({
    mode, preset, profile, renderSet, effects, bracketActive, bracket, bracketOffset, offsets, compare,
    facing: stream.facing, live: stream.live, sourceKind, flashMode, flashSource, busy,
    torchSupported: stream.capabilities.torch,
  });
  useLayoutEffect(() => {
    latest.current = {
      mode, preset, profile, renderSet, effects, bracketActive, bracket, bracketOffset, offsets, compare,
      facing: stream.facing, live: stream.live, sourceKind, flashMode, flashSource, busy,
      torchSupported: stream.capabilities.torch,
    };
    dirtyRef.current = true;
  });

  /* ---------- preferences ---------- */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (saved) {
        if (saved.presetIds) setPresetIds((current) => ({ ...current, ...saved.presetIds }));
        if (saved.profiles) setProfiles(saved.profiles);
        if (saved.effects) setEffects({ ...effectDefaults, ...saved.effects });
        if (saved.bracket) setBracket((current) => ({ ...current, ...saved.bracket }));
      }
    } catch { /* ignore corrupt prefs */ }
    setPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ presetIds, profiles, effects, bracket }));
    } catch { /* storage blocked */ }
  }, [prefsLoaded, presetIds, profiles, effects, bracket]);

  /* ---------- camera ---------- */
  const startCamera = useCallback(async (facing?: Facing) => {
    setBusy(true);
    setCameraError("");
    const result = await stream.open(facing ?? latest.current.facing);
    if (result.status === "live") {
      sourceRef.current = result.video;
      shotsRef.current = [];
      setShotCount(0);
      setSourceKind("camera");
    } else if (result.status === "error") {
      setCameraError(result.message);
      if (latest.current.sourceKind === "camera") {
        sourceRef.current = null;
        setSourceKind("none");
      }
    }
    setBusy(false);
  }, [stream]);

  const flip = useCallback(() => {
    startCamera(latest.current.facing === "environment" ? "user" : "environment");
  }, [startCamera]);

  const startRef = useRef(startCamera);
  useEffect(() => { startRef.current = startCamera; }, [startCamera]);

  // Open the camera automatically when permission was already granted.
  useEffect(() => {
    navigator.permissions?.query({ name: "camera" as PermissionName })
      .then((permission) => { if (permission.state === "granted") startRef.current(); })
      .catch(() => undefined);
  }, []);

  // Release the camera in the background and resume when visible again.
  useEffect(() => {
    let resume = false;
    const onVisibility = () => {
      if (document.hidden) {
        recorderRef.current?.recorder?.finish();
        if (latest.current.live) {
          resume = true;
          stream.stop();
          sourceRef.current = null;
          setSourceKind("none");
        }
      } else if (resume) {
        resume = false;
        startRef.current();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stream]);

  // Hardware zoom when the camera supports it; the rest is digital.
  useEffect(() => {
    if (!stream.live || !stream.capabilities.zoom) {
      setHwZoom(1);
      return;
    }
    let cancelled = false;
    stream.applyZoom(camera.zoom).then((applied) => { if (!cancelled) setHwZoom(applied); });
    return () => { cancelled = true; };
  }, [stream, stream.live, stream.capabilities.zoom, camera.zoom]);

  // Keep the hardware torch synchronized when active on the current camera.
  useEffect(() => {
    if (!stream.live) return;
    if (flashSource === "torch") {
      stream.setTorch(lightOn);
    }
  }, [stream, stream.live, flashSource, lightOn, stream.facing]);

  // Only reset flash when leaving camera mode (not mid-flip while busy).
  useEffect(() => {
    if (sourceKind !== "camera" && !busy && flashMode !== "off") {
      setFlashMode("off");
    }
  }, [sourceKind, busy, flashMode]);

  /* ---------- preview render loop ---------- */
  useEffect(() => {
    let frame = 0;
    let lastFrame = 0;
    let lastBracket = 0;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      const canvas = previewRef.current;
      const source = sourceRef.current;
      const state = latest.current;
      const active = recorderRef.current;
      if (!canvas || !isDrawable(source)) return;
      const animated = state.live || state.preset.motion || state.renderSet.jitter || active;
      const interval = state.preset.effect === "stop" ? 150 : 33;
      if (!dirtyRef.current && !(animated && time - lastFrame > interval)) return;

      const box = canvas.parentElement ?? canvas;
      const width = Math.min(720, Math.max(200, Math.round(box.clientWidth)));
      const height = Math.max(2, Math.round(width * box.clientHeight / Math.max(1, box.clientWidth)));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const mirror = source instanceof HTMLVideoElement && state.facing === "user";
      const options = { time, shots: shotsRef.current, overlay: overlayRef.current, mirror };

      const activeFrame = state.renderSet.frame === "auto" ? state.preset.frame : state.renderSet.frame;
      const keepAspect =
        state.sourceKind === "file" ||
        Boolean(state.preset.ratio || state.preset.sequence || (activeFrame && activeFrame !== "none"));

      if (active) {
        const output = active.canvas;
        render(output, active.photo || source, state.preset, state.renderSet, active.photo
          ? { ...options, mirror: false, time: time - active.start } : options);
        const ctx = context(canvas);
        const scale = Math.min(width / output.width, height / output.height);
        const w = output.width * scale;
        const h = output.height * scale;
        ctx.fillStyle = "#090908";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(output, (width - w) / 2, (height - h) / 2, w, h);
      } else if (state.compare) {
        render(canvas, source, neutralLook, { ...neutralSettings, zoom: state.renderSet.zoom }, { mirror, aspect: keepAspect });
      } else {
        const exposure = state.renderSet.exposure + (state.bracketActive ? state.bracketOffset * 100 : 0);
        render(canvas, source, state.preset, { ...state.renderSet, exposure }, { ...options, aspect: keepAspect });
      }

      if (state.offsets.length && (dirtyRef.current || time - lastBracket >= 220)) {
        for (const offset of state.offsets) {
          const thumb = bracketThumbs.current.get(offset);
          if (thumb) render(thumb, source, state.preset, { ...state.renderSet, exposure: state.renderSet.exposure + offset * 100 }, options);
        }
        lastBracket = time;
      }
      lastFrame = time;
      dirtyRef.current = false;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  /* Thumbnails for the film library: strictly real live frame or imported photo (null when none). */
  const libraryVisible = sheet === "library";
  useEffect(() => {
    if (sourceKind === "none") {
      setThumbSource(null);
      return;
    }
    const captureThumb = () => {
      const source = sourceRef.current;
      if (isDrawable(source)) {
        setThumbSource(snapshot(source, source instanceof HTMLVideoElement && latest.current.facing === "user", 320));
      } else {
        setThumbSource(null);
      }
    };
    const timer = setTimeout(captureThumb, sourceKind === "camera" ? 550 : 0);
    return () => clearTimeout(timer);
  }, [sourceKind, stream.facing, libraryVisible]);

  const driveRef = useRef(drive);
  useLayoutEffect(() => { driveRef.current = drive; });

  /** Automatically uploads a newly captured shot to Drive when auto-sync is enabled. */
  const syncShotToDrive = useCallback((shot: ReturnType<typeof gallery.addShot>) => {
    const currentDrive = driveRef.current;
    if (!currentDrive.connected || !currentDrive.autoUpload) return;
    const variant = shot.variants[shot.selected] ?? shot.variants[0];
    if (!variant) return;
    currentDrive.upload(variant.file)
      .then((link) => {
        gallery.markSaved(shot.id, shot.selected, link);
        notify("Tersimpan otomatis ke Google Drive.");
      })
      .catch(() => {
        notify("Tersimpan di galeri (unggah otomatis Drive gagal).");
      });
  }, [gallery, notify]);

  /* ---------- capture ---------- */
  const startRecording = useCallback((canvas: HTMLCanvasElement, { photo = null, audio = null }: {
    photo?: HTMLCanvasElement | null; audio?: MediaStream | null;
  }) => {
    const { preset: activePreset } = latest.current;
    const date = new Date();
    const active: ActiveRecording = { canvas, photo, start: performance.now(), still: Boolean(photo), recorder: null };
    const finished = () => {
      if (recorderRef.current === active) recorderRef.current = null;
      setRecording(null);
    };
    active.recorder = recordCanvas(canvas, {
      audio,
      limitMs: photo ? 2000 : CLIP_LIMIT_MS,
      onDone: (blob) => {
        finished();
        if (!blob) {
          notify("Rekaman kosong. Coba lagi.");
          return;
        }
        const extension = blob.type === "video/mp4" ? "mp4" : "webm";
        const shot = gallery.addShot("video", activePreset.name, [{
          blob, name: `kamar-film-${activePreset.id}-${timestamp(date)}.${extension}`, label: photo ? "Klip" : "Video",
        }]);
        notify(photo ? "Klip tersimpan di galeri." : "Video tersimpan di galeri.");
        syncShotToDrive(shot);
      },
      onError: () => {
        finished();
        notify("Perekaman gagal. Coba lagi.");
      },
    });
    recorderRef.current = active;
    setRecording({ start: active.start, still: active.still });
  }, [gallery, notify, syncShotToDrive]);

  const runCountdown = useCallback(async () => {
    const seconds = latest.current.effects.timer;
    if (!seconds || latest.current.sourceKind !== "camera") return;
    for (let left = seconds; left > 0; left--) {
      setCountdown(left);
      await delay(1000);
      if (!latest.current.live) break;
    }
    setCountdown(0);
  }, []);

  /**
   * Fires flash for a still capture:
   * - Hardware LED torch (rear or front if hardware LED is supported)
   * - Screen Retina Flash (front camera or browsers without rear LED API)
   */
  const fireFlash = useCallback(async () => {
    const { flashMode: modeNow, flashSource: sourceNow } = latest.current;
    if (modeNow !== "on" || !sourceNow) return () => undefined;
    if (sourceNow === "torch") {
      const lit = await stream.setTorch(true);
      if (lit) {
        await delay(420);
        return () => { if (latest.current.flashMode !== "torch") stream.setTorch(false); };
      }
    }
    setScreenFlash(true);
    await delay(420);
    return () => setScreenFlash(false);
  }, [stream]);

  const capturePhoto = useCallback(async () => {
    await runCountdown();
    const state = latest.current;
    const { preset: shotPreset, renderSet: settings } = state;
    const source = sourceRef.current;
    if (!isDrawable(source)) throw new Error("Kamera belum siap. Coba lagi.");
    const isVideo = source instanceof HTMLVideoElement;
    const mirror = isVideo && state.facing === "user";
    const date = new Date();
    let still: HTMLCanvasElement;

    const endFlash = await fireFlash();
    try {
      if (shotPreset.burst && shotPreset.sequence) {
        shotsRef.current = [];
        for (let index = 0; index < shotPreset.sequence; index++) {
          if (isVideo && !latest.current.live) throw new Error("Kamera terputus sebelum semua frame selesai.");
          shotsRef.current.push(snapshot(source, mirror));
          setShotCount(shotsRef.current.length);
          setShutterTick((tick) => tick + 1);
          if (index + 1 < shotPreset.sequence) await delay(165);
        }
      } else if (shotPreset.sequence) {
        shotsRef.current.push(snapshot(source, mirror));
        setShotCount(shotsRef.current.length);
      }
      still = snapshot(source, mirror);
    } finally {
      endFlash();
    }
    setShutterTick((tick) => tick + 1);

    if (shotPreset.sequence && !shotPreset.burst && shotsRef.current.length < shotPreset.sequence) {
      notify(`Frame ${shotsRef.current.length}/${shotPreset.sequence} diambil.`);
      return;
    }

    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = sizeFor(still, shotPreset, shotPreset.motion ? 720 : 2048);
    const options = {
      overlay: overlayRef.current, shots: shotsRef.current, date, mirror: false,
      time: settings.jitter ? performance.now() : 0,
    };
    const name = `kamar-film-${shotPreset.id}-${timestamp(date)}`;

    try {
      if (state.bracketActive) {
        const variantOffsets = bracketOffsets(state.bracket.count, state.bracket.step);
        const variants = [];
        for (const offset of variantOffsets) {
          render(canvas, still, shotPreset, { ...settings, exposure: settings.exposure + offset * 100 }, options);
          variants.push({ blob: await encodeJPEG(canvas), name: `${name}-${formatEV(offset)}ev.jpg`, label: `${formatEV(offset)} EV` });
        }
        const selected = Math.max(0, variantOffsets.indexOf(state.bracketOffset));
        const shot = gallery.addShot("image", shotPreset.name, variants, selected);
        notify(`${variants.length} varian EV tersimpan.`);
        syncShotToDrive(shot);
      } else if (shotPreset.motion && canRecord(canvas)) {
        render(canvas, still, shotPreset, settings, options);
        startRecording(canvas, { photo: still });
      } else {
        render(canvas, still, shotPreset, settings, options);
        const shot = gallery.addShot("image", shotPreset.name, [{ blob: await encodeJPEG(canvas), name: `${name}.jpg`, label: "Foto" }]);
        notify("Foto tersimpan di galeri.");
        syncShotToDrive(shot);
      }
    } finally {
      shotsRef.current = [];
      setShotCount(0);
    }
  }, [fireFlash, gallery, notify, runCountdown, startRecording, syncShotToDrive]);

  const captureVideo = useCallback(async () => {
    const state = latest.current;
    const source = sourceRef.current;
    if (!(source instanceof HTMLVideoElement) || !state.live || !isDrawable(source)) {
      throw new Error("Aktifkan kamera untuk merekam video.");
    }
    await runCountdown();
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = sizeFor(source, state.preset, 720);
    render(canvas, source, state.preset, state.renderSet, {
      time: performance.now(), overlay: overlayRef.current, mirror: state.facing === "user",
    });
    let audio: MediaStream | null = null;
    if (state.effects.audio) {
      try {
        audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        notify("Mikrofon tidak diizinkan. Merekam tanpa suara.");
      }
    }
    if (!latest.current.live) {
      audio?.getTracks().forEach((track) => track.stop());
      throw new Error("Kamera terputus sebelum rekaman dimulai.");
    }
    startRecording(canvas, { audio });
  }, [notify, runCountdown, startRecording]);

  const capture = useCallback(async () => {
    const active = recorderRef.current;
    if (active) {
      if (!active.still) active.recorder?.finish();
      return;
    }
    if (latest.current.busy || !sourceRef.current) return;
    setCompare(false);
    setBusy(true);
    try {
      if (latest.current.mode === "photo") await capturePhoto();
      else await captureVideo();
    } catch (error) {
      notify((error as Error).message || "Pemotretan gagal.");
    } finally {
      setBusy(false);
    }
  }, [capturePhoto, captureVideo, notify]);

  /* ---------- imports ---------- */
  const importPhoto = useCallback(async (file: File) => {
    setBusy(true);
    try {
      const image = await readImage(file);
      stream.stop();
      sourceRef.current = snapshot(image, false);
      shotsRef.current = [];
      setShotCount(0);
      setCameraError("");
      setSourceKind("file");
      if (latest.current.mode !== "photo") {
        setModeState("photo");
        setGroup(ALL_GROUP);
      }
      notify("Foto impor siap. Tekan rana untuk memproses.");
    } catch {
      notify("Foto tidak dapat dibaca. Coba JPEG, PNG, atau WebP.");
    } finally {
      setBusy(false);
    }
  }, [notify, stream]);

  const pickOverlay = useCallback(async (file: File) => {
    try {
      overlayRef.current = snapshot(await readImage(file), false);
      setHasOverlay(true);
      notify("Eksposur ganda aktif.");
    } catch {
      notify("Foto tidak dapat dibaca.");
    }
  }, [notify]);

  const clearOverlay = useCallback(() => {
    overlayRef.current = null;
    setHasOverlay(false);
  }, []);

  /* ---------- settings actions ---------- */
  const resetSequence = () => {
    shotsRef.current = [];
    setShotCount(0);
  };

  const setMode = (next: CaptureMode) => {
    if (next === mode || recording) return;
    setModeState(next);
    setGroup(ALL_GROUP);
    setCompare(false);
    resetSequence();
  };

  const selectPreset = (next: Preset) => {
    setPresetIds((current) => ({ ...current, [mode]: next.id }));
    setCompare(false);
    resetSequence();
  };

  const setProfile = (value: string) => setProfiles((current) => ({ ...current, [preset.id]: value }));

  const setEffect = <K extends keyof EffectSettings>(key: K, value: EffectSettings[K]) =>
    setEffects((current) => ({ ...current, [key]: value }));

  const resetEffects = () => {
    setEffects(effectDefaults);
    clearOverlay();
  };

  const setDialValue = (key: DialKey, value: number) => {
    setCamera((current) => ({ ...current, [key]: value }));
    if (manualDials.includes(key)) setManual(true);
    setCompare(false);
  };

  const stepDial = (key: DialKey, direction: 1 | -1) => {
    const { values } = dials[key];
    const index = values.indexOf(camera[key]);
    const next = values[Math.max(0, Math.min(values.length - 1, index + direction))];
    if (next !== camera[key]) setDialValue(key, next);
  };

  const toggleDial = (key: DialKey) => setActiveDial((current) => current === key ? null : key);

  const resetCamera = () => {
    setCamera(cameraDefaults);
    setManual(false);
    setCompare(false);
  };

  const toggleBracket = () => {
    setBracket((current) => ({ ...current, enabled: !current.enabled }));
    setBracketOffset(0);
    setActiveDial(null);
  };

  const setBracketCount = (count: number) => {
    if (!bracketCounts.includes(count)) return;
    setBracket((current) => ({ ...current, count }));
    setBracketOffset(0);
  };

  const shiftBracketStep = (direction: 1 | -1) => {
    const index = bracketSteps.indexOf(bracket.step);
    const step = bracketSteps[Math.max(0, Math.min(bracketSteps.length - 1, index + direction))];
    setBracket((current) => ({ ...current, step }));
    setBracketOffset(0);
  };

  const cycleFlash = async () => {
    if (sourceKind !== "camera" || !stream.live) {
      notify("Aktifkan kamera untuk menyalakan flash.");
      return;
    }
    const next = flashCycle[(flashCycle.indexOf(flashMode) + 1) % flashCycle.length];
    let usingTorch = stream.capabilities.torch;

    // On rear camera, try probing hardware LED once when turning on torch if capabilities didn't advertise it.
    if (next === "torch" && !usingTorch && stream.facing === "environment") {
      usingTorch = await stream.setTorch(true);
    }

    setFlashMode(next);
    if (next === "off") {
      notify("Flash mati");
    } else if (usingTorch) {
      notify(next === "on" ? "Flash LED aktif saat jepret" : "Senter LED aktif");
    } else if (stream.facing === "user") {
      notify(next === "on" ? "Flash layar depan aktif" : "Lampu layar depan aktif");
    } else {
      notify(next === "on"
        ? "Flash layar aktif (LED belakang tidak diekspos browser)"
        : "Lampu layar aktif (LED belakang tidak diekspos browser)");
    }
  };

  const openSheet = (name: SheetName) => setSheet(name);
  const closeSheet = () => setSheet(null);

  const registerPreview = useCallback((canvas: HTMLCanvasElement | null) => {
    previewRef.current = canvas;
    dirtyRef.current = true;
  }, []);

  const registerBracketThumb = useCallback((offset: number, canvas: HTMLCanvasElement | null) => {
    if (canvas) bracketThumbs.current.set(offset, canvas);
    else bracketThumbs.current.delete(offset);
    dirtyRef.current = true;
  }, []);

  const locked = busy || recording !== null;

  return {
    videoRef: stream.videoRef, registerPreview, registerBracketThumb,
    mode, setMode, group, setGroup, presets, preset, selectPreset, profile, setProfile,
    effects, setEffect, resetEffects,
    camera, setDialValue, stepDial, resetCamera, manual, toggleManual: () => setManual((value) => !value),
    activeDial, toggleDial, closeDial: () => setActiveDial(null),
    compare, toggleCompare: () => setCompare((value) => !value),
    bracket, bracketAvailable, bracketActive, offsets, bracketOffset, setBracketOffset, toggleBracket, setBracketCount, shiftBracketStep,
    flashMode, flashSource, cycleFlash, screenFlash, screenLight,
    live: stream.live, facing: stream.facing, canFlip: stream.canFlip, hardwareZoom: Boolean(stream.capabilities.zoom),
    sourceKind, cameraError, startCamera, flip,
    busy, locked, recording, shotCount, sequenceTotal, countdown, shutterTick, status, notify,
    hasOverlay, pickOverlay, clearOverlay, importPhoto, capture,
    sheet, openSheet, closeSheet, thumbSource,
  };
}

export type CameraContextValue = ReturnType<typeof useCameraController>;
const CameraContext = createContext<CameraContextValue | null>(null);

export function CameraProvider({ children }: { children: ReactNode }) {
  const value = useCameraController();
  return <CameraContext.Provider value={value}>{children}</CameraContext.Provider>;
}

export function useCamera() {
  const value = useContext(CameraContext);
  if (!value) throw new Error("useCamera harus dipakai di dalam CameraProvider.");
  return value;
}
