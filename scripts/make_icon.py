# Generates build/icon.ico and renderer/logo.png for ESMAIRO Hub (needs: pip install pillow)
# Modern dark-tile + gold "hub emblem" design, matching public/hub-icon.svg.
from PIL import Image, ImageDraw
import os

S = 256
BG0 = (43, 36, 24)     # top-left dark bronze
BG1 = (12, 10, 7)      # bottom-right near-black
GOLD = (229, 192, 94)
GOLD_HI = (249, 229, 154)
GOLD_LO = (184, 144, 42)

# Diagonal dark gradient tile
g = Image.new('RGB', (S, S))
for y in range(S):
    for x in range(S):
        t = (x * 0.6 + y * 0.4) / S
        r = int(BG0[0] + (BG1[0] - BG0[0]) * t)
        gr = int(BG0[1] + (BG1[1] - BG0[1]) * t)
        b = int(BG0[2] + (BG1[2] - BG0[2]) * t)
        g.putpixel((x, y), (r, gr, b))

mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((4, 4, S - 4, S - 4), 58, fill=255)
im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
im.paste(g, (0, 0), mask)

d = ImageDraw.Draw(im)
# Thin gold stroke ring
d.rounded_rectangle((12, 12, S - 12, S - 12), 52, outline=(212, 175, 55, 128), width=3)

# Hub emblem: center node + 3 spokes + 3 satellite nodes
cx, cy = 128, 130
spokes = [  # (center -> satellite x, y)
    (128, 44),     # top
    (186, 166),    # bottom-right
    (70, 166),     # bottom-left
]
for (sx, sy) in spokes:
    # line + round endpoint
    d.line([(cx, cy), (sx, sy)], fill=GOLD, width=10)
    r = 14
    d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=GOLD)
# Outer ring around center
d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=(21, 17, 10, 255), outline=GOLD_HI, width=7)
# Center core
core = 9
d.ellipse([cx - core, cy - core, cx + core, cy + core], fill=GOLD_HI)

os.makedirs('build', exist_ok=True)
os.makedirs('renderer', exist_ok=True)
im.save('build/icon.ico', sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
im.save('renderer/logo.png')
print('Generated build/icon.ico and renderer/logo.png')
