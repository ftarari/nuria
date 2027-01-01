// Juegos de fichas y lógica. Aquí está Escalera de letras; los demás tienen su propio archivo.
// Diseños y nombres propios; ninguno tiene cuenta atrás ni se puede «perder» de golpe.
import { h, tap, toast, fit, rules } from '../ui.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { pick, clamp } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { gemelas } from './gemelas.js';
import { hilera } from './hilera.js';
import { solitario } from './solitario.js';
import { sudoku } from './sudoku.js';
import { nonograma } from './nonograma.js';
import { caminos } from './caminos.js';
import { bloques } from './bloques.js';
import { anim, deal, flyIn, ghostFly, pop, burst } from '../anim.js';

const shake = (el) => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };

// ======================================================================
// Escalera de letras: juntar letras iguales para subir (A+A=B, B+B=C…)
// ======================================================================
const LET = 'ABCDEFGHIJK';
// v: cuántas A hay que juntar (E son 16; F, 32; G, 64…). Si no son justas las de una letra, se pide la siguiente y se empieza con lo que falta ya hecho
const NIV_COMBINAR = escalera({ v: 16 }, `
  v+2 v+2 v+4 v+4 v+4            v+2 v+2 v+2 v+2 v+2            v+2 v+2 v+2 v+2 v+2            v+2 v+2 v+2 v+2 v+4      v+4 v+4 v+4 v+4 v+4
  v+4 v+4 v+4 v+4 v+4            v+4 v+4 v+4 v+4 v+8            v+8 v+8 v+8 v+8 v+16           v+16 v+16 v+16 v+16 v+16 v+16 v+16 v+16 v+16`);
// { goal: la letra a la que hay que llegar, dadas: las que ya están en el tablero }, con la A como 1
export function metaDe(lv) {
  const { v } = peldano(lv, NIV_COMBINAR), goal = Math.ceil(Math.log2(v)) + 1, falta = 2 ** (goal - 1) - v;
  return { goal, dadas: [7, 6, 5, 4, 3, 2, 1, 0].filter((b) => falta & (1 << b)).map((b) => b + 1) };
}
const combinar = {
  id: 'combinar', fam: 'razon', name: 'Escalera de letras', themed: false, long: true, cabe: 8,
  gen({ lv }) { return { ...metaDe(lv), items: [] }; },
  mount(el, s, done) {
    rules(el, `Junta letras iguales hasta llegar a la ${LET[s.goal - 1]}`, 'Desliza el dedo sobre el tablero o usa las flechas. Dos A forman una B, dos B una C…');
    const N = 4;
    let g = Array(N * N).fill(0), prev = null, moves = 0, ended = false;
    const spawn = () => { const e = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (!e.length) return -1; const p = pick(e); g[p] = Math.random() < 0.9 ? 1 : 2; return p; };
    for (const v of s.dadas) g[pick(g.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0))] = v;
    spawn(); spawn();
    const board = h('div', { class: 'c48' });
    const cells = Array.from({ length: N * N }, () => { const c = h('div', { class: 'c48c' }); board.append(c); return c; });
    const target = h('div', { class: 'c48goal' });
    const tile = (i) => cells[i].firstElementChild;
    const draw = () => {
      cells.forEach((c, i) => { c.innerHTML = ''; if (g[i]) c.append(h('b', { class: 'c48t v' + Math.min(g[i], 9) }, LET[g[i] - 1])); });
      const best = Math.max(...g);
      target.innerHTML = '';
      for (let v = 1; v <= s.goal; v++) target.append(h('span', { class: 'v' + Math.min(v, 9) + (v <= best ? ' got' : '') }, LET[v - 1]));
    };
    const slide = (dir) => {
      if (ended) return;
      const ng = g.slice(); let moved = false; const merged = [], from = {}; // from: de qué casillas viene cada ficha
      for (let k = 0; k < N; k++) {
        const idx = Array.from({ length: N }, (_, i) => (dir === 'L' ? k * N + i : dir === 'R' ? k * N + (N - 1 - i) : dir === 'U' ? i * N + k : (N - 1 - i) * N + k));
        const src = idx.filter((p) => ng[p]), vals = src.map((p) => ng[p]);
        const out = [];
        for (let i = 0; i < vals.length; i++) {
          if (i + 1 < vals.length && vals[i] === vals[i + 1]) { out.push(vals[i] + 1); merged.push(idx[out.length - 1]); from[idx[out.length - 1]] = [src[i], src[i + 1]]; i++; }
          else { out.push(vals[i]); from[idx[out.length - 1]] = [src[i]]; }
        }
        idx.forEach((p, i) => { const v = out[i] || 0; if (ng[p] !== v) moved = true; ng[p] = v; });
      }
      if (!moved) { shake(board); return; }
      // Las que se juntan viajan como copias; el resto se desliza a su casilla y la nueva aparece al final
      merged.forEach((p) => from[p].forEach((q) => ghostFly(tile(q), cells[p], { ms: 140 })));
      prev = g; g = ng; moves++; const born = spawn(); draw();
      for (const [p, q] of Object.entries(from)) if (q.length === 1 && q[0] !== +p) flyIn(tile(p), cells[q[0]], { ms: 140, arc: .01 });
      merged.forEach((p) => { anim(tile(p), [{ opacity: 0, scale: .9 }, { opacity: 0, scale: .9, offset: .4 }, { opacity: 1, scale: 1.16, offset: .68 }, { opacity: 1, scale: 1 }], { duration: 330 }); if (g[p] >= 4) burst(tile(p), { n: 8, spread: 34, delay: 140 }); });
      if (born >= 0) pop(tile(born), { from: .2, ms: 180, delay: 130 });
      if (Math.max(...g) >= s.goal) { ended = true; setTimeout(() => done({ score: 1, text: `¡Has llegado a la ${LET[s.goal - 1]} en ${moves} movimientos!` }), 600); return; }
      const canMove = g.some((v, i) => !v || (i % N < N - 1 && g[i + 1] === v) || (i + N < N * N && g[i + N] === v));
      if (!canMove) toast('No quedan movimientos. Puedes deshacer el último o terminar.');
    };
    let sx = 0, sy = 0, down = false;
    board.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; try { board.setPointerCapture(e.pointerId); } catch (err) {} });
    board.addEventListener('pointerup', (e) => {
      if (!down) return; down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    });
    // Con el teclado del ordenador, las flechas hacen lo mismo que las de la pantalla: una jugada cada vez, aunque se dejen pulsadas
    const tecla = (e) => {
      if (!el.isConnected) { document.removeEventListener('keydown', tecla); return; }
      const d = { ArrowLeft: 'L', ArrowUp: 'U', ArrowDown: 'D', ArrowRight: 'R' }[e.key];
      if (!d || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !document.getElementById('sheet').hidden) return;
      e.preventDefault(); if (e.repeat) return;
      if (document.activeElement) document.activeElement.blur(); // si no, el último botón tocado con el ratón se queda con el borde de «elegido»
      slide(d);
    };
    document.addEventListener('keydown', tecla);
    const arrow = (d, path, label) => { const b = h('button', { class: 'arrow', type: 'button', 'aria-label': label, html: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>` }); tap(b, () => slide(d), 90); return b; };
    const pad = h('div', { class: 'arrows' }, arrow('L', 'M15 6l-6 6 6 6', 'Izquierda'), arrow('U', 'M6 15l6-6 6 6', 'Arriba'), arrow('D', 'M6 9l6 6 6-6', 'Abajo'), arrow('R', 'M9 6l6 6-6 6', 'Derecha'));
    el.append(target, fit(board, 1, 200, 440), pad, gbar(gbtn('Deshacer', () => { if (ended || !prev) return; g = prev; prev = null; draw(); cells.forEach((c, i) => tile(i) && pop(tile(i), { from: .85, ms: 160 })); }, 'ghost', 'deshacer'), terminar(() => { if (ended) return; ended = true; const best = Math.max(...g); done({ score: clamp((2 ** best - 2 ** (s.dadas[0] || 0)) / (2 ** s.goal - 2 ** (s.dadas[0] || 0)), 0, 1) * 1.1, text: `Has llegado hasta la ${LET[best - 1]}.` }); })));
    draw(); deal(target.children, { step: 30 }); deal(cells.map((c) => c.firstElementChild), { from: 'crece', step: 120, delay: 200 });
  },
};

export default [gemelas, sudoku, nonograma, caminos, solitario, combinar, bloques, hilera];
