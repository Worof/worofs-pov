import type { Look } from "@/domain/frame";

const PIXEL_OFF = "--ui: var(--font-readex), sans-serif; --display: var(--font-readex), sans-serif; --font-title: var(--font-readex);";
const VARS = { page: ["--page"], text: ["--text", "--line"], soft: ["--soft"], coral: ["--coral"], accent: ["--accent-text"], raise: ["--raise"] } as const;

/** The colours and letters she chose, as CSS. Values are already checked to be plain hex colours. */
export function styleOf(look: Look): string {
  const shades = (night: boolean) => Object.entries(VARS).flatMap(([name, vars]) => {
    const value = look[(night ? `${name}Night` : name) as keyof Look];
    return value ? vars.map((v) => `${v}: ${value};`) : [];
  }).join(" ");
  const [day, night] = [shades(false), shades(true)];
  return [look.headings === "plain" && `:root:root { ${PIXEL_OFF} } :root h1, :root h2, :root h3 { font-weight: 700; }`, day && `:root:root:not([data-light="night"]) { ${day} }`, night && `:root:root[data-light="night"] { ${night} }`].filter(Boolean).join("\n");
}
