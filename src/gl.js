// A very small sprite renderer: flat pieces of card, each with a soft cast shadow. No 3D, no water.
// A scene is a stack of big overlapping cards, so most of what a painter would lay down ends up covered. The solid middle of every
// piece is therefore drawn first, front to back, and whatever it hides is skipped; the torn edges and the shadows follow in the
// usual order. cells.json (tools/cells.py) knows which parts are solid. It matters most where there is no graphics card to help.
import CELLS from './cells.json';
const NX = 28, NY = 14;
const VS = `#version 300 es
in vec2 p; uniform mat3 m; uniform vec4 uv; uniform vec4 flex; uniform float bow; uniform vec2 res; uniform vec2 cell; uniform float z; out vec2 v; out vec2 e; out highp vec2 n; out float lit;
void main(){
  // flex: amount (units), phase, waves, kind. kind 0: a flat rocking along its length. 1: a sail held at the top.
  // 2: a ribbon held at its left end. 3: an iron sheet held at the top. bow bends kinds 2 and 3 as a whole.
  vec3 w = m * vec3(p, 1.0); float k = flex.w, a = (k > 2.5 ? p.y : p.x) * flex.z + flex.y, s = sin(a) * flex.x, c = cos(a) * flex.x;
  if (k < .5) { w.y += s; lit = c * .014; }
  else if (k < 1.5) { w.x += s * p.y; lit = c * p.y * .014; }
  else if (k < 2.5) { w.y += s * p.x + bow * p.x * p.x; lit = c * p.x * .02; }
  else { w.x += s * p.y + bow * p.y * sqrt(p.y); lit = c * p.y * .03 + bow * p.y * .0006; }
  lit = clamp(lit, k > 2.5 ? -.5 : -.22, k > 2.5 ? .6 : .22); v = uv.xy + p * uv.zw; n = fract(uv.xy * 37.0) + p * cell; e = p; gl_Position = vec4(w.x / res.x * 2.0 - 1.0, 1.0 - w.y / res.y * 2.0, z, 1.0);
}`;
// grain: the tooth of the card, at the screen's own sharpness. Without a graphics card it is pressed into each drawing once, when
// that arrives (PRESS), because working it out again for every dot of every frame takes as long as the rest of the painting
const cardWith = (tooth) => `#version 300 es
precision mediump float; in vec2 v; in highp vec2 n; in float lit; uniform sampler2D t; uniform sampler2D grain; uniform vec4 tint; uniform float flash; out vec4 o;
void main(){ vec4 c = texture(t, v); c.rgb *= tint.rgb * (1.0 + lit) * ${tooth}; c.rgb = mix(c.rgb, vec3(c.a), flash * 0.72); o = c * tint.a; }`;
const LIVE = cardWith('(0.87 + 0.26 * texture(grain, n).r)'), PRESSED = cardWith('1.13'), PRESS = `#version 300 es
precision mediump float; in vec2 v; uniform sampler2D t; uniform sampler2D grain; out vec4 o;
void main(){ vec4 c = texelFetch(t, ivec2(gl_FragCoord.xy), 0); o = vec4(c.rgb * (0.77 + 0.23 * texelFetch(grain, ivec2(gl_FragCoord.xy) & 255, 0).r), c.a); }`;
const SHADE = `#version 300 es
precision mediump float; in vec2 v; in vec2 e; uniform vec2 soft; uniform sampler2D t; uniform float dark; uniform float blur; out vec4 o;
void main(){ vec2 q = smoothstep(vec2(0.0), soft, min(e, 1.0 - e)); o = vec4(0.0, 0.0, 0.0, textureLod(t, v, blur).a * q.x * q.y * dark); }   // no hard edge where the piece fills its own picture`;
// drawn by the processor instead of a graphics card: Windows, Chrome and Linux each have their own name for it
const SOFTWARE = /basic render|swiftshader|software|llvmpipe|softpipe|warp/i;
const nameOf = (gl) => { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); };
export function createStage(canvas) {
  const opts = { alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' };
  // ask on a spare canvas, because smooth edges cost too much without a card and cannot be switched off afterwards
  const probe = document.createElement('canvas').getContext('webgl2', opts); if (!probe) return null;
  const soft = SOFTWARE.test(nameOf(probe)); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const gl = canvas.getContext('webgl2', { ...opts, antialias: !soft }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const program = (fs, names) => { const id = gl.createProgram(), U = {}; gl.attachShader(id, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(id, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(id, 0, 'p'); gl.linkProgram(id); for (const n of ['m', 'uv', 'flex', 'bow', 'res', 'cell', 'z', 't', ...names]) U[n] = gl.getUniformLocation(id, n); return { id, U }; };
  const card = program(soft ? PRESSED : LIVE, ['tint', 'flash', 'grain']), press = soft && program(PRESS, ['grain']), shade = program(SHADE, ['soft', 'blur', 'dark']);
  // one grid of points for everything, and for every drawing a list of its cells: edges, then solid, then where only its shadow falls
  const vs = [], is = [], part = {}; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) vs.push(i / NX, j / NY);
  const add = (i, j) => { const a = j * (NX + 1) + i; is.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); };
  const range = (map) => { const at = is.length, n = {}; for (const kind of 'esd') { for (let c = 0; c < NX * NY; c++) if (map[c] === kind) add(c % NX, c / NX | 0); n[kind] = is.length - at; } return { at: at * 2, edge: n.e, solidAt: (at + n.e) * 2, solid: n.s - n.e, all: n.s, shade: n.d }; };
  const grid = range('e'.repeat(NX * NY)); for (const n in CELLS) part[n] = range(CELLS[n]);
  const quad = { at: is.length * 2, edge: 6, solidAt: 0, solid: 0, all: 6, shade: 6 }; is.push(0, NX, NY * (NX + 1), NX, (NY + 1) * (NX + 1) - 1, NY * (NX + 1));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vs), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(is), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const aniso = soft ? null : gl.getExtension('EXT_texture_filter_anisotropic'), sharpest = soft ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR_MIPMAP_LINEAR;
  const S = { gl, soft, tex: {}, most: gl.getParameter(gl.MAX_TEXTURE_SIZE), W: 1, H: 1000, flash: 0, ok: true };
  const full = [0, 0, 1, 1], still = [0, 0, 0, 0], white = [1, 1, 1, 1], list = []; let count = 0, bound = null, dense = 1;
  { // card has a tooth: specks and short fibres, one dot of grain to one dot of canvas. It is stuck to each piece and moves with it
    const N = 256, a = new Float32Array(N * N), px = new Uint8Array(N * N), at = (x, y) => (y & 255) * N + (x & 255); let q = 7; const rnd = () => { q = q + 0x6D2B79F5 | 0; let z = Math.imul(q ^ q >>> 15, 1 | q); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
    for (let i = 0; i < a.length; i++) a[i] = (rnd() + rnd() - 1) * .5;
    for (let i = 0; i < 2600; i++) { let x = rnd() * N, y = rnd() * N, r = (rnd() - .5) * 1.5 + (rnd() < .3 ? 1.57 : 0); const v = (rnd() - .5) * .75, L = 5 + rnd() * 13; for (let k = 0; k < L; k++) { a[at(x | 0, y | 0)] += v; a[at(x | 0, (y | 0) + 1)] -= v * .55; x += Math.cos(r); y += Math.sin(r); r += (rnd() - .5) * .24; } }
    for (let i = 0; i < a.length; i++) px[i] = Math.max(0, Math.min(255, 127.5 + a[i] * 150));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);
  }
  gl.useProgram(card.id); gl.uniform1i(card.U.grain, 1); const frame = soft && gl.createFramebuffer(); if (soft) { gl.useProgram(press.id); gl.uniform1i(press.U.grain, 1); }
  const pressGrain = (from, w, h) => {
    const to = gl.createTexture(), { U } = press; gl.bindTexture(gl.TEXTURE_2D, to); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
    gl.bindTexture(gl.TEXTURE_2D, from); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.useProgram(press.id); gl.uniformMatrix3fv(U.m, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); gl.uniform4fv(U.uv, full); gl.uniform4fv(U.flex, still); gl.uniform1f(U.bow, 0); gl.uniform2f(U.res, 1, 1); gl.uniform1f(U.z, 0);
    gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, quad.at); gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.deleteTexture(from); gl.bindTexture(gl.TEXTURE_2D, to); gl.generateMipmap(gl.TEXTURE_2D); return to;
  };
  // size: how many times larger or smaller than the standard drawing this picture is, so its shadow stays as soft
  S.upload = (name, img, size = 1) => {
    let t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); if (soft) t = pressGrain(t, img.width, img.height); else gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, sharpest); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (S.tex[name]) gl.deleteTexture(S.tex[name].t); S.tex[name] = { t, mip: Math.log2(size), part: part[name] }; bound = null;
  };
  // a new size wipes the canvas, so unless a frame is about to be painted anyway (soon) the last one is put straight back: no black flash
  S.resize = (cssW, cssH, dpr, soon) => { const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr), wiped = canvas.width !== w || canvas.height !== h; if (wiped) { canvas.width = w; canvas.height = h; } S.H = 1000; S.W = 1000 * cssW / cssH; dense = h / 1000 / 256; gl.viewport(0, 0, w, h); if (wiped && count && !soon) S.end(); };
  let ground = [0, 0, 0]; S.begin = (r, g, b) => { ground = [r, g, b]; count = 0; };
  // place a w*h piece so that its anchor (ax, ay in 0..1) sits at x, y; rotation in radians; skew leans it like wind
  const mat = (o, x, y, w, h, ax, ay, r, sk, sx, sy) => {
    const c = Math.cos(r), s = Math.sin(r), a = c * sx * w, b = s * sx * w, cc = (-s - sk * c) * sy * h, d = (c - sk * s) * sy * h, m = o.m;
    m[0] = a; m[1] = b; m[3] = cc; m[4] = d; m[6] = x - a * ax - cc * ay; m[7] = y - b * ax - d * ay; m[8] = 1;
  };
  // is any of it on the stage? pad: how far it bends out of its own box
  const seen = (m, dx, dy, pad) => { const x = m[6] + dx, y = m[7] + dy; return x + Math.max(0, m[0]) + Math.max(0, m[3]) + pad > 0 && x + Math.min(0, m[0]) + Math.min(0, m[3]) - pad < S.W && y + Math.max(0, m[1]) + Math.max(0, m[4]) + pad > 0 && y + Math.min(0, m[1]) + Math.min(0, m[4]) - pad < S.H; };
  // o: {x,y,w,h, ax,ay, r, sk, sx,sy, uv, flex, tint, sh:[dx,dy,blur,alpha]}. Nothing is painted until S.end
  S.draw = (n, o) => {
    const T = S.tex[n]; if (!T) return; const { x, y, w, h, ax = 0, ay = 0, r = 0, sk = 0, sx = 1, sy = 1 } = o, flex = o.flex || still, bow = o.bow || 0, tint = o.tint || white; if (tint[3] <= 0) return;
    const q = list[count] ??= { m: new Float32Array(9), s: [0, 0, 0, 0] }; mat(q, x, y, w, h, ax, ay, r, sk, sx, sy); const pad = Math.abs(flex[0]) + Math.abs(bow);
    q.dark = o.sh && S.flash < .5 && seen(q.m, o.sh[0], o.sh[1], pad) ? o.sh[3] : 0; q.on = seen(q.m, 0, 0, pad); if (!q.on && !q.dark) return;
    count++; q.T = T; q.uv = o.uv || full; q.flex = flex; q.bow = bow; q.tint = tint; q.part = (!o.uv && T.part) || (pad ? grid : quad); q.solid = q.on && tint[3] === 1 && q.part.solid > 0; q.cw = w * Math.abs(sx); q.ch = h * Math.abs(sy);
    if (q.dark) { q.s[0] = o.sh[0]; q.s[1] = o.sh[1]; q.s[2] = Math.max(0, o.sh[2] + T.mip); q.s[3] = o.sh[2] * 5; }
  };
  const pose = (U, q, z) => { if (bound !== q.T) { gl.bindTexture(gl.TEXTURE_2D, q.T.t); bound = q.T; } gl.uniformMatrix3fv(U.m, false, q.m); gl.uniform4fv(U.uv, q.uv); gl.uniform4fv(U.flex, q.flex); gl.uniform1f(U.bow, q.bow); gl.uniform1f(U.z, 1 - z / 1024); };
  const paint = (q, i, at, n) => { const { U } = card; pose(U, q, i * 2 + 2); gl.uniform2f(U.cell, q.cw * dense, q.ch * dense); gl.uniform4fv(U.tint, q.tint); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at); };
  S.end = () => {
    gl.depthMask(true); gl.clearColor(ground[0], ground[1], ground[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shade.id); gl.uniform2f(shade.U.res, S.W, S.H); gl.useProgram(card.id); gl.uniform2f(card.U.res, S.W, S.H); gl.uniform1f(card.U.flash, S.flash);
    gl.disable(gl.BLEND); for (let i = count; i--;) if (list[i].solid) paint(list[i], i, list[i].part.solidAt, list[i].part.solid);
    gl.enable(gl.BLEND); gl.depthMask(false); let now = card;
    for (let i = 0; i < count; i++) { const q = list[i], P = q.part;
      if (q.dark) { const { U } = shade, m = q.m; if (now !== shade) gl.useProgram((now = shade).id); m[6] += q.s[0]; m[7] += q.s[1]; pose(U, q, i * 2 + 1); m[6] -= q.s[0]; m[7] -= q.s[1]; gl.uniform1f(U.blur, q.s[2]); gl.uniform2f(U.soft, Math.min(.3, q.s[3] / q.cw), Math.min(.3, q.s[3] / q.ch)); gl.uniform1f(U.dark, q.dark); gl.drawElements(gl.TRIANGLES, P.shade, gl.UNSIGNED_SHORT, P.at); }
      const n = q.solid ? P.edge : P.all; if (q.on && n) { if (now !== card) gl.useProgram((now = card).id); paint(q, i, P.at, n); } }
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.ok = false; document.documentElement.classList.add('no-gl'); });
  return S;
}
