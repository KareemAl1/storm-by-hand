// Everything you hear is made here from noise and a few oscillators. No recordings. Silent until main.js opens the gain.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// VOLUME is how loud the whole visit is. It comes in by itself, so it has to sit under a conversation: around -30 LUFS over a visit, thunder included.
// Measure it with tools/listen.mjs after any change here.
const VOLUME = .13;
export function createSound(ctx) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .22; const soft = ctx.createWaveShaper(); soft.curve = Float32Array.from({ length: 1025 }, (_, i) => .86 * Math.tanh((i / 512 - 1) * 1.7)); soft.connect(ctx.destination); comp.connect(G(VOLUME, soft));
  // a soft ceiling just above, so the loudest clap cannot clip
  const out = G(0, comp);
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let b0 = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = .97 * b0 + .03 * w; d[i] = w * .5 + b0 * 3.2; }
  const noise = (to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, Math.random() * 3); return s; };
  // wind: cloth hiss through two moving bands, chopped by sixteen slats a turn
  const wGain = G(0, out), slat = G(.8, wGain), wLo = F('bandpass', 260, 1.5, slat), wHi = F('bandpass', 700, 6, G(.5, slat)); noise(wLo); noise(wHi, .83); const lfo = ctx.createOscillator(), depth = G(.2, slat.gain); lfo.type = 'triangle'; lfo.frequency.value = 2; lfo.connect(depth); lfo.start();
  // sea: a slow low bed
  const sGain = G(0, out), sLo = F('lowpass', 340, .4, sGain); noise(sLo, .5); const swell = ctx.createOscillator(), sw = G(.05, sGain.gain); swell.frequency.value = .14; swell.connect(sw); swell.start();
  // rain: a wash whose colour follows the filling, plus one tick for every knock in the box
  const rGain = G(0, out), rBand = F('bandpass', 2400, .7, rGain); noise(rBand, 1.2);
  // thunder: noise driven through the ringing modes of a hanging sheet, with a low rumble under it
  const bank = G(1), tIn = G(0, bank), tOut = G(1.15, out), drive = ctx.createWaveShaper(); drive.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4)); drive.connect(tOut); noise(tIn, .7);
  for (const [f, q, g] of [[43, 5, 2.6], [61, 9, 2.4], [88, 12, 2], [127, 14, 1.5], [173, 16, 1.2], [241, 18, .8], [338, 20, .55], [512, 14, .3], [905, 8, .16]]) bank.connect(F('bandpass', f, q, G(g, drive)));
  let tick = 0, thud = 0; const set = (p, v, k = .08) => p.setTargetAtTime(v, ctx.currentTime, k);
  const blip = (t, type, f0, f1, dur, vol, pan = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(out); o.start(t); o.stop(t + dur + .02); };
  const puff = (t, f, q, dur, vol, pan = 0) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + dur); p.pan.value = pan; s.connect(b).connect(g).connect(p).connect(out); s.start(t, Math.random() * 3.5, dur + .02); };
  return {
    ctx, out,
    frame({ force, speed, sea, rain, fill, iron }) {
      const b = force / 12, hz = 16 * speed / (Math.PI * 2);
      set(wGain.gain, Math.pow(b, 1.45) * .52); set(wLo.frequency, 170 + 620 * Math.pow(b, 1.3)); set(wHi.frequency, 420 + 1500 * Math.pow(b, 1.5)); set(lfo.frequency, clamp(hz, .5, 90)); set(depth.gain, .42 * (1 - .55 * b)); set(sGain.gain, .1 + sea * .26, .4); set(sw.gain, .02 + sea * .1, .4);
      set(rGain.gain, rain * (fill === 'peas' ? .34 : fill === 'shot' ? .26 : .2), .06); set(rBand.frequency, fill === 'peas' ? 1500 : fill === 'shot' ? 5200 : 820, .05); set(tIn.gain, iron * iron * .5, .03);
    },
    knock(fill, v) { const t = ctx.currentTime; if (t - tick < .014) return; tick = t; const p = Math.random() * 1.2 - .6, j = .8 + Math.random() * .4; if (fill === 'peas') puff(t, 1500 * j, 5, .035, .16 + .5 * v, p); else if (fill === 'shot') puff(t, 5600 * j, 7, .018, .1 + .4 * v, p); else { puff(t, 780 * j, 6, .06, .3 + .7 * v, p); blip(t, 'sine', 420 * j, 210, .05, .06 + .16 * v, p); } },
    clap(v) { const t = ctx.currentTime, g = G(0), s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = .6; s.connect(g); g.connect(bank); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.6 * v, t + .012); g.gain.exponentialRampToValueAtTime(.5 * v, t + .22); g.gain.exponentialRampToValueAtTime(.0005, t + 2.2 + 2.4 * v); s.start(t, Math.random() * 3); s.stop(t + 5); puff(t, 1900, .8, .09, .5 * v); blip(t, 'sine', 74, 31, 1.3, .55 * v); },
    thud(v, pan) { const t = ctx.currentTime; if (t - thud < .03) return; thud = t; const j = .85 + Math.random() * .4; blip(t, 'sine', 118 * j, 44 * j, .17, .42 * v, clamp(pan * 1.6 - .8, -.8, .8)); puff(t, 380 * j, 1.6, .07, .3 * v, clamp(pan * 1.6 - .8, -.8, .8)); },
  };
}
