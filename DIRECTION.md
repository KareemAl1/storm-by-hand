# Direction: Storm by Hand

**One line:** theatres once made weather from oak, canvas and sheet iron. Here your scroll is the crank.
**Remember one thing:** you turned a handle and the whole page became a storm, and when you let go it died down.

## Story (one stage, five scenes)
| Scene | Ground | What the visitor does | What they learn |
|---|---|---|---|
| Sea | sulphur cloth | turns the crank: scroll, drag the handle, hold it, or arrow keys | the site is a machine, and they run it |
| Wind | dark verdigris flats | spins the slatted drum | canvas over slats; speed sets the pitch (Moynet, 1874) |
| Rain | ink blue cloth | tilts the box; swaps peas, shot and large shot | what is in the box decides the kind of rain |
| Thunder | lamp black, then chalk | grabs and shakes the iron sheet; rolls 86 balls | the sheet, the 1638 channel, Covent Garden's 86 balls, Dennis |
| Your storm | sulphur, at dusk, then the bare back wall | plays wind, rain and thunder together, by hand or keys | full strength brings the painted sky down and shows the machines behind it. Ends on a playbill of their storm |

Scenes change the way baroque theatres changed them: painted flats slide in from both wings, in full view. The front one slides
on until it covers the stage, so no torn seam runs behind the words. The words come up once their flat is behind them. In the thunder scene
a torn edge stays in view at the far side, on purpose.

## Look
- Everything on stage is a cut or torn piece of painted card. Raw white torn edges, brush strokes, spatter, real cast shadows
  between layers. Pieces move as rigid card on cranks and strings. No water shader, no 3D renders, no gradients as decoration.
- Colour: sulphur #D9AE3C (dominant), sea black-green #10231E, verdigris #145442, lamp black #14120E, chalk #F3EFE2,
  vermilion #F0431C (sails, crank knob, pressed buttons: under 5% of any frame), ink blue #162C52 (rain scene).
- Contrast: lamp black on sulphur about 9:1, chalk on sea about 14:1, chalk on ink about 12:1.

## Type
- One family, Bodoni Moda (OFL), because fat faces were the letters of the playbill. Weight 900 for display. Reading text sits on cloth,
  so it uses the sturdy small cut (opsz 6 to 11). Optical size is set by hand so hairlines never drop out (titles opsz 19, the quote 40,
  the force name 34).
- Sizes: hero letters are cut card, about 26vh; scene titles clamp(46px, 6.9vw, 116px), larger from 2000px up; force name clamp(40px, 4.8vw, 72px);
  lead 22px; text 19px; notes 17px. Line height 0.9 display, 1.45 text. Measure 34 to 58 characters.
- Titles lean with the wind. That is the only type effect on the site.

## Space
- 5vw side margins (20px on phones). Copy blocks are 40 characters wide and sit against the machine, never over it: the thunder channel
  starts lower when a short screen pushes its words down (`clearOf` in `src/machines.js`). Loose paper
  fades out before it reaches the words. Text sits low left or high right, never centred, except the playbill.

## Motion
- One number runs everything: wind force, 0 to 12. Crank speed becomes force; force moves letters fast (0.25 s) and the sea slowly
  (rises over 0.9 s, settles over 3.5 s). All smoothing is time-based, so 60 and 120 Hz match.
- No fade-up entrances. Copy arrives and leaves with its flats, tied to the scroll. Hover and focus changes take 0.35 s on one
  ease, cubic-bezier(.16, 1, .3, 1).
- Weather steps in as force climbs: 4 to 8 clouds run in on strings, 6 torn spray, 9 rain strips, 10 paper lightning, and past 10
  the title blows away letter by letter. At hurricane the cloth darkens, the ship pitches, one angle slants every strip of rain, and the
  small text gets out of the way.
- Sound is on from the start, synthesised in the browser, no audio files, and mixed to sit in the background: about -31 LUFS over a visit,
  thunder included (`tools/listen.mjs` measures it). Browsers stay silent until the first click, tap or key, so the switch
  says "Sound from your first click" until then, and the first sound swells up instead of jumping in.

## Phone
- Same stage, cropped to the ship. The crank sits under the right thumb, 128px, with touch-action none so it never fights scroll.
- Fewer scraps, drawings at three quarters of the standard size, pixel ratio capped at 2.

## Sharpness
- The drawings come in three sizes with identical shapes: phones, ordinary screens, and big or dense screens (2 dots per stage unit).
  A first screen downloads the sea only; the machines come with the first scroll. Parts of a wave that can never be seen are plain colour.
- The tooth of the card is drawn by the renderer at the screen's own resolution, stuck to each piece, so paper looks like paper at any size.
- The canvas gives up dots only when that makes a slow machine faster, and takes them back afterwards (`src/quality.js`).
- Without graphics acceleration the browser paints everything on the processor. The page notices at start-up, presses the tooth into the
  drawings once instead of every frame, skips the parts of each drawing that are empty (`src/cells.json`), and paints with fewer dots while
  things move. The sharp picture comes back when they stop.

## Calm version (behind the switch)
- One state decides for script and styles: `data-motion="calm"` or `"full"` on the root element, owned by `src/motion.js`. The
  show always opens in full, on purpose. The switch turns it calm for the rest of the visit. An inline script applies that before the
  first paint.
- Scrolling is the browser's own. The smooth scroller only exists in the full version.
- Short scenes, no auto-play. The sea holds a still pose. The crank still works, but the sea swaps poses instead of moving. Lightning
  never flashes; the bolt is shown in place for a moment, then taken away.
- The hero says it is the calm version and offers the full one. Going back and forth keeps the visitor's place in the page.

## The finale's controls
- Rain and Thunder are torn playbill cards, so they read as things to press. "Play it for me" stays plain text beside them.

## The two switches
- "Sound" and "Full motion" sit in the top left corner in every scene. A red dot means on. They are real toggle buttons.
- They fade out while a headline or text passes under them and come back when it is gone, but never while the keyboard is on them.
- Scenery keeps clear too: clouds stay below or beside them.
- For everyone: full-stage flashes are limited to under three a second and soft.

