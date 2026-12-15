# NUR iA

Retos mentales diarios para el móvil: lenguaje, memoria y percepción visual, atención y razonamiento, y coordinación,
con cinco temas (Guadalcanal, Semana Santa de Sevilla, Real Betis, pintura española e italiana y cine clásico).

- Misión diaria de unos 10 minutos y modo libre sin límite.
- La dificultad empieza suave cada día y se ajusta sola según cómo van los retos.
- Funciona sin conexión una vez abierta por primera vez (se instala como una app desde el navegador).
- Las estadísticas se guardan solo en el móvil. La app no envía datos a ningún sitio.

## Cómo está hecha

Es una web estática (HTML, CSS y JavaScript, sin dependencias ni compilación) publicada con GitHub Pages.

| Carpeta | Contenido |
| --- | --- |
| `index.html`, `css/`, `js/` | La aplicación |
| `js/ex/` | Los ejercicios, por familias |
| `content/` | Paquetes de contenido (`manifest.json` y `packs/*.json`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalación y uso sin conexión |
| `tools/` | Scripts que generan el contenido y los iconos |

## Contenido

Los paquetes de `content/packs/` se generan con `python3 tools/build_content.py` a partir de los datos revisados
de `tools/data/` (y de consultas a Wikidata guardadas en `tools/data/wikidata/`). Para publicar contenido nuevo
basta con cambiar los datos, subir el número de versión del paquete y volver a generar: el botón
«Actualizar contenido» de la app descarga solo los paquetes que hayan cambiado.

Las imágenes son de Wikimedia Commons, de dominio público o con licencia libre. La app las descarga la primera vez
y las guarda en el móvil. La autoría y la licencia de cada una se pueden ver en Ajustes → Créditos de las imágenes.

## Publicar

En GitHub: Settings → Pages → «Deploy from a branch» → rama `main`, carpeta `/ (root)`.
