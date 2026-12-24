#!/usr/bin/env python3
"""Prepara la música de fondo de la app.

Uso: piezas.py ORIGINALES [pieza…]   (los originales se bajan antes con bajar.py)
Escribe musica/<pieza>.bin, js/musica-lista.js y tools/musica/CREDITOS.md. Después hay que ejecutar tools/sellar.py.

Cada pieza se guarda en trozos de TROZO segundos, cada uno un mp3 que se decodifica por separado: así el móvil solo tiene
en memoria medio minuto de música y no cuatro minutos. Cada trozo lleva MARGEN segundos de más a cada lado. Todos salen del
decodificador con el mismo retraso, de modo que al solaparlos vuelven a encajar muestra a muestra y la unión no se oye.

Formato: cabecera de 16 bytes, número de trozos y tamaño de cada uno (enteros de 32 bits, little endian), y los mp3 seguidos.
Si se cambia el sonido de una pieza hay que darle otro nombre: los móviles guardan cada archivo para siempre.
"""
import json, os, struct, subprocess, sys
import numpy as np
from scipy.ndimage import uniform_filter1d
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); sys.path[:0] = [AQUI, os.path.join(RAIZ, 'tools', 'ambiente')]
from bajar import archivo
from cortes import k_peso, limpia, paso, sonoridad
SR, TROZO, MARGEN, CALIDAD, LUFS, ANCHO = 32000, 12, .15, '6', -20, .7
CABECERA = b'NurIA, musica.\n\n'


def lee(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(np.float64).reshape(-1, 2).T


def recorta(x):
    """Quita el silencio de los extremos."""
    n = SR // 20; p = np.add.reduceat((x ** 2).sum(0), np.arange(0, x.shape[1], n)); k = np.nonzero(p > np.quantile(p, .9) * 10 ** -4.2)[0]
    return x[:, max(0, k[0] * n - int(.12 * SR)):min(x.shape[1], (k[-1] + 1) * n + int(1.2 * SR))]


def lufs(x): return sonoridad((x[0] + x[1]) / 2, SR)


def iguala(x):
    """Acerca los pasajes flojos y los fuertes, a la mitad de distancia y muy despacio: de fondo, lo flojo no se
    oye y lo fuerte distrae. No cambia el toque de las notas."""
    P = uniform_filter1d((k_peso(x[0], SR) ** 2 + k_peso(x[1], SR) ** 2) / 2, 3 * SR); L = 10 * np.log10(np.maximum(P, 1e-12)); m = np.quantile(L, .6)
    g = np.clip((m - L) * .5, -7, 5); g = np.where(L < m - 24, 0, g)
    return x * 10 ** (uniform_filter1d(g, 4 * SR) / 20)


def tope(x, pico=.84):
    from scipy.ndimage import maximum_filter1d
    e = np.abs(x).max(0); n = int(.005 * SR) | 1; g = np.minimum(1, pico / np.maximum(maximum_filter1d(e, n), 1e-9))
    return x * uniform_filter1d(-maximum_filter1d(-g, n * 5), n * 5)


def mp3(x):
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libmp3lame', '-q:a', CALIDAD, '-joint_stereo', '1', '-compression_level', '0',
        '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=x.T.astype(np.float32).tobytes(), capture_output=True, check=True).stdout


def hace(src, k, v):
    P = []
    for n, f in enumerate(v['f']):
        x = lee(archivo(src, k, n, f)); x = np.stack([paso(c, SR, 35) for c in x])
        m, d = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2 * ANCHO; x = np.stack([m + d, m - d]) # algo menos de estéreo: suena más natural en los auriculares y ocupa menos
        if 'limpia' in v: x = np.stack([limpia(c, SR, suelo=v['limpia'], cuantil=.05) for c in x])
        P += [recorta(x), np.zeros((2, SR // 2))]
    x = np.concatenate(P[:-1], 1); x = iguala(x * 10 ** ((LUFS - lufs(x)) / 20)); x = tope(x * 10 ** ((LUFS - lufs(x)) / 20))
    a, b = int(.1 * SR), int(1.1 * SR); x[:, :a] *= .5 - .5 * np.cos(np.linspace(0, np.pi, a)); x[:, -b:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, b))
    m, L = int(MARGEN * SR), TROZO * SR; y = np.pad(x, ((0, 0), (m, m + L))); N = -(-x.shape[1] // L)
    if x.shape[1] - (N - 1) * L < SR: N -= 1 # un último trozo de menos de un segundo es solo la cola: no merece la pena
    T = [mp3(y[:, i * L:min(i * L + L + 2 * m, x.shape[1] + 2 * m)]) for i in range(N)]
    with open(f'{RAIZ}/musica/{k}.bin', 'wb') as s: s.write(CABECERA + struct.pack(f'<I{N}I', N, *map(len, T)) + b''.join(T))
    return x


if __name__ == '__main__':
    src = sys.argv[1]; solo = sys.argv[2:]; os.makedirs(f'{RAIZ}/musica', exist_ok=True)
    V = {k: v for k, v in json.load(open(f'{AQUI}/piezas.json', encoding='utf-8')).items() if k != '_'}; J = f'{AQUI}/duracion.json'; D = json.load(open(J)) if os.path.exists(J) else {}
    for k, v in V.items():
        if solo and k not in solo: continue
        x = hace(src, k, v); D[k] = round(x.shape[1] / SR, 2); print(f"{k:12s} {D[k]:6.1f} s  {os.path.getsize(f'{RAIZ}/musica/{k}.bin') / 1024:6.0f} KB  {lufs(x):5.1f} LUFS", flush=True)
    json.dump({k: D[k] for k in V}, open(J, 'w'), indent=1); js = lambda s: "'" + s.replace("'", "\\'") + "'"
    url = lambda v: f"https://archive.org/details/{v['item']}"; quien = lambda v: ' / '.join(x for x in (v.get('toca'), v.get('por')) if x)
    with open(f'{RAIZ}/js/musica-lista.js', 'w', encoding='utf-8', newline='\n') as s:
        s.write('// Las piezas de la música de fondo. Lo escribe tools/musica/piezas.py: no se toca a mano.\n'
                f'export const TROZO = {TROZO}, MARGEN = {MARGEN}; // segundos de cada trozo y de sobra a cada lado\n'
                '// id (musica/<id>.bin), título, compositor, segundos, quién la toca, licencia y página de la grabación original\n'
                'export const PIEZAS = [\n' + ''.join(f"  [{js(k)}, {js(v['titulo'])}, {js(v['autor'])}, {D[k]}, {js(quien(v))}, {js(v['lic'])}, {js(url(v))}],\n" for k, v in V.items()) + '];\n')
    with open(f'{AQUI}/CREDITOS.md', 'w', encoding='utf-8', newline='\n') as s:
        s.write('# Música de fondo: de quién es y con qué licencia\n\nLas obras son de dominio público. Las grabaciones están recortadas, niveladas y comprimidas a partir del original (`piezas.py`); las que son CC BY-SA se vuelven a publicar con esa misma licencia.\n\n'
                '| Pieza | Compositor | Grabación | Licencia |\n|---|---|---|---|\n' + ''.join(f"| {v['titulo']} | {v['autor']} | [{quien(v)}]({url(v)}) | {v['lic']} |\n" for v in V.values()))
