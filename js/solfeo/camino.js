// El camino del curso: las lecciones, en orden, con un repaso de vez en cuando. No se pasa a lo siguiente sin dominar lo que toca, y dominar
// es acertar en los ejercicios del final (pruebas.js) lo que dice basta(). Aquí se decide también qué entra en cada repaso: no es fijo ni al
// azar, sale de cómo va yendo (cuenta.js). Aquí no se dibuja nada.
// En «solfeo» (almacen.js): vis, las lecciones cuya explicación ya se ha visto; lec, las que se dominan, con el acierto de la mejor vez; y
// reps, los repasos pasados, igual.
import { shuffle, dayKey, parseDay } from '../util.js';
import { LECCIONES } from './lecciones.js';
import { prueba, muestra } from './pruebas.js';
import { lo, pon } from './almacen.js';
import { cuantas, habilidad, marcha, CAJAS } from './cuenta.js';

// Los repasos: detrás de qué lección va cada uno. El id no se cambia, igual que el de las lecciones
const REPASOS = [
  ['r-notas', 'agudas', 'Repaso de las notas'], ['r-ritmo', 'compas', 'Repaso de notas y ritmo'], ['r-etapa1', 'frase', 'Repaso de la etapa 1'],
  ['r-entradas', 'anacrusa', 'Repaso del ritmo'], ['r-grados', 'escala', 'Repaso de la lectura'], ['r-saltos', 'diapason', 'Repaso de los saltos'], ['r-etapa2', 'frase2', 'Repaso de la etapa 2'],
  ['r-clave', 'becuadro', 'Repaso de sostenidos y bemoles'], ['r-pulso', 'contratiempo', 'Repaso de los ritmos'], ['r-etapa3', 'frase3', 'Repaso de la etapa 3'],
  ['r-papel', 'dacapo', 'Repaso de la partitura'], ['r-signos', 'letra', 'Repaso de los signos'], ['r-etapa4', 'frase4', 'Repaso de la etapa 4'],
  ['r-menor', 'relativos', 'Repaso del modo menor'], ['r-compases', 'compases5', 'Repaso de los ritmos difíciles'], ['r-etapa5', 'frase5', 'Repaso de la etapa 5'],
  ['r-voces', 'paralelas', 'Repaso con otras voces'], ['r-sola', 'vista1', 'Repaso antes de leer sola'], ['r-todo', 'vista3', 'Repaso de todo el curso'],
].map(([id, tras, n]) => ({ id, tras, n, d: 'Un poco de lo que llevas visto', repaso: true }));
export const repaso = (id) => REPASOS.find((r) => r.id === id);
// Todo seguido: lecciones y repasos
export const CAMINO = LECCIONES.flatMap((l) => [l, ...REPASOS.filter((r) => r.tras === l.id)]);
export const numero = (l) => LECCIONES.indexOf(l) + 1;
export const hecho = (x, s = lo()) => !!(x.repaso ? s.reps || {} : s.lec)[x.id];
// Lo que toca ahora: lo primero sin hacer. Hasta ahí está abierto; lo demás, no
export const toca = (s = lo()) => CAMINO.find((x) => !hecho(x, s));
export const abierto = (x, s = lo()) => { if (hecho(x, s)) return true; const t = toca(s); return !t || x === t; };
// La pantalla que le toca a cada cosa: de una lección ya vista y sin dominar, sus ejercicios
export const ruta = (x, s = lo()) => (x.repaso ? `solfeo/repaso/${x.id}` : `solfeo/leccion/${x.id}${(s.vis || {})[x.id] && !s.lec[x.id] ? '/ejercicios' : ''}`);
export const despues = (x) => CAMINO[CAMINO.indexOf(x) + 1];
// Lo que ya se domina: de ahí salen los repasos y la práctica
export const dominadas = (s = lo()) => LECCIONES.filter((l) => s.lec[l.id]);

// Cuántos hay que acertar de q: ocho de cada diez. Con pocos ejercicios se redondea a su favor
export const basta = (q) => Math.max(1, Math.floor(q * 0.8 + 0.3));
export const pasa = (r) => r.de > 0 && r.bien >= basta(r.de);
const pct = (r) => Math.max(1, Math.round(100 * r.bien / Math.max(1, r.de)));
// Se ha visto la explicación, o se ha dominado. Devuelve si es la primera vez que se domina
export const vista = (id) => pon({ vis: { ...(lo().vis || {}), [id]: 1 } });
export function domina(x, r) {
  const c = x.repaso ? 'reps' : 'lec', o = lo()[c] || {}, nueva = !o[x.id]; pon({ [c]: { ...o, [x.id]: Math.max(o[x.id] || 0, pct(r)) } }); return nueva;
}
// Los ejercicios del final de una lección, como si fueran otra lección
export const ejercicios = (l) => ({ id: 'ejercicios', de: l.id, examen: true, n: l.n, pasos: prueba(l.id) });
export const total = (pasos) => pasos.reduce((a, p) => a + cuantas(p), 0);

// ---- Qué se repasa ----
const hace = (dia) => Math.max(0, Math.round((parseDay(dayKey()) - parseDay(dia)) / 86400000));
// Cómo está una lección que ya se domina: m, cómo va saliendo (0 a 1); vence, cuánto ha pasado de lo que puede estar sin tocarse (1: le toca);
// floja, si se está resistiendo
export function estado(id, s = lo()) {
  const r = (s.rep || {})[id]; if (!r) return { m: 0.75, vence: 1, floja: false, dias: null }; const m = marcha(r.slice(2)), d = hace(r[0]);
  return { m, vence: d / CAJAS[Math.max(0, r[1])], floja: r[3] >= 2 && m < 0.66, dias: d };
}
export const pendientes = (s = lo()) => dominadas(s).filter((l) => estado(l.id, s).vence >= 1);
export const flojas = (s = lo()) => dominadas(s).filter((l) => estado(l.id, s).floja).sort((a, b) => estado(a.id, s).m - estado(b.id, s).m);
// Cuánto pide una lección que se la repase: lo que peor sale y lo que hace más que no se ve, primero; y lo de las habilidades que más cuestan
function peso(l, s) {
  const e = estado(l.id, s), hs = [...new Set(prueba(l.id).map(habilidad))].map((h) => Math.max(0, 0.78 - marcha((s.hab || {})[h] || [3, 3])));
  return 1 + 5 * Math.max(0, 0.9 - e.m) + 1.2 * Math.min(2, e.vence) + 3 * Math.max(0, ...hs);
}
// n ejercicios de lo que se domina. nuevas: las lecciones desde el repaso anterior, que tienen que salir. Devuelve { pasos, insiste }: las
// lecciones en las que insiste, que no pasan nunca de la mitad de los ejercicios
export function surtido(n, { nuevas = [], de = null, s = lo() } = {}) {
  const todas = de || dominadas(s), P = new Map(todas.map((l) => [l, peso(l, s) * (0.8 + 0.4 * Math.random())])), orden = (l) => l.slice().sort((a, b) => P.get(b) - P.get(a)), cuantas1 = Math.min(todas.length, Math.max(3, Math.round(n * 0.6)));
  const ins = flojas(s).filter((l) => todas.includes(l)).slice(0, Math.max(1, Math.floor(n / 6))), van = [...ins];
  const mete = (l, tope) => { for (const x of l) { if (van.length >= tope) break; if (!van.includes(x)) van.push(x); } };
  mete(orden(todas.filter((l) => nuevas.includes(l))), Math.max(van.length, Math.ceil(cuantas1 * 0.6)) + 1); // las de este tramo
  const fijas = Math.ceil(cuantas1 * 0.8); mete(orden(todas), fijas); mete(shuffle(todas.slice()), cuantas1); // las que más lo piden y, para variar, alguna cualquiera
  // Reparto: tres de cada una en la que se insiste, sin pasar de la mitad, y lo demás por igual
  const toma = new Map(van.map((l) => [l, 1])); let hay = n - van.length; for (const l of ins) { const mas = Math.min(2, hay, Math.max(0, Math.floor(n / 2) - ins.reduce((a, x) => a + toma.get(x), 0))); toma.set(l, 1 + mas); hay -= mas; }
  const resto = orden(van.filter((l) => !ins.includes(l))), entre = resto.length ? resto : van; for (let i = 0; hay > 0; i++, hay--) toma.set(entre[i % entre.length], toma.get(entre[i % entre.length]) + 1);
  const pasos = shuffle(van).flatMap((l) => muestra(l.id, toma.get(l)));
  return { pasos: [...pasos.filter((p) => p.que !== 'entona'), ...pasos.filter((p) => p.que === 'entona')], insiste: ins };
}
// Un repaso del camino: de todo lo de antes, y sobre todo de lo que se ha visto desde el anterior
export function deCamino(r) {
  const i = CAMINO.indexOf(r), antes = CAMINO.slice(0, i), j = antes.map((x) => !!x.repaso).lastIndexOf(true), s = lo(), { pasos, insiste } = surtido(12, { de: antes.filter((x) => !x.repaso), nuevas: antes.slice(j + 1), s });
  return { ...r, examen: true, pasos, insiste };
}
// Y el que se hace cuando se quiera, con lo que más falta haga. Nada, hasta que no hay de dónde sacarlo
export function suelto() { if (dominadas().length < 3) return null; const { pasos, insiste } = surtido(10); return { id: 'repaso', n: 'Repaso', examen: true, pasos, insiste }; }
