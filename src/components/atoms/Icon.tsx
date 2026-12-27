import { cx } from "@/lib/media";

export type IconName =
  | "flash-off"
  | "flash-on"
  | "flash-torch"
  | "sliders"
  | "waveform"
  | "more"
  | "flip"
  | "film"
  | "camera"
  | "upload"
  | "grid"
  | "timer"
  | "compare"
  | "cloud"
  | "download"
  | "share"
  | "trash"
  | "close"
  | "chevron-left"
  | "chevron-right"
  | "minus"
  | "plus"
  | "check"
  | "external"
  | "reset"
  | "layers"
  | "gallery"
  | "mic"
  | "mic-off"
  | "sun"
  | "rack"
  | "panel-hide"
  | "panel-show"
  | "expand"
  | "shrink";

interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className }: IconProps) {
  const cls = cx("h-[18px] w-[18px] shrink-0", className);
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: cls,
  };

  switch (name) {
    case "flash-off":
      return (
        <svg {...props}>
          <path d="M13 3L6.5 13H12l-1 8 6.5-10H12l1-8Z" opacity="0.45" />
          <path d="M4 4l16 16" strokeWidth="1.8" />
        </svg>
      );
    case "flash-on":
      return (
        <svg {...props}>
          <path d="M13 2.5L5.5 13.5H12l-1 8 7.5-11H12l1-8Z" fill="currentColor" strokeWidth="1.2" />
        </svg>
      );
    case "flash-torch":
      return (
        <svg {...props}>
          <path d="M12.5 3.5L6.5 13H12l-.8 7.5L17.5 11H12l.5-7.5Z" fill="currentColor" strokeWidth="1.2" />
          <path d="M19 6.5l1.8-1M19.5 12H21.5M19 17.5l1.8 1M5 6.5l-1.8-1M4.5 12H2.5" strokeWidth="1.5" />
        </svg>
      );
    case "sliders":
      return (
        <svg {...props}>
          <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="17" r="2" />
        </svg>
      );
    case "waveform":
      return (
        <svg {...props}>
          <path d="M5 10v4M8.5 7v10M12 4.5v15M15.5 7.5v9M19 10v4" strokeWidth="1.75" />
        </svg>
      );
    case "more":
      return (
        <svg {...props}>
          <circle cx="6.5" cy="12" r="1.25" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
          <circle cx="17.5" cy="12" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      );
    case "flip":
      return (
        <svg {...props}>
          <path d="M20 11a8 8 0 0 0-14.5-4.6L4 8" />
          <path d="M4 4v4h4" />
          <path d="M4 13a8 8 0 0 0 14.5 4.6L20 16" />
          <path d="M20 20v-4h-4" />
        </svg>
      );
    case "film":
      return (
        <svg {...props}>
          <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
          <path d="M7.5 4.5v15M16.5 4.5v15M3 9.5h4.5M3 14.5h4.5M16.5 9.5H21M16.5 14.5H21" />
        </svg>
      );
    case "camera":
      return (
        <svg {...props}>
          <path d="M4 8.5a2 2 0 0 1 2-2h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z" />
          <circle cx="12" cy="13" r="3.4" />
        </svg>
      );
    case "upload":
      return (
        <svg {...props}>
          <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" />
          <path d="M4.5 14.5v3.5A2 2 0 0 0 6.5 20h11a2 2 0 0 0 2-2v-3.5" />
        </svg>
      );
    case "grid":
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
          <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
        </svg>
      );
    case "timer":
      return (
        <svg {...props}>
          <circle cx="12" cy="13.5" r="7" />
          <path d="M12 13.5l3-3M9.5 3.5h5M12 3.5v3" />
        </svg>
      );
    case "compare":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <path d="M12 3v18" />
          <path d="M12 4.5h6a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-6V4.5Z" fill="currentColor" opacity="0.22" stroke="none" />
        </svg>
      );
    case "cloud":
      return (
        <svg {...props}>
          <path d="M7.5 18.5h9.5a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 7.1 9.1 3.75 3.75 0 0 0 7.5 18.5Z" />
        </svg>
      );
    case "download":
      return (
        <svg {...props}>
          <path d="M12 4v11M7.5 11.5L12 16l4.5-4.5M5 19.5h14" />
        </svg>
      );
    case "share":
      return (
        <svg {...props}>
          <path d="M12 14.5V4M8 8l4-4 4 4" />
          <path d="M5 12.5v5.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5.5" />
        </svg>
      );
    case "trash":
      return (
        <svg {...props}>
          <path d="M4.5 7h15M9.5 4h5M7 7l.8 12.2a1.8 1.8 0 0 0 1.8 1.8h4.8a1.8 1.8 0 0 0 1.8-1.8L17 7M10 11v5.5M14 11v5.5" />
        </svg>
      );
    case "close":
      return (
        <svg {...props}>
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        </svg>
      );
    case "chevron-left":
      return (
        <svg {...props}>
          <path d="M14.5 6.5L9 12l5.5 5.5" />
        </svg>
      );
    case "chevron-right":
      return (
        <svg {...props}>
          <path d="M9.5 6.5L15 12l-5.5 5.5" />
        </svg>
      );
    case "minus":
      return (
        <svg {...props}>
          <path d="M5.5 12h13" />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <path d="M12 5.5v13M5.5 12h13" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      );
    case "external":
      return (
        <svg {...props}>
          <path d="M14 5h5v5M19 5l-9 9M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14" />
        </svg>
      );
    case "reset":
      return (
        <svg {...props}>
          <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
          <path d="M4.5 4.5V9H9" />
        </svg>
      );
    case "layers":
      return (
        <svg {...props}>
          <path d="M12 3.5l8.5 4.5L12 12.5 3.5 8 12 3.5Z" />
          <path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5" />
        </svg>
      );
    case "mic":
      return (
        <svg {...props}>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
        </svg>
      );
    case "mic-off":
      return (
        <svg {...props}>
          <path d="M15 9.5V6a3 3 0 0 0-5.8-1M9 9v2a3 3 0 0 0 4.6 2.5M5.5 11.5a6.5 6.5 0 0 0 10.3 5.2M18.3 13.3c.13-.58.2-1.18.2-1.8M12 18v3M4 4l16 16" />
        </svg>
      );
    case "sun":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3.6" fill="currentColor" />
          <path d="M12 4v1.8M12 18.2V20M4 12h1.8M18.2 12H20M6.3 6.3l1.3 1.3M16.4 16.4l1.3 1.3M6.3 17.7l1.3-1.3M16.4 7.6l1.3-1.3" />
        </svg>
      );
    case "panel-hide":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <path d="M14.5 4.5v15M7.5 9.5L10 12l-2.5 2.5" />
        </svg>
      );
    case "panel-show":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <path d="M14.5 4.5v15M10 9.5L7.5 12l2.5 2.5" />
        </svg>
      );
    case "expand":
      return (
        <svg {...props}>
          <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
        </svg>
      );
    case "shrink":
      return (
        <svg {...props}>
          <path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20" />
        </svg>
      );
    case "rack":
      return (
        <svg {...props}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </svg>
      );
    case "gallery":
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <circle cx="9" cy="9.5" r="1.4" />
          <path d="M4.5 17l4.8-4.8a1.2 1.2 0 0 1 1.7 0L14 15.2l1.8-1.8a1.2 1.2 0 0 1 1.7 0L20 16" />
        </svg>
      );
  }
}
