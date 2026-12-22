"use client";

import type { ReactNode } from "react";
import { CameraProvider } from "./CameraProvider";
import { DriveProvider } from "./DriveProvider";
import { GalleryProvider } from "./GalleryProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DriveProvider>
      <GalleryProvider>
        <CameraProvider>{children}</CameraProvider>
      </GalleryProvider>
    </DriveProvider>
  );
}
