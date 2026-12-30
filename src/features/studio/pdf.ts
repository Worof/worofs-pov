import { StudioError } from "./store";

const WIDTH = 1080;

/** Turns every page of a PDF into a picture, in order, with the words on it as its description. */
export async function pagesOf(pdf: File): Promise<{ file: File; alt: string }[]> {
  const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist");
  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = getDocument({ data: new Uint8Array(await pdf.arrayBuffer()) });
  try {
    const doc = await task.promise;
    if (doc.numPages > 40) throw new StudioError("That PDF has more than 40 pages. Upload a shorter one.");
    const pages: { file: File; alt: string }[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
      const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      await page.render({ canvas, viewport }).promise;
      const words = (await page.getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join(" ").replace(/\s+/g, " ").trim();
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
      if (!blob) throw new StudioError(`Page ${n} couldn’t be read.`);
      pages.push({ file: new File([blob], `slide-${n}.png`, { type: "image/png" }), alt: words.slice(0, 400) });
    }
    return pages;
  } catch (e) {
    if (e instanceof StudioError) throw e;
    throw new StudioError("This PDF couldn’t be opened. Check that it has no password, or upload its pages as images.");
  } finally {
    void task.destroy();
  }
}
