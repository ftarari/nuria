#!/usr/bin/env python3
"""Junta los sonidos en los dos paquetes que descarga la app y escribe su índice y los créditos.

Uso: paquetes.py CORTES VOCES   (las carpetas de salida de cortes.py y voces.py)
Escribe ambiente/pueblo.bin, ambiente/voces.bin, js/ambiente-lista.js y tools/ambiente/CREDITOS.md.
Cada paquete son los mp3 uno detrás de otro, tras una cabecera; el índice dice dónde empieza cada uno.
Después hay que ejecutar tools/sellar.py.
"""
import json, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); sys.path.insert(0, AQUI)
from cortes import MARGEN
from voces import frases


# Cómo se llama cada sonido en los créditos de la app
SUYO = {'rio': 'río', 'fuente': 'fuente', 'amanecer': 'pájaros al amanecer', 'dia': 'pájaros y vida del pueblo', 'grillos': 'grillos', 'grillo': 'grillo', 'viento': 'viento en los álamos', 'gente': 'gente en la plaza',
        'ninos': 'niños', 'rebano': 'rebaño', 'ruisenor': 'ruiseñor', 'tortola': 'tórtola', 'ciguena': 'cigüeñas', 'carabo': 'cárabo', 'gallinas': 'gallinero', 'gorriones': 'gorriones'}


# Sin ella el paquete empieza como un mp3, y hay almacenes de archivos que añaden etiquetas a los mp3: se descolocaría todo
CABECERA = b'NurIA, sonidos.\n'


def dura(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, check=True).stdout)


def junta(lista, salida):
    """lista: [(nombre, archivo)] -> {nombre: [desde, bytes]}"""
    R, n = {}, len(CABECERA)
    with open(salida, 'wb') as s:
        s.write(CABECERA)
        for k, f in lista: b = open(f, 'rb').read(); s.write(b); R[k] = [n, len(b)]; n += len(b)
    return R


def autores(F):
    A = {}
    for k, v in F.items():
        l = A.setdefault((v['autor'], v['lic']), {}); n = SUYO.get(k, k.rstrip('0123456789'))
        if n not in l.setdefault(v['url'], []): l[v['url']].append(n)
    return [[a, lic, [[' y '.join(n), u] for u, n in l.items()]] for (a, lic), l in A.items()]


if __name__ == '__main__':
    cor, voc = sys.argv[1:3]; os.makedirs(f'{RAIZ}/ambiente', exist_ok=True)
    F = json.load(open(f'{AQUI}/fuentes.json', encoding='utf-8'))['sonidos']; C = json.load(open(f'{cor}/cortes.json')); V = json.load(open(f'{AQUI}/voces.json', encoding='utf-8'))
    P = junta([(k, f'{cor}/{k}.mp3') for k in F], f'{RAIZ}/ambiente/pueblo.bin')
    for k in P: P[k] += [round(C[k]['dur'], 3)] + ([1] if C[k]['tipo'] == 'fondo' else [])
    L = frases(V); D = junta([(k, f'{voc}/{k}.mp3') for k, _, _ in L], f'{RAIZ}/ambiente/voces.bin')
    for k in D: D[k] += [round(dura(f'{voc}/{k}.mp3'), 2)]
    ch = [{**{k: c[k] for k in ('id', 'si', 'hora', 'mes', 'desde', 'hasta') if k in c}, 'n': len(c['dice']), 'd': c['voces']} for c in V['charlas']]
    fila = lambda d: '{\n' + ''.join(f"  {k}: {json.dumps(v, separators=(', ', ': '))},\n" for k, v in d.items()) + '}'
    js = lambda o: json.dumps(o, ensure_ascii=False).replace('"', "'")
    with open(f'{RAIZ}/js/ambiente-lista.js', 'w', encoding='utf-8', newline='\n') as s:
        s.write('// Índice de los sonidos del pueblo. Lo escribe tools/ambiente/paquetes.py: no se toca a mano.\n'
                '// nombre: [dónde empieza en el paquete, cuántos bytes ocupa, segundos, 1 si se repite sin fin]\n'
                f'export const MARGEN = {MARGEN}; // segundos de sobra a cada lado de los que se repiten\n'
                f'export const PUEBLO = {fila(P)};\n'
                '// s_: saludos (voz y clave) · p_: lo que dicen los personajes creados en la app · c_: charlas entre vecinos (cuál, qué pareja y qué frase)\n'
                f'export const VOCES = {fila(D)};\n'
                '// si: edificios (basta uno) · hora: m mañana, t tarde, n noche · mes, desde, hasta: cuándo · n: cuántas frases, por turnos · d: qué parejas de voces la tienen grabada\n'
                'export const CHARLAS = [\n' + ''.join(f'  {js(c)},\n' for c in ch) + '];\n'
                '// De quién son: autor, licencia y [sonido, página original]. La lista completa, en tools/ambiente/CREDITOS.md\n'
                'export const AUTORES = [\n' + ''.join(f'  {js(a)},\n' for a in autores(F)) + '];\n')
    A = {}
    for k, v in F.items(): A.setdefault((v['autor'], v['titulo'], v['lic'], v['url'], v['via']), []).append(k)
    with open(f'{AQUI}/CREDITOS.md', 'w', encoding='utf-8', newline='\n') as s:
        s.write('# Sonidos del pueblo: de quién son y con qué licencia\n\n'
                'Todos están recortados, filtrados y nivelados a partir del original (`cortes.py`). Los que son CC BY-SA se vuelven a publicar con esa misma licencia.\n\n'
                '| Sonido en la app | Grabación | Autor | Licencia |\n|---|---|---|---|\n')
        for (a, t, l, u, via), ks in A.items(): s.write(f"| {', '.join(ks)} | [{t.strip().replace('|', '/')}]({u}) ({via}) | {a} | {l} |\n")
        s.write('\n## Voces de los vecinos\n\nSon sintéticas: no hay grabada ninguna persona. Se hacen con [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M), de hexgrad (Apache 2.0), mezclando varias de sus voces.\n\n'
                'El acento sigue los rasgos que se oyen en las entrevistas de Berlanga y Alanís del [COSER](https://corpusrural.es), Corpus Oral y Sonoro del Español Rural, dirigido por Inés Fernández-Ordóñez. Solo han servido de referencia: no hay nada de ellas en la app.\n\nLo que dicen está escrito para la app (`voces.json`).\n')
    for b in ('pueblo', 'voces'): print(b, round(os.path.getsize(f'{RAIZ}/ambiente/{b}.bin') / 1024), 'KB')
