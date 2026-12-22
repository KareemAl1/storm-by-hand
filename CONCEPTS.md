# Three concepts (awaiting the owner's pick)

Frames are in `concepts/frames/`. Words in the frames are draft copy; numbers such as "eight knots" are placeholders.

## A. Storm by Hand (recommended) - `a.png`
- Idea: theatres once made weather from oak, canvas and sheet iron. Here your scroll is the crank.
- Signature: scroll speed drives a wind machine. Faster raises the sea, tilts the letters and lifts the pitch of the wind;
  stop and it all dies down. Later: tilt the rain box, shake the thunder sheet, then play the whole storm yourself.
- What the visitor does: turn the crank (wheel, drag, touch or arrow keys), tilt the rain box, shake the thunder sheet, then
  perform a storm with all of them at once.
- Built with: layered artwork with real depth, Web Audio sound synthesised live, scroll speed as the input.
- Type: Bodoni Moda, the heavy playbill cut and its text cut, one family. Colour: sulphur, verdigris, lamp black, vermilion, chalk.
- Why: the interaction is how the real machine worked, and the history still stands if the effects are removed.
- Risk: most assets of the three. The sea must be cut into clean layers, and sound must be opt-in and good.

## B. Slack - `b.png`
- Idea: the whole page is one piece of rope that ties itself as you scroll.
- Signature: drag the rope and the knot tightens while the headline squeezes from ultra-wide to narrow.
- What the visitor does: grab the rope anywhere, pull knots tight, shake them loose, and at the end tie one freehand.
- Built with: real-time 3D rope in Three.js, rope physics, variable-width type.
- Type: Anybody, a variable width family. Colour: work-jacket blue, orange, chalk.
- Risk: every knot must be topologically right, and rope sliding through itself is the hard part. Lightest page to load.

## C. Now / Later - `c.png`
- Idea: the sun is your scrollbar.
- Signature: words built on a wall cast shadows that spell a different word, and it changes as the afternoon passes.
- What the visitor does: drag the sun across the sky, and type a word of their own to see it built and shadowed.
- Built with: one light and shadow shader, type only, almost no image files.
- Type: Gasoek One with Schibsted Grotesk. Colour: sunlit pink and violet shade, then whatever the hour does to them.
- Risk: thinnest content. It could feel like one very good trick repeated.

## If two get built
- Widest range: A and B. Handmade scenery against clean 3D; sound and history against physics and play; serif against
  stretched sans; dark sea and sulphur against flat blue. They share almost no technique.
- A and C is second: both are moods driven by scrolling, so they overlap more. B and C are both flat colour and big sans type.
- Order: A first, B second. One at a time.
- Folder names once picked: `C:\dev\storm-by-hand`, `C:\dev\slack`, `C:\dev\now-later`.
