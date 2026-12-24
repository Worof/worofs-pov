# 6. Automations run on the site, woken by the database

**Decision.** The workflow is a tree of steps stored as JSON. One pure module (`src/domain/automation.ts`) decides what comes next; the runner and the studio's rehearsal both use it, so they can't disagree. The database keeps who is where. `pg_cron` calls `/api/automation/run` every five minutes when something may be due.

**Why not a workflow service?** It would hold the contacts, cost money, and need its own login. This keeps everything in the one private studio.

**Safety.**
- The run address is public but does only what was already due, once.
- The runner proves itself with a key derived from `BREVO_API_KEY`. The database stores only its fingerprint, which only the owner can set.
- Each person and step has one delivery row, so a crash can't send an email twice.
- Webhooks go only to public `https` addresses, without redirects.

**Cost.** Steps can be up to five minutes late. Changing the Brevo key pauses automations until the owner opens Studio → Automations.
