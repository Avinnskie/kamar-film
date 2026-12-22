"use client";

import { useEffect, type ReactNode } from "react";
import { cx } from "@/lib/media";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

interface DialogSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  locked?: boolean;
  size?: "sm" | "md" | "lg";
  onClose: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

const widths = {
  sm: "sm:max-w-[400px]",
  md: "sm:max-w-[480px]",
  lg: "sm:max-w-[780px]",
};

export function DialogSheet({
  open,
  title,
  subtitle,
  locked = false,
  size = "md",
  onClose,
  headerActions,
  children,
}: DialogSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !locked) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, locked, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
    >
      <div
        className={cx(
          "flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[26px] border border-white/[0.11] bg-[#11110F] text-[#F5F3EE] shadow-[0_24px_80px_rgba(0,0,0,0.85)]",
          "sm:max-h-[85dvh] sm:rounded-[24px]",
          widths[size],
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-white/[0.14] sm:hidden" aria-hidden="true" />
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-medium tracking-tight text-[#F5F3EE]">{title}</h2>
            {subtitle && (
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#837E75]">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
            <IconButton size="sm" onClick={onClose} disabled={locked} aria-label="Tutup">
              <Icon name="close" className="h-4 w-4" />
            </IconButton>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 [padding-bottom:max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
