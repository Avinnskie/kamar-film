"use client";

import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import { brand, STORAGE_ID } from "@/data/brand";
import {
  bracketCounts, bracketSteps, cameraDefaults, CLIP_LIMIT_MS, dials, effectDefaults, flashCycle, formatEV, manualDials,
  MAX_ZOOM, optionDefaults, zoomStops,
} from "@/data/camera";
import { ALL_GROUP, presetsFor } from "@/data/presets";
import type {
  CameraOptions, CameraValues, CaptureMode, DialKey, Drawable, EffectSettings, Facing, FlashMode, Preset, RenderSettings, SourceKind,
} from "@/data/types";
import { useCameraStream } from "@/hooks/useCameraStream";
import { useFilmPreview, type PreviewState } from "@/hooks/useFilmPreview";
import { bracketOffsets, renderSettings } from "@/lib/exposure";
import { hasGPU, isDrawable, meterAt, releasePrint, render, sizeFor, snapshot } from "@/lib/film";
import { composeLayout, coverMap } from "@/lib/film-layout";
import { delay, encodeJPEG, haptic, nextPaint, readImage, timestamp } from "@/lib/media";
import { canRecord, recordCanvas, type CanvasRecorder } from "@/lib/recorder";
import { useDrive } from "./DriveProvider";
import { useGallery } from "./GalleryProvider";

export type SheetName = "library" | "effects" | "drive" | "menu" | "gallery";
export type TrayName = "film" | "filter" | "effects" | "lens" | "manual";
export type FlashSource = "torch" | "screen" | null;
/** Focus point on the viewfinder, 0–1 from the top-left. */
export interface Reticle { x: number; y: number; id: number }

interface BracketConfig { enabled: boolean; count: number; step: number }
interface RecordingState { start: number; still: boolean }
interface ActiveRecording extends RecordingState {
  canvas: HTMLCanvasElement;
  photo: Drawable | null;
  recorder: CanvasRecorder | null;
}

const PREFS_KEY = `${STORAGE_ID}.prefs`;
/** Prints waiting to be developed; beyond this the shutter waits so memory stays bounded. */
const MAX_PENDING = 6;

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
  const [options, setOptions] = useState<CameraOptions>(optionDefaults);
  const [tray, setTray] = useState<TrayName>("film");
  const [reticle, setReticle] = useState<Reticle | null>(null);
  const [pending, setPending] = useState(0);
  const [shotSeed, setShotSeed] = useState(1);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  /* ---------- imperative refs ---------- */
  const sourceRef = useRef<Drawable | null>(null);
  const shotsRef = useRef<HTMLCanvasElement[]>([]);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<ActiveRecording | null>(null);
  const countdownCancel = useRef(false);
  const counting = useRef(false);
  const developQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingRef = useRef(0);
  const reticleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
  const lensZoom = sourceKind === "camera" ? stream.lensZoom : 1;
  const renderSet: RenderSettings = useMemo(
    () => renderSettings(effects, camera, manual, profile, lensZoom, shotSeed),
    [effects, camera, manual, profile, lensZoom, shotSeed],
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

  const zoomRange = useMemo(() => {
    const lens = sourceKind === "camera" ? stream.capabilities.zoom : null;
    const min = lens && lens.min < .95 ? Math.max(.5, lens.min) : 1;
    return { min, max: MAX_ZOOM, stops: min < 1 ? [Number(min.toFixed(1)), ...zoomStops] : zoomStops };
  }, [sourceKind, stream.capabilities.zoom]);

  /* Latest values for async flows and the render loop. */
  const snapshotState = () => ({
    mode, preset, profile, renderSet, effects, camera, options, bracketActive, bracket, bracketOffset, offsets, compare,
    facing: stream.facing, live: stream.live, sourceKind, flashMode, flashSource, busy,
    still: stream.capabilities.still,
  });
  const latest = useRef(snapshotState());
  const previewState = useRef<PreviewState>(null!);
  const currentPreview = (): PreviewState => ({
    preset, renderSet, live: stream.live, facing: stream.facing, compare, offsets, smooth: options.smooth,
    bracketExposure: bracketActive ? bracketOffset * 100 : 0,
  });
  previewState.current ??= currentPreview();
  const { canvasRef, registerPreview, registerBracketThumb, invalidate, statsRef } = useFilmPreview({
    sourceRef, shotsRef, overlayRef, recordingRef: recorderRef, stateRef: previewState,
  });
  useLayoutEffect(() => {
    latest.current = snapshotState();
    previewState.current = currentPreview();
    invalidate();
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
        if (saved.options) setOptions({ ...optionDefaults, ...saved.options });
      }
    } catch { /* ignore corrupt prefs */ }
    setPrefsLoaded(true);
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ presetIds, profiles, effects, bracket, options }));
    } catch { /* storage blocked */ }
  }, [prefsLoaded, presetIds, profiles, effects, bracket, options]);

  /* ---------- camera ---------- */
  const startCamera = useCallback(async (facing?: Facing) => {
    setBusy(true);
    setCameraError("");
    setReticle(null);
    setCamera((current) => ({ ...current, zoom: 1 }));
    const { mode: activeMode, options: activeOptions } = latest.current;
    const result = await stream.open({
      facing: facing ?? latest.current.facing, mode: activeMode, smooth: activeOptions.smooth,
    });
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
  const { stop: stopStream, applyZoom, setTorch, configure, live: streamLive } = stream;
  const resumeRef = useRef(false);
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        recorderRef.current?.recorder?.finish();
        if (latest.current.live) {
          resumeRef.current = true;
          stopStream();
          sourceRef.current = null;
          setSourceKind("none");
        }
      } else if (resumeRef.current) {
        resumeRef.current = false;
        startRef.current();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stopStream]);

  // The lens follows the zoom value; whatever it cannot reach is digital.
  useEffect(() => {
    if (streamLive) applyZoom(camera.zoom);
  }, [streamLive, applyZoom, camera.zoom]);

  // Keep the hardware torch synchronized when active on the current camera.
  useEffect(() => {
    if (streamLive && flashSource === "torch") setTorch(lightOn);
  }, [streamLive, flashSource, lightOn, setTorch]);

  // Keep the screen awake while the viewfinder is running.
  useEffect(() => {
    if (!streamLive || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let released = false;
    navigator.wakeLock.request("screen")
      .then((sentinel) => { if (released) sentinel.release(); else lock = sentinel; })
      .catch(() => undefined);
    return () => { released = true; lock?.release().catch(() => undefined); };
  }, [streamLive]);

  // Only reset flash when leaving camera mode (not mid-flip while busy).
  useEffect(() => {
    if (sourceKind !== "camera" && !busy && flashMode !== "off") {
      setFlashMode("off");
    }
  }, [sourceKind, busy, flashMode]);

  /* Thumbnails show the real live frame or imported photo, refreshed whenever a picker opens. */
  const pickerKey = `${sheet === "library"}:${tray}`;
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
    const timer = setTimeout(captureThumb, sourceKind === "camera" ? 450 : 0);
    return () => clearTimeout(timer);
  }, [sourceKind, stream.facing, pickerKey]);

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
    photo?: Drawable | null; audio?: MediaStream | null;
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
          blob, name: `${brand.slug}-${activePreset.id}-${timestamp(date)}.${extension}`, label: photo ? "Klip" : "Video",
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
    if (!seconds || latest.current.sourceKind !== "camera") return true;
    countdownCancel.current = false;
    counting.current = true;
    for (let left = seconds; left > 0 && !countdownCancel.current && latest.current.live; left--) {
      setCountdown(left);
      for (let slice = 0; slice < 10 && !countdownCancel.current; slice++) await delay(100);
    }
    counting.current = false;
    setCountdown(0);
    return !countdownCancel.current;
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
        await delay(380);
        return () => { if (latest.current.flashMode !== "torch") stream.setTorch(false); };
      }
    }
    setScreenFlash(true);
    await delay(380);
    return () => setScreenFlash(false);
  }, [stream]);

  /** Freezes the current frame. The full-sensor path is optional because it takes longer. */
  const grabStill = useCallback(async (source: Drawable, mirror: boolean) => {
    if (latest.current.options.fullRes && latest.current.still && source instanceof HTMLVideoElement) {
      const photo = await stream.takeStill();
      if (photo) {
        const canvas = snapshot(photo, mirror);
        photo.close();
        return canvas;
      }
    }
    return snapshot(source, mirror);
  }, [stream]);

  /** Runs print jobs one after another in the background, so the shutter is free immediately. */
  const develop = useCallback((job: () => Promise<void>) => {
    pendingRef.current++;
    setPending(pendingRef.current);
    developQueue.current = developQueue.current
      .then(nextPaint)
      .then(job)
      .catch((error: unknown) => notify((error as Error).message || "Foto gagal diproses."))
      .finally(() => {
        pendingRef.current--;
        setPending(pendingRef.current);
      });
  }, [notify]);

  const capturePhoto = useCallback(async () => {
    if (!await runCountdown()) return;
    const state = latest.current;
    const { preset: shotPreset, renderSet: settings } = state;
    const source = sourceRef.current;
    if (!isDrawable(source)) throw new Error("Kamera belum siap. Coba lagi.");
    const isVideo = source instanceof HTMLVideoElement;
    const mirror = isVideo && state.facing === "user";
    const date = new Date();
    const click = () => {
      setShutterTick((tick) => tick + 1);
      if (state.options.haptics) haptic(14);
    };
    let still: HTMLCanvasElement;

    const endFlash = await fireFlash();
    try {
      if (shotPreset.burst && shotPreset.sequence) {
        shotsRef.current = [];
        for (let index = 0; index < shotPreset.sequence; index++) {
          if (isVideo && !latest.current.live) throw new Error("Kamera terputus sebelum semua frame selesai.");
          shotsRef.current.push(snapshot(source, mirror, 1600));
          setShotCount(shotsRef.current.length);
          click();
          if (index + 1 < shotPreset.sequence) await delay(165);
        }
        still = shotsRef.current[shotsRef.current.length - 1];
      } else if (shotPreset.sequence) {
        still = snapshot(source, mirror, 1600);
        shotsRef.current = [...shotsRef.current, still];
        setShotCount(shotsRef.current.length);
        click();
      } else {
        if (!state.options.fullRes) click();
        still = await grabStill(source, mirror);
        if (state.options.fullRes) click();
      }
    } finally {
      endFlash();
    }

    if (shotPreset.sequence && !shotPreset.burst && shotsRef.current.length < shotPreset.sequence) {
      return;
    }

    const shots = shotsRef.current;
    shotsRef.current = [];
    setShotCount(0);
    setShotSeed((seed) => seed + 1);
    const makeCanvas = () => {
      const canvas = document.createElement("canvas");
      const limit = shotPreset.motion ? 960 : hasGPU() ? 4096 : 2048;
      [canvas.width, canvas.height] = sizeFor(still, shotPreset, limit, settings.aspect);
      return canvas;
    };
    const print = { overlay: overlayRef.current, shots, date, mirror: false, time: settings.jitter ? performance.now() : 0 };
    const name = `${brand.slug}-${shotPreset.id}-${timestamp(date)}`;

    if (shotPreset.motion && !state.bracketActive) {
      const canvas = makeCanvas();
      if (canRecord(canvas)) {
        render(canvas, still, shotPreset, settings, print);
        startRecording(canvas, { photo: still });
        return;
      }
    }

    develop(async () => {
      const canvas = makeCanvas();
      try {
        if (state.bracketActive) {
          const variantOffsets = bracketOffsets(state.bracket.count, state.bracket.step);
          const variants = [];
          for (const offset of variantOffsets) {
            render(canvas, still, shotPreset, { ...settings, exposure: settings.exposure + offset * 100 }, print);
            variants.push({ blob: await encodeJPEG(canvas), name: `${name}-${formatEV(offset)}ev.jpg`, label: `${formatEV(offset)} EV` });
          }
          const selected = Math.max(0, variantOffsets.indexOf(state.bracketOffset));
          syncShotToDrive(gallery.addShot("image", shotPreset.name, variants, selected));
          notify(`${variants.length} varian EV tersimpan`);
        } else {
          render(canvas, still, shotPreset, settings, print);
          syncShotToDrive(gallery.addShot("image", shotPreset.name, [{ blob: await encodeJPEG(canvas), name: `${name}.jpg`, label: "Foto" }]));
        }
      } finally {
        releasePrint(still);
        canvas.width = canvas.height = 0;
      }
    });
  }, [develop, fireFlash, gallery, grabStill, notify, runCountdown, startRecording, syncShotToDrive]);

  const captureVideo = useCallback(async () => {
    const state = latest.current;
    const source = sourceRef.current;
    if (!(source instanceof HTMLVideoElement) || !state.live || !isDrawable(source)) {
      throw new Error("Aktifkan kamera untuk merekam video.");
    }
    // Ask for the microphone first, so the permission prompt never eats into the clip.
    let audio: MediaStream | null = null;
    if (state.effects.audio) {
      try {
        audio = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
        });
      } catch {
        notify("Mikrofon tidak diizinkan. Merekam tanpa suara.");
      }
    }
    const dropAudio = () => audio?.getTracks().forEach((track) => track.stop());
    if (!await runCountdown()) {
      dropAudio();
      return;
    }
    if (!latest.current.live) {
      dropAudio();
      throw new Error("Kamera terputus sebelum rekaman dimulai.");
    }
    const { preset: clipPreset, renderSet: clipSettings, facing } = latest.current;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = sizeFor(source, clipPreset, hasGPU() ? 1280 : 640, clipSettings.aspect);
    render(canvas, source, clipPreset, clipSettings, {
      time: performance.now(), overlay: overlayRef.current, mirror: facing === "user",
    });
    if (state.options.haptics) haptic(20);
    startRecording(canvas, { audio });
  }, [notify, runCountdown, startRecording]);

  const capture = useCallback(async () => {
    const active = recorderRef.current;
    if (active) {
      if (!active.still) active.recorder?.finish();
      return;
    }
    if (counting.current) {
      countdownCancel.current = true;
      return;
    }
    if (latest.current.busy || !sourceRef.current || pendingRef.current >= MAX_PENDING) return;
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
      sourceRef.current = snapshot(image, false, 4096);
      shotsRef.current = [];
      setShotCount(0);
      setCameraError("");
      setSourceKind("file");
      if (latest.current.mode !== "photo") {
        setModeState("photo");
        setGroup(ALL_GROUP);
      }
      notify("Foto siap. Tekan rana untuk mencetak.");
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
    if (stream.live) configure(next, options.smooth);
  };

  const setOption = <K extends keyof CameraOptions>(key: K, value: CameraOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
    if (key === "smooth" && stream.live) configure(mode, Boolean(value));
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

  const setZoom = useCallback((value: number) => {
    setCamera((current) => ({ ...current, zoom: Math.max(zoomRange.min, Math.min(zoomRange.max, value)) }));
  }, [zoomRange]);

  /** Tap on the viewfinder: real focus and metering when the browser allows it, brightness metering otherwise. */
  const { focusAt, releaseFocus } = stream;
  const focus = useCallback(async (x: number, y: number) => {
    const source = sourceRef.current;
    const canvas = canvasRef.current;
    if (!canvas || !isDrawable(source)) return;
    const { preset: activePreset, renderSet: settings, facing, live } = latest.current;
    const { area, cells } = composeLayout(canvas.width, canvas.height, activePreset, settings);
    const px = (x * canvas.width - area.x) / area.w;
    const py = (y * canvas.height - area.y) / area.h;
    if (px < 0 || py < 0 || px > 1 || py > 1) return;
    setReticle((current) => ({ x, y, id: (current?.id ?? 0) + 1 }));
    clearTimeout(reticleTimer.current);
    reticleTimer.current = setTimeout(() => {
      setReticle(null);
      releaseFocus();
    }, 4500);
    const map = coverMap(source, area.w / area.h, { zoom: settings.zoom, mirror: live && facing === "user" });
    const sx = cells.length ? .5 : map[0] + px * map[2];
    const sy = cells.length ? .5 : map[1] + py * map[3];
    if (live && await focusAt(sx, sy)) return;
    const linear = Math.max(.004, meterAt(source, sx, sy) ** 2.2);
    const wanted = Math.max(-1.7, Math.min(1.7, Math.log2(.2 / linear) * .55));
    const nearest = dials.exposure.values.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a));
    setCamera((current) => ({ ...current, exposure: nearest }));
  }, [canvasRef, focusAt, releaseFocus]);

  /** Keeps the focus square on screen while exposure is being dragged. */
  const holdReticle = useCallback(() => {
    clearTimeout(reticleTimer.current);
    reticleTimer.current = setTimeout(() => {
      setReticle(null);
      releaseFocus();
    }, 2200);
  }, [releaseFocus]);

  const stepDial = (key: DialKey, direction: 1 | -1) => {
    const { values } = dials[key];
    const index = values.indexOf(camera[key]);
    const next = values[Math.max(0, Math.min(values.length - 1, index + direction))];
    if (next !== camera[key]) setDialValue(key, next);
  };

  const toggleDial = (key: DialKey) => setActiveDial((current) => current === key ? null : key);

  const resetCamera = () => {
    setCamera((current) => ({ ...cameraDefaults, zoom: current.zoom }));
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

  const locked = busy || recording !== null;

  return {
    videoRef: stream.videoRef, registerPreview, registerBracketThumb, statsRef,
    renderSet, options, setOption, tray, setTray, reticle, focus, holdReticle, zoomRange, setZoom, pending,
    canSmooth: stream.capabilities.highFps, canFullRes: stream.capabilities.still,
    mode, setMode, group, setGroup, presets, preset, selectPreset, profile, setProfile,
    effects, setEffect, resetEffects,
    camera, setDialValue, stepDial, resetCamera, manual, toggleManual: () => setManual((value) => !value),
    activeDial, toggleDial, closeDial: () => setActiveDial(null),
    compare, toggleCompare: () => setCompare((value) => !value),
    bracket, bracketAvailable, bracketActive, offsets, bracketOffset, setBracketOffset, toggleBracket, setBracketCount, shiftBracketStep,
    flashMode, flashSource, cycleFlash, screenFlash, screenLight,
    live: stream.live, facing: stream.facing, canFlip: stream.canFlip,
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
