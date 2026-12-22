import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/media";

interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  variant?: "outline" | "solid" | "subtle" | "danger";
  size?: "xs" | "sm" | "md";
  children: ReactNode;
}

const sizes = {
  xs: "h-7 px-2.5 text-[10px] tracking-[0.11em]",
  sm: "h-9 px-3.5 text-[11px] tracking-[0.09em]",
  md: "h-10 px-4 text-xs tracking-[0.06em]",
};

export function PillButton({
  active = false,
  variant = "outline",
  size = "sm",
  className,
  children,
  type = "button",
  ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={rest["aria-pressed"] ?? (active ? true : undefined)}
      className={cx(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border font-mono font-medium transition-all duration-150",
        "select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-35",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B86B]/70",
        sizes[size],
        variant === "outline" && !active && "border-white/[0.13] bg-white/[0.03] text-[#DDD9D0] hover:border-white/[0.24] hover:bg-white/[0.07]",
        variant === "outline" && active && "border-[#E2B86B]/85 bg-[#E2B86B]/[0.13] text-[#E2B86B] shadow-[0_0_18px_rgba(226,184,107,0.16)]",
        variant === "subtle" && !active && "border-transparent bg-white/[0.05] text-[#B8B3A8] hover:bg-white/[0.09] hover:text-[#F5F3EE]",
        variant === "subtle" && active && "border-[#E2B86B]/55 bg-[#E2B86B]/[0.14] text-[#E2B86B]",
        variant === "solid" && "border-[#F3EFE6] bg-[#F3EFE6] text-[#0D0D0B] font-semibold hover:bg-white",
        variant === "danger" && "border-[#E5484D]/50 bg-[#E5484D]/[0.12] text-[#F27A7D] hover:bg-[#E5484D]/[0.2]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
