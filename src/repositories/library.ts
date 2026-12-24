import { clean } from "@/cms/clean";
import type { Entry } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import type { Brand } from "@/domain/media";
import type { ContentSource } from "./contracts";

/** Reads entries of one type, in order, as complete and safe objects. */
export class Library {
  constructor(private readonly source: ContentSource) {}

  async list<T extends object>(type: string): Promise<(T & { slug: string })[]> {
    const { fields } = typeOf(type);
    const mine = (await this.source.published()).filter((e: Entry) => e.type === type);
    return [...mine].sort((a, b) => a.position - b.position).map((e) => ({ ...(clean(fields, e.data) as T), slug: e.slug }));
  }

  async brands(): Promise<Map<string, Brand>> {
    return new Map((await this.list<Brand>("brand")).map((b) => [b.slug, b]));
  }
}
