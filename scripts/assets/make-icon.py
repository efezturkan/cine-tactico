#!/usr/bin/env python3
"""Crosscut app icon generator (Dec 2026). Replaces scripts/assets/app-icon.html.

3x3 grid; one clean diagonal win line joins three cells. Flat colour, no glow,
no text, no gradients, no film props. Big simple shapes with sharp edges so
iOS 26 can apply its own material. Tokens: #000000, #FF9F0A.

Usage:  python3 scripts/assets/make-icon.py <outdir> [--shop]   (--shop: mağaza ikonları light/noir/gold/tech)
Writes icon-default.png, icon-dark.png, icon-tinted.png (1024x1024, RGB, no alpha).
"""
import math
import sys
from pathlib import Path
from PIL import Image, ImageDraw

SS = 4                       # supersample for clean edges
S = 1024 * SS
CELL, GAP, RADIUS, BAR = 190, 30, 46, 50
OFF = (1024 - (3 * CELL + 2 * GAP)) // 2

PALETTES = {
    "default": dict(bg="#000000", cell="#2A2A2D", win="#FF9F0A"),
    "dark":    dict(bg="#000000", cell="#1C1C1E", win="#D98200"),
    # tinted: iOS recolours luminance, so only value matters
    "tinted":  dict(bg="#000000", cell="#3A3A3C", win="#FFFFFF"),
}


# Mağaza ikonları (alternatif uygulama ikonu). Aynı kurallar: düz renk, parıltı yok, yazı yok.
SHOP_PALETTES = {
    "light": dict(bg="#F2F2F7", cell="#D1D1D6", win="#FF9F0A"),   # Gün ışığı
    "noir":  dict(bg="#000000", cell="#2C2C2E", win="#F2F2F7"),   # Kara film
    "gold":  dict(bg="#0B0A06", cell="#2A2412", win="#E8C060"),   # Altın makara
    "tech":  dict(bg="#0A0F14", cell="#1E2A33", win="#2BB3C0"),   # Teknikolor
}


def render(pal):
    img = Image.new("RGB", (S, S), pal["bg"])
    d = ImageDraw.Draw(img)
    for r in range(3):
        for c in range(3):
            x0, y0 = (OFF + c * (CELL + GAP)) * SS, (OFF + r * (CELL + GAP)) * SS
            d.rounded_rectangle([x0, y0, x0 + CELL * SS, y0 + CELL * SS],
                                radius=RADIUS * SS, fill=pal["cell"])
    win = Image.new("L", (S, S), 0)
    w = ImageDraw.Draw(win)
    for i in range(3):
        x0 = (OFF + i * (CELL + GAP)) * SS
        w.rounded_rectangle([x0, x0, x0 + CELL * SS, x0 + CELL * SS],
                            radius=RADIUS * SS, fill=255)
    c0 = (OFF + CELL // 2) * SS
    c1 = (OFF + 2 * (CELL + GAP) + CELL // 2) * SS
    t = BAR * SS / 2 / math.sqrt(2)
    w.polygon([(c0 - t, c0 + t), (c0 + t, c0 - t), (c1 + t, c1 - t), (c1 - t, c1 + t)], fill=255)
    img.paste(Image.new("RGB", (S, S), pal["win"]), (0, 0), win)
    return img.resize((1024, 1024), Image.LANCZOS)


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    pals = SHOP_PALETTES if "--shop" in sys.argv else PALETTES
    for name, pal in pals.items():
        render(pal).save(out / f"icon-{name}.png", optimize=True)
    print("ok", out)


if __name__ == "__main__":
    main()
