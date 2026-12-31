# Requirements

**Goal.** Say who Worof is, and show all of her work in one place that feels like her.

| # | The site must | Where |
| --- | --- | --- |
| R1 | Open on her illustration by the Nile, sitting with her coffee, laptop, camera and sketchbook | Home |
| R2 | Let each object preview a part of her world on hover, and open it on click | Home hotspots |
| R3 | Laptop: projects. Camera: creative work. Coffee: hobbies. Sketchbook: tools. Pens: newsletter | Studio → Home scene |
| R4 | Never alter her face. Only her surroundings, scarf, breath and eyelid move | `motion.ts`, ADR 2 |
| R5 | Show creative, engineering, data, AI and strategy work, filterable | `/work` |
| R6 | Tell her background, hobbies, interests and tools | `/about`, `/life`, `/tools` |
| R7 | Have moving strips, pixel animations on every page, optional sound, transitions and a day/evening switch | everywhere |
| R8 | Work with touch, keyboard, screen readers and reduced motion | tests |
| R9 | Let Worof, and nobody else, add and edit projects, posts, pages, sections and images without code | `/studio`, `studio.md` |
| R10 | Show a real image for every project, and real logos for the names she worked with | `entries.json`, content tests |
| R11 | Look like a retro video game in type, frames, controls and transitions, stay easy to read, and leave photos and her character as they are | ADR 4 |
| R12 | Link to the newsletter sign-up form at Brevo | `features/newsletter`, Studio → Site details |
| R12b | List her certifications as badges she can edit | `/about`, Studio → Certifications |
| R13 | Be free to host, with a custom domain possible | `deployment.md` |
| R14 | Read in English and in Arabic, right to left, with a switch in the header | `src/i18n`, `/ar` |
| R15 | Say how people can work with her, and let them write or book a call | `/services`, `features/contact` |
| R16 | Answer visitors’ questions about her from the site’s own content, never invent, and help them write to her or book | `features/assistant`, `server/assistant`, ADR 5 |
| R17 | Let visitors walk past her work along the Nile in 3D, with small things to find on the way, and see the same pictures as a list | `/gallery`, `features/gallery`, ADR 6 |
