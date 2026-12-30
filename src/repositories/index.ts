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
import type { Service } from "@/domain/service";
import arabic from "@/i18n/arabic.json";
import { localize, type Lang } from "@/i18n/lang";
import type { ContentSource, IssueReader, PageReader, ProfileReader, ProjectFinder, ProjectReader, SceneReader, ServiceReader } from "./contracts";
import { Library } from "./library";
import { Projects } from "./projects";
import { BundledSource, SupabaseSource, WithBackup } from "./sources";

const bundled = new BundledSource(bundle as Entry[]);
const building = () => process.env.NEXT_PHASE === "phase-production-build";
const live: ContentSource = cmsReady ? new WithBackup(new SupabaseSource(SUPABASE_URL, SUPABASE_KEY), bundled, building) : bundled;

/** One read per request, however many components ask. */
const source: ContentSource = { published: cache(() => live.published()) };

export interface Content {
  projects: ProjectReader & ProjectFinder;
  issues: IssueReader;
  profile: ProfileReader;
  pages: PageReader;
  scene: SceneReader;
  services: ServiceReader;
}

const isBuiltIn = (slug: string) => (BUILT_IN as readonly string[]).includes(slug);

function open(lang: Lang): Content {
  const library = new Library(source, lang, arabic);
  const fallback = new Library(bundled, lang, arabic);
  const projects = new Projects(library);
  return {
    projects,
    issues: {
      all: () => library.list<Issue>("post"),
      shelves: () => library.list<Shelf>("shelf"),
      bySlug: async (slug) => (await library.list<Issue>("post")).find((i) => i.slug === slug) ?? null,
    },
    profile: {
      settings: async () => {
        const own = (await fallback.list<Settings>("settings"))[0]!;
        const saved = (await library.list<Settings>("settings"))[0];
        // Details saved before a part of the site existed don't have its words yet.
        return saved ? { ...saved, steps: saved.steps.length ? saved.steps : own.steps, newsletterTitle: saved.newsletterTitle || own.newsletterTitle, newsletterText: saved.newsletterText || own.newsletterText, newsletterLink: saved.newsletterLink ?? own.newsletterLink } : own;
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
    },
    pages: {
      bySlug: async (slug) => {
        const here = (await library.list<SitePage>("page")).find((p) => p.slug === slug);
        return here ?? (isBuiltIn(slug) ? ((await fallback.list<SitePage>("page")).find((p) => p.slug === slug) ?? null) : null);
      },
      custom: async () => (await library.list<SitePage>("page")).filter((p) => !isBuiltIn(p.slug)),
      menu: async () => (await library.list<SitePage>("page")).filter((p) => p.inMenu).map((p) => ({ href: localize(lang, hrefOf(p.slug)), label: p.menuLabel || p.title })),
      sections: async (page) => (await library.list<Section>("section")).filter((s) => s.page === page),
    },
    scene: { hotspots: () => library.list<Hotspot>("hotspot") as Promise<Hotspot[]> },
    services: {
      all: async () => {
        const [services, all] = await Promise.all([library.list<Omit<Service, "proof"> & { proof: string[] }>("service"), projects.all()]);
        return services.map((s) => ({ ...s, proof: s.proof.flatMap((slug) => all.filter((p) => p.slug === slug).map(({ title }) => ({ slug, title }))) }));
      },
    },
  };
}

const languages: Record<Lang, Content> = { en: open("en"), ar: open("ar") };

/** Everything the site says, in one language. */
export const content = (lang: Lang): Content => languages[lang];
