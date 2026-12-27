import type { Medium, Preset } from "@/data/types";
import { cx } from "@/lib/media";

interface FilmCanisterProps {
  preset: Pick<Preset, "name" | "color" | "medium">;
  className?: string;
}

/** Dark or light ink, whichever reads better on the label. */
function inkFor(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);
  return r * .3 + g * .59 + b * .11 > .47 ? "#141414" : "#ffffff";
}

/** The number on the box if the film has one, otherwise its initials. */
function markFor(name: string) {
  const number = name.match(/\d+/)?.[0];
  // Years shorten to ’03; film speeds stay whole.
  if (number) return /^(19|20)\d\d$/.test(number) ? `’${number.slice(-2)}` : number;
  return name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase();
}

const metal = "#b9bbbf";
const steel = "#7c7e84";

function Body({ medium, color, ink, mark }: { medium: Medium; color: string; ink: string; mark: string }) {
  const label = (x: number, y: number, size: number) => (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="700" fill={ink} fontFamily="var(--font-geist-sans), sans-serif">{mark}</text>
  );
  switch (medium) {
    case "cartridge":
      return (
        <>
          <path d="M40 15h15v36H40z" fill="#4a3b31" />
          <path d="M43 18h3v3h-3zM49 18h3v3h-3zM43 45h3v3h-3zM49 45h3v3h-3z" fill="#131110" />
          <rect x="19" y="3" width="10" height="6" rx="1.5" fill={steel} />
          <rect x="6" y="8" width="36" height="6" rx="2" fill={metal} />
          <rect x="8" y="13" width="32" height="40" fill={color} />
          <path d="M8 13h6v40H8z" fill="#fff" opacity=".22" />
          <path d="M34 13h6v40h-6z" fill="#000" opacity=".2" />
          <path d="M8 41h32v4H8z" fill={ink} opacity=".85" />
          <rect x="6" y="52" width="36" height="6" rx="2" fill={metal} />
          {label(24, 34, mark.length > 3 ? 11.5 : mark.length > 2 ? 14 : 17)}
        </>
      );
    case "roll":
      return (
        <>
          <rect x="10" y="4" width="40" height="7" rx="3" fill="#2f3034" stroke={steel} />
          <rect x="15" y="10" width="30" height="44" fill={color} />
          <path d="M15 10h5v44h-5z" fill="#fff" opacity=".22" />
          <path d="M39 10h6v44h-6z" fill="#000" opacity=".22" />
          <path d="M15 40h30v7H15z" fill="#f6f1e4" />
          <rect x="10" y="53" width="40" height="7" rx="3" fill="#2f3034" stroke={steel} />
          {label(30, 32, mark.length > 3 ? 11 : mark.length > 2 ? 13 : 16)}
        </>
      );
    case "pack":
      return (
        <>
          <rect x="9" y="6" width="42" height="50" rx="3" fill="#f3efe6" />
          <rect x="13" y="10" width="34" height="33" rx="1" fill={color} />
          <path d="M13 43 47 10v33z" fill="#000" opacity=".12" />
          {label(30, 32, 16)}
        </>
      );
    case "card":
      return (
        <>
          <path d="M13 5h26l9 9v43a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#33353b" />
          <path d="M16 9h3v7h-3zM22 9h3v7h-3zM28 9h3v7h-3zM34 9h3v7h-3z" fill="#d6b25e" />
          <rect x="14" y="22" width="30" height="31" rx="2" fill={color} />
          {label(29, 43, mark.length > 2 ? 13 : 16)}
        </>
      );
    case "tape":
      return (
        <>
          <rect x="3" y="13" width="54" height="38" rx="3" fill="#2b2c31" stroke="#45464d" />
          <rect x="8" y="17" width="44" height="13" rx="1.5" fill={color} />
          <rect x="14" y="33" width="32" height="12" rx="6" fill="#111215" />
          <circle cx="21" cy="39" r="4" fill={metal} />
          <circle cx="39" cy="39" r="4" fill={metal} />
          <path d="M21 36.5v5M18.5 39h5M39 36.5v5M36.5 39h5" stroke="#2b2c31" strokeWidth="1.4" />
          {label(30, 27.5, 11)}
        </>
      );
    case "reel":
      return (
        <>
          <circle cx="30" cy="32" r="27" fill={metal} />
          <circle cx="30" cy="32" r="24.5" fill="#33353b" />
          {[0, 72, 144, 216, 288].map((angle) => (
            <circle key={angle} cx="30" cy="16.5" r="5.6" fill="#0c0c0e" transform={`rotate(${angle} 30 32)`} />
          ))}
          <circle cx="30" cy="32" r="10" fill={color} />
          {label(30, 35.5, 9.5)}
        </>
      );
  }
}

/** Film packaging drawn from the preset's own label colour. */
export function FilmCanister({ preset, className }: FilmCanisterProps) {
  return (
    <svg viewBox="0 0 60 64" aria-hidden="true" className={cx("h-14 w-[52px] shrink-0", className)}>
      <Body medium={preset.medium} color={preset.color} ink={inkFor(preset.color)} mark={markFor(preset.name)} />
    </svg>
  );
}
