# Kamar Film

Web app kamera analog berbasis **Next.js (App Router + TypeScript + Tailwind CSS)** dengan arsitektur **Atomic Design**, 34 preset film foto, 12 preset video, bracketing eksposur (3/5/7 EV), kontrol eksposur manual, flashlight kamera depan & belakang, galeri lokal IndexedDB, serta sinkronisasi Google Drive pribadi.

## Fitur Utama

- **34 Preset Foto & 12 Preset Video**: 35 mm, 120 Medium Format, Instan, Digital CCD, Super 8, VHS, Mini DV, hingga efek lensa (fisheye, prisma, starburst, ND, gel warna) dan eksposur ganda.
- **Bracketing Eksposur (BKT)**: Pratinjau live 3, 5, atau 7 varian EV (`±0.3`, `±0.7`, `±1.0 EV`) langsung di dalam viewfinder dan tersimpan sebagai grup varian di galeri.
- **Kontrol Eksposur Manual & Otomatis**: Bukaan (`ƒ`), ISO, kecepatan rana (`SS`), kompensasi `EV`, white balance (`WB`), serta zoom optik/digital (`1×`, `2×`, `3×`).
- **Flashlight Kamera Depan & Belakang**:
  - **Kamera Belakang**: Menggunakan LED hardware perangkat (`MediaTrackConstraints.torch`) untuk mode **Flash saat jepret** maupun **Senter LED menyala terus** (dengan fallback layar yang jujur jika browser tidak mengekspos API LED belakang).
  - **Kamera Depan**: Menggunakan **Flash Layar (Retina Flash)** saat menjepret dan **Lampu Layar (Ring Light)** menyala terus untuk pencahayaan selfie/video di kondisi gelap.
- **Tanpa Konten Dummy**: Viewfinder terhubung langsung ke kamera perangkat atau foto impor asli, dan galeri menyimpan hasil pemotretan nyata secara lokal di IndexedDB.
- **Google Drive Pribadi**: Unggah langsung ke folder pribadi **Kamar Film** (`drive.file` scope, token sesi di memori).

## Struktur Folder (Atomic Design)

```text
src/
├── app/                     # App Router tipis (layout, page, manifest, globals.css)
├── components/
│   ├── atoms/               # Primitif UI terkecil (Icon, IconButton, PillButton, TelemetryReadout, dll.)
│   ├── molecules/           # Komposit atom (BracketPreviewStrip, BracketControlBar, ExposureReadoutBar, dll.)
│   ├── organisms/           # Bagian lengkap & sheet (CameraTopBar, Viewfinder, CameraDeck, FilmLibraryPanel, dll.)
│   ├── templates/           # Komposisi layout halaman (StudioTemplate)
│   └── providers/           # Context state (CameraProvider, GalleryProvider, DriveProvider)
├── data/                    # Tipe domain, konfigurasi dial kamera, & katalog preset film
├── hooks/                   # Custom hooks (useCameraStream, useMediaQuery)
└── lib/                     # Engine render film Canvas 2D, eksposur, perekam video, IndexedDB, & Google Drive
```

## Menjalankan Proyek

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Untuk pengujian kamera dan flashlight di ponsel lewat jaringan lokal (HTTPS):

```bash
npm run dev:https
```

## Konfigurasi Google Drive Pribadi (Permanen)

Salin `.env.example` menjadi `.env.local` lalu isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` (OAuth 2.0 Web Application dengan Authorized Redirect URI `http://localhost:3000/api/drive/callback`), lalu klik **Hubungkan Google Drive (1× Login)** di dalam aplikasi. Server Next.js akan menyimpan `GOOGLE_REFRESH_TOKEN` otomatis di `.env.local` dan menyinkronkan setiap foto/video baru ke folder pribadi **Kamar Film**.
