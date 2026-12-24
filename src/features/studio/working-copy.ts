const KEY = "studio:";

/** Unsaved work, kept in this browser. Storage can be full or blocked, and then the studio simply works without it. */
export function keep(key: string, work: unknown) {
  try {
    localStorage.setItem(KEY + key, JSON.stringify(work));
  } catch {}
}
export function forget(key: string) {
  try {
    localStorage.removeItem(KEY + key);
  } catch {}
}
export function recall<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(KEY + key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
