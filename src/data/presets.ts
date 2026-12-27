import type { Grade, Look, Medium, Preset } from "./types";

type Options = Partial<Omit<Preset, "id" | "name" | "group" | "reference" | "color" | "look">>;

const media: Record<string, Medium> = { "35 mm": "cartridge", "120": "roll", "Instan": "pack", "Digital": "card", "Video": "tape" };

const photo = (id: string, name: string, group: string, reference: string, color: string, look: Look, options: Options = {}): Preset =>
  ({ id, name, group, reference, color, look, medium: media[group], ...options });

const video = (id: string, name: string, reference: string, color: string, look: Look, effect: Preset["effect"], options: Options = {}): Preset =>
  ({ id, name, group: "Video", reference, color, look, effect, medium: "tape", ...options });

/** Luminance weights scaled per output channel: a monochrome image tinted by [r, g, b]. */
const monoTint = (r: number, g: number, b: number) => [r, g, b].flatMap((gain) => [.3 * gain, .59 * gain, .11 * gain]);

// Look values: saturation, contrast, lift, warmth, tint, grain, vignette, light leak.
export const photoPresets: Preset[] = [
  /* ---------- 35 mm ---------- */
  photo("rangefinder", "Rangefinder 35", "35 mm", "D Classic", "#d9b779", [.70, 1, 1, 6, -3, 9, .17], {
    effect: "rangefinder", grade: { shadows: [-3, 2, 5], highlights: [5, 2, -4], roll: .25, halation: .12 },
  }),
  photo("golden", "Golden Hour 200", "35 mm", "Gold 200", "#ffc02e", [1.08, 1.05, 5, 13, 1, 13, .2], {
    isNew: true, grade: { shadows: [6, 3, -6], highlights: [10, 5, -12], greens: [22, -6, -18], roll: .35, halation: .22 },
  }),
  photo("portrait", "Portrait 160", "35 mm", "Portra 160", "#f0b58c", [.84, .9, 11, 6, 3, 8, .1], {
    isNew: true, grade: { shadows: [-2, 3, 5], highlights: [7, 2, -5], greens: [10, -4, -2], blues: [-6, 6, -8], roll: .5, halation: .1 },
  }),
  photo("tungsten", "Night Tungsten 800", "35 mm", "800T", "#55c4c9", [.94, 1.05, 5, -13, -3, 17, .22], {
    isNew: true, grade: { shadows: [-10, 4, 13], highlights: [9, 1, -3], roll: .4, halation: .85 }, bloom: .2,
  }),
  photo("superia", "Convenience 400", "35 mm", "Superia 400", "#3fb56b", [1.02, 1.1, 1, 1, -9, 17, .24], {
    isNew: true, grade: { shadows: [-6, 6, 4], highlights: [6, 2, -5], greens: [-12, 8, 8], roll: .3, halation: .15 },
  }),
  photo("velvet", "Velvet 50", "35 mm", "Velvia 50", "#7b5cff", [1.46, 1.2, -5, 2, 6, 5, .16], {
    isNew: true, grade: { shadows: [2, -3, 6], greens: [-16, 10, -14], blues: [-14, -4, 14], roll: .3 },
  }),
  photo("pushed", "Pushed 1600", "35 mm", "Tri-X 400", "#e9e7e1", [0, 1.36, -4, 0, 0, 30, .36], {
    isNew: true, grade: { mix: [1.1, .3, -.4, .3, .9, -.2, 0, .6, .4], roll: .3, halation: .1, grainSize: 1.5 },
  }),
  photo("violet", "Violet Shift", "35 mm", "LomoPurple", "#c07bff", [1.08, 1.08, 4, 0, 5, 18, .3], {
    isNew: true, grade: { mix: [.72, .5, -.22, .1, .42, .48, -.1, .62, .5], roll: .25, halation: .1 },
  }),
  photo("redscale", "Redscale 100", "35 mm", "Redscale", "#ff5a36", [.95, 1.1, 2, 8, 2, 20, .36, .1], {
    isNew: true, grade: { mix: [.55, .62, .06, .18, .46, .02, .05, .18, .06], shadows: [16, 0, -4], highlights: [14, 6, -18], roll: .4, halation: .2 },
  }),
  photo("single-use", "Single Use 800", "35 mm", "FunSaver", "#ffdd33", [1.12, 1.17, 1, 8, -4, 21, .42], {
    isNew: true, stamp: true, warp: -.08, grade: { flash: .6, shadows: [-5, 5, 3], highlights: [9, 5, -8], roll: .25, halation: .16, fringe: .35 },
  }),
  photo("peach", "Peach 200", "35 mm", "CT2F", "#ffa98a", [.77, .89, 14, 6, 8, 13, .22, .13], { grade: { shadows: [6, 0, 4], highlights: [9, 2, -2], roll: .4, halation: .15 } }),
  photo("silver", "Silver Street", "35 mm", "GR F", "#c9ccd1", [0, 1.26, -2, 0, 0, 16, .34], { profiles: ["Panchro", "Chrome Violet", "Silver Soft"], grade: { roll: .25, sharpen: .2 } }),
  photo("expired", "Expired Roll", "35 mm", "Classic U", "#a8b06a", [.63, .9, 10, 13, -10, 24, .35, .16], { stamp: true, grade: { shadows: [-4, 7, 2], highlights: [8, 5, -10], dust: .35, grainSize: 1.3 } }),
  photo("light-wash", "Light Wash", "35 mm", "D Exp", "#ff8f5c", [.62, .83, 18, 13, 5, 12, .18, .35], { grade: { highlights: [8, 2, -6], roll: .5, halation: .2, dust: .2 } }),
  photo("chrome", "Chrome 100", "35 mm", "NT16", "#4aa3ff", [1.38, 1.24, -4, -4, 4, 9, .28], { grade: { shadows: [-4, -1, 7], highlights: [4, 2, -3], blues: [-10, 0, 8], sharpen: .15 } }),
  photo("negative", "Contact Strip", "35 mm", "135 NE", "#ff9d3b", [.86, 1.03, 4, 19, 5, 16, .4], { frame: "strip", sequence: 3 }),
  photo("fun", "Party Flash", "35 mm", "D FunS", "#ff4f8b", [1.29, 1.16, -5, 8, 4, 19, .53], { warp: -.24, stamp: true, grade: { flash: .75, highlights: [6, 3, -4], halation: .15, fringe: .3 } }),
  photo("false-color", "False Color", "35 mm", "IR", "#ff7a9c", [1.2, 1.08, 4, -4, 3, 12, .2], { effect: "infrared", profiles: ["Rose IR", "Earth IR"], bloom: .12 }),
  photo("ace", "Daytrip 400", "35 mm", "DQS", "#ffb347", [.82, 1.04, 3, 13, 5, 14, .25], { grade: { shadows: [3, 2, -4], highlights: [6, 3, -6], roll: .3, halation: .12 } }),
  photo("quick", "Pocket 400", "35 mm", "FQS R", "#5fc96f", [.87, 1.14, -8, 9, -11, 24, .38], { grade: { shadows: [-7, 7, 1], highlights: [8, 5, -9], flash: .28, halation: .18, fringe: .2 } }),
  photo("series", "Action Strip", "35 mm", "Golf", "#7fd14b", [1.04, 1.12, 2, 6, -3, 15, .3], { sequence: 4, burst: true, profiles: ["Daylight", "Warm Print", "Night Blue", "Panchro"] }),
  photo("haze", "Blue Haze", "35 mm", "CPM35", "#7fb8e6", [.67, .81, 15, -16, -2, 20, .21], { stamp: true, bloom: .3, grade: { shadows: [-3, 3, 9], roll: .35 } }),
  photo("sprocket", "Sprocket Wide", "35 mm", "135 SR", "#46c2b0", [1.02, 1.25, -3, -12, -8, 20, .57], { ratio: 2.25, frame: "sprocket", warp: .15, grade: { shadows: [-6, 4, 7], halation: .2 } }),
  photo("half", "Half Frame", "35 mm", "D Half", "#e8c27a", [.86, 1.02, 6, 10, -9, 13, .18], { sequence: 2, profiles: ["Daylight", "Silver Hard", "Amber Violet"] }),
  photo("slide", "Mounted Slide", "35 mm", "D Slide", "#f1ead8", [1.1, 1.16, -5, 2, 6, 20, .42], { ratio: 1, frame: "slide", bloom: .2, grade: { dust: .2, roll: .2 } }),
  photo("cine-still", "Cinema Negative", "35 mm", "OFM", "#e6a15a", [.84, .94, 7, 5, -6, 15, .22], {
    ratio: 1.5, grade: { shadows: [-5, 3, 6], highlights: [6, 2, -5], roll: .5, halation: .3 },
    profiles: ["Soft Brown", "Bleach Chrome", "Tungsten Print", "Soft Cyan", "Tungsten Monitor", "Silver Soft", "Color 400", "07FF"],
  }),
  photo("sprocket-new", "Sprocket Color", "35 mm", "SRX", "#ff7b54", [1.05, 1.16, 1, -6, -5, 15, .43], { ratio: 2.25, frame: "sprocket", warp: .10, profiles: ["Daylight", "Color 400"], grade: { roll: .3, halation: .25 } }),
  photo("stereo", "Stereo Swing", "35 mm", "D3D", "#ff5f6d", [.89, 1.01, 4, 7, 1, 11, .21], { motion: true, profiles: ["Daylight", "Night Blue", "Silver Hard"] }),

  /* ---------- 120 ---------- */
  photo("tlr", "Twin Lens", "120", "S Classic", "#c8513a", [1.23, 1.19, 0, 11, 7, 13, .35], { ratio: 1, frame: "black", profiles: ["Warm Print", "Cool Print", "Silver Soft"], grade: { roll: .3 } }),
  photo("toy", "Plastic 120", "120", "HOGA", "#48b8d0", [1.15, 1.08, 2, 15, -10, 16, .69, .09], { ratio: 1, warp: -.3, bloom: .24, grade: { shadows: [-4, 6, 2], fringe: .7, dust: .15 } }),
  photo("six-seven", "Studio 6×7", "120", "S 67", "#9fb7d4", [.94, 1.06, 3, -2, 6, 11, .28], { ratio: 6 / 7, frame: "black", profiles: ["Daylight", "Cool Print", "Warm Print", "Panchro"], grade: { roll: .45 } }),
  photo("cold-120", "Cold Negative", "120", "KV88", "#5b8def", [.88, 1.13, 2, -17, -7, 17, .35], { ratio: 1, frame: "strip", grade: { shadows: [-6, 2, 9], halation: .12 } }),
  photo("cinema-120", "Cinema 120", "120", "KV80", "#4f9d86", [.91, 1.15, -7, -5, -10, 15, .29], {
    ratio: 1, frame: "strip", grade: { roll: .4, halation: .22 },
    profiles: ["Soft Brown", "Bleach Chrome", "Tungsten Print", "Soft Cyan", "Tungsten Monitor", "Silver Soft", "Emerald", "Color 400"],
  }),

  /* ---------- Instant ---------- */
  photo("instant-mini", "Instant Mini", "Instan", "Inst C", "#8fd3ff", [.68, .85, 16, 9, 5, 8, .13], { ratio: .77, frame: "instant", bloom: .26, grade: { shadows: [2, 4, 9], roll: .5 } }),
  photo("instant-mono", "Instant Mono", "Instan", "Inst SQ", "#d6d3cc", [0, 1.23, 6, 2, 0, 12, .21, .13], { ratio: .88, frame: "instant", bloom: .17 }),
  photo("instant-color", "Instant Color", "Instan", "Inst SQC", "#ffb3a0", [.78, .9, 13, 10, -2, 9, .17, .17], { ratio: .88, frame: "instant", bloom: .22, grade: { shadows: [-2, 5, 7], highlights: [8, 4, -8], roll: .5 } }),
  photo("folding", "Folding Print", "Instan", "PAF", "#6fa8a0", [.68, 1.12, -14, -15, 2, 20, .32], { ratio: .86, frame: "instant", profiles: ["Cold Pack", "Silver Lift"], grade: { dust: .25 } }),
  photo("instant-dawn", "Instant Dawn", "Instan", "Duochrome", "#ff8ad1", [1, 1.02, 10, 2, 4, 10, .2], {
    isNew: true, ratio: .88, frame: "instant", bloom: .2,
    grade: { mix: [.4, .62, .1, .2, .36, .14, .3, .44, .3], shadows: [26, -6, 34], highlights: [2, 26, -14], roll: .45 },
  }),

  /* ---------- Digital ---------- */
  photo("original", "Natural", "Digital", "Original", "#f2f2ef", [1, 1, 0, 0, 0, 0, 0], { profiles: ["Natural", "Clean Contrast", "Shadow Noise"] }),
  photo("gr", "Street Compact", "Digital", "GRD R", "#aab4bf", [.86, 1, 0, -3, -1, 4, .08], { effect: "compact", grade: { sharpen: .3 } }),
  photo("ccd", "Pocket CCD", "Digital", "CCD R", "#5ad1ff", [1.2, 1.18, 1, -4, -3, 9, .12], { profiles: ["Vivid CCD", "Flat CCD", "Soft CCD"], grade: { sharpen: .55, blues: [-8, 2, 12] } }),
  photo("y2k", "Digicam 2003", "Digital", "IXY", "#ff9ecf", [1.16, 1.12, 6, -7, 5, 10, .08], {
    isNew: true, stamp: true, bloom: .16,
    grade: { sharpen: .75, shadows: [2, 0, 9], highlights: [2, 4, 8], flash: .32, fringe: .25 },
  }),
  photo("collage", "Contact Sheet", "Digital", "Collage", "#ffd36e", [1.02, 1.04, 6, 10, 1, 8, .12], { sequence: 4, frame: "paper" }),
  photo("soft", "Soft Focus", "Digital", "Puli", "#ffc9d6", [.72, .89, 12, 4, 5, 6, .14], { bloom: .48, grade: { roll: .4 } }),
  photo("x100", "Earth Compact", "Digital", "FXN R", "#b99a6b", [.87, .94, 9, 8, -4, 8, .21], { profiles: ["Earth", "Earth Soft"], grade: { shadows: [-4, 4, 3], greens: [10, -6, -6], roll: .4 } }),
  photo("pixel", "Pixel Pocket", "Digital", "2-bit Cam", "#9bbc0f", [0, 1.25, 4, 0, 0, 0, 0], { isNew: true, effect: "pixel", ratio: 10 / 9 }),
];

export const videoPresets: Preset[] = [
  video("direct", "Direct Video", "Original V", "#f2f2ef", [1, 1, 0, 0, 0, 0, 0], "clean", { medium: "card" }),
  video("movie-classic", "Home Movie", "V Classic", "#e9b872", [.82, .89, 10, 12, -4, 14, .32], "film", { medium: "reel", grade: { highlights: [6, 2, -6], roll: .4, halation: .2 } }),
  video("sixteen", "16 mm", "16mm", "#ffb03a", [1.07, 1.14, 1, 15, 4, 24, .32, .17], "film", { medium: "reel", ratio: 1.34, frame: "black", grade: { halation: .3, dust: .3 } }),
  video("eight", "Super 8", "8mm", "#ff7f50", [.84, 1.06, 10, 20, -5, 27, .51, .24], "super8", { medium: "reel", ratio: 1.34, frame: "rounded", grade: { halation: .3, dust: .55, grainSize: 1.8 } }),
  video("tape", "VHS Tape", "VHS", "#6d8bff", [.74, 1.07, 9, -11, 9, 22, .23], "vhs", { ratio: 1.34, stamp: true }),
  video("kino", "Kino Wide", "Kino", "#e34f4f", [.96, 1.21, -6, 3, -7, 15, .20], "film", { medium: "reel", ratio: 2.35, grade: { shadows: [-8, 3, 8], highlights: [8, 3, -6], roll: .4, halation: .25 } }),
  video("anamorphic", "Anamorphic Night", "2.39:1", "#3fa9f5", [.92, 1.12, 0, -9, -3, 12, .3], "film", {
    isNew: true, medium: "reel", ratio: 2.39, bloom: .2, grade: { shadows: [-10, 2, 14], highlights: [10, 3, -8], roll: .45, halation: .45, fringe: .2 },
  }),
  video("instant-motion", "Instant Stop", "InstSS", "#8fd3ff", [.73, .89, 14, 9, 6, 13, .19], "stop", { medium: "pack", ratio: .88, frame: "instant" }),
  video("fun-movie", "Party Cam", "V FunS", "#ff4f8b", [1.39, 1.18, -4, 10, 4, 19, .45], "film", { medium: "reel", warp: -.23, stamp: true, grade: { flash: .5, fringe: .3 } }),
  video("dv", "Mini DV", "DCR", "#7ce0c3", [.82, 1.16, 5, -9, -3, 15, .21], "dv", { ratio: 1.34, stamp: true, grade: { sharpen: .6 } }),
  video("hi8", "Hi8 Handycam", "Hi8", "#ffcf4a", [.9, 1.04, 9, -4, 6, 16, .14], "vhs", { isNew: true, ratio: 1.34, stamp: true, bloom: .14, grade: { shadows: [6, 0, 10], highlights: [2, 3, 6], sharpen: .5 } }),
  video("nightshot", "Night Shot", "0 LUX", "#6dff7a", [1, 1.18, 6, 0, 0, 26, .5], "dv", {
    isNew: true, ratio: 1.34, stamp: true, bloom: .3, grade: { mix: monoTint(.32, .98, .38), flash: .5, sharpen: .4, roll: .6 },
  }),
  video("cctv", "Kamera Toko", "CCTV", "#9fb3a6", [.28, 1.16, 8, -4, -7, 20, .3], "cctv", { isNew: true, ratio: 1.34, stamp: true, warp: -.12, grade: { sharpen: .6 } }),
  video("silent", "Film Bisu 1924", "Silent", "#d9d2c0", [1, 1.24, 6, 0, 0, 26, .62], "silent", {
    isNew: true, medium: "reel", ratio: 1.34, frame: "rounded", bloom: .2, grade: { mix: monoTint(1.06, .98, .84), dust: .9, grainSize: 1.6, roll: .3 },
  }),
  video("bloom", "Dream Glow", "Glow", "#ffb8e0", [.78, .8, 15, 11, 6, 8, .13], "clean", { medium: "card", bloom: .7, grade: { roll: .5 } }),
  video("projector", "Slide Projector", "Slide P", "#f1ead8", [.95, 1.08, 3, 13, 4, 17, .36, .15], "projector", { medium: "reel", ratio: 1.33, frame: "slide", grade: { dust: .4 } }),
  video("monitor", "Cinema Monitor", "DAM", "#8fa3b8", [.91, 1.1, -3, -7, -4, 8, .15], "clean", { medium: "card", ratio: 1.78, profiles: ["Clean Contrast", "Soft Rolling"], grade: { roll: .4 } }),
];

interface Variation { look: number[]; grade?: Grade }
const v = (look: number[], grade?: Grade): Variation => ({ look, grade });

const variations: Record<string, Variation> = {
  "Panchro": v([0, 1.11, 1, 0, 0, 15]),
  "Chrome Violet": v([1.23, 1.13, 3, -10, 13, 12]),
  "Silver Soft": v([0, .92, 13, 0, 0, 15]),
  "Silver Hard": v([0, 1.37, -8, 0, 0, 20]),
  "Silver Lift": v([0, 1.05, 17, 1, 0, 28]),
  "Warm Print": v([1.23, 1.17, 2, 18, 7, 14]),
  "Cool Print": v([1.15, 1.12, 1, -13, 6, 14]),
  "Night Blue": v([.64, 1.2, 0, -15, -4, 15]),
  "Amber Violet": v([.81, .97, 8, 24, 12, 16]),
  "Soft Brown": v([.58, .86, 11, 16, 6, 16]),
  "Bleach Chrome": v([1.24, 1.2, 1, -8, -6, 15]),
  "Tungsten Print": v([1.16, 1.18, -4, 21, 4, 16]),
  "Soft Cyan": v([.73, .95, 8, -15, -10, 15]),
  "Tungsten Monitor": v([1.36, 1.23, -7, 12, 11, 16]),
  "Emerald": v([1.06, 1.26, -8, -10, -31, 17]),
  "Color 400": v([1.04, 1.06, 5, 11, -3, 18]),
  "07FF": v([1.12, 1.22, 2, -5, 11, 13]),
  "Clean Contrast": v([1.09, 1.13, -2, -1, 0, 2]),
  "Shadow Noise": v([1.01, 1.04, 5, 0, 0, 14]),
  "Flat CCD": v([.83, .91, 7, -9, -9, 8], { sharpen: .4 }),
  "Soft CCD": v([1.03, .94, 8, -4, -4, 6], { sharpen: .15, roll: .4 }),
  "Earth Soft": v([.8, .87, 14, 10, -2, 8]),
  "Soft Rolling": v([.78, .94, 7, -5, -1, 5]),
};

export function getLook(preset: Preset, profile: string): Look {
  const adjustment = variations[profile];
  return adjustment ? [...adjustment.look, ...preset.look.slice(6)] : preset.look;
}

export function getGrade(preset: Preset, profile: string): Grade {
  return { ...preset.grade, ...variations[profile]?.grade };
}

export const ALL_GROUP = "Semua";
export const NEW_GROUP = "Baru";

export function presetsFor(mode: "photo" | "video") {
  return mode === "photo" ? photoPresets : videoPresets;
}

export function presetGroups(mode: "photo" | "video") {
  const list = presetsFor(mode);
  return mode === "photo"
    ? [ALL_GROUP, NEW_GROUP, ...new Set(list.map((preset) => preset.group))]
    : [ALL_GROUP, NEW_GROUP];
}

export function inGroup(preset: Preset, group: string) {
  return group === ALL_GROUP || (group === NEW_GROUP ? Boolean(preset.isNew) : preset.group === group);
}

/** One line about how a film behaves, read from its own numbers. */
export function describePreset(preset: Preset) {
  const [saturation, contrast, , warmth, , grain, , leak = 0] = preset.look;
  const { bloom = 0, grade = {} } = preset;
  const traits = [
    saturation === 0 ? "hitam putih" : saturation >= 1.2 ? "warna pekat" : saturation <= .75 ? "warna pudar" : "",
    warmth >= 9 && saturation > 0 ? "hangat" : warmth <= -9 ? "dingin" : "",
    contrast >= 1.2 ? "kontras tinggi" : contrast <= .9 ? "kontras lembut" : "",
    (grade.halation ?? 0) >= .4 ? "halasi merah" : "",
    (grade.flash ?? 0) >= .5 ? "flash keras" : "",
    bloom >= .25 ? "cahaya melebar" : "",
    leak >= .15 ? "light leak" : "",
    grain >= 20 ? "butiran kasar" : "",
  ].filter(Boolean).slice(0, 3);
  const text = [preset.group === "Video" ? "" : preset.group, ...traits].filter(Boolean).join(", ") || "warna asli tanpa polesan";
  return text[0].toUpperCase() + text.slice(1);
}
