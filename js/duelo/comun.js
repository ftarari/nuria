// Piezas comunes a los juegos a dos: vocabulario y manera de elegir del rival, listas de palabras y botones.
import { h, tap } from '../ui.js';
import { C } from '../content.js';
import { rnd, pick, clamp } from '../util.js';
import { pop } from '../anim.js';

export const UP = (w) => w.toUpperCase();
export const pts = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
export const gbar = (...btns) => h('div', { class: 'gbar' }, ...btns.filter(Boolean));
export const gbtn = (label, fn, cls = 'ghost') => { const b = h('button', { class: 'btn small ' + cls, type: 'button' }, label); tap(b, fn); return b; };

// Qué parte de sus jugadas posibles mira el rival según su nivel, de la peor (0) a la mejor (1)
const BAND = [[0, 0.3], [0.2, 0.55], [0.5, 0.82], [0.8, 0.98], [1, 1]];
export function pickByLevel(list, value, lv, band = BAND) {
  if (!list.length) return null;
  const l = list.map((x) => [x, value(x)]).sort((a, b) => a[1] - b[1]);
  const [a, b] = band[clamp(lv, 1, 5) - 1];
  const i = Math.round((a + (b - a) * Math.random()) * (l.length - 1));
  const v = l[i][1], same = l.filter((x) => x[1] === v);
  return pick(same)[0];
}
// El diccionario arrastra abreviaturas y restos que nadie jugaría: valen si alguien las pone, pero ni el rival ni la pista las usan
const ABREV = new Set(('aca adv aes ben cai caj cea cfr cit coa cta cte der dto etc fer fes fil gta han hin hna hno ies imp ing izq kan kas lda leo lic lle loe mor mue nen nin nis nro num oia pag pta pts pza sao sig soc sra sta sto tel vol vta '
  + 'dcha dpto impr inst ltda mtro pbro pdte prov rvdo srta univ yang aprox atte avda depto ejem gob gral pags ptas sras sres telef trad').split(' '));
export const abrev = (w) => ABREV.has(w);
// Palabras que conoce el rival: hasta el nivel 3, solo las corrientes; después, todo el diccionario
let common = null;
export const isCommon = (w) => { if (!common) common = new Set(C.dict().common); return common.has(w); };
export const knows = (w, lv) => lv >= 4 || w.length === 3 || isCommon(w);
export const MAXLEN = [4, 5, 8, 9, 99]; // palabras más largas que ve, por nivel

const LETRAS = [[0, 0.6], [0, 0.7], [0.62, 0.96], [0.86, 0.99], [1, 1]];

// Elección de palabra en los juegos por letras (Atril y Letras vecinas): cuentan más las largas
export function botWord(words, lv, value = (w) => w.length) {
  words = words.filter((w) => !abrev(w));
  let l = words.filter((w) => knows(w, lv) && w.length <= MAXLEN[lv - 1]);
  if (!l.length) l = words.filter((w) => w.length <= Math.max(4, MAXLEN[lv - 1]));
  if (lv > 1 && l.some((w) => w.length > 3)) l = l.filter((w) => w.length > 3);
  return pickByLevel(l, value, lv, LETRAS);
}

// Palabras conseguidas por cada jugador, en dos columnas
export function wordLists() {
  const cols = [0, 1].map((i) => h('div', { class: 'du-words p' + i }));
  return {
    el: h('div', { class: 'du-lists' }, ...cols),
    add(i, w, star = false, quiet = false) {
      const c = h('span', { class: 'du-w' + (star ? ' star' : '') }, UP(w));
      cols[i].append(c); cols[i].scrollTop = 9999;
      if (!quiet) pop(c, { from: 0.4, delay: 200 });
      return c;
    },
    clear() { cols.forEach((c) => (c.innerHTML = '')); },
  };
}
export const chance = (p) => Math.random() < p;
export { rnd };
