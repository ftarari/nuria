# Los personajes: de dónde salen y cómo se rehacen

Estos programas fabrican lo que hay en `gente/`: `cuerpos.bin` (cuerpo, formas y prendas en tres tamaños), `andares.bin`
(movimientos) y las texturas `.webp`. La app no los necesita: solo hacen falta para añadir o cambiar una prenda, un peinado o un movimiento.

## Fuentes

Se guardan fuera del repositorio, en `~/gente/fuentes` (o donde diga `GENTE_FUENTES`):

| Carpeta | Qué es | De dónde |
| --- | --- | --- |
| `MHD/` | Cuerpo, ropa, pelo y pieles de MakeHuman. **CC0** | `usr/share/makehuman/data` dentro de `makehuman-data_1.1.1-1.2_all.deb`, en old-releases.ubuntu.com/ubuntu/pool/universe/m/makehuman/ |
| `MPD/` | Formas del cuerpo y pesos de los huesos. **CC0** | `src/mpfb/data` de github.com/makehumancommunity/mpfb2 |
| `bvh/` | 100STYLE: formas de andar y posturas. **CC BY 4.0**, de Ian Mason, Sebastian Starke y Taku Komura | `python baja_andares.py` (zenodo.org/records/8127870) |
| `cmu/` | Charlas y posturas sentadas: 13_04, 13_05, 14_30, 14_31, 18_08, 19_08. Uso libre citando mocap.cs.cmu.edu y la ayuda EIA-0196217 de la NSF | Base de movimientos de la Universidad Carnegie Mellon, en BVH |

Los trajes de flamenca y de nazareno, la mantilla, el mantón, las faldas, los sombreros, los peinados cortos y las telas se generan aquí.

## Rehacerlo todo

    pip install numpy scipy pillow
    npm install                # meshoptimizer, para aligerar las mallas
    ./todo.sh                  # o solo una parte: ./todo.sh cuerpos

Después, `python3 tools/sellar.py` escribe en `sw.js` la marca de `gente/`; si ha cambiado, los móviles vuelven a descargar esa carpeta.

| Programa | Qué hace |
| --- | --- |
| `arma.py`, `reposo.py`, `huesos.py`, `mh.py` | El maniquí: cuerpo aligerado, huesos, pesos y la postura de partida, con los brazos caídos |
| `formas.py` | Lo que se puede cambiar del cuerpo y de la cara |
| `ropa.py`, `piezas1.py`, `piezas2.py`, `piezas3.py` | Las prendas: las de MakeHuman, las faldas y gorros propios, y los trajes de fiesta con sus complementos |
| `peinados.py`, `piezas4.py`, `piezas5.py`, `adornos.py` | Los peinados, la ropa, el calzado y los complementos de la 7.x, todos hechos aquí |
| `mapas.py`, `texturas.py`, `texturas3.py`, `texturas4.py` | Las texturas |
| `andares.py`, `ciclos.py`, `posturas.py`, `empaca_andares.py` | De los movimientos grabados a un paso que se repite sin salto, y las posturas |
| `pisa.mjs` | Afina los andares: deja quieto el pie que apoya y rebaja lo exagerado. Lee `andares-crudo.bin` y escribe `gente/andares.bin` |
| `empaqueta.py` | Lo junta todo en `cuerpos.bin` |

## Los andares, en dos pasos

`empaca_andares.py` deja `andares-crudo.bin` aquí, en `tools/gente/`: el movimiento tal como sale de las grabaciones. `pisa.mjs` lo
convierte en `gente/andares.bin`, que es el que usa la app, y no necesita las grabaciones: para cambiar un retoque basta con

    node pisa.mjs andares-crudo.bin ../../gente/andares.bin

Qué hace, por este orden, con cada forma de andar:

1. Los retoques de `RETOQUES` (brazos del natural, «Con prisa», «Orgulloso», «Garboso», «A zancadas» y «Despreocupado»): ahí se cambia el estilo.
2. Ajusta la zancada (`L`) a lo que avanzan de verdad las piernas del personaje; con la de la grabación el suelo corría entre un 1 y un 6 % de más.
3. Mientras un pie apoya, recoloca el tobillo para que el punto que toca el suelo no se mueva, y muslo y pantorrilla lo siguen.
   Se hace con ocho cuerpos (`CUERPOS`: mujer, hombre, altos, bajos y niños) y se guarda la media, porque el archivo es uno para todos.
4. Lo guarda con 12 armónicos en vez de 8. La app no cambia: `js/gente-andares.js` saca el número del archivo.

Usa las medidas de `gente/cuerpos.bin`, así que `todo.sh` lo ejecuta al final y lo repite si cambian los cuerpos. Un archivo ya
afinado lleva la marca `pisa` en la cabecera y no se puede volver a pasar: siempre se parte del crudo.

Una prenda nueva necesita además su ficha en `js/personajes-datos.js` (editor) y, si lleva varias piezas, en `js/gente-fichas.js`.
