// Por qué se está en un nivel y no en otro. Todo sale de las últimas partidas, que lleva apuntadas cada nivel (niveles.js), y se cuenta
// igual en todas partes: al terminar una partida, antes de empezar otra, en Progreso y en la práctica de la Sala de música.
import { h } from './ui.js';
import { fmtPct, MESES } from './util.js';
import { TOPE, MUY_BIEN, BIEN, SUBE, BAJA, SEGUIDAS, nuevo } from './niveles.js';

const LETRA = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'], dice = (n) => LETRA[n] || String(n);
const uno = (n) => (n === 1 ? 'uno' : dice(n)), de = (serie, k) => serie[Math.min(k, serie.length) - 1]; // lo que se mueve a la vez k de seguido
const pc = (a) => `${a}\u00a0%`, CORTE = [fmtPct(MUY_BIEN), fmtPct(BIEN)];
const esta = (e) => ({ ...nuevo(), ...e });
// El nivel que se llevaba antes de la partida i
const antesDe = (l, i) => (i > 0 ? l[i - 1][3] : l[i][1]);

// Qué pasó la última vez, en una o dos frases
export function motivo(e0) {
  const e = esta(e0), l = e.h, i = l.length - 1;
  if (i < 0) return e.n === 1 ? 'Todo empieza en el nivel 1. En cuanto juegues, irá cambiando según te salga.' : `Vas por el nivel ${e.n}. Las partidas con las que llegaste ya no están apuntadas.`;
  const [, , a, queda] = l[i], x = antesDe(l, i), d = queda - x, cuanto = `La última partida salió ${a >= MUY_BIEN * 100 ? 'muy bien' : a >= BIEN * 100 ? 'bien' : 'regular'} (${pc(a)})`;
  if (queda !== e.n) return `Vas por el nivel ${e.n}, el más alto de los que llevabas en tus dispositivos.`;
  if (d > 0) return `${cuanto} y subiste del ${x} al ${queda}. ${e.r > 1 ? `Llevas ${dice(e.r)} muy bien seguidas, y por eso sube de ${uno(de(SUBE, e.r))} en ${uno(de(SUBE, e.r))}.` : a < MUY_BIEN * 100 ? `Era la ${SEGUIDAS}.ª seguida que te salía bien.` : ''}`.trim();
  if (d < 0) return `${cuanto} y bajaste del ${x} al ${queda}. ${e.b > 1 ? 'Iban ' + dice(e.b) + ' flojas seguidas, y por eso bajó más.' : 'Ahí es más fácil, para coger carrerilla.'}`;
  if (a >= MUY_BIEN * 100) return e.n >= TOPE ? `${cuanto}. No hay nivel más alto que este.` : `${cuanto}.`;
  if (a >= BIEN * 100) return `${cuanto}: te quedas en el ${e.n}. Con ${dice(SEGUIDAS - e.s)} más así, seguida${SEGUIDAS - e.s > 1 ? 's' : ''}, subes.`;
  return `${cuanto}, pero este es el nivel más fácil: no se puede bajar más.`;
}
// Qué pasará con la próxima. tope: hasta dónde se puede subir
export function despues(e0, tope = TOPE) {
  const e = esta(e0), sube = Math.min(TOPE, Math.max(e.n, Math.min(e.n + de(SUBE, e.r + 1), tope))), baja = Math.max(1, e.n - de(BAJA, e.b + 1));
  return [sube > e.n ? `Si la próxima sale muy bien, subes al ${sube}.` : '', baja < e.n ? `Si no llega al ${CORTE[1]}, bajas al ${baja}.` : ''].filter(Boolean).join(' ');
}

// Lo que se dice al terminar una partida, en html. antes: el nivel que se llevaba · e: cómo queda · nuevas: lo que cambia al subir (vacío, si solo es algo más difícil)
export function tras(antes, e, { nuevas = null, espera = '' } = {}) {
  const d = e.n - antes, a = e.h.at(-1)[2] / 100;
  const por = d > 0 ? (a < MUY_BIEN ? `${dice(SEGUIDAS)[0].toUpperCase() + dice(SEGUIDAS).slice(1)} bien seguidas: subes ${uno(d)}.` : e.r > 1 ? `${e.r > 10 ? e.r : dice(e.r)[0].toUpperCase() + dice(e.r).slice(1)} muy bien seguidas: subes ${uno(d)}.` : `Muy bien: subes ${uno(d)}.`)
    : d < 0 ? (e.b > 1 ? `Ha vuelto a costar: bajas ${uno(-d)}.` : 'Ha costado: bajas uno.')
      : a >= MUY_BIEN ? (e.n >= TOPE ? 'Es el más alto que hay.' : '') : a >= BIEN ? `Bien. Con ${dice(SEGUIDAS - e.s)} más así${SEGUIDAS - e.s > 1 ? ' seguidas' : ''}, subes.` : 'Es el más fácil: aquí te quedas hasta que salga mejor.';
  return nota(d ? `Nivel ${antes} <i>→</i> ${e.n}` : `Sigues en el nivel ${e.n}`, por, d) + espera + (d > 0 && nuevas ? `<p class="nv-nuevo">${nuevas.length ? `<b>Lo nuevo:</b> ${nuevas.join(' · ')}` : 'Lo mismo que antes, un poco más difícil.'}</p>` : '');
}
// La misma línea, con otra cosa que decir (un reto abreviado, un dibujo elegido). d: si sube, baja o se queda
export const nota = (titulo, por, d = 0) => `<div class="nv-tras ${d > 0 ? 'sube' : d < 0 ? 'baja' : 'igual'}"><b>${titulo}</b>${por ? `<span>${por}</span>` : ''}</div>`;

// La barra del 1 al 50
export const barra = (n) => h('div', { class: 'nv-barra', role: 'img', 'aria-label': `Nivel ${n} de ${TOPE}` }, h('i', { style: { width: `${Math.max(3, (100 * n) / TOPE)}%` } }));
const meter = (a) => h('span', { class: 'pg-m' }, h('i', { style: { width: a + '%' } }));
const dia = (ms) => { const d = new Date(ms), hoy = new Date(), n = Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return n <= 0 ? 'Hoy' : n === 1 ? 'Ayer' : `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
const hd = (...l) => l.map(([t, r]) => h('span', { class: 'hd' + (r ? ' r' : '') }, t));

// Las últimas partidas, la más nueva arriba, con lo que hizo cada una
export function ultimas(e0, cuantas = 8) {
  const l = esta(e0).h; if (!l.length) return null;
  return h('div', { class: 'pg-tab nv-ult' }, ...hd(['Cuándo'], ['Nivel'], ['Acierto'], ['', 1], ['Cambio', 1]), ...l.map((p, i) => [p, p[3] - antesDe(l, i)]).slice(-cuantas).reverse().flatMap(([[ms, n, a], d]) =>
    [h('span', {}, dia(ms)), h('span', { class: 'nv-n' }, String(n)), meter(a), h('b', { class: 'r' }, pc(a)), h('span', { class: 'r nv-d ' + (d > 0 ? 'sube' : d < 0 ? 'baja' : '') }, d ? `${d > 0 ? '+' : '\u2212'}${Math.abs(d)}` : '=')]));
}
// La regla, siempre la misma
export const regla = () => h('ul', { class: 'nv-regla' }, ...[
  ['sube', `Muy bien (${CORTE[0]} o más)`, `Subes ${SUBE.slice(0, -1).map(uno).join('; si se repite, ')}, y desde la tercera seguida, ${uno(SUBE.at(-1))}.`],
  ['', `Bien (${CORTE[1]} o más)`, `Cada ${dice(SEGUIDAS)} seguidas, subes uno.`],
  ['baja', `Por debajo del ${CORTE[1]}`, `Bajas ${uno(BAJA[0])} y, si se repite, ${uno(BAJA.at(-1))}.`]].map(([c, a, b]) => h('li', { class: c }, h('b', {}, a), h('span', {}, b))));

// Todo junto. nombre: para decir de qué es, si hace falta · tope: hasta dónde se puede subir · extra: algo más que decir (la lección que falta)
export function porque(e0, { nombre = '', tope = TOPE, extra = null } = {}) {
  const e = esta(e0), t = ultimas(e), va = despues(e, tope);
  return h('div', { class: 'nv-porque' },
    h('div', { class: 'nv-top' }, h('b', {}, String(e.n)), h('span', {}, nombre || 'Tu nivel', h('small', {}, `${nombre ? `nivel ${e.n} ` : ''}de ${TOPE}`))), barra(e.n),
    h('p', {}, motivo(e)), va ? h('p', {}, va) : null, extra,
    ...(t ? [h('h4', {}, 'Las últimas partidas'), t] : []), h('h4', {}, 'Cómo sube y cómo baja'), regla());
}
// Cómo ha ido en cada nivel. t: { nivel: [partidas, puntos conseguidos, puntos que había] }, del más alto al más bajo
export function tablaNiveles(t, veces = 'Partidas') {
  const l = Object.entries(t || {}).filter(([, x]) => x[0] > 0).sort((a, b) => b[0] - a[0]); if (!l.length) return null;
  return h('div', { class: 'pg-tab nv-tab' }, ...hd(['Nivel'], ['Acierto'], ['', 1], [veces, 1]), ...l.flatMap(([n, [q, b, de]]) => { const a = de ? Math.round((100 * b) / de) : 0; return [h('span', {}, `Nivel ${n}`), meter(a), h('b', { class: 'r' }, pc(a)), h('span', { class: 'r' }, String(q))]; }));
}
