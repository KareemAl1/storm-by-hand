// The crank. Scroll, drag, hold and keys all turn the same handle; its speed becomes wind force 0..12.
export const NAMES = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane'];
export const wind = { speed: 0, angle: 0, force: 0, sea: 0, gust: 0, scroll: 0, drag: 0, hold: 0, auto: 0, key: 0, turns: 0, peak: 0, floor: .7 };
const ease = (v, to, up, down, dt) => v + (to - v) * (1 - Math.exp(-dt / (to > v ? up : down)));
// rad/s of handle to force: a gentle turn a second is a breeze, three turns a second is a hurricane
export const toForce = (w) => 12 * (1 - Math.exp(-Math.abs(w) / 8.5)) * 1.04;
export const toSpeed = (f) => -8.5 * Math.log(1 - Math.min(f, 11.9) / 12.48);
export function stepWind(dt, t, still) {
  const want = Math.max(wind.scroll, wind.drag, wind.hold, wind.auto, wind.key, still ? 0 : wind.floor);
  wind.speed = ease(wind.speed, want, .22, 1.35, dt); wind.angle += wind.speed * dt;
  wind.gust = Math.sin(t * 1.7) * .5 + Math.sin(t * 2.9 + 1.3) * .32 + Math.sin(t * 5.3 + .4) * .18;
  wind.force = Math.min(12, toForce(wind.speed)); wind.sea = ease(wind.sea, wind.force / 12, .9, 3.4, dt);
  wind.scroll *= Math.exp(-dt / .12); if (wind.scroll < .01) wind.scroll = 0; wind.peak = Math.max(wind.peak, wind.force);
}
export const scrollTurn = (pxPerSec) => { const w = Math.min(34, Math.abs(pxPerSec) / 135); if (w > wind.scroll) wind.scroll = w; };
