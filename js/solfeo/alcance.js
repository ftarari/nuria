// Hasta dónde llega cada juego de música, y cada clase de práctica, con las lecciones que se dominan en la Sala de música. Es el tope de su
// nivel, que sube solo: cada uno va entrando, y subiendo, según se avanza en el curso. Sin lecciones no sale ninguno en la misión, en los
// juegos al azar ni en los encargos; en «Jugar» se puede abrir igual, en el nivel 1, con un aviso de lo que va por delante (medida.js).
import { get } from '../store.js';
import { TOPE, hasta } from '../niveles.js';

// [hasta qué nivel de los diez de antes, lecciones que hacen falta (su id, en lecciones.js y etapa2.js a etapa6.js)], sumando las de las
// líneas de antes. Cada uno de esos diez son cinco de los de ahora, y eso lo sabe niveles.js. Los de leer piden las notas y los signos que
// salen en ese nivel; «Palmas a compás», sus figuras; en los de oído, la partitura solo acompaña, y basta con saber que lo agudo se escribe
// más arriba. Un juego nuevo con sonido necesita aquí su línea.
const PIDE = {
  'parejas:sonidos': [[10, 'pentagrama']],
  escalera: [[3, 'pentagrama'], [6, 'pasos'], [10, 'alteraciones tonos']],
  eco: [[3, 'pentagrama clave misi'], [6, 'pasos'], [10, 'corrido']],
  tocar: [[1, 'pentagrama clave misi docentral'], [2, 'graves'], [4, 'agudas alteraciones'], [7, 'sosclave bemclave becuadro'], [9, 'frase3'], [10, 'frase5']],
  palmas: [[2, 'figuras corcheas compas'], [4, 'puntillo'], [5, 'semicorcheas corpuntillo'], [10, 'contratiempo sincopa']],
  cambiada: [[1, 'pentagrama clave misi docentral figuras pasos'], [2, 'graves corcheas compas'], [4, 'agudas alteraciones'], [5, 'corrido'], [7, 'sosclave bemclave frase3'], [10, 'frase4']],
  revuelta: [[1, 'pentagrama clave misi docentral graves figuras corcheas compas pasos puntillo'], [4, 'agudas alteraciones'], [6, 'dictado1'], [10, 'semicorcheas dictado2']],
};
export const CON_LECCIONES = Object.keys(PIDE);
// Las tablas ya en los cincuenta niveles. Las de «Practicar» las añade practica.js, que es quien sabe lo que sale en cada nivel
const TABLAS = Object.fromEntries(Object.entries(PIDE).map(([clave, t]) => [clave, t.map(([v, pide]) => [hasta(clave, v), pide])]));
export const pideTambien = (clave, tabla) => { TABLAS[clave] = tabla; };
// Lo que no es de música no tiene tabla, y los encargos de construir ni siquiera tienen juego (clave sin valor): a todo eso se llega siempre
const tabla = (clave = '') => TABLAS[clave] || [[TOPE, '']];
// Las lecciones que se dominan: { id: acierto de la mejor vez }
export const lecciones = () => (get('solfeo', {}) || {}).lec || {};
// El nivel más alto al que se puede llegar, de 0 (todavía no puede salir) a 50. Los que no son de música, siempre hasta el 50
export function alcance(clave, hechas = lecciones()) {
  let n = 0; for (const [nivel, pide] of tabla(clave)) { if (pide && !pide.split(' ').every((id) => hechas[id])) break; n = nivel; } return n;
}
// Las lecciones que faltan para llegar a un nivel (sus id): ninguna, si ya se llega
export function faltan(clave, nivel, hechas = lecciones()) {
  const l = []; for (const [n, pide] of tabla(clave)) { l.push(...pide.split(' ').filter((id) => id && !hechas[id])); if (n >= nivel) break; } return l;
}
// Si puede salir: en la misión, al azar o pedido por un vecino
export const alcanza = (clave) => alcance(clave) > 0;
