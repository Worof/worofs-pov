/** Composition root: the only file that knows where the content really lives. */
import { cache } from "react";
import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";
import type { Entry } from "@/cms/fields";
import bundle from "@/content/entries.json";
import { hrefOf, type Section, type SitePage } from "@/domain/page";
import { BUILT_IN } from "@/domain/page";
import type { Hotspot } from "@/domain/hotspot";
import type { Issue, Shelf } from "@/domain/issue";
import type { Certificate, Education, Interest, Photo, Role, Settings, ToolNote } from "@/domain/profile";
import type { ContentSource, IssueReader, PageReader, ProfileReader, ProjectFinder, ProjectReader, SceneReader } from "./contracts";
import { Library } from "./library";
import { Projects } from "./projects";
import { BundledSource, SupabaseSource, WithBackup } from "./sources";

const bundled = new BundledSource(bundle as Entry[]);
const building = () => process.env.NEXT_PHASE === "phase-production-build";
const live: ContentSource = cmsReady ? new WithBackup(new SupabaseSource(SUPABASE_URL, SUPABASE_KEY), bundled, building) : bundled;

/** One read per request, however many components ask. */
const library = new Library({ published: cache(() => live.published()) });
const fallback = new Library(bundled);

export const projectRepository: ProjectReader & ProjectFinder = new Projects(library);

export const issueRepository: IssueReader = {
  all: () => library.list<Issue>("post"),
  shelves: () => library.list<Shelf>("shelf"),
  bySlug: async (slug) => (await library.list<Issue>("post")).find((i) => i.slug === slug) ?? null,
};

export const profileRepository: ProfileReader = {
  settings: async () => {
    const own = (await fallback.list<Settings>("settings"))[0]!;
    const saved = (await library.list<Settings>("settings"))[0];
    // Details saved before the newsletter box existed don't have its words yet.
    return saved ? { ...saved, newsletterTitle: saved.newsletterTitle || own.newsletterTitle, newsletterText: saved.newsletterText || own.newsletterText, newsletterLink: saved.newsletterLink ?? own.newsletterLink } : own;
  },
  roles: async () => {
    const [roles, brands] = await Promise.all([library.list<Omit<Role, "brand"> & { brand: string }>("role"), library.brands()]);
    return roles.map((r) => ({ ...r, brand: brands.get(r.brand) }));
  },
  education: () => library.list<Education>("education"),
  certificates: async () => {
    const [all, brands] = await Promise.all([library.list<Omit<Certificate, "brand"> & { brand: string }>("certificate"), library.brands()]);
    return all.map((c) => ({ ...c, brand: brands.get(c.brand) }));
  },
  interests: () => library.list<Interest>("interest"),
  tools: () => library.list<ToolNote>("tool"),
  photos: () => library.list<Photo>("photo"),
  brands: async () => [...(await library.brands()).values()].filter((b) => !b.offStrip),
};

const isBuiltIn = (slug: string) => (BUILT_IN as readonly string[]).includes(slug);

export const pageRepository: PageReader = {
  bySlug: async (slug) => {
    const here = (await library.list<SitePage>("page")).find((p) => p.slug === slug);
    return here ?? (isBuiltIn(slug) ? ((await fallback.list<SitePage>("page")).find((p) => p.slug === slug) ?? null) : null);
  },
  custom: async () => (await library.list<SitePage>("page")).filter((p) => !isBuiltIn(p.slug)),
  menu: async () => (await library.list<SitePage>("page")).filter((p) => p.inMenu).map((p) => ({ href: hrefOf(p.slug), label: p.menuLabel || p.title })),
  sections: async (page) => (await library.list<Section>("section")).filter((s) => s.page === page),
};

export const sceneRepository: SceneReader = { hotspots: () => library.list<Hotspot>("hotspot") as Promise<Hotspot[]> };
