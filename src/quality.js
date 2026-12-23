// How many dots the canvas gets. With a graphics card it starts at everything the screen can show, gives some up only when that
// really makes the picture smoother, and takes them back when the machine has caught its breath.
const SLOW = .0215, WINDOW = 90, STEP = .8, LEAST = .5;
export function createQuality(change, soft) {
  if (soft) return withoutCard(change);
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
// Without a card the processor paints every dot, and a big screen has too many for that. So there are two sizes: one that keeps up
// while things move, when nobody can count the dots, and every dot the screen has as soon as they settle. BUDGET is a safe first
// guess for the moving one; after that it follows what the frames really take. A screen of ordinary size never needs either.
// RESTING is the softest the settled picture ever gets.
export const RESTING = .8;
const BUDGET = 2.5e6, GOAL = .0185, TASTE = 24;
function withoutCard(change) {
  let rest = 1, move = 1, resting = true, first = true, n = 0, sum = 0, top = 1, calm = 0, still = 0, level = 1;
  const show = () => { const v = resting ? rest : Math.min(rest, move); if (Math.abs(v - level) > .004) { level = v; change(); } };
  return {
    get level() { return level; },
    size(dots) { if (dots > 0) { const v = Math.min(1, Math.sqrt(BUDGET / dots)); if (first || v < move) move = Math.max(.4, v); first = false; } },   // dots: how many a full picture has
    frame(raw, busy) {
      still = busy ? 0 : still + raw; const was = resting; resting = still > .3; if (was !== resting) { n = sum = 0; show(); return; }
      if (raw > .4) return; sum += raw; if (++n < TASTE) return; const mean = sum / n; n = sum = 0;
      // at rest sharp comes before smooth: the picture hardly moves, so it softens a little only when it would crawl, and comes back
      if (resting) { if (mean > .06 && rest > RESTING) { rest = Math.max(RESTING, rest * .9); show(); } else if (rest < 1 && mean < .044) { rest = Math.min(1, rest / .9); show(); } return; }
      if (mean > GOAL) { calm = 0; if (move > .4) { top = move * .97; move = Math.max(.4, move * Math.max(.75, Math.sqrt(GOAL * .9 / mean))); show(); } }
      else if (++calm > 8 && move < top) { calm = 0; move = Math.min(top, move * 1.06); show(); }
    },
  };
}
