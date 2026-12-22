import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/media";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: "default" | "accent" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const sizes = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-11 w-11",
};

export function IconButton({
  active = false,
  tone = "default",
  size = "md",
  className,
  children,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={rest["aria-pressed"] ?? (active ? true : undefined)}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full border transition-all duration-150",
        "select-none active:scale-95 disabled:pointer-events-none disabled:opacity-35",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B86B]/70",
        sizes[size],
        tone === "ghost" && "border-transparent bg-transparent text-[#A09B92] hover:bg-white/[0.06] hover:text-[#F5F3EE]",
        tone === "default" && !active && "border-white/[0.12] bg-white/[0.035] text-[#E6E2DA] hover:border-white/[0.22] hover:bg-white/[0.08]",
        (active || tone === "accent") && "border-[#E2B86B]/75 bg-[#E2B86B]/[0.14] text-[#E2B86B] shadow-[0_0_16px_rgba(226,184,107,0.14)]",
        tone === "danger" && "border-[#E5484D]/55 bg-[#E5484D]/[0.14] text-[#F27A7D] hover:bg-[#E5484D]/[0.22]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
