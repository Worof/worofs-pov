import { site } from "@/content/site";
import { ShutterProvider } from "@/features/transition/shutter";
import type { Lang } from "@/i18n/lang";
import { words } from "@/i18n/words";
import { content } from "@/repositories";
import { Effects } from "@/features/effects/Effects";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** The header, footer and page transition around every public page. */
export async function SiteFrame({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = words(lang);
  const { profile, pages: reader } = content(lang);
  const [s, pages] = await Promise.all([profile.settings(), reader.menu()]);
  const menu = s.newsletterLink ? [...pages, { href: s.newsletterLink, label: t.newsletter }] : pages;
  const person = { "@context": "https://schema.org", "@type": "Person", name: s.name, url: site.url, jobTitle: s.jobTitle, sameAs: [s.linkedin, s.github, s.instagram, s.blog].filter(Boolean) };
  return (
    <>
      {/* "<" is escaped so no text from the studio can close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <a className="skip" href="#main">{t.skip}</a>
      <ShutterProvider header={<Header github={s.github} menu={menu} />}>
        <main id="main">{children}</main>
        <Footer settings={s} menu={menu} />
      </ShutterProvider>
      <Effects />
    </>
  );
}
