// How much may move. One answer for the code and the stylesheet: data-motion on <html>, "calm" or "full".
// The show always opens in full, whatever the system asks for (the owner's decision, 2026-12-22). The switch in the corner
// turns it down for the rest of the visit; a small script in the page head applies that before the first paint.
const KEY = 'storm-motion', root = document.documentElement; let change = (calm, flip) => flip();
export const isCalm = () => root.dataset.motion === 'calm';
export const onMotion = (f) => { change = f; };
export function chooseMotion(calm) {
  const to = calm ? 'calm' : 'full'; try { sessionStorage.setItem(KEY, to); } catch { /* storage can be blocked; the choice then lasts until the page is reloaded */ }
  if (to !== root.dataset.motion) change(calm, () => { root.dataset.motion = to; });
}
