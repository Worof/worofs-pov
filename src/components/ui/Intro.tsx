import type { SitePage } from "@/domain/page";
import { isArabic } from "@/lib/text";
import { isRole } from "@/features/effects/Actor";
import { Markdown } from "./Markdown";
import { iconOf } from "./PixelIcon";
import { PageTitle } from "./PageTitle";

/** A page's title and introduction, as written in the studio. */
export function Intro({ page, children }: { page: SitePage; children?: React.ReactNode }) {
  const ar = isArabic(page.title);
  return <PageTitle role={isRole(page.slug) ? page.slug : undefined} icon={page.icon === "none" ? "none" : page.icon ? iconOf(page.icon) : undefined} title={page.title} lang={ar ? "ar" : undefined}><div lang={ar ? "ar" : undefined} dir={ar ? "rtl" : undefined} style={{ display: "contents" }}><Markdown text={page.intro} />{children}</div></PageTitle>;
}
