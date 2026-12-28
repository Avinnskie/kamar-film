"use client";

import { useEffect, useState, type FormEvent } from "react";
import { DialogSheet, Icon, PillButton, StatusDot, ToggleSwitch } from "@/components/atoms";
import { useCamera, useDrive } from "@/components/providers";
import { brand } from "@/data/brand";

/** Asks for the owner's passcode, or explains what the server still needs. */
function OwnerForm() {
  const drive = useDrive();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  if (drive.gate === "closed") {
    return (
      <p className="text-sm leading-relaxed text-muted">
        Fitur pemilik belum aktif. Tambahkan <code className="font-mono text-paper">DRIVE_PASSCODE</code> (minimal 10 karakter)
        di Environment Variables server, lalu deploy ulang.
      </p>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setChecking(true);
    setError("");
    try {
      await drive.unlock(passcode);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label htmlFor="owner-passcode" className="text-sm text-muted">Masukkan kode pemilik. Cukup sekali di perangkat ini.</label>
      <input
        id="owner-passcode"
        type="password"
        autoComplete="current-password"
        required
        value={passcode}
        onChange={(event) => setPasscode(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "owner-passcode-error" : undefined}
        className="h-12 w-full rounded-xl bg-black/50 px-4 text-base text-paper"
      />
      {error && <p id="owner-passcode-error" role="alert" className="text-[13px] text-[#ff8a80]">{error}</p>}
      <PillButton type="submit" size="md" variant="solid" disabled={checking || !passcode} className="w-full">
        {checking ? "Memeriksa" : "Buka"}
      </PillButton>
    </form>
  );
}

/** The owner's Google Drive connection and automatic saving. */
export function DriveSheet() {
  const camera = useCamera();
  const drive = useDrive();
  const open = camera.sheet === "drive";

  useEffect(() => {
    if (open) drive.refresh();
  }, [open, drive.refresh]);

  const redirectUri = drive.origin ? `${drive.origin}/api/drive/callback` : "http://localhost:3000/api/drive/callback";

  if (!drive.owner) {
    return (
      <DialogSheet open={open} size="sm" title="Akses pemilik" onClose={camera.closeSheet}>
        <OwnerForm />
      </DialogSheet>
    );
  }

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
                  Hasil foto dan video disimpan ke folder{" "}
                  <strong className="font-medium text-paper">{brand.name}</strong> di Drive Anda.
                </p>
              </>
            ) : drive.configured ? (
              <p>
                Login sekali dengan akun Google Anda. Foto dan video akan disimpan ke folder{" "}
                <strong className="font-medium text-paper">{brand.name}</strong> di Drive Anda.
              </p>
            ) : (
              <p>
                Tambahkan <code className="font-mono text-paper">GOOGLE_CLIENT_ID</code> dan{" "}
                <code className="font-mono text-paper">GOOGLE_CLIENT_SECRET</code> di pengaturan
                server, lalu periksa lagi.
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

        {drive.gate === "passcode" && (
          <PillButton size="sm" variant="subtle" disabled={drive.loading} onClick={drive.lock} className="self-start">
            Kunci di perangkat ini
          </PillButton>
        )}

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
