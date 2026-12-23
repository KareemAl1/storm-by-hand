"""Which parts of each wave can ever be seen? Writes a small map per wave to tools/seen, which card.py uses to leave the rest plain.

The waves overlap so much that about half of every one is always behind a nearer one or outside the picture, and paint nobody
can see is still paint everybody downloads. This tries thousands of poses at every shape of window, with the numbers and the
moves from src/sea.js. Run it again after changing them, then the sea drawings, and prove it with: node tools/seen.mjs"""
import json, pathlib, re, subprocess
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter, minimum_filter
R = pathlib.Path(__file__).resolve().parents[1]; OUT = R / "tools/seen"; Q, LW, POSES = 8, 2560, 700        # one dot of the map is 8 units of the stage
WIDTHS = [250, 380, 430, 462, 500, 600, 750, 899, 905, 1000, 1200, 1333, 1500, 1600, 1778, 1900, 2000, 2165, 2370, 2700, 3200, 4200, 6400]   # width of the window when its height is 1000


def numbers():
    js = (R / "src/sea.js").read_text(encoding="utf-8"); pick = lambda n: re.search(n + r" = (\{.*?\n?\})(?:;|, TABLET)", js, re.S).group(1)
    code = f"console.log(JSON.stringify([{pick('LAYERS')}, {pick('PHONE')}, {pick('TABLET')}]))"
    return json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)


def one(W):
    layers, phone, tablet = numbers(); names = list(layers); rng = np.random.default_rng(W); narrow = W < 900; wide = max(1, (W + 300) / 2000); w = LW * wide; solid = {}
    for n in names:
        a = np.asarray(Image.open(R / f"art/sprites/{n}.webp").getchannel("A").resize((LW // Q, layers[n]["h"] // Q), Image.BOX))
        solid[n] = minimum_filter(a, 5) > 250                  # two dots less than it really hides, because the waves also bend a little
    seen = {n: np.zeros(solid[n].shape, bool) for n in names}

    def pose(n, sea, dusk):
        l = layers[n]; amp = .16 + sea * .95; a = rng.uniform(0, 2 * np.pi); jx, jy = rng.uniform(-11, 11, 2); top = l["top"]; x = l["x"]
        if narrow: q = np.clip((W - 462) / 290, 0, 1); top = [p + (t - p) * q for p, t in zip(phone[n], tablet[n])]; x += dict(crest=-205, second=-480, fore=-200).get(n, 0)
        elif n == "crest": x += np.clip((W - 1560) * .5, -170, 0)
        r = np.sin(a + .7) * l["rr"] * amp
        return np.cos(r), np.sin(r), l["h"], x + np.sin(a) * l["ax"] * amp + jx + w * .3, top[0] + (top[1] - top[0]) * sea - (84 if dusk and n == "fore" else 0) - np.cos(a) * l["ay"] * amp * (.7 if narrow else 1) + jy

    for _ in range(POSES):
        sea = rng.choice([0, 1, rng.uniform()]); dusk = rng.random() < .4; at = {n: pose(n, sea, dusk) for n in names}
        for i, n in enumerate(names):
            H, C = solid[n].shape; v, u = np.mgrid[0:H, 0:C]; c, s, h, x0, y0 = at[n]; X, Y = ((u + .5) / C - .3) * w, (v + .5) / H * h; x, y = x0 + X * c - Y * s, y0 + X * s + Y * c
            ok = (x > -24) & (x < W + 24) & (y > -24) & (y < 1024)
            for m in names[i + 1:]:
                c, s, h, x0, y0 = at[m]; X, Y = x - x0, y - y0; H, C = solid[m].shape; iu = np.floor(((X * c + Y * s) / w + .3) * C).astype(int); iv = np.floor((-X * s + Y * c) / h * H).astype(int)
                inside = (iu >= 0) & (iu < C) & (iv >= 0) & (iv < H); ok[inside] &= ~solid[m][iv[inside], iu[inside]]
            seen[n] |= ok
    return seen


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    with Pool(8) as p: parts = p.map(one, WIDTHS, chunksize=1)
    for n in parts[0]:
        m = maximum_filter(np.any([s[n] for s in parts], axis=0), 3); Image.fromarray((m * 255).astype(np.uint8)).convert("1", dither=Image.NONE).save(OUT / f"{n}.png", optimize=True); print(f"{n:7} {m.mean():4.0%} can be seen")
