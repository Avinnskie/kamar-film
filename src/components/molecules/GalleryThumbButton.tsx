import { Icon } from "@/components/atoms";
import type { CaptureShot } from "@/data/types";
import { cx } from "@/lib/media";

interface GalleryThumbButtonProps {
  latest: CaptureShot | null;
  count: number;
  /** Prints still being developed in the background. */
  pending: number;
  disabled?: boolean;
  onClick: () => void;
}

/** Latest real shot; a turning ring means prints are still developing. */
export function GalleryThumbButton({ latest, count, pending, disabled = false, onClick }: GalleryThumbButtonProps) {
  const variant = latest?.variants[latest.selected] ?? latest?.variants[0];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={count > 0 ? `Buka galeri, ${count} hasil` : "Galeri kosong"}
      title="Galeri"
      className="relative h-[52px] w-[52px] shrink-0 select-none rounded-full transition-transform duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
    >
      <span className={cx("flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-raised text-muted", variant && "ring-1 ring-white/30")}>
        {variant ? (
          latest?.kind === "video" ? (
            <video src={variant.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={variant.url} alt="" decoding="async" className="h-full w-full object-cover" />
          )
        ) : (
          <Icon name="gallery" className="h-5 w-5" />
        )}
      </span>
      {pending > 0 && (
        <svg viewBox="0 0 60 60" aria-hidden="true" className="absolute -inset-1 animate-spin text-film">
          <circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="52 200" />
        </svg>
      )}
    </button>
  );
}
