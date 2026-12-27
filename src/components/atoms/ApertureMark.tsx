import { cx } from "@/lib/media";

interface ApertureMarkProps {
  className?: string;
}

/** Minimal geometric lens-ring brand mark for Kamar Film. */
export function ApertureMark({ className }: ApertureMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cx("h-5 w-5 shrink-0", className)}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.4" opacity="0.9" />
      <circle cx="12" cy="12" r="4" stroke="var(--film)" strokeWidth="1.5" />
      <path
        d="M12 2.5L14.8 8.8M20.2 7.2L15.6 11.4M20.2 16.8L13.5 15.8M12 21.5L9.2 15.2M3.8 16.8L8.4 12.6M3.8 7.2L10.5 8.2"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}
