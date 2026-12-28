"use client";

import { DialogSheet, Icon, StatusDot, ToggleSwitch, type IconName } from "@/components/atoms";
import { useCamera, useDrive, useGallery } from "@/components/providers";
import { brand } from "@/data/brand";

interface QuickMenuSheetProps {
  onImportClick: () => void;
}

function MenuRow({ icon, label, detail, live, onClick }: {
  icon: IconName; label: string; detail?: string; live?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-12 w-full items-center gap-3.5 text-left text-sm text-paper transition-colors hover:text-film">
      <Icon name={icon} className="h-5 w-5 text-muted" />
      <span className="flex-1">{label}</span>
      {live !== undefined && <StatusDot tone={live ? "live" : "muted"} />}
      {detail && <span className="text-[13px] tabular-nums text-faint">{detail}</span>}
    </button>
  );
}

/** Actions and camera behaviour that do not change the look of the picture. */
export function QuickMenuSheet({ onImportClick }: QuickMenuSheetProps) {
  const camera = useCamera();
  const drive = useDrive();
  const gallery = useGallery();
  const { options, setOption } = camera;

  return (
    <DialogSheet open={camera.sheet === "menu"} size="sm" title="Menu" onClose={camera.closeSheet}>
      <div className="divide-y divide-white/8">
        <div className="pb-2">
          <MenuRow
            icon="upload" label="Impor foto"
            onClick={() => {
              camera.closeSheet();
              onImportClick();
            }}
          />
          <MenuRow
            icon="gallery" label="Galeri" detail={String(gallery.shots.length)}
            onClick={() => {
              if (gallery.latest) gallery.open(gallery.latest.id);
              camera.openSheet("gallery");
            }}
          />
          {drive.owner && (
            <MenuRow icon="cloud" label="Google Drive" live={drive.connected} detail={drive.connected ? "Terhubung" : "Belum terhubung"} onClick={() => camera.openSheet("drive")} />
          )}
          <MenuRow
            icon="camera" label={camera.live ? "Mulai ulang kamera" : "Nyalakan kamera"}
            onClick={() => {
              camera.closeSheet();
              camera.startCamera();
            }}
          />
        </div>
        <div className="py-2">
          <ToggleSwitch label="Garis bantu" description="Kisi sepertiga di viewfinder" checked={camera.effects.grid} onChange={(value) => camera.setEffect("grid", value)} />
          <ToggleSwitch label="Suara video" checked={camera.effects.audio} onChange={(value) => camera.setEffect("audio", value)} />
          <ToggleSwitch label="Getar saat jepret" checked={options.haptics} onChange={(value) => setOption("haptics", value)} />
          {(camera.canSmooth || options.smooth) && (
            <ToggleSwitch label="Pratinjau 60 fps" description="Gerak lebih halus; gambar bisa lebih gelap di malam hari" checked={options.smooth} onChange={(value) => setOption("smooth", value)} />
          )}
          {(camera.canFullRes || options.fullRes) && (
            <ToggleSwitch label="Foto resolusi penuh" description="Pakai seluruh sensor; rana terasa sedikit lebih lambat" checked={options.fullRes} onChange={(value) => setOption("fullRes", value)} />
          )}
          {drive.connected && (
            <ToggleSwitch label="Simpan otomatis ke Drive" description={drive.email || `Folder ${brand.name}`} checked={drive.autoUpload} onChange={drive.setAutoUpload} />
          )}
          <ToggleSwitch label="Info performa" description="Tampilkan fps dan jeda gambar" checked={options.stats} onChange={(value) => setOption("stats", value)} />
        </div>
        {!drive.owner && (
          <button type="button" onClick={() => camera.openSheet("drive")} className="min-h-12 w-full text-left text-[13px] text-faint transition-colors hover:text-paper">
            Akses pemilik
          </button>
        )}
      </div>
    </DialogSheet>
  );
}
