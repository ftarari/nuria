# Junta las notas grabadas de los instrumentos del karaoke en un solo archivo: musica/karaoke/banda-1.bin
# Uso: python3 tools/karaoke/banda.py CARPETA   (con acoustic_guitar_nylon-40.mp3, accordion-60.mp3…: instrumento-nota midi)
# Vienen de https://github.com/gleitz/midi-js-soundfonts (FluidR3_GM, de Frank Wen, licencia CC BY 3.0), sin cambios.
# Si cambian, hay que darles otro número: los móviles se quedan con el archivo que ya tienen.
# Formato: [largo de la cabecera][cabecera en JSON][mp3…]; cabecera.n: [instrumento, nota midi, volumen que la iguala con las demás, largo]
import json, os, re, struct, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
QUE = {'guitarra': 'acoustic_guitar_nylon', 'bajo': 'acoustic_bass', 'piano': 'acoustic_grand_piano', 'cuerda': 'string_ensemble_1', 'acordeon': 'accordion', 'clarinete': 'clarinet', 'flauta': 'flute'}
QUIETO = {'cuerda', 'acordeon', 'clarinete', 'flauta'}   # los que sostienen el sonido

def fuerza(ruta, quieto):   # volumen que se oye al principio de la nota, con los graves pesando menos
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-af', 'highpass=f=150', '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4')
    a, z = (0.3, 2.0) if quieto else (0.0, 0.5)
    return float(np.sqrt((x[int(a * 44100):int(z * 44100)] ** 2).mean()))

l = []
for nombre, inst in QUE.items():
    ms = sorted(int(m[1]) for f in os.listdir(sys.argv[1]) if (m := re.fullmatch(inst + r'-(\d+)\.mp3', f)))
    rutas = [os.path.join(sys.argv[1], f'{inst}-{m}.mp3') for m in ms]
    with ThreadPoolExecutor(4) as ex: fs = list(ex.map(lambda r: fuerza(r, nombre in QUIETO), rutas))
    if nombre == 'bajo': fs = [float(np.median(fs))] * len(fs)
    # Una nota suelta más floja o más fuerte que sus vecinas se iguala; la tendencia de grave a agudo se respeta a medias
    for i, m in enumerate(ms):
        v = 0.05 / (fs[i] ** 0.75 * float(np.median(fs)) ** 0.25)
        l.append((nombre, m, round(v, 3), open(rutas[i], 'rb').read()))
    print(nombre, ms, [x[2] for x in l if x[0] == nombre])
h = json.dumps({'n': [[a, b, c, len(d)] for a, b, c, d in l]}, separators=(',', ':')).encode()
with open(os.path.join(RAIZ, 'musica', 'karaoke', 'banda-1.bin'), 'wb') as o:
    o.write(struct.pack('<I', len(h)) + h + b''.join(d for *_, d in l))
print(len(l), 'notas,', os.path.getsize(os.path.join(RAIZ, 'musica', 'karaoke', 'banda-1.bin')), 'bytes')
