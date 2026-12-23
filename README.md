# Storm by Hand

![A paper-cut storm: the crank turns, the waves rise, the clouds run in and the title starts to lean](portfolio/storm-loop.webp)

A one-page site about how theatres made weather before loudspeakers. Your scroll is the crank of a stage machine. Turn it slowly and
the paper sea rolls. Turn it fast and clouds run in on strings, it rains, lightning drops on a wire and the title blows off the stage.
Let go and it all dies down.

After the sea come four real machines you can work yourself: a wind drum, a rain box, an iron thunder sheet and a wooden run for
thunderballs. Then you get all of them at once. Push wind, rain and thunder far enough and the painted sky comes down, with the
machines still working behind it. The page ends on a playbill of your performance.

This is a self-initiated piece, not client work.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm start
```

Then open http://localhost:4322. For working on it, `npm run dev` serves http://localhost:4321 and reloads as you edit.

## What to try

| Where | Do this |
|---|---|
| Anywhere | Scroll. Speed counts, so a quick flick is a gust |
| The sea | Drag the crank handle round, or hold it down. Keep going until the title blows away |
| Wind drum | Drag the drum. The counter shows how many slats a second hit the canvas |
| Rain box | Tip either end, then swap the peas for shot |
| Thunder sheet | Grab the bottom edge and shake |
| Your storm | Hold <kbd>W</kbd> for wind and <kbd>R</kbd> for rain, tap <kbd>T</kbd> for thunder. Or press "Play it for me" |

The machines also work with touch and with the arrow keys. Two switches in the corner turn off the sound and the motion. The calm version
has a still sea, plain scrolling and no flashes. Browsers keep a page silent until the first click, tap or key, so the sound starts there.

## How it was made

**The artwork** started as flat sheets of paint texture from an image model, Z-Image-Turbo, run on one PC. The model made paint and
nothing else: no scene, object or letter. Python scripts in [`tools/`](tools) then draw, tear, paint and shade every wave, sail, machine
and letter from those sheets. The sheets are too big to keep here, so the scripts are for reading; the finished pieces are in
[`public/art`](public/art).

**The stage** is one canvas and a small WebGL2 sprite renderer written for this page, [`src/gl.js`](src/gl.js). It bends paper, casts soft
shadows and grows a paper grain at the resolution of your screen. The words are ordinary HTML on top.

**The motion** comes from one number, the wind force from 0 to 12. It sets the waves, clouds, rain, lightning, the lean of the headlines
and the sound. GSAP keeps the clock and Lenis smooths the scroll. The rain grains, the iron sheet and the balls are small physics loops.

**The sound** is made in the browser from noise and a few oscillators, [`src/sound.js`](src/sound.js). There are no recordings.

**Without a graphics card** the processor has to paint every dot, and the page notices that when it opens. It then paints solid card front to back so nothing
hidden is painted twice, presses the paper grain into each piece once, and on large screens uses fewer dots while things move and all of
them when they settle.

**The download** is about 0.9 MB for the first screen on a phone, 1.7 MB on an ordinary computer screen and 4.3 MB on a 4K one. There are three sets
of drawings, and each visitor gets the smallest one their screen can show. The machines come with the first scroll. About half of every
wave is always behind another wave or outside the picture, so those parts are left plain, which halves the size of the waves.
[`tools/seen.py`](tools/seen.py) works out which parts, and [`tools/seen.mjs`](tools/seen.mjs) paints them magenta and checks that no
magenta ever reaches the screen.

The design notes, with colours, type sizes and motion rules, are in [`DIRECTION.md`](DIRECTION.md).

## Put it online

`npm run build` writes the finished site to `dist`. It is plain files, made to sit at the root of its own address.

On Vercel, import the repository and keep the suggested settings. A shared link needs the full address to show its picture. A build on Vercel
knows that address by itself, as long as system environment variables are switched on in the project settings. For a domain of your own or
another host, fill in `SITE` at the top of [`vite.config.js`](vite.config.js). [`vercel.json`](vercel.json) lets browsers keep the
drawings, code and fonts for a year, so a second visit downloads almost nothing. The drawings carry a stamp of their contents, so a changed one is fetched again.

The picture itself is [`public/share.jpg`](public/share.jpg), and `node tools/share.mjs` takes new ones.

## Checks

[`tools/play.mjs`](tools/play.mjs) opens the page in Chrome and works every machine by mouse, wheel, touch and keyboard. It also covers the odd
cases, such as a lost graphics context, a middle-button drag or a window moved to a sharper screen.

```sh
npm start                                                   # leave this running
node tools/play.mjs http://localhost:4322/                  # everything, with the graphics card
node tools/play.mjs http://localhost:4322/ sheet,storm nocard  # some of it, painted by the processor
node tools/seen.mjs http://localhost:4322/                  # the parts of the waves left plain never show
node tools/listen.mjs                                       # how loud a visit is, scene by scene (needs ffmpeg)
```

These need Chrome installed. They have been run on Windows with Chrome only.

## Credits

- Typeface: [Bodoni Moda](https://github.com/indestructible-type/Bodoni), SIL Open Font License 1.1. The cut-out letters are drawn from it too
- [GSAP](https://gsap.com), under its own [standard licence](https://gsap.com/standard-license). It is free to use, but it is not open source
- [Lenis](https://github.com/darkroomengineering/lenis), MIT
- [Vite](https://vite.dev), MIT, and [Playwright](https://playwright.dev), Apache 2.0, for building and testing
- Paint textures generated with Z-Image-Turbo, whose weights are Apache 2.0
- Built with Claude Code

Every asset and where it came from is listed in [`SOURCES.csv`](SOURCES.csv). The history on the page is sourced at the foot of the page
itself. The famous count of eighty-six thunderballs comes to us second hand, and the page says so.

No licence has been chosen for the code and artwork in this repository yet, so the usual copyright applies.
