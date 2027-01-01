// La cuenta de la Sala de música: lo que se practica, cuánto y con qué acierto. De aquí salen las estadísticas (progreso.js) y lo que se
// repasa (camino.js). Aquí no se dibuja nada, así que se puede probar solo.
//   · En cada día (clave «dias» de store.js), dentro de mu, lo de ese día por sitio: 'leccion' (la explicación), 'ejercicios' (los del final
//     de cada lección), 'repaso' y 'practica/<clase>'. De cada uno: n, tandas acabadas; b y q, aciertos y preguntas; t, tiempo (ms); hb,
//     { habilidad: [b, q] }; y, en la práctica, lv: { nivel: [n, b, q] }.
//   · En «solfeo» (almacen.js), lo que dura: his, los últimos intentos de ejercicios y repasos, [cuándo, cuál, acierto de 0 a 100, 1 si se
//     pasó]; rep, de cada lección, [día en que se vio por última vez, caja, b, q]; y hab, de cada habilidad, [b, q]. En rep y en hab lo
//     viejo va pesando menos, para que mande cómo sale ahora.
import { hoy } from '../store.js';
import { dayKey } from '../util.js';
import { lo, pon } from './almacen.js';

export const HABILES = { leer: 'Leer notas', ritmo: 'Ritmo', oido: 'Oído', dictado: 'Escribir lo que se oye', cantar: 'Cantar', seguir: 'Seguir la partitura', teoria: 'Signos y reglas' };
// Cuántos ejercicios de los que cuentan hay en un paso de una lección
export const cuantas = (p) => (/^(cuenta|canta|afina|tabla)$/.test(p.que) ? 0 : /^(ritmo|elige|senala)$/.test(p.que) ? 1 : p.que === 'quiz' ? p.n || p.tabla.length : p.que === 'pon' ? Math.min(p.n, p.de.length) : p.n || (/^(para|caza)$/.test(p.que) ? 3 : 1));
// Qué se practica en él
const DE_PASO = { nombre: 'leer', pon: 'leer', lee: 'leer', altera: 'leer', tono: 'leer', dibujo: 'oido', oido: 'oido', caza: 'oido', ritmo: 'ritmo', dicta: 'dictado', dictaritmo: 'dictado', entona: 'cantar', afina: 'cantar', para: 'seguir', senala: 'seguir' };
export const habilidad = (p) => p.h || (p.que === 'mueve' ? (p.ver ? 'leer' : 'oido') : p.que === 'intervalos' ? (p.oir ? 'oido' : 'leer') : DE_PASO[p.que]) || 'teoria';

const r2 = (x) => Math.round(x * 100) / 100, OLVIDA = 0.9, GUARDA = 120;
// Lo que se recuerda de algo: b aciertos de q, con lo último pesando más
const suma = ([b, q], ok) => [r2(b * OLVIDA + (ok ? 1 : 0)), r2(q * OLVIDA + 1)];
// De 0 a 1, cómo va algo. Con poco visto se queda en medio de la tabla, para no fiarse de dos respuestas
export const marcha = ([b, q] = [0, 0]) => (b + 1.5) / (q + 2);

// Una tanda, acabada o a medias. que: dónde; r: el resultado de clase.js; nivel: el de la práctica
export function apunta(que, r, { nivel = 0, acabada = true } = {}) {
  if (!r.de && !(r.ms > 4000)) return; hoy((D) => { const M = D.mu ||= {};
  const sitio = (c, res, n, t) => { const x = M[c] || (M[c] = { n: 0, b: 0, q: 0, t: 0 }), b = res.filter((y) => y.ok).length; x.n += n; x.b += b; x.q += res.length; x.t += t; for (const y of res) { const z = (x.hb ||= {})[y.h] ||= [0, 0]; if (y.ok) z[0]++; z[1]++; } if (nivel) { const z = (x.lv ||= {})[nivel] ||= [0, 0, 0]; z[0] += n; z[1] += b; z[2] += res.length; } };
  sitio(que, r.res, acabada ? 1 : 0, Math.round(r.ms)); });
  if (que === 'leccion') return; // lo de la explicación, con sus preguntas de la mano, no dice si se domina
  const hab = { ...(lo().hab || {}) }; for (const y of r.res) hab[y.h] = suma(hab[y.h] || [0, 0], y.ok); pon({ hab });
}
// Lo que ha salido de cada lección, en sus ejercicios o en un repaso: cuándo toca volver a ella. Cada vez que sale bien, se tarda más
export const CAJAS = [1, 3, 7, 16, 35, 75]; // días
export function apuntaLecciones(res) {
  const rep = { ...(lo().rep || {}) }, hoy = dayKey(), de = {}; for (const y of res) if (y.l) (de[y.l] ||= []).push(y.ok);
  for (const [id, l] of Object.entries(de)) {
    const [dia, caja = -1, b = 0, q = 0] = rep[id] || []; let m = [b, q]; for (const ok of l) m = suma(m, ok); const bien = l.filter(Boolean).length / l.length;
    rep[id] = [hoy, dia === hoy && bien >= 0.75 ? Math.max(0, caja) : bien >= 0.75 ? Math.min(CAJAS.length - 1, caja + 1) : bien >= 0.5 ? Math.max(0, caja - 1) : 0, ...m];
  }
  pon({ rep });
}
export const apuntaIntento = (cual, r, pasa) => pon({ his: [...(lo().his || []), [Date.now(), cual, Math.round(100 * r.bien / Math.max(1, r.de)), pasa ? 1 : 0]].slice(-GUARDA) });
export const intentos = (cual) => (lo().his || []).filter((x) => x[1] === cual);
