#!/usr/bin/env python3
"""Cuadros retocados para «Las diferencias»: de un cuadro real saca las piezas que cambian (algo que desaparece,
aparece o cambia de color) y las deja listas para la app.

Entrada: tools/data/diferencias/cuadros.py (qué cuadros y qué retoques) y las fotos originales, que no están en el
repositorio: son de la colección Open Access (CC0) del Metropolitan, en
https://storage.googleapis.com/gcs-public-data--met/<número>/0.jpg   →   <carpeta de fotos>/<número>.jpg
Salida: content/img/<id>.webp (el cuadro), content/img/<id>-p.webp (las piezas, con transparencia)
y content/packs/cuadros.json (dónde va cada pieza).

    python3 tools/retoques.py <carpeta de fotos> [id…] [--ver carpeta]     (--ver: antes y después de cada retoque)
Necesita numpy, pillow y opencv-python-headless."""
import json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(HERE, 'data', 'diferencias'))
from cuadros import CUADROS, VERSION  # noqa: E402
Image.MAX_IMAGE_PIXELS = None
ANCHO = 1280


def abre(fotos, c):
    im = Image.open(os.path.join(fotos, f"{c['met']}.jpg")).convert('RGB'); w, h = im.size
    x0, y0, x1, y1 = c['recorte']; im = im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))
    return np.array(im.resize((ANCHO, round(ANCHO * im.size[1] / im.size[0])), Image.LANCZOS))[:, :, ::-1].copy()


def mascara(im, z):
    """z: caja (x0, y0, x1, y1), con las esquinas redondeadas; lista de puntos → polígono; lista de cajas y polígonos → todos"""
    m = np.zeros(im.shape[:2], np.uint8)
    if isinstance(z, list) and (isinstance(z[0], list) or len(z[0]) == 4):
        for q in z: m |= mascara(im, q)
        return m
    if isinstance(z, tuple):
        x0, y0, x1, y1 = z; r = int(min(x1 - x0, y1 - y0) * .3)
        cv2.rectangle(m, (x0 + r, y0), (x1 - r, y1), 255, -1); cv2.rectangle(m, (x0, y0 + r), (x1, y1 - r), 255, -1)
        for a, b in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)): cv2.circle(m, (a, b), r, 255, -1)
    else: cv2.fillPoly(m, [np.array(z, np.int32)], 255)
    return m


def caja(m, p=0):
    ys, xs = np.where(m > 0); h, w = m.shape
    return max(0, xs.min() - p), max(0, ys.min() - p), min(w, xs.max() + 1 + p), min(h, ys.max() + 1 + p)


def funde(im, trozo, m, x0, y0):
    """Pega «trozo» en (x0, y0) sin que se note la costura (Poisson)"""
    h, w = trozo.shape[:2]; q = m[y0:y0 + h, x0:x0 + w].copy(); q[[0, -1]] = 0; q[:, [0, -1]] = 0
    bx = caja(q); cx, cy = x0 + (bx[0] + bx[2]) // 2, y0 + (bx[1] + bx[3]) // 2
    p = 90; b = cv2.copyMakeBorder(im, p, p, p, p, cv2.BORDER_REFLECT)
    return cv2.seamlessClone(trozo, b, q, (cx + p, cy + p), cv2.NORMAL_CLONE)[p:-p, p:-p]


def quita(im, z, d=None, dx=(-170, 170), dy=(-14, 14), ojo=.6):
    """Quita lo que hay en z: lo tapa con el trozo cercano que mejor continúa el borde"""
    m = mascara(im, z); P = 10; x0, y0, x1, y1 = caja(m, P); H, W = m.shape
    anillo = (cv2.dilate(m, np.ones((2 * P - 3,) * 2, np.uint8)) > 0) & (m == 0); a = anillo[y0:y1, x0:x1]
    f = im.astype(np.float32); ref = f[y0:y1, x0:x1][a]; ocup = m > 0; dentro = m[y0:y1, x0:x1] > 0; best = None
    cand = [d] if d else [(i, j) for i in range(dx[0], dx[1] + 1, 2) for j in range(dy[0], dy[1] + 1, 2)]
    for i, j in cand:
        X0, Y0, X1, Y1 = x0 + i, y0 + j, x1 + i, y1 + j
        if X0 < 0 or Y0 < 0 or X1 > W or Y1 > H: continue
        if not d and (ocup[Y0:Y1, X0:X1] & (m[y0:y1, x0:x1] > 0)).any(): continue
        t = f[Y0:Y1, X0:X1]; e = float(((t[a] - ref) ** 2).mean()) + .02 * (abs(i) + 3 * abs(j))
        if not d: e += ojo * float(((t[dentro] - ref.mean(0)) ** 2).mean() - ((ref - ref.mean(0)) ** 2).mean())  # que no copie otra figura
        if best is None or e < best[0]: best = (e, i, j)
    e, i, j = best
    return funde(im, im[y0 + j:y1 + j, x0 + i:x1 + i].copy(), m, x0, y0)


def copia(im, z, d, s=1.0, espejo=False, seco=False):
    """Repite lo que hay en z, desplazado d. seco: con borde suave en vez de fundido (para siluetas contra otro fondo)"""
    m = mascara(im, z); x0, y0, x1, y1 = caja(m, 4); t = im[y0:y1, x0:x1].copy(); q = m[y0:y1, x0:x1].copy()
    if espejo: t, q = t[:, ::-1].copy(), q[:, ::-1].copy()
    if s != 1: t = cv2.resize(t, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); q = cv2.resize(q, (t.shape[1], t.shape[0]))
    X, Y = x0 + d[0], y1 + d[1] - t.shape[0]; M = np.zeros(im.shape[:2], np.uint8); M[Y:Y + t.shape[0], X:X + t.shape[1]] = q
    if not seco: return funde(im, t, (M > 127).astype(np.uint8) * 255, X, Y)
    out = im.copy(); q = cv2.erode(q, np.ones((3, 3), np.uint8)); a = cv2.GaussianBlur(q.astype(np.float32) / 255, (0, 0), .8)[..., None]
    out[Y:Y + t.shape[0], X:X + t.shape[1]] = (t * a + out[Y:Y + t.shape[0], X:X + t.shape[1]] * (1 - a)).round().astype(np.uint8); return out


def fino(im, z, oscuro=22, gordo=2, med=41):
    """Borra algo fino (ramas, una cruz, un pájaro): lo que es más oscuro que su alrededor"""
    m = mascara(im, z); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.int16); bg = cv2.medianBlur(g.astype(np.uint8), med).astype(np.int16)
    q = (((bg - g) > oscuro) & (m > 0)).astype(np.uint8) * 255
    return cv2.inpaint(im, cv2.dilate(q, np.ones((2 * gordo + 1,) * 2, np.uint8)), 5, cv2.INPAINT_TELEA)


def tapa(im, z, d, blando=1.3):
    """Tapa lo que hay en z con el trozo que está a distancia d, igualando el tono en los bordes (cielo, pared lisa)"""
    m = mascara(im, z); x0, y0, x1, y1 = caja(m, 6); q = m[y0:y1, x0:x1]; anillo = (cv2.dilate(q, np.ones((9, 9), np.uint8)) > 0) & (q == 0)
    a, t = im[y0:y1, x0:x1].astype(np.float32), im[y0 + d[1]:y1 + d[1], x0 + d[0]:x1 + d[0]].astype(np.float32)
    t = t + np.median(a[anillo], 0) - np.median(t[anillo], 0)
    k = cv2.GaussianBlur(q.astype(np.float32) / 255, (0, 0), blando)[..., None]; out = im.copy()
    out[y0:y1, x0:x1] = np.clip(t * k + a * (1 - k), 0, 255).round().astype(np.uint8); return out


def rellena(im, z, r=6):
    """Cierra un hueco pequeño con lo que lo rodea y le devuelve el grano de la pintura"""
    m = mascara(im, z); out = cv2.inpaint(im, m, r, cv2.INPAINT_TELEA).astype(np.float32)
    g = cv2.GaussianBlur(np.random.default_rng(7).normal(0, 9, im.shape[:2]).astype(np.float32), (0, 0), .9)[..., None]
    return np.clip(out + g * (m[..., None] > 0), 0, 255).round().astype(np.uint8)


def tinte(im, z, a, muestras=None, tol=16, luz=0, blando=6):
    """Cambia de color lo que hay en z; con muestras [(x, y)…], solo lo que se parece a ellas. a: color nuevo (r, g, b)"""
    lab = cv2.cvtColor(im.astype(np.float32) / 255, cv2.COLOR_BGR2LAB); m = mascara(im, z); w = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), .9)
    if muestras:
        s = cv2.GaussianBlur(lab, (0, 0), 1.2)
        d = np.min([np.hypot(np.hypot(s[..., 1] - s[y, x, 1], s[..., 2] - s[y, x, 2]), .3 * (s[..., 0] - s[y, x, 0])) for x, y in muestras], axis=0)
        k = (np.clip((tol + blando - d) / blando, 0, 1) * (m > 0)).astype(np.float32); w = w * cv2.GaussianBlur(cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), .8)
    dest = cv2.cvtColor(np.float32([[[a[2] / 255, a[1] / 255, a[0] / 255]]]), cv2.COLOR_BGR2LAB)[0, 0]; k = w > .6; L = lab[..., 0]; C = np.hypot(lab[..., 1], lab[..., 2])
    # Más viva donde el original lo es, y apagada en las sombras
    viv = np.clip(C / max(C[k].mean(), 1), .5, 1.25) if C[k].mean() > 14 else 1; som = np.clip((L + luz) / max(dest[0], 1), .35, 1.1); out = lab.copy()
    for i, n in enumerate((L + luz, dest[1] * viv * som, dest[2] * viv * som)): out[..., i] = lab[..., i] * (1 - w) + n * w
    return (np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2BGR), 0, 1) * 255).round().astype(np.uint8)


def pasos(im, *lista):
    for op, *args in lista:
        kw = args.pop() if args and isinstance(args[-1], dict) else {}; im = OPS[op](im, *args, **kw)
    return im


OPS = {'quita': quita, 'copia': copia, 'fino': fino, 'tapa': tapa, 'rellena': rellena, 'tinte': tinte, 'pasos': pasos}


def hoja(c, base, hechos, carpeta):
    T = 330; fil = []
    for r, b in hechos:
        x0, y0, x1, y1 = b; cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; q = max(90, int(max(x1 - x0, y1 - y0) * .85)); H, W = base.shape[:2]
        B = (max(0, cx - q), max(0, cy - q), min(W, cx + q), min(H, cy + q)); par = Image.new('RGB', (2 * T + 6, T + 18), 'white')
        for i, im in enumerate((base, r['im'])):
            t = Image.fromarray(im[B[1]:B[3], B[0]:B[2], ::-1]); t.thumbnail((T, T)); t = t.resize((int(t.size[0] * T / max(t.size)), int(t.size[1] * T / max(t.size)))); par.paste(t, (i * (T + 6), 0))
        ImageDraw.Draw(par).text((4, T + 3), f"{r['k']} (nivel {r['nv']})", fill='black'); fil.append(par)
    C = 3; R = (len(fil) + C - 1) // C; S = Image.new('RGB', (C * (2 * T + 16), R * (T + 24)), 'white')
    for i, p in enumerate(fil): S.paste(p, (i % C * (2 * T + 16), i // C * (T + 24)))
    S.save(os.path.join(carpeta, f"{c['id']}.jpg"), quality=86)


def cuadro(fotos, c, ver):
    base = abre(fotos, c); H, W = base.shape[:2]; hechos = []; dif = []; piezas = []
    for k, nv, que, op, *args in c['dif']:
        kw = args.pop() if args and isinstance(args[-1], dict) else {}
        im = OPS[op](base.copy(), *args, **kw); d = np.abs(im.astype(np.int16) - base).sum(2); m = (d > 34).astype(np.uint8) * 255
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        if not m.any(): print('  !! no cambia nada:', c['id'], k); continue
        a = cv2.GaussianBlur(cv2.dilate((d > 5).astype(np.uint8) * 255, np.ones((5, 5), np.uint8)), (0, 0), 1.2)
        x0, y0, x1, y1 = caja(a, 2); piezas.append(np.dstack([im, a])[y0:y1, x0:x1]); bx = tuple(int(v) for v in caja(m))
        hechos.append(({'k': k, 'nv': nv, 'im': im}, bx)); dif.append({'k': k, 'nv': nv, 'que': que, 'at': [int(x0), int(y0)], 'box': list(bx)})
    if ver: hoja(c, base, hechos, ver)
    # Todas las piezas, una debajo de otra o al lado, en una sola imagen
    X = Y = fila = 0; ancho = 1100
    for p, d in sorted(zip(piezas, dif), key=lambda q: -q[0].shape[0]):
        h, w = p.shape[:2]
        if X + w > ancho: X, Y, fila = 0, Y + fila + 2, 0
        d['src'] = [X, Y, w, h]; X += w + 2; fila = max(fila, h)
    S = np.zeros((Y + fila, max(d['src'][0] + d['src'][2] for d in dif), 4), np.uint8)
    for p, d in zip(piezas, dif): x, y, w, h = d['src']; S[y:y + h, x:x + w] = p
    out = os.path.join(ROOT, 'content', 'img'); os.makedirs(out, exist_ok=True); f = os.path.join(out, c['id'])
    Image.fromarray(base[:, :, ::-1]).save(f + '.webp', quality=82, method=6)
    Image.fromarray(S[:, :, [2, 1, 0, 3]]).save(f + '-p.webp', quality=84, method=6)
    print(f"{c['id']}: {W}×{H}, {len(dif)} diferencias, {os.path.getsize(f + '.webp') // 1024} + {os.path.getsize(f + '-p.webp') // 1024} KB")
    return {'id': c['id'], 'theme': c['tema'], 'label': c['titulo'], 'caption': c['autor'], 'W': W, 'H': H, 'img': f"content/img/{c['id']}.webp", 'par': f"content/img/{c['id']}-p.webp", 'fuente': f"https://www.metmuseum.org/art/collection/search/{c['met']}", 'dif': dif}


if __name__ == '__main__':
    arg = sys.argv[1:]; ver = None
    if '--ver' in arg: i = arg.index('--ver'); ver = arg[i + 1]; del arg[i:i + 2]; os.makedirs(ver, exist_ok=True)
    fotos, ids = arg[0], arg[1:]; path = os.path.join(ROOT, 'content', 'packs', 'cuadros.json')
    old = {x['id']: x for x in json.load(open(path, encoding='utf8'))['cuadros']} if os.path.exists(path) else {}
    res = [cuadro(fotos, c, ver) if not ids or c['id'] in ids else old[c['id']] for c in CUADROS if not ids or c['id'] in ids or c['id'] in old]
    json.dump({'id': 'cuadros', 'version': VERSION, 'title': 'Cuadros para las diferencias', 'cuadros': res}, open(path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
