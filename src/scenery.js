// Shared bits: easing, the painted flats that slide in from the wings, and the quiet patch kept behind copy.
export const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const isNarrow = (W) => W < 900;
// loose paper fades out before it crosses the words, or the sound button, which is always there
export const quiet = { x: 0, y: 0, w: 0, h: 0, on: 0 }, corner = { x: 0, y: 0, w: 0, h: 0, on: 1 };
const near = (q, x, y) => { if (!q.on) return 1; const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - y, 0, y - q.y - q.h); return step(10, 90, Math.hypot(dx, dy)); };
export const hush = (x, y) => Math.min(near(quiet, x, y), near(corner, x, y));
// Two flats come in from the wings and meet, and then the front one slides on over the other until it covers the stage, so no seam
// is left standing in the scene. shut 0 = both in the wings, 1 = covered. side 1 = the front one comes from the left. rest = where a
// front flat stops if its torn edge should stay in view. Returns how far the front one still has to travel; the machines ride on it.
export function flats(S, name, shut, side = 1, rest = 0) {
  const { W } = S, away = 1 - shut, thin = isNarrow(W), gap = away * (W + 410), left = (seam, off) => { const w = Math.max(1300, seam / .83), l = w / 1300; S.draw(name, { x: seam + 200 * l - off, y: 1045, w, h: 1090, sx: -1, sy: -1, sh: [24, 10, 4.5, .5] }); },
    right = (seam, off) => { const w = Math.max(1300, (W - seam) / .9), r = w / 1300; S.draw(name, { x: seam - 90 * r + off, y: -45, w, h: 1090, sh: [-26, 12, 4.5, .5] }); };   // the torn edge scales with the flat, so the overlap has to scale with it too
  if (side > 0) { if (rest) right(rest, gap); else if (!thin && shut < 1) right(W * .6, away * (W * .4 + 260)); left(rest || W + 150, gap); }
  else { if (!thin && shut < 1) left(W * .4, away * (W * .4 + 260)); right(-150, gap); }
  return gap;
}
// how far shaken: titles and stage tremble together
export const shake = { v: 0 };
