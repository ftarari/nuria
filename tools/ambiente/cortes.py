#!/usr/bin/env python3
"""Recorta, limpia y nivela las grabaciones del sonido ambiente del pueblo.

Uso: cortes.py CARPETA_DE_ORIGINALES CARPETA_DE_SALIDA
Los originales se bajan antes con bajar.py. La lista de qué trozo se usa de cada
grabación, con su autor y su licencia, está en fuentes.json.

Deja un .mp3 por sonido y un cortes.json con lo que necesita paquetes.py.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, lfilter, stft, istft

AQUI = os.path.dirname(os.path.abspath(__file__))
MARGEN = 0.15     # segundos repetidos a cada lado de un bucle (ver «bucle»)


def lee(f, sr, a=0, dur=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(a)] + (['-t', str(dur)] if dur else []) + \
        ['-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).astype(np.float64)


def paso(x, sr, bajo=None, alto=None, orden=3):
    """Deja pasar entre «bajo» y «alto» hercios."""
    if bajo: x = sosfiltfilt(butter(orden, bajo, 'highpass', fs=sr, output='sos'), x)
    if alto and alto < sr / 2: x = sosfiltfilt(butter(orden, alto, 'lowpass', fs=sr, output='sos'), x)
    return x


def limpia(x, sr, suelo=-15, cuantil=.2, fuerza=1.6):
    """Quita el ruido constante: cada banda se compara con su propio nivel de fondo."""
    n = 1024; f, t, X = stft(x, sr, nperseg=n, noverlap=n * 3 // 4)
    P = np.abs(X) ** 2; k = np.ones(5) / 5
    P = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 1, P)
    N = np.quantile(P, cuantil, axis=1, keepdims=True) * fuerza
    G = np.clip(1 - N / np.maximum(P, 1e-20), 10 ** (suelo / 20), 1)
    G = np.apply_along_axis(lambda v: np.convolve(v, np.ones(3) / 3, 'same'), 0, G)
    y = istft(X * G, sr, nperseg=n, noverlap=n * 3 // 4)[1]
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]


def textura(x, sr, dur, semilla=1):
    """Ruido continuo con el mismo color que el trozo dado: para viento y rodar de coches,
    que en la grabación duran demasiado poco para repetirlos sin que se note."""
    n = 2048; f, t, X = stft(x, sr, nperseg=n); A = np.sqrt((np.abs(X) ** 2).mean(1))
    A = np.convolve(np.pad(A, 4, 'edge'), np.ones(9) / 9, 'valid')
    N = int(dur * sr); r = np.random.default_rng(semilla).standard_normal(N)
    R = np.fft.rfft(r); R *= np.interp(np.fft.rfftfreq(N, 1 / sr), f, A)
    return np.fft.irfft(R, N)      # ya es periódico: enlaza consigo mismo


def k_peso(x, sr):
    """Ponderación K (ITU-R BS.1770) calculada para cualquier frecuencia de muestreo."""
    def bi(b, a): return np.array(b) / a[0], np.array(a) / a[0]
    G, Q, fc = 3.999843853973347, .7071752369554196, 1681.974450955533
    K = np.tan(np.pi * fc / sr); V = 10 ** (G / 20); Vb = V ** .4996667741545416; d = 1 + K / Q + K * K
    b, a = bi([V + Vb * K / Q + K * K, 2 * (K * K - V), V - Vb * K / Q + K * K], [d, 2 * (K * K - 1), 1 - K / Q + K * K])
    x = lfilter(b, a, x)
    Q, fc = .5003270373238773, 38.13547087602444; K = np.tan(np.pi * fc / sr); d = 1 + K / Q + K * K
    b, a = bi([d, -2 * d, d], [d, 2 * (K * K - 1), 1 - K / Q + K * K])
    return lfilter(b, a, x)


def sonoridad(x, sr, momento=False):
    """LUFS: de todo el trozo, o del momento más fuerte (400 ms) para los sonidos sueltos."""
    y = k_peso(x, sr) ** 2; n = int(.4 * sr)
    if len(y) <= n: v = np.array([y.mean()])
    else: c = np.concatenate([[0], np.cumsum(y)]); v = (c[n:] - c[:-n])[::sr // 20] / n
    L = -.691 + 10 * np.log10(np.maximum(v, 1e-12))
    if momento: return L.max()
    g = v[L > -70]; r = -.691 + 10 * np.log10(g.mean()) - 10; g = v[(L > -70) & (L > r)]
    return -.691 + 10 * np.log10(g.mean())


def tope(x, sr, pico=.8):
    """Limitador suave: solo toca los momentos que pasan del pico."""
    e = np.abs(x); n = int(.004 * sr) | 1
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = np.minimum(1, pico / np.maximum(maximum_filter1d(e, n), 1e-9))
    return x * uniform_filter1d(-maximum_filter1d(-g, n * 3), n * 3)


def doma(x, sr, sobre=5):
    """Baja los momentos de un bucle que sobresalen más de «sobre» LU de su media (un pájaro que
    canta pegado al micrófono): al repetirse cada medio minuto, llamarían la atención."""
    from scipy.ndimage import uniform_filter1d, minimum_filter1d
    P = uniform_filter1d(k_peso(x, sr) ** 2, int(.4 * sr), mode='wrap')
    g = np.minimum(1, 10 ** ((sonoridad(x, sr) + sobre + .691 - 10 * np.log10(np.maximum(P, 1e-12))) / 20))
    return x * uniform_filter1d(minimum_filter1d(g, int(.3 * sr), mode='wrap'), int(.3 * sr), mode='wrap')


def bucle(x, sr, cruce):
    """Une el final con el principio cruzándolos. Se guarda además un poco del final delante
    y del principio detrás: así da igual cuántas muestras de retraso añada el mp3."""
    c = int(cruce * sr); L = len(x) - c; y = x[:L].copy(); t = np.linspace(0, np.pi / 2, c)
    y[:c] = x[:c] * np.sin(t) + x[L:] * np.cos(t)
    return y


def orla(x, sr, ini, fin):
    a, b = int(ini * sr), int(fin * sr); x = x.copy()
    if a: x[:a] *= .5 - .5 * np.cos(np.linspace(0, np.pi, a))
    if b: x[-b:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, b))
    return x


def mp3(x, sr, kbps, f):
    c = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-i', '-', '-c:a', 'libmp3lame',
         '-b:a', f'{kbps}k', '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', f]
    subprocess.run(c, input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)


def hace(n, s, src, dst):
    sr = s.get('sr', 32000); a, b = s['de']; f = os.path.join(src, s['f'])
    pre = min(a, 1.5) if s.get('limpia') else min(a, .2)
    x = lee(f, sr, a - pre, b - a + pre + .3)
    if 'limpia' in s: x = limpia(x, sr, suelo=s['limpia'], cuantil=s.get('cuantil', .2))
    x = paso(x, sr, s.get('bajo'), s.get('alto'), s.get('orden', 3))
    x = x[int(pre * sr):int((pre + b - a) * sr)]
    r = dict(tipo=s['tipo'], sr=sr)
    if s.get('ritmo'): x = np.interp(np.arange(0, len(x) - 1, s['ritmo']), np.arange(len(x)), x)
    if s['tipo'] == 'fondo':
        x = textura(x, sr, s['textura']) if s.get('textura') else bucle(x, sr, s.get('cruce', 1.5))
        x = doma(doma(x, sr), sr)
        x = tope(x * 10 ** ((s.get('lufs', -24) - sonoridad(x, sr)) / 20), sr)
        r['dur'] = len(x) / sr; m = int(MARGEN * sr); x = np.concatenate([x[-m:], x, x[:m]])
    else:
        x = orla(x, sr, *s.get('orla', [.03, .15]))
        x = tope(x * 10 ** ((s.get('lufs', -18) - sonoridad(x, sr, True)) / 20), sr)
        r['dur'] = len(x) / sr
    mp3(x, sr, s.get('kbps', 56), os.path.join(dst, n + '.mp3')); r['x'] = x
    return r


if __name__ == '__main__':
    src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True); F = json.load(open(os.path.join(AQUI, 'fuentes.json'), encoding='utf-8'))
    solo = set(sys.argv[3:]); J = os.path.join(dst, 'cortes.json'); R = json.load(open(J)) if solo and os.path.exists(J) else {}
    for n, s in F['sonidos'].items():
        if solo and n not in solo: continue
        r = hace(n, s, src, dst); x = r.pop('x')
        R[n] = r; print(f"{n:14s} {r['tipo']:6s} {r['dur']:6.2f} s  {os.path.getsize(os.path.join(dst, n + '.mp3')) / 1024:6.1f} KB  pico {np.abs(x).max():.2f}")
    json.dump(R, open(J, 'w'), indent=1)
    print('total %.0f KB' % (sum(os.path.getsize(os.path.join(dst, n + '.mp3')) for n in R) / 1024))
