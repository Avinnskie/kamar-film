"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CaptureShot } from "@/data/types";
import { loadShots, putShot, removeShot } from "@/lib/gallery-db";
import { uid } from "@/lib/media";

export interface NewVariant { blob: Blob; name: string; label: string }

interface GalleryContextValue {
  shots: CaptureShot[];
  activeShot: CaptureShot | null;
  latest: CaptureShot | null;
  open: (id: string | null) => void;
  addShot: (kind: CaptureShot["kind"], presetName: string, variants: NewVariant[], selected?: number) => CaptureShot;
  selectVariant: (id: string, index: number) => void;
  markSaved: (id: string, index: number, link: string) => void;
  remove: (id: string) => void;
  persistent: boolean;
}

const GalleryContext = createContext<GalleryContextValue | null>(null);

export function GalleryProvider({ children }: { children: ReactNode }) {
  const [shots, setShots] = useState<CaptureShot[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [persistent, setPersistent] = useState(true);
  const createdUrls = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    loadShots()
      .then((stored) => {
        if (cancelled) {
          stored.forEach((shot) => shot.variants.forEach((v) => URL.revokeObjectURL(v.url)));
          return;
        }
        setShots((current) => {
          const existing = new Set(current.map((s) => s.id));
          const unique = stored.filter((s) => {
            if (existing.has(s.id)) {
              s.variants.forEach((v) => URL.revokeObjectURL(v.url));
              return false;
            }
            s.variants.forEach((v) => createdUrls.current.add(v.url));
            return true;
          });
          return [...current, ...unique].sort((a, b) => b.createdAt - a.createdAt);
        });
      })
      .catch(() => setPersistent(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const urls = createdUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const save = useCallback((shot: CaptureShot) => {
    putShot(shot).catch(() => setPersistent(false));
  }, []);

  const update = useCallback((id: string, change: (shot: CaptureShot) => CaptureShot) => {
    setShots((current) => current.map((shot) => {
      if (shot.id !== id) return shot;
      const next = change(shot);
      save(next);
      return next;
    }));
  }, [save]);

  const addShot = useCallback<GalleryContextValue["addShot"]>((kind, presetName, variants, selected = 0) => {
    const shot: CaptureShot = {
      id: uid(), kind, presetName, createdAt: Date.now(), selected,
      variants: variants.map(({ blob, name, label }) => {
        const file = new File([blob], name, { type: blob.type });
        const url = URL.createObjectURL(file);
        createdUrls.current.add(url);
        return { file, label, url };
      }),
    };
    setShots((current) => [shot, ...current]);
    save(shot);
    return shot;
  }, [save]);

  const selectVariant = useCallback((id: string, index: number) => {
    update(id, (shot) => ({ ...shot, selected: index }));
  }, [update]);

  const markSaved = useCallback((id: string, index: number, link: string) => {
    update(id, (shot) => ({
      ...shot,
      variants: shot.variants.map((variant, position) => position === index ? { ...variant, savedLink: link } : variant),
    }));
  }, [update]);

  const remove = useCallback((id: string) => {
    setShots((current) => {
      const target = current.find((shot) => shot.id === id);
      target?.variants.forEach((variant) => {
        URL.revokeObjectURL(variant.url);
        createdUrls.current.delete(variant.url);
      });
      const next = current.filter((shot) => shot.id !== id);
      setActiveId((active) => active === id ? next[0]?.id ?? null : active);
      return next;
    });
    removeShot(id).catch(() => undefined);
  }, []);

  const value = useMemo<GalleryContextValue>(() => ({
    shots,
    activeShot: shots.find((shot) => shot.id === activeId) ?? null,
    latest: shots[0] ?? null,
    open: setActiveId,
    addShot, selectVariant, markSaved, remove, persistent,
  }), [shots, activeId, addShot, selectVariant, markSaved, remove, persistent]);

  return <GalleryContext.Provider value={value}>{children}</GalleryContext.Provider>;
}

export function useGallery() {
  const value = useContext(GalleryContext);
  if (!value) throw new Error("useGallery harus dipakai di dalam GalleryProvider.");
  return value;
}
