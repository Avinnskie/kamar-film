import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kamar Film — Kamera Analog",
  description: "Kamera web dengan 46 film foto, 17 film video, filter warna, efek analog, bracketing EV, dan kontrol manual.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kamar Film",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased selection:bg-film/30">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
