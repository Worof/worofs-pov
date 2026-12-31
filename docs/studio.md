# The studio

`/studio` is where Worof edits the site. No code, no deploy: a change is on the site a second or two after Publish.

## Open it for the first time

1. In the [Supabase dashboard](https://supabase.com/dashboard/project/zoldurynzvpdshdicqtv/auth/users), open **Authentication → Users → Add user → Create new user**.
2. Use `worofyousef@gmail.com`, choose a strong password, and keep **Auto Confirm User** ticked. (An invitation or a public sign-up will not get in, by design.)
3. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. The database already refuses other accounts; this closes the front door too.
4. In **Authentication → URL Configuration**, set **Site URL** to the site's address and add `https://<address>/studio` to the redirect list, so “Forgot password” works.
5. Go to `/studio` and sign in. The first visit copies everything the site already shows into the database.

## What can be edited

Projects, blog posts, blog sections, pages, sections on any page, photos, videos, experience, education, certifications, brands and logos, hobbies, tools, project categories, the notes on the home scene, and the site details (links, story, footer).

- **Draft / Publish / Unpublish.** Drafts are invisible to everyone else, including by direct link.
- **A new page** is a title plus sections. Add the page, then add sections and choose that page.
- **Images** are shrunk to 2000 px in the browser before upload. The first image of a project is its cover.
- **A logo** is uploaded once, under Brands and logos, and appears on the strip, the timeline and project pages.
- **Unsaved work** stays in the browser if the tab closes.
- **Download a copy** saves everything as `entries.json`. Replace `src/content/entries.json` with it now and then, so the copy inside the site stays recent. Uploaded images stay in Supabase Storage.

## The gallery

The **Play the walk** button on the home scene is in **Studio → Hero → Play button**. Empty it and the button goes.

The pictures people walk past are in **Studio → Gallery pictures**: a picture, a title, one line, and the page that tells its story. Drag them into the order you want. The title and the line under it are in **Pages → Gallery**. The wall grows and shrinks with the number of pictures; around twenty is a good walk.

## The assistant

The robot in the corner of every page answers visitors, writes an email to you with them, and offers a call. Its name, first words, ready-made questions and an off switch are in **Studio → The design → Assistant**. It knows everything that is published, so there is nothing to teach it. For what the site doesn’t say (full-time work, remote, relocating), add a line under **Extra facts**; otherwise it says it doesn’t know.

- **Without `GEMINI_API_KEY`** it answers from fixed rules: it finds the closest work and services and shows them.
- **With it** (Vercel → Settings → Environment Variables, then redeploy) Google’s Gemini writes the answers, from the site’s content only. If Google is busy or the free limit is used up, the fixed rules answer instead.
- An email is sent only when the visitor presses Send. It arrives like any other message. Conversations are not kept by the site.

## The newsletter

It lives in Brevo: contacts, writing, sending and results. The site only links to the sign-up form. The link is in **Studio → Site details → Newsletter sign-up link**; empty it to hide the box and the menu link. `/newsletter` leads to the same form.

## Who can change things

The rules live in the database (`supabase/migrations`), not in the page, so the public key in the site is harmless.

| | Read published | Read drafts | Change anything |
| --- | --- | --- | --- |
| Visitor | yes | no | no |
| Someone who signs up, even with the owner's address | no account, or no rights | no | no |
| The owner, added in the dashboard | yes | yes | yes |

`tests/unit/access.test.ts` runs the real migration on a throwaway Postgres and tries each of these.

## If something is wrong

- **Supabase paused the project** (the free plan does this after a period without activity): restore it in the dashboard. Pages already built keep showing meanwhile.
- **A change takes a few minutes**: the site refreshes by itself every five minutes even if the instant refresh failed.
