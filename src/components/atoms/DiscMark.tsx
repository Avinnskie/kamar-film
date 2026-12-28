import { cx } from "@/lib/media";

interface DiscMarkProps {
  className?: string;
}

const FRAMES = 8;

/** Brand mark: a disc of film, its frames around the hub, the one in the gate lit by the loaded film. */
export function DiscMark({ className }: DiscMarkProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cx("h-7 w-7 shrink-0", className)}>
      <circle cx="16" cy="16" r="15" fill="currentColor" />
      {Array.from({ length: FRAMES }, (_, index) => (
        <rect
          key={index}
          x="13.3" y="3.4" width="5.4" height="5.4" rx="1.1"
          fill={index === 0 ? "var(--film)" : "#000"}
          transform={`rotate(${index * 360 / FRAMES} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="2.9" fill="#000" />
    </svg>
  );
}
