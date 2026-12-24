export type Lang = "ar" | "en";

/** What an issue says. `body` is Markdown, or a complete HTML email when `format` is "html". */
export interface NewsletterDraft {
  slug: string;
  subject: string;
  /** The line an inbox shows next to the subject. */
  preheader: string;
  lang: Lang;
  format: "text" | "html";
  body: string;
  /** Whether it can also be read on the site after it is sent. */
  on_site: boolean;
}

export interface Newsletter extends NewsletterDraft {
  id: string;
  status: "draft" | "sending" | "sent";
  links: readonly string[];
  web_views: number;
  sent_at: string | null;
  updated_at: string;
}

export interface NewsletterResults {
  newsletter_id: string;
  people: number;
  sent: number;
  waiting: number;
  failed: number;
  opened: number;
  clicked: number;
  unsubscribed: number;
}

/** One person an issue went to, and what they did with it. */
export interface Delivery {
  id: string;
  email: string;
  status: "queued" | "sending" | "sent" | "failed";
  error: string;
  opened_at: string | null;
  opens: number;
  clicked: readonly number[];
  unsubscribed_at: string | null;
}

/** An issue as any visitor may read it. */
export type PublicNewsletter = Pick<Newsletter, "slug" | "subject" | "preheader" | "lang" | "format" | "body"> & { sent_at: string };

/** Whole percent, or a dash while there is nothing to divide by. */
export const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
