# Genera los paquetes del «Artículo del día» a partir de los textos de tools/data/articulos/*.md
# Uso: python3 tools/build_articulos.py   (después de build_content.py, porque añade sus líneas a manifest.json)
#
# Cada artículo es un archivo MM-DD-nombre.md. El día sale del nombre: se publica ese día y vuelve cada año.
# Cabecera entre líneas «---»:
#   fecha    primer día en que se puede leer (AAAA-MM-DD, el mismo día y mes que el nombre)
#   tema     guadalcanal, semanasanta, betis, pintura, cine, musica…
#   titulo, entradilla, pie
#   imagen   nombre exacto del archivo en Wikimedia Commons (.jpg, .jpeg o .png)
#   foco     opcional: qué parte de la imagen se ve en la tarjeta (p. ej. «50% 20%»)
#   fuentes  una línea «- título | dirección» por cada una
# Texto: apartados con «## Título», párrafos separados por una línea en blanco y citas con «> ».
# Al final, «## Preguntas»: «? pregunta @n» (n = apartado donde está la respuesta), «* correcta», «- otra» y «= explicación».
import datetime, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_content import OUT, ROOT, commons  # noqa: E402

SRC = os.path.join(ROOT, 'tools', 'data', 'articulos')
PACKS = os.path.join(OUT, 'packs')
MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
PALABRAS_MIN = 900      # nada de un par de párrafos
N_PREGUNTAS, N_OPCIONES = 5, 4


def leer(path):
    name = os.path.basename(path)[:-3]
    err = lambda msg: sys.exit(f'{name}.md: {msg}')
    if not re.fullmatch(r'\d\d-\d\d-[a-z0-9-]+', name):
        err('el nombre tiene que ser MM-DD-algo.md')
    raw = open(path, encoding='utf-8').read()
    m = re.match(r'---\n(.*?)\n---\n(.*)', raw, re.S)
    if not m:
        err('falta la cabecera')
    meta, fuentes = {}, []
    for line in m.group(1).split('\n'):
        if line.startswith('- '):
            t, _, url = line[2:].rpartition(' | ')
            if not t or not re.match(r'https?://\S+$', url):
                err('fuente mal escrita: ' + line)
            fuentes.append([t.strip(), url.strip()])
        elif line.strip() != 'fuentes:':
            k, _, v = line.partition(': ')
            meta[k.strip()] = v.strip()
    for k in ('fecha', 'tema', 'titulo', 'entradilla', 'imagen', 'pie'):
        if not meta.get(k):
            err('falta ' + k)
    if not fuentes:
        err('faltan las fuentes')
    if meta['fecha'][5:] != name[:5]:
        err('la fecha no coincide con el nombre del archivo')
    if not re.search(r'\.(jpe?g|png)$', meta['imagen'], re.I):
        err('formato de imagen no admitido')

    cuerpo, _, quiz = m.group(2).partition('\n## Preguntas\n')
    secs = []
    for block in re.split(r'\n\s*\n|\n(?=## )|(?<=\n)(?=## )', '\n' + cuerpo):
        block = block.strip()
        if not block:
            continue
        head = re.match(r'## (.+?)(?:\n(.*))?$', block, re.S)
        if head:
            secs.append({'t': head.group(1).strip(), 'p': []})
            block = (head.group(2) or '').strip()
            if not block:
                continue
        if not secs:
            err('hay texto antes del primer apartado')
        if block.startswith('> '):
            secs[-1]['p'].append({'q': re.sub(r'\n> ?', ' ', block[2:]).strip()})
        else:
            secs[-1]['p'].append(re.sub(r'\s*\n\s*', ' ', block))
    palabras = sum(len((p['q'] if isinstance(p, dict) else p).split()) for s in secs for p in s['p'])
    if palabras < PALABRAS_MIN:
        err(f'es demasiado corto ({palabras} palabras)')
    if len(secs) < 4 or any(not s['p'] for s in secs):
        err('necesita al menos 4 apartados con texto')

    qs = []
    for line in filter(None, map(str.strip, quiz.split('\n'))):
        tag, txt = line[0], line[2:].strip()
        if tag == '?':
            q = re.match(r'(.+?) @(\d+)$', txt)
            if not q or not 1 <= int(q.group(2)) <= len(secs):
                err('pregunta sin apartado válido: ' + txt)
            qs.append({'q': q.group(1), 'o': [], 's': int(q.group(2)) - 1})
        elif tag == '*':
            qs[-1]['o'].insert(0, txt)   # la correcta va la primera; la app las baraja
            qs[-1]['ok'] = True
        elif tag == '-':
            qs[-1]['o'].append(txt)
        elif tag == '=':
            qs[-1]['e'] = txt
        else:
            err('línea de preguntas no reconocida: ' + line)
    if len(qs) != N_PREGUNTAS:
        err(f'tiene {len(qs)} preguntas y deben ser {N_PREGUNTAS}')
    for q in qs:
        if not q.pop('ok', False) or not q.get('e') or len(q['o']) != N_OPCIONES or len(set(q['o'])) != N_OPCIONES:
            err('pregunta incompleta: ' + q['q'])

    img, orig = commons(meta['imagen'])
    ficha = {'id': name, 'd': name[:5], 'f': meta['fecha'], 'theme': meta['tema'], 'title': meta['titulo'], 'lead': meta['entradilla'],
             'img': img, 'orig': orig, 'file': meta['imagen'], 'caption': meta['pie']}
    if meta.get('foco'):
        ficha['foco'] = meta['foco']
    return ficha, {'id': name, 's': secs, 'q': qs, 'src': fuentes}, palabras


def guardar(pack):
    """Escribe el paquete. La versión sube sola cuando cambia algo, y así los móviles saben que hay novedades."""
    path = os.path.join(PACKS, pack['id'] + '.json')
    old = json.load(open(path, encoding='utf-8')) if os.path.exists(path) else {'version': 0}
    same = {**old, 'version': 0} == {**pack, 'version': 0}
    pack['version'] = old['version'] if same and old['version'] else old['version'] + 1
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(pack, fh, ensure_ascii=False, separators=(',', ':'))
    return pack


def fecha(old, packs):
    """Fecha del contenido, la que se ve en «Acerca de NurIA»: hoy, si algún paquete ha cambiado; si no, la que tenía."""
    v = lambda l: {p['id']: p['version'] for p in l}
    return old['version'] if v(old['packs']) == v(packs) else datetime.date.today().strftime('%Y.%m.%d')


def main():
    arts = [leer(p) for p in sorted(glob.glob(os.path.join(SRC, '*.md')))]
    dias = [a[0]['d'] for a in arts]
    rep = {d for d in dias if dias.count(d) > 1}
    if rep:
        sys.exit('Hay dos artículos para el mismo día: ' + ', '.join(sorted(rep)))
    # Un índice ligero, que se carga al abrir la app, y los textos por meses, que se piden al leerlos
    packs = [guardar({'id': 'articulos', 'title': 'Artículo del día', 'arts': [a[0] for a in sorted(arts, key=lambda a: a[0]['f'])]})]
    for mm in sorted({d[:2] for d in dias}):
        packs.append(guardar({'id': 'articulos-' + mm, 'title': 'Artículos de ' + MESES[int(mm) - 1], 'texts': {a[1]['id']: a[1] for a in arts if a[0]['d'][:2] == mm}}))
    mpath = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mpath, encoding='utf-8'))
    old = {**man}
    man['packs'] = [p for p in man['packs'] if not p['id'].startswith('articulos')]
    for p in packs:
        e = {'id': p['id'], 'version': p['version'], 'file': p['id'] + '.json', 'title': p['title']}
        if p['id'] != 'articulos':
            e['lazy'] = True
        man['packs'].append(e)
    man['version'] = fecha(old, man['packs'])
    with open(mpath, 'w', encoding='utf-8') as fh:
        json.dump(man, fh, ensure_ascii=False, indent=1)
    por_tema = {}
    for a in arts:
        por_tema[a[0]['theme']] = por_tema.get(a[0]['theme'], 0) + 1
    pal = [a[2] for a in arts]
    fechas = sorted(a[0]['f'] for a in arts)
    print(f"{len(arts)} artículos, del {fechas[0]} al {fechas[-1]}. Palabras: {min(pal)}-{max(pal)}, media {sum(pal) // len(pal)}.")
    print('Por tema:', ', '.join(f'{k} {v}' for k, v in sorted(por_tema.items())), '· Faltan', 366 - len(set(dias)), 'días del año.')


if __name__ == '__main__':
    main()
