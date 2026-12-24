// Dibujos de los muebles y azulejos «con solera»: zócalo de arista, suelos hidráulicos, medallones pintados, estampados y la estampa de la noche.
// Todo se pinta aquí con trazos, sin descargar nada, y solo cuando la pieza está en casa. Las medidas van en centímetros.
import { rng } from './pueblo-modelos.js';
import { mat } from './casa-taller.js';

const TAU = Math.PI * 2;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tono = (h, k) => `rgb(${hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join()})`;

// ---------------- Pinceles ----------------
// Curva que pasa por unos puntos
function curva(g, P, cerrado) {
  const n = P.length, q = (i) => (cerrado ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]); g.moveTo(...P[0]);
  for (let i = 0; i < (cerrado ? n : n - 1); i++) { const a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
  if (cerrado) g.closePath();
}
const linea = (g, P, w, col, cerrado) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); curva(g, P, cerrado); g.stroke(); };
const mancha = (g, P, col) => { g.fillStyle = col; g.beginPath(); curva(g, P, true); g.fill(); };
const poli = (g, P, col) => { g.fillStyle = col; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill(); };
const bola = (g, x, y, r, col, ry = r, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, ry, a, 0, TAU); g.fill(); };
// Puntos seguidos de una curva (para darle grueso variable o llevar líneas paralelas)
function puntos(P, n = 10) { const R = [], q = (i) => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); R.push([f(0), f(1)]); } } R.push(P[P.length - 1]); return R; }
const normal = (R, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
// Pincelada: grueso w con forma de hoja (perf: 0 hoja, 1 coma que empieza gorda)
function hoja(g, P, w, col, perf = 0) { const R = puntos(P, 8), n = R.length - 1, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, k = perf ? Math.pow(1 - t, 0.7) * Math.min(1, t * 9 + 0.35) : Math.pow(Math.sin(Math.min(1, t * 0.94 + 0.05) * Math.PI), 0.8), [x, y] = normal(R, i), h = (w * k) / 2; A.push([R[i][0] + x * h, R[i][1] + y * h]); B.unshift([R[i][0] - x * h, R[i][1] - y * h]); } poli(g, [...A, ...B], col); }
const paralela = (R, d) => R.map((p, i) => { const [x, y] = normal(R, i); return [p[0] + x * d, p[1] + y * d]; });
const recta = (g, R, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); R.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
// Voluta: espiral que sale de (x, y)
function voluta(g, x, y, r, a0, vueltas, w, col, s = 1) { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, R = r * (1 - 0.82 * t), a = a0 + s * t * vueltas * TAU; P.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } g.lineCap = 'round'; recta(g, P, w, col); bola(g, ...P[26], w * 0.95, col); }
const en = (g, x, y, a, sx, sy, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(sx, sy); f(); g.restore(); };
const espejo = (g, x, y, f) => { for (const s of [1, -1]) en(g, x, y, 0, s, 1, f); };
const cuatro = (g, x, y, f) => { for (const sx of [1, -1]) for (const sy of [1, -1]) en(g, x, y, 0, sx, sy, f); };
// Grano fino: quita el aspecto de color plano
function grano(g, W, H, a, seed, d = 40) { const r = rng(seed); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < (W * H) / d; i++) { g.fillStyle = r() < 0.5 ? `rgba(20,10,0,${a * r()})` : `rgba(255,250,235,${a * r()})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } g.restore(); }

// ---------------- Zócalo de azulejos de arista ----------------
// Ancho 84 cm (dos cuadros), alto 140. Por encima va una franja de 14 cm con el azulejo de esquina de la cenefa.
const A = { crema: '#D6CCB5', claro: '#EAE2C6', linea: '#33171B', amar: '#E5CC68', verde: '#1F6549', verdeO: '#0F4534', pardo: '#9A5026', pardoO: '#64301A', marino: '#171B3E', vino: '#53202A' };
const PETALO = [[0.05, 0.1], [0.11, 0.34], [0.3, 0.47], [0.46, 0.62], [0.58, 0.82], [0.42, 0.79], [0.31, 0.74], [0.28, 0.93], [0.13, 0.86], [0, 1.02]];
function roseta(g, x, y, r, a, b, sx = 1, sy = 1) {
  for (let i = 0; i < 4; i++) en(g, x, y, 0, sx, sy, () => { g.rotate((i * Math.PI) / 2); g.scale(r, r); mancha(g, [...PETALO, ...PETALO.slice(0, -1).reverse().map(([u, v]) => [-u, v])], b); g.save(); g.translate(0, 0.02); g.scale(0.84, 0.95); mancha(g, [...PETALO, ...PETALO.slice(0, -1).reverse().map(([u, v]) => [-u, v])], a); g.restore(); for (const s of [-1, 0, 1]) linea(g, [[s * 0.03, 0.28], [s * 0.1, 0.52], [s * 0.2, 0.74]], 0.035, b); });
  bola(g, x, y, r * 0.2 * sx, A.linea, r * 0.2 * sy); bola(g, x, y, r * 0.09, '#6E5A4A');
}

// Los cuatro cuadritos pintados, sobre 14 × 14 cm con el centro en el 0
const fondoCuadro = (g, col, mesa) => { g.fillStyle = col; g.fillRect(-7, -7, 14, 14); if (mesa) { g.fillStyle = mesa; g.fillRect(-7, 3.6, 14, 3.4); g.fillStyle = 'rgba(255,220,160,.16)'; g.fillRect(-7, 3.6, 14, 0.3); } };
function ramo(g, r, n, cx, cy, rx, ry, cols, hojas) {
  for (let i = 0; i < n * 1.4; i++) { const a = r() * TAU, q = 0.55 + r() * 0.6; hoja(g, [[cx, cy], [cx + Math.cos(a) * rx * q * 0.6, cy + Math.sin(a) * ry * q * 0.6 - 0.3], [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q]], 0.7, hojas[i % hojas.length]); }
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r(), q = Math.sqrt(r()) * 0.86, x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q, c = cols[i % cols.length], s = 0.75 + r() * 0.5; for (let j = 0; j < 5; j++) { const b = (j / 5) * TAU + a; bola(g, x + Math.cos(b) * s * 0.55, y + Math.sin(b) * s * 0.55, s * 0.5, tono(c, 0.82 + r() * 0.3), s * 0.36, b); } bola(g, x, y, s * 0.24, '#E8C24A'); }
}
const CUADROS = [
  (g) => { const r = rng(5); fondoCuadro(g, A.marino, '#8F5A2A'); ramo(g, r, 11, 0.2, -2.2, 4.9, 3.3, ['#7FA5CF', '#DDE3EE', '#E6C766', '#9DBBDC'], ['#8FA08A', '#5F7F62', '#B9C3A2']); // jarrón con asas
    mancha(g, [[-1.1, 0.9], [1.1, 0.9], [1.5, 1.7], [2.7, 2.6], [2.1, 4.1], [0.9, 4.7], [1.5, 5.6], [-1.5, 5.6], [-0.9, 4.7], [-2.1, 4.1], [-2.7, 2.6], [-1.5, 1.7]], '#4F86B8'); mancha(g, [[-1.5, 2.3], [0, 1.9], [1.5, 2.3], [1.3, 3.8], [0, 4.2], [-1.3, 3.8]], '#D9A846'); for (const s of [-1, 1]) { linea(g, [[s * 1.3, 1.5], [s * 3.4, 0.9], [s * 4, 2.6], [s * 2.2, 3.7]], 0.55, '#D9A846'); hoja(g, [[s * 1.4, 5.4], [s * 3.4, 4.9], [s * 4.9, 5.5]], 0.8, '#6FA0C8'); } linea(g, [[-1.8, 2.6], [-1.6, 3.4], [-1, 4.1]], 0.25, 'rgba(255,255,255,.6)'); },
  (g) => { const r = rng(9); fondoCuadro(g, A.marino, '#9A6330'); ramo(g, r, 7, -1.2, -1.2, 4.3, 2.1, ['#E8C95A', '#D98A3C', '#E3DDB0'], ['#7E9668', '#5F7F52']); ramo(g, r, 5, 3.9, -1.6, 2, 2.3, ['#E9EAF0', '#A9C0DE'], ['#8FA08A']); // cesta y jarrita
    linea(g, [[-3.6, -0.2], [-3, -4.6], [-0.9, -6.1], [1.2, -4.6], [1.7, -0.2]], 0.62, '#C08A3E'); linea(g, [[-3.6, -0.2], [-3, -4.6], [-0.9, -6.1], [1.2, -4.6], [1.7, -0.2]], 0.2, '#F0CC7E');
    poli(g, [[-4.4, 0], [2.4, 0], [1.6, 5.3], [-3.6, 5.3]], '#B97F35'); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const w = 6.6 - j * 0.32, x = -1 - w / 2 + ((i + (j & 1 ? 0.5 : 0)) * w) / 6; bola(g, x + 0.5, 0.65 + j * 0.98, 0.5, (i + j) & 1 ? '#E3B45C' : '#D09A45', 0.3); } g.fillStyle = '#E8C274'; g.fillRect(-4.7, -0.3, 7.4, 0.6);
    mancha(g, [[3.4, 0.7], [4.9, 0.7], [5.6, 2.4], [5, 4], [3.3, 4], [2.8, 2.4]], '#4C8DB4'); linea(g, [[3.3, 1.7], [3.2, 2.9]], 0.3, '#BFDCEB'); },
  (g) => { fondoCuadro(g, A.marino); const o = '#D8BC74', c = '#E6DDC2', z = '#5E93BC'; // cartela barroca
    mancha(g, [[0, -5.6], [2.6, -5], [4.6, -3.6], [4.2, -0.6], [5, 2.2], [3.6, 4.6], [0.4, 5.5], [-3, 4.9], [-4.8, 2.6], [-4.1, -0.4], [-4.9, -3], [-2.8, -5.2]], c); for (const [x, y, a, s] of [[3.9, -4, 0.4, 1], [-4, -4.1, 2.6, -1], [4.3, 3.6, -0.6, -1], [-4.2, 3.8, 3.8, 1]]) { voluta(g, x, y, 1.9, a, 1.25, 0.85, o, s); voluta(g, x, y, 1.9, a, 1.25, 0.3, '#F6E9BF', s); } for (const [P, col] of [[[[-5.2, -1.6], [-5.6, 0.6], [-4.6, 2.6]], z], [[[5.3, -1.5], [5.8, 0.8], [4.9, 2.4]], z], [[[-2, -5.6], [0.2, -6.4], [2.6, -5.7]], z], [[[-1.6, 5.8], [0.6, 6.4], [2.8, 5.4]], z]]) hoja(g, P, 1.1, col);
    linea(g, [[0, -3.7], [2.8, -2.6], [3, 0.6], [2.2, 3], [-0.2, 3.8], [-2.6, 2.6], [-3, -0.6], [-2.2, -3]], 0.3, '#A88D50', true); ramo(g, rng(3), 7, 0, 0.1, 2.3, 2.2, ['#E3BC4E', '#6C9CC4', '#D9DDE8', '#C8773A'], ['#6E8A5E', '#93A67A']); },
  (g) => { const r = rng(17); fondoCuadro(g, '#3C151D', '#7A4A2C'); for (let i = 0; i < 12; i++) { const a = -2.7 + (i / 11) * 2.3, l = 3.4 + r() * 2.6, x = Math.cos(a) * l * 1.05, y = 1 + Math.sin(a) * l * 1.15; hoja(g, [[0, 1.6], [x * 0.4, y * 0.5 + 0.4], [x, y]], 0.55, i & 1 ? '#8C9A86' : '#66786A'); if (i % 3 !== 2) for (let j = 0; j < 5; j++) hoja(g, [[x, y], [x + Math.cos(a + (j - 2) * 0.55) * 0.8, y + Math.sin(a + (j - 2) * 0.55) * 0.8], [x + Math.cos(a + (j - 2) * 0.7) * 1.5, y + Math.sin(a + (j - 2) * 0.7) * 1.5]], 0.62, j & 1 ? '#C9C6CF' : '#E9E7EA'); } // azucenas
    mancha(g, [[-3, 1.8], [3, 1.8], [3.2, 3], [2.2, 4.6], [1.2, 5.4], [-1.2, 5.4], [-2.2, 4.6], [-3.2, 3]], '#5B8294'); hoja(g, [[-2.4, 2.8], [0, 3.3], [2.4, 2.8]], 0.5, '#B8CFD6'); linea(g, [[-2.6, 2.6], [-2.2, 4], [-1.4, 4.8]], 0.25, 'rgba(255,255,255,.5)'); },
];

// Un cuadro del campo, de 42 cm: el azulejo pintado en medio, los florones y la lacería que los rodea.
// La lacería es el fondo crema; lo que se dibuja son los huecos amarillos que deja, por cuartos: F, la mancha; T, su borde.
const Z1 = 'M8.9 1.05H10.8V3.2C10.8 4.6 11.6 5.2 12.8 5.6C13 6.2 12.6 6.6 12.6 7.2V8.9H10.9C10.6 10.8 9 12.4 6.6 12.7C6 12.8 5.7 13.1 5.4 13.1C5.2 11.8 4.2 10.9 2.8 10.9H.5V9.2H8.9Z', Z2 = 'M21 9.1H18.8V1.05H17V3.4C17 4.7 16.2 5.4 14.6 5.8C14.9 6.4 14.7 6.8 14.7 7.4V8.9H16.6C16.9 10.9 18.4 12.6 21 12.8', Z3 = 'M8.7 21V18.8H.5V17H3.1C4.4 17 5.1 16.1 5.3 14.8C6 14.9 6.4 15 7 15C9 15.2 10.5 16.8 10.8 18.7H12.6V21', Z4 = 'M14.7 21V18.7H16.6C16.8 16.9 18.6 15.2 21 15';
const HUECOS = [[Z1, Z1], [Z2 + 'Z', Z2], [Z3 + 'Z', Z3], [Z4 + 'V18.7H18.7V21Z', Z4], [null, 'M18.7 21V18.7H21']];
// Zarcillos: [puntos, grueso, color]. En cada hueco, un tallo con sus hojas y un remate oscuro
const ZARCILLOS = [
  [[[9.7, 3.6], [10, 4.6], [11.2, 5.4]], 0.62, 0], [[[10.9, 5.2], [10, 5.6], [9.7, 6.4]], 0.9, 0], [[[11, 5.4], [11.9, 6], [12, 6.8]], 0.8, 0], [[[12.2, 7.4], [11, 7.3], [9.9, 8.3], [9.7, 9.1]], 1.1, 1],
  [[[3.4, 10], [4.4, 9.9], [5.3, 10.9]], 0.62, 0], [[[5.2, 10.5], [5.8, 9.9], [6.6, 10.1]], 0.85, 0], [[[5.6, 11], [6.2, 11.9], [7, 11.8]], 0.85, 0], [[[7, 10.2], [8.6, 10], [9.9, 9.7]], 0.9, 0], [[[7.6, 11.8], [8.8, 11.4], [9.8, 10.2]], 1.1, 0],
  [[[17.9, 3.6], [17.7, 4.6], [16.4, 5.5]], 0.62, 0], [[[16.6, 5.3], [17.6, 5.7], [17.9, 6.5]], 0.9, 0], [[[16.4, 5.6], [15.6, 6.2], [15.5, 7]], 0.8, 0], [[[15.3, 7.6], [16.6, 7.4], [17.7, 8.3], [18, 9.1]], 1.1, 1], [[[17.7, 9.8], [18.4, 11], [19.8, 11.6]], 1.2, 0], [[[18.6, 9.9], [19.4, 10.6], [20.6, 10.2]], 0.9, 0], [[[20.8, 11.9], [20.2, 11.2], [20.8, 10.6]], 0.6, 0],
  [[[3.4, 17.9], [4.6, 17.9], [5.6, 16.6]], 0.62, 0], [[[5.4, 17], [6, 17.9], [6.9, 17.6]], 0.85, 0], [[[6, 16.4], [6.7, 15.7], [7.6, 16]], 0.85, 0], [[[7.4, 17.8], [8.8, 17.4], [9.9, 17.9]], 1.1, 0], [[[12, 19.4], [11, 19.6], [9.9, 18.9], [9.5, 18.2]], 1.1, 1], [[[9.3, 20.7], [10.2, 20], [11.6, 20.6]], 0.9, 0],
  [[[15.4, 19.5], [16.5, 19.6], [17.7, 18.9], [18, 18]], 1.1, 1], [[[17.6, 17.9], [18.4, 16.6], [20, 16.1]], 1.2, 0], [[[18.6, 17.9], [19.6, 17.2], [20.7, 17.6]], 0.9, 0], [[[15.6, 20.7], [16.6, 20.1], [17.9, 20.7]], 0.9, 0],
];
function lazo(g, ancho, alto) {
  const cx = [], N = Math.round(ancho / 42), M = Math.round(alto / 42), H = HUECOS.map(([f, t]) => [f && new Path2D(f), new Path2D(t)]), todo = new Path2D(HUECOS.map((q) => q[0] || '').join('')); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) cx.push([21 + i * 42, 21 + j * 42, i, j]);
  const cada = (f) => { for (const [x, y] of cx) cuatro(g, x, y, f); }; g.fillStyle = A.crema; g.fillRect(0, 0, ancho, alto); g.lineJoin = 'miter';
  cada(() => { for (const [f] of H) if (f) { g.fillStyle = A.amar; g.fill(f); } g.save(); g.clip(todo); g.globalAlpha = 0.5; for (const [x, y, r] of [[8.6, 11, 2.2], [11.3, 7, 1.7], [19.6, 10.9, 2], [16.5, 7, 1.7], [7.4, 16.7, 2], [10.4, 19.8, 1.7], [18.6, 16.9, 1.9], [16.4, 19.9, 1.5]]) bola(g, x, y, r, A.claro); g.restore(); for (const [P, w, o] of ZARCILLOS) hoja(g, P, w, o ? A.linea : A.verde, o); for (const [x, y] of [[9.7, 3.5], [3.3, 10], [17.9, 3.5], [3.3, 17.9]]) bola(g, x, y, 0.4, A.verdeO); });
  cada(() => { g.fillStyle = A.crema; g.fillRect(0, 0, 8.6, 8.9); g.strokeStyle = A.linea; g.lineWidth = 0.58; for (const [, t] of H) g.stroke(t); g.lineWidth = 0.42; g.strokeRect(-7.35, -7.35, 14.7, 14.7); g.fillStyle = A.linea; g.fillRect(20.25, -7.7, 0.5, 15.4); g.fillRect(-7.7, 20.25, 15.4, 0.5); g.fillStyle = A.vino; g.fillRect(20.75, -7.7, 0.5, 15.4); g.fillRect(-7.7, 20.75, 15.4, 0.5); bola(g, 20.4, 20.4, 0.36, A.linea);
    for (const [x, y, w, h] of [[14, 7.9, 0.75, 1.9], [7.9, 14, 1.9, 0.75], [20, 14, 2.6, 0.75], [14, 20, 0.75, 2.6]]) for (let k = 0; k < 3; k++) { const q = (k - 1) / 3; bola(g, x + (w > h ? q * w : 0), y + (w > h ? 0 : q * h), w > h ? w / 5 : 0.42, A.pardo, w > h ? 0.42 : h / 5); } });
  for (const [x, y, i, j] of cx) {
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) roseta(g, x + a * 14, y + b * 14, 4.75, A.verde, A.verdeO);
    for (const s of [-1, 1]) { roseta(g, x + s * 14, y, 3.35, A.pardo, A.pardoO, 0.98, 1.1); roseta(g, x, y + s * 14, 3.35, A.pardo, A.pardoO, 1.1, 0.98); for (const q of [-1, 1]) for (const [u, v] of [[x + s * 14, y + q * 4.7], [x + q * 4.7, y + s * 14]]) { bola(g, u, v, 0.95, A.linea, 0.36); bola(g, u, v, 0.36, A.linea, 0.95); } }
    en(g, x, y, 0, 1, 1, () => CUADROS[(((i + 2 * j) % 4) + 4) % 4](g)); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 0.3; g.strokeRect(x - 6.7, y - 6.7, 13.4, 13.4);
  }
  g.strokeStyle = 'rgba(240,232,214,.42)'; g.lineWidth = 0.14; g.beginPath(); for (let x = 0; x <= ancho; x += 14) { g.moveTo(x, 0); g.lineTo(x, alto); } for (let y = 0; y <= alto; y += 14) { g.moveTo(0, y); g.lineTo(ancho, y); } g.stroke();
}
// Las dos cintas trenzadas de la cenefa. R: por dónde va el centro de cada una
const cinta = (g, R) => { for (const [d, w, c] of [[0, 2.5, A.linea], [0.38, 0.82, A.amar], [-0.62, 0.42, A.crema]]) recta(g, d ? paralela(R, d) : R, w, c); };
const ONDA = [[-7.2, 2.4], [-5.6, 2.5], [-4, 1.8], [-2.8, 0], [-1.5, -1.9], [0, -2.35], [1.5, -1.9], [2.8, 0], [4, 1.8], [5.6, 2.5], [7.2, 2.4], [8.6, 3.4], [11, 4.6], [14, 5], [17, 4.6], [19.4, 3.4], [20.8, 2.4], [22.4, 2.5], [24, 1.8], [25.2, 0], [26.5, -1.9], [28, -2.35], [29.5, -1.9], [30.8, 0], [32, 1.8], [33.6, 2.5], [35.2, 2.4]];
function cenefa(g, ancho) { // 14 cm de alto, con el eje en y = 7; se repite cada 28
  g.fillStyle = A.crema; g.fillRect(0, 0, ancho, 14); const R = puntos(ONDA, 8);
  for (let x = -28; x < ancho + 28; x += 28) en(g, x, 7, 0, 1, 1, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) { hoja(g, [[q * 1.4, s * 4.9], [q * 4.4, s * 4.1], [q * 7.6, s * 4.7]], 1.5, A.verde); hoja(g, [[q * 7.4, s * 4.8], [q * 8.7, s * 5.2], [q * 9.6, s * 4.6]], 0.6, A.pardo); bola(g, q * 0.4, s * 4.7, 0.4, A.linea); }
  });
  for (let x = -28; x < ancho + 28; x += 28) en(g, x, 7, 0, 1, 1, () => {
    const S = R.map(([u, v]) => [u, -v]), cruce = (P, c) => { g.save(); g.beginPath(); g.rect(c - 1.9, -6, 3.8, 12); g.clip(); cinta(g, P); g.restore(); };
    mancha(g, puntos([...ONDA.slice(7, 20), ...ONDA.slice(8, 19).reverse().map(([u, v]) => [u, -v])], 2), '#E4DCC6'); cinta(g, S); cinta(g, R); cruce(S, 2.8);
    roseta(g, 14, 0, 3.6, A.verde, A.verdeO, 0.8, 1.05); for (const s of [-1, 1]) { for (const q of [-1, 1]) hoja(g, [[14 + s * 1.2, q * 0.5], [14 + s * 3, q * 1.4], [14 + s * 4.6, q * 2.6]], 1.1, A.pardo); hoja(g, [[14 + s * 1.6, 0], [14 + s * 4, 0], [14 + s * 6.2, 0]], 0.9, A.linea); en(g, 14 + s * 7.6, 0, 0, 1, 1, () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; hoja(g, [[0, 0], [Math.cos(a) * 0.8, Math.sin(a) * 0.8], [Math.cos(a) * 1.5, Math.sin(a) * 1.5]], 1.2, A.pardo); } }); }
  });
  for (let x = 0; x <= ancho; x += 28) en(g, x, 7, 0, 1, 1, () => { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; hoja(g, [[0, 0], [Math.cos(a) * 0.6, Math.sin(a) * 0.6], [Math.cos(a) * 1.15, Math.sin(a) * 1.15]], 0.95, A.pardo); } });
  listel(g, 0, ancho); listel(g, 12.8, ancho);
}
const listel = (g, y, ancho) => { g.fillStyle = A.verdeO; g.fillRect(0, y, ancho, 1.2); g.fillStyle = A.verde; g.fillRect(0, y + 0.18, ancho, 0.7); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y + 0.28, ancho, 0.16); };
// Azulejo de esquina: la cenefa llega por la izquierda y sigue hacia abajo, dando la vuelta a un florón
function esquina(g) {
  g.fillStyle = A.crema; g.fillRect(0, 0, 14, 14); for (const [x, y, a] of [[11.6, 2.6, 0.8], [2.2, 11.8, 0.8]]) en(g, x, y, a, 1, 1, () => { hoja(g, [[-2.6, 0.4], [0, -0.7], [2.6, 0.4]], 1.5, A.verde); });
  const F = puntos([[-1.5, 5.1], [0, 4.65], [1.5, 5.1], [2.6, 6.6], [3.6, 9], [5.4, 10.6], [7, 11.4], [8.5, 12.5], [9.35, 14], [9, 15.5]], 8), D = puntos([[-1.5, 8.9], [0, 9.35], [1.5, 8.9], [2.5, 7], [3.2, 4.4], [5.2, 2.7], [7.6, 2.3], [10, 3.2], [11.5, 5.4], [11.7, 7.6], [10.6, 9.8], [8.6, 11.2], [7, 11.7], [5.2, 12.6], [4.65, 14], [5, 15.5]], 8);
  cinta(g, F); cinta(g, D); g.save(); g.beginPath(); g.rect(2, 9.6, 10, 3.6); g.clip(); cinta(g, F); g.restore();
  for (let i = 0; i < 8; i++) hoja(g, [[7.4, 7], [7.4 + Math.cos((i * TAU) / 8) * 1.6, 7 + Math.sin((i * TAU) / 8) * 1.6], [7.4 + Math.cos((i * TAU) / 8) * 3, 7 + Math.sin((i * TAU) / 8) * 3]], 1.5, i & 1 ? A.pardo : A.verde); bola(g, 7.4, 7, 0.9, A.linea); bola(g, 7.4, 7, 0.45, '#B98A4A');
  g.fillStyle = A.verdeO; g.fillRect(0, 0, 14, 1.2); g.fillRect(12.8, 0, 1.2, 14); g.fillStyle = A.verde; g.fillRect(0, 0.18, 13.2, 0.7); g.fillRect(13.12, 0.18, 0.7, 14); g.fillStyle = A.verdeO; g.fillRect(0, 12.8, 1.2, 1.2);
}
// Friso de remate, de 13 cm de alto: candelabro con dos dragones y, al lado, un clavel con hojas de acanto
function friso(g, ancho) {
  g.fillStyle = A.crema; g.fillRect(0, 0, ancho, 13);
  for (let x = 7; x < ancho; x += 28) espejo(g, x, 0, () => {
    hoja(g, [[2.2, 1.2], [4.4, 0.7], [5.1, 2.6], [4.4, 4.4], [5, 6]], 1.9, A.pardo); hoja(g, [[3.4, 1.4], [2, 1], [1.7, 2]], 0.7, A.pardo); bola(g, 3.6, 1.5, 0.22, A.crema); hoja(g, [[4.9, 2.6], [6.4, 4.6], [6.5, 7.4], [5.2, 10], [3, 11.6]], 1.7, A.verde); for (const [a, b] of [[6.3, 4], [6.9, 5.8], [6.8, 7.8], [6, 9.6]]) hoja(g, [[a - 0.6, b], [a, b - 0.3], [a + 0.5, b - 1]], 0.8, A.verde);
    linea(g, [[5, 6], [5.3, 8], [4.2, 9.8], [2.6, 9.7], [2.1, 8.4], [3, 7.6], [3.7, 8.4]], 0.95, A.pardo); for (let i = 0; i < 5; i++) hoja(g, [[4.4 - i * 0.2, 6.6], [3.6 - i * 0.4, 5.2 - i * 0.2], [4.2 - i * 0.95, 4.4 + i * 0.25]], 0.75, A.vino); hoja(g, [[1.2, 10.9], [2.6, 11.9], [4.4, 11.7]], 0.9, A.verde);
    hoja(g, [[0, 4.4], [1.4, 4.2], [2.2, 3.2]], 1.2, A.verde); hoja(g, [[0, 1.6], [0.9, 1.4], [1.5, 0.6]], 1, A.verde); g.fillStyle = A.amar; g.fillRect(0, 2, 1.7, 1.5); g.fillStyle = A.pardo; g.fillRect(0, 2.5, 1.7, 0.3); g.fillStyle = A.vino; g.fillRect(0, 4.4, 0.45, 7.4); mancha(g, [[0, 5.6], [0.9, 6], [0.4, 7], [0.8, 8.6], [0.4, 9.6], [1.2, 11], [0.7, 12], [0, 12.4]], A.vino);
  });
  for (let x = 21; x < ancho; x += 28) espejo(g, x, 0, () => {
    poli(g, [[0, 0.5], [0.9, 1], [1.8, 0.6], [2.2, 1.5], [3, 1.6], [2.6, 2.6], [3.2, 3.4], [2.6, 4.2], [3, 5.2], [2.2, 5.8], [2.2, 6.9], [1.3, 6.9], [0.8, 7.8], [0, 7.6]], A.pardo); for (const [a, b] of [[0.7, 2], [1.7, 3], [0.8, 4], [1.6, 5], [0.6, 6]]) linea(g, [[a - 0.4, b], [a, b + 0.4], [a + 0.4, b]], 0.2, A.pardoO); poli(g, [[0, 5.8], [0.5, 7.4], [0.7, 8.4], [0, 8.4]], A.vino);
    linea(g, [[3.4, 1], [5, 0.9], [5.6, 2.4], [5.4, 4]], 0.6, A.vino); for (const q of [-0.7, 0, 0.7]) hoja(g, [[5.4, 3.6], [5.4 + q, 4.8], [5.4 + q * 1.8, 6]], 1, A.vino); for (const q of [-0.9, 0, 0.9]) bola(g, 5.4 + q, 6.9 + Math.abs(q) * -0.3, 0.75, A.amar, 0.95); bola(g, 6.3, 1.3, 0.6, A.vino);
    hoja(g, [[0.4, 9.4], [1.8, 8.6], [3.2, 9]], 1.6, A.verde); hoja(g, [[0.6, 10], [2.4, 10.6], [3.8, 10.2]], 1.5, A.verde); hoja(g, [[4.4, 8], [4.2, 9.6], [5.4, 10.8]], 1.2, A.verde); voluta(g, 5.6, 11, 1.2, 3.4, 0.9, 0.7, A.verde, -1); bola(g, 0, 11.6, 0.75, A.amar, 0.85); bola(g, 3.9, 8.3, 0.7, A.amar, 0.55); hoja(g, [[0.5, 12.2], [1.8, 12.4], [3.2, 11.8]], 0.7, A.verde);
  });
}
// Pie de hojas, de 10 cm
function pie(g, ancho) { g.fillStyle = A.verdeO; g.fillRect(0, 0, ancho, 10.6); for (let x = 3.5; x < ancho; x += 7) { const v = Math.round((x - 3.5) / 7) & 1; g.fillStyle = A.crema; g.beginPath(); g.moveTo(x - 3.1, 10); g.lineTo(x - 3.1, 3.6); g.arc(x, 3.6, 3.1, Math.PI, 0); g.lineTo(x + 3.1, 10); g.closePath(); g.fill(); espejo(g, x, 0, () => { for (const [a, b, c] of [[0.7, 2.2, 1.6], [1.3, 4.6, 2.6], [1, 7, 2.5]]) hoja(g, [[0, b + 2.6], [a, b + 1.2], [c * 0.85, b - 0.2]], 1.2, v ? A.pardo : A.verde); }); g.fillStyle = A.linea; g.fillRect(x - 0.2, 3, 0.4, 7); } }

// ---------------- Suelos hidráulicos ----------------
const RO = { f: '#CDBD95', pardo: '#6B4737', oliva: '#8C7D58', rojo: '#84302A', claro: '#DCCFAE' }, LA = { ocre: '#D0A863', blanco: '#DBD5C7', oliva: '#8F7D47', morado: '#62504F', rojo: '#7F2124', piedra: '#A3967E' };
// Losa de rosetas, de 20 × 20 cm, con el centro en el 0
function losaRoseta(g) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 4; i++) en(g, 0, 0, (i * Math.PI) / 2, 1, 1, () => {
    espejo(g, 0, 0, () => { linea(g, [[0, -9.75], [1.4, -9.1], [3.4, -9.1], [5, -8.5], [6, -8.9], [7.4, -9.2], [8.4, -8.4]], 0.45, RO.oliva); linea(g, [[9.75, 0], [9.1, -1.4], [9.1, -3.4], [8.5, -5], [8.9, -6], [9.2, -7.4], [8.4, -8.4]], 0.45, RO.oliva); // línea fina que rodea la roseta
      linea(g, [[0, -7.9], [2.4, -7.5], [4.3, -6.2], [4.8, -5], [4.2, -4.1], [3, -3.7], [1.9, -4.1], [1.6, -5]], 0.95, RO.pardo); bola(g, 1.75, -5.15, 0.72, RO.pardo); });
    en(g, 0, 0, Math.PI / 4, 1, 1, () => { for (const q of [-1, 1]) linea(g, [[q * 0.5, -6.2], [q * 1.25, -7.3], [q * 0.3, -8.4]], 0.7, RO.pardo); poli(g, [[0, -6.4], [0.8, -7.3], [0, -8.2], [-0.8, -7.3]], RO.claro); bola(g, 0, -10, 0.82, RO.pardo); for (const q of [-1, 1]) bola(g, q * 1.1, -9, 0.82, RO.pardo); bola(g, 0, -8.8, 0.6, RO.pardo);
      hoja(g, [[0, -13.9], [0, -12.9], [0, -11.8]], 0.95, RO.oliva); for (const q of [-1, 1]) { linea(g, [[q * 0.5, -14], [q * 1.7, -13.4], [q * 2.6, -12.2], [q * 2, -11.4], [q * 1.3, -12]], 0.42, RO.oliva); bola(g, q * 1.35, -12, 0.36, RO.oliva); } });
    hoja(g, [[0, -9.9], [-1.4, -9.95], [-3, -9.9]], 0.5, RO.oliva); hoja(g, [[0, -9.9], [1.4, -9.95], [3, -9.9]], 0.5, RO.oliva);
  });
  for (const [r, c] of [[3.4, RO.claro], [2.6, RO.rojo]]) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, k = i & 1 ? 0.86 : 1; hoja(g, [[0, 0], [Math.cos(a) * r * 0.55 * k, Math.sin(a) * r * 0.55 * k], [Math.cos(a) * r * 1.08 * k, Math.sin(a) * r * 1.08 * k]], r * 0.8, c); } bola(g, 0, 0, 0.55, tono(RO.rojo, 0.7));
}
// Losa de lazos: medio motivo de 20 × 20 cm con el eje en x = 0 (de -10 a 10); arriba, ocre; abajo, blanco
function losaLazo(g) {
  g.fillStyle = LA.ocre; g.fillRect(-10, 0, 20, 20);
  espejo(g, 0, 0, () => {
    const P = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
    P('M0 7V20H10V9.6C7.6 9.4 5.6 9.8 4.2 10.8C3.6 8.6 1.8 6.6 0 5.4Z', LA.blanco); P('M0 0H4.4C5.3 1.6 3.9 2.6 4.8 4.6C2.8 4.4 1.2 5.6 0 7.4Z', LA.blanco);
    P('M10 11.1C8.2 11 6.9 11.8 6.6 12.7C7.4 13.7 8.8 14.1 10 14.1Z', LA.blanco); // el ojo que queda dentro del lazo
    P('M10 8.4C7.6 8.1 5.4 8.7 3.5 10.6C2.7 11.4 1.9 12.5 1.7 13.5L1 11.4C.9 10.5.5 9.9 0 9.9V10.7C.5 10.8.7 11.6.8 12.6C1.1 15.4.9 17.6.9 20H1.9C1.9 18.3 2.4 16.9 3.6 16.1C4.4 15.6 4.4 14.9 3.9 14.3C4.7 14 4.7 13.2 4.1 12.5C5.4 11 7.4 10.4 10 10.7Z', LA.morado);
    P('M0 0H.9C1.4 3.6 2.6 6.6 4.7 9.6C6 11.6 7.7 13.6 10 14V17C6.2 16.6 3.9 13.4 2.5 9.8C1.4 7 .6 4.4 0 3Z', LA.oliva); P('M3.4 7.6C4.6 6.4 5.4 5.8 6 4.6C7.8 5.6 8 7.8 6.4 8.6C7.4 7 6 6.4 5.4 7.4C5 8.2 5.2 9 5.6 9.8L4.4 9.6Z', LA.oliva);
    P('M4 0H5.1C6 1.8 4.7 2.8 5.7 5.1C3.3 5.1 1.6 6.4 0 8.7V7.2C1.4 5.2 2.7 4.3 4.2 4.1C3.7 2.4 4.9 1.6 4 0Z', LA.rojo);
  });
}
// Losa de la cenefa, 20 × 20: el dibujo corre a lo largo de x y el borde de fuera queda en y = 20
function losaBorde(g) {
  g.fillStyle = LA.ocre; g.fillRect(-10, -10, 20, 20); const P = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); }; g.lineCap = 'round'; g.lineJoin = 'round';
  cuatro(g, 0, 0, () => { P('M0 0H10V1.5C8.6 1.8 8 2.6 7.4 3.6C5 3.8 2.8 5 0 5.2Z', LA.blanco); P('M0 0H6.4C5.4 1 4 1.2 3.4 2.2C2.2 2.1 1.4 3.1 0 3.4Z', LA.piedra); P('M10 0H8C8.4.8 9.2 1.1 10 1.1Z', LA.piedra); P('M0 0H2.9C2 .8 1 1.1 0 1.1Z', LA.rojo); linea(g, [[0, 5.3], [2.8, 5], [5.4, 3.9], [7.6, 3.4]], 0.62, LA.morado); linea(g, [[7.6, 3.4], [8.2, 2.2], [9.4, 1.8]], 0.62, LA.morado); bola(g, 9.4, 1.8, 0.62, LA.morado); linea(g, [[7.6, 3.4], [7.8, 5], [6.4, 5.9], [4.6, 6.2]], 0.62, LA.morado); hoja(g, [[6.9, 5.4], [5.6, 6], [5.6, 7.2]], 1.3, LA.morado); linea(g, [[4.6, 6.2], [3, 7.4], [0, 7.6]], 0.62, LA.morado); hoja(g, [[1.8, 7.5], [0.8, 7.8], [0.9, 8.9]], 1.1, LA.morado); });
}
const juntas = (g, W, H, paso, col = 'rgba(60,48,34,.34)') => { g.strokeStyle = col; g.lineWidth = 0.22; g.beginPath(); for (let x = 0; x <= W; x += paso) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += paso) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke(); };
// Cada losa, un poco distinta: ninguna sale igual del molde
const matiz = (g, W, H, paso, seed, k = 0.08) => { const r = rng(seed); for (let y = 0; y < H; y += paso) for (let x = 0; x < W; x += paso) { g.fillStyle = r() < 0.5 ? `rgba(30,18,6,${r() * k})` : `rgba(255,244,222,${r() * k})`; g.fillRect(x, y, paso, paso); } };

// ---------------- Pintura sobre laca negra ----------------
export const LACA = '#2A2523'; // el de la madera «negra»: así el dibujo no se nota pegado
const B = { bronce: '#A9743C', oro: '#D6A85A', rojo: '#C6402C', naranja: '#E8862F', amar: '#F0C15A', verde: '#5D8052', verdeO: '#35533A' };
function tulipan(g, x, y, r, a) { en(g, x, y, a, r, r, () => { for (const q of [-1, 1]) { hoja(g, [[0, 0.7], [q * 0.5, 1.5], [q * 0.35, 2.5]], 0.5, B.verde); hoja(g, [[0, 0.9], [q * 0.9, 1.4], [q * 1.2, 2.2]], 0.42, B.verdeO); } mancha(g, [[0, 0.95], [0.75, 0.6], [0.95, -0.2], [0.55, -0.7], [0, -0.4], [-0.55, -0.7], [-0.95, -0.2], [-0.75, 0.6]], B.rojo); hoja(g, [[0.15, 0.8], [1.1, 0.2], [1, -1.15]], 0.75, B.naranja); hoja(g, [[-0.15, 0.8], [-1.1, 0.2], [-1, -1.15]], 0.75, B.naranja); hoja(g, [[0, 0.7], [0.1, 0], [0, -1.1]], 0.62, B.amar); hoja(g, [[0.35, 0.6], [1, 0.1], [0.95, -0.9]], 0.2, B.amar); }); }
function amapola(g, x, y, r) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 0.5; bola(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.58, i & 1 ? B.naranja : '#F2A65A', r * 0.46, a); } bola(g, x, y, r * 0.36, B.rojo); bola(g, x, y, r * 0.14, '#5A1C14'); }
const bronces = (g, P) => { for (const [x, y, r, a, v, s] of P) { voluta(g, x, y, r, a, v, r * 0.26, B.bronce, s); voluta(g, x, y, r, a, v, r * 0.07, B.oro, s); } };
function flamenca(g) { // de unos 9 cm de alto, con el centro en el 0
  const R = '#D4402C', r = '#A82A20', c = '#F2A98E'; mancha(g, [[-0.5, -0.6], [0.7, -0.6], [1.1, 0.8], [3.2, 2.4], [3.9, 3.9], [1.6, 4.2], [-1.4, 4.2], [-3.2, 4], [-2.4, 1.9], [-0.9, 0.7]], R);
  for (const [y, w, x] of [[1.3, 1.8, 0.1], [2.4, 2.7, 0.2], [3.5, 3.3, 0.3]]) { const P = []; for (let i = 0; i <= 10; i++) P.push([x - w + (i / 10) * 2 * w, y + (i & 1 ? 0.34 : -0.06) + Math.abs(i - 5) * 0.03]); linea(g, P, 0.42, r); linea(g, P.map(([a, b]) => [a, b + 0.25]), 0.16, '#F6B8A0'); }
  mancha(g, [[-0.65, -2.3], [0.75, -2.4], [0.8, -1.4], [0.55, -0.4], [-0.45, -0.4], [-0.75, -1.4]], '#33424A'); for (const [P, w] of [[[[0.7, -2.1], [2, -2.2], [2.9, -3.2], [2.6, -4.2]], 0.42], [[[-0.6, -2.1], [-1.9, -1.5], [-2.1, -0.5], [-1, -0.2]], 0.42]]) linea(g, P, w, c);
  for (const s of [-1, 1]) for (const q of [0, 0.4]) hoja(g, [[s * 0.6, -2.2 + q], [s * 1.3, -1.9 + q], [s * 1.7, -1.3 + q]], 0.6, q ? r : R); mancha(g, [[-0.35, -4.2], [0.35, -4.2], [0.5, -3.4], [0.1, -2.7], [-0.4, -2.8], [-0.55, -3.5]], c); mancha(g, [[-0.62, -3.6], [-0.5, -4.4], [0.1, -4.75], [0.6, -4.3], [0.45, -3.9], [-0.2, -4.1], [-0.35, -3.2], [-0.7, -3.1]], '#241816'); bola(g, -0.75, -3.3, 0.36, '#241816'); bola(g, -0.35, -4.7, 0.34, B.rojo); linea(g, [[-0.2, -4.7], [0.1, -5.4]], 0.16, B.oro); bola(g, 2.6, -4.35, 0.24, '#241816');
}
function torero(g) {
  const O = '#D9A23E', n = '#2A2220', c = '#EDB392'; mancha(g, [[-0.9, 0], [0.7, 0], [0.6, 1.6], [1.5, 4], [0.9, 4.2], [-0.1, 1.8], [-0.7, 4.2], [-1.4, 4.1], [-0.9, 1.7]], n); linea(g, [[0.75, 0.3], [0.85, 1.7], [1.4, 3.2]], 0.16, O); for (const x of [-1.15, 1.25]) { bola(g, x + 0.1, 4.35, 0.55, '#171311', 0.22); }
  mancha(g, [[-1.05, -2.7], [0.95, -2.7], [0.85, -1], [0.75, 0.2], [-0.95, 0.2], [-1, -1]], '#F0E2C4'); mancha(g, [[-1.15, -2.75], [-0.4, -2.7], [-0.5, -0.9], [-1.05, -0.5]], n); mancha(g, [[1.05, -2.75], [0.35, -2.7], [0.45, -0.9], [0.95, -0.5]], n); linea(g, [[-0.95, -0.05], [0.8, -0.05]], 0.5, B.rojo); linea(g, [[-0.55, -2.5], [-0.65, -1]], 0.14, O); linea(g, [[0.5, -2.5], [0.55, -1]], 0.14, O);
  linea(g, [[-1, -2.4], [-2, -1.4], [-1, -0.4]], 0.5, n); linea(g, [[1, -2.4], [1.9, -1.5], [1.6, -0.6]], 0.5, n); mancha(g, [[1, -0.9], [2.6, -0.8], [3.1, 1], [3, 2.9], [2.1, 3.4], [1.4, 2.2], [0.8, 0.6]], '#CC2F2A'); for (const q of [1.5, 2.2, 2.7]) linea(g, [[q, -0.5], [q + 0.2, 1.2], [q, 2.7]], 0.14, '#8E1A1C');
  mancha(g, [[-0.45, -4.1], [0.4, -4.1], [0.45, -3.3], [0, -2.7], [-0.4, -3.2]], c); mancha(g, [[-0.6, -3.9], [-0.55, -4.45], [0, -4.6], [0.55, -4.45], [0.6, -3.95], [0, -4.1]], n); for (const s of [-1, 1]) bola(g, s * 0.62, -4.3, 0.3, n, 0.24); bola(g, 0, -2.72, 0.3, B.rojo, 0.2);
}

// ---------------- Telas ----------------
const TOILE = { granate: '#8E2F3B', marino: '#3C5878', oliva: '#66784A' };
// Ramito suelto del estampado, de unos 9 cm
function ramito(g, r, col) {
  const s = r() < 0.5 ? 1 : -1, P = [[0, 4], [s * 0.6, 1.6], [-s * 0.5, -1], [s * 0.8, -3.6]]; linea(g, P, 0.16, col);
  for (let i = 0; i < 9; i++) { const t = i / 8, y = 3.6 - t * 7, x = Math.sin(t * 5) * 0.5 * s, q = i & 1 ? 1 : -1, l = 1 + r() * 0.8; hoja(g, [[x, y], [x + q * l * 0.7, y - 0.35], [x + q * l * 1.25, y - 0.9 + r() * 0.5]], 0.42, col); }
  for (const [x, y, R] of [[s * 0.8, -3.8, 1.35], [-s * 2, 0.2, 1.1], [s * 2.1, 1.3, 0.9]]) { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r(); hoja(g, [[x, y], [x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6], [x + Math.cos(a) * R, y + Math.sin(a) * R]], R * 0.62, i & 1 ? col : tono(col, 1.35)); } bola(g, x, y, R * 0.2, '#F4EBD9'); }
}
const trama = (g, W, H, a = 0.05) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(60,40,20,${a})`; for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1); for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H); g.restore(); };
const retal = (g, x, y, w, h, c, r) => { g.fillStyle = c; g.fillRect(x, y, w, h); for (let i = 0; i < (w * h) / 1.6; i++) bola(g, x + r() * w, y + r() * h, 0.16 + r() * 0.2, r() < 0.5 ? tono(c, 0.72) : tono(c, 1.2)); };

export const DIBUJOS = {
  // De arriba abajo: el azulejo de esquina (14), el listel (1,4), el friso (13), la cenefa (14), dos cuadros (84), otra cenefa (14) y el pie (13,6)
  arista(px) {
    const e = px / 84, [c, g] = lienzo(px, 154 * e), sitio = (y, h, f) => { g.save(); g.beginPath(); g.rect(0, y, 84, h); g.clip(); g.translate(0, y); f(); g.restore(); }; g.scale(e, e); g.lineJoin = 'round';
    for (let i = 0; i < 6; i++) en(g, i * 14, 0, 0, 1, 1, () => { g.save(); g.beginPath(); g.rect(0, 0, 14, 14); g.clip(); esquina(g); g.restore(); });
    sitio(14, 1.4, () => { g.fillStyle = A.verdeO; g.fillRect(0, 0, 84, 2); }); sitio(15.4, 13, () => friso(g, 84)); sitio(28.4, 14, () => cenefa(g, 84)); sitio(42.4, 84, () => lazo(g, 84, 84)); sitio(126.4, 14, () => cenefa(g, 84)); sitio(140.4, 13.6, () => { pie(g, 84); g.fillStyle = '#1B1A1C'; g.fillRect(0, 10.4, 84, 4); });
    const r = rng(8); for (let y = 0; y < 154; y += 14) for (let x = 0; x < 84; x += 14) { g.fillStyle = r() < 0.5 ? `rgba(20,14,0,${r() * 0.07})` : `rgba(255,246,220,${r() * 0.07})`; g.fillRect(x, y + (y ? 0.4 : 0), 14, 14); }
    grano(g, c.width, c.height, 0.09, 12, 60); return c;
  },
  // Suelos: 40 × 40 cm, dos losas por lado
  rosetas(px) { const e = px / 40, [c, g] = lienzo(px, px); g.scale(e, e); g.fillStyle = RO.f; g.fillRect(0, 0, 40, 40); for (const x of [10, 30]) for (const y of [10, 30]) en(g, x, y, 0, 1, 1, () => losaRoseta(g)); matiz(g, 40, 40, 20, 5); juntas(g, 40, 40, 20); grano(g, px, px, 0.12, 3, 30); return c; },
  // Los lazos llevan debajo, en los últimos 20 cm, la losa de la cenefa que bordea la habitación
  lazos(px) { const e = px / 40, [c, g] = lienzo(px, px * 1.5); g.scale(e, e); for (const x of [10, 30]) for (const s of [1, -1]) en(g, x, 20, 0, 1, s, () => losaLazo(g)); for (const x of [10, 30]) en(g, x, 50, 0, 1, 1, () => losaBorde(g)); matiz(g, 40, 60, 20, 9, 0.06); juntas(g, 40, 60, 20); grano(g, px, px * 1.5, 0.12, 4, 30); return c; },
  // Carey: ámbar con manchas oscuras, 8 × 8 cm
  carey(px) { const e = px / 8, [c, g] = lienzo(px, px), r = rng(77); g.scale(e, e); g.fillStyle = '#A8652A'; g.fillRect(0, 0, 8, 8); for (let i = 0; i < 90; i++) { const x = r() * 8, y = r() * 8, R = 0.25 + r() * 0.75, a = r() * TAU, col = i % 4 ? (i % 3 ? '#23140D' : '#4A2714') : '#C98A3E'; g.globalAlpha = 0.75; for (const dx of [-8, 0, 8]) for (const dy of [-8, 0, 8]) bola(g, x + dx, y + dy, R, col, R * (0.4 + (i % 5) * 0.1), a); } g.globalAlpha = 1; return c; },
  // Copete de la silla, de 52 × 26 cm: medallón con una figura, tulipanes y volutas de bronce. v: flamenca o torero
  copete(px, v) {
    const e = px / 52, [c, g] = lienzo(px, px / 2); g.fillStyle = LACA; g.fillRect(0, 0, px, px / 2); g.scale(e, e); g.lineCap = 'round'; const X = 26, Y = 9.6;
    espejo(g, X, 0, () => { bronces(g, [[7.4, 5.6, 1.9, 2.4, 1.1, 1], [8.3, 10.2, 1.8, 3, 1.1, 1], [6.8, 14, 1.7, 3.6, 1.1, 1], [4.6, 3, 1.5, 1.9, 1, 1], [16.4, 17.6, 2.4, 0.4, 1.3, -1], [20.6, 21.4, 2, 2.9, 1.2, 1], [12.6, 20.6, 1.8, 0.2, 1.2, 1]]); for (const P of [[[9, 17], [13, 19.4], [17.6, 20.4], [22.4, 22.6]], [[13.4, 14.4], [16.8, 15.8], [20, 18.6], [24.2, 19.8]]]) { linea(g, P, 0.42, B.bronce); linea(g, P, 0.12, B.oro); } for (const [x, y, a] of [[9.6, 7.4, 0.6], [15.6, 14.4, 0.9], [19, 17.4, 1], [23, 22, 1.2], [14.4, 21.8, 1.6]]) en(g, x, y, a, 1, 1, () => { for (const q of [-0.6, 0, 0.6]) hoja(g, [[0, 0], [q * 0.9, -1], [q * 1.8, -1.9]], 0.9, B.bronce); }); tulipan(g, 11.4, 12.8, 1.95, -0.5); amapola(g, 17.9, 19.6, 1.75); });
    const M = [[0, -7.6], [2.6, -7], [4, -5.6], [5.6, -4.4], [6.2, -2], [6, 0], [6.2, 2], [5.6, 4.4], [4, 5.6], [2.6, 7], [0, 7.6]], F = [...M, ...M.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    en(g, X, Y, 0, 1, 1, () => { for (const [k, col] of [[1.13, '#1B1614'], [1.1, B.oro], [1.03, '#2A1A14'], [1, B.amar]]) { g.save(); g.scale(k, k); mancha(g, F, col); g.restore(); } g.save(); g.beginPath(); curva(g, F, true); g.clip(); const d = g.createLinearGradient(0, -7, 0, 7); d.addColorStop(0, '#8FA6A0'); d.addColorStop(0.3, '#E9C878'); d.addColorStop(0.72, '#E8B75A'); d.addColorStop(0.74, '#8D8A3E'); d.addColorStop(1, '#C99A3C'); g.fillStyle = d; g.fillRect(-8, -8, 16, 16); bola(g, 0.4, 5.3, 4, 'rgba(70,45,15,.35)', 0.7); g.translate(0, 0.5); g.scale(1.12, 1.12); (v === 'torero' ? torero : flamenca)(g); g.restore(); });
    bola(g, X, 20.2, 0.95, B.rojo); bola(g, X, 20.2, 0.4, B.naranja); for (const s of [-1, 1]) { hoja(g, [[X + s * 0.8, 19.6], [X + s * 2.6, 18.4], [X + s * 4.4, 19.2]], 1.5, B.bronce); hoja(g, [[X + s * 0.9, 20.8], [X + s * 2.4, 21.4], [X + s * 3.6, 20.8]], 0.9, B.bronce); } return c;
  },
  // Travesaño: ramo de bronce con tres guindas, de 40 × 7 cm
  travesano(px) { const e = px / 40, [c, g] = lienzo(px, (px * 7) / 40); g.fillStyle = LACA; g.fillRect(0, 0, c.width, c.height); g.scale(e, e); g.lineCap = 'round'; espejo(g, 20, 3.6, () => { bronces(g, [[3.4, 0.2, 1.7, 2.8, 1.2, 1], [6.6, 0.6, 1.3, 3.2, 1.2, -1]]); hoja(g, [[1, 1.6], [4.6, 2.6], [8, 1.2]], 1.3, B.bronce); hoja(g, [[7.4, 0.9], [9.4, 0.4], [11.6, 1]], 0.8, B.bronce); hoja(g, [[0.6, 0.4], [2.4, -1.7], [4.4, -1.4]], 1.1, B.bronce); }); for (const [x, y] of [[20, 2.1], [18.4, 2.9], [21.6, 2.9]]) { linea(g, [[x, y], [20, 5]], 0.2, B.bronce); bola(g, x, y, 0.72, B.rojo); bola(g, x - 0.2, y - 0.2, 0.26, '#F09A70'); } hoja(g, [[20, 3.4], [20, 4.6], [20, 5.8]], 1.6, B.bronce); return c; },
  // Colcha estampada de ramitos, de 60 × 60 cm. v: color
  toile(px, v) {
    const e = px / 60, [c, g] = lienzo(px, px), r = rng(21), col = TOILE[v] || TOILE.granate; g.fillStyle = '#F3EADA'; g.fillRect(0, 0, px, px); g.scale(e, e); g.lineCap = 'round';
    for (let i = 0; i < 56; i++) { const f = Math.floor(i / 7), x = ((i % 7) + (f & 1 ? 0.5 : 0) + r() * 0.3) * 8.57, y = (f + r() * 0.3) * 7.5, a = r() * TAU, k = 0.95 + r() * 0.4, sem = i * 13 + 7; for (const dx of [-60, 0, 60]) for (const dy of [-60, 0, 60]) if (x + dx > -9 && x + dx < 69 && y + dy > -9 && y + dy < 69) en(g, x + dx, y + dy, a, k, k, () => ramito(g, rng(sem), i % 4 ? col : tono(col, 1.25))); }
    trama(g, px, px, 0.035); return c;
  },
  // Almohadón de retales: rombos y un óvalo con una rama bordada, de 60 × 44 cm
  retales(px) { const e = px / 60, [c, g] = lienzo(px, px * 0.7334), r = rng(31), K = ['#B98C52', '#E9DDBE', '#8C7646', '#D8B77A', '#F1E8D2', '#A9713F']; g.scale(e, e); retal(g, 0, 0, 60, 44, '#C79D62', r); for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) if ((i + j) & 1) { g.save(); g.translate(i * 6.6, j * 6.2); g.rotate(Math.PI / 4); retal(g, -3.2, -3.2, 6.4, 6.4, K[(i * 3 + j) % 6], r); g.restore(); } bola(g, 30, 22, 25, '#F3EBD8', 18); g.save(); g.translate(30, 22); g.rotate(Math.PI / 4); for (const [x, y, k] of [[-6.2, -6.2, 0], [0.1, -6.2, 2], [-6.2, 0.1, 3], [0.1, 0.1, 5]]) retal(g, x, y, 6.1, 6.1, K[k], r); g.restore(); const R = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU; R.push([30 + Math.cos(a) * (19 + Math.sin(a * 9) * 1.3), 22 + Math.sin(a) * (13.2 + Math.sin(a * 9) * 1)]); } recta(g, R, 0.3, '#7A6A4A'); for (let i = 0; i < 60; i += 2) { const [x, y] = R[i], a = (i / 60) * TAU + (i & 2 ? 0.7 : 2.6); hoja(g, [[x, y], [x + Math.cos(a) * 1, y + Math.sin(a) * 1], [x + Math.cos(a) * 2, y + Math.sin(a) * 2]], 0.8, i % 6 ? '#7F8A5A' : '#A5644A'); } g.strokeStyle = 'rgba(110,85,50,.35)'; g.lineWidth = 0.25; g.setLineDash([0.7, 0.6]); for (const k of [0.97, 0.52]) { g.beginPath(); g.ellipse(30, 22, 25 * k, 18 * k, 0, 0, TAU); g.stroke(); } g.setLineDash([]); trama(g, c.width, c.height, 0.04); return c; },
  // Cojín con una gran flor teja, de 44 × 44 cm
  florteja(px) { const e = px / 44, [c, g] = lienzo(px, px), r = rng(41); g.fillStyle = '#E9DAC2'; g.fillRect(0, 0, px, px); g.scale(e, e); for (const [a, l] of [[0.4, 17], [2.4, 16], [3.6, 18], [5.2, 15], [1.4, 15], [4.6, 17]]) { const X = 22 + Math.cos(a) * l, Y = 22 + Math.sin(a) * l; linea(g, [[22, 22], [22 + Math.cos(a + 0.3) * l * 0.55, 22 + Math.sin(a + 0.3) * l * 0.55], [X, Y]], 0.5, '#7C6A48'); for (const q of [-0.6, 0.1, 0.8]) { const b = a + q; hoja(g, [[X - Math.cos(b) * 3, Y - Math.sin(b) * 3], [X + Math.cos(b + 0.2) * 1.5, Y + Math.sin(b + 0.2) * 1.5], [X + Math.cos(b) * 5.5, Y + Math.sin(b) * 5.5]], 3.4, r() < 0.5 ? '#8B7752' : '#A08A66'); } } for (const [R, n, col] of [[11.5, 7, '#9E4526'], [9.4, 6, '#B95A32'], [6.6, 5, '#CB7747'], [3.8, 5, '#A44A28']]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R; en(g, 22, 22, a, 1, 1, () => { mancha(g, [[0, 0], [R * 0.35, -R * 0.36], [R * 0.86, -R * 0.36], [R, 0], [R * 0.86, R * 0.36], [R * 0.35, R * 0.36]], tono(col, 0.88 + r() * 0.24)); for (const q of [-0.2, 0, 0.2]) linea(g, [[R * 0.25, q * R * 0.4], [R * 0.85, q * R]], 0.16, tono(col, 0.7)); }); } bola(g, 22, 22, 1.7, '#6A3A1C'); for (let i = 0; i < 12; i++) bola(g, 22 + Math.cos((i / 12) * TAU) * 2.1, 22 + Math.sin((i / 12) * TAU) * 2.1, 0.4, '#E3B55E'); trama(g, px, px, 0.07); return c; },
  // Cojín de raso teja con bordado: cortinaje de oro y guirnalda de flores azules, de 52 × 40 cm
  raso(px) {
    const e = px / 52, [c, g] = lienzo(px, (px * 40) / 52), d = g.createLinearGradient(0, 0, c.width, c.height); d.addColorStop(0, '#B8694A'); d.addColorStop(0.45, '#A9583D'); d.addColorStop(1, '#93472F'); g.fillStyle = d; g.fillRect(0, 0, c.width, c.height); g.scale(e, e); const o = '#E0A85A';
    for (let i = 0; i < 9; i++) { g.globalAlpha = 0.09; hoja(g, [[4 + i * 5, 2 + (i % 3) * 3], [10 + i * 4.4, 16], [6 + i * 5, 36]], 3, i & 1 ? '#FFD9B8' : '#5A2010'); } g.globalAlpha = 1;
    espejo(g, 26, 0, () => { linea(g, [[0, 7], [5, 9.4], [12, 14.4], [22, 16.4]], 0.65, o); linea(g, [[0, 8.4], [5, 10.8], [12, 15.6], [22, 17.6]], 0.2, '#F0CF92'); linea(g, [[22, 17.6], [18, 17.8], [18, 31]], 0.6, o); linea(g, [[22, 17.6], [22, 33]], 0.6, o); for (const x of [18.8, 19.9, 21]) linea(g, [[x, 12.8], [x, 17]], 0.25, o); poli(g, [[18.6, 24], [21.4, 31.6], [17.4, 31.6]], '#C98A48'); poli(g, [[18.9, 26.4], [20.5, 30.8], [18.2, 30.8]], '#9E5038'); linea(g, [[0, 21.6], [10, 21.2], [18, 21.8]], 0.55, o); linea(g, [[0, 33.4], [8, 34.4], [17.4, 32.8]], 0.55, o);
      for (const [x, y, s] of [[14.2, 17.4, 1.5], [11.6, 14.8, 1.25], [9, 12.9, 1.05], [16.4, 19.4, 1.2]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x; bola(g, x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.55, i & 1 ? '#7C87A8' : '#9AA3BE', s * 0.42, a); } bola(g, x, y, s * 0.26, '#E9D9A8'); hoja(g, [[x, y], [x + 1.6, y + 1.4], [x + 3, y + 1.4]], 0.7, '#7F8A5C'); }
      for (let i = 0; i < 5; i++) { const x = 3 + i * 2.6, y = 29.4 - Math.sin(i * 0.9) * 1.6; hoja(g, [[x, y], [x + 1.2, y - 1.3], [x + 1.6, y - 2.9]], 0.75, '#A79A58'); hoja(g, [[x, y], [x + 1.6, y + 0.3], [x + 2.9, y - 0.2]], 0.7, '#8C8A54'); } linea(g, [[2, 30], [8, 27.8], [15.6, 28.6]], 0.3, '#8C8A54'); }); for (const s of [-1, 1]) hoja(g, [[26, 6.4], [26 + s * 1.4, 4.6], [26 + s * 0.6, 2.6]], 1, '#C99A58'); hoja(g, [[26, 6.4], [26, 4.4], [26, 2]], 0.9, o); return c;
  },
  // Paisaje azul de porcelana que da la vuelta al jarrón (60 × 36 cm desarrollado): palmera, palacio, lago y barcas
  porcelana(px) {
    const e = px / 60, [c, g] = lienzo(px, px * 0.6), N = '#26304A', n = '#5D6A86', m = '#A3ADBF', r = rng(51); g.fillStyle = '#F7F5EF'; g.fillRect(0, 0, c.width, c.height); g.scale(e, e); g.lineCap = 'round';
    for (const X of [0, 30]) en(g, X, 0, 0, 1, 1, () => {
      hoja(g, [[17, 13], [22, 11], [27, 12.6]], 1.4, '#D9DEE6'); hoja(g, [[3, 9], [7, 7.4], [12, 8.6]], 1.2, '#D9DEE6'); mancha(g, [[0, 20.4], [4, 18.4], [8, 19.6], [11, 17.6], [14, 19.8], [30, 19.6], [30, 21], [0, 21]], m); // lejos
      for (let i = 0; i < 46; i++) { const x = r() * 30, y = 21 + r() * 7; linea(g, [[x, y], [Math.min(30, x + 1 + r() * 3), y]], 0.12, i % 3 ? n : m); } // agua
      const torre = (x, y, w, h, t) => { g.fillStyle = n; g.fillRect(x, y - h, w, h); g.fillStyle = m; g.fillRect(x, y - h, w * 0.35, h); g.fillStyle = N; for (let q = y - h + 0.7; q < y - 0.7; q += 1.5) for (let u = x + 0.35; u < x + w - 0.3; u += 0.85) g.fillRect(u, q, 0.35, 0.8); if (t) { poli(g, [[x - 0.6, y - h], [x + w / 2, y - h - 1.4], [x + w + 0.6, y - h]], N); poli(g, [[x + w * 0.15, y - h - 0.9], [x + w / 2, y - h - 3], [x + w * 0.85, y - h - 0.9]], N); linea(g, [[x + w / 2, y - h - 2.6], [x + w / 2, y - h - 4.2]], 0.18, N); } else g.fillRect(x - 0.2, y - h - 0.3, w + 0.4, 0.35); };
      torre(15, 22, 3, 6, 0); torre(17.6, 22, 3.4, 10.4, 1); torre(21, 22, 4.6, 6.8, 1); torre(25.4, 22, 2.4, 9, 1); for (let i = 0; i < 4; i++) { g.fillStyle = '#F7F5EF'; g.beginPath(); g.arc(15.6 + i * 2.6, 21.2, 0.55, Math.PI, 0); g.fill(); g.fillRect(15.05 + i * 2.6, 21.2, 1.1, 0.9); }
      mancha(g, [[-1, 24], [3, 22.4], [8, 23.4], [11, 25.4], [8, 27], [2, 28.4], [-1, 28]], n); mancha(g, [[13, 23], [20, 21.8], [30, 22.4], [31, 24], [22, 24.2]], n); linea(g, [[5.4, 24], [5, 18], [6, 12.4], [7.8, 7.6]], 0.5, N); linea(g, [[4.4, 24], [3.6, 18], [3.2, 13.4]], 0.4, N); // palmeras
      for (const [x, y, R] of [[7.8, 7.4, 4], [3.2, 13, 2.8]]) for (let i = 0; i < 9; i++) { const a = -0.2 - (i / 8) * 2.75; hoja(g, [[x, y], [x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.5 - 0.3], [x + Math.cos(a) * R, y + Math.sin(a) * R * 0.25 + 0.7]], 0.75, i & 1 ? N : n); }
      for (let i = 0; i < 70; i++) { const x = r() * 12 - 1, y = 24 + r() * 7; hoja(g, [[x, y], [x + r() - 0.5, y - 0.8], [x + (r() - 0.5) * 1.6, y - 1.5]], 0.5, r() < 0.5 ? N : n); } for (let i = 0; i < 26; i++) bola(g, 27 + r() * 4, 13 + r() * 8, 0.4 + r() * 0.5, r() < 0.5 ? N : n, 0.35); mancha(g, [[12, 27.4], [15.4, 27.4], [14.8, 28.4], [12.8, 28.4]], N); poli(g, [[13.6, 27.2], [13.6, 23.8], [15.4, 27]], n); mancha(g, [[20, 26], [22.4, 26], [22, 26.7], [20.5, 26.7]], N);
      hoja(g, [[-1, 30.6], [10, 29.4], [22, 31]], 2, N); hoja(g, [[12, 31.2], [22, 29.8], [31, 30.8]], 1.8, n);
    }); g.fillStyle = N; g.fillRect(0, 33.4, 60, 1.4); for (let x = 0; x < 60; x += 1.5) bola(g, x + 0.75, 34.1, 0.42, '#F7F5EF'); g.fillRect(0, 1.2, 60, 0.5); g.fillStyle = n; for (let x = 0; x < 60; x += 2) hoja(g, [[x, 2.6], [x + 1, 3.8], [x + 2, 2.6]], 0.8, n); return c;
  },
  // Calcas de la máquina de coser, sobre laca negra: 34 × 38,3 cm. Arriba, la máquina vista de frente (brazo, cabeza y columna) y, en el hueco, el medallón; abajo, la base
  filigrana(px) {
    const e = px / 34, [c, g] = lienzo(px, (px * 38.3) / 34), o = '#CF9F45', l = '#F3D891', d = '#7C5319', ro = '#C5402B', ro2 = '#8E2A1E', ve = '#6E9A3A', ve2 = '#3F6426', r = rng(71); g.fillStyle = '#1B1817'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
    // Trazo de oro con su sombra y su brillo; hoja dorada; roleo con hojitas por fuera
    const ta = (P, w) => { linea(g, P, w * 1.35, d); linea(g, P, w, o); linea(g, P.map(([x, y]) => [x - w * 0.16, y - w * 0.16]), w * 0.32, l); }, ho = (P, w, k = o, q = l) => { hoja(g, P, w * 1.25, k === o ? d : k === ve ? ve2 : ro2); hoja(g, P, w, k); hoja(g, P.map(([x, y]) => [x - w * 0.08, y - w * 0.1]), w * 0.34, q); };
    const ro1 = (x, y, R, a, v, w, q = 1) => { voluta(g, x, y, R, a, v, w * 1.35, d, q); voluta(g, x, y, R, a, v, w, o, q); voluta(g, x - w * 0.12, y - w * 0.12, R, a, v, w * 0.3, l, q); };
    const tulipan = (x, y, k, a = 0) => en(g, x, y, a, k, k, () => { for (const q of [-1, 1]) { ho([[0, 1], [q * 0.9, 0.2], [q * 0.75, -0.9]], 0.6, ve, '#A9C46A'); } ho([[0, 1], [0, 0], [0, -1.1]], 0.7, '#E9D7A0', '#FFF6DA'); });
    const flor = (x, y, R) => { bola(g, x, y, R, d); bola(g, x, y, R * 0.92, o); bola(g, x, y, R * 0.8, ro2); bola(g, x, y, R * 0.76, ro); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; hoja(g, [[x, y], [x + Math.cos(a) * R * 0.36, y + Math.sin(a) * R * 0.36], [x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7]], R * 0.36, l); } bola(g, x, y, R * 0.17, ve); };
    // --- De frente, con 30 unidades por centímetro y el origen de la vista en (365, 540)
    g.save(); g.scale(e / 30, e / 30); g.translate(-365, -540);
    // Cabeza: almendra roja con tulipán, y roleos que bajan
    for (let i = 0; i < 4; i++) bola(g, 383, 598 + i * 8, 1.5 + i * 0.35, o); ro1(386, 634, 6, -1.5, 0.8, 2.6); mancha(g, [[374, 664], [380, 648], [394, 645], [412, 656], [426, 680], [431, 712], [424, 724], [408, 716], [390, 702], [377, 684]], d); mancha(g, [[377, 665], [383, 651], [394, 648.5], [410, 659], [423, 682], [427, 710], [422, 719], [408, 712], [392, 699], [380, 683]], o); mancha(g, [[383, 667], [388, 657], [397, 656], [408, 667], [414, 684], [410, 697], [398, 694], [387, 681]], ro2); mancha(g, [[384.5, 667], [389, 659], [397, 658], [406, 668], [411, 683], [408, 693], [399, 691], [389, 680]], ro); tulipan(401, 681, 9.5, -0.35);
    ta([[382, 655], [396, 651], [413, 664], [423, 690], [425, 712]], 2.2); ro1(431, 733, 8, -2.4, 1.1, 3); ta([[428, 720], [416, 724], [404, 738], [400, 756], [404, 772]], 3.4); ro1(394, 737, 9, 0.6, 1.15, 3, -1); ro1(403, 779, 11, -0.4, 1.3, 3.2); ho([[402, 752], [394, 764], [392, 778]], 6, ve, '#A9C46A'); ho([[408, 742], [418, 746], [424, 756]], 4.5); ta([[394, 786], [402, 796], [402, 806]], 2.4); ro1(400, 808, 6, -0.6, 1, 2.4); for (const [x, y] of [[388, 748], [386, 768], [414, 766]]) bola(g, x, y, 1.5, l);
    // Rótulo
    g.save(); g.translate(764, 723); g.font = 'bold 46px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; { const T = [...'LA SIERRA'].map((ch) => [ch, g.measureText(ch).width + (ch === ' ' ? 2 : 6)]), W = T.reduce((q, x) => q + x[1], 0), k = Math.min(1, 262 / W); g.scale(k, 1); let x = -W / 2; for (const [ch, w] of T) { const X = x + w / 2; x += w; g.strokeStyle = d; g.lineWidth = 3; g.strokeText(ch, X + 0.8, 0.9); g.fillStyle = o; g.fillText(ch, X, 0); g.fillStyle = l; g.globalAlpha = 0.55; g.fillText(ch, X - 0.7, -0.8); g.globalAlpha = 1; } } g.restore();
    // Greca fina por el borde de arriba
    for (let i = 0; i < 40; i++) { const x = 625 + i * 9, y = 668 - Math.max(0, i - 14) * 0.98 + (i < 8 ? (8 - i) * -0.3 : 0); g.globalAlpha = 0.85; ta([[x, y], [x + 3, y - 4], [x + 7, y - 4.5]], 0.9); bola(g, x + 4.5, y + 1.5, 0.9, o); } g.globalAlpha = 1;
    // Codo: aro de oro con centro rojo, cabeza de hojas hacia la izquierda y roleo verde debajo
    mancha(g, [[1040, 700], [1062, 676], [1100, 664], [1140, 672], [1170, 698], [1180, 736], [1166, 776], [1136, 800], [1100, 802], [1066, 784], [1046, 752], [1034, 724]], d); mancha(g, [[1043, 702], [1064, 679], [1100, 667.5], [1138, 675], [1167, 700], [1176, 736], [1163, 774], [1134, 797], [1101, 798.5], [1069, 781], [1049, 750], [1038, 724]], o);
    bola(g, 1111, 737, 53, d); bola(g, 1111, 737, 50, ro2); bola(g, 1109, 735, 48, ro); g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); g.arc(1108, 734, 58, 2.6, 5.7); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.arc(1112, 738, 58, 0.2, 2.2); g.stroke();
    ho([[1075, 681], [1106, 671], [1146, 686]], 10, '#1B1817', d); for (const [x, y] of [[1066, 694], [1112, 686], [1152, 700], [1164, 730], [1156, 764]]) bola(g, x, y, 3, ve);
    ta([[1072, 772], [1092, 752], [1120, 746], [1150, 758]], 3.4); tulipan(1090, 752, 13, -0.9); tulipan(1122, 768, 11, 0.5); ho([[1128, 722], [1112, 712], [1090, 712]], 9, ve, '#A9C46A'); ho([[1120, 730], [1136, 716], [1150, 720]], 7, ve, '#A9C46A');
    { const H = [[1062, 676], [1048, 668], [1034, 676], [1020, 690], [1004, 692], [990, 698], [975, 702], [984, 708], [998, 707], [1010, 712], [1019, 722], [1008, 734], [1020, 738], [1030, 746], [1022, 758], [1036, 762], [1046, 772], [1062, 780], [1060, 750], [1052, 722]]; mancha(g, H, d); en(g, 0, 0, 0, 1, 1, () => mancha(g, H.map(([x, y]) => [1032 + (x - 1032) * 0.94, 722 + (y - 722) * 0.94]), o)); mancha(g, [[1056, 688], [1040, 684], [1024, 696], [1012, 700], [1028, 706], [1046, 702]], ve2); mancha(g, [[1054, 689], [1040, 687], [1026, 697], [1018, 700], [1030, 704], [1046, 700]], ve); for (const P of [[[1052, 712], [1032, 712], [1012, 704]], [[1052, 726], [1036, 726], [1022, 724]], [[1054, 742], [1040, 740], [1030, 737]], [[1058, 760], [1048, 758], [1036, 754]]]) { linea(g, P, 1.8, d); linea(g, P.map(([x, y]) => [x, y - 2]), 1.3, l); } }
    for (const [P, w, k] of [[[[1010, 716], [1000, 716], [992, 722]], 5, o], [[[1062, 776], [1046, 784], [1040, 796]], 8, o], [[[1070, 784], [1058, 796], [1054, 812]], 7, o], [[[1080, 792], [1072, 804], [1074, 820]], 6, o], [[[1062, 676], [1054, 666], [1062, 660]], 5, o]]) ho(P, w, k); ro1(990, 724, 7, -1.4, 1.1, 2.6, -1); ro1(1018, 768, 6, -1, 1, 2.2, -1); ro1(1040, 799, 5, -1, 1, 2, -1); ro1(1070, 672, 6, 2.4, 1, 2.4); for (let i = 0; i < 7; i++) bola(g, 1088 - i * 1.2, 806 + i * 7, 1.7 - i * 0.12, o);
    ta([[1150, 790], [1118, 796], [1100, 818], [1102, 848], [1122, 868]], 6); bola(g, 1130, 834, 27, d); bola(g, 1130, 834, 25, ve2); bola(g, 1128, 832, 23, ve); ro1(1130, 836, 20, 0.6, 1.5, 5.4, -1); ro1(1130, 836, 31, 2.6, 0.62, 5, 1); for (const [x, y] of [[1108, 820], [1112, 846], [1148, 822]]) bola(g, x, y, 2.2, l); ta([[1122, 866], [1132, 874], [1140, 882]], 3); ro1(1131, 880, 8, -0.5, 1.1, 3); for (let i = 0; i < 4; i++) { bola(g, 1098 + i * 7, 862 + i * 5, 2, o); bola(g, 1164 - i * 6, 860 + i * 5, 2, o); }
    // Pie de la columna: concha roja entre hojas verdes y roleos
    mancha(g, [[1072, 1134], [1078, 1112], [1098, 1098], [1124, 1096], [1146, 1106], [1158, 1126], [1146, 1140], [1120, 1138], [1098, 1144], [1082, 1150]], d); mancha(g, [[1080, 1132], [1086, 1114], [1102, 1103], [1124, 1101], [1142, 1110], [1150, 1125], [1140, 1134], [1118, 1132], [1098, 1138]], ro2); mancha(g, [[1083, 1130], [1089, 1116], [1104, 1106], [1124, 1104], [1140, 1112], [1146, 1124], [1138, 1130], [1118, 1128], [1098, 1134]], ro);
    for (const [P, w, k] of [[[[1074, 1140], [1070, 1122], [1082, 1106]], 10, ve], [[[1128, 1102], [1148, 1106], [1156, 1126]], 10, ve], [[[1090, 1096], [1110, 1084], [1134, 1082]], 9, ve], [[[1086, 1106], [1100, 1100], [1114, 1108]], 8, o], [[[1096, 1134], [1112, 1124], [1130, 1130]], 9, o], [[[1108, 1086], [1128, 1076], [1146, 1078]], 6, o], [[[1156, 1134], [1168, 1140], [1178, 1156]], 9, o], [[[1140, 1138], [1144, 1148], [1160, 1152]], 7, o]]) ho(P, w, k, k === ve ? '#A9C46A' : l);
    ta([[1064, 1122], [1070, 1146], [1086, 1158]], 4.4); ro1(1058, 1124, 8, 0.8, 1.1, 3, -1); ro1(1088, 1156, 8, 2, 1.1, 3); ta([[1140, 1094], [1158, 1100], [1168, 1098]], 3.4); ro1(1170, 1106, 8, -1.6, 1.1, 3); ro1(1148, 1144, 10, -2.6, 1.3, 3.6); ro1(1122, 1156, 7, -1.4, 1.1, 2.8, -1); for (let i = 0; i < 6; i++) bola(g, 1072 + i * 5, 1104 - i * 4.6, 1.7, o); for (const [x, y] of [[1172, 1130], [1062, 1108], [1108, 1150], [1150, 1086]]) bola(g, x, y, 1.8, l);
    // Guarda de la correa: una rosa y dos campanillas
    flor(1311, 578, 9); ho([[1303, 572], [1311, 566], [1319, 572]], 5, ve, '#A9C46A'); for (const [y, k] of [[592, 1], [609, 0.9]]) en(g, 1311, y, 0, k, k, () => { for (const q of [-1, 0, 1]) ho([[0, -5], [q * 4, 1], [q * 7, 9]], 5); bola(g, 0, -6, 1.8, l); });
    g.restore();
    // --- Medallón: una sierra con su sol, entre dos ramas y un cordón de perlas
    g.save(); g.scale(e, e); g.translate(11, 14.8); { const q = g.createLinearGradient(-2.4, -3, 2.4, 3); q.addColorStop(0, '#C98A70'); q.addColorStop(0.5, '#A5614A'); q.addColorStop(1, '#7C4131'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 2.7, 3.45, 0, 0, TAU); g.fill(); const C = '#DDA58A', S2 = '#6A3425', el = (k, w, t) => { g.strokeStyle = t; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, 2.5 * k, 3.25 * k, 0, 0, TAU); g.stroke(); }; el(0.96, 0.12, C); el(0.7, 0.07, C); for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU; bola(g, Math.cos(a) * 2.08, Math.sin(a) * 2.7, 0.1, i % 11 ? C : '#F0C7B0'); }
      g.save(); g.beginPath(); g.ellipse(0, 0, 1.7, 2.22, 0, 0, TAU); g.clip(); bola(g, 0.35, -0.75, 0.42, '#F0C7B0'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; linea(g, [[0.35 + Math.cos(a) * 0.55, -0.75 + Math.sin(a) * 0.55], [0.35 + Math.cos(a) * 0.85, -0.75 + Math.sin(a) * 0.85]], 0.07, C); } poli(g, [[-1.8, 0.7], [-1.1, -0.35], [-0.75, 0], [-0.15, -0.8], [0.45, 0.05], [0.85, -0.3], [1.8, 0.7]], S2); poli(g, [[-1.8, 0.8], [-1.05, -0.2], [-0.7, 0.2], [-0.12, -0.6], [0.4, 0.25], [0.85, -0.1], [1.8, 0.8]], '#B97860'); linea(g, [[-1.8, 0.85], [0, 0.75], [1.8, 0.85]], 0.12, C); g.restore();
      for (const q of [-1, 1]) { linea(g, [[0, 1.95], [q * 0.7, 1.7], [q * 1.25, 1.1]], 0.08, C); for (let i = 0; i < 5; i++) { const t = i / 4, x = q * (0.2 + t * 1.0), y = 1.9 - t * 0.75; hoja(g, [[x, y], [x + q * 0.1, y - 0.22], [x - q * 0.05, y - 0.42]], 0.17, C); hoja(g, [[x, y], [x + q * 0.25, y + 0.05], [x + q * 0.38, y - 0.1]], 0.15, C); } } } g.restore();
    // --- Base, vista desde arriba: 33,5 × 16,5 cm
    g.save(); g.scale(e, e); g.translate(0, 21.5);
    // Cenefa que sigue hacia +x: ondas de hojas verdes y doradas entre dos filetes, con rosas
    const cenefa = (x0, x1, y, s) => { const n = Math.round((x1 - x0) / 1.5), w = (x1 - x0) / n; for (const q of [-0.72, 0.72]) { linea(g, [[x0, y + q * s], [x1, y + q * s]], 0.13, d); linea(g, [[x0, y + q * s], [x1, y + q * s]], 0.08, o); } for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, q = (i & 1 ? 1 : -1) * s; if (i % 6 === 3) { flor(x, y, 0.56 * s); continue; } ta([[x - w / 2, y - q * 0.35], [x - w * 0.1, y - q * 0.3], [x + w * 0.2, y + q * 0.25], [x + w / 2, y + q * 0.35]], 0.12); ho([[x - 0.45, y + q * 0.1], [x - 0.1, y + q * 0.42], [x + 0.35, y + q * 0.5]], 0.34, i % 3 ? ve : o, i % 3 ? '#A9C46A' : l); ho([[x + 0.1, y - q * 0.1], [x + 0.35, y - q * 0.42], [x + 0.7, y - q * 0.48]], 0.26, o); bola(g, x - 0.35, y - q * 0.05, 0.1, r() < 0.5 ? ro : l); } };
    cenefa(10.2, 31.6, 15.1, 1); cenefa(10.2, 31.6, 1.35, 0.85);
    const esquina = () => { flor(0, 0, 1.05); for (const [a, k] of [[-2.2, ve], [-1.2, o], [-0.3, ve], [0.6, o], [2.6, o]]) en(g, 0, 0, a, 1, 1, () => { ho([[1, 0], [1.7, 0.25], [2.35, 0]], 0.5, k, k === ve ? '#A9C46A' : l); }); ro1(1.75, 0.9, 0.5, 2.6, 1.1, 0.16); ro1(-0.9, -1.7, 0.45, 1, 1.1, 0.15); };
    for (const q of [0, 1]) en(g, 2.3, q ? 14.1 : 2.4, 0, 1, q ? 1 : -1, () => { esquina(); ta([[-0.2, -1.2], [-0.9, -2.8], [-0.2, -4.2], [0.2, -5.4]], 0.24); ho([[-0.5, -2], [0.4, -2.6], [1, -3.4]], 0.5, ve, '#A9C46A'); ho([[-0.7, -3], [-1.4, -3.8], [-1.2, -4.9]], 0.42); ro1(0.5, -4.7, 0.55, 2.8, 1.2, 0.17); bola(g, 0.7, -2.2, 0.12, l); }); for (const y of [0.8, 15.7]) ta([[31.8, y], [32.6, y]], 0.1); en(g, 31.6, 14.2, 0, -0.62, 0.62, esquina); en(g, 31.6, 2.3, 0, -0.62, -0.62, esquina);
    // Centro: escudo de roleos con una rosa
    en(g, 16.6, 8.25, 0, 1, 1, () => { cuatro(g, 0, 0, () => { ta([[0, -2.5], [1.4, -2.2], [2.4, -1.3], [3.4, -0.9], [4.5, 0]], 0.22); ho([[1, -2.2], [1.8, -2.7], [2.5, -2.5]], 0.42); ho([[2.4, -1.4], [3, -1.9], [3.8, -1.7]], 0.42, ve, '#A9C46A'); ho([[3.5, -0.8], [4.3, -0.9], [5.2, -0.2]], 0.4); ro1(2.9, -0.55, 0.5, 2, 1.1, 0.15, -1); ho([[0.4, -1.7], [1.3, -1.5], [2, -0.8]], 0.55, ro, '#EE8A6A'); ho([[0, -2.5], [0.3, -2.9], [0, -3.4]], 0.3); ho([[1.9, -0.6], [2.3, -0.3], [2.4, 0]], 0.36, ve, '#A9C46A'); }); bola(g, 0, 0, 1.55, d, 1.1); bola(g, 0, 0, 1.42, o, 0.98); bola(g, 0, 0, 1.2, ve2, 0.78); flor(0, 0, 0.66); for (const q of [-1, 1]) ho([[q * 0.6, 0], [q * 0.9, -0.2], [q * 1.15, 0]], 0.3, ve, '#A9C46A'); });
    g.restore(); return c;
  },
  // Estampa ovalada, de 90 × 48 cm: noche de luna junto a un pueblo y una figura de túnica blanca, sentada
  noche(px) {
    const e = px / 90, [c, g] = lienzo(px, (px * 48) / 90), W = c.width, H = c.height, d = g.createLinearGradient(0, 0, 0, H), r = rng(61); d.addColorStop(0, '#0F2A3A'); d.addColorStop(0.42, '#2F6070'); d.addColorStop(0.62, '#2A5363'); d.addColorStop(1, '#0E212D'); g.fillStyle = d; g.fillRect(0, 0, W, H); g.scale(e, e); g.lineCap = 'round';
    const halo = g.createRadialGradient(20, 13.5, 0, 20, 13.5, 17); halo.addColorStop(0, 'rgba(255,226,140,.75)'); halo.addColorStop(0.3, 'rgba(230,200,120,.28)'); halo.addColorStop(1, 'rgba(230,200,120,0)'); g.fillStyle = halo; g.fillRect(0, 0, 44, 34); bola(g, 20, 13.6, 2.7, '#F5D98A'); // luna y nubes
    for (let i = 0; i < 30; i++) { const x = 4 + r() * 40, y = 5 + r() * 15, l = 4 + r() * 9; g.globalAlpha = 0.16 + r() * 0.3; hoja(g, [[x, y], [x + l / 2, y - 0.5], [x + l, y + 0.4]], 0.7 + r() * 1.2, i % 3 ? '#16323F' : i % 2 ? '#E9C878' : '#7FA0A4'); } g.globalAlpha = 1;
    mancha(g, [[-2, 27.6], [14, 26.4], [30, 27.4], [48, 26.6], [70, 27.8], [92, 26.8], [92, 36], [-2, 36]], '#1E4252'); for (let i = 0; i < 26; i++) { const x = 16 + i * 1.7 + r(), h = 0.8 + r() * 1.9; g.fillStyle = i % 3 ? '#4E7C86' : '#6E969A'; g.fillRect(x, 30.4 - h, 1.3 + r() * 1.2, h + 0.7); if (r() < 0.3) { g.fillStyle = '#EFCF7E'; g.fillRect(x + 0.4, 30.2 - h * 0.6, 0.3, 0.4); } }
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.25; const x = r() * 90, y = 31.4 + r() * 8; hoja(g, [[x, y], [x + 3, y - 0.2], [x + 7, y]], 0.4, r() < 0.4 ? '#8FB4B4' : '#0E2530'); } g.globalAlpha = 1;
    for (const [x, h, w] of [[6, 25, 5.4], [10.6, 20, 4.2], [2, 18, 5], [33, 13, 2.6], [36, 10, 2.2]]) hoja(g, [[x, 41], [x + 0.3, 41 - h * 0.5], [x, 41 - h]], w, '#0B1D27'); mancha(g, [[-2, 39.6], [16, 38], [34, 40], [52, 37.4], [68, 34], [92, 32], [92, 50], [-2, 50]], '#0B1A22'); // cipreses y peña
    const T = '#DCD7BE', t = '#A7A78E', pi = '#D3A07C'; mancha(g, [[47, 38.6], [53, 34.4], [60, 33.6], [66, 35], [69, 41], [66, 48], [50, 48], [44, 44]], '#2C4C66'); hoja(g, [[46, 42], [54, 37], [64, 39]], 1.1, '#46708C'); hoja(g, [[50, 46], [58, 41.6], [67, 43]], 1, '#1C3448'); // manto
    mancha(g, [[57.6, 17.4], [61.6, 17.2], [65, 19.6], [66.6, 25.6], [66.8, 33], [64.6, 37], [58.4, 36.2], [56.6, 31], [56.2, 24]], T); for (const P of [[[60.6, 19], [61.6, 26], [61, 35]], [[63.4, 21], [64.4, 28], [63.4, 36]], [[58.6, 20], [58.8, 27], [58.2, 33]]]) linea(g, P, 0.45, t);
    mancha(g, [[57.4, 19.4], [60, 20], [60.6, 24.6], [57.8, 30], [53.2, 34], [50.4, 34], [52, 30.6], [55, 26.4]], '#E8E3CC'); linea(g, [[58.8, 21], [57.4, 26.6], [52.6, 32.6]], 0.4, t); hoja(g, [[52.6, 32.6], [50.2, 33.4], [48.4, 34.8]], 1.6, pi); // brazo y manos
    mancha(g, [[56.6, 9.4], [58.6, 7.8], [60.8, 8.4], [61.4, 11.4], [60.4, 15], [58.6, 17.4], [57, 16.2], [56.2, 14.4], [55.6, 12.8], [56.2, 11.4]], pi); mancha(g, [[57.2, 8.2], [59.4, 5.8], [62.6, 6.4], [64.6, 9.6], [65.2, 14.6], [66, 19.4], [63.4, 20.6], [61.6, 17.6], [60.6, 13.6], [60, 10], [58.4, 9]], '#5C3A22'); mancha(g, [[57, 14.8], [58.4, 15.2], [59.8, 14.2], [60, 16.6], [58, 18.6], [56.8, 16.8]], '#5C3A22'); linea(g, [[61.8, 8], [63.6, 12], [64.4, 18]], 0.35, '#8A6238'); bola(g, 57.4, 11.6, 0.26, '#3A2418'); linea(g, [[56.8, 10.7], [58, 10.5]], 0.25, '#4A2E1C');
    const v = g.createRadialGradient(45, 22, 20, 45, 24, 50); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,8,14,.6)'); g.fillStyle = v; g.fillRect(0, 0, 90, 48); grano(g, W, H, 0.1, 7, 26); return c;
  },
};
// Alfombra de grecas, para el suelo (como las de casa-dibujos.js). w, h: metros
export function greca(w, h, k) {
  const W = 768, H = Math.round((W * h) / w), [c, g] = lienzo(W, H), f = k === 'gris' ? ['#C9C4B6', '#57524A'] : k === 'granate' ? ['#D9C49A', '#7A2E30'] : ['#CDB284', '#4A2C1E'], u = W / 60; g.fillStyle = f[0]; g.fillRect(0, 0, W, H);
  g.strokeStyle = f[1]; g.lineWidth = u * 0.9; for (const d of [1.6, 12.6]) g.strokeRect(d * u, d * u, W - 2 * d * u, H - 2 * d * u);
  const lado = (L, dib) => { const n = Math.max(1, Math.round((L - 22 * u) / (8.6 * u))), p = (L - 22 * u) / n; for (let i = 0; i < n; i++) dib(11 * u + (i + 0.5) * p); }, M = () => { g.lineWidth = u; g.lineJoin = 'miter'; g.beginPath(); [[-4.3, 3.4], [-3.4, 3.4], [-3.4, -3.4], [3.4, -3.4], [3.4, 2], [-1.4, 2], [-1.4, -1.2], [1.4, -1.2], [1.4, 0.3]].forEach(([x, y], i) => (i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u))); g.moveTo(-3.4 * u, 3.4 * u); g.lineTo(4.3 * u, 3.4 * u); g.stroke(); };
  for (const s of [0, 1]) { lado(W, (x) => { g.save(); g.translate(x, s ? H - 7.1 * u : 7.1 * u); if (s) g.rotate(Math.PI); M(); g.restore(); }); lado(H, (y) => { g.save(); g.translate(s ? W - 7.1 * u : 7.1 * u, y); g.rotate(s ? Math.PI / 2 : -Math.PI / 2); M(); g.restore(); }); }
  for (const x of [7.1 * u, W - 7.1 * u]) for (const y of [7.1 * u, H - 7.1 * u]) { g.fillStyle = f[1]; g.fillRect(x - 2.6 * u, y - 2.6 * u, 5.2 * u, 5.2 * u); g.fillStyle = f[0]; g.fillRect(x - 1.2 * u, y - 1.2 * u, 2.4 * u, 2.4 * u); }
  const r = rng(71); for (let i = 0; i < (W * H) / 22; i++) { g.fillStyle = r() < 0.55 ? `rgba(40,22,8,${0.2 * r()})` : `rgba(255,240,210,${0.24 * r()})`; g.fillRect(r() * W, r() * H, 1 + r() * 3, 2); } return c;
}
// px: ancho del lienzo en las calidades altas; en las bajas, la mitad · rep: se repite
// cm: lo que mide el dibujo que se repite, y el alto de todo el lienzo si debajo lleva la cenefa del suelo
export const LAMINA = {
  arista: { px: 1024, rep: 1 }, rosetas: { px: 768, rep: 1, cm: [40, 40] }, lazos: { px: 768, rep: 1, cm: [40, 60] }, copete: { px: 768 }, travesano: { px: 512 }, toile: { px: 512, rep: 1 },
  retales: { px: 512 }, florteja: { px: 384 }, raso: { px: 512 }, porcelana: { px: 768, rep: 1 }, noche: { px: 768 }, carey: { px: 192, rep: 1 }, filigrana: { px: 1024 },
};
export const pinta = (id, px, v) => DIBUJOS[id](px, v);

// ---------------- Colocación en la casa ----------------
const VIDRIADO = mat(0xFFFFFF, 'liso', 0.16), HIDRA = mat(0xFFFFFF, 'liso', 0.4), CANTO = mat(0xFFFFFF, 'liso', 0.2), ALTO_A = 1.4;
const arr6 = (n) => [...n, ...n, ...n, ...n, ...n, ...n];
// El zócalo de una pared. tramos: [[x0, x1]…] de pared hasta el suelo · hs: puertas y ventanas (u0, u1, y0, tipo).
// Entre puerta y puerta caben cenefas enteras, y junto a cada puerta la cenefa dobla y baja hasta el suelo.
export function ponArista(t, tramos, hs, z = 0.004) {
  const S = []; for (const [a, b] of tramos) { const u = S[S.length - 1]; if (u && Math.abs(u[1] - a) < 1e-3) u[1] = b; else S.push([a, b]); }
  const vent = hs.filter((h) => h.y0 > 0.02 && h.y0 < ALTO_A);
  // Rectángulo de pared (menos las ventanas); cm(x, y): qué punto del dibujo le toca
  const recorta = (x0, x1, y0, y1, f) => { const X = [x0, x1]; for (const h of vent) for (const u of [h.u0, h.u1]) if (u > x0 + 1e-4 && u < x1 - 1e-4) X.push(u); X.sort((a, b) => a - b); for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1], c = (a + b) / 2, h = vent.find((q) => c > q.u0 && c < q.u1), y = h ? Math.min(y1, h.y0) : y1; if (b - a > 1e-4 && y - y0 > 1e-4) f(a, b, y0, y); } };
  const pon = (x0, x1, y0, y1, cm) => recorta(x0, x1, y0, y1, (a, b, c, d) => { const U = []; for (const [x, y] of [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]) { const [u, v] = cm(x, y); U.push(u / 84, v / 154); } t.add(VIDRIADO, [a, c, 0, b, c, 0, b, d, 0, a, c, 0, b, d, 0, a, d, 0], arr6([0, 0, 1]), U, { z }); });
  const Y = (cm) => 1.54 - cm / 100, C = 0.14, marco = (h) => (h && /puerta|calle/.test(h.tipo) ? 0.063 : 0);
  for (const [a, b] of S) {
    const pi = hs.find((h) => h.y0 < 0.02 && Math.abs(h.u1 - a) < 0.01), pd = hs.find((h) => h.y0 < 0.02 && Math.abs(h.u0 - b) < 0.01), x0 = a + marco(pi), x1 = b - marco(pd), W = x1 - x0; if (W < 0.01) continue;
    const baja = W >= (pi && pd ? 0.9 : 0.66), X0 = x0 + (pi && baja ? C : 0), X1 = x1 - (pd && baja ? C : 0), w = X1 - X0, n = Math.max(1, Math.round(w / 0.28)), justo = w > 0.42, me = (X0 + X1) / 2;
    const uc = (x) => (justo ? ((x - X0) / w) * n * 28 : 14 + (x - me) * 100), nf = Math.max(1, Math.round(W / 0.14)), uf = (x) => (W > 0.2 ? ((x - x0) / W) * nf * 14 : 7 + (x - (x0 + x1) / 2) * 100);
    const nc = Math.round(w / 0.42), cabe = nc && Math.abs(w / (nc * 0.42) - 1) < 0.1, lejos = (c) => { const d = (((c - w * 50 - 21) % 42) + 42) % 42; return Math.min(d, 42 - d); }, c0 = lejos(0) >= lejos(21) ? 0 : 21, ul = (x) => (cabe ? ((x - X0) / w) * nc * 42 : c0 + (x - me) * 100); // el campo, sin partir los cuadritos
    const v = (y) => (1.54 - y) * 100; pon(x0, x1, Y(28.4), Y(14), (x, y) => [uf(x), v(y)]); pon(X0, X1, Y(42.4), Y(28.4), (x, y) => [uc(x), v(y)]); pon(X0, X1, Y(126.4), Y(42.4), (x, y) => [ul(x), v(y)]); pon(X0, X1, Y(140.4), Y(126.4), (x, y) => [uc(x), v(y)]); pon(X0, X1, Y(154), Y(140.4), (x, y) => [uc(x), v(y)]);
    const y0 = 0.032, y1 = Y(42.4), nb = Math.round((y1 - y0) / 0.28); for (const [si, xa, s] of [[pi && baja, X0, -1], [pd && baja, X1, 1]]) if (si) { const xb = xa + s * C, l = Math.min(xa, xb), r = Math.max(xa, xb), q = (x) => ((x - xa) / (s * C)) * 14; pon(l, r, y1, Y(28.4), (x, y) => [q(x), (Y(28.4) - y) * 100]); pon(l, r, y0, y1, (x, y) => [((y1 - y) / (y1 - y0)) * nb * 28, 28.4 + q(x)]); pon(l, r, 0, y0, (x) => [q(x), 153]); }
    recorta(x0, x1, ALTO_A - 0.012, ALTO_A + 0.008, (p, q, c, d) => { if (d <= ALTO_A) return; const i0 = t.U.length; t.box(CANTO, q - p, 0.02, 0.016, (p + q) / 2, c, 0.008, { b: 0.006, g: 0 }); for (let i = i0; i < t.U.length; i += 2) { t.U[i] = 0.1; t.U[i + 1] = 14.65 / 154; } }); // del verde liso del listel
  }
}
// El mismo azulejo en la escalera: la franja de arriba, que sube con los peldaños. Y(z): altura del suelo · s: hacia dónde mira
export function aristaEscalera(t, x, s, za, zb, ya, yb, b, hz) { const P = [], U = [], V = [[ya - b, za, hz + b], [yb - b, zb, hz + b], [yb + hz, zb, 0], [ya + hz, za, 0]]; for (const i of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const [y, z, d] = V[i]; P.push(x + s * 0.003, y, z); U.push((s * -z) / 0.84, (0.14 + d) / 1.54); } t.add(VIDRIADO, P, arr6([s, 0, 0]), U); }
// Suelo de losa hidráulica dibujada, centrado en la estancia (q). Si el dibujo trae cenefa y es la estancia entera, la bordea
export function ponSuelo(t, d, q, x0, z0, x1, z1, y, entera) {
  const [an, al] = LAMINA[d].cm, cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2, A = an / 100, k = an / al, N = arr6([0, 1, 0]);
  if (entera && al > an && Math.min(x1 - x0, z1 - z0) > 1.3) {
    const b = 0.2, lado = (L, f) => { const n = Math.round(L / 0.2), P = [], U = []; for (const [s, o] of [[0, 0], [b, b], [L - b, b], [0, 0], [L - b, b], [L, 0]]) { P.push(...f(s, o)); U.push(((s / L) * n) / 2, (60 - o * 100) / al); } t.add(HIDRA, P, N, U); };
    lado(x1 - x0, (s, o) => [x1 - s, y, z1 - o]); lado(x1 - x0, (s, o) => [x0 + s, y, z0 + o]); lado(z1 - z0, (s, o) => [x0 + o, y, z1 - s]); lado(z1 - z0, (s, o) => [x1 - o, y, z0 + s]); x0 += b; x1 -= b; z0 += b; z1 -= b;
  }
  for (let i = Math.floor((z0 - cz) / A + 1e-4); cz + i * A < z1 - 1e-4; i++) { const a = Math.max(z0, cz + i * A), b = Math.min(z1, cz + (i + 1) * A), u = (x) => (x - cx) / A, v = (z) => ((z - cz) / A - i) * k; if (b - a < 1e-4) continue; t.add(HIDRA, [x0, y, a, x0, y, b, x1, y, b, x0, y, a, x1, y, b, x1, y, a], N, [u(x0), v(a), u(x0), v(b), u(x1), v(b), u(x0), v(a), u(x1), v(b), u(x1), v(a)]); }
}
