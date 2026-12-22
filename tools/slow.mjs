// Does the iron sheet still answer a thumb on a slow phone? node tools/slow.mjs [url] [throttle]
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), out = [];
for (const rate of (process.argv[3] || '1,6').split(',').map(Number)) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(); await p.goto((process.argv[2] || 'http://127.0.0.1:4322/') + '#debug'); await p.waitForSelector('.is-loaded');
  await p.evaluate(() => { const s = window.__storm, x = s.box.thunder, y = x.top + .4 * Math.max(0, x.h - innerHeight); s.lenis.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); }); await p.waitForTimeout(1200);
  const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate }); await p.waitForTimeout(800);
  const r = await p.locator('#sheet').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .7, n0 = await p.evaluate(() => { window.__n = 0; const f = () => { window.__n++; requestAnimationFrame(f); }; f(); return window.__storm.iron.claps; }), t0 = Date.now();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  while (Date.now() - t0 < 3000) { const t = (Date.now() - t0) / 1000; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + Math.sin(t * Math.PI * 2 * 2.2) * 85, y }] }); await new Promise((q) => setTimeout(q, 16)); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); out.push({ rate, claps: await p.evaluate(() => window.__storm.iron.claps) - n0, fps: Math.round(await p.evaluate(() => window.__n) / ((Date.now() - t0) / 1000)) }); await c.close();
}
console.log(JSON.stringify(out)); await b.close();
