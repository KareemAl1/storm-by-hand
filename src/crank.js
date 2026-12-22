// The handle itself. Drag it round, press and hold it, or use the arrow keys.
import { wind, NAMES, toSpeed } from './wind.js';
export function mountCrank(el, readout) {
  const arm = el.querySelector('[data-turn]'), wheel = el.querySelector('[data-wheel]'); let id = null, last = 0, lastT = 0, moved = 0, c = null, keyT = 0, shown = -1, mine = false;
  const ang = (e) => Math.atan2(e.clientY - c.y, e.clientX - c.x);
  el.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; el.setPointerCapture(id); const r = el.getBoundingClientRect(); c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; last = ang(e); lastT = e.timeStamp; moved = performance.now(); el.classList.add('is-held'); });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return; const a = ang(e); let d = a - last; d = Math.atan2(Math.sin(d), Math.cos(d)); const dt = Math.max(4, e.timeStamp - lastT) / 1000;
    if (Math.abs(d) > .004) { const w = Math.min(34, Math.abs(d) / dt); wind.drag += (w - wind.drag) * .35; wind.angle += d; moved = performance.now(); wind.hold = 0; mine = false; }
    last = a; lastT = e.timeStamp;
  });
  const up = (e) => { if (e.pointerId !== id) return; id = null; wind.drag = 0; wind.hold = 0; el.classList.remove('is-held'); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    const up = ['ArrowUp', 'ArrowRight', ' ', 'Enter'].includes(e.key), dn = ['ArrowDown', 'ArrowLeft'].includes(e.key); if (!up && !dn && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault();
    const f = Math.round(wind.force); wind.hold = e.key === 'End' ? toSpeed(12) : e.key === 'Home' ? 0 : up ? toSpeed(Math.min(12, f + 1.6)) : toSpeed(Math.max(0, f - 1.4)); if (dn || e.key === 'Home') wind.speed = wind.hold; keyT = performance.now(); mine = true;
  });
  return function update() {
    const now = performance.now();
    if (id !== null && now - moved > 160) { wind.drag = 0; wind.hold = 15; mine = true; } else if (id === null && mine && now - keyT > 850) { wind.hold = 0; mine = false; }
    if (arm) wheel.style.transform = arm.style.transform = `rotate(${wind.angle.toFixed(3)}rad)`;
    const n = Math.round(wind.force); if (n !== shown) { shown = n; if (readout) readout.textContent = NAMES[n]; el.setAttribute('aria-valuenow', n); el.setAttribute('aria-valuetext', `Force ${n}, ${NAMES[n].toLowerCase()}`); }
  };
}
