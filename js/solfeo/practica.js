// «Practicar»: ejercicios que no se acaban, inventados o sacados del banco de corales. Seis clases, con ocho niveles cada una.
// Cada tanda es como una lección de cuatro o cinco minutos y la hace andar clase.js. El nivel se propone según cómo haya ido la última
import { pick, shuffle } from '../util.js';
import { vistas } from './lecciones.js';
import { VALE } from './frases.js';
import { lo, pon } from './almacen.js';
import { alcance, topa, dePractica } from './alcance.js';

const C = (l) => pick(l), CUATRO = [4, 4], TRES = [3, 4], DOS = [2, 4], SEIS = [6, 8];
const canta = (gen, n = 4, mas = {}) => [{ que: 'entona', gen, n, pulso: 69, ...mas }];
const bach = (banco, mas = {}) => [{ que: 'entona', banco, n: 4, pulso: 60, ...mas }];
// El seis por ocho no sale hasta que se ha visto en su lección
const palmas = (nivel, compases, pulso) => () => Array.from({ length: 5 }, () => { const compas = C(compases.filter((c) => c !== SEIS || lo().lec.seisocho)); return { que: 'ritmo', gen: { nivel, compases: compas === SEIS || compas === CUATRO ? 2 : 3 }, compas, pulso: compas === SEIS ? 50 : pulso }; });
const oido = (...l) => () => l.map(([tipo, n, mas]) => (OIDOS.includes(tipo) ? { que: 'oido', tipo, n, ...mas } : { que: 'intervalos', oir: 1, n, cual: tipo.split(' '), ...mas }));
const OIDOS = ['modo', 'miembro', 'final', 'choca', 'crece', 'compas', 'abajo', 'grado', 'grados'], PASO = { nom: { '2m': 'Semitono', '2M': 'Tono' }, juntas: false };
const dicta = (gen, n, fichas, compas = CUATRO, pulso = 72) => () => [{ que: 'dicta', gen, n, pulso: 72 }, { que: 'dictaritmo', fichas: fichas.split(','), compas, compases: compas === CUATRO ? 1 : 2, n: 2, pulso }];

export const AREAS = [
  { id: 'notas', n: 'Nombrar notas', d: 'De un vistazo', niveles: [
    ['Del do al sol', () => [{ que: 'nombre', de: ['C4', 'D4', 'E4', 'F4', 'G4'], n: 16 }]],
    ['Del do al do agudo', () => [{ que: 'nombre', de: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], n: 16 }]],
    ['Las graves, con sus rayitas', () => [{ que: 'nombre', de: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4'], n: 16 }]],
    ['Toda tu voz, del sol grave al mi agudo', () => [{ que: 'nombre', de: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'], n: 18 }]],
    ['Renglones enteros, por pasos', () => [{ que: 'lee', n: 4, gen: { de: 'B3', a: 'C5', salto: 3 } }]],
    ['Renglones enteros, con saltos', () => [{ que: 'lee', n: 4, gen: { de: 'G3', a: 'D5', salto: 6, ritmo: 2 } }]],
    ['Con sostenidos y bemoles en la clave', () => [{ que: 'altera', de: [-3, -2, -1, 1, 2, 3], n: 10 }, { que: 'lee', n: 2, gen: { arm: C([1, 2, -1, -2]), de: 'A3', a: 'D5', salto: 5, ritmo: 2 } }]],
    ['Clave de fa y todas las armaduras', () => [{ que: 'altera', de: [-5, -4, -3, 3, 4, 5], n: 8 }, { que: 'nombre', clave: 'fa', de: ['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4'], n: 12 }]],
  ] },
  { id: 'cantar', n: 'Leer y cantar', d: 'Melodías que no has oído nunca', niveles: [
    ['Por pasos, del do al sol', () => canta({ de: 'C4', a: 'G4', compases: 2, salto: 2, ritmo: 1 }, 4, { nombres: true })],
    ['Por pasos, con corcheas', () => canta({ arm: [0, 0, 1, -1], de: 'B3', a: 'A4', compases: 2, salto: 2, ritmo: 2 })],
    ['Con terceras', () => canta({ arm: [0, 1, -1], compas: [CUATRO, TRES], de: 'B3', a: 'B4', compases: 2, salto: 3, quiero: 3, ritmo: 2 })],
    ['Con saltos del acorde', () => canta({ arm: [0, 1, 2, -1, -2], compas: [CUATRO, TRES], de: 'A3', a: 'C5', compases: 2, salto: 5, acorde: true, quiero: [3, 4, 5], ritmo: 3 })],
    ['Bach, para empezar', () => bach([1, 2])],
    ['Bach, algo más movido', () => bach([3, 4])],
    ['En menor', () => [...canta({ modo: 'm', arm: [0, 1, -1, -2], de: 'A3', a: 'B4', compases: 2, salto: 4, ritmo: 3 }, 2), ...bach(5, { n: 2 })]],
    ['Bach, sin rebajas', () => bach([6, 7, 8], { pulso: 54 })],
  ] },
  { id: 'ritmo', n: 'Ritmos', d: 'Palmear lo que está escrito', niveles: [
    ['Negras y blancas', palmas(1, [CUATRO, TRES], 76)], ['Corcheas', palmas(2, [CUATRO, TRES, DOS], 69)], ['Con puntillo', palmas(3, [CUATRO, TRES], 69)], ['Con silencios', palmas(4, [CUATRO, TRES, SEIS], 66)],
    ['Semicorcheas', palmas(5, [CUATRO, DOS], 56)], ['A contratiempo', palmas(6, [CUATRO, TRES, SEIS], 58)], ['Corchea con puntillo', palmas(7, [CUATRO, DOS, TRES], 60)], ['Síncopas y tresillos', palmas(8, [CUATRO, TRES, DOS], 60)],
  ] },
  { id: 'oido', n: 'Oído', d: 'Reconocer lo que suena', niveles: [
    ['Dónde descansa y cómo se cuenta', oido(['final', 5], ['compas', 4], ['crece', 3])],
    ['Semitonos y tonos', oido(['2m 2M', 7, PASO], ['grado', 5])],
    ['Segundas y terceras', oido(['2M 3M', 6, { nom: { '2M': 'Segunda', '3M': 'Tercera' } }], ['abajo', 5])],
    ['Cuartas, quintas y acordes', oido(['4J 5J', 6], ['miembro', 6])],
    ['Mayor o menor', oido(['modo', 6], ['3m 3M', 6])],
    ['Hasta la octava', oido(['3M 5J 6M 8J', 8], ['choca', 4])],
    ['Todos los grados', oido(['grados', 7], ['2m 2M 3m 3M', 6])],
    ['Todos los intervalos', oido(['3m 3M 4J 5J 6m 6M', 9], ['grados', 5])],
  ] },
  { id: 'dictado', n: 'Dictado', d: 'Escribir lo que oyes', niveles: [
    ['Un compás, por pasos', dicta({ de: 'C4', a: 'G4', compases: 1, salto: 2 }, 3, 'q,h,e e')],
    ['Dos compases, por pasos', dicta({ de: 'C4', a: 'A4', compases: 2, salto: 2 }, 2, 'q,h,e e,r:q')],
    ['Con terceras y puntillos', dicta({ arm: [0, 1, -1], de: 'C4', a: 'C5', compases: 2, salto: 3, ritmo: 2 }, 2, 'q,h,e e,q. e')],
    ['Con cuartas y contratiempos', dicta({ arm: [0, 1, -1], de: 'B3', a: 'C5', compases: 2, salto: 4, ritmo: 2, quiero: 4 }, 2, 'q,e e,r:e e,q. e')],
    ['Saltos del acorde y semicorcheas', dicta({ arm: [1, 2, -1, -2], de: 'A3', a: 'C5', compases: 2, salto: 5, acorde: true, ritmo: 3 }, 2, 'q,e e,s s s s,e s s', DOS, 58)],
    ['En menor y en seis por ocho', dicta({ modo: 'm', menor: 'natural', arm: [0, 1, -1], de: 'A3', a: 'C5', compases: 2, salto: 4, ritmo: 3 }, 2, 'q.,e e e,q e', SEIS, 52)],
    ['Dos voces: escribir la de abajo', () => [{ que: 'dicta', banco: [1, 2, 3], voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 66 }, { que: 'dictaritmo', fichas: ['q', 'e e', 'e. s', 'e q e'], n: 2, pulso: 63 }]],
    ['Dos voces y ritmos difíciles', () => [{ que: 'dicta', banco: 4, voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 63 }, { que: 'dictaritmo', fichas: ['q', 'e e', 'e3 e3 e3', 'e q e', 'e. s', 's s s s'], compases: 2, n: 2, pulso: 60 }]],
  ] },
  { id: 'seguir', n: 'Seguir la partitura', d: 'Saber siempre por dónde va', niveles: [
    ['Tu línea sola', () => [{ que: 'para', banco: [1, 2], n: 5, pulso: 76 }]],
    ['Tu línea sola, más movida', () => [{ que: 'para', banco: [3, 4], n: 5, pulso: 76 }]],
    ['Con la soprano', () => [{ que: 'para', banco: [1, 2], voces: [0, 1], n: 5, pulso: 76 }]],
    ['Con la soprano, más movida', () => [{ que: 'para', banco: [3, 4], voces: [0, 1], n: 5, pulso: 76 }]],
    ['Las cuatro voces', () => [{ que: 'para', banco: [1, 2], voces: [0, 1, 2, 3], n: 5, pulso: 76 }]],
    ['Las cuatro voces, más movidas', () => [{ que: 'para', banco: [3, 4, 5], voces: [0, 1, 2, 3], n: 5, pulso: 76 }]],
    ['Las cuatro, y tu voz como las demás', () => [{ que: 'para', banco: [4, 5, 6], voces: [0, 1, 2, 3], otras: 1, n: 5, pulso: 80 }]],
    ['Las cuatro, deprisa', () => [{ que: 'para', banco: [6, 7, 8], voces: [0, 1, 2, 3], otras: 1, n: 5, pulso: 92 }]],
  ] },
];
export const area = (id) => AREAS.find((a) => a.id === id);
export const nivelDe = (id) => Math.max(1, Math.min(8, +(lo().prac || {})[id] || 1));
export const ponNivel = (id, n) => pon({ prac: { ...(lo().prac || {}), [id]: n } });
// Una tanda, como si fuera una lección
export function tanda(id) {
  if (id === 'mezcla') { // un poco de cada: lo primero de cada tanda, más corto. Solo de lo que ya se ha visto en las lecciones, si hay algo; cuantas menos clases, más de cada una
    const hasta = (a) => alcance(dePractica(a.id)), ya = AREAS.filter(hasta), l5 = shuffle(ya.length ? ya : AREAS.slice()).slice(0, 5), parte = Math.min(1, 2 / l5.length);
    const pasos = l5.flatMap((a) => { const l = a.niveles[(ya.length ? Math.min(nivelDe(a.id), hasta(a)) : nivelDe(a.id)) - 1][1]().slice(0, a.id === 'ritmo' ? Math.ceil(5 * parte) : 1); return l.map((p) => (p.n ? { ...p, n: Math.max(1, Math.round(p.n * parte)) } : p)); });
    return { id: 'practica', area: id, nivel: 0, n: 'Un poco de todo', pasos };
  }
  const a = area(id); if (!a) return null; const n = nivelDe(id); return { id: 'practica', area: id, nivel: n, n: `${a.n} · nivel ${n}`, pasos: a.niveles[n - 1][1]() };
}
// Al acabar: sube si ha ido muy bien, baja si se ha atragantado. Devuelve lo que ha pasado: 1, -1 o 0; o «espera», si subiría a un nivel que
// pide lecciones sin hacer: entonces se queda en el que está
export function valora(l, r) {
  if (!r.de) return 0; const p = r.bien / r.de, n = clampN(l.nivel + (p >= 0.85 ? 1 : p < 0.5 ? -1 : 0)); if (topa(dePractica(l.area), l.nivel, n)) return 'espera'; if (n !== l.nivel) ponNivel(l.area, n); return n - l.nivel;
}
const clampN = (n) => Math.max(1, Math.min(8, n));
// El repaso de las notas ya vistas en las lecciones, con más de las que se resisten
export const repaso = (hechas) => { const l = vistas(hechas); return l.length < 3 ? null : { id: 'repaso', n: 'Repasar notas', pasos: [{ que: 'nombre', de: l, n: 12 }] }; };
