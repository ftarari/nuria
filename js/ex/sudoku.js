// Sudoku: el de siempre, con números; o con dibujos, si se elige una temática o se cambia durante la partida.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, borrar, terminar, dudosas } from '../botones.js';
import { arrastra } from '../arrastre.js';
import { pick, shuffle, esFacil } from '../util.js';
import { escalera, peldano, azar } from '../niveles.js';
import { TEMAS_M, motivo, motivoSvg, motivosDe } from '../motivos.js';
import { deal, pop, wave, burst, wiggle } from '../anim.js';

// ---------- Reglas: filas, columnas y recuadros, como listas de casillas ----------
const memo = {};
function rejilla(n) {
  if (memo[n]) return memo[n];
  const [br, bc] = n === 9 ? [3, 3] : [2, 3], units = [];
  for (let i = 0; i < n; i++) { units.push(Array.from({ length: n }, (_, k) => i * n + k)); units.push(Array.from({ length: n }, (_, k) => k * n + i)); }
  for (let r = 0; r < n; r += br) for (let c = 0; c < n; c += bc) units.push(Array.from({ length: n }, (_, k) => (r + Math.floor(k / bc)) * n + c + (k % bc)));
  const of = Array.from({ length: n * n }, (_, p) => units.filter((u) => u.includes(p))), peers = of.map((us, p) => [...new Set(us.flat())].filter((q) => q !== p));
  return (memo[n] = { n, br, bc, units, of, peers, all: (1 << n) - 1 });
}
const uno = (m) => 31 - Math.clz32(m), solo = (m) => m && !(m & (m - 1));
const bits = (m) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
// Lo que cabe en cada casilla vacía (en bits); 0 en las llenas
function candidatos(g, R) { return g.map((v, p) => { if (v >= 0) return 0; let m = R.all; for (const q of R.peers[p]) if (g[q] >= 0) m &= ~(1 << g[q]); return m; }); }

function llena(n) {
  const R = rejilla(n), g = Array(n * n).fill(-1);
  const go = () => {
    let best = -1, bm = 0, bk = 99; const c = candidatos(g, R);
    for (let p = 0; p < g.length; p++) if (g[p] < 0) { const k = bits(c[p]); if (k < bk) { bk = k; best = p; bm = c[p]; } }
    if (best < 0) return true;
    if (!bk) return false;
    for (const v of shuffle([...Array(n).keys()].filter((x) => bm & (1 << x)))) { g[best] = v; if (go()) return true; }
    g[best] = -1; return false;
  };
  go(); return g;
}
// Resuelve razonando, como una persona. tec 1: casillas con un solo número posible o números con un solo sitio;
// 2: además, números que en un recuadro solo caben en una línea; 3: además, parejas. Si lo consigue, la solución es única
function razona(g0, R, tec) {
  const g = g0.slice(), c = candidatos(g, R);
  let left = g.filter((x) => x < 0).length;
  const put = (p, v) => { g[p] = v; c[p] = 0; left--; for (const q of R.peers[p]) c[q] &= ~(1 << v); };
  while (left) {
    let move = false;
    for (let p = 0; p < g.length; p++) if (g[p] < 0) { if (!c[p]) return false; if (solo(c[p])) { put(p, uno(c[p])); move = true; } }
    if (move) continue;
    for (const u of R.units) for (let v = 0; v < R.n; v++) { let at = -1, k = 0; for (const p of u) if (c[p] & (1 << v)) { at = p; k++; } if (k === 1) { put(at, v); move = true; } }
    if (move) continue;
    if (tec < 2) return false;
    for (const u of R.units) for (let v = 0; v < R.n && !move; v++) {
      const at = u.filter((p) => c[p] & (1 << v)); if (at.length < 2 || at.length > 3) continue;
      for (const w of R.of[at[0]]) if (w !== u && at.every((p) => w.includes(p))) for (const p of w) if (!at.includes(p) && c[p] & (1 << v)) { c[p] &= ~(1 << v); move = true; }
    }
    if (move) continue;
    if (tec < 3) return false;
    for (const u of R.units) {
      const two = u.filter((p) => c[p] && bits(c[p]) === 2);
      for (let i = 0; i < two.length; i++) for (let j = i + 1; j < two.length; j++) if (c[two[i]] === c[two[j]]) for (const p of u) if (p !== two[i] && p !== two[j] && c[p] & c[two[i]]) { c[p] &= ~c[two[i]]; move = true; }
      for (let a = 0; a < R.n && !move; a++) for (let b = a + 1; b < R.n; b++) { const m = (1 << a) | (1 << b), at = u.filter((p) => c[p] & m); if (at.length === 2 && at.every((p) => (c[p] & m) === m) && at.some((p) => c[p] !== m)) { at.forEach((p) => (c[p] = m)); move = true; } }
      if (move) break;
    }
    if (!move) return false;
  }
  return true;
}
// n: lado · d: números que se dan (con decimales, unas veces uno más) · t: cuánto hay que razonar
export const NIVELES = escalera({ n: 6, d: 22, t: 1 }, `
  d- d- d- d- d-                      d- d- d- d- n=9,d=48                 d- d- d- d- d-2                     d- d- d- d- d-2                     d-.6 d-.6 d-.6 d-.6 d-.6
  d-.6 d-.6 d-.6 d-.6 d-.6            d-.4,t=2 d-.4 d-.4 d-.4 d-.4         d-.4 d-.4 d-.2,t=3 d-.5 d-.5        d-.6 d-.6 d-.6 d-.6 d-.6            d-.3 d-.3 d-.3 d-.3`);
export const nivelSdk = (lv) => { const { n, d, t } = peldano(lv, NIVELES); return { n, dados: d, tec: t }; };
function crea({ n, dados, tec }) {
  const R = rejilla(n), t0 = Date.now(); let best = null, bv = 1e9;
  do {
    const sol = llena(n), g = sol.slice(); let k = n * n;
    for (const p of shuffle([...Array(n * n).keys()])) { if (k <= dados) break; const v = g[p]; g[p] = -1; if (razona(g, R, tec)) k--; else g[p] = v; }
    const easy = tec > 1 && razona(g, R, tec - 1), val = (k - dados) + (easy ? 6 : 0);
    if (val < bv) { bv = val; best = { n, sol, puzzle: g }; }
  } while (bv > 0 && Date.now() - t0 < 320);
  return best;
}

let dib = null; // en esta sesión: con dibujos (true) o con números (false); null, según se haya elegido temática
export const sudoku = {
  id: 'sudoku', fam: 'razon', name: 'Sudoku', themed: 'elegida', long: true, cabe: 10,
  gen({ lv, theme }) {
    const N = nivelSdk(lv);
    return { ...crea({ ...N, dados: azar(N.dados) }), dibujos: shuffle(motivosDe(theme || pick(TEMAS_M))).slice(0, N.n), conTema: !!theme, tenue: esFacil(lv), items: [] };
  },
  mount(el, s, done) {
    const { n, sol, puzzle } = s, R = rejilla(n);
    rules(el, 'Completa el cuadro', '');
    const g = puzzle.slice(), notes = g.map(() => 0), dud = g.map(() => false), order = [], free = puzzle.filter((x) => x < 0).length;
    let sel = -1, foco = -1, modo = '', hints = 0, ended = false, con = dib === null ? s.conTema : dib;
    const cosa = (v) => (con ? `«${motivo(s.dibujos[v]).n}»` : `el ${v + 1}`);
    const svg = s.dibujos.map(motivoSvg), sign = (v) => (con ? svg[v] : `<b>${v + 1}</b>`);
    const grid = h('div', { class: `sdk n${n}`, style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const cells = g.map((v, p) => {
      const r = Math.floor(p / n), c = p % n;
      const b = h('button', { class: 'sdc' + (v >= 0 ? ' given' : '') + ((c + 1) % R.bc === 0 && c < n - 1 ? ' br' : '') + ((r + 1) % R.br === 0 && r < n - 1 ? ' bb' : ''), type: 'button', 'aria-label': `Fila ${r + 1}, columna ${c + 1}` });
      tap(b, () => { if (ended) return; if (puzzle[p] >= 0) { foco = foco === g[p] && sel < 0 ? -1 : g[p]; sel = -1; } else if (sel === p) { sel = -1; foco = -1; } else { sel = p; foco = g[p]; } draw(); }, 60);
      grid.append(b); return b;
    });
    const zoom = zoomable(grid);
    const pal = h('div', { class: 'sdpal n' + n, style: { gridTemplateColumns: `repeat(${n},1fr)` } });
    const keys = Array.from({ length: n }, (_, v) => { const b = h('button', { class: 'sdp', type: 'button' }); tap(b, () => press(v), 60); pal.append(b);
      // También se lleva el número con el dedo hasta su casilla
      return arrastra(b, { que: () => !ended, copia: () => b.firstElementChild, donde: (u) => { const c = u.closest && u.closest('.sdc'), p = c ? cells.indexOf(c) : -1; return p >= 0 && puzzle[p] < 0 && (modo !== 'notas' || g[p] < 0) ? c : null; }, zoom, coge: () => { sel = -1; foco = v; draw(); }, suelta: (c) => { if (!c) return; const p = cells.indexOf(c); if (modo === 'notas') { notes[p] |= 1 << v; order.push(p); draw(); } else if (g[p] !== v || dud[p] !== (modo === 'quiza')) put(p, v); } }); });
    const info = h('b', {}), bDud = dudosas(() => { if (!ended) valen(); }, () => { if (ended) return; g.forEach((_, p) => { if (dud[p]) { g[p] = -1; dud[p] = false; } }); foco = -1; draw(); }), seg = h('div', { class: 'seg sdseg' }, ...[['123', false, 'Con números'], ['', true, 'Con dibujos']].map(([t, k, lab]) => { const b = h('button', { type: 'button', 'aria-label': lab, html: k ? svg[0] : t }); tap(b, () => { if (con === k) return; con = dib = k; draw(); deal(keys, { from: 'crece', step: 14 }); }, 60); return b; }));
    const conflicts = () => { const bad = new Set(); g.forEach((v, p) => { if (v >= 0) for (const q of R.peers[p]) if (g[q] === v) { bad.add(p); break; } }); return bad; };
    // Filas, columnas y recuadros completos y bien: en los niveles fáciles se atenúan, porque ahí ya no queda nada que mirar. Con algo dudoso no cuentan
    const hecha = (u) => u.every((q) => g[q] === sol[q] && !dud[q]);
    const draw = () => {
      const listas = new Set(ended || !s.tenue ? [] : R.units.filter(hecha).flat());
      const bad = conflicts(), near = sel >= 0 ? new Set(R.peers[sel]) : null, look = sel >= 0 && g[sel] >= 0 ? g[sel] : foco;
      grid.classList.toggle('dib', con); pal.classList.toggle('dib', con);
      cells.forEach((b, p) => {
        const v = g[p], html = v >= 0 ? sign(v) : notes[p] ? `<span class="nts">${Array.from({ length: n }, (_, k) => `<i>${notes[p] & (1 << k) ? sign(k) : ''}</i>`).join('')}</span>` : '';
        if (b._h !== html) { b.innerHTML = html; b._h = html; }
        b.classList.toggle('sel', p === sel); b.classList.toggle('near', !!near && near.has(p)); b.classList.toggle('same', look >= 0 && v === look && p !== sel); b.classList.toggle('bad', bad.has(p)); b.classList.toggle('duda', dud[p]); b.classList.toggle('ok', listas.has(p));
      });
      keys.forEach((b, v) => { const left = n - g.filter((x) => x === v).length; const html = `${sign(v)}<small>${left > 0 ? left : '✓'}</small>`; if (b._h !== html) { b.innerHTML = html; b._h = html; } b.setAttribute('aria-label', cosa(v)); b.classList.toggle('full', left <= 0); b.classList.toggle('on', sel >= 0 && g[sel] < 0 && modo === 'notas' && !!(notes[sel] & (1 << v))); });
      seg.children[0].setAttribute('aria-pressed', String(!con)); seg.children[1].setAttribute('aria-pressed', String(con));
      const k = g.filter((x) => x < 0).length, dudas = !ended && dud.some(Boolean); info.textContent = k ? `Faltan ${k}` : 'Completo'; info.hidden = dudas; bDud.hidden = !dudas;
      for (const [b, m] of [[pencil, 'notas'], [bQuiza, 'quiza']]) { b.classList.toggle('on', modo === m); b.setAttribute('aria-pressed', String(modo === m)); } pal.dataset.modo = modo;
    };
    const finish = () => { ended = true; dud.fill(false); sel = foco = -1; draw(); zoom.reset(); wave(cells, { step: 9, up: 5, delay: 160 }); burst(grid, { n: 22, spread: 130, delay: 260 }); setTimeout(() => done({ score: Math.max(0.4, 1 - 0.06 * hints), text: `¡Sudoku completo!${hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 900); };
    const put = (p, v, quiza = modo === 'quiza') => {
      g[p] = v; dud[p] = quiza; notes[p] = 0; if (!dud[p]) for (const q of R.peers[p]) notes[q] &= ~(1 << v); // lo dudoso no borra las notas
      order.push(p); foco = v; draw(); pop(cells[p].firstElementChild, { from: .4, ms: 200 });
      if (g.every((x, i) => x === sol[i])) { finish(); return; }
      if (g.every((x) => x >= 0)) toast('Está completo, pero algo se repite. Está marcado en rojo.');
      ola(R.of[p]);
    };
    // Fila, columna o recuadro recién completados
    const ola = (us) => us.forEach((u) => { if (hecha(u)) wave(u.map((q) => cells[q].firstElementChild), { step: 22, up: 5 }); });
    // Dar por bueno todo lo dudoso
    const valen = () => { const l = [...g.keys()].filter((p) => dud[p]), us = R.units.filter((u) => u.some((q) => dud[q])); for (const p of l) { dud[p] = false; for (const q of R.peers[p]) notes[q] &= ~(1 << g[p]); } draw(); ola(us); };
    const press = (v) => {
      if (ended) return;
      if (sel < 0) { foco = foco === v ? -1 : v; draw(); if (foco >= 0 && !told) { told = true; toast('Toca primero una casilla vacía.'); } return; }
      if (modo === 'notas') { if (g[sel] >= 0) return; notes[sel] ^= 1 << v; draw(); return; }
      // El mismo número otra vez: con «Quizá» cambiado, pasa de dudoso a seguro, o al revés
      if (g[sel] === v && dud[sel] === (modo === 'quiza')) return;
      put(sel, v);
    };
    let told = false;
    // Borrar: la casilla elegida; si está vacía, lo último que se haya puesto
    const mine = (p) => p >= 0 && p != null && puzzle[p] < 0 && (g[p] >= 0 || notes[p]);
    const undo = () => { if (ended) return; let p = sel; if (!mine(p)) do p = order.pop(); while (p != null && !mine(p)); if (p == null) return; if (g[p] >= 0) { g[p] = -1; dud[p] = false; } else notes[p] = 0; sel = p; foco = -1; draw(); };
    const clear = () => { if (ended) return; g.forEach((_, p) => { if (puzzle[p] < 0) { g[p] = -1; notes[p] = 0; dud[p] = false; } }); order.length = 0; sel = foco = -1; draw(); };
    // Pista: si hay algo mal, lo señala; si no, pone el número más fácil de razonar y dice por qué
    const hint = () => {
      if (ended) return;
      const wrong = g.findIndex((v, p) => v >= 0 && v !== sol[p]);
      if (wrong >= 0) { hints++; sel = wrong; foco = -1; draw(); zoom.reveal(cells[wrong]); wiggle(cells[wrong], 4); toast(`${dud[wrong] ? 'Este «quizá» no era: aquí' : 'Aquí'} no va ${cosa(g[wrong])}.`); return; }
      const c = candidatos(g, R); let p = -1, why = '';
      const near = sel >= 0 && g[sel] < 0 ? [sel] : [];
      for (const q of [...near, ...g.keys()]) if (p < 0 && g[q] < 0) {
        const v = sol[q];
        const u = R.of[q].findIndex((x) => x.every((w) => w === q || !(c[w] & (1 << v))));
        if (u >= 0) { p = q; why = `En ${['esta fila', 'esta columna', 'este recuadro'][u]}, ${cosa(v)} solo puede ir aquí.`; }
        else if (solo(c[q])) { p = q; why = `En esta casilla solo puede ir ${cosa(v)}.`; }
      }
      if (p < 0) { p = near[0] ?? pick([...g.keys()].filter((q) => g[q] < 0)); why = `Aquí va ${cosa(sol[p])}.`; }
      hints++; sel = p; zoom.reveal(cells[p]); toast(why, 4200); put(p, sol[p], false);
    };
    const give = () => { if (ended) return; ended = true; const good = g.filter((x, i) => x === sol[i] && puzzle[i] < 0).length; g.forEach((_, i) => { g[i] = sol[i]; dud[i] = false; }); sel = foco = -1; draw(); setTimeout(() => done({ score: Math.max(0, 0.6 * good / free - 0.02 * hints), text: `Tenías bien ${good} de ${free} casillas. Aquí lo tienes resuelto.` }), 1000); };
    const cambia = (m, t) => () => { modo = modo === m ? '' : m; draw(); if (modo) toast(t, 2600); };
    const pencil = gbtn('Notas', cambia('notas', 'Notas: apunta en pequeño lo que podría ir en cada casilla.'), 'ghost', 'lapiz'), bQuiza = gbtn('Quizá', cambia('quiza', 'Quizá: lo que pongas ahora queda como dudoso.'), 'ghost', 'quiza');
    el.append(h('div', { class: 'sdtop' }, info, bDud, seg), fit(zoom, 1, 200, 520), pal, gbar(borrar(undo, clear, { ask: 'Se quita todo lo que has puesto, también las notas, y el cuadro vuelve a estar como al principio.' }), pencil, bQuiza, gbtn('Pista', hint, 'ghost', 'pista'), terminar(give)));
    draw(); deal(cells.filter((c) => c.firstElementChild).map((c) => c.firstElementChild), { from: 'crece', step: 10 });
  },
};
