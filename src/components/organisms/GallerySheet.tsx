"use client";

import { useEffect, useState } from "react";
import { DialogSheet, Icon, PillButton } from "@/components/atoms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { cx } from "@/lib/media";

function formatCapturedAt(timestamp: number) {
  return new Date(timestamp).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Real on-device capture viewer & IndexedDB gallery with BKT variant switcher and Drive upload. */
export function GallerySheet() {
  const camera = useCamera();
  const gallery = useGallery();
  const drive = useDrive();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [canShare, setCanShare] = useState(false);

  const shot = gallery.activeShot ?? gallery.latest;
  const variant = shot ? shot.variants[shot.selected] ?? shot.variants[0] : null;

  useEffect(() => {
    setFeedback("");
    if (!variant) {
      setCanShare(false);
      return;
    }
    try {
      setCanShare(Boolean(navigator.canShare?.({ files: [variant.file] })));
    } catch {
      setCanShare(false);
    }
  }, [variant]);

  const handleDownload = () => {
    if (!variant) return;
    const link = document.createElement("a");
    link.href = variant.url;
    link.download = variant.file.name;
    link.click();
  };

  const handleShare = async () => {
    if (!variant) return;
    try {
      await navigator.share({ files: [variant.file] });
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setFeedback("File tidak dapat dibagikan. Gunakan tombol Unduh.");
      }
    }
  };

  const handleUpload = async () => {
    if (!shot || !variant || saving) return;
    if (!drive.connected) {
      camera.openSheet("drive");
      return;
    }
    setSaving(true);
    setFeedback("Mengunggah ke folder Kamar Film…");
    try {
      const link = await drive.upload(variant.file);
      gallery.markSaved(shot.id, shot.selected, link);
      setFeedback("Tersimpan di Google Drive.");
    } catch (error) {
      setFeedback((error as Error).message || "Unggah ke Drive gagal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogSheet
      open={camera.sheet === "gallery"}
      size="lg"
      locked={saving}
      title={shot ? shot.presetName : "Galeri"}
      subtitle={
        shot
          ? `${formatCapturedAt(shot.createdAt)} · ${gallery.shots.length} hasil`
          : "Belum ada hasil pemotretan"
      }
      onClose={camera.closeSheet}
    >
      {!shot || !variant ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-[#7D7970]">
            <Icon name="gallery" className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-[#ECE8DF]">Galeri masih kosong</p>
          <p className="mt-1 max-w-[280px] text-xs text-[#837E75]">
            Foto dan video yang Anda jepret akan tersimpan otomatis di perangkat ini dan siap diunduh atau dikirim ke Google Drive.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Active capture stage */}
          <div className="relative flex max-h-[48dvh] min-h-[220px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080807]">
            {shot.kind === "video" ? (
              <video
                key={variant.url}
                src={variant.url}
                controls
                playsInline
                className="max-h-[48dvh] w-full object-contain"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={variant.url}
                alt={`${shot.presetName} (${variant.label})`}
                className="max-h-[48dvh] w-full object-contain"
              />
            )}
          </div>

          {/* Exposure bracket variants selector (if shot was captured in BKT mode) */}
          {shot.variants.length > 1 && (
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#837E75]">
                Varian Bracketing ({shot.variants.length})
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {shot.variants.map((item, idx) => {
                  const active = idx === shot.selected;
                  return (
                    <button
                      key={item.file.name}
                      type="button"
                      disabled={saving}
                      aria-pressed={active}
                      onClick={() => gallery.selectVariant(shot.id, idx)}
                      className={cx(
                        "flex shrink-0 flex-col items-center gap-1 rounded-xl border p-1 transition-all",
                        active
                          ? "border-[#E2B86B] bg-[#E2B86B]/15"
                          : "border-white/10 bg-white/[0.03] opacity-75 hover:opacity-100",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.label}
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                      <span
                        className={cx(
                          "font-mono text-[10px] tabular-nums",
                          active ? "font-semibold text-[#E2B86B]" : "text-[#B6B1A7]",
                        )}
                      >
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* File info & status */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="truncate font-mono text-[11px] text-[#8E8A82]">
              {feedback || variant.file.name}
            </span>
            {variant.savedLink && (
              <a
                href={variant.savedLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#E2B86B] hover:underline"
              >
                Lihat di Drive
                <Icon name="external" className="h-3 w-3" />
              </a>
            )}
          </div>

          {/* Primary actions */}
          <div className="flex flex-wrap items-center gap-2">
            <PillButton size="md" variant="outline" disabled={saving} onClick={handleDownload}>
              <Icon name="download" className="h-4 w-4" />
              Unduh
            </PillButton>

            {canShare && (
              <PillButton size="md" variant="outline" disabled={saving} onClick={handleShare}>
                <Icon name="share" className="h-4 w-4" />
                Bagikan
              </PillButton>
            )}

            <PillButton
              size="md"
              variant={variant.savedLink ? "subtle" : "solid"}
              active={Boolean(variant.savedLink)}
              disabled={saving || Boolean(variant.savedLink)}
              onClick={handleUpload}
              className="flex-1 sm:flex-none"
            >
              <Icon name={variant.savedLink ? "check" : "cloud"} className="h-4 w-4" />
              {saving ? "Mengunggah…" : variant.savedLink ? "Tersimpan di Drive" : "Simpan ke Drive"}
            </PillButton>

            <PillButton
              size="md"
              variant="danger"
              disabled={saving}
              onClick={() => gallery.remove(shot.id)}
              aria-label="Hapus hasil ini"
              className="ml-auto"
            >
              <Icon name="trash" className="h-4 w-4" />
            </PillButton>
          </div>

          {/* Session filmstrip (all real saved shots) */}
          {gallery.shots.length > 1 && (
            <div className="border-t border-white/[0.08] pt-3">
              <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {gallery.shots.map((item) => {
                  const thumb = item.variants[item.selected] ?? item.variants[0];
                  const active = item.id === shot.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={saving}
                      onClick={() => gallery.open(item.id)}
                      className={cx(
                        "relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border transition-all",
                        active
                          ? "border-[#E2B86B] ring-1 ring-[#E2B86B]/50"
                          : "border-white/10 opacity-65 hover:opacity-100",
                      )}
                    >
                      {item.kind === "video" ? (
                        <video src={thumb.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb.url} alt={item.presetName} className="h-full w-full object-cover" />
                      )}
                      {item.variants.length > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 font-mono text-[8px] font-semibold text-[#E2B86B]">
                          BKT
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </DialogSheet>
  );
}
