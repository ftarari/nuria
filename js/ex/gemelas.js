// Fichas gemelas: emparejar fichas libres de un montón por capas, como el solitario chino.
// La planta del montón sale de una colección de siluetas y las capas de encima se inventan cada vez, así que casi nunca se repite.
import { h, tap, toast, fit, rules } from '../ui.js';
import { zoomable } from '../zoom.js';
import { gbar, gbtn, terminar } from '../botones.js';
import { pick, sample, shuffle } from '../util.js';
import { escalera, peldano } from '../niveles.js';
import { motivo, motivoSvg, motivosDe, todos } from '../motivos.js';
import { still, anim, deal, ghost, pop, burst, turn, wiggle } from '../anim.js';

// Las posiciones van en medias fichas: una ficha ocupa 2 × 2. Cada fila se centra, así que las de ancho impar y par quedan
// desplazadas media ficha. «.» es un hueco y «-», media fila vacía entre dos bloques.
const PLANTAS = {
  tortuga: ['###', '#####', '#######', '#######', '#######', '#####', '###'],
  rombo: ['##', '####', '######', '######', '######', '####', '##'],
  reloj: ['#######', '#####', '###', '##', '###', '#####', '#######'],
  cruz: ['###', '###', '#######', '#######', '#######', '###', '###'],
  corazón: ['##.##', '#######', '#######', '#######', '#####', '###', '#'],
  castillo: ['##.#.##', '#######', '#######', '###.###', '###.###', '###.###'],
  patio: ['######', '######', '##..##', '##..##', '##..##', '######', '######'],
  mariposa: ['##...##', '###.###', '#######', '#####', '#######', '###.###', '##...##'],
  puente: ['#######', '#######', '##.#.##', '##.#.##', '-', '#######', '##.#.##', '##.#.##'],
  torre: ['#', '###', '###', '#####', '#####', '#####', '#######', '#######'],
  estrella: ['#', '#####', '#####', '#######', '#######', '#####', '#####', '#'],
  abanico: ['#####', '#######', '#######', '#####', '###', '##', '#'],
  terrazas: ['######', '######', '-', '######', '######', '-', '######', '######'],
  ventanas: ['###.###', '###.###', '###.###', '-', '###.###', '###.###', '###.###'],
  copa: ['#######', '#######', '#####', '###', '#', '###', '#####'],
  guitarra: ['##', '##', '####', '######', '####', '######', '######', '####'],
  escalera: ['####...', '#####..', '######.', '.######', '..#####', '...####'],
  pez: ['#...##', '##.####', '#######', '#######', '##.####', '#...##'],
  muralla: ['######', '######', '######', '######', '######', '######', '######'],
  zigzag: ['#####..', '#####..', '..#####', '..#####', '#####..', '#####..'],
  gemelos: ['###.###', '###.###', '###.###', '###.###', '###.###', '###.###'],
  plaza: ['#######', '#######', '##...##', '##...##', '##...##', '#######', '#######'],
  fortaleza: ['##.#.##', '#######', '#######', '#######', '#######', '#######', '#######', '##.#.##'],
  tapiz: ['######', '#######', '######', '#######', '######', '#######', '######', '#######'],
  alas: ['###.###', '###.###', '###.###', '#######', '#######', '###.###', '###.###', '###.###'],
  sol: ['#.#.#', '#####', '#######', '#######', '#######', '#####', '#.#.#'],
};
// Siluetas pequeñas, para los niveles bajos y la misión
const CHICAS = {
  rombo: ['##', '####', '####', '####', '##'], cruz: ['##', '####', '####', '####', '##'], tortuga: ['###', '#####', '#####', '###'],
  patio: ['####', '#..#', '#..#', '#..#', '####'], torre: ['#', '##', '###', '####', '####'], reloj: ['####', '###', '##', '###', '####'],
  puente: ['#####', '#####', '#.#.#', '#.#.#'], corazón: ['##.##', '#####', '####', '###', '#'], cuadro: ['####', '####', '####', '####'],
  terrazas: ['####', '####', '-', '####', '####'], abanico: ['#####', '#####', '###', '##'], ventanas: ['##.##', '##.##', '-', '##.##', '##.##'],
};
function floor(rows) {
  const w = Math.max(...rows.map((r) => r.length)), out = [];
  let y = 0;
  for (const r of rows) {
    if (r === '-') { y += 1; continue; }
    [...r].forEach((ch, i) => { if (ch === '#') out.push({ x: w - r.length + 2 * i, y, z: 0 }); });
    y += 2;
  }
  return out;
}
// Fichas que caben encima de una capa sin que ninguna quede en el aire, con la capa desplazada (dx, dy) medias fichas
function above(layer, dx, dy) {
  const has = new Set(), z = layer[0].z + 1, out = [];
  for (const t of layer) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) has.add(`${t.x + a},${t.y + b}`);
  for (const t of layer) { const x = t.x + dx, y = t.y + dy; if (has.has(`${x},${y}`) && has.has(`${x + 1},${y}`) && has.has(`${x},${y + 1}`) && has.has(`${x + 1},${y + 1}`)) out.push({ x, y, z }); }
  return out;
}
// Qué parte de la capa de abajo ocupa la siguiente. cx, cy: centro del montón; u, v: distancia al centro, de 0 a 1
const TRAMAS = [
  () => true,
  (t, u, v) => u + v < 1.05,                 // montaña
  (t, u, v) => Math.max(u, v) < 0.72,        // terraza
  (t, u) => u > 0.35,                        // dos torres
  (t, u) => u < 0.5,                         // cordillera
  (t, u, v) => v > 0.3,                      // dos crestas
  (t, u, v) => u > 0.3 || v > 0.3,           // cráter
  (t) => (t.y >> 1) % 2 === 0,               // filas sueltas
];
function buildLayout(n) {
  const bank = Object.values(n <= 40 ? CHICAS : PLANTAS).map(floor).filter((f) => f.length <= n * 0.72 && f.length >= n * (n <= 40 ? 0.38 : n <= 70 ? 0.42 : 0.4));
  for (let t = 0; t < 60; t++) {
    const base = pick(bank), slots = base.slice(), W = Math.max(...base.map((s) => s.x)) / 2, H = Math.max(...base.map((s) => s.y)) / 2;
    let layer = base;
    while (slots.length < n && layer.length) {
      const [dx, dy] = pick([[0, 0], [0, 0], [1, 1], [1, 0], [0, 1]]), trama = pick(TRAMAS);
      let up = above(layer, dx, dy).filter((s) => trama(s, Math.abs(s.x - W) / (W + 1), Math.abs(s.y - H) / (H + 1)));
      if (up.length < 2) up = above(layer, 0, 0).filter((s) => Math.abs(s.x - W) / (W + 1) + Math.abs(s.y - H) / (H + 1) < 0.8);
      if (up.length < 2 || layer[0].z >= 3) break;
      // Si sobran, se quitan las de más afuera, por parejas simétricas
      const extra = slots.length + up.length - n;
      if (extra > 0) { up.sort((a, b) => (Math.abs(a.x - W) + Math.abs(a.y - H)) - (Math.abs(b.x - W) + Math.abs(b.y - H)) || a.y - b.y || a.x - b.x); up.length -= extra; }
      slots.push(...up); layer = up;
    }
    if (slots.length === n) return slots;
  }
  return null;
}
export function isFree(t, rest) {
  let left = false, right = false;
  for (const u of rest) {
    if (u === t) continue;
    const dx = u.x - t.x, dy = Math.abs(u.y - t.y);
    if (dy >= 2) continue;
    if (u.z > t.z && Math.abs(dx) < 2) return false;
    if (u.z === t.z) { if (dx === -2) left = true; else if (dx === 2) right = true; }
  }
  return !(left && right);
}
// Reparte las parejas de dibujos quitando fichas libres al azar: así siempre hay solución
function assign(slots, pairs) {
  for (let t = 0; t < 120; t++) {
    const rest = slots.slice(), faces = shuffle(pairs);
    let ok = true, k = 0;
    while (rest.length) {
      const free = rest.filter((s) => isFree(s, rest));
      if (free.length < 2) { ok = false; break; }
      const [a, b] = sample(free, 2);
      a.f = b.f = faces[k++];
      rest.splice(rest.indexOf(a), 1); rest.splice(rest.indexOf(b), 1);
    }
    if (ok) return true;
  }
  return false;
}
// n: fichas · d: dibujos distintos (cuantos más hay, menos veces sale cada uno y menos parejas hay a la vista) · o: las que no están libres salen
// más oscuras (1) o no (0)
export const NIVELES = escalera({ n: 28, d: 8, o: 1 }, `
  d n+2 n+2 d n+4       d n+2 n+2 d n+4       d n+2 n+2 d n+4       d+2 n+2 n+2 d n+4     d+2 n+2 n+2 d n+4
  d+2 n+2 n+2 d n+4     o=0 d+2 n+4 d+2 n+4   d+2 n+2 d+3 n+2 n+4   d+3 d+2 n+4 d+3 n+4   d+2 d+2 d+2 d+4`);

export const gemelas = {
  id: 'gemelas', fam: 'razon', name: 'Fichas gemelas', themed: 'elegida', long: true, cabe: 7,
  gen({ lv, theme }) {
    const E = peldano(lv, NIVELES), { n } = E;
    const faces = theme ? shuffle(motivosDe(theme)).slice(0, E.d) : sample(todos(), Math.min(E.d, n / 2));
    const pairs = Array.from({ length: n / 2 }, (_, i) => faces[i % faces.length]);
    for (let t = 0; t < 12; t++) { const slots = buildLayout(n); if (slots && assign(slots, pairs)) return { slots, dim: !!E.o, items: [] }; }
    return null;
  },
  mount(el, s, done) {
    rules(el, 'Empareja fichas iguales que estén libres', 'Una ficha está libre si no tiene otra encima y le queda libre un lado.');
    const tiles = s.slots.map((t) => ({ ...t }));
    const X0 = Math.min(...tiles.map((t) => t.x)), Y0 = Math.min(...tiles.map((t) => t.y)), maxZ = Math.max(...tiles.map((t) => t.z));
    const cols = (Math.max(...tiles.map((t) => t.x)) - X0) / 2 + 1, rows = (Math.max(...tiles.map((t) => t.y)) - Y0) / 2 + 1;
    // Medidas en anchos de ficha. T: lo gruesa que es (cada capa sube justo eso, hacia arriba y a la izquierda)
    const T = 0.15, HH = 1.28, BW = cols + T * (maxZ + 1), BH = rows * HH + T * (maxZ + 1);
    const pc = (v, t) => (100 * v / t).toFixed(3) + '%';
    const board = h('div', { class: 'mj' + (s.dim ? ' dim' : ''), style: { aspectRatio: `${BW} / ${BH}`, '--t': (100 * T / BW).toFixed(3) + 'cqw' } });
    const zoom = zoomable(board), mat = fit(zoom, BW / BH, 200, 64 * BW);
    mat.classList.add('tapete');
    let rest = tiles.slice(), sel = null, hints = 0, shuffles = 0, ended = false;
    const past = [], els = new Map();
    const face = (t) => h('span', { class: 'mjf', html: motivoSvg(t.f) });
    const render = (t) => {
      const b = h('button', { class: 'mjt', type: 'button', 'aria-label': motivo(t.f).n, style: { left: pc((t.x - X0) / 2 + (maxZ - t.z) * T, BW), top: pc(((t.y - Y0) / 2) * HH + (maxZ - t.z) * T, BH), width: pc(1, BW), height: pc(HH, BH), zIndex: t.z * 1000 + (t.y - Y0) * 20 + t.x - X0 } }, face(t));
      tap(b, () => pickTile(t), 80);
      els.set(t, b); board.append(b);
    };
    tiles.forEach(render);
    const free = () => rest.filter((t) => isFree(t, rest));
    const refresh = () => { const f = new Set(free()); rest.forEach((t) => els.get(t).classList.toggle('blocked', !f.has(t))); left.textContent = `Quedan ${rest.length} fichas`; undoBtn.disabled = !past.length; };
    const pairsAvail = () => { const f = free(); for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (f[i].f === f[j].f) return [f[i], f[j]]; return null; };
    const unhint = () => board.querySelectorAll('.hintme').forEach((x) => x.classList.remove('hintme'));
    const unsel = () => { if (sel) els.get(sel).classList.remove('sel'); sel = null; };
    const reshuffle = () => {
      const pairs = [], seen = {};
      rest.forEach((t) => { seen[t.f] = (seen[t.f] || 0) + 1; if (seen[t.f] % 2 === 0) pairs.push(t.f); });
      const slots = rest.map((t) => ({ x: t.x, y: t.y, z: t.z }));
      if (!assign(slots, pairs)) return false;
      unsel(); unhint(); past.length = 0; shuffles++;
      slots.forEach((sl, i) => { const t = rest[i], b = els.get(t); t.f = sl.f; b.setAttribute('aria-label', motivo(t.f).n); turn(b, () => b.replaceChildren(face(t))); });
      return true;
    };
    const finish = () => {
      if (ended) return; ended = true; zoom.reset();
      const sc = Math.max(0.4, 1 - 0.05 * hints - 0.1 * shuffles);
      setTimeout(() => done({ score: sc, text: `¡Montón despejado!${hints ? ` Con ${hints} ${hints === 1 ? 'pista' : 'pistas'}.` : ''}` }), 600);
    };
    function pickTile(t) {
      if (ended || !rest.includes(t)) return;
      const b = els.get(t);
      if (!isFree(t, rest)) { wiggle(b, 3); return; }
      if (sel === t) { unsel(); return; }
      if (!sel || sel.f !== t.f) { unsel(); sel = t; b.classList.add('sel'); return; }
      const u = sel, a = els.get(u);
      a.classList.remove('sel'); sel = null;
      meet(a, b);
      a.classList.add('gone'); b.classList.add('gone');
      past.push([u, t]); rest = rest.filter((x) => x !== u && x !== t);
      unhint(); refresh();
      if (!rest.length) finish();
      else if (!pairsAvail()) setTimeout(() => { if (ended || pairsAvail()) return; if (reshuffle()) { refresh(); toast('No quedaban parejas libres: he recolocado las fichas.'); } else toast('No quedan parejas libres. Puedes deshacer o terminar.'); }, 500);
    }
    // Las dos fichas se juntan a medio camino, chocan y se van
    function meet(a, b) {
      if (still()) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), dir = ra.left <= rb.left ? -1 : 1;
      const cx = (ra.left + rb.left + ra.width) / 2, cy = (ra.top + rb.top + ra.height) / 2;
      [[a, ra, dir], [b, rb, -dir]].forEach(([e, r, d], i) => {
        const g = ghost(e, r), x = cx + d * r.width * .52 - r.left - r.width / 2, y = cy - r.top - r.height / 2;
        g.style.setProperty('--t', (r.width * T) + 'px');
        anim(g, [{ translate: '0px 0px', scale: 1, opacity: 1 }, { translate: `${x + d * 14}px ${y}px`, scale: 1.14, opacity: 1, offset: .5 }, { translate: `${x}px ${y}px`, scale: 1.14, opacity: 1, offset: .66 }, { translate: `${x}px ${y - 10}px`, scale: .5, opacity: 0 }], { duration: 520, fill: 'both', easing: 'ease-in-out' }).then(() => { if (!i) burst(g, { n: 14 }); g.remove(); });
      });
    }
    const undo = () => {
      if (ended || !past.length) return;
      const two = past.pop(); unsel(); unhint(); rest.push(...two);
      two.forEach((t) => { els.get(t).classList.remove('gone'); pop(els.get(t), { from: .5 }); });
      refresh();
    };
    // Terminar sin haberlo despejado: cuenta lo que se ha retirado
    const giveUp = () => {
      if (ended) return; ended = true;
      const n = tiles.length, out = n - rest.length;
      done({ score: Math.max(0, 0.8 * out / n - 0.03 * hints - 0.05 * shuffles), text: `Has retirado ${out} de ${n} fichas.` });
    };
    const left = h('div', { class: 'count' });
    const undoBtn = gbtn('Deshacer', undo, 'ghost', 'deshacer');
    el.append(left, mat, gbar(undoBtn, gbtn('Pista', () => { if (ended) return; const p = pairsAvail(); if (!p) return; hints++; unhint(); p.forEach((t) => els.get(t).classList.add('hintme')); zoom.reveal(els.get(p[0])); }, 'ghost', 'pista'), gbtn('Mezclar', () => { if (!ended && reshuffle()) refresh(); }, 'ghost', 'mezclar'), terminar(giveUp)));
    refresh();
    deal(tiles.slice().sort((p, q) => p.z - q.z || p.y - q.y || p.x - q.x).map((t) => els.get(t)), { from: 'arriba', step: 14, max: 900 });
  },
};
