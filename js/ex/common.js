// Piezas compartidas por los ejercicios
import { zoomable } from '../zoom.js';
import { h, tap, img } from '../ui.js';
import { gbar, borrar } from '../botones.js';
import { shuffle, norm } from '../util.js';
import { flip, flyIn, pop, wave, wiggle, burst } from '../anim.js';

// Palabras que pueden ir en minúscula al principio de una frase
const COMMON = new Set(('el la los las lo un una unos unas al a ante bajo con contra de del desde en entre hacia hasta para por según sin sobre tras y o ni que quien quienes cual cuando como donde no más menos cada todo toda todos todas mucho poco ojos dime dios agua perro gato mal bien en' +
  ' cría haz hombre mujer camarón casa más vale ver ojo cuando al mal a buen').split(/\s+/));
export function chipWords(sentence) {
  const clean = sentence.replace(/[.,;:¡!¿?«»"()]/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ');
  if (words.length && COMMON.has(norm(words[0]))) words[0] = words[0].toLowerCase();
  return words;
}

// Constructor de secuencias tocando fichas (palabras o letras). Los botones de debajo son «Borrar» y los que se pasen en extra
export function builder(el, tokens, { placeholder = 'Toca las piezas en orden', cls = '', fixed = 0, extra = [], onFull }) {
  const answer = h('div', { class: 'answer ' + cls, 'data-ph': placeholder });
  const pool = h('div', { class: 'pool ' + cls });
  const order = shuffle(tokens.map((t, i) => ({ t, i })));
  const placed = [];
  const poolBtns = order.map(({ t, i }) => {
    const b = h('button', { class: 'chipbtn', type: 'button' }, t);
    tap(b, () => place(i, b), 120);
    pool.append(b);
    return { i, b };
  });
  function place(i, b) {
    if (b.classList.contains('used') || placed.length >= tokens.length) return;
    const from = b.getBoundingClientRect();
    b.classList.add('used');
    const pb = h('button', { class: 'chipbtn placed', type: 'button' }, tokens[i]);
    const rec = { i, b, pb };
    tap(pb, () => {
      if (placed.indexOf(rec) < fixed) return;
      const at = pb.getBoundingClientRect();
      flip(() => answer.children, () => { placed.splice(placed.indexOf(rec), 1); pb.remove(); b.classList.remove('used'); }, { ms: 220 });
      flyIn(b, at);
    }, 120);
    // La pieza va de su hueco a la respuesta, y las que ya estaban le hacen sitio
    flip(() => answer.children, () => { placed.push(rec); answer.append(pb); }, { ms: 220, enter: false });
    flyIn(pb, from);
    if (placed.length === tokens.length && onFull) onFull(placed.map((p) => tokens[p.i]), placed);
  }
  for (let k = 0; k < fixed; k++) {
    const pb = poolBtns.find((x) => tokens[x.i] === tokens[k] && !x.b.classList.contains('used'));
    if (pb) place(pb.i, pb.b);
  }
  // Devuelve las últimas piezas puestas hasta dejar k
  const back = (k) => {
    const out = placed.slice(Math.max(k, fixed)).map((r) => [r, r.pb.getBoundingClientRect()]);
    flip(() => answer.children, () => { placed.length -= out.length; out.forEach(([r]) => { r.pb.remove(); r.b.classList.remove('used'); }); }, { ms: 220 });
    out.forEach(([r, at]) => flyIn(r.b, at));
  };
  const del = borrar(() => back(placed.length - 1), () => back(0));
  el.append(answer, pool, h('div', { class: 'grow' }), gbar(del, ...extra));
  return {
    clear() { while (placed.length > fixed) { const r = placed.pop(), at = r.pb.getBoundingClientRect(); r.pb.remove(); r.b.classList.remove('used'); flyIn(r.b, at); } },
    mark(correctTokens) {
      const bad = placed.filter((p, k) => tokens[p.i] !== correctTokens[k]).map((p) => p.pb);
      placed.forEach((p) => p.pb.classList.add(bad.includes(p.pb) ? 'bad' : 'ok'));
      if (bad.length) bad.forEach((x) => wiggle(x)); else { wave(placed.map((p) => p.pb)); burst(answer, { n: 16, spread: 90 }); }
    },
    lock() { del.disabled = true; pool.querySelectorAll('button').forEach((b) => (b.disabled = true)); answer.querySelectorAll('button').forEach((b) => (b.disabled = true)); },
  };
}

// Selección ordenada de elementos (cronología, secuencias)
export function orderPicker(el, entries, { render, onDone, numbered = true, cls = '' }) {
  const list = h('div', { class: 'olist' + (cls || (entries.length > 6 ? ' many' : '')) });
  const seq = [];
  const btns = entries.map((e, i) => {
    const n = h('span', { class: 'n' }, '');
    const b = h('button', { class: 'oitem', type: 'button' }, n, render(e));
    tap(b, () => {
      const k = seq.indexOf(i);
      if (k >= 0) { if (k === seq.length - 1) { seq.pop(); b.classList.remove('sel'); n.textContent = ''; } return; }
      seq.push(i); b.classList.add('sel'); n.textContent = numbered ? seq.length : '✓'; pop(n, { from: .3 });
      if (seq.length === entries.length) onDone(seq.slice(), btns);
    }, 150);
    list.append(b); return b;
  });
  const drop = () => { const i = seq.pop(); if (i == null) return; btns[i].classList.remove('sel'); btns[i].querySelector('.n').textContent = ''; };
  const open = () => seq.length < entries.length; // con todas puestas ya está enviado
  el.append(list.querySelector('img') ? zoomable(list) : list, h('div', { class: 'grow' }), gbar(borrar(() => { if (open()) drop(); }, () => { if (open()) while (seq.length) drop(); })));
  return { btns, seq };
}

export function itemRow(item, sub) {
  return [item.img ? img(item) : null, h('span', {}, item.label, sub ? h('small', {}, sub) : null)];
}

// Fracción de pares en orden correcto (0..1)
export function orderScore(seq, correctIdx) {
  // seq: índices elegidos; correctIdx: orden correcto de índices
  const pos = new Map(correctIdx.map((x, k) => [x, k]));
  let good = 0, tot = 0;
  for (let a = 0; a < seq.length; a++) for (let b = a + 1; b < seq.length; b++) { tot++; if (pos.get(seq[a]) < pos.get(seq[b])) good++; }
  return tot ? good / tot : 1;
}

export const COLORS = [
  { n: 'rojo', c: '#C0392B' }, { n: 'azul', c: '#1F4E9C' }, { n: 'verde', c: '#1E7B45' },
  { n: 'morado', c: '#7A3E8F' }, { n: 'naranja', c: '#C8641B' }, { n: 'negro', c: '#222222' },
];
export const SHAPES = {
  circle: '<circle cx="50" cy="50" r="38"/>',
  square: '<rect x="14" y="14" width="72" height="72" rx="6"/>',
  tri: '<path d="M50 10 L90 86 L10 86 Z"/>',
  tridown: '<path d="M50 90 L90 14 L10 14 Z"/>',
  diamond: '<path d="M50 6 L94 50 L50 94 L6 50 Z"/>',
  star: '<path d="M50 6l12.9 28.6 31.1 3.3-23.3 21 6.6 30.6L50 73.8 22.7 89.5l6.6-30.6L6 37.9l31.1-3.3z"/>',
  hex: '<path d="M27 10h46l23 40-23 40H27L4 50z"/>',
  heart: '<path d="M50 88S8 62 8 34a21 21 0 0 1 42-6 21 21 0 0 1 42 6c0 28-42 54-42 54z"/>',
};
export function shapeSvg(name, color = 'currentColor', rot = 0) {
  return `<svg viewBox="0 0 100 100" fill="${color}" style="transform:rotate(${rot}deg)">${SHAPES[name]}</svg>`;
}
