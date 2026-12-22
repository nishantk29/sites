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

# The footer's picture: the seven plants standing in a row (two rows on a phone).
ORDER = ['gas-combined-cycle', 'gas-simple-cycle', 'wind', 'solar', 'battery', 'nuclear', 'hydro']
for name, rows in (('wide', [7]), ('narrow', [4, 3])):
    cell_w, cell_h = 240, 150
    shelf = Image.new('RGBA', (cell_w * max(rows), cell_h * len(rows)))
    plants = iter(ORDER)
    for row, count in enumerate(rows):
        start = (shelf.width - cell_w * count) // 2
        for i in range(count):
            picture = Image.open(folder / f'{next(plants)}-light.webp').convert('RGBA')
            picture.thumbnail((cell_w - 16, cell_h - 12))
            shelf.alpha_composite(picture, (start + i * cell_w + (cell_w - picture.width) // 2, row * cell_h + cell_h - picture.height - 6))
    shelf.save(folder / f'shelf-{name}.webp', quality=80, method=6)
    print('shelf', name, shelf.size)
