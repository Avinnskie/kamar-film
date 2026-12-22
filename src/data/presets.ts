import type { Look, Preset } from "./types";

const photo = (id: string, name: string, group: string, reference: string, look: Look, options: Partial<Preset> = {}): Preset =>
  ({ id, name, group, reference, look, ...options });

const video = (id: string, name: string, reference: string, look: Look, effect: Preset["effect"], options: Partial<Preset> = {}): Preset =>
  ({ id, name, group: "Video", reference, look, effect, ...options });

// Saturation, contrast, lift, warmth, tint, grain, vignette, light leak.
export const photoPresets: Preset[] = [
  photo("rangefinder", "Rangefinder 35", "35 mm", "D Classic", [.70, 1, 1, 6, -3, 9, .17], { effect: "rangefinder" }),
  photo("peach", "Peach 200", "35 mm", "CT2F", [.77, .89, 14, 6, 8, 13, .22, .13]),
  photo("silver", "Silver Street", "35 mm", "GR F", [0, 1.26, -2, 0, 0, 16, .34], { profiles: ["Panchro", "Chrome Violet", "Silver Soft"] }),
  photo("expired", "Expired Roll", "35 mm", "Classic U", [.63, .9, 10, 13, -10, 24, .35, .16], { stamp: true }),
  photo("light-wash", "Light Wash", "35 mm", "D Exp", [.62, .83, 18, 13, 5, 12, .18, .35]),
  photo("chrome", "Chrome 100", "35 mm", "NT16", [1.38, 1.24, -4, -4, 4, 9, .28]),
  photo("negative", "Contact Strip", "35 mm", "135 NE", [.86, 1.03, 4, 19, 5, 16, .4], { frame: "sprocket", sequence: 3 }),
  photo("fun", "Party Flash", "35 mm", "D FunS", [1.29, 1.16, -5, 8, 4, 19, .53], { warp: -.24, stamp: true }),
  photo("false-color", "False Color", "35 mm", "IR", [1.2, 1.08, 4, -4, 3, 12, .2], { effect: "infrared", profiles: ["Rose IR", "Earth IR"] }),
  photo("ace", "Daytrip 400", "35 mm", "DQS", [.82, 1.04, 3, 13, 5, 14, .25]),
  photo("quick", "Pocket 400", "35 mm", "FQS R", [.87, 1.14, -8, 9, -11, 24, .38]),
  photo("series", "Action Strip", "35 mm", "Golf", [1.04, 1.12, 2, 6, -3, 15, .3], { sequence: 4, burst: true, profiles: ["Daylight", "Warm Print", "Night Blue", "Panchro"] }),
  photo("haze", "Blue Haze", "35 mm", "CPM35", [.67, .81, 15, -16, -2, 20, .21], { stamp: true, bloom: .3 }),
  photo("sprocket", "Sprocket Wide", "35 mm", "135 SR", [1.02, 1.25, -3, -12, -8, 20, .57], { ratio: 2.25, frame: "sprocket", warp: .15 }),
  photo("half", "Half Frame", "35 mm", "D Half", [.86, 1.02, 6, 10, -9, 13, .18], { sequence: 2, profiles: ["Daylight", "Silver Hard", "Amber Violet"] }),
  photo("slide", "Mounted Slide", "35 mm", "D Slide", [1.1, 1.16, -5, 2, 6, 20, .42], { ratio: 1, frame: "slide", bloom: .2 }),
  photo("cine-still", "Cinema Negative", "35 mm", "OFM", [.84, .94, 7, 5, -6, 15, .22], { ratio: 1.5, profiles: ["Soft Brown", "Bleach Chrome", "Tungsten Print", "Soft Cyan", "Tungsten Monitor", "Silver Soft", "Color 400", "07FF"] }),
  photo("sprocket-new", "Sprocket Color", "35 mm", "SRX", [1.05, 1.16, 1, -6, -5, 15, .43], { ratio: 2.25, frame: "sprocket", warp: .10, profiles: ["Daylight", "Color 400"] }),
  photo("stereo", "Stereo Swing", "35 mm", "D3D", [.89, 1.01, 4, 7, 1, 11, .21], { motion: true, profiles: ["Daylight", "Night Blue", "Silver Hard"] }),

  photo("tlr", "Twin Lens", "120", "S Classic", [1.23, 1.19, 0, 11, 7, 13, .35], { ratio: 1, frame: "black", profiles: ["Warm Print", "Cool Print", "Silver Soft"] }),
  photo("toy", "Plastic 120", "120", "HOGA", [1.15, 1.08, 2, 15, -10, 16, .69, .09], { ratio: 1, warp: -.37, bloom: .24 }),
  photo("six-seven", "Studio 6×7", "120", "S 67", [.94, 1.06, 3, -2, 6, 11, .28], { ratio: 6 / 7, frame: "black", profiles: ["Daylight", "Cool Print", "Warm Print", "Panchro"] }),
  photo("cold-120", "Cold Negative", "120", "KV88", [.88, 1.13, 2, -17, -7, 17, .35], { ratio: 1, frame: "sprocket" }),
  photo("cinema-120", "Cinema 120", "120", "KV80", [.91, 1.15, -7, -5, -10, 15, .29], { ratio: 1, frame: "sprocket", profiles: ["Soft Brown", "Bleach Chrome", "Tungsten Print", "Soft Cyan", "Tungsten Monitor", "Silver Soft", "Emerald", "Color 400"] }),

  photo("instant-mini", "Instant Mini", "Instan", "Inst C", [.68, .85, 16, 9, 5, 8, .13], { ratio: .77, frame: "instant", bloom: .26 }),
  photo("instant-mono", "Instant Mono", "Instan", "Inst SQ", [0, 1.23, 6, 2, 0, 12, .21, .13], { ratio: .88, frame: "instant", bloom: .17 }),
  photo("instant-color", "Instant Color", "Instan", "Inst SQC", [.78, .9, 13, 10, -2, 9, .17, .17], { ratio: .88, frame: "instant", bloom: .22 }),
  photo("folding", "Folding Print", "Instan", "PAF", [.68, 1.12, -14, -15, 2, 20, .32], { ratio: .86, frame: "instant", profiles: ["Cold Pack", "Silver Lift"] }),

  photo("original", "Natural", "Digital", "Original", [1, 1, 0, 0, 0, 0, 0], { profiles: ["Natural", "Clean Contrast", "Shadow Noise"] }),
  photo("gr", "Street Compact", "Digital", "GRD R", [.86, 1, 0, -3, -1, 4, .08], { effect: "compact" }),
  photo("ccd", "Pocket CCD", "Digital", "CCD R", [1.2, 1.18, 1, -4, -3, 9, .12], { profiles: ["Vivid CCD", "Flat CCD", "Soft CCD"] }),
  photo("collage", "Contact Sheet", "Digital", "Collage", [1.02, 1.04, 6, 10, 1, 8, .12], { sequence: 4, frame: "paper" }),
  photo("soft", "Soft Focus", "Digital", "Puli", [.72, .89, 12, 4, 5, 6, .14], { bloom: .48 }),
  photo("x100", "Earth Compact", "Digital", "FXN R", [.87, .94, 9, 8, -4, 8, .21], { profiles: ["Earth", "Earth Soft"] }),
];

export const videoPresets: Preset[] = [
  video("direct", "Direct Video", "Original V", [1, 1, 0, 0, 0, 0, 0], "clean"),
  video("movie-classic", "Home Movie", "V Classic", [.82, .89, 10, 12, -4, 14, .32], "film"),
  video("sixteen", "16 mm", "16mm", [1.07, 1.14, 1, 15, 4, 24, .32, .17], "film", { ratio: 1.34, frame: "black" }),
  video("eight", "Super 8", "8mm", [.84, 1.06, 10, 20, -5, 27, .51, .24], "super8", { ratio: 1.34, frame: "black" }),
  video("tape", "VHS Tape", "VHS", [.74, 1.07, 9, -11, 9, 22, .23], "vhs", { ratio: 1.34, stamp: true }),
  video("kino", "Kino Wide", "Kino", [.96, 1.21, -6, 3, -7, 15, .20], "film", { ratio: 2.35, frame: "black" }),
  video("instant-motion", "Instant Stop", "InstSS", [.73, .89, 14, 9, 6, 13, .19], "stop", { ratio: .88, frame: "instant" }),
  video("fun-movie", "Party Cam", "V FunS", [1.39, 1.18, -4, 10, 4, 19, .45], "film", { warp: -.23, stamp: true }),
  video("dv", "Mini DV", "DCR", [.82, 1.16, 5, -9, -3, 15, .21], "dv", { ratio: 1.34, stamp: true }),
  video("bloom", "Dream Glow", "Glow", [.78, .8, 15, 11, 6, 8, .13], "clean", { bloom: .7 }),
  video("projector", "Slide Projector", "Slide P", [.95, 1.08, 3, 13, 4, 17, .36, .15], "projector", { ratio: 1.33, frame: "slide" }),
  video("monitor", "Cinema Monitor", "DAM", [.91, 1.1, -3, -7, -4, 8, .15], "clean", { ratio: 1.78, profiles: ["Clean Contrast", "Soft Rolling"] }),
];

const variations: Record<string, number[]> = {
  "Panchro": [0, 1.11, 1, 0, 0, 15],
  "Chrome Violet": [1.23, 1.13, 3, -10, 13, 12],
  "Silver Soft": [0, .92, 13, 0, 0, 15],
  "Silver Hard": [0, 1.37, -8, 0, 0, 20],
  "Silver Lift": [0, 1.05, 17, 1, 0, 28],
  "Warm Print": [1.23, 1.17, 2, 18, 7, 14],
  "Cool Print": [1.15, 1.12, 1, -13, 6, 14],
  "Night Blue": [.64, 1.2, 0, -15, -4, 15],
  "Amber Violet": [.81, .97, 8, 24, 12, 16],
  "Soft Brown": [.58, .86, 11, 16, 6, 16],
  "Bleach Chrome": [1.24, 1.2, 1, -8, -6, 15],
  "Tungsten Print": [1.16, 1.18, -4, 21, 4, 16],
  "Soft Cyan": [.73, .95, 8, -15, -10, 15],
  "Tungsten Monitor": [1.36, 1.23, -7, 12, 11, 16],
  "Emerald": [1.06, 1.26, -8, -10, -31, 17],
  "Color 400": [1.04, 1.06, 5, 11, -3, 18],
  "07FF": [1.12, 1.22, 2, -5, 11, 13],
  "Clean Contrast": [1.09, 1.13, -2, -1, 0, 2],
  "Shadow Noise": [1.01, 1.04, 5, 0, 0, 14],
  "Flat CCD": [.83, .91, 7, -9, -9, 8],
  "Soft CCD": [1.03, .94, 8, -4, -4, 6],
  "Earth Soft": [.8, .87, 14, 10, -2, 8],
  "Soft Rolling": [.78, .94, 7, -5, -1, 5],
};

export function getLook(preset: Preset, profile: string): Look {
  const adjustment = variations[profile];
  return adjustment ? [...adjustment, ...preset.look.slice(6)] : preset.look;
}

export const ALL_GROUP = "Semua";

export function presetsFor(mode: "photo" | "video") {
  return mode === "photo" ? photoPresets : videoPresets;
}

export function presetGroups(mode: "photo" | "video") {
  const list = presetsFor(mode);
  return mode === "photo" ? [ALL_GROUP, ...new Set(list.map((preset) => preset.group))] : [ALL_GROUP];
}
