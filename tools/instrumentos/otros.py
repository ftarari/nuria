#!/usr/bin/env python3
"""Piano, órgano, cuerda y viento: musica/solfeo/{piano,organo,cuerda,viento}-2.bin. Uso: FUENTES=carpeta python3 otros.py [cuáles]"""
import glob, sys
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import istft, stft
from comun import *

O, P = f'{FUENTES}/VSCO-2-CE/', f'{FUENTES}/VCSL/'
# instrumento -> cuerda: [carpeta, qué archivos, de qué nota a qué nota, cuánto se bajan los agudos en dB]
QUE = {
    'piano': {'X': [P + 'Chord*/Zithers/Grand Piano, Steinway B/Sus/', '*', 36, 86, 0]},
    'organo': {'X': [P + 'Aero*/Edge*/Pipe Organ/Quiet/', '*', 36, 86, 0]},
    'cuerda': {'S': [O + 'Strings/Violin Section/susVib/', '*_v2*', 55, 86, -1.5], 'A': [O + 'Strings/Viola Section/susvib/', '*_v2_*', 48, 78, -1.5], 'B': [O + 'Strings/Cello Section/susvib/', '*_v1_*', 36, 70, -1.5]},
    'viento': {'S': [O + 'Woodwinds/Flute/susvib/', '*_1.wav', 60, 88, 0], 'A': [O + 'Woodwinds/Clarinet/susLong/', '*_v3_*', 50, 84, 0], 'B': [O + 'Woodwinds/Bassoon/vib/', '*_v2_1*', 36, 68, 0]},
}


def limpia(x, m):
    """Quita el soplo del órgano: deja pasar lo que está cerca de cada armónico y baja lo demás"""
    n = 8192; f, _, Z = stft(x, SR, nperseg=n, noverlap=n * 3 // 4, axis=0); f0 = 440 * 2 ** ((m - 69) / 12); k = f / f0; d = np.abs(k - np.round(k)) * f0; a = 9 + 0.0006 * f
    g = np.where((np.round(k) >= 1) & (d < a), 1.0, np.where((np.round(k) >= 1) & (d < 2.2 * a), 0.5, 0.13))
    return istft(Z * g[:, None, None], SR, nperseg=n, noverlap=n * 3 // 4, time_axis=-1, freq_axis=0)[1].T[:len(x)]


def una(a):
    que, c, m, f, ag = a; x = lee(f)
    if que == 'piano':           # se apaga solo: no hay trozo que repetir
        x = x - x[:200].mean(0); x = estira(x, 2 ** ((m - altura(x, m, 0.3, 1.5, 60)) / 12)); e = fuerza(x, 8); p = max(0, int(np.argmax(e > e.max() * 0.12)) - int(0.004 * SR)); y = x[p:p + int(4.2 * SR)].copy()
        n = int(0.9 * SR); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None] ** 2; return c, m, 0, 0, a_nivel(y, 0, 0.8)
    if que == 'organo': x = limpia(x, m)
    y, a, z = prepara(x, m, 0.8 if que == 'cuerda' else 0.6, 2.4 if que == 'organo' else 2.6, agudos=ag); return c, m, a + 0.05, z + 0.05, a_nivel(y, a, z)


if __name__ == '__main__':
    for que in sys.argv[1:] or QUE:
        l = []
        for c, (carpeta, cuales, de, a, ag) in QUE[que].items():
            v = {}; [v.setdefault(midi_de(f) + 12, f) for f in sorted(glob.glob(glob.escape(carpeta).replace('[*]', '*') + cuales))]   # sus nombres llaman do3 al do central
            l += [(que, c, m, f, ag) for m, f in sorted(v.items()) if de <= m <= a and not (que == 'piano' and (m - 36) % 4)]
        with ProcessPoolExecutor(3) as ex: guarda(que + '-2', list(ex.map(una, l)), mono=que == 'viento')
