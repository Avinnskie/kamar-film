"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Facing } from "@/data/types";
import { cameraErrorMessage } from "@/lib/media";

type ExtendedCapabilities = MediaTrackCapabilities & {
  torch?: boolean;
  zoom?: { min: number; max: number; step?: number };
};

type ExtendedSettings = MediaTrackSettings & {
  torch?: boolean;
};

export interface StreamCapabilities {
  torch: boolean;
  zoom: { min: number; max: number } | null;
}

const noCapabilities: StreamCapabilities = { torch: false, zoom: null };

export type OpenResult =
  | { status: "live"; video: HTMLVideoElement }
  | { status: "error"; message: string }
  | { status: "cancelled" };

/**
 * Manages the MediaDevices video stream, front/rear camera switching,
 * hardware LED torch (with capability verification), and optical/hardware zoom.
 */
export function useCameraStream(onEnded: () => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const torchRef = useRef(false);
  const onEndedRef = useRef(onEnded);
  const [live, setLive] = useState(false);
  const [facing, setFacing] = useState<Facing>("environment");
  const [capabilities, setCapabilities] = useState<StreamCapabilities>(noCapabilities);
  const [cameraCount, setCameraCount] = useState(0);

  useEffect(() => { onEndedRef.current = onEnded; }, [onEnded]);

  const track = () => streamRef.current?.getVideoTracks()[0];

  const stop = useCallback(() => {
    requestRef.current++;
    const videoTrack = streamRef.current?.getVideoTracks()[0];
    if (videoTrack && torchRef.current) {
      videoTrack.applyConstraints({ advanced: [{ torch: false } as MediaTrackConstraintSet] }).catch(() => undefined);
    }
    streamRef.current?.getTracks().forEach((item) => item.stop());
    streamRef.current = null;
    torchRef.current = false;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLive(false);
    setCapabilities(noCapabilities);
  }, []);

  const open = useCallback(async (requested: Facing): Promise<OpenResult> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      return { status: "error", message: "Kamera memerlukan koneksi HTTPS atau localhost." };
    }
    const switching = Boolean(streamRef.current);
    stop();
    const request = requestRef.current;
    let stream: MediaStream | undefined;
    try {
      const video = { width: { ideal: 1920 }, height: { ideal: 1080 } };
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { ...video, facingMode: switching ? { exact: requested } : { ideal: requested } },
        });
      } catch (error) {
        if ((error as Error).name !== "OverconstrainedError") throw error;
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { ...video, facingMode: { ideal: requested } },
        });
      }
      if (request !== requestRef.current) {
        stream.getTracks().forEach((item) => item.stop());
        return { status: "cancelled" };
      }
      const element = videoRef.current;
      if (!element) throw new Error("Video belum siap.");
      element.srcObject = stream;
      await element.play();
      if (request !== requestRef.current) {
        stream.getTracks().forEach((item) => item.stop());
        return { status: "cancelled" };
      }
      streamRef.current = stream;
      const [videoTrack] = stream.getVideoTracks();
      const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      const count = devices.filter((device) => device.kind === "videoinput").length;
      setCameraCount(count);
      const reported = videoTrack.getSettings().facingMode as Facing | undefined;
      setFacing(reported || (count <= 1 ? "user" : requested));
      const caps = (videoTrack.getCapabilities?.() || {}) as ExtendedCapabilities;
      setCapabilities({
        torch: Boolean(caps.torch),
        zoom: caps.zoom && caps.zoom.max > caps.zoom.min ? { min: caps.zoom.min, max: caps.zoom.max } : null,
      });
      videoTrack.addEventListener("ended", () => {
        if (streamRef.current !== stream) return;
        stop();
        onEndedRef.current();
      });
      setLive(true);
      return { status: "live", video: element };
    } catch (error) {
      stream?.getTracks().forEach((item) => item.stop());
      if (request !== requestRef.current) return { status: "cancelled" };
      if (videoRef.current) videoRef.current.srcObject = null;
      return { status: "error", message: cameraErrorMessage(error) };
    }
  }, [stop]);

  const setTorch = useCallback(async (on: boolean) => {
    const videoTrack = track();
    if (!videoTrack) return false;
    if (torchRef.current === on) return true;
    try {
      await videoTrack.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
      const applied = (videoTrack.getSettings?.() as ExtendedSettings | undefined)?.torch;
      if (on && applied === false) return false;
      torchRef.current = on;
      if (on) {
        setCapabilities((current) => (current.torch ? current : { ...current, torch: true }));
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Applies hardware zoom and returns the factor actually applied (1 when unsupported). */
  const applyZoom = useCallback(async (value: number) => {
    const videoTrack = track();
    const range = capabilities.zoom;
    if (!videoTrack || !range) return 1;
    const target = Math.max(range.min, Math.min(range.max, value));
    try {
      await videoTrack.applyConstraints({ advanced: [{ zoom: target } as MediaTrackConstraintSet] });
      return target;
    } catch {
      return 1;
    }
  }, [capabilities.zoom]);

  useEffect(() => stop, [stop]);

  return {
    videoRef, live, facing, capabilities, canFlip: cameraCount !== 1,
    open, stop, setTorch, applyZoom,
  };
}
