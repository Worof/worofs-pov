# Worof’s POV

My portfolio, built like a small game by the Nile. It shows my work in marketing, AI, engineering, and everything in between, in English and Arabic. It also has an assistant you can talk to, and a private studio where I change anything without touching code.

**[Open the site](https://worofspov.vercel.app)** · [بالعربية](https://worofspov.vercel.app/ar) · [Work with me](https://worofspov.vercel.app/services)

![The home page: the viewfinder looks at the laptop and the coffee, then the evening comes](docs/readme/home.gif)

## What’s in it

| | |
| --- | --- |
| **The home scene** | One painting. The river, the scarf and the steam move. Point at an object to see what’s behind it. |
| **The gallery** | A walk along the Corniche in 3D, past my pictures. A cat leads the way. |
| **The assistant** | Answers questions about my work, listens to an idea, and helps you write to me or book a call. |
| **37 projects** | Code on one page, creative work on another. Each has its own story, pictures and links. |
| **6 services** | Each one says how I do it, step by step, and which projects show it. |
| **A blog** | Newsletter issues, campaign breakdowns, essays and carousels you can swipe. |
| **31 certificates** | Levels on a river map. A boat sails through them. |
| **Two languages** | Every page in English and in Arabic, right to left. Blog posts stay in the language I wrote them in. |
| **The studio** | Every word, picture, colour and place on the site, with drag and drop. Only I can open it. |

## The assistant

![A visitor explains a problem, gets the closest service and projects, and an email ready to send](docs/readme/assistant.gif)

Most portfolios wait for you to find things. This one can be asked. It knows what the site says and nothing else, so when it doesn’t know, it says so.

```mermaid
flowchart LR
  Q[A question] --> R{Hello or<br/>book a call?}
  R -- yes --> A[Answer at once]
  R -- no --> E{Which expert?}
  E --> E1[Quick facts]
  E --> E2[Hiring]
  E --> E3[My work]
  E --> E4[Your idea]
  E1 & E2 & E3 & E4 --> F[Find the closest pages<br/>and the lines that matter]
  F --> M[Gemini writes<br/>the first to speak answers]
  M --> L[Drop links that<br/>don’t exist]
  L --> A2[The answer]
  L --> C[An email to check<br/>or a call to book]
  M -. busy or no key .-> P[Fixed rules answer]
```

- **Four experts.** A recruiter, a curious visitor and someone with a broken process don’t need the same answer. Fixed rules pick the expert, so picking takes no time. Small questions go to the lightest model. Ideas get more thinking.
- **Attention on what matters.** It searches both languages, knows that "kids" also means "children", and reads the lines closest to the question instead of whole pages. A short follow-up keeps the page it was talking about.
- **Speed.** The chat wakes the server up as it opens. If one model is silent for a second or two, a lighter one joins, and the first to speak answers.
- **Honesty.** It calls me "she", because it isn’t me. It never makes up a price, a date or a link, and it can’t send an email. You press Send.
- **No dead end.** If Google is busy, fixed rules answer from the same content.

How I check it: 40 questions in English and Egyptian Arabic, each with the expert and the pages it should reach. The first version found a right page for 21 of the 30 that need one. This one finds all 30. On 24 new questions it hadn’t seen, it found the page for 18 of 20 and the expert for 20 of 24 before I fixed the rest.

## The gallery

![Walking along the Nile past the pictures, then looking closer at one](docs/readme/gallery.gif)

**Play the walk** on the home scene takes you in. Scroll or drag to walk, and try five small things on the way: pet the cat, send off a felucca, switch a lamp, look closer at three pictures, reach the end. The scenery is drawn in code, in big pixels, and turns to evening with the rest of the site. The pictures are the real ones. If a device can’t draw it, the same pictures are a list.

## Two languages

![The Work page turning into Arabic](docs/readme/arabic.gif)

Arabic isn’t a mirror of the English page. It has its own pixel font, its own way of counting (one, two, a few, many) and its own words. What isn’t translated yet stays in English instead of disappearing.

## The certificates

![A boat sailing along the levels](docs/readme/levels.gif)

## The studio

| The places on the painting are dragged | The assistant is edited like everything else |
| --- | --- |
| ![The hero editor](docs/readme/studio-hero.webp) | ![The assistant’s screen](docs/readme/studio-assistant.webp) |

A change is on the site a second or two after Publish. The rules about who may change what live in the database, so the public key in the page opens nothing. [How it works](docs/studio.md)

## How it’s built

```mermaid
flowchart TB
  V[Visitor] --> N[Next.js on Vercel<br/>static pages, two languages]
  W[Me] --> S["The studio"]
  S -->|sign in, publish| D[(Supabase<br/>content, pictures, messages)]
  N -->|reads what is published| D
  N -. if the database is away .-> B[Copy of the content<br/>inside the site]
  V -->|asks| AS["The assistant"]
  AS --> D
  AS --> G[Google Gemini]
  V -->|presses Send| ME["Write to me"]
  ME --> D
  ME --> BR[Brevo, to my inbox]
  V -->|books| CA[Calendly]
```

| Part | Made with |
| --- | --- |
| Pages | Next.js (App Router), React, TypeScript, CSS Modules, Motion |
| The gallery | three.js, with scenery drawn in code |
| The moving painting | WebGL, and hand-drawn 12 × 12 pixel icons |
| Content and studio | Supabase: Postgres with row-level security, sign-in, storage |
| Assistant | Google Gemini, with fixed rules around it and behind it |
| Messages and calls | Brevo, Calendly |
| Tests | Vitest, PGlite (the real database rules), Playwright on desktop and phone |

```
src/app           routes
src/features      the scene, the gallery, the studio, the assistant, projects, certificates…
src/server        mail, database, the assistant’s brain
src/repositories  how pages ask for content
src/cms           what can be edited, and how it is kept safe
src/i18n          English and Arabic
supabase          the database and its rules
```

## Run it

```bash
npm install
npm run dev      # http://localhost:3000, with the copy of the content inside the site
npm run check    # lint, types, unit tests, build
npm run test:e2e # browser tests (first run: npx playwright install chromium)
```

Everything works without a key. These add to it, and the secret ones belong only in the host’s settings. [`.env.example`](.env.example) explains each one.

| Setting | For |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The live content and the studio |
| `GEMINI_API_KEY` (secret) | The assistant’s own words |
| `BREVO_API_KEY` (secret) | Messages in my inbox |

## Read more

[The studio](docs/studio.md) · [Requirements](docs/requirements.md) · [Architecture](docs/architecture.md) · [Decisions](docs/adr) · [Testing](docs/testing.md) · [Deployment and domain](docs/deployment.md)

---

Designed and directed by [Worof Ahmed](https://www.linkedin.com/in/worof-ahmed-%F0%9F%8D%89-a8301b215/).
