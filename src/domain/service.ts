/** Something people can hire Worof for. */
export interface Service {
  slug: string;
  title: string;
  /** She does the work, or she helps them do it. */
  kind: "service" | "advice";
  icon: string;
  text: string;
  /** How she works, in order. */
  how: readonly { title: string; text: string }[];
  includes: readonly string[];
  /** Projects that show it, ready to link to. */
  proof: readonly { slug: string; title: string }[];
}
