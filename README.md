# NUR iA

Retos mentales diarios para el móvil: lenguaje, memoria y percepción visual, atención y razonamiento, y coordinación.
Cinco ambientaciones (Guadalcanal, Semana Santa de Sevilla, Real Betis, pintura española e italiana y cine clásico)
ponen las imágenes y las palabras. Los temas son solo ambientación: todo se resuelve con lo que hay en pantalla,
nunca hace falta saber nada de antemano.

- Misión diaria de unos 10 minutos, modo libre sin límite y una sección de juegos para elegir.
- La dificultad empieza suave cada día y se ajusta sola según cómo van los retos. Cada juego recuerda su propio nivel.
- Sin cronómetros ni cuentas atrás. El tiempo jugado solo se ve si se activa en Ajustes.
- Cada reto da monedas de plata para construir un pueblo de la sierra. Nada se pierde ni se estropea.
- Funciona sin conexión una vez abierta por primera vez (se instala como una app desde el navegador).
- Las estadísticas y el pueblo se guardan solo en el móvil. La app no envía datos a ningún sitio.

## Juegos

| Grupo | Juegos |
| --- | --- |
| Palabras | Palabra escondida, Atril de letras, Letras vecinas, Crucigrama breve, Cuatro grupos, Sopa de letras |
| Fichas y lógica | Fichas gemelas, Azulejos en hilera, Solitario tranquilo, Escalera de letras, Cuadro de símbolos, Mosaico escondido, Caminos de colores, Bloques que encajan |
| Con cuadros e imágenes | Las diferencias, Colorear por números, Cuadro deslizante, Puzle, Parejas |

Son juegos propios, con mecánicas de juegos casuales conocidos pero con diseño, nombres y reglas de NUR iA.

## Cómo está hecha

Es una web estática (HTML, CSS y JavaScript, sin dependencias ni compilación) publicada con GitHub Pages.

| Carpeta | Contenido |
| --- | --- |
| `index.html`, `css/`, `js/` | La aplicación |
| `js/ex/` | Los ejercicios y juegos, por familias |
| `js/pueblo.js` | El pueblo |
| `content/` | Paquetes de contenido (`manifest.json` y `packs/*.json`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalación y uso sin conexión |
| `tools/` | Scripts que generan el contenido y los iconos |

## Contenido

Los paquetes de `content/packs/` se generan con `python3 tools/build_content.py` a partir de los datos revisados
de `tools/data/` (y de consultas a Wikidata guardadas en `tools/data/wikidata/`). Para publicar contenido nuevo
basta con cambiar los datos, subir el número de versión del paquete y volver a generar: el botón
«Actualizar contenido» de la app descarga solo los paquetes que hayan cambiado.

Las imágenes son de Wikimedia Commons, de dominio público o con licencia libre. La app las descarga la primera vez
y las guarda en el móvil. La autoría y la licencia de cada una se pueden ver en Ajustes → Créditos.

El diccionario de los juegos de palabras (`content/packs/diccionario.json`) se ha hecho con la lista de frecuencias
de [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0), filtrada con el diccionario ortográfico RLA-ES
de LibreOffice. Por eso ese paquete se distribuye con la misma licencia CC BY-SA 4.0.

## Publicar

En GitHub: Settings → Pages → «Deploy from a branch» → rama `main`, carpeta `/ (root)`.
