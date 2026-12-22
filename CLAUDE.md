# Storm by Hand

The first showcase site: a fresh, original, motion-led website that shows what this workstation can make. Not the owner's portfolio, not a client site.

- Workflow: the `creative-web-director` skill. Load the `gsap-*` skills and `lenis` before writing motion code.
- Run: `npm start` (production build, then http://localhost:4322). Work: `npm run dev` (http://localhost:4321).
- Check: `node tools/look.mjs` (stills), `tools/play.mjs` (every control, sizes, both motion versions, real wheel and touch input, frame rate), `tools/contrast.mjs` (words against the paint, add `calm` for the calm version), `tools/calm.mjs` (first screen in both versions), `tools/clouds.mjs` (clouds near the words), `tools/record.mjs` (films).
  Failed checks exit with 1. The `sound` job needs the dev server, the rest run on the build. Scroll checks must turn a real wheel, not set the position by script.
- Two versions: this PC has Windows animation effects off, so Chrome and Lighthouse get the calm version here. For the full one, use the "Full motion" switch, or start Chrome with `--force-prefers-no-reduced-motion`.
  Add `#debug` to the address to reach `window.__storm` in a built page.
- Art: `tools/.venv/Scripts/python.exe tools/build_*.py`, then `tools/publish_art.py`. Never edit `public/art` by hand.
- Status and next step: `WORKLOG.md`. Concepts: `CONCEPTS.md` (A is this site; B is site two, not started). Design: `DIRECTION.md`. References: `REFERENCES.md`. Asset licences: `SOURCES.csv`.
- Ask first: publishing, deploying, pushing, purchases, trials, paid generators, uploading assets, commits.
- Copy: no em dashes. No invented clients, quotes, awards or statistics. Every historical claim needs a source in `REFERENCES.md`.
- References are for principles only. Never copy a site's design, code or artwork.
- ComfyUI on 127.0.0.1:8188 belongs to another session: check `/queue` first, never stop or restart it, no Wan or TRELLIS.2
  runs while it has jobs or Roblox Studio is in use. Never delete or move model files.
- Keep usage lean: at most three helper agents over the whole project, no workflows. Run independent slow steps in parallel.
