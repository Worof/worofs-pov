import type { Entry } from "@/cms/fields";
import type { ContentSource } from "./contracts";

export const CONTENT_TAG = "content";

/** The copy of the content that ships with the site. */
export class BundledSource implements ContentSource {
  constructor(private readonly entries: readonly Entry[]) {}

  async published() {
    return this.entries.filter((e) => e.status === "published");
  }
}

/** Published rows from Supabase, read as an anonymous visitor so drafts can never leak into a page. */
export class SupabaseSource implements ContentSource {
  constructor(private readonly url: string, private readonly key: string, private readonly get: typeof fetch = fetch) {}

  async published() {
    const res = await this.get(`${this.url}/rest/v1/entries?select=type,slug,position,status,data&status=eq.published&order=position.asc,slug.asc`, {
      // Next keeps answers between builds. Naming the release here makes each new version of the site read fresh content.
      headers: { apikey: this.key, "x-release": process.env.VERCEL_GIT_COMMIT_SHA ?? "local" },
      signal: AbortSignal.timeout(10_000),
      cache: "force-cache",
      next: { tags: [CONTENT_TAG], revalidate: 300 },
    });
    if (!res.ok) throw new Error(`Content request failed with ${res.status}`);
    return (await res.json()) as Entry[];
  }
}

/**
 * Uses the backup while the database is still empty. If the database can't be reached, the backup is used only when
 * `onError` allows it (during a build). On a running site the error is passed on, so visitors keep the last good page
 * instead of jumping back to old content.
 */
export class WithBackup implements ContentSource {
  constructor(private readonly main: ContentSource, private readonly backup: ContentSource, private readonly onError: () => boolean) {}

  async published() {
    try {
      const entries = await this.main.published();
      return entries.length ? entries : this.backup.published();
    } catch (error) {
      if (this.onError()) return this.backup.published();
      throw error;
    }
  }
}
