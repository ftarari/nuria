// Familia: Memoria y percepción visual
import { h, tap, img, instr, options, markAnswer, memorize, bgImage, fit, rules } from '../ui.js';
import { pick, sample, shuffle, tier, esc, rnd, uniqBy, norm, listaY } from '../util.js';
import { zoomable } from '../zoom.js';
import { orderPicker, itemRow } from './common.js';
import { anim, pop, wave, wiggle, burst } from '../anim.js';
import { distintas, nDistintas } from '../mio.js';
// Aciertos y fallos de un tablero, marcados a la vez
const react = (els) => els.forEach((b, i) => { if (b.classList.contains('ok')) { pop(b, { to: 1.06, delay: i * 25 }); burst(b, { n: 7, spread: 30, delay: i * 25 }); } else if (b.classList.contains('bad')) wiggle(b); });

// Elige imágenes de un tema; en niveles altos, parecidas entre sí (mismo tipo o autor)
function pickImages(C, theme, n, lv, recent, similar = false) {
  let pool = C.img(theme);
  if (pool.length < n) return null;
  const fresh = pool.filter((x) => !recent.has(x.id));
  if (theme === 'mio') { // primero las no vistas hace poco, y nunca dos casi iguales
    const l = distintas([...shuffle(fresh), ...shuffle(pool.filter((x) => recent.has(x.id)))], n);
    return l.length < n ? null : shuffle(l);
  }
  if (fresh.length >= n * 1.5) pool = fresh;
  if (similar && lv >= 4) {
    const groups = {};
    for (const x of pool) { const k = x.group || x.kind; (groups[k] ||= []).push(x); }
    const big = Object.values(groups).filter((g) => g.length >= n);
    if (big.length) return sample(pick(big), n);
  }
  return sample(pool, n);
}
// Cuántas imágenes distintas hay para repartir
const hay = (C, t) => (t === 'mio' ? nDistintas() : C.img(t).length);
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
// Cuadrícula de n imágenes en c columnas. --ca y --ra: columnas y filas en pantalla ancha (css/ancho.css)
const cuadricula = (n, c, f = n <= 6 ? 1 : n <= 16 ? 2 : 3) => ({ gridTemplateColumns: `repeat(${c},minmax(0,1fr))`, '--ca': Math.ceil(n / f), '--ra': f });

// ---------- Recordar imágenes ----------
const recordar = {
  id: 'recordar', fam: 'mem', name: 'Recordar imágenes', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    let k = tier(lv, [3, 4, 4, 5, 5, 6, 6, 7, 8, 9]);
    let m = tier(lv, [2, 3, 3, 4, 4, 5, 5, 6, 6, 7]);
    // Temas con pocas imágenes: se reparte lo que hay
    const avail = hay(C, theme);
    if (k + m > avail) { m = Math.max(2, Math.floor(avail * 0.4)); k = Math.max(2, Math.min(k, avail - m)); }
    const all = pickImages(C, theme, k + m, lv, recent, true);
    if (!all) return null;
    const shown = all.slice(0, k);
    const ms = k * (lv <= 1 ? 2600 : lv <= 4 ? 2100 : 1700) + 1500;
    return { shown: shown.map((x) => x.id), test: shuffle(all).map((x) => x.id), ms, items: all.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    const phase1 = () => {
      rules(st, `Fíjate en estas ${s.shown.length} imágenes`, 'Después tendrás que reconocerlas entre otras.', { keep: true });
      const g = h('div', { class: 'memgrid', style: cuadricula(s.shown.length, cols(s.shown.length)) });
      s.shown.forEach((id) => g.append(h('div', { class: 'cell' }, img(C.byId(id)))));
      st.append(zoomable(g));
      memorize(st, s.ms, phase2);
    };
    const phase2 = () => {
      st.innerHTML = '';
      instr(st, `Toca las ${s.shown.length} imágenes que has visto`);
      const sel = new Set();
      const g = h('div', { class: 'opts', style: cuadricula(s.test.length, cols(s.test.length)) });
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
        react(btns);
        setTimeout(() => done({ score: hits / s.shown.length, text: `Has reconocido ${hits} de ${s.shown.length}.` }), 500);
      }
      st.append(zoomable(g));
    };
    phase1();
  },
};

// ---------- Parejas ----------
const parejas = {
  id: 'parejas', fam: 'mem', name: 'Parejas', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    const p = Math.min(tier(lv, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10]), hay(C, theme));
    const its = pickImages(C, theme, p, lv, recent, true);
    if (!its) return null;
    const cards = shuffle([...its, ...its].map((x) => x.id));
    return { cards, pairs: p, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    rules(el, 'Encuentra las parejas', 'Toca dos cartas para darles la vuelta.');
    const c = s.cards.length <= 6 ? 3 : 4;
    const g = h('div', { class: 'cards', style: cuadricula(s.cards.length, c) });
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
          for (const x of [a, b]) { pop(els[x], { to: 1.1, delay: 330, ms: 320 }); burst(els[x], { n: 9, delay: 380 }); }
          if (found === s.pairs) {
            wave(els, { step: 25, delay: 500 });
            const extra = tries - s.pairs;
            const score = Math.max(0.3, Math.min(1, 1 - extra / (s.pairs * 2)));
            setTimeout(() => done({ score, text: `Lo has conseguido en ${tries} intentos (el mínimo era ${s.pairs}).` }), 900);
          }
        } else {
          busy = true;
          setTimeout(() => { els[a].classList.remove('up'); els[b].classList.remove('up'); open = []; busy = false; }, 1000);
        }
      }
    }
    el.append(zoomable(g));
  },
};

// ---------- Nombres e imágenes: memorizar y unir ----------
// Las que tienen nombre: a las fotos de Nuria no se lo pone nadie si no se lo pone ella
const conNombre = (C, t) => uniqBy((t === 'mio' ? distintas : (l) => l)(shuffle(C.img(t).filter((x) => x.label.length <= 42 && !x.sinNombre))), (x) => norm(x.label));
const emparejar = {
  id: 'emparejar', fam: 'mem', name: 'Nombres e imágenes', themed: true, needsImages: true, mio: 8,
  sirve: (C, t) => t !== 'mio' || conNombre(C, t).length >= 6,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]);
    let pool = conNombre(C, theme);
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length >= n) pool = fresh;
    if (pool.length < n) return null;
    const its = pool.slice(0, n);
    return { ids: its.map((x) => x.id), right: shuffle(its.map((x) => x.id)), ms: n * 2600 + 1500, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    rules(st, 'Fíjate en el nombre de cada imagen', 'Luego tendrás que unir cada imagen con su nombre.', { keep: true });
    const g = h('div', { class: 'memgrid named', style: cuadricula(s.ids.length, s.ids.length <= 4 ? 2 : 3, s.ids.length <= 4 ? 1 : 2) });
    s.ids.forEach((id) => { const it = C.byId(id); g.append(h('figure', { class: 'cell' }, img(it), h('figcaption', {}, it.label))); });
    st.append(zoomable(g));
    memorize(st, s.ms, () => {
      st.innerHTML = '';
      rules(st, 'Une cada imagen con su nombre', 'Toca una imagen y después su nombre.', { keep: true });
      matchBoard(st, s.ids.map((id) => C.byId(id)), s.right.map((id) => C.byId(id)), (errors) => {
        const score = Math.max(0, 1 - errors / (s.ids.length + 1));
        done({ score, text: errors ? `${errors === 1 ? 'Un fallo' : errors + ' fallos'}, pero todas unidas.` : 'Todas unidas a la primera.' });
      });
    });
  },
};
// Tablero de unir: izquierda imágenes, derecha nombres
function matchBoard(el, left, right, onEnd) {
  const colors = ['#0B5D3B', '#1B2945', '#B7832A', '#6B3A63', '#A8443A'];
  const L = h('div', { class: 'col' }), R = h('div', { class: 'col' });
  let selL = -1, selR = -1, made = 0, errors = 0;
  const lb = left.map((it, i) => {
    const b = h('button', { class: 'mitem img', type: 'button', 'aria-label': 'Imagen ' + (i + 1) }, img(it));
    tap(b, () => { if (b.dataset.done) return; selL = i; lb.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); tryPair(); }, 120);
    L.append(b); return b;
  });
  const rb = right.map((it, j) => {
    const b = h('button', { class: 'mitem', type: 'button' }, it.label);
    tap(b, () => { if (b.dataset.done) return; selR = j; rb.forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); tryPair(); }, 120);
    R.append(b); return b;
  });
  function tryPair() {
    if (selL < 0 || selR < 0) return;
    const a = lb[selL], b = rb[selR];
    if (left[selL].id === right[selR].id) {
      const col = colors[made % colors.length]; made++;
      for (const x of [a, b]) { x.dataset.done = 1; x.classList.remove('sel'); x.classList.add('done'); x.style.borderColor = col; const n = h('span', { class: 'pair', style: { background: col } }, made); x.append(n); pop(x, { to: 1.05 }); pop(n, { from: .2 }); burst(n, { n: 7, spread: 26 }); }
      if (made === left.length) setTimeout(() => onEnd(errors), 450);
    } else {
      errors++;
      a.classList.add('bad'); b.classList.add('bad'); wiggle(a); wiggle(b);
      setTimeout(() => { a.classList.remove('bad', 'sel'); b.classList.remove('bad', 'sel'); }, 450);
    }
    selL = selR = -1;
  }
  const z = zoomable(h('div', { class: 'match' }, L, R)); z.classList.add('alto'); el.append(z);
}

// ---------- Reconocer un detalle ----------
const detalle = {
  id: 'detalle', fam: 'mem', name: 'Reconocer el detalle', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    const n = tier(lv, [3, 4, 4, 4, 4, 6, 6, 6, 6, 6]);
    const its = pickImages(C, theme, n, lv, recent, true);
    if (!its) return null;
    const target = pick(its);
    const z = tier(lv, [2.5, 2.7, 3, 3.2, 3.4, 3.6, 4, 4.4, 4.8, 5.2]);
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
    el.append(fit(crop, 1, 150, 340));
    options(el, s.opts.map((id) => C.byId(id)), (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: `Es un detalle de ${t.sinNombre ? 'esta foto' : `«${esc(t.label)}»`}${t.caption ? ', ' + esc(t.caption) : ''}.`, item: t });
    }, { cols: s.opts.length > 4 ? 3 : 2, wrap: zoomable, render: (it) => h('button', { class: 'opt img wide', type: 'button' }, img(it)) });
  },
};

// ---------- ¿Dónde estaba? ----------
const donde = {
  id: 'donde', fam: 'mem', name: '¿Dónde estaba?', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    let n = tier(lv, [4, 6, 6, 9, 9, 9, 12, 12, 16, 16]);
    const av = hay(C, theme);
    while (n > 4 && n > av) n = { 16: 12, 12: 9, 9: 6, 6: 4 }[n];
    const its = pickImages(C, theme, n, lv, recent, false);
    if (!its) return null;
    const rounds = lv <= 2 ? 2 : lv <= 7 ? 3 : 4;
    const asks = sample(its.map((_, i) => i), rounds);
    return { cells: its.map((x) => x.id), asks, ms: n * (lv <= 2 ? 1300 : 1000) + 1500, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    const c = cols(s.cells.length);
    instr(st, 'Fíjate en dónde está cada imagen');
    const g = h('div', { class: 'memgrid', style: cuadricula(s.cells.length, c, Math.ceil(s.cells.length / c)) });
    s.cells.forEach((id) => g.append(h('div', { class: 'cell' }, img(C.byId(id)))));
    st.append(zoomable(g));
    memorize(st, s.ms, () => {
      let r = 0, ok = 0;
      const ask = () => {
        st.innerHTML = '';
        const target = C.byId(s.cells[s.asks[r]]);
        instr(st, '¿Dónde estaba esta imagen?', `Pregunta ${r + 1} de ${s.asks.length}`);
        st.append(h('div', { class: 'figure', style: { maxWidth: 'min(200px, 24dvh)', margin: '0 auto 14px' } }, img(target)));
        const grid = h('div', { class: 'grid', style: { ...cuadricula(s.cells.length, c, Math.ceil(s.cells.length / c)), maxWidth: `min(${c * 96}px, 42dvh)` } });
        let locked = false;
        s.cells.forEach((id, i) => {
          const b = h('button', { class: 'gcell', type: 'button', 'aria-label': 'Casilla ' + (i + 1) });
          tap(b, () => {
            if (locked) return; locked = true;
            const good = i === s.asks[r];
            if (good) ok++;
            b.classList.add(good ? 'ok' : 'bad');
            if (!good) grid.children[s.asks[r]].classList.add('miss');
            if (good) { pop(b); burst(b); } else { wiggle(b); pop(grid.children[s.asks[r]], { delay: 200 }); }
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

// ---------- Recuerda la ficha: memorizar los datos que se muestran ----------
const fmtV = (v) => String(v);
const reconocer = {
  id: 'reconocer', fam: 'mem', name: 'Recuerda la ficha', themed: true,
  gen({ lv, theme, C, recent }) {
    const cfgs = C.cards(theme);
    if (!cfgs.length) return null;
    const cfg = pick(cfgs);
    const nC = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const nq = lv <= 1 ? 2 : lv <= 6 ? 3 : 4;
    const has = (x, a) => x.attrs && x.attrs[a] != null && fmtV(x.attrs[a]).length <= 48;
    let pool = C.items(theme, (x) => x.kind === cfg.kind && cfg.fields.filter(([a]) => has(x, a)).length >= Math.min(2, cfg.fields.length));
    const withImg = pool.filter((x) => x.img);
    if (withImg.length >= nC) pool = withImg;
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length >= nC) pool = fresh;
    pool = uniqBy(shuffle(pool), (x) => norm(x.label));
    // Fichas con valores distintos entre sí, para que las preguntas no sean ambiguas
    const cards = [];
    for (const x of pool) {
      if (cards.every((y) => cfg.fields.every(([a]) => !has(x, a) || !has(y, a) || norm(fmtV(x.attrs[a])) !== norm(fmtV(y.attrs[a]))))) cards.push(x);
      if (cards.length === nC) break;
    }
    if (cards.length < nC) return null;
    const allVals = (a) => uniqBy(C.items(theme, (x) => x.kind === cfg.kind && has(x, a)).map((x) => fmtV(x.attrs[a])), norm);
    const asks = shuffle(cards.flatMap((c) => cfg.fields.filter(([a]) => has(c, a)).map((f) => [c, f])));
    const qs = [];
    const usedF = new Set();
    for (const [c, [a, lab, q]] of asks) {
      if (qs.length >= nq) break;
      if (nC === 1 && usedF.has(a)) continue;
      usedF.add(a);
      const ans = fmtV(c.attrs[a]);
      const others = cards.filter((y) => y !== c && has(y, a)).map((y) => fmtV(y.attrs[a]));
      const nOpt = 4;
      let ds = lv >= 4 ? others.slice(0, nOpt - 1) : [];
      ds = ds.concat(sample(allVals(a).filter((v) => norm(v) !== norm(ans) && !ds.map(norm).includes(norm(v))), nOpt - 1 - ds.length));
      if (ds.length < 2) continue;
      const opts = shuffle([ans, ...ds]);
      qs.push({ card: c.id, q, opts, ok: opts.indexOf(ans), ans });
    }
    if (qs.length < 2) return null;
    return { cards: cards.map((x) => x.id), fields: cfg.fields, qs, ms: 3000 + nC * cfg.fields.length * 2200, items: cards.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    const its = s.cards.map((id) => C.byId(id));
    rules(st, its.length === 1 ? 'Lee con atención esta ficha' : `Lee con atención estas ${its.length} fichas`, 'Después te preguntaremos por sus datos.', { keep: true });
    const wrap = h('div', { class: 'fichas' + (its.length > 1 ? ' multi' : '') });
    for (const it of its) {
      const dl = h('dl');
      for (const [a, lab] of s.fields) if (it.attrs && it.attrs[a] != null) dl.append(h('dt', {}, lab), h('dd', {}, fmtV(it.attrs[a])));
      wrap.append(h('div', { class: 'ficha' }, it.img ? img(it) : null, h('div', { class: 'fbody' }, h('b', {}, it.label), dl)));
    }
    st.append(its.some((it) => it.img) ? zoomable(wrap) : wrap);
    memorize(st, s.ms, () => {
      let k = 0, ok = 0;
      const notes = [];
      const ask = () => {
        st.innerHTML = '';
        const q = s.qs[k];
        const it = C.byId(q.card);
        st.append(h('div', { class: 'cue' }, it.img ? img(it) : null, h('b', {}, it.label)));
        instr(st, q.q, `Pregunta ${k + 1} de ${s.qs.length}`);
        options(st, q.opts, (i, btns) => {
          const good = i === q.ok; if (good) ok++;
          notes.push(`${esc(it.label)}: <b>${esc(q.ans)}</b>`);
          markAnswer(btns, i, q.ok);
          setTimeout(() => { k++; if (k < s.qs.length) ask(); else done({ score: ok / s.qs.length, text: notes.join('<br>') }); }, good ? 550 : 1200);
        }, { cols: q.opts.some((o) => o.length > 18) ? 1 : 2 });
      };
      ask();
    });
  },
};

// ---------- Reconstruir el patrón ----------
const patron = {
  id: 'patron', fam: 'mem', name: 'Reconstruir el patrón', themed: false,
  gen({ lv }) {
    const n = tier(lv, [3, 4, 4, 4, 4, 5, 5, 5, 6, 6]);
    const k = tier(lv, [4, 5, 5, 6, 7, 8, 8, 9, 11, 13]);
    const cells = sample([...Array(n * n).keys()], k);
    return { n, cells, ms: 1500 + k * (lv <= 2 ? 500 : 350), items: [] };
  },
  mount(el, s, done) {
    const st = h('div', { class: 'phase' }); el.append(st);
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
          pop(b, { from: .75, ms: 160 });
          if (sel.size === s.cells.length) {
            locked = true;
            let hits = 0;
            bs.forEach((x, j) => { x.classList.remove('on'); const t = s.cells.includes(j); if (t && sel.has(j)) { hits++; x.classList.add('ok'); } else if (sel.has(j)) x.classList.add('bad'); else if (t) x.classList.add('miss'); });
            react(bs);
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
  id: 'secuencia_img', fam: 'mem', name: 'Orden de aparición', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    const n = Math.min(tier(lv, [4, 4, 5, 5, 6, 6, 7, 7, 8, 9]), hay(C, theme));
    const its = pickImages(C, theme, n, lv, recent, true);
    if (!its) return null;
    return { seq: its.map((x) => x.id), step: lv <= 1 ? 1900 : lv <= 4 ? 1500 : 1200, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    instr(st, 'Mira el orden en que aparecen las imágenes');
    const fig = h('div', { class: 'figure', style: { maxWidth: '320px', margin: '0 auto 14px' } });
    const counter = h('div', { class: 'center muted' });
    st.append(fig, counter);
    // Las imágenes se piden todas al principio y cada una espera a estar cargada, para que nunca salga un hueco
    const pics = s.seq.map((id) => img(C.byId(id)));
    const ready = (el) => (el.tagName !== 'IMG' || el.complete ? Promise.resolve() : new Promise((ok) => { ['load', 'error'].forEach((t) => el.addEventListener(t, ok, { once: true })); setTimeout(ok, 5000); }));
    let k = 0;
    const show = async () => {
      await ready(pics[k]);
      if (!st.isConnected) return;
      fig.innerHTML = ''; fig.append(pics[k]);
      anim(fig, [{ translate: '46px 0px', rotate: '2deg', opacity: 0 }, { translate: '0px 0px', rotate: '0deg', opacity: 1 }], { duration: 320 });
      counter.textContent = `${k + 1} de ${s.seq.length}`;
      k++;
      setTimeout(k < s.seq.length ? show : test, s.step);
    };
    const test = () => {
      st.innerHTML = '';
      instr(st, 'Tócalas en el mismo orden en que aparecieron');
      const order = shuffle(s.seq.map((_, i) => i));
      // Si alguna foto no tiene nombre, van en cuadrícula y más grandes, y al acabar los números dicen el orden en que salieron
      const mudas = s.seq.some((id) => C.byId(id).sinNombre);
      orderPicker(st, order, {
        cls: mudas ? ' fotos' + (order.length > 6 ? ' tres' : '') : '',
        render: (i) => (mudas ? img(C.byId(s.seq[i])) : itemRow(C.byId(s.seq[i]))),
        onDone(seq, btns) {
          const chosen = seq.map((j) => order[j]);
          let good = 0;
          chosen.forEach((idx, pos) => { const ok = idx === pos; if (ok) good++; btns[seq[pos]].classList.add(ok ? 'ok' : 'bad'); });
          react(btns);
          const names = s.seq.map((id) => esc(C.byId(id).label));
          if (mudas) order.forEach((v, k) => { btns[k].querySelector('.n').textContent = String(v + 1); });
          const dicho = mudas ? `${good === s.seq.length ? 'Todas' : good === 1 ? 'Una' : `${good} de ${s.seq.length}`} en su sitio. Los números dicen el orden en que han salido.` : `El orden era: ${listaY(names)}.`;
          setTimeout(() => done({ score: good / s.seq.length, text: dicho }), 500);
        },
      });
    };
    show();
  },
};

export default [recordar, parejas, emparejar, detalle, donde, reconocer, patron, secuenciaImg];
