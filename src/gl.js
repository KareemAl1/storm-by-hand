// A very small sprite renderer: flat pieces of card, each with a soft cast shadow. No 3D, no water.
const VS = `#version 300 es
in vec2 p; uniform mat3 m; uniform vec4 uv; uniform vec4 flex; uniform float bow; uniform vec2 res; out vec2 v; out vec2 e; out float lit;
void main(){
  // flex: amount (units), phase, waves, kind. kind 0: a flat rocking along its length. 1: a sail held at the top.
  // 2: a ribbon held at its left end. 3: an iron sheet held at the top. bow bends kinds 2 and 3 as a whole.
  vec3 w = m * vec3(p, 1.0); float k = flex.w, a = (k > 2.5 ? p.y : p.x) * flex.z + flex.y, s = sin(a) * flex.x, c = cos(a) * flex.x;
  if (k < .5) { w.y += s; lit = c * .014; }
  else if (k < 1.5) { w.x += s * p.y; lit = c * p.y * .014; }
  else if (k < 2.5) { w.y += s * p.x + bow * p.x * p.x; lit = c * p.x * .02; }
  else { w.x += s * p.y + bow * p.y * sqrt(p.y); lit = c * p.y * .03 + bow * p.y * .0006; }
  lit = clamp(lit, k > 2.5 ? -.5 : -.22, k > 2.5 ? .6 : .22); v = uv.xy + p * uv.zw; e = min(p, 1.0 - p); gl_Position = vec4(w.x / res.x * 2.0 - 1.0, 1.0 - w.y / res.y * 2.0, 0.0, 1.0);
}`;
const FS = `#version 300 es
precision mediump float; in vec2 v; in vec2 e; in float lit; uniform vec2 soft; uniform sampler2D t; uniform vec4 tint; uniform float blur; uniform float mode; uniform float flash; out vec4 o;
void main(){
  if (mode > 0.5) { vec2 q = smoothstep(vec2(0.0), soft, e); float a = textureLod(t, v, blur).a * q.x * q.y;   // no hard edge where the piece fills its own picture
    o = vec4(0.0, 0.0, 0.0, a * tint.a); return; }
  vec4 c = texture(t, v); c.rgb *= tint.rgb * (1.0 + lit); c.rgb = mix(c.rgb, vec3(c.a), flash * 0.72); o = c * tint.a;
}`;
export function createStage(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {}; for (const n of ['m', 'uv', 'flex', 'res', 'tint', 'blur', 'mode', 'flash', 't', 'bow', 'soft']) U[n] = gl.getUniformLocation(pr, n);
  const NX = 28, NY = 14, vs = [], is = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) vs.push(i / NX, j / NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; is.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vs), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(is), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const S = { gl, tex: {}, half: 0, W: 1, H: 1000, flash: 0, ok: true };
  const m9 = new Float32Array(9), full = [0, 0, 1, 1], still = [0, 0, 0, 0], white = [1, 1, 1, 1];
  let bound = null;
  S.upload = (name, img) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    S.tex[name] = { t, w: img.width, h: img.height }; bound = null;
  };
  S.resize = (cssW, cssH, dpr) => { const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } S.H = 1000; S.W = 1000 * cssW / cssH; gl.viewport(0, 0, w, h); };
  S.begin = (r, g, b) => { gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.res, S.W, S.H); gl.uniform1f(U.flash, S.flash); };
  // place a w*h piece so that its anchor (ax, ay in 0..1) sits at x, y; rotation in radians; skew leans it like wind
  const mat = (x, y, w, h, ax, ay, r, sk, sx, sy) => {
    const c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, cc = (-s - sk * c) * sy, d = (c - sk * s) * sy;
    m9[0] = a * w; m9[1] = b * w; m9[2] = 0; m9[3] = cc * h; m9[4] = d * h; m9[5] = 0; m9[6] = x - a * w * ax - cc * h * ay; m9[7] = y - b * w * ax - d * h * ay; m9[8] = 1;
  };
  const bind = (n) => { const t = S.tex[n]; if (!t) return false; if (bound !== t) { gl.bindTexture(gl.TEXTURE_2D, t.t); bound = t; } return true; };
  // o: {x,y,w,h, ax,ay, r, sk, sx,sy, uv, flex, tint, sh:[dx,dy,blur,alpha]}
  S.draw = (n, o) => {
    if (!bind(n)) return; const { x, y, w, h, ax = 0, ay = 0, r = 0, sk = 0, sx = 1, sy = 1 } = o;
    gl.uniform4fv(U.uv, o.uv || full); gl.uniform4fv(U.flex, o.flex || still); gl.uniform1f(U.bow, o.bow || 0);
    if (o.sh && S.flash < .5) { mat(x + o.sh[0], y + o.sh[1], w, h, ax, ay, r, sk, sx, sy); gl.uniformMatrix3fv(U.m, false, m9); gl.uniform1f(U.mode, 1); gl.uniform1f(U.blur, Math.max(0, o.sh[2] - S.half)); const pad = o.sh[2] * 5; gl.uniform2f(U.soft, Math.min(.3, pad / w), Math.min(.3, pad / h)); gl.uniform4f(U.tint, 0, 0, 0, o.sh[3]); gl.drawElements(gl.TRIANGLES, is.length, gl.UNSIGNED_SHORT, 0); }
    mat(x, y, w, h, ax, ay, r, sk, sx, sy); gl.uniformMatrix3fv(U.m, false, m9); gl.uniform1f(U.mode, 0); gl.uniform4fv(U.tint, o.tint || white); gl.drawElements(gl.TRIANGLES, is.length, gl.UNSIGNED_SHORT, 0);
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.ok = false; document.documentElement.classList.add('no-gl'); });
  return S;
}
