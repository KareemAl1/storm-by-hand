// The four machines. Each has a layout for wide and narrow stages, its own small physics, and one way to play it.
import { TAU, lerp, clamp, step, isNarrow, hush, flats, shake } from './scenery.js';

/* ---------- wind: a slatted drum under canvas ---------- */
export const windBox = (W) => { if (!isNarrow(W)) { const x = Math.max(350, W * .255); return { x, y: 470, k: 1, pole: x + 410, len: 330 }; } const k = clamp(W / 1030, .43, .64); return { x: Math.max(W * .3, 340 * k + 8), y: 104 + 345 * k, k, pole: Math.max(W * .3, 340 * k + 8) + 392 * k, len: 130 + W * .12 }; };
const RIB = [[1, 1, 1], [.92, .75, .28], [1, 1, 1], [.98, .3, .16], [1, 1, 1], [.92, .75, .28]];
export function drawWind(S, wind, t, shut, o) {
  const { W } = S, b = windBox(W), k = b.k, blow = wind.force / 12, g = flats(S, 'flat_wind', shut), x = b.x - g, y = b.y, px = b.pole - g;
  // ribbons on a mast show the wind the drum is pretending to make
  const up = step(.02, .62, blow);
  S.draw('mast', { x: px - 10 * k, y: 34, w: 24 * k, h: y + 446 * k - 34, tint: [1.5, 1.3, 1.1, 1], sh: [16, 12, 3, .4] });
  for (let i = 0; i < 6; i++) { const q = i * 1.7, r = lerp(1.5 - i * .03, -.04 + i * .015, up) + Math.sin(t * (1.6 + blow * 5) + q) * (.02 + .07 * blow) * (o.still ? 0 : 1);
    S.draw('ribbon', { x: px + 8 * k, y: 56 + i * (isNarrow(W) ? 30 : 40), w: b.len * (1 - (i % 3) * .1), h: isNarrow(W) ? 20 : 27, ay: .5, r, flex: [6 + 30 * blow, -t * (3 + 17 * blow) + q, 6 + blow * 3, 2], bow: 30 * up * (1 - blow), tint: [...RIB[i], 1], sh: [14, 16, 2.6, .3] }); }
  drawDrum(S, wind, x, y, k, o);
}
export function drawDrum(S, wind, x, y, k, o, lit) {
  const at = { x, y, ax: .5, ay: .5, tint: lit }, blow = wind.force / 12;
  S.draw('drum', { ...at, w: 660 * k, h: 660 * k, r: wind.angle, sh: [26, 22, 4, .42] });
  S.draw('frame', { x, y: y - 8 * k, tint: lit, ax: .5, ay: 0, w: 620 * k, h: 470 * k, sh: [20, 16, 3.4, .42] });
  S.draw('canvas', { ...at, ay: .45, w: 720 * k, h: 800 * k, flex: [(.3 + blow * 2.2) * k, o.still ? 0 : wind.angle * 16, 9, 0], sh: [18, 16, 3, .4] });
  S.draw('crank_arm', { x, y, tint: lit, ax: .162, ay: .5, w: 250 * k, h: 90 * k, r: wind.angle, sh: [14, 14, 2.6, .45] });
}
export const windHit = (W) => { const b = windBox(W), r = 335 * b.k; return { x: b.x - r, y: b.y - r, w: r * 2, h: r * 2 }; };

/* ---------- rain: something dry in a long box ---------- */
export const FILL = { peas: { i: 0, n: 62, r: 13.5, e: .32, strip: [6, 150, 1.25] }, shot: { i: 1, n: 104, r: 8.5, e: .22, strip: [3.4, 96, 1.9] }, large: { i: 2, n: 34, r: 18, e: .42, strip: [0, 0, 1.6] } };
export const rain = { fill: 'peas', tilt: 0, want: 0, grab: null, level: 0, heat: 0, secs: 0, onHit: null };
const boxOf = (W) => isNarrow(W) ? { x: W * .5, y: 655, w: Math.max(620, Math.min(1000, W * 1.36)), k: Math.min(.69, (W * .94) / Math.max(620, Math.min(1000, W * 1.36))) } : { x: W * .655, y: 690, w: 1060, k: Math.min(.87, W * .58 / 1060) };
let grains = [], drops = [], boxW = 0, fillNow = '';
const BH = 210, IN = { l: 42, t: 34, b: 176 };
const ledges = (w) => { const n = Math.round(w / 118), o = []; for (let i = 0; i < n; i++) o.push([lerp(120, w - 120, i / (n - 1)), i % 2 ? 72 : 122, i % 4 < 2 ? .3 : -.3]); return o; };
let pegs = [];
function pour(w) { const f = FILL[rain.fill]; boxW = w; fillNow = rain.fill; pegs = ledges(w); grains = Array.from({ length: Math.round(f.n * (w / 1060)) }, () => ({ x: lerp(60, w - 60, Math.random()), y: IN.t + 10 + Math.random() * 70, vx: 0, vy: 0, a: Math.random() * TAU })); }
function sift(dt) {
  const f = FILL[rain.fill], R = f.r, G = 2300, gx = Math.sin(rain.tilt) * G * 1.5, gy = Math.cos(rain.tilt) * G, n = 3, h = dt / n; let hit = 0;
  const knock = (v) => { if (v > 55) { hit += v; rain.onHit?.(rain.fill, clamp(v / 700)); } };
  for (let s = 0; s < n; s++) {
    for (const p of grains) {
      p.vx = (p.vx + gx * h) * .999; p.vy += gy * h; p.x += p.vx * h; p.y += p.vy * h;
      if (p.x < IN.l + R) { p.x = IN.l + R; if (p.vx < 0) { knock(-p.vx); p.vx *= -f.e; } } else if (p.x > boxW - IN.l - R) { p.x = boxW - IN.l - R; if (p.vx > 0) { knock(p.vx); p.vx *= -f.e; } }
      if (p.y > IN.b - R) { p.y = IN.b - R; if (p.vy > 0) { knock(p.vy); p.vy *= -f.e; p.vx *= .992; } } else if (p.y < IN.t + R) { p.y = IN.t + R; if (p.vy < 0) p.vy *= -f.e; }
      for (const [lx, ly, la] of pegs) { const c = Math.cos(la), sn = Math.sin(la), dx = p.x - lx, dy = p.y - ly, u = clamp(dx * c + dy * sn, -42, 42), qx = dx - u * c, qy = dy - u * sn, d = Math.hypot(qx, qy), m = R + 7; if (d < m && d > .001) { const nx = qx / d, ny = qy / d, vn = p.vx * nx + p.vy * ny; p.x += nx * (m - d); p.y += ny * (m - d); if (vn < 0) { knock(-vn * .8); p.vx -= (1 + f.e) * vn * nx; p.vy -= (1 + f.e) * vn * ny; } } }
    }
    for (let i = 0; i < grains.length; i++) for (let j = i + 1; j < grains.length; j++) { const a = grains[i], b = grains[j], dx = b.x - a.x; if (dx > 2 * R || dx < -2 * R) continue; const dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 2 * R && d > .001) { const nx = dx / d, ny = dy / d, q = (2 * R - d) / 2, vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * q; a.y -= ny * q; b.x += nx * q; b.y += ny * q; if (vn < 0) { const e = vn * .6; a.vx += e * nx; a.vy += e * ny; b.vx -= e * nx; b.vy -= e * ny; } } }
  }
  for (const p of grains) p.a += (p.vx / R) * dt;
  return hit;
}
export function stepRain(W, dt, p, o) {
  const b = boxOf(W); if (boxW !== b.w || fillNow !== rain.fill) pour(b.w);
  const base = o.still ? 0 : Math.sin(p * TAU * 1.5) * .3, to = rain.grab ?? (rain.key ?? base); rain.tilt += (to - rain.tilt) * (1 - Math.exp(-dt / .11));
  const hit = sift(dt); rain.heat = clamp(rain.heat + hit / (190 * grains.length)) * Math.exp(-dt / .55); rain.level += (clamp(rain.heat * 1.5) - rain.level) * (1 - Math.exp(-dt / (rain.heat > rain.level ? .12 : .5))); if (rain.level > .15) rain.secs += dt;
}
export function drawFall(S, t, dt, level, fill, floor, o = {}) {
  const { W } = S, f = FILL[fill], n = isNarrow(W) ? 46 : 120, lean = Math.tan(o.slant ?? .075); while (drops.length < 120) { const i = drops.length; drops.push({ q: (i * .618034) % 1, z: Math.random(), s: .8 + ((i * .37) % 1) * .5, on: 0, a: i }); }
  for (let i = 0; i < n; i++) { const d = drops[i]; if (o.still) { d.on = level > .1 && i % 2; d.z = (i * .377) % 1; } else { d.z += dt * f.strip[2] * d.s; if (d.z > 1) { d.z -= 1; d.on = Math.random() < level * 1.15 ? 1 : 0; d.q = Math.random(); } } if (!d.on) continue;
    const x = lerp(-60 - lean * 400, W + 20, d.q) + d.z * (floor + 220) * lean, y = lerp(-220, floor, d.z), a = hush(x, y + 60); if (a < .02) continue;
    if (fill === 'large') S.draw('grain', { x, y: y + 60, w: 30 * d.s, h: 30 * d.s, ax: .5, ay: .5, r: t * 5 + i, uv: [2 / 3, 0, 1 / 3, 1], tint: [1.3, 1.25, 1.15, a], sh: [9, 12, 2, .3 * a] });
    else S.draw('strip', { x, y, w: f.strip[0] * d.s, h: f.strip[1] * d.s, r: -(o.slant ?? .075), tint: [1, 1, 1, .92 * a], sh: [7, 6, 1.4, .24 * a] }); }
}
export function drawRain(S, t, dt, shut, o) {
  const { W } = S, b = boxOf(W), g = flats(S, 'flat_rain', shut, isNarrow(W) ? 1 : -1), k = b.k, x = b.x + g;
  drawFall(S, t, dt, rain.level * shut, rain.fill, 1010, o);
  drawBox(S, x, b.y, k, Math.max(1010 - b.y, 100));
}
// the finale keeps the box working behind the cloth: same grains, no sound of their own
export function churn(W, dt, tilt) { const b = boxOf(W); if (boxW !== b.w || fillNow !== rain.fill) pour(b.w); rain.tilt += (tilt - rain.tilt) * (1 - Math.exp(-dt / .11)); const h = rain.onHit; rain.onHit = null; if (dt) sift(dt); rain.onHit = h; }
export function drawBox(S, x, y, k, leg, lit) {
  const f = FILL[rain.fill], w = boxW, c = Math.cos(rain.tilt), s = Math.sin(rain.tilt), at = (u, v) => [x + ((u - w / 2) * c - (v - BH / 2) * s) * k, y + ((u - w / 2) * s + (v - BH / 2) * c) * k];
  S.draw('trestle', { x, y: y - 10 * k, ax: .5, w: 330 * k, h: leg, tint: lit, sh: [24, 18, 3.6, .42] });
  const box = { x, y, ax: .5, ay: .5, w: w * k, h: BH * k, r: rain.tilt, tint: lit }; S.draw('box_back', { ...box, sh: [26, 26, 4, .45] });
  for (const [lx, ly, la] of pegs) { const [X, Y] = at(lx, ly); S.draw('ledge', { x: X, y: Y, ax: .5, ay: .5, w: 100 * k, h: 24 * k, tint: lit, r: rain.tilt + la, sh: [5, 7, 1.6, .5] }); }
  const d = f.r * 2 * k * 64 / (2 * [24, 22, 27][f.i]); for (const p of grains) { const [X, Y] = at(p.x, p.y); S.draw('grain', { x: X, y: Y, ax: .5, ay: .5, w: d, h: d, uv: [f.i / 3, 0, 1 / 3, 1], tint: lit, r: p.a * .5, sh: [4, 6, 1.4, .5] }); }
  S.draw('box_front', { ...box, sh: [10, 12, 2.4, .5] });
}
export const rainHit = (W) => { const b = boxOf(W); return { x: b.x - b.w * b.k / 2, y: b.y - 150 * b.k, w: b.w * b.k, h: 300 * b.k }; };

/* ---------- thunder: an iron sheet on a batten ---------- */
export const iron = { q: 0, v: 0, grab: null, heat: 0, claps: 0, last: 0, lastFlash: 0, peak: 0, onClap: null };
export const ironBox = (W) => isNarrow(W) ? { x: W * .6, y: 84, k: clamp(W / 830, .555, .64) } : { x: W * .68, y: 44, k: .96 };
export function clap(S, t, amt, o = {}) { iron.claps++; iron.last = t; iron.heat = Math.min(1.4, iron.heat + .55 * amt); iron.onClap?.(amt); if (!o.still && amt > .45 && t - iron.lastFlash > 1.3) { iron.lastFlash = t; S.flash = .55 + .3 * amt; } }
export function stepIron(S, t, dt, dScroll, o) {
  const tight = iron.grab !== null, k = tight ? 420 : 62, c = tight ? 24 : 1.9, before = iron.v;
  iron.v += (-k * (iron.q - (iron.grab ?? 0)) - c * iron.v) * dt + (o.still ? 0 : clamp(dScroll, -70, 70) * 3.4); iron.q = clamp(iron.q + iron.v * dt, -330, 330); iron.peak = Math.max(iron.peak * Math.exp(-dt / .25), Math.abs(iron.v));
  if (Math.sign(before) !== Math.sign(iron.v) && iron.peak > 520 && t - iron.last > .3) { clap(S, t, clamp(iron.peak / 2100, .25, 1), o); iron.peak = 0; }
  iron.heat = Math.min(1.4, iron.heat + Math.min(1, Math.abs(iron.v) / 2200) * dt * 1.5) * Math.exp(-dt / 1.15); shake.v = Math.max(shake.v, iron.heat);
}
export function drawIron(S, t, shut, o) {
  const { W } = S, b = ironBox(W), k = b.k, g = flats(S, 'flat_iron', shut), jx = o.still ? 0 : Math.sin(t * 67) * iron.heat * 5, x = b.x + jx, fly = -(g > 0 ? 1080 * Math.pow(1 - shut, .8) : 0), by = b.y + fly, heat = o.still ? 0 : iron.heat;
  for (const q of [-190, 190]) S.draw('strip', { x: x + q * k, y: -60, w: 5, h: Math.max(1, by + 80), tint: [.8, .8, .8, 1] });
  const sq = Math.abs(iron.q) / 330; S.draw('sheet', { x, y: by + 24 * k, ax: .5, w: 440 * k, h: (930 - sq * 60) * k, bow: iron.q * k, flex: [(heat * 34 + Math.min(26, Math.abs(iron.v) * .012)) * k, -t * 34, 11, 3], tint: [.76 + heat * .24, .78 + heat * .24, .82 + heat * .24, 1], sh: [34, 22, 4.4, .75] });
  S.draw('batten', { x, y: by, ax: .5, w: 520 * k, h: 50 * k, sh: [10, 14, 2.6, .6] });
}
export const ironHit = (W) => { const b = ironBox(W); return { x: b.x - 230 * b.k, y: b.y, w: 460 * b.k, h: 960 * b.k }; };

/* ---------- the thunder run: iron balls down a stepped channel ---------- */
const N = 86, GAP = .088; export const run = { t: -1, done: 0, onThud: null, heat: 0 };
const runPath = (W) => {
  if (!isNarrow(W)) { const n = Math.max(6, Math.round(W / 232)), w = (W + 140) / n, d = Math.min(82, 540 / n), st = []; for (let i = 0; i < n; i++) st.push({ x0: -80 + i * w, x1: -80 + (i + 1) * w, y: 372 + i * d, dir: 1 }); return { st, d, r: 21, v: 440, w }; }
  const n = Math.max(3, Math.round(W / 170)), w = (W + 40) / n, d = 42, st = []; for (let i = 0; i < n; i++) st.push({ x0: -50 + i * w, x1: -50 + (i + 1) * w, y: 520 + i * d, dir: 1 }); for (let i = 0; i < n; i++) st.push({ x0: W + 40 - i * w, x1: W + 40 - (i + 1) * w, y: 520 + (n + 1.6 + i) * d, dir: -1 }); return { st, d, r: 14, v: 300, w };
};
// the channel starts low enough for the balls to pass clear of the words, wherever the words end on this screen
let path = null, pathW = 0, words = null, heard = new Int16Array(N);
const lay = (W) => { const p = runPath(W), i = words ? p.st.findIndex((s) => s.x1 > words.x - p.r) : -1; if (i >= 0) { const s = p.st[i], fall = Math.max(.2 * p.d, p.d - 1300 * (Math.max(0, words.x - p.r - s.x0) / p.v) ** 2), low = words.y + words.h + p.r * 2 + (i ? fall : 0) + 10 - s.y; if (low > 0) for (const s of p.st) s.y += low; } return p; };
export const clearOf = (b) => { words = b; path = null; };
export const roll = () => { run.t = 0; run.done = 0; heard.fill(-1); };
export function stepRun(W, dt, on, o) { if (!path || pathW !== W) { path = lay(W); pathW = W; } if (on && run.t < 0 && !o.still) roll(); if (run.t >= 0) run.t += dt; run.heat *= Math.exp(-dt / .3); shake.v = Math.max(shake.v, run.heat * .5); }
const drop = (tau, d, G) => { let t1 = Math.sqrt(2 * d / G), n = 0; if (tau < t1) return [d - .5 * G * tau * tau, 0]; tau -= t1; let v = Math.sqrt(2 * G * d) * .44; for (n = 1; n < 4; n++) { const T = 2 * v / G; if (tau < T) return [v * tau - .5 * G * tau * tau, n]; tau -= T; v *= .4; } return [0, n]; };
export function drawRun(S, t, shut, lift, o) {
  const { W } = S, g = flats(S, 'flat_chalk', shut, 1, isNarrow(W) ? 0 : W * .962), { st, d, r, v, w } = path || lay(W), G = 2600, y0 = -lift * 1.3, right = isNarrow(W) ? 0 : 1; if (lift > 1100) return;
  st.forEach((s, i) => { if (i % 2) S.draw('mast', { x: (s.x0 + s.x1) / 2 - g, y: s.y + (right ? 40 : 24) + y0, w: right ? 46 : 26, h: 965 - s.y, tint: [2.1, 1.7, 1.35, 1], sh: [18, 10, 3, .3] }); });
  for (let i = st.length; i--;) { const s = st[i]; S.draw(`step${i % 2}`, { x: (s.dir > 0 ? s.x1 + 18 : s.x1 - 18) - g, y: s.y - 14 + y0, w: w + 44, h: isNarrow(W) ? 66 : 118, sx: s.dir > 0 ? -1 : 1, sh: [16, 18, 3.4, .36] }); }
  let done = 0; for (let i = N; i--;) {
    let T = o.still ? .4 + i * .055 : run.t - i * GAP, j = 0, vv = v; if (T < 0) continue; while (j < st.length && T > w / vv) { T -= w / vv; vv *= 1.05; j++; } if (j >= st.length) { done++; continue; }
    const s = st[j], [h, n] = o.still ? [0, 0] : drop(T, j ? (s.dir === st[j - 1].dir ? d : d * 1.6) : 0, G), x = s.x0 + (T * vv) * s.dir, id = j * 5 + n; if (id > heard[i] && !o.still) { if (n === 1 || (n === 2 && i % 3 === 0)) { run.heat = Math.min(1, run.heat + .045); run.onThud?.(n === 1 ? 1 : .4, x / W); } heard[i] = id; }
    S.draw('ball', { x: x - g, y: s.y - r + 4 - h + y0, ax: .5, ay: .5, w: r * 80 / 33, h: r * 80 / 33, r: 0, sh: [8 + h * .1, 10 + h * .3, 2, .38] });
  }
  run.done = done;
}
export const machineSprites = { wind: ['flat_wind', 'drum', 'frame', 'canvas', 'ribbon', 'crank_arm'], rain: ['flat_rain', 'box_back', 'box_front', 'ledge', 'trestle', 'grain'], iron: ['flat_iron', 'sheet', 'batten'], run: ['flat_chalk', 'ball', 'step0', 'step1'] };
