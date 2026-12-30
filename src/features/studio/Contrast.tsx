import styles from "./studio.module.css";

/** The colours in globals.css, for swatches and contrast. */
export const ORIGINAL: Record<string, string> = { page: "#f3f0e9", text: "#101f31", soft: "#4b5866", coral: "#ff765e", accent: "#b63a24", raise: "#fffdf8", pageNight: "#101f31", textNight: "#f3f0e9", softNight: "#b4bdc6", coralNight: "#ff765e", accentNight: "#ff8d78", raiseNight: "#1a2d43" };
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number]; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m) as [number, number]; return (x + 0.05) / (y + 0.05); };

/** Says so when chosen colours would make words hard to read. */
export function Contrast({ data }: { data: Record<string, unknown> }) {
  const of = (name: string) => (typeof data[name] === "string" && data[name] ? (data[name] as string) : ORIGINAL[name]!);
  const weak = ["", "Night"].flatMap((when) => ([["text", "page", "the text on the background"], ["soft", "page", "the small text on the background"], ["accent", "page", "the coloured words on the background"], ["text", "raise", "the text on cards"]] as const)
    .filter(([a, b]) => contrast(of(a + when), of(b + when)) < 4.5).map(([, , what]) => `${when ? "At night" : "By day"}, ${what} is hard to read.`));
  return weak.length ? <ul className={styles.notice}>{weak.map((w) => <li key={w}>{w}</li>)}</ul> : null;
}
