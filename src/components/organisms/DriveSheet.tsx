"use client";

import { useEffect } from "react";
import { DialogSheet, Icon, PillButton, StatusDot, ToggleSwitch } from "@/components/atoms";
import { useCamera, useDrive } from "@/components/providers";
import { brand } from "@/data/brand";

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
          ? drive.email || `Terhubung ke folder ${brand.name}`
          : drive.configured
            ? "Siap dihubungkan"
            : "Perlu diatur di server"
      }
      onClose={camera.closeSheet}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 text-sm leading-relaxed text-muted">
          <StatusDot
            tone={drive.connected ? "live" : drive.configured ? "accent" : "muted"}
            className="mt-1.5"
          />
          <div className="min-w-0">
            {drive.connected ? (
              <>
                <p className="font-medium text-paper">
                  Terhubung{drive.displayName ? ` sebagai ${drive.displayName}` : ""}
                </p>
                {drive.email && (
                  <p className="mt-0.5 truncate text-[13px] text-film">{drive.email}</p>
                )}
                <p className="mt-2 text-[13px] text-faint">
                  Koneksi dikelola permanen oleh server Next.js. Semua hasil tersimpan ke folder pribadi{" "}
                  <strong className="font-medium text-paper">{brand.name}</strong> tanpa perlu login ulang.
                </p>
              </>
            ) : drive.configured ? (
              <p>
                Kredensial Google Cloud sudah siap di server. Tekan tombol di bawah sekali saja untuk
                menghubungkan folder pribadi <strong className="font-medium text-paper">{brand.name}</strong> secara permanen.
              </p>
            ) : (
              <p>
                Tambahkan <code className="font-mono text-paper">GOOGLE_CLIENT_ID</code> dan{" "}
                <code className="font-mono text-paper">GOOGLE_CLIENT_SECRET</code> di file{" "}
                <code className="font-mono text-paper">.env.local</code>, lalu muat ulang status ini.
              </p>
            )}
          </div>
        </div>

        {drive.connected && (
          <ToggleSwitch
            label="Simpan otomatis ke Drive"
            description="Setiap foto dan video baru langsung diunggah"
            checked={drive.autoUpload}
            onChange={drive.setAutoUpload}
          />
        )}

        {drive.message && (
          <p role="status" aria-live="polite" className="text-[13px] text-film">
            {drive.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {drive.connected ? (
            <>
              <PillButton size="md" variant="outline" onClick={drive.openFolder} className="flex-1">
                <Icon name="external" className="h-4 w-4" />
                Buka folder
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
              Hubungkan Google Drive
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
              Periksa lagi
            </PillButton>
          )}
        </div>

        {!drive.connected && (
          <div className="border-t border-white/8 pt-4 text-[13px] leading-relaxed text-faint">
            <p className="text-[13px] text-muted">
              Alamat redirect untuk Google Cloud
            </p>
            <code className="mt-1.5 block break-all rounded-lg bg-black/40 px-3 py-2 font-mono text-xs text-paper">
              {redirectUri}
            </code>
          </div>
        )}
      </div>
    </DialogSheet>
  );
}
