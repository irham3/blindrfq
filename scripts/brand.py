#!/usr/bin/env python3
"""Draw the BlindRFQ mark and wordmark as path-only SVGs (needs fontTools).

The mark is the four sealed quotes a request can hold. One slides out in vermilion:
the winning quote, which only the parties to it can open.
"""
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "web/node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff"
BG, INK, ACCENT = "#0f0e0d", "#f0ebe3", "#e8674a"


def mark(ink: str) -> str:
    bars = []
    for row in range(4):
        x, fill = (12, ACCENT) if row == 2 else (0, ink)
        bars.append(f'<rect x="{x}" y="{4 + row * 16}" width="52" height="8" fill="{fill}"/>')
    return "".join(bars)


def word(text: str, size: float, x: float, baseline: float, fill: str) -> tuple[str, float]:
    font = TTFont(FONT)
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    scale = size / font["head"].unitsPerEm
    parts, pen_x = [], x
    for char in text:
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        parts.append(f'<path transform="translate({pen_x:.2f} {baseline}) scale({scale} {-scale})" d="{pen.getCommands()}"/>')
        pen_x += glyphs[name].width * scale
    return f'<g fill="{fill}">{"".join(parts)}</g>', pen_x


def svg(width: float, height: float, body: str, label: str = "BlindRFQ") -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:.0f} {height:.0f}" '
            f'role="img" aria-label="{label}">{body}</svg>\n')


def icon(size: int, inset: int) -> str:
    scale = (size - 2 * inset) / 64
    return svg(size, size, f'<rect width="{size}" height="{size}" fill="{BG}"/>'
               f'<g transform="translate({inset} {inset}) scale({scale})">{mark(INK)}</g>')


def main() -> None:
    brand, public = ROOT / "docs/brand", ROOT / "web/public"
    (brand / "mark.svg").write_text(svg(64, 64, mark(BG)))
    (brand / "mark-on-dark.svg").write_text(svg(64, 64, mark(INK)))
    for name, ink in (("logo.svg", BG), ("logo-on-dark.svg", INK)):
        text, end = word("BlindRFQ", 56, 84, 52, ink)
        (brand / name).write_text(svg(end, 64, mark(ink) + text))
    # The web app is deployed on its own, so it needs its copy inside web/.
    (ROOT / "web/src/assets/logo.svg").write_text((brand / "logo-on-dark.svg").read_text())
    (public / "favicon.svg").write_text(icon(64, 6))
    (brand / "app-icon.svg").write_text(icon(512, 96))
    title, end = word("BlindRFQ", 120, 296, 300, INK)
    line, _ = word("Sealed quotes for token blocks", 52, 96, 470, INK)
    assert end < 1150, "wordmark must fit the card"
    (brand / "og.svg").write_text(svg(1200, 630, f'<rect width="1200" height="630" fill="{BG}"/>'
                                      f'<g transform="translate(96 176) scale(2.5)">{mark(INK)}</g>{title}{line}'))


if __name__ == "__main__":
    main()
