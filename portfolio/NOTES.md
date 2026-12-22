# Storm by Hand: build notes

A self-initiated showcase, not client work. It has not been published.

**What it is.** One page about how theatres made weather before loudspeakers. You turn a crank and the paper sea becomes a storm. Let
go and it dies down. Four real stage machines follow (wind drum, rain box, thunder sheet, thunder run), then you play all of them at
once. Push wind, rain and thunder far enough and the painted sky comes down, with the machines still working behind it. The page then prints
a playbill of your performance.

**The idea in one line.** Scroll speed is the speed of the crank, and one number, wind force from 0 to 12, runs everything on the page:
waves, clouds, rain, lightning, the lean of every headline, and the sound.

**How it was made**
- Paint: flat sheets of paint texture generated on one PC with Z-Image-Turbo. No scene, object or letter was generated.
- Scenery: Python scripts draw, tear, paint and shade every wave, sail, machine and letter from those sheets.
- Stage: a small WebGL2 sprite renderer written for the page. It bends paper, casts soft shadows and draws one canvas.
- Motion: GSAP for the clock, headline splitting and the self-playing storm. Lenis for scroll. The rain grains, iron sheet and balls are
  small physics loops.
- Sound: synthesised in the browser from noise and oscillators. Off until asked for.
- History: each claim is sourced in the footer. The count of 86 thunderballs is second hand and the page says so.

**Two versions.** With reduced motion set on the computer, the page opens calm: still sea, plain scrolling, no flashes. A switch in the corner
and a line in the opening scene turn the full version on, and the page remembers it.

**How to try it.** Drag the handle round fast until the title blows off. Shake the iron sheet. In the finale, hold W and R and
tap T until something gives.

**Who did what.** Concept, art scripts, code and copy were made with Claude Code from the owner's brief. One independent design review shaped the
finale. The owner should edit this line so it is true for the portfolio.

**Files here**
- `hero.png` and `hero.webp`: the calm hero, 2880 x 1800.
- `finale.webp`: the sky down and the machines behind it.
- `storm-loop.mp4` and `storm-loop.webm`: a hurricane dies down to calm, then the crank brings it back. 12 seconds, 1280 x 800, no audio
  track. It starts and ends on the same kind of lightning flash, so it loops without a visible cut. Use `hero.webp` as its poster image.
