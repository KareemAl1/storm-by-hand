# Storm by Hand

The first showcase site: a fresh, original, motion-led website that shows what this workstation can make. Not the owner's portfolio, not a client site.

- Workflow: the `creative-web-director` skill. Load the `gsap-*` skills and `lenis` before writing motion code.
- Run: `npm start` (production build, then http://localhost:4322). Work: `npm run dev` (http://localhost:4321).
- Check: `node tools/look.mjs` (stills), `tools/play.mjs` (every control, sizes, both motion versions, real wheel and touch input, frame rate), `tools/contrast.mjs` (words against the paint, add `calm` for the calm version), `tools/calm.mjs` (first screen in both versions), `tools/clouds.mjs` (clouds near the words), `tools/record.mjs` (films).
  Failed checks exit with 1. The `sound` job needs the dev server, the rest run on the build. Scroll checks must turn a real wheel, not set the position by script.
- Owner's decisions, 2026-12-22: the page always opens in full motion, whatever the system setting says, and sound is on from the start. Keep both. The two switches turn them off for the current visit only (`sessionStorage`).
  Browsers keep sound silent until the first click, tap or key; scrolling does not count. Playwright's `evaluate` and `waitForSelector` do count as a gesture, so a sound check must ask the page through CDP (see `soundOn`).
  Add `#debug` to the address to reach `window.__storm` in a built page.
- Art: `tools/.venv/Scripts/python.exe tools/build_*.py`, then the same with `ART=l` for the large set, then `tools/publish_art.py`. Never edit `public/art` by hand. Three sizes: `m` phones, standard, `l` for screens over 1300 real pixels tall.
- Judge sharpness at 2560x1300 with pixel ratio 1.5 (the owner's 4K screen) and in a narrow window on it, never only at 1440x900 with ratio 1. `sharp` in `tools/play.mjs` checks the sizes.
- Status and next step: `WORKLOG.md`. Concepts: `CONCEPTS.md` (A is this site; B is site two, not started). Design: `DIRECTION.md`. References: `REFERENCES.md`. Asset licences: `SOURCES.csv`.
- Ask first: publishing, deploying, pushing, purchases, trials, paid generators, uploading assets, commits.
- Copy: no em dashes. No invented clients, quotes, awards or statistics. Every historical claim needs a source in `REFERENCES.md`.
- References are for principles only. Never copy a site's design, code or artwork.
- ComfyUI on 127.0.0.1:8188 belongs to another session: check `/queue` first, never stop or restart it, no Wan or TRELLIS.2
  runs while it has jobs or Roblox Studio is in use. Never delete or move model files.
- Keep usage lean: at most three helper agents over the whole project, no workflows. Run independent slow steps in parallel.
