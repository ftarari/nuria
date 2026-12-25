// Hasta dónde llega cada juego de música con las lecciones que se llevan hechas en la Sala de música. Cuenta cuando el juego no lo ha
// elegido Nuria: en la misión de cada día, en los juegos al azar y en los encargos nuevos de los vecinos. Sin lecciones no sale ninguno de
// música, y después van entrando, y subiendo, según se avanza en el curso. En Juegos y en la Sala de música se puede jugar siempre a todos y
// en cualquier nivel, y un encargo ya aceptado sigue en pie aunque pida uno al que no se llega.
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
export const lecciones = () => get('solfeo', {}).lec || {};
// El nivel más alto al que se puede pedir (0: todavía no puede salir). Los que no son de música, hasta el 10
export function alcance(clave, hechas = lecciones()) {
  let n = 0; for (const [nivel, pide] of PIDE[clave] || [[10, '']]) { if (pide && !pide.split(' ').every((id) => hechas[id])) break; n = nivel; } return n;
}
// Si un vecino lo puede pedir. El encargo abre el juego en el nivel que se lleva en él, que sin haberlo jugado es el de salida: hay que
// llegar por lo menos a ese. Quien ya va por uno más alto lo ha subido jugando por su cuenta
export const alcanza = (clave) => alcance(clave) >= nivelDeSalida(clave);
