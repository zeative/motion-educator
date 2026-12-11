"""A labelled contact sheet from a folder of stills: one tile per still, its second in the corner.

    python3 tools/sheet.py out/stills out/sheet.png [--cols 8] [--w 240]
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
src, dst = args[0], args[1]
cols = int(args[args.index("--cols") + 1]) if "--cols" in args else 8
tw = int(args[args.index("--w") + 1]) if "--w" in args else 240
files = sorted(f for f in os.listdir(src) if f.endswith(".png"))
if not files:
    raise SystemExit("no stills")
first = Image.open(os.path.join(src, files[0]))
th = round(tw * first.height / first.width)
rows = (len(files) + cols - 1) // cols
pad = 6
sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + pad) + pad), (30, 30, 34))
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 18)
except OSError:
    font = ImageFont.load_default()
for i, f in enumerate(files):
    im = Image.open(os.path.join(src, f)).convert("RGB").resize((tw, th), Image.LANCZOS)
    x, y = pad + (i % cols) * (tw + pad), pad + (i // cols) * (th + pad)
    sheet.paste(im, (x, y))
    d = ImageDraw.Draw(sheet)
    label = f"{float(f[:-4].split('_')[-1] if '_' in f else f[:-4].lstrip('abcdefghijklmnopqrstuvwxyz-')):.2f}"
    d.rectangle([x, y, x + 72, y + 24], fill=(0, 0, 0))
    d.text((x + 4, y + 2), label, fill=(255, 230, 80), font=font)
sheet.save(dst)
print(f"{len(files)} tiles -> {dst} ({sheet.width}x{sheet.height})")
