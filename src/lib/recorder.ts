interface RecorderOptions {
  audio?: MediaStream | null;
  limitMs: number;
  onDone: (blob: Blob | null) => void;
  onError: () => void;
}

export interface CanvasRecorder {
  finish: () => void;
}

/** H.264 first: it is what galleries and chat apps play everywhere. */
const mediaTypes = (sound: boolean) => [
  ...["avc1.640028", "avc1.42E01F"].map((codec) => `video/mp4;codecs=${codec}${sound ? ",mp4a.40.2" : ""}`),
  ...["vp9", "vp8"].map((codec) => `video/webm;codecs=${codec}${sound ? ",opus" : ""}`),
  "video/mp4", "video/webm",
];

export function canRecord(canvas: HTMLCanvasElement) {
  return typeof canvas.captureStream === "function" && typeof window.MediaRecorder !== "undefined";
}

/** Records a canvas (plus optional microphone) with MediaRecorder. */
export function recordCanvas(canvas: HTMLCanvasElement, { audio, limitMs, onDone, onError }: RecorderOptions): CanvasRecorder {
  if (!canRecord(canvas)) {
    audio?.getTracks().forEach((track) => track.stop());
    throw new Error("Perekaman tidak didukung browser ini.");
  }
  // Without a fixed rate the stream follows every frame that is actually drawn.
  const feed = canvas.captureStream();
  audio?.getAudioTracks().forEach((track) => feed.addTrack(track));
  const mimeType = mediaTypes(Boolean(audio?.getAudioTracks().length)).find((type) => MediaRecorder.isTypeSupported(type));
  const chunks: Blob[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cleanup = () => {
    clearTimeout(timer);
    feed.getTracks().forEach((track) => track.stop());
    audio?.getTracks().forEach((track) => track.stop());
  };
  // Grain is hard to compress; scale the bitrate with the picture so it survives.
  const videoBitsPerSecond = Math.round(Math.max(4_000_000, Math.min(14_000_000, canvas.width * canvas.height * 9)));
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(feed, { ...(mimeType && { mimeType }), videoBitsPerSecond, audioBitsPerSecond: 128_000 });
  } catch (error) {
    cleanup();
    throw error;
  }
  recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
  recorder.onstop = () => {
    cleanup();
    const type = chunks[0]?.type || recorder.mimeType;
    onDone(chunks.length && type ? new Blob(chunks, { type: type.split(";")[0] }) : null);
  };
  recorder.onerror = () => {
    recorder.onstop = null;
    cleanup();
    onError();
  };
  const finish = () => {
    clearTimeout(timer);
    if (recorder.state !== "inactive") recorder.stop();
  };
  recorder.start(1000);
  timer = setTimeout(finish, limitMs);
  return { finish };
}
