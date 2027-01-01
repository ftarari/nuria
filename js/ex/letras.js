// Formar palabras: por rondas, unas veces con fichas sueltas (un atril) y otras uniendo letras que se tocan (un cuadro).
// Las piezas de las dos, `fichas` y `cuadro`, las usa también la partida entre varios (js/duelo/formar.js).
import { h, tap, toast, sinToast, fit, rules } from '../ui.js';
import { gbar, gbtn, borrar, terminar } from '../botones.js';
import { pick, shuffle, esc, rnd, listaY } from '../util.js';
import { escalera, peldano, entre } from '../niveles.js';
import { drawWords } from './vocab.js';
import { UP, randLetter } from './palabras.js';
import { deal, flip, flyIn, ghostFly, pop, wave, burst, trail, touch } from '../anim.js';

// r: rondas · p: palabras que se piden entre todas · m: letras como mínimo · q: rondas en las que se pide una letra más · g: cuántas de las
// palabras tienen que ser largas, y k, de cuántas letras · f: fichas como poco (o una más) · c: lado del cuadro · a: cuántas palabras corrientes
// se pueden formar por cada una que se pide (en el cuadro, el doble). Lo que se pide es una meta: siempre se pueden formar más
export const NIVELES = escalera({ r: 2, p: 6, m: 3, q: 0, g: 0, k: 5, f: 6, c: 4, a: 4 }, `
  a-.5 p a-.5 p q                 a-.25 m=4,q=0 a-.25 f=7 g       g p r=3,a+.25 g a-.25       p p a-.15 p c=5            g a-.15 g a-.1 g
  k=6,g=2 g a-.1 g a-.1           p a-.05 p g p                    g a-.05 q a-.05 q           q a-.05 q=0,m=5 g a-.05    g p k=7,g=4 g`);
const NUM = ['', 'Una', 'Dos', 'Tres'];

// ---------------- Preparar una ronda ----------------
function counts(w) { const c = {}; for (const ch of w) c[ch] = (c[ch] || 0) + 1; return c; }
function fits(w, cnt) { const c = {}; for (const ch of w) { c[ch] = (c[ch] || 0) + 1; if (!cnt[ch] || c[ch] > cnt[ch]) return false; } return true; }
export function subWords(seed, dict, minLen) {
  const cnt = counts(seed);
  const out = [];
  for (const w of dict.all) if (w.length >= minLen && w.length <= seed.length && fits(w, cnt)) out.push(w);
  return out;
}
const mixed = (w) => { const l = shuffle(w.split('')); return l.join('') === w ? l.reverse() : l; };
const DIRS8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
function plantPath(n, len, taken) {
  for (let t = 0; t < 200; t++) {
    const path = [rnd(n * n)];
    if (taken[path[0]]) continue;
    let ok = true;
    while (path.length < len) {
      const p = path[path.length - 1], r = Math.floor(p / n), c = p % n;
      const nb = shuffle(DIRS8).map(([dr, dc]) => [r + dr, c + dc]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n).map(([a, b]) => a * n + b).filter((q) => !path.includes(q) && !taken[q]);
      if (!nb.length) { ok = false; break; }
      path.push(nb[0]);
    }
    if (ok) return path;
  }
  return null;
}
export function boardWords(grid, n, dict, minLen) {
  const pre = dict.prefixes();
  const found = new Set();
  const seen = new Array(n * n).fill(false);
  const go = (p, w) => {
    const nw = w + grid[p];
    if (!pre.has(nw)) return;
    if (nw.length >= minLen && dict.has(nw)) found.add(nw);
    if (nw.length >= 9) return;
    seen[p] = true;
    const r = Math.floor(p / n), c = p % n;
    for (const [dr, dc] of DIRS8) { const a = r + dr, b = c + dc; if (a >= 0 && b >= 0 && a < n && b < n && !seen[a * n + b]) go(a * n + b, nw); }
    seen[p] = false;
  };
  for (let p = 0; p < n * n; p++) go(p, '');
  return [...found];
}
// Tablero de una temática: se esconden varias de sus palabras, que pueden compartir letras, y se rellena el resto
function themeGrid(C, { n, minLen, sirven, theme, recent }) {
  const own = C.dict().of(theme);
  let best = null;
  for (let t = 0; t < 14; t++) {
    const tw = drawWords(C, { theme }, 40, (o) => o.w.length >= minLen && o.w.length <= (n === 4 ? 6 : 8) && !recent.has('ve:' + o.w), { share: [4, 4, 2, 4] });
    const grid = Array(n * n).fill(''), put = [];
    for (const o of tw) { const path = overlapPath(n, o.w, grid); if (path) { path.forEach((p, i) => { grid[p] = o.w[i]; }); put.push(o); } }
    for (let p = 0; p < n * n; p++) if (!grid[p]) grid[p] = randLetter();
    const nice = [...new Set([...boardWords(grid, n, own, minLen), ...put.map((o) => o.w)])];
    if (put.length && (!best || nice.length > best.nice.length)) best = { grid, nice, put };
  }
  if (!best) return null;
  const { grid, nice, put } = best, words = [...new Set([...boardWords(grid, n, C.dict(), minLen), ...nice])];
  if (!sirven(words)) return null;
  // La que se anuncia como escondida: la más larga de las que tienen definición
  const o = put.slice().sort((a, b) => (b.d ? 100 : 0) + b.w.length - (a.d ? 100 : 0) - a.w.length)[0];
  return { n, grid, total: words.length, words, nice, planted: o.w, plantedShown: o.shown, hint: o.d, items: put.map((x) => 've:' + x.w) };
}
// Camino para una palabra entre casillas vecinas, aprovechando las letras que ya estén puestas
function overlapPath(n, w, grid) {
  let best = null, bs = -1;
  const go = (path, used, i) => {
    if (i === w.length) { if (used > bs) { bs = used; best = path.slice(); } return; }
    const p = path[i - 1], r = Math.floor(p / n), c = p % n;
    for (const [dr, dc] of shuffle(DIRS8).slice(0, 5)) {
      const a = r + dr, b = c + dc, q = a * n + b;
      if (a < 0 || b < 0 || a >= n || b >= n || path.includes(q) || (grid[q] && grid[q] !== w[i])) continue;
      path.push(q); go(path, used + (grid[q] ? 1 : 0), i + 1); path.pop();
      if (++steps > 900) return;
    }
  };
  let steps = 0;
  for (const p of shuffle([...grid.keys()])) if (!grid[p] || grid[p] === w[0]) { go([p], grid[p] ? 1 : 0, 1); if (steps > 900) break; }
  return best;
}

// Las letras de un atril salen de una palabra. sirven(palabras): si hay bastantes, y bastante largas, para lo que se pide
export function sacaFichas({ C, theme, mix, recent, lados: [mn, mx], minLen, sirven, veces = 40 }) {
  const dict = C.dict(), common = new Set(dict.common), own = dict.of(theme), propias = (o) => subWords(o.w, own, minLen);
  let cands = drawWords(C, { theme, mix }, theme ? 60 : 30, (o) => o.w.length >= mn && o.w.length <= mx && !recent.has('at:' + o.w));
  // Con temática, las fichas salen de una palabra suya: mejor si con ellas se forman varias más de la misma
  if (theme) cands = shuffle(cands.map((o) => [propias(o).length, o]).sort((a, b) => b[0] - a[0]).slice(0, 25).map(([, o]) => o));
  else cands = cands.concat(shuffle(dict.common.filter((w) => w.length >= mn && w.length <= mx)).slice(0, 30).map((w) => ({ w, shown: w, d: null })));
  for (const o of cands.slice(0, veces)) {
    const subs = subWords(o.w, dict, minLen), nice = subs.filter((w) => common.has(w) || w === o.w);
    if (sirven(nice)) return { tipo: 'fichas', letters: mixed(o.w), seed: o.w, shown: o.shown, total: subs.length, nice: theme ? propias(o) : nice.slice(0, 400), items: ['at:' + o.w] };
  }
  return null;
}
// Un cuadro de n × n con una palabra escondida y muchas más que salen solas
export function sacaCuadro({ C, theme, mix, recent, n, minLen, sirven }) {
  const conTema = theme && themeGrid(C, { n, minLen, sirven, theme, recent }); if (theme) return conTema && { tipo: 'cuadro', ...conTema };
  const dict = C.dict(), common = new Set(dict.common), tw = drawWords(C, { mix }, 25, (o) => o.d && o.w.length >= 4 && o.w.length <= (n === 4 ? 7 : 8) && !recent.has('ve:' + o.w));
  for (let t = 0; t < 40; t++) {
    const grid = Array(n * n).fill(''), o = tw.length ? tw[t % tw.length] : null;
    if (o) { const path = plantPath(n, o.w.length, {}); if (!path) continue; path.forEach((p, i) => { grid[p] = o.w[i]; }); }
    for (let p = 0; p < n * n; p++) if (!grid[p]) grid[p] = randLetter();
    const words = boardWords(grid, n, dict, minLen), nice = words.filter((w) => common.has(w));
    if (sirven(nice)) return { tipo: 'cuadro', n, grid, total: words.length, words, nice, planted: o && o.w, plantedShown: o && o.shown, hint: o && o.d, items: o ? ['ve:' + o.w] : [] };
  }
  return null;
}

// ---------------- Las piezas ----------------
// Las dos dan lo mismo: caja (donde se lee la palabra), piezas (lo que se toca), palabra(), quita() (la última letra), vacia(),
// vuela(a) (las letras de la palabra van hasta su sitio en la lista), escribe(palabra, espera) (la forma pieza a pieza) y reparte()
// libre(): si se puede tocar ahora
export function fichas(letras, { libre = () => true } = {}) {
  let letters = letras.slice(), ids = letters.map((_, i) => i), picked = []; // ids: identidad de cada ficha, para animarlas al mezclar
  const caja = h('div', { class: 'atril-cur', 'data-ph': 'Toca las fichas' }), rack = h('div', { class: 'rack' });
  const tileOf = (box, id) => [...box.children].find((b) => b.dataset.k === String(id));
  const saca = (k) => { const from = tileOf(caja, ids[picked[k]]).getBoundingClientRect(), id = ids[picked[k]]; flip(() => caja.children, () => { picked.splice(k, 1); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(rack, id), from); };
  const pon = (i) => { if (picked.includes(i)) return; const from = tileOf(rack, ids[i]).getBoundingClientRect(); flip(() => caja.children, () => { picked.push(i); draw(); }, { enter: false, ms: 200 }); flyIn(tileOf(caja, ids[i]), from); };
  const draw = () => {
    rack.replaceChildren(...letters.map((ch, i) => { const b = h('button', { class: 'ltile' + (picked.includes(i) ? ' used' : ''), type: 'button', 'data-k': ids[i] }, UP(ch)); return tap(b, () => { if (libre()) pon(i); }, 60); }));
    caja.replaceChildren(...picked.map((i, k) => { const b = h('button', { class: 'ltile small', type: 'button', 'data-k': ids[i] }, UP(letters[i])); return tap(b, () => { if (libre()) saca(k); }, 60); }));
  };
  // Devuelve al atril las fichas usadas desde la número k
  const devuelve = (k) => { const from = picked.slice(k).map((i) => [ids[i], tileOf(caja, ids[i]).getBoundingClientRect()]); picked = picked.slice(0, k); draw(); from.forEach(([id, r], j) => flyIn(tileOf(rack, id), r, { delay: j * 20 })); };
  draw();
  return {
    caja, piezas: rack, palabra: () => picked.map((i) => letters[i]).join(''), quita: () => devuelve(Math.max(0, picked.length - 1)), devuelve: () => devuelve(0),
    vacia() { if (!picked.length) return; const back = picked.map((i) => ids[i]); picked = []; draw(); deal(back.map((id) => tileOf(rack, id)), { from: 'crece', step: 25, delay: 120 }); },
    vuela(a) { [...caja.children].forEach((t, k) => ghostFly(t, a, { delay: k * 28, scale: .45, fade: true, arc: 14 })); },
    async escribe(w, espera) { for (const ch of w) { pon(letters.findIndex((x, i) => x === ch && !picked.includes(i))); touch(); await espera(210); } },
    mezcla() { flip(() => rack.children, () => { const p = shuffle(letters.map((_, i) => i)), was = picked.map((i) => ids[i]); letters = p.map((i) => letters[i]); ids = p.map((i) => ids[i]); picked = was.map((id) => ids.indexOf(id)); draw(); }, { ms: 380, step: 18 }); },
    reparte: () => deal(rack.children, { from: 'arriba', step: 45 }),
  };
}
// Camino de una palabra por las casillas del cuadro
export function camino(grid, n, w) {
  const go = (path) => { if (path.length === w.length) return path; for (let q = 0; q < n * n; q++) if (grid[q] === w[path.length] && !path.includes(q) && (!path.length || junto(n, path[path.length - 1], q))) { const r = go([...path, q]); if (r) return r; } return null; };
  return go([]);
}
const junto = (n, a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) <= 1 && Math.abs((a % n) - (b % n)) <= 1;
// alSoltar(): se ha levantado el dedo después de arrastrarlo por las letras. minimo: alto por debajo del que no encoge
export function cuadro(n, grid, { libre = () => true, alSoltar = null, minimo = 200 } = {}) {
  let path = [], drag = null;
  const caja = h('div', { class: 'vec-cur' }), g = h('div', { class: 'vgrid', style: { gridTemplateColumns: `repeat(${n},minmax(0,1fr))` } });
  const cells = grid.map((ch, p) => {
    const b = h('button', { class: 'vcell', type: 'button' }, h('span', {}, UP(ch)));
    tap(b, () => {
      if (!libre()) return; const k = path.indexOf(p);
      if (k >= 0) path = path.slice(0, k); else if (path.length && !junto(n, path[path.length - 1], p)) path = [p]; else { path.push(p); pop(b, { to: 1.08, ms: 170 }); }
      draw();
    }, 60);
    g.append(b); return b;
  });
  const line = trail(g), palabra = () => path.map((p) => grid[p]).join('');
  const draw = () => {
    line.set(path.map((p) => cells[p]), 9);
    cells.forEach((c, p) => { const k = path.indexOf(p); c.classList.toggle('on', k >= 0); c.classList.toggle('last', k === path.length - 1 && k >= 0); });
    caja.textContent = path.length ? UP(palabra()) : ' ';
  };
  // Además de tocar, se puede arrastrar el dedo de letra en letra (volver a la anterior la quita)
  const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest('.vcell'); if (!c || !g.contains(c)) return -1; const r = c.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .46 ? cells.indexOf(c) : -1; };
  g.addEventListener('pointerdown', (e) => { drag = libre() ? { from: cellAt(e), on: false } : null; if (g.hasPointerCapture && g.hasPointerCapture(e.pointerId)) g.releasePointerCapture(e.pointerId); });
  g.addEventListener('pointermove', (e) => {
    if (!drag || drag.from < 0 || !libre()) return;
    const p = cellAt(e); if (p < 0 || (!drag.on && p === drag.from)) return;
    if (!drag.on) { drag.on = true; path = [drag.from]; }
    const last = path[path.length - 1]; if (p === last) return;
    if (path.length > 1 && p === path[path.length - 2]) path.pop();
    else if (!path.includes(p) && junto(n, last, p)) { path.push(p); pop(cells[p], { to: 1.08, ms: 160 }); touch(); } else return;
    draw();
  });
  g.addEventListener('pointerup', () => { const d = drag; drag = null; if (d && d.on && alSoltar && libre()) alSoltar(); });
  g.addEventListener('pointercancel', () => { drag = null; });
  draw();
  return {
    caja, piezas: fit(g, 1, minimo, 420), palabra, quita() { path.pop(); draw(); }, vacia() { path = []; draw(); }, devuelve() { path = []; draw(); },
    vuela(a) { wave(path.map((p) => cells[p]), { step: 40 }); path.forEach((p, k) => ghostFly(cells[p], a, { delay: k * 30, scale: .3, fade: true, ms: 380 })); },
    async escribe(w, espera) { for (const p of camino(grid, n, w)) { path.push(p); draw(); pop(cells[p], { to: 1.08, ms: 170 }); await espera(230); } },
    reparte: () => deal(cells, { from: 'crece', step: 22 }),
  };
}

// ---------------- El juego ----------------
export const formar = {
  id: 'formar', fam: 'lang', name: 'Formar palabras', themed: 'elegida', long: true,
  gen({ lv, theme, mix, C, recent, mode }) {
    if (C.dict().all.size < 5000) return null; // sin diccionario (contenido aún sin descargar)
    const E = peldano(lv, NIVELES), [P, G] = [entre(E.p, E.r), entre(E.g, E.r)], van = shuffle(P.map((meta, i) => ({ meta, largas: G[i], minLen: E.m + (i >= E.r - E.q ? 1 : 0), k: E.k })));
    if (mode === 'mission') van.length = 2; // en la misión, las mismas pero solo dos
    // De las dos clases, sin que se sepa cuál toca
    const tipos = shuffle(['fichas', 'cuadro', ...(van.length > 2 ? [pick(['fichas', 'cuadro'])] : [])]), vistas = new Set(recent), rondas = [];
    for (const [i, t] of tipos.entries()) {
      const { meta, largas, minLen, k } = van[i], A = meta * E.a * (t === 'fichas' ? 1 : 2); let v = 0;
      // Las primeras veces se busca que se puedan formar las que tocan en el nivel; si no salen, con que se pueda cumplir basta
      const sirven = (l) => { const n = l.length, x = v++ < 14 ? 1.25 : v < 26 ? 1.7 : 99; return n >= Math.max(meta + 2, A / x) && n <= Math.max(meta + 4, A * x) && l.filter((w) => w.length >= k).length >= (largas ? largas + 1 : 0); };
      const busca = (sirve) => { const o = { C, theme, mix, recent: vistas, minLen, sirven: sirve }; return t === 'fichas' ? sacaFichas({ ...o, lados: [E.f, E.f + 1] }) : sacaCuadro({ ...o, n: E.c }); };
      const x = busca(sirven) || busca((l) => l.length >= meta + 2 && l.filter((w) => w.length >= k).length >= largas);
      if (!x) return null;
      x.items.forEach((j) => vistas.add(j)); rondas.push({ ...x, ...van[i] });
    }
    return { rondas, items: rondas.flatMap((x) => x.items) };
  },
  mount(el, s, done, { C, clocked }) {
    const dict = C.dict(), R = s.rondas.length, puntos = h('div', { class: 'rondas', 'aria-hidden': 'true' }, ...s.rondas.map(() => h('i', {})));
    let k = 0, total = 0, todas = 0, demas = 0, escondida = false, avisado = false;
    const ronda = () => {
      const r = s.rondas[k], { meta, minLen, largas } = r, valen = new Set(r.words || []), found = []; let fuera = false;
      [...puntos.children].forEach((p, i) => p.classList.toggle('ahora', i === k)); el.replaceChildren(puntos);
      rules(el, r.tipo === 'fichas' ? `Forma ${meta} palabras con estas fichas` : `Forma ${meta} palabras uniendo letras que se toquen`, r.tipo === 'fichas' ? 'En cada palabra, cada ficha se usa una vez.' : 'También valen en diagonal. Toca las letras o arrastra el dedo.');
      const T = r.tipo === 'fichas' ? fichas(r.letters, { libre: () => !fuera }) : cuadro(r.n, r.grid, { libre: () => !fuera, alSoltar: () => { const w = T.palabra(); if (w.length >= minLen && !found.includes(w) && vale(w)) envia(); } });
      const vale = (w) => valen.has(w) || dict.accepts(w), faltan = () => Math.max(0, largas - found.filter((w) => w.length >= r.k).length), lista = () => found.length >= meta && !faltan();
      // Lo que se lleva y lo que se pide
      const a = h('b'), a2 = h('small', {}, `De ${minLen} letras o más`), b = h('b'), b2 = h('small'), cab = h('div', { class: 'foundhead' }, h('div', {}, a, a2), h('div', {}, b, b2));
      const cuenta = () => {
        const n = found.length, f = faltan(); a.textContent = `Tus palabras: ${n}`; b.textContent = lista() ? 'Meta conseguida' : `Se piden ${meta}`; cab.classList.toggle('ok', lista());
        b2.textContent = lista() ? (n > meta ? `${n - meta} más de las que se piden` : '') : f ? (n >= meta ? `Falta${f > 1 ? 'n' : ''} ${NUM[f].toLowerCase()} de ${r.k} letras` : `${NUM[f]}, de ${r.k} letras o más`) : largas ? 'Las largas ya están' : 'Se pueden formar muchas más';
      };
      // La palabra escondida es un extra, aparte de la meta: por eso va en su propio recuadro y con ese nombre
      const extra = h('b', {}, `Extra: palabra escondida de ${r.planted ? r.planted.length : 0} letras`), pista = r.hint ? h('div', { class: 'hint extra' }, extra, `Pista: ${r.hint}`) : null;
      const chips = h('div', { class: 'found ' + (r.tipo === 'fichas' ? 'fill' : 'two') });
      const envia = () => {
        const w = T.palabra(); if (fuera || !w) return;
        if (w.length < minLen) { toast(`Las palabras deben tener al menos ${minLen} letras.`); return; }
        if (found.includes(w)) { toast('Esa ya la tienes.'); if (r.tipo === 'cuadro') T.vacia(); return; }
        if (!vale(w)) { T.caja.classList.remove('shake'); void T.caja.offsetWidth; T.caja.classList.add('shake'); toast('Esa palabra no está en el diccionario del juego.'); return; }
        const antes = lista(); found.push(w); const es = w === r.seed || w === r.planted;
        const chip = h('span', { class: 'chip found-w' + (es ? ' star' : '') }, UP(w)); chips.append(chip); chips.scrollTop = chips.scrollHeight;
        T.vuela(chip); pop(chip, { from: .4, delay: 280 }); if (es) burst(chip, { delay: 320 });
        if (w === r.seed) toast('¡Has usado todas las fichas!');
        if (es && w === r.planted) { escondida = true; toast('¡Extra conseguido! Era la palabra escondida.'); if (pista) { pista.classList.add('done'); extra.textContent = 'Extra conseguido: ' + UP(r.plantedShown); pista.replaceChildren(extra); } }
        T.vacia(); cuenta();
        if (found.length >= r.total || (clocked && lista())) setTimeout(cierra, 500);
        // Al llegar a la meta no se corta la ronda (salvo con reloj): se puede seguir buscando
        else if (lista() && !antes) { fin.classList.replace('ghost', 'sec'); pop(fin, { to: 1.08, delay: 250 }); toast(avisado ? '¡Meta conseguida!' : `¡Meta conseguida! Cada palabra más da monedas extra. Cuando quieras, pulsa «${k < R - 1 ? 'Siguiente' : 'Terminar'}».`, avisado ? 1800 : 4200); avisado = true; }
      };
      const cierra = () => {
        if (fuera) return; fuera = true; sinToast();
        // Las largas que falten no se suplen con cortas
        const n = Math.min(found.length, meta - faltan()), ex = r.planted && found.includes(r.planted), nota = Math.min(1, n / meta + (ex ? 0.1 : 0)), mas = lista() ? found.length - meta : 0;
        total += nota; todas += found.length; demas += mas; const p = puntos.children[k]; p.className = lista() ? 'si' : nota >= 0.4 ? 'medio' : 'no'; pop(p, { to: 1.5 });
        const clave = r.seed || r.planted, otras = r.nice.filter((w) => !found.includes(w) && w !== clave).sort((x, y) => y.length - x.length).slice(0, 5).map(UP);
        const dice = [clave && !found.includes(clave) && (r.seed ? `Con todas las fichas se podía formar <b>${esc(UP(r.shown))}</b>.` : `La palabra escondida era <b>${esc(UP(r.plantedShown))}</b>.`), otras.length && `${clave && !found.includes(clave) ? 'Otras posibles' : 'También se podía'}: ${esc(listaY(otras))}.`].filter(Boolean);
        if (k === R - 1) { done({ score: total / R, more: demas, hidden: escondida, text: [`Has formado ${todas} ${todas === 1 ? 'palabra' : 'palabras'}; se pedían ${s.rondas.reduce((a, x) => a + x.meta, 0)}.`, ...dice].join('<br>') }); return; }
        k++; if (clocked) { ronda(); return; }
        const sig = h('button', { class: 'btn', type: 'button' }, 'Siguientes letras'), t = h('div', { class: 'explica', html: dice.map((x) => `<p>${x}</p>`).join('') });
        tap(sig, ronda, 250); el.replaceChildren(puntos, h('div', { class: 'instr' }, lista() ? '¡Ronda conseguida!' : `Has formado ${found.length} de ${meta}`), chips, t, sig); deal([t, sig], { step: 60 });
      };
      const env = gbtn('Enviar', envia, 'main'), fin = terminar(cierra, { ready: lista, sigue: k < R - 1 });
      el.append(...[cab, chips, pista, T.caja, T.piezas].filter(Boolean));
      const bor = borrar(T.quita, T.devuelve);
      if (T.mezcla) { env.className = 'btn'; el.append(env, gbar(bor, gbtn('Mezclar', T.mezcla, 'ghost', 'mezclar'), fin)); } else el.append(gbar(bor, env, fin));
      cuenta(); T.reparte();
    };
    ronda();
  },
};
export default [formar];
