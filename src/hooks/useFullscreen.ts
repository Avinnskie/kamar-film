"use client";

import { useCallback, useEffect, useState } from "react";

/** Browser full screen for the whole page. Also follows Esc and F11-style exits. */
export function useFullscreen() {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    setSupported(Boolean(document.fullscreenEnabled));
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  const toggle = useCallback(() => {
    const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch(() => undefined);
  }, []);

  return { supported, active, toggle };
}
