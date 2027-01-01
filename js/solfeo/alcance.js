// Hasta dónde llega cada juego de música, y cada clase de práctica, con las lecciones que se llevan hechas en la Sala de música. Manda
// cuando el juego no lo ha elegido Nuria: en la misión de cada día, en los juegos al azar y en los encargos nuevos de los vecinos. Sin
// lecciones no sale ninguno de música, y después van entrando, y subiendo, según se avanza en el curso. Lo que elige ella (en Juegos, en
// «Jugar» y en «Practicar») se puede hacer siempre y en cualquier nivel: ahí solo se avisa de lo que va por delante (medida.js). Un encargo
// ya aceptado sigue en pie aunque pida uno al que no se llega.
import { get, nivelDeSalida } from '../store.js';

// [hasta qué nivel del juego, lecciones que hacen falta (su id, en lecciones.js y etapa2.js a etapa6.js)], sumando las de las líneas de antes.
// Los de leer piden las notas y los signos que salen en ese nivel; «Palmas a compás», sus figuras; en los de oído, la partitura solo
// acompaña, y basta con saber que lo agudo se escribe más arriba. Un juego nuevo con sonido necesita aquí su línea.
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
// Lo mismo para «Practicar» (practica.js): las lecciones en las que se ve todo lo que sale en ese nivel (notas, figuras, compases, lo que
// lleva la clave) y, si no se entiende sin más, cómo se hace el ejercicio
const PRACTICA = {
  notas: [[1, 'pentagrama clave misi docentral'], [2, 'agudas'], [4, 'graves'], [6, 'corrido'], [7, 'alteraciones sosclave bemclave'], [8, 'claves']],
  cantar: [[2, 'pentagrama clave misi docentral graves figuras corcheas compas pasos alteraciones solapasos'], [3, 'terceras'], [4, 'agudas puntillo sosclave bemclave cuartas acorde'], [5, 'anacrusa'], [6, 'ligaduras'], [7, 'becuadro lamenor sensible'], [8, 'semicorcheas']],
  ritmo: [[1, 'figuras compas'], [2, 'corcheas'], [4, 'puntillo'], [5, 'semicorcheas'], [6, 'contratiempo'], [7, 'corpuntillo'], [8, 'sincopa tresillo']],
  oido: [[2, 'compas tonos escala'], [3, 'intervalos terceras'], [4, 'cuartas acorde'], [5, 'lamenor calidades'], [8, 'sextas']],
  dictado: [[2, 'pentagrama clave misi docentral figuras corcheas compas pasos dictado1'], [3, 'agudas alteraciones puntillo terceras dictado2'], [4, 'graves cuartas contratiempo'], [5, 'sosclave bemclave semicorcheas acorde'], [6, 'lamenor seisocho dictado3'], [7, 'corpuntillo sincopa escribeabajo'], [8, 'tresillo']],
  seguir: [[1, 'pentagrama clave misi docentral graves agudas figuras corcheas compas pasos alteraciones puntillo anacrusa frase2'], [2, 'ligaduras sosclave bemclave'], [4, 'frase'], [5, 'milinea'], [7, 'becuadro'], [8, 'semicorcheas']],
};
export const dePractica = (id) => `practica/${id}`; // su clave en alcance(), faltan() y topa()
// Lo que no es de música no tiene tabla, y los encargos de construir ni siquiera tienen juego (clave sin valor): a todo eso se llega siempre
const tabla = (clave = '') => PIDE[clave] || PRACTICA[clave.replace('practica/', '')] || [[10, '']];
export const lecciones = () => get('solfeo', {}).lec || {};
// El nivel más alto al que se puede pedir (0: todavía no puede salir). Los que no son de música, hasta el 10
export function alcance(clave, hechas = lecciones()) {
  let n = 0; for (const [nivel, pide] of tabla(clave)) { if (pide && !pide.split(' ').every((id) => hechas[id])) break; n = nivel; } return n;
}
// Las lecciones que faltan por hacer para llegar a un nivel (sus id): ninguna, si ya se llega
export function faltan(clave, nivel, hechas = lecciones()) {
  const l = []; for (const [n, pide] of tabla(clave)) { l.push(...pide.split(' ').filter((id) => id && !hechas[id])); if (n >= nivel) break; } return l;
}
// Si, al subir solo, el nivel pasaría de lo aprendido: entonces espera a la lección. A quien ya jugaba más alto, porque lo ha elegido, no se le frena
export const topa = (clave, antes, ahora) => { const a = alcance(clave); return Math.round(antes) <= a && Math.round(ahora) > a; };
// Si un vecino lo puede pedir. El encargo abre el juego en el nivel que se lleva en él, que sin haberlo jugado es el de salida: hay que
// llegar por lo menos a ese. Quien ya va por uno más alto lo ha subido jugando por su cuenta
export const alcanza = (clave) => alcance(clave) >= nivelDeSalida(clave);
