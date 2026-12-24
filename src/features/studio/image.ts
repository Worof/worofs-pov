import { StudioError } from "./store";

const LONGEST = 2000;

/** Phone photos are huge. This scales them down in the browser and keeps transparency, so logos stay clean. */
export async function prepareImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new StudioError("This browser can’t open that image. Save it as a JPG or PNG and try again.");
    });
    const w = img.naturalWidth || 1000, h = img.naturalHeight || 1000;
    if (file.type === "image/gif") return { blob: file, width: w, height: h }; // drawing it would stop the animation
    const scale = file.type === "image/svg+xml" ? 1000 / Math.max(w, h) : Math.min(1, LONGEST / Math.max(w, h));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) });
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.88));
    if (!blob) throw new StudioError("That image is too large for this browser. Make it smaller and try again.");
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const imageName = (type: string) => `${new Date().getFullYear()}/${crypto.randomUUID()}.${type === "video/quicktime" ? "mov" : type.split("/")[1]}`;
