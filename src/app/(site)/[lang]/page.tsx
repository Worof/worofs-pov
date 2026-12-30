import Image from "next/image";
import type { Metadata } from "next";
import { BrandMark } from "@/components/ui/BrandMark";
import { Markdown } from "@/components/ui/Markdown";
import { iconOf, PixelIcon } from "@/components/ui/PixelIcon";
import { Strip } from "@/components/ui/Strip";
import { Subscribe } from "@/features/newsletter/Subscribe";
import { NileScene } from "@/features/scene/NileScene";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { Parts } from "@/features/sections/Parts";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { dirOf, type Lang } from "@/i18n/lang";
import { content } from "@/repositories";
import { addresses, builtInPage } from "@/repositories/page";
import styles from "./home.module.css";

type Props = { params: Promise<{ lang: Lang }> };
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ alternates: addresses((await params).lang, "/") });

export default async function Home({ params }: Props) {
  const { lang } = await params;
  const t = await content(lang).frame.words();
  const { projects, profile, issues: blog, scene, frame, services: offers } = content(lang);
  const [featured, all, work, creative, settings, photos, brands, issues, hotspots, services, hero, page] = await Promise.all([
    projects.featured(), projects.all(), projects.groups("work"), projects.groups("creative"), profile.settings(), profile.photos(), profile.brands(), blog.all(), scene.hotspots(), offers.all(), frame.hero(), builtInPage("home", lang),
  ]);
  const latest = issues.find((i) => i.number > 0) ?? issues[0];
  const written = latest?.lang ?? "ar";
  const inPostLanguage = await content(written).frame.words();
  const [built, made] = [work, creative].map((groups) => groups.reduce((n, g) => n + g.projects.length, 0)) as [number, number];
  const withShots = all.filter((p) => p.shots[0]);
  return (
    <>
      <NileScene hero={hero} hotspots={hotspots} />
      <div id="more" />

      <Parts page={page} lang={lang} own={{
      story: <section className={`wrap ${styles.story}`}>
        <div className={styles.plot} aria-hidden="true"><PixelIcon name="chip" /><i /><i /><i /><PixelIcon name="heart" /></div>
        <h2 data-fx="wipe">{settings.storyTitle}</h2>
        <div>
          <Markdown text={settings.story} />
          <div className={styles.go}><ShutterLink className="btn" href="/services">{t.workWithMe}</ShutterLink><ShutterLink className="btn quiet" href="/about">{t.myStory}</ShutterLink></div>
        </div>
      </section>,

      featured: featured.length > 0 && (
        <section className="wrap" aria-labelledby="picked">
          <div className={styles.head}><h2 id="picked" data-fx="wipe">{t.startWith}</h2><p className={styles.all}>
              {/* Counted from what each page really shows, so publishing or hiding something changes the number. */}
              {built > 0 && <ShutterLink href="/work">{t.allCoding(built)}</ShutterLink>}
              {made > 0 && <ShutterLink href="/creative">{t.allCreative(made)}</ShutterLink>}
            </p></div>
          <div className={styles.picked}>{featured.slice(0, 5).map((p) => <ProjectCard key={p.slug} project={p} />)}</div>
        </section>
      ),

      hire: services.length > 0 && (
        <section className={`wrap ${styles.hire}`} aria-labelledby="hire">
          <div><h2 id="hire" data-fx="wipe">{t.hireTitle}</h2><p>{t.hireText}</p><ShutterLink className="btn" href="/services">{t.hireGo}</ShutterLink></div>
          <ul>{services.map((s) => <li key={s.slug}><ShutterLink href={`/services#${s.slug}`}><PixelIcon name={iconOf(s.icon)} /><span>{s.title}</span></ShutterLink></li>)}</ul>
        </section>
      ),

      brands: brands.length > 0 && (
        <section className={styles.brands} aria-labelledby="brands">
          <div className="wrap"><h2 id="brands" data-fx="wipe">{t.names}</h2></div>
          <Strip look="logos" seconds={40}>{brands.map((b) => (b.href ? <a key={b.slug} href={b.href}><BrandMark brand={b} size="large" /></a> : <BrandMark key={b.slug} brand={b} size="large" />))}</Strip>
        </section>
      ),

      film: photos.length > 0 && (
        <section className={styles.film} aria-label={t.photosAndScreens}>
          <Strip look="film" seconds={60} reverse>
            {photos.slice(0, 10).map(({ title, image }, i) => {
              const p = withShots[i];
              const shot = p?.shots[0];
              return (
                <span key={image.src} style={{ display: "contents" }}>
                  <ShutterLink href="/creative#photos" data-tall={image.height > image.width || undefined}><Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="310px" /><span>{title}</span></ShutterLink>
                  {p && shot && <ShutterLink href={`/work/${p.slug}`} data-tall={shot.height > shot.width || undefined}><Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes="310px" /><span>{p.title}</span></ShutterLink>}
                </span>
              );
            })}
          </Strip>
        </section>
      ),

      issue: latest && (
        <section className={`wrap ${styles.issue}`}>
          <div>
            <h2 data-fx="wipe">{t.newsletterNamed}</h2>
            <p>{settings.tagline} {t.newsletterIn}</p>
            <ShutterLink className="btn quiet" href="/pov">{t.allIssues}</ShutterLink>
          </div>
          <ShutterLink href={`/pov/${latest.slug}`} className={styles.paper} lang={written} dir={dirOf(written)}>
            {latest.number > 0 && <small>{inPostLanguage.issue(latest.number)}</small>}
            <h3 lang={written}>{latest.title}</h3>
            <p>{latest.excerpt}</p>
          </ShutterLink>
        </section>
      ),
      join: <div className={`wrap ${styles.join}`}><Subscribe go={t.subscribe} lang={lang} title={settings.newsletterTitle} text={settings.newsletterText} link={settings.newsletterLink} /></div>,
      }} />
    </>
  );
}
