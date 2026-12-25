// Tablero de palabras entre varios: cada uno con su atril, por turnos, sobre el mismo tablero.
import { h, tap, fit, openSheet, hideSheet, adapta } from '../ui.js';
import { zoomable } from '../zoom.js';
import { mtool, setLab, borrar } from '../botones.js';
import { shuffle, listaY } from '../util.js';
import { C } from '../content.js';
import { drawWords, THEME_WORD } from '../ex/vocab.js';
import { still, flyIn, pop, wave, burst, touch as tick } from '../anim.js';
import { PLENO, VAL, BAG, ALPHA, TWO, TWOPRE, geometry, evalMove } from '../ex/mesa.js';
import { allMoves } from './mesa-motor.js';
import { UP, pts, knows, abrev, pickByLevel, SITIOS, copia, nuevo, sigue, turno, jugadas, fin, marco, suyo, tarde, conPalabras, dura } from './comun.js';

const PLABEL = { tp: '×3', dp: '×2', tl: '×3', dl: '×2' };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 4.4L19 4l-1.6 4.9L22 12l-4.6 3.1L19 20l-4.4-2.4L12 22l-2.6-4.4L5 20l1.6-4.9L2 12l4.6-3.1L5 4l4.4 2.4z" fill="currentColor"/><circle cx="12" cy="12" r="3" fill="#FFFCF5"/></svg>';
const LARGO = [4, 5, 7, 11, 11]; // palabra más larga que forma un vecino, por nivel
const BANDA = [[0, 0.35], [0.3, 0.65], [0.6, 0.95], [0.72, 0.94], [1, 1]]; // qué parte de sus jugadas mira, de la peor (0) a la mejor (1)
const PISTAS = 3, COMODINES = 2;
const LADO = { 5: 9, 8: 11, 0: 13 }; // el tablero crece con lo larga que es la partida y, si son más de dos, un poco más
const FICHAS = [...Object.entries(BAG).flatMap(([l, n]) => Array(n).fill(l)), ...Array(COMODINES).fill('?')];

// ---------------- Reglas ----------------
// Jugadas: { t: 'pon', f: [[casilla, ficha, letra], …], w: [palabras], v: puntos, p: pistas gastadas } · { t: 'cambia', f: [fichas], p } · { t: 'pasa', p }
// Las palabras y los puntos los trae la jugada, porque el diccionario no es cosa de las reglas
const roba = (e, i) => { while (e.racks[i].length < 7 && e.bag.length) e.racks[i].push({ id: ++e.uid, l: e.bag.pop() }); };
export const reglas = {
  id: 'tablero', sv: 1,
  crea({ n, opts }, azar) {
    const lado = opts.s.n, mid = (lado - 1) / 2, e = nuevo(n, opts, { n: lado, max: opts.t, board: Array(lado * lado).fill(null), bag: azar.baraja(FICHAS), racks: Array.from({ length: n }, () => []), uid: 0, turns: Array(n).fill(0), pi: Array(n).fill(PISTAS), best: Array(n).fill(null), idle: 0, last: null });
    const c0 = Math.floor((lado - opts.s.start.length) / 2);
    [...opts.s.start].forEach((l, k) => { e.board[mid * lado + c0 + k] = { l }; });
    for (const i of e.j) roba(e, i);
    return e;
  },
  turno, jugadas, fin,
  aplica(e0, j, azar) {
    if (e0.fin) return null;
    const e = copia(e0), i = e.t, R = e.racks[i];
    if (j.t === 'pon') {
      if (!j.f || !j.f.length) return null;
      for (const [p, id, l] of j.f) {
        const k = R.findIndex((x) => x.id === id); if (k < 0 || e.board[p] || (R[k].l !== '?' && R[k].l !== l)) return null;
        e.board[p] = R[k].l === '?' ? { l, blank: true } : { l }; R.splice(k, 1);
      }
      e.pts[i] += j.v; e.idle = 0; if (!e.best[i] || j.v > e.best[i][1]) e.best[i] = [j.w[0], j.v];
      e.last = { i, t: 'pon', w: j.w, v: j.v, c: j.f.map((x) => x[0]) };
      roba(e, i);
    } else if (j.t === 'cambia') {
      const fuera = R.filter((x) => j.f.includes(x.id)); if (!fuera.length || !e.bag.length) return null;
      e.racks[i] = R.filter((x) => !j.f.includes(x.id)); roba(e, i); e.bag = azar.baraja([...e.bag, ...fuera.map((x) => x.l)]);
      e.idle++; e.last = { i, t: 'cambia', v: fuera.length };
    } else { e.idle++; e.last = { i, t: j.t === 'tarde' ? 'tarde' : 'pasa' }; }
    e.turns[i]++; e.pi[i] -= j.p || 0;
    if ((!e.racks[i].length && !e.bag.length) || e.idle >= 2 * e.j.length || (e.max && e.j.every((k) => e.turns[k] >= e.max))) {
      e.fin = true;
      if (!e.max) { e.menos = e.racks.map((r) => r.reduce((a, x) => a + (x.l === '?' ? 0 : VAL[x.l]), 0)); for (const k of e.j) e.pts[k] -= e.menos[k]; } // en la completa se restan las fichas que sobran
    } else e.t = sigue(e);
    return e;
  },
};

// ---------------- Las palabras que valen ----------------
function vocabulario(tema) {
  const dict = C.dict(), mia = tema ? dict.of(tema) : null; let pre = null;
  return {
    suya: (w) => !!mia && mia.accepts(w), // las de la temática elegida valen el doble
    valid: (w) => (w.length === 2 ? TWO.has(w) : w.length >= 3 && (dict.has(w) || (!!mia && mia.has(w)))), // lo que juegan los vecinos y la pista
    accepts: (w) => (w.length === 2 ? TWO.has(w) : w.length >= 3 && dict.accepts(w)), // lo que puede poner una persona
    hasPre: (w) => { if (!pre) pre = [dict.prefixes(), ...(mia ? [mia.prefixes()] : []), TWOPRE]; return pre.some((x) => x.has(w)); },
  };
}
let voc = null, vocDe; // el último que se ha usado
const vocab = (tema) => { if (vocDe !== (tema || '') || !voc) { voc = vocabulario(tema); vocDe = tema || ''; } return voc; };
// Entre una línea y otra del tablero deja respirar a la pantalla
const breathe = () => { let t = performance.now(); return async () => { if (performance.now() - t > 24) { await new Promise((ok) => setTimeout(ok, 0)); t = performance.now(); } }; };
// La jugada de quien tiene las fichas del sitio i, según su nivel, o null
async function elige(e, i, lv, tema) {
  const G = geometry(e.n), V = vocab(tema), moves = await allMoves(G, e.board, e.racks[i].map((t) => t.l), V.valid, V.hasPre, breathe());
  let l = moves.map((m) => ({ m, ev: evalMove(G, e.board, m, V.valid, V.suya) })).filter((x) => x.ev.ok && !x.ev.words.some((w) => abrev(w.w)));
  const main = (x) => x.ev.words[0].w, small = (w) => w.length <= LARGO[lv - 1] && (TWO.has(w) || w.length === 3 || knows(w, lv));
  const mias = l.filter((x) => small(main(x)));
  if (mias.length) l = mias; else if (lv <= 2 && e.bag.length) l = [];
  return l.length ? pickByLevel(l, (x) => x.ev.total, lv, BANDA) : null;
}
// Qué fichas del atril son las de una jugada: [[casilla, ficha, letra], …]
const fichasDe = (rack, m) => { const f = rack.slice(); return [...m].map(([p, t]) => { const k = f.findIndex((x) => x && (t.blank ? x.l === '?' : x.l === t.l)), id = f[k].id; f[k] = null; return [p, id, t.l]; }); };
const jugada = (f, ev, p = 0) => ({ t: 'pon', f, w: ev.words.map((x) => x.w), v: ev.total, ...(p ? { p } : {}) });

export const tablero = {
  reglas: { ...reglas, async piensa(e, lv) {
    const x = await elige(e, e.t, lv, e.th);
    if (x) return jugada(fichasDe(e.racks[e.t], x.m), x.ev);
    if (e.bag.length) { const f = shuffle(e.racks[e.t]); return { t: 'cambia', f: f.slice(0, Math.min(f.length, 4)).map((t) => t.id) }; }
    return { t: 'pasa' };
  } },
  sitios: SITIOS, tema: true, tengo: conPalabras, calma: 1.6,
  rival: [
    'Palabras corrientes de hasta cuatro letras, y se conforma con pocos puntos.',
    'Palabras corrientes de hasta cinco letras, casi nunca las mejores.',
    'Usa bien las palabras conocidas, pero no siempre ve la mejor jugada.',
    'Conoce todo el diccionario y casi siempre juega fuerte.',
    'Encuentra siempre la jugada que más puntos da.',
  ],
  como: ({ opts, solo }) => [
    `${opts.t ? `Hay <b>${opts.t} turnos</b> para cada uno. ` : ''}En el tuyo formas una palabra en fila o en columna, <b>unida a las del tablero</b>. Todo lo que se lea junto tiene que ser palabra.`,
    `Las casillas de color multiplican la <b>letra</b> (azules) o la <b>palabra</b> entera (doradas). Colocar las siete fichas de una vez da <b>${PLENO} puntos más</b>.`,
    ...(opts.th || opts.tema ? [`Las palabras ${THEME_WORD[opts.th || opts.tema]} valen <b>el doble</b>.`] : []),
    'En vez de jugar puedes <b>cambiar</b> fichas o <b>pasar</b>. Las dos cosas gastan el turno.',
    ...(opts.t ? [] : ['La partida acaba cuando no quedan fichas o nadie puede seguir. A cada uno se le resta el valor de las fichas que le sobren.']),
    ...(solo ? [`Tienes <b>${PISTAS} pistas</b> por partida.`] : opts.f === 'tapadas' ? ['Si jugáis varios en el mismo dispositivo, tus fichas salen tapadas: destápalas cuando lo tengas tú.'] : []),
  ],
  segundos: ({ opts, juegan }) => dura({ 5: 360, 8: 600, 0: 900 }[opts.t], juegan),
  tiempo: [60, 120, 180],
  alAgotar: () => 'Al acabarse se envía lo que haya puesto, si vale; si no, pasa el turno.',
  opciones: [
    { key: 't', titulo: 'Partida', def: 8, valores: [[5, 'Corta', '5 turnos'], [8, 'Normal', '8 turnos'], [0, 'Completa', 'todas las fichas']] },
    { key: 'f', titulo: 'Fichas de los demás', def: 'tapadas', valores: [['tapadas', 'Tapadas', 'cada uno ve las suyas'], ['vista', 'A la vista', 'sin esconder nada']], si: ({ varios }) => varios },
  ],
  prepara({ theme, mix, C, opts, recent, juegan }) {
    if (C.dict().all.size < 5000) return null;
    const dict = C.dict().of(theme);
    const [o] = drawWords(C, { theme, mix }, 1, (x) => x.w.length >= 4 && x.w.length <= 7 && dict.has(x.w) && !recent.has('tb:' + x.w), { share: [4, 4, 0, 3] });
    if (!o) return null;
    return { n: Math.min(13, LADO[opts.t] + (juegan.length > 2 ? 2 : 0)), start: o.w };
  },
  monta(el, e0, g) {
    let st = e0; // la partida, tal como se ve
    const G = geometry(st.n), cellsN = st.n * st.n, V = vocab(g.opts.th), { suya, accepts } = V;
    const M = marco(el, g, st), hide = g.solo == null && g.opts.f === 'tapadas', conPista = !g.entre;
    let own = g.solo ?? st.t;  // de quién es el atril que se ve
    let covered = hide, on = false, sel = -1, swapMode = false, swapSel = new Set(), dropped = null, gastadas = 0;
    const orden = {}; // cómo tiene colocadas sus fichas cada uno, que es cosa de esta pantalla
    const pend = new Map();
    const rack = () => { const l = st.racks[own], o = (orden[own] || []).filter((id) => l.some((t) => t.id === id)); return [...o.map((id) => l.find((t) => t.id === id)), ...l.filter((t) => !o.includes(t.id))]; };

    const grid = h('div', { class: 'mesa', style: { '--n': st.n } });
    const cellEl = Array.from({ length: cellsN }, (_, p) => { const c = h('div', { class: 'mc' + (G.prem[p] ? ' ' + G.prem[p] : ''), 'data-p': p }); grid.append(c); return c; });
    const rackEl = h('div', { class: 'mrack' });
    const play = h('button', { class: 'btn', type: 'button', disabled: true }, 'Enviar');
    const tool = (label, fn, icon) => mtool(label, () => { if (!st.fin) fn(); }, icon);
    const free = () => on && !covered;
    const bMix = tool('Mezclar', () => { if (covered) return; orden[own] = shuffle(rack()).map((t) => t.id); sel = -1; render(); }, 'mezclar');
    // Quita del tablero la última ficha puesta (o, al cambiar fichas, la última marcada); si se mantiene, todas
    const bBack = borrar(
      () => { if (!free()) return; const l = swapMode ? swapSel : pend; l.delete([...l.keys()].pop()); sel = -1; render(); },
      () => { if (!free()) return; recall(); swapSel.clear(); render(); }, { tool: true });
    const bSwap = tool('Cambiar', () => {
      if (!free()) return;
      if (!st.bag.length) { g.di('Ya no quedan fichas en la bolsa para cambiar.', 'aviso'); return; }
      recall(); swapMode = !swapMode; swapSel = new Set(); render();
    }, 'cambiar');
    const bHint = conPista ? tool('Pista', () => { if (free()) hint(); }, 'pista') : null;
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
      const last = new Set(st.last && st.last.t === 'pon' ? st.last.c : []);
      cellEl.forEach((c, p) => {
        const t = st.board[p], q = pend.get(p);
        c.classList.toggle('has', !!(t || q)); c.classList.toggle('pend', !!q); c.classList.toggle('last', !!t && last.has(p)); c.classList.toggle('blankt', !!((t && t.blank) || (q && q.blank)));
        c.innerHTML = t || q ? `<span class="mtl"${q ? ` data-id="${q.id}"` : ''}>${tileHTML((t || q).l, (t || q).blank)}</span>` : G.prem[p] === 'st' ? STAR : G.prem[p] ? `<small>${PLABEL[G.prem[p]]}</small>` : '';
      });
      rackEl.innerHTML = '';
      rackEl.style.setProperty('--pc', g.color(own).c);
      rack().forEach((t, i) => {
        if (covered) { rackEl.append(h('span', { class: 'mtile back' })); return; }
        if (inPend(t.id)) { rackEl.append(h('span', { class: 'mslot' })); return; }
        rackEl.append(h('button', { class: 'mtile' + (i === sel ? ' sel' : '') + (swapSel.has(t.id) ? ' mark' : '') + (t.l === '?' ? ' joker' : ''), type: 'button', 'data-i': i, 'data-id': t.id, 'aria-label': t.l === '?' ? 'Comodín' : 'Letra ' + UP(t.l), html: t.l === '?' ? '<b>✱</b><i>0</i>' : tileHTML(t.l) }));
      });
      for (let k = rack().length; k < 7; k++) rackEl.append(h('span', { class: 'mslot empty' }));
      for (const b of tools.children) b.disabled = st.fin || covered || (!on && b !== bMix);
      if (bHint) { const n = st.pi[own] - gastadas; setLab(bHint, `Pista (${n})`); if (!n) bHint.disabled = true; }
      setLab(bSwap, swapMode ? 'No cambiar' : 'Cambiar');
      if (st.fin) { play.disabled = true; play.textContent = 'Partida terminada'; return; }
      if (!on) { play.disabled = true; play.textContent = 'Enviar'; return; }
      if (covered) { play.disabled = false; play.textContent = `Soy ${g.nombre(own)}: ver mis fichas`; return; }
      if (swapMode) {
        g.di('Toca las fichas que quieres devolver a la bolsa. Cambiar gasta el turno.');
        play.disabled = !swapSel.size; play.textContent = swapSel.size ? `Cambiar ${swapSel.size} ${swapSel.size === 1 ? 'ficha' : 'fichas'}` : 'Elige qué fichas cambiar';
        return;
      }
      if (!pend.size) { play.disabled = true; play.textContent = 'Enviar'; sayTurn(); return; }
      const ev = evalMove(G, st.board, letters(), accepts, suya);
      if (!ev.words.length) { g.di(ev.msg, 'aviso'); play.disabled = true; play.textContent = 'Enviar'; return; }
      g.di(ev.words.map((x) => `<span class="mw ${x.ok ? 'ok' : 'no'}">${UP(x.w)}<small>${x.ok ? x.pts : '✕'}</small></span>`).join('') + (ev.ok ? (ev.pleno ? `<span class="mmsg">¡Las siete fichas! +${PLENO} puntos.</span>` : doble(ev)) : `<span class="mmsg">${ev.msg}</span>`), ev.ok ? '' : 'aviso');
      play.disabled = !ev.ok; play.textContent = ev.ok ? `Enviar · ${pts(ev.total)}` : 'Enviar';
    }
    const doble = (ev) => { const l = ev.words.filter((x) => x.own).map((x) => UP(x.w)); return l.length ? `<span class="mmsg">${listaY(l)} ${l.length > 1 ? 'valen' : 'vale'} el doble por ser ${THEME_WORD[g.opts.th]}.</span>` : ''; };
    const ultimo = () => {
      const x = st.last; if (!x) return g.opts.th ? `Las palabras ${THEME_WORD[g.opts.th]} valen el doble.` : `En el centro está ${UP(g.opts.s.start)}.`;
      return x.t === 'tarde' ? tarde(g, x.i) : x.t === 'pasa' ? `${suyo(g, x.i)} pasa.` : x.t === 'cambia' ? `${suyo(g, x.i)} cambia ${x.v} ${x.v === 1 ? 'ficha' : 'fichas'}.` : `${suyo(g, x.i)}: ${x.w.map(UP).join(', ')}, ${pts(x.v)}${x.c.length === 7 ? ' con las siete fichas' : ''}.`;
    };
    const sayTurn = () => { if (!st.fin) M.toca(st.t, ultimo(), { mio: on }); };
    const cuantos = () => { const n = st.max ? st.max - st.turns[st.t] : st.bag.length; M.queda(n, st.max ? 'turno más' : 'ficha en la bolsa', st.max ? 'turnos más' : 'en la bolsa'); };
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
      tap(no, hideSheet); tap(yes, () => { hideSheet(); if (on) manda({ t: 'pasa' }); });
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
      if (sel >= 0) placeAt(p, sel); else g.di(adapta('Primero toca una ficha de abajo y luego la casilla.'), 'aviso');
    });
    // Lo que hay puesto en el tablero, si vale
    const puesto = () => { const ev = pend.size ? evalMove(G, st.board, letters(), accepts, suya) : null; return ev && ev.ok ? jugada([...pend].map(([p, t]) => [p, t.id, t.l]), ev) : null; };
    function manda(j) { if (gastadas) j.p = gastadas; gastadas = 0; g.juega(j); }
    tap(play, () => {
      if (!on) return;
      if (covered) { covered = false; render(); g.empieza(); return; }
      if (swapMode) { if (swapSel.size) manda({ t: 'cambia', f: [...swapSel] }); return; }
      const j = puesto(); if (j) manda(j);
    });
    async function hint() {
      const k = st, i = own;
      if (swapMode) { swapMode = false; swapSel = new Set(); }
      recall(); on = false; render(); g.di('Buscando una jugada…');
      const x = await elige(st, own, 4, g.opts.th);
      if (!g.viva() || st !== k || own !== i) return;
      on = true;
      if (!x) { render(); g.di(st.bag.length ? 'No veo ninguna jugada con estas fichas. Prueba a cambiar algunas.' : 'No queda ninguna jugada con estas fichas.', 'aviso'); return; }
      gastadas++;
      for (const [q, id, l] of fichasDe(st.racks[own], x.m)) pend.set(q, { id, l, blank: x.m.get(q).blank });
      render();
    }
    function suelta() { if (drag) { if (drag.ghost) drag.ghost.remove(); drag = null; } }
    // Empieza un turno en esta pantalla (mio) o en otra parte
    function empieza(i, est, mio) {
      if (!M.nuevo(i, est)) return;
      st = est; suelta(); zoom.reset(); recall(); swapMode = false; swapSel = new Set(); gastadas = 0; on = mio;
      if (mio) { if (g.solo == null) own = i; covered = hide; }
      cuantos(); render(); sayTurn();
    }
    cuantos(); paint();
    return {
      async pinta(antes, j, e) {
        const p = antes.t, mia = g.personas.includes(p), de = j.t === 'pon' && !mia ? g.tarjeta(p) : null;
        suelta(); on = false; swapMode = false; swapSel = new Set();
        if (j.t !== 'pon') { recall(); st = e; if (hide && mia) covered = true; render(); if (st.fin) { g.di(ultimo()); M.puntos(e); } if (!mia) await g.pausa(500); return; }
        pend.clear(); sel = -1; st = e; paint();
        const tl = j.f.map((x) => x[0]).sort((a, b) => a - b).map((q) => cellEl[q].firstElementChild), medio = tl[Math.floor(tl.length / 2)];
        if (de) { tl.forEach((t, k) => flyIn(t, de, { ms: 380, delay: k * 130, arc: 20 })); await g.pausa(tl.length * 130 + 320); } else wave(tl, { step: 60, up: 8 });
        g.di(ultimo()); M.puntos(e, p, medio);
        if (j.f.length === 7 || j.v >= 20) burst(medio, { n: 18, spread: 80 });
        await g.pausa(mia ? 650 : 350);
        if (hide && mia) { covered = true; render(); }
      },
      activa(i, est) { if (i == null) { M.nuevo(); on = false; if (!st.fin) { for (const b of tools.children) b.disabled = true; play.disabled = true; } } else empieza(i, est, true); },
      mira: (i, est) => empieza(i, est, false),
      espera: () => on && !covered,
      agotado: () => { suelta(); const j = puesto() || { t: 'tarde' }; if (gastadas) j.p = gastadas; gastadas = 0; return j; },
      epilogo() {
        const bits = [], q = st.menos ? g.juegan.filter((i) => st.menos[i]) : [], mejor = g.juegan.filter((i) => st.best[i]).sort((x, y) => st.best[y][1] - st.best[x][1]), b = g.juegan.length > 2 ? mejor.slice(0, 1) : g.juegan.filter((i) => st.best[i]);
        if (q.length) bits.push(q.length > 2 ? `Por las fichas sin colocar se restan puntos: ${q.map((i) => `${suyo(g, i)} ${st.menos[i]}`).join(', ')}.` : `Por las fichas sin colocar se restan ${listaY(q.map((i) => `${pts(st.menos[i])} a ${suyo(g, i)}`))}.`);
        if (b.length) bits.push(`${b.length > 1 ? 'Mejores jugadas' : 'Mejor jugada'}: ${listaY(b.map((i) => `${UP(st.best[i][0])} (${suyo(g, i)}, ${st.best[i][1]})`))}.`);
        return bits.join(' ');
      },
      quita: suelta,
    };
  },
};
