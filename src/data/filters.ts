import type { ColorFilter } from "./types";

/**
 * Colour filters stack on top of any camera, like a gelatin filter in front of the lens.
 * Look values: saturation, contrast, lift, warmth, tint.
 */
export const colorFilters: ColorFilter[] = [
  { id: "none", name: "Tanpa", look: [1, 1, 0, 0, 0] },
  { id: "honey", name: "Madu", look: [1.05, .98, 5, 13, 2], grade: { shadows: [8, 2, -7], highlights: [10, 6, -12], greens: [20, -4, -14], roll: .35 } },
  { id: "senja", name: "Senja", look: [1.08, 1.02, 4, 10, 7], grade: { shadows: [6, -6, 14], highlights: [18, 4, -12], roll: .35 } },
  { id: "kulit", name: "Kulit lembut", look: [.88, .92, 8, 5, 4], grade: { highlights: [6, 1, -1], greens: [8, -6, 0], blues: [-4, 4, -10], roll: .55 } },
  { id: "susu", name: "Susu", look: [.76, .84, 17, 3, 2], grade: { shadows: [3, 2, 6], highlights: [3, 1, -4], roll: .55 } },
  { id: "matcha", name: "Matcha", look: [.8, .97, 8, 1, -7], grade: { shadows: [-6, 7, 1], highlights: [4, 5, -7], greens: [-6, 4, 4], roll: .35 } },
  { id: "kyoto", name: "Kyoto", look: [.9, 1.05, 4, 3, -4], grade: { shadows: [-8, 5, 7], highlights: [9, 3, -8], greens: [-10, 6, 10], roll: .3 } },
  { id: "teal", name: "Teal oranye", look: [1.06, 1.12, 0, 2, 0], grade: { shadows: [-16, 5, 14], highlights: [15, 3, -14], blues: [-14, 8, 0], roll: .3 } },
  { id: "tokyo", name: "Malam neon", look: [1.18, 1.1, 3, -8, 9], grade: { shadows: [-4, -4, 20], highlights: [12, -4, 9], roll: .3, halation: .35 } },
  { id: "laut", name: "Laut dalam", look: [.92, 1.04, 5, -12, -3], grade: { shadows: [-12, 3, 14], highlights: [-2, 4, 4], blues: [-16, 6, 6], roll: .3 } },
  { id: "mawar", name: "Mawar", look: [.95, .96, 8, 4, 11], grade: { shadows: [8, -4, 8], highlights: [9, -1, 3], roll: .45 } },
  { id: "kopi", name: "Kopi susu", look: [.62, .98, 7, 11, 1], grade: { shadows: [8, 2, -6], highlights: [9, 4, -9], roll: .4 } },
  { id: "bleach", name: "Bleach bypass", look: [.42, 1.3, -2, -1, -1], grade: { shadows: [-3, 1, 4], sharpen: .25, roll: .2 } },
  { id: "silang", name: "Cross process", look: [1.22, 1.2, 0, 3, -5], grade: { shadows: [-14, 0, 22], highlights: [10, 14, -26] } },
  { id: "sian", name: "Sianotipe", look: [1, 1.08, 4, 0, 0], grade: { mix: [.2, .42, .08, .28, .56, .11, .34, .66, .16], shadows: [-14, 0, 26], highlights: [4, 4, -4] } },
  { id: "sepia", name: "Sepia", look: [1, 1.02, 6, 0, 0], grade: { mix: [.33, .63, .12, .29, .57, .1, .23, .45, .09], shadows: [6, 1, -5], roll: .3 } },
  { id: "perak", name: "Perak", look: [0, 1.06, 3, 0, 0], grade: { roll: .35 } },
  { id: "noir", name: "Noir", look: [0, 1.46, -10, 0, 0], grade: { mix: [.9, .3, -.2, .9, .3, -.2, .9, .3, -.2], sharpen: .2 } },
];

export const getFilter = (id: string) => colorFilters.find((item) => item.id === id) ?? colorFilters[0];
