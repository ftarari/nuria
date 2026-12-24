"""Cómo hablan los vecinos: de texto a fonemas, con el acento de la zona, y de fonemas a voz.

El acento sigue lo que se oye en las entrevistas del COSER (corpusrural.es) hechas en Berlanga y Alanís, a un lado y otro de
Guadalcanal, entre Badajoz y Sevilla. Solo sirvieron para medir y contar rasgos; no se ha copiado nada de ellas:
  · la s y la z de final de sílaba se aspiran o se pierden, en los dos pueblos
  · en Berlanga distinguen s y z; en Alanís sesean. En la app unos vecinos lo hacen y otros no (voces.json, «seseo»)
  · la jota es suave; -ado suena -ao; «usted» y «verdad» pierden la d; «cantar» y «mejor», la r
  · más marcado en los mayores: «para» suena pa, «nada», na, «todo», to, y -ido, -ío
Lo que se lee en pantalla va siempre con la ortografía normal.
"""
import glob, re, unicodedata
import numpy as np, onnxruntime as ort
from piper_tts.phonemize_espeak import EspeakPhonemizer
_espeak = None
FIN = r'(?=\W|$)'


def fonemas(t):
    global _espeak; _espeak = _espeak or EspeakPhonemizer()
    return unicodedata.normalize('NFC', ' '.join(''.join(f) for f in _espeak.phonemize('es', t)))


def acento(s, seseo=False, mayor=False):
    """s: fonemas de espeak, con ˈ y ˌ delante de la vocal que lleva el acento y espacios entre palabras."""
    s = s.replace('x', 'h')
    s = re.sub(r'ˈaðo(s?)' + FIN, r'ˈao\1', s)
    if mayor:
        s = re.sub(r'ˈiðo(s?)' + FIN, r'ˈio\1', s); s = re.sub('nˈaða' + FIN, 'nˈa', s)
        s = re.sub(r'(?<!\S)p[aˈˌ]*ɾa(?=\s)', 'pa', s); s = re.sub(r'tˈoðo(s?)(?=\s)', r'tˈo\1', s)
    s = re.sub('[ðd]' + FIN, '', s)
    s = re.sub(r'(?<=ˈ[aeio])[ɾr](?=[.,;:!?¡¿]|\s|$)', '', s)  # solo tras vocal con acento: «por» y «el» se quedan como están
    s = re.sub(r'(?<=ˈ[aeiou])l(?=[.,;:!?]|$)', '', s)
    if seseo: s = s.replace('θ', 's')
    return re.sub(r'[sθ](?=\s|[.,;:!?]|$|[ptkbdɡβðɣfmnlɾrʝhtʃɲʎ])', 'h', s)


class Kokoro:
    """Kokoro-82M (hexgrad, Apache 2.0) leído directamente, para poder darle los fonemas. El paquete es el de sherpa-onnx."""
    sr = 24000

    def __init__(self, modelos, hilos=1):
        d = glob.glob(f'{modelos}/*kokoro*/*/')[0]; o = ort.SessionOptions(); o.intra_op_num_threads = hilos
        self.red = ort.InferenceSession(d + 'model.onnx', o); self.voces = np.fromfile(d + 'voices.bin', np.float32).reshape(-1, 510, 1, 256)
        self.n = {(k or ' '): int(i) for k, i in (l.rstrip('\n').rsplit(' ', 1) for l in open(d + 'tokens.txt', encoding='utf-8'))}

    def di(self, s, mezcla, lento=1.0, largo=0):
        """mezcla: {número de voz: parte}. Las españolas son 28 (mujer) y 29 (hombre); un poco de otra cambia el timbre.
        largo: entonación de una frase de tantos fonemas; las de una sola palabra a veces salen mejor con la de una más larga."""
        faltan = [c for c in s if c not in self.n]
        if faltan: print('sin fonema:', faltan)
        ids = [self.n[c] for c in s if c in self.n]; v = sum(p * self.voces[int(k), max(largo, len(ids))] for k, p in mezcla.items()); e = [i.name for i in self.red.get_inputs()]
        return self.red.run(None, {e[0]: np.array([[0, *ids, 0]], np.int64), e[1]: v.astype(np.float32), e[2]: np.array([1 / lento], np.float32)})[0].squeeze().astype(np.float64)
