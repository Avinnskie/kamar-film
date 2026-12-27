import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/media";

interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  variant?: "outline" | "solid" | "subtle" | "danger";
  size?: "xs" | "sm" | "md";
  children: ReactNode;
}

const sizes = {
  xs: "h-8 px-3 text-xs",
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
};

export function PillButton({
  active = false, variant = "outline", size = "sm", className, children, type = "button", ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={rest["aria-pressed"] ?? (active ? true : undefined)}
      className={cx(
        "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[transform,background-color,color,opacity] duration-150",
        "active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40",
        sizes[size],
        !active && variant === "outline" && "bg-raised text-paper hover:bg-[#333338]",
        !active && variant === "subtle" && "bg-raised text-muted hover:text-paper",
        !active && variant === "solid" && "bg-paper font-semibold text-black hover:bg-white",
        !active && variant === "danger" && "bg-rec/15 text-[#ff8a80] hover:bg-rec/25",
        active && "bg-film font-semibold text-black",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
