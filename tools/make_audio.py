"""Recorta los fragmentos de tools/data/grabaciones.py y escribe audio/*.mp3 y js/grabaciones.js.

Necesita ffmpeg y numpy. Los discos completos se guardan fuera del repositorio:
    python3 tools/make_audio.py CARPETA_CON_LOS_MP3   (un archivo por disco: 126158.mp3…)
Descarga: https://www.loc.gov/item/jukebox-NUMERO/ (botón «MP3»).
"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data'))
from grabaciones import GRABACIONES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 22050


def leer(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.int16).astype(np.float32) / 32768


def ajustar(x, t, antes, despues):
    """Lleva el corte al momento más callado que haya cerca, para no partir una nota."""
    n = int(.03 * SR)
    a, b = max(0, int((t - antes) * SR)), min(len(x) - n, int((t + despues) * SR))
    k = np.arange(a, b, n // 3)
    e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in k])
    d = np.abs(k / SR - t)
    return float(k[np.argmin(e * (1 + d))] / SR)


def main(origen):
    out = os.path.join(ROOT, 'audio')
    os.makedirs(out, exist_ok=True)
    filas = []
    for (nom, num, a, b, titulo, obra, autor, quien, anyo, tipo, gen) in GRABACIONES:
        x = leer(os.path.join(origen, f'{num}.mp3'))
        a, b = ajustar(x, a, .25, .15), ajustar(x, b, .3, .3)
        y = x[int(a * SR):int(b * SR)].copy()
        fi, fo = int(.03 * SR), int(.35 * SR)
        y[:fi] *= np.linspace(0, 1, fi)
        y[-fo:] *= np.cos(np.linspace(0, np.pi / 2, fo)) ** 2
        # Limpieza suave: chasquidos, soplido de fondo y frecuencias que el disco no tenía
        filtro = 'adeclick=w=55:o=75:t=4,highpass=f=110,afftdn=nr=9:nf=-32,lowpass=f=5200'
        y = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', filtro, '-f', 'f32le', '-'],
                           input=y.tobytes(), capture_output=True, check=True).stdout
        y = np.frombuffer(y, np.float32).copy()
        # Mismo volumen para todos: potencia de la parte que suena, con un tope suave en los picos
        p = np.sort([np.mean(y[i:i + 1024] ** 2) for i in range(0, len(y) - 1024, 512)])
        y *= .16 / np.sqrt(np.mean(p[len(p) // 3:]))
        y = np.where(np.abs(y) > .6, np.sign(y) * (.6 + .35 * np.tanh((np.abs(y) - .6) / .35)), y).astype(np.float32)
        f = os.path.join(out, nom + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-ar', '16000',
                        '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', f], input=y.tobytes(), check=True)
        filas.append([nom, round(len(y) / SR, 1), titulo, obra, autor, quien, anyo, tipo, gen, num])
        print(nom, round(a, 2), round(b, 2), filas[-1][1], os.path.getsize(f))
    js = '''// Fragmentos de grabaciones históricas (audio/*.mp3) para «Parejas de sonidos».
// Archivo GENERADO con tools/make_audio.py a partir de tools/data/grabaciones.py: no editar a mano.
// Origen: National Jukebox, Biblioteca del Congreso de EE. UU. Discos de 1905 a 1920, en el dominio público.
const T = [
'''
    js += ''.join('  ' + json.dumps(f, ensure_ascii=False) + ',\n' for f in filas)
    js += '''];
const CLAVES = ['id', 'seg', 'titulo', 'obra', 'autor', 'quien', 'anyo', 'tipo', 'gen', 'num'];
export const GRABACIONES = T.map((f) => Object.fromEntries(CLAVES.map((k, i) => [k, f[i]])));
export const grabacion = Object.fromEntries(GRABACIONES.map((g) => [g.id, g]));
'''
    open(os.path.join(ROOT, 'js', 'grabaciones.js'), 'w', encoding='utf8').write(js)


if __name__ == '__main__':
    main(sys.argv[1])
