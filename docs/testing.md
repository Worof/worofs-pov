# Testing

- **Unit (Vitest).** Placement of the frame and panel, hotspot bounds, character rig, content rules (unique addresses, existing images, valid links), and the CMS (junk data, unsafe links, ordering, fallbacks).
- **Access (Vitest + PGlite).** The real migration on a throwaway Postgres: visitors, strangers and look-alike accounts are refused, the owner is not.
- **End to end (Playwright, desktop and phone).** The menu works, the laptop previews and opens projects, the evening switch is remembered, every page loads without errors or sideways scrolling, reduced motion is respected. In the studio: a wrong password, a project from draft to live to deleted, a new page with a section, an Arabic post, a logo, reordering, and subscribing to the newsletter. These run against a stand-in database (`tests/e2e/fake-supabase.mjs`).
- **By eye before release.** Home at 1440, 1920, 1280×640, 820 and 390 px wide, day and evening.

CI runs all of it on every push and pull request.
