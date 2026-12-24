// Mosaico escondido (nonograma): al resolverlo sale un dibujo, uno de los azulejos. Hay dos lápices, «Se pinta» y «No se pinta»: un toque (o un arrastre) es «quizá» y otro encima,
// seguro. Con el ratón, el botón izquierdo usa el lápiz elegido y el derecho, el otro; en el móvil, el otro sale al mantener pulsado.
import { h, tap, toast, sinToast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { pick, shuffle, tier } from '../util.js';
import { motivo } from '../motivos.js';
import { dibujo, hayDibujos } from './mosaico-banco.js';
import { deal, pop, wave, burst, touch } from '../anim.js';

export const clueOf = (line) => { const out = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out.length ? out : [0]; };
// Lo que se sabe de una línea (1 pintada, 0 no, -1 sin decidir): casillas iguales en todas las formas de colocar sus grupos
function forced(clue, known) {
  const n = known.length, blocks = clue[0] === 0 ? [] : clue, yes = Array(n).fill(0); let total = 0;
  const arr = Array(n).fill(0);
  const rec = (bi, start) => {
    if (bi === blocks.length) { for (let i = start; i < n; i++) if (known[i] === 1) return; total++; for (let i = 0; i < n; i++) yes[i] += i < start ? arr[i] : 0; return; }
    let need = 0; for (let j = bi + 1; j < blocks.length; j++) need += blocks[j] + 1;
    for (let p = start; p + blocks[bi] + need <= n; p++) {
      if (p > start && known[p - 1] === 1) break;
      let ok = true; for (let i = p; i < p + blocks[bi]; i++) if (known[i] === 0) { ok = false; break; }
      const q = p + blocks[bi]; if (ok && q < n && known[q] === 1) ok = false;
      if (!ok) continue;
      for (let i = start; i < p; i++) arr[i] = 0; for (let i = p; i < q; i++) arr[i] = 1; if (q < n) arr[q] = 0;
      rec(bi + 1, Math.min(n, q + 1));
    }
  };
  rec(0, 0);
  return total ? yes.map((k) => (k === total ? 1 : k === 0 ? 0 : -1)) : null;
}
export const lineOf = (n, k, row) => Array.from({ length: n }, (_, i) => (row ? k * n + i : i * n + k));
// Se resuelve línea a línea, sin probar a ver qué pasa. Devuelve cuántas vueltas hacen falta (0: no se puede)
export function rounds(rows, cols, n) {
  const g = Array(n * n).fill(-1);
  for (let it = 1; it < 60; it++) {
    let changed = false;
    for (const row of [true, false]) for (let k = 0; k < n; k++) {
      const idx = lineOf(n, k, row), known = idx.map((p) => g[p]); if (known.every((v) => v >= 0)) continue;
      const f = forced(row ? rows[k] : cols[k], known); if (!f) return 0;
      f.forEach((v, i) => { if (v >= 0 && known[i] < 0) { g[idx[i]] = v; changed = true; } });
    }
    if (g.every((v) => v >= 0)) return it;
    if (!changed) return 0;
  }
  return 0;
}

const TINTAS = ['#1F4E8C', '#0B6B45', '#A8443A', '#6B3A63', '#1F3A68', '#8A5A2B']; // color de las casillas mientras se resuelve
export const ladoMos = (lv) => tier(lv, [8, 8, 9, 10, 10, 11, 12, 13, 14, 15]);
const mayus = (t) => t[0].toUpperCase() + t.slice(1);
const SI = 1, NO = 2, QSI = 3, QNO = 4, PULSADO = 480;
const pinta = (v) => v === SI || v === QSI; // «quizá sí» también cuenta como pintada: si todo cuadra, está resuelto
// Cada lápiz: [quizá, seguro], nombre y cómo se llama cada marca
const LAPICES = [[QSI, SI, 'Se pinta', 'quizá, sí'], [QNO, NO, 'No se pinta', 'quizá, no']];
const sigue = (v, k) => { const [q, x] = LAPICES[k]; return v === q ? x : v === x ? 0 : q; }; // nada → quizá → seguro → nada

export const nonograma = {
  id: 'nonograma', fam: 'razon', name: 'Mosaico escondido', themed: false,
  gen({ lv, recent }) {
    // Entre unos cuantos dibujos, en los niveles bajos el más sencillo y en los altos el que da más que pensar: más vueltas para
    // resolverlo, más grupos en cada línea y menos líneas vacías
    const n = ladoMos(lv), l = shuffle([...Array(hayDibujos(n)).keys()]).map((i) => dibujo(n, i)), nuevos = l.filter((d) => !recent || !recent.has('mo:' + d.id));
    const s = (nuevos.length ? nuevos : l).slice(0, lv >= 8 ? 5 : 3).map((d) => {
      const rows = Array.from({ length: n }, (_, r) => clueOf(lineOf(n, r, true).map((p) => d.sol[p]))), cols = Array.from({ length: n }, (_, c) => clueOf(lineOf(n, c, false).map((p) => d.sol[p])));
      const it = rounds(rows, cols, n), grupos = [...rows, ...cols].reduce((k, x) => k + (x[0] ? x.length : -1), 0) / (2 * n);
      return { ...d, rows, cols, it, reto: Math.min(it, 8) + 4 * grupos };
    }).sort((a, b) => (lv >= 6 ? b.reto - a.reto : a.reto - b.reto))[0];
    return { ...s, tinta: pick(TINTAS), items: ['mo:' + s.id] };
  },
  mount(el, s, done) {
    const { n } = s, m = (n - 1) / 2;
    rules(el, 'Descubre el dibujo escondido', '');
    const st = Array(n * n).fill(0), given = new Set();
    let hints = 0, ended = false, lapiz = 0;
    const strokes = []; // cada toque o arrastre: { v, prev: lo que había en cada casilla }
    const grid = h('div', { class: 'nono' + (n >= 10 ? ' chico' : ''), style: { gridTemplateColumns: `auto repeat(${n},1fr)`, gridTemplateRows: `repeat(${n + 1},auto)`, '--tint': s.tinta } });
    grid.append(h('div', { class: 'ncorner' }));
    const colEls = s.cols.map((cl) => { const d = h('div', { class: 'nclue nc' }, ...cl.map((x) => h('span', {}, String(x)))); grid.append(d); return d; });
    const rowEls = [], cells = [], cut = n >= 8 ? 5 : 99;
    for (let r = 0; r < n; r++) {
      const d = h('div', { class: 'nclue nr' }, ...s.rows[r].map((x) => h('span', {}, String(x)))); rowEls.push(d); grid.append(d);
      for (let c = 0; c < n; c++) {
        const b = h('button', { class: 'ncell' + (c % cut === 0 && c ? ' cl' : '') + (r % cut === 0 && r ? ' ct' : ''), type: 'button', 'aria-label': `Fila ${r + 1}, columna ${c + 1}`, style: { '--fin': s.col[r * n + c] || 'transparent' } });
        b._p = r * n + c; b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); begin(b._p); finish(); } });
        cells.push(b); grid.append(b);
      }
    }
    const lineOk = (k, row) => clueOf(lineOf(n, k, row).map((p) => (pinta(st[p]) ? 1 : 0))).join() === (row ? s.rows[k] : s.cols[k]).join();
    const mark = (e, ok) => { if (ok && !e.classList.contains('ok')) pop(e, { to: 1.2 }); e.classList.toggle('ok', ok); };
    const NAMES = ['', 'on', 'x', 'qs', 'qn'];
    const draw = () => {
      cells.forEach((b, p) => { for (let v = 1; v < 5; v++) b.classList.toggle(NAMES[v], st[p] === v); b.classList.toggle('given', given.has(p)); });
      for (let k = 0; k < n; k++) { mark(rowEls[k], lineOk(k, true)); mark(colEls[k], lineOk(k, false)); }
    };
    const guide = (p) => { rowEls.forEach((e, k) => e.classList.toggle('cur', p != null && k === Math.floor(p / n))); colEls.forEach((e, k) => e.classList.toggle('cur', p != null && k === p % n)); };

    // ---- Un toque o un arrastre: la primera casilla decide qué marca se pone, y cambian con ella las que estaban igual ----
    let cur = null, espera = 0;
    const begin = (p, k = lapiz) => { cur = { was: st[p], v: sigue(st[p], k), p0: p, axis: null, prev: new Map() }; paint(p); };
    const paint = (p) => {
      if (given.has(p) || cur.prev.has(p) || st[p] !== cur.was) return;
      cur.prev.set(p, st[p]); st[p] = cur.v; draw(); guide(p); pop(cells[p], { from: .6, ms: 150 });
    };
    const deshaz = () => { for (const [p, v] of cur.prev) st[p] = v; };
    const over = (x, y) => { const e = document.elementFromPoint(x, y), c = e && e.closest('.ncell'); return c && grid.contains(c) ? c._p : null; };
    const reach = (p) => { // todas las casillas entre la primera y p, en la fila o la columna por la que se va
      const [r0, c0, r, c] = [Math.floor(cur.p0 / n), cur.p0 % n, Math.floor(p / n), p % n];
      if (!cur.axis) { if (p === cur.p0) return; clearTimeout(espera); cur.axis = Math.abs(r - r0) > Math.abs(c - c0) ? 'c' : 'f'; }
      if (cur.axis === 'f') for (let k = c0; ; k += Math.sign(c - c0)) { paint(r0 * n + k); if (k === c) break; }
      else for (let k = r0; ; k += Math.sign(r - r0)) { paint(k * n + c0); if (k === r) break; }
    };
    const finish = () => { clearTimeout(espera); if (!cur) return; const k = cur; cur = null; if (k.prev.size) { touch(); strokes.push({ v: k.v, prev: k.prev }); check(); } };
    grid.addEventListener('pointerdown', (e) => {
      if (ended || cur || (e.button && e.button !== 2)) return; const p = over(e.clientX, e.clientY); if (p == null) return;
      const raton = e.pointerType === 'mouse', id = e.pointerId; if (raton) e.preventDefault();
      begin(p, e.button === 2 ? 1 - lapiz : lapiz); cur.id = id;
      // Con el dedo quieto en la casilla se cambia al otro lápiz, solo para este trazo
      if (!raton) espera = setTimeout(() => { if (!cur || cur.axis || !grid.isConnected) return; deshaz(); begin(p, 1 - lapiz); cur.id = id; draw(); touch(); }, PULSADO);
    });
    grid.addEventListener('contextmenu', (e) => e.preventDefault());
    grid.addEventListener('pointermove', (e) => { if (!cur || e.pointerId !== cur.id) return; const p = over(e.clientX, e.clientY); if (p != null) reach(p); });
    grid.addEventListener('pointerup', (e) => { if (cur && e.pointerId === cur.id) finish(); });
    // Se ha apoyado un segundo dedo para ampliar: lo que se había empezado a marcar no cuenta
    grid.addEventListener('pointercancel', (e) => { clearTimeout(espera); if (!cur || e.pointerId !== cur.id) return; deshaz(); cur = null; draw(); });
    addEventListener('pointerup', function up(e) { if (!grid.isConnected) { removeEventListener('pointerup', up); return; } if (cur && e.pointerId === cur.id) finish(); });

    // Al terminar, las casillas toman los colores del dibujo desde el centro hacia fuera y se convierten en el azulejo del que salen
    const show = () => {
      sinToast();
      s.sol.forEach((v, p) => (st[p] = v ? SI : 0)); draw(); guide(null); zoom.reset();
      const far = (p) => Math.hypot(Math.floor(p / n) - m, (p % n) - m);
      cells.forEach((b, p) => { b.style.transitionDelay = `${Math.round(far(p) * 45)}ms`; }); grid.classList.add('solved');
      wave([...cells.keys()].filter((p) => s.sol[p]).sort((a, b) => far(a) - far(b)).map((p) => cells[p]), { step: 15, up: 6 }); burst(grid, { n: 22, spread: 130 });
      const dib = h('div', { class: 'ndib', html: `<svg viewBox="${s.caja}" aria-hidden="true">${motivo(s.id).d}</svg>` }); grid.append(dib);
      const nom = h('div', { class: 'nnom' }, mayus(s.nom)), caja = el.querySelector('.nmarks'); nom.style.minHeight = caja.offsetHeight + 'px'; caja.replaceWith(nom); pop(nom, { from: .7, delay: 900 });
      setTimeout(() => { grid.classList.add('dibujo'); }, 1000);
    };
    const check = () => { if (ended) return; for (let k = 0; k < n; k++) if (!lineOk(k, true) || !lineOk(k, false)) return; ended = true; show(); setTimeout(() => done({ score: Math.max(0.4, 1 - 0.08 * hints), text: `Era <b>${s.nom}</b>.${hints ? ` Lo has sacado con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 2300); };
    // Borrar: lo que se puso en el último toque o arrastre (de seguro se vuelve a quizá, y de quizá, a nada)
    const undo = () => { if (ended) return; for (;;) { const k = strokes.pop(); if (!k) return; const l = k.v ? [...k.prev.keys()].filter((p) => st[p] === k.v && !given.has(p)) : []; if (l.length) { l.forEach((p) => (st[p] = k.prev.get(p))); guide(l[l.length - 1]); draw(); check(); return; } } };
    const clear = () => { if (ended) return; st.forEach((_, p) => { if (!given.has(p)) st[p] = 0; }); strokes.length = 0; guide(null); draw(); };
    // Pista: primero corrige lo que esté mal; si no, da una casilla que ya se puede deducir de una sola línea
    const hint = () => {
      if (ended) return;
      const wrong = [...st.keys()].filter((p) => st[p] && pinta(st[p]) !== !!s.sol[p]), seguros = wrong.filter((p) => st[p] === SI || st[p] === NO); let p = wrong.length ? pick(seguros.length ? seguros : wrong) : null, why = seguros.length ? 'Esta casilla estaba mal.' : 'Este «quizá» no era.';
      if (p == null) {
        const know = st.map((v) => (v ? (pinta(v) ? 1 : 0) : -1)), found = [];
        for (const row of [true, false]) for (let k = 0; k < n; k++) { const idx = lineOf(n, k, row), known = idx.map((q) => know[q]); if (known.every((v) => v >= 0)) continue; const f = forced(row ? s.rows[k] : s.cols[k], known); if (f) f.forEach((v, i) => { if (v >= 0 && known[i] < 0) found.push([idx[i], v, `${row ? 'la fila' : 'la columna'} ${k + 1}`]); }); }
        const f = pick(found.filter((x) => x[1] === 1).length ? found.filter((x) => x[1] === 1) : found);
        if (f) { p = f[0]; why = `Por los números de ${f[2]}, aquí ${f[1] ? 'se pinta' : 'no se pinta'}.`; } else { p = pick([...st.keys()].filter((q) => pinta(st[q]) !== !!s.sol[q])); if (p == null) return; why = 'Una casilla del dibujo.'; }
      }
      hints++; st[p] = s.sol[p] ? SI : NO; given.add(p); guide(p); draw(); zoom.reveal(cells[p]); pop(cells[p], { from: .4 }); toast(why); check();
    };
    const give = () => { if (ended) return; ended = true; const tot = s.sol.filter(Boolean).length, good = s.sol.filter((v, p) => v && pinta(st[p])).length, bad = st.filter((v, p) => pinta(v) && !s.sol[p]).length; show(); setTimeout(() => done({ score: Math.max(0, 0.55 * (good - bad) / tot - 0.03 * hints), text: `Era <b>${s.nom}</b>. Tenías bien ${good} de las ${tot} casillas pintadas.` }), 2300); };
    const raton = matchMedia('(hover:hover) and (pointer:fine)').matches;
    const marks = LAPICES.map(([q, x, t, son], k) => { const b = h('button', { type: 'button', class: 'nmark', 'aria-label': `${t}: un toque, quizá; dos, seguro` }, h('i', { class: 'ncell ' + NAMES[q] }), h('i', { class: 'ncell ' + NAMES[x] }), h('span', {}, t, h('small', {}, son))); tap(b, () => { lapiz = k; pens(); pop(b, { to: 1.04 }); }, 60); return b; });
    const pens = () => marks.forEach((b, k) => { b.setAttribute('aria-pressed', String(k === lapiz)); if (raton) b.querySelector('small').textContent = k === lapiz ? 'botón izquierdo' : 'botón derecho'; });
    const zoom = zoomable(grid, { pan: () => false });
    el.append(fit(zoom, 1, 200, 500), h('div', { class: 'nmarks', style: { '--tint': s.tinta } }, ...marks), gbar(borrar(undo, clear, { ask: 'Se borran todas las marcas que has puesto. Las casillas de las pistas se quedan.' }), gbtn('Pista', hint, 'ghost', 'pista'), terminar(give)));
    pens(); draw(); deal(cells, { from: 'crece', step: 9 });
  },
};
