// Azulejos en hilera: reglas y dibujo comunes a la partida en solitario (hilera.js) y a la de varios (duelo/hilera.js).
// El tablero es una lista de W × H números: -9, hueco de la silueta; -1, vacío (va a caer uno); si no, dibujo + 10 × poder.
// Poderes: 1 quita su fila · 2, su columna · 3, los de alrededor · 4 (sin dibujo, vale 49), todos los de un dibujo.
import { h } from '../ui.js';
import { pick, shuffle, rnd } from '../util.js';
import { MOTIVOS, TEMAS_M, motivo } from '../motivos.js';

export const HUECO = -9, NADA = -1, ESTRELLA = 49;
export const dib = (v) => (v < 0 || v === ESTRELLA ? -1 : v % 10), poder = (v) => (v < 0 ? 0 : Math.floor(v / 10));

const SILUETAS = {
  chicas: [ // 6 y 7 de ancho
    ['.####.', '######', '######', '######', '######', '######', '.####.'],
    ['######', '######', '######', '##..##', '######', '######', '######'],
    ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'],
    ['######', '######', '.####.', '.####.', '######', '######', '######'],
    ['..##..', '.####.', '######', '######', '######', '######', '######'],
    ['###.###', '#######', '#######', '#######', '#######', '.#####.', '..###..'],
  ],
  medias: [ // 7 × 8
    ['#######', '#######', '#######', '###.###', '###.###', '#######', '#######', '#######'],
    ['..###..', '.#####.', '#######', '#######', '#######', '#######', '.#####.', '..###..'],
    ['###.###', '#######', '#######', '#######', '#######', '#######', '.#####.', '..###..'],
    ['#######', '#######', '.#####.', '..###..', '..###..', '.#####.', '#######', '#######'],
    ['...#...', '..###..', '.#####.', '#######', '#######', '#######', '#######', '#######'],
    ['..###..', '..###..', '#######', '#######', '#######', '#######', '..###..', '..###..'],
    ['#######', '#######', '##...##', '##...##', '##...##', '##...##', '#######', '#######'],
    ['##.####', '#######', '#######', '####.##', '##.####', '#######', '#######', '####.##'],
    ['#######', '#######', '#######', '#######', '#######', '#######', '###.###', '##...##'],
    ['.##.##.', '#######', '#######', '#######', '#######', '#######', '#######', '.##.##.'],
    ['####...', '#####..', '######.', '#######', '#######', '.######', '..#####', '...####'],
    ['#######', '#.###.#', '#######', '#######', '#######', '#######', '#.###.#', '#######'],
  ],
  grandes: [ // 8 × 9
    ['########', '########', '########', '###..###', '###..###', '###..###', '########', '########', '########'],
    ['..####..', '.######.', '########', '########', '########', '########', '########', '.######.', '..####..'],
    ['###..###', '########', '########', '########', '########', '########', '.######.', '..####..', '...##...'],
    ['########', '########', '.######.', '..####..', '..####..', '..####..', '.######.', '########', '########'],
    ['...##...', '..####..', '.######.', '########', '########', '########', '########', '###..###', '###..###'],
    ['..####..', '..####..', '########', '########', '########', '########', '########', '..####..', '..####..'],
    ['########', '########', '##....##', '##....##', '########', '########', '##....##', '########', '########'],
    ['####..##', '########', '########', '##..####', '########', '####..##', '########', '########', '##..####'],
    ['########', '#.####.#', '########', '###..###', '########', '########', '###..###', '########', '#.####.#'],
    ['#####...', '######..', '#######.', '########', '########', '########', '.#######', '..######', '...#####'],
    ['##.##.##', '########', '########', '########', '########', '########', '########', '########', '##.##.##'],
  ],
};
export function silueta(tam) {
  let r = pick(SILUETAS[tam]);
  if (Math.random() < 0.5) r = r.map((x) => [...x].reverse().join(''));
  if (Math.random() < 0.35) r = r.slice().reverse();
  return { W: r[0].length, H: r.length, vale: r.flatMap((x) => [...x].map((c) => (c === '#' ? 1 : 0))) };
}

// ---------- Juegos de azulejos: n dibujos de una temática, lo más distintos de color que se pueda ----------
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lejos = (a, b) => { const [x, y] = [rgb(a), rgb(b)], m = (x[0] + y[0]) / 2; return Math.sqrt((2 + m / 256) * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + (2 + (255 - m) / 256) * (x[2] - y[2]) ** 2); };
export function juegoDe(tema, n) {
  const k = MOTIVOS[tema] ? tema : pick(TEMAS_M), l = MOTIVOS[k], todos = [];
  const rec = (i, sel, min) => { if (sel.length === n) { todos.push([min, sel]); return; } for (let j = i; j <= l.length - (n - sel.length); j++) rec(j + 1, [...sel, j], sel.reduce((a, s) => Math.min(a, lejos(l[s].c, l[j].c)), min)); };
  rec(0, [], 999);
  todos.sort((a, b) => b[0] - a[0]);
  return shuffle(pick(todos.slice(0, 10))[1]).map((j) => `${k}:${j}`);
}

// ---------- Dibujo ----------
const FLECHAS = '<path d="M1 50l19-19v38zM99 50L80 31v38z" fill="#fff" stroke="#1F3A68" stroke-width="4.5" stroke-linejoin="round"/>';
const PODER = [null,
  `<svg class="azp" viewBox="0 0 100 100">${FLECHAS}</svg>`, `<svg class="azp" viewBox="0 0 100 100"><g transform="rotate(90 50 50)">${FLECHAS}</g></svg>`,
  '<svg class="azp" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" stroke-width="7"/><circle cx="50" cy="50" r="46" fill="none" stroke="#D2952A" stroke-width="5" stroke-dasharray="12 12"/></svg>'];
const pts = Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 8 * i, r = i % 2 ? 26 : 47; return `${(50 + r * Math.sin(a)).toFixed(1)},${(50 - r * Math.cos(a)).toFixed(1)}`; }).join(' ');
const ESTRELLA_SVG = `<svg viewBox="0 0 100 100"><polygon points="${pts}" fill="#F7CC3E" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="15" fill="#FFF6D8"/><circle cx="50" cy="50" r="8" fill="#D2952A"/></svg>`;
// Un azulejo: marco esmaltado del color de su dibujo y centro claro
export function azulejo(v, tipos) {
  if (v === ESTRELLA) return h('span', { class: 'azt est', html: ESTRELLA_SVG });
  const m = motivo(tipos[dib(v)]);
  return h('span', { class: 'azt' + (poder(v) ? ' pw' : ''), style: { '--c': m.c }, html: `<i><svg viewBox="0 0 100 100">${m.d}</svg></i>${poder(v) ? PODER[poder(v)] : ''}` });
}
// El tablero: las casillas de fuera de la silueta no se pintan
export function tablero(b) {
  const board = h('div', { class: 'azb', style: { gridTemplateColumns: `repeat(${b.W},1fr)`, '--n': b.W } });
  const cells = b.vale.map((ok, p) => { const c = h('div', { class: 'azc' + (ok ? '' : ' no'), 'data-p': p }); board.append(c); return c; });
  return { board, cells };
}

// ---------- Reglas ----------
export const vecinas = (b, p, q) => { const d = Math.abs(p - q); return b.vale[p] && b.vale[q] && (d === b.W || (d === 1 && Math.floor(p / b.W) === Math.floor(q / b.W))); };
// Hileras de tres o más: [{ p: casillas, horiz }]
export function hileras(g, b) {
  const { W, H } = b, out = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const v = dib(g[r * W + c]); if (v < 0) continue;
    if (c === 0 || dib(g[r * W + c - 1]) !== v) { let k = c; while (k < W && dib(g[r * W + k]) === v) k++; if (k - c >= 3) out.push({ horiz: true, p: Array.from({ length: k - c }, (_, i) => r * W + c + i) }); }
    if (r === 0 || dib(g[(r - 1) * W + c]) !== v) { let k = r; while (k < H && dib(g[k * W + c]) === v) k++; if (k - r >= 3) out.push({ horiz: false, p: Array.from({ length: k - r }, (_, i) => (r + i) * W + c) }); }
  }
  return out;
}
export const quitar = (g, b) => new Set(hileras(g, b).flatMap((x) => x.p));
export function cambios(g, b) {
  const out = [];
  for (let p = 0; p < g.length; p++) for (const q of [p + 1, p + b.W]) {
    if (q >= g.length || !vecinas(b, p, q)) continue;
    if (g[p] === ESTRELLA || g[q] === ESTRELLA || (poder(g[p]) && poder(g[q]))) { out.push([p, q]); continue; }
    if (dib(g[p]) === dib(g[q])) continue;
    [g[p], g[q]] = [g[q], g[p]]; const ok = hileras(g, b).length; [g[p], g[q]] = [g[q], g[p]];
    if (ok) out.push([p, q]);
  }
  return out;
}
export const hayCambio = (g, b) => cambios(g, b).length > 0;
// Caen los azulejos (los huecos de la silueta se saltan) y entran nuevos por arriba. Devuelve cuántas filas cae cada uno
export function caer(g, b, nuevo) {
  const drop = [];
  for (let c = 0; c < b.W; c++) {
    const col = []; for (let r = b.H - 1; r >= 0; r--) if (b.vale[r * b.W + c]) col.push(r * b.W + c);
    const llenas = col.filter((p) => g[p] !== NADA).map((p) => [g[p], p]);
    col.forEach((p, k) => { if (k < llenas.length) { g[p] = llenas[k][0]; drop[p] = (p - llenas[k][1]) / b.W; } else { g[p] = nuevo ? nuevo(p) : NADA; drop[p] = col.length - llenas.length + 1; } });
  }
  return drop;
}
// azar(n) y baraja(lista): en las partidas entre varios, los de sus reglas, para que salga lo mismo en todos los aparatos
export function repartir(b, n, azar = rnd) {
  for (let t = 0; t < 400; t++) {
    const g = b.vale.map((ok) => (ok ? NADA : HUECO));
    for (let p = 0; p < g.length; p++) if (b.vale[p]) { let v, k = 0; do { v = azar(n); g[p] = v; } while (k++ < 30 && hileras(g, b).some((x) => x.p.includes(p))); }
    if (!hileras(g, b).length && hayCambio(g, b)) return g;
  }
  return null;
}
export function mezclar(g, b, baraja = shuffle) {
  const idx = g.map((_, p) => p).filter((p) => b.vale[p]);
  for (let t = 0; t < 400; t++) { const v = baraja(idx.map((p) => g[p])); idx.forEach((p, i) => (g[p] = v[i])); if (!hileras(g, b).length && hayCambio(g, b)) return true; }
  return false;
}

// ---------- Dedo ----------
// Tocar uno y después el de al lado, o deslizar: el cambio se hace en cuanto se ve hacia dónde va el dedo
export function dedos(board, b, { libre, elegir, cambiar }) {
  let down = null, sx = 0, sy = 0;
  board.addEventListener('pointerdown', (e) => { if (!libre()) return; const c = e.target.closest && e.target.closest('.azc:not(.no)'); down = c ? +c.dataset.p : null; sx = e.clientX; sy = e.clientY; });
  const swipe = (e) => {
    const p = down, dx = e.clientX - sx, dy = e.clientY - sy;
    if (p == null || !libre() || Math.max(Math.abs(dx), Math.abs(dy)) <= 20) return false;
    down = null;
    const q = Math.abs(dx) > Math.abs(dy) ? p + Math.sign(dx) : p + b.W * Math.sign(dy);
    if (q >= 0 && q < b.vale.length && vecinas(b, p, q)) cambiar(p, q);
    return true;
  };
  board.addEventListener('pointermove', swipe);
  board.addEventListener('pointercancel', () => { down = null; });
  board.addEventListener('pointerup', (e) => { if (!libre() || swipe(e) || down == null) return; const p = down; down = null; elegir(p); });
}
