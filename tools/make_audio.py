"""Recorta los fragmentos de tools/data/grabaciones.py y escribe audio/*.mp3 y js/grabaciones.js.

Necesita ffmpeg y numpy. Las grabaciones completas se guardan fuera del repositorio:
    python3 tools/make_audio.py CARPETA [id…]
Dentro de CARPETA cada archivo va en la ruta que dice la tabla: «loc/126158.mp3» es el MP3 de
https://www.loc.gov/item/jukebox-126158/ y las demás, «elemento/archivo» de archive.org
(https://archive.org/download/elemento/archivo). Con uno o varios id solo se rehacen esos.

Tres tratos, según la fuente:
  moderna   Se recorta y se iguala el volumen; no se toca nada más.
  concierto Grabada desde la sala: además se le baja el soplido de fondo.
  disco     Disco de pizarra: se quitan chasquidos, se baja el ruido de la aguja (medido en el
            disco entero, frecuencia a frecuencia) y se compensa el color de la bocina.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data'))
from grabaciones import FUENTES, GRABACIONES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LUFS, PICO = -16.55, .87     # el codificador baja 0,45 dB: quedan a -17 LUFS, con picos por debajo de -1 dB
CAL = {'moderna': 3, 'concierto': 2, 'disco': 1}


def ff(args, entrada=None):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], input=entrada, capture_output=True, check=True).stdout


def leer(f, sr, ch, desde=0, dura=None):
    trozo = ['-ss', f'{desde:.3f}'] + (['-t', f'{dura:.3f}'] if dura else [])
    return np.frombuffer(ff([*trozo, '-i', f, '-ac', str(ch), '-ar', str(sr), '-f', 'f32le', '-']), np.float32).reshape(-1, ch).copy()


def filtrar(x, sr, filtro):
    return np.frombuffer(ff(['-f', 'f32le', '-ar', str(sr), '-ac', str(x.shape[1]), '-i', '-', '-af', filtro, '-f', 'f32le', '-'],
                            x.astype(np.float32).tobytes()), np.float32).reshape(-1, x.shape[1]).copy()


def ajustar(x, sr, t, antes, despues):
    """Lleva el corte al momento más callado que haya cerca, para no partir una nota."""
    m, n = x.mean(1), int(.03 * sr)
    k = np.arange(max(0, int((t - antes) * sr)), min(len(m) - n, int((t + despues) * sr)), n // 3)
    e = np.array([np.sqrt(np.mean(m[i:i + n] ** 2)) for i in k])
    return float(k[np.argmin(e * (1 + np.abs(k / sr - t)))] / sr)


# ---------- Ruido de fondo: filtro de Wiener con el ruido medido en la propia grabación ----------
def marcos(x, n, h):
    x = np.pad(x, (n, n + h))
    v = np.sqrt(np.hanning(n + 1)[:n])
    return np.fft.rfft(x[np.arange(n)[None] + h * np.arange((len(x) - n) // h + 1)[:, None]] * v, axis=1)


def rehacer(E, n, h, largo):
    y, v = np.zeros(h * (len(E) - 1) + n), np.sqrt(np.hanning(n + 1)[:n])
    for i, f in enumerate(np.fft.irfft(E, n, axis=1)):
        y[i * h:i * h + n] += f * v
    return (y * h / (n / 2))[n:n + largo]


def perfil_ruido(x, n, h):
    """Espectro del ruido: lo que queda en los momentos más callados de cada frecuencia."""
    P = np.abs(marcos(x, n, h)) ** 2
    t = P.sum(1)
    P = P[t > 1e-7 * np.median(t)]                                # sin contar el silencio digital
    c = np.cumsum(np.pad(P, ((5, 0), (0, 0))), 0)
    P = (c[5:] - c[:-5]) / 5
    r = np.percentile(P[5:], 5, axis=0) * 3                       # el 5 % más bajo del ruido queda unos 5 dB por debajo de su media
    k = 9
    return np.convolve(np.pad(r, k // 2, 'edge'), np.ones(k) / k, 'valid')


def limpiar(x, ruido, n, h, suelo):
    E = marcos(x, n, h)
    P, R = np.abs(E) ** 2, ruido + 1e-14
    G, prev = np.empty(P.shape), None
    for i, p in enumerate(P):
        post = np.maximum(p / R - 1, 0)
        prio = post if prev is None else .98 * prev + .02 * post
        g = prio / (1 + prio)
        prev = g * g * p / R
        G[i] = g
    G = suelo + (1 - suelo) * G
    util = 10 * np.log10(np.maximum(P.mean(0) / R, 1e-3))          # donde la grabación no tiene nada más que ruido, se baja del todo
    k = max(9, len(R) // 40) | 1
    util = np.convolve(np.pad(util, k // 2, 'edge'), np.ones(k) / k, 'valid')
    G *= .15 + .85 * np.clip((util - 1) / 3, 0, 1)
    B = np.pad(G, ((0, 0), (1, 1)), 'edge')
    return rehacer(E * (B[:, :-2] + 2 * G + B[:, 2:]) / 4, n, h, len(x))


# ---------- Color: los discos de bocina suenan a teléfono; se acercan al reparto de graves y agudos de una grabación actual ----------
# Nivel medio en dB (por medias octavas) de las grabaciones modernas del juego
COLOR_F = np.array([125, 180, 250, 355, 500, 710, 1000, 1400, 2000, 2800, 4000, 5600])
COLOR = {'voz': np.array([-6, -4, 0, 1, 2, 3, 0, -2, -7, -10, -19, -31.]),
         'conjunto': np.array([-1, 1, 2, 3, 3, 0, -2, -4, -9, -14, -21, -31.])}
VOZ = ('tenor', 'barítono', 'bajo', 'soprano', 'mezzo', 'contralto')


def bandas(x, sr):
    P, f = (np.abs(marcos(x, 2048, 512)) ** 2).mean(0), np.fft.rfftfreq(2048, 1 / sr)
    return np.array([10 * np.log10(P[(f > c / 2 ** .25) & (f <= c * 2 ** .25)].mean() + 1e-15) for c in COLOR_F])


def color(x, sr, tipo):
    d = COLOR['voz' if tipo in VOZ else 'conjunto'] - bandas(x, sr)
    d -= np.median(d[2:9])
    d = np.convolve(np.pad(d, 1, 'edge'), [.25, .5, .25], 'valid')  # solo la forma general, no los detalles
    d = np.clip(d * .7, -8, 7)
    d[-1], d[0] = min(d[-1], 0), min(d[0], 4)
    f = np.fft.rfftfreq(2048, 1 / sr)
    return rehacer(marcos(x, 2048, 512) * 10 ** (np.interp(np.log2(np.maximum(f, 20)), np.log2(COLOR_F), d) / 20), 2048, 512, len(x))


# ---------- Volumen ----------
def sonoridad(x, sr):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(sr), '-ac', str(x.shape[1]), '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])


def tope(x, sr):
    """Limitador suave: baja el volumen un instante alrededor de cada pico, sin recortar la onda."""
    n = int(.004 * sr)
    p = np.abs(x).max(1)
    p = np.array([p[max(0, i - n):i + 2 * n].max() for i in range(0, len(p), n)])
    g = np.minimum(1, PICO / np.maximum(p, 1e-9))
    s = np.exp(-n / (.09 * sr))
    for i in range(1, len(g)): g[i] = min(g[i], 1 - (1 - g[i - 1]) * s)
    for i in range(len(g) - 2, -1, -1): g[i] = min(g[i], 1 - (1 - g[i + 1]) * .45)
    return np.clip(x * np.interp(np.arange(len(x)), np.arange(len(g)) * n, g)[:, None], -PICO, PICO)


def igualar(x, sr):
    for _ in range(4):
        x = tope(x * 10 ** ((LUFS - sonoridad(x, sr)) / 20), sr)
    return x


def hacer(arg):
    origen, fila = arg
    nom, fuente, archivo, a, b, titulo, obra, autor, quien, anyo, tipo, gen = fila
    trato = FUENTES[fuente]['trato']
    disco, sala = trato == 'disco', trato == 'concierto'
    sr = 22050 if disco else 44100
    # El disco se lee entero, para medir su ruido; de un concierto basta con minuto y medio a cada lado
    ruta, margen = os.path.join(origen, 'loc/' + archivo + '.mp3' if fuente == 'loc' else archivo), 90 if sala else 2
    ini = 0 if disco else max(0, a - margen)
    x = leer(ruta, sr, 1) if disco else leer(ruta, sr, 2, ini, b + margen - ini)
    if disco:
        x = filtrar(x, sr, 'adeclick=w=55:o=75:t=3,highpass=f=80')
    else:
        if (x[:, 0] * x[:, 1]).mean() < 0: x[:, 1] *= -1           # canales en contrafase: en el altavoz del móvil se anularían
        if np.mean((x[:, 0] - x[:, 1]) ** 2) < .05 * np.mean((x[:, 0] + x[:, 1]) ** 2): x = x.mean(1, keepdims=True)  # casi mono
        if sala: x = filtrar(x, sr, 'highpass=f=130,highpass=f=130,bandreject=f=10000:width_type=h:w=300')
    a, b = ajustar(x, sr, a - ini, .25, .15), ajustar(x, sr, b - ini, .3, .3)
    i, j = int(a * sr), int(b * sr)
    if trato == 'moderna':
        y = filtrar(x[i:j], sr, 'highpass=f=35')
    else:
        n, h = (1024, 256) if disco else (2048, 512)
        i0, j0 = max(0, i - sr // 2), min(len(x), j + sr // 2)      # con margen, para que el filtro llegue asentado
        y = np.stack([limpiar(x[i0:j0, c], perfil_ruido(x[:, c], n, h), n, h, .14) for c in range(x.shape[1])], 1)[i - i0:j - i0]
    if sala: y = filtrar(y, sr, 'lowpass=f=9000')
    if disco:
        y = filtrar(color(y[:, 0], sr, tipo)[:, None], sr, 'lowpass=f=6500')
    fi, fo = int(.03 * sr), int(.4 * sr)
    y[:fi] *= np.linspace(0, 1, fi)[:, None]
    y[-fo:] *= (np.cos(np.linspace(0, np.pi / 2, fo)) ** 2)[:, None]
    y = igualar(y, sr)
    f = os.path.join(ROOT, 'audio', nom + '.mp3')
    ff(['-f', 'f32le', '-ar', str(sr), '-ac', str(y.shape[1]), '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-compression_level', '0',
        '-b:a', '64k' if disco else '128k' if y.shape[1] == 2 else '80k', '-write_xing', '0', '-id3v2_version', '0', f], y.astype(np.float32).tobytes())
    z = leer(f, sr, y.shape[1])
    info = f'{nom:12s} {ini + a:7.2f}-{ini + b:7.2f} {len(y) / sr:4.1f} s {sonoridad(z, sr):6.1f} LUFS, pico {20 * np.log10(np.abs(z).max()):5.1f} dB, canales {y.shape[1]}, {os.path.getsize(f) / 1024:4.0f} KB  {obra}'
    return [nom, round(len(y) / sr, 1), titulo, obra, autor, quien, anyo, tipo, gen, FUENTES[fuente].get('cal', CAL[trato]), fuente], info


def main(origen, solo):
    os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
    hechas = []
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        for fila, info in ex.map(hacer, [(origen, g) for g in GRABACIONES if not solo or g[0] in solo]):
            hechas.append(fila)
            print(info, flush=True)
    if solo: return
    usadas = {g[1] for g in GRABACIONES}
    js = '''// Fragmentos de grabaciones reales (audio/*.mp3) para «Parejas de sonidos».
// Archivo GENERADO con tools/make_audio.py a partir de tools/data/grabaciones.py: no editar a mano.
// cal: calidad del sonido. 3 = grabación moderna; 2 = moderna, desde la sala, o disco de 1925, con micrófono; 1 = disco de bocina.
const T = [
'''
    js += ''.join('  ' + json.dumps(f, ensure_ascii=False) + ',\n' for f in hechas)
    js += '''];
const CLAVES = ['id', 'seg', 'titulo', 'obra', 'autor', 'quien', 'anyo', 'tipo', 'gen', 'cal', 'fuente'];
export const GRABACIONES = T.map((f) => Object.fromEntries(CLAVES.map((k, i) => [k, f[i]])));
export const grabacion = Object.fromEntries(GRABACIONES.map((g) => [g.id, g]));
// De dónde sale cada una: [quién la publica, licencia, dirección]
export const FUENTES = {
'''
    js += ''.join(f'  {k}: {json.dumps([v["nombre"], v["licencia"], v["url"]], ensure_ascii=False)},\n' for k, v in FUENTES.items() if k in usadas) + '};\n'
    open(os.path.join(ROOT, 'js', 'grabaciones.js'), 'w', encoding='utf8').write(js)
    sobran = {f[:-4] for f in os.listdir(os.path.join(ROOT, 'audio'))} - {g[0] for g in GRABACIONES}
    if sobran: print('Sobran en audio/:', *sorted(sobran))


if __name__ == '__main__':
    main(sys.argv[1], set(sys.argv[2:]))
