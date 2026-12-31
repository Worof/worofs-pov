/** Composition root: the only file that knows where the content really lives. */
import { cache } from "react";
import { SUPABASE_KEY, SUPABASE_URL, cmsReady } from "@/cms/env";
import type { Entry } from "@/cms/fields";
import bundle from "@/content/entries.json";
import { site } from "@/content/site";
import type { Chapter, Exhibit, Stop } from "@/domain/exhibit";
import type { FooterBar, HeaderBar, Hero, Look } from "@/domain/frame";
import type { AssistantSettings } from "@/domain/assistant";
import { BUILT_IN, type NavItem, type Section, type SitePage } from "@/domain/page";
import type { Hotspot } from "@/domain/hotspot";
import type { Issue, Shelf } from "@/domain/issue";
import type { Certificate, Education, Interest, Photo, Role, Settings, ToolNote } from "@/domain/profile";
import type { Service } from "@/domain/service";
import arabic from "@/i18n/arabic.json";
import { plain, type Lang } from "@/i18n/lang";
import type { Rewrites } from "@/i18n/text";
import { words } from "@/i18n/words";
import type { ContentSource, FrameReader, IssueReader, PageReader, ProfileReader, ProjectFinder, ProjectReader, SceneReader, ServiceReader } from "./contracts";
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
  frame: FrameReader;
}

const isBuiltIn = (slug: string) => (BUILT_IN as readonly string[]).includes(slug);

function open(lang: Lang): Content {
  const library = new Library(source, lang, arabic);
  const fallback = new Library(bundled, lang, arabic);
  const projects = new Projects(library);
  /** The one entry of a type, or the one that ships with the site until she has saved her own. */
  const only = async <T extends object>(type: string) => (await library.list<T>(type))[0] ?? (await fallback.list<T>(type))[0]!;
  /** All of a type, or those that ship with the site until she has some of her own. */
  const many = async <T extends object>(type: string) => { const own = await library.list<T>(type); return own.length ? own : fallback.list<T>(type); };
  const rewrites = async () => (await only<{ texts: Record<Lang, Rewrites> }>("words")).texts[lang];
  /** Links that lead somewhere: /newsletter becomes the sign-up form, and a page that isn’t published any more drops out. */
  const working = async (links: readonly NavItem[]) => {
    const [settings, pages] = await Promise.all([content(lang).profile.settings(), library.list<SitePage>("page")]);
    return links.flatMap((l) => {
      const path = plain(l.href);
      if (path === "/newsletter") return settings.newsletterLink ? [{ ...l, href: settings.newsletterLink }] : [];
      const slug = /^\/([^/?#]+)$/.exec(path)?.[1];
      return !slug || isBuiltIn(slug) || pages.some((p) => p.slug === decodeURIComponent(slug)) ? [l] : [];
    });
  };
  const header = async () => { const h = await only<HeaderBar>("header"); return { ...h, menu: await working(h.menu) }; };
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
        return saved ? { ...saved, siteName: saved.siteName || site.name, steps: saved.steps.length ? saved.steps : own.steps, newsletterTitle: saved.newsletterTitle || own.newsletterTitle, newsletterText: saved.newsletterText || own.newsletterText, newsletterLink: saved.newsletterLink ?? own.newsletterLink } : { ...own, siteName: own.siteName || site.name };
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
      exhibits: () => many<Exhibit>("exhibit"),
      stops: () => many<Stop>("stop"),
      chapters: () => many<Chapter>("chapter"),
      photos: () => library.list<Photo>("photo"),
      brands: async () => [...(await library.brands()).values()].filter((b) => !b.offStrip),
    },
    pages: {
      bySlug: async (slug) => {
        const here = (await library.list<SitePage>("page")).find((p) => p.slug === slug);
        return here ?? (isBuiltIn(slug) ? ((await fallback.list<SitePage>("page")).find((p) => p.slug === slug) ?? null) : null);
      },
      custom: async () => (await library.list<SitePage>("page")).filter((p) => !isBuiltIn(p.slug)),
      sections: async (page) => (await library.list<Section>("section")).filter((s) => s.page === page),
    },
    frame: {
      header,
      footer: async () => {
        const [f, { menu }] = await Promise.all([only<FooterBar>("footer"), header()]);
        return { ...f, columns: await Promise.all(f.columns.map(async (c) => ({ ...c, links: [...(await working(c.links)), ...(c.menu ? menu : [])] }))) };
      },
      hero: () => only<Hero>("hero"),
      look: () => only<Look>("look"),
      assistant: () => only<AssistantSettings>("assistant"),
      rewrites,
      words: async () => words(lang, await rewrites()),
    },
    scene: { hotspots: () => library.list<Hotspot>("hotspot") as Promise<Hotspot[]> },
    services: {
      all: async () => {
        const [services, all] = await Promise.all([library.list<Omit<Service, "proof"> & { proof: string[] }>("service"), projects.all()]);
        return services.map((s) => ({ ...s, how: s.how ?? [], proof: s.proof.flatMap((slug) => all.filter((p) => p.slug === slug).map(({ title }) => ({ slug, title }))) }));
      },
    },
  };
}

const languages: Record<Lang, Content> = { en: open("en"), ar: open("ar") };

/** Everything the site says, in one language. */
export const content = (lang: Lang): Content => languages[lang];
