# Requirements

**Goal.** Say who Worof is, and show all of her work in one place that feels like her.

| # | The site must | Where |
| --- | --- | --- |
| R1 | Open on her illustration by the Nile, sitting with her coffee, laptop, camera and sketchbook | Home |
| R2 | Let each object preview a part of her world on hover, and open it on click | Home hotspots |
| R3 | Laptop: projects. Camera: creative work. Coffee: hobbies. Sketchbook: tools. Pens: newsletter | `hotspots.ts` |
| R4 | Never alter her face. Only her surroundings, scarf, breath and eyelid move | `motion.ts`, ADR 2 |
| R5 | Show creative, engineering, data, AI and strategy work, filterable | `/work` |
| R6 | Tell her background, hobbies, interests and tools | `/about`, `/life`, `/tools` |
| R7 | Have moving strips, transitions and a day/evening switch | everywhere |
| R8 | Work with touch, keyboard, screen readers and reduced motion | tests |
| R9 | Be free to host, with a custom domain possible | `deployment.md` |

**Out of scope for now:** a CMS, a contact form (email link instead), an Arabic version of the interface.
