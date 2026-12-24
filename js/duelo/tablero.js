// Tablero de palabras a dos: cada uno con su atril, por turnos, sobre el mismo tablero.
import { h, tap, fit, openSheet, hideSheet, adapta } from '../ui.js';
import { zoomable } from '../zoom.js';
import { mtool, setLab, borrar } from '../botones.js';
import { shuffle, listaY } from '../util.js';
import { drawWords, THEME_WORD } from '../ex/vocab.js';
import { still, flyIn, pop, wave, burst, touch as tick } from '../anim.js';
import { PLENO, VAL, BAG, ALPHA, TWO, TWOPRE, geometry, evalMove } from '../ex/mesa.js';
import { allMoves } from './mesa-motor.js';
import { UP, pts, knows, abrev, pickByLevel } from './comun.js';

const PLABEL = { tp: '×3', dp: '×2', tl: '×3', dl: '×2' };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 4.4L19 4l-1.6 4.9L22 12l-4.6 3.1L19 20l-4.4-2.4L12 22l-2.6-4.4L5 20l1.6-4.9L2 12l4.6-3.1L5 4l4.4 2.4z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="#FFFCF5"/></svg>';
const LARGO = [4, 5, 7, 11, 11]; // palabra más larga que forma el rival, por nivel
const BANDA = [[0, 0.35], [0.3, 0.65], [0.6, 0.95], [0.72, 0.94], [1, 1]]; // qué parte de sus jugadas mira, de la peor (0) a la mejor (1)
const PISTAS = 3, COMODINES = 2;
const LADO = { 5: 9, 8: 11, 0: 13 }; // el tablero crece con lo larga que es la partida

export const tablero = {
  desc: 'Cada uno con sus fichas',
  rival: [
    'Palabras corrientes de hasta cuatro letras, y se conforma con pocos puntos.',
    'Palabras corrientes de hasta cinco letras, casi nunca las mejores.',
    'Usa bien las palabras conocidas, pero no siempre ve la mejor jugada.',
    'Conoce todo el diccionario y casi siempre juega fuerte.',
    'Encuentra siempre la jugada que más puntos da.',
  ],
  rules: ({ vs, opts, theme }) => [
    `${opts.t ? `Hay <b>${opts.t} turnos</b> para cada uno. ` : ''}En el tuyo formas una palabra en fila o en columna, <b>unida a las del tablero</b>. Todo lo que se lea junto tiene que ser palabra.`,
    `Las casillas de color multiplican la <b>letra</b> (azules) o la <b>palabra</b> entera (doradas). Colocar las siete fichas de una vez da <b>${PLENO} puntos más</b>.`,
    ...(theme ? [`Las palabras ${THEME_WORD[theme]} valen <b>el doble</b>.`] : []),
    'En vez de jugar puedes <b>cambiar</b> fichas o <b>pasar</b>. Las dos cosas gastan el turno.',
    ...(opts.t ? [] : ['La partida acaba cuando no quedan fichas o nadie puede seguir. A cada uno se le resta el valor de las fichas que le sobren.']),
    ...(vs ? [`Tienes <b>${PISTAS} pistas</b> por partida.`] : opts.f === 'tapadas' ? ['Tus fichas salen tapadas: destápalas con el móvil en la mano.'] : []),
  ],
  secs: (o) => ({ 5: 360, 8: 600, 0: 900 })[o.t],
  tiempo: [60, 120, 180],
  fin: () => 'Al acabarse se envía lo que haya puesto, si vale; si no, pasa el turno.',
  opts: [
    { key: 't', title: 'Partida', def: 8, values: [[5, 'Corta', '5 turnos, tablero de 9'], [8, 'Normal', '8 turnos, tablero de 11'], [0, 'Completa', 'todas las fichas, de 13']] },
    { key: 'f', title: 'Fichas del otro', only: 'dos', off: 'vista', def: 'tapadas', values: [['tapadas', 'Tapadas', 'cada uno ve las suyas'], ['vista', 'A la vista', 'sin esconder nada']] },
  ],
  gen({ theme, mix, C, opts, recent }) {
    if (C.dict().all.size < 5000) return null;
    const dict = C.dict().of(theme);
    const [o] = drawWords(C, { theme, mix }, 1, (x) => x.w.length >= 4 && x.w.length <= 7 && dict.has(x.w) && !recent.has('tb:' + x.w), { share: [4, 4, 0, 3] });
    if (!o) return null;
    return { n: LADO[opts.t], start: o.w, bag: shuffle([...Object.entries(BAG).flatMap(([l, n]) => Array(n).fill(l)), ...Array(COMODINES).fill('?')]) };
  },
  mount(el, s, g, st0) {
    const G = geometry(s.n), cellsN = s.n * s.n;
    const dict = g.C.dict(), mine = g.theme ? dict.of(g.theme) : null;
    const suya = (w) => !!mine && mine.accepts(w); // las de la temática elegida valen el doble
    const valid = (w) => (w.length === 2 ? TWO.has(w) : w.length >= 3 && (dict.has(w) || (!!mine && mine.has(w)))); // lo que juegan el rival y la pista
    const accepts = (w) => (w.length === 2 ? TWO.has(w) : w.length >= 3 && dict.accepts(w)); // lo que puede poner una persona
    let pre = null;
    const hasPre = (w) => { if (!pre) pre = [dict.prefixes(), ...(mine ? [mine.prefixes()] : []), TWOPRE]; return pre.some((x) => x.has(w)); };
    let st = st0;
    if (!st) {
      st = { board: Array(cellsN).fill(null), bag: s.bag.slice(), racks: [[], []], uid: 0, turns: [0, 0], idle: 0, last: null, lastCells: [], best: [null, null], hints: PISTAS };
      const c0 = Math.floor((s.n - s.start.length) / 2);
      [...s.start].forEach((l, i) => (st.board[G.P(G.mid, c0 + i)] = { l }));
      draw(0); draw(1);
    }
    function draw(p) { while (st.racks[p].length < 7 && st.bag.length) st.racks[p].push({ id: ++st.uid, l: st.bag.pop() }); }
    const hide = !g.vs && g.opts.f === 'tapadas';
    const who = (p) => (g.bot(p) ? 'El móvil' : `<b>${g.name(p)}</b>`);
    let own = g.vs ? 0 : g.cur;  // de quién es el atril que se ve
    let covered = hide, on = false, sel = -1, swapMode = false, swapSel = new Set(), dropped = null, ended = false;
    const pend = new Map();
    const rack = () => st.racks[own];

    const grid = h('div', { class: 'mesa', style: { '--n': s.n } });
    const cellEl = Array.from({ length: cellsN }, (_, p) => { const c = h('div', { class: 'mc' + (G.prem[p] ? ' ' + G.prem[p] : ''), 'data-p': p }); grid.append(c); return c; });
    const rackEl = h('div', { class: 'mrack' });
    const play = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar');
    const tool = (label, fn, icon) => mtool(label, () => { if (!ended) fn(); }, icon);
    const free = () => on && !covered;
    const bMix = tool('Mezclar', () => { if (covered) return; st.racks[own] = shuffle(rack()); sel = -1; render(); }, 'mezclar');
    // Quita del tablero la última ficha puesta (o, al cambiar fichas, la última marcada); si se mantiene, todas
    const bBack = borrar(
      () => { if (ended || !free()) return; const l = swapMode ? swapSel : pend; l.delete([...l.keys()].pop()); sel = -1; render(); },
      () => { if (ended || !free()) return; recall(); swapSel.clear(); render(); }, { tool: true });
    const bSwap = tool('Cambiar', () => {
      if (!free()) return;
      if (!st.bag.length) { g.say('Ya no quedan fichas en la bolsa para cambiar.', 'warn'); return; }
      recall(); swapMode = !swapMode; swapSel = new Set(); render();
    }, 'cambiar');
    const bHint = g.vs ? tool('Pista', () => { if (free()) hint(); }, 'pista') : null;
    const bPass = tool('Pasar', () => { if (free()) askPass(); }, 'pasar');
    const tools = h('div', { class: 'mtools' }, bBack, bMix, bSwap, bHint, bPass);
    tools.style.gridTemplateColumns = `repeat(${tools.children.length},minmax(0,1fr))`;
    const zoom = zoomable(grid, { pan: (e) => !e.target.closest('.mc.pend') });
    el.append(fit(zoom, 1, 200, 560), rackEl, play, tools);

    const tileHTML = (l, blank) => `<b>${UP(l)}</b>${blank ? '' : `<i>${VAL[l] || 0}</i>`}`;
    const letters = () => new Map([...pend].map(([p, t]) => [p, { l: t.l, blank: t.blank }]));
    const inPend = (id) => [...pend.values()].some((t) => t.id === id);
    const tilesNow = () => [...rackEl.querySelectorAll('[data-id]'), ...grid.querySelectorAll('[data-id]')];
    function render() {
      const old = still() ? null : new Map(tilesNow().map((e) => [e.dataset.id, e.getBoundingClientRect()]));
      if (old && dropped) old.set(String(dropped[0]), dropped[1]);
      dropped = null; paint();
      if (!old) return;
      let k = 0;
      tilesNow().forEach((e) => { const a = old.get(e.dataset.id); if (a) flyIn(e, a, { ms: 240 }); else pop(e, { from: .3, delay: 50 * k++ }); });
    }
    function paint() {
      const last = new Set(st.lastCells);
      cellEl.forEach((c, p) => {
        const t = st.board[p], q = pend.get(p);
        c.classList.toggle('has', !!(t || q)); c.classList.toggle('pend', !!q); c.classList.toggle('last', !!t && last.has(p)); c.classList.toggle('blankt', !!((t && t.blank) || (q && q.blank)));
        c.innerHTML = t || q ? `<span class="mtl"${q ? ` data-id="${q.id}"` : ''}>${tileHTML((t || q).l, (t || q).blank)}</span>` : G.prem[p] === 'st' ? STAR : G.prem[p] ? `<small>${PLABEL[G.prem[p]]}</small>` : '';
      });
      rackEl.innerHTML = '';
      rackEl.classList.toggle('p0', own === 0); rackEl.classList.toggle('p1', own === 1);
      rack().forEach((t, i) => {
        if (covered) { rackEl.append(h('span', { class: 'mtile back' })); return; }
        if (inPend(t.id)) { rackEl.append(h('span', { class: 'mslot' })); return; }
        rackEl.append(h('button', { class: 'mtile' + (i === sel ? ' sel' : '') + (swapSel.has(t.id) ? ' mark' : '') + (t.l === '?' ? ' joker' : ''), type: 'button', 'data-i': i, 'data-id': t.id, 'aria-label': t.l === '?' ? 'Comodín' : 'Letra ' + UP(t.l), html: t.l === '?' ? '<b>✱</b><i>0</i>' : tileHTML(t.l) }));
      });
      for (let k = rack().length; k < 7; k++) rackEl.append(h('span', { class: 'mslot empty' }));
      for (const b of tools.children) b.disabled = ended || covered || (!on && b !== bMix);
      if (bHint) { setLab(bHint, `Pista (${st.hints})`); if (!st.hints) bHint.disabled = true; }
      setLab(bSwap, swapMode ? 'No cambiar' : 'Cambiar');
      if (ended) { play.disabled = true; play.textContent = 'Partida terminada'; return; }
      if (covered) { play.disabled = false; play.textContent = `Soy ${g.name(own)}: ver mis fichas`; return; }
      if (!on) { play.disabled = true; play.textContent = 'Juega el móvil'; return; }
      if (swapMode) {
        g.say('Toca las fichas que quieres devolver a la bolsa. Cambiar gasta el turno.');
        play.disabled = !swapSel.size; play.textContent = swapSel.size ? `Cambiar ${swapSel.size} ${swapSel.size === 1 ? 'ficha' : 'fichas'}` : 'Elige qué fichas cambiar';
        return;
      }
      if (!pend.size) { play.disabled = true; play.textContent = 'Enviar'; sayTurn(); return; }
      const ev = evalMove(G, st.board, letters(), accepts, suya);
      if (!ev.words.length) { g.say(ev.msg, 'warn'); play.disabled = true; play.textContent = 'Enviar'; return; }
      g.say(ev.words.map((x) => `<span class="mw ${x.ok ? 'ok' : 'no'}">${UP(x.w)}<small>${x.ok ? x.pts : '✕'}</small></span>`).join('') + (ev.ok ? (ev.pleno ? `<span class="mmsg">¡Las siete fichas! +${PLENO} puntos.</span>` : doble(ev)) : `<span class="mmsg">${ev.msg}</span>`), ev.ok ? '' : 'warn');
      play.disabled = !ev.ok; play.textContent = ev.ok ? `Enviar · ${pts(ev.total)}` : 'Enviar';
    }
    const doble = (ev) => { const l = ev.words.filter((x) => x.own).map((x) => UP(x.w)); return l.length ? `<span class="mmsg">${listaY(l)} ${l.length > 1 ? 'valen' : 'vale'} el doble por ser ${THEME_WORD[g.theme]}.</span>` : ''; };
    const sayTurn = () => {
      const i = g.cur;
      const t = st.last || (g.theme ? `Las palabras ${THEME_WORD[g.theme]} valen el doble.` : `En el centro está ${UP(s.start)}.`);
      g.say(`${t} ${g.bot(i) ? 'Piensa el móvil.' : `Te toca, <b>${g.name(i)}</b>.`}`);
    };
    function recall() { pend.clear(); sel = -1; }
    function placeAt(p, i) {
      const t = rack()[i];
      if (st.board[p] || pend.has(p) || !t || inPend(t.id)) return;
      if (t.l === '?') { askLetter((l) => { if (l && !st.board[p] && !pend.has(p)) pend.set(p, { id: t.id, l, blank: true }); sel = -1; render(); }); return; }
      pend.set(p, { id: t.id, l: t.l, blank: false }); sel = -1; render();
    }
    function askLetter(cb) {
      const box = h('div', { class: 'mletters' });
      ALPHA.forEach((l) => { const b = h('button', { class: 'key', type: 'button' }, UP(l)); tap(b, () => { hideSheet(); cb(l); }, 80); box.append(b); });
      const no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar'); tap(no, () => { hideSheet(); cb(null); });
      openSheet(h('div', { class: 'in town-sheet' }, h('h3', {}, '¿Qué letra será el comodín?'), h('p', { class: 'ex' }, 'Vale cualquier letra, pero no suma puntos.'), box, no));
    }
    function askPass() {
      const yes = h('button', { class: 'btn', type: 'button' }, 'Pasar el turno'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Seguir pensando');
      tap(no, hideSheet); tap(yes, () => { hideSheet(); recall(); st.idle++; st.last = `${who(g.cur)} pasa.`; st.lastCells = []; endTurn(); });
      openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Pasas el turno?'), h('p', { class: 'ex' }, st.bag.length ? 'También puedes cambiar fichas, que gasta el turno igual pero te da letras nuevas.' : 'Ya no quedan fichas en la bolsa.'), yes, no));
    }

    // Tocar y arrastrar fichas
    let drag = null, justDragged = false;
    const cellFrom = (x, y) => { const e = document.elementFromPoint(x, y), c = e && e.closest ? e.closest('.mc') : null; return c && grid.contains(c) ? +c.dataset.p : null; };
    const overRack = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest && e.closest('.mrack')); };
    const startDrag = (e, src, target) => { if (!free() || swapMode) return; drag = { src, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId }; try { target.setPointerCapture(e.pointerId); } catch (err) { /* sin captura: seguimos igual */ } };
    rackEl.addEventListener('pointerdown', (e) => { const b = e.target.closest('.mtile'); if (b && b.dataset.i) startDrag(e, { i: +b.dataset.i }, b); });
    grid.addEventListener('pointerdown', (e) => { const c = e.target.closest('.mc'); if (c && pend.has(+c.dataset.p)) startDrag(e, { p: +c.dataset.p }, c); });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) {
        const t = drag.src.i != null ? rack()[drag.src.i] : pend.get(drag.src.p);
        drag.moved = true; drag.tid = t.id;
        drag.ghost = h('div', { class: 'mghost', html: t.l === '?' ? '<b>✱</b>' : tileHTML(t.l, t.blank) }); document.body.append(drag.ghost);
        const x = tilesNow().find((y) => y.dataset.id === String(t.id)); if (x) x.style.opacity = .3;
      }
      if (!drag.moved) return;
      drag.ghost.style.transform = `translate(${e.clientX - 24}px, ${e.clientY - 60}px)`;
      const p = cellFrom(e.clientX, e.clientY - 36);
      cellEl.forEach((c, q) => c.classList.toggle('over', q === p && !st.board[q] && !pend.has(q)));
      e.preventDefault();
    }, { passive: false });
    const endDrag = (e, cancel) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      cellEl.forEach((c) => c.classList.remove('over'));
      if (!d.moved) return;
      dropped = [d.tid, d.ghost.getBoundingClientRect()]; d.ghost.remove(); tick();
      justDragged = true; setTimeout(() => (justDragged = false), 60);
      const p = cancel ? null : cellFrom(e.clientX, e.clientY - 36);
      if (d.src.i != null) { if (p != null) placeAt(p, d.src.i); }
      else if (p != null && !st.board[p] && !pend.has(p)) { const t = pend.get(d.src.p); pend.delete(d.src.p); pend.set(p, t); }
      else if (p == null && !cancel && overRack(e.clientX, e.clientY)) pend.delete(d.src.p);
      if (dropped) render();
    };
    el.addEventListener('pointerup', (e) => endDrag(e, false));
    el.addEventListener('pointercancel', (e) => endDrag(e, true));
    rackEl.addEventListener('click', (e) => {
      const b = e.target.closest('.mtile'); if (justDragged || !free() || !b || !b.dataset.i) return;
      const i = +b.dataset.i;
      if (swapMode) { const id = rack()[i].id; if (swapSel.has(id)) swapSel.delete(id); else swapSel.add(id); } else { sel = sel === i ? -1 : i; tick(); }
      render();
    });
    grid.addEventListener('click', (e) => {
      const c = e.target.closest('.mc'); if (justDragged || !free() || swapMode || !c) return;
      const p = +c.dataset.p;
      if (pend.has(p)) { pend.delete(p); render(); return; }
      if (st.board[p]) return;
      if (sel >= 0) placeAt(p, sel); else g.say(adapta('Primero toca una ficha de abajo y luego la casilla.'), 'warn');
    });
    tap(play, () => {
      if (ended) return;
      if (covered) { covered = false; render(); return; }
      if (!on) return;
      if (swapMode) { if (swapSel.size) change([...swapSel]); return; }
      const m = letters(), ev = evalMove(G, st.board, m, accepts, suya);
      if (ev.ok) commit(m, ev, [...pend.values()].map((t) => t.id));
    });

    function change(ids) {
      const p = g.cur, back = st.racks[p].filter((t) => ids.includes(t.id)).map((t) => t.l);
      st.racks[p] = st.racks[p].filter((t) => !ids.includes(t.id));
      draw(p); st.bag = shuffle([...st.bag, ...back]);
      swapMode = false; swapSel = new Set(); st.idle++; st.lastCells = [];
      st.last = `${who(p)} cambia ${back.length} ${back.length === 1 ? 'ficha' : 'fichas'}.`;
      endTurn();
    }
    async function commit(m, ev, ids) {
      const p = g.cur; on = false;
      st.lastCells = [...m.keys()];
      for (const [q, t] of m) st.board[q] = t;
      st.racks[p] = st.racks[p].filter((t) => !ids.includes(t.id));
      pend.clear(); sel = -1; st.idle = 0;
      st.last = `${who(p)}: ${ev.words.map((x) => UP(x.w)).join(', ')}, ${pts(ev.total)}${ev.pleno ? ' con las siete fichas' : ''}.`;
      if (!st.best[p] || ev.total > st.best[p][1]) st.best[p] = [ev.words[0].w, ev.total];
      draw(p);
      paint();
      const tl = st.lastCells.slice().sort((a, b) => a - b).map((q) => cellEl[q].firstElementChild);
      if (g.bot(p)) { tl.forEach((t, k) => flyIn(t, g.card(p), { ms: 380, delay: k * 130, arc: 20 })); await g.wait(tl.length * 130 + 320); } else wave(tl, { step: 60, up: 8 });
      g.add(p, ev.total, tl[Math.floor(tl.length / 2)]);
      if (ev.pleno || ev.total >= 20) burst(tl[Math.floor(tl.length / 2)], { n: 18, spread: 80 });
      if (!g.bot(p)) await g.wait(650);
      endTurn();
    }
    function endTurn() {
      const p = g.cur; on = false; st.turns[p]++;
      const out = !st.racks[p].length && !st.bag.length;
      if (out || st.idle >= 4 || (g.opts.t && st.turns[0] >= g.opts.t && st.turns[1] >= g.opts.t)) { end(out ? p : -1); return; }
      g.next();
    }
    function end(out) {
      ended = true; covered = false; recall();
      const bits = [];
      if (!g.opts.t) { // partida completa: se restan las fichas que sobran
        const v = st.racks.map((r) => r.reduce((a, t) => a + (t.l === '?' ? 0 : VAL[t.l]), 0));
        const at = [0, 1].filter((i) => v[i]).map((i) => { g.add(i, -v[i]); return `${pts(v[i])} ${g.bot(i) ? 'al móvil' : 'a ' + g.name(i)}`; });
        if (at.length) bits.push(`Por las fichas sin colocar se restan ${at.join(' y ')}.`);
      }
      render();
      const b = [0, 1].filter((i) => st.best[i]).map((i) => `${UP(st.best[i][0])} (${g.bot(i) ? 'el móvil' : g.name(i)}, ${st.best[i][1]})`);
      if (b.length) bits.push(`Mejores jugadas: ${b.join(' y ')}.`);
      g.say(st.last || '');
      g.finish(bits.join(' '));
    }

    // ---- Rival ----
    // Entre una línea y otra del tablero deja respirar a la pantalla
    const breathe = () => { let t = performance.now(); return async () => { if (performance.now() - t > 24) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); } }; };
    async function choose(p, lv) {
      const moves = await allMoves(G, st.board, st.racks[p].map((t) => t.l), valid, hasPre, breathe());
      let l = moves.map((m) => ({ m, ev: evalMove(G, st.board, m, valid, suya) })).filter((x) => x.ev.ok && !x.ev.words.some((w) => abrev(w.w)));
      const main = (x) => x.ev.words[0].w, small = (w) => w.length <= LARGO[lv - 1] && (TWO.has(w) || w.length === 3 || knows(w, lv));
      const mine = l.filter((x) => small(main(x)));
      if (mine.length) l = mine; else if (lv <= 2 && st.bag.length) l = [];
      return l.length ? pickByLevel(l, (x) => x.ev.total, lv, BANDA) : null;
    }
    const idsFor = (p, m) => { const f = st.racks[p].slice(); return [...m.values()].map((t) => { const k = f.findIndex((x) => x && (t.blank ? x.l === '?' : x.l === t.l)); const id = f[k].id; f[k] = null; return id; }); };
    async function bot(p) {
      const [mv] = await Promise.all([choose(p, g.lv), g.think(1.3)]);
      if (!g.alive()) return;
      if (mv) { commit(mv.m, mv.ev, idsFor(p, mv.m)); return; }
      if (st.bag.length) { const r = shuffle(st.racks[p]); change(r.slice(0, Math.min(r.length, st.bag.length, 4)).map((t) => t.id)); return; }
      st.idle++; st.last = 'El móvil pasa.'; st.lastCells = []; endTurn();
    }
    async function hint() {
      if (swapMode) { swapMode = false; swapSel = new Set(); }
      recall(); on = false; render(); g.say('Buscando una jugada…');
      const x = await choose(own, 4);
      if (!g.alive()) return;
      on = true;
      if (!x) { render(); g.say(st.bag.length ? 'No veo ninguna jugada con estas fichas. Prueba a cambiar algunas.' : 'No queda ninguna jugada con estas fichas.', 'warn'); return; }
      st.hints--;
      const ids = idsFor(own, x.m); let k = 0;
      for (const [q, t] of x.m) pend.set(q, { id: ids[k++], l: t.l, blank: t.blank });
      render();
    }
    paint();
    return {
      state: () => st,
      turn(i) {
        const left = g.opts.t ? g.opts.t - st.turns[i] : st.bag.length;
        g.mid(String(left), g.opts.t ? (left === 1 ? 'turno más' : 'turnos más') : left === 1 ? 'ficha en la bolsa' : 'en la bolsa');
        zoom.reset(); recall(); swapMode = false; swapSel = new Set();
        if (!g.vs) { own = i; covered = hide; }
        on = !g.bot(i);
        render(); sayTurn();
        if (g.bot(i)) bot(i);
      },
      espera: () => on && !covered && !ended,
      agotado(i) {
        if (drag) { if (drag.ghost) drag.ghost.remove(); drag = null; }
        const m = letters(), ev = m.size ? evalMove(G, st.board, m, accepts, suya) : null;
        if (ev && ev.ok) { commit(m, ev, [...pend.values()].map((t) => t.id)); return; }
        recall(); st.idle++; st.last = g.tarde(i); st.lastCells = []; endTurn();
      },
      off() { if (drag && drag.ghost) drag.ghost.remove(); },
    };
  },
};
