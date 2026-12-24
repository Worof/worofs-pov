type Point = { x: number; y: number };

const TICK = 32; // redraw about thirty times a second: the steps should show

/**
 * Closes or opens the view in square blocks around a point, like the change of level in an old platform game.
 * Resolves when it is done.
 */
export function pixelIris(canvas: HTMLCanvasElement, at: Point, direction: "close" | "open", ms: number): Promise<void> {
  const ctx = canvas.getContext("2d");
  const w = innerWidth, h = innerHeight, cell = Math.max(28, Math.round(w / 36));
  if (!ctx) return Promise.resolve();
  canvas.width = w;
  canvas.height = h;
  const cx = Math.round(at.x / cell) * cell, cy = Math.round(at.y / cell) * cell;
  const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + cell;
  const start = performance.now();
  let last = -TICK;
  return new Promise((done) => {
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      if (now - last >= TICK || t === 1) {
        last = now;
        const radius = reach * (direction === "close" ? 1 - t : t);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#101f31";
        for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) if (Math.hypot(x + cell / 2 - cx, y + cell / 2 - cy) > radius) ctx.fillRect(x, y, cell, cell);
      }
      if (t < 1) requestAnimationFrame(draw);
      else done();
    };
    requestAnimationFrame(draw);
  });
}
