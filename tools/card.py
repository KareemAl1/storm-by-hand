"""Cut, tear and paint card. Every sprite on the stage is made here from flat paint sheets plus drawn shapes.
ART=l draws the large set for big, dense screens: the same shapes and the same random numbers, more dots."""
import numpy as np, pathlib, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from scipy.interpolate import interp1d
ROOT = pathlib.Path(__file__).resolve().parents[1]; RAW = ROOT / "art/raw"; BIG = os.environ.get("ART") == "l"; SPR = ROOT / ("art/sprites/l" if BIG else "art/sprites"); SPR.mkdir(parents=True, exist_ok=True)
CHALK = np.array([240, 237, 226], np.float32)
ZOOM = dict(z=1.0)                                             # how many times larger than the standard drawing the current sheet is
def paint(n):
    f = RAW / f"{n}.png"
    if not f.exists(): f = sorted(RAW.glob(f"{n}_*.png"))[0]   # sheets are saved with their seed
    return np.asarray(Image.open(f).convert("RGB"), np.float32)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(shape, scale, rng, ratio=1.0):
    """smooth noise in -1..1; scale in px, ratio stretches it horizontally"""
    h, w = shape; gh, gw = max(4, int(h / scale) + 3), max(4, int(w / (scale * ratio)) + 3)
    g = rng.standard_normal((gh, gw)).astype(np.float32)
    im = Image.fromarray(g).resize((int(gw * scale * ratio) + 1, int(gh * scale) + 1), Image.BICUBIC)
    a = np.asarray(im)[:h, :w]
    if a.shape != (h, w): a = np.asarray(Image.fromarray(g).resize((w, h), Image.BICUBIC))
    return np.clip(a / 2.2, -1, 1)
def tile(tex, h, w, ox=0, oy=0, k=1.0):
    if k != 1: tex = np.asarray(Image.fromarray(tex.astype(np.uint8)).resize((int(tex.shape[1] * k), int(tex.shape[0] * k)), Image.LANCZOS), np.float32)
    th, tw = tex.shape[:2]
    iy = np.abs((np.arange(h) + oy) % (2 * th - 2) - (th - 1)); ix = np.abs((np.arange(w) + ox) % (2 * tw - 2) - (tw - 1))
    return tex[iy][:, ix]
_str = None
def strokes():
    """eight real brush strokes lifted off the black card"""
    global _str
    if _str is None:
        _str = []
        for n, xs in (("p_sea_201", [(58, 506), (506, 914), (912, 1185), (1188, 1452)]), ("p_sea_202", [(76, 440), (440, 700), (700, 960), (980, 1490)])):
            a = paint(n)
            for x0, x1 in xs:
                c = a[50:1470, x0:x1]; d = (c[..., 1] - c[..., 0] * .9)
                al = np.maximum(sm(10, 34, d), sm(120, 180, c.min(-1)))
                _str.append((c, al))
    return _str
def lay(rgb, alpha_total, path, width, rng, dry=.5, tint=(1, 1, 1), gain=1.0, which=None, white=False):
    """lay one stroke along path (Nx2 px). dry: how much the bristles break up towards the end"""
    c, al = strokes()[rng.integers(8) if which is None else which]
    h, w = al.shape; H, W = rgb.shape[:2]
    seg = np.hypot(*np.diff(path, axis=0).T); L = seg.sum(); s = np.r_[0, np.cumsum(seg)] / L
    nt, nu = int(L * 1.7) + 2, int(width * 1.9) + 2
    t = np.linspace(0, 1, nt); px, py = np.interp(t, s, path[:, 0]), np.interp(t, s, path[:, 1])
    tx, ty = np.gradient(px), np.gradient(py); m = np.hypot(tx, ty) + 1e-6; nx, ny = -ty / m, tx / m
    u = np.linspace(-.5, .5, nu); taper = width * (.82 + .18 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)))
    X = (px[:, None] + nx[:, None] * u * taper[:, None]).astype(np.int32); Y = (py[:, None] + ny[:, None] * u * taper[:, None]).astype(np.int32)
    si = (t * (h - 1)).astype(int); sj = ((u + .5) * (w - 1)).astype(int); flip = rng.random() < .5
    if flip: sj = sj[::-1]
    n0 = nu if ZOOM["z"] == 1 else int(width / ZOOM["z"] * 1.9) + 2   # as many random numbers as the standard drawing uses
    C = c[si][:, sj]; A = al[si][:, sj]
    if white: C = CHALK * np.clip(.62 + C.mean(-1, keepdims=True) / 230, .7, 1.02)
    lum = C.mean(-1); br = nd.gaussian_filter1d(rng.standard_normal(n0).astype(np.float32), 1.4); br /= np.abs(br).max() + 1e-6
    if n0 != nu: br = np.interp(np.linspace(0, n0 - 1, nu), np.arange(n0), br).astype(np.float32)
    A = A * sm(-.25, .25, br[None] + (1.15 - dry * 1.9 * t[:, None] ** 1.5) + (lum - lum.mean()) / 90)
    ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H)
    X, Y, C, A = X[ok], Y[ok], C[ok], A[ok] * gain
    if not X.size: return                                     # stroke fell entirely off the sheet
    y0, y1, x0, x1 = Y.min(), Y.max() + 1, X.min(), X.max() + 1
    la = np.zeros((y1 - y0, x1 - x0, 1), np.float32); lc = np.zeros((y1 - y0, x1 - x0, 3), np.float32)
    la[Y - y0, X - x0, 0] = A; lc[Y - y0, X - x0] = np.clip(C * np.array(tint, np.float32), 0, 255)
    rgb[y0:y1, x0:x1] = rgb[y0:y1, x0:x1] * (1 - la) + lc * la
def spatter(rgb, pts, rng, col=CHALK, rmax=7.0):
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for x, y in pts:
        r = min(rmax, (.9 + rng.pareto(2.4) * 1.5) * ZOOM["z"]); e = 1 + rng.random() * .5; v = tuple(int(q * (.92 + .08 * rng.random())) for q in col)
        d.ellipse((x - r, y - r * e, x + r, y + r * e), fill=v)
    return np.asarray(im, np.float32)
def finish(rgb, sdf, rng, edge=14.0, rough=5.0, fine=1.6, cut=False, light=(-.75, -.65), k=1.0, var=.9, emap=1.0):
    """sdf: px inside(+). Tears the outline, bares the white core, adds thickness and raking light. returns RGBA float"""
    H, W = sdf.shape
    n = noise((H, W), 38 * k, rng) * rough + noise((H, W), 11 * k, rng) * rough * .55 + noise((H, W), 3.2 * k, rng) * fine
    out = sdf + (n if not cut else noise((H, W), 60 * k, rng) * 1.2)
    w = emap * edge * (1 + var * noise((H, W), 70 * k, rng, 1.6)) + noise((H, W), 9 * k, rng) * edge * .38 + noise((H, W), 2.6 * k, rng) * fine
    inn = out - np.maximum(w, 1.2 * k)
    a = sm(-.8, .8, out); p = sm(-.7, .7, inn)
    fib = 1 + .035 * noise((H, W), 2.2 * k, rng, 2.5) + .05 * noise((H, W), 24 * k, rng)
    core = CHALK[None, None] * fib[..., None]
    ridge = np.exp(-np.maximum(-inn, 0) / (3.2 * k)); core = core * (1 - .30 * ridge[..., None])
    lip = np.exp(-np.maximum(out, 0) / (2.2 * k)); core = core * (1 - .10 * lip[..., None])
    rgb = rgb * (1 - .32 * np.exp(-np.maximum(inn, 0) / (2.6 * k)))[..., None]
    c = rgb * p[..., None] + core * (1 - p[..., None])
    hgt = nd.gaussian_filter(p * .8 + a, 1.5 * k); gy, gx = np.gradient(hgt)
    c = c * (1 + np.clip(-(gx * light[0] + gy * light[1]) * -1.5, -.32, .22))[..., None]
    return np.dstack([np.clip(c, 0, 255), a * 255])
def poly_sdf(pts, H, W):
    im = Image.new("L", (W, H)); ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255); m = np.asarray(im) > 0
    return (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)).astype(np.float32)
def plain(im, name):
    """leave the parts of a wave that never reach the stage (tools/seen.py) in one soft colour: same picture, about half the download"""
    f = ROOT / f"tools/seen/{name}.png"
    if not f.exists(): return im
    q = im.width / 2560; m = Image.open(f).convert("L").resize(im.size, Image.BICUBIC).filter(ImageFilter.MaxFilter(2 * round(4 * q) + 1)).filter(ImageFilter.GaussianBlur(5 * q))
    m = m.point(lambda v: min(255, v * 2)); rgb = im.convert("RGB"); soft = rgb.resize((max(2, im.width // 160), max(2, im.height // 160)), Image.BOX).resize(im.size, Image.BICUBIC)
    out = Image.composite(rgb, soft, m); out.putalpha(im.getchannel("A")); return out
def save(name, rgba, ss=1.0, q=84):
    """bleed colour under the alpha edge, shrink from supersampled size, save webp + return size"""
    a = rgba[..., 3]; idx = nd.distance_transform_edt(a < 200, return_distances=False, return_indices=True)
    rgb = rgba[..., :3][idx[0], idx[1]]; mix = np.where((a > 200)[..., None], rgba[..., :3], rgb)
    im = Image.fromarray(np.dstack([mix, a]).clip(0, 255).astype(np.uint8))
    if ss != 1: im = im.resize((round(im.width / ss), round(im.height / ss)), Image.LANCZOS)
    if BIG:                                                    # the paint sheets are at their limit here, so give the brush marks their bite back
        al = im.getchannel('A'); im = im.convert('RGB').filter(ImageFilter.UnsharpMask(1.6, 90, 1)); im.putalpha(al)
    trim = (ROOT / f"tools/seen/{name}.png").exists(); im = plain(im, name)
    im.save(SPR / f"{name}.webp", quality=q + 3 * trim, alpha_quality=88, method=5 + trim, exact=True)   # a trimmed picture needs a little more quality for the same sharpness
    if not BIG: im.save(RAW / f"_{name}.png")
    return im.size
