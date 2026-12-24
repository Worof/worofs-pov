# 4. A retro game interface around untouched pictures

**Context.** Worof asked for the style of retro digital games in the design and the type, not in the photos, and then for it to be easy to read.
**Decision.** Pixel type for headings and controls, set in three cuts by size: Jersey 10 for the home title, Jersey 15 for headings, Jersey 25 for menus and buttons. Handjet Bold covers Arabic. Everything longer than a line stays in Readex Pro, and pixel type is never smaller than 20 px.
**Shapes.** Frames are hard shadows with the corners left out (`--frame`). The cursor marks what is selected. Motion runs in steps.
**Pictures.** No filter, pixelation or overlay on photos, project images or her character.
**Fonts.** All are under the SIL Open Font License. The Arabic file is Handjet fixed at weight 700.

## Motion, sprites and sound

- **Sprites** are 12 × 12 drawings in `components/ui/sprites.ts`. `features/projects/tool-sprite.ts` matches tools to them by name; a tool it doesn't know gets a gem or a star.
- **Entrances** start from `data-fx` attributes, handled once in `features/effects/Effects.tsx`. If the script doesn't arrive, or the visitor prefers less motion, everything is simply visible.
- **Sound** is generated in the browser from the notes in `features/sound/tunes.ts`. It is off until the visitor presses Start or the speaker, and the choice is remembered.
- **Small screens** are checked by measuring every element at six sizes, because the page hides whatever runs off its side.
