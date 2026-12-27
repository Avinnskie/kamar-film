import type { Drawable } from "@/data/types";

/* Spreads thumbnail rendering over several frames so opening a picker never stalls the viewfinder. */

const jobs = new Map<object, () => void>();
let scheduled = false;

function run() {
  const start = performance.now();
  for (const [key, job] of jobs) {
    jobs.delete(key);
    job();
    if (performance.now() - start > 5) break;
  }
  scheduled = false;
  if (jobs.size) schedule();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(run);
}

/** Queues `job`; a newer job with the same key replaces the old one. Returns a cancel function. */
export function queueThumb(key: object, job: () => void) {
  jobs.set(key, job);
  schedule();
  return () => {
    if (jobs.get(key) === job) jobs.delete(key);
  };
}

let chart: HTMLCanvasElement | null = null;

/** Neutral colour chart shown in pickers until a camera or photo is available. */
export function colorChart(): Drawable {
  if (chart) return chart;
  chart = document.createElement("canvas");
  chart.width = chart.height = 192;
  const ctx = chart.getContext("2d")!;
  const patches = [
    ["#8fb7dd", "#c9dcec", "#f3efe6"],
    ["#5f8a4c", "#d9a07c", "#c84b36"],
    ["#1d1f24", "#6d6a66", "#e8c15a"],
  ];
  patches.forEach((row, y) => row.forEach((color, x) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * 64, y * 64, 64, 64);
  }));
  const shade = ctx.createLinearGradient(0, 0, 192, 192);
  shade.addColorStop(0, "rgba(255,255,255,.16)");
  shade.addColorStop(1, "rgba(0,0,0,.3)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 192, 192);
  return chart;
}
