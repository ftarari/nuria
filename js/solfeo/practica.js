// «Practicar»: ejercicios que no se acaban, inventados o sacados del banco de corales. Seis clases, con cincuenta niveles cada una. El nivel
// no se elige: sube y baja según va saliendo, igual que en los juegos (niveles.js), y hasta donde llegan las lecciones que se dominan.
// Cada tanda es como una lección de cuatro o cinco minutos y la hace andar clase.js.
// Cada clase es una lista de tramos: [nombre, cuántos niveles, (f, j) => pasos, lecciones que pide]. f va de 0 a 1 a lo largo del tramo y j
// cuenta sus niveles desde 0. Lo nuevo de un tramo entra poco a poco, mezclado con lo del anterior y algo más despacio, hasta que al final
// es todo suyo y a su velocidad; los tramos que se mezclan solos no llevan esa parte (MEZCLA). Los niveles de cada clase suman 50.
import { pick, shuffle } from '../util.js';
import { puesto, enPuesto } from './pauta.js';
import { VALE } from './frases.js';
import { lo, pon } from './almacen.js';
import { nuevo, mueve } from '../niveles.js';
import { alcance, pideTambien } from './alcance.js';
import { marcha } from './cuenta.js';

const C = (l) => pick(l), CUATRO = [4, 4], TRES = [3, 4], DOS = [2, 4], SEIS = [6, 8];
const de = (a, b) => Array.from({ length: puesto(b) - puesto(a) + 1 }, (x, i) => enPuesto(puesto(a) + i));
const canta = (gen, n = 4, mas = {}) => [{ que: 'entona', gen, n, pulso: 69, ...mas }];
const bach = (banco, mas = {}) => [{ que: 'entona', banco, n: 4, pulso: 60, ...mas }];
// El seis por ocho no sale hasta que se ha visto en su lección
const palmas = (nivel, compases, pulso) => () => Array.from({ length: 5 }, () => { const compas = C(compases.filter((c) => c !== SEIS || lo().lec.seisocho)); return { que: 'ritmo', gen: { nivel, compases: compas === SEIS || compas === CUATRO ? 2 : 3 }, compas, pulso: compas === SEIS ? 50 : pulso }; });
const oido = (...l) => () => l.map(([tipo, n, mas]) => (OIDOS.includes(tipo) ? { que: 'oido', tipo, n, ...mas } : { que: 'intervalos', oir: 1, n, cual: tipo.split(' '), ...mas }));
const OIDOS = ['modo', 'miembro', 'final', 'choca', 'crece', 'compas', 'abajo', 'grado', 'grados'], PASO = { nom: { '2m': 'Semitono', '2M': 'Tono' }, juntas: false };
const dicta = (gen, n, fichas, compas = CUATRO, pulso = 72) => () => [{ que: 'dicta', gen, n, pulso: 72 }, { que: 'dictaritmo', fichas: fichas.split(','), compas, compases: compas === CUATRO ? 1 : 2, n: 2, pulso }];
const notas = (...l) => (f, j) => { const [a, b, n = 16] = l[j]; return [{ que: 'nombre', de: de(a, b), n }]; };
const lee = (...l) => (f, j) => { const [a, b, salto, ritmo = 1, n = 4] = l[j]; return [{ que: 'lee', n, gen: { de: a, a: b, salto, ritmo } }]; };
const clave = (...l) => (f, j) => [{ que: 'altera', de: l[j], n: 10 }, { que: 'lee', n: 2, gen: { arm: C(l[j]), de: 'A3', a: 'D5', salto: 5, ritmo: 2 } }];
const grave = (...l) => (f, j) => { const [a, b, n = 16] = l[j]; return [{ que: 'nombre', clave: 'fa', de: de(a, b), n }, ...(j > 5 ? [{ que: 'altera', de: [-5, -4, -3, 3, 4, 5], n: 6 }] : [])]; };
const para = (mas) => () => [{ que: 'para', n: 5, pulso: 76, ...mas }];
const TODAS = [0, 1, 2, 3];

const BASE = 'pentagrama clave misi docentral', FIG = 'figuras corcheas compas pasos';
export const AREAS = [
  { id: 'notas', n: 'Nombrar notas', d: 'De un vistazo', solo: true, tramos: [
    ['Alrededor del sol', 1, notas(['F4', 'A4', 12]), 'pentagrama clave'],
    ['De mi a si', 2, notas(['E4', 'A4'], ['E4', 'B4']), 'misi'],
    ['Del do al si', 3, notas(['D4', 'B4'], ['C4', 'G4'], ['C4', 'B4']), 'docentral'],
    ['Las graves, con sus rayitas', 4, notas(['B3', 'G4'], ['A3', 'G4'], ['G3', 'E4'], ['G3', 'B4']), 'graves'],
    ['Las agudas', 3, notas(['G4', 'C5'], ['G4', 'D5'], ['G4', 'E5']), 'agudas'],
    ['Toda tu voz, del sol grave al mi agudo', 3, notas(['C4', 'E5'], ['G3', 'E5'], ['G3', 'E5', 20]), ''],
    ['Renglones enteros, por pasos', 4, lee(['C4', 'G4', 2, 1, 3], ['C4', 'A4', 2], ['B3', 'B4', 2], ['B3', 'C5', 2, 2]), `${FIG} corrido`],
    ['Renglones enteros, con saltos', 6, lee(['C4', 'B4', 3], ['B3', 'C5', 3, 2], ['A3', 'C5', 4, 2], ['A3', 'D5', 4, 2], ['G3', 'D5', 5, 2], ['G3', 'E5', 6, 2]), ''],
    ['Con sostenidos en la clave', 5, clave([1], [1, 2], [2, 3], [1, 2, 3], [2, 3, 4]), 'alteraciones sosclave'],
    ['Con bemoles en la clave', 5, clave([-1], [-1, -2], [-2, -3], [-1, -2, -3], [-2, -3, -4]), 'bemclave'],
    ['Con lo que haya en la clave', 4, clave([-1, 1], [-2, -1, 1, 2], [-3, -2, 2, 3], [-4, -3, 3, 4]), ''],
    ['En clave de fa', 10, grave(['E3', 'G3', 12], ['D3', 'A3'], ['D3', 'B3'], ['C3', 'B3'], ['C3', 'C4'], ['B2', 'C4'], ['A2', 'C4', 12], ['G2', 'G3', 12], ['G2', 'C4', 12], ['G2', 'C4', 16]), 'claves'],
  ] },
  { id: 'cantar', n: 'Leer y cantar', d: 'Melodías que no has oído nunca', tramos: [
    ['Por pasos, del do al sol', 7, (f, j) => canta({ de: 'C4', a: ['F4', 'F4', 'G4', 'G4', 'G4', 'A4', 'A4'][j], compases: 2, salto: 2, ritmo: 1 }, 4, { nombres: j < 5 }), `${BASE} graves ${FIG} alteraciones solapasos`],
    ['Por pasos, con corcheas', 7, () => canta({ arm: [0, 0, 1, -1], de: 'B3', a: 'A4', compases: 2, salto: 2, ritmo: 2 }), ''],
    ['Con terceras', 6, () => canta({ arm: [0, 1, -1], compas: [CUATRO, TRES], de: 'B3', a: 'B4', compases: 2, salto: 3, quiero: 3, ritmo: 2 }), 'terceras'],
    ['Con saltos del acorde', 6, () => canta({ arm: [0, 1, 2, -1, -2], compas: [CUATRO, TRES], de: 'A3', a: 'C5', compases: 2, salto: 5, acorde: true, quiero: [3, 4, 5], ritmo: 3 }), 'agudas puntillo sosclave bemclave cuartas acorde'],
    ['Bach, para empezar', 6, () => bach([1, 2]), 'anacrusa'],
    ['Bach, algo más movido', 6, () => bach([3, 4]), 'ligaduras'],
    ['En menor', 6, () => [...canta({ modo: 'm', arm: [0, 1, -1, -2], de: 'A3', a: 'B4', compases: 2, salto: 4, ritmo: 3 }, 2), ...bach(5, { n: 2 })], 'becuadro lamenor sensible'],
    ['Bach, sin rebajas', 6, () => bach([6, 7, 8], { pulso: 54 }), 'semicorcheas'],
  ] },
  { id: 'ritmo', n: 'Ritmos', d: 'Palmear lo que está escrito', tramos: [
    ['Negras y blancas', 3, palmas(1, [CUATRO], 72), 'figuras'], ['Negras y blancas, también de tres en tres', 3, palmas(1, [CUATRO, TRES], 76), 'compas'], ['Corcheas', 6, palmas(2, [CUATRO, TRES, DOS], 69), 'corcheas'],
    ['Con puntillo', 6, palmas(3, [CUATRO, TRES], 69), 'puntillo'], ['Con silencios', 6, palmas(4, [CUATRO, TRES, SEIS], 66), ''], ['Semicorcheas', 7, palmas(5, [CUATRO, DOS], 56), 'semicorcheas'],
    ['A contratiempo', 6, palmas(6, [CUATRO, TRES, SEIS], 58), 'contratiempo'], ['Corchea con puntillo', 6, palmas(7, [CUATRO, DOS, TRES], 60), 'corpuntillo'], ['Síncopas y tresillos', 7, palmas(8, [CUATRO, TRES, DOS], 60), 'sincopa tresillo'],
  ] },
  { id: 'oido', n: 'Oído', d: 'Reconocer lo que suena', tramos: [
    ['Sube, baja o se repite', 4, () => [{ que: 'mueve', n: 10, de: de('D4', 'B4') }], 'pentagrama'],
    ['El dibujo de lo que suena', 4, () => [{ que: 'dibujo', n: 8 }], 'pasos'],
    ['Dónde descansa y cómo se cuenta', 5, oido(['final', 5], ['compas', 4], ['crece', 3]), 'compas tonos escala'],
    ['Semitonos y tonos', 6, oido(['2m 2M', 7, PASO], ['grado', 5]), ''],
    ['Segundas y terceras', 6, oido(['2M 3M', 6, { nom: { '2M': 'Segunda', '3M': 'Tercera' } }], ['abajo', 5]), 'intervalos terceras'],
    ['Cuartas, quintas y acordes', 6, oido(['4J 5J', 6], ['miembro', 6]), 'cuartas acorde'],
    ['Mayor o menor', 6, oido(['modo', 6], ['3m 3M', 6]), 'lamenor calidades'],
    ['Hasta la octava', 5, oido(['3M 5J 6M 8J', 8], ['choca', 4]), 'sextas'],
    ['Todos los grados', 4, oido(['grados', 7], ['2m 2M 3m 3M', 6]), ''],
    ['Todos los intervalos', 4, oido(['3m 3M 4J 5J 6m 6M', 9], ['grados', 5]), ''],
  ] },
  { id: 'dictado', n: 'Dictado', d: 'Escribir lo que oyes', tramos: [
    ['Un compás, por pasos', 7, (f, j) => dicta({ de: 'C4', a: j < 3 ? 'F4' : 'G4', compases: 1, salto: 2 }, 3, j < 2 ? 'q,h' : 'q,h,e e')(), `${BASE} ${FIG} dictado1`],
    ['Dos compases, por pasos', 7, dicta({ de: 'C4', a: 'A4', compases: 2, salto: 2 }, 2, 'q,h,e e,r:q'), ''],
    ['Con terceras y puntillos', 6, dicta({ arm: [0, 1, -1], de: 'C4', a: 'C5', compases: 2, salto: 3, ritmo: 2 }, 2, 'q,h,e e,q. e'), 'agudas alteraciones puntillo terceras dictado2'],
    ['Con cuartas y contratiempos', 6, dicta({ arm: [0, 1, -1], de: 'B3', a: 'C5', compases: 2, salto: 4, ritmo: 2, quiero: 4 }, 2, 'q,e e,r:e e,q. e'), 'graves cuartas contratiempo'],
    ['Saltos del acorde y semicorcheas', 6, dicta({ arm: [1, 2, -1, -2], de: 'A3', a: 'C5', compases: 2, salto: 5, acorde: true, ritmo: 3 }, 2, 'q,e e,s s s s,e s s', DOS, 58), 'sosclave bemclave semicorcheas acorde'],
    ['En menor y en seis por ocho', 6, dicta({ modo: 'm', menor: 'natural', arm: [0, 1, -1], de: 'A3', a: 'C5', compases: 2, salto: 4, ritmo: 3 }, 2, 'q.,e e e,q e', SEIS, 52), 'lamenor seisocho dictado3'],
    ['Dos voces: escribir la de abajo', 6, () => [{ que: 'dicta', banco: [1, 2, 3], voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 66 }, { que: 'dictaritmo', fichas: ['q', 'e e', 'e. s', 'e q e'], n: 2, pulso: 63 }], 'corpuntillo sincopa escribeabajo'],
    ['Dos voces y ritmos difíciles', 6, () => [{ que: 'dicta', banco: 4, voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 63 }, { que: 'dictaritmo', fichas: ['q', 'e e', 'e3 e3 e3', 'e q e', 'e. s', 's s s s'], compases: 2, n: 2, pulso: 60 }], 'tresillo'],
  ] },
  { id: 'seguir', n: 'Seguir la partitura', d: 'Saber siempre por dónde va', tramos: [
    ['Tu línea sola', 8, para({ banco: [1, 2] }), `${BASE} graves agudas ${FIG} alteraciones puntillo anacrusa frase2`],
    ['Tu línea sola, más movida', 6, para({ banco: [3, 4] }), 'ligaduras sosclave bemclave'],
    ['Con la soprano', 6, para({ banco: [1, 2], voces: [0, 1] }), 'frase'],
    ['Con la soprano, más movida', 6, para({ banco: [3, 4], voces: [0, 1] }), ''],
    ['Las cuatro voces', 6, para({ banco: [1, 2], voces: TODAS }), 'milinea'],
    ['Las cuatro voces, más movidas', 6, para({ banco: [3, 4, 5], voces: TODAS }), ''],
    ['Las cuatro, y tu voz como las demás', 6, para({ banco: [4, 5, 6], voces: TODAS, otras: 1, pulso: 80 }), 'becuadro'],
    ['Las cuatro, deprisa', 6, para({ banco: [6, 7, 8], voces: TODAS, otras: 1, pulso: 92 }), 'semicorcheas'],
  ] },
];
export const area = (id) => AREAS.find((a) => a.id === id);
export const claveDe = (id) => `practica/${id}`; // la suya en alcance.js
for (const a of AREAS) { let n = 0; pideTambien(claveDe(a.id), a.tramos.map((t) => [(n += t[1]), t[3]])); }

// En qué tramo cae un nivel, y por dónde va de él
function sitio(a, n) { let ini = 0; for (let i = 0; i < a.tramos.length; i++) { const k = a.tramos[i][1]; if (n <= ini + k || i === a.tramos.length - 1) { const j = Math.max(0, Math.min(k, n - ini) - 1); return { i, j, f: k > 1 ? j / (k - 1) : 1 }; } ini += k; } return null; }
export const nombreDe = (a, n) => a.tramos[sitio(a, n).i][0];
// Los pasos de un nivel
export function pasosDe(a, n) {
  const { i, j, f } = sitio(a, n), [, , hace] = a.tramos[i], propios = hace(f, j); if (a.solo) return propios;
  const ritmo = (p) => (p.pulso ? { ...p, pulso: Math.round(p.pulso * (0.88 + 0.14 * f)) } : p); if (!i) return propios.map(ritmo);
  // Lo del tramo de antes, al final de él, va menguando
  const [, k, antes] = a.tramos[i - 1], viejos = antes(1, k - 1), parte = Math.min(1, 0.35 + 0.8 * f), out = [];
  if (propios.every((p) => !p.n)) { const m = Math.round(propios.length * parte); return [...viejos.slice(0, propios.length - m), ...propios.slice(0, m).map(ritmo)]; } // de uno en uno: los ritmos
  propios.forEach((p, x) => { const m = Math.max(1, Math.round(p.n * parte)), v = viejos[x]; if (v && v.n && p.n - m > 0) out.push({ ...v, n: Math.min(v.n, p.n - m) }); out.push(ritmo({ ...p, n: v && v.n ? m : p.n })); }); return out;
}

// Lo que se lleva en cada clase: lo mismo que se guarda de un juego (niveles.js)
export const llevado = (id) => { const e = (lo().prac || {})[id]; return e && typeof e === 'object' ? { ...nuevo(), ...e } : nuevo(); };
export const nivelDe = (id) => llevado(id).n;
// Cómo va una clase, de 0 a 1: lo que se ha acertado las últimas veces, y lo lejos que está de donde podría
const va = (a) => { const e = llevado(a.id), h = e.h.slice(-4), m = h.length ? marcha([h.reduce((s, x) => s + x[2] / 100, 0) * 3, h.length * 3]) : 0.6; return 0.7 * m + 0.3 * Math.min(1, e.n / Math.max(1, alcance(claveDe(a.id)))); };
// Una tanda, como si fuera una lección
export function tanda(id) {
  if (id === 'mezcla') { // un poco de cada: lo primero de cada tanda, más corto. Solo de lo que ya se ha visto en las lecciones, si hay algo; cuantas menos clases, más de cada una. Si no caben todas, se queda fuera una de las que mejor van
    const ya = AREAS.filter((a) => alcance(claveDe(a.id))), l = ya.length ? ya : AREAS.slice(0, 1), por = l.slice().sort((x, y) => va(y) - va(x)), fuera = l.length > 5 ? por[Math.random() < 0.7 ? 0 : 1] : null, l5 = shuffle(l.filter((a) => a !== fuera)), parte = Math.min(1, 2 / l5.length);
    const pasos = l5.flatMap((a) => { const s = pasosDe(a, nivelDe(a.id)), t = a.id === 'ritmo' ? s.slice(-Math.ceil(5 * parte)) : s.slice(-1); return t.map((p) => (p.n ? { ...p, n: Math.max(1, Math.round(Math.max(p.n, p.que === 'nombre' ? 12 : 4) * parte)) } : p)); });
    return { id: 'practica', area: id, nivel: 0, n: 'Un poco de todo', pasos };
  }
  const a = area(id); if (!a) return null; const n = nivelDe(id); return { id: 'practica', area: id, nivel: n, n: `${a.n} · nivel ${n}`, pasos: pasosDe(a, n) };
}
// Al acabar: lo que dice niveles.js, sin pasar de las lecciones. Devuelve { antes, n, topa, e }; topa: saldría uno más alto, pero falta lección
export function valora(l, r) {
  const e = llevado(l.area), antes = e.n, tope = Math.max(1, alcance(claveDe(l.area))); if (r.de < 2) return { antes, n: antes, topa: false, e };
  mueve(e, r.bien / r.de, { tope }); pon({ prac: { ...(lo().prac || {}), [l.area]: e } }); return { antes, n: e.n, topa: e.n === antes && antes >= tope && antes < 50 && r.bien / r.de >= 0.85, e };
}
