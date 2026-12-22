// How much may move. One answer for the code and the stylesheet: data-motion on <html>, "calm" or "full".
// A small script in the page head sets it before the first paint. The visitor's own choice wins over the system setting and is remembered.
const KEY = 'storm-motion', root = document.documentElement, system = matchMedia('(prefers-reduced-motion: reduce)');
let chosen = null, change = (calm, flip) => flip();
try { chosen = localStorage.getItem(KEY); } catch { /* storage can be blocked; the choice then lasts for this visit */ }
if (chosen !== 'calm' && chosen !== 'full') chosen = null;
const settle = () => { const to = chosen || (system.matches ? 'calm' : 'full'); if (to !== root.dataset.motion) change(to === 'calm', () => { root.dataset.motion = to; }); };
export const isCalm = () => root.dataset.motion === 'calm';
export const onMotion = (f) => { change = f; };
export function chooseMotion(calm) { chosen = calm ? 'calm' : 'full'; try { localStorage.setItem(KEY, chosen); } catch { /* as above */ } settle(); }
system.addEventListener('change', settle);
