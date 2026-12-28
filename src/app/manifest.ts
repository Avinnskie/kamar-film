import type { MetadataRoute } from "next";
import { brand } from "@/data/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: brand.name,
    short_name: brand.name,
    description: "Kamera web dengan preset film analog, bracketing eksposur, dan efek lensa.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/disca-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/disca-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/disca-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
