# Saca del diccionario ortográfico RLA-ES (LibreOffice) todas las formas de 3 a 9 letras: plurales, femeninos, verbos conjugados…
# Uso: npm pack dictionary-es && tar xzf dictionary-es-*.tgz && python3 tools/expandir_rla.py package/
# Resultado: tools/data/rla_es.txt, sin tildes y comprimido por prefijos: cada palabra es una cifra
# (cuántas letras comparte con la anterior) seguida del resto. «0casa4s3o» = casa, casas, caso.
import os, re, sys, unicodedata
from collections import defaultdict

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'rla_es.txt')
OK = re.compile('[a-zñ]{3,9}$')


def norm(w):
    w = w.lower().replace('ñ', '\0')
    return ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn').replace('\0', 'ñ')


def front(words):
    out, prev = [], ''
    for w in words:
        k = 0
        while k < min(len(prev), len(w)) and prev[k] == w[k]:
            k += 1
        out.append(str(k) + w[k:])
        prev = w
    return ''.join(out)


suf, pre = defaultdict(lambda: defaultdict(list)), defaultdict(list)
for ln in open(os.path.join(SRC, 'index.aff'), encoding='utf-8'):
    p = ln.split()
    if len(p) < 4 or p[0] not in ('SFX', 'PFX') or (len(p) == 4 and p[2] in 'YN'):
        continue
    strip, add, cond = p[2].replace('0', ''), p[3].split('/')[0].replace('0', ''), p[4] if len(p) > 4 else '.'
    if p[0] == 'SFX':
        suf[p[1]][cond].append((strip, add))
    else:
        pre[p[1]].append((strip, add, re.compile(cond)))
suf = {f: [(re.compile(f'(?:{c})$'), v) for c, v in g.items()] for f, g in suf.items()}

found = set()
for ln in open(os.path.join(SRC, 'index.dic'), encoding='utf-8').read().split('\n')[1:]:
    w, _, flags = (ln.split() or [''])[0].partition('/')
    if not w or w[0].isupper():
        continue  # los nombres propios van por temas (lexico.py y nombres_temas.txt)
    forms = [w]
    for f in flags:
        for rx, rules in suf.get(f, ()):
            if rx.search(w):
                forms += [w[:len(w) - len(s)] + a for s, a in rules if w.endswith(s)]
    simples = tuple(forms)
    for f in flags:
        for s, a, rx in pre.get(f, ()):
            forms += [a + y[len(s):] for y in simples if len(y) < 9 and rx.match(y) and y.startswith(s)]
    found.update(x for x in map(norm, forms) if OK.match(x))
words = sorted(found)
with open(OUT, 'w', encoding='utf-8') as fh:
    fh.write('# Formas del diccionario RLA-ES (https://github.com/sbosio/rla-es), GPL-3.0 / LGPL-3.0 / MPL-1.1. Ver tools/expandir_rla.py\n')
    fh.write(front(words) + '\n')
print(len(words), 'formas')
