"""Letters, ship, clouds, lightning, scraps, crank, sky. python build_props.py [name ...]"""
import sys, time, json, zlib
from multiprocessing import Pool
from PIL import ImageFont
from card import *
U = 1.2; SS = 2.0; K = U * SS
R = lambda n: np.random.default_rng(zlib.crc32(n.encode()))
def grid(H, W): return np.arange(W)[None] / K, np.arange(H)[:, None] / K
def out(name, rgba): return name, save(name, rgba, 1.2 if BIG else SS)   # drawn at 2.4 px per unit; saved at 1.2, or at 2 for the large set
def shade(b, H, W, rng, a=.12): return b * (1 + a * noise((H, W), 90 * K, rng))[..., None]
def sky():
    a = paint("p_cloth_241")[90:1190, 860:1980]; z = 1.875 if BIG else 1; W, H = int(2048 * z), int(1280 * z); b = tile(a, H, W, int(40 * z), int(30 * z), 1.25 * z)
    g = b.mean(-1, keepdims=True); b = b * .35 + (g / g.mean()) ** 1.25 * np.array([222, 176, 62]) * .65
    rng = R("sky"); b *= (1 + .07 * noise((H, W), 260 * z, rng, 2.2) + .05 * noise((H, W), 90 * z, rng, 3))[..., None]
    b *= (1 - .10 * sm(.55, 1.05, np.hypot((np.arange(W)[None] / W - .45), (np.arange(H)[:, None] / H - .4) * .8)))[..., None]
    im = Image.fromarray(b.clip(0, 255).astype(np.uint8)); im = im.filter(ImageFilter.UnsharpMask(1.6, 90, 1)) if BIG else im
    im.save(SPR / "sky.webp", quality=74, method=5); return "sky", (W, H)
def letters():
    f = ImageFont.truetype(str(RAW / "bodoni.ttf"), int(300 * K)); ax = [a["name"] for a in f.get_variation_axes()]
    f.set_variation_by_axes([11 if b"ptical" in n else 900 for n in ax]); meta = {}
    tex = paint("p_black"); pad = int(16 * K); asc = int(330 * K); H = int(440 * K); cells = []
    for i, ch in enumerate("Stormbyhand"):
        rng = R("L" + ch); x0, _, x1, _ = f.getbbox(ch, anchor="ls"); W = x1 - x0 + 2 * pad
        im = Image.new("L", (W, H)); ImageDraw.Draw(im).text((pad - x0, asc), ch, font=f, fill=255, anchor="ls"); m = np.asarray(im) > 127
        d = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)).astype(np.float32)
        b = shade(tile(tex, H, W, 300 * i, 210 * i, 1.7) * np.array([.72, .66, .56]), H, W, rng, .2)
        if m.sum(): b = b + 9 * noise((H, W), 5 * K, rng, .2)[..., None]
        e = 3.4 * K; cells.append((ch, finish(b, d + e, rng, edge=e, rough=0, fine=.5 * K, cut=True, k=K, var=.45), f.getlength(ch) / K, x0 / K))
    tw = 2048; x = y = 0; at = np.zeros((int(1000 * SS * 1), int(tw * SS), 4), np.float32); at[..., :3] = 20; row = 0
    for ch, c, adv, bx in cells:
        ys = np.where(c[..., 3].max(1) > 0)[0]; y0, y1 = ys[0] - 4, ys[-1] + 4; c = c[y0:y1]; h, w = c.shape[:2]
        if x + w > at.shape[1]: x = 0; y += row + 8; row = 0
        at[y:y + h, x:x + w] = c; row = max(row, h)
        meta[ch] = dict(uv=[x / at.shape[1], y / at.shape[0], w / at.shape[1], h / at.shape[0]], w=round(w / K, 2), h=round(h / K, 2), adv=round(adv, 2), bx=round(bx - 16, 2), top=round((asc - y0) / K, 2)); x += w + 8
    (SPR / "letters.json").write_text(json.dumps(meta)); return out("letters", at)
def piece(name, W, H, pts, tex, rng, edge=5, rough=1.6, cut=False, post=None, tk=1.3, tint=1.0, sdf=None):
    w, h = int(W * K), int(H * K); s = poly_sdf(np.array(pts, float) * K, h, w) if sdf is None else sdf
    b = shade(tile(paint(tex), h, w, int(rng.integers(300)), int(rng.integers(300)), tk) * np.array(tint), h, w, rng)
    if post: b = post(b, s)
    return finish(b, s, rng, edge=edge * K, rough=rough * K, fine=.7 * K, cut=cut, k=K)
def curve(p, n=14):
    p = np.array(p, float); t = np.arange(len(p)); k = "cubic" if len(p) > 3 else "quadratic"; T = np.linspace(0, len(p) - 1, (len(p) - 1) * n + 1); return np.c_[interp1d(t, p[:, 0], k)(T), interp1d(t, p[:, 1], k)(T)]
def verm(n): a = paint("p_vermilion"); return a[430:810, 280:760]
def ship():
    rng = R("ship"); W, H = 470, 200
    deck = curve([(14, 40), (110, 66), (230, 74), (350, 62), (452, 26)]); keel = curve([(438, 72), (392, 138), (300, 168), (180, 166), (92, 140), (34, 88)])
    def post(b, s):
        gx, gy = grid(*s.shape); y = np.interp(gx[0], deck[:, 0], deck[:, 1])[None]
        for o, t in ((20, 6), (34, 2.4)): m = sm(t, t - 1.2, np.abs(gy - y - o - 1.3 * noise(s.shape, 24 * K, rng))); b = b * (1 - m[..., None]) + CHALK * .97 * m[..., None]
        return b
    hull = piece("hull", W, H, np.r_[deck, keel], "p_black", rng, edge=6, rough=1.8, post=post, tint=(.8, .82, .86)); r = [out("hull", hull)]
    mast = piece("mast", 26, 420, [(9, 4), (16, 4), (19, 416), (7, 416)], "p_wood", R("mast"), edge=1.6, rough=.5, tint=(.42, .36, .32)); r.append(out("mast", mast))
    sails = dict(main=(210, 250, curve([(28, 20), (108, 30), (186, 12)]).tolist() + curve([(186, 12), (203, 110), (184, 226)]).tolist() + curve([(184, 226), (100, 240), (14, 214)]).tolist() + curve([(14, 214), (36, 118), (28, 20)]).tolist()),
                 fore=(170, 250, curve([(16, 14), (96, 120), (158, 236)]).tolist() + curve([(158, 236), (84, 226), (12, 228)]).tolist() + curve([(12, 228), (26, 120), (16, 14)]).tolist()),
                 top=(130, 96, [(12, 14), (118, 44), (18, 84)]))
    for n, (w, h, pts) in sails.items():
        rg = R(n); hh, ww = int(h * K), int(w * K); s = poly_sdf(np.array(pts) * K, hh, ww)
        b = tile(verm(n), hh, ww, int(rg.integers(200)), int(rg.integers(200)), 2.2); b = b * np.array([1.05, .86, .74]); b = shade(b, hh, ww, rg, .16)
        gx = np.arange(ww)[None] / ww; b = b * (1.1 - .3 * gx + .08 * np.sin(gx * 9))[..., None]
        r.append(out("sail_" + n, finish(b, s, rg, edge=5 * K, rough=2.2 * K, fine=.8 * K, k=K)))
    return "ship", r
def clouds():
    r = []
    for i, (w, h, bl) in enumerate([(560, 210, 7), (430, 170, 6), (640, 180, 9)]):
        rg = R(f"cloud{i}"); hh, ww = int(h * K), int(w * K); gx, gy = grid(hh, ww); s = np.full((hh, ww), -1e4, np.float32)
        for j in range(bl):
            t = (j + .5) / bl; cx = 60 + t * (w - 120); rr = (h * .25) * (1.25 - abs(t - .45) * 1.1) * rg.uniform(.8, 1.2); cy = h * .56 - rr * rg.uniform(.2, .75)
            s = np.maximum(s, (rr - np.hypot((gx - cx) / 1.55, gy - cy)) * K)
        s = np.minimum(s, (h * .74 - gy + 6 * np.sin(gx / 34)) * K).astype(np.float32); s = (nd.distance_transform_edt(s > 0) - nd.distance_transform_edt(s <= 0)).astype(np.float32)
        b = tile(paint("p_black"), hh, ww, 90 * i, 40, 1.8) * np.array([.86, .8, .7])
        for _ in range(9):
            x0, y0 = rg.uniform(-40, w * .5), rg.uniform(h * .28, h * .72); ln = rg.uniform(w * .45, w * .8); p = np.c_[np.linspace(x0, x0 + ln, 50), y0 + 16 * np.sin(np.linspace(0, 2.4, 50)) * rg.uniform(-1, 1)] * K
            lay(b, None, p, rg.uniform(12, 34) * K, rg, dry=rg.uniform(.9, 1.25), tint=(1, 1, 1), gain=.1 + .16 * rg.random(), white=True)
        r.append(out(f"cloud{i}", finish(b, s, rg, edge=8 * K, rough=3.2 * K, fine=K, k=K)))
    return "clouds", r
def bits():
    r = []
    bolt = [(92, 4), (30, 190), (84, 178), (26, 370), (78, 356), (18, 596), (150, 300), (96, 312), (160, 140), (106, 152), (150, 4)]
    chalk = lambda b, s: CHALK * np.clip(.9 + (b.mean(-1, keepdims=True) - b.mean()) / 260, .72, 1.04)
    r.append(out("bolt", piece("bolt", 180, 606, bolt, "p_cloth_241", R("bolt"), edge=5, rough=2, post=chalk)))
    # scraps: 4x2 atlas of torn bits, raw card and painted
    rg = R("scraps"); c = 64; W, H = 4 * c, 2 * c; s = np.full((int(H * K), int(W * K)), -40 * K, np.float32); gx, gy = grid(*s.shape)
    for i in range(8):
        cx, cy = (i % 4 + .5) * c, (i // 4 + .5) * c; a = np.sort(rg.uniform(0, 6.28, 7)); rr = rg.uniform(11, 25, 7); q = poly_sdf(np.c_[cx + np.cos(a) * rr * 1.1, cy + np.sin(a) * rr * .8] * K, *s.shape); s = np.maximum(s, q)
    b = tile(paint("p_sea_201")[300:1100, 540:880], *s.shape, 0, 0, 1.2); r.append(out("scraps", finish(b, s, rg, edge=9 * K, rough=2 * K, fine=.8 * K, k=K, var=1.6)))
    r.append(out("strip", piece("strip", 14, 420, [(4, 3), (9, 3), (11, 417), (3, 417)], "p_cloth_241", R("strip"), edge=1, rough=.5, post=chalk)))
    return "bits", r
def crank():
    rg = R("crank"); W = 320; n = int(W * K); gx, gy = grid(n, n); d = np.hypot(gx - 160, gy - 160); th = np.arctan2(gy - 160, gx - 160)
    ring = np.minimum(118 - d, d - 88); sp = np.minimum(np.abs(np.sin(th * 4)) * -d + 8.5, np.minimum(110 - d, d - 12)); hub = 30 - d; s = np.maximum(np.maximum(ring, sp), hub)
    s = ((nd.distance_transform_edt(s > 0) - nd.distance_transform_edt(s <= 0))).astype(np.float32)
    b = tile(paint("p_black"), n, n, 0, 0, 1.6) * np.array([.9, .86, .8]); r = [out("crank_wheel", finish(b, s, rg, edge=3.4 * K, rough=.9 * K, fine=.6 * K, k=K))]
    w, h = 210, 76; hh, ww = int(h * K), int(w * K); gx, gy = grid(hh, ww); arm = np.minimum(14 + 0 * gx - np.abs(gy - 38) * 1.0, np.minimum(gx - 14, 176 - gx)); knob = 27 - np.hypot(gx - 172, gy - 38)
    arm = np.maximum(arm, 22 - np.hypot(gx - 34, gy - 38)); s1 = ((nd.distance_transform_edt(arm > 0) - nd.distance_transform_edt(arm <= 0))).astype(np.float32); s2 = ((nd.distance_transform_edt(knob > 0) - nd.distance_transform_edt(knob <= 0))).astype(np.float32)
    wood = tile(paint("p_wood"), hh, ww, 60, 380, 1.0) * np.array([.86, .72, .56]); A = finish(wood, s1, rg, edge=2.6 * K, rough=.8 * K, fine=.5 * K, k=K)
    B = finish(tile(verm(0), hh, ww, 50, 50, 1.6) * np.array([1.08, .82, .66]), s2, rg, edge=3 * K, rough=.8 * K, fine=.5 * K, k=K); a = B[..., 3:] / 255
    shd = nd.shift(B[..., 3], (4 * K, 3 * K)); shd = nd.gaussian_filter(shd, 3 * K)[..., None] / 255; A[..., :3] *= 1 - .5 * shd
    r.append(out("crank_arm", np.dstack([A[..., :3] * (1 - a) + B[..., :3] * a, np.maximum(A[..., 3], B[..., 3])]))); return "crank", r
ALL = dict(sky=sky, letters=letters, ship=ship, clouds=clouds, bits=bits, crank=crank)
def run(n): t = time.time(); return (*ALL[n](), round(time.time() - t, 1))
if __name__ == "__main__":
    names = sys.argv[1:] or list(ALL)
    with Pool(min(3, len(names))) as p:
        for r in p.imap_unordered(run, names): print(*r, flush=True)
