# Disca Film

Web app kamera analog berbasis **Next.js (App Router + TypeScript + Tailwind CSS)** dengan arsitektur **Atomic Design**: 46 film foto, 17 film video, 17 filter warna, efek analog, bracketing eksposur, kontrol manual, flash depan dan belakang, galeri lokal IndexedDB, serta sinkronisasi Google Drive pribadi.

## Fitur Utama

- **Mesin film GPU (WebGL2)**: satu pipeline shader untuk pratinjau, foto, dan video, jadi hasil akhir sama dengan yang terlihat. Pratinjau hanya digambar saat sensor mengirim frame baru, langsung ke layar tanpa salinan perantara, dan resolusinya turun otomatis bila perangkat kewalahan. Browser tanpa WebGL2 memakai cadangan Canvas 2D.
- **Rana tanpa menunggu**: frame dibekukan saat jari menyentuh tombol, lalu dicetak di latar belakang (maksimal 6 antrean).
- **46 film foto dan 17 film video**: 35 mm, 120, instan, digital, Super 8, VHS, Hi8, Night Shot, film bisu, dan lainnya. Preset baru ditandai `isNew` di `src/data/presets.ts`.
- **17 filter warna** (`src/data/filters.ts`) yang ditumpuk di atas film apa pun, lengkap dengan kekuatannya.
- **Efek**: halasi, glow, grain, light leak (5 bentuk), debu dan goresan, fade, vignet, tajam, fringe, tint.
- **Lensa dan flash warna**: fisheye, fisheye bulat, prisma, kaleidoskop, starburst, anamorfik, black mist, tilt-shift, ND, dan 7 gel flash.
- **Bingkai dan rasio**: 9 bingkai serta rasio 4:3, 3:2, 1:1, 16:9.
- **Viewfinder**: ketuk untuk fokus dan metering, geser vertikal untuk EV, cubit untuk zoom. Ketuk tab yang sedang terbuka untuk melipat panel.
- **Kamera penuh di desktop**: panel film dan efek bisa disembunyikan; kontrol pindah ke jalur tipis di kanan sehingga viewfinder memakai seluruh tinggi jendela.
- **Bracketing eksposur**: 3, 5, atau 7 varian EV dengan pratinjau langsung.
- **Flash depan dan belakang**: LED perangkat bila browser membukanya, selain itu flash layar.
- **Google Drive pribadi**: unggah ke folder **Disca Film** (`drive.file` scope).

Pintasan desktop: `Spasi` jepret, `←` `→` ganti film, `V` foto/video, `F` flash, `B` bracketing, `G` garis bantu, `C` banding dengan asli, `P` sembunyikan panel.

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
├── data/                    # Nama merek (brand.ts), tipe domain, konfigurasi dial & efek, katalog film, filter warna
├── hooks/                   # useCameraStream (sensor), useFilmPreview (loop viewfinder), useMediaQuery
└── lib/
    ├── film.ts              # API render: GPU bila ada, cadangan Canvas 2D
    ├── film-gl.ts           # Mesin WebGL2 (tekstur, buffer, urutan pass)
    ├── film-shaders.ts      # GLSL: geometri lensa, highlight, kimia film
    ├── film-params.ts       # Preset + pengaturan → angka untuk shader
    ├── film-layout.ts       # Rasio, bingkai, sel frame, pemetaan sumber
    ├── film-decor.ts        # Lapisan bingkai, cap tanggal, dan debu
    └── …                    # eksposur, perekam video, IndexedDB, Google Drive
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

## Google Drive pemilik

Situsnya publik, tetapi Drive hanya untuk pemilik. Pengunjung tidak melihat fitur Drive; pemilik membukanya lewat **Menu → Akses pemilik** dengan kode rahasia.

| Variabel | Lokal (`.env.local`) | Produksi (Vercel) |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | wajib | wajib |
| `DRIVE_PASSCODE` (minimal 10 karakter) | opsional; tanpa kode, Drive terbuka saat `npm run dev` | wajib; tanpa kode, Drive mati |
| `GOOGLE_REFRESH_TOKEN` | diisi otomatis setelah login | opsional |

Alamat redirect yang harus terdaftar di OAuth client Google (Google Auth Platform → Clients):

```text
https://disca-film.vercel.app/api/drive/callback
http://localhost:3000/api/drive/callback
```

Kalau domain berganti, cukup daftarkan alamat barunya; kode mengikuti domain yang sedang dibuka. Disk di Vercel tidak bisa ditulisi, jadi login yang dibuat di sana disimpan terenkripsi di cookie browser pemilik dan berlaku per perangkat.
