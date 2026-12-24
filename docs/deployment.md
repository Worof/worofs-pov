# Deployment

1. Sign in to vercel.com with GitHub.
2. Add New → Project → import `worofs-pov` → Deploy. No settings are needed: the public database address is in `.env.production`.
3. In Settings → Domains, choose the free address, for example `worofspov.vercel.app`.
4. In Settings → Environment Variables, set `NEXT_PUBLIC_SITE_URL` to the final address and redeploy.

5. To send the newsletter, add `BREVO_API_KEY` (a secret) in the same place and redeploy. See [studio.md](studio.md).
   Automations use the same key. Their clock is `supabase/clock/automation_clock.sql`, run once in the Supabase SQL editor.
6. Open the studio for the first time: [studio.md](studio.md).

Every push to `main` updates the site. Every pull request gets its own preview link.

## A custom domain

Buy it from any registrar, add it in Settings → Domains, and copy the DNS records Vercel shows. HTTPS is automatic.
Vercel’s free plan is for personal, non-commercial sites.
