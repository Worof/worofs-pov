# 3. A studio on Supabase, with pages still static

**Context.** Worof wants to add projects, posts, pages and sections herself, and be the only one who can. This replaces decision 1.
**Decision.** One `entries` table holds every kind of content as JSON. `src/cms/schema.ts` describes each kind; the form, the validation and the safe reading of stored data all come from that description. Pages stay static and are refreshed when something is published.
**Why not a ready-made CMS?** It would add a second product to host and learn, for one editor.
**Safety.** Row-level security decides everything. Text is a small Markdown that becomes React elements, never HTML. Links accept only safe addresses.
**If the database is unreachable.** A build uses the copy in `src/content/entries.json`. A running site keeps its last good pages.
**Cost.** Publishing waits 1.2 seconds, so that a page being drawn at that moment can't bring the old version back.
