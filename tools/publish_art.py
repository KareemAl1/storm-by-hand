"""Copy sprites to public/art, plus half-size versions for phones."""
from PIL import Image
import pathlib, shutil, sys
from concurrent.futures import ThreadPoolExecutor
R = pathlib.Path(__file__).resolve().parents[1]; S = R / "art/sprites"; P = R / "public/art"; M = P / "m"; M.mkdir(parents=True, exist_ok=True)
def go(f):
    d = P / f.name
    if d.exists() and d.stat().st_mtime >= f.stat().st_mtime and (M / f.name).exists(): return
    shutil.copy2(f, d); im = Image.open(f); im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.LANCZOS).save(M / f.name, quality=80, alpha_quality=85, method=5, exact=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(go, S.glob("*.webp")))
sz = lambda d: sum(f.stat().st_size for f in d.glob("*.webp")) // 1024
print("desktop", sz(P), "KB, phone", sz(M), "KB")
