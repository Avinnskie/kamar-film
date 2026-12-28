import { brand } from "@/data/brand";
import type { Preset, RenderSettings } from "@/data/types";
import type { Layout } from "./film-layout";

/*
 * Everything that sits on top of the picture and rarely changes: paper borders,
 * sprocket holes, edge printing, the date stamp and camcorder text. It is drawn
 * once with Canvas 2D and then reused for every frame.
 */

const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const two = (value: number) => String(value).padStart(2, "0");
const camcorders = ["vhs", "dv", "cctv"];

export interface DecorInput { width: number; height: number; layout: Layout; preset: Preset; settings: RenderSettings; date: Date; filled: number }

export function decorKey({ width, height, layout, preset, settings, date, filled }: DecorInput) {
  const stamped = settings.stamp || preset.stamp;
  if (layout.frame === "none" && !stamped && !layout.cells.length) return "";
  const minute = stamped ? Math.floor(date.getTime() / 60_000) : 0;
  return [width, height, layout.frame, stamped ? preset.effect ?? "still" : "", minute, layout.cells.length, filled, layout.cells.length ? preset.id : ""].join("|");
}

function roundedWindow(ctx: CanvasRenderingContext2D, { area, radius }: Layout) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  if (radius > 0 && ctx.roundRect) ctx.roundRect(area.x, area.y, area.w, area.h, radius);
  else ctx.rect(area.x, area.y, area.w, area.h);
  ctx.fill();
  ctx.restore();
}

/** Runs `draw` with the x axis along the film's direction of travel. */
function alongFilm(ctx: CanvasRenderingContext2D, width: number, height: number, draw: (length: number, across: number) => void) {
  ctx.save();
  if (width >= height) draw(width, height);
  else {
    ctx.translate(width, 0);
    ctx.rotate(Math.PI / 2);
    draw(height, width);
  }
  ctx.restore();
}

function edgePrint(ctx: CanvasRenderingContext2D, length: number, across: number, rail: number, size: number) {
  ctx.font = `600 ${size}px ${mono}`;
  ctx.fillStyle = "#f7a83c";
  ctx.shadowColor = "rgba(255,140,30,.55)";
  ctx.shadowBlur = size * .5;
  ctx.textBaseline = "middle";
  const step = length / 3;
  for (let index = 0; index < 3; index++) {
    const x = step * index + step * .1;
    ctx.fillText(index % 2 ? `▸ ${brand.edge}` : brand.stock, x, rail * .5);
    ctx.fillText(`${12 + index}`, x, across - rail * .5);
    ctx.fillText(`▸ ${12 + index}A`, x + step * .5, across - rail * .5);
  }
  ctx.shadowBlur = 0;
}

function drawFrame(ctx: CanvasRenderingContext2D, { width, height, layout }: DecorInput) {
  const { frame, edge } = layout;
  if (frame === "none") return;
  ctx.fillStyle = layout.background;
  ctx.fillRect(0, 0, width, height);
  if (frame === "instant" || frame === "slide" || frame === "paper") {
    const shade = ctx.createLinearGradient(0, 0, width, height);
    shade.addColorStop(0, "rgba(255,255,255,.35)");
    shade.addColorStop(1, "rgba(120,96,60,.12)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }
  if (frame === "sprocket") {
    alongFilm(ctx, width, height, (length, across) => {
      const rail = edge * .125;
      const count = Math.max(8, Math.round(length / (edge * .155)));
      const pitch = length / count;
      ctx.fillStyle = "#f4f0e6";
      for (let index = 0; index < count; index++) {
        const x = (index + .5) * pitch - pitch * .27;
        for (const y of [rail * .36, across - rail * .82]) {
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x, y, pitch * .54, rail * .46, rail * .09);
          else ctx.rect(x, y, pitch * .54, rail * .46);
          ctx.fill();
        }
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, length, rail * .32);
      ctx.rect(0, across - rail * .32, length, rail * .32);
      ctx.clip();
      edgePrint(ctx, length, across, rail * .32, rail * .2);
      ctx.restore();
    });
  }
  if (frame === "strip") alongFilm(ctx, width, height, (length, across) => edgePrint(ctx, length, across, edge * .075, edge * .03));
  roundedWindow(ctx, layout);
  if (frame === "slide" || frame === "instant") {
    // Thin shadow where the emulsion sits below the mount.
    const { area } = layout;
    ctx.strokeStyle = "rgba(40,30,16,.35)";
    ctx.lineWidth = Math.max(1, edge * .0025);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(area.x, area.y, area.w, area.h, layout.radius);
    else ctx.rect(area.x, area.y, area.w, area.h);
    ctx.stroke();
  }
  if (frame === "slide") {
    ctx.fillStyle = "#8d8470";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `500 ${edge * .026}px ${mono}`;
    ctx.fillText(brand.edge, width / 2, height - edge * .05);
    ctx.textAlign = "left";
  }
}

function drawCells(ctx: CanvasRenderingContext2D, { layout, filled }: DecorInput) {
  const { area, cells, edge } = layout;
  if (!cells.length) return;
  ctx.fillStyle = layout.background;
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  for (const [x, y, w, h] of cells) ctx.rect(area.x + x * area.w, area.y + y * area.h, w * area.w, h * area.h);
  ctx.fill("evenodd");
  cells.forEach(([x, y, w, h], index) => {
    if (index <= filled) return;
    ctx.fillStyle = "#6f6a60";
    ctx.font = `500 ${edge * .07}px ${mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), area.x + (x + w / 2) * area.w, area.y + (y + h / 2) * area.h);
  });
}

function drawStamp(ctx: CanvasRenderingContext2D, { layout, preset, settings, date }: DecorInput) {
  if (!settings.stamp && !preset.stamp) return;
  const { area, edge } = layout;
  const pad = edge * .05;
  if (preset.effect && camcorders.includes(preset.effect)) {
    const size = edge * .046;
    ctx.font = `600 ${size}px ${mono}`;
    ctx.fillStyle = "#f4f6f2";
    ctx.shadowColor = "rgba(0,0,0,.85)";
    ctx.shadowBlur = size * .12;
    ctx.shadowOffsetX = ctx.shadowOffsetY = size * .07;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    const month = date.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    const hours = date.getHours();
    const clock = `${hours < 12 ? "AM" : "PM"} ${hours % 12 || 12}:${two(date.getMinutes())}`;
    if (preset.effect === "cctv") {
      ctx.fillText("CAM 01", area.x + pad, area.y + pad + size * .8);
      ctx.fillText(`${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())} ${two(hours)}:${two(date.getMinutes())}`, area.x + pad, area.y + area.h - pad);
    } else {
      ctx.fillText(preset.effect === "vhs" ? "PLAY ▶" : "● REC", area.x + pad, area.y + pad + size * .8);
      ctx.fillText(clock, area.x + pad, area.y + area.h - pad - size * 1.25);
      ctx.fillText(`${month} ${date.getDate()} ${date.getFullYear()}`, area.x + pad, area.y + area.h - pad);
      ctx.textAlign = "right";
      ctx.fillText("SP", area.x + area.w - pad, area.y + pad + size * .8);
    }
    return;
  }
  // Quartz date back: small LEDs that burn slightly into the emulsion.
  const size = edge * .043;
  ctx.font = `600 ${size}px ${mono}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.shadowColor = "rgba(255,86,16,.95)";
  ctx.shadowBlur = size * .55;
  ctx.fillStyle = "#ffa24d";
  const text = `'${two(date.getFullYear() % 100)} ${date.getMonth() + 1} ${date.getDate()}`;
  ctx.fillText(text, area.x + area.w - pad, area.y + area.h - pad);
  ctx.fillText(text, area.x + area.w - pad, area.y + area.h - pad);
}

export function drawDecor(input: DecorInput) {
  const canvas = document.createElement("canvas");
  canvas.width = input.width;
  canvas.height = input.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  drawFrame(ctx, input);
  drawCells(ctx, input);
  ctx.shadowBlur = 0;
  drawStamp(ctx, input);
  return canvas;
}

/** Tileable sheet of dust, fibres and specks. Red = how much dust is needed before it shows. */
export function drawDustSheet(size = 1024) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  let state = 20261227;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    return (state >>> 8) / 16777216;
  };
  const inside = (margin: number) => margin + random() * (size - margin * 2);
  for (let index = 0; index < 190; index++) {
    ctx.fillStyle = `rgba(${Math.round(20 + random() * 235)},0,0,${.55 + random() * .45})`;
    ctx.beginPath();
    ctx.ellipse(inside(8), inside(8), .6 + random() ** 4 * 4, .6 + random() ** 3 * 2, random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = "round";
  for (let index = 0; index < 34; index++) {
    const x = inside(90);
    const y = inside(90);
    const bend = () => (random() - .5) * 110;
    ctx.strokeStyle = `rgba(${Math.round(20 + random() * 225)},0,0,${.5 + random() * .4})`;
    ctx.lineWidth = .7 + random() * .9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + bend(), y + bend(), x + bend(), y + bend(), x + bend(), y + bend());
    ctx.stroke();
  }
  return canvas;
}
