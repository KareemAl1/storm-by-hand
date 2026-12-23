"""Which parts of each drawing are solid card, which are edges and which are empty. Writes src/cells.json for src/gl.js.

The renderer lays every drawing on a grid of 28 by 14 cells. Solid cells are drawn front to back, so whatever they hide is
never painted at all; empty cells are not drawn. Run this again after changing any artwork: python tools/cells.py"""
from PIL import Image
from scipy.ndimage import maximum_filter, minimum_filter
import json, pathlib
import numpy as np
R = pathlib.Path(__file__).resolve().parents[1]; P = R / "public/art"; NX, NY = 28, 14
SKIP = {"poster", "poster-l", "poster-m", "bill", "tear", "crank_wheel", "letters", "scraps", "grain"}   # not on the stage, or drawn piece by piece


def cells(f, soft):
    """solid, edge and shadow for every cell. soft: how far a shadow spreads, in dots of the standard drawing."""
    a = np.asarray(Image.open(f).convert("RGBA"))[..., 3]; h, w = a.shape
    k = w / Image.open(P / f.name).width                                   # the phone and large sets are the same drawing at another size
    m = max(3, round(6 * k)); lo = minimum_filter(a, 2 * m + 1, mode="nearest"); hi = maximum_filter(a, 2 * m + 1, mode="nearest"); s = max(1, round(soft * k)); far = maximum_filter(hi, 2 * s + 1, mode="nearest")
    out = []
    for j in range(NY):
        for i in range(NX):
            y = slice(j * h // NY, max(j * h // NY + 1, -(-(j + 1) * h // NY))); x = slice(i * w // NX, max(i * w // NX + 1, -(-(i + 1) * w // NX)))
            out.append((lo[y, x].min() >= 252, hi[y, x].max() > 0, far[y, x].max() > 0))
    return np.array(out)


res = {}
for f in sorted(P.glob("*.webp")):
    if f.stem in SKIP: continue
    sets = [cells(g, 48) for g in (f, P / "m" / f.name, P / "l" / f.name) if g.exists()]
    solid = np.all([s[:, 0] for s in sets], axis=0); any_ = np.any([s[:, 1] for s in sets], axis=0); shade = np.any([s[:, 2] for s in sets], axis=0)
    # one letter a cell: s solid, e edge, d nothing but shadow, . nothing at all
    res[f.stem] = "".join("s" if a else "e" if b else "d" if c else "." for a, b, c in zip(solid, any_, shade))
    print(f"{f.stem:12} solid {solid.mean():4.0%}  edge {(any_ & ~solid).mean():4.0%}  shadow only {(shade & ~any_).mean():4.0%}")
(R / "src/cells.json").write_text(json.dumps(res, indent=0) + "\n")
