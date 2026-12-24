import { StudioError } from "./store";

const LARGEST = 50 * 1024 * 1024;

/** Checks a video and takes a still from it, to show before someone presses play. */
export async function prepareVideo(file: File): Promise<{ poster: Blob | null; width: number; height: number }> {
  if (file.size > LARGEST) throw new StudioError("This video is larger than 50 MB. Export a smaller one, for example at 720p, and try again.");
  const url = URL.createObjectURL(file);
  const video = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto", src: url });
  const until = (event: string) => new Promise<void>((done, fail) => {
    const late = setTimeout(() => fail(new Error("late")), 15_000);
    video.addEventListener(event, () => { clearTimeout(late); done(); }, { once: true });
    video.addEventListener("error", () => { clearTimeout(late); fail(new Error("unreadable")); }, { once: true });
  });
  try {
    await until("loadeddata").catch(() => { throw new StudioError("This browser can’t play that video. Export it as MP4 (H.264) and try again."); });
    const width = video.videoWidth, height = video.videoHeight, scale = Math.min(1, 900 / Math.max(width, height));
    let poster: Blob | null = null;
    try {
      const there = until("seeked");
      video.currentTime = Math.min(2, video.duration / 3 || 0);
      await there;
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(width * scale), height: Math.round(height * scale) });
      canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
      poster = await new Promise((done) => canvas.toBlob(done, "image/webp", 0.85));
    } catch {} // the video still works without a still
    return { poster, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
