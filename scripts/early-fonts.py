"""Makes design C's three small font files from the full ones, for a quick first screen (PRD N07.1).

Only needed when a typeface changes, or when design C uses a thickness or width outside the ranges below. The build does not run it.
It needs Python with two packages from pypi.org, which the site itself does not use: fonttools 4.60.1 (MIT) and brotli 1.1.0 (MIT).

    python scripts/early-fonts.py

The small files hold the letters of ordinary American English and only the thicknesses and widths in the styles. The full files stay
beside them and serve every other letter. The ranges and letters here must be the same as in src/pages/design-c/styles/theme.css."""
import io
import os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets', 'gym', 'fonts')
LETTERS = [*range(0x20, 0x7F), 0xA0, 0xA9, 0xAE, 0xB7, 0xD7, 0xE9, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2122]
SLANTED = [c for c in LETTERS if c < 0x7F and (chr(c).isalpha() or chr(c) in " !&',-.?")] + [0xA0, 0x2019]   # headings and the tagline
FEATURES = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'liga', 'calt', 'rvrn', 'lnum', 'pnum', 'tnum']

for source, result, letters, ranges in [
    ('archivo-latin-standard-normal', 'archivo-early-normal', LETTERS, {'wght': (400, 900), 'wdth': (100, 125)}),
    ('archivo-latin-standard-italic', 'archivo-early-italic', SLANTED, {'wght': (500, 800), 'wdth': (112, 118)}),
    ('martian-mono-latin-wght-normal', 'martian-mono-early-normal', LETTERS, {'wght': (400, 600)}),
]:
    font = TTFont(os.path.join(FOLDER, source + '.woff2'), recalcTimestamp=False)
    options = subset.Options()
    options.layout_features, options.name_IDs, options.notdef_outline = FEATURES, ['*'], True   # '*' keeps the copyright and licence in the file
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=letters)
    cutter.subset(font)
    font.flavor = None
    between = io.BytesIO()
    font.save(between)
    between.seek(0)
    font = instancer.instantiateVariableFont(TTFont(between, recalcTimestamp=False), ranges)
    font.flavor = 'woff2'
    path = os.path.join(FOLDER, result + '.woff2')
    font.save(path)
    print(f'{result}: {os.path.getsize(path)} bytes')
