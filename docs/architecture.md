# Architecture

```
src/domain        what a project, an issue and a profile are (types only)
src/cms           what can be edited: field kinds, schemas, safe reading, Markdown
src/content       the copy of the content that ships with the site
src/repositories  how pages ask for content (contracts, sources, composition root)
src/features      studio, scene, projects, assistant, contact, character, light, page transition
src/server        what only the server may do: mail, the database, the assistant’s brain
src/i18n          both languages: addresses, words, translations
src/components    shared layout and small UI pieces
src/app           routes; they compose features and hold no logic
```

Dependencies point one way: `app → features → domain`, and `app → repositories → content`.

## SOLID, where it shows

- **Single responsibility.** In the scene, `painting.ts` does coordinates, `motion.ts` draws moving pixels, `viewfinder.ts` decides where the frame and panel go, `NileScene.tsx` handles input.
- **Open/closed.** A new kind of content is a new entry in `src/cms/schema.ts`. The studio builds its form, list and checks from it.
- **Liskov substitution.** `BundledSource`, `SupabaseSource` and `WithBackup` are all a `ContentSource`. Pages cannot tell which one answered.
- **Interface segregation.** Projects, issues, pages, the profile and the scene each have their own small contract.
- **Dependency inversion.** Pages import contracts through `src/repositories/index.ts`. Moving from files to Supabase changed that file and no page. Studio screens know a `StudioStore`, not Supabase.

## The home scene

One painting, 1672 × 941. Hotspots are stored in the painting’s own pixels and turned into percentages, so they line up at any size.
A WebGL shader shifts pixels by one to three pixels, guided by `public/scene/motion.png` (red: river, green: scarf, blue: leaves).
`features/transition/pixel-iris.ts` draws the page change in square blocks.
Without WebGL, or with reduced motion, the still painting stays.
The title is live text. The row of sprites below it is an inventory: each object fills its slot once the visitor has looked at it.

## The assistant

`features/assistant` is the chat; `server/assistant` is what stands behind it. One question goes through these files, in order:

- `plain.ts` answers a hello or "book a call" at once, and everything else when no model can.
- `knowledge.ts` reads what is published, and finds the pages and lines closest to a question. `concepts.ts` holds words that mean the same ("kids" and "children", in both languages).
- `focus.ts` picks one of four experts (quick, hiring, work, idea), the facts it sees, and how long it may think.
- `model.ts` asks Gemini. A silent model gets company, and the first to speak answers.
- `links.ts` turns a link to a page that doesn’t exist into plain words.

The assistant can’t send anything. It fills in a card, and the visitor presses Send.
