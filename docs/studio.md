# The studio

`/studio` is where Worof edits the site. No code, no deploy: a change is on the site a second or two after Publish.

## Open it for the first time

1. In the [Supabase dashboard](https://supabase.com/dashboard/project/zoldurynzvpdshdicqtv/auth/users), open **Authentication → Users → Add user → Create new user**.
2. Use `worofyousef@gmail.com`, choose a strong password, and keep **Auto Confirm User** ticked. (An invitation or a public sign-up will not get in, by design.)
3. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. The database already refuses other accounts; this closes the front door too.
4. In **Authentication → URL Configuration**, set **Site URL** to the site's address and add `https://<address>/studio` to the redirect list, so “Forgot password” works.
5. Go to `/studio` and sign in. The first visit copies everything the site already shows into the database.

## What can be edited

The newsletter, projects, blog posts, blog sections, pages, sections on any page, photos, videos, experience, education, certifications, brands and logos, hobbies, tools, project categories, the notes on the home scene, and the site details (links, story, footer).

- **Draft / Publish / Unpublish.** Drafts are invisible to everyone else, including by direct link.
- **A new page** is a title plus sections. Add the page, then add sections and choose that page.
- **Images** are shrunk to 2000 px in the browser before upload. The first image of a project is its cover.
- **A logo** is uploaded once, under Brands and logos, and appears on the strip, the timeline and project pages.
- **Unsaved work** stays in the browser if the tab closes.
- **Download a copy** saves everything as `entries.json`. Replace `src/content/entries.json` with it now and then, so the copy inside the site stays recent. Uploaded images stay in Supabase Storage.

## The newsletter

**Studio → Newsletter** has two parts, Issues and Contacts.

**Set up once.** Create an API key in Brevo (Settings → SMTP & API → API Keys), add it in Vercel as the environment variable `BREVO_API_KEY`, and redeploy. In Brevo, keep IP blocking off for API keys (Settings → Security → Authorized IPs), because Vercel's address changes. The key lives only in Vercel: never in the code, the database or the studio.

- **Contacts.** Sign-ups arrive by themselves. Add or import others from a CSV file or a pasted list (Brevo exports work as they are), search, rename, export. Someone who unsubscribed is never brought back by an import, only by signing up again.
- **Write.** Here, in the site's own email design; from a blog post; paste HTML code; or upload an `.html` file. HTML shows a live preview, and warns about pictures that aren't online. `{{name|friend}}` becomes the reader's name. Preview it, then send yourself a test.
- **Send.** Everyone subscribed gets their own email. Keep the page open while it sends. If it stops (a closed tab, Brevo's daily limit), open the issue and press Continue: nobody gets it twice.
- **Results.** Opened, clicked (link by link), unsubscribed, failed, and views on the site. Openings are an estimate, because some mail apps open everything and others block images.
- **Past issues** appear on `/newsletter` unless you switch that off.

Every email has an unsubscribe link that works at once and keeps working if the issue is deleted.
A free Brevo account allows 300 emails a day and shows a brevosend.com address for a gmail.com sender. A domain of your own, verified in Brevo, fixes that and helps with spam filters.

## Automations

**Studio → Automations** draws a workflow: something starts it, and steps follow.

- **What can start it.** A sign-up, an import, a tag, an opened or unopened issue, a clicked link, a quiet reader, a new blog post, a date, a repeat, a joining anniversary, someone leaving, or adding people by hand.
- **Steps.** Send an email (written or HTML), wait, wait until a time, wait for an opening or a click, if/else, split by chance, add or remove a tag, start another automation, unsubscribe, tell me, tell another app (webhook), stop.
- **Drawing.** Press a plus sign to add a step. Drag a card onto a plus sign to move it, or use Move up and Move down. Undo and redo cover everything. Unsaved work stays on the device.
- **Rehearse** walks one imagined person through it with dates. Nothing is sent.
- **People** shows who is inside and where, and can add or stop someone.
- **Rules** holds sending hours, days off (Cairo time), and whether someone may go through it again.

One-time setup: run the migrations in order, then `supabase/clock/automation_clock.sql`, in the Supabase SQL editor. The clock knocks on the site every five minutes. Without it, steps run only when someone subscribes or the studio is open.

## Who can change things

The rules live in the database (`supabase/migrations`), not in the page, so the public key in the site is harmless.

| | Read published | Read drafts | Change anything |
| --- | --- | --- | --- |
| Visitor | yes | no | only add their own address to the newsletter, or leave with the link in an email |
| Someone who signs up, even with the owner's address | no account, or no rights | no | no |
| The owner, added in the dashboard | yes | yes | yes |

`tests/unit/access.test.ts` runs the real migration on a throwaway Postgres and tries each of these.

## If something is wrong

- **Supabase paused the project** (the free plan does this after a period without activity): restore it in the dashboard. Pages already built keep showing meanwhile.
- **A change takes a few minutes**: the site refreshes by itself every five minutes even if the instant refresh failed.
