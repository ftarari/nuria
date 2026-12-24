#!/usr/bin/env python3
"""Convierte en audio lo que dicen los vecinos (voces.json), con el acento de la zona (habla.py).

Uso: voces.py MODELOS SALIDA [voz o clip…]   (por ejemplo, h1 m2 o 's_*_dias')
Las voces son sintéticas y de uso libre: mezclas de las de Kokoro, sin conexión. Cada personaje es una mezcla; «tono»
cambia a la vez la altura y el tamaño de la voz (como una persona mayor o menor), «lento» estira la frase y «seseo» dice si
pronuncia la z como s. Los abuelos llevan el acento más marcado.
Si está el reconocedor de voz (sherpa-onnx), comprueba que cada frase se entiende y se queda con la mejor toma.
"""
import glob, json, os, re, sys, unicodedata
from fnmatch import fnmatch
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from cortes import mp3, orla, paso, sonoridad, tope
SR, KBPS = 24000, 32
TOMAS = ((1, 0), (.97, 0), (.94, 20), (.92, 40), (1.05, 0), (1.1, 20))  # cuánto se estira cada intento y cuánto se alargan los silencios


def reconocedor(modelos):
    d = glob.glob(f'{modelos}/*parakeet*/*/')
    if not d: return None
    import sherpa_onnx as so
    d = d[0]; r = so.OfflineRecognizer.from_transducer(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', joiner=d + 'joiner.int8.onnx', tokens=d + 'tokens.txt', model_type='nemo_transducer', num_threads=1)
    def oye(x, sr):
        s = r.create_stream(); s.accept_waveform(sr, np.pad(x, int(.3 * sr)).astype(np.float32)); r.decode_stream(s); return s.result.text
    return oye


def llano(t): return re.sub(r'[^a-z0-9ñ ]', '', ''.join(c for c in unicodedata.normalize('NFD', t.lower().replace('ñ', '~')) if not unicodedata.combining(c)).replace('~', 'ñ')).split()


def error(a, b):
    a, b = ''.join(llano(a)), ''.join(llano(b)); d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))


def recorta(x, sr, umbral=-42):
    n = sr // 100; e = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)]); u = e.max() * 10 ** (umbral / 20)
    k = np.nonzero(e > u)[0]; return x[max(0, k[0] * n - int(.06 * sr)):k[-1] * n + int(.09 * sr)]


def frases(V):
    """[(clip, voz, texto)]: saludos «s_voz_clave», propios «p_voz_n» y charlas «c_id_n»"""
    R = []
    for v, d in V['voces'].items():
        nino = d['quien'] in ('nino', 'nina')
        for k, t in V['saludos'].items():
            if k not in d.get('sin', ()) and (not nino or k in V['saludos_nino']): R.append((f's_{v}_{k}', v, t))
    for v in V['voces_propios']:
        q = V['voces'][v]['quien']; g = 'nino' if q in ('nino', 'nina') else 'mayor' if q in ('abuelo', 'abuela') else 'joven'
        R += [(f'p_{v}_{i}', v, t) for i, t in enumerate(V['propios'][g])]
    for c in V['charlas']: R += [(f"c_{c['id']}_{k}_{i}", p[i % 2], t) for k, p in enumerate(c['voces']) for i, t in enumerate(c['dice'])]
    return R


def di(k, d, texto, toma=0):
    from habla import acento, fonemas
    r = d['tono']; x = k.di(acento(fonemas(texto), d.get('seseo', False), d['quien'].startswith('abuel')), d['mezcla'], d.get('lento', 1) * r * TOMAS[toma][0], TOMAS[toma][1])
    # Más agudo y más pequeño a la vez: leerlo más deprisa (la frase ya salió más lenta para compensar)
    x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x) if r != 1 else x
    x = recorta(paso(x, SR, 90), SR); x = orla(x, SR, .01, .05)
    return tope(x * 10 ** ((-19 - sonoridad(x, SR)) / 20), SR, .85)


if __name__ == '__main__':
    modelos, dst = sys.argv[1:3]; solo = sys.argv[3:]; os.makedirs(dst, exist_ok=True)
    V = json.load(open(os.path.join(AQUI, 'voces.json'), encoding='utf-8')); F = [f for f in frases(V) if not solo or any(f[1] == s or fnmatch(f[0], s) for s in solo)]
    from habla import Kokoro, fonemas
    k = Kokoro(modelos); oye = reconocedor(modelos); R = {}
    # Dos o tres palabras no le bastan al reconocedor para saber en qué idioma está: se le añade una frase detrás
    tras = '¿Cómo estás, vecina?'; cola = np.r_[np.zeros(int(.15 * SR)), k.di(fonemas(tras), {28: 1})]
    for clip, v, t in F:
        d = V['voces'][v]; mejor = None
        for toma in range(len(TOMAS)):
            x = di(k, d, t, toma); corta = len(t.split()) < 4; o = oye(np.r_[np.zeros(4000), x, cola] if corta else x, SR) if oye else t
            e = error(t + tras if corta else t, o) * (3 if corta else 1)
            if mejor is None or e < mejor[0] - .02: mejor = (e, x, o)
            if mejor[0] < .06: break
        e, x, o = mejor; f = os.path.join(dst, clip + '.mp3'); mp3(x, SR, KBPS, f)
        R[clip] = dict(voz=v, texto=t, oido=o, error=round(e, 3), dur=round(len(x) / SR, 3)); print(f"{clip:18s} {len(x) / SR:5.2f} s  {e:4.2f}  {t}" + ('' if e < .06 else f'   <<< {o}'), flush=True)
    json.dump(R, open(os.path.join(dst, f"voces_{'_'.join(solo).replace('*', '') or 'todas'}.json"), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
