// Familia: Memoria y percepción visual
import { h, tap, img, instr, options, markAnswer, memorize, bgImage } from '../ui.js';
import { pick, sample, shuffle, tier, esc, rnd, uniqBy, norm, listaY } from '../util.js';
import { orderPicker, itemRow } from './common.js';

// Elige imágenes de un tema; en niveles altos, parecidas entre sí (mismo tipo o autor)
function pickImages(C, theme, n, lv, recent, similar = false) {
  let pool = C.img(theme);
  if (pool.length < n) return null;
  const fresh = pool.filter((x) => !recent.has(x.id));
  if (fresh.length >= n * 1.5) pool = fresh;
  if (similar && lv >= 6) {
    const groups = {};
    for (const x of pool) { const k = x.group || x.kind; (groups[k] ||= []).push(x); }
    const big = Object.values(groups).filter((g) => g.length >= n);
    if (big.length) return sample(pick(big), n);
  }
  return sample(pool, n);
}
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);

// ---------- Recordar imágenes ----------
const recordar = {
  id: 'recordar', fam: 'mem', name: 'Recordar imágenes', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    const k = tier(lv, [2, 3, 3, 4, 4, 5, 5, 6, 6, 7]);
    const m = tier(lv, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    const all = pickImages(C, theme, k + m, lv, recent, true);
    if (!all) return null;
    const shown = all.slice(0, k);
    const ms = k * (lv <= 3 ? 2600 : lv <= 6 ? 2100 : 1700) + 1500;
    return { shown: shown.map((x) => x.id), test: shuffle(all).map((x) => x.id), ms, items: all.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div'); el.append(st);
    const phase1 = () => {
      instr(st, `Fíjate en estas ${s.shown.length} imágenes`, 'Después tendrás que reconocerlas entre otras.');
      const g = h('div', { class: 'memgrid', style: { gridTemplateColumns: `repeat(${cols(s.shown.length)},minmax(0,1fr))` } });
      s.shown.forEach((id) => g.append(h('div', { class: 'cell' }, img(C.byId(id)))));
      st.append(g);
      memorize(st, s.ms, phase2);
    };
    const phase2 = () => {
      st.innerHTML = '';
      instr(st, `Toca las ${s.shown.length} imágenes que has visto`);
      const sel = new Set();
      const g = h('div', { class: 'opts', style: { gridTemplateColumns: `repeat(${cols(s.test.length)},minmax(0,1fr))` } });
      const btns = s.test.map((id) => {
        const b = h('button', { class: 'opt img', type: 'button' }, img(C.byId(id)));
        tap(b, () => {
          if (locked) return;
          if (sel.has(id)) { sel.delete(id); b.classList.remove('sel'); }
          else if (sel.size < s.shown.length) { sel.add(id); b.classList.add('sel'); }
          if (sel.size === s.shown.length) finish();
        }, 150);
        g.append(b); return b;
      });
      let locked = false;
      function finish() {
        locked = true;
        let hits = 0;
        s.test.forEach((id, i) => {
          const was = s.shown.includes(id);
          btns[i].classList.remove('sel');
          if (was && sel.has(id)) { hits++; btns[i].classList.add('ok'); }
          else if (!was && sel.has(id)) btns[i].classList.add('bad');
          else if (was) btns[i].classList.add('ok');
          else btns[i].classList.add('dim');
        });
        setTimeout(() => done({ score: hits / s.shown.length, text: `Has reconocido ${hits} de ${s.shown.length}.` }), 500);
      }
      st.append(g);
    };
    phase1();
  },
};

// ---------- Parejas ----------
const parejas = {
  id: 'parejas', fam: 'mem', name: 'Parejas', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    const p = tier(lv, [3, 3, 4, 4, 5, 5, 6, 6, 7, 8]);
    const its = pickImages(C, theme, p, lv, recent, true);
    if (!its) return null;
    const cards = shuffle([...its, ...its].map((x) => x.id));
    return { cards, pairs: p, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    instr(el, 'Encuentra las parejas', 'Toca dos cartas para darles la vuelta.');
    const c = s.cards.length <= 6 ? 3 : 4;
    const g = h('div', { class: 'cards', style: { gridTemplateColumns: `repeat(${c},minmax(0,1fr))` } });
    let open = [], found = 0, tries = 0, busy = false;
    const els = s.cards.map((id, i) => {
      const card = h('button', { class: 'mcard', type: 'button', 'aria-label': 'Carta' },
        h('div', { class: 'in' }, h('div', { class: 'f' }), h('div', { class: 'b' }, img(C.byId(id)))));
      tap(card, () => flip(i), 120);
      g.append(card); return card;
    });
    function flip(i) {
      if (busy || els[i].classList.contains('up')) return;
      els[i].classList.add('up'); open.push(i);
      if (open.length === 2) {
        tries++;
        const [a, b] = open;
        if (s.cards[a] === s.cards[b]) {
          open = []; found++;
          if (found === s.pairs) {
            const extra = tries - s.pairs;
            const score = Math.max(0.3, Math.min(1, 1 - extra / (s.pairs * 2)));
            setTimeout(() => done({ score, text: `Lo has conseguido en ${tries} intentos (el mínimo era ${s.pairs}).` }), 500);
          }
        } else {
          busy = true;
          setTimeout(() => { els[a].classList.remove('up'); els[b].classList.remove('up'); open = []; busy = false; }, 1000);
        }
      }
    }
    el.append(g);
  },
};

// ---------- Emparejar (obra y autor, película y director…) ----------
const emparejar = {
  id: 'emparejar', fam: 'mem', name: 'Emparejar', themed: true,
  gen({ lv, theme, C, recent }) {
    const rels = C.rel(theme).filter((r) => r.match);
    if (!rels.length) return null;
    const r = pick(rels);
    const n = tier(lv, [3, 3, 3, 4, 4, 4, 5, 5, 5, 5]);
    let its = C.items(theme, (x) => x.kind === r.kind && x.attrs && x.attrs[r.attr] != null);
    its = shuffle(its.filter((x) => !recent.has(x.id))).concat(shuffle(its));
    const chosen = uniqBy(its, (x) => norm(x.attrs[r.attr])).slice(0, n);
    if (chosen.length < 3) return null;
    return { q: r.match, attr: r.attr, left: chosen.map((x) => x.id), right: shuffle(chosen.map((x) => x.attrs[r.attr])), useImg: chosen.every((x) => x.img) && Math.random() < 0.7, items: chosen.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    instr(el, s.q, 'Toca uno de cada columna.');
    const colors = ['#0B5D3B', '#1B2945', '#B7832A', '#6B3A63', '#A8443A'];
    const L = h('div', { class: 'col' }), R = h('div', { class: 'col' });
    let selL = -1, selR = -1, made = 0, errors = 0;
    const lb = s.left.map((id, i) => {
      const it = C.byId(id);
      const b = h('button', { class: 'mitem' + (s.useImg ? ' img' : ''), type: 'button' }, s.useImg ? img(it) : it.label);
      tap(b, () => { if (b.dataset.done) return; selL = i; lb.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); tryPair(); }, 120);
      L.append(b); return b;
    });
    const rb = s.right.map((v, j) => {
      const b = h('button', { class: 'mitem', type: 'button' }, v);
      tap(b, () => { if (b.dataset.done) return; selR = j; rb.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); tryPair(); }, 120);
      R.append(b); return b;
    });
    function tryPair() {
      if (selL < 0 || selR < 0) return;
      const it = C.byId(s.left[selL]);
      const a = lb[selL], b = rb[selR];
      if (norm(it.attrs[s.attr]) === norm(s.right[selR])) {
        const col = colors[made % colors.length]; made++;
        for (const x of [a, b]) { x.dataset.done = 1; x.classList.remove('sel'); x.classList.add('done'); x.style.borderColor = col; x.append(h('span', { class: 'pair', style: { background: col } }, made)); }
        if (made === s.left.length) {
          const score = Math.max(0, 1 - errors / (s.left.length + 1));
          const txt = s.left.map((id) => { const x = C.byId(id); return `${esc(x.label)}: ${esc(x.attrs[s.attr])}`; }).join('<br>');
          setTimeout(() => done({ score, text: errors ? `${errors === 1 ? 'Un fallo' : errors + ' fallos'}.<br>${txt}` : txt }), 400);
        }
      } else {
        errors++;
        a.classList.add('bad'); b.classList.add('bad');
        setTimeout(() => { a.classList.remove('bad', 'sel'); b.classList.remove('bad', 'sel'); }, 400);
      }
      selL = selR = -1;
    }
    el.append(h('div', { class: 'match' }, L, R));
  },
};

// ---------- Reconocer un detalle ----------
const detalle = {
  id: 'detalle', fam: 'mem', name: 'Reconocer el detalle', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [3, 3, 3, 4, 4, 4, 4, 6, 6, 6]);
    const its = pickImages(C, theme, n, lv, recent, true);
    if (!its) return null;
    const target = pick(its);
    const z = tier(lv, [2, 2.2, 2.5, 2.7, 3, 3, 3.4, 3.6, 4, 4.4]);
    const px = 20 + rnd(61), py = 20 + rnd(61);
    return { opts: its.map((x) => x.id), ok: its.indexOf(target), z, px, py, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    instr(el, '¿De qué imagen es este detalle?');
    const t = C.byId(s.opts[s.ok]);
    const crop = h('div', { class: 'crop', role: 'img', 'aria-label': 'Detalle' });
    bgImage(crop, t);
    crop.style.backgroundSize = `${s.z * 100}%`;
    crop.style.backgroundPosition = `${s.px}% ${s.py}%`;
    el.append(crop);
    options(el, s.opts.map((id) => C.byId(id)), (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: `Es un detalle de «${esc(t.label)}»${t.caption ? ', ' + esc(t.caption) : ''}.`, item: t });
    }, { cols: s.opts.length > 4 ? 3 : 2, render: (it) => h('button', { class: 'opt img wide', type: 'button' }, img(it)) });
  },
};

// ---------- ¿Dónde estaba? ----------
const donde = {
  id: 'donde', fam: 'mem', name: '¿Dónde estaba?', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [4, 4, 6, 6, 6, 9, 9, 9, 12, 12]);
    const its = pickImages(C, theme, n, lv, recent, false);
    if (!its) return null;
    const rounds = lv <= 4 ? 2 : 3;
    const asks = sample(its.map((_, i) => i), rounds);
    return { cells: its.map((x) => x.id), asks, ms: n * (lv <= 4 ? 1300 : 1000) + 1500, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div'); el.append(st);
    const c = cols(s.cells.length);
    instr(st, 'Fíjate en dónde está cada imagen');
    const g = h('div', { class: 'memgrid', style: { gridTemplateColumns: `repeat(${c},minmax(0,1fr))` } });
    s.cells.forEach((id) => g.append(h('div', { class: 'cell' }, img(C.byId(id)))));
    st.append(g);
    memorize(st, s.ms, () => {
      let r = 0, ok = 0;
      const ask = () => {
        st.innerHTML = '';
        const target = C.byId(s.cells[s.asks[r]]);
        instr(st, '¿Dónde estaba esta imagen?', `Pregunta ${r + 1} de ${s.asks.length}`);
        st.append(h('div', { class: 'figure', style: { maxWidth: '200px', margin: '0 auto 14px' } }, img(target)));
        const grid = h('div', { class: 'grid', style: { gridTemplateColumns: `repeat(${c},minmax(0,1fr))`, maxWidth: (c * 96) + 'px' } });
        let locked = false;
        s.cells.forEach((id, i) => {
          const b = h('button', { class: 'gcell', type: 'button', 'aria-label': 'Casilla ' + (i + 1) });
          tap(b, () => {
            if (locked) return; locked = true;
            const good = i === s.asks[r];
            if (good) ok++;
            b.classList.add(good ? 'ok' : 'bad');
            if (!good) grid.children[s.asks[r]].classList.add('miss');
            setTimeout(() => { r++; if (r < s.asks.length) ask(); else done({ score: ok / s.asks.length, text: `Has acertado ${ok} de ${s.asks.length}.` }); }, 700);
          }, 200);
          grid.append(b);
        });
        st.append(grid);
      };
      ask();
    });
  },
};

// ---------- Reconocer (¿qué cuadro es?, ¿de quién es?…) ----------
const reconocer = {
  id: 'reconocer', fam: 'mem', name: 'Reconocer', themed: true,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [3, 3, 3, 4, 4, 4, 4, 5, 5, 5]);
    // Preguntas preparadas del tema (hechos verificados)
    const facts = C.facts(theme).filter((f) => !recent.has('fa:' + f.q) && (f.t || 1) <= (lv <= 3 ? 1 : lv <= 6 ? 2 : 3));
    if (facts.length && Math.random() < 0.4) {
      const f = pick(facts);
      const opts = shuffle([f.a, ...sample(f.wrong, Math.min(n - 1, f.wrong.length))]);
      return { q: f.q, opts, ok: opts.indexOf(f.a), why: f.why || null, item: f.item || null, items: ['fa:' + f.q] };
    }
    const rels = C.rel(theme).filter((r) => r.q);
    if (!rels.length) return null;
    const r = pick(rels);
    const val0 = (x) => (r.attr === 'label' ? x.label : x.attrs && x.attrs[r.attr]);
    const has = (x) => x.kind === r.kind && val0(x) != null && (!r.img || x.img) && (!r.need || (x.attrs && x.attrs[r.need] != null));
    let its = C.items(theme, has);
    const fresh = its.filter((x) => !recent.has(x.id));
    if (fresh.length) its = fresh;
    if (!its.length) return null;
    const it = pick(its);
    const answer = String(val0(it));
    const all = uniqBy(C.items(theme, (x) => x.kind === r.kind && val0(x) != null).map((x) => String(val0(x))), norm).filter((v) => norm(v) !== norm(answer));
    const ds = sample(all, n - 1);
    if (ds.length < 2) return null;
    const opts = shuffle([answer, ...ds]);
    const q = r.q.replace(/\{(\w+)\}/g, (m, k) => (k === 'label' ? it.label : it.attrs && it.attrs[k] != null ? it.attrs[k] : m));
    return { q, opts, ok: opts.indexOf(answer), item: it.id, showImg: !!(r.img && it.img), items: [it.id] };
  },
  mount(el, s, done, { C }) {
    const it = s.item ? C.byId(s.item) : null;
    instr(el, s.q);
    if (s.showImg && it) el.append(h('div', { class: 'figure' }, img(it)));
    options(el, s.opts, (i, btns) => {
      markAnswer(btns, i, s.ok);
      const text = s.why ? esc(s.why) : it ? `${esc(it.label)}${it.caption ? ' (' + esc(it.caption) + ')' : ''}.` : '';
      done({ score: i === s.ok ? 1 : 0, text, item: it && it.img && !s.showImg ? it : null });
    }, { cols: s.opts.some((o) => String(o).length > 22) ? 1 : 2 });
  },
};

// ---------- Reconstruir el patrón ----------
const patron = {
  id: 'patron', fam: 'mem', name: 'Reconstruir el patrón', themed: false,
  gen({ lv }) {
    const n = tier(lv, [3, 3, 3, 4, 4, 4, 4, 5, 5, 5]);
    const k = tier(lv, [3, 4, 5, 5, 6, 7, 8, 8, 9, 10]);
    const cells = sample([...Array(n * n).keys()], k);
    return { n, cells, ms: 1500 + k * (lv <= 4 ? 500 : 350), items: [] };
  },
  mount(el, s, done) {
    const st = h('div'); el.append(st);
    instr(st, 'Memoriza las casillas iluminadas');
    const mk = () => h('div', { class: 'grid', style: { gridTemplateColumns: `repeat(${s.n},minmax(0,1fr))`, maxWidth: (s.n * 84) + 'px' } });
    const g = mk();
    for (let i = 0; i < s.n * s.n; i++) g.append(h('div', { class: 'gcell' + (s.cells.includes(i) ? ' lit' : '') }));
    st.append(g);
    memorize(st, s.ms, () => {
      st.innerHTML = '';
      instr(st, `Toca las ${s.cells.length} casillas que estaban iluminadas`);
      const g2 = mk(); const sel = new Set(); let locked = false;
      const bs = [];
      for (let i = 0; i < s.n * s.n; i++) {
        const b = h('button', { class: 'gcell', type: 'button', 'aria-label': 'Casilla ' + (i + 1) });
        tap(b, () => {
          if (locked) return;
          if (sel.has(i)) { sel.delete(i); b.classList.remove('on'); } else { sel.add(i); b.classList.add('on'); }
          if (sel.size === s.cells.length) {
            locked = true;
            let hits = 0;
            bs.forEach((x, j) => { x.classList.remove('on'); const t = s.cells.includes(j); if (t && sel.has(j)) { hits++; x.classList.add('ok'); } else if (sel.has(j)) x.classList.add('bad'); else if (t) x.classList.add('miss'); });
            setTimeout(() => done({ score: hits / s.cells.length, text: `Has acertado ${hits} de ${s.cells.length} casillas.` }), 600);
          }
        }, 120);
        bs.push(b); g2.append(b);
      }
      st.append(g2);
    });
  },
};

// ---------- Recordar el orden de aparición ----------
const secuenciaImg = {
  id: 'secuencia_img', fam: 'mem', name: 'Orden de aparición', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [3, 3, 4, 4, 4, 5, 5, 6, 6, 7]);
    const its = pickImages(C, theme, n, lv, recent, true);
    if (!its) return null;
    return { seq: its.map((x) => x.id), step: lv <= 3 ? 1900 : lv <= 6 ? 1500 : 1200, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div'); el.append(st);
    instr(st, 'Mira el orden en que aparecen las imágenes');
    const fig = h('div', { class: 'figure', style: { maxWidth: '320px', margin: '0 auto 14px' } });
    const counter = h('div', { class: 'center muted' });
    st.append(fig, counter);
    let k = 0;
    const show = () => {
      fig.innerHTML = ''; fig.append(img(C.byId(s.seq[k]))); counter.textContent = `${k + 1} de ${s.seq.length}`;
      k++;
      setTimeout(k < s.seq.length ? show : test, s.step);
    };
    const test = () => {
      st.innerHTML = '';
      instr(st, 'Tócalas en el mismo orden en que aparecieron');
      const order = shuffle(s.seq.map((_, i) => i));
      orderPicker(st, order, {
        render: (i) => itemRow(C.byId(s.seq[i])),
        onDone(seq, btns) {
          const chosen = seq.map((j) => order[j]);
          let good = 0;
          chosen.forEach((idx, pos) => { const ok = idx === pos; if (ok) good++; btns[seq[pos]].classList.add(ok ? 'ok' : 'bad'); });
          const names = s.seq.map((id) => esc(C.byId(id).label));
          setTimeout(() => done({ score: good / s.seq.length, text: `El orden era: ${listaY(names)}.` }), 500);
        },
      });
    };
    show();
  },
};

export default [recordar, parejas, emparejar, detalle, donde, reconocer, patron, secuenciaImg];
