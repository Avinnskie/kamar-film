import { cx } from "@/lib/media";

interface StatusDotProps {
  tone?: "muted" | "live" | "recording" | "accent";
  className?: string;
}

const tones = {
  muted: "bg-[#5D5A53]",
  live: "bg-[#52C48A] shadow-[0_0_8px_rgba(82,196,138,0.65)]",
  recording: "bg-[#E5484D] shadow-[0_0_10px_rgba(229,72,77,0.8)] animate-pulse",
  accent: "bg-[#E2B86B] shadow-[0_0_8px_rgba(226,184,107,0.75)]",
};

export function StatusDot({ tone = "muted", className }: StatusDotProps) {
  return <span aria-hidden="true" className={cx("inline-block h-1.5 w-1.5 shrink-0 rounded-full", tones[tone], className)} />;
}
