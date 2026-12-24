"""Recorta lo que se canta en el teatro del pueblo y escribe funciones/*.mp3. Qué es cada una está en js/temas/cartelera.js.

    python3 tools/make_funciones.py CARPETA [id…]
En CARPETA van las grabaciones completas, con el nombre de la tabla. De dónde sale cada una:
  las que dicen «loc N», del National Jukebox: https://data.labs.loc.gov/jukebox/audio/jukebox-N_1.mp3
  las demás, de archive.org: https://archive.org/download/ELEMENTO
Los derechos (qué obras y qué grabaciones valen) y los tratos son los de tools/data/grabaciones.py y tools/make_audio.py.
"""
import os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_audio import ROOT, ff, leer, filtrar, ajustar, limpiar, perfil_ruido, color, igualar, sonoridad

# id, archivo, trato, desde, hasta (segundos), quién canta, de dónde sale
TABLA = [
    ('traviata', 'traviata.mp3', 'disco', 0, 118, 'dúo', 'loc 135031'),
    ('carmen', 'carmen.mp3', 'disco', 1, 120, 'soprano', 'loc 11761'),
    ('barbero', 'barbero.mp3', 'disco', 0, 116, 'barítono', 'loc 188720'),
    ('bohemia', 'bohemia.mp3', 'disco', 3, 122, 'tenor', 'loc 134198'),
    ('nabucco', 'nabucco.mp3', 'moderna', 44, 144, 'coro', 'OperaAriasChorusesAndRossiniStabatMater'),
    ('flauta', 'flauta.mp3', 'concierto', 111, 232, 'soprano', 'TheStunningStratosphericSopranosAtTheKala'),
    ('lakme', 'lakme.flac', 'moderna', 64, 180, 'dúo', 'SongsInAutumn'),
    ('verbena', 'verbena2.flac', 'disco', 0, 122, 'dúo', '1-breton-verbena-dg-0264005-1917'),
    ('revoltosa', 'revoltosa.mp3', 'disco', 4, 124, 'dúo', '78_por-qu-de-mis-ojos_lucrezia-bori-andrea-perello-de-segurola-r-chap_gbia0520148b'),
    ('gigantes', 'gigantes.flac', 'disco', 0, 118, 'coro', 'lopez-orq-bajo-gram-gc-52349'),
    ('marina', 'marina.mp3', 'disco', 1.8, 120, 'tenor', 'marina-17'),
    ('faraon', 'faraon2.mp3', 'disco', 2, 118, 'soprano', 'cortef17'),
    ('anillo', 'anillo.mp3', 'disco', 2, 122, 'soprano', 'el-anillo-de-hiero-weber'),
]


def hacer(arg):
    origen, (nom, archivo, trato, a, b, tipo, _) = arg
    disco, sala = trato == 'disco', trato == 'concierto'
    sr, ruta = 22050 if disco else 32000, os.path.join(origen, archivo)
    ini = 0 if disco else max(0, a - 60)
    x = leer(ruta, sr, 1) if disco else leer(ruta, sr, 1, ini, b + 60 - ini)
    if disco: x = filtrar(x, sr, 'adeclick=w=55:o=75:t=3,highpass=f=80')
    if sala: x = filtrar(x, sr, 'highpass=f=130,highpass=f=130,bandreject=f=10000:width_type=h:w=300')
    a, b = ajustar(x, sr, a - ini, .5, .5), ajustar(x, sr, b - ini, 5, 5)          # se acaba en un respiro, no a media nota
    i, j = int(a * sr), min(len(x), int((b + .8) * sr))
    if trato == 'moderna': y = filtrar(x[i:j], sr, 'highpass=f=35')
    else:
        n, h = (1024, 256) if disco else (2048, 512)
        i0, j0 = max(0, i - sr // 2), min(len(x), j + sr // 2)
        y = limpiar(x[i0:j0, 0], perfil_ruido(x[:, 0], n, h), n, h, .14)[i - i0:j - i0][:, None]
    if sala: y = filtrar(y, sr, 'lowpass=f=9000')
    if disco: y = filtrar(color(y[:, 0], sr, tipo)[:, None], sr, 'lowpass=f=6500')
    y = igualar(y, sr)
    fi, fo = int(.25 * sr), int(2.2 * sr)
    y[:fi] *= np.linspace(0, 1, fi)[:, None]
    y[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 2)[:, None]
    f = os.path.join(ROOT, 'funciones', nom + '.mp3')
    ff(['-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-compression_level', '0',
        '-b:a', '48k' if disco else '64k', '-write_xing', '0', '-id3v2_version', '0', f], y.astype(np.float32).tobytes())
    z = leer(f, sr, 1)
    return f'{nom:10s} {ini + a:7.2f}-{ini + b:7.2f} {len(y) / sr:5.1f} s {sonoridad(z, sr):6.1f} LUFS, pico {20 * np.log10(np.abs(z).max()):5.1f} dB, {os.path.getsize(f) / 1024:4.0f} KB'


if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'funciones'), exist_ok=True)
    solo = set(sys.argv[2:])
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        for s in ex.map(hacer, [(sys.argv[1], t) for t in TABLA if not solo or t[0] in solo]): print(s, flush=True)
