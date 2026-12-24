# Worof’s POV

The portfolio of Worof Ahmed: marketing, AI, engineering, and everything in between.
Built with Next.js (App Router), React and TypeScript. Pages are static and refresh when something is published. Content lives in Supabase.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint, types, unit tests, build
npm run test:e2e # browser tests, desktop and phone (first run: npx playwright install chromium)
```

## Change the content

Sign in at `/studio`. Everything can be edited there, only by Worof, without touching code. [How it works](docs/studio.md).

`npm run dev` uses the copy of the content in `src/content/entries.json`. To work with the live database and the studio locally, copy `.env.example` to `.env.local`.

## Documents

- [The studio](docs/studio.md)
- [Requirements](docs/requirements.md)
- [Architecture and SOLID](docs/architecture.md)
- [Decisions](docs/adr)
- [Testing](docs/testing.md)
- [Deployment and domain](docs/deployment.md)
