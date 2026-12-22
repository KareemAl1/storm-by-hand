"""Painted flats, wind drum, rain box, thunder sheet, thunder run, bill. python build_machines.py [name ...]"""
from build_props import *
def rect(a, b, c, d): return [(a, b), (c, b), (c, d), (a, d)]
def field(m): return (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)).astype(np.float32)
def over(A, B, sh=.45, r=3):
    """glue piece B on piece A, with a small contact shadow"""
    a = B[..., 3:] / 255; s = nd.gaussian_filter(nd.shift(B[..., 3], (3 * K, 3 * K), order=0), r * K)[..., None] / 255; C = A.copy(); C[..., :3] *= 1 - sh * s
    return np.dstack([C[..., :3] * (1 - a) + B[..., :3] * a, np.maximum(A[..., 3], B[..., 3])])
FL = dict(wind=((20, 84, 66), "p_sea_dark", .55), rain=((22, 44, 82), "p_sea_dark", .6), iron=((25, 23, 21), "p_black", .5), chalk=((236, 230, 214), "p_cloth_241", .5))
def flat(n):
    col, tex, amt = FL[n]; z = ZOOM["z"] = 2.8 if BIG else 1.0; W, H = int(1300 * z), int(1090 * z); rng = R("flat" + n)
    t = tile(paint(tex)[120:1000, 120:1000] if tex != "p_black" else paint(tex), H, W, 0, 0, 1.5 * z); g = t.mean(-1, keepdims=True); b = np.array(col, np.float32) * (1 + amt * (g / g.mean() - 1))
    for _ in range(54):                                       # broad scenic brush, low contrast so words can sit on it
        x0, y0 = rng.uniform(-100, 1300), rng.uniform(-150, 1090); a = rng.normal(1.25, .22); L = rng.uniform(260, 760); q = np.linspace(0, 1, 60)
        p = np.c_[x0 + np.cos(a) * L * q + 30 * np.sin(q * 2.6), y0 + np.sin(a) * L * q]; lay2(b, p * z, rng.uniform(50, 130) * z, rng, np.array(col) * rng.uniform(.72, 1.34) if n != "chalk" else np.array(col) * rng.uniform(.93, 1.05), rng.uniform(.25, .55))
    b *= (1 + .07 * noise((H, W), 240 * z, rng, 1.4))[..., None]
    y = np.arange(-20, 1090 + 21, 10.0); e = 46 + 92 * (y / 1090) + nd.gaussian_filter1d(rng.normal(0, 1, y.size), 5) * 42 + nd.gaussian_filter1d(rng.normal(0, 1, y.size), 1.4) * 6
    s = poly_sdf(np.r_[np.c_[e, y], [[1500, 1290], [1500, -200]]] * z, H, W); s = np.minimum(s, 400 * z)
    im = finish(b, s, rng, edge=17 * z, rough=6 * z, fine=1.4 * z, k=z, var=1.1); ZOOM["z"] = 1.0; return "flat_" + n, save("flat_" + n, im, 1.25, 78)
def lay2(b, p, w, rng, col, gain):
    """scenic stroke: bristle marks from a real stroke, but in any flat colour"""
    H, W = b.shape[:2]; tmp = np.zeros_like(b); one = np.zeros_like(b)
    x0, y0 = np.maximum(p.min(0).astype(int) - int(w), 0); x1, y1 = p.max(0).astype(int) + int(w); x1, y1 = min(x1, W), min(y1, H)
    if min(x1 - x0, y1 - y0) < 8 * ZOOM["z"]: return
    c = np.zeros((y1 - y0, x1 - x0, 3), np.float32); lay(c, None, p - [x0, y0], w, rng, dry=.8, white=True); m = c.mean(-1, keepdims=True) / 235
    b[y0:y1, x0:x1] = b[y0:y1, x0:x1] * (1 - m * gain) + col * m * gain * (.75 + .4 * m)
def drum():
    rg = R("drum"); W = 660; n = int(W * K); gx, gy = grid(n, n); x, y = gx - W / 2, gy - W / 2; d = np.hypot(x, y); th = np.arctan2(y, x)
    ring = np.minimum(268 - d, d - 226); sp = np.full((n, n), -1e3, np.float32); teeth = sp.copy()
    for i in range(4):
        a = i * np.pi / 4 + np.pi / 16; sp = np.maximum(sp, np.minimum(15 - np.abs(-x * np.sin(a) + y * np.cos(a)), 240 - d))
    for i in range(16):
        a = i * np.pi / 8; u, v = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a); teeth = np.maximum(teeth, np.minimum(24 - np.abs(v), np.minimum(308 - u, u - 244)))
    s = field(np.maximum(np.maximum(ring, sp), 52 - d) > 0); w1 = tile(paint("p_wood"), n, n, 40, 30, 1.5)
    A = finish(shade(w1 * np.array([.62, .5, .4]), n, n, rg, .2), s, rg, edge=3.4 * K, rough=1.1 * K, fine=.6 * K, k=K)
    tt = field(teeth > 0); hue = .86 + .3 * ((np.floor((th / (np.pi / 8)) + .5) * 7919) % 5) / 5
    B = finish(tile(paint("p_wood"), n, n, 300, 380, 1.1) * np.array([1.02, .88, .72]) * hue[..., None], tt, rg, edge=3.6 * K, rough=1.0 * K, fine=.6 * K, k=K); r = over(A, B)
    hb = finish(tile(paint("p_iron")[300:900, 200:800], n, n, 0, 0, 1) * np.array([.42, .42, .42]), field(30 - d > 0), rg, edge=3 * K, rough=.8 * K, fine=.5 * K, k=K); return out("drum", over(r, hb))
def frame():
    rg = R("frame"); W, H = 620, 470; legs = [[(296, 6), (330, 6), (128, 440), (84, 440)], [(290, 6), (324, 6), (536, 440), (492, 440)]]; pc = [rect(20, 424, 600, 462), rect(168, 268, 452, 294)]
    r = None
    for i, q in enumerate([pc[1]] + legs + [pc[0]]):
        p = piece("f", W, H, q, "p_wood", rg, edge=3, rough=1.1, tint=[(.5, .38, .3), (.62, .47, .36), (.7, .54, .42), (.54, .42, .33)][i], tk=1.0); r = p if r is None else over(r, p)
    return out("frame", r)
def canvas():
    """taut over the top of the drum: nailed to the foot of the frame on the left, pulled down by an iron bar on the right"""
    rg = R("canvas"); W, H = 720, 800; a = np.linspace(np.radians(180), np.radians(360), 90); ro = 329 + 1.6 * np.sin(a * 16); ri = 301 + 1.2 * np.sin(a * 16)
    o = np.c_[360 + ro * np.cos(a), 360 + ro * np.sin(a)]; i = np.c_[360 + ri * np.cos(a), 360 + ri * np.sin(a)][::-1]
    pts = np.r_[[[72, 772], [44, 772], [31, 420]], o, [[690, 420], [694, 596], [664, 596], [661, 420]], i, [[59, 420]]]
    def post(b, s): g = b.mean(-1, keepdims=True); return np.array([232, 214, 170]) * (g / g.mean()) ** 1.5 * (1 + .06 * np.sin(np.arange(s.shape[1])[None, :, None] / K / 9))
    r = piece("canvas", W, H, pts, "p_cloth_241", rg, edge=2.6, rough=1.0, post=post)
    r = over(r, piece("nail", W, H, rect(30, 752, 88, 784), "p_wood", rg, edge=2.4, rough=.9, tint=(.92, .78, .62), tk=1.0)); return out("canvas", over(r, piece("bar", W, H, rect(640, 582, 716, 620), "p_iron", rg, edge=2.4, rough=.8, tint=(.5, .5, .52), tk=1.0)))
def ribbon():
    x = np.linspace(4, 636, 60); rg = R("ribbon"); w = 13 + 2 * np.sin(x / 40); top, bot = 20 - w, 20 + w
    chalk = lambda b, s: CHALK * np.clip(.94 + (b.mean(-1, keepdims=True) - b.mean()) / 240, .72, 1.04)
    return out("ribbon", piece("ribbon", 640, 40, np.r_[np.c_[x, top], [[622, 20]], np.c_[x, bot][::-1]], "p_cloth_241", rg, edge=1.5, rough=1.2, post=chalk))
def rainbox():
    r = []; W, H = 1060, 210; rg = R("rainbox"); hh, ww = int(H * K), int(W * K); gx, gy = grid(hh, ww)
    b = tile(paint("p_wood"), hh, ww, 20, 60, 1.6) * np.array([.26, .21, .19]); b *= (.7 + .5 * sm(0, 1, gy / H))[..., None]
    r.append(out("box_back", finish(b, np.minimum(np.minimum(gx - 18, W - 18 - gx), np.minimum(gy - 18, H - 18 - gy)).astype(np.float32) * K, rg, edge=1.2 * K, rough=.4 * K, fine=.4 * K, k=K)))
    s = field(np.minimum(np.minimum(np.minimum(gx - 8, W - 8 - gx), np.minimum(gy - 8, H - 8 - gy)), np.maximum(np.maximum(42 - gx, gx - W + 42), np.maximum(34 - gy, gy - H + 34))) > 0)
    r.append(out("box_front", finish(shade(tile(paint("p_wood"), hh, ww, 100, 330, 1.2) * np.array([.96, .8, .64]), hh, ww, rg, .2), s, rg, edge=4 * K, rough=1.4 * K, fine=.6 * K, k=K)))
    r.append(out("ledge", piece("ledge", 100, 26, rect(5, 6, 95, 20), "p_wood", R("ledge"), edge=2, rough=.7, tint=(.9, .72, .56))))
    r.append(out("trestle", piece("trestle", 300, 460, [(134, 6), (166, 6), (286, 450), (232, 450), (196, 318), (104, 318), (68, 450), (14, 450)], "p_wood", R("trestle"), edge=4, rough=1.6, tint=(.6, .47, .38))))
    c = 64; hh, ww = int(c * K), int(3 * c * K); gx, gy = grid(hh, ww); cx = (np.floor(gx / c) + .5) * c; d = np.hypot(gx - cx, gy - 32); k = np.floor(gx / c)
    rad = np.choose(k.astype(int).clip(0, 2), [24, 22, 27]); s = ((rad - d) * K).astype(np.float32) * np.ones((hh, ww), np.float32); rg = R("grain")
    col = np.stack([np.choose(k.astype(int).clip(0, 2), v) for v in ([170, 92, 176], [166, 100, 182], [92, 112, 190])], -1).astype(np.float32); g = tile(paint("p_sea_201")[300:1100, 540:880], hh, ww, 0, 0, .7).mean(-1, keepdims=True)
    lit = np.clip(1.06 - ((gx - cx) + (gy - 32)) / 70, .55, 1.5)[..., None]; r.append(out("grain", finish(col * lit * (g / g.mean()) ** .5, s, rg, edge=3.4 * K, rough=1.1 * K, fine=.6 * K, k=K))); return "rainbox", r
def thunder():
    r = []; W, H = 440, 960; hh, ww = int(H * K), int(W * K); rg = R("sheet"); gx, gy = grid(hh, ww); t = paint("p_iron")
    t = np.asarray(Image.fromarray(t.astype(np.uint8)).resize((ww, hh), Image.LANCZOS), np.float32) * np.array([.86, .88, .9]); 
    for _ in range(26): lay2(t, np.c_[np.full(50, rg.uniform(20, W - 20)) + 10 * np.sin(np.linspace(0, 3, 50)), np.linspace(*sorted(rg.uniform(-60, H + 60, 2)), 50)] * K, rg.uniform(14, 60) * K, rg, np.array([176, 190, 202]) * rg.uniform(.55, 1.25), rg.uniform(.2, .5))
    hole = np.minimum(np.hypot(gx - 40, gy - 30), np.hypot(gx - W + 40, gy - 30)) - 7; s = field(np.minimum(np.minimum(np.minimum(gx - 10, W - 10 - gx), np.minimum(gy - 10, H - 10 - gy)), hole) > 0)
    r.append(out("sheet", finish(shade(t, hh, ww, rg, .2), s, rg, edge=3 * K, rough=1.4 * K, fine=.6 * K, k=K)))
    r.append(out("batten", piece("batten", 520, 50, rect(8, 8, 512, 42), "p_wood", R("batten"), edge=3, rough=1.1, tint=(.8, .64, .5))))
    n = int(80 * K); gx, gy = grid(n, n); d = np.hypot(gx - 40, gy - 40); b = tile(paint("p_black"), n, n, 50, 50, 1.2) * np.array([.9, .85, .8]); hl = np.exp(-((np.hypot(gx - 32, gy - 32) - 13) / 3.2) ** 2) * sm(.2, -.8, np.cos(np.arctan2(gy - 32, gx - 32) - .8)); b = b * (1 - .8 * hl[..., None]) + CHALK * .85 * hl[..., None] + 14
    r.append(out("ball", finish(b, ((33 - d) * K).astype(np.float32), R("ball"), edge=2.2 * K, rough=.7 * K, fine=.5 * K, k=K)))
    for i in range(2): r.append(out(f"step{i}", piece("step", 300, 120, [(6, 26), (282, 10 + 6 * i), (292, 108), (10, 112)], "p_wood", R(f"step{i}"), edge=4.5, rough=1.8, tint=[(.92, .74, .58), (.74, .58, .46)][i])))
    return "thunder", r
def bill():
    r = []; k = 1.0; W, H = 760, 1040; rng = R("bill"); b = tile(paint("p_cloth_242")[60:1200, 60:1900], H, W, 700, 200, 1.0); g = b.mean(-1, keepdims=True); b = np.array([242, 236, 219]) * (g / g.mean()) ** .7; b *= (1 + .05 * noise((H, W), 200, rng))[..., None]
    gy, gx = np.mgrid[0:H, 0:W].astype(np.float32); s = np.minimum(np.minimum(gx - 16, W - 16 - gx), np.minimum(gy - 16, H - 16 - gy)); r.append(("bill", save("bill", finish(b, s, rng, edge=9, rough=5, fine=1.3, k=1.0, var=1.2), 1, 76)))
    z = 2 if BIG else 1; W, H = 2000 * z, 90 * z; t = tile(paint("p_black"), H, W, 0, 0, 1.4 * z) * np.array([.8, .74, .66]); x = np.arange(-20, 2021, 8.0); e = nd.gaussian_filter1d(rng.normal(0, 1, x.size), 7, mode="wrap") * 46 + 42; e[-6:] = e[:6]; s = poly_sdf(np.r_[np.c_[x, e], [[2100, 290], [-100, 290]]] * z, H, W)
    r.append(("tear", save("tear", finish(t, np.minimum(s, 300 * z), rng, edge=13 * z, rough=5 * z, fine=1.3 * z, k=float(z)), 1, 80))); return "bill", r
ALL2 = {**{f"flat_{n}": n for n in FL}, "drum": drum, "frame": frame, "canvas": canvas, "ribbon": ribbon, "rainbox": rainbox, "thunder": thunder, "bill": bill}
def go(n): t = time.time(); f = ALL2[n]; return n, (flat(f) if isinstance(f, str) else f()), round(time.time() - t, 1)
if __name__ == "__main__":
    names = sys.argv[1:] or list(ALL2)
    with Pool(min(4, len(names))) as p:
        for r in p.imap_unordered(go, names): print(*r, flush=True)
