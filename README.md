# Worof’s POV

The portfolio of Worof Ahmed: marketing, AI, engineering, and everything in between.
Built with Next.js (App Router), React and TypeScript. Every page is static, so it is fast and free to host.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint, types, unit tests, build
npm run test:e2e # browser tests, desktop and phone (first run: npx playwright install chromium)
```

## Change the content

You rarely need to touch a component.

| I want to… | Edit |
| --- | --- |
| Add or edit a project | `src/content/projects.ts` |
| Change my story, hobbies, tools, links | `src/content/profile.ts` |
| Add a newsletter issue | `src/content/issues.json` |
| Change what an object on the home page opens | `src/features/scene/hotspots.ts` |
| Replace my photos with full-size ones | same file names in `public/photos` (update sizes in `profile.ts`) |

## Documents

- [Requirements](docs/requirements.md)
- [Architecture and SOLID](docs/architecture.md)
- [Decisions](docs/adr)
- [Testing](docs/testing.md)
- [Deployment and domain](docs/deployment.md)
