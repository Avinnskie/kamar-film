import { Icon } from "@/components/atoms";
import type { CaptureShot } from "@/data/types";
import { cx } from "@/lib/media";

interface GalleryThumbButtonProps {
  latest: CaptureShot | null;
  count: number;
  disabled?: boolean;
  onClick: () => void;
}

/** Displays the latest real captured shot from IndexedDB, or a clean empty-gallery tile. */
export function GalleryThumbButton({ latest, count, disabled = false, onClick }: GalleryThumbButtonProps) {
  const variant = latest?.variants[latest.selected] ?? latest?.variants[0];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={count > 0 ? `Buka galeri (${count} hasil)` : "Galeri kosong"}
      title={count > 0 ? `Galeri (${count})` : "Galeri"}
      className={cx(
        "relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border transition-all duration-150",
        "select-none active:scale-95 disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B86B]/70",
        variant
          ? "border-white/25 bg-[#161513] hover:border-white/45"
          : "border-white/[0.12] bg-white/[0.03] text-[#78746C] hover:border-white/[0.22] hover:text-[#D5D0C6]",
      )}
    >
      {variant ? (
        latest?.kind === "video" ? (
          <video
            src={variant.url}
            muted
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={variant.url} alt={latest?.presetName || "Hasil terakhir"} className="h-full w-full object-cover" />
        )
      ) : (
        <Icon name="gallery" className="h-5 w-5" />
      )}

      {count > 1 && (
        <span className="absolute bottom-1 right-1 rounded-md bg-black/75 px-1 py-0.5 font-mono text-[9px] font-semibold leading-none text-[#F5F3EE] tabular-nums backdrop-blur-sm">
          {count}
        </span>
      )}
    </button>
  );
}
