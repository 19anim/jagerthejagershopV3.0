# The two fonts of the site as plain TrueType files for the share pictures (netlify/picture-kit/fonts).
# Run again only when the site changes its fonts: python scripts/picture-fonts.py  (needs fonttools, brotli)
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parent.parent
out = root / "netlify/picture-kit/fonts"
out.mkdir(parents=True, exist_ok=True)

for subset in ["latin", "latin-ext", "vietnamese"]:
    heading = TTFont(root / f"node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-{subset}-wdth-normal.woff2")
    heading = instantiateVariableFont(heading, {"wdth": 80, "wght": 800})
    body = TTFont(root / f"node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-{subset}-600-normal.woff2")
    for name, font in [("heading", heading), ("body", body)]:
        font.flavor = None
        for table in ["GSUB", "GPOS", "GDEF", "STAT"]:
            if table in font:
                del font[table]
        font.save(out / f"{name}-{subset}.ttf")
