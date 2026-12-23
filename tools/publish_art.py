"""Copy sprites to public/art, three-quarter-size versions for phones to m, and the large set (ART=l) for big screens to l."""
from PIL import Image
import pathlib, shutil, sys
from concurrent.futures import ThreadPoolExecutor
R = pathlib.Path(__file__).resolve().parents[1]; S = R / "art/sprites"; P = R / "public/art"; M = P / "m"; M.mkdir(parents=True, exist_ok=True); B = P / "l"; B.mkdir(exist_ok=True)
def go(f):
    d = P / f.name
    if "all" not in sys.argv and d.exists() and d.stat().st_mtime >= f.stat().st_mtime and (M / f.name).exists(): return
    shutil.copy2(f, d); im = Image.open(f); im.resize((max(1, im.width * 3 // 4), max(1, im.height * 3 // 4)), Image.LANCZOS).save(M / f.name, quality=80 + 3 * (R / f"tools/seen/{f.stem}.png").exists(), alpha_quality=85, method=6, exact=True)
with ThreadPoolExecutor(6) as ex: list(ex.map(go, S.glob("*.webp")))
for f in (S / "l").glob("*.webp"):
    if f.stem != "bill": shutil.copy2(f, B / f.name)          # the bill is never shown larger than it is drawn
sz = lambda d: sum(f.stat().st_size for f in d.glob("*.webp")) // 1024
print("desktop", sz(P), "KB, phone", sz(M), "KB, large", sz(B), "KB")
