// Familia: Coordinación (sin penalizar la velocidad)
import { h, tap, img, bgImage, fit, rules } from '../ui.js';
import { pick, sample, shuffle, tier, esc, rnd, sleep } from '../util.js';
import { COLORS, shapeSvg } from './common.js';
import { deal, flyIn, pop, wave, burst, trail, touch, wiggle } from '../anim.js';

// ---------- Tocar en orden ----------
const tocar = {
  id: 'tocar', fam: 'coord', name: 'Tocar en orden', themed: false,
  gen({ lv }) {
    const alt = lv >= 5 && Math.random() < 0.6;
    const n = alt ? tier(lv, [0, 0, 0, 0, 10, 10, 12, 12, 14, 16]) : tier(lv, [7, 8, 9, 10, 10, 12, 12, 14, 15, 16]);
    const L = 'ABCDEFGH';
    const labels = alt ? Array.from({ length: n }, (_, i) => (i % 2 === 0 ? String(i / 2 + 1) : L[(i - 1) / 2])) : Array.from({ length: n }, (_, i) => String(i + 1));
    return { labels, alt, items: [] };
  },
  mount(el, s, done) {
    rules(el, s.alt ? 'Toca alternando número y letra: 1, A, 2, B…' : `Toca los números del 1 al ${s.labels.length}`, 'Sin prisa: lo importante es el orden.', { keep: true });
    const field = h('div', { class: 'field' });
    el.append(field);
    const W = field.clientWidth || 340;
    const many = s.labels.length > 12;
    const size = Math.max(many ? 52 : 60, Math.min(many ? 62 : 76, Math.floor(W / (many ? 5.4 : 4.6))));
    const H = Math.max(380, Math.min(window.innerHeight * 0.62, 560));
    field.style.height = H + 'px';
    // Colocación sin solapes: si una ficha no encuentra hueco se empieza otra vez, cada pocos intentos con algo menos de separación
    const pad = size / 2 + 6;
    const place = (gap) => {
      const out = [];
      for (const _ of s.labels) {
        let p, g = 0;
        do { if (g++ > 300) return null; p = [pad + Math.random() * (W - 2 * pad), pad + Math.random() * (H - 2 * pad)]; }
        while (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < size * gap));
        out.push(p);
      }
      return out;
    };
    let pts = null;
    for (let i = 0; !pts; i++) pts = place(1.15 - 0.01 * Math.floor(i / 8));
    let k = 0, errs = 0;
    const line = trail(field, 'soft'), all = []; // une los que ya se han tocado
    s.labels.forEach((lab, i) => {
      const b = h('button', { class: 'target', type: 'button', style: { left: pts[i][0] + 'px', top: pts[i][1] + 'px', width: size + 'px', height: size + 'px', fontSize: (size * 0.38) + 'px' } }, lab);
      tap(b, () => {
        if (b.classList.contains('done')) return;
        if (i === k) {
          b.classList.add('done'); k++;
          line.set(pts.slice(0, k), 7); pop(b); burst(b, { n: 8, spread: 34 });
          if (k === s.labels.length) wave(all, { step: 30 });
          if (k === s.labels.length) done({ score: Math.max(0.3, 1 - errs * 0.1), text: errs ? `Completado con ${errs} ${errs === 1 ? 'toque equivocado' : 'toques equivocados'}.` : 'Completado sin ningún error.' });
        } else { errs++; b.classList.remove('bad'); void b.offsetWidth; b.classList.add('bad'); }
      }, 100);
      all.push(b); field.append(b);
    });
    deal(shuffle(all), { from: 'crece', step: 32 });
  },
};

// ---------- Reproducir la secuencia ----------
const PADS = [
  { c: '#0B5D3B', s: 'circle' }, { c: '#1F4E9C', s: 'square' }, { c: '#B7832A', s: 'tri' }, { c: '#A8443A', s: 'star' },
  { c: '#6B3A63', s: 'diamond' }, { c: '#2E7D86', s: 'heart' },
];
const simon = {
  id: 'simon', fam: 'coord', name: 'Repetir la secuencia', themed: false,
  gen({ lv }) {
    const nP = lv >= 5 ? 6 : 4;
    const len = tier(lv, [4, 4, 5, 5, 6, 6, 7, 8, 9, 10]);
    const seq = [];
    for (let i = 0; i < len; i++) { let x; do { x = rnd(nP); } while (seq.length >= 2 && x === seq[i - 1] && x === seq[i - 2]); seq.push(x); }
    return { nP, seq, step: lv <= 1 ? 850 : lv <= 4 ? 700 : lv <= 8 ? 600 : 520, items: [] };
  },
  mount(el, s, done) {
    const head = h('div'); el.append(head);
    rules(head, 'Mira la secuencia y repítela', 'Los botones se encenderán en un orden. Después, tócalos igual.', { info: `${s.seq.length} pasos` });
    const g = h('div', { class: 'simon' + (s.nP === 6 ? ' s3' : '') });
    const pads = PADS.slice(0, s.nP).map((p, i) => {
      const b = h('button', { class: 'sbtn', type: 'button', style: { background: p.c }, html: shapeSvg(p.s), 'aria-label': 'Botón ' + (i + 1) });
      tap(b, () => press(i), 90);
      g.append(b); return b;
    });
    const status = h('div', { class: 'center muted mt' }, 'Observa…');
    el.append(g, status);
    let listening = false, pos = 0, attempt = 1;
    const flash = async (i, ms) => { pads[i].classList.add('on'); pop(pads[i], { to: 1.05, ms: Math.min(320, ms * .65) }); await sleep(ms * 0.65); pads[i].classList.remove('on'); await sleep(ms * 0.35); };
    async function play() {
      listening = false; status.textContent = 'Observa…';
      await sleep(600);
      for (const i of s.seq) await flash(i, s.step);
      listening = true; pos = 0; status.textContent = 'Ahora tú';
    }
    async function press(i) {
      if (!listening) return;
      flash(i, 300);
      if (i === s.seq[pos]) {
        pos++;
        if (pos === s.seq.length) { listening = false; status.textContent = '¡Correcto!'; wave(pads, { step: 60, delay: 180 }); burst(g, { n: 20, spread: 110, delay: 180 }); await sleep(500); done({ score: attempt === 1 ? 1 : 0.6, text: attempt === 1 ? `Secuencia de ${s.seq.length} pasos repetida a la primera.` : 'Lo has conseguido en el segundo intento.' }); }
      } else {
        listening = false;
        if (attempt === 1) { attempt = 2; status.textContent = 'Casi. Vamos a verla otra vez.'; await sleep(900); play(); }
        else { status.textContent = ''; await sleep(300); done({ score: 0.5 * pos / s.seq.length, text: `Llegaste a ${pos} de ${s.seq.length} pasos.` }); }
      }
    }
    play();
  },
};

// ---------- Puzle ----------
const puzle = {
  id: 'puzle', fam: 'coord', name: 'Puzle', themed: true, needsImages: true,
  gen({ lv, theme, C, recent }) {
    let pool = C.img(theme, (x) => x.puzzle !== false);
    const fresh = pool.filter((x) => !recent.has(x.id));
    if (fresh.length) pool = fresh;
    if (!pool.length) return null;
    const it = pick(pool);
    const n = tier(lv, [3, 3, 3, 3, 4, 4, 4, 4, 5, 5]);
    const fixedN = tier(lv, [3, 2, 0, 0, 6, 4, 2, 0, 0, 0]);
    const N = n * n;
    const keep = new Set(sample([...Array(N).keys()], fixedN));
    let perm;
    do {
      const movable = [...Array(N).keys()].filter((i) => !keep.has(i));
      const sh = shuffle(movable);
      perm = [...Array(N).keys()];
      movable.forEach((p, k) => { perm[p] = sh[k]; });
    } while (perm.every((v, i) => v === i));
    return { id: it.id, n, perm, items: [it.id] };
  },
  mount(el, s, done, { C }) {
    const it = C.byId(s.id);
    rules(el, 'Recompón la imagen', 'Toca dos piezas para intercambiarlas, o arrastra una sobre otra.');
    const ref = h('div', { class: 'figure', style: { maxWidth: 'min(120px, 15dvh)', margin: '0 auto 12px' } }, img(it));
    el.append(ref);
    const W = Math.min(el.clientWidth || 340, 420);
    const P = h('div', { class: 'puzzle', style: { gridTemplateColumns: `repeat(${s.n},minmax(0,1fr))`, width: W + 'px', maxWidth: '100%' } });
    let perm = s.perm.slice(), sel = -1, moves = 0;
    const pieces = perm.map((_, pos) => {
      const b = h('button', { class: 'piece', type: 'button', 'aria-label': 'Pieza' });
      bgImage(b, it);
      b.style.backgroundSize = `${s.n * 100}% ${s.n * 100}%`;
      b.dataset.pos = pos;
      P.append(b);
      return b;
    });
    const draw = () => perm.forEach((src, pos) => {
      const x = src % s.n, y = Math.floor(src / s.n);
      pieces[pos].style.backgroundPosition = `${s.n === 1 ? 0 : (x / (s.n - 1)) * 100}% ${s.n === 1 ? 0 : (y / (s.n - 1)) * 100}%`;
    });
    draw();
    const optimal = (() => { const seen = new Set(); let cycles = 0, mis = 0; for (let i = 0; i < perm.length; i++) { if (perm[i] !== i) mis++; if (seen.has(i) || perm[i] === i) continue; let j = i; while (!seen.has(j)) { seen.add(j); j = perm[j]; } cycles++; } return mis - cycles; })();
    // from: dónde se ha soltado la pieza arrastrada (si no, sale de su casilla)
    function swap(a, b, from) {
      if (a === b) return;
      const ra = pieces[a].getBoundingClientRect(), rb = pieces[b].getBoundingClientRect();
      [perm[a], perm[b]] = [perm[b], perm[a]]; moves++; draw();
      flyIn(pieces[b], from || ra); flyIn(pieces[a], rb);
      if (perm[b] === b) burst(pieces[b], { n: 8, delay: 220 });
      if (perm.every((v, i) => v === i)) {
        P.style.gap = '0'; P.style.padding = '0';
        wave(pieces, { step: 24, up: 6, delay: 320 }); burst(P, { n: 24, spread: 140, delay: 320 });
        setTimeout(() => done({ score: Math.max(0.5, Math.min(1, optimal / moves)), text: `«${esc(it.label)}»${it.caption ? ', ' + esc(it.caption) : ''}. Hecho en ${moves} movimientos.`, item: it }), 900);
      }
    }
    // Toques
    pieces.forEach((b, pos) => tap(b, () => {
      if (dragMoved) return;
      if (sel < 0) { sel = pos; b.classList.add('sel'); }
      else { pieces[sel].classList.remove('sel'); const a = sel; sel = -1; swap(a, pos); }
    }, 80));
    // Arrastre
    let dragFrom = -1, dragMoved = false, sx = 0, sy = 0;
    P.addEventListener('pointerdown', (e) => { const b = e.target.closest('.piece'); if (!b) return; dragFrom = +b.dataset.pos; dragMoved = false; sx = e.clientX; sy = e.clientY; });
    P.addEventListener('pointermove', (e) => {
      if (dragFrom < 0 || (!dragMoved && Math.hypot(e.clientX - sx, e.clientY - sy) <= 18)) return;
      dragMoved = true; const b = pieces[dragFrom];
      b.classList.add('drag'); b.style.translate = `${e.clientX - sx}px ${e.clientY - sy}px`;
    });
    window.addEventListener('pointercancel', () => { if (dragFrom < 0) return; const b = pieces[dragFrom]; b.classList.remove('drag'); b.style.translate = ''; dragFrom = -1; dragMoved = false; });
    window.addEventListener('pointerup', (e) => {
      if (dragFrom < 0) return;
      if (dragMoved) {
        const b = pieces[dragFrom], from = b.getBoundingClientRect();
        const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.piece');
        if (t && P.contains(t)) { if (sel >= 0) { pieces[sel].classList.remove('sel'); sel = -1; } b.classList.remove('drag'); b.style.translate = ''; if (+t.dataset.pos === dragFrom) flyIn(b, from); else { touch(); swap(dragFrom, +t.dataset.pos, from); } }
        else { b.classList.remove('drag'); b.style.translate = ''; flyIn(b, from); }
        setTimeout(() => { dragMoved = false; }, 50);
      }
      dragFrom = -1;
    });
    // La forma del tablero sigue la de la imagen (vertical u horizontal) para no deformarla
    const setAR = (w, hgt) => {
      if (!w || !hgt) return;
      const ar = Math.min(1.5, Math.max(0.6, w / hgt));
      P.style.setProperty('--ar', ar.toFixed(3));
      fbox.style.setProperty('--ar', ar.toFixed(3));
    };
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => setAR(probe.naturalWidth, probe.naturalHeight);
    probe.onerror = () => { if (it.orig && probe.src !== it.orig) probe.src = it.orig; };
    probe.src = it.img;
    // El tablero ocupa el hueco libre de la pantalla (ver .fit)
    const fbox = fit(P, 1, 200, 460);
    el.append(fbox);
    deal(shuffle(pieces), { from: 'crece', step: 26 });
  },
};

export default [tocar, simon, puzle];
