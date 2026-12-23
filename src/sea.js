// Scene one: flats on cranks. Every wave is a rigid card that rides a small circle, the way stagehands moved them.
import letters from '../art/sprites/letters.json';
import { lerp, clamp, step, hush, shake, quiet, corner } from './scenery.js';
import { house, drawCloth, drawBackstage } from './house.js';
import { rain } from './machines.js';
const LW = 2560;
const LAYERS = {
  far: { h: 420, x: -300, top: [640, 545], ax: 26, ay: 14, ph: 0, sp: 1.25, rr: .006, sh: [8, -6, 3, .34] },
  mid: { h: 520, x: -520, top: [670, 560], ax: 40, ay: 24, ph: 2.1, sp: 1.1, rr: .012, sh: [12, -9, 3.2, .4] },
  crest: { h: 800, x: -350, top: [560, 300], ax: 74, ay: 44, ph: 4.4, sp: .8, rr: .026, sh: [20, -14, 3.6, .5] },
  second: { h: 640, x: -420, top: [690, 500], ax: 60, ay: 44, ph: 1.2, sp: .95, rr: .024, sh: [20, -16, 3.6, .52] },
  front: { h: 620, x: -640, top: [728, 590], ax: 70, ay: 40, ph: 3.3, sp: 1.05, rr: .02, sh: [20, -16, 3.6, .52] },
  fore: { h: 560, x: -260, top: [664, 640], ax: 30, ay: 14, ph: 5.2, sp: .7, rr: .006, sh: [18, -18, 4, .6] },
};
const PHONE = { far: [530, 475], mid: [550, 480], crest: [492, 398], second: [560, 445], front: [580, 495], fore: [540, 530] }, TABLET = { far: [640, 590], mid: [660, 595], crest: [612, 520], second: [680, 560], front: [700, 610], fore: [650, 640] };
const slim = (W) => clamp((W - 1560) * .5, -170, 0);   // on squarer screens the ship moves over to clear the title
const restAt = (n, W) => { const q = clamp((W - 462) / 290); return [0, 1].map((i) => lerp(PHONE[n][i], TABLET[n][i], q)); };
const WORD = 'Stormbyhand';
const state = Array.from(WORD, () => ({ loose: 0 }));
const bits = []; let phase = 1.4, nextBolt = 1, bolt = 0, boltX = 0;
const cloud = [0, 0, 0];

// going calm or full in mid-storm: nothing may be left hanging in the air
export const settleSea = () => { bolt = 0; bits.length = 0; for (const s of state) s.loose = 0; };

function layout(W) {
  const narrow = W < 900, lines = narrow ? ['Storm', 'by hand'] : ['Storm', 'by hand'], tr = -10.5, out = [];
  const width = (l) => Array.from(l).reduce((s, c) => s + (c === ' ' ? 78 : letters[c].adv + tr), 0);
  let y = narrow ? 66 : 0;
  for (const l of lines) {
    // phone: both lines are set to the full measure, like a playbill. Wide: one size, ranged right
    const fs = narrow ? Math.min(l === 'Storm' ? 200 : 144, (W * .9) / width(l) * 300) : Math.min(268, W * .167), k = fs / 300;
    y += fs * (narrow ? .8 : y ? .79 : .84); let x = narrow ? W * .05 : W - W * .036 - width(l) * k;
    for (const c of l) { if (c === ' ') { x += 78 * k; continue; } const g = letters[c]; out.push({ c, g, x: x + g.bx * k, y, k }); x += (g.adv + tr) * k; }
  }
  return out;
}
let cacheW = 0, glyphs = [];

// a hand on the thunder in the finale lets the bolt down too
export const letBolt = (W) => { bolt = .9; boltX = W * (W < 900 ? .3 + Math.random() * .4 : .27 + Math.random() * .2); };
// in the calm version the clock stands still, so the page takes the bolt away itself
export const hideBolt = () => { bolt = 0; };
export function drawSea(S, wind, t, dt, o = {}) {
  const { W } = S, narrow = W < 900, f = wind.force, sea = wind.sea, blow = f / 12, still = o.still;
  if (cacheW !== W) { cacheW = W; glyphs = layout(W); }
  if (!still) phase += dt * (.42 + 2.5 * sea);
  const amt = still ? 0 : step(9, 12, f) * 4 + shake.v * 5, jx = Math.sin(t * 31) * amt, jy = Math.cos(t * 27) * amt;
  // the light goes in two steps: a dull sky while there are still words on it, and real gloom once the title has blown away
  const gloom = still ? 0 : step(.84, 1, sea), dim = lerp(1, o.dusk ? .87 : .78, step(.3, 1, sea)) - gloom * .24, slant = lerp(.07, .46, step(.45, 1, sea)), sky = o.dusk ? [dim * 1.03, dim * .79, dim * .8, 1] : [dim, dim * lerp(1, .97, sea), dim * lerp(1, 1.1, sea), 1];
  // backcloth
  const sw = Math.max(W * 1.08, 1720), sh = sw * .625; const cloth = { x: W / 2 + jx * .3, y: 500 + jy * .3, w: sw, h: Math.max(sh, 1080), tint: sky };
  if (o.dusk && house.v > 0) { drawBackstage(S, wind, rain, t, dt, o); drawCloth(S, cloth); } else S.draw('sky', { ...cloth, ax: .5, ay: .5 });
  // clouds run in on lines from the wings
  const CL = narrow ? [[-170, 372, 330, 124, 0], [W - 130, 300, 300, 118, 1], [W * .3, 446, 300, 84, 2]] : [[-170, W > 1950 ? 176 : 96, 480, 180, 0], [W * (o.dusk ? .29 : .43), 446, 380, 150, 1], [W * (W > 1950 ? .29 : .19), -96, 620, 174, 2]];
  if (!narrow) { CL[0][1] = Math.max(CL[0][1], corner.y + corner.h + 16); CL[2][0] = Math.max(CL[2][0], corner.x + corner.w + 24); }   // clear of the switches in the corner
  const low = narrow && o.dusk;   // on phones the finale's words fill the top, so every cloud stays below them and runs in from the side
  CL.forEach(([x, y0, w, h, i]) => { const y = low ? Math.max(y0, quiet.y + quiet.h + 18) : y0, drop = !low && (i === 1 || (i === 2 && !narrow));
    const to = step(4.4 + i * 1.1, 6.4 + i * 1.1, f); cloud[i] = still ? to : cloud[i] + (to - cloud[i]) * (1 - Math.exp(-dt / (to > cloud[i] ? .8 : 1.8))); const c = cloud[i]; if (c < .004) return;
    const cx = (drop ? x : i === 1 ? lerp(W + 60, x, c) : lerp(-w - 160, x, c)) + Math.sin(phase * .7 + i) * 14, cy = (drop ? lerp(-h - 80, y, c) : y) + Math.sin(phase + i * 2) * 5;   // let down from the flies, or run in from a wing where the flies are full of words or switches
    for (const q of i ? [.27, .7] : [.2, .46]) S.draw('strip', { x: cx + w * q, y: -40, w: 5, h: cy + 40 + h * .4, tint: [.12, .1, .08, o.dusk ? .38 : 1] });
    S.draw(`cloud${i}`, { x: cx, y: cy, w, h, r: Math.sin(phase * .8 + i) * .012, sh: [20, 24, 4.2, .34], tint: [dim, dim, dim, 1] });
  });
  // lightning is a prop on a string
  if (bolt > 0) { const d = 1 - clamp(bolt / .9), dy = still ? 0 : d < .16 ? lerp(-640, 0, d / .16) : d > .75 ? lerp(0, -640, (d - .75) / .25) : 0; if (narrow && o.dusk) { const by = Math.max(215, quiet.y + quiet.h + 18); S.draw('strip', { x: boltX + 46, y: dy - 20, w: 3, h: by + 35, tint: [.5, .42, .34, 1] }); S.draw('bolt', { x: boltX, y: dy + by, w: 92, h: 310, r: .06, sh: [16, 12, 4, .4] }); } else S.draw('bolt', { x: boltX, y: dy - 20, w: 170, h: 572, r: .06, sh: [26, 18, 4, .4] }); }
  // the title, eleven cut letters
  if (!o.dusk) glyphs.forEach((g, i) => {
    const n = glyphs.length, s = state[i], thr = 10.35 + (n - 1 - i) * .075, off = !still && f > thr ? 1 : 0;
    s.loose += (off - s.loose) * (1 - Math.exp(-dt / (off ? .75 : .42))); if (s.loose < .0008) s.loose = 0;
    const q = s.loose, fl = Math.sin(t * (5 + i * .37) + i * 1.9), lean = Math.pow(blow, 1.25) * (.2 + i * .036) + wind.gust * blow * .05 + fl * blow * blow * .035;
    const lift = blow * blow * (Math.abs(fl) * 7 + (i % 3) * 5), dx = blow * blow * i * 1.6;
    S.draw('letters', { x: g.x + dx - lean * 88 * g.k * (1 - q) + q * q * (W * 1.15), y: g.y - lift - Math.sin(q * 2.4) * 230 + q * q * 160, w: g.g.w * g.k, h: g.g.h * g.k, ay: g.g.top / g.g.h, ax: 0, sk: lean, r: fl * blow * .03 + q * q * (3 + i * .5), uv: g.g.uv, sh: [9 + 14 * blow, 12 + 12 * blow, 1.6 + blow * 1.8, .36] });
  });
  // sea
  const pose = {};
  const wave = (n) => {
    const l = LAYERS[n], a = phase * l.sp + l.ph, amp = .16 + sea * .95, wide = Math.max(1, (W + 300) / 2000);
    const cx = (n === 'crest' && !narrow ? l.x + slim(W) : narrow ? l.x + (n === 'crest' ? -205 : n === 'second' ? -480 : n === 'fore' ? -200 : 0) : l.x) + Math.sin(a) * l.ax * amp + jx, top = narrow ? restAt(n, W) : l.top, cy = lerp(top[0], top[1], sea) - (o.dusk && n === 'fore' ? 84 : 0) - Math.cos(a) * l.ay * amp * (narrow ? .7 : 1) + jy;
    pose[n] = { x: cx, y: cy, a, amp, wide, r: Math.sin(a + .7) * l.rr * amp };
    const d = lerp(1, .8, sea);
    S.draw(n, { x: cx + LW * wide * .3, y: cy, ax: .3, ay: 0, w: LW * wide, h: l.h, r: pose[n].r, flex: [6 * amp, a * 1.3, 7, 0], sh: l.sh, tint: [d, d, d * 1.03, 1] });
  };
  wave('far'); wave('mid');
  { // ship rides the big crest, a beat behind it
    const l = LAYERS.crest, a = phase * l.sp + l.ph - .28, amp = .16 + sea * .95, k = narrow ? .44 : .62, peak = 700, top = narrow ? restAt('crest', W) : l.top;
    const x = (narrow ? l.x - 205 : l.x + slim(W)) + Math.sin(a) * l.ax * amp + peak - 235 * k + jx, y = lerp(top[0], top[1], sea) - Math.cos(a) * l.ay * amp * (narrow ? .7 : 1) + 58 - 118 * k + jy;
    const r = lerp(-.02, .2, sea) + Math.sin(a + 1.1) * (.03 + .15 * sea + .1 * gloom), c = Math.cos(r), s = Math.sin(r), px = x + 235 * k, py = y + 110 * k, at = (u, v) => [px + ((u - 235) * c - (v - 110) * s) * k, py + ((u - 235) * s + (v - 110) * c) * k];
    const part = (n, u, v, w, h, e = {}) => { const [X, Y] = at(u, v); S.draw(n, { x: X, y: Y, w: w * k, h: h * k, r, sh: [30, 14, 3.4, .36], ...e }); };
    const puff = 4 + blow * 13, fl = t * (2 + 7 * blow);
    part('mast', 205, -330, 24, 410); part('sail_fore', 180, -230, 186, 262, { sx: -1, flex: [puff * .5, fl, 2.4, 1] });
    part('sail_main', 128, -262, 206, 250, { flex: [puff, fl + 1, 2.2, 1] }); part('sail_fore', 322, -212, 150, 236, { flex: [puff * .6, fl + 2, 2.4, 1] });
    part('sail_top', 222, -346, 104, 76, { flex: [puff * 1.2, fl * 1.7, 4, 1] }); part('hull', 0, 0, 470, 200);
  }
  wave('crest'); wave('second');
  // torn scraps thrown off the crests
  if (!still) {
    const rate = step(5.5, 11, f) * (narrow ? 34 : 80) * dt; let n = Math.floor(rate + Math.random());
    while (n-- > 0 && bits.length < (narrow ? 60 : 130)) { const p = Math.random() < .6 ? pose.crest : pose.second, px = Math.random() < .5 ? 742 : 1475, py = Math.random() < .5 ? 60 : 200; bits.push({ x: p.x + (p === pose.crest ? px : 1207) + Math.random() * 60, y: p.y + py + Math.random() * 40, vx: 260 + Math.random() * 520 * blow, vy: -260 - Math.random() * 420, r: Math.random() * 6, w: (Math.random() - .5) * 12, i: (Math.random() * 8) | 0, k: .28 + Math.random() * .75 }); }
    for (let i = bits.length; i--;) { const b = bits[i]; b.vy += 900 * dt; b.vx += (900 * blow - b.vx) * dt * .8; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt; if (b.y > 1040 || b.x > W + 60) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
      S.draw('scraps', { x: b.x, y: b.y, w: 64 * b.k, h: 64 * b.k * (.35 + .65 * Math.abs(Math.cos(b.r * 1.7))), ax: .5, ay: .5, r: b.r, uv: [(b.i % 4) / 4, (b.i >> 2) / 2, .25, .5], tint: [1, 1, 1, hush(b.x, b.y)], sh: [10, 14, 2, .25 * hush(b.x, b.y)] }); }
  }
  // rain is paper strip
  const wet = step(8.4, 11, f); if (wet > .01) { const n = Math.round((narrow ? 18 : 58) * wet), run = Math.tan(slant) * 1460; for (let i = 0; i < n; i++) { const q = (i * .618034) % 1, z = ((still ? .4 : t) * (1.5 + q * .7) + i * .377) % 1; const rx = lerp(40 - run, W + 40, q) + z * run, ry = lerp(-420, 1040, z), ha = Math.min(hush(rx + 20, ry + 60), hush(rx + 50, ry + 200)); S.draw('strip', { x: rx, y: ry, w: 7 + (i % 3) * 3, h: 210 + (i % 4) * 40, r: -slant, tint: [.98, .98, .98, .92 * ha], sh: [8, 4, 1, .18 * ha] }); } }
  wave('front'); wave('fore');
  // lightning timing: soft, never more than one flash in 1.6 s
  if (!still && !o.dusk && f > 10.2 && (nextBolt -= dt) < 0) { bolt = .9; boltX = narrow ? W * (.2 + Math.random() * .4) : W * (.03 + Math.random() * .3); S.flash = .85; nextBolt = 1.8 + Math.random() * 2.2; o.onBolt?.(); }
  bolt = Math.max(0, bolt - dt); wind.slant = slant; S.flash = Math.max(0, S.flash - dt / .34);
}
export const seaSprites = ['sky', 'letters', 'cloud0', 'cloud1', 'cloud2', 'far', 'mid', 'crest', 'second', 'front', 'fore', 'hull', 'mast', 'sail_main', 'sail_fore', 'sail_top', 'scraps', 'strip', 'bolt'];
