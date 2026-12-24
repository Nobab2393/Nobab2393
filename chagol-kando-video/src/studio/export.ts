import { sceneAtTime, type Scene } from "../data/project";
import { renderScene } from "./renderer";

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadCanvas(canvas: HTMLCanvasElement | null, name: string) {
  canvas?.toBlob((blob) => {
    if (blob) downloadBlob(blob, name);
  }, "image/png");
}

export const canRecord = () =>
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function";

interface VideoExportOptions {
  scenes: Scene[];
  selectedScene: number;
  wholeFilm: boolean;
  background: HTMLImageElement | null;
  subtitles: boolean;
  audioUrl?: string;
  signal: AbortSignal;
  onProgress: (progress: number) => void;
}

export async function exportVideo(
  options: VideoExportOptions,
): Promise<{ blob: Blob; extension: string }> {
  if (!canRecord())
    throw new Error(
      "Video recording is not supported in this browser. Download a still or project file instead.",
    );
  await document.fonts.ready;
  if (options.signal.aborted)
    throw new DOMException("Export cancelled.", "AbortError");
  const {
    scenes,
    selectedScene,
    wholeFilm,
    background,
    subtitles,
    signal,
    onProgress,
  } = options;
  const first = wholeFilm ? 0 : scenes[selectedScene].start;
  const end = wholeFilm
    ? scenes[scenes.length - 1].end
    : scenes[selectedScene].end;
  const duration = end - first;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Canvas could not be created.");
  const stream = canvas.captureStream(60);
  let audio: HTMLAudioElement | undefined;
  let audioContext: AudioContext | undefined;
  if (options.audioUrl) {
    audio = new Audio(options.audioUrl);
    audioContext = new AudioContext();
    await audioContext.resume();
    const source = audioContext.createMediaElementSource(audio);
    const destination = audioContext.createMediaStreamDestination();
    source.connect(destination);
    destination.stream
      .getAudioTracks()
      .forEach((track) => stream.addTrack(track));
    audio.currentTime = first;
  }
  const types = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ];
  const mimeType = types.find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType)
    throw new Error(
      "No compatible video encoder was found. Please try a current version of Chrome, Firefox, or Safari.",
    );
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6_000_000,
  });
  const chunks: BlobPart[] = [];
  const firstIndex = wholeFilm ? 0 : selectedScene;
  renderScene(c, scenes[firstIndex], firstIndex, first, {
    background,
    subtitles,
  });

  return new Promise((resolve, reject) => {
    let frame = 0;
    let lastRendered = -1;
    let started = 0;
    let cancelled = false;
    const cleanup = () => {
      cancelAnimationFrame(frame);
      stream.getTracks().forEach((track) => track.stop());
      audio?.pause();
      void audioContext?.close();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      cancelled = true;
      if (recorder.state !== "inactive") recorder.stop();
      else {
        cleanup();
        reject(new DOMException("Export cancelled.", "AbortError"));
      }
    };
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onstop = () => {
      cleanup();
      if (cancelled)
        reject(new DOMException("Export cancelled.", "AbortError"));
      else
        resolve({
          blob: new Blob(chunks, { type: recorder.mimeType }),
          extension: recorder.mimeType.includes("mp4") ? "mp4" : "webm",
        });
    };
    recorder.onerror = () => {
      cleanup();
      reject(
        new Error(
          "The browser encoder stopped unexpectedly. Try exporting only the current scene.",
        ),
      );
    };
    const tick = (now: number) => {
      if (!started) started = now;
      const elapsed = Math.min((now - started) / 1000, duration);
      const currentFrame = Math.floor(elapsed * 60);
      if (currentFrame !== lastRendered) {
        const time = Math.min(first + elapsed, end - 0.001);
        const index = Math.max(0, sceneAtTime(scenes, time));
        renderScene(c, scenes[index], index, time, { background, subtitles });
        lastRendered = currentFrame;
        onProgress(elapsed / duration);
      }
      if (elapsed >= duration) {
        onProgress(1);
        recorder.stop();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    recorder.start(250);
    void audio?.play().catch(() => undefined);
    frame = requestAnimationFrame(tick);
  });
}
