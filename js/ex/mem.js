// Familia: Memoria y percepción visual
import { h, tap, img, instr, markAnswer, memorize, rules } from '../ui.js';
import { gbar, gbtn } from '../botones.js';
import { sample, shuffle, tier, esc, uniqBy, norm, listaY } from '../util.js';
import { zoomable } from '../zoom.js';
import { orderPicker, itemRow } from './common.js';
import { anim, pop, wave, wiggle, burst } from '../anim.js';
import { distintas, nDistintas } from '../mio.js';
// Aciertos y fallos de un tablero, marcados a la vez
const react = (els) => els.forEach((b, i) => { if (b.classList.contains('ok')) { pop(b, { to: 1.06, delay: i * 25 }); burst(b, { n: 7, spread: 30, delay: i * 25 }); } else if (b.classList.contains('bad')) wiggle(b); });

// n imágenes de un mismo tipo o autor o, si no hay bastantes, de los menos posibles
function parecidas(pool, n) {
  const g = {}; for (const x of shuffle(pool)) (g[x.group || x.kind] ||= []).push(x);
  const l = shuffle(Object.values(g)), solo = l.find((x) => x.length >= n);
  return solo ? solo.slice(0, n) : l.sort((a, b) => b.length - a.length).flat().slice(0, n);
}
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
  return similar && lv >= 4 ? parecidas(pool, n) : sample(pool, n);
}
// Cuántas imágenes distintas hay para repartir
const hay = (C, t) => (t === 'mio' ? nDistintas() : C.img(t).length);
const cols = (n) => (n <= 4 ? 2 : n <= 9 ? 3 : 4);
// Cuadrícula de n imágenes en c columnas. --f: filas; --ca y --ra: columnas y filas en pantalla ancha (css/ancho.css)
const cuadricula = (n, c, f = n <= 6 ? 1 : n <= 16 ? 2 : 3) => ({ gridTemplateColumns: `repeat(${c},minmax(0,1fr))`, '--ca': Math.ceil(n / f), '--ra': f, '--f': Math.ceil(n / c) });

// ---------- Recordar imágenes ----------
export const RECORDAR = [[4, 4], [5, 4], [5, 5], [6, 6], [7, 6], [7, 8], [8, 8], [9, 9], [10, 10], [12, 12]]; // las que se ven y las que se añaden después
const recordar = {
  id: 'recordar', fam: 'mem', name: 'Recordar imágenes', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent }) {
    let [k, m] = tier(lv, RECORDAR);
    // Temas con pocas imágenes: se reparte lo que hay
    const avail = hay(C, theme);
    if (k + m > avail) { m = Math.max(2, Math.floor(avail * 0.45)); k = Math.max(2, Math.min(k, avail - m)); }
    const all = pickImages(C, theme, k + m, lv, recent, true);
    if (!all) return null;
    const shown = sample(all, k);
    const ms = k * (lv <= 1 ? 2300 : lv <= 4 ? 1900 : 1600) + 1500;
    return { shown: shown.map((x) => x.id), test: shuffle(all).map((x) => x.id), ms, calla: lv >= 6, items: all.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }), k = s.shown.length; el.append(st);
    rules(st, `Fíjate en estas ${k} imágenes`, 'Después tendrás que reconocerlas entre otras.', { keep: true });
    const g = h('div', { class: 'memgrid', style: cuadricula(k, cols(k)) });
    s.shown.forEach((id) => g.append(h('div', { class: 'cell' }, img(C.byId(id)))));
    st.append(zoomable(g));
    memorize(st, s.ms, () => {
      st.innerHTML = '';
      // Desde el nivel 6 no se dice cuántas eran
      instr(st, s.calla ? 'Toca las imágenes que has visto' : `Toca las ${k} imágenes que has visto`);
      const sel = new Set(), n = s.test.length, q = h('div', { class: 'opts', style: cuadricula(n, cols(n)) });
      let fin = false;
      const btns = s.test.map((id) => {
        const b = h('button', { class: 'opt img', type: 'button' }, img(C.byId(id)));
        tap(b, () => {
          if (fin) return;
          if (sel.has(id)) sel.delete(id); else if (s.calla || sel.size < k) sel.add(id); else return;
          b.classList.toggle('sel', sel.has(id)); env.disabled = s.calla ? !sel.size : sel.size !== k;
        }, 120);
        q.append(b); return b;
      });
      const env = gbtn('Enviar', () => {
        if (fin) return; fin = true; env.disabled = true; let bien = 0, mal = 0;
        s.test.forEach((id, i) => {
          const era = s.shown.includes(id), dicha = sel.has(id); btns[i].classList.remove('sel');
          if (era && dicha) bien++; else if (dicha) mal++;
          btns[i].classList.add(era ? 'ok' : dicha ? 'bad' : 'dim'); if (era && !dicha) btns[i].classList.add('falto');
        });
        react(btns.filter((b) => !b.classList.contains('falto')));
        setTimeout(() => done({ score: Math.max(0, (bien - (s.calla ? mal : 0)) / k), text: `Has reconocido ${bien} de ${k}${s.calla && mal ? `, y has dicho ${mal} que no ${mal === 1 ? 'estaba' : 'estaban'}` : ''}.` }), 700);
      }, '');
      env.disabled = true; st.append(zoomable(q), h('div', { class: 'grow' }), gbar(env));
    });
  },
};

// ---------- Parejas ----------
export const PAREJAS_IMG = [[6, 0], [8, 0], [9, 2], [10, 0], [11, 2], [11, 3], [12, 1], [14, 2], [13, 4], [16, 3]]; // parejas y cartas sueltas
const parejas = {
  id: 'parejas', fam: 'mem', name: 'Parejas', themed: true, needsImages: true, mio: 8,
  gen({ lv, theme, C, recent, mode }) {
    let [p, u] = tier(mode === 'mission' ? Math.min(lv, 4) : lv, PAREJAS_IMG); const av = hay(C, theme);
    if (p + u > av) { const t = 2 * p + u; u = Math.max(0, Math.min(u, av - 6)); p = Math.min(Math.floor((t - u) / 2), av - u); }
    const its = pickImages(C, theme, p + u, lv, recent, true);
    if (!its) return null;
    const dos = its.slice(0, p), cards = shuffle([...its, ...dos].map((x) => x.id));
    return { cards, pairs: p, items: its.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const sueltas = s.cards.length - 2 * s.pairs;
    rules(el, 'Encuentra las parejas', 'Toca dos cartas para darles la vuelta.', { info: sueltas ? (sueltas === 1 ? 'Hay una carta sin pareja' : `Hay ${sueltas} cartas sin pareja`) : null });
    const c = s.cards.length <= 24 ? 4 : 5;
    const g = h('div', { class: 'cards' + (c > 4 ? ' cinco' : ''), style: cuadricula(s.cards.length, c) });
    let open = [], found = 0, tries = 0, busy = false;
    const els = s.cards.map((id, i) => {
      const card = h('button', { class: 'mcard', type: 'button', 'aria-label': 'Carta' },
        h('div', { class: 'in' }, h('div', { class: 'f' }), h('div', { class: 'b' }, img(C.byId(id)))));
      tap(card, () => flip(i), 120);
      g.append(card); return card;
    });
    function flip(i) {
      if (busy || found === s.pairs || els[i].classList.contains('up')) return;
      els[i].classList.add('up'); open.push(i);
      if (open.length === 2) {
        tries++;
        const [a, b] = open;
        if (s.cards[a] === s.cards[b]) {
          open = []; found++;
          for (const x of [a, b]) { pop(els[x], { to: 1.1, delay: 330, ms: 320 }); burst(els[x], { n: 9, delay: 380 }); }
          if (found === s.pairs) {
            wave(els, { step: 25, delay: 500 }); setTimeout(() => els.forEach((x) => x.classList.add('up')), 600);
            // Con buena memoria hacen falta algunos intentos más que parejas hay: esos no cuentan
            const extra = Math.max(0, tries - s.pairs * 1.2 - sueltas * 0.6);
            const score = Math.max(0.3, Math.min(1, 1 - extra / (s.pairs * 2)));
            setTimeout(() => done({ score, text: `Lo has conseguido en ${tries} intentos, con ${s.pairs} parejas.` }), 1100);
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

// ---------- Nombres e imágenes ----------
// Las que tienen nombre: a las fotos de Nuria no se lo pone nadie si no se lo pone ella
const conNombre = (C, t) => uniqBy((t === 'mio' ? distintas : (l) => l)(shuffle(C.img(t).filter((x) => x.label.length <= 42 && !x.sinNombre))), (x) => norm(x.label));
// Imágenes que hay que aprender, otras que solo salen en las respuestas, y cuántas respuestas hay para cada pregunta
export const NOMBRES = [[4, 1, 5], [5, 2, 6], [6, 2, 6], [7, 3, 8], [8, 3, 8], [8, 4, 8], [9, 4, 10], [10, 5, 10], [11, 5, 10], [12, 6, 10]];
const emparejar = {
  id: 'emparejar', fam: 'mem', name: 'Nombres e imágenes', themed: true, needsImages: true, mio: 8,
  sirve: (C, t) => t !== 'mio' || conNombre(C, t).length >= 6,
  gen({ lv, theme, C, recent, mode }) {
    const L = mode === 'mission' ? Math.min(lv, 6) : lv; let [n, otras, resp] = tier(L, NOMBRES), pool = conNombre(C, theme);
    if (pool.length < 5) return null;
    n = Math.min(n, pool.length - 1); otras = Math.min(otras, pool.length - n);
    const fresh = pool.filter((x) => !recent.has(x.id)); if (fresh.length >= n + otras) pool = fresh;
    const its = shuffle(lv >= 4 ? parecidas(pool, n + otras) : sample(pool, n + otras)).map((x) => x.id), ids = its.slice(0, n), mas = its.slice(n);
    // Se pregunta por el nombre de una imagen y, desde el nivel 4, a veces al revés
    const preg = shuffle(ids).map((id, i) => {
      const inv = L >= 4 && i % 3 === 2, k = inv ? 6 : resp, falsas = shuffle(ids.filter((x) => x !== id)), nuevas = shuffle(mas), d = Math.min(nuevas.length, Math.max(1, Math.round(k / 4)));
      return { id, inv, op: shuffle([id, ...nuevas.slice(0, d), ...falsas.slice(0, k - 1 - d)]) };
    });
    return { ids, preg, ms: n * 2400 + 1500, items: ids };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    // De cuatro en cuatro como mucho, para que se lean bien los nombres
    const T = Math.ceil(s.ids.length / 4), tandas = Array.from({ length: T }, (_, i) => s.ids.slice(Math.round(i * s.ids.length / T), Math.round((i + 1) * s.ids.length / T)));
    const mira = (t) => {
      st.innerHTML = ''; const l = tandas[t];
      rules(st, 'Fíjate en el nombre de cada imagen', 'Luego te preguntaremos cómo se llama cada una.', { keep: true, info: T > 1 ? `${t + 1} de ${T}` : null });
      const g = h('div', { class: 'memgrid named', style: cuadricula(l.length, 2, 1) });
      l.forEach((id) => { const it = C.byId(id); g.append(h('figure', { class: 'cell' }, img(it), h('figcaption', {}, it.label))); });
      st.append(zoomable(g)); memorize(st, s.ms / T, () => (t < T - 1 ? mira(t + 1) : pregunta(0)), t < T - 1 ? 'Siguientes' : 'Ya lo tengo');
    };
    let bien = 0; const falladas = [];
    const pregunta = (k) => {
      st.innerHTML = ''; const q = s.preg[k], it = C.byId(q.id), sub = `Pregunta ${k + 1} de ${s.preg.length}`; let fin = false;
      instr(st, q.inv ? `¿Cuál es «${it.label}»?` : '¿Cómo se llama?', sub);
      const caja = h('div', { class: 'nomb' + (q.inv ? ' inv' : '') }); if (!q.inv) caja.append(zoomable(h('div', { class: 'figure' }, img(it))));
      const op = h('div', { class: 'opts', style: { gridTemplateColumns: `repeat(${q.inv ? 3 : 2},minmax(0,1fr))` } });
      const btns = q.op.map((id) => {
        const x = C.byId(id), b = h('button', { class: 'opt' + (q.inv ? ' img' : x.label.length > 26 ? ' larga' : ''), type: 'button' }, q.inv ? img(x) : x.label);
        tap(b, () => {
          if (fin) return; fin = true; const ok = id === q.id; if (ok) bien++; else falladas.push(it.label);
          markAnswer(btns, q.op.indexOf(id), q.op.indexOf(q.id)); setTimeout(() => (k < s.preg.length - 1 ? pregunta(k + 1) : fuera()), ok ? 650 : 1500);
        }, 200);
        op.append(b); return b;
      });
      caja.append(q.inv ? zoomable(op) : op); st.append(caja);
    };
    const fuera = () => done({ score: bien / s.preg.length, text: `Has acertado ${bien} de ${s.preg.length}.${falladas.length ? ` Para repasar: ${listaY(falladas.slice(0, 3).map((x) => esc(x)))}${falladas.length > 3 ? '…' : '.'}` : ''}` });
    mira(0);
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

export default [recordar, parejas, emparejar, donde, secuenciaImg];
