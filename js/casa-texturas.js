// Texturas de la casa, dibujadas aquí mismo (no se descarga ninguna imagen).
// Van todas en una sola textura de capas: así un mueble con madera, tela y latón se dibuja de una vez.
// Las capas «de grano» son claras y se tiñen con el color de cada pieza; las demás traen su propio color.
import * as THREE from './lib/three.min.js';
import { rng } from './pueblo-modelos.js';

// Orden de las capas y cuántos metros mide cada repetición
const DEF = [
  ['liso', 1], ['veta', 0.9], ['tela', 0.11], ['enea', 0.2], ['mimbre', 0.13], ['esparto', 0.24], ['marmol', 1.3], ['cal', 1.6],
  ['barro', 0.56], ['hidra', 0.8], ['hidra2', 0.8], ['tarima', 1.4], ['piedra', 1.5], ['azulejo', 0.56], ['flores', 0.5], ['vichy', 0.12],
  ['rayas', 0.24], ['damero', 0.8], ['empedrado', 1.1], ['papel', 0.64], ['libros', 1], ['cosas', 1], ['ganchillo', 0.16], ['canas', 0.6],
  ['ladrillo', 1.0], ['espiga', 1.2], ['hidra3', 1.0], ['losa', 0.6], ['estuco', 2.4], ['papel2', 0.7], ['azulejo2', 0.56], ['rejilla', 0.09],
];
export const CAPA = Object.fromEntries(DEF.map(([k], i) => [k, i]));
export const LADO = DEF.map(([, m]) => m);

// Ruido que casa por los bordes (px, py: cada cuántas celdas se repite)
function noise(seed) {
  const T = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) T[i] = r();
  return (x, y, px, py) => {
    const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
    const A = T[(y0 * 251 + x0) & 65535], B = T[(y0 * 251 + x1) & 65535], C = T[(y1 * 251 + x0) & 65535], D = T[(y1 * 251 + x1) & 65535];
    return (A + (B - A) * u) * (1 - v) + (C + (D - C) * u) * v;
  };
}
// Pinta punto a punto: f(u, v) devuelve la claridad (0–1) o [r, g, b] de 0 a 255
function dots(g, S, f) {
  const im = g.createImageData(S, S), d = im.data;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
    const q = f(x / S, y / S);
    if (typeof q === 'number') d[i] = d[i + 1] = d[i + 2] = q * 255; else { d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
// Mota suave por encima de un dibujo, para que no quede plano
function grain(g, S, amt, n1) {
  const im = g.getImageData(0, 0, S, S), d = im.data;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
    const k = 1 + (n1(x / S * 9, y / S * 9, 9, 9) * 0.6 + n1(x / S * 64, y / S * 64, 64, 64) * 0.4 - 0.5) * amt;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(im, 0, 0);
}
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const css = (h, a = 1) => `rgba(${rgb(h).join()},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const n1 = noise(3), n2 = noise(8), n3 = noise(21);
const woodAt = (u, v, s = 0) => { // veta a lo largo de u
  const w = n1(u * 3 + s, v * 5, 3, 5) * 1.6 + n2(u * 2, v * 9 + s, 2, 9) * 0.5;
  const ring = Math.sin((v * 7 + w) * 6.2832), fib = n3(u * 10, v * 150, 10, 150), fib2 = n2(u * 24, v * 256, 24, 256);
  return 0.86 + ring * 0.05 + (fib - 0.5) * 0.16 + (fib2 - 0.5) * 0.09 - (fib > 0.86 ? 0.07 : 0);
};

// Baldosa hidráulica: un cuarto de dibujo repetido con simetría
function hydra(g, S, C, kind) {
  const n = 4, q = S / n;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    g.save(); g.translate(a * q + q / 2, b * q + q / 2); g.beginPath(); g.rect(-q / 2, -q / 2, q, q); g.clip();
    g.fillStyle = css(C[0]); g.fillRect(-q / 2, -q / 2, q, q);
    if (kind === 1) { // estrella de ocho puntas con esquinas en cuarto de rosetón
      for (let c = 0; c < 4; c++) { g.save(); g.rotate((c * Math.PI) / 2); g.translate(-q / 2, -q / 2);
        [[0.44, C[2]], [0.37, C[0]], [0.31, C[1]], [0.17, C[3]], [0.08, C[0]]].forEach(([r, k]) => { g.fillStyle = css(k); g.beginPath(); g.arc(0, 0, q * r, 0, 7); g.fill(); }); g.restore(); }
      const star = (r, k) => { g.fillStyle = css(k); for (const t of [0, Math.PI / 4]) { g.save(); g.rotate(t); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } };
      star(q * 0.2, C[3]); star(q * 0.15, C[0]); star(q * 0.105, C[1]); g.fillStyle = css(C[0]); g.beginPath(); g.arc(0, 0, q * 0.045, 0, 7); g.fill();
    } else { // hojas en aspa que forman flores al juntar cuatro baldosas
      for (let c = 0; c < 4; c++) { g.save(); g.rotate((c * Math.PI) / 2 + Math.PI / 4);
        g.fillStyle = css(C[1]); g.beginPath(); g.moveTo(q * 0.07, 0); g.quadraticCurveTo(q * 0.3, -q * 0.24, q * 0.68, 0); g.quadraticCurveTo(q * 0.3, q * 0.24, q * 0.07, 0); g.fill();
        g.fillStyle = css(C[2]); g.beginPath(); g.moveTo(q * 0.18, 0); g.quadraticCurveTo(q * 0.33, -q * 0.1, q * 0.52, 0); g.quadraticCurveTo(q * 0.33, q * 0.1, q * 0.18, 0); g.fill(); g.restore(); }
      for (let c = 0; c < 4; c++) { g.save(); g.rotate((c * Math.PI) / 2); g.fillStyle = css(C[3]); g.beginPath(); g.moveTo(q * 0.5, -q * 0.17); g.lineTo(q * 0.31, 0); g.lineTo(q * 0.5, q * 0.17); g.fill(); g.restore(); }
      g.fillStyle = css(C[3]); g.beginPath(); g.arc(0, 0, q * 0.075, 0, 7); g.fill();
    }
    g.restore();
    g.strokeStyle = 'rgba(60,50,40,.42)'; g.lineWidth = Math.max(1, S / 340); g.strokeRect(a * q + 0.5, b * q + 0.5, q, q);
  }
  grain(g, S, 0.13, n1);
}
function flower(g, x, y, r, c, c2, petals = 5, a0 = 0) {
  g.fillStyle = css(c);
  for (let i = 0; i < petals; i++) { const a = a0 + (i / petals) * 6.283; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, r * 0.36, a, 0, 7); g.fill(); }
  g.fillStyle = css(c2); g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill();
}
const wrap9 = (S, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };

const DRAW = {
  liso: (g, S) => dots(g, S, (u, v) => 0.965 + (n1(u * 40, v * 40, 40, 40) - 0.5) * 0.03),
  veta: (g, S) => dots(g, S, (u, v) => woodAt(u, v)),
  tela: (g, S) => { const n = 32; dots(g, S, (u, v) => { const a = u * n, b = v * n, o = (Math.floor(a) + Math.floor(b)) % 2, x = o ? a % 1 : b % 1, y = o ? b % 1 : a % 1; return 0.7 + 0.22 * Math.sin(x * 3.1416) + 0.08 * Math.sin(y * 3.1416) + (n1(a, b * 0.5, n, n / 2) - 0.5) * 0.08; }); },
  // Asiento de enea: cuatro triángulos de cuerda que se juntan en el centro (la repetición es un asiento entero si se pide)
  enea: (g, S) => { const n = 22; dots(g, S, (u, v) => { const x = u - 0.5, y = v - 0.5, h = Math.abs(x) > Math.abs(y), t = (h ? v : u) * n, k = Math.sin((t % 1) * 3.1416), tw = Math.sin(((h ? u : v) * 26 + t * 0.7) * 6.283) * 0.05; const e = Math.abs(Math.abs(x) - Math.abs(y)); return 0.5 + 0.4 * Math.sqrt(k) + tw + (n1(u * 30, v * 30, 30, 30) - 0.5) * 0.14 - (e < 0.012 ? 0.16 : 0); }); },
  mimbre: (g, S) => { const n = 8; dots(g, S, (u, v) => { const a = u * n, b = v * n * 2, o = (Math.floor(a) + Math.floor(b)) % 2, x = a % 1, y = b % 1, bow = Math.sin(x * 3.1416), k = o ? 0.6 + 0.4 * Math.sin(y * 3.1416) * (0.5 + 0.5 * bow) : 0.34 + 0.34 * Math.sin(y * 3.1416) * (1 - 0.7 * bow); return Math.min(1, k + (n1(a * 3, b * 3, n * 3, n * 6) - 0.5) * 0.1); }); },
  esparto: (g, S) => { const n = 6; dots(g, S, (u, v) => { const b = v * n, y = b % 1, row = Math.floor(b), s = (u * 14 + (row % 2 ? y : -y) * 0.9) % 1, k = Math.sin((s < 0 ? s + 1 : s) * 3.1416); return 0.5 + 0.34 * Math.sqrt(k) + 0.14 * Math.sin(y * 3.1416) + (n2(u * 60, v * 60, 60, 60) - 0.5) * 0.18; }); },
  marmol: (g, S) => dots(g, S, (u, v) => { const w = n1(u * 3, v * 3, 3, 3) * 2 + n2(u * 7, v * 7, 7, 7) * 0.8, k = Math.abs(Math.sin((u + v * 2 + w) * 6.283)), q = Math.abs(Math.sin((u * 2 - v + n3(u * 4, v * 4, 4, 4) * 2.2) * 6.283)); return 0.96 - 0.2 * Math.pow(1 - k, 9) * n2(u * 5, v * 5, 5, 5) * 1.5 - 0.06 * Math.pow(1 - q, 14) + (n1(u * 30, v * 30, 30, 30) - 0.5) * 0.03; }),
  cal: (g, S) => dots(g, S, (u, v) => 0.96 + (n1(u * 5, v * 5, 5, 5) - 0.5) * 0.025 + (n2(u * 17, v * 17, 17, 17) - 0.5) * 0.03 + (n3(u * 90, v * 90, 90, 90) - 0.5) * 0.03),
  barro: (g, S) => { // baldosas de barro cocido
    const n = 2, C = [[188, 126, 94], [175, 113, 81], [198, 139, 105], [181, 119, 88]];
    dots(g, S, (u, v) => { const a = u * n, b = v * n, i = Math.floor(a) + Math.floor(b) * n, x = Math.min(a % 1, 1 - (a % 1)), y = Math.min(b % 1, 1 - (b % 1)), e = Math.min(x, y) + (n1(u * 26, v * 26, 26, 26) - 0.5) * 0.012; if (e < 0.017) return mix([176, 158, 134], [150, 132, 110], n2(u * 60, v * 60, 60, 60)); const k = 0.84 + n1(u * 7 + i * 3, v * 7, 7, 7) * 0.2 + n3(u * 50, v * 50, 50, 50) * 0.12 - (e < 0.045 ? (0.045 - e) * 4 : 0); return C[i].map((c) => Math.min(255, c * k)); });
  },
  hidra: (g, S) => hydra(g, S, [0xE9DFC9, 0x3E5E63, 0xA84E3A, 0x35404A], 1),
  hidra2: (g, S) => hydra(g, S, [0xE6DCC6, 0x5E7F6A, 0xD9BC83, 0x9C4A38], 2),
  tarima: (g, S) => { const n = 8, r = rng(5), off = Array.from({ length: n }, () => [r(), 0.86 + r() * 0.2, r()]); dots(g, S, (u, v) => { const b = v * n, i = Math.floor(b), y = b % 1, [o, k, w] = off[i], x = (u + o) % 1, gap = y < 0.025 || x < 0.0045; const f = woodAt((u + o) % 1, (v * 1 + w * 0.13) % 1, 0) * k; return gap ? 0.42 : Math.min(1, f); }); },
  piedra: (g, S) => { // mampostería
    const pts = [], r = rng(12), n = 5; for (let i = 0; i < n; i++) for (let k = 0; k < n + 2; k++) pts.push([(i + 0.5 + (k % 2) * 0.5 + (r() - 0.5) * 0.45) / n, (k + 0.5 + (r() - 0.5) * 0.35) / (n + 2), 0.8 + r() * 0.35, r()]);
    dots(g, S, (u, v) => { let a = 9, b = 9, c = null; const wx = (n1(u * 9, v * 9, 9, 9) - 0.5) * 0.03, wy = (n2(u * 9, v * 9, 9, 9) - 0.5) * 0.03; for (const p of pts) { let dx = Math.abs(u + wx - p[0]), dy = Math.abs(v + wy - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy) * 1.35; const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; c = p; } else if (d < b) b = d; } const e = b - a, k = c[2] * (0.86 + n3(u * 40, v * 40, 40, 40) * 0.24) * (e < 0.06 ? 0.8 + e * 3.3 : 1); return e < 0.018 ? [214, 203, 183] : mix([176, 156, 126], [150, 138, 122], c[3]).map((q) => Math.min(255, q * k)); });
  },
  azulejo: (g, S) => { // azulejo sevillano de cuenca, con laceria
    const n = 4, q = S / n, C = [0xF3EFE2, 0x23598C, 0xD79B2B, 0x2F7A56, 0x7A3A22];
    g.fillStyle = css(C[0]); g.fillRect(0, 0, S, S);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      g.save(); g.translate(a * q + q / 2, b * q + q / 2); g.beginPath(); g.rect(-q / 2, -q / 2, q, q); g.clip();
      const sq = (r, k, t0 = 0) => { g.fillStyle = css(k); for (const t of [0, Math.PI / 4]) { g.save(); g.rotate(t + t0); g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); } };
      for (let c = 0; c < 4; c++) { g.save(); g.rotate((c * Math.PI) / 2); g.translate(q / 2, q / 2); sq(q * 0.2, C[4]); sq(q * 0.175, C[3]); sq(q * 0.1, C[0]); sq(q * 0.07, C[2]); g.restore(); }
      sq(q * 0.27, C[4]); sq(q * 0.245, C[1]); sq(q * 0.17, C[0]); sq(q * 0.13, C[2]); sq(q * 0.065, C[1]);
      for (let c = 0; c < 4; c++) { g.save(); g.rotate((c * Math.PI) / 2); g.fillStyle = css(C[1]); g.fillRect(q * 0.36, -q * 0.05, q * 0.14, q * 0.1); g.restore(); }
      g.restore(); g.strokeStyle = 'rgba(80,70,60,.5)'; g.lineWidth = Math.max(1, S / 300); g.strokeRect(a * q, b * q, q, q);
      const gr = g.createLinearGradient(a * q, b * q, a * q + q, b * q + q); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = gr; g.fillRect(a * q, b * q, q, q);
    }
  },
  flores: (g, S) => { // tela estampada
    g.fillStyle = '#F1E8D8'; g.fillRect(0, 0, S, S); const r = rng(33), L = [];
    for (let i = 0; i < 9; i++) L.push([((i % 3) + 0.5 + (r() - 0.5) * 0.4) / 3, (Math.floor(i / 3) + 0.5 + (r() - 0.5) * 0.4) / 3, r()]);
    wrap9(S, (dx, dy) => { for (const [x, y, k] of L) { const X = x * S + dx, Y = y * S + dy; g.strokeStyle = '#7C8F63'; g.lineWidth = S / 130; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + S * 0.06, Y + S * 0.08, X + S * 0.02, Y + S * 0.15); g.stroke(); g.fillStyle = '#7C8F63'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X + S * 0.035 + s * S * 0.03, Y + S * 0.085, S * 0.032, S * 0.014, s * 0.7, 0, 7); g.fill(); } flower(g, X, Y, S * (0.05 + k * 0.02), k < 0.5 ? 0xB8485A : 0xD98A7E, 0xE8C15A, 6, k * 3); flower(g, X - S * 0.1, Y + S * 0.1, S * 0.022, 0x6F86A8, 0xF1E8D8, 5, k); } });
    grain(g, S, 0.1, n2);
  },
  vichy: (g, S) => { const n = 4; dots(g, S, (u, v) => { const a = Math.floor(u * n * 2) % 2, b = Math.floor(v * n * 2) % 2, w = 0.94 + 0.06 * Math.sin(u * S * 1.6) * Math.sin(v * S * 1.6); return (a + b === 0 ? 1 : a + b === 1 ? 0.68 : 0.42) * w; }); },
  rayas: (g, S) => { dots(g, S, (u, v) => { const x = (u * 4) % 1, w = 0.95 + (n1(u * 128, v * 40, 128, 40) - 0.5) * 0.1; return (x < 0.5 ? 1 : x < 0.56 || x > 0.94 ? 0.86 : x > 0.72 && x < 0.78 ? 0.9 : 0.5) * w; }); },
  damero: (g, S) => { const n = 2; dots(g, S, (u, v) => { const a = u * n, b = v * n, o = (Math.floor(a) + Math.floor(b)) % 2, e = Math.min(a % 1, 1 - (a % 1), b % 1, 1 - (b % 1)), w = n1(u * 5 + o * 2, v * 5, 5, 5) * 2 + n2(u * 11, v * 11, 11, 11), k = Math.pow(1 - Math.abs(Math.sin((u + v + w) * 6.283)), 8); return e < 0.006 ? [120, 112, 100] : o ? mix([232, 226, 214], [186, 178, 166], k) : mix([54, 56, 58], [120, 120, 118], k); }); },
  empedrado: (g, S) => { // chinos en hileras, como en los patios
    g.fillStyle = '#A3957E'; g.fillRect(0, 0, S, S); const r = rng(51), n = 16, q = S / n;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = (a + 0.5 + (b % 2) * 0.5) * q + (r() - 0.5) * q * 0.2, y = (b + 0.5) * q + (r() - 0.5) * q * 0.2, d = (a + b) % 8 === 0 || (a - b + 32) % 8 === 0, k = 0.85 + r() * 0.25, c = (d ? [92, 90, 88] : [206, 196, 176]).map((v) => Math.min(255, v * k)), rx = q * (0.36 + r() * 0.1), ry = q * (0.32 + r() * 0.1), an = r() * 3; for (const X of [x, x - S]) { g.fillStyle = 'rgba(60,48,34,.4)'; g.beginPath(); g.ellipse(X + 1, y + 2, rx * 1.08, ry * 1.08, an, 0, 7); g.fill(); g.fillStyle = `rgb(${c})`; g.beginPath(); g.ellipse(X, y, rx, ry, an, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(X - rx * 0.2, y - ry * 0.3, rx * 0.5, ry * 0.35, an, 0, 7); g.fill(); } }
    grain(g, S, 0.12, n1);
  },
  papel: (g, S) => { // papel pintado: medallones
    g.fillStyle = '#F2F0EA'; g.fillRect(0, 0, S, S); const M = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.fillStyle = 'rgba(120,120,120,.34)'; g.beginPath(); g.moveTo(0, -0.42); g.bezierCurveTo(0.3, -0.26, 0.3, 0.0, 0.06, 0.12); g.bezierCurveTo(0.2, -0.04, 0.14, -0.18, 0, -0.24); g.fill(); g.beginPath(); g.ellipse(0.17, 0.2, 0.13, 0.055, -0.7, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.1, 0.32, 0.1, 0.04, -1, 0, 7); g.fill(); g.restore(); } g.fillStyle = 'rgba(120,120,120,.5)'; g.beginPath(); g.ellipse(0, -0.06, 0.05, 0.1, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0.2, 0.035, 0, 7); g.fill(); g.restore(); };
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) M(x * S, y * S, S * 0.4); wrap9(S, (dx, dy) => { for (const [x, y] of [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]]) { g.fillStyle = 'rgba(120,120,120,.3)'; g.beginPath(); g.arc(x * S + dx, y * S + dy, S * 0.014, 0, 7); g.fill(); } });
  },
  libros: (g, S) => { // cuatro baldas de lomos de libros
    const r = rng(77), P = [0x7A2E24, 0x2F4B3A, 0x26364F, 0x8A6A35, 0x4A2F22, 0xA58A5C, 0x5C2B3B, 0x35525A, 0xC9B891, 0x6B4A2A];
    g.fillStyle = '#1C130D'; g.fillRect(0, 0, S, S);
    for (let k = 0; k < 4; k++) { let x = 0; const y1 = ((k + 1) * S) / 4; while (x < S) { const w = Math.min(S - x, S * (0.026 + r() * 0.032)), hh = (S / 4) * (0.74 + r() * 0.2), c = P[Math.floor(r() * P.length)]; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, css(c)); gr.addColorStop(0.35, `rgb(${mix(rgb(c), [255, 240, 220], 0.2)})`); gr.addColorStop(1, `rgb(${mix(rgb(c), [0, 0, 0], 0.45)})`); g.fillStyle = gr; g.fillRect(x, y1 - hh, w - 1, hh); g.fillStyle = 'rgba(222,186,104,.85)'; for (const f of [0.12, 0.17, 0.8]) g.fillRect(x + 1, y1 - hh + hh * f, w - 3, Math.max(1, S / 340)); if (r() < 0.6) g.fillRect(x + w * 0.22, y1 - hh * 0.72, w * 0.5, hh * 0.13); x += w; } }
  },
  cosas: (g, S) => things(g, S),
  ganchillo: (g, S) => { // encaje de ganchillo
    g.fillStyle = '#B9AD98'; g.fillRect(0, 0, S, S); g.strokeStyle = '#FBF8F0'; g.lineCap = 'round'; const n = 2, q = S / n; g.lineWidth = S / 60;
    wrap9(S, (dx, dy) => { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = (a + 0.5) * q + dx, y = (b + 0.5) * q + dy; for (const R of [0.12, 0.26, 0.42]) { g.beginPath(); g.arc(x, y, q * R, 0, 7); g.stroke(); } for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.283; g.beginPath(); g.moveTo(x + Math.cos(t) * q * 0.12, y + Math.sin(t) * q * 0.12); g.lineTo(x + Math.cos(t) * q * 0.42, y + Math.sin(t) * q * 0.42); g.stroke(); } } for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { g.beginPath(); g.arc(a * q + dx, b * q + dy, q * 0.17, 0, 7); g.stroke(); } });
  },
  canas: (g, S) => { const n = 20; dots(g, S, (u, v) => { const b = v * n, y = b % 1, i = Math.floor(b), kn = ((u * 2 + ((i * 7) % 10) / 10) % 1), k = 0.5 + 0.45 * Math.sqrt(Math.sin(y * 3.1416)); return Math.min(1, (k + (n1(u * 20, v * 200, 20, 200) - 0.5) * 0.12) * (kn < 0.02 ? 0.72 : 1) * (0.9 + ((i * 13) % 7) / 60)); }); },
  // ---- Para las reformas y los muebles de rejilla ----
  ladrillo: (g, S) => { // hiladas a soga, con la junta clara
    const nx = 4, ny = 14, r = rng(61), T = Array.from({ length: nx * ny }, () => [r(), 0.82 + r() * 0.3]);
    dots(g, S, (u, v) => { const b = v * ny, j = Math.floor(b), a = u * nx + (j % 2) * 0.5, i = Math.floor(a) % nx, x = (a % 1) / nx, y = (b % 1) / ny, w = (n1(u * 40, v * 40, 40, 40) - 0.5) * 0.008, e = Math.min(x, 1 / nx - x, y, 1 / ny - y) + w, [t, k] = T[i + j * nx]; if (e < 0.0065) return mix([206, 194, 172], [184, 170, 148], n2(u * 60, v * 60, 60, 60)); const q = k * (0.84 + n3(u * 70, v * 70, 70, 70) * 0.22 + (n1(u * 12, v * 12, 12, 12) - 0.5) * 0.16) * (e < 0.011 ? 0.86 : 1); return mix([184, 104, 74], [160, 82, 58], t).map((c) => Math.min(255, c * q)); });
  },
  espiga: (g, S) => { // tarima en espiga: tablas de 4 × 1
    const n = 16, L = 4, r = rng(67), K = Array.from({ length: 97 }, () => [0.84 + r() * 0.24, r()]);
    dots(g, S, (u, v) => { const X = u * n, Y = v * n, cx = Math.floor(X), cy = Math.floor(Y), d = (((cx - cy) % (2 * L)) + 2 * L) % (2 * L), hor = d < L, k0 = hor ? cx - d : cx, l0 = hor ? cy : cy - (2 * L - 1 - d), a = hor ? X - k0 : Y - l0, b = hor ? Y - cy : X - cx, id = ((((k0 % n) + n) % n) * 7 + (((l0 % n) + n) % n) * 13 + (hor ? 0 : 41)) % 97, [k, w] = K[id]; if (a < 0.035 || a > L - 0.035 || b < 0.05 || b > 0.95) return 0.5; const h = woodAt(((a / L) * 0.3 + w) % 1, (b * 0.07 + w) % 1); return Math.min(1, h * k); });
  },
  hidra3: (g, S) => { // hidráulico de cubos: 7 a lo ancho y 8 hileras, que casan por los bordes
    const w = S / 7, v = S / 8, k = v / 1.5, C = ['#EDE4D0', '#B9785A', '#5D6F73'], P = (c, l) => { g.fillStyle = c; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); }; g.strokeStyle = 'rgba(82,70,56,.55)'; g.lineWidth = Math.max(1, S / 340); g.lineJoin = 'round';
    for (let j = -1; j < 10; j++) for (let i = -1; i < 8; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * w, y = j * v, m = x + w / 2, e = x + w; P(C[0], [[m, y - k], [e, y - k / 2], [m, y], [x, y - k / 2]]); P(C[1], [[x, y - k / 2], [m, y], [m, y + k], [x, y + k / 2]]); P(C[2], [[m, y], [e, y - k / 2], [e, y + k / 2], [m, y + k]]); }
    grain(g, S, 0.13, n1);
  },
  losa: (g, S) => { // azulejo o losa lisa, para teñir
    const n = 4; dots(g, S, (u, v) => { const a = u * n, b = v * n, i = Math.floor(a) * 3 + Math.floor(b) * 7, x = Math.min(a % 1, 1 - (a % 1)), y = Math.min(b % 1, 1 - (b % 1)), e = Math.min(x, y); if (e < 0.014) return 0.72; const k = 0.95 + ((i * 37) % 11) / 260 + (n1(u * 9 + i, v * 9, 9, 9) - 0.5) * 0.05; return Math.min(1, k * (e < 0.04 ? 0.94 + (e - 0.014) * 2.3 : 1)); });
  },
  estuco: (g, S) => dots(g, S, (u, v) => { const w = n1(u * 4, v * 4, 4, 4) * 0.5 + n2(u * 9, v * 9, 9, 9) * 0.3 + n3(u * 23, v * 23, 23, 23) * 0.2, k = Math.abs(((w * 5 + u) % 1) - 0.5) * 2; return 0.82 + w * 0.2 + (k > 0.93 ? 0.035 : 0) + (n1(u * 80, v * 80, 80, 80) - 0.5) * 0.02; }),
  papel2: (g, S) => { // papel de ramas y flores menudas
    g.fillStyle = '#F4F2EC'; g.fillRect(0, 0, S, S); const rama = (x0, y0, s) => wrap9(S, (dx, dy) => { g.save(); g.translate(x0 * S + dx, y0 * S + dy); g.scale(s * S, S); g.strokeStyle = 'rgba(96,104,92,.6)'; g.lineWidth = 0.006; g.beginPath(); g.moveTo(0, 0.25); g.bezierCurveTo(0.14, 0.12, -0.12, -0.02, 0.03, -0.24); g.stroke(); for (const [x, y, a, l] of [[0.05, 0.16, -0.5, 1], [-0.05, 0.06, 3.7, 1], [0.03, 0.02, -0.7, 0.9], [-0.06, -0.07, 3.9, 0.85], [0.05, -0.12, -0.8, 0.8]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(104,122,98,.55)'; g.beginPath(); g.ellipse(0.045 * l, 0, 0.045 * l, 0.017 * l, 0, 0, 7); g.fill(); g.restore(); } g.restore(); flower(g, x0 * S + dx + s * S * 0.03, y0 * S + dy - S * 0.25, S * 0.036, 0xB98A84, 0xE9DAB0, 6, 0.3); flower(g, x0 * S + dx - s * S * 0.12, y0 * S + dy - S * 0.01, S * 0.024, 0xC7A08E, 0xF1E6C6, 5, 0.9); flower(g, x0 * S + dx + s * S * 0.13, y0 * S + dy + S * 0.1, S * 0.02, 0xA9A6B8, 0xF1E6C6, 5, 0.2); });
    rama(0.26, 0.3, 1); rama(0.76, 0.8, -1);
  },
  azulejo2: (g, S) => { // azulejo de estrella, azul y blanco
    const n = 4, q = S / n; g.fillStyle = '#F5F3EA'; g.fillRect(0, 0, S, S);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { g.save(); g.translate((a + 0.5) * q, (b + 0.5) * q); g.scale(q, q); g.strokeStyle = g.fillStyle = '#2B5F97'; g.lineWidth = 0.035; g.beginPath(); for (let i = 0; i <= 16; i++) { const t = (i / 16) * 6.2832, r = i % 2 ? 0.17 : 0.34; g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.rotate((i * Math.PI) / 2); g.beginPath(); g.moveTo(0.5, 0.5); g.lineTo(0.27, 0.5); g.quadraticCurveTo(0.3, 0.3, 0.5, 0.27); g.fill(); g.fillStyle = '#7FA6C9'; g.beginPath(); g.ellipse(0.42, 0, 0.05, 0.075, 0, 0, 7); g.fill(); g.fillStyle = '#2B5F97'; g.restore(); } g.beginPath(); g.arc(0, 0, 0.1, 0, 7); g.fill(); g.fillStyle = '#E2B34C'; g.beginPath(); g.arc(0, 0, 0.05, 0, 7); g.fill(); g.restore(); g.strokeStyle = 'rgba(80,76,66,.5)'; g.lineWidth = Math.max(1, S / 300); g.strokeRect(a * q, b * q, q, q); }
    grain(g, S, 0.07, n1);
  },
  rejilla: (g, S) => { // rejilla de Viena
    g.fillStyle = '#6B4F30'; g.fillRect(0, 0, S, S); const n = 4, q = S / n, raya = (x0, y0, x1, y1, w) => { for (const [c, k] of [['#A88656', 1.25], ['#EBD3A2', 0.8]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
    for (let i = -n; i <= 2 * n; i++) { raya(i * q, 0, i * q + S, S, q * 0.15); raya((i + 0.5) * q, 0, (i + 0.5) * q - S, S, q * 0.15); } for (let i = 0; i <= n; i++) for (const d of [-0.1, 0.1]) { raya((i + 0.25 + d) * q, 0, (i + 0.25 + d) * q, S, q * 0.11); raya(0, (i + 0.25 + d) * q, S, (i + 0.25 + d) * q, q * 0.11); }
  },
};

// Dibujos sueltos (esferas de reloj, teclas, dial…). Cada uno en su recuadro de una rejilla de 4 × 4
export const COSA = { reloj: [0, 0], reloj2: [1, 0], dial: [2, 0], piano: [3, 0], disco: [0, 1], calendario: [1, 1], tele: [2, 1], plato: [3, 1], plato2: [0, 2], plato3: [1, 2], ajedrez: [2, 2], costura: [3, 2], abanico: [0, 3], partitura: [1, 3], azulejoSanto: [2, 3], mapa: [3, 3] };
function things(g, S) {
  const q = S / 4, at = (k, fn) => { g.save(); g.translate(COSA[k][0] * q, COSA[k][1] * q); g.beginPath(); g.rect(0, 0, q, q); g.clip(); g.scale(q, q); fn(); g.restore(); };
  const fill = (c, x = 0, y = 0, w = 1, hh = 1) => { g.fillStyle = c; g.fillRect(x, y, w, hh); }, disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, ring = (x, y, r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const txt = (s, x, y, h, c, f = 'Georgia,serif', al = 'center') => { g.fillStyle = c; g.save(); g.translate(x, y); g.scale(h / 40, h / 40); g.font = `bold 40px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
  const clock = (bg, ink, roman) => { fill(bg); ring(0.5, 0.5, 0.47, 0.03, '#8A6A35'); for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, r1 = i % 5 ? 0.415 : 0.4; g.strokeStyle = ink; g.lineWidth = i % 5 ? 0.005 : 0.012; g.beginPath(); g.moveTo(0.5 + Math.sin(a) * r1, 0.5 - Math.cos(a) * r1); g.lineTo(0.5 + Math.sin(a) * 0.435, 0.5 - Math.cos(a) * 0.435); g.stroke(); } const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; txt(roman ? R[i] : String(i || 12), 0.5 + Math.sin(a) * 0.325, 0.5 - Math.cos(a) * 0.325, roman ? 0.1 : 0.12, ink); } };
  at('reloj', () => clock('#F6F0DF', '#2B2320', true)); at('reloj2', () => clock('#FBFAF5', '#27313A', false));
  at('dial', () => { fill('#E9C983'); const gr = g.createLinearGradient(0, 0, 0, 1); gr.addColorStop(0, '#F5DFA6'); gr.addColorStop(1, '#D9A84E'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); for (let k = 0; k < 4; k++) { g.fillStyle = '#5A3A1C'; g.fillRect(0.06, 0.2 + k * 0.2, 0.88, 0.008); for (let i = 0; i < 23; i++) g.fillRect(0.06 + i * 0.04, 0.17 + k * 0.2, 0.005, i % 4 ? 0.03 : 0.06); } ['MADRID', 'SEVILLA', 'PARÍS', 'ROMA', 'LISBOA', 'LONDRES', 'MILÁN', 'CÁDIZ'].forEach((s, i) => txt(s, 0.16 + (i % 4) * 0.23, 0.28 + Math.floor(i / 4) * 0.2 + (i % 2) * 0.2, 0.055, '#5A3A1C', 'sans-serif')); fill('#B3261E', 0.56, 0.08, 0.012, 0.84); });
  at('piano', () => { fill('#F7F3E8'); for (let i = 0; i <= 14; i++) fill('#8E877A', i / 14 - 0.003, 0, 0.006, 1); for (let i = 0; i < 14; i++) if (![2, 6].includes(i % 7)) fill('#17120F', (i + 0.7) / 14, 0, 0.6 / 14, 0.62); });
  at('disco', () => { fill('#14110F'); for (let r = 0.18; r < 0.49; r += 0.012) ring(0.5, 0.5, r, 0.003, 'rgba(255,255,255,.12)'); disc(0.5, 0.5, 0.16, '#A83226'); ring(0.5, 0.5, 0.13, 0.006, '#E9C983'); txt('ZARZUELA', 0.5, 0.44, 0.045, '#F4E3B8', 'sans-serif'); disc(0.5, 0.5, 0.014, '#D9D3C6'); });
  at('calendario', () => { fill('#FBF8F0'); fill('#2F5E46', 0, 0, 1, 0.42); fill('#E7B04A', 0, 0.3, 1, 0.12); disc(0.78, 0.12, 0.06, '#F7E2A0'); g.fillStyle = '#F4F0E7'; for (const [x, w, hh] of [[0.1, 0.16, 0.1], [0.28, 0.2, 0.14], [0.5, 0.14, 0.09]]) g.fillRect(x, 0.3 - hh, w, hh); fill('#D2C29F', 0.38, 0.05, 0.07, 0.25); for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const n = r * 7 + c + 1; if (n <= 31) txt(String(n), 0.1 + c * 0.133, 0.52 + r * 0.1, 0.065, c === 6 ? '#B3261E' : '#33302C', 'sans-serif'); } });
  at('tele', () => { const gr = g.createRadialGradient(0.42, 0.38, 0.05, 0.5, 0.5, 0.7); gr.addColorStop(0, '#5E6A68'); gr.addColorStop(1, '#252B2B'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const plate = (bg, a, b, c, kind) => { fill(bg); disc(0.5, 0.5, 0.49, '#F4EEDD'); ring(0.5, 0.5, 0.465, 0.035, a); ring(0.5, 0.5, 0.33, 0.012, a); for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283; disc(0.5 + Math.cos(t) * 0.395, 0.5 + Math.sin(t) * 0.395, 0.026, i % 2 ? b : c); } g.save(); g.translate(0.5, 0.5); if (kind === 0) { g.scale(0.001, 0.001); flower(g, 0, 0, 190, parseInt(b.slice(1), 16), parseInt(c.slice(1), 16), 8); g.restore(); } else if (kind === 1) { g.fillStyle = a; g.beginPath(); g.ellipse(0, 0.03, 0.17, 0.1, -0.2, 0, 7); g.fill(); disc(0.15, -0.08, 0.06, a); g.fillStyle = b; g.beginPath(); g.moveTo(0.2, -0.08); g.lineTo(0.27, -0.06); g.lineTo(0.2, -0.05); g.fill(); g.beginPath(); g.ellipse(-0.03, 0.02, 0.1, 0.05, 0.4, 0, 7); g.fill(); g.fillRect(-0.02, 0.12, 0.012, 0.1); g.fillRect(0.04, 0.12, 0.012, 0.1); g.restore(); } else { g.fillStyle = b; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.08, -0.12, 0, -0.27); g.quadraticCurveTo(-0.08, -0.12, 0, 0); g.fill(); } disc(0, 0, 0.05, c); g.restore(); } };
  at('plato', () => plate('#F4EEDD', '#23598C', '#23598C', '#D79B2B', 0)); at('plato2', () => plate('#F4EEDD', '#2F7A56', '#D79B2B', '#23598C', 1)); at('plato3', () => plate('#F4EEDD', '#A84E3A', '#23598C', '#D79B2B', 2));
  at('ajedrez', () => { fill('#5B3A22'); for (let i = 0; i < 64; i++) fill((i + Math.floor(i / 8)) % 2 ? '#3B2416' : '#D9B98A', 0.06 + (i % 8) * 0.11, 0.06 + Math.floor(i / 8) * 0.11, 0.11, 0.11); });
  at('costura', () => { fill('#17130F'); g.strokeStyle = '#D9A94A'; g.lineWidth = 0.02; g.strokeRect(0.04, 0.2, 0.92, 0.6); txt('LA SIERRA', 0.5, 0.5, 0.17, '#E3B85A'); });
  at('abanico', () => { fill('#F3ECDC'); const C = ['#7B2430', '#8E2D3A']; g.save(); g.translate(0.5, 0.86); for (let i = 0; i < 22; i++) { const a = -Math.PI + (i / 22) * Math.PI, b = a + Math.PI / 22; g.fillStyle = C[i % 2]; g.beginPath(); g.moveTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2); g.lineTo(Math.cos(a) * 0.47, Math.sin(a) * 0.47); g.lineTo(Math.cos(b) * 0.47, Math.sin(b) * 0.47); g.lineTo(Math.cos(b) * 0.2, Math.sin(b) * 0.2); g.fill(); g.strokeStyle = '#4A2F1C'; g.lineWidth = 0.008; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 0.22, Math.sin(a) * 0.22); g.stroke(); } g.scale(0.001, 0.001); for (const [x, y, r] of [[0, -340, 70], [-210, -260, 50], [210, -260, 50]]) flower(g, x, y, r, 0xF1D9C6, 0xE3B85A, 6); g.restore(); });
  at('partitura', () => { fill('#FBF7EA'); for (let k = 0; k < 5; k++) { for (let l = 0; l < 5; l++) fill('#4A443C', 0.08, 0.12 + k * 0.17 + l * 0.018, 0.84, 0.004); for (let i = 0; i < 9; i++) { const x = 0.17 + i * 0.085, y = 0.12 + k * 0.17 + ((i * 7 + k * 5) % 9) * 0.009; disc(x, y, 0.013, '#26211C'); fill('#26211C', x + 0.009, y - 0.06, 0.005, 0.06); } } });
  at('azulejoSanto', () => { fill('#F6F1E0'); fill('#23598C', 0, 0, 1, 0.07); fill('#23598C', 0, 0.93, 1, 0.07); fill('#23598C', 0, 0, 0.07, 1); fill('#23598C', 0.93, 0, 0.07, 1); g.strokeStyle = '#D79B2B'; g.lineWidth = 0.02; g.strokeRect(0.11, 0.11, 0.78, 0.78); const p = (y) => txt('✿', 0.5, y, 0.12, '#A84E3A'); txt('BIENVENIDOS', 0.5, 0.42, 0.105, '#1F4A78'); txt('A ESTA CASA', 0.5, 0.58, 0.09, '#1F4A78'); p(0.25); p(0.77); for (let i = 1; i < 3; i++) { fill('rgba(90,80,70,.35)', i / 3, 0, 0.005, 1); fill('rgba(90,80,70,.35)', 0, i / 3, 1, 0.005); } });
  at('mapa', () => { fill('#E9D9B4'); g.fillStyle = '#C9B07A'; g.beginPath(); g.moveTo(0.15, 0.3); g.quadraticCurveTo(0.3, 0.15, 0.55, 0.2); g.quadraticCurveTo(0.9, 0.2, 0.85, 0.45); g.quadraticCurveTo(0.8, 0.75, 0.5, 0.78); g.quadraticCurveTo(0.2, 0.85, 0.16, 0.6); g.fill(); g.strokeStyle = '#7A5A32'; g.lineWidth = 0.008; g.stroke(); g.strokeStyle = '#6F93A0'; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0.8, 0.35); g.quadraticCurveTo(0.6, 0.45, 0.45, 0.52); g.quadraticCurveTo(0.3, 0.62, 0.28, 0.8); g.stroke(); txt('ANDALUCÍA', 0.5, 0.36, 0.08, '#5A3A1C'); });
}

let TEX = null;
// Devuelve la textura de capas. Se hace una sola vez; paso(hecho, total) permite ir dibujando poco a poco
export async function texturas(size = 512, paso = null) {
  if (TEX) return TEX;
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(size * size * 4 * DEF.length);
  let t0 = performance.now();
  for (let i = 0; i < DEF.length; i++) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; DRAW[DEF[i][0]](g, size);
    data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4);
    if (paso && performance.now() - t0 > 24) { paso(i + 1, DEF.length); await new Promise((r) => setTimeout(r, 0)); t0 = performance.now(); }
  }
  if (TEX) return TEX;
  const t = new THREE.DataArrayTexture(data, size, size, DEF.length);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  TEX = t; return t;
}
// Para pruebas: una capa como lienzo
export function capa(k, size = 512) { const c = document.createElement('canvas'); c.width = c.height = size; DRAW[k](c.getContext('2d'), size); return c; }
