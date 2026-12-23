#!/usr/bin/env python3
"""Baja las grabaciones originales que usa cortes.py.

Uso: bajar.py CARPETA [archivo…]
Las de radio aporee están en archive.org. Las de Freesound se sacan de FSD50K (zenodo.org/records/4060432), un
zip partido de 30 GB del que solo se piden los trozos que hacen falta.
"""
import json, os, struct, sys, time, urllib.parse, urllib.request, zlib
AQUI = os.path.dirname(os.path.abspath(__file__))
FSD = 'https://zenodo.org/api/records/4060432/files/FSD50K.%s_audio.%s/content'
PARTES = {'dev': (['z01', 'z02', 'z03', 'z04', 'z05', 'zip'], 2306663327), 'eval': (['z01', 'zip'], 3037675767)}   # trozos y lo que mide el último
TROZO = 3221225472   # lo que miden los demás
INDICE = {}


def pide(url, a=None, b=None):
    for i in range(5):
        try:
            q = urllib.request.Request(url, headers={'Range': f'bytes={a}-{b}'} if a is not None else {})
            d = urllib.request.urlopen(q, timeout=200).read()
            if a is None or len(d) == b - a + 1: return d
        except OSError as e: print('  otra vez:', e)
        time.sleep(3 * (i + 1))
    sys.exit(f'No se ha podido bajar {url}')


def lee(s, parte, a, n):
    """n bytes del zip partido, desde el byte a de una parte; sigue por la siguiente si hace falta."""
    partes, ultima = PARTES[s]; d = b''
    while n > 0:
        c = min(n, (ultima if partes[parte] == 'zip' else TROZO) - a); d += pide(FSD % (s, partes[parte]), a, a + c - 1); n -= c; parte += 1; a = 0
    return d


def indice(s):
    """{número: (parte, desde, bytes comprimidos, método)} del directorio del zip (formato zip64)."""
    if s in INDICE: return INDICE[s]
    fin = PARTES[s][1]; t = pide(FSD % (s, 'zip'), fin - 70000, fin - 1); i = t.rfind(b'PK\x06\x06'); D = {}; p = 0
    if i >= 0: tam, desde = struct.unpack('<QQ', t[i + 40:i + 56])
    else: tam, desde = struct.unpack('<II', t[(j := t.rfind(b'PK\x05\x06')) + 12:j + 20])
    d = pide(FSD % (s, 'zip'), desde, desde + tam - 1)
    while d[p:p + 4] == b'PK\x01\x02':
        met, = struct.unpack('<H', d[p + 10:p + 12]); comp, orig, ln, lx, lc, parte = struct.unpack('<IIHHHH', d[p + 20:p + 36]); pos, = struct.unpack('<I', d[p + 42:p + 46])
        nom, x, q = d[p + 46:p + 46 + ln].decode(), d[p + 46 + ln:p + 46 + ln + lx], 0
        while q + 4 <= len(x):
            h, l = struct.unpack('<HH', x[q:q + 4]); k = q + 4
            if h == 1:   # números que no caben en 32 bits
                if orig == 0xffffffff: k += 8
                if comp == 0xffffffff: comp, = struct.unpack('<Q', x[k:k + 8]); k += 8
                if pos == 0xffffffff: pos, = struct.unpack('<Q', x[k:k + 8]); k += 8
                if parte == 0xffff: parte, = struct.unpack('<I', x[k:k + 4])
            q += 4 + l
        if nom.endswith('.wav'): D[os.path.basename(nom)] = (parte, pos, comp, met)
        p += 46 + ln + lx + lc
    INDICE[s] = D; return D


def freesound(f):
    s = next((s for s in PARTES if f in indice(s)), None)
    if not s: sys.exit(f'{f} no está en FSD50K')
    parte, pos, comp, met = indice(s)[f]; d = lee(s, parte, pos, comp + 400); a, b = struct.unpack('<HH', d[26:30]); c = d[30 + a + b:30 + a + b + comp]
    return zlib.decompress(c, -15) if met == 8 else c


def aporee(f):
    i, ext = os.path.splitext(f); M = json.loads(pide(f'https://archive.org/metadata/{i}'))
    n = next(x['name'] for x in M['files'] if x['name'].lower().endswith(ext)); return pide(f'https://archive.org/cors/{i}/{urllib.parse.quote(n)}')


if __name__ == '__main__':
    dst = sys.argv[1]; os.makedirs(dst, exist_ok=True); F = json.load(open(f'{AQUI}/fuentes.json', encoding='utf-8'))['sonidos']
    for f in sorted({s['f'] for s in F.values()} & set(sys.argv[2:]) if sys.argv[2:] else {s['f'] for s in F.values()}):
        o = os.path.join(dst, f)
        if os.path.exists(o): continue
        d = (aporee if f.startswith('aporee') else freesound)(f); open(o, 'wb').write(d); print(f, round(len(d) / 1024), 'KB', flush=True)
