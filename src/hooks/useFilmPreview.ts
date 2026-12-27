"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { cameraDefaults, effectDefaults } from "@/data/camera";
import type { Drawable, Facing, Preset, RenderSettings } from "@/data/types";
import { neutralLook, renderSettings } from "@/lib/exposure";
import { isDrawable, outputRatio, releasePrint, render, snapshot, sourceSize, surfaceFor } from "@/lib/film";

export interface PreviewState {
  preset: Preset;
  renderSet: RenderSettings;
  live: boolean;
  facing: Facing;
  compare: boolean;
  bracketExposure: number;
  offsets: number[];
  smooth: boolean;
}

export interface PreviewStats {
  engine: "GPU" | "CPU";
  fps: number;
  /** Milliseconds between the sensor (or decoder) and the drawn frame. */
  latency: number;
  width: number;
  height: number;
  source: string;
}

export interface RecordingFeed { canvas: HTMLCanvasElement; photo: Drawable | null; start: number }

interface PreviewInput {
  sourceRef: RefObject<Drawable | null>;
  shotsRef: RefObject<HTMLCanvasElement[]>;
  overlayRef: RefObject<HTMLCanvasElement | null>;
  recordingRef: RefObject<RecordingFeed | null>;
  stateRef: RefObject<PreviewState>;
}

type FrameMeta = { captureTime?: number; presentationTime: number };
type FrameVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: (now: number, meta: FrameMeta) => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

const neutralSettings = renderSettings({ ...effectDefaults, frame: "none" }, cameraDefaults, false, "");
const MIN_QUALITY = .5;

/**
 * Viewfinder loop. It draws only when the sensor delivers a new frame (or a
 * setting changed), at screen resolution, and lowers the resolution by itself
 * when the device cannot keep up.
 */
export function useFilmPreview({ sourceRef, shotsRef, overlayRef, recordingRef, stateRef }: PreviewInput) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boxRef = useRef({ width: 0, height: 0 });
  const bracketThumbs = useRef(new Map<number, HTMLCanvasElement>());
  const dirtyRef = useRef(true);
  const statsRef = useRef<PreviewStats>({ engine: "GPU", fps: 0, latency: 0, width: 0, height: 0, source: "" });
  const observer = useRef<ResizeObserver | null>(null);

  const invalidate = useCallback(() => { dirtyRef.current = true; }, []);

  /** The canvas sits in a stage that is sized to the print; the stage's parent is the available space. */
  const registerPreview = useCallback((canvas: HTMLCanvasElement | null) => {
    observer.current?.disconnect();
    canvasRef.current = canvas;
    const box = canvas?.parentElement?.parentElement;
    if (!canvas || !box) return;
    // Compile shaders now, while the permission prompt or the sensor is still warming up.
    surfaceFor(canvas);
    observer.current = new ResizeObserver(([entry]) => {
      boxRef.current = { width: entry.contentRect.width, height: entry.contentRect.height };
      dirtyRef.current = true;
    });
    observer.current.observe(box);
    boxRef.current = { width: box.clientWidth, height: box.clientHeight };
    dirtyRef.current = true;
  }, []);

  const registerBracketThumb = useCallback((offset: number, canvas: HTMLCanvasElement | null) => {
    if (canvas) bracketThumbs.current.set(offset, canvas);
    else bracketThumbs.current.delete(offset);
    dirtyRef.current = true;
  }, []);

  useEffect(() => {
    let raf = 0;
    let watched: FrameVideo | null = null;
    let handle = 0;
    let serial = 0;
    let drawn = -1;
    let lastDraw = 0;
    let lastBracket = 0;
    let lastSerialAt = 0;
    let lastVideoTime = -1;
    let stage = "";
    let quality = 1;
    let locked = false;
    let window_ = { start: 0, ticks: 0, draws: 0, frames: 0, latency: 0 };
    let trial: { quality: number; rate: number } | null = null;

    const onFrame = (now: number, meta: FrameMeta) => {
      serial++;
      window_.frames++;
      lastSerialAt = performance.now();
      window_.latency += Math.max(0, performance.now() - (meta.captureTime ?? meta.presentationTime ?? now));
      handle = watched?.requestVideoFrameCallback?.(onFrame) ?? 0;
    };

    const watch = (source: Drawable) => {
      const video = source instanceof HTMLVideoElement ? source as FrameVideo : null;
      if (video === watched) return;
      if (handle) watched?.cancelVideoFrameCallback?.(handle);
      watched = video;
      handle = video?.requestVideoFrameCallback?.(onFrame) ?? 0;
    };

    /** Steps the resolution down when the screen itself drops frames, and back if that did not help. */
    const adapt = (rate: number) => {
      if (locked || document.hidden) return;
      if (trial) {
        if (rate < trial.rate * 1.12) {
          quality = trial.quality;
          locked = true;
        }
        trial = null;
      }
      if (!locked && rate < 40 && quality > MIN_QUALITY) {
        trial = { quality, rate };
        quality = Math.max(MIN_QUALITY, quality * .75);
      }
    };

    const tick = (time: number) => {
      raf = requestAnimationFrame(tick);
      const canvas = canvasRef.current;
      const source = sourceRef.current;
      const state = stateRef.current;
      const feed = recordingRef.current;
      if (!canvas || !isDrawable(source)) return;
      watch(source);
      window_.ticks++;

      const video = source instanceof HTMLVideoElement ? source : null;
      // Browsers without per-frame callbacks (or that pause them) fall back to the media clock.
      if (video && (!handle || time - lastSerialAt > 250) && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        serial++;
      }
      const { preset, renderSet } = state;
      const stepped = preset.effect === "stop" ? 150 : preset.effect === "silent" ? 62 : 0;
      const fresh = video ? serial !== drawn : false;
      const animated = !video && (preset.motion || renderSet.jitter || feed) && time - lastDraw > 32;
      if (stepped && !dirtyRef.current && time - lastDraw < stepped) return;
      if (!dirtyRef.current && !fresh && !animated) return;

      /* Size the stage to the finished print, so framing here equals framing in the file. */
      const box = boxRef.current;
      if (box.width < 2 || box.height < 2) return;
      const mirror = Boolean(video) && state.facing === "user";
      const ratio = state.compare ? outputRatio(source, neutralLook, renderSet.aspect) : outputRatio(source, preset, renderSet.aspect);
      const cssWidth = Math.min(box.width, box.height * ratio);
      const cssHeight = cssWidth / ratio;
      const size = `${cssWidth.toFixed(1)}x${cssHeight.toFixed(1)}`;
      if (size !== stage && canvas.parentElement) {
        stage = size;
        canvas.parentElement.style.width = `${cssWidth}px`;
        canvas.parentElement.style.height = `${cssHeight}px`;
      }
      const surface = surfaceFor(canvas);
      const limit = surface.kind === "gpu" ? 1600 : 640;
      const density = Math.min(surface.kind === "gpu" ? Math.min(2, devicePixelRatio || 1) : 1, limit / Math.max(cssWidth, cssHeight)) * quality;
      const width = Math.max(2, Math.round(cssWidth * density));
      const height = Math.max(2, Math.round(cssHeight * density));

      const options = { time, frame: serial, shots: shotsRef.current, overlay: overlayRef.current, mirror };
      const exposure = renderSet.exposure + state.bracketExposure;
      const settings = { ...renderSet, exposure };
      const feedSource = feed?.photo ?? source;
      const feedOptions = feed?.photo ? { ...options, mirror: false, time: time - feed.start } : options;
      if (feed) {
        // Same frame, same grain: once at recording size, once on screen.
        render(feed.canvas, feedSource, preset, settings, feedOptions);
        surface.draw(width, height, feedSource, preset, settings, feedOptions);
      } else if (state.compare) {
        surface.draw(width, height, source, neutralLook, { ...neutralSettings, zoom: renderSet.zoom, aspect: renderSet.aspect }, { mirror, frame: serial });
      } else surface.draw(width, height, source, preset, settings, video ? options : { ...options, time: animated ? time : 0 });

      if (state.offsets.length && (dirtyRef.current || time - lastBracket >= 240)) {
        // One small copy feeds all thumbnails, so bracketing costs next to nothing.
        const small = snapshot(source, mirror, 256);
        for (const offset of state.offsets) {
          const thumb = bracketThumbs.current.get(offset);
          if (thumb) render(thumb, small, preset, { ...renderSet, frame: "none", exposure: renderSet.exposure + offset * 100 }, { ...options, mirror: false });
        }
        releasePrint(small);
        lastBracket = time;
      }
      window_.draws++;
      drawn = serial;
      lastDraw = time;
      dirtyRef.current = false;

      if (!window_.start) window_.start = time;
      const elapsed = time - window_.start;
      if (elapsed >= 1000) {
        const fps = window_.draws * 1000 / elapsed;
        const { width: sw, height: sh } = sourceSize(source);
        statsRef.current = {
          engine: surface.kind === "gpu" ? "GPU" : "CPU", fps, latency: window_.latency / Math.max(1, window_.frames),
          width, height, source: `${sw}×${sh}`,
        };
        if (video && !stepped && state.live) adapt(window_.ticks * 1000 / elapsed);
        window_ = { start: time, ticks: 0, draws: 0, frames: 0, latency: 0 };
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (handle) watched?.cancelVideoFrameCallback?.(handle);
    };
  }, [sourceRef, shotsRef, overlayRef, recordingRef, stateRef]);

  return { canvasRef, registerPreview, registerBracketThumb, invalidate, statsRef };
}
