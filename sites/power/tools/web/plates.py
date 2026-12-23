# Trims the pictures tools/web/plates.mjs draws to the plant itself and saves them as WebP:
#   python3 tools/web/plates.py
from pathlib import Path
from PIL import Image

folder = Path(__file__).resolve().parents[2] / 'public' / 'plates'
for png in sorted(folder.glob('*.png')):
    picture = Image.open(png).convert('RGBA')
    # ignore the faintest edge of a shadow when finding the plant
    left, top, right, bottom = picture.getchannel('A').point(lambda a: 255 if a > 12 else 0).getbbox()
    picture = picture.crop((max(0, left - 8), max(0, top - 8), min(picture.width, right + 8), min(picture.height, bottom + 8)))
    picture.thumbnail((1120, 800))
    picture.save(png.with_suffix('.webp'), quality=80, method=6)
    print(png.stem, picture.size)
    png.unlink()
