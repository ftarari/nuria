// Un villancico del coro del pueblo, desplegado de principio a fin: lo que canta cada voz y la letra, en negras desde que empieza.
// La melodía y la letra son las del karaoke (js/karaoke/canciones.js); las otras tres voces, de js/coro/partituras.js.
// Es una cuenta, sin sonido: lo toca js/coro/canto.js. Las partituras de Nuria, con esta misma forma, las prepara js/coro/suyas.js.
import { cancion, desarrolla } from '../karaoke/canciones.js';
import { VOCES } from './partituras.js';

export const REPERTORIO = Object.keys(VOCES);
const CUERDAS = ['S', 'A', 'T', 'B'], CLASE = { S: 'soprano', A: 'contralto', T: 'tenor', B: 'bajo' };
const PASO = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// «G4:.5 A4 r:2» → [{ n: nota midi o null, d: lo que dura, en negras }]
function lee(txt) {
  let d = 1; return txt.split(' ').map((x) => {
    const [n, l] = x.split(':'); if (l) d = +l; const m = /^([A-G])([#b]?)(\d)$/.exec(n);
    return { n: m ? PASO[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) + 12 * (+m[3] + 1) : null, d };
  });
}
const hechas = new Map();
// solo: sin los trozos en que tocan nada más que los instrumentos, para cantarlo a capela.
// { id, titulo, de, idioma, pulso (negras por minuto), versos: [{ t, d, texto, estrofa, sil }], voces: [{ clase, nombre, notas: [{ t, d, n, fin }] }],
//   mia (cuál es la contralto), cola (lo que se deja sonar la última), golpe (cuánto dura un gesto de quien dirige), cancion y sube (para los instrumentos), largo }
export function partitura(id, solo = false) {
  const k = id + (solo ? '-' : ''); if (hechas.has(k)) return hechas.get(k);
  const c = cancion(id), D = desarrolla(c), { tono, voces } = VOCES[id], V = { S: [], A: [], T: [], B: [] }, versos = []; let quita = 0, q = 0;
  for (const v of D.versos) {
    if (solo) while (q < D.solos.length && D.solos[q].t < v.t) quita += D.solos[q++].d;
    const t = v.t - quita, otras = voces[v.frase].map(lee);
    versos.push({ t, d: v.d, texto: v.texto, estrofa: v.estrofa, sil: v.sil.map((s) => ({ t: s.t - quita, d: s.d, txt: s.txt, n: s.notas.length })) });
    V.S.push(...v.sil.flatMap((s) => s.notas).map((x) => ({ t: x.t - quita, d: x.d, n: x.n + tono })));
    otras.forEach((l, i) => { let u = t; for (const x of l) { if (x.n != null) V[CUERDAS[i + 1]].push({ t: u, d: x.d, n: x.n }); u += x.d; } });
    for (const w of CUERDAS) V[w][V[w].length - 1].fin = true; // ahí se respira
  }
  const queda = Math.max(2, c.compas), seg = 60 / c.pulso, mejor = [c.compas, c.compas / 2, c.compas / 3, c.compas / 4].reduce((a, b) => (Math.abs(Math.log(b * seg / 0.8)) < Math.abs(Math.log(a * seg / 0.8)) ? b : a));
  for (const w of CUERDAS) V[w][V[w].length - 1].d += queda; // la última, sostenida
  const r = {
    id, titulo: c.titulo, de: c.de, idioma: c.idioma || '', pulso: c.pulso, versos, voces: CUERDAS.map((w) => ({ clase: CLASE[w], nombre: CLASE[w][0].toUpperCase() + CLASE[w].slice(1), notas: V[w] })), mia: 1,
    cancion: c, sube: tono - c.base, cola: queda + 2.6 * c.pulso / 60, golpe: mejor, entra: c.entra || 0,
    largo: solo ? D.largo - quita - D.solos.slice(q).reduce((s, x) => s + x.d, 0) : D.largo,
  };
  hechas.set(k, r); return r;
}
