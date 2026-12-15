# Genera los iconos de la app (icons/*.png). Uso: python3 tools/make_icons.py
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, 'fonts', 'atkinson-next-latin.woff2')
GREEN, IVORY, SAND, GOLD = (11, 93, 59), (247, 242, 231), (234, 214, 166), (217, 164, 64)


def font(px, wght=800):
    f = ImageFont.truetype(FONT, px)
    try:
        f.set_variation_by_axes([wght])
    except Exception:
        pass
    return f


def draw_mark(d, S, cx, top, scale):
    """Dibuja «NUR» y debajo «iA» (con la i como trazo y punto dorado)."""
    f1 = font(int(S * 0.30 * scale))
    w = d.textlength('NUR', font=f1)
    d.text((cx - w / 2, top), 'NUR', font=f1, fill=IVORY)
    b = d.textbbox((cx - w / 2, top), 'NUR', font=f1)
    f2 = font(int(S * 0.20 * scale))
    aw = d.textlength('A', font=f2)
    ab = d.textbbox((0, 0), 'A', font=f2)
    capH = ab[3] - ab[1]
    stem = capH * 0.19
    gap = capH * 0.16
    total = stem + gap + aw
    x0 = cx - total / 2
    base = b[3] + S * 0.075 * scale + capH  # línea base de «iA»
    xh = capH * 0.70
    d.rounded_rectangle([x0, base - xh, x0 + stem, base], radius=stem * 0.18, fill=SAND)
    r = stem * 0.62
    cyd = base - xh - r * 1.75
    d.ellipse([x0 + stem / 2 - r, cyd - r, x0 + stem / 2 + r, cyd + r], fill=GOLD)
    d.text((x0 + stem + gap - ab[0], base - capH - ab[1]), 'A', font=f2, fill=SAND)


def icon(S, maskable=False):
    big = S * 4
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if maskable:
        d.rectangle([0, 0, big, big], fill=GREEN)
        draw_mark(d, big, big / 2, big * 0.27, 0.78)
    else:
        d.rounded_rectangle([0, 0, big - 1, big - 1], radius=big * 0.22, fill=GREEN)
        draw_mark(d, big, big / 2, big * 0.19, 1.0)
    return im.resize((S, S), Image.LANCZOS)


if __name__ == '__main__':
    out = os.path.join(ROOT, 'icons')
    icon(192).save(os.path.join(out, 'icon-192.png'))
    icon(512).save(os.path.join(out, 'icon-512.png'))
    icon(512, True).save(os.path.join(out, 'maskable-512.png'))
    a = icon(180, True).convert('RGB')
    a.save(os.path.join(out, 'apple-touch-icon.png'))
    print('iconos generados')
