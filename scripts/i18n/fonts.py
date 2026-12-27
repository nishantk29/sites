#!/usr/bin/env python3
"""Makes the fonts every translated site shares, for scripts the sites' own faces don't draw.

Each script joins the English family names (Alegreya and the battle face take a serif, Geist a sans) for its own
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
    'bn': dict(noto='Bengali', range='U+0964-0965, U+0980-09FF, U+200C-200D, U+25CC'),
    'pa': dict(noto='Gurmukhi', range='U+0964-0965, U+0A00-0A7F, U+200C-200D, U+25CC'),
    'gu': dict(noto='Gujarati', range='U+0964-0965, U+0A80-0AFF, U+200C-200D, U+20B9, U+25CC'),
    'or': dict(noto='Oriya', range='U+0964-0965, U+0B00-0B7F, U+200C-200D, U+25CC'),
    'ta': dict(noto='Tamil', range='U+0964-0965, U+0B80-0BFF, U+200C-200D, U+20B9, U+25CC'),
    'te': dict(noto='Telugu', range='U+0964-0965, U+0C00-0C7F, U+200C-200D, U+25CC'),
    'kn': dict(noto='Kannada', range='U+0964-0965, U+0C80-0CFF, U+200C-200D, U+25CC'),
    'ml': dict(noto='Malayalam', range='U+0964-0965, U+0D00-0D7F, U+200C-200D, U+25CC'),
    # Marathi is written in Hindi's letters.
    'mr': dict(like='hi'),
    # Urdu readers expect Nastaliq, not the Arabic face.
    'ur': dict(regular='notonastaliqurdu/NotoNastaliqUrdu[wght].ttf', bold='notonastaliqurdu/NotoNastaliqUrdu[wght].ttf',
               range='U+0600-06FF, U+0750-077F, U+08A0-08FF, U+200C-200F, U+FB50-FDFF, U+FE70-FEFF'),
    'ja': dict(serif='notoserifjp/NotoSerifJP[wght].ttf', sans='notosansjp/NotoSansJP[wght].ttf',
               range='U+2E80-2FFF, U+3000-30FF, U+4E00-9FFF, U+FF00-FFEF', pages_only=True),
    'ru': dict(serif='notoserif/NotoSerif[wdth,wght].ttf', sans='notosans/NotoSans[wdth,wght].ttf', range='U+0400-045F, U+0490-0491'),
    # Hausa's hooked letters.
    'ha': dict(serif='notoserif/NotoSerif[wdth,wght].ttf', sans='notosans/NotoSans[wdth,wght].ttf',
               range='U+0181, U+018A, U+0198-0199, U+01B3-01B4, U+0253, U+0257'),
}
# Latin letters a site's own file leaves out. Neither homepage face has Vietnamese, so Vietnamese is set whole in Noto.
# Turkish letters come with the homepage's own files.
LATIN = 'U+0020-024F, U+0300-036F, U+1E00-1EFF, U+2010-2027, U+20AB'
OWN = {
    'vi': [("'Shrikhand'", 'notoserif/NotoSerif[wdth,wght].ttf', 'serif', '400', LATIN),
           ("'Gabarito'", 'notosans/NotoSans[wdth,wght].ttf', 'sans', '400 900', LATIN)],
}
# The English family and the weights it really has, so a translated page is exactly as heavy as the English one.
FAMILIES = {'Alegreya': ('serif', ['400', '600']), 'Besley': ('serif', ['700']), "'Ibarra Real Nova'": ('serif', ['700']), "'Aref Ruqaa'": ('serif', ['700']),
            "'Della Respira'": ('serif', ['400']), 'Geist': ('sans', ['100 900']),
            # Power
            'Archivo': ('sans', ['500 800']), "'IBM Plex Sans'": ('sans', ['100 700']),
            # The homepage
            "'Shrikhand'": ('serif', ['400']), "'Gabarito'": ('sans', ['400 900']),
            # City Hall Explained: its headings are italic, and a face only joins a family at the same style
            "'Source Serif 4'": ('serif', ['400 700'], 'italic'), "'Schibsted Grotesk'": ('sans', ['400 800']),
            # Health Care
            "'Bricolage Grotesque'": ('sans', ['200 800']), "'Source Sans 3'": ('sans', ['200 900'])}
# Game Night: reading face and title face. Neither file has Turkish or Vietnamese letters.
FAMILIES.update({'Rubik': ('sans', ['300 900']), 'Unbounded': ('sans', ['100 900'])})
RUBIK, UNBOUNDED = 'rubik/Rubik[wght].ttf', 'unbounded/Unbounded[wght].ttf'
TURKISH = 'U+011E-011F, U+0130, U+015E-015F'
OWN['tr'] = [('Rubik', RUBIK, 'rubik', '300 900', TURKISH), ('Unbounded', UNBOUNDED, 'unbounded', '100 900', TURKISH)]
# Rubik has no Vietnamese.
OWN['vi'] += [('Rubik', 'notosans/NotoSans[wdth,wght].ttf', 'sans', '300 900', LATIN), ('Unbounded', UNBOUNDED, 'unbounded', '100 900', LATIN)]
# Headline faces whose range starts light: they still take the bold cut where a script has only two.
DISPLAY = {'Unbounded', "'Bricolage Grotesque'", "'Shrikhand'", "'Source Serif 4'"}


# Shrikhand is very heavy and declared at 400, so a script without it gets a heavy cut of its serif, or the homepage's
# titles come out thin beside the English ones. The face keeps the 400 it stands in for.
HEAVY = {"'Shrikhand'": 800}


def numbers(spec):
    for part in spec.split(','):
        a, _, b = part.strip()[2:].partition('-')
        yield from range(int(a, 16), int(b or a, 16) + 1)


def used(code, only=None):
    files = [*SITES.glob(f'{only}/i18n/**/{code}.json')] if only else [*SITES.glob(f'*/i18n/**/{code}.json'), *SITES.parent.glob(f'games/*/i18n/{code}.json')]
    text = ''.join(v for f in files for v in json.loads(f.read_text()).values())
    return sorted({c for c in text if ord(c) in set(numbers(SCRIPTS[code]['range']))})


def cut(cache, source, chars, out, weight=None):
    src = cache / source.split('/')[1]
    if not src.exists():
        urllib.request.urlretrieve(SOURCE + urllib.parse.quote(source), src)
    font = TTFont(src)
    axes = {a.axisTag for a in font['fvar'].axes} if 'fvar' in font else set()
    pins = {tag: value for tag, value in (('wdth', 100), ('wght', weight)) if value and tag in axes}
    if pins:
        # Saved and read again: subsetting the half-loaded instance fails.
        pinned = io.BytesIO()
        instancer.instantiateVariableFont(font, pins).save(pinned)
        font = TTFont(pinned)
    options = subset.Options(flavor='woff2', layout_features=['*'])
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=chars)
    subsetter.subset(font)
    subset.save_font(font, out, options)


HEADER = '/* Made by scripts/i18n/fonts.py. Noto, Amiri and the sites\' own fonts, SIL Open Font License. */\n'


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for code, s in SCRIPTS.items():
        files = code
        if 'like' in s:
            files, s = s['like'], SCRIPTS[s['like']]
        if 'noto' in s:
            n = s['noto']
            tail = 'wdth,wght' if n in ('Bengali', 'Tamil') else 'wght'
            s = dict(s, serif=f'notoserif{n.lower()}/NotoSerif{n}[{tail}].ttf', sans=f'notosans{n.lower()}/NotoSans{n}[wdth,wght].ttf')
        chars = used(code) if s.get('pages_only') else None
        if files == code:
            for kind in [k for k in ('serif', 'sans', 'regular', 'bold') if k in s]:
                cut(cache, s[kind], [ord(c) for c in chars] if chars else list(numbers(s['range'])), OUT / f'{code}-{kind}.woff2')
        # A script with its own bold file already heads with it.
        heavy = {} if 'bold' in s else {name: f'{files}-heavy' for name in HEAVY}
        if files == code and heavy:
            # Only the homepage wears these, so a script cut down to its characters takes the homepage's alone.
            letters = [ord(c) for c in used(code, 'sites-hub')] if s.get('pages_only') else list(numbers(s['range']))
            cut(cache, s['serif'], letters, OUT / f'{code}-heavy.woff2', HEAVY["'Shrikhand'"])
        if chars:
            (OUT / f'{code}.txt').write_text(''.join(chars) + '\n')
        adjust = f" size-adjust: {s['size']};" if 'size' in s else ''
        # The descriptors must be the English faces' own, or a browser keeps the English one and falls back for these
        # letters. A script cut in two weights picks one per face: bold for headings.
        cuts = [(name, kind, w) for name, (kind, weights, *_) in FAMILIES.items() for w in weights]
        if 'bold' in s:
            cuts = [(name, 'bold' if name in DISPLAY or int(w.split()[0]) >= 500 else 'regular', w) for name, (_, weights, *_) in FAMILIES.items() for w in weights]
        faces = [f"@font-face {{ font-family: {name}; src: url({heavy.get(name, f'{files}-{kind}')}.woff2) format('woff2'); font-weight: {w};{' font-style: italic;' if len(FAMILIES[name]) > 2 else ''} font-display: block; unicode-range: {s['range']};{adjust} }}"
                 for name, kind, w in cuts]
        (OUT / f'{code}.css').write_text(HEADER + '\n'.join(faces) + '\n')
    for code, faces in OWN.items():
        rules = []
        for family, source, name, weight, spec in faces:
            file = f'{code}-heavy' if family in HEAVY else f'{code}-{name}'
            cut(cache, source, list(numbers(spec)), OUT / f'{file}.woff2', HEAVY.get(family))
            rules.append(f"@font-face {{ font-family: {family}; src: url({file}.woff2) format('woff2'); font-weight: {weight}; font-display: block; unicode-range: {spec}; }}")
        (OUT / f'{code}.css').write_text(HEADER + '\n'.join(rules) + '\n')


if __name__ == '__main__':
    main(pathlib.Path(sys.argv[1]))
