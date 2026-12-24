import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";
import type { PublicNewsletter } from "@/domain/newsletter";
import type { NewsletterReader } from "./contracts";
import { CONTENT_TAG } from "./sources";

/** Issues that were sent and may be read on the site. Read as a visitor, so a draft can't leak. The database being down is not a reason to lose the page. */
class PastIssues implements NewsletterReader {
  private async get(query: string): Promise<PublicNewsletter[]> {
    if (!cmsReady) return [];
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/newsletters?select=slug,subject,preheader,lang,format,body,sent_at&${query}`, { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout(10_000), cache: "force-cache", next: { tags: [CONTENT_TAG], revalidate: 300 } });
      return res.ok ? ((await res.json()) as PublicNewsletter[]) : [];
    } catch {
      return [];
    }
  }
  all() {
    return this.get("order=sent_at.desc");
  }
  async bySlug(slug: string) {
    return (await this.get(`slug=eq.${encodeURIComponent(slug)}`))[0] ?? null;
  }
}

export const newsletterRepository: NewsletterReader = new PastIssues();
