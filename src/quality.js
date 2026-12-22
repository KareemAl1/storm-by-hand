// How many dots the canvas gets. It starts at everything the screen can show, gives some up only when that really makes the
// picture smoother, and takes them back when the machine has caught its breath.
const SLOW = .0215, WINDOW = 90, STEP = .8, LEAST = .5;
export function createQuality(change) {
  let level = 1, n = 0, sum = 0, slow = 0, bad = 0, good = 0, wait = 4, before = 0, hold = 0;
  const to = (v) => { const next = Math.min(1, Math.max(LEAST, v)); if (Math.abs(next - level) < .001) return false; level = next > .97 ? 1 : next; change(); return true; };
  return {
    get level() { return level; },
    frame(raw) {
      if (raw > .12) return;                                   // the tab was hidden, or something loaded: says nothing about drawing speed
      sum += raw; if (raw > SLOW) slow++; if (++n < WINDOW) return;
      const mean = sum / n, late = slow > WINDOW * .45; n = sum = slow = 0;
      if (before) { const helped = mean < before * .9; before = 0; if (!helped) { hold = 30; to(level / STEP); } return; }   // fewer dots, no faster: something else is slow, so stay sharp
      if (hold) { hold--; return; }
      if (late) { good = 0; if (++bad >= 2) { bad = 0; before = mean; if (to(level * STEP)) wait = Math.min(64, wait * 1.5); else before = 0; } return; }
      bad = 0; if (level < 1 && ++good >= wait) { good = 0; to(level / STEP); }
    },
  };
}
