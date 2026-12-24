# Prepara una entrega: escribe en sw.js la marca de la versión, que es lo que hace que los móviles vean que hay una nueva.
# Uso: python3 tools/sellar.py             (después del último cambio y antes de publicar)
#      python3 tools/sellar.py --comprobar  (no escribe nada: falla si la marca no corresponde a los archivos)
#
# La marca es el número de js/version.js y un resumen de todos los archivos de la app, así que cambia siempre que cambia
# alguno. El contenido (content/), los sonidos (audio/) y la música (musica/) van aparte y no cuentan. Los personajes (gente/) y los sonidos del pueblo
# (ambiente/) llevan cada uno su propia marca.
import glob, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINEA = re.compile(r"^const VERSION = '([^']*)';", re.M)


def main():
    leer = lambda f: open(os.path.join(ROOT, f), 'rb').read()
    sw = leer('sw.js').decode()
    lista = lambda n: [f for f in re.findall(r"'([^']+)'", re.search(rf'^const {n} = \[(.*?)^\];', sw, re.M | re.S).group(1)) if f != './']
    files, aparte = lista('FILES'), {'GENTE': lista('PERSONAS'), 'AMBIENTE': lista('SONIDOS')}
    otros = sum(aparte.values(), [])
    faltan = [f for f in files + otros if not os.path.isfile(os.path.join(ROOT, f))]
    if faltan:
        sys.exit('sw.js nombra archivos que no existen: ' + ', '.join(faltan))
    hay = [os.path.relpath(f, ROOT).replace(os.sep, '/') for p in ('js/**/*.js', 'css/*.css', 'fonts/*.woff2', 'icons/**/*', 'gente/*', 'ambiente/*') for f in glob.glob(os.path.join(ROOT, p), recursive=True) if os.path.isfile(f)]
    sobran = sorted(set(hay) - set(files) - set(otros))
    if sobran:
        sys.exit('Faltan en las listas de sw.js (sin ellos la app no funcionaría sin conexión): ' + ', '.join(sobran))
    num = re.search(r"VERSION = '([\d.]+)'", leer('js/version.js').decode()).group(1)
    novedades = re.search(rf"^ *\{{ v: '{re.escape(num)}', cosas: \[(.*)", leer('js/novedades-datos.js').decode(), re.M)
    if not novedades:
        sys.exit(f'Faltan las novedades de la versión {num}: escríbelas arriba del todo en js/novedades-datos.js (el formato está explicado allí). Si no trae nada que se note, cosas: []')
    if novedades.group(1).startswith(']'):
        print(f'Aviso: la versión {num} no lleva novedades. Al actualizar saldrá solo una línea.')
    antes = sw
    for caja, nombres in aparte.items():
        p = hashlib.sha256()
        for f in sorted(nombres):
            p.update(f.encode() + b'\0' + leer(f))
        sw = re.sub(rf"^const {caja} = '(nuria-\w+-)[^']*';", lambda m: f"const {caja} = '{m.group(1)}{p.hexdigest()[:10]}';", sw, flags=re.M)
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
