interface RecorderOptions {
  audio?: MediaStream | null;
  limitMs: number;
  onDone: (blob: Blob | null) => void;
  onError: () => void;
}

export interface CanvasRecorder {
  finish: () => void;
}

const mediaTypes = ["video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

export function canRecord(canvas: HTMLCanvasElement) {
  return typeof canvas.captureStream === "function" && typeof window.MediaRecorder !== "undefined";
}

/** Records a canvas (plus optional microphone) with MediaRecorder. */
export function recordCanvas(canvas: HTMLCanvasElement, { audio, limitMs, onDone, onError }: RecorderOptions): CanvasRecorder {
  if (!canRecord(canvas)) {
    audio?.getTracks().forEach((track) => track.stop());
    throw new Error("Perekaman tidak didukung browser ini.");
  }
  const feed = canvas.captureStream(30);
  audio?.getAudioTracks().forEach((track) => feed.addTrack(track));
  const mimeType = mediaTypes.find((type) => MediaRecorder.isTypeSupported(type));
  const chunks: Blob[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cleanup = () => {
    clearTimeout(timer);
    feed.getTracks().forEach((track) => track.stop());
    audio?.getTracks().forEach((track) => track.stop());
  };
  let recorder: MediaRecorder;
  try {
    recorder = mimeType ? new MediaRecorder(feed, { mimeType, videoBitsPerSecond: 4_000_000 }) : new MediaRecorder(feed);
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
  recorder.start(500);
  timer = setTimeout(finish, limitMs);
  return { finish };
}
