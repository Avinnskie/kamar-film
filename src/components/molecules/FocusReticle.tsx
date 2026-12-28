import { Icon } from "@/components/atoms";
import { formatEV } from "@/data/camera";

interface FocusReticleProps { x: number; y: number; exposure: number }

/** Focus square with a sun that travels along the exposure scale while dragging. */
export function FocusReticle({ x, y, exposure }: FocusReticleProps) {
  const flip = x > .72;
  return (
    <div
      aria-hidden="true"
      className="df-reticle pointer-events-none absolute h-[72px] w-[72px] text-film [filter:drop-shadow(0_0_2px_rgb(0_0_0/0.7))]"
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <svg viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="1.6" className="absolute inset-0">
        <path d="M2 16V2h14M56 2h14v14M70 56v14H56M16 70H2V56" />
        <path d="M36 31v10M31 36h10" strokeWidth="1.2" />
      </svg>
      <div className="absolute -top-6 h-[120px] w-6" style={flip ? { right: 80 } : { left: 80 }}>
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current opacity-50" />
        <span className="absolute left-0 h-6 w-6 -translate-y-1/2 transition-[top]" style={{ top: `${50 - exposure / 3 * 46}%` }}>
          <Icon name="sun" className="h-6 w-6" />
        </span>
        {exposure !== 0 && (
          <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-semibold tabular-nums">{formatEV(exposure)}</span>
        )}
      </div>
    </div>
  );
}
