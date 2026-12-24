import { percent, type Newsletter, type NewsletterResults } from "@/domain/newsletter";
import type { Subscriber } from "@/domain/subscriber";
import shared from "../studio.module.css";
import { count, day } from "./download";
import type { SendingState } from "./newsletter-store";
import { Setup } from "./Setup";
import styles from "./newsletter.module.css";

const STATUS = { draft: "Draft", sending: "Sending", sent: "Sent" } as const;

export function IssueList({ issues, results, people, sending, onCheck }: { issues: readonly Newsletter[]; results: readonly NewsletterResults[]; people: readonly Subscriber[]; sending: SendingState | null; onCheck(): Promise<void> }) {
  const of = new Map(results.map((r) => [r.newsletter_id, r]));
  const total = results.reduce((t, r) => ({ sent: t.sent + r.sent, opened: t.opened + r.opened, clicked: t.clicked + r.clicked }), { sent: 0, opened: 0, clicked: 0 });
  const active = people.filter((p) => p.status === "active");
  // eslint-disable-next-line react-hooks/purity -- a month ago, counted when the screen opens
  const month = new Date(Date.now() - 30 * 864e5).toISOString();
  return (
    <>
      <header className={shared.top}><div><h1>Newsletter</h1><p>Write an issue, send it to your contacts and see who read it.</p></div><a className="btn" href="#newsletter/new">Write an issue</a></header>
      <dl className={styles.numbers}>
        <div><dt>Contacts</dt><dd>{active.length.toLocaleString("en")}</dd><dd>{active.filter((p) => p.created_at > month).length} new in 30 days</dd></div>
        <div><dt>Emails sent</dt><dd>{total.sent.toLocaleString("en")}</dd><dd>{count(issues.filter((i) => i.status !== "draft").length, "issue")}</dd></div>
        <div><dt>Opened</dt><dd>{percent(total.opened, total.sent)}</dd><dd>of all emails</dd></div>
        <div><dt>Clicked</dt><dd>{percent(total.clicked, total.sent)}</dd><dd>of all emails</dd></div>
      </dl>
      {sending && !sending.ready && <Setup state={sending} onCheck={onCheck} />}
      {sending?.ready && <p className={shared.help}>Ready to send from {sending.from}.{sending.left !== undefined && ` ${count(sending.left, "email")} left today on your Brevo plan.`}</p>}
      {issues.length === 0 && <p className={styles.empty}>No issues yet. Write your first one, or start from a blog post you already have.</p>}
      <ul className={`${shared.list} ${styles.issues}`}>
        {issues.map((i) => {
          const r = of.get(i.id);
          return (
            <li key={i.id}>
              <a href={`#newsletter/${i.id}`}>
                <span><b dir="auto">{i.subject || "Untitled issue"}</b><small>{i.status === "draft" ? `Edited ${day(i.updated_at)}` : `${day(i.sent_at!)}, ${count(r?.sent ?? 0, "person", "people")}`}</small></span>
                {i.status !== "draft" && <span className={styles.rates}><span>{percent(r?.opened ?? 0, r?.sent ?? 0)} opened</span><span>{percent(r?.clicked ?? 0, r?.sent ?? 0)} clicked</span></span>}
                {i.status !== "sent" && <em>{STATUS[i.status]}</em>}
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
