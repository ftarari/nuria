// Las partidas que se guardan a medias: el crucigrama, el dibujo de colorear y el puzle. Cada una lleva el nivel con el que se empezó, y al
// seguirla vale por ese, aunque el juego vaya ya por otro. Las de antes de la 13.0 traen el nivel en la escala de diez (no llevan v: 2): se
// pueden acabar y dan sus monedas, pero no mueven el nivel (viejo)
import { get } from './store.js';
import { desde } from './niveles.js';

export function aMedias(juego) {
  const g = get(juego, null); if (!g) return null;
  return g.v === 2 ? g : { ...g, lv: desde(juego, g.lv), viejo: true };
}
