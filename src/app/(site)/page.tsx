import Image from "next/image";
import type { Metadata } from "next";
import { BrandMark } from "@/components/ui/BrandMark";
import { Markdown } from "@/components/ui/Markdown";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Strip } from "@/components/ui/Strip";
import { site } from "@/content/site";
import { Subscribe } from "@/features/newsletter/Subscribe";
import { NileScene } from "@/features/scene/NileScene";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { Sections } from "@/features/sections/Sections";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { issueRepository, profileRepository, projectRepository, sceneRepository } from "@/repositories";
import styles from "./home.module.css";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [featured, all, work, creative, settings, photos, brands, issues, hotspots] = await Promise.all([
    projectRepository.featured(), projectRepository.all(), projectRepository.groups("work"), projectRepository.groups("creative"), profileRepository.settings(), profileRepository.photos(), profileRepository.brands(), issueRepository.all(), sceneRepository.hotspots(),
  ]);
  const latest = issues.find((i) => i.number > 0) ?? issues[0];
  const lang = latest?.lang ?? "ar";
  const [built, made] = [work, creative].map((groups) => groups.reduce((n, g) => n + g.projects.length, 0)) as [number, number];
  const withShots = all.filter((p) => p.shots[0]);
  return (
    <>
      <NileScene intro={settings.homeIntro} tagline={settings.tagline} hotspots={hotspots} />
      <div id="more" />

      <section className={`wrap ${styles.story}`}>
        <div className={styles.plot} aria-hidden="true"><PixelIcon name="chip" /><i /><i /><i /><PixelIcon name="heart" /></div>
        <h2 data-fx="wipe">{settings.storyTitle}</h2>
        <div>
          <Markdown text={settings.story} />
          <ShutterLink className="btn" href="/about">Read my story</ShutterLink>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap" aria-labelledby="picked">
          <div className={styles.head}><h2 id="picked" data-fx="wipe">Start with these</h2><p className={styles.all}>
              {/* Counted from what each page really shows, so publishing or hiding something changes the number. */}
              {built > 0 && <ShutterLink href="/work">{`See ${built === 1 ? "the coding project" : `all ${built} coding projects`}`}</ShutterLink>}
              {made > 0 && <ShutterLink href="/creative">{`See ${made === 1 ? "the creative one" : `all ${made} creative ones`}`}</ShutterLink>}
            </p></div>
          <div className={styles.picked}>{featured.slice(0, 5).map((p) => <ProjectCard key={p.slug} project={p} />)}</div>
        </section>
      )}

      {brands.length > 0 && (
        <section className={styles.brands} aria-labelledby="brands">
          <div className="wrap"><h2 id="brands" data-fx="wipe">Names I’ve worked with</h2></div>
          <Strip look="logos" seconds={40}>{brands.map((b) => (b.href ? <a key={b.slug} href={b.href}><BrandMark brand={b} size="large" /></a> : <BrandMark key={b.slug} brand={b} size="large" />))}</Strip>
        </section>
      )}

      {photos.length > 0 && (
        <section className={styles.film} aria-label="Photos and screens">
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
      )}

      {latest && (
        <section className={`wrap ${styles.issue}`}>
          <div>
            <h2 data-fx="wipe">{site.name}, the newsletter</h2>
            <p>{settings.tagline} In Egyptian Arabic, with sources.</p>
            <ShutterLink className="btn quiet" href="/pov">All issues</ShutterLink>
          </div>
          <ShutterLink href={`/pov/${latest.slug}`} className={styles.paper} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
            {latest.number > 0 && <small>{lang === "ar" ? `العدد ${latest.number.toLocaleString("ar-EG")}` : `Issue ${latest.number}`}</small>}
            <h3 lang={lang}>{latest.title}</h3>
            <p>{latest.excerpt}</p>
          </ShutterLink>
        </section>
      )}
      <div className={`wrap ${styles.join}`}><Subscribe title={settings.newsletterTitle} text={settings.newsletterText} link={settings.newsletterLink} /></div>
      <Sections page="home" />
    </>
  );
}
