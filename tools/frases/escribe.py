# 3. Pone sel.json en js/solfeo/frases.js, en lugar de la lista que haya; el resto del archivo no lo toca
import json, os, re
JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../js/solfeo/frases.js')
def q(s): return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
filas = []
for n, bwv, t, arm, modo, pulsos, pos, S, A, T, B in json.load(open('sel.json')):
    bwv = re.sub(r'-(a|s|lpz|\d)$', '', bwv)
    filas.append(f'  [{n}, {q(bwv)}, {q(t)}, {arm}, {q(modo)}, {pulsos}, {q(S)}, {q(A)}, {q(T)}, {q(B)}],')
s = open(JS).read(); a = s.index('const F = [\n') + len('const F = [\n'); z = s.index('\n];', a)
open(JS, 'w').write(s[:a] + '\n'.join(filas) + s[z:])
print(len(filas), 'frases')
