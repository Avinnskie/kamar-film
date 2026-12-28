"use client";

import { useEffect, useState } from "react";
import { DialogSheet, Icon, IconButton, PillButton } from "@/components/atoms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { brand } from "@/data/brand";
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
    setFeedback(`Mengunggah ke folder ${brand.name}`);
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
          ? formatCapturedAt(shot.createdAt)
          : undefined
      }
      onClose={camera.closeSheet}
    >
      {!shot || !variant ? (
        <div className="flex flex-col items-center py-14 text-center">
          <Icon name="gallery" className="h-9 w-9 text-faint" />
          <p className="mt-4 text-base font-semibold text-paper">Belum ada foto</p>
          <p className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-muted">
            Hasil jepretan tersimpan otomatis di perangkat ini, siap {drive.owner ? "diunduh atau dikirim ke Google Drive" : "diunduh dan dibagikan"}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex max-h-[52dvh] min-h-[220px] w-full items-center justify-center overflow-hidden rounded-xl bg-black">
            {shot.kind === "video" ? (
              <video key={variant.url} src={variant.url} controls playsInline className="max-h-[52dvh] w-full object-contain" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={variant.url} alt={`${shot.presetName}, ${variant.label}`} decoding="async" className="max-h-[52dvh] w-full object-contain" />
            )}
          </div>

          {shot.variants.length > 1 && (
            <div role="group" aria-label="Varian eksposur" className="no-scrollbar flex gap-2 overflow-x-auto p-0.5">
              {shot.variants.map((item, idx) => {
                const active = idx === shot.selected;
                return (
                  <button
                    key={item.file.name}
                    type="button"
                    disabled={saving}
                    aria-pressed={active}
                    onClick={() => gallery.selectVariant(shot.id, idx)}
                    className="flex shrink-0 flex-col items-center gap-1.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt="" loading="lazy" decoding="async" className={cx("h-14 w-[72px] rounded-lg object-cover", active ? "ring-2 ring-film" : "opacity-70")} />
                    <span className={cx("text-xs tabular-nums", active ? "font-semibold text-film" : "text-muted")}>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {drive.owner && (
              <PillButton
                size="md"
                variant="solid"
                disabled={saving || Boolean(variant.savedLink)}
                onClick={handleUpload}
                className="min-w-[180px] flex-1 sm:flex-none"
              >
                <Icon name={variant.savedLink ? "check" : "cloud"} className="h-[18px] w-[18px]" />
                {saving ? "Mengunggah" : variant.savedLink ? "Tersimpan di Drive" : "Simpan ke Drive"}
              </PillButton>
            )}
            <PillButton size="md" variant={drive.owner ? "outline" : "solid"} disabled={saving} onClick={handleDownload}>
              <Icon name="download" className="h-[18px] w-[18px]" />
              Unduh
            </PillButton>
            {canShare && (
              <PillButton size="md" disabled={saving} onClick={handleShare}>
                <Icon name="share" className="h-[18px] w-[18px]" />
                Bagikan
              </PillButton>
            )}
            <IconButton tone="danger" disabled={saving} onClick={() => gallery.remove(shot.id)} title="Hapus" aria-label="Hapus hasil ini" className="ml-auto">
              <Icon name="trash" className="h-[18px] w-[18px]" />
            </IconButton>
          </div>

          {(feedback || variant.savedLink) && (
            <p role="status" className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
              {feedback || `Sudah ada di folder ${brand.name}.`}
              {variant.savedLink && (
                <a href={variant.savedLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-film hover:underline">
                  Lihat di Drive
                  <Icon name="external" className="h-3.5 w-3.5" />
                </a>
              )}
            </p>
          )}

          {gallery.shots.length > 1 && (
            <div className="grid grid-cols-4 gap-1.5 border-t border-white/8 pt-4 sm:grid-cols-7">
              {gallery.shots.map((item) => {
                const thumb = item.variants[item.selected] ?? item.variants[0];
                const active = item.id === shot.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={saving}
                    aria-pressed={active}
                    aria-label={`${item.presetName}, ${formatCapturedAt(item.createdAt)}`}
                    onClick={() => gallery.open(item.id)}
                    className={cx("relative aspect-square overflow-hidden rounded-lg bg-black transition-opacity", active ? "ring-2 ring-film" : "opacity-75 hover:opacity-100")}
                  >
                    {item.kind === "video" ? (
                      <video src={thumb.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb.url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    )}
                    {(item.variants.length > 1 || item.kind === "video") && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-paper">
                        {item.kind === "video" ? "Video" : `${item.variants.length} EV`}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DialogSheet>
  );
}
