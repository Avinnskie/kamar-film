"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CaptureMode, Facing } from "@/data/types";
import { cameraErrorMessage } from "@/lib/media";

type FocusMode = "none" | "manual" | "single-shot" | "continuous";

type ExtendedCapabilities = MediaTrackCapabilities & {
  torch?: boolean;
  zoom?: { min: number; max: number; step?: number };
  focusMode?: FocusMode[];
  exposureMode?: FocusMode[];
  pointsOfInterest?: unknown;
};
type ExtendedSettings = MediaTrackSettings & { torch?: boolean; zoom?: number };
type ExtendedConstraints = MediaTrackConstraintSet & {
  torch?: boolean;
  zoom?: number;
  focusMode?: FocusMode;
  exposureMode?: FocusMode;
  pointsOfInterest?: { x: number; y: number }[];
};

interface StillCapture { takePhoto: () => Promise<Blob> }
type StillCaptureConstructor = new (track: MediaStreamTrack) => StillCapture;

export interface StreamCapabilities {
  torch: boolean;
  zoom: { min: number; max: number } | null;
  focus: boolean;
  highFps: boolean;
  still: boolean;
}

const noCapabilities: StreamCapabilities = { torch: false, zoom: null, focus: false, highFps: false, still: false };

export type OpenResult =
  | { status: "live"; video: HTMLVideoElement }
  | { status: "error"; message: string }
  | { status: "cancelled" };

export interface OpenRequest { facing: Facing; mode: CaptureMode; smooth: boolean }

const stillCapture = () =>
  (typeof window === "undefined" ? undefined : (window as { ImageCapture?: StillCaptureConstructor }).ImageCapture);

/** Stills use the sensor's native 4:3 area; video asks for a 16:9 readout. */
function videoConstraints({ mode, smooth }: OpenRequest): MediaTrackConstraints {
  return {
    width: { ideal: 1920 },
    height: { ideal: mode === "video" ? 1080 : 1440 },
    frameRate: smooth ? { ideal: 60 } : { ideal: 30 },
  };
}

/**
 * Owns the MediaDevices stream: opening, front/rear switching, LED torch,
 * lens zoom, tap-to-focus and full-resolution stills. The returned object is
 * stable between renders unless its state changes.
 */
export function useCameraStream(onEnded: () => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const torchRef = useRef(false);
  const onEndedRef = useRef(onEnded);
  const zoomRange = useRef<StreamCapabilities["zoom"]>(null);
  const zoomQueue = useRef<{ busy: boolean; next: number | null }>({ busy: false, next: null });
  const [live, setLive] = useState(false);
  const [facing, setFacing] = useState<Facing>("environment");
  const [capabilities, setCapabilities] = useState<StreamCapabilities>(noCapabilities);
  const [cameraCount, setCameraCount] = useState(0);
  const [lensZoom, setLensZoom] = useState(1);

  useEffect(() => { onEndedRef.current = onEnded; }, [onEnded]);

  const track = () => streamRef.current?.getVideoTracks()[0];

  const stop = useCallback(() => {
    requestRef.current++;
    streamRef.current?.getTracks().forEach((item) => item.stop());
    streamRef.current = null;
    torchRef.current = false;
    zoomRange.current = null;
    zoomQueue.current = { busy: false, next: null };
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
    setLensZoom(1);
    setCapabilities(noCapabilities);
  }, []);

  const open = useCallback(async (request: OpenRequest): Promise<OpenResult> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return { status: "error", message: "Kamera memerlukan koneksi HTTPS atau localhost." };
    }
    const switching = Boolean(streamRef.current);
    stop();
    const id = requestRef.current;
    const cancelled = () => id !== requestRef.current;
    let stream: MediaStream | undefined;
    try {
      const video = videoConstraints(request);
      const ask = (facingMode: ConstrainDOMString) =>
        navigator.mediaDevices.getUserMedia({ audio: false, video: { ...video, facingMode } });
      try {
        stream = await ask(switching ? { exact: request.facing } : { ideal: request.facing });
      } catch (error) {
        if ((error as Error).name !== "OverconstrainedError") throw error;
        stream = await ask({ ideal: request.facing });
      }
      if (cancelled()) {
        stream.getTracks().forEach((item) => item.stop());
        return { status: "cancelled" };
      }
      const element = videoRef.current;
      if (!element) throw new Error("Video belum siap.");
      const opened = stream;
      const [videoTrack] = opened.getVideoTracks();
      videoTrack.contentHint = "motion";
      element.srcObject = opened;
      await element.play();
      if (cancelled()) {
        opened.getTracks().forEach((item) => item.stop());
        return { status: "cancelled" };
      }
      streamRef.current = opened;
      const caps = (videoTrack.getCapabilities?.() || {}) as ExtendedCapabilities;
      const zoom = caps.zoom && caps.zoom.max > caps.zoom.min ? { min: caps.zoom.min, max: caps.zoom.max } : null;
      zoomRange.current = zoom;
      setLensZoom((videoTrack.getSettings() as ExtendedSettings).zoom ?? 1);
      setCapabilities({
        torch: Boolean(caps.torch), zoom,
        focus: Boolean(caps.pointsOfInterest !== undefined || caps.focusMode?.includes("single-shot")),
        highFps: (caps.frameRate?.max ?? 0) >= 50,
        still: Boolean(stillCapture()),
      });
      setFacing((videoTrack.getSettings().facingMode as Facing | undefined) || request.facing);
      videoTrack.addEventListener("ended", () => {
        if (streamRef.current !== opened) return;
        stop();
        onEndedRef.current();
      });
      setLive(true);
      // Counting devices is slow on some phones, so it never holds up the first frame.
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        if (cancelled()) return;
        const count = devices.filter((device) => device.kind === "videoinput").length;
        setCameraCount(count);
        if (count <= 1 && !videoTrack.getSettings().facingMode) setFacing("user");
      }).catch(() => undefined);
      return { status: "live", video: element };
    } catch (error) {
      stream?.getTracks().forEach((item) => item.stop());
      if (cancelled()) return { status: "cancelled" };
      if (videoRef.current) videoRef.current.srcObject = null;
      return { status: "error", message: cameraErrorMessage(error) };
    }
  }, [stop]);

  const apply = useCallback(async (set: ExtendedConstraints) => {
    const videoTrack = track();
    if (!videoTrack) return false;
    try {
      await videoTrack.applyConstraints({ advanced: [set as MediaTrackConstraintSet] });
      return true;
    } catch {
      return false;
    }
  }, []);

  const setTorch = useCallback(async (on: boolean) => {
    if (!track()) return false;
    if (torchRef.current === on) return true;
    if (!await apply({ torch: on })) return false;
    const applied = (track()?.getSettings() as ExtendedSettings | undefined)?.torch;
    if (on && applied === false) return false;
    torchRef.current = on;
    if (on) setCapabilities((current) => (current.torch ? current : { ...current, torch: true }));
    return true;
  }, [apply]);

  /**
   * Moves the lens towards `value`. While one request is in flight only the
   * newest value is kept, so pinching never builds up a backlog.
   */
  const applyZoom = useCallback(async (value: number) => {
    const range = zoomRange.current;
    if (!range) return;
    const queue = zoomQueue.current;
    queue.next = Math.max(range.min, Math.min(range.max, value));
    if (queue.busy) return;
    queue.busy = true;
    while (queue.next !== null) {
      const target: number = queue.next;
      queue.next = null;
      const done = await apply({ zoom: target });
      if (queue !== zoomQueue.current) return;
      if (done) setLensZoom((track()?.getSettings() as ExtendedSettings | undefined)?.zoom ?? target);
    }
    queue.busy = false;
  }, [apply]);

  /** Focuses and meters at a point in sensor coordinates (0–1). False when the browser hides these controls. */
  const focusAt = useCallback(async (x: number, y: number) => {
    const caps = (track()?.getCapabilities?.() || {}) as ExtendedCapabilities;
    const set: ExtendedConstraints = {};
    if (caps.pointsOfInterest !== undefined) set.pointsOfInterest = [{ x, y }];
    if (caps.focusMode?.includes("single-shot")) set.focusMode = "single-shot";
    if (caps.exposureMode?.includes("single-shot") && set.pointsOfInterest) set.exposureMode = "single-shot";
    if (!Object.keys(set).length) return false;
    return apply(set);
  }, [apply]);

  const releaseFocus = useCallback(() => {
    const caps = (track()?.getCapabilities?.() || {}) as ExtendedCapabilities;
    const set: ExtendedConstraints = {};
    if (caps.focusMode?.includes("continuous")) set.focusMode = "continuous";
    if (caps.exposureMode?.includes("continuous")) set.exposureMode = "continuous";
    if (Object.keys(set).length) apply(set);
  }, [apply]);

  /** Changes format or frame rate on the running stream instead of reopening the camera. */
  const configure = useCallback(async (mode: CaptureMode, smooth: boolean) => {
    try {
      await track()?.applyConstraints(videoConstraints({ mode, smooth, facing: "environment" }));
    } catch { /* keep the current format */ }
  }, []);

  /** Full-sensor still, when the browser offers it. */
  const takeStill = useCallback(async () => {
    const Capture = stillCapture();
    const videoTrack = track();
    if (!Capture || !videoTrack) return null;
    try {
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000));
      const blob = await Promise.race([new Capture(videoTrack).takePhoto(), timeout]);
      return blob ? await createImageBitmap(blob) : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  return useMemo(() => ({
    videoRef, live, facing, capabilities, lensZoom, canFlip: cameraCount !== 1,
    open, stop, setTorch, applyZoom, focusAt, releaseFocus, configure, takeStill,
  }), [live, facing, capabilities, lensZoom, cameraCount, open, stop, setTorch, applyZoom, focusAt, releaseFocus, configure, takeStill]);
}
