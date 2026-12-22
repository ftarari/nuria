# Genera los iconos de la app (icons/*.png y icons/logo.svg). Uso: python3 tools/make_icons.py
# Logo «Estrella de luz» (elegido por Francisco el 2026-12-21): estrella de ocho puntas de
# lacería en marfil sobre verde, con estrella interior arena y punto dorado en el centro.
# Coordenadas en un lienzo de 100×100, igual que logo.svg.
import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GREEN, IVORY, SAND, GOLD = (11, 93, 59), (247, 242, 231), (234, 214, 166), (183, 131, 42)
HEX = {'green': '#0B5D3B', 'ivory': '#F7F2E7', 'sand': '#EAD6A6', 'gold': '#B7832A'}
LINE = 1.6  # grosor del filete verde que recorre la estrella


def star(R, cx=50.0, cy=50.0):
    """Estrella de ocho puntas (dos cuadrados superpuestos), 16 vértices, en sentido horario."""
    r = R * math.sqrt(4 - 2 * math.sqrt(2)) / math.sqrt(2)
    pts = []
    for k in range(16):
        a = math.radians(-90 + k * 22.5)
        rr = R if k % 2 == 0 else r
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def offset(poly, d):
    """Desplaza el contorno d unidades hacia fuera (d<0: hacia dentro), con esquinas en inglete."""
    n = len(poly)
    normals = []
    for i in range(n):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % n]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy)
        normals.append((dy / L, -dx / L))
    out = []
    for i in range(n):
        n1, n2 = normals[i - 1], normals[i]
        k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1])
        out.append((poly[i][0] + k * (n1[0] + n2[0]), poly[i][1] + k * (n1[1] + n2[1])))
    return out


def draw_mark(d, px, scale):
    """Dibuja la estrella; px = píxeles por unidad; scale encoge la estrella hacia el centro."""
    def t(pts):
        return [((50 + (x - 50) * scale) * px, (50 + (y - 50) * scale) * px) for x, y in pts]
    d.polygon(t(star(34)), fill=IVORY)
    d.polygon(t(offset(star(28), LINE / 2)), fill=GREEN)
    d.polygon(t(offset(star(28), -LINE / 2)), fill=IVORY)
    d.polygon(t(star(17)), fill=SAND)
    r = 6 * scale * px
    d.ellipse([50 * px - r, 50 * px - r, 50 * px + r, 50 * px + r], fill=GOLD)


def icon(S, kind='round'):
    """round: esquinas redondeadas y transparentes; maskable/apple: fondo a sangre."""
    big = S * 4
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    px = big / 100
    if kind == 'round':
        d.rounded_rectangle([0, 0, big - 1, big - 1], radius=22.5 * px, fill=GREEN)
        scale = 1.0
    else:
        d.rectangle([0, 0, big, big], fill=GREEN)
        scale = 0.82 if kind == 'maskable' else 1.0  # maskable: dentro del círculo seguro (80 %)
    draw_mark(d, px, scale)
    return im.resize((S, S), Image.LANCZOS)


def svg():
    f = lambda pts: ' '.join('%.2f,%.2f' % p for p in pts)
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">'
        '<title>NurIA</title>'
        '<rect width="100" height="100" rx="22.5" fill="%(green)s"/>'
        '<polygon points="%(s34)s" fill="%(ivory)s"/>'
        '<polygon points="%(s28)s" fill="none" stroke="%(green)s" stroke-width="%(line)s"/>'
        '<polygon points="%(s17)s" fill="%(sand)s"/>'
        '<circle cx="50" cy="50" r="6" fill="%(gold)s"/>'
        '</svg>\n'
    ) % dict(HEX, s34=f(star(34)), s28=f(star(28)), s17=f(star(17)), line=LINE)


if __name__ == '__main__':
    out = os.path.join(ROOT, 'icons')
    icon(192).save(os.path.join(out, 'icon-192.png'))
    icon(512).save(os.path.join(out, 'icon-512.png'))
    icon(512, 'maskable').save(os.path.join(out, 'maskable-512.png'))
    icon(180, 'apple').convert('RGB').save(os.path.join(out, 'apple-touch-icon.png'))
    with open(os.path.join(out, 'logo.svg'), 'w', encoding='utf-8') as fh:
        fh.write(svg())
    print('iconos generados')
