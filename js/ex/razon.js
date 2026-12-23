// Familia: Atención y razonamiento
import { zoomable } from '../zoom.js';
import { h, tap, img, instr, options, markAnswer, memorize, rules } from '../ui.js';
import { pick, sample, shuffle, tier, esc, rnd, uniqBy, norm, listaY } from '../util.js';
import { orderPicker, itemRow, orderScore, COLORS, shapeSvg } from './common.js';

// ---------- Series ----------
function makeSeries(lv) {
  const r = (a, b) => a + rnd(b - a + 1);
  const L = Math.round(lv) + 2; // la escala empieza ya en un nivel con algo de reto
  const kinds = [];
  if (L <= 2) kinds.push('add');
  if (L >= 2 && L <= 4) kinds.push('add', 'sub', 'mul2');
  if (L >= 4 && L <= 7) kinds.push('alt', 'inc', 'mul');
  if (L >= 6) kinds.push('inter', 'sq', 'fib', 'mulAdd', 'incInc');
  if (L >= 10) kinds.push('inter', 'fib', 'mulAdd', 'incInc');
  if (L >= 3 && Math.random() < 0.2) kinds.push('letters');
  const k = pick(kinds);
  let seq = [], rule = '';
  const len = L <= 3 ? 5 : 6;
  switch (k) {
    case 'add': { const a = r(1, 20), d = L <= 1 ? r(1, 5) : r(2, 12); for (let i = 0; i < len; i++) seq.push(a + i * d); rule = `Se suma ${d} cada vez.`; break; }
    case 'sub': { const d = r(2, 9), a = d * len + r(5, 40); for (let i = 0; i < len; i++) seq.push(a - i * d); rule = `Se resta ${d} cada vez.`; break; }
    case 'mul2': { const a = r(1, 5); for (let i = 0; i < len; i++) seq.push(a * 2 ** i); rule = 'Cada número es el doble del anterior.'; break; }
    case 'mul': { const m = pick([2, 3]), a = r(1, 4); for (let i = 0; i < len; i++) seq.push(a * m ** i); rule = `Cada número se multiplica por ${m}.`; break; }
    case 'alt': { const x = r(2, 9), y = r(1, 6); let v = r(1, 15); for (let i = 0; i < len; i++) { seq.push(v); v += i % 2 === 0 ? x : -y; } rule = `Se suma ${x} y se resta ${y}, alternando.`; break; }
    case 'inc': { let v = r(1, 10), d = r(1, 3); for (let i = 0; i < len; i++) { seq.push(v); v += d + i; } rule = `La diferencia aumenta en 1 cada vez (+${d}, +${d + 1}, +${d + 2}…).`; break; }
    case 'incInc': { let v = r(1, 5), d = 2; for (let i = 0; i < len; i++) { seq.push(v); v += d; d *= 2; } rule = 'La diferencia se duplica cada vez (+2, +4, +8…).'; break; }
    case 'inter': { const a = r(1, 9), da = r(2, 5), b = r(20, 40), db = r(1, 4); for (let i = 0; i < len + 1; i++) seq.push(i % 2 === 0 ? a + (i / 2) * da : b - ((i - 1) / 2) * db); rule = `Son dos series intercaladas: una sube de ${da} en ${da} y otra baja de ${db} en ${db}.`; break; }
    case 'sq': { const a = r(1, 4); for (let i = 0; i < len; i++) seq.push((a + i) ** 2); rule = 'Son cuadrados de números consecutivos.'; break; }
    case 'fib': { let x = r(1, 3), y = r(2, 5); for (let i = 0; i < len; i++) { seq.push(x); [x, y] = [y, x + y]; } rule = 'Cada número es la suma de los dos anteriores.'; break; }
    case 'mulAdd': { let v = r(1, 3); const m = 2, a = r(1, 3); for (let i = 0; i < len; i++) { seq.push(v); v = v * m + a; } rule = `Cada número se multiplica por 2 y se le suma ${a}.`; break; }
    case 'letters': {
      const AB = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'; const d = L <= 5 ? 2 : L <= 8 ? pick([2, 3]) : pick([3, 4]); const s0 = rnd(5);
      for (let i = 0; i < 5; i++) seq.push(AB[s0 + i * d]);
      rule = `Se avanza ${d} letras cada vez (alfabeto con Ñ).`;
      const ans = seq.pop();
      const near = [AB[AB.indexOf(ans) + 1], AB[AB.indexOf(ans) - 1], AB[AB.indexOf(ans) + d]].filter((x) => x && x !== ans);
      return { shown: seq, answer: ans, wrong: uniqBy(near, (x) => x).slice(0, 3), rule };
    }
  }
  const ans = seq.pop();
  const d = seq[seq.length - 1] - seq[seq.length - 2];
  const wrong = uniqBy([ans + 1, ans - 1, ans + 2, ans - 2, seq[seq.length - 1] + d, ans + d, ans - d, ans * 2].filter((x) => x !== ans && x >= 0), (x) => x);
  return { shown: seq, answer: ans, wrong: sample(wrong.slice(0, 5), 3), rule };
}
const series = {
  id: 'series', fam: 'razon', name: 'Series', themed: false,
  gen({ lv }) { const s = makeSeries(lv); const opts = shuffle([s.answer, ...s.wrong]); return { ...s, opts, ok: opts.indexOf(s.answer), items: [] }; },
  mount(el, s, done) {
    instr(el, '¿Qué sigue en la serie?');
    el.append(h('div', { class: 'prompt' }, h('span', { class: 'big' }, s.shown.join('  ·  ') + '  ·  ?')));
    options(el, s.opts.map(String), (i, btns) => { markAnswer(btns, i, s.ok); done({ score: i === s.ok ? 1 : 0, text: `${esc(s.rule)} Seguía ${esc(s.answer)}.` }); }, { cols: 2 });
  },
};

// ---------- Orden cronológico (las fechas se ven; en niveles altos se memorizan antes) ----------
const cronologia = {
  id: 'cronologia', fam: 'razon', name: 'Orden cronológico', themed: true,
  sirve: (C, t) => C.chrono(t).length > 0, // hay temáticas sin fechas que ordenar
  gen({ lv, theme, C, recent }) {
    const cfgs = C.chrono(theme);
    if (!cfgs.length) return null;
    const cfg = pick(cfgs);
    const n = tier(lv, [4, 4, 4, 5, 5, 5, 6, 6, 6, 6]);
    const gap = tier(lv, [25, 18, 14, 10, 8, 6, 4, 3, 2, 1]) * (cfg.scale || 1);
    let pool = shuffle(C.items(theme, (x) => (!cfg.kind || x.kind === cfg.kind) && x.attrs && typeof x.attrs[cfg.attr] === 'number'));
    pool = pool.filter((x) => !recent.has(x.id)).concat(pool.filter((x) => recent.has(x.id)));
    const chosen = [];
    for (const x of pool) {
      if (chosen.every((y) => Math.abs(y.attrs[cfg.attr] - x.attrs[cfg.attr]) >= Math.max(1, gap) && norm(y.label) !== norm(x.label))) chosen.push(x);
      if (chosen.length === n) break;
    }
    if (chosen.length < 3) return null;
    return { q: cfg.q, attr: cfg.attr, ids: chosen.map((x) => x.id), sub: cfg.sub || null, hide: lv >= 3, ms: 2500 + chosen.length * 1800, items: chosen.map((x) => x.id) };
  },
  mount(el, s, done, { C }) {
    const its = s.ids.map((id) => C.byId(id));
    const year = (it) => String(it.attrs[s.attr]);
    const subOf = (it) => (s.sub && it.attrs[s.sub] ? it.attrs[s.sub] : null);
    const correct = its.map((_, i) => i).sort((a, b) => its[a].attrs[s.attr] - its[b].attrs[s.attr]);
    const st = h('div', { class: 'phase' }); el.append(st);
    const ordering = (showYears) => {
      st.innerHTML = '';
      rules(st, s.q || 'Ordena del más antiguo al más reciente', 'Toca en orden. Para corregir, pulsa «Borrar».', { keep: true });
      orderPicker(st, its, {
        render: (it) => itemRow(it, showYears ? [year(it), subOf(it)].filter(Boolean).join(' · ') : subOf(it)),
        onDone(seq, btns) {
          const sc = orderScore(seq, correct);
          seq.forEach((i, pos) => { btns[i].classList.add(correct[pos] === i ? 'ok' : 'bad'); if (!showYears) btns[i].querySelector('span:last-child').append(h('small', {}, year(its[i]))); });
          const exact = seq.every((i, pos) => correct[pos] === i);
          setTimeout(() => done({ score: exact ? 1 : sc * 0.8, text: correct.map((i) => `${esc(its[i].label)} (${esc(year(its[i]))})`).join('<br>') }), 600);
        },
      });
    };
    if (!s.hide) { ordering(true); return; }
    rules(st, 'Fíjate en la fecha de cada uno', 'Después tendrás que ordenarlos sin ver las fechas.', { keep: true });
    const list = h('div', { class: 'olist' });
    its.forEach((it) => list.append(h('div', { class: 'oitem static' }, h('span', { class: 'n yr' }, year(it)), ...itemRow(it, subOf(it)))));
    st.append(list.querySelector('img') ? zoomable(list) : list);
    memorize(st, s.ms, () => ordering(false));
  },
};

// ---------- Clasificar ----------
// Número redondo r con a < r <= b (para cortar por fechas)
function roundBetween(a, b) {
  for (const step of [100, 50, 25, 10, 5, 2, 1]) { const r = Math.ceil((a + 1) / step) * step; if (r > a && r <= b) return r; }
  return null;
}
const conFecha = (C, theme, cfg) => uniqBy(C.items(theme, (x) => x.kind === cfg.kind && x.attrs && typeof x.attrs[cfg.attr] === 'number'), (x) => norm(x.label));
const clasificar = {
  id: 'clasificar', fam: 'razon', name: 'Clasificar', themed: 'optional',
  sirve: (C, t) => C.classify(t).some((cfg) => conFecha(C, t, cfg).length >= 6),
  gen({ lv, theme, C, recent, pinned }) {
    const nG = lv >= 4 ? 3 : 2;
    const total = tier(lv, [5, 6, 6, 7, 8, 8, 9, 9, 10, 10]);
    const cfgs = theme ? C.classify(theme) : [];
    for (let v = !cfgs.length ? 0 : pinned ? 6 : Math.random() < 0.6 ? 1 : 0; v > 0; v--) {
      const cfg = pick(cfgs);
      let its = shuffle(conFecha(C, theme, cfg));
      its = its.filter((x) => !recent.has(x.id)).concat(its.filter((x) => recent.has(x.id))).slice(0, total);
      if (its.length >= 4) {
        const ys = its.map((x) => x.attrs[cfg.attr]).sort((a, b) => a - b);
        const cuts = [];
        const parts = Math.min(nG, 3);
        for (let p = 1; p < parts; p++) {
          const k = Math.round((ys.length * p) / parts);
          const r = roundBetween(ys[k - 1], ys[k]);
          if (r && !cuts.includes(r)) cuts.push(r);
        }
        if (cuts.length) {
          const labels = cuts.length === 1 ? [`Antes de ${cuts[0]}`, `De ${cuts[0]} en adelante`]
            : [`Antes de ${cuts[0]}`, `De ${cuts[0]} a ${cuts[1] - 1}`, `De ${cuts[1]} en adelante`];
          const grp = (y) => labels[cuts.filter((c) => y >= c).length];
          return { q: `Clasifica cada ${cfg.what || 'ficha'} según su fecha`, groups: labels, entries: its.map((x) => ({ id: x.id, label: x.label, year: x.attrs[cfg.attr], g: grp(x.attrs[cfg.attr]) })), items: its.map((x) => x.id) };
        }
      }
    }
    // Alternativa: categorías de palabras
    const cs = (C.lang.categories || []).filter((c) => c.words.length >= 4);
    const A = pick(cs); const near = cs.filter((c) => c.id !== A.id && (lv >= 2 ? c.group === A.group : true));
    const B = pick(near.length ? near : cs.filter((c) => c.id !== A.id));
    const gs = [A, B];
    if (nG === 3) { const D = pick(cs.filter((c) => !gs.includes(c))); gs.push(D); }
    const per = Math.max(2, Math.floor(total / gs.length));
    const inOther = (w, c) => gs.some((o) => o !== c && o.words.map(norm).includes(norm(w)));
    const entries = shuffle(gs.flatMap((c) => sample(c.words.filter((w) => !inOther(w, c)), per).map((w) => ({ label: w, g: c.name }))));
    return { plain: true, q: 'Clasifica cada palabra', groups: gs.map((c) => c.name), entries, items: [] };
  },
  mount(el, s, done, { C }) {
    instr(el, s.q);
    const st = h('div', { class: 'phase' }); el.append(st);
    let k = 0, ok = 0;
    const errs = [];
    const next = () => {
      st.innerHTML = '';
      const e = s.entries[k];
      const it = e.id ? C.byId(e.id) : null;
      st.append(h('div', { class: 'center muted' }, `${k + 1} de ${s.entries.length}`));
      if (it && it.img) st.append(h('div', { class: 'figure', style: { maxWidth: 'min(240px, 28dvh)', margin: '6px auto 10px' } }, img(it)));
      st.append(h('div', { class: 'prompt' }, h('b', {}, e.label), e.year != null ? h('div', { class: 'yearchip' }, String(e.year)) : null));
      options(st, s.groups.map((g) => g[0].toUpperCase() + g.slice(1)), (i, btns) => {
        const good = norm(s.groups[i]) === norm(e.g);
        if (good) ok++; else errs.push(`${e.label}${e.year != null ? ' (' + e.year + ')' : ''}: ${e.g}`);
        markAnswer(btns, i, s.groups.findIndex((g) => norm(g) === norm(e.g)));
        setTimeout(() => { k++; if (k < s.entries.length) next(); else done({ score: ok / s.entries.length, text: errs.length ? `Correcciones:<br>${errs.map(esc).join('<br>')}` : 'Todo bien clasificado.' }); }, good ? 450 : 1100);
      }, { cols: s.groups.length === 2 ? 2 : 1 });
    };
    next();
  },
};

// ---------- Comparar ----------
function arith(lv) {
  const r = (a, b) => a + rnd(b - a + 1);
  const L = Math.round(lv) + 2;
  const mk = () => {
    if (L <= 2) { const a = r(1, 9), b = r(1, 9); return [`${a} + ${b}`, a + b]; }
    if (L <= 4) { const a = r(10, 60), b = r(2, 30); return Math.random() < 0.5 ? [`${a} + ${b}`, a + b] : [`${a + b} − ${b}`, a]; }
    if (L <= 6) { const a = r(2, 9), b = r(3, 12); if (Math.random() < 0.5) return [`${a} × ${b}`, a * b]; const x = r(30, 90), y = r(5, 25); return [`${x} − ${y}`, x - y]; }
    if (L <= 8) { const a = r(3, 12), b = r(3, 12), c = r(1, 20); return [`${a} × ${b} − ${c}`, a * b - c]; }
    const a = r(12, 30), b = r(2, 9), c = r(2, 9); return [`${a} × ${b} + ${c}`, a * b + c];
  };
  const fix = (x) => x;
  let A = fix(mk()), B = fix(mk());
  let guard = 0;
  while ((A[1] === B[1] || Math.abs(A[1] - B[1]) > (L <= 4 ? 15 : L <= 9 ? 30 : 12)) && guard++ < 20) B = fix(mk());
  if (A[1] === B[1]) B = [B[0] + ' + 1', B[1] + 1];
  return { a: A[0], b: B[0], va: A[1], vb: B[1] };
}
const comparar = {
  id: 'comparar', fam: 'razon', name: 'Mayor o menor', themed: false,
  gen({ lv }) {
    const rounds = 4;
    const out = [];
    for (let i = 0; i < rounds; i++) out.push({ kind: 'num', ...arith(lv), ask: Math.random() < 0.5 ? '¿Qué resultado es mayor?' : '¿Qué resultado es menor?' });
    return { rounds: out, items: [] };
  },
  mount(el, s, done, { C }) {
    const st = h('div', { class: 'phase' }); el.append(st);
    let k = 0, ok = 0;
    const notes = [];
    const next = () => {
      st.innerHTML = '';
      const r = s.rounds[k];
      instr(st, r.ask, `${k + 1} de ${s.rounds.length}`);
      let labels, correct, note;
      if (r.kind === 'num') {
        labels = [r.a, r.b];
        const big = r.va > r.vb ? 0 : 1;
        correct = r.ask.includes('mayor') ? big : 1 - big;
        note = `${r.a} = ${r.va}; ${r.b} = ${r.vb}`;
        options(st, labels, (i, btns) => fin(i, btns), { cols: 2 });
      } else {
        const A = C.byId(r.a), B = C.byId(r.b);
        correct = A.attrs[r.attr] < B.attrs[r.attr] ? 0 : 1;
        const sh = r.show || r.attr;
        note = `${A.label} (${A.attrs[sh]}) · ${B.label} (${B.attrs[sh]})`;
        options(st, [A, B], (i, btns) => fin(i, btns), { cols: 2, render: (it) => h('button', { class: 'opt' + (it.img ? ' img wide' : ''), type: 'button' }, it.img ? img(it) : null, it.img ? h('span', { class: 'cap' }, it.label) : it.label) });
      }
      function fin(i, btns) {
        const good = i === correct; if (good) ok++;
        notes.push(esc(note));
        markAnswer(btns, i, correct);
        setTimeout(() => { k++; if (k < s.rounds.length) next(); else done({ score: ok / s.rounds.length, text: notes.join('<br>') }); }, good ? 500 : 1200);
      }
    };
    next();
  },
};

// ---------- Problemas lógicos ----------
const NOMBRES = ['Ana', 'Luis', 'Carmen', 'Pedro', 'Lola', 'Manuel', 'Rocío', 'Javier', 'Pilar', 'Antonio', 'Elena', 'Rafael', 'Isabel', 'Miguel', 'Marta', 'José'];
const REL = [
  { more: 'es mayor que', less: 'es menor que', top: '¿Quién es la persona mayor?', bottom: '¿Quién es la persona más joven?' },
  { more: 'es más alto que', less: 'es más bajo que', top: '¿Quién es el más alto?', bottom: '¿Quién es el más bajo?' },
  { more: 'llegó antes que', less: 'llegó después que', top: '¿Quién llegó primero?', bottom: '¿Quién llegó el último?' },
];
const logica = {
  id: 'logica', fam: 'razon', name: 'Problema lógico', themed: false,
  gen({ lv }) {
    const n = tier(lv, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]);
    const people = sample(NOMBRES, n); // orden real: people[0] es el "más"
    const R = pick(REL);
    // Pistas encadenadas entre vecinos, desordenadas; en niveles altos se mezclan formas inversas
    let clues = [];
    for (let i = 0; i < n - 1; i++) {
      const inv = lv >= 2 && Math.random() < 0.5;
      clues.push(inv ? `${people[i + 1]} ${R.less} ${people[i]}.` : `${people[i]} ${R.more} ${people[i + 1]}.`);
    }
    clues = shuffle(clues);
    let q, ans;
    const t = lv >= 4 && n >= 4 ? rnd(3) : rnd(2);
    if (t === 0) { q = R.top; ans = people[0]; }
    else if (t === 1) { q = R.bottom; ans = people[n - 1]; }
    else { q = R === REL[2] ? '¿Quién llegó en segundo lugar?' : `¿Quién ocupa el segundo puesto (${R.more.replace('es ', '').replace(' que', '')})?`; ans = people[1]; }
    const opts = shuffle(people);
    return { clues, q, opts, ok: opts.indexOf(ans), ans, order: people, R, items: [] };
  },
  mount(el, s, done) {
    instr(el, 'Lee las pistas y responde');
    el.append(h('div', { class: 'prompt', style: { textAlign: 'left' }, html: s.clues.map(esc).join('<br>') + `<br><br><b>${esc(s.q)}</b>` }));
    options(el, s.opts, (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: `El orden es: ${esc(s.order.join(' → '))}.` });
    }, { cols: 2 });
  },
};

// ---------- Encuentra el diferente ----------
const PAIRS = [
  [{ t: 'shape', a: 'circle', b: 'square' }, { t: 'shape', a: 'star', b: 'heart' }, { t: 'shape', a: 'tri', b: 'circle' }],
  [{ t: 'shape', a: 'tri', b: 'tridown' }, { t: 'shape', a: 'hex', b: 'circle' }, { t: 'shape', a: 'square', b: 'diamond' }],
  [{ t: 'char', a: 'b', b: 'd' }, { t: 'char', a: 'p', b: 'q' }, { t: 'char', a: 'E', b: 'F' }, { t: 'char', a: 'M', b: 'N' }, { t: 'char', a: '6', b: '9' }],
  [{ t: 'char', a: 'O', b: 'Q' }, { t: 'char', a: 'C', b: 'G' }, { t: 'char', a: '8', b: 'B' }, { t: 'char', a: 'ñ', b: 'n' }, { t: 'char', a: 'R', b: 'P' }],
];
const diferente = {
  id: 'diferente', fam: 'razon', name: 'Encuentra el diferente', themed: false,
  gen({ lv }) {
    const n = tier(lv, [4, 4, 5, 5, 5, 6, 6, 6, 7, 7]);
    const band = lv <= 2 ? 1 : lv <= 5 ? 2 : 3;
    const rounds = Array.from({ length: lv >= 7 ? 4 : 3 }, () => ({ p: pick(PAIRS[band]), pos: rnd(n * n), swap: Math.random() < 0.5 }));
    return { n, rounds, items: [] };
  },
  mount(el, s, done) {
    const st = h('div', { class: 'phase' }); el.append(st);
    let k = 0, score = 0;
    const next = () => {
      st.innerHTML = '';
      const r = s.rounds[k];
      instr(st, 'Toca el símbolo diferente', `${k + 1} de ${s.rounds.length}`);
      const base = r.swap ? r.p.b : r.p.a, odd = r.swap ? r.p.a : r.p.b;
      const g = h('div', { class: 'grid', style: { gridTemplateColumns: `repeat(${s.n},minmax(0,1fr))`, maxWidth: (s.n * 78) + 'px' } });
      let errs = 0, locked = false;
      for (let i = 0; i < s.n * s.n; i++) {
        const sym = i === r.pos ? odd : base;
        const b = h('button', { class: 'gcell', type: 'button', html: r.p.t === 'shape' ? shapeSvg(sym, '#1B2945') : `<span style="font-family:Georgia,serif">${esc(sym)}</span>` });
        tap(b, () => {
          if (locked) return;
          if (i === r.pos) { locked = true; b.classList.add('ok'); score += 1 / (1 + errs); setTimeout(() => { k++; if (k < s.rounds.length) next(); else done({ score: score / s.rounds.length, text: errs || score < s.rounds.length ? 'Algún toque de más, pero lo has encontrado.' : 'Los has encontrado todos a la primera.' }); }, 500); }
          else { errs++; b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 500); }
        }, 120);
        g.append(b);
      }
      if (s.n > 5) { const z = zoomable(g); Object.assign(z.style, { maxWidth: g.style.maxWidth, margin: '0 auto' }); st.append(z); } else st.append(g);
    };
    next();
  },
};

// ---------- Colores (efecto Stroop) ----------
const stroop = {
  id: 'stroop', fam: 'razon', name: 'Color o palabra', themed: false,
  gen({ lv }) {
    const nC = lv <= 1 ? 3 : lv <= 6 ? 4 : 5;
    const cols = COLORS.slice(0, nC);
    const rounds = tier(lv, [7, 8, 8, 9, 9, 10, 10, 11, 12, 12]);
    const pCong = tier(lv, [0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.2, 0.15, 0.15]);
    const switching = lv >= 4;
    const trials = Array.from({ length: rounds }, () => {
      const ink = pick(cols);
      const word = Math.random() < pCong ? ink : pick(cols.filter((c) => c !== ink));
      const ask = switching && Math.random() < 0.3 ? 'word' : 'ink';
      return { ink: ink.n, word: word.n, ask };
    });
    return { cols: cols.map((c) => c.n), trials, items: [] };
  },
  mount(el, s, done) {
    const st = h('div', { class: 'phase' }); el.append(st);
    const C2 = Object.fromEntries(COLORS.map((c) => [c.n, c.c]));
    let k = 0, ok = 0;
    const next = () => {
      st.innerHTML = '';
      const t = s.trials[k];
      instr(st, t.ask === 'ink' ? '¿De qué color está escrita la palabra?' : '¿Qué palabra pone?', `${k + 1} de ${s.trials.length}`);
      st.append(h('div', { class: 'stroop', style: { color: C2[t.ink] } }, t.word.toUpperCase()));
      const ans = t.ask === 'ink' ? t.ink : t.word;
      options(st, s.cols, (i, btns) => {
        const good = s.cols[i] === ans; if (good) ok++;
        markAnswer(btns, i, s.cols.indexOf(ans));
        setTimeout(() => { k++; if (k < s.trials.length) next(); else done({ score: ok / s.trials.length, text: `Has acertado ${ok} de ${s.trials.length}.` }); }, good ? 350 : 900);
      }, { cols: 2 });
    };
    next();
  },
};

export default [series, cronologia, clasificar, comparar, logica, diferente, stroop];
