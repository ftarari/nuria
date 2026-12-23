// Familia: Lenguaje
import { h, tap, img, instr, options, markAnswer, rules } from '../ui.js';
import { pick, sample, shuffle, tier, norm, distractors, esc, listaY, uniqBy, rnd } from '../util.js';
import { terminar } from '../botones.js';
import { builder, chipWords } from './common.js';

import { plain } from '../content.js';

const STOP = new Set('el la los las lo un una unos unas al a ante con de del desde en entre hacia hasta para por sin sobre tras y o ni que se su sus mi tu le les me te nos no es era fue con como más muy ya'.split(' '));
const cats = (C) => (C.lang.categories || []).filter((c) => c.words && c.words.length >= 5);

// ---------- Palabra intrusa ----------
const intrusa = {
  id: 'intrusa', fam: 'lang', name: 'Palabra intrusa', themed: false,
  gen({ lv, C }) {
    const n = tier(lv, [4, 5, 5, 5, 6, 6, 6, 6, 6, 6]);
    const cs = cats(C);
    if (cs.length < 2) return null;
    const maxT = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const pool = cs.filter((c) => (c.t || 1) <= maxT);
    const A = pick(pool.length ? pool : cs);
    const near = cs.filter((c) => c.id !== A.id && c.group === A.group);
    const far = cs.filter((c) => c.id !== A.id && c.group !== A.group);
    const B = pick(lv >= 3 && near.length ? near : far.length ? far : near);
    const set = sample(A.words, n - 1);
    const odd = pick(B.words.filter((w) => !A.words.map(norm).includes(norm(w))));
    if (!odd) return null;
    const words = shuffle([...set, odd]);
    return { mode: 'cat', words, odd: words.indexOf(odd), items: ['cat:' + A.id + ':' + odd],
      explain: `«${odd}» es de otro grupo: las demás son ${A.name}.` };
  },
  mount(el, s, done) {
    instr(el, s.q || '¿Qué palabra no encaja con las demás?');
    options(el, s.words, (i, btns) => {
      markAnswer(btns, i, s.odd);
      done({ score: i === s.odd ? 1 : 0, text: esc(s.explain) });
    }, { cols: s.words.length > 4 ? 2 : 1 });
  },
};

// ---------- Sinónimos y antónimos ----------
const sinonimos = {
  id: 'sinonimos', fam: 'lang', name: 'Sinónimos y antónimos', themed: false,
  gen({ lv, C, recent }) {
    const L = C.lang;
    const band = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const n = tier(lv, [4, 4, 4, 4, 5, 5, 5, 5, 5, 5]);
    const ant = Math.random() < 0.45;
    const bank = (ant ? L.antonyms : L.synonyms) || [];
    let cand = bank.filter((e) => (e.t || 1) === band && !recent.has('sa:' + e.w));
    if (!cand.length) cand = bank.filter((e) => (e.t || 1) <= band);
    if (!cand.length) return null;
    const e = pick(cand);
    const answer = ant ? e.a : pick(e.s);
    const syns = ant ? (L.synonyms.find((x) => x.w === e.w)?.s || []) : e.s;
    const avoid = [e.w, answer, ...(ant ? [] : e.s)];
    const allWords = uniqBy([...L.synonyms.flatMap((x) => [x.w, ...x.s]), ...L.antonyms.flatMap((x) => [x.w, x.a])], norm);
    let ds = [];
    // En niveles altos, para antónimos se incluye un sinónimo como trampa; para sinónimos, el antónimo
    if (lv >= 4) {
      if (ant && syns.length) ds.push(pick(syns));
      if (!ant) { const an = L.antonyms.find((x) => x.w === e.w); if (an) ds.push(an.a); }
    }
    const sameBand = uniqBy([...L.synonyms.filter((x) => (x.t || 1) === band).flatMap((x) => [x.w, ...x.s]), ...L.antonyms.filter((x) => (x.t || 1) === band).flatMap((x) => [x.w, x.a])], norm);
    ds = ds.concat(distractors(sameBand.length > 8 ? sameBand : allWords, n - 1 - ds.length, [...avoid, ...ds, ...syns]));
    const opts = shuffle([answer, ...ds.slice(0, n - 1)]);
    return { ant, w: e.w, opts, ok: opts.indexOf(answer), answer, items: ['sa:' + e.w] };
  },
  mount(el, s, done) {
    instr(el, s.ant ? '¿Cuál significa lo contrario?' : '¿Cuál significa lo mismo o casi lo mismo?');
    el.append(h('div', { class: 'prompt' }, h('span', { class: 'big' }, s.w)));
    options(el, s.opts, (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: s.ant ? `Lo contrario de «${esc(s.w)}» es «${esc(s.answer)}».` : `«${esc(s.w)}» y «${esc(s.answer)}» significan lo mismo.` });
    }, { cols: s.opts.length > 3 ? 2 : 1 });
  },
};

// Frases de ambientación del tema (se resuelven solo con la gramática)
function themeSentences(C, theme) { return C.sentences(theme || '').map((t) => ({ text: t, what: 'Frase' })); }

// ---------- Completar títulos y refranes ----------
const titulos = {
  id: 'titulos', fam: 'lang', name: 'Completar el refrán', themed: false,
  gen({ lv, C, recent }) {
    let src = (C.lang.refranes || []).map((t) => ({ text: t, what: 'Refrán' }));
    src = src.filter((x) => chipWords(x.text).some((w) => w.length >= 4 && !STOP.has(norm(w))) && !recent.has('tt:' + x.text));
    if (!src.length) return null;
    const s = pick(src);
    const words = s.text.replace(/[¡!¿?«»"]/g, '').split(/\s+/);
    const candIdx = words.map((w, i) => [w.replace(/[.,;:]/g, ''), i]).filter(([w]) => w.length >= 4 && !STOP.has(norm(w)));
    const [hidden, hi] = pick(candIdx);
    const n = tier(lv, [4, 4, 4, 5, 5, 5, 5, 6, 6, 6]);
    // Distractores: palabras de otros textos de la misma fuente, de longitud parecida
    const pool = src.flatMap((x) => x.text.replace(/[¡!¿?«»".,;:]/g, '').split(/\s+/)).filter((w) => w.length >= 3 && !STOP.has(norm(w)));
    const tol = lv >= 4 ? 1 : 3;
    let ds = distractors(pool, n - 1, [hidden], (w) => Math.abs(w.length - hidden.length) <= tol && (lv < 5 || norm(w)[0] === norm(hidden)[0] || Math.random() < 0.5));
    if (ds.length < n - 1) ds = ds.concat(distractors(pool, n - 1 - ds.length, [hidden, ...ds]));
    const fix = (w) => (hi === 0 ? w[0].toUpperCase() + w.slice(1) : (/^[A-ZÁÉÍÓÚÑ]/.test(hidden) ? w : w.toLowerCase()));
    const opts = shuffle([hidden, ...ds.map(fix)]);
    return { what: s.what, words, hi, opts, ok: opts.indexOf(hidden), hidden, full: s.text, item: s.item ? s.item.id : null,
      showImg: !!(s.item && s.item.img && lv <= 3), items: ['tt:' + s.text, ...(s.item ? [s.item.id] : [])] };
  },
  mount(el, s, done, { C }) {
    const it = s.item ? C.byId(s.item) : null;
    instr(el, s.what === 'Refrán' ? 'Completa el refrán' : s.what === 'Frase' ? 'Completa la frase' : `Completa el ${s.what.toLowerCase()}`);
    if (s.showImg && it) el.append(h('div', { class: 'figure' }, img(it)));
    const pr = h('div', { class: 'prompt' });
    s.words.forEach((w, i) => { pr.append(i === s.hi ? h('span', { class: 'gap' }, ' ') : w, ' '); });
    el.append(pr);
    options(el, s.opts, (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: `«${esc(s.full)}»`, item: it && it.img && !s.showImg ? it : null });
    }, { cols: 2 });
  },
};

// ---------- Ordenar frases ----------
const ordenar = {
  id: 'ordenar', fam: 'lang', name: 'Ordenar la frase', themed: 'optional',
  gen({ lv, theme, C, recent, pinned }) { // con una temática elegida, siempre frases suyas
    const target = tier(lv, [5, 5, 6, 6, 7, 8, 8, 9, 10, 11]);
    let src = [];
    if (theme && (pinned || Math.random() < 0.6)) src = themeSentences(C, theme).filter((x) => chipWords(x.text).length >= 3);
    if (src.length < 3) src = (C.lang.refranes || []).map((t) => ({ text: t, what: 'Refrán' }));
    const nuevas = src.filter((x) => !recent.has('or:' + x.text));
    if (nuevas.length || !pinned) src = nuevas;
    if (!src.length) return null;
    const scored = src.map((x) => ({ x, d: Math.abs(chipWords(x.text).length - target) + Math.random() * 0.9 }));
    scored.sort((a, b) => a.d - b.d);
    const s = scored[0].x;
    const tokens = chipWords(s.text);
    if (new Set(tokens).size === 1) return null;
    return { plain: s.what === 'Refrán', tokens, full: s.text, what: s.what, item: s.item ? s.item.id : null, items: ['or:' + s.text, ...(s.item ? [s.item.id] : [])] };
  },
  mount(el, s, done, { C }) {
    const what = s.what === 'Refrán' ? 'el refrán' : s.what === 'Título de película' ? 'el título de la película' : s.what === 'Título de cuadro' ? 'el título del cuadro' : 'la frase';
    rules(el, `Ordena ${what}`, 'Toca las palabras en orden. Toca una ya colocada para quitarla.', { keep: true });
    const b = builder(el, s.tokens, {
      placeholder: 'Aquí irá la frase',
      onFull(got) {
        const okPos = got.filter((w, k) => w === s.tokens[k]).length;
        const exact = okPos === s.tokens.length;
        b.mark(s.tokens); b.lock();
        const it = s.item ? C.byId(s.item) : null;
        setTimeout(() => done({ score: exact ? 1 : 0.5 * okPos / s.tokens.length, text: `«${esc(s.full)}»`, item: it }), 400);
      },
    });
  },
};

// ---------- Letras desordenadas ----------
function deaccent(w) { return w.normalize('NFD').replace(/([AEIOUaeiou])́/g, '$1').replace(/([AEIOUaeiou])̈/g, '$1').normalize('NFC'); }
const anagrama = {
  id: 'anagrama', fam: 'lang', name: 'Letras desordenadas', themed: 'optional',
  gen({ lv, theme, C, recent, pinned }) {
    const [mn, mx] = tier(lv, [[5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [7, 9], [8, 10], [8, 11], [9, 12], [10, 13]]);
    let pool = [];
    if (theme) pool = C.words(theme).concat(C.terms(theme)).map((o) => ({ w: o.w, hint: o.d || null }));
    const plain = !pool.length || (!pinned && Math.random() < 0.3); // palabra corriente, sin tema
    if (plain) pool = cats(C).flatMap((c) => c.words.map((w) => ({ w, hint: c.hint || c.name })));
    const ok = (o) => !/\s|-/.test(o.w) && o.w.length >= mn && o.w.length <= mx && !recent.has('an:' + o.w);
    let cand = pool.filter(ok);
    if (!cand.length) cand = pool.filter((o) => !/\s|-/.test(o.w) && o.w.length >= 4 && o.w.length <= 13);
    if (!cand.length) return null;
    const o = pick(cand);
    const word = deaccent(o.w).toUpperCase();
    let letters = word.split('');
    return { plain, word, shown: o.w, letters, hint: o.hint, fixed: lv <= 1 ? 1 : 0, items: ['an:' + o.w] };
  },
  mount(el, s, done) {
    rules(el, 'Forma la palabra con estas letras', 'Toca las letras en orden. Toca una ya colocada para quitarla.', { info: s.hint ? `Pista: ${s.hint}` : null });
    let tries = 0;
    let b;
    const giveUp = terminar(() => { b.lock(); giveUp.disabled = true; done({ score: 0, text: `La palabra era «${esc(s.shown)}».` }); });
    const ensureShuffled = () => s.letters;
    b = builder(el, ensureShuffled(), {
      cls: 'letters', placeholder: 'Toca las letras', fixed: s.fixed, extra: [giveUp],
      onFull(got) {
        if (got.join('') === s.word) {
          b.mark(s.word.split('')); b.lock();
          setTimeout(() => done({ score: tries === 0 ? 1 : tries === 1 ? 0.7 : 0.5, text: `La palabra era «${esc(s.shown)}».` }), 350);
        } else {
          tries++;
          b.mark(s.word.split(''));
          if (tries >= 3) { b.lock(); setTimeout(() => done({ score: 0, text: `La palabra era «${esc(s.shown)}».` }), 500); }
          else setTimeout(() => { el.querySelectorAll('.answer .chipbtn').forEach((x) => x.classList.remove('ok', 'bad')); b.clear(); }, 900);
        }
      },
    });
  },
};

// ---------- Analogías ----------
const analogias = {
  id: 'analogias', fam: 'lang', name: 'Analogías', themed: false,
  gen({ lv, C, recent }) {
    const band = lv <= 1 ? 1 : lv <= 4 ? 2 : 3;
    const bank = C.lang.analogies || [];
    let cand = bank.filter((a) => (a.t || 1) === band && !recent.has('ag:' + a.c));
    if (!cand.length) cand = bank.filter((a) => (a.t || 1) <= band);
    if (!cand.length) return null;
    const a = pick(cand);
    const n = tier(lv, [4, 4, 4, 4, 5, 5, 5, 5, 5, 5]);
    const ds = a.wrong ? sample(a.wrong, n - 1) : distractors(bank.map((x) => x.d), n - 1, [a.d]);
    const opts = shuffle([a.d, ...ds]);
    return { a, opts, ok: opts.indexOf(a.d), items: ['ag:' + a.c] };
  },
  mount(el, s, done) {
    instr(el, 'Completa la relación');
    el.append(h('div', { class: 'prompt', html: `<b>${esc(s.a.a)}</b> es a <b>${esc(s.a.b)}</b><br>como <b>${esc(s.a.c)}</b> es a <span class="gap">&nbsp;</span>` }));
    options(el, s.opts, (i, btns) => {
      markAnswer(btns, i, s.ok);
      done({ score: i === s.ok ? 1 : 0, text: s.a.why ? esc(s.a.why) : `${esc(s.a.a)} → ${esc(s.a.b)}; ${esc(s.a.c)} → ${esc(s.a.d)}.` });
    }, { cols: 2 });
  },
};

// ---------- Fluidez: buscar palabras de una categoría o que empiezan por… ----------
const fluidez = {
  id: 'fluidez', fam: 'lang', name: 'Encuentra las palabras', themed: false,
  gen({ lv, C }) {
    const cs = cats(C);
    if (cs.length < 3) return null;
    const total = tier(lv, [8, 9, 9, 10, 12, 12, 12, 14, 14, 14]);
    const nT = tier(lv, [3, 4, 4, 4, 5, 5, 5, 6, 6, 7]);
    if (lv >= 1 && Math.random() < 0.35) {
      // Variante: empiezan por…
      const all = uniqBy(cs.flatMap((c) => c.words), norm).filter((w) => !/\s/.test(w));
      const byStart = {};
      const k = lv >= 5 ? 3 : 2;
      for (const w of all) { const p = norm(w).slice(0, k); if (p.length === k) (byStart[p] ||= []).push(w); }
      const ok = Object.entries(byStart).filter(([, v]) => v.length >= nT);
      if (ok.length) {
        const [pre, ws] = pick(ok);
        const targets = sample(ws, nT);
        // Distractores que empiezan por la misma letra (más difícil) o distinta
        const others = all.filter((w) => !norm(w).startsWith(pre) && (lv >= 4 ? norm(w)[0] === pre[0] : true));
        const ds = distractors(others.length >= total - nT ? others : all.filter((w) => !norm(w).startsWith(pre)), total - nT, targets);
        const words = shuffle([...targets, ...ds]);
        return { q: `Toca todas las palabras que empiezan por «${pre.toUpperCase()}»`, words, targets: targets.map(norm), items: [] };
      }
    }
    const A = pick(cs.filter((c) => c.words.length >= nT));
    const near = cs.filter((c) => c.id !== A.id && c.group === A.group);
    const far = cs.filter((c) => c.id !== A.id);
    const src = lv >= 4 && near.length ? near.concat(sample(far, 2)) : far;
    const targets = sample(A.words, nT);
    const ds = distractors(src.flatMap((c) => c.words), total - nT, A.words);
    const words = shuffle([...targets, ...ds]);
    return { q: `Toca todas las palabras que son ${A.name}`, words, targets: targets.map(norm), items: ['fl:' + A.id] };
  },
  mount(el, s, done) {
    instr(el, s.q, `Hay ${s.targets.length}.`);
    const sel = new Set();
    const wrap = h('div', { class: 'opts c2' });
    const btns = s.words.map((w, i) => {
      const b = h('button', { class: 'opt', type: 'button' }, w);
      tap(b, () => { if (locked) return; if (sel.has(i)) sel.delete(i); else sel.add(i); b.classList.toggle('sel'); check.disabled = sel.size === 0; }, 150);
      wrap.append(b); return b;
    });
    let locked = false;
    const check = h('button', { class: 'btn mt', type: 'button', disabled: true }, 'Enviar');
    tap(check, () => {
      locked = true; check.remove();
      let hits = 0, fa = 0;
      const missed = [];
      s.words.forEach((w, i) => {
        const t = s.targets.includes(norm(w));
        btns[i].classList.remove('sel');
        if (t && sel.has(i)) { hits++; btns[i].classList.add('ok'); }
        else if (!t && sel.has(i)) { fa++; btns[i].classList.add('bad'); }
        else if (t) { missed.push(w); btns[i].classList.add('ok'); btns[i].style.opacity = '.65'; }
        else btns[i].classList.add('dim');
      });
      const score = Math.max(0, (hits - fa * 0.7) / s.targets.length);
      done({ score, text: missed.length ? `Faltaban: ${esc(listaY(missed))}.` : fa ? 'Has marcado alguna que no era.' : 'Las has encontrado todas.' });
    });
    el.append(wrap, check);
  },
};

// ---------- Lee y responde (todas las respuestas están en el texto) ----------
const lectura = {
  id: 'lectura', fam: 'lang', name: 'Lee y responde', themed: true,
  gen({ lv, theme, C, recent }) {
    let texts = C.texts(theme);
    if (!texts.length) return null;
    const fresh = texts.filter((t) => !recent.has('tx:' + t.title));
    if (fresh.length) texts = fresh;
    const t = pick(texts);
    const nq = Math.min(t.qs.length, lv <= 1 ? 2 : 3);
    const nOpt = 4;
    const qs = sample(t.qs, nq).map((q) => { const opts = shuffle([q.a, ...sample(q.wrong, nOpt - 1)]); return { q: q.q, opts, ok: opts.indexOf(q.a), a: q.a }; });
    return { title: t.title, text: t.text, qs, hide: lv >= 4, items: ['tx:' + t.title] };
  },
  mount(el, s, done) {
    const st = h('div', { class: 'phase' }); el.append(st);
    const reading = () => h('article', { class: 'reading' }, h('h3', {}, s.title), h('p', {}, s.text));
    let k = 0, ok = 0;
    const notes = [];
    const ask = (withText) => {
      st.innerHTML = '';
      if (withText) st.append(reading());
      const q = s.qs[k];
      instr(st, q.q, s.qs.length > 1 ? `Pregunta ${k + 1} de ${s.qs.length}` : null);
      options(st, q.opts, (i, btns) => {
        const good = i === q.ok; if (good) ok++;
        notes.push(`${esc(q.q)} <b>${esc(q.a)}</b>`);
        markAnswer(btns, i, q.ok);
        setTimeout(() => { k++; if (k < s.qs.length) ask(withText); else done({ score: ok / s.qs.length, text: notes.join('<br>') }); }, good ? 600 : 1300);
      }, { cols: q.opts.some((o) => o.length > 16) ? 1 : 2 });
    };
    if (!s.hide) { ask(true); return; }
    rules(st, 'Lee con calma este texto', 'Después lo ocultaremos y te haremos unas preguntas.');
    st.append(reading());
    const b = h('button', { class: 'btn mt', type: 'button' }, 'Ya lo he leído');
    tap(b, () => ask(false));
    st.append(b);
  },
};

export default [intrusa, sinonimos, titulos, ordenar, anagrama, analogias, fluidez, lectura];
