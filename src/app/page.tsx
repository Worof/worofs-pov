import Image from "next/image";
import { Strip } from "@/components/ui/Strip";
import { site } from "@/content/site";
import { NileScene } from "@/features/scene/NileScene";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { ShutterLink } from "@/features/transition/ShutterLink";
import { isArabic } from "@/lib/text";
import { issueRepository, profileRepository, projectRepository } from "@/repositories";
import styles from "./home.module.css";

const RIBBON = ["Copywriting", "Computer engineering", "RAG and agents", "Brand voice", "Customer segmentation", "Photography", "Scripts", "Marketing mix models", "عربي وإنجليزي", "Leading teams"];

export default async function Home() {
  const [featured, all, profile, issues] = await Promise.all([projectRepository.featured(), projectRepository.all(), profileRepository.get(), issueRepository.all()]);
  const latest = issues[0];
  const withShots = all.filter((p) => (p.shots[0]?.width ?? 0) >= 400);

  return (
    <>
      <NileScene intro="I’m Worof Ahmed, an Egyptian engineer who writes, leads creative teams and builds AI. I’m everything, and everything in between. Point at my things to look around." />
      <div id="more" />
      <Strip look="ribbon" seconds={46}>{RIBBON.map((w) => <span key={w} lang={isArabic(w) ? "ar" : undefined}>{w}</span>)}</Strip>

      <section className={`wrap ${styles.story}`}>
        <h2>I studied how machines take instructions. Then I got curious about how people do.</h2>
        <div>
          <p>My degree is in computer and control systems. My first writing job was explaining solar energy in plain words. Since then I’ve written for Gulf audiences, led a content team across 200+ brands, and built a barista who speaks Egyptian Arabic.</p>
          <p>It sounds like several careers. To me it’s one question: what do people need, and what’s the clearest way to give it to them?</p>
          <ShutterLink className="btn" href="/about">Read my story</ShutterLink>
        </div>
      </section>

      <section className="wrap" aria-labelledby="picked">
        <div className={styles.head}><h2 id="picked">Start with these</h2><ShutterLink href="/work">See all {all.length} projects</ShutterLink></div>
        <div className={styles.picked}>{featured.slice(0, 5).map((p) => <ProjectCard key={p.slug} project={p} />)}</div>
      </section>

      <section className={styles.film} aria-label="Photos and screens">
        <Strip look="film" seconds={60} reverse>
          {profile.photos.map((ph, i) => {
            const p = withShots[i];
            return (
              <span key={ph.src} style={{ display: "contents" }}>
                <ShutterLink href="/creative#photos" data-tall={ph.height > ph.width || undefined}><Image src={ph.src} alt={ph.alt} width={ph.width} height={ph.height} unoptimized /><span>{ph.title}</span></ShutterLink>
                {p?.shots[0] && <ShutterLink href={`/work/${p.slug}`} data-tall={p.shots[0].height > p.shots[0].width || undefined}><Image src={p.shots[0].src} alt={p.shots[0].alt} width={p.shots[0].width} height={p.shots[0].height} sizes="310px" /><span>{p.title}</span></ShutterLink>}
              </span>
            );
          })}
        </Strip>
      </section>

      {latest && (
        <section className={`wrap ${styles.issue}`}>
          <div>
            <h2>{site.name}, the newsletter</h2>
            <p>{site.tagline} In Egyptian Arabic, with sources.</p>
            <ShutterLink className="btn quiet" href="/pov">All issues</ShutterLink>
          </div>
          <ShutterLink href={`/pov/${latest.slug}`} className={styles.paper} lang="ar" dir="rtl">
            <small>العدد {latest.number.toLocaleString("ar-EG")}</small>
            <h3 lang="ar">{latest.title}</h3>
            <p>{latest.excerpt}</p>
          </ShutterLink>
        </section>
      )}
    </>
  );
}
