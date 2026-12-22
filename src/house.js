// The payoff. Wind, rain and thunder all at full strength bring the painted sky down, and behind it stand the machines that made it.
import { TAU, lerp, clamp, step, isNarrow } from './scenery.js';
import { drawDrum, drawBox, churn } from './machines.js';
export const house = { v: 0, down: false, t: 0, hits: 0, lastHit: -9, calm: 0, times: 0, q: 0, qv: 0, onFall: null };
// one clap counts only while the other two are going flat out
export function shakeHouse(t, force, wet) { house.qv += 2600 * (house.q > 0 ? -1 : 1); if (force < 10.6 || wet < .4) return; house.hits = t - house.lastHit < 6 ? house.hits + 1 : 1; house.lastHit = t; if (house.hits >= 3 && !house.down) { house.down = true; house.t = 0; house.times++; house.hits = 0; house.onFall?.(); } }
export function stepHouse(dt, force, still) {
  if (house.down) { house.t += dt; house.calm = force < 3.6 ? house.calm + dt : 0; if (house.calm > .5) { house.down = false; house.calm = 0; } }
  house.v = still ? +house.down : clamp(house.v + (house.down ? dt / 1.15 : -dt / 1.9)); house.qv += (-70 * house.q - 2.4 * house.qv) * dt; house.q = clamp(house.q + house.qv * dt, -330, 330);
}
// the cloth: one line snaps, it swings, then it drops. Going back up it is simply hauled in on its batten.
export function drawCloth(S, o) {
  const { v, down } = house; if (v >= 1) return; let y = 0, r = 0, fx = 0;
  if (down) { const a = clamp(v / .34), b = clamp((v - .24) / .76); r = -.16 * a * a * (1 - b * .4); y = 1500 * b * b; fx = 16 * a + 60 * b; } else if (v > 0) y = -1150 * step(0, 1, v);
  S.draw('sky', { x: o.x + o.w / 2, y: o.y - o.h / 2 + y, w: o.w, h: o.h, ax: 1, ay: 0, r, tint: o.tint, flex: [fx, house.t * 9, 7, 0], sh: v > 0 ? [26, 34, 4.5, .5] : undefined });
}
export function drawBackstage(S, wind, rain, t, dt, o) {
  const { W } = S, thin = isNarrow(W), still = o.still, lit = [.8, .74, .7, 1], sw = Math.max(W * 1.1, 1500);
  S.draw('flat_iron', { x: -.14 * sw, y: 470, ay: .5, w: sw * 1.22, h: sw * 1.02, tint: [1.5, 1.32, 1.18, 1] });
  // battens and lines overhead, so the drop reads as a stage and not as night
  for (let i = 0; i < 7; i++) S.draw('strip', { x: W * (.06 + i * .148), y: -30, w: 4, h: thin ? 150 + (i % 3) * 40 : 170 + ((i * 7) % 4) * 60, tint: [.5, .42, .34, 1] });
  const D = thin ? { x: W * .25, y: 322, k: .27 } : { x: W * .4, y: 350, k: .56 }, B = thin ? { x: W * .6, y: 372, k: .27 } : { x: W * .665, y: 470, k: .4 }, I = thin ? { x: W * .87, y: 236, k: .21 } : { x: W * .895, y: 300, k: .42 };
  drawDrum(S, wind, D.x, D.y, D.k, o, lit);
  churn(W, dt, still ? .22 : Math.sin(t * 2.7) * .34 * step(.05, .5, rain.level)); drawBox(S, B.x, B.y, B.k, thin ? 200 : 330, lit);
  const jx = still ? 0 : Math.sin(t * 61) * Math.min(5, Math.abs(house.qv) * .004); for (const s of [-190, 190]) S.draw('strip', { x: I.x + s * I.k + jx, y: -40, w: 4, h: I.y + 60, tint: [.5, .42, .34, 1] });
  S.draw('sheet', { x: I.x + jx, y: I.y + 24 * I.k, ax: .5, w: 440 * I.k, h: 930 * I.k, bow: house.q * I.k, flex: [Math.min(34, Math.abs(house.qv) * .016) * I.k, -t * 34, 11, 3], tint: lit, sh: [20, 16, 4, .6] }); S.draw('batten', { x: I.x + jx, y: I.y, ax: .5, w: 520 * I.k, h: 50 * I.k, tint: lit, sh: [6, 8, 2.4, .5] });
}
