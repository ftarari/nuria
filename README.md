# NURiA

Retos mentales diarios para el móvil: lenguaje, memoria y percepción visual, atención y razonamiento, y coordinación.
Seis ambientaciones (Guadalcanal, Semana Santa de Sevilla, Real Betis, pintura española e italiana, cine clásico y música)
ponen las imágenes y las palabras. Los temas son solo ambientación: todo se resuelve con lo que hay en pantalla,
nunca hace falta saber nada de antemano.

- Misión diaria de unos 10 minutos, modo libre sin límite y una sección de juegos para elegir.
- Se maneja como una app del móvil: barra de pestañas abajo (Inicio, Juegos, Progreso, Ajustes), cabecera fija, páginas que se pasan deslizando y hojas que suben desde abajo. Cada pantalla y cada reto se ajustan al alto del móvil para no tener que desplazar la página.
- La dificultad va del 1 al 10 y se ajusta sola: sube deprisa cuando los retos salen bien y baja con suavidad cuando cuestan. Cada día empieza con un pequeño calentamiento, un par de niveles por debajo de lo que salió bien la última vez. En el modo libre se elige el nivel al entrar, y en los juegos se cambia tocando «Nivel» durante la partida. Cada juego recuerda su propio nivel.
- Sin cronómetros ni cuentas atrás. El tiempo jugado solo se ve si se activa en Ajustes.
- Cada reto da monedas de plata para construir un pueblo de la sierra en 3D, ambientado en Guadalcanal. Nada se pierde ni se estropea.
- Funciona sin conexión una vez abierta por primera vez (se instala como una app desde el navegador).
- Las estadísticas y el pueblo se guardan solo en el móvil. La app no envía datos a ningún sitio.
- En Ajustes → Copia de seguridad se puede guardar todo el progreso en un archivo y recuperarlo en otro móvil.
- Juegos con sonido (grupo «Música»). En Ajustes → Sonido se puede elegir «Sin sonido»: entonces no salen en la misión ni en el modo libre y se ocultan en Juegos. Si sale uno cuando no se puede oír, «Ahora no puedo oírlo» lo cambia por otro.
- Botón «Salir» en la pantalla principal. En Android cierra la app, y el gesto «Atrás» vuelve a la pantalla anterior (durante un reto pregunta antes de parar). En iPhone, Apple no deja que una app web se cierre sola, así que el botón explica cómo salir.

## Juegos

| Grupo | Juegos |
| --- | --- |
| Palabras | Palabra escondida, Tablero de palabras, Atril de letras, Letras vecinas, Crucigrama breve, Cuatro grupos, Sopa de letras |
| Fichas y lógica | Fichas gemelas, Azulejos en hilera, Solitario tranquilo, Escalera de letras, Cuadro de símbolos, Mosaico escondido, Caminos de colores, Bloques que encajan |
| Con cuadros e imágenes | Las diferencias, Colorear por números, Cuadro deslizante, Puzle, Parejas |
| Música | Eco de campanas, Toca la melodía, Palmas a compás, Campanas en orden, Parejas de sonidos, ¿Cuál suena distinto? |

Son juegos propios, con mecánicas de juegos casuales conocidos pero con diseño, nombres y reglas de NURiA.

Los sonidos de los juegos de música no son grabaciones: se fabrican en el propio móvil con Web Audio
(`js/sintes.js` y `js/sonido.js`), así que no ocupan espacio, funcionan sin conexión y no tienen derechos de autor.
Las melodías de «Toca la melodía» y «¿Cuál suena distinto?» (`js/melodias.js`) son todas de dominio público:
populares o de autores fallecidos hace más de 80 años.

## El pueblo

Una maqueta en 3D con la sierra, olivares, dehesa y una charca, y en el centro un pueblo de 10 × 10 solares que crece
con las monedas de plata. Hay 25 construcciones en cuatro grupos (casas, campo, pueblo, calles y jardines) que se
desbloquean según los vecinos. Se gira con un dedo, se acerca pellizcando y cada edificio se puede girar, mover o quitar
(quitar devuelve todas las monedas). La luz sigue la hora del día y se puede cambiar. Los vecinos pasean por las calles,
sale humo de las chimeneas y hay cigüeñas en la torre. Todo funciona sin conexión.

## Cómo está hecha

Es una web estática (HTML, CSS y JavaScript, sin compilación; la única librería, three.js, va incluida en `js/lib/`) publicada con GitHub Pages.

| Carpeta | Contenido |
| --- | --- |
| `index.html`, `css/`, `js/` | La aplicación |
| `js/ex/` | Los ejercicios y juegos, por familias (`js/ex/musica.js`: los seis juegos de música) |
| `js/sintes.js`, `js/sonido.js`, `js/melodias.js` | Síntesis de los instrumentos, motor de sonido y melodías de dominio público |
| `js/pueblo.js`, `js/pueblo3d.js`, `js/pueblo-modelos.js` | El pueblo: datos y pantalla, escena 3D y modelos de los edificios |
| `js/lib/three.min.js` | [three.js](https://threejs.org) r187 (licencia MIT, ver `js/lib/three.LICENSE.txt`), reducido a lo que usa el pueblo |
| `fonts/` | Tipografías [Fraunces](https://github.com/undercasetype/Fraunces) (títulos) y [Figtree](https://github.com/erikdkennedy/figtree) (texto), con licencia SIL Open Font License 1.1 (ver `fonts/OFL-*.txt`) |
| `content/` | Paquetes de contenido (`manifest.json` y `packs/*.json`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalación y uso sin conexión |
| `tools/` | Scripts que generan el contenido y los iconos |

## Contenido

Los paquetes de `content/packs/` se generan con `python3 tools/build_content.py` a partir de los datos revisados
de `tools/data/` (y de consultas a Wikidata guardadas en `tools/data/wikidata/`). Para publicar contenido nuevo
basta con cambiar los datos, subir el número de versión del paquete y volver a generar: el botón
«Actualizar contenido» de la app descarga solo los paquetes que hayan cambiado.

En el tema «Música» las canciones, coplas y marchas aparecen solo por su título, su autor y su año:
la app no reproduce letras ni melodías que tengan derechos.

Las imágenes son de Wikimedia Commons, de dominio público o con licencia libre. La app las descarga la primera vez
y las guarda en el móvil. La autoría y la licencia de cada una se pueden ver en Ajustes → Contenido y créditos → Créditos.

El diccionario de los juegos de palabras (`content/packs/diccionario.json`) se ha hecho con la lista de frecuencias
de [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0), filtrada con el diccionario ortográfico RLA-ES
de LibreOffice. Por eso ese paquete se distribuye con la misma licencia CC BY-SA 4.0.

## Publicar

En GitHub: Settings → Pages → «Deploy from a branch» → rama `main`, carpeta `/ (root)`.
