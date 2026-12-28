/** Everything that spells out the product name. Rename the app here, in public/sw.js and in package.json. */
export const brand = {
  name: "Disca Film",
  /** Prefix of saved photo and video files. */
  slug: "disca-film",
  /** Text burned into the edge of film frames. */
  edge: "DISCA FILM",
  stock: "DF 400",
} as const;

/**
 * The app was called Kamar Film. Its storage keeps the original identifier on
 * purpose: changing it would leave existing galleries, settings and the Google
 * Drive folder behind.
 */
export const STORAGE_ID = "kamar-film";
export const FORMER_FOLDER_NAME = "Kamar Film";
