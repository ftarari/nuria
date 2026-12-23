# Prepara una entrega: escribe en sw.js la marca de la versión, que es lo que hace que los móviles vean que hay una nueva.
# Uso: python3 tools/sellar.py             (después del último cambio y antes de publicar)
#      python3 tools/sellar.py --comprobar  (no escribe nada: falla si la marca no corresponde a los archivos)
#
# La marca es el número de js/version.js y un resumen de todos los archivos de la app, así que cambia siempre que cambia
# alguno. El contenido (content/) y los sonidos (audio/) van aparte y no cuentan. Los personajes (gente/) llevan su propia marca.
import glob, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINEA = re.compile(r"^const VERSION = '([^']*)';", re.M)
GENTE = re.compile(r"^const GENTE = 'nuria-gente-([^']*)';", re.M)


def main():
    leer = lambda f: open(os.path.join(ROOT, f), 'rb').read()
    sw = leer('sw.js').decode()
    lista = lambda n: [f for f in re.findall(r"'([^']+)'", re.search(rf'^const {n} = \[(.*?)^\];', sw, re.M | re.S).group(1)) if f != './']
    files, personas = lista('FILES'), lista('PERSONAS')
    faltan = [f for f in files + personas if not os.path.isfile(os.path.join(ROOT, f))]
    if faltan:
        sys.exit('sw.js nombra archivos que no existen: ' + ', '.join(faltan))
    hay = [os.path.relpath(f, ROOT).replace(os.sep, '/') for p in ('js/**/*.js', 'css/*.css', 'fonts/*.woff2', 'icons/*', 'gente/*') for f in glob.glob(os.path.join(ROOT, p), recursive=True)]
    sobran = sorted(set(hay) - set(files) - set(personas))
    if sobran:
        sys.exit('Faltan en las listas de sw.js (sin ellos la app no funcionaría sin conexión): ' + ', '.join(sobran))
    p = hashlib.sha256()
    for f in sorted(personas):
        p.update(f.encode() + b'\0' + leer(f))
    gente, antes = p.hexdigest()[:10], sw
    sw = GENTE.sub(f"const GENTE = 'nuria-gente-{gente}';", sw)
    num = re.search(r"VERSION = '([\d.]+)'", leer('js/version.js').decode()).group(1)
    h = hashlib.sha256(LINEA.sub('', sw).replace('\r\n', '\n').encode())
    for f in sorted(files):
        b = leer(f)
        h.update(f.encode() + b'\0' + (b if f.endswith(('.woff2', '.png')) else b.replace(b'\r\n', b'\n')))
    marca = f'v{num}-{h.hexdigest()[:10]}'
    if LINEA.search(sw).group(1) == marca and sw == antes:
        print('Marca correcta:', marca)
    elif '--comprobar' in sys.argv:
        sys.exit('La marca de sw.js no corresponde a los archivos: hay que ejecutar python3 tools/sellar.py')
    else:
        with open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(LINEA.sub(f"const VERSION = '{marca}';", sw))
        print('Marca nueva:', marca)


if __name__ == '__main__':
    main()
