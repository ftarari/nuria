// Lo que se reparte en el juego de los trenes: mercancías, encargos y concesiones. Todo es propio de este juego.
import { EST, VIAS } from './mapa.js';

export { W, H, TRAZOS } from './mapa.js';
// Mercancías, en el orden de los colores de css/vias.css. La octava es el farol, que vale por cualquiera
export const MERC = ['aceite', 'vino', 'trigo', 'pescado', 'carbón', 'mineral', 'mármol', 'farol'];
export const FAROL = 7, LIBRE = 7;
export const CARTAS = [11, 11, 11, 11, 11, 11, 11, 13]; // cuántas hay de cada una
export const PUNTOS = [0, 1, 3, 5, 8, 12, 16]; // por tender una vía de 1, 2, 3… tramos
export const DURA = { corta: 20, normal: 28, larga: 36 }; // tramos de cada compañía
export const RED_MAYOR = 8; // para quien acaba con más estaciones unidas entre sí

export const est = EST.map(([id, nombre, x, y, lado]) => ({ id, nombre, x, y, lado }));
const ix = Object.fromEntries(est.map((e, i) => [e.id, i]));
export const vias = VIAS.map(([a, b, n, c, k, y]) => ({ a: ix[a], b: ix[b], n, c, k, y }));
export const sale = est.map(() => []); // vías que salen de cada estación: [vía, la otra estación]
vias.forEach((v, i) => { sale[v.a].push([i, v.b]); sale[v.b].push([i, v.a]); });

// Lo que cuesta ir de una estación a las demás. coste(vía) puede ser Infinity. Devuelve [distancias, vía por la que se llega]
export function caminos(desde, coste) {
  const d = est.map(() => Infinity), por = est.map(() => -1), hecho = est.map(() => false);
  d[desde] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < d.length; i++) if (!hecho[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0) return [d, por];
    hecho[u] = true;
    for (const [v, w] of sale[u]) { const x = d[u] + coste(v); if (x < d[w]) { d[w] = x; por[w] = v; } }
  }
}
const lejos = est.map((e, i) => caminos(i, (v) => vias[v].n)[0]);

// Encargos: [desde, hasta, qué se lleva]. Los largos valen dos puntos más de lo que miden
const LARGOS = [['hue', 'gra', 'Pescado'], ['bad', 'jae', 'Viajeros'], ['cad', 'and', 'Sal'], ['cac', 'cor', 'Viajeros'], ['sev', 'baz', 'Correo'], ['zaf', 'mal', 'Lana'], ['alg', 'jae', 'Viajeros'],
  ['pen', 'alm', 'Carbón'], ['hov', 'cor', 'Mármol'], ['jer', 'lin', 'Vino'], ['val', 'sev', 'Corcho'], ['pla', 'gua', 'Viajeros']];
const NORMALES = [['gua', 'cad', 'Viajeros'], ['gua', 'cor', 'Aceite'], ['gua', 'hue', 'Corcho'], ['gua', 'mer', 'Viajeros'], ['gua', 'mal', 'Viajeros'], ['pen', 'sev', 'Carbón'], ['pen', 'lin', 'Carbón'],
  ['rio', 'cad', 'Mineral'], ['jab', 'sev', 'Jamones'], ['jab', 'mer', 'Jamones'], ['hue', 'eci', 'Pescado'], ['cad', 'ant', 'Pescado'], ['jer', 'cor', 'Vino'], ['utr', 'jae', 'Trigo'], ['jae', 'mal', 'Aceite'],
  ['jae', 'alm', 'Aceite'], ['lin', 'alm', 'Plomo'], ['lin', 'mal', 'Plomo'], ['gra', 'mal', 'Azúcar'], ['mot', 'ant', 'Azúcar'], ['hov', 'gra', 'Mármol'], ['baz', 'mal', 'Viajeros'], ['alm', 'ant', 'Uvas'],
  ['ron', 'sev', 'Viajeros'], ['alg', 'ant', 'Corcho'], ['val', 'mer', 'Corcho'], ['tru', 'cab', 'Lana'], ['pla', 'bad', 'Pimentón'], ['ser', 'cor', 'Trigo'], ['cab', 'sev', 'Lana'], ['zaf', 'hue', 'Ganado'],
  ['poz', 'lin', 'Viajeros'], ['poz', 'gra', 'Jamones'], ['cor', 'mal', 'Viajeros'], ['lor', 'osu', 'Naranjas'], ['and', 'gra', 'Loza'], ['cac', 'bad', 'Viajeros'], ['alg', 'utr', 'Viajeros']];
const enc = (extra) => ([a, b, que]) => ({ a: ix[a], b: ix[b], que, pts: lejos[ix[a]][ix[b]] + extra, largo: extra > 0 });
export const encargos = [...LARGOS.map(enc(2)), ...NORMALES.map(enc(0))];
export const N_LARGOS = LARGOS.length;

// Concesiones: premio para la primera compañía que llegue con sus vías a las tres estaciones, aunque no estén unidas entre sí
export const concesiones = [
  ['Ruta del aceite', ['jae', 'pue', 'ant'], 7], ['Ruta del vino', ['jer', 'pue', 'mer'], 12], ['Cuenca minera', ['rio', 'pen', 'lin'], 10], ['Los puertos', ['cad', 'mal', 'alm'], 11],
  ['Tierras del Guadiana', ['cac', 'bad', 'mer'], 6], ['Tierra de jamón', ['jab', 'gua', 'poz'], 7], ['Al-Ándalus', ['cor', 'sev', 'gra'], 10], ['El Levante', ['baz', 'hov', 'alm'], 7],
  ['La Campiña', ['eci', 'osu', 'utr'], 5], ['La Raya', ['val', 'bad', 'jab'], 8], ['La Serena', ['tru', 'ser', 'cab'], 6], ['El Estrecho', ['cad', 'alg', 'ron'], 8],
].map(([nombre, t, pts]) => ({ nombre, est: t.map((k) => ix[k]), pts }));
