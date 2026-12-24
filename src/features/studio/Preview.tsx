"use client";
import { Intro } from "@/components/ui/Intro";
import { clean } from "@/cms/clean";
import type { EntryType } from "@/cms/fields";
import { typeOf } from "@/cms/schema";
import type { Issue } from "@/domain/issue";
import type { Brand } from "@/domain/media";
import type { Section, SitePage } from "@/domain/page";
import type { Settings } from "@/domain/profile";
import type { Category, Project } from "@/domain/project";
import { IssueView } from "@/features/pov/IssueView";
import { CaseView } from "@/features/projects/CaseView";
import { SectionView } from "@/features/sections/SectionView";
import type { Row } from "./store";

type View = (data: Record<string, unknown>, rows: readonly Row[], slug: string) => React.ReactNode;
const all = <T,>(rows: readonly Row[], type: string) => rows.filter((r) => r.type === type).map((r) => ({ ...clean(typeOf(type).fields, r.data), slug: r.slug }) as T);

/** Types that have a page or block of their own. The components are the ones the public site uses. */
const VIEWS: Record<string, View> = {
  project: (d, rows) => <CaseView categories={all<Category>(rows, "category")} project={{ ...(d as unknown as Project), brands: all<Brand>(rows, "brand").filter((b) => (d.brands as string[]).includes(b.slug)) }} />,
  post: (d, rows) => <IssueView issue={d as unknown as Issue} linkedin={all<Settings>(rows, "settings")[0]?.linkedin ?? ""} newsletter={all<Settings>(rows, "settings")[0]?.newsletterLink ?? ""} />,
  page: (d, rows, slug) => <><Intro page={d as unknown as SitePage} />{all<Section>(rows, "section").filter((s) => s.page === slug).map((s) => <SectionView key={s.slug} section={s} />)}</>,
  section: (d) => <SectionView section={d as unknown as Section} />,
};

export const canPreview = (type: EntryType) => type.id in VIEWS;

export function Preview({ type, slug, data, rows }: { type: EntryType; slug: string; data: unknown; rows: readonly Row[] }) {
  return <div onClickCapture={(e) => (e.target as Element).closest("a") && e.preventDefault()} onSubmitCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}>{VIEWS[type.id]?.({ ...clean(type.fields, data), slug }, rows, slug)}</div>;
}
