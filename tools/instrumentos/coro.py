#!/usr/bin/env python3
"""Las voces del coro: musica/solfeo/coro-2.bin. Uso: FUENTES=carpeta python3 coro.py   (ver LEEME.md)

Casi todas las notas son las de epic-choir, un coro hecho con las grabaciones de VocalSet. Le faltan las más graves de las
contraltos y de los bajos: se hacen aquí igual, juntando a siete cantantes de VocalSet llevados a esa nota con WORLD, que cambia la
altura y no el timbre."""
import glob
from concurrent.futures import ProcessPoolExecutor
from comun import *

AGUDOS = {'S': -2, 'A': -4, 'T': -2, 'B': -2}   # las contraltos vienen algo ásperas por arriba
# Quién canta las que faltan. El contratenor (m9) y el bajo m8 van dos veces: cada vez salen algo distintos
GRAVES = {'A': (['m9', 'f5', 'f8', 'f2', 'f1', 'f7', 'm9'], [52, 54, 56]), 'B': (['m8', 'm10', 'm4', 'm1', 'm8', 'm6', 'm3'], [40, 42, 44])}
BANDAS = np.array([900, 1400, 2000, 2800, 4000, 5600, 8000, 12000])


def grabada(a):
    c, f = a; m = midi_de(f); return (c, m, *prepara(lee(f), m, 0.9, 3.2, agudos=AGUDOS[c], nivela=0.55))


# ---- Las graves ----
def sostenidas(f):
    """Los trozos de una grabación en los que se mantiene una nota: [(midi, segundo, cuánto dura, archivo)…]"""
    import pyworld as pw
    x, r = sf.read(f); x = (x.mean(1) if x.ndim > 1 else x).astype(np.float64); f0, t = pw.dio(x, r, f0_floor=60, f0_ceil=1000, frame_period=5); f0 = pw.stonemask(x, f0, t, r)
    m = np.where(f0 > 0, 69 + 12 * np.log2(np.maximum(f0, 1) / 440), 0); o = []; i = 0
    while i < len(m):
        if m[i] == 0: i += 1; continue
        j = i
        while j < len(m) and m[j] > 0 and abs(m[j] - np.median(m[i:j + 1])) < 0.8: j += 1
        if (j - i) * 0.005 >= 0.5: o.append((float(np.median(m[i:j])), i * 0.005, (j - i) * 0.005, f))
        i = max(j, i + 1)
    return o


def canta(l, m, azar, dura=6.2):
    """Una persona sostiene la nota m a partir de la suya más cercana y larga, con su vibrato y su pequeña imprecisión"""
    import pyworld as pw
    _, a, d, f = min(l, key=lambda x: abs(x[0] - m) * (1.0 if x[0] >= m - 1 else 1.6) - min(x[2], 1.5) * 1.3)
    x, r = sf.read(f); x = (x.mean(1) if x.ndim > 1 else x).astype(np.float64); x = x[int(max(0, a - 0.02) * r):int((a + d) * r)].copy(order='C')
    f0, t = pw.dio(x, r, f0_floor=60, f0_ceil=900, frame_period=5); f0 = pw.stonemask(x, f0, t, r); f0 = np.where(f0 > 0, f0, np.median(f0[f0 > 0]))
    sp, ap = pw.cheaptrick(x, f0, t, r), pw.d4c(x, f0, t, r); e = np.sqrt(sp.sum(1)); bien = np.where(e > np.median(e) * 0.5)[0]; u, w = bien[0] + 8, bien[-1] - 12
    if w - u < 40: u, w = 2, len(e) - 3
    n = int(dura / 0.005); i = np.zeros(n, int); k, paso = u, 1
    for j in range(n):          # va y vuelve por la nota, y cada vez gira en un sitio distinto para que no se note
        i[j] = k; k += paso
        if k >= w or (paso > 0 and k > u + (w - u) * 0.6 and azar.random() < 0.01): paso = -1; k = min(k, w - 1)
        if k <= u: paso = 1; k = u
    c = np.clip(12 * np.log2(f0[i] / np.median(f0[u:w])), -0.5, 0.5) * 0.7; s = np.arange(n) * 0.005
    vibra = 0.16 * np.sin(2 * np.pi * (5 + 0.5 * azar.random()) * s + 6.28 * azar.random()) * np.minimum(1, s / 1.2); va = 0.003 * np.cumsum(azar.normal(0, 1, n)); va -= np.linspace(0, 1, n) * va[-1]
    F = 440 * 2 ** ((m - 69 + c + vibra + va + azar.normal(0, 0.05)) / 12); S = sp[i]; S = S * (np.median(e[u:w]) ** 2 / np.maximum(S.sum(1), 1e-12))[:, None] ** 0.7
    y = pw.synthesize(F.copy(order='C'), S.copy(order='C'), ap[i].copy(order='C'), r, 5.0); y = resample_poly(y, SR, r) if r != SR else y
    y /= np.sqrt((y ** 2).mean()) + 1e-9; k = int((0.10 + 0.08 * azar.random()) * SR); y[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2; return y


def grave(a):
    """Los siete a la vez, repartidos de izquierda a derecha y en la misma sala que las demás notas"""
    c, m, quienes, trozos = a; sal = np.zeros((int(6.4 * SR), 2))
    for j, q in enumerate(quienes):
        azar = np.random.default_rng([m, j]); y = canta(trozos[q], m, azar); d = int(azar.uniform(0, 0.05) * SR); lado = (j / (len(quienes) - 1) - 0.5) * 1.1; g = 10 ** (azar.uniform(-2, 1) / 20)
        for k, (v, r) in enumerate(((np.cos((lado + 1) * np.pi / 4), lado > 0), (np.sin((lado + 1) * np.pi / 4), lado < 0))):
            p = d + int(r * abs(lado) * 0.0006 * SR); z = y[:len(sal) - p]; sal[p:p + len(z), k] += g * v * z
    n = int(0.7 * SR); h = np.random.default_rng(5).normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / SR * 9)[:, None]; h /= np.sqrt((h ** 2).sum(0))
    sal += 0.35 * np.stack([fftconvolve(sal[:, k], h[:, k])[:len(sal)] for k in (0, 1)], 1); return (c, m, *prepara(sal, m, 0.9, 3.2, agudos=AGUDOS[c], nivela=0.55))


def brillo(y):
    s = (np.abs(np.fft.rfft(y[:int(2.5 * SR)], axis=0)) ** 2).mean(1); f = np.fft.rfftfreq(int(2.5 * SR), 1 / SR); b = np.array([10 * np.log10(s[(f >= q / 1.3) & (f < q * 1.3)].sum() + 1e-9) for q in BANDAS]); return b - b[0]


if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex:
        L = list(ex.map(grabada, [(c, f) for c in 'SATB' for f in glob.glob(f'{FUENTES}/epic-choir/{c}/**/{c}_ah_mf_*.wav', recursive=True)]))
        q = {x for l, _ in GRAVES.values() for x in l}; hay = [f for f in sorted(glob.glob(f'{FUENTES}/VocalSet/*_a.wav')) if os.path.basename(f).split('_')[0] in q]
        T = {}; [T.setdefault(os.path.basename(x[3]).split('_')[0], []).append(x) for l in ex.map(sostenidas, hay, chunksize=4) for x in l]
        G = list(ex.map(grave, [(c, m, l, T) for c, (l, ms) in GRAVES.items() for m in ms]))
    for c, m, y, a, z in G:     # con el mismo brillo que las tres notas grabadas más graves de su cuerda
        ref = np.mean([brillo(n[2]) for n in sorted((n for n in L if n[0] == c), key=lambda n: n[1])[:3]], 0); d = np.clip(ref - brillo(y), -9, 3)
        L.append((c, m, filtra(y, lambda f: np.interp(np.log(f), np.log(BANDAS), d)), a, z))
    S = []
    for c, m, y, a, z in sorted(L, key=lambda n: ('SATB'.index(n[0]), n[1])):
        k = int((a - 0.12) * SR); y, a, z = y[k:], a - k / SR, z - k / SR   # la entrada no se usa: las notas entran ya sostenidas
        S.append((c, m, a + 0.05, z + 0.05, a_nivel(y, a, z)))
    guarda('coro-2', S)
