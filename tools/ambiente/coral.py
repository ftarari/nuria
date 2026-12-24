#!/usr/bin/env python3
"""El coro que ensaya en la casa de la música y el órgano de la iglesia: frases de corales de Bach (dominio público).

Uso: coral.py CARPETA_DE_ORIGINALES   -> coral-*.wav, que luego corta sitios.py
Las notas salen de las partituras de la app (musica/solfeo/obras). El coro, de las notas que tenía hasta la 8.1 (musica/solfeo/coro-1.bin,
FluidR3, de Frank Wen, CC BY 3.0); el órgano se calcula: varios registros, cada uno una suma de armónicos con su soplo.
"""
import gzip, os, struct, subprocess, sys
import xml.etree.ElementTree as ET
import numpy as np
from scipy.io import wavfile
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); SR = 32000
DESVIO = {40: -20, 43: -10, 46: -17, 49: -34, 52: -29, 55: -26, 58: -12, 61: -23, 64: -12, 67: 5, 70: -2, 73: -24, 76: -1, 79: -13, 82: -16}  # el de js/solfeo/voces.js


def partes(n):
    """Por cada voz, [inicio, duración] en negras, nota midi y si lleva calderón. Las notas ligadas van juntas."""
    r = ET.fromstring(gzip.open(f'{RAIZ}/musica/solfeo/obras/{n}-1.bin').read()); div = int(r.find('.//divisions').text)
    tono = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11); R = []
    for p in r.findall('part'):
        t, N = 0, []
        for m in p.findall('measure'):
            for e in m:
                d = int(e.findtext('duration') or 0)
                if e.tag == 'backup': t -= d
                elif e.tag == 'forward': t += d
                elif e.tag == 'note' and e.find('chord') is None:
                    q = e.find('pitch')
                    if q is not None:
                        k = tono[q.findtext('step')] + int(float(q.findtext('alter') or 0)) + 12 * (int(q.findtext('octave')) + 1); f = e.find('.//fermata') is not None
                        if 'stop' in [x.get('type') for x in e.findall('tie')] and N and N[-1][2] == k: N[-1][1] += d / div; N[-1][3] |= f
                        else: N.append([t / div, d / div, k, f])
                    t += d
        R.append(N)
    return R


def notas_coro():
    b = open(f'{RAIZ}/musica/solfeo/coro-1.bin', 'rb').read(); n, = struct.unpack('<I', b[:4]); p = 4 + 8 * n; R = {}
    for i in range(n):
        m, k = struct.unpack('<II', b[4 + 8 * i:12 + 8 * i])
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=b[p:p + k], capture_output=True, check=True).stdout, np.float32); p += k
        a, z, f = int(1.1 * SR), int(2.7 * SR), int(.35 * SR); t = np.linspace(0, np.pi / 2, f); y = x[:z].astype(float); y[-f:] = x[z - f:z] * np.cos(t) + x[a - f:a] * np.sin(t); R[m] = (y, a)
    return R


def canta(B, m, dur, azar):
    g = min(B, key=lambda k: abs(k - m)); y, a = B[g]; v = 2 ** ((m - g - DESVIO.get(g, 0) / 100 + azar.normal(0, .05)) / 12); n = int((dur + .25) * SR); i = np.arange(n) * v + 300
    L = len(y) - a; i = np.where(i < len(y) - 2, i, a + (i - a) % L); i = np.clip(i, 0, len(y) - 2); x = np.interp(i, np.arange(len(y)), y)
    e = np.minimum(1, np.arange(n) / SR / .09) * np.clip((n - np.arange(n)) / SR / .22, 0, 1); return x * e


def tubo(m, dur, azar):
    f = 440 * 2 ** ((m - 69) / 12); n = int((dur + .16) * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for pie, g, A in ((1, 1, (1, .32, .22, .06, .05)), (2, .5, (1, .2, .12)), (.5, .55, (1, .12, .05)), (3, .16, (1, .1))):   # flautado de 8, octava, 16 y quincena
        for k, h in enumerate(A, 1):
            F = f * pie * k * (1 + azar.normal(0, .0006))
            if F < SR * .45: x += g * h * np.sin(2 * np.pi * F * t + azar.random() * 6.28 + .02 * np.sin(2 * np.pi * 5.3 * t))
    s = np.convolve(azar.standard_normal(n), np.ones(6) / 6, 'same') * .05 * (np.exp(-t * 18) * 3 + .25); e = np.minimum(1, t / .05) * np.clip((n / SR - t) / .14, 0, 1); return (x + s) * e


def frase(obra, a, b, negra, hace, vol, semilla):
    az = np.random.default_rng(semilla); q = 60 / negra; out = np.zeros(int(((b - a) * q + 6) * SR))
    P = partes(obra); cal = sorted({round(x[0] + x[1], 3) for x in P[0] if x[3]}); tiempo = lambda t: (t - a) * q + sum(.7 * q for c in cal if c <= t + 1e-6 and c > a)   # en los calderones se respira
    for i, N in enumerate(P):
        for ini, d, m, f in N:
            if ini < a - 1e-6 or ini >= b - 1e-6: continue
            t0 = tiempo(ini); t1 = tiempo(ini + d) - (.7 * q * .55 if f else 0); y = hace(m, t1 - t0, az) * vol[i]; k = int((t0 + abs(az.normal(0, .012))) * SR) if hace is not tubo else int(t0 * SR); out[k:k + len(y)] += y[:max(0, len(out) - k)]
    u = np.nonzero(np.abs(out) > 1e-4)[0][-1]; out = out[:u + int(.1 * SR)]; return out / np.abs(out).max() * .7


if __name__ == '__main__':
    dst = sys.argv[1]; B = notas_coro(); coro = lambda m, d, az: sum(canta(B, m, d, az) for _ in range(2))
    for n, o in {'coral-coro1': ('cabeza', 0, 16, 72, coro, (1, .85, .8, .9), 1), 'coral-coro2': ('navidad', 0, 16, 80, coro, (1, .85, .8, .9), 2),
                 'coral-organo1': ('corazon', 0, 21, 100, tubo, (1, .7, .7, .8), 3), 'coral-organo2': ('wachet', 0, 22, 84, tubo, (1, .7, .7, .8), 4)}.items():
        x = frase(*o); wavfile.write(f'{dst}/{n}.wav', SR, (x * 32767).astype(np.int16)); print(n, round(len(x) / SR, 1), 's')
