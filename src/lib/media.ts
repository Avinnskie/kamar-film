export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function timestamp(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate(), "-", date.getHours(), date.getMinutes(), date.getSeconds()]
    .map((item) => String(item).padStart(2, "0")).join("");
}

export function encodeJPEG(canvas: HTMLCanvasElement, quality = .93) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("JPEG gagal dibuat.")), "image/jpeg", quality);
  });
}

export async function readImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function formatClock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

const cameraErrors: Record<string, string> = {
  NotAllowedError: "Izin kamera ditolak. Buka pengaturan situs untuk mengizinkannya.",
  OverconstrainedError: "Kamera tersebut tidak tersedia di perangkat ini.",
  NotFoundError: "Kamera tidak ditemukan di perangkat ini.",
  NotReadableError: "Kamera sedang dipakai aplikasi lain.",
};

export function cameraErrorMessage(error: unknown) {
  const name = (error as { name?: string })?.name || "";
  return cameraErrors[name] || "Kamera gagal dibuka. Coba lagi.";
}
