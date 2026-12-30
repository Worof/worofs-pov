import { site } from "@/content/site";
import { ShutterProvider } from "@/features/transition/shutter";
import { LangProvider } from "@/i18n/context";
import type { Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { Assistant } from "@/features/assistant/Assistant";
import { canThink } from "@/server/assistant/model";
import { WriteDialog } from "@/features/contact/Write";
import { Effects } from "@/features/effects/Effects";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { styleOf } from "./look";

/** The header, footer and page transition around every public page. */
export async function SiteFrame({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const { profile, frame } = content(lang);
  const [s, header, footer, look, rewrites, t, me] = await Promise.all([profile.settings(), frame.header(), frame.footer(), frame.look(), frame.rewrites(), frame.words(), frame.assistant()]);
  const style = styleOf(look);
  const person = { "@context": "https://schema.org", "@type": "Person", name: s.name, url: site.url, jobTitle: s.jobTitle, sameAs: [s.linkedin, s.github, s.instagram, s.blog].filter(Boolean) };
  return (
    <LangProvider lang={lang} rewrites={rewrites}>
      {style && <style>{style}</style>}
      {/* "<" is escaped so no text from the studio can close the script tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }} />
      <a className="skip" href="#main">{t.skip}</a>
      <ShutterProvider header={<Header bar={header} />}>
        <main id="main">{children}</main>
        <Footer bar={footer} />
        {!me.hidden && <Assistant me={{ name: me.name, button: me.button, greeting: me.greeting, questions: me.questions }} email={s.email} booking={s.booking} thinks={canThink()} />}
      </ShutterProvider>
      <WriteDialog email={s.email} />
      <Effects />
    </LangProvider>
  );
}
