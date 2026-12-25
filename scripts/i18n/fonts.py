#!/usr/bin/env python3
"""Makes the fonts every translated site shares, for scripts the sites' own faces don't draw.

Each script joins the English family names (Literata and the battle face take a serif, Geist a sans) for its own
letters only, so the stylesheets don't change, digits and Latin names stay in the English face, and English pages
download nothing. Run after a translation changes; Chinese keeps only the characters the pages use.

    pip install fonttools brotli && python3 scripts/i18n/fonts.py <folder to keep the downloads in>
"""
import io, json, pathlib, sys, urllib.parse, urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = pathlib.Path(__file__).resolve().parent
SITES = HERE.parent.parent / 'sites'
OUT = HERE / 'client/fonts'
SOURCE = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
SCRIPTS = {
    # Amiri for all of it, not Noto's Arabic: some engines misplace Noto's dots and marks. Amiri reads small beside
    # Latin at one size, so it is drawn a step larger.
    'ar': dict(size='115%', regular='amiri/Amiri-Regular.ttf', bold='amiri/Amiri-Bold.ttf',
               range='U+0600-06FF, U+0750-077F, U+08A0-08FF, U+200C-200F, U+FB50-FDFF, U+FE70-FEFF'),
    'hi': dict(serif='notoserifdevanagari/NotoSerifDevanagari[wdth,wght].ttf', sans='notosansdevanagari/NotoSansDevanagari[wdth,wght].ttf',
               range='U+0900-097F, U+200C-200D, U+20B9, U+25CC, U+A8E0-A8FF'),
    'zh-Hans': dict(serif='notoserifsc/NotoSerifSC[wght].ttf', sans='notosanssc/NotoSansSC[wght].ttf',
                    range='U+2E80-2FFF, U+3000-30FF, U+4E00-9FFF, U+FF00-FFEF', pages_only=True),
}
# The English family and the weights it really has, so a translated page is exactly as heavy as the English one.
FAMILIES = {'Literata': ('serif', ['400', '600']), 'Besley': ('serif', ['700']), "'Ibarra Real Nova'": ('serif', ['700']), "'Aref Ruqaa'": ('serif', ['700']),
            "'Della Respira'": ('serif', ['400']), 'Geist': ('sans', ['100 900']),
            # Power
            'Archivo': ('sans', ['500 800']), "'IBM Plex Sans'": ('sans', ['100 700']),
            # The homepage
            "'Young Serif'": ('serif', ['400']), "'Familjen Grotesk'": ('sans', ['400 700']),
            # City Hall Explained: its headings are italic, and a face only joins a family at the same style
            "'Source Serif 4'": ('serif', ['400 700'], 'italic'), "'Schibsted Grotesk'": ('sans', ['400 800']),
            # Health Care
            "'Bricolage Grotesque'": ('sans', ['200 800']), "'Source Sans 3'": ('sans', ['200 900'])}
# Headline faces whose range starts light: they still take the bold cut where a script has only two.
DISPLAY = {"'Bricolage Grotesque'", "'Young Serif'", "'Source Serif 4'"}


def numbers(spec):
    for part in spec.split(','):
        a, _, b = part.strip()[2:].partition('-')
        yield from range(int(a, 16), int(b or a, 16) + 1)


def used(code):
    text = ''.join(v for f in SITES.glob(f'*/i18n/**/{code}.json') for v in json.loads(f.read_text()).values())
    return sorted({c for c in text if ord(c) in set(numbers(SCRIPTS[code]['range']))})


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for code, s in SCRIPTS.items():
        chars = used(code) if s.get('pages_only') else None
        for kind in [k for k in ('serif', 'sans', 'regular', 'bold') if k in s]:
            src = cache / s[kind].split('/')[1]
            if not src.exists():
                urllib.request.urlretrieve(SOURCE + urllib.parse.quote(s[kind]), src)
            font = TTFont(src)
            if 'fvar' in font and any(a.axisTag == 'wdth' for a in font['fvar'].axes):
                # Saved and read again: subsetting the half-loaded instance fails.
                narrowed = io.BytesIO()
                instancer.instantiateVariableFont(font, {'wdth': 100}).save(narrowed)
                font = TTFont(narrowed)
            options = subset.Options(flavor='woff2', layout_features=['*'])
            cut = subset.Subsetter(options)
            cut.populate(unicodes=[ord(c) for c in chars] if chars else list(numbers(s['range'])))
            cut.subset(font)
            subset.save_font(font, OUT / f'{code}-{kind}.woff2', options)
        if chars:
            (OUT / f'{code}.txt').write_text(''.join(chars) + '\n')
        adjust = f" size-adjust: {s['size']};" if 'size' in s else ''
        # The descriptors must be the English faces' own, or a browser keeps the English one and falls back for these
        # letters. A script cut in two weights picks one per face: bold for headings.
        cuts = [(name, kind, w) for name, (kind, weights, *_) in FAMILIES.items() for w in weights]
        if 'bold' in s:
            cuts = [(name, 'bold' if name in DISPLAY or int(w.split()[0]) >= 500 else 'regular', w) for name, (_, weights, *_) in FAMILIES.items() for w in weights]
        faces = [f"@font-face {{ font-family: {name}; src: url({code}-{kind}.woff2) format('woff2'); font-weight: {w};{' font-style: italic;' if len(FAMILIES[name]) > 2 else ''} font-display: swap; unicode-range: {s['range']};{adjust} }}"
                 for name, kind, w in cuts]
        (OUT / f'{code}.css').write_text('/* Made by scripts/i18n/fonts.py. Noto and Amiri fonts, SIL Open Font License. */\n' + '\n'.join(faces) + '\n')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
