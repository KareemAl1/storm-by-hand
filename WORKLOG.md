# Work log

## 2026-12-22
- Done: research, three concepts, one composed key frame each at 1440x900 (local tools only, no paid services, no uploads).
- Decided: recommend A, Storm by Hand. Rejected on the way: a tidy toy-theatre box (childish), great-wave opera sets (cliche).
- Failed: Exa free limit reached after one query. Built-in search used instead.
- Next: owner picks a concept. Then DIRECTION.md (type, spacing, colour, motion), assets, build.
- Scope update, relayed by the workstation session: this is the first of a couple of sites that will later feature in a new
  portfolio. Interaction counts as much as animation, and two concepts may be picked, built one at a time.
- On the pick: rename this folder to the site's own name, then keep a `portfolio/` folder while building (clean hero still,
  short muted loop of the signature moment, honest build notes). Do not start the portfolio or touch TRIVIALAB.

## 2026-12-22, build
- Picked: concept A, Storm by Hand (the owner left the choice to us). Folder renamed to `storm-by-hand`. Concept B is site two: not started, and
  it needs a name other than "Slack".
- Built: hero crank, wind drum, rain box, iron sheet, thunder run, the Dennis quote, the finale you play yourself, a playbill of your run,
  credits with sources. Optional sound, reduced-motion version, no-WebGL version, layouts from 320 to 2560 wide.
- Critique: one independent review (ui-design-critic), the only helper agent used. It scored the concept and hero high and said the ending
  was weaker than the opening. Fixed afterwards:
  - Finale: wind, rain and three claps at full strength bring the painted sky down and show the machines working behind it.
  - Headlines now really lean with the wind. They were inline elements, so the effect had never shown.
  - Losing WebGL no longer hides the text. Shadows no longer end in hard edges. The canvas is pulled tight over the drum.
  - Finale controls leave before the playbill arrives. The rain box catch area tilts with the box, and on phones only its ends catch a
    finger. Two-tone focus ring. The iron sheet comes down from above instead of sliding in.
- Not taken from the critique: fewer type sizes (cut from about 14 to 11, not further).
- Failed on the way: isolated Z-Image waves (looked like stock art, so code cuts the shapes instead); first thunder sound clipped.
- Late fixes, seen in the films: on phones the words passed over the machines while a scene slid in, so they now wait until they are clear.
- Loop: a crossfade between two calm moments showed two ghost ships. It now cuts on a lightning flash (`tools/loopcut.py` finds them).
- Checks: `tools/play.mjs`, `tools/contrast.mjs`, `tools/look.mjs`, `tools/slow.mjs` (iron sheet with the processor slowed 6 times), Lighthouse.
  Contrast was last measured before the late phone fix.
- Lighthouse 13.9.1, production build on this PC. Mobile: performance 95 to 98 over five runs, accessibility, best practices and SEO 100.
  Desktop: 100 in all four.
- Frame rate at 1440x900 on this PC: 156 to 169 a second across the scenes, slowest 5% of frames under 9 ms.
- Films and stills: `tools/record.mjs`, `tools/stills.mjs`. Output in `shots/` and `portfolio/`.
- Not tested: Safari, Firefox, real phones, slower graphics cards, screen readers. Nobody has listened to the sound yet.
- Not done on purpose: no git repository, no publishing, no deployment.
- Next: owner looks at it and listens with sound on. Then small fixes, or start site two.

## 2026-12-22, review fixes
- Asked by the review: dead wheel with reduced motion, a visible motion control, the sound control sitting on the quote mark, a cloud over the
  words on phones.
- Wheel: the smooth scroller stopped the wheel in the calm version. It now exists only in the full version; calm scrolls natively. The old check
  moved the page by script, so it never noticed.
- Motion: one state for script and styles (`src/motion.js`, `data-motion`). Toggle "Full motion" in the corner, a line and button in the calm hero,
  remembered, follows the system setting until the visitor chooses. "Turn the sound on" became the toggle "Sound", so both fit on a phone.
- Corner: the switches fade out while words pass under them. Clouds and the paper seam in the wind scene stay clear of them.
- Clouds: on phones every cloud in the finale stays below the words.
- Found while testing, also fixed: on phones a machine or crank sliding past swallowed swipes and could stop the page (`is-set` in `src/main.js`);
  Thunder showed nothing in the calm version; the calm sails moved on every redraw; a scroll key pressed while the page still glided from the
  wheel was lost in the full version; the invisible corners of the turning crank wheel caught fingers.
- New checks in `tools/play.mjs`: wheel, keysInGlide, touchScroll, jumps, motion, corner, calmBolt, passing (a swipe from every place on the page), turnTouch,
  noglTouch. `tools/contrast.mjs` also measures the calm version and the switches. New `tools/calm.mjs`, `tools/clouds.mjs`.
- Measured on the final build: all jobs pass, no console errors. Contrast: at most 7% of the area behind any text is too close, for a moment, from
  passing rain (the "Peas" and blown-away "Your storm" entries are false alarms). 167 to 171 frames a second at 1440x900; in the iron sheet
  scene 121 with the processor slowed 6 times.
- Contrast, the slowed processor and desktop Lighthouse were measured just before the last two fixes, which only touch keys and hit areas.
- Lighthouse 13.9.1. Full version: mobile performance 90 to 99 over eight runs (96, 94, 93, 96, 97, 94, 99, 90), one earlier run gave 88; desktop
  100. Calm version: mobile 91 to 99 over six runs (99, 96, 96, 91, 99, 96); desktop 100. Accessibility, best practices and SEO 100 everywhere.
- Correction: the Lighthouse scores in the entry above were for the calm version, because Chrome follows this PC's Windows setting.
- Films, stills and the portfolio loop made again.
- Still open: a swipe that starts on a settled crank, drum or box end turns it instead of scrolling (intended). Safari, Firefox, real phones and
  screen readers not tested. Nobody has listened to the sound.
- Next: owner looks at both versions and listens with sound on.

## 2026-12-22, sharper picture, always full motion, sound on
- Asked by the owner: it looks a bit blurry; it should always be full motion with the sound on.
- Why it was blurry: the drawings held 1.2 dots per stage unit and the owner's 4K screen shows about 1.95, so everything was stretched. The canvas
  also had a low dot limit, and gave up dots after a short hiccup without taking them back.
- Drawings in three sizes with the same shapes (`tools/card.py`, `tools/publish_art.py`): phones 1.2 MB, ordinary screens 2.3 MB, large screens
  7.3 MB (more than 1300 real dots tall, a mouse, 8 GB of memory). Paper grain is now drawn at the canvas's own resolution, so card looks like card
  at every size. `src/quality.js` lowers the resolution only after lasting slowness, only if it helps, and raises it again.
- Motion: every visit opens in full. The computer's reduced-motion setting is ignored, on the owner's decision. The switch "Full motion" stays, for
  people who get motion sick, and counts for that visit only.
- Sound: on from the start. Browsers keep a page silent until the first click, tap or key (scrolling does not count), so the switch says "Sound from
  your first click" until then. It swells in, waits until the page is in front, and can be switched off for that visit.
- Failed on the way: a comment inside a one-line shader hid every piece for a short time; the first sound test proved nothing, because Playwright's
  own calls unlock sound (now tested over the Chrome protocol without a gesture); a narrow window on a big screen got the phone drawings.
- One page crash in `touchScroll`, once, with three test groups running together. Not repeated in 17 runs after it, and the cause is not proven.
  Its message named the audio device, so that was tested by killing Chrome's audio process: the page survives, but the sound stayed dead while the
  switch said on. Fixed: it comes back by itself once, after that with the next click.
- A second cause of blur, found last: when the screen's scaling changes under an open page (a window dragged to a 4K monitor, or a page that loads
  out of sight), no resize event says so, and the page kept few dots and the smaller drawings. It now notices, and swaps in the large ones one by one.
- New checks in `tools/play.mjs`: soundOn, sharp, quality. The `sound` job sets the output to full first, since it now starts silent. Loudest mix peaks at 0.75.
- All test jobs pass on the final build, also `touchScroll`. Speed: about 241 frames a second at 1440x900 on the final build, the same at phone size
  and 4K just before the last fixes, slowest 5% of frames 4.3 ms.
  Lighthouse 13.9.1: mobile performance 98 and 99, desktop 100; accessibility, best practices and SEO 100.
- Contrast, one build earlier: at most 10% of the area behind any text is too close, for a moment, from passing peas.
- Films, stills and the portfolio loop made again.
- Not tested: Safari, Firefox, real phones, slower graphics cards, screen readers. The large drawings take roughly half a gigabyte of graphics
  memory (an estimate). Nobody has listened to the sound yet.
- Next: owner looks at it on the 4K screen and listens.
