# Lo que comparten los programas que preparan las notas grabadas de la Sala de música. Ver LEEME.md
import json, os, re, struct, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import soundfile as sf
from scipy.fft import next_fast_len
from scipy.signal import butter, fftconvolve, get_window, resample_poly, sosfilt

SR = 44100
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FUENTES = os.environ.get('FUENTES', 'fuentes')      # donde están epic-choir, VocalSet, VCSL y VSCO-2-CE
TONO = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi_de(nombre):
    m = re.search(r'_([A-G])(#|s)?(\d)(?=[_.])', nombre)
    return 12 * (int(m[3]) + 1) + TONO[m[1]] + (1 if m[2] else 0)


def lee(f):
    x, r = sf.read(f, always_2d=True)
    if r != SR:
        g = np.gcd(r, SR); x = resample_poly(x, SR // g, r // g, axis=0)
    return np.repeat(x, 2, 1) if x.shape[1] == 1 else x


def altura(x, m, a, d, margen):
    """La altura de verdad de una nota (midi con decimales): la que más suma en sus ocho primeros armónicos, a ±margen centésimas"""
    y = x.mean(1); y = y[int(a * SR):int((a + d) * SR)] if len(y) > (a + 0.4) * SR else y
    n = 2 ** 19; s = np.sqrt(np.abs(np.fft.rfft(y * get_window('hann', len(y)), n))); c = np.arange(-margen, margen + 1, 2)
    f = 440 * 2 ** ((m + c / 100 - 69) / 12); t = np.zeros(len(c))
    for k in range(1, 9):
        i = np.round(f * k * n / SR).astype(int); j = np.round(f * (k - 0.5) * n / SR).astype(int)
        t += (np.where(i < len(s), s[np.minimum(i, len(s) - 1)], 0) - 0.6 * s[np.minimum(j, len(s) - 1)]) * 0.9 ** k
    return m + c[int(np.argmax(t))] / 100


def estira(x, r):
    """Cambia la altura leyendo más deprisa o más despacio, con interpolación cúbica"""
    if abs(r - 1) < 1e-4: return x
    t = np.arange(0, len(x) - 2, r); i = t.astype(int); f = (t - i)[:, None]
    a, b, c, d = x[np.maximum(i - 1, 0)], x[i], x[i + 1], x[np.minimum(i + 2, len(x) - 1)]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def fuerza(y, ms):
    n = int(SR * ms / 1000); k = np.hanning(n); k /= k.sum()
    return np.sqrt(np.maximum(fftconvolve((y ** 2).mean(1), k, 'same'), 0) + 1e-12)


def filtra(y, curva):
    """Aplica una curva de decibelios según la frecuencia"""
    n = next_fast_len(len(y)); f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(y, n, axis=0) * (10 ** (curva(np.maximum(f, 1)) / 20))[:, None], n, axis=0)[:len(y)]


def sonoridad(y):
    """Lo fuerte que se oye: a medias entre la ponderación A y la K"""
    n = len(y); f = np.fft.rfftfreq(n, 1 / SR); s = (np.abs(np.fft.rfft(y, axis=0)) ** 2).mean(1); q = f ** 2
    a = 1.2589 * 12194 ** 2 * q ** 2 / ((q + 20.6 ** 2) * np.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2) + 1e-9)
    k = q / (q + 60.0 ** 2) * np.sqrt(10 ** (0.4 / (1 + (1700 / np.maximum(f, 1)) ** 4)))
    return np.sqrt(np.sqrt((s * a ** 2).sum() * 2) * np.sqrt((s * k ** 2).sum() * 2)) / n


def prepara(x, m, cuerpo, largo, agudos=0.0, nivela=0.3, umbral=0.32, funde=0.4):
    """Afina una nota sostenida, la recorta donde empieza y le hace un trozo que se puede repetir sin que se note.
    Devuelve la nota y el principio y el final de ese trozo, en segundos"""
    x = sosfilt(butter(2, 55 if m > 45 else 35, 'high', fs=SR, output='sos'), x, axis=0)
    x = estira(x, 2 ** ((m - altura(x, m, 1.0, 3.0, 70)) / 12))
    e = fuerza(x, 80); med = np.median(e[int(1.0 * SR):int(4.5 * SR)]); ini = int(np.argmax(e > med * umbral)); lleno = int(np.argmax(e > med * 0.85))
    g = np.clip((med / np.maximum(fuerza(x, 500), med * 0.25)) ** nivela, 0.7, 1.5); g[:ini] = g[ini]
    p = max(0, ini - int(0.02 * SR)); x = (x * g[:, None])[p:]
    a = int(max(cuerpo * SR, lleno - p + 0.2 * SR)); f = int(funde * SR); n = min(int(largo * SR), len(x) - a - int(0.6 * SR))
    y = x[:a + n].copy(); k = np.linspace(0, np.pi / 2, f)[:, None]
    y[a + n - f:] = x[a + n - f:a + n] * np.cos(k) + x[a - f:a] * np.sin(k)   # el final se funde con lo que va justo antes del principio…
    y = np.vstack([y, y[a:a + int(0.12 * SR)]])                               # …y detrás se repite el principio, por si el mp3 lo desplaza un poco
    y[:int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]
    if agudos: y = filtra(y, lambda q: agudos / (1 + (6000 / q) ** 2))
    return y, a / SR, (a + n) / SR


def a_nivel(y, a, z, db=-23): return y * (10 ** (db / 20) / sonoridad(y[int(a * SR):int(z * SR)]))


def _mp3(y):
    w = (np.clip(y, -1, 1) * 32767 + np.random.default_rng(1).uniform(-0.5, 0.5, y.shape)).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', str(y.shape[1]), '-i', '-', '-c:a', 'libmp3lame',
                           '-q:a', '5', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=w, capture_output=True, check=True).stdout


def guarda(nombre, notas, mono=False):
    """notas: [(cuerda, midi, principio, final, sonido)…] -> musica/solfeo/<nombre>.bin, como lo lee js/solfeo/voces.js"""
    with ThreadPoolExecutor(4) as p: m = list(p.map(lambda n: _mp3(n[4].mean(1, keepdims=True) if mono else n[4]), notas))
    c = json.dumps({'n': [[n[0], n[1], round(n[2], 4), round(n[3], 4), len(b)] for n, b in zip(notas, m)]}, separators=(',', ':')).encode()
    c += b' ' * (-len(c) % 4)
    with open(os.path.join(RAIZ, 'musica', 'solfeo', nombre + '.bin'), 'wb') as o: o.write(struct.pack('<I', len(c)) + c + b''.join(m))
    print(f'{nombre}: {len(notas)} notas, {(4 + len(c) + sum(map(len, m))) / 1024:.0f} KB')
