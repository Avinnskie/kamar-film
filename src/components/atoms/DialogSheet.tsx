"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cx } from "@/lib/media";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";

interface DialogSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  locked?: boolean;
  size?: "sm" | "md" | "lg";
  /** Leaves the top of the screen clear so the viewfinder stays visible while adjusting. */
  peek?: boolean;
  onClose: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

const widths = { sm: "sm:max-w-[420px]", md: "sm:max-w-[500px]", lg: "sm:max-w-[800px]" };

export function DialogSheet({
  open, title, subtitle, locked = false, size = "md", peek = false, onClose, headerActions, children,
}: DialogSheetProps) {
  const panel = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ y: number; id: number } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !locked) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, locked, onClose]);

  if (!open) return null;

  const settle = (distance: number) => {
    drag.current = null;
    if (panel.current) panel.current.style.transform = "";
    if (distance > 90 && !locked) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={cx("fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-5", peek ? "bg-black/10 sm:bg-black/60" : "bg-black/70")}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !locked) onClose();
      }}
    >
      <div
        ref={panel}
        className={cx(
          "kf-sheet flex w-full flex-col overflow-hidden rounded-t-[22px] bg-body text-paper sm:max-h-[85dvh] sm:rounded-[22px]",
          peek ? "max-h-[54dvh]" : "max-h-[90dvh]",
          widths[size],
        )}
      >
        {/* The header doubles as a drag handle on touch screens. */}
        <header
          className="relative flex touch-none items-center justify-between gap-3 px-5 pb-3 pt-5 sm:touch-auto"
          onPointerDown={(event) => {
            if (event.pointerType !== "mouse" && !(event.target as HTMLElement).closest("button")) drag.current = { y: event.clientY, id: event.pointerId };
          }}
          onPointerMove={(event) => {
            if (drag.current?.id !== event.pointerId || !panel.current) return;
            panel.current.style.transform = `translateY(${Math.max(0, event.clientY - drag.current.y)}px)`;
          }}
          onPointerUp={(event) => drag.current?.id === event.pointerId && settle(event.clientY - drag.current.y)}
          onPointerCancel={() => settle(0)}
        >
          <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-9 -translate-x-1/2 rounded-full bg-white/20 sm:hidden" />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className="truncate text-[13px] text-faint">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
            <IconButton size="sm" onClick={onClose} disabled={locked} aria-label="Tutup">
              <Icon name="close" className="h-4 w-4" />
            </IconButton>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 [padding-bottom:max(1.25rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
