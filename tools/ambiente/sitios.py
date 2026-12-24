#!/usr/bin/env python3
"""Corta los sonidos de dentro de los edificios y escribe su índice y sus créditos.

Uso: sitios.py CARPETA_DE_ORIGINALES [nombres…]   (los originales, con bajar.py y coral.py)
Escribe sonidos/<nombre>-1.bin, js/ambiente-sitios-lista.js y tools/ambiente/CREDITOS-SITIOS.md. Cada sonido va en su archivo: se baja
la primera vez que se entra en un sitio donde suena, y el móvil se lo queda. Por eso, si se rehace uno, hay que ponerle otro número en
fuentes-sitios.json («num»), que cambia el nombre del archivo.
"""
import json, os, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); sys.path.insert(0, AQUI)
from cortes import MARGEN, hace
from paquetes import CABECERA

if __name__ == '__main__':
    src, solo = sys.argv[1], set(sys.argv[2:]); dst = f'{RAIZ}/sonidos'; os.makedirs(dst, exist_ok=True); F = json.load(open(f'{AQUI}/fuentes-sitios.json', encoding='utf-8'))['sonidos']
    J = f'{RAIZ}/js/ambiente-sitios-lista.js'; antes = {}
    if solo: antes = json.loads(open(J, encoding='utf-8').read().split('CLIPS = ')[1].split(';\n')[0].replace("'", '"'))
    R = {}
    with tempfile.TemporaryDirectory() as tmp:
        for n, s in F.items():
            num = s.get('num', 1); f = f'{dst}/{n}-{num}.bin'
            if solo and n not in solo: R[n] = antes[n]; continue
            r = hace(n, s, src, tmp); b = CABECERA + open(f'{tmp}/{n}.mp3', 'rb').read(); open(f, 'wb').write(b)
            R[n] = [num, round(r['dur'], 3)] + ([1] if s['tipo'] == 'fondo' else []); print(f"{n:13s} {s['tipo']:6s} {r['dur']:6.2f} s {len(b) / 1024:6.1f} KB  pico {np.abs(r['x']).max():.2f}")
    A = {}
    for n, s in F.items():
        if not s['lic']: continue
        l = A.setdefault((s['autor'], s['lic']), {}).setdefault(s['url'], [])
        if s['es'] not in l: l.append(s['es'])
    js = lambda o: json.dumps(o, ensure_ascii=False).replace('"', "'")
    with open(J, 'w', encoding='utf-8', newline='\n') as h:
        h.write('// Los sonidos de dentro de los edificios. Lo escribe tools/ambiente/sitios.py: no se toca a mano.\n'
                f'// nombre: [número del archivo (sonidos/<nombre>-<número>.bin), segundos, 1 si se repite sin fin]\nexport const CABECERA = {len(CABECERA)}; // bytes que hay delante de cada mp3\n'
                f'export const CLIPS = {js(R)};\n// De quién son: autor, licencia y [sonido, página original]\nexport const DE_QUIEN = [\n'
                + ''.join(f"  {js([a, l, [[' y '.join(e), u] for u, e in d.items()]])},\n" for (a, l), d in A.items()) + '];\n')
    G = {}
    for n, s in F.items(): G.setdefault((s['autor'], s['titulo'], s['lic'], s['url'], s['via']), []).append(n)
    with open(f'{AQUI}/CREDITOS-SITIOS.md', 'w', encoding='utf-8', newline='\n') as h:
        h.write('# Sonidos de dentro de los edificios: de quién son y con qué licencia\n\nRecortados, filtrados y nivelados a partir del original (`sitios.py`). Los que son CC BY-SA se vuelven a publicar con esa misma licencia.\n\n| Sonido en la app | Grabación | Autor | Licencia |\n|---|---|---|---|\n')
        for (a, t, l, u, v), ns in G.items(): h.write(f"| {', '.join(ns)} | [{t.replace('|', '/')}]({u}) ({v}) | {a} | {l} |\n" if u else f"| {', '.join(ns)} | Calculado para la app (`coral.py`) | — | — |\n")
        h.write('\nEl coro y el órgano tocan corales armonizados por J. S. Bach (1685-1750), de dominio público, sacados de las partituras de la app.\n')
    print('total %.0f KB en %d archivos' % (sum(os.path.getsize(f'{dst}/{n}-{r[0]}.bin') for n, r in R.items()) / 1024, len(R)))
