import { clean } from "@/cms/clean";
import type { Entry } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import type { Brand } from "@/domain/media";
import type { Lang } from "@/i18n/lang";
import { translate, type Dictionary } from "@/i18n/translate";
import type { ContentSource } from "./contracts";

/** Reads entries of one type, in order, as complete and safe objects, in the language of the page. */
export class Library {
  constructor(private readonly source: ContentSource, private readonly lang: Lang = "en", private readonly dictionary: Dictionary = {}) {}

  async list<T extends object>(type: string): Promise<(T & { slug: string })[]> {
    const { fields, oneLanguage } = typeOf(type);
    const mine = (await this.source.published()).filter((e: Entry) => e.type === type);
    return [...mine].sort((a, b) => a.position - b.position).map((e) => {
      const data = clean(fields, e.data);
      return { ...((this.lang === "ar" && !oneLanguage ? translate(fields, data, (e.data as { ar?: unknown } | null)?.ar, this.dictionary, this.lang) : data) as T), slug: e.slug };
    });
  }

  async brands(): Promise<Map<string, Brand>> {
    return new Map((await this.list<Brand>("brand")).map((b) => [b.slug, b]));
  }
}
