import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/media";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tone?: "default" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

const sizes = { sm: "h-9 w-9", md: "h-11 w-11", lg: "h-[52px] w-[52px]" };

export function IconButton({
  active = false, tone = "default", size = "md", className, children, type = "button", ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-pressed={rest["aria-pressed"] ?? (active ? true : undefined)}
      className={cx(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full transition-[transform,background-color,color,opacity] duration-150",
        "active:scale-90 disabled:pointer-events-none disabled:opacity-35",
        sizes[size],
        tone === "ghost" && !active && "text-muted hover:text-paper",
        tone === "default" && !active && "bg-raised text-paper hover:bg-[#333338]",
        tone === "danger" && "bg-rec/15 text-[#ff8a80] hover:bg-rec/25",
        active && "bg-film text-black",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
