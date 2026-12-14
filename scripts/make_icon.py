# Generates the ESMAIRO Hub Windows icon and renderer logo (pip install pillow).
from PIL import Image, ImageDraw
import os

S = 256
base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
px = base.load()
for y in range(S):
    for x in range(S):
        v = (x + y) / (2 * (S - 1))
        px[x, y] = (int(246 - 62 * v), int(220 - 36 * v), int(122 - 80 * v), 255)
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((8, 8, S - 8, S - 8), radius=58, fill=255)
icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))
icon.paste(base, (0, 0), mask)
d = ImageDraw.Draw(icon)
d.rounded_rectangle((10, 10, S - 10, S - 10), radius=58, outline=(255, 247, 210, 150), width=3)
# Bold E monogram with a subtle play cutout, matching the Hub's tool-focused identity.
d.polygon([(66, 55), (179, 55), (179, 86), (103, 86), (103, 113), (163, 113), (163, 143), (103, 143), (103, 171), (184, 171), (184, 202), (66, 202)], fill=(20, 17, 10, 255))
d.polygon([(132, 94), (173, 123), (132, 152)], fill=(246, 220, 122, 255))
os.makedirs('build', exist_ok=True)
os.makedirs('renderer', exist_ok=True)
icon.save('build/icon.ico', sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
icon.save('renderer/logo.png')
