# Genera los paquetes de contenido de NUR iA (content/packs/*.json y content/manifest.json)
# a partir de los datos revisados en tools/data y de las consultas a Wikidata guardadas en tools/data/wikidata/.
# Uso: python3 tools/build_content.py
import hashlib, json, os, re, sys, unicodedata, urllib.parse
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'data'))
import lenguaje as L  # noqa: E402
import temas as T  # noqa: E402

WD = os.path.join(ROOT, 'tools', 'data', 'wikidata')
OUT = os.path.join(ROOT, 'content')
VERSION = '2026.12.14'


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


def fact(q, a, wrong, t=1, why=None, item=None):
    assert a not in wrong and len(wrong) >= 3, q
    f = {'q': q, 'a': a, 'wrong': wrong, 't': t}
    if why:
        f['why'] = why
    if item:
        f['item'] = item
    return f


def load(name):
    with open(os.path.join(WD, name), encoding='utf-8') as fh:
        return json.load(fh)


# ======================================================================
# LENGUAJE
# ======================================================================
def pack_lenguaje():
    return {
        'id': 'lenguaje', 'version': 1, 'title': 'Banco de lenguaje',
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
    words = [{'w': w, 'hint': h} for w, h in [
        ('lienzo', 'Tela sobre la que se pinta'), ('pincel', 'Herramienta del pintor'), ('paleta', 'Tabla donde se mezclan colores'),
        ('caballete', 'Soporte para el cuadro'), ('bodegón', 'Cuadro de objetos y alimentos'), ('retrato', 'Pintura de una persona'),
        ('paisaje', 'Pintura de la naturaleza'), ('fresco', 'Pintura sobre pared húmeda'), ('tríptico', 'Obra en tres tablas'),
        ('acuarela', 'Pintura con agua'), ('boceto', 'Dibujo previo'), ('barniz', 'Capa que protege el cuadro'),
        ('claroscuro', 'Contraste de luz y sombra'), ('retablo', 'Conjunto de pinturas tras el altar'), ('marco', 'Rodea el cuadro'),
        ('museo', 'Donde se exponen los cuadros'), ('óleo', 'Pintura con aceite'), ('autorretrato', 'El pintor se pinta a sí mismo'),
        ('Velázquez', 'Pintor sevillano'), ('Murillo', 'Pintor sevillano'), ('Goya', 'Pintor aragonés'), ('Zurbarán', 'Pintor extremeño'),
        ('Ribera', 'Pintor valenciano'), ('Sorolla', 'Pintor valenciano'), ('Rafael', 'Pintor italiano'), ('Tiziano', 'Pintor veneciano'),
        ('Giotto', 'Pintor italiano'), ('Caravaggio', 'Pintor italiano'), ('Botticelli', 'Pintor florentino'), ('Leonardo', 'Pintor italiano'),
        ('Tintoretto', 'Pintor veneciano'), ('Canaletto', 'Pintor veneciano'), ('Mantegna', 'Pintor italiano'), ('Giorgione', 'Pintor veneciano'),
    ]]
    def it_by(label):
        for i in items:
            if i['kind'] == 'cuadro' and norm(i['label']) == norm(label):
                return i['id']
        return None
    facts = [
        fact('¿En qué ciudad nació Velázquez?', 'Sevilla', ['Madrid', 'Toledo', 'Córdoba'], 1, 'Velázquez nació en Sevilla en 1599.'),
        fact('¿En qué ciudad nació Murillo?', 'Sevilla', ['Granada', 'Cádiz', 'Madrid'], 1, 'Murillo nació en Sevilla en 1617.'),
        fact('¿En qué isla nació El Greco?', 'Creta', ['Sicilia', 'Mallorca', 'Cerdeña'], 2, 'Doménikos Theotokópoulos, El Greco, nació en Creta y trabajó en Toledo.'),
        fact('¿De qué rey fue pintor de cámara Velázquez?', 'Felipe IV', ['Carlos III', 'Felipe II', 'Carlos IV'], 2, 'Velázquez fue pintor de cámara de Felipe IV.'),
        fact('¿Quién pintó la bóveda de la Capilla Sixtina?', 'Miguel Ángel', ['Rafael', 'Leonardo', 'Tiziano'], 1, 'Miguel Ángel la pintó entre 1508 y 1512.'),
        fact('¿En qué museo están Las Meninas?', 'Museo del Prado', ['Museo del Louvre', 'Galería Uffizi', 'Museo Thyssen-Bornemisza'], 1, 'Las Meninas están en el Museo del Prado, en Madrid.', it_by('Las Meninas')),
        fact('¿Qué pintor es famoso por la luz del Mediterráneo y sus escenas de playa?', 'Sorolla', ['Zurbarán', 'El Greco', 'Ribera'], 1, 'Joaquín Sorolla, valenciano, pintó la luz del mar como nadie.'),
        fact('¿De qué ciudad era Julio Romero de Torres?', 'Córdoba', ['Sevilla', 'Málaga', 'Jaén'], 2, 'Romero de Torres nació en Córdoba en 1874.'),
        fact('¿En qué pueblo nació Goya?', 'Fuendetodos', ['Fuente de Cantos', 'Valdepeñas', 'Calatayud'], 3, 'Goya nació en Fuendetodos (Zaragoza) en 1746.'),
        fact('¿En qué pueblo nació Zurbarán?', 'Fuente de Cantos', ['Fuendetodos', 'Mérida', 'Llerena'], 3, 'Zurbarán nació en Fuente de Cantos (Badajoz) en 1598.'),
        fact('¿En qué ciudad está La Última Cena de Leonardo?', 'Milán', ['Florencia', 'Roma', 'Venecia'], 2, 'Está pintada en el refectorio de Santa Maria delle Grazie, en Milán.'),
        fact('¿En qué ciudad está El nacimiento de Venus de Botticelli?', 'Florencia', ['Roma', 'Venecia', 'Nápoles'], 2, 'Se conserva en la Galería Uffizi de Florencia.', it_by('El nacimiento de Venus')),
        fact('¿En qué ciudad italiana trabajó José de Ribera casi toda su vida?', 'Nápoles', ['Roma', 'Milán', 'Génova'], 3, 'Ribera, «lo Spagnoletto», trabajó en Nápoles.'),
        fact('¿Qué ciudad pintaba una y otra vez Canaletto?', 'Venecia', ['Florencia', 'Roma', 'Sevilla'], 1, 'Canaletto pintó los canales y plazas de Venecia.'),
        fact('¿Quién pintó El entierro del conde de Orgaz?', 'El Greco', ['Velázquez', 'Zurbarán', 'Murillo'], 1, 'Lo pintó El Greco para la iglesia de Santo Tomé, en Toledo.', it_by('El entierro del Conde de Orgaz')),
        fact('¿A qué pintor sevillano se asocian sus Inmaculadas y sus niños de la calle?', 'Murillo', ['Velázquez', 'Valdés Leal', 'Zurbarán'], 1, 'Murillo pintó muchas Inmaculadas y escenas de niños.'),
        fact('¿De quién son las «Pinturas negras»?', 'Goya', ['El Greco', 'Ribera', 'Zurbarán'], 1, 'Goya las pintó en las paredes de su casa, la Quinta del Sordo.'),
        fact('¿Qué pintor dejó Toledo retratado en su «Vista de Toledo»?', 'El Greco', ['Velázquez', 'Goya', 'Sorolla'], 2, 'La «Vista de Toledo» de El Greco está en el Metropolitan de Nueva York.', it_by('Vista de Toledo')),
        fact('¿Qué pintor firmó «La rendición de Breda», también llamada «Las lanzas»?', 'Velázquez', ['Goya', 'Murillo', 'Zurbarán'], 2, 'Velázquez la pintó hacia 1634.', it_by('La rendición de Breda')),
        fact('¿Qué cuadro de Goya recuerda los fusilamientos de 1808?', 'El tres de mayo de 1808 en Madrid', ['La familia de Carlos IV', 'La maja vestida', 'El quitasol'], 1, 'Goya lo pintó en 1814.', it_by('El tres de mayo de 1808 en Madrid')),
        fact('¿Quién pintó La Gioconda?', 'Leonardo da Vinci', ['Rafael', 'Miguel Ángel', 'Botticelli'], 1, 'La Gioconda está en el Museo del Louvre, en París.', it_by('La Gioconda')),
        fact('¿En qué ciudad estudió y trabajó Velázquez antes de ir a la corte?', 'Sevilla', ['Toledo', 'Valladolid', 'Granada'], 2, 'Se formó en Sevilla con Francisco Pacheco, que fue también su suegro.'),
    ]
    return {
        'id': 'pintura', 'version': 1, 'theme': 'pintura', 'title': 'Pintura española e italiana', 'items': items,
        'relations': [
            {'q': '¿Quién pintó «{label}»?', 'kind': 'cuadro', 'attr': 'autor', 'img': True},
            {'q': '¿Cómo se titula este cuadro?', 'kind': 'cuadro', 'attr': 'label', 'img': True},
            {'q': '¿De qué siglo es «{label}»?', 'kind': 'cuadro', 'attr': 'siglo', 'img': True},
            {'q': '¿En qué museo se puede ver «{label}»?', 'kind': 'cuadro', 'attr': 'museo', 'img': True},
            {'q': '¿A qué época o estilo pertenece {label}?', 'kind': 'pintor', 'attr': 'estilo'},
            {'match': 'Une cada cuadro con su pintor', 'kind': 'cuadro', 'attr': 'autor'},
            {'match': 'Une cada cuadro con el museo donde está', 'kind': 'cuadro', 'attr': 'museo'},
            {'match': 'Une cada pintor con sus años de vida', 'kind': 'pintor', 'attr': 'vida'},
            {'intruder': 'de {value}', 'intruderQ': '¿Qué cuadro no es del mismo pintor que los demás?', 'kind': 'cuadro', 'attr': 'autor'},
            {'intruder': 'del {value}', 'intruderQ': '¿Qué cuadro no es del mismo siglo que los demás?', 'kind': 'cuadro', 'attr': 'siglo'},
        ],
        'classify': [
            {'q': '¿Es pintura española o italiana?', 'kind': 'cuadro', 'attr': 'escuela', 'values': ['española', 'italiana']},
            {'q': '¿De qué siglo es cada cuadro?', 'kind': 'cuadro', 'attr': 'siglo', 'values': ['siglo XV', 'siglo XVI', 'siglo XVII', 'siglo XIX']},
            {'q': '¿Quién pintó cada cuadro?', 'kind': 'cuadro', 'attr': 'autor'},
        ],
        'chrono': [
            {'q': 'Ordena los cuadros del más antiguo al más reciente', 'kind': 'cuadro', 'attr': 'año', 'sub': 'autor', 'older': '¿Cuál se pintó antes?', 'scale': 1.5},
            {'q': 'Ordena a los pintores por su fecha de nacimiento, del primero al último', 'kind': 'pintor', 'attr': 'nacimiento', 'show': 'vida', 'older': '¿Quién nació antes?', 'scale': 1.5},
        ],
        'words': words, 'sentences': [], 'facts': facts,
    }


# ======================================================================
# CINE
# ======================================================================
NO_POSTER = {'Fellini, ocho y medio', 'Los cuatrocientos golpes'}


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
    words = [{'w': w, 'hint': h} for w, h in [
        ('película', 'Cine'), ('cámara', 'Con ella se rueda'), ('director', 'Quien dirige el rodaje'), ('guion', 'Texto de la película'),
        ('estreno', 'Primera proyección'), ('taquilla', 'Donde se compran las entradas'), ('reparto', 'Conjunto de actores'),
        ('escena', 'Parte de una película'), ('actriz', 'Trabaja en el cine'), ('decorado', 'Escenario del rodaje'), ('vaquero', 'Protagonista del oeste'),
        ('musical', 'Película con canciones'), ('comedia', 'Película para reír'), ('montaje', 'Unir los planos'), ('cartel', 'Anuncio de la película'),
        ('butaca', 'Asiento del cine'), ('acomodador', 'Te lleva a tu butaca'), ('proyector', 'Lanza la imagen a la pantalla'), ('pantalla', 'Donde se ve la película'),
        ('Bogart', 'Actor de Casablanca'), ('Hepburn', 'Apellido de dos grandes actrices'), ('Chaplin', 'Creador de Charlot'), ('Monroe', 'Actriz rubia de los 50'),
        ('Hitchcock', 'Maestro del suspense'), ('Wayne', 'Actor de westerns'), ('Stewart', 'Actor de Vértigo'), ('Bergman', 'Actriz de Casablanca'),
        ('Garland', 'Actriz de El mago de Oz'), ('Brando', 'Actor de Rebelión a bordo'), ('Berlanga', 'Director de Plácido'), ('Buñuel', 'Director de Viridiana'),
    ]]
    def it_by(label):
        for i in items:
            if norm(i['label']) == norm(label):
                return i['id']
        return None
    facts = [
        fact('¿Quién dirigió y protagonizó El gran dictador?', 'Charles Chaplin', ['Buster Keaton', 'Orson Welles', 'Groucho Marx'], 1, 'Chaplin la dirigió y protagonizó en 1940.', it_by('El gran dictador')),
        fact('¿A quién llamaban «el mago del suspense»?', 'Alfred Hitchcock', ['John Ford', 'Billy Wilder', 'Frank Capra'], 1, 'Alfred Hitchcock, director de Psicosis, Vértigo o Los pájaros.'),
        fact('¿Qué película de Berlanga cuenta la espera de los americanos en un pueblo?', 'Bienvenido, Mister Marshall', ['Plácido', 'El verdugo', 'Calle Mayor'], 1, 'Bienvenido, Mister Marshall se estrenó en 1953.'),
        fact('¿Qué actriz interpreta a Escarlata O’Hara en Lo que el viento se llevó?', 'Vivien Leigh', ['Bette Davis', 'Olivia de Havilland', 'Joan Crawford'], 1, 'Vivien Leigh ganó el Óscar por ese papel.', it_by('Lo que el viento se llevó')),
        fact('¿Qué actor da vida a Rick en Casablanca?', 'Humphrey Bogart', ['Cary Grant', 'Clark Gable', 'Gary Cooper'], 1, 'Humphrey Bogart, junto a Ingrid Bergman.', it_by('Casablanca')),
        fact('¿Qué canción canta Judy Garland en El mago de Oz?', 'Over the Rainbow', ['Singin’ in the Rain', 'Moon River', 'As Time Goes By'], 2, '«Over the Rainbow» ganó el Óscar a la mejor canción.', it_by('El mago de Oz')),
        fact('¿Cuántos Óscar ganó Ben-Hur (1959)?', 'Once', ['Siete', 'Nueve', 'Cinco'], 3, 'Ben-Hur ganó 11 Óscar, un récord durante décadas.', it_by('Ben-Hur')),
        fact('¿Quién protagonizó El último cuplé?', 'Sara Montiel', ['Lola Flores', 'Carmen Sevilla', 'Paquita Rico'], 2, 'Sara Montiel triunfó con El último cuplé en 1957.'),
        fact('¿Qué niño protagonizó Marcelino, pan y vino?', 'Pablito Calvo', ['Joselito', 'Marisol', 'Miguel Ángel Rodríguez'], 2, 'Pablito Calvo tenía unos siete años en el rodaje.'),
        fact('¿Qué película de Luis Buñuel ganó la Palma de Oro de Cannes en 1961?', 'Viridiana', ['Calle Mayor', 'Plácido', 'El verdugo'], 3, 'Viridiana compartió la Palma de Oro de 1961.'),
        fact('¿Cómo se llama el famoso vagabundo de Chaplin?', 'Charlot', ['Pamplinas', 'Cantinflas', 'Tarzán'], 1, 'Charlot, con bombín, bastón y bigote.', it_by('La quimera del oro')),
        fact('¿Qué actriz protagoniza Vacaciones en Roma junto a Gregory Peck?', 'Audrey Hepburn', ['Grace Kelly', 'Marilyn Monroe', 'Kim Novak'], 1, 'Audrey Hepburn ganó el Óscar por esta película.', it_by('Vacaciones en Roma')),
        fact('¿En qué película dice Bogart «Siempre nos quedará París»?', 'Casablanca', ['Sabrina', 'La reina de África', 'Tener y no tener'], 1, 'Es una de las frases más famosas de Casablanca (1942).', it_by('Casablanca')),
        fact('¿Con qué frase termina Con faldas y a lo loco?', 'Nadie es perfecto', ['Siempre nos quedará París', 'Que la fuerza te acompañe', 'Mañana será otro día'], 2, '«Nadie es perfecto», dice Osgood al final.', it_by('Con faldas y a lo loco')),
        fact('¿Quién dirigió Psicosis?', 'Alfred Hitchcock', ['Billy Wilder', 'Orson Welles', 'Stanley Kubrick'], 1, 'Psicosis es de 1960.', it_by('Psicosis')),
        fact('¿En qué ciudad pasea Audrey Hepburn en Vespa en Vacaciones en Roma?', 'Roma', ['París', 'Florencia', 'Venecia'], 1, 'Por Roma, con Gregory Peck.', it_by('Vacaciones en Roma')),
        fact('¿Qué actor protagoniza Ben-Hur?', 'Charlton Heston', ['Kirk Douglas', 'Burt Lancaster', 'Gregory Peck'], 1, 'Charlton Heston ganó el Óscar por Ben-Hur.', it_by('Ben-Hur')),
        fact('¿Qué famoso actor de westerns protagoniza El hombre tranquilo, rodada en Irlanda?', 'John Wayne', ['Gary Cooper', 'James Stewart', 'Henry Fonda'], 2, 'John Wayne y Maureen O’Hara, dirigidos por John Ford.', it_by('El hombre tranquilo')),
    ]
    return {
        'id': 'cine', 'version': 1, 'theme': 'cine', 'title': 'Cine clásico', 'items': items,
        'relations': [
            {'q': '¿Quién dirigió «{label}»?', 'kind': 'pelicula', 'attr': 'director'},
            {'q': '¿Quién protagoniza «{label}»?', 'kind': 'pelicula', 'attr': 'reparto'},
            {'q': '¿De qué década es «{label}»?', 'kind': 'pelicula', 'attr': 'década'},
            {'q': '¿Qué película anuncia este cartel?', 'kind': 'pelicula', 'attr': 'label', 'img': True},
            {'q': '¿Quién dirigió la película de este cartel?', 'kind': 'pelicula', 'attr': 'director', 'img': True},
            {'match': 'Une cada película con su director', 'kind': 'pelicula', 'attr': 'director'},
            {'match': 'Une cada película con sus protagonistas', 'kind': 'pelicula', 'attr': 'reparto'},
            {'match': 'Une cada película con su año', 'kind': 'pelicula', 'attr': 'año'},
            {'intruder': 'de {value}', 'intruderQ': '¿Qué película no es del mismo director que las demás?', 'kind': 'pelicula', 'attr': 'director'},
            {'intruder': 'de los {value}', 'intruderQ': '¿Qué película no es de la misma década que las demás?', 'kind': 'pelicula', 'attr': 'década'},
        ],
        'classify': [
            {'q': '¿De qué década es cada película?', 'kind': 'pelicula', 'attr': 'década', 'values': ['años 30', 'años 40', 'años 50', 'años 60']},
            {'q': '¿Quién dirigió cada película?', 'kind': 'pelicula', 'attr': 'director'},
        ],
        'chrono': [
            {'q': 'Ordena las películas de la más antigua a la más reciente', 'kind': 'pelicula', 'attr': 'año', 'sub': 'director', 'older': '¿Cuál se estrenó antes?', 'scale': 0.35},
        ],
        'words': words,
        'sentences': ['Siempre nos quedará París', 'Nadie es perfecto', 'A Dios pongo por testigo de que nunca volveré a pasar hambre', 'Francamente, querida, me importa un bledo'],
        'facts': facts,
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
    words = [{'w': w, 'hint': 'Semana Santa'} for w in [
        'costalero', 'capataz', 'nazareno', 'palio', 'varal', 'candelería', 'trabajadera', 'levantá', 'chicotá', 'igualá', 'saeta',
        'capirote', 'antifaz', 'llamador', 'mantilla', 'manigueta', 'incienso', 'cirio', 'azahar', 'torrija', 'penitente',
        'hermandad', 'cofradía', 'Macarena', 'Triana', 'Giralda', 'Catedral', 'túnica', 'monaguillo', 'canastilla']]
    def img_of(title):
        for i in items:
            if i['kind'] == 'imagen' and i['label'] == title:
                return i['id']
        return None
    facts = [
        fact('¿Quién talló a Jesús del Gran Poder?', 'Juan de Mesa', ['Juan Martínez Montañés', 'Pedro Roldán', 'Francisco Antonio Ruiz Gijón'], 2, 'Juan de Mesa lo talló en 1620.', img_of('Jesús del Gran Poder')),
        fact('¿Quién talló el Cristo de la Expiración, el Cachorro?', 'Francisco Antonio Ruiz Gijón', ['Juan de Mesa', 'Juan Martínez Montañés', 'Pedro Roldán'], 3, 'Ruiz Gijón lo talló en 1682.', img_of('Cristo de la Expiración (el Cachorro)')),
        fact('¿Cómo se llama la noche del Jueves al Viernes Santo?', 'La Madrugá', ['La Velá', 'La Levantá', 'La Chicotá'], 1, 'En la Madrugá salen la Macarena, el Gran Poder, la Esperanza de Triana, el Silencio, los Gitanos y el Calvario.'),
        fact('¿Por qué puente cruzan el río las cofradías de Triana?', 'El puente de Triana', ['El puente de San Telmo', 'El puente del Alamillo', 'El puente de la Barqueta'], 1, 'El puente de Isabel II, al que todos llaman puente de Triana.', img_of('La Esperanza de Triana en el puente')),
        fact('¿Hasta qué templo llegan todas las cofradías en su estación de penitencia?', 'La Catedral', ['El Salvador', 'La Magdalena', 'San Lorenzo'], 1, 'Todas hacen estación de penitencia en la Catedral.'),
        fact('¿Qué hermandad sale de la Capilla de los Marineros?', 'La Esperanza de Triana', ['La O', 'El Cachorro', 'La Estrella'], 2, 'La Esperanza de Triana sale en la Madrugá desde la calle Pureza.', img_of('Esperanza de Triana')),
        fact('¿Qué hermandad cierra la Semana Santa el Domingo de Resurrección?', 'La Resurrección', ['El Santo Entierro', 'La Soledad de San Lorenzo', 'El Sol'], 2, 'La Resurrección sale de Santa Marina.'),
        fact('¿Qué flor perfuma Sevilla en Semana Santa?', 'El azahar', ['El jazmín', 'La dama de noche', 'La lavanda'], 1, 'La flor del naranjo, el azahar.'),
        fact('¿Qué dulce típico se hace con pan, leche o vino, huevo y miel?', 'La torrija', ['El pestiño', 'El polvorón', 'El roscón'], 1, 'La torrija es el dulce de la Cuaresma y la Semana Santa.'),
        fact('¿Dónde comienza la Carrera Oficial?', 'En la Campana', ['En la Plaza de España', 'En la Alameda', 'En la Puerta de Jerez'], 2, 'La Carrera Oficial empieza en la Campana y termina en la Catedral.'),
        fact('¿Cómo se llama el Cristo de la hermandad de los Gitanos?', 'Jesús de la Salud', ['Jesús de la Pasión', 'Jesús del Silencio', 'Jesús de la Sentencia'], 3, 'Nuestro Padre Jesús de la Salud y María Santísima de las Angustias.'),
        fact('¿Cómo se llama el Señor de la Macarena?', 'Jesús de la Sentencia', ['Jesús de la Salud', 'Jesús del Gran Poder', 'Jesús de las Tres Caídas'], 2, 'Nuestro Padre Jesús de la Sentencia, de la hermandad de la Macarena.', img_of('Esperanza Macarena')),
        fact('¿A qué imagen se conoce como «el Señor de Sevilla»?', 'Jesús del Gran Poder', ['Cristo del Amor', 'Jesús de la Pasión', 'Cristo de la Buena Muerte'], 2, 'Así llaman los sevillanos al Gran Poder.', img_of('Jesús del Gran Poder')),
        fact('¿Qué Cristo acompaña a la Esperanza de Triana?', 'Jesús de las Tres Caídas', ['Jesús de la Sentencia', 'Jesús del Gran Poder', 'Cristo de la Expiración'], 2, 'Nuestro Padre Jesús de las Tres Caídas.', img_of('Jesús de las Tres Caídas')),
        fact('¿Quién talló el Cristo de la Buena Muerte de los Estudiantes?', 'Juan de Mesa', ['Pedro Roldán', 'Juan Martínez Montañés', 'Luisa Roldán'], 3, 'Juan de Mesa, hacia 1620.'),
        fact('¿Qué día sale el Cachorro?', 'Viernes Santo', ['Madrugá', 'Jueves Santo', 'Lunes Santo'], 1, 'El Cachorro sale de Triana la tarde del Viernes Santo.', img_of('Cristo de la Expiración (el Cachorro)')),
    ]
    return {
        'id': 'semanasanta', 'version': 1, 'theme': 'semanasanta', 'title': 'Semana Santa de Sevilla', 'items': items,
        'relations': [
            {'q': '¿Qué día hace su estación de penitencia {label}?', 'kind': 'hermandad', 'attr': 'dia'},
            {'q': '¿De qué templo sale {label}?', 'kind': 'hermandad', 'attr': 'sede'},
            {'q': '¿Qué significa «{label}»?', 'kind': 'termino', 'attr': 'def'},
            {'q': '¿Qué templo es este?', 'kind': 'templo', 'attr': 'label', 'img': True},
            {'q': '¿De qué hermandad es esta imagen?', 'kind': 'imagen', 'attr': 'hermandad', 'img': True},
            {'q': '¿Qué día sale en procesión?', 'kind': 'imagen', 'attr': 'dia', 'img': True},
            {'match': 'Une cada hermandad con el día en que sale', 'kind': 'hermandad', 'attr': 'dia'},
            {'match': 'Une cada hermandad con su templo', 'kind': 'hermandad', 'attr': 'sede'},
            {'match': 'Une cada palabra con su significado', 'kind': 'termino', 'attr': 'def'},
            {'intruder': 'de las que salen {value}', 'intruderQ': '¿Qué hermandad no sale el mismo día que las demás?', 'kind': 'hermandad', 'attr': 'cuando'},
        ],
        'classify': [
            {'q': '¿Qué día sale cada hermandad?', 'kind': 'hermandad', 'attr': 'dia', 'values': T.DIAS_SS},
        ],
        'chrono': [
            {'q': 'Ordena estas hermandades según el día en que salen', 'kind': 'hermandad', 'attr': 'n_dia', 'show': 'dia', 'older': '¿Cuál sale antes en la semana?', 'scale': 0.06},
        ],
        'words': words, 'sentences': [], 'facts': facts,
    }


# ======================================================================
# REAL BETIS
# ======================================================================
JUGADOR_FOTO = {
    'Rafael Gordillo': 'Rgordillo.jpg', 'Joaquín Sánchez': 'Joaquín Sánchez 2022.jpg', 'Rubén Castro': 'Ruben Castro 2012.jpg',
    'Juanito Gutiérrez': 'Juanito (Betis) 2008 01.jpg',
    'Marc Bartra': 'Marc Bartra, durante un encuentro con el Real Betis Balompié (cropped).jpg',
}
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


def pack_betis():
    items = []
    for k, (txt, y) in enumerate(T.BETIS_EVENTOS):
        items.append(item(f'bet-e-{k:02d}', 'evento', txt, None, {'año': y}, str(y)))
    for name, pos, epoca in T.BETIS_JUGADORES:
        items.append(item('bet-j-' + slug(name), 'jugador', name, JUGADOR_FOTO.get(name), {'posicion': pos, 'epoca': epoca}, f'{pos[0].upper() + pos[1:]}, {epoca}', pos))
    for k, (file, lab) in enumerate(ESTADIO):
        items.append(item(f'bet-l-{k:02d}', 'lugar', lab, file, {'tipo': 'estadio'}, 'Heliópolis, Sevilla', 'estadio'))
    words = [{'w': w, 'hint': h} for w, h in [
        ('verdiblanco', 'Los colores del Betis'), ('Heliópolis', 'Barrio del estadio'), ('Villamarín', 'Nombre del estadio'), ('balompié', 'Fútbol, en castizo'),
        ('estadio', 'Donde se juega'), ('escudo', 'Emblema del club'), ('afición', 'Los seguidores'), ('portero', 'Defiende la portería'),
        ('delantero', 'Marca goles'), ('penalti', 'Lanzamiento desde once metros'), ('trofeo', 'Se gana en una final'), ('campeón', 'El que gana'),
        ('Gordillo', 'Jugador del Betis'), ('Cardeñosa', 'Jugador del Betis'), ('Joaquín', 'Jugador del Betis'), ('Esnaola', 'Portero del Betis'),
        ('Cartuja', 'Estadio de la final de Copa de 2022'), ('bufanda', 'Se lleva al estadio'), ('himno', 'Canción del club'), ('córner', 'Saque de esquina'),
    ]]
    def ev(y, frag):
        for i in items:
            if i['kind'] == 'evento' and i['attrs']['año'] == y and frag in i['label']:
                return i['id']
        return None
    facts = [
        fact('¿En qué año se fundó el Betis?', '1907', ['1899', '1914', '1929'], 1, 'Estudiantes de la Escuela Politécnica fundaron el Sevilla Balompié en 1907.'),
        fact('¿Cómo se llamaba el club al fundarse?', 'Sevilla Balompié', ['Betis Foot-ball Club', 'Sevilla Fútbol Club', 'Real Club Sevillano'], 2, 'El Sevilla Balompié se fusionó en 1914 con el Betis Foot-ball Club.'),
        fact('¿En qué temporada ganó el Betis su única Liga?', '1934-35', ['1949-50', '1976-77', '2004-05'], 2, 'Con el entrenador Patrick O’Connell, en 1935.'),
        fact('¿Qué entrenador ganó la Liga con el Betis?', 'Patrick O’Connell', ['Lorenzo Serra Ferrer', 'Manuel Pellegrini', 'Ferenc Szusza'], 3, 'El irlandés Patrick O’Connell, en 1935.'),
        fact('¿Contra quién ganó el Betis la Copa del Rey de 1977?', 'Athletic Club', ['Real Madrid', 'Valencia', 'Osasuna'], 2, 'En el Vicente Calderón, en una larguísima tanda de penaltis.', ev(1977, 'Copa')),
        fact('¿Contra quién ganó el Betis la Copa del Rey de 2005?', 'Osasuna', ['Athletic Club', 'Valencia', 'Getafe'], 2, '2-1 en la prórroga, con goles de Ricardo Oliveira y Dani.', ev(2005, 'Copa')),
        fact('¿Contra quién ganó el Betis la Copa del Rey de 2022?', 'Valencia', ['Osasuna', 'Athletic Club', 'Sevilla'], 1, 'En La Cartuja, en la tanda de penaltis.', ev(2022, 'Copa')),
        fact('¿Quién marcó el último penalti de la final de Copa de 2022?', 'Juan Miranda', ['Joaquín Sánchez', 'Borja Iglesias', 'Nabil Fekir'], 3, 'Juan Miranda, canterano bético, dio la Copa al Betis.', ev(2022, 'Copa')),
        fact('¿A qué gran equipo inglés ganó el Betis 1-0 en la Liga de Campeones de 2005?', 'Chelsea', ['Liverpool', 'Arsenal', 'Manchester United'], 2, 'Fue en el estadio del Betis, en la temporada 2005-06.'),
        fact('¿Cuál es el máximo goleador de la historia del Betis?', 'Rubén Castro', ['Hipólito Rincón', 'Alfonso Pérez', 'Joaquín Sánchez'], 2, 'Rubén Castro marcó 148 goles con el Betis.'),
        fact('¿En qué barrio de Sevilla está el estadio del Betis?', 'Heliópolis', ['Nervión', 'Triana', 'Los Remedios'], 1, 'El estadio Benito Villamarín está en Heliópolis.'),
        fact('¿Cómo termina el lema bético «¡Viva el Betis…»?', 'manque pierda!', ['siempre gane!', 'campeón!', 'de corazón!'], 1, '«¡Viva el Betis manque pierda!»'),
        fact('¿Cuál fue el primer club andaluz en subir a Primera División?', 'El Betis', ['El Sevilla', 'El Málaga', 'El Cádiz'], 2, 'El Betis ascendió en 1932.', ev(1932, 'Primera')),
        fact('¿Con qué nombre se inauguró el estadio en 1929?', 'Estadio de la Exposición', ['Estadio de Heliópolis', 'Estadio Ruiz de Lopera', 'Estadio Municipal'], 3, 'Se construyó para la Exposición Iberoamericana de 1929.', ev(1929, 'estadio')),
        fact('¿Contra quién jugó el Betis la final de la Conferencia Europa de 2025?', 'Chelsea', ['Fiorentina', 'Olympiacos', 'Roma'], 2, 'Se jugó en Breslavia (Polonia).', ev(2025, 'Conferencia')),
        fact('¿En qué puesto jugaba Rafael Gordillo?', 'Defensa y centrocampista por la izquierda', ['Portero', 'Delantero centro', 'Defensa central'], 2, 'Gordillo, un símbolo bético, corría la banda izquierda con las medias bajadas.'),
    ]
    return {
        'id': 'betis', 'version': 1, 'theme': 'betis', 'title': 'Real Betis', 'items': items,
        'relations': [
            {'q': '¿En qué puesto jugaba {label}?', 'kind': 'jugador', 'attr': 'posicion'},
            {'q': '¿En qué época jugó {label} en el Betis?', 'kind': 'jugador', 'attr': 'epoca'},
            {'q': '¿En qué año? {label}', 'kind': 'evento', 'attr': 'año'},
            {'q': '¿Quién es este jugador del Betis?', 'kind': 'jugador', 'attr': 'label', 'img': True},
            {'match': 'Une cada jugador con su puesto', 'kind': 'jugador', 'attr': 'posicion'},
            {'match': 'Une cada momento con su año', 'kind': 'evento', 'attr': 'año'},
            {'intruder': '{value}', 'intruderQ': '¿Qué jugador no jugaba en el mismo puesto que los demás?', 'kind': 'jugador', 'attr': 'posicion'},
        ],
        'classify': [
            {'q': '¿En qué puesto jugaba cada uno?', 'kind': 'jugador', 'attr': 'posicion', 'values': ['portero', 'defensa', 'centrocampista', 'delantero']},
        ],
        'chrono': [
            {'q': 'Ordena estos momentos de la historia del Betis', 'kind': 'evento', 'attr': 'año', 'older': '¿Qué ocurrió antes?', 'scale': 1},
        ],
        'words': words, 'sentences': ['¡Viva el Betis manque pierda!'], 'facts': facts,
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
    words = [{'w': w, 'hint': h} for w, h in [
        ('Guadalcanal', 'El pueblo'), ('Guaditoca', 'Virgen de la romería'), ('romería', 'Fiesta en el campo'), ('gañotes', 'Dulce típico de miel'),
        ('sierra', 'Monte'), ('mina', 'De ella se saca plata'), ('plata', 'Metal de sus minas'), ('ermita', 'Pequeña iglesia en el campo'),
        ('Asunción', 'Iglesia principal'), ('Santiago', 'Orden militar'), ('Almona', 'Edificio civil del siglo XIV'), ('artesonado', 'Techo de madera labrada'),
        ('mudéjar', 'Estilo de Santa Ana'), ('encina', 'Árbol de la dehesa'), ('dehesa', 'Campo de encinas'), ('cigüeña', 'Ave de los campanarios'),
        ('Ayala', 'Escritor del pueblo'), ('feria', 'Fiesta de agosto'), ('castaño', 'Árbol de la sierra'), ('Salomón', 'Islas donde está la otra Guadalcanal'),
    ]]
    def foto(mon):
        for i in items:
            if i['kind'] == 'lugar' and i['attrs']['monumento'] == mon:
                return i['id']
        return None
    facts = [
        fact('¿En qué comarca está Guadalcanal?', 'Sierra Norte de Sevilla', ['Campiña de Sevilla', 'Aljarafe', 'Vega del Guadalquivir'], 1, 'Está en la Sierra Norte, dentro del Parque Natural.'),
        fact('¿Entre qué dos sierras se asienta el pueblo?', 'Sierra del Agua y Sierra del Viento', ['Sierra Morena y Sierra Nevada', 'Sierra de Aracena y Sierra de Cazorla', 'Sierra del Pinar y Sierra de Grazalema'], 2, 'Guadalcanal queda entre la Sierra del Agua y la Sierra del Viento.', foto('Vista del pueblo')),
        fact('¿De qué lengua viene el nombre de Guadalcanal?', 'Del árabe', ['Del latín', 'Del griego', 'Del portugués'], 2, 'Viene del árabe wādī al-qanāl.'),
        fact('¿Qué orden militar reconquistó Guadalcanal en 1241?', 'La Orden de Santiago', ['La Orden de Calatrava', 'La Orden de Alcántara', 'La Orden del Temple'], 2, 'Desde entonces perteneció a la Orden de Santiago.'),
        fact('¿Qué metal se sacaba de las famosas minas de Guadalcanal en el siglo XVI?', 'Plata', ['Oro', 'Cobre', 'Hierro'], 1, 'Las minas de plata fueron de las más ricas de su tiempo.', foto('Plano de las minas')),
        fact('¿Qué banqueros alemanes explotaron las minas de plata?', 'Los Fugger', ['Los Médici', 'Los Rothschild', 'Los Welser'], 3, 'Los Fugger, banqueros de Carlos V, las financiaron.'),
        fact('¿En qué archipiélago está la isla que lleva el nombre del pueblo?', 'Islas Salomón', ['Islas Filipinas', 'Islas Marianas', 'Islas Canarias'], 1, 'En 1568 Pedro de Ortega Valencia, natural del pueblo, le dio nombre a la isla.'),
        fact('¿Quién bautizó la isla de Guadalcanal en 1568?', 'Pedro de Ortega Valencia', ['Álvaro de Mendaña', 'Juan Sebastián Elcano', 'Hernán Cortés'], 2, 'Iba en la expedición de Álvaro de Mendaña.'),
        fact('¿Qué escritor y político nació en Guadalcanal?', 'Adelardo López de Ayala', ['Gustavo Adolfo Bécquer', 'José Zorrilla', 'Manuel Machado'], 1, 'Dramaturgo y presidente del Congreso.', foto('Monumento a López de Ayala')),
        fact('¿Qué obra escribió Adelardo López de Ayala?', 'El tanto por ciento', ['Don Juan Tenorio', 'La vida es sueño', 'El alcalde de Zalamea'], 2, 'La estrenó en 1861.', foto('Monumento a López de Ayala')),
        fact('¿Qué cargo ocupó López de Ayala en 1878?', 'Presidente del Congreso', ['Alcalde de Sevilla', 'Ministro de Hacienda', 'Director de la Real Academia'], 3, 'Fue presidente del Congreso de los Diputados.'),
        fact('¿Qué guitarrista flamenco nació en Guadalcanal?', 'Vicente Amigo', ['Paco de Lucía', 'Tomatito', 'Manolo Sanlúcar'], 2, 'Vicente Amigo nació en Guadalcanal, aunque creció en Córdoba.'),
        fact('¿A qué Virgen se dedica la romería de Guadalcanal?', 'Virgen de Guaditoca', ['Virgen del Rocío', 'Virgen de la Cabeza', 'Virgen de Setefilla'], 1, 'La ermita de Guaditoca está a unos 11 km del pueblo.', foto('Virgen de Guaditoca')),
        fact('¿Qué dulce de miel es típico de Guadalcanal?', 'Los gañotes', ['Los pestiños', 'Los polvorones', 'Las torrijas'], 2, 'Los gañotes son un dulce frito bañado en miel.'),
        fact('¿Cuál es el monumento civil más antiguo de la comarca?', 'La Almona', ['El Ayuntamiento', 'El Hospital de los Milagros', 'La estación'], 2, 'La Almona data de 1307.', foto('La Almona')),
        fact('¿En qué plaza está la Iglesia de la Asunción?', 'Plaza de España', ['Plaza Mayor', 'Plaza de la Constitución', 'Plaza del Ayuntamiento'], 2, 'La Asunción preside la Plaza de España.', foto('Iglesia de la Asunción')),
        fact('¿De qué estilo es la Iglesia de Santa Ana?', 'Mudéjar', ['Barroco', 'Románico', 'Neoclásico'], 2, 'Es mudéjar, de finales del siglo XV.', foto('Iglesia de Santa Ana')),
        fact('¿A qué distancia de Sevilla está Guadalcanal, más o menos?', 'Unos 80 km', ['Unos 20 km', 'Unos 150 km', 'Unos 250 km'], 2, 'Está a unos 80 km al norte de Sevilla.'),
        fact('¿Cuándo es la feria de Guadalcanal?', 'A finales de agosto', ['En abril', 'En Navidad', 'En mayo'], 2, 'La feria se celebra la última semana de agosto.'),
        fact('¿Cuántos habitantes tiene Guadalcanal, aproximadamente?', 'Unos 2.500', ['Unos 500', 'Unos 10.000', 'Unos 25.000'], 3, 'Según el padrón de 2025, 2.544 habitantes.'),
        fact('¿A qué altitud está el pueblo, más o menos?', 'Unos 660 metros', ['Unos 50 metros', 'Unos 1.500 metros', 'Unos 2.000 metros'], 3, 'Guadalcanal está a 662 metros sobre el nivel del mar.'),
    ]
    return {
        'id': 'guadalcanal', 'version': 1, 'theme': 'guadalcanal', 'title': 'Guadalcanal', 'items': items,
        'relations': [
            {'q': '¿Qué lugar de Guadalcanal es este?', 'kind': 'lugar', 'attr': 'monumento', 'img': True},
            {'q': '¿De qué siglo es {monumento}?', 'kind': 'lugar', 'attr': 'siglo', 'img': True},
            {'q': '¿Qué es lo que se ve en la foto?', 'kind': 'lugar', 'attr': 'tipo', 'img': True},
            {'q': '¿En qué año? {label}', 'kind': 'hito', 'attr': 'año'},
            {'match': 'Une cada lugar con su siglo', 'kind': 'lugar', 'attr': 'siglo'},
            {'match': 'Une cada hecho con su año', 'kind': 'hito', 'attr': 'año'},
            {'intruder': '{value}', 'intruderQ': '¿Cuál no es del mismo tipo que los demás?', 'kind': 'lugar', 'attr': 'es'},
        ],
        'classify': [
            {'q': '¿Qué es cada lugar?', 'kind': 'lugar', 'attr': 'tipo', 'values': ['iglesia', 'convento', 'ermita', 'edificio civil', 'fuente', 'paisaje', 'imagen religiosa']},
        ],
        'chrono': [
            {'q': 'Ordena estos hechos de la historia de Guadalcanal', 'kind': 'hito', 'attr': 'año', 'older': '¿Qué ocurrió antes?', 'scale': 1.5},
        ],
        'words': words, 'sentences': [], 'facts': facts,
    }


def main():
    packs = [pack_lenguaje(), pack_guadalcanal(), pack_semanasanta(), pack_betis(), pack_pintura(), pack_cine()]
    os.makedirs(os.path.join(OUT, 'packs'), exist_ok=True)
    man = {'version': VERSION, 'packs': []}
    for p in packs:
        fn = p['id'] + '.json'
        ids = [i['id'] for i in p.get('items', [])]
        dup = [k for k, v in Counter(ids).items() if v > 1]
        assert not dup, ('ids repetidos', dup)
        with open(os.path.join(OUT, 'packs', fn), 'w', encoding='utf-8') as fh:
            json.dump(p, fh, ensure_ascii=False, separators=(',', ':'))
        man['packs'].append({'id': p['id'], 'version': p['version'], 'file': fn, 'title': p['title']})
        n_img = sum(1 for i in p.get('items', []) if i.get('img'))
        print(f"{p['id']:12s} items={len(p.get('items', [])):4d} imágenes={n_img:4d} hechos={len(p.get('facts', []))}")
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as fh:
        json.dump(man, fh, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
