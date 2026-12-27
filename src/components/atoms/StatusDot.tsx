import { cx } from "@/lib/media";

interface StatusDotProps {
  tone?: "muted" | "live" | "recording" | "accent";
  className?: string;
}

const tones = {
  muted: "bg-[#5d5d63]",
  live: "bg-live",
  recording: "bg-rec animate-pulse",
  accent: "bg-film",
};

export function StatusDot({ tone = "muted", className }: StatusDotProps) {
  return <span aria-hidden="true" className={cx("inline-block h-2 w-2 shrink-0 rounded-full", tones[tone], className)} />;
}
