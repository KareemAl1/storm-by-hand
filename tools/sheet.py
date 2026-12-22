"""contact sheet: python sheet.py out.jpg cols width files..."""
import sys; from PIL import Image
o, c, w, fs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]; ims = [Image.open(f).convert("RGB") for f in fs]; ims = [i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) for i in ims]; h = max(i.height for i in ims); r = -(-len(ims) // c)
W = Image.new("RGB", (c * (w + 12) - 12, r * (h + 12) - 12), "#777"); [W.paste(i, ((k % c) * (w + 12), (k // c) * (h + 12))) for k, i in enumerate(ims)]; W.save(o, quality=86)
