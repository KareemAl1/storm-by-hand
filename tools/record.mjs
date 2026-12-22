// Frame-exact recordings of the running site. node tools/record.mjs tour|loop|phone out.mp4 [url] [workers] [fps] [from] [to]
// The page runs on a stepped clock with seeded randomness, so several browsers can each film a part of the same take.
import { chromium } from 'playwright-core'; import { spawn, spawnSync } from 'node:child_process'; import { mkdirSync, writeFileSync, rmSync } from 'node:fs'; import { dirname } from 'node:path';
const [, , kind = 'tour', out = 'shots/tour.mp4', url = 'http://127.0.0.1:4322/', workers = '3', fps = '60', from = '0', to = ''] = process.argv, FPS = +fps, N = +workers; mkdirSync(dirname(out), { recursive: true });
const SIZE = { tour: [1440, 900, 1], loop: [1600, 1000, 1], phone: [390, 844, 2] }[kind];
const setup = () => {
  let t = 1000, q = [], id = 0, s = 7; const base = 1.76e12; performance.now = () => t; Date.now = () => base + t; Object.defineProperty(Event.prototype, 'timeStamp', { get: () => t });
  window.requestAnimationFrame = (f) => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); };
  Element.prototype.setPointerCapture = () => {}; Element.prototype.releasePointerCapture = () => {};
  window.__seed = () => { Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }; window.__tick = (ms) => { t += ms; const r = q; q = []; for (const [, f] of r) f(t); };
};
// The take: what a visitor's hand does at time T (seconds). Everything goes through real events on the page.
const director = (kind) => {
  const st = window.__storm, touch = kind === 'phone', dot = document.createElement('div'); dot.style.cssText = `position:fixed;z-index:99;left:0;top:0;width:26px;height:26px;margin:-13px;border-radius:50%;pointer-events:none;border:3px solid #f3efe2;background:rgb(20 18 14/.55);opacity:0`; if (kind !== 'loop') document.body.append(dot);
  let px = innerWidth * .62, py = innerHeight * .55, held = null; const $ = (q) => document.querySelector(q), mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; };
  const ev = (el, n) => el.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 5, button: 0, clientX: px, clientY: py, pointerType: touch ? 'touch' : 'mouse', isPrimary: true }));
  const move = (x, y, k = .16) => { px += (x - px) * k; py += (y - py) * k; if (held) ev(held, 'pointermove'); }, down = (el) => { if (held) return; held = el; ev(el, 'pointerdown'); }, up = () => { if (!held) return; const h = held; held = null; ev(h, 'pointerup'); };
  const top = (id, q = 0) => { const b = st.box[id]; return b.top + q * Math.max(0, b.h - innerHeight); };
  let y = 0; const scroll = (a, b, u) => { const e = u * u * (3 - 2 * u); y = a + (b - a) * e; st.lenis.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); };
  const S = []; let T0 = 0, Y = 0; const beat = (d, f, o = {}) => { S.push({ a: T0, b: T0 + d, f, ...o }); T0 += d; }, go = (id, q, d) => { const a = Y, b = top(id, q); Y = b; beat(d, (u) => scroll(a, b, u)); };
  const circle = (sel, rate, r = .36) => { let a = null; return (u, dt, first) => { const el = $(sel), [x, yy, w] = mid(el); if (first) { a = st.wind.angle + (sel === '#drum' ? 0 : 0); px = x + Math.cos(a) * w * r; py = yy + Math.sin(a) * w * r; down(el); } a += rate(u) * dt; px = x + Math.cos(a) * w * r; py = yy + Math.sin(a) * w * r; ev(el, 'pointermove'); }; };
  const reach = (sel, d, fx = .5, fy = .5) => beat(d, () => { const r = $(sel).getBoundingClientRect(); move(r.left + r.width * fx, r.top + r.height * fy, .13); }, { show: 1 });
  if (kind === 'loop') { const storm = (d) => beat(d, circle('#crank', (u) => 3 + 27 * Math.min(1, u * 2.2)), { show: 1 }); beat(1, () => {}); storm(5.2); beat(8.4, () => up()); storm(6); beat(.3, () => up()); }   // two storms, so the loop can start and end on a lightning flash
  else {
    beat(1.6, () => {}); reach('#crank', .7, .75, .6); beat(touch ? 4.2 : 4.6, circle('#crank', (u) => 3 + 27 * Math.min(1, u * 1.6)), { show: 1 }); beat(2.4, () => up(), { show: 0 });
    go('wind', .3, 3.6); reach('#drum', .5, .72, .3); beat(3, circle('#drum', (u) => 4 + 15 * u, .33), { show: 1 }); beat(.6, () => up());
    go('rain', .12, 3); reach('#box', .5, .9, .5); { let y0 = 0; beat(4, (u, dt, first) => { const el = $('#box'); if (first) { y0 = py; down(el); } move(px, y0 + Math.sin(u * Math.PI * 3) * innerHeight * .16, .3); }, { show: 1 }); } beat(.3, () => up()); go('rain', .75, 1.8);
    go('thunder', .1, 2.8); reach('#sheet', .5, .5, .78); { let x0 = 0; beat(2.8, (u, dt, first) => { const el = $('#sheet'); if (first) { x0 = px; down(el); } move(x0 + Math.sin(u * Math.PI * 9) * (touch ? 90 : 190) * Math.min(1, u * 3), py, .45); }, { show: 1 }); } beat(1.3, () => up());
    go('run', .06, 3); beat(4.2, () => {}); go('dennis', 0, 2.2); beat(1.6, () => {}); go('play', .3, 3.4); reach('#auto', .7); beat(.2, (u, dt, first) => { if (first) $('#auto').click(); }, { show: 1 }); beat(22, () => {}); go('bill', touch ? .3 : .45, 2.6); beat(2.2, () => {}); go('credits', 1, 2.6); beat(1.4, () => {});
  }
  window.__len = T0; let cur = -1, op = 0; window.__step = (T, dt) => { const i = S.findIndex((s) => T >= s.a && T < s.b); if (i >= 0) { const s = S[i]; s.f((T - s.a) / (s.b - s.a), dt, i !== cur); cur = i; op += ((s.show ? 1 : 0) - op) * .15; } dot.style.opacity = op; dot.style.transform = `translate(${px}px,${py}px) scale(${held ? .8 : 1})`; };
};
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] }), errs = [], t00 = Date.now();
const film = async (k) => {
  const [w, h, dpr] = SIZE, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: dpr === 2, hasTouch: dpr === 2 }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.addInitScript(setup);
  await p.goto(url + '#debug'); await p.waitForSelector('.is-loaded', { timeout: 30000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600); await p.evaluate(director, kind);
  const cdp = await c.newCDPSession(p), len = await p.evaluate(() => window.__len), a = +from, z = to ? Math.min(+to, len) : len, total = Math.round((z - a) * FPS), f0 = Math.round(a * FPS) + Math.round(total * k / N), f1 = Math.round(a * FPS) + Math.round(total * (k + 1) / N), part = `${out}.${k}.mp4`;
  await p.evaluate(() => { window.__seed(); }); const sub = Math.max(1, Math.round(60 / FPS)), dt = 1 / FPS / sub;
  const run = (i, n) => p.evaluate(([i, n, sub, dt]) => { for (let j = i; j < i + n; j++) for (let s = 0; s < sub; s++) { window.__step((j * sub + s) * dt, dt); window.__tick(dt * 1000); } }, [i, n, sub, dt]);
  for (let i = 0; i < f0; i += 60) await run(i, Math.min(60, f0 - i));
  if (f0) await p.waitForTimeout(900);   // let CSS fades that began during the run-up finish
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = f0; i < f1; i++) { await run(i, 1); const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await c.close(); return part;
};
const parts = await Promise.all(Array.from({ length: N }, (_, k) => film(k))); await b.close();
writeFileSync(`${out}.txt`, parts.map((p) => `file '${p.split('/').pop()}'`).join('\n')); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-i', `${out}.txt`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
for (const p of [...parts, `${out}.txt`]) rmSync(p); console.log(out, `${((Date.now() - t00) / 1000).toFixed(0)}s`, 'errors', JSON.stringify([...new Set(errs)].slice(0, 5)));
