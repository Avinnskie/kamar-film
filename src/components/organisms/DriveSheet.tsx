"use client";

import { useEffect } from "react";
import { DialogSheet, Icon, PillButton, StatusDot, ToggleSwitch } from "@/components/atoms";
import { useCamera, useDrive } from "@/components/providers";

/** Personal server-backed Google Drive connection & auto-sync sheet. */
export function DriveSheet() {
  const camera = useCamera();
  const drive = useDrive();
  const open = camera.sheet === "drive";

  useEffect(() => {
    if (open) drive.refresh();
  }, [open, drive.refresh]);

  const redirectUri = drive.origin ? `${drive.origin}/api/drive/callback` : "http://localhost:3000/api/drive/callback";

  return (
    <DialogSheet
      open={open}
      size="sm"
      title="Google Drive"
      subtitle={
        drive.connected
          ? drive.email || "Terhubung · Folder Kamar Film"
          : drive.configured
            ? "Siap dihubungkan (1× Login)"
            : "Menunggu konfigurasi server"
      }
      onClose={camera.closeSheet}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 text-xs leading-relaxed text-[#B6B1A7]">
          <StatusDot
            tone={drive.connected ? "live" : drive.configured ? "accent" : "muted"}
            className="mt-1.5"
          />
          <div className="min-w-0">
            {drive.connected ? (
              <>
                <p className="font-medium text-[#F5F3EE]">
                  Terhubung{drive.displayName ? ` · ${drive.displayName}` : ""}
                </p>
                {drive.email && (
                  <p className="mt-0.5 truncate font-mono text-[11px] text-[#E2B86B]">{drive.email}</p>
                )}
                <p className="mt-1.5 text-[11px] text-[#9A958B]">
                  Koneksi dikelola permanen oleh server Next.js. Semua hasil tersimpan ke folder pribadi{" "}
                  <strong className="font-medium text-[#ECE8DF]">Kamar Film</strong> tanpa perlu login ulang.
                </p>
              </>
            ) : drive.configured ? (
              <p>
                Kredensial Google Cloud sudah siap di server. Tekan tombol di bawah sekali saja untuk
                menghubungkan folder pribadi <strong className="font-medium text-[#F5F3EE]">Kamar Film</strong> secara permanen.
              </p>
            ) : (
              <p>
                Tambahkan <code className="font-mono text-[#ECE8DF]">GOOGLE_CLIENT_ID</code> dan{" "}
                <code className="font-mono text-[#ECE8DF]">GOOGLE_CLIENT_SECRET</code> di file{" "}
                <code className="font-mono text-[#ECE8DF]">.env.local</code>, lalu muat ulang status ini.
              </p>
            )}
          </div>
        </div>

        {drive.connected && (
          <ToggleSwitch
            label="Auto-simpan ke Drive"
            description="Otomatis unggah setiap foto & video baru ke folder Kamar Film"
            checked={drive.autoUpload}
            onChange={drive.setAutoUpload}
          />
        )}

        {drive.message && (
          <p role="status" aria-live="polite" className="font-mono text-[11px] text-[#E2B86B]">
            {drive.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {drive.connected ? (
            <>
              <PillButton size="md" variant="outline" onClick={drive.openFolder} className="flex-1">
                <Icon name="external" className="h-4 w-4" />
                Buka Folder
              </PillButton>
              <PillButton
                size="md"
                variant="danger"
                disabled={drive.loading}
                onClick={async () => {
                  await drive.disconnect();
                  camera.notify("Google Drive diputuskan.");
                }}
              >
                Putuskan
              </PillButton>
            </>
          ) : drive.configured ? (
            <PillButton
              size="md"
              variant="solid"
              disabled={drive.loading}
              onClick={drive.connect}
              className="w-full"
            >
              <Icon name="cloud" className="h-4 w-4" />
              Hubungkan Google Drive (1× Login)
            </PillButton>
          ) : (
            <PillButton
              size="md"
              variant="outline"
              disabled={drive.loading}
              onClick={drive.refresh}
              className="w-full"
            >
              <Icon name="reset" className="h-4 w-4" />
              Periksa Kembali .env.local
            </PillButton>
          )}
        </div>

        {!drive.connected && (
          <div className="border-t border-white/[0.08] pt-3 text-[11px] leading-relaxed text-[#7E7A71]">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9A958B]">
              Authorized Redirect URI
            </p>
            <code className="mt-1 block break-all rounded-lg bg-white/[0.05] px-2.5 py-1.5 font-mono text-[10px] text-[#D8D3C9]">
              {redirectUri}
            </code>
          </div>
        )}
      </div>
    </DialogSheet>
  );
}
