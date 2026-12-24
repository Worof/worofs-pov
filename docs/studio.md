# The studio

`/studio` is where Worof edits the site. No code, no deploy: a change is on the site a second or two after Publish.

## Open it for the first time

1. In the [Supabase dashboard](https://supabase.com/dashboard/project/zoldurynzvpdshdicqtv/auth/users), open **Authentication → Users → Add user → Create new user**.
2. Use `worofyousef@gmail.com`, choose a strong password, and keep **Auto Confirm User** ticked. (An invitation or a public sign-up will not get in, by design.)
3. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. The database already refuses other accounts; this closes the front door too.
4. In **Authentication → URL Configuration**, set **Site URL** to the site's address and add `https://<address>/studio` to the redirect list, so “Forgot password” works.
5. Go to `/studio` and sign in. The first visit copies everything the site already shows into the database.

## What can be edited

Projects, blog posts, pages, sections on any page, photos, experience, education, brands and logos, hobbies, tools, project categories, the notes on the home scene, and the site details (links, ribbon, story, footer).

- **Draft / Publish / Unpublish.** Drafts are invisible to everyone else, including by direct link.
- **A new page** is a title plus sections. Add the page, then add sections and choose that page.
- **Images** are shrunk to 2000 px in the browser before upload. The first image of a project is its cover.
- **A logo** is uploaded once, under Brands and logos, and appears on the strip, the timeline and project pages.
- **Unsaved work** stays in the browser if the tab closes.
- **Download a copy** saves everything as `entries.json`. Replace `src/content/entries.json` with it now and then, so the copy inside the site stays recent. Uploaded images stay in Supabase Storage.

## The newsletter list

The sign-up form is on the home page, the blog page and under every post. Its words are in **Site details**.
Addresses arrive under **Subscribers**, where you can remove one or download the list as a CSV file.
The site collects addresses; it does not send email. To send an issue, import the file into a mailing tool, which also adds the unsubscribe link the form promises.
When someone asks to leave, remove them here too.

## Who can change things

The rules live in the database (`supabase/migrations`), not in the page, so the public key in the site is harmless.

| | Read published | Read drafts | Change anything |
| --- | --- | --- | --- |
| Visitor | yes | no | only add their own address to the newsletter |
| Someone who signs up, even with the owner's address | no account, or no rights | no | no |
| The owner, added in the dashboard | yes | yes | yes |

`tests/unit/access.test.ts` runs the real migration on a throwaway Postgres and tries each of these.

## If something is wrong

- **Supabase paused the project** (the free plan does this after a period without activity): restore it in the dashboard. Pages already built keep showing meanwhile.
- **A change takes a few minutes**: the site refreshes by itself every five minutes even if the instant refresh failed.
