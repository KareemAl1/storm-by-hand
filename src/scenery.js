// Shared bits: easing, the painted flats that slide in from the wings, and the quiet patch kept behind copy.
export const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const isNarrow = (W) => W < 900;
// loose paper fades out before it crosses the words, or the sound button, which is always there
export const quiet = { x: 0, y: 0, w: 0, h: 0, on: 0 }, corner = { x: 0, y: 0, w: 0, h: 0, on: 1 };
const near = (q, x, y) => { if (!q.on) return 1; const dx = Math.max(q.x - x, 0, x - q.x - q.w), dy = Math.max(q.y - y, 0, y - q.y - q.h); return step(10, 90, Math.hypot(dx, dy)); };
export const hush = (x, y) => Math.min(near(quiet, x, y), near(corner, x, y));
// two flats meet at the seam. shut 0 = both in the wings, 1 = closed. Returns how far each still has to travel.
export function flats(S, name, shut, seam) {
  // the torn edge scales with the flat, so the overlap has to scale with it too
  const { W } = S, gap = (1 - shut) * (Math.max(seam, W - seam) + 260), wl = Math.max(1300, seam / .83), wr = Math.max(1300, (W - seam) / .9), l = wl / 1300, r = wr / 1300;
  S.draw(name, { x: seam + 200 * l - gap, y: 1045, w: wl, h: 1090, sx: -1, sy: -1, sh: [24, 10, 4.5, .5] });
  S.draw(name, { x: seam - 90 * r + gap, y: -45, w: wr, h: 1090, sh: [-26, 12, 4.5, .5] });
  return gap;
}
// how far shaken: titles and stage tremble together
export const shake = { v: 0 };
