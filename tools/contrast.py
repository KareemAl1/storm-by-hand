import json, sys, numpy as np; from PIL import Image
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); lum = lambda a: lin(a / 255.) @ np.array([.2126, .7152, .0722]); bad = []; n = 0; lo = 99
for j in json.load(open(sys.argv[1])):
    im = np.asarray(Image.open(j['file']).convert('RGB')).astype(float)
    for t in j['texts']:
        x, y = max(0, int(t['x'])), max(0, int(t['y'])); a = im[y:int(t['y'] + t['h']), x:int(t['x'] + t['w'])]
        if a.size == 0: continue
        bg = a.reshape(-1, 3); fg = np.array(t['c']) * t['o'] + bg * (1 - t['o']); L, F = lum(bg), lum(fg); c = (np.maximum(L, F) + .05) / (np.minimum(L, F) + .05); need = 3 if t['big'] else 4.5; share = float((c < need).mean()); n += 1; lo = min(lo, float(np.percentile(c, 5)))
        if share > .02: bad.append((round(share * 100), j['w'], j['id'], t['t'], round(float(np.percentile(c, 5)), 1)))
print(n, 'texts measured; lowest 5th-percentile contrast', round(lo, 2)); [print(f'{s}% of the area behind it is too close  {w} {i}  "{t}"  p5 {c}') for s, w, i, t, c in sorted(bad, reverse=True)]
