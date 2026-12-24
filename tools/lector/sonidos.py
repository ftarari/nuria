# Junta las notas grabadas de un instrumento en un solo archivo: musica/solfeo/<nombre>-1.bin
# Uso: python3 tools/lector/sonidos.py CARPETA   (con choir_aahs-E2.mp3, acoustic_grand_piano-E2.mp3…)
# Vienen de https://github.com/gleitz/midi-js-soundfonts (FluidR3_GM, de Frank Wen, licencia CC BY 3.0), sin cambios.
# Si se cambian, hay que darles otro número: los móviles se quedan con el archivo que ya tienen.
import os, re, struct, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TONO = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
for nombre, inst in (('coro', 'choir_aahs'), ('piano', 'acoustic_grand_piano')):
    l = []
    for f in os.listdir(sys.argv[1]):
        m = re.fullmatch(inst + r'-([A-G])(b?)(\d)\.mp3', f)
        if m:
            l.append((12 * (int(m[3]) + 1) + TONO[m[1]] - (m[2] == 'b'), open(os.path.join(sys.argv[1], f), 'rb').read()))
    l.sort()
    with open(os.path.join(RAIZ, 'musica', 'solfeo', nombre + '-1.bin'), 'wb') as o:
        o.write(struct.pack('<I', len(l)) + b''.join(struct.pack('<II', m, len(b)) for m, b in l) + b''.join(b for _, b in l))
    print(nombre, len(l), [m for m, _ in l])
