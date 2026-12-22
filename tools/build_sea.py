"""Six torn-card waves. python build_sea.py [name ...]"""
import sys, time, zlib
from multiprocessing import Pool
from card import *
U, SS = (2.0, 1.2) if BIG else (1.2, 1.35); K = U * SS; WU = 2560          # px per stage unit, supersample, width in units
Z = ZOOM["z"] = K / 1.62
# crest control points: (x, y, kind) in units from the sprite's top left; p = peak, t = trough
L = dict(
 far=dict(h=420, pts=[(0,120,'t'),(190,60,'p'),(330,130,'t'),(560,44,'p'),(700,140,'t'),(900,70,'p'),(1080,132,'t'),(1290,36,'p'),(1450,128,'t'),(1640,84,'p'),(1790,140,'t'),(2010,48,'p'),(2180,126,'t'),(2380,74,'p'),(2560,130,'t')], n=46, sw=(18,44), ln=(90,240), tint=(.42,.62,.62), edge=8, base=.62),
 mid=dict(h=520, pts=[(0,200,'t'),(260,90,'p'),(520,220,'t'),(800,150,'p'),(1010,230,'t'),(1380,60,'p'),(1660,215,'t'),(1960,110,'p'),(2220,225,'t'),(2430,140,'p'),(2560,210,'t')], n=46, sw=(26,64), ln=(150,360), tint=(.6,.8,.78), edge=11, base=.75),
 crest=dict(h=800, pts=[(0,420,'t'),(560,40,'p'),(980,500,'t'),(1400,300,'p'),(1700,520,'t'),(2140,170,'p'),(2560,500,'t')], lean=.5, n=50, sw=(34,100), ln=(300,720), tint=(.92,1,.98), edge=17, base=.9),
 second=dict(h=640, pts=[(0,300,'t'),(230,150,'p'),(560,330,'t'),(1060,50,'p'),(1500,360,'t'),(1880,120,'p'),(2260,340,'t'),(2470,200,'p'),(2560,260,'t')], n=48, sw=(34,104), ln=(260,560), tint=(1,1.06,1.02), edge=16, base=.85),
 front=dict(h=620, pts=[(0,220,'t'),(180,130,'p'),(420,240,'t'),(600,70,'p'),(1000,310,'t'),(1330,190,'p'),(1560,300,'t'),(1800,60,'p'),(2130,300,'t'),(2380,140,'p'),(2560,240,'t')], n=46, sw=(30,92), ln=(240,520), tint=(.78,.86,.86), edge=18, base=.8),
 fore=dict(h=560, pts=[(0,150,'t'),(720,30,'p'),(1420,210,'t'),(1880,110,'p'),(2200,200,'t'),(2420,130,'p'),(2560,190,'t')], n=26, sw=(70,170), ln=(400,900), tint=(.26,.38,.37), edge=20, base=.42, dry=.6, whites=.12),
)
def crest(pts, x):
    y = np.empty_like(x)
    for (x0, y0, k0), (x1, y1, k1) in zip(pts, pts[1:]):
        m = (x >= x0) & (x <= x1); t = (x[m] - x0) / (x1 - x0)
        e = 1 - (1 - t) ** 1.75 if k0 == 'p' and k1 == 't' else (t ** 1.55 if k1 == 'p' and k0 == 't' else t)
        y[m] = y0 + (y1 - y0) * e
    return y
def make(name):
    t0 = time.time(); o = L[name]; rng = np.random.default_rng(zlib.crc32(name.encode()) + o.get('seed', 0)); W, H = int(WU * K), int(o['h'] * K)
    x = np.arange(-200, WU + 200, 1.0); P = o['pts']; lean = o.get('lean', .6)
    ext = [(P[0][0] - 400, P[0][1] + 60, 'p' if P[0][2] == 't' else 't')] + P + [(P[-1][0] + 400, P[-1][1] - 60, 'p' if P[-1][2] == 't' else 't')]
    y = crest(ext, x); n1 = nd.gaussian_filter1d(rng.normal(0, 1, x.size), 26); y = y + n1 / n1.std() * 4
    tx = [p[0] for p in ext if p[2] == 't']; ty = [p[1] for p in ext if p[2] == 't']; amp = np.maximum(np.interp(x, tx, ty) - y, 0)
    shift = lambda a: lean * a * (a / (a + 60)) ** 1.2                      # crests lean over to the right and break
    X = x + shift(amp)
    sdf = poly_sdf(np.r_[np.c_[X, y] * K, [[W + 300, H + 400], [-300, H + 400]]], H, W)
    base = tile(paint("p_black"), H, W, k=1.6 * Z) * np.array([.5, .74, .72]) * (.8 + .5 * o['base'])
    pk = [i for i, p in enumerate(ext) if p[2] == 'p' and i + 1 < len(ext)]
    def face(i, d, s0, s1, sag=0):
        """curve parallel to the breaking face of peak i, d units back into the wave"""
        (xa, ya, _), (xb, yb, _) = ext[i], ext[i + 1]; xs = np.linspace(xa + (xb - xa) * s0, xa + (xb - xa) * s1, 70); ys = np.interp(xs, x, y)
        px = xs + shift(np.maximum(np.interp(xs, tx, ty) - ys, 0)); yc = np.interp(xs[0] - d, x, y) - np.interp(xs[0], x, y)
        t = np.linspace(0, 1, 70); return np.c_[px - d * (1 - .25 * t), ys + yc * (1 - t) ** 1.2 + (d * .42 + 40) * t ** 1.3 + sag]
    def stroke(tint, wd, dry, gain=.95, white=False, near=False):
        i = pk[rng.integers(len(pk))]; back = ext[i][0] - ext[i - 1][0] if i else 300
        d = rng.uniform(0, 1) ** (1.6 if near else 1) * back * (1.05 if not near else .5); s0 = -.03 if rng.random() < .6 else rng.uniform(0, .4); s1 = min(1.35, s0 + rng.uniform(.5, 1.05))
        sag = 0 if rng.random() < .6 else rng.uniform(30, o['h'] * .42)
        p = face(i, d, max(s0, 0), min(s1, 1.0), sag); u = (p[4] - p[0]) / max(np.hypot(*(p[4] - p[0])), 1e-3); p = np.r_[[p[0] - u * wd * .55], p]
        e = p[-1] - p[-6]; e = e / max(np.hypot(*e), 1e-3); p = np.r_[p, [p[-1] + e * 60 * (s1 > 1)]]
        lay(base, None, p * K, wd * K, rng, dry=dry, tint=tint, gain=gain, white=white)
    g = np.array(o['tint']); A, B = o['sw']; n = int(o['n'] * 1.35)
    for _ in range(int(n * 1.3)): stroke(tuple(g * rng.uniform(.28, .5)), rng.uniform(A * 1.2, B * 1.5), rng.uniform(.2, .6))
    for _ in range(n): stroke(tuple(g * rng.uniform(.55, .95) * np.array([rng.uniform(.8, 1.5), 1, rng.uniform(.9, 1.25)])), rng.uniform(A, B), rng.uniform(.5, 1.05))
    for _ in range(int(n * .34)): stroke(tuple(g * rng.uniform(1.05, 1.4)), rng.uniform(A, B * .8), rng.uniform(.55, 1.1))
    for _ in range(int(n * o.get('whites', .5))): stroke((1, 1, 1), rng.uniform(3, A * .5), rng.uniform(.9, 1.25), gain=.85, white=True, near=True)
    gy, gx = np.gradient(nd.gaussian_filter(sdf, 10 * K)); lit = np.clip(gx * .75 + gy * .35, -1, 1)
    f = np.exp(-np.maximum(sdf, 0) / (150 * K)); base *= (1 + .34 * lit * f)[..., None]
    base *= (1 - .42 * sm(90 * K, o['h'] * .8 * K, sdf))[..., None]
    emap = np.ones((H, W), np.float32); gridx = np.arange(W)[None] / K; gridy = np.arange(H)[:, None] / K; pts = []
    for i in pk:
        a = float(np.interp(ext[i][0], x, amp)); cx, cy = ext[i][0] + shift(a), ext[i][1]
        emap += o.get('foam', 1.7) * np.exp(-(np.hypot((gridx - cx - 18) / 1.25, gridy - cy - 20) / (30 + a * .24)) ** 2)
        for _ in range(int(20 + a * .22)): pts.append(((cx + rng.normal(26, 20 + a * .2)) * K, (cy + abs(rng.normal(30, 18 + a * .26))) * K))
    base = spatter(base, pts, rng, rmax=5 * K)
    size = save(name, finish(base, sdf, rng, edge=o['edge'] * K, rough=5.5 * K, fine=1.5 * K, k=K, emap=emap), SS)
    return name, size, round(time.time() - t0, 1)
if __name__ == "__main__":
    names = sys.argv[1:] or list(L)
    with Pool(min(3, len(names))) as p:
        for r in p.imap_unordered(make, names): print(*r, flush=True)
