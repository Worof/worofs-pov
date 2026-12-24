# Architecture

```
src/domain        what a project, an issue and a profile are (types only)
src/content       the actual words and data
src/repositories  how pages ask for content (contracts + static implementations)
src/features      scene, projects, character, light, page transition
src/components    shared layout and small UI pieces
src/app           routes; they compose features and hold no logic
```

Dependencies point one way: `app → features → domain`, and `app → repositories → content`.

## SOLID, where it shows

- **Single responsibility.** In the scene, `painting.ts` does coordinates, `motion.ts` draws moving pixels, `viewfinder.ts` decides where the frame and panel go, `NileScene.tsx` handles input.
- **Open/closed.** A new object on the home page is a new entry in `hotspots.ts`. The scene does not change. The same goes for projects.
- **Liskov substitution.** Any `ProjectRepository` can replace the static one. Pages cannot tell the difference.
- **Interface segregation.** Projects, issues and the profile each have their own small contract.
- **Dependency inversion.** Pages import contracts through `src/repositories/index.ts`. Moving to a CMS means changing that one file.

## The home scene

One painting, 1672 × 941. Hotspots are stored in the painting’s own pixels and turned into percentages, so they line up at any size.
A WebGL shader shifts pixels by one to three pixels, guided by `public/scene/motion.png` (red: river, green: scarf, blue: leaves).
Without WebGL, or with reduced motion, the still painting stays.
The title and logo are vectors traced from her brush lettering.
