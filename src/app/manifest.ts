import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kamar Film",
    short_name: "Kamar Film",
    description: "Kamera web dengan preset film analog, bracketing eksposur, dan efek lensa.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#090908",
    theme_color: "#090908",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
