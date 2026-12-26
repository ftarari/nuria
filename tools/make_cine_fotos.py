#!/usr/bin/env python3
"""Prepara las imágenes de tools/data/cine_fotos.py: baja cada fotograma y cada foto de su página original, le quita las bandas negras, la recorta, le ajusta
un poco la luz (nunca los colores) y la deja en content/img/cine/<id>.webp.

    python3 tools/make_cine_fotos.py <carpeta de originales> [id…]

Los originales no están en el repositorio: lo que falte en la carpeta se baja solo de archive.org (la vista previa de cada minuto, de 720 puntos de ancho) y de
la Biblioteca del Congreso. Necesita numpy y pillow."""
import io, json, os, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(HERE, 'data'))
from cine_fotos import PELIS, COLOR, GRIS, RETRATOS  # noqa: E402
SALIDA = os.path.join(ROOT, 'content', 'img', 'cine')
# Cuánto se quita de cada borde, tras las bandas negras: en estas copias asoman esquinas redondeadas o el filo del fotograma
BORDE = {'gulliver': .035, 'imposible': .03, 'pirata': .015, 'rio': .02, 'mosca': .02, 'sangre': .015}


def baja(url):
    for k in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read()
        except OSError as e:
            error = e; time.sleep(2 * (k + 1))
    raise error


def fotograma(carpeta, peli, seg):
    """La vista previa de ese segundo. En archive.org se llaman <algo>_000240.jpg"""
    p = os.path.join(carpeta, f'{peli}-{seg}.jpg'); elemento = PELIS[peli][3]
    if not os.path.exists(p):
        archivos = [f['name'] for f in json.loads(baja('https://archive.org/metadata/' + elemento))['files'] if f.get('format') == 'Thumbnail']
        nombre = next(n for n in archivos if (m := re.search(r'_(\d+)\.jpg$', n)) and int(m[1]) == seg)
        with open(p, 'wb') as f: f.write(baja(f'https://archive.org/cors/{elemento}/{urllib.parse.quote(nombre)}'))
    return Image.open(p).convert('RGB')


def retrato(carpeta, ficha):
    p = os.path.join(carpeta, f'loc-{ficha}.jpg')
    if not os.path.exists(p):
        r = json.loads(baja(f'https://www.loc.gov/item/{ficha}/?fo=json'))['resources'][0]
        f = max((f for a in r['files'] for f in a if f.get('mimetype') == 'image/jpeg' and f.get('width')), key=lambda f: f['width'])
        with open(p, 'wb') as s: s.write(baja(f['url']))
    return Image.open(p).convert('RGB')


def sin_bandas(im, borde):
    a = np.asarray(im.convert('L')).astype(np.int16)
    x, y = (np.where(np.percentile(a, 97, axis=e) > 26)[0] for e in (0, 1))
    if len(x) < im.width * .6 or len(y) < im.height * .5: x, y = [0, im.width - 1], [0, im.height - 1]  # un fotograma oscuro no tiene bandas: es así
    w, h = x[-1] - x[0] + 1, y[-1] - y[0] + 1; b = round(borde * w)
    return im.crop((x[0] + b, y[0] + b, x[0] + w - b, y[0] + h - b))


def a_medida(im, cx, lados=4 / 3):
    """Los apaisados se dejan en 4:3 (los muy anchos, en 3:2), centrados en cx, para que quepan en las casillas de los juegos"""
    w, h = im.size
    if w / h > 2.2: lados = 1.5
    if w / h <= lados * 1.03: return im
    n = round(h * lados); x = min(max(round(cx * w - n / 2), 0), w - n)
    return im.crop((x, 0, x + n, h))


def luz(im, gris):
    """Reparte la claridad de un extremo a otro y aclara lo sombrío. Los tres colores se mueven a la vez: el tono no cambia."""
    a = np.asarray(im).astype(np.float32); L = a @ np.array([.299, .587, .114], np.float32)
    lo, hi = np.percentile(L, .6), np.percentile(L, 99.6); lo = min(lo, 40); k = min(255 / max(hi - lo, 1), 1.8)
    M = np.clip((L - lo) * k, 0, 255); m = M.mean() / 255; meta = .44 if gris else .42
    g = float(np.clip(np.log(meta) / np.log(max(m, .05)), .62, 1)) if m < meta else 1
    r = 255 * (M / 255) ** g / np.maximum(L, 1)
    r = np.minimum(r, 255 / np.maximum(a.max(axis=2), 1))  # sin pasarse: un rojo vivo no se convierte en una mancha lisa
    return Image.fromarray(np.clip(a * r[..., None], 0, 255).astype(np.uint8))


def main():
    carpeta, quiero = sys.argv[1], set(sys.argv[2:]); os.makedirs(SALIDA, exist_ok=True); os.makedirs(carpeta, exist_ok=True)

    def una(t):
        if len(t) == 6:
            i, peli, seg, cx = t[:4]; im = a_medida(sin_bandas(fotograma(carpeta, peli, seg), BORDE.get(peli, .008)), cx); g = t in GRIS
        else:
            i, ficha, (x0, y0, x1, y1) = t[:3]; im = retrato(carpeta, ficha); w, h = im.size; im = im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))); g = i != 'chaplin'
            if max(im.size) > 860: im.thumbnail((860, 860), Image.LANCZOS)
        im = luz(im, g); b = io.BytesIO(); im.save(b, 'WEBP', quality=80, method=6)
        with open(os.path.join(SALIDA, i + '.webp'), 'wb') as f: f.write(b.getvalue())
        return i, im.size, len(b.getvalue())
    L = [t for t in COLOR + GRIS + RETRATOS if not quiero or t[0] in quiero]
    with ThreadPoolExecutor(6) as ex: hechas = list(ex.map(una, L))
    print(len(hechas), 'imágenes,', round(sum(h[2] for h in hechas) / 1e6, 2), 'MB')


if __name__ == '__main__':
    main()
