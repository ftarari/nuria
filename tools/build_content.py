# Genera los paquetes de contenido de NurIA (content/packs/*.json y content/manifest.json)
# a partir de los datos revisados en tools/data y de las consultas a Wikidata guardadas en tools/data/wikidata/.
# Uso: python3 tools/build_content.py
import hashlib, json, os, re, sys, unicodedata, urllib.parse
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'data'))
import lenguaje as L  # noqa: E402
import temas as T  # noqa: E402
import betis as B  # noqa: E402
import cine_fotos as CF  # noqa: E402
import vocabulario as V  # noqa: E402
import lecturas as LT  # noqa: E402
import musica as MU  # noqa: E402
import lexico as X  # noqa: E402
import relacionadas as Y  # noqa: E402

DATA = os.path.join(ROOT, 'tools', 'data')
WD = os.path.join(DATA, 'wikidata')
OUT = os.path.join(ROOT, 'content')
APP = '3.0'  # versión de la app desde la que se entiende este contenido. Las anteriores no lo descargan: subirla si cambia el formato


def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').strip()


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', norm(s)).strip('-')[:48]


def commons(fname, width=960):
    """URLs de la miniatura y del original de un archivo de Wikimedia Commons."""
    name = fname.replace(' ', '_')
    h = hashlib.md5(name.encode('utf-8')).hexdigest()
    q = urllib.parse.quote(name, safe="()_-.,!~*'")
    ext = name.rsplit('.', 1)[-1].lower()
    base = f'https://upload.wikimedia.org/wikipedia/commons'
    orig = f'{base}/{h[0]}/{h[:2]}/{q}'
    tname = q if len(name.encode('utf-8')) <= 160 else 'thumbnail.' + ext
    if ext in ('tif', 'tiff'):
        tname += '.jpg'
    thumb = f'{base}/thumb/{h[0]}/{h[:2]}/{q}/{width}px-{tname}'
    return thumb, orig


def from_filepath(url):
    return urllib.parse.unquote(url.split('Special:FilePath/')[-1])


def item(id, kind, label, file=None, attrs=None, caption=None, group=None, **extra):
    it = {'id': id, 'kind': kind, 'label': label}
    if file:
        if not re.search(r'\.(jpe?g|png)$', file, re.I):
            raise ValueError('Formato de imagen no admitido: ' + file)
        it['img'], it['orig'] = commons(file)
        it['file'] = file
    if attrs:
        it['attrs'] = {k: v for k, v in attrs.items() if v is not None}
    if caption:
        it['caption'] = caption
    if group:
        it['group'] = group
    it.update(extra)
    return it


def roman(n):
    vals = [(10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
    out = ''
    for v, r in vals:
        while n >= v:
            out += r
            n -= v
    return out


def siglo(year):
    return 'siglo ' + roman((year - 1) // 100 + 1)


def decada(year):
    return f'años {year // 10 * 10 % 100:02d}' if year < 2000 else f'años {year // 10 * 10}'


def load(name):
    with open(os.path.join(WD, name), encoding='utf-8') as fh:
        return json.load(fh)


# ======================================================================
# LENGUAJE
# ======================================================================
def pack_lenguaje():
    return {
        'id': 'lenguaje', 'version': 2, 'title': 'Banco de lenguaje',
        'categories': [{'id': c[0], 'name': c[1], 'group': c[2], 't': c[3], 'hint': c[4], 'words': c[5]} for c in L.CATEGORIES],
        'synonyms': [{'w': w, 's': s, 't': t} for w, s, t in L.SYNONYMS],
        'antonyms': [{'w': w, 'a': a, 't': t} for w, a, t in L.ANTONYMS],
        'refranes': list(dict.fromkeys(L.REFRANES)),
        'analogies': [{'a': a, 'b': b, 'c': c, 'd': d, 'wrong': wr, 't': t, 'why': why} for a, b, c, d, wr, t, why in L.ANALOGIES],
    }


# ======================================================================
# PINTURA
# ======================================================================
ENG = re.compile(r"\b(the|of|and|with|portrait|saint|holy family|lady|view|in)\b", re.I)
FIX_TITLES = {'Mujeres en la ventan': 'Mujeres en la ventana', 'Dormíción de la Virgen': 'Dormición de la Virgen', 'Madona Benois': 'Madonna Benois'}


def pack_pintura():
    rows = load('paintings.json')
    byw = {}
    for r in rows:
        w = r['w'].split('/')[-1]
        e = byw.setdefault(w, dict(r, colls=set()))
        if r.get('collLabel'):
            e['colls'].add(r['collLabel'])
    byc = defaultdict(list)
    for w, r in byw.items():
        byc[r['creator'].split('/')[-1]].append((w, r))
    items, seen = [], set()
    for q, (short, full, escuela, born, died, estilo) in T.PINTORES.items():
        quota = T.CUOTAS.get(q, 0)
        cand = sorted(byc.get(q, []), key=lambda x: -int(x[1]['n']))
        got = 0
        for w, r in cand:
            if got >= quota:
                break
            lab = re.sub(r'\s*\([^)]*\)\s*$', '', r['wLabel']).strip()
            lab = FIX_TITLES.get(lab, lab)
            if re.match(r'^Q\d+$', lab) or any(k in lab for k in T.EXCLUIR) or ENG.search(lab):
                continue
            if not r.get('inception'):
                continue
            year = int(r['inception'][:4])
            if year < born + 12 or year > died:
                continue
            if norm(lab) in seen:
                continue
            file = from_filepath(r['img'])
            if not re.search(r'\.(jpe?g|png)$', file, re.I):
                continue
            mus = sorted({T.MUSEOS[c] for c in r['colls'] if c in T.MUSEOS})
            museo = mus[0] if len(mus) == 1 else None
            seen.add(norm(lab))
            cap = f'{short}, {year}' + (f' · {museo}' if museo else '')
            items.append(item('pin-' + w, 'cuadro', lab, file, {
                'autor': short, 'escuela': escuela, 'año': year, 'siglo': siglo(year), 'museo': museo, 'estilo': estilo,
            }, cap, short))
            got += 1
    # Pintores (sin imagen) para ordenar por fechas y relacionar con su época
    for q, (short, full, escuela, born, died, estilo) in T.PINTORES.items():
        if any(i['attrs'].get('autor') == short for i in items if i['kind'] == 'cuadro'):
            items.append(item('pnt-' + slug(short), 'pintor', full, None, {
                'nacimiento': born, 'muerte': died, 'escuela': escuela, 'estilo': estilo, 'vida': f'{born}–{died}',
            }, f'Escuela {escuela}, {born}–{died}'))
    return {
        'id': 'pintura', 'version': 2, 'theme': 'pintura', 'title': 'Pintura española e italiana', 'items': items,
        **extras('pintura'),
    }


# ======================================================================
# CINE
# ======================================================================
# Sin cartel: el de «Metrópolis» es de Boris Bilinsky, que murió en 1948, y en España puede tener derechos hasta finales de 2028
NO_POSTER = {'Fellini, ocho y medio', 'Los cuatrocientos golpes', 'Metrópolis'}


def fotos_cine():
    """Fotogramas y fotos de actores (tools/data/cine_fotos.py). Van con la app, en content/img/cine/. El id dice dónde salen: js/laminas.js deja fuera del puzle
    y de colorear los grises (cin-fg-) y las fotos (cin-a-)."""
    def una(tipo, id, kind, label, caption, group, autor, web):
        return item(f'cin-{tipo}-{id}', kind, label, None, None, caption, group, img=f'content/img/cine/{id}.webp', web=web,
                    credit={k: v for k, v in (('author', autor), ('license', 'Dominio público')) if v})
    for tipo, fotos in (('fc', CF.COLOR), ('fg', CF.GRIS)):
        for id, peli, _, _, label, quien in fotos:
            titulo, y, director, elemento, _ = CF.PELIS[peli]
            group = 'Fotogramas en blanco y negro' if tipo == 'fg' else 'Fotogramas en color, hasta 1939' if y < 1940 else 'Fotogramas en color, desde 1940'
            yield una(tipo, id, 'fotograma', label, f'{quien + " en " if quien else ""}«{titulo}», {y}', group, director, 'https://archive.org/details/' + elemento)
    for id, ficha, _, label, caption, autor, _ in CF.RETRATOS:
        yield una('a', id, 'retrato', label, caption, 'Fotos de artistas', autor, f'https://www.loc.gov/item/{ficha}/')


def pack_cine():
    films = load('films_full.json')
    items = []
    for f in films:
        leads, dirov = T.CINE_REPARTO.get(f['es'], ([], None))
        director = dirov or (f['directors'][0] if f['directors'] else None)
        if director:
            director = director.replace('W.S. Van Dyke', 'W. S. Van Dyke')
        reparto = (', '.join(leads[:-1]) + ' y ' + leads[-1]) if len(leads) > 1 else (leads[0] if leads else None)
        file = None if f['es'] in NO_POSTER else f.get('poster')
        if file and not re.search(r'\.(jpe?g|png)$', file, re.I):
            file = None
        y = f['year']
        items.append(item('cin-' + f['q'], 'pelicula', f['es'], file, {
            'director': director, 'año': y, 'década': decada(y), 'reparto': reparto, 'protagonista': leads[0] if leads else None,
            'origen': None,
        }, f'{director}, {y}' if director else str(y), decada(y)))
    for title, y, director, leads in T.CINE_ES:
        reparto = (', '.join(leads[:-1]) + ' y ' + leads[-1]) if len(leads) > 1 else leads[0]
        items.append(item('cin-es-' + slug(title), 'pelicula', title, None, {
            'director': director, 'año': y, 'década': decada(y), 'reparto': reparto, 'protagonista': leads[0], 'origen': 'española',
        }, f'{director}, {y}', decada(y)))
    items += fotos_cine()
    return {
        'id': 'cine', 'version': 3, 'theme': 'cine', 'title': 'Cine clásico', 'items': items,
        **extras('cine'),
    }


# ======================================================================
# SEMANA SANTA
# ======================================================================
TEMPLOS = {  # templo: archivo (fotos de Wikidata)
    'Basílica del Gran Poder': 'Fachada de la basílica.JPG',
    'Basílica de la Macarena': 'Entrada de la Macarena.JPG',
    'Capilla de los Marineros': 'Capilladelosmarinerossevilla.JPG',
    'Iglesia de San Antonio Abad': 'Iglesia de San Antonio Abad, Sevilla.jpg',
    'Iglesia de la Magdalena': 'Iglesia Magdalena Sevilla 006.jpg',
    'Basílica del Cristo de la Expiración': 'Sevilla - Triana, Basílica del Santísimo Cristo de la Expiración 03.jpg',
    'Iglesia del Salvador': 'Iglesia del Salvador 006.jpg',
    'Santuario de los Gitanos': '700px-Sevilla santuario hdad gitanos.jpg',
    'Iglesia de Santa Cruz': 'Iglesia de Santa Cruz de Sevilla.jpg',
    'Iglesia de San Bernardo': 'Sevilla - Iglesia de San Bernardo, exterior 01.jpg',
    'Iglesia de Santa Marina': 'Iglesia de Santa Marina. Portada.jpg',
    'Iglesia de San Lorenzo': 'Plaza de san lorenzo 2017An004.jpg',
    'Iglesia de San Gonzalo': 'Iglesia de San Gonzalo.jpg',
    'Iglesia de la O': 'Sevilla2005Julio 039.jpg',
    'Capilla de Montserrat': 'Montserrat2016001.jpg',
    'Iglesia de San Buenaventura': 'San buenaventura2008001.jpg',
    'Iglesia de San Roque': 'Iglesia de San Roque, Sevilla 001.jpg',
    'Iglesia de San Juan de la Palma': 'San Juan de la Palma 001.jpg',
    'Iglesia de San Esteban': 'San Esteban 001.jpg',
    'Iglesia de San Benito': 'Iglesia de San Benito (Sevilla) 01.jpg',
    'Capilla de Montesión': 'Capilla de Monte-Sion.jpg',
    'Iglesia de San Vicente': 'Iglesia de san vicente.jpg',
    'Iglesia de San Julián': 'San Julián 001.jpg',
    'Iglesia de Santa Genoveva': 'Iglesia de Nuestra Señora de las Mercedes y Santa Genoveva.jpg',
}
# Imágenes y escenas: (archivo, título, hermandad o None, tipo)
IMAGENES_SS = [
    ('María Santísima de la Esperanza Macarena en su paso de palio.jpg', 'Esperanza Macarena', 'La Macarena'),
    ('Macarena Sevilla-palio.jpg', 'Palio de la Macarena', 'La Macarena'),
    ('Palio de la Macarena en la Magna de Sevilla 2024 1.jpg', 'Palio de la Macarena', 'La Macarena'),
    ('Esperanza de Triana 001.jpg', 'Esperanza de Triana', 'La Esperanza de Triana'),
    ('Palio de la Esperanza de Triana.jpg', 'Palio de la Esperanza de Triana', 'La Esperanza de Triana'),
    ('Esperanza de triana puente de triana 2019An002.jpg', 'La Esperanza de Triana en el puente', 'La Esperanza de Triana'),
    ('Jesús de las Tres Caídas (Triana).jpg', 'Jesús de las Tres Caídas', 'La Esperanza de Triana'),
    ('Rostro del Santisímo Cristo de la Expiración (El Cachorro).jpg', 'Cristo de la Expiración (el Cachorro)', 'El Cachorro'),
    ('Cristo de la Expiración (El Cachorro), Sevilla, España, 2017 08.jpg', 'Cristo de la Expiración (el Cachorro)', 'El Cachorro'),
    ('Jesus del gran poder.jpg', 'Jesús del Gran Poder', 'El Gran Poder'),
    ('Jesus del gran poder 2019An002.jpg', 'Jesús del Gran Poder', 'El Gran Poder'),
    ('Sevilla - Hermandad del Gran Poder 1.jpg', 'Cortejo del Gran Poder', 'El Gran Poder'),
    ('"Un paso, a Séville- Jesus Nazareno del Silencio (procession de la Semaine Sainte)" (19316298563).jpg', 'Jesús Nazareno del Silencio', 'El Silencio'),
    ('Palio de la Virgen de la O frente a la Capilla del Carmen, Puente de Triana, Sevilla.JPG', 'Palio de la Virgen de la O', 'La O'),
    ('SemanaSantaSevillaAmargura1.jpeg', 'Paso de la Amargura', 'La Amargura'),
    ('SemanaSantaSevillaElCerro1.jpg', 'Paso de El Cerro', 'El Cerro'),
    ('SevillaNazarenoHSanRoque02.JPG', 'Nazareno de San Roque', 'San Roque'),
    ('Nazarenos Hermandad Santo Entierro Sevilla.jpg', 'Nazarenos del Santo Entierro', 'El Santo Entierro'),
    ('Sevilla. Los nazarenos, por Joaquín Sorolla.jpg', 'Los nazarenos, de Sorolla', None),
]
TRIANA_DIAS = {d: i for i, d in enumerate(T.DIAS_SS)}
CUANDO = {'Madrugá': 'en la Madrugá'}


def pack_semanasanta():
    items = []
    dia_de = {h: d for d, hs in T.HERMANDADES.items() for h in hs}
    for d, hs in T.HERMANDADES.items():
        for h in hs:
            items.append(item('ss-h-' + slug(h), 'hermandad', h, None, {
                'dia': d, 'n_dia': TRIANA_DIAS[d], 'cuando': CUANDO.get(d, 'el ' + d), 'sede': T.SEDES.get(h),
                'barrio': 'Triana' if h in T.BARRIO_TRIANA else None,
            }, f'{d}' + (f' · {T.SEDES[h]}' if h in T.SEDES else ''), d))
    sede_de = defaultdict(list)
    for h, s in T.SEDES.items():
        sede_de[s].append(h)
    for t, file in TEMPLOS.items():
        hs = sede_de.get(t, [])
        items.append(item('ss-t-' + slug(t), 'templo', t, file, {
            'hermandades': (', '.join(hs[:-1]) + ' y ' + hs[-1]) if len(hs) > 1 else (hs[0] if hs else None),
        }, ('Sede de ' + ((', '.join(hs[:-1]) + ' y ' + hs[-1]) if len(hs) > 1 else hs[0])) if hs else 'Sevilla', 'templo', puzzle=True))
    autores = {i[1]: i[2] for i in T.IMAGINERIA}
    autores['Cristo de la Expiración (el Cachorro)'] = 'Francisco Antonio Ruiz Gijón'
    for k, (file, title, h) in enumerate(IMAGENES_SS):
        d = dia_de.get(h) if h else None
        cap = (f'Hermandad de {h}' if not h.startswith(('La ', 'El ', 'Los ', 'Las ')) else f'Hermandad de {h[0].lower() + h[1:]}') if h else 'Joaquín Sorolla'
        if d:
            cap += ' · ' + d
        items.append(item(f'ss-i-{k:02d}-' + slug(title), 'imagen', title, file, {
            'hermandad': h, 'dia': d, 'autor': autores.get(title),
        }, cap, h or 'escena'))
    for w, defin in T.VOCABULARIO:
        items.append(item('ss-v-' + slug(w), 'termino', w, None, {'def': defin}))
    return {
        'id': 'semanasanta', 'version': 2, 'theme': 'semanasanta', 'title': 'Semana Santa de Sevilla', 'items': items,
        **extras('semanasanta'),
    }


# ======================================================================
# REAL BETIS
# ======================================================================
ESTADIO = [
    ('Estadio Benito Villamarín 2018001.jpg', 'Estadio Benito Villamarín'),
    ('Estadio Benito Villamarin 2016002.jpg', 'Estadio Benito Villamarín'),
    ('Estadio Benito Villamarín 2018004.jpg', 'Estadio Benito Villamarín'),
    ('Estadio Benito Villamarín 9.jpg', 'Estadio Benito Villamarín'),
    ('Panorámica, Estadio Benito Villamarín.jpg', 'Panorámica del Villamarín'),
    ('Betis villareal 2018.jpg', 'Partido en el Villamarín'),
    ('Benito villamarin 4 de junio de 2023.jpg', 'Estadio Benito Villamarín'),
    ('Estadio betis.jpg', 'Estadio Benito Villamarín'),
]


def betis_foto(foto):
    """Archivo y lo que acompaña a una foto de tools/data/betis.py: autoría, foco del recorte y si vale para el puzle."""
    if not foto:
        return None, {}
    file, autor, licencia, foco, *resto = foto
    extra = {'credit': {'author': autor, 'license': licencia}}
    if foco:
        extra['foco'] = foco
    if B.PUZLE in resto:
        extra['vistosa'] = True
    return file, extra


def pack_betis():
    items = []
    for k, (txt, y) in enumerate(T.BETIS_EVENTOS):
        items.append(item(f'bet-e-{k:02d}', 'evento', txt, None, {'año': y}, str(y)))
    for name, pos, epoca, foto in B.JUGADORES:
        file, extra = betis_foto(foto)
        items.append(item('bet-j-' + slug(name), 'jugador', name, file, {'posicion': pos, 'epoca': epoca}, f'{pos[0].upper() + pos[1:]}, {epoca}', pos, **extra))
    for name, epoca, foto in B.ENTRENADORES:
        file, extra = betis_foto(foto)
        items.append(item('bet-t-' + slug(name), 'entrenador', name, file, {'epoca': epoca}, f'Entrenador, {epoca}', 'entrenador', **extra))
    for name, caption, foto in B.MOMENTOS:
        file, extra = betis_foto(foto)
        items.append(item('bet-m-' + slug(name), 'momento', name, file, None, caption, 'momento', **extra))
    for k, (file, lab) in enumerate(ESTADIO):
        items.append(item(f'bet-l-{k:02d}', 'lugar', lab, file, {'tipo': 'estadio'}, 'Heliópolis, Sevilla', 'estadio'))
    ids = [x['id'] for x in items]
    if len(set(ids)) != len(ids):
        raise ValueError('Fichas repetidas en el Betis')
    return {
        'id': 'betis', 'version': 3, 'theme': 'betis', 'title': 'Real Betis', 'items': items,
        **extras('betis'),
    }


# ======================================================================
# GUADALCANAL
# ======================================================================
# (archivo, título de la foto, monumento, tipo, siglo o None)
FOTOS_GUAD = [
    ('Portada de la Iglesia de la Asunción (Guadalcanal, Sevilla).jpg', 'Portada de la Iglesia de la Asunción', 'Iglesia de la Asunción', 'iglesia', 'siglo XIV'),
    ('Exterior de la Iglesia de Santa María de la Asunción, Guadalcanal.jpg', 'Iglesia de la Asunción', 'Iglesia de la Asunción', 'iglesia', 'siglo XIV'),
    ('Capilla mayor de la Iglesia de Santa María de la Asunción (Guadalcanal, Sevilla).jpg', 'Capilla mayor de la Asunción', 'Iglesia de la Asunción', 'iglesia', 'siglo XIV'),
    ('Iglesia de Santa Ana, Guadalcanal.jpg', 'Iglesia de Santa Ana', 'Iglesia de Santa Ana', 'iglesia', 'siglo XV'),
    ('Portada de la Iglesia de Santa Ana (Guadalcanal, Sevilla).jpg', 'Portada de Santa Ana', 'Iglesia de Santa Ana', 'iglesia', 'siglo XV'),
    ('Interior de la Iglesia de Santa Ana, Guadalcanal.jpg', 'Interior de Santa Ana', 'Iglesia de Santa Ana', 'iglesia', 'siglo XV'),
    ('Artesonado de la Iglesia de Santa Ana, Guadalcanal.jpg', 'Artesonado de Santa Ana', 'Iglesia de Santa Ana', 'iglesia', 'siglo XV'),
    ('Fachada meridional de la Iglesia de Santa Ana, Guadalcanal.jpg', 'Fachada sur de Santa Ana', 'Iglesia de Santa Ana', 'iglesia', 'siglo XV'),
    ('Iglesia de la Concepción, Guadalcanal (Sevilla).jpg', 'Iglesia de la Concepción', 'Iglesia de la Concepción', 'iglesia', 'siglo XVIII'),
    ('Portada de la Iglesia de la Concepción (Guadalcanal, Sevilla).jpg', 'Portada de la Concepción', 'Iglesia de la Concepción', 'iglesia', 'siglo XVIII'),
    ('Antigua Iglesia de San Sebastián.jpg', 'Antigua Iglesia de San Sebastián', 'Antigua Iglesia de San Sebastián', 'iglesia', None),
    ('Bóveda de la Iglesia de San Sebastián, Guadalcanal.jpg', 'Bóveda de San Sebastián', 'Antigua Iglesia de San Sebastián', 'iglesia', None),
    ('Antigua Iglesia de San Vicente.jpg', 'Antigua Iglesia de San Vicente', 'Antigua Iglesia de San Vicente', 'iglesia', 'siglo XVIII'),
    ('Iglesia del Convento del Espíritu Santo, Guadalcanal.jpg', 'Iglesia del Espíritu Santo', 'Convento del Espíritu Santo', 'convento', 'siglo XVII'),
    ('Retablo de la iglesia del Convento del Espíritu Santo, Guadalcanal.jpg', 'Retablo del Espíritu Santo', 'Convento del Espíritu Santo', 'convento', 'siglo XVII'),
    ('Antiguo Convento de Santa Clara.jpg', 'Antiguo Convento de Santa Clara', 'Convento de Santa Clara', 'convento', None),
    ('Claustro del Convento de Santa Clara (Guadalcanal, Sevilla).jpg', 'Claustro de Santa Clara', 'Convento de Santa Clara', 'convento', None),
    ('Hospital de los Milagros (Guadalcanal).jpg', 'Hospital de los Milagros', 'Hospital de los Milagros', 'edificio civil', None),
    ('Portada del Hospital de los Milagros, Guadalcanal.jpg', 'Portada del Hospital de los Milagros', 'Hospital de los Milagros', 'edificio civil', None),
    ('La Almona, Guadalcanal.jpg', 'La Almona', 'La Almona', 'edificio civil', 'siglo XIV'),
    ('La Almona.jpg', 'La Almona', 'La Almona', 'edificio civil', 'siglo XIV'),
    ('Ayuntamiento de Guadalcanal.jpg', 'Ayuntamiento', 'Ayuntamiento', 'edificio civil', None),
    ('Estación de Guadalcanal.jpg', 'Estación de tren', 'Estación de tren', 'edificio civil', None),
    ('Plaza de España (Guadalcanal).jpg', 'Plaza de España', 'Plaza de España', 'plaza o calle', None),
    ('Calle de Guadalcanal.jpg', 'Una calle de Guadalcanal', 'Calles del pueblo', 'plaza o calle', None),
    ('Monumento a Adelardo López de Ayala.jpg', 'Monumento a López de Ayala', 'Monumento a López de Ayala', 'monumento', None),
    ('Monumento a Adelardo López de Ayala 01.jpg', 'Monumento a López de Ayala', 'Monumento a López de Ayala', 'monumento', None),
    ('Ermita de San Benito.jpg', 'Ermita de San Benito', 'Ermita de San Benito', 'ermita', 'siglo XV'),
    ('San Benito - panoramio.jpg', 'Ermita de San Benito', 'Ermita de San Benito', 'ermita', 'siglo XV'),
    ('Virgen de Guaditoca.jpg', 'Virgen de Guaditoca', 'Virgen de Guaditoca', 'imagen religiosa', None),
    ('Guaditoca virgen-0001.jpg', 'Virgen de Guaditoca', 'Virgen de Guaditoca', 'imagen religiosa', None),
    ('Pilar de la Cava, Guadalcanal.jpg', 'Pilar de la Cava', 'Pilar de la Cava', 'fuente', None),
    ('Fuente del Hermanamiento.jpg', 'Fuente del Hermanamiento', 'Fuente del Hermanamiento', 'fuente', None),
    ('Panorámica de Guadalcanal.jpg', 'Vista de Guadalcanal', 'Vista del pueblo', 'paisaje', None),
    ('Guadalcanal desde la Sierra del Agua.jpg', 'Guadalcanal desde la Sierra del Agua', 'Vista del pueblo', 'paisaje', None),
    ('Guadalcanal desde el Puerto de Llerena - panoramio.jpg', 'Guadalcanal desde el Puerto de Llerena', 'Vista del pueblo', 'paisaje', None),
    ('Cigüeñas en Guadalcanal.jpg', 'Cigüeñas en Guadalcanal', 'Cigüeñas', 'paisaje', None),
    ('Alamos arroyo San Pedro.jpg', 'Álamos del arroyo de San Pedro', 'Arroyo de San Pedro', 'paisaje', None),
    ('Arroyo San Pedro - panoramio.jpg', 'Arroyo de San Pedro', 'Arroyo de San Pedro', 'paisaje', None),
    ('Cristo de las Aguas, Guadalcanal.jpg', 'Cristo de las Aguas', 'Cristo de las Aguas', 'imagen religiosa', None),
    ('Azulejo de la Hermandad del Cristo de las Aguas, Guadalcanal.jpg', 'Azulejo del Cristo de las Aguas', 'Cristo de las Aguas', 'imagen religiosa', None),
    ('Nuestro Padre Jesús Nazareno, Guadalcanal.jpg', 'Jesús Nazareno', 'Jesús Nazareno', 'imagen religiosa', None),
    ('Nuestra Señora de la Soledad (José Rodríguez Fernández-Andes).jpg', 'Nuestra Señora de la Soledad', 'Nuestra Señora de la Soledad', 'imagen religiosa', None),
    ('Cristo Amarrado a la Columna (Antonio Castillo Lastrucci).jpg', 'Cristo Amarrado a la Columna', 'Cristo Amarrado a la Columna', 'imagen religiosa', None),
    ('Minas de Cazalla y Guadalcanal 1795.jpg', 'Plano de las minas de Cazalla y Guadalcanal (1795)', 'Plano de las minas', 'documento', None),
]
HITOS_GUAD = [
    ('La Orden de Santiago reconquista Guadalcanal', 1241),
    ('Primera noticia de La Almona', 1307),
    ('Se redescubre el Pozo Rico de plata', 1555),
    ('Pedro de Ortega Valencia da nombre a la isla de Guadalcanal', 1568),
    ('Se construye la Ermita de Guaditoca', 1647),
    ('López de Ayala estrena «El tejado de vidrio»', 1856),
    ('López de Ayala estrena «El tanto por ciento»', 1861),
    ('López de Ayala preside el Congreso de los Diputados', 1878),
    ('Muere Adelardo López de Ayala', 1879),
    ('Se abandonan las minas de plata', 1914),
]


def pack_guadalcanal():
    items = []
    for k, (file, lab, mon, tipo, sig) in enumerate(FOTOS_GUAD):
        art = {'iglesia': 'una iglesia', 'convento': 'un convento', 'ermita': 'una ermita', 'edificio civil': 'un edificio civil', 'plaza o calle': 'una plaza o calle',
               'monumento': 'un monumento', 'imagen religiosa': 'una imagen religiosa', 'fuente': 'una fuente', 'paisaje': 'un paisaje', 'documento': 'un documento'}[tipo]
        cap = mon if mon != lab else ''
        if sig:
            cap = (cap + ' · ' if cap else '') + sig
        items.append(item(f'gua-f-{k:02d}-' + slug(lab), 'lugar', lab, file, {
            'monumento': mon, 'tipo': tipo, 'es': art, 'siglo': sig,
        }, cap or 'Guadalcanal', mon, **({'puzzle': False, 'pod': False} if tipo == 'documento' else {})))
    for k, (txt, y) in enumerate(HITOS_GUAD):
        items.append(item(f'gua-h-{k:02d}', 'hito', txt, None, {'año': y}, str(y)))
    return {
        'id': 'guadalcanal', 'version': 2, 'theme': 'guadalcanal', 'title': 'Guadalcanal', 'items': items,
        **extras('guadalcanal'),
    }


# ======================================================================
# MÚSICA
# ======================================================================
def pack_musica():
    items = []
    for k, (title, autor, fecha, file) in enumerate(MU.CUADROS):
        items.append(item(f'mus-c-{k:02d}-' + slug(title), 'cuadro', title, file, {'autor': autor, 'fecha': fecha}, f'{autor}, {fecha}', 'cuadro'))
    for name, oficio, ciudad, born, died, file in MU.MUSICOS:
        vida = f'{born}–{died}' if born else None
        items.append(item('mus-m-' + slug(name), 'musico', name, file, {
            'oficio': oficio, 'ciudad': ciudad, 'nacimiento': born, 'vida': vida,
        }, f'{oficio}' + (f' · {vida}' if vida else ''), 'musico'))
    for name, familia, toca, file in MU.INSTRUMENTOS:
        png = file.lower().endswith('.png')
        items.append(item('mus-i-' + slug(name), 'instrumento', name, file, {'familia': familia, 'toca': toca},
                          f'Instrumento de {familia.lower()}' if familia != 'Teclado' else 'Instrumento de teclado', familia.lower(),
                          **({'puzzle': False} if png else {})))
    for name, ciudad, y, file, cap in MU.LUGARES:
        items.append(item('mus-l-' + slug(name), 'lugar', name, file, {'ciudad': ciudad, 'año': y},
                          cap or (f'{ciudad}, {y}' if y else ciudad), 'lugar'))
    for title, genero, autor, y in MU.OBRAS:
        items.append(item('mus-o-' + slug(title), 'obra', title, None, {'autor': autor, 'año': y, 'genero': genero},
                          f'{genero} · {autor}, {y}', genero.lower()))
    return {
        'id': 'musica', 'version': 2, 'theme': 'musica', 'title': 'Música', 'items': items,
        **extras('musica'),
    }


def extras(theme):
    """Material de ambientación de cada tema: nada exige saber cosas del tema."""
    return {
        'words': [{'w': w, 'd': d} for w, d in V.VOCABULARIO[theme]],
        'sentences': V.FRASES[theme],
        'texts': [{'title': ti, 'text': tx, 'qs': [{'q': q, 'a': a, 'wrong': w} for q, a, w in qs]} for ti, tx, qs in LT.TEXTOS[theme]],
        'cards': LT.FICHAS.get(theme, []),
        'classify': LT.CLASIFICAR.get(theme, []),
        'chrono': LT.CRONO.get(theme, []),
    }


# Diccionario para los juegos de palabras (sin tildes; la ñ se conserva)
TACOS = set('''culo puta puto putas putos mierda joder coño polla cojones cabron cabrona gilipollas hostia hostias follar pene teta tetas
marica maricon zorra pedo mear cagar idiota imbecil estupido estupida carajo pendejo verga chingar culos mierdas nazi nazis'''.split())
SENSIBLES = set('''muerte muerto muerta muertos morir murio matar mata asesino asesina asesinato cancer tumor enfermo enferma enfermedad
hospital droga drogas sexo sexual violencia violacion suicidio guerra cadaver herida heridas sangre dolor'''.split())


def normw(w):
    w = w.lower().replace('ñ', '\0')
    w = ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn')
    return w.replace('\0', 'ñ')


def data_line(name):
    with open(os.path.join(DATA, name), encoding='utf-8') as fh:
        return next(ln.strip() for ln in fh if not ln.startswith('#'))


def front(words):
    """Lista ordenada comprimida por prefijos (ver tools/expandir_rla.py)."""
    out, prev = [], ''
    for w in words:
        k = 0
        while k < min(len(prev), len(w)) and prev[k] == w[k]:
            k += 1
        out.append(str(k) + w[k:])
        prev = w
    return ''.join(out)


def unfront(txt):
    out, prev = [], ''
    for k, rest in re.findall(r'(\d)([a-zñ]*)', txt):
        prev = prev[:int(k)] + rest
        out.append(prev)
    return out


def plural(w):
    return w if w[-1] in 'sx' else w[:-1] + 'ces' if w[-1] == 'z' else w + ('s' if w[-1] in 'aeiou' else 'es')


def pack_diccionario():
    z = {}
    with open(os.path.join(ROOT, 'tools', 'data', 'palabras_es.txt'), encoding='utf-8') as fh:
        for line in fh:
            if line.startswith('#') or not line.strip():
                continue
            w, f = line.rstrip('\n').split('\t')
            n = normw(w)
            if re.fullmatch('[a-zñ]{3,9}', n):
                z[n] = max(z.get(n, 0), float(f))
    # Las palabras del vocabulario de los temas siempre son válidas
    for th in V.VOCABULARIO.values():
        for w, _ in th:
            n = normw(w)
            if re.fullmatch('[a-zñ]{3,10}', n):
                z.setdefault(n, 4.0)
    # Términos propios de los temas (lexico.py): valen en todos los juegos de palabras
    lexico, nombres = {}, {}
    for th in X.LEXICO:
        propias = {normw(w) for w, _ in V.VOCABULARIO[th]}
        for src, dst in ((X.LEXICO, lexico), (X.NOMBRES, nombres)):
            dst[th] = []
            for w, d in X.filas(src[th]):
                assert normw(w) not in re.findall('[a-zñ]+', normw(d)), ('la definición contiene la palabra', th, w)
                if normw(w) not in propias:
                    propias.add(normw(w))
                    dst[th].append({'w': w, 'd': d})
        for o in lexico[th]:
            n = normw(o['w'])
            if re.fullmatch('[a-zñ]{3,10}', n):
                z.setdefault(n, 3.0)
    allw = sorted(z)
    # Palabras que solo se admiten si se escriben (el juego no las propone):
    # «mas», el resto del diccionario RLA-ES; «nombres», nombres propios y jerga de los temas
    vale = set(allw) | TACOS
    mas = [w for w in unfront(data_line('rla_es.txt')) if w not in vale]
    vale.update(mas)
    # Cada palabra lleva la cuenta de sus temas, para cuando en un juego se elige una temática:
    # «temas», todas las formas de las del diccionario y de la jerga; «base», las del diccionario sin plurales ni formas
    # verbales, para que el juego las proponga; «nombres», los nombres propios
    corta = re.compile('[a-zñ]{3,10}').fullmatch
    temas, bases, propios = {}, {}, {}
    for th in X.LEXICO:
        jerga = {normw(w) for w, _ in X.filas(X.LEXICO[th])} | {normw(w) for w, _ in V.VOCABULARIO[th]}
        jerga |= {plural(w) for w in jerga}
        formas, base = set(), {}
        for tk in Y.RELACIONADAS[th].split():
            f = {w for w in Y.formas(tk) if corta(w)}
            formas |= (f & vale) or (f if tk[-1] != '~' else set())  # jerga que no trae el diccionario: «golazo», «tablao»
            w = tk.rstrip('~!').removesuffix('/a')
            if 4 <= len(w) <= 9 and tk[-1] != '!' and normw(w) not in SENSIBLES:
                base.setdefault(normw(w), w)
        formas = {w for w in formas | {w for w in jerga if corta(w)} if w not in TACOS}
        temas[th] = front(sorted(formas))
        bases[th] = ' '.join(w for n, w in sorted(base.items()) if n in formas and n not in jerga)
        propios[th] = {normw(w) for w in [w for w, _ in X.filas(X.NOMBRES[th])] + X.ACEPTA[th].split()}
    with open(os.path.join(DATA, 'nombres_temas.txt'), encoding='utf-8') as fh:
        for line in fh:
            if not line.startswith('#'):
                th, ws = line.rstrip('\n').split('\t')
                propios[th].update(w for w in ws.split() if len(w) >= 4)
    propios = {th: front(sorted(w for w in ws if corta(w) and w not in unfront(temas[th]))) for th, ws in propios.items()}
    common = sorted(w for w, f in z.items() if f >= 3.9 and 4 <= len(w) <= 8 and w not in TACOS and w not in SENSIBLES)
    return {
        'id': 'diccionario', 'version': 4, 'title': 'Diccionario de los juegos de palabras',
        'source': 'wordfreq 3.1.1 (CC BY-SA 4.0) filtrado con el diccionario ortográfico RLA-ES de LibreOffice; «mas»: formas de RLA-ES (GPL-3.0 / LGPL-3.0 / MPL-1.1); «nombres»: Wikidata (CC0)',
        'all': ' '.join(w for w in allw if w not in TACOS), 'common': ' '.join(common),
        'mas': front(mas), 'temas': temas, 'base': bases, 'nombres': propios, 'lexico': lexico, 'propios': nombres,
    }


def main():
    packs = [pack_lenguaje(), pack_diccionario(), pack_guadalcanal(), pack_semanasanta(), pack_betis(), pack_pintura(), pack_cine(), pack_musica()]
    os.makedirs(os.path.join(OUT, 'packs'), exist_ok=True)
    mpath = os.path.join(OUT, 'manifest.json')
    old = json.load(open(mpath, encoding='utf-8'))
    man = {'version': None, 'app': APP, 'packs': []}
    for p in packs:
        fn = p['id'] + '.json'
        ids = [i['id'] for i in p.get('items', [])]
        dup = [k for k, v in Counter(ids).items() if v > 1]
        assert not dup, ('ids repetidos', dup)
        with open(os.path.join(OUT, 'packs', fn), 'w', encoding='utf-8') as fh:
            json.dump(p, fh, ensure_ascii=False, separators=(',', ':'))
        man['packs'].append({'id': p['id'], 'version': p['version'], 'file': fn, 'title': p['title']})
        n_img = sum(1 for i in p.get('items', []) if i.get('img'))
        print(f"{p['id']:12s} items={len(p.get('items', [])):4d} imágenes={n_img:4d} textos={len(p.get('texts', []))}")
    # Los cuadros de «Las diferencias» los hace tools/retoques.py; aquí solo se anotan
    cuad = os.path.join(OUT, 'packs', 'cuadros.json')
    if os.path.exists(cuad):
        p = json.load(open(cuad, encoding='utf-8'))
        man['packs'].append({'id': p['id'], 'version': p['version'], 'file': 'cuadros.json', 'title': p['title']})
    import build_articulos  # los artículos del día van aparte: luego ponen al día sus líneas del índice
    man['packs'] += [p for p in old['packs'] if p['id'].startswith('articulos')]
    man['version'] = build_articulos.fecha(old, man['packs'])
    with open(mpath, 'w', encoding='utf-8') as fh:
        json.dump(man, fh, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
    import build_articulos
    build_articulos.main()
