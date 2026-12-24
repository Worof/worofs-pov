import { Intro } from "@/components/ui/Intro";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { withoutNames } from "@/features/newsletter/email";
import { Subscribe } from "@/features/newsletter/Subscribe";
import styles from "@/features/newsletter/past.module.css";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { profileRepository } from "@/repositories";
import { newsletterRepository } from "@/repositories/newsletters";
import { builtInPage, metadataFor } from "@/repositories/page";

export const generateMetadata = () => metadataFor("newsletter");

export default async function NewsletterPage() {
  const [page, issues, settings] = await Promise.all([builtInPage("newsletter"), newsletterRepository.all(), profileRepository.settings()]);
  return (
    <>
      <Intro page={page} />
      <div className="wrap"><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} /></div>
      <section className={`wrap ${styles.past}`}>
        <h2 data-fx="wipe">Past issues</h2>
        {issues.length === 0 && <p>The first issue sent from here will show up on this page. Until then, <ShutterLink href="/pov">read the blog</ShutterLink>.</p>}
        <ul>
          {issues.map((i) => (
            <li key={i.slug}>
              <ShutterLink href={`/newsletter/${i.slug}`} lang={i.lang} dir={i.lang === "ar" ? "rtl" : "ltr"}>
                <PixelIcon name="letter" />
                <span><b lang={i.lang}>{withoutNames(i.subject)}</b><span>{withoutNames(i.preheader)}</span><time dateTime={i.sent_at}>{new Date(i.sent_at).toLocaleDateString(i.lang === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo" })}</time></span>
              </ShutterLink>
            </li>
          ))}
        </ul>
      </section>
      <Sections page="newsletter" />
    </>
  );
}
