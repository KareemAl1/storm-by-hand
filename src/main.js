import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { createStage } from './gl.js';
import { drawSea, letBolt, hideBolt, settleSea, seaSprites } from './sea.js';
import { house, shakeHouse, stepHouse } from './house.js';
import { drawWind, windHit, drawRain, stepRain, rainHit, rain, drawFall, drawIron, stepIron, ironHit, iron, clap, drawRun, stepRun, clearOf, roll, run, machineSprites } from './machines.js';
import { chooseMotion, isCalm, onMotion } from './motion.js';
import { createQuality, RESTING } from './quality.js';
import { clamp, step, quiet, corner, shake, isNarrow } from './scenery.js';
import { mountCrank } from './crank.js';
import { wind, stepWind, scrollTurn, toSpeed, NAMES } from './wind.js';
gsap.registerPlugin(SplitText);
const $ = (s) => document.querySelector(s), root = document.documentElement; let still = isCalm();
const S = createStage($('#stage')); if (!S) root.classList.add('no-gl');

/* ---- one clock: Lenis and the stage both run from the GSAP ticker ---- */
// Smooth scroll exists only in the full version; the calm one scrolls natively. Lenis must not check the system setting again: motion.js has decided.
let lenis = null; const smooth = (on) => { lenis?.destroy(); lenis = on ? new Lenis({ autoRaf: false, lerp: .11, anchors: true, respectReducedMotion: false }) : null; }; smooth(!still); gsap.ticker.lagSmoothing(0);
// the smooth scroller overwrites the browser's own scrolling while it glides, so a scroll key ends the glide first
addEventListener('keydown', (e) => { if (lenis?.isScrolling === 'smooth' && ['End', 'Home', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) lenis.reset(); }, true);
const pager = { scrollTo: (y, o) => { if (lenis) lenis.scrollTo(y, o); else window.scrollTo(0, y); } };

/* ---- layout, measured on resize and never while scrolling ---- */
const ids = ['sea', 'wind', 'rain', 'thunder', 'run', 'dennis', 'play', 'bill', 'credits'], box = {}; let vh = 1, u = 1, W = 1600;
const place = (el, r) => Object.assign(el.style, { left: `${r.x / u}px`, top: `${r.y / u}px`, width: `${r.w / u}px`, height: `${r.h / u}px` });
const copyBox = {}, hub = {}; let words = [];
// three sizes of the same drawings: phones, ordinary screens, and big or dense ones. A narrow window with a mouse is
// no phone, and a page that loads out of sight can report a tiny screen, so neither size is believed alone. Tablets and small machines keep the middle size, because the large one takes about half a gigabyte of graphics memory. So does a small processor that has to paint without a card, unless the screen is so dense that the softer picture it settles for would still show the difference
const small = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight, screen.width, screen.height) < 600, big = () => !small && S?.most >= 8192 && Math.max(innerHeight, screen.height) * (devicePixelRatio || 1) * (S.soft && navigator.hardwareConcurrency < 8 ? RESTING : 1) > 1300 && matchMedia('(pointer: fine)').matches && (navigator.deviceMemory ?? 8) >= 8 && !navigator.connection?.saveData;
// the screen can change under an open page: dragged to a sharper monitor, or loaded out of sight and shown later
let tier = small ? 'm' : big() ? 'l' : '', arrived = false, ratio = devicePixelRatio;
const dots = (h) => Math.min(devicePixelRatio || 1, small ? 2 : Math.max(1, 2200 / h)) * quality.level, size = () => { const h = $('.stage').clientHeight; S?.resize(innerWidth, h, dots(h), true); dirty = 3; }, quality = createQuality(size, S?.soft);
function fit() {
  const h = $('.stage').clientHeight, y = scrollY; vh = innerHeight; u = 1000 / h; W = innerWidth * u; { const d = dots(h) / quality.level; quality.size?.(innerWidth * h * d * d); } S?.resize(innerWidth, h, dots(h));
  for (const id of ids) { const el = $(`#${id}`), r = el.getBoundingClientRect(), c = el.querySelector('.hero__lede, .copy'), v = el.querySelector('.view'); box[id] = { top: r.top + y, h: r.height }; if (c && v) { const b = c.getBoundingClientRect(), t = v.getBoundingClientRect(); copyBox[id] = { x: b.left * u, y: (b.top - t.top) * u, w: b.width * u, h: b.height * u }; } }
  // words that can pass under the two switches. A pinned view is measured from its own top, the rest from the top of the page
  words = [...document.querySelectorAll('main :is(h2, p, fieldset, dl, button.act)')].map((e) => { const r = e.getBoundingClientRect(), v = S?.ok && e.closest('.view'), vr = v && v.getBoundingClientRect(); return { id: e.closest('section').id, l: r.left, r: r.right, t: r.top - (v ? vr.top : -y), b: r.bottom - (v ? vr.top : -y), pin: v ? vr.height : 0 }; }).filter((t) => t.r > t.l);
  { const r = $('.switches').getBoundingClientRect(); Object.assign(hub, { l: r.left, r: r.right, t: r.top - 4, b: r.bottom + 4 }); Object.assign(corner, { x: r.left * u, y: r.top * u, w: r.width * u, h: r.height * u }); }
  place($('#drum'), windHit(W)); place($('#box'), rainHit(W)); place($('#sheet'), ironHit(W)); clearOf(copyBox.run); dirty = 3;
}

/* ---- the machines, as controls ---- */
const cranks = [mountCrank($('#crank'), $('#force')), mountCrank($('#drum'), null), mountCrank($('#crank2'), $('#force2'))];
const pointer = (el, down, move, up) => { let id = null; el.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; el.setPointerCapture(id); el.classList.add('is-held'); down(e); }); el.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); }); const end = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('is-held'); up(e); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, end); el.addEventListener('contextmenu', (e) => e.preventDefault()); };
{ // rain box: whichever end you hold follows your hand
  const el = $('#box'); let r, side = 1, y0 = 0, t0 = 0; const say = () => { const d = Math.round(rain.tilt * 57.3); el.setAttribute('aria-valuenow', d); el.setAttribute('aria-valuetext', Math.abs(d) < 2 ? 'Level' : `${d > 0 ? 'Right' : 'Left'} end down ${Math.abs(d)} degrees`); };
  pointer(el, (e) => { r = el.getBoundingClientRect(); side = e.clientX > r.left + r.width / 2 ? 1 : -1; y0 = e.clientY; t0 = rain.tilt; rain.key = null; rain.grab = t0; }, (e) => { rain.grab = clamp(t0 + side * Math.atan((e.clientY - y0) / (el.offsetWidth * .42)), -.42, .42); dirty = 3; }, () => { rain.grab = null; say(); });
  el.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); rain.key = clamp((rain.key ?? rain.tilt) + d * .14, -.35, .35); dirty = 3; setTimeout(say, 400); }); el.addEventListener('blur', () => { rain.key = null; });
  const says = { peas: 'Sounds like rain on a roof.', shot: 'Sounds like rain on a tin roof.', large: 'Sounds like hail.' }; document.querySelectorAll('[name=fill]').forEach((i) => i.addEventListener('change', () => { rain.fill = i.value; $('#sounds').textContent = says[i.value]; dirty = 3; }));
}
{ const el = $('#sheet'); let x0 = 0, moved = 0; pointer(el, (e) => { x0 = e.clientX; moved = 0; iron.grab = 0; }, (e) => { moved = Math.max(moved, Math.abs(e.clientX - x0)); iron.grab = clamp((e.clientX - x0) * u, -300, 300); dirty = 3; }, () => { iron.grab = null; });
  el.addEventListener('click', () => { if (moved > 6) return; iron.v += 2300; if (still) clap(S, now, .8, { still }); dirty = 3; }); }
$('#roll').addEventListener('click', () => { roll(); dirty = 3; });

/* ---- your storm: buttons, keys, and one that plays itself ---- */
const show = { rain: 0, on: false, tl: null }, rainOn = (v) => { show.rain = v ? 1 : 0; $('#holdrain').setAttribute('aria-pressed', !!v); dirty = 3; };
{ const el = $('#holdrain'); let t0 = 0, was = 0; pointer(el, () => { was = show.rain; t0 = performance.now(); rainOn(1); }, () => {}, () => { rainOn(performance.now() - t0 > 380 ? 0 : !was); }); el.addEventListener('click', (e) => { if (!e.detail) rainOn(!show.rain); }); }
let boltOff; const strike = (a = .6 + Math.random() * .4) => { clap(S, now, a, { still }); letBolt(W); shakeHouse(now, wind.force, rain.level); dirty = 3; clearTimeout(boltOff); if (still) boltOff = setTimeout(() => { if (still) { hideBolt(); dirty = 3; } }, 900); };
house.onFall = () => { dirty = 3; if (loud) { sound.clap(1); sound.thud(1, .3); sound.thud(1, .7); } }; $('#hitthunder').addEventListener('pointerdown', () => strike()); $('#hitthunder').addEventListener('click', (e) => { if (!e.detail) strike(); });
const inPlay = () => at('play').enter > .6 && scrollY < box.bill.top + box.bill.h * .4, typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
addEventListener('keydown', (e) => { if (typing(e) || !inPlay()) return; const k = e.key.toLowerCase(); if (k === 'w') { wind.key = 22; dirty = 3; } else if (k === 'r' && !e.repeat) rainOn(1); else if (k === 't' && !e.repeat) strike(); });
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (k === 'w') wind.key = 0; else if (k === 'r') rainOn(0); });
function auto(on) { const b = $('#auto'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Stop' : 'Play it for me'; show.tl?.kill(); show.tl = null; wind.auto = 0; rainOn(0); if (!on) return;
  show.tl = gsap.timeline({ onComplete: () => auto(false) }).to(wind, { auto: 9, duration: 3, ease: 'power1.inOut' }).call(rainOn, [1], 3.2).to(wind, { auto: 17, duration: 3 }, 4).call(strike, [.5], 6).to(wind, { auto: 32, duration: 2.2 }, 6.6).call(strike, [1], 9).call(strike, [.7], 10.2).call(strike, [1], 11.6).call(strike, [.6], 14).call(strike, [.9], 16).to(wind, { auto: 9, duration: 2.4 }, 17).call(rainOn, [0], 18.6).to(wind, { auto: 0, duration: 1.6 }, 19).to({}, { duration: 1 }); }
$('#auto').addEventListener('click', () => auto(!show.tl));
$('#again').addEventListener('click', () => { pager.scrollTo(0, { duration: 2.4 }); wind.peak = 0; wind.turns = 0; iron.claps = 0; rain.secs = 0; house.times = 0; balls = 0; });

/* ---- sound: on from the start. Browsers keep a page silent until the first click, tap or key, so that is when it comes in.
   Where a browser allows it sooner it still waits for the page to have focus: a page nobody is looking at makes no noise ---- */
let sound = null, making = null, loud = false, heardAny = false, want = true; const KEEP = 'storm-sound', soundBtn = $('#sound'); try { want = sessionStorage.getItem(KEEP) !== 'off'; } catch { /* storage can be blocked */ }
const waiting = () => { root.classList.toggle('is-waiting', want && !loud); if (box.sea) fit(); }, told = () => { soundBtn.setAttribute('aria-pressed', want); waiting(); }; told();
const make = () => making ??= import('./sound.js').then(({ createSound }) => { sound = createSound(new AudioContext()); sound.ctx.addEventListener('statechange', () => { lost(); hear(); }); hear(); });
let lostAt = -1e4; const lost = () => { if (!loud || document.hidden || sound.ctx.state === 'running') return; loud = false; const t = performance.now(); if (t - lostAt > 5000) sound.ctx.resume().catch(() => {}); lostAt = t; setTimeout(waiting, 600); };   // headphones pulled out, a phone call: ask for it back once, after that the next click does it
addEventListener('focus', () => hear()); function hear() { if (loud || !want || sound?.ctx.state !== 'running' || !document.hasFocus()) return; const first = !heardAny; loud = heardAny = true; sound.out.gain.setTargetAtTime(1, sound.ctx.currentTime, first ? .7 : .15); waiting(); }   // the first time it swells up, so nobody jumps
const turnOn = () => { if (sound) { sound.ctx.resume().catch(() => {}); hear(); } else make().then(() => sound.ctx.resume()).catch(() => { making = null; }); };
const turnOff = () => { loud = false; if (!sound) return; sound.out.gain.setTargetAtTime(0, sound.ctx.currentTime, .06); setTimeout(() => { if (!loud) sound.ctx.suspend(); }, 400); };
soundBtn.addEventListener('click', () => { want = !loud; try { sessionStorage.setItem(KEEP, want ? 'on' : 'off'); } catch { /* as above */ } if (want) turnOn(); else turnOff(); told(); });
{ const signs = ['pointerdown', 'pointerup', 'keydown'], wake = (e) => { if (want && !loud && !soundBtn.contains(e.target)) turnOn(); }; for (const n of signs) addEventListener(n, wake, true); }   // the switch answers for itself
document.addEventListener('visibilitychange', () => { if (!sound) return; if (document.hidden) sound.ctx.suspend(); else if (want && heardAny) sound.ctx.resume().catch(() => {}); });
rain.onHit = (f, v) => { if (loud) sound.knock(f, v); }; iron.onClap = (v) => { if (loud) sound.clap(v); }; run.onThud = (v, p) => { if (loud) sound.thud(v, p); };

/* ---- titles lean with the wind, letter by letter ---- */
const titles = [], splits = []; const split = () => { for (const id of ['wind', 'rain', 'thunder', 'run', 'play']) splits.push(SplitText.create(`#${id} h2`, { type: 'words,chars', charsClass: 'ch', wordsClass: 'wd', tag: 'span', autoSplit: true, onSplit(self) { const i = titles.findIndex((t) => t.id === id); if (i >= 0) titles.splice(i, 1); titles.push({ id, ch: self.chars.map((el) => ({ el, set: gsap.quickSetter(el, 'css'), q: 0 })), rest: true }); } })); }, unsplit = () => { for (const s of splits.splice(0)) { s.kill?.(); s.revert(); } titles.length = 0; }; if (!still) split();
function lean(t, dt) { for (const T of titles) { const b = box[T.id]; if (!b) continue; const on = scrollY + vh > b.top && scrollY < b.top + b.h; if (!on) continue; const f = wind.force / 12, a = Math.pow(f, 1.2), j = shake.v; const away = T.id === 'play', n = T.ch.length; if (a < .012 && j < .02 && T.rest) continue; T.rest = a < .012 && j < .02 && !T.ch.some((c) => c.q > .001);
    T.ch.forEach((c, i) => { const g = Math.sin(t * 5.2 - i * .55) * .5 + .5, off = away && (wind.force > 10.35 + (n - 1 - i) * .09 || house.v > .15) ? 1 : 0; c.q += (off - c.q) * (1 - Math.exp(-dt / (off ? .75 : .42))); if (c.q < .001) c.q = 0; const q = c.q;
      c.set({ skewX: -(a * (15 + 15 * g) * (1 - q)).toFixed(2), x: (q * q * innerWidth * .9).toFixed(1), y: -(a * a * g * 7 + j * 9 * Math.abs(Math.sin(t * 43 + i * 2.1)) + Math.sin(q * 2.4) * vh * .2 - q * q * vh * .14).toFixed(2), rotation: (q * q * (170 + i * 28)).toFixed(1) }); }); } }

/* ---- frame ---- */
const at = (id) => { const b = box[id], y = scrollY; return { enter: clamp((y + vh - b.top) / vh), p: clamp((y - b.top) / Math.max(1, b.h - vh)) }; };
const slide = (e) => still ? (e > .5 ? 1 : 0) : 1 - Math.pow(1 - clamp(e / .94), 1.7);
const fades = {}, views = {}; for (const id of ['sea', 'wind', 'rain', 'thunder', 'run', 'play']) views[id] = $(`#${id} .view`); views.dennis = $('#dennis'); const lede = $('.hero__lede'); let ledeV = '1';
const settled = { sea: null, wind: null, rain: null, play: null }; let wild = false, ready = false, loaded = {}, dirty = 3, now = 0, last = 0, prevY = scrollY, balls = 0, wasDone = 0, prevAngle = 0, slatsShown = '', pose = -1, dark = null, foot = null, crossed = false, fell = false, leanBox = ''; const boxEl = $('#box');
wind.turns = 0; wind.key = 0;
function frame(time) {
  const raw = time - last, dt = Math.min(.05, raw || .016); last = now = time; lenis?.raf(time * 1000);
  const y = scrollY, dY = y - prevY; prevY = y; if (!still) scrollTurn(dY / dt); if (dY) dirty = 3;
  stepWind(dt, still ? 0 : time, still); if (wind.speed > 1.2) wind.turns += wind.speed * dt / (Math.PI * 2); cranks.forEach((c) => c()); shake.v *= Math.exp(-dt / .12);
  if (!box.sea) return;
  if (devicePixelRatio !== ratio) { ratio = devicePixelRatio; fit(); sharpen(); }   // no resize event tells of this
  const E = { wind: at('wind'), rain: at('rain'), iron: at('thunder'), run: at('run'), play: at('play') }, shut = { wind: slide(E.wind.enter), rain: slide(E.rain.enter), iron: slide(E.iron.enter), run: slide(E.run.enter) }, open = slide(E.play.enter), dusk = E.run.enter >= 1 && open > 0;
  const live = { rain: shut.rain > 0 && shut.iron < 1, iron: shut.iron > .3 && shut.run < 1, run: shut.run > 0 && open < 1 };
  if (live.rain) { stepRain(W, dt, E.rain.p, { still }); const r = rain.tilt.toFixed(3); if (r !== leanBox) boxEl.style.rotate = `${leanBox = r}rad`; } else { const to = show.rain; rain.level += (to - rain.level) * (1 - Math.exp(-dt / .35)); if (dusk && rain.level > .3) rain.secs += dt; }
  stepHouse(dt, wind.force, still); { const h = house.v > .3; if (h !== fell) { fell = h; dirty = 3; root.classList.toggle('is-down', h); $('#fallen').textContent = h ? 'You brought the house down.' : ''; } }
  if (live.iron || iron.heat > .01) stepIron(S, time, dt, live.iron ? dY : 0, { still });
  stepRun(W, dt, E.run.enter > .97 && live.run, { still }); if (run.done > wasDone) balls += run.done - wasDone; wasDone = run.done;
  if (loud) sound.frame({ force: wind.force, speed: wind.speed, sea: shut.wind < 1 || dusk ? wind.sea : 0, rain: rain.level, fill: rain.fill, iron: Math.min(1, iron.heat) });
  if (!still) lean(time, dt);
  const s = String(Math.round(16 * Math.abs(wind.speed) / (Math.PI * 2))); if (s !== slatsShown && live && shut.wind > 0 && shut.rain < 1) $('#slats').textContent = slatsShown = s;
  const mid = dusk ? +(house.v > .45) : shut.run > .55 ? 0 : shut.iron > .55 || shut.rain > .55 || shut.wind > .55 ? 1 : 0, d = !!mid; if (d !== dark) { dark = d; root.classList.toggle('on-dark', d); }
  const c = at('credits').enter > .5; if (c !== foot) { foot = c; root.classList.toggle('on-credits', c); }
  const x = words.some((t) => { const b = box[t.id], top = t.pin ? (y < b.top ? b.top - y : Math.min(0, b.top + b.h - t.pin - y)) : -y; return t.t + top < hub.b && t.b + top > hub.t && t.l < hub.r && t.r > hub.l && !(fades[t.id] < .12); }); if (x !== crossed) { crossed = x; root.classList.toggle('is-crossed', x); }
  if (E.play.enter >= 1) bill();
  if (!ready || !S.ok || document.hidden) return;
  if (still) { const f = Math.round(wind.force); if (f !== pose) { pose = f; dirty = 3; } if (house.down !== (house.v === 1) || rain.grab !== null || rain.key != null || Math.abs(iron.v) > 5 || rain.level > .02 || wind.drag || wind.hold) dirty = 3; if (dirty-- <= 0) { dirty = 0; return; } }
  // if the machine cannot keep up, draw fewer dots before dropping frames. Decided before the painting starts, because a change wipes the canvas
  if (arrived && (S.soft || !coming)) quality.frame(raw, dY !== 0 || wind.force > 4.5 || !!show.tl || iron.grab !== null || Math.abs(iron.v) > 120 || rain.grab !== null || house.v > 0);
  const o = { still, t: time };
  { const next = { sea: E.wind.enter, wind: E.rain.enter, rain: E.iron.enter, thunder: E.run.enter, run: 0, dennis: E.play.enter, play: at('bill').enter * 2 }, me = { sea: 1, wind: E.wind.enter, rain: E.rain.enter, thunder: E.iron.enter, run: E.run.enter, dennis: 1, play: E.play.enter }; for (const id in settled) { const s = me[id] > .97 && next[id] < .03; if (s !== settled[id]) { settled[id] = s; document.getElementById(id).classList.toggle('is-set', s); } } const thin = isNarrow(W); for (const id in next) { const over = id === 'run' || id === 'play' || (thin && id === 'rain');   // words are never see-through for long: they come when their flat is behind them and go before the next one arrives. These ones travel up past their machine, so they wait until they are clear of it
      const v = me[id] ? (Math.min(1 - step(.03, .13, next[id]), me[id] >= 1 ? 1 : over ? step(.84, .92, me[id]) : step(.62, .7, me[id]))).toFixed(2) : '0'; if (fades[id] !== v) { fades[id] = v; views[id].style.opacity = v; } } }
  // at full storm the title is gone and the sky is nearly dark, so the lines under it go too and the switches turn pale
  { const w = !still && (dusk || shut.wind < .55) && wind.sea > (wild ? .8 : .86); if (w !== wild) { wild = w; root.classList.toggle('is-wild', w); } }
  // on a phone held sideways the big waves reach the intro, so it steps aside for them
  if (E.wind.enter < 1) { const v = vh < 481 && innerWidth > 820 ? (1 - step(.36, .62, wind.sea)).toFixed(2) : '1'; if (v !== ledeV) lede.style.opacity = ledeV = v; }
  const view = dusk && open > .5 ? 'play' : shut.run > .5 ? 'run' : shut.iron > .5 ? 'thunder' : shut.rain > .5 ? 'rain' : shut.wind > .5 ? 'wind' : 'sea', q = copyBox[view]; if (q) Object.assign(quiet, q); quiet.on = q && (!isNarrow(W) || view !== 'sea') ? 1 : 0;
  S.begin(.85, .68, .235); const dtS = still ? 0 : dt;
  if (shut.wind < 1 || dusk) { drawSea(S, wind, still ? 0 : time, dtS, { still, dusk }); if (dusk && rain.level > .02) drawFall(S, time, dtS, rain.level, rain.fill, isNarrow(W) ? 470 : 640, { ...o, slant: wind.slant }); }
  if (shut.wind > 0 && shut.rain < 1 && loaded.wind) drawWind(S, wind, time, shut.wind, o);
  if (live.rain && loaded.rain) drawRain(S, time, dtS, shut.rain, o);
  if (shut.iron > 0 && shut.run < 1 && loaded.iron) drawIron(S, time, shut.iron, o);
  if (live.run && loaded.run) drawRun(S, time, shut.run * (1 - open), Math.max(0, y - (box.run.top + box.run.h - vh)) * u, o);
  S.end(); S.flash = Math.max(0, S.flash - (dusk || shut.wind < 1 ? 0 : dt / .34));
}
let billT = 0; const set = (id, v) => { const el = $(id); if (el.textContent !== v) el.textContent = v; };
function bill() { if (now - billT < .4) return; billT = now; const n = Math.round(wind.peak), sec = Math.round(rain.secs); set('#b-peak', NAMES[n]); set('#b-turns', String(Math.round(wind.turns))); set('#b-rain', sec ? `${sec} second${sec > 1 ? 's' : ''}` : 'none'); set('#b-claps', String(iron.claps)); set('#b-balls', String(balls)); set('#b-house', house.times ? 'Brought down' : 'Still standing'); set('#b-sound', heardAny ? 'Played out loud.' : 'Played in silence.'); if (iron.claps) set('#claps', ''); }

/* ---- calm or full: full unless the visitor says otherwise, which can happen halfway through the show ---- */
const spot = () => { const y = scrollY, id = ids.findLast((k) => box[k].top <= y + 1) || 'sea', b = box[id], pinned = Math.max(0, b.h - vh), d = y - b.top; return { id, p: pinned ? Math.min(1, d / pinned) : 0, past: Math.max(0, d - pinned) }; };
const said = () => $('#motion').setAttribute('aria-pressed', !still); said();
onMotion((calm, flip) => {
  const at = box.sea && spot(); flip(); still = calm; said(); if (calm) unsplit(); else split(); smooth(!calm); settleSea(); if (S) S.flash = 0; shake.v = wind.scroll = 0;
  fit(); if (at) { const b = box[at.id]; pager.scrollTo(b.top + at.p * Math.max(0, b.h - vh) + at.past, { immediate: true, force: true }); } prevY = scrollY; dirty = 3;   // scenes are shorter in the calm version, so keep the visitor's place
});
$('#motion').addEventListener('click', () => chooseMotion(!still));
$('#fullplease').addEventListener('click', () => { chooseMotion(false); $('#motion').focus({ preventScroll: true }); });

/* ---- load: the sea first. The machines are two screens further down, so they wait for the first scroll, and somebody who only looks in never downloads them ---- */
const times = (n, t) => t === 'm' ? .75 : !t ? 1 : n.startsWith('flat_') ? 2.8 : n === 'sky' ? 1.875 : 5 / 3;
const asked = new Set(); let coming = 0;   // pictures still on their way: with a card, those slow frames say nothing about drawing speed
// one more try after a dropped connection
const get = (u) => fetch(u).catch(() => new Promise((ok) => { setTimeout(ok, 1500); }).then(() => fetch(u)));
const load = async (n) => { asked.add(n); coming++; try { await bring(n); } finally { coming--; } }, bring = async (n) => { const t = tier, r = await get(`/art/${t && `${t}/`}${n}.webp${__ART__}`); if (!r.ok) throw Error(n); const img = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' }); if (t !== tier && S.tex[n]) return; S.upload(n, img, times(n, t)); dirty = 3; };
// swap in the large drawings one at a time; each small one stays up until its replacement is ready
async function sharpen() { if (tier || !arrived || !big()) return; tier = 'l'; for (const n of [...asked]) await load(n).catch(() => {}); }
const debug = import.meta.env.DEV || location.hash === '#debug', scrolled = () => new Promise((go) => { const see = () => { if (scrollY > 8) { removeEventListener('scroll', see); go(); } }; addEventListener('scroll', see, { passive: true }); see(); });
if (S) (async () => { fit(); await Promise.all(seaSprites.map(load)); ready = true; root.classList.add('is-ready'); dirty = 3; arrived = true; sharpen(); if (want) make().catch(() => { making = null; });
  if (!debug) await scrolled(); for (const k of ['wind', 'rain', 'iron', 'run']) { await Promise.all(machineSprites[k].map(load)); loaded[k] = true; dirty = 3; } root.classList.add('is-loaded'); })().catch(() => { S.ok = false; root.classList.add('no-gl'); });
new ResizeObserver(() => fit()).observe(document.body); addEventListener('resize', () => { fit(); sharpen(); }); document.fonts?.ready.then(fit);
gsap.ticker.add(frame);
if (debug) window.__storm = { wind, S, lenis: pager, rain, iron, run, box, show, auto, house, strike, get loud() { return loud; }, get sound() { return sound; }, get tier() { return tier; }, quality };
