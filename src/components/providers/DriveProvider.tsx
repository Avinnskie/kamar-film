"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { STORAGE_ID } from "@/data/brand";

interface DriveStatusResponse {
  configured: boolean;
  connected: boolean;
  email: string | null;
  displayName: string | null;
  folderUrl: string | null;
}

interface DriveContextValue {
  configured: boolean;
  connected: boolean;
  loading: boolean;
  email: string | null;
  displayName: string | null;
  autoUpload: boolean;
  setAutoUpload: (value: boolean) => void;
  message: string;
  origin: string;
  refresh: () => Promise<void>;
  connect: () => void;
  disconnect: () => Promise<void>;
  openFolder: () => Promise<void>;
  upload: (file: File) => Promise<string>;
}

const AUTO_UPLOAD_KEY = `${STORAGE_ID}.drive-auto-upload`;
const DriveContext = createContext<DriveContextValue | null>(null);

export function DriveProvider({ children }: { children: ReactNode }) {
  const [configured, setConfigured] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [autoUpload, setAutoUploadState] = useState(true);
  const [message, setMessage] = useState("");
  const [origin, setOrigin] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/drive/status", { cache: "no-store" });
      if (!response.ok) throw new Error("Gagal memeriksa status Google Drive.");
      const data = (await response.json()) as DriveStatusResponse;
      setConfigured(data.configured);
      setConnected(data.connected);
      setEmail(data.email);
      setDisplayName(data.displayName);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    try {
      const saved = localStorage.getItem(AUTO_UPLOAD_KEY);
      if (saved !== null) setAutoUploadState(saved === "true");
    } catch { /* storage blocked */ }

    // Surface OAuth callback result cleanly and tidy the URL.
    const url = new URL(window.location.href);
    const driveFlag = url.searchParams.get("drive");
    const reason = url.searchParams.get("reason");
    if (driveFlag === "connected") {
      setMessage("Google Drive terhubung permanen.");
      url.searchParams.delete("drive");
      url.searchParams.delete("reason");
      window.history.replaceState({}, "", url.pathname + url.search);
    } else if (driveFlag === "error") {
      setMessage(reason || "Koneksi Google Drive gagal.");
      url.searchParams.delete("drive");
      url.searchParams.delete("reason");
      window.history.replaceState({}, "", url.pathname + url.search);
    }

    refresh();
  }, [refresh]);

  const setAutoUpload = useCallback((value: boolean) => {
    setAutoUploadState(value);
    try {
      localStorage.setItem(AUTO_UPLOAD_KEY, String(value));
    } catch { /* storage blocked */ }
  }, []);

  const connect = useCallback(() => {
    window.location.assign("/api/drive/auth");
  }, []);

  const disconnect = useCallback(async () => {
    setLoading(true);
    try {
      await fetch("/api/drive/disconnect", { method: "POST" });
      setConnected(false);
      setEmail(null);
      setDisplayName(null);
      setMessage("Koneksi Google Drive diputuskan.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openFolder = useCallback(async () => {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const response = await fetch("/api/drive/folder", { cache: "no-store" });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "Folder gagal dibuka.");
      if (tab) tab.location.replace(data.url);
      else window.location.assign(data.url);
    } catch (error) {
      tab?.close();
      setMessage((error as Error).message);
      refresh();
    }
  }, [refresh]);

  const upload = useCallback(async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/drive/upload", { method: "POST", body: form });
    const data = (await response.json()) as { webViewLink?: string; error?: string };
    if (!response.ok || !data.webViewLink) {
      await refresh();
      throw new Error(data.error || "Unggah ke Google Drive gagal.");
    }
    return data.webViewLink;
  }, [refresh]);

  const value = useMemo<DriveContextValue>(() => ({
    configured,
    connected,
    loading,
    email,
    displayName,
    autoUpload,
    setAutoUpload,
    message,
    origin,
    refresh,
    connect,
    disconnect,
    openFolder,
    upload,
  }), [configured, connected, loading, email, displayName, autoUpload, setAutoUpload, message, origin, refresh, connect, disconnect, openFolder, upload]);

  return <DriveContext.Provider value={value}>{children}</DriveContext.Provider>;
}

export function useDrive() {
  const value = useContext(DriveContext);
  if (!value) throw new Error("useDrive harus dipakai di dalam DriveProvider.");
  return value;
}
