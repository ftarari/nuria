// Piezas comunes a los juegos entre varios: reglas, marcador, vocabulario y manera de elegir de los vecinos, listas de palabras y botones.
import { h } from '../ui.js';
import { C } from '../content.js';
import { rnd, pick, clamp, esc } from '../util.js';
import { pop, countUp, floatText, anim, still } from '../anim.js';

export const UP = (w) => w.toUpperCase();
export const pts = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
export { gbar, gbtn, borrar } from '../botones.js';

// Qué parte de sus jugadas posibles mira un vecino según su nivel, de la peor (0) a la mejor (1)
const BAND = [[0, 0.3], [0.2, 0.55], [0.5, 0.82], [0.8, 0.98], [1, 1]];
export function pickByLevel(list, value, lv, band = BAND) {
  if (!list.length) return null;
  const l = list.map((x) => [x, value(x)]).sort((a, b) => a[1] - b[1]);
  const [a, b] = band[clamp(lv, 1, 5) - 1];
  const i = Math.round((a + (b - a) * Math.random()) * (l.length - 1));
  const v = l[i][1], same = l.filter((x) => x[1] === v);
  return pick(same)[0];
}
// El diccionario arrastra abreviaturas y restos que nadie jugaría: valen si alguien las pone, pero ni los vecinos ni la pista las usan
const ABREV = new Set(('aca adv aes ben cai caj cea cfr cit coa cta cte der dto etc fer fes fil gta han hin hna hno ies imp ing izq kan kas lda leo lic lle loe mor mue nen nin nis nro num oia pag pta pts pza sao sig soc sra sta sto tel vol vta '
  + 'dcha dpto impr inst ltda mtro pbro pdte prov rvdo srta univ yang aprox atte avda depto ejem gob gral pags ptas sras sres telef trad').split(' '));
export const abrev = (w) => ABREV.has(w);
// Palabras que conoce un vecino: hasta el nivel 3, solo las corrientes; después, todo el diccionario
let common = null;
export const isCommon = (w) => { if (!common) common = new Set(C.dict().common); return common.has(w); };
export const knows = (w, lv) => lv >= 4 || w.length === 3 || isCommon(w);
export const MAXLEN = [4, 5, 8, 9, 99]; // palabras más largas que ve, por nivel

const LETRAS = [[0, 0.6], [0, 0.7], [0.62, 0.96], [0.86, 0.99], [1, 1]];

// Elección de palabra en Formar palabras: cuentan más las largas
export function botWord(words, lv, value = (w) => w.length) {
  words = words.filter((w) => !abrev(w));
  let l = words.filter((w) => knows(w, lv) && w.length <= MAXLEN[lv - 1]);
  if (!l.length) l = words.filter((w) => w.length <= Math.max(4, MAXLEN[lv - 1]));
  if (lv > 1 && l.some((w) => w.length > 3)) l = l.filter((w) => w.length > 3);
  return pickByLevel(l, value, lv, LETRAS);
}

// ---------------- Reglas ----------------
// El estado de todos estos juegos lleva j (los sitios ocupados, en orden), t (a quién le toca), p1 (quién empezó), pts (los puntos de cada sitio) y fin
export const copia = (e) => JSON.parse(JSON.stringify(e));
export const nuevo = (n, opts, mas) => ({ j: opts.juegan, p1: opts.primero, t: opts.primero, pts: Array(n).fill(0), fin: false, th: opts.th || null, ...mas });
export const sigue = (e, i = e.t) => e.j[(e.j.indexOf(i) + 1) % e.j.length];
export const turno = (e) => (e.fin ? -1 : e.t);
export const jugadas = () => [];
export function fin(e) {
  if (!e.fin) return null;
  const v = [...new Set(e.j.map((i) => e.pts[i]))].sort((a, b) => b - a), top = Math.max(0, v[0]);
  return { orden: v.map((x) => e.j.filter((i) => e.pts[i] === x)), puntos: Object.fromEntries(e.j.map((i) => [i, top ? Math.max(0, e.pts[i]) / top : 0])), detalle: Object.fromEntries(e.j.map((i) => [i, pts(e.pts[i])])) };
}
// Lo que dura una partida con más de dos, a partir de lo que dura con dos (son estimaciones, no medidas)
export const dura = (secs, juegan) => Math.round(secs * (1 + .35 * (juegan.length - 2)));
// ¿Están aquí las palabras? Para las partidas que vienen de otro aparato
export const conPalabras = (opts, C) => (C.dict().all.size >= 5000 ? true : 'NurIA está descargando todavía las palabras. Prueba dentro de un momento.');
// Los sitios, iguales en todos
export const SITIOS = {
  nombres: ['Primero', 'Segundo', 'Tercero', 'Cuarto'], rotulos: ['Primer sitio', 'Segundo sitio', 'Tercer sitio', 'Cuarto sitio'],
  colores: [{ c: 'var(--fill)' }, { c: 'var(--gold-fill)' }, { c: 'var(--p2)' }, { c: 'var(--p3)' }], min: 2, inicio: [0, 1], lado: ['abajo', 'abajo', 'abajo', 'abajo'], orden: [0, 1, 2, 3],
};

// ---------------- Pantalla ----------------
// Lo de alrededor del tablero: una tarjeta por jugador con sus puntos, lo que queda de partida y la línea de lo que va pasando
export function marco(escena, g, e) {
  const num = {}, queda = h('div', { class: 'du-mid' }), voz = g.voz();
  for (const i of g.juegan) { num[i] = h('b', { class: 'du-pt', 'data-v': e.pts[i] }, String(e.pts[i])); g.hueco(i).replaceChildren(num[i]); g.nota(i, ''); }
  const fila = h('div', { class: 'du-marca n' + g.juegan.length }, ...g.juegan.map((i) => g.tarjeta(i)));
  if (g.juegan.length === 2) fila.children[0].after(queda);
  escena.append(fila, g.juegan.length === 2 ? voz : h('div', { class: 'du-dice' }, queda, voz));
  let quien = null, dicho = null;
  const M = {
    voz,
    queda(n, uno, varios) { queda.innerHTML = `<b>${n}</b> <span>${n === 1 ? uno : varios}</span>`; },
    // Los puntos de todos, contando desde los que se veían. de: de dónde salen volando los del sitio i
    puntos(x, i = null, de = null) {
      for (const k of g.juegan) {
        const antes = +num[k].dataset.v || 0, v = x.pts[k]; if (antes === v) continue;
        num[k].dataset.v = v; countUp(num[k], v, { ms: 420 }); pop(num[k], { to: 1.3 });
        if (k === i && de) floatText(de, (v > antes ? '+' : '−') + Math.abs(v - antes));
      }
    },
    // El turno: lo que ha pasado y a quién le toca. Con varias personas en esta pantalla, además, un cartel al cambiar de una a otra
    toca(i, ultimo = '', { mio = true, haz = '' } = {}) {
      g.di(`${ultimo ? ultimo + ' ' : ''}${!mio ? (g.bot(i) ? `Juega ${suyo(g, i)}.` : `Le toca a ${suyo(g, i)}.`) : haz || (g.solo == null ? `Te toca, ${suyo(g, i)}.` : '<b>Te toca.</b>')}`);
      if (mio && g.solo == null && i !== quien && !still()) {
        const b = h('div', { class: 'du-flash', 'aria-hidden': 'true', style: { '--pc': g.color(i).c } }, h('span', {}, 'Turno de'), h('b', {}, g.nombre(i)));
        escena.append(b);
        anim(b, [{ opacity: 0, scale: .9 }, { opacity: 1, scale: 1, offset: .16 }, { opacity: 1, scale: 1, offset: .76 }, { opacity: 0, scale: 1.03 }], { duration: 1150, fill: 'both' }).then(() => b.remove());
      }
      if (mio) quien = i;
    },
    // ¿Es la primera vez que se pide que juegue i con este estado? La red avisa a menudo, y lo que se esté preparando no se toca
    // Sin nada: se vuelve a empezar
    nuevo(i, est = null) { if (est && dicho === est) return false; dicho = est; return true; },
  };
  if (!e.fin && !g.personas.includes(e.t)) M.toca(e.t, '', { mio: false }); // si empieza un vecino, o alguien desde otro aparato
  return M;
}
// Al acabar una palabra o una tanda, el botón de siempre espera a que se haya leído. A distancia no espera para siempre: los demás siguen
export function pasada(g, b) {
  let ok = null;
  return {
    toca() { if (!ok) return false; const f = ok; ok = null; f(); return true; }, // true si el toque del botón era para esto
    espera: (texto) => new Promise((f) => { b.disabled = false; b.textContent = texto; ok = f; if (g.lejos) g.pausa(9000).then(() => { if (ok === f) { ok = null; f(); } }); }),
  };
}
export const suyo = (g, i) => `<b>${esc(g.nombre(i))}</b>`;
export const tarde = (g, i) => `Se acabó el tiempo de ${suyo(g, i)}.`;
export const tiembla = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

// Palabras conseguidas por cada jugador, en columnas
export function wordLists(g) {
  const cols = {};
  for (const i of g.juegan) cols[i] = h('div', { class: 'du-words', style: { '--pc': g.color(i).c } });
  return {
    el: h('div', { class: 'du-lists n' + g.juegan.length }, ...Object.values(cols)),
    add(i, w, star = false, quiet = false) {
      const c = h('span', { class: 'du-w' + (star ? ' star' : '') }, UP(w));
      cols[i].append(c); cols[i].scrollTop = 9999;
      if (!quiet) pop(c, { from: 0.4, delay: 200 });
      return c;
    },
    clear() { for (const c of Object.values(cols)) c.innerHTML = ''; },
  };
}
export const chance = (p) => Math.random() < p;
export { rnd };
