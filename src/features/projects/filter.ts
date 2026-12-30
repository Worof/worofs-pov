import type { Category } from "@/domain/project";

export const parseFilter = (value: string | null | undefined, categories: readonly Category[]): string =>
  categories.some((c) => c.slug === value) ? value! : "all";

/** Where a category lives: a filter on the Work page, or a part of the Creative page. */
export const categoryHref = (c: Category) => (c.place === "creative" ? `/creative#${c.slug}` : `/work?show=${c.slug}`);
