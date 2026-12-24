// Piezas compartidas por los ejercicios
import { zoomable } from '../zoom.js';
import { h, tap, img } from '../ui.js';
import { gbar, borrar } from '../botones.js';
import { pop } from '../anim.js';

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
