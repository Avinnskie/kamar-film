import { cx } from "@/lib/media";

export interface TrayTab<T extends string> { id: T; label: string; marked?: boolean }

interface TrayTabsProps<T extends string> {
  tabs: TrayTab<T>[];
  value: T;
  label: string;
  onChange: (value: T) => void;
  className?: string;
}

/** Text tabs. A dot marks sections that currently change the picture. */
export function TrayTabs<T extends string>({ tabs, value, label, onChange, className }: TrayTabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cx("no-scrollbar flex items-center overflow-x-auto", className)}>
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cx(
              "relative flex h-10 flex-1 shrink-0 items-center justify-center px-3 text-sm transition-colors duration-150",
              active ? "font-semibold text-paper" : "text-faint hover:text-muted",
            )}
          >
            {tab.label}
            {tab.marked && <span aria-label="aktif" className="ml-1.5 h-1.5 w-1.5 rounded-full bg-film" />}
            {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-0.5 mx-auto h-0.5 max-w-8 rounded-full bg-film" />}
          </button>
        );
      })}
    </div>
  );
}
