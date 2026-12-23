// La cabalgata de Reyes: por dónde pasa, las carrozas y quién va en ellas, y los caramelos que tiran.
// La monta js/pueblo-fiestas.js. El recorrido sale de las calles que haya: si se puede, da la vuelta a unas manzanas y no para.
import * as THREE from './lib/three.min.js';
import { N, CELL } from './pueblo-datos.js';
import { cellX, toCell, hash2 } from './pueblo-terreno.js';
import { Builder } from './pueblo-modelos.js';
import { crearLuces, crearCharco, estrella } from './pueblo-luces.js';
import { crearManchas } from './gente-lejos.js';
import { SEQUITO, publico } from './gente-fiestas.js';

const PI = Math.PI, NO = { noao: true }, U = 10; // metros por unidad: las personas van en metros
const VEL = 0.09, HUECO = 0.98, EJE = 0.16, PASO = 0.025; // unidades por segundo · entre una carroza y la siguiente · de su centro a cada eje · entre puntos del recorrido
const lim = (x, a, b) => (x < a ? a : x > b ? b : x);

// ---------------- El recorrido ----------------
const viene = new Int32Array(N * N), lejos = new Int32Array(N * N), rama = new Int32Array(N * N), cola = new Int32Array(N * N);
// Desde una casilla, las demás por orden de cercanía. rama: por cuál de sus vecinas se llega
function extiende(map, a) {
  viene.fill(-1); let q = 0, n = 0; cola[n++] = a; viene[a] = a; lejos[a] = 0; rama[a] = -1;
  while (q < n) { const c = cola[q++], X = c % N; for (const d of [1, N, -1, -N]) { if ((d === 1 && X === N - 1) || (d === -1 && !X)) continue; const j = c + d; if (j < 0 || j >= N * N || viene[j] >= 0 || map[j] >= 0) continue; viene[j] = c; lejos[j] = lejos[c] + 1; rama[j] = c === a ? j : rama[c]; cola[n++] = j; } }
  return n;
}
const vuelve = (i, a) => { const L = [i]; while (i !== a) L.push((i = viene[i])); return L; }; // de i hasta a
// Las casillas por las que pasa y si da la vuelta entera. Prefiere una vuelta de unas 56 que pase por delante del belén
function camino(map, x0, z0) {
  const X0 = toCell(x0), Z0 = toCell(z0), cerca = []; for (let y = Math.max(0, Z0 - 7); y <= Math.min(N - 1, Z0 + 7); y++) for (let x = Math.max(0, X0 - 7); x <= Math.min(N - 1, X0 + 7); x++) if (map[y * N + x] < 0) cerca.push([Math.hypot(cellX(x) - x0, cellX(y) - z0) / CELL, y * N + x]);
  cerca.sort((a, b) => a[0] - b[0]); let m = null, linea = null;
  for (const [d, a] of cerca.slice(0, 14)) {
    const n = extiende(map, a);
    for (let k = 0; k < n; k++) { const i = cola[k]; for (const e of [1, N]) { // las dos ramas que se juntan en i cierran una vuelta
      const j = i + e; if (j >= N * N || (e === 1 && j % N === 0) || map[j] >= 0 || viene[j] < 0 || viene[i] === j || viene[j] === i || rama[i] === rama[j] || i === a || j === a) continue;
      const largo = lejos[i] + lejos[j] + 1; if (largo < 26 || largo > 100) continue; const pega = Math.abs(largo - 56) * 0.5 + d * 2.2; if (m && pega >= m.pega) continue;
      const L = [...vuelve(i, a).reverse(), ...vuelve(j, a)]; L.pop(); let area = 0, giros = 0; for (let q = 0; q < L.length; q++) { const p = L[q], s = L[(q + 1) % L.length], t = L[(q + 2) % L.length]; area += (p % N) * Math.floor(s / N) - (s % N) * Math.floor(p / N); if (s - p !== t - s) giros++; }
      if (Math.abs(area) / 2 < L.length * 1.1) continue; const v = pega + giros * 1.2; if (!m || v < m.pega) m = { pega: v, L, cerrado: true, en: 0 }; // la que vuelve por la calle de al lado no vale
    } }
    if (!m) { let p = -1, s = -1; for (let k = n - 1; k > 0; k--) { const i = cola[k]; if (p < 0) p = i; else if (rama[i] !== rama[p]) { s = i; break; } } if (p < 0) continue; const A = vuelve(p, a), B = s < 0 ? [] : vuelve(s, a).reverse().slice(1), v = -Math.min(90, A.length + B.length) + d * 2; if (!linea || v < linea.pega) linea = { pega: v, L: [...A, ...B], cerrado: false, en: A.length - 1 }; }
  }
  if (m) return m; if (!linea || linea.L.length < 9) return null; if (linea.L.length > 90) { const de = lim(linea.en - 45, 0, linea.L.length - 90); linea.L = linea.L.slice(de, de + 90); linea.en -= de; } return linea;
}
// De casillas a una línea suave, con un punto cada PASO
function traza(C, suelo) {
  const { L, cerrado } = C, n = L.length, P = L.map((i) => [cellX(i % N), cellX(Math.floor(i / N))]), Q = [], medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let en = 0;
  for (let i = 0; i < n; i++) { const c = P[i], a = cerrado || i ? medio(P[(i + n - 1) % n], c) : c, b = cerrado || i < n - 1 ? medio(c, P[(i + 1) % n]) : c; for (let k = 0; k < 10; k++) { const t = k / 10, u = 1 - t; if (i === C.en && k === 5) en = Q.length; Q.push([a[0] * u * u + c[0] * 2 * u * t + b[0] * t * t, a[1] * u * u + c[1] * 2 * u * t + b[1] * t * t]); } }
  Q.push(cerrado ? Q[0] : P[n - 1]); const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const largo = S[S.length - 1], m = Math.round(largo / PASO), X = new Float32Array(m + 1), Y = new Float32Array(m + 1), Z = new Float32Array(m + 1); let j = 0; for (let i = 0; i <= m; i++) { const s = (i / m) * largo; while (j < Q.length - 2 && S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1); X[i] = Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t; Z[i] = Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t; }
  const alto = [...X].map((x, i) => suelo(x, Z[i])); for (let i = 0; i <= m; i++) { let y = 0; for (let k = -3; k <= 3; k++) y += alto[cerrado ? (i + k + m) % m : lim(i + k, 0, m)]; Y[i] = y / 7; }
  const en1 = (s, r) => { s = cerrado ? ((s % largo) + largo) % largo : lim(s, 0, largo); const f = (s / largo) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i; r.x = X[i] + (X[i + 1] - X[i]) * t; r.y = Y[i] + (Y[i + 1] - Y[i]) * t; r.z = Z[i] + (Z[i + 1] - Z[i]) * t; return r; };
  return { largo, cerrado, en: S[en], punto: en1, celdas: new Set(L) };
}

// ---------------- Las carrozas ----------------
// En unidades del pueblo (0,1 = 1 m), con el frente hacia +Z. Van de 0,26 de ancho por 0,54 de largo, y no llegan a los arcos de las calles
const ORO = 0xD9A933, ORO2 = 0xB98A26, CREMA = 0xEFE6D2, PISO = 0.082, ESTRADO = 0.113, A = 0.12, L = 0.26; // alto del piso y del estrado · medio ancho y medio largo
const REGIAS = [
  { nombre: 'estrella', c: 0x22386B, c2: 0x9FB6DC, luz: 3 }, { nombre: 'Melchor', c: 0x2B4C9B, c2: 0xE3C15A, luz: 0 }, { nombre: 'Gaspar', c: 0x1E6B47, c2: 0xE3C15A, luz: 6 }, { nombre: 'Baltasar', c: 0x7E1F45, c2: 0xE08A3A, luz: 5 },
];
// lite: 1, para verla desde lejos; 0, normal; -1, de cerca y con calidad
function carroza(i, lite) {
  const R = REGIAS[i], b = new Builder(90 + i, lite), T = []; b.liso = true; b.ao = 0.02; const luz = (p, q, comba = 0, k = R.luz, junto = 0) => T.push([p, q, comba, k, junto]);
  // Faldón con ondas, piso y galón dorado
  b.box(A * 2 - 0.012, PISO - 0.012, L * 2 - 0.012, 0, 0.004, 0, R.c, NO); b.box(A * 2 + 0.012, 0.009, L * 2 + 0.012, 0, PISO - 0.009, 0, ORO, NO); b.box(A * 2 - 0.004, 0.002, L * 2 - 0.004, 0, PISO, 0, i ? 0x8E2A34 : 0x2F4A86, NO); b.box(A * 2, 0.007, L * 2, 0, 0.004, 0, ORO2, NO);
  const onda = (x, z, r, ry, c) => b.sph(r, 12, 8, x, PISO - 0.008, z, c, { noao: true, half: 1, sx: 1.08, sy: 1.15, sz: 0.13, ry, rz: PI });
  for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) { const z = -L + (k + 0.5) * ((L * 2) / 7); onda(s * (A - 0.004), z, 0.034, PI / 2, k % 2 ? R.c2 : CREMA); b.ico(0.0055, s * (A + 0.003), PISO - 0.013, z + L / 7, ORO, NO); } for (let k = 0; k < 3; k++) onda((k - 1) * 0.078, s * (L - 0.004), 0.036, 0, k % 2 ? CREMA : R.c2); luz([s * (A + 0.009), PISO - 0.004, -L], [s * (A + 0.009), PISO - 0.004, L]); luz([-A, PISO - 0.004, s * (L + 0.009)], [A, PISO - 0.004, s * (L + 0.009)]); }
  // Barandilla dorada por delante y por los lados, hasta el estrado
  const palo = (x, z) => { b.cyl(0.0028, 0.0034, 0.036, 6, x, PISO, z, ORO, NO); b.ico(0.0048, x, PISO + 0.039, z, ORO, NO); }; for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) palo(s * (A - 0.008), -0.02 + k * 0.053); palo(s * 0.04, L - 0.01); b.cbox(0.005, 0.005, 0.268, s * (A - 0.008), PISO + 0.034, 0.114, ORO, NO); } b.cbox(A * 2 - 0.016, 0.005, 0.005, 0, PISO + 0.034, L - 0.01, ORO, NO);
  // Mascarón: una venera
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.36; b.sph(0.03, 10, 6, Math.sin(a) * 0.026, PISO - 0.026 + Math.cos(a) * 0.026, L + 0.006, k % 2 ? ORO : 0xF0CC62, { noao: true, sx: 0.3, sy: 1, sz: 0.35, rz: -a }); } b.sph(0.008, 12, 8, 0, PISO - 0.02, L + 0.012, R.c2, NO);
  // Estrado con dos escalones y alfombra
  b.box(0.2, ESTRADO - PISO, 0.18, 0, PISO, -0.155, CREMA, NO); b.box(0.206, 0.005, 0.186, 0, ESTRADO - 0.0062, -0.155, ORO, NO); b.box(0.12, 0.017, 0.03, 0, PISO, -0.052, CREMA, NO); b.box(0.06, 0.0015, 0.17, 0, ESTRADO, -0.15, R.c, NO); b.box(0.05, 0.0015, 0.03, 0, PISO + 0.017, -0.052, R.c, NO);
  // Regalos, con su lazo
  const caja = (x, y, z, w, h, d, c, lazo, ry) => { b.push(x, y, z, ry); b.box(w, h, d, 0, 0, 0, c, NO); b.box(w * 0.16, h + 0.0012, d + 0.0012, 0, 0, 0, lazo, NO); b.box(w + 0.0012, h + 0.0012, d * 0.16, 0, 0, 0, lazo, NO); for (const s of [-1, 1]) b.sph(w * 0.17, 8, 6, s * w * 0.15, h + w * 0.08, 0, lazo, { noao: true, sy: 0.6, sz: 0.5, rz: s * 0.5 }); b.pop(); };
  const C = [0xC23A3A, 0x2F6FA8, 0x3B8A5A, 0xE0B040, 0x8A4FA0, 0xE8E0D0, 0xD9698A]; if (i) { caja(0, PISO, 0.07, 0.05, 0.036, 0.045, C[i], C[5], 0.3); caja(-0.03, PISO, 0.125, 0.036, 0.028, 0.034, C[(i + 2) % 7], C[3], -0.4); caja(0.034, PISO, 0.12, 0.034, 0.042, 0.03, C[(i + 4) % 7], C[5], 0.2); caja(0.004, PISO + 0.036, 0.072, 0.03, 0.022, 0.028, C[(i + 1) % 7], C[3], 0.9); for (const s of [-1, 1]) caja(s * 0.075, ESTRADO, -0.215, 0.034, 0.03 + s * 0.006, 0.034, C[(i + 3 + s) % 7], C[5], s * 0.4); }
  if (i) { // Trono
    const z = -0.15; b.box(0.058, 0.04, 0.05, 0, ESTRADO, z, ORO2, NO); b.box(0.05, 0.004, 0.046, 0, ESTRADO + 0.04, z + 0.002, R.c, NO); b.box(0.062, 0.115, 0.009, 0, ESTRADO, z - 0.029, ORO, NO); b.box(0.046, 0.07, 0.004, 0, ESTRADO + 0.044, z - 0.0235, R.c, NO); b.cyl(0.031, 0.031, 0.009, 18, 0, ESTRADO + 0.115, z - 0.029, ORO, { noao: true, rx: PI / 2, center: true }); b.sph(0.009, 10, 8, 0, ESTRADO + 0.15, z - 0.029, R.c2, NO);
    for (const s of [-1, 1]) { b.box(0.006, 0.02, 0.044, s * 0.031, ESTRADO + 0.04, z, ORO, NO); b.cyl(0.0045, 0.0045, 0.05, 8, s * 0.031, ESTRADO + 0.062, z, 0xF0CC62, { noao: true, rx: PI / 2, center: true }); b.cone(0.006, 0.02, 8, s * 0.028, ESTRADO + 0.115, z - 0.029, 0xF0CC62, NO); }
  }
  if (i === 0) { // La Estrella de Oriente, con su cola, sobre un cielo de nubes
    for (const [x, y, z, r] of [[-0.06, 0.02, -0.17, 0.05], [0.055, 0.02, -0.19, 0.056], [0, 0.03, -0.13, 0.05], [-0.075, 0.01, -0.09, 0.034], [0.075, 0.01, -0.1, 0.036], [0, 0.02, -0.225, 0.04]]) b.sph(r, 14, 10, x, ESTRADO + y - 0.012, z, 0xDDE6F2, { noao: true, sy: 0.62 });
    b.cyl(0.004, 0.005, 0.1, 8, 0, ESTRADO + 0.02, -0.16, ORO2, NO); const y = 0.252, e = 0.07; for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const p = (j) => { const a = PI / 2 + (j * PI) / 5, r = j % 2 ? e * 0.42 : e; return [Math.cos(a) * r, y + Math.sin(a) * r, -0.16]; }; b.tri([0, y, -0.16 + s * 0.016], p(k), p(k + 1), k % 2 ? 0xF4D274 : 0xE6B63C, [0, y, -0.16], NO); }
    for (const s of [-1, 1]) for (const [x1, y1, x2, y2, co, k] of estrella(0, y, e + 0.004, 4)) luz([x1, y1, -0.16 + s * 0.012], [x2, y2, -0.16 + s * 0.012], co, k, 1);
    for (const [x, z, h, k] of [[-0.03, -0.25, 0.14, 0], [0, -0.262, 0.15, 3], [0.03, -0.25, 0.14, 0], [-0.075, -0.24, 0.12, 3], [0.075, -0.24, 0.12, 3]]) luz([x * 0.2, y - 0.01, -0.175], [x * 1.4, h - 0.02, z], 0.012, k, 1); // delante, más nubes y unas estrellas pequeñas en sus varas
    for (const [x, z, r] of [[-0.03, 0.2, 0.026], [0.012, 0.215, 0.03], [0.05, 0.195, 0.022], [-0.04, 0.09, 0.024], [0.03, 0.1, 0.028], [0.06, 0.07, 0.02], [-0.005, 0.075, 0.03]]) b.sph(r, 14, 10, x, PISO + r * 0.3, z, 0xDDE6F2, { noao: true, sy: 0.66 });
    for (const [x, z, h, r] of [[-0.02, 0.2, 0.075, 0.017], [0.035, 0.205, 0.1, 0.02], [0.012, 0.085, 0.12, 0.024]]) { b.cyl(0.0014, 0.0018, h, 6, x, PISO, z, ORO2, NO); const y = PISO + h + r * 0.6, p = (j) => { const a = PI / 2 + (j * PI) / 5, q = j % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; }; for (const s of [-1, 1]) for (let k = 0; k < 10; k++) b.tri([x, y, z + s * 0.005], p(k), p(k + 1), k % 2 ? 0xF4D274 : 0xE6B63C, [x, y, z], NO); }
  } else if (i === 1) { // Melchor: un castillo de torres almenadas
    for (const s of [-1, 1]) { const x = s * 0.078; b.cyl(0.024, 0.026, 0.15, 14, x, ESTRADO, -0.222, 0xD8CDB4, NO); b.cyl(0.029, 0.026, 0.012, 14, x, ESTRADO + 0.145, -0.222, ORO, NO); for (let k = 0; k < 7; k++) { const a = (k / 7) * PI * 2; b.cbox(0.011, 0.014, 0.008, x + Math.sin(a) * 0.024, ESTRADO + 0.163, -0.222 + Math.cos(a) * 0.024, 0xD8CDB4, { noao: true, ry: a }); } b.cone(0.022, 0.05, 14, x, ESTRADO + 0.156, -0.222, R.c, NO); b.ico(0.004, x, ESTRADO + 0.208, -0.222, ORO, NO); for (const h of [0.05, 0.1]) b.cbox(0.009, 0.02, 0.004, x, ESTRADO + h, -0.197, 0, { glow: true }); luz([x - 0.02, ESTRADO + 0.15, -0.195], [x + 0.02, ESTRADO + 0.15, -0.195], 0, 4, 1); }
    b.box(0.12, 0.13, 0.018, 0, ESTRADO, -0.228, 0xCDC1A6, NO); for (let k = 0; k < 5; k++) b.cbox(0.014, 0.014, 0.018, -0.048 + k * 0.024, ESTRADO + 0.137, -0.228, 0xD8CDB4, NO); luz([-0.055, ESTRADO + 0.145, -0.215], [0.055, ESTRADO + 0.145, -0.215], 0.03, 0);
  } else if (i === 2) { // Gaspar: un templete con cúpula
    const y = ESTRADO + 0.165; for (const s of [-1, 1]) for (const z of [-0.232, -0.078]) { b.cyl(0.0055, 0.0065, 0.165, 10, s * 0.09, ESTRADO, z, CREMA, NO); b.cbox(0.018, 0.007, 0.018, s * 0.09, ESTRADO + 0.004, z, ORO, NO); b.cbox(0.018, 0.007, 0.018, s * 0.09, y - 0.004, z, ORO, NO); } b.box(0.202, 0.01, 0.176, 0, y, -0.155, ORO, NO); b.sph(0.078, 20, 10, 0, y + 0.008, -0.155, R.c, { noao: true, half: 1, sx: 1.2, sy: 0.62 }); for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, q = []; for (let h = 0; h < 5; h++) { const t = (h / 4) * PI * 0.46; q.push([Math.sin(a) * Math.cos(t) * 0.0955, y + 0.01 + Math.sin(t) * 0.05, -0.155 + Math.cos(a) * Math.cos(t) * 0.0795]); } for (let h = 0; h < 4; h++) if (k % 2) luz(q[h], q[h + 1], 0, 4, 1); }
    b.cone(0.007, 0.03, 10, 0, y + 0.052, -0.155, ORO, NO); b.sph(0.007, 10, 8, 0, y + 0.058, -0.155, 0xF0CC62, NO); for (const z of [-0.24, -0.068]) { luz([-0.095, y - 0.002, z], [0, y - 0.002, z], 0.022, 0); luz([0, y - 0.002, z], [0.095, y - 0.002, z], 0.022, 0); } for (const s of [-1, 1]) luz([s * 0.1, y - 0.002, -0.235], [s * 0.1, y - 0.002, -0.075], 0.022, 0);
  } else { // Baltasar: dos palmeras y una jaima
    for (const s of [-1, 1]) { const x = s * 0.092; let px = x, py = ESTRADO; for (let k = 0; k < 8; k++) { b.cyl(0.006, 0.0085, 0.024, 9, px, py, -0.225, k % 2 ? 0x8A623C : 0x74502F, { noao: true, rz: s * 0.05 * k * 0.4 }); py += 0.0205; px -= s * 0.0005 * k; }
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + s; let q = [px, py, -0.225]; for (let h = 1; h <= 4; h++) { const t = h / 4, r = t * 0.064, y = py + 0.02 * Math.sin(t * PI * 0.8) - t * t * 0.028, p = [px + Math.sin(a) * r, y, -0.225 + Math.cos(a) * r], w = 0.011 * (1 - t * 0.75), n = [Math.cos(a) * w, 0, -Math.sin(a) * w]; for (const f of [-1, 1]) b.quad(q, [q[0] + n[0] * f * 1.2, q[1] - 0.004, q[2] + n[2] * f * 1.2], [p[0] + n[0] * f, p[1] - 0.006, p[2] + n[2] * f], p, k % 2 ? 0x3E7A3C : 0x2F6632, [px, py - 0.2, -0.225], NO); q = p; } } for (let k = 0; k < 4; k++) b.sph(0.0065, 8, 6, px + Math.cos(k * 1.6) * 0.011, py - 0.007, -0.225 + Math.sin(k * 1.6) * 0.011, 0xC8762A, NO); luz([px + s * 0.008, ESTRADO + 0.01, -0.215], [px + s * 0.008, py, -0.215], 0, 4, 1); }
    const y = ESTRADO + 0.15; for (let k = 0; k < 8; k++) { const x = -0.064 + k * 0.016; b.cbox(0.0162, 0.15, 0.006, x + 0.008, ESTRADO + 0.075, -0.24, k % 2 ? R.c2 : R.c, NO); } b.cbox(0.136, 0.008, 0.01, 0, y, -0.24, ORO, NO); luz([-0.066, y + 0.002, -0.232], [0, y + 0.002, -0.232], 0.026, 0); luz([0, y + 0.002, -0.232], [0.066, y + 0.002, -0.232], 0.026, 0); for (const s of [-1, 1]) { b.cyl(0.011, 0.007, 0.03, 10, s * 0.05, PISO, 0.19, ORO, NO); b.sph(0.0085, 10, 8, s * 0.05, PISO + 0.034, 0.19, 0xE8A23A, NO); }
  }
  return { geo: b.build().geo, T };
}
// Las coronas, a su tamaño y con el origen en lo alto de la cabeza
function corona(i) {
  const b = new Builder(95 + i, -1), r = 0.0098; b.liso = true; const aro = (y, h, r1, r2, c) => b.cyl(r2, r1, h, 16, 0, y, 0, c, { noao: true, open: 1 });
  if (i === 3) { for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; b.sph(0.0052, 10, 8, Math.sin(a) * 0.0082, -0.0052, Math.cos(a) * 0.0088, k % 2 ? 0xF1E6CF : 0xE3D2AE, { noao: true, sy: 0.78, sx: 1.25, ry: a + 0.5, rz: 0.35 }); } b.sph(0.0098, 14, 10, 0, -0.0042, 0, 0x8E2A4A, { noao: true, sy: 0.85 }); b.sph(0.0024, 8, 6, 0, -0.003, 0.0142, 0x2FA36B, NO); b.cone(0.0016, 0.013, 7, 0, -0.002, 0.0138, 0xF3E9D6, NO); }
  else { aro(-0.0075, 0.0042, r, r * 1.05, ORO); aro(-0.0074, 0.004, r * 0.97, r, 0xA8791E); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, x = Math.sin(a) * r * 1.08, z = Math.cos(a) * r * 1.08; b.cone(0.0028, 0.0072, 5, x, -0.0036, z, ORO, { noao: true, sz: 0.5, ry: a }); b.ico(0.0011, x, 0.0038, z, k % 2 ? 0xF7E3A0 : 0xC23A3A, NO); if (k % 2) b.ico(0.0011, Math.sin(a) * r * 1.07, -0.0055, Math.cos(a) * r * 1.07, i === 1 ? 0x2F6FD0 : 0x2FA36B, NO); } b.sph(0.0088, 14, 8, 0, -0.006, 0, i === 1 ? 0x2B4C9B : 0x1E6B47, { noao: true, sy: 0.75, half: 1 }); }
  return b.build().geo;
}

// ---------------- La cabalgata ----------------
// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones», y entonces está parada delante del belén
export function crearCabalgata({ raiz, mat, quieto }) {
  const grupo = new THREE.Group(), sombras = crearManchas(REGIAS.length), S = new THREE.Group(), { g: charcoG, m: charcoM } = crearCharco(), charcos = new THREE.InstancedMesh(charcoG, charcoM, REGIAS.length), CAR = []; raiz.add(grupo); S.scale.setScalar(1 / U); S.add(sombras.malla); grupo.add(S, charcos); charcos.frustumCulled = false; charcos.renderOrder = 1; charcoM.uniforms.uF.value = 0; grupo.visible = false;
  let ruta = null, fino = false, s = 0, prisa = 1, coronas = null; const a = {}, b = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), eu = new THREE.Euler(0, 0, 0, 'YXZ'), ve = [0, 0, 0];
  // Caramelos: vuelan, caen al suelo y al rato desaparecen
  const DULCES = 72, dulceG = new THREE.IcosahedronGeometry(0.0029, 0).scale(1.5, 0.8, 0.8), dulceM = new THREE.MeshLambertMaterial({ emissive: 0x2A2018 }), dulces = new THREE.InstancedMesh(dulceG, dulceM, DULCES), D = []; dulces.frustumCulled = false; dulces.count = 0; grupo.add(dulces); { const c = new THREE.Color(); [0xE23B3B, 0xF2C230, 0x35A95B, 0x3B7FE0, 0xF07FB0, 0xF6F0E2].forEach((h, i, T) => { for (let k = i; k < DULCES; k += T.length) dulces.setColorAt(k, c.set(h)); }); } let turno = 0;
  REGIAS.forEach((r, i) => { const { geo, T } = carroza(i, 1), malla = new THREE.Mesh(geo, mat), luces = crearLuces(T.length); malla.receiveShadow = true; malla.rotation.order = 'YXZ'; luces.empieza(); T.forEach(([p, q, comba, k, junto], j) => luces.pon(p, q, comba, k, (j * 0.37 + i) % 1, junto)); luces.acaba(); malla.add(luces.malla); grupo.add(malla); CAR.push({ malla, luces, geo: [geo], ve: 0, a: 0, s: 0, fuera: false }); });
  // Tres modelos de cada una: el de lejos, el normal y, si la calidad da para ello, el de cerca. Se hacen cuando hacen falta, uno por imagen
  const HASTA = [0, 5.5, 2.7];
  function detalla(cam) { let hecho = false; CAR.forEach((c, i) => { const d = c.fuera ? 99 : c.malla.position.distanceTo(cam.position); let k = fino ? 2 : 1; while (k && d > HASTA[k] + (c.ve >= k ? 0.3 : 0)) k--; if (!c.geo[k]) { if (hecho) return; hecho = true; c.geo[k] = carroza(i, 1 - k).geo; } if (k !== c.ve) { c.ve = k; c.malla.geometry = c.geo[k]; } }); }
  // Dónde va la primera; las demás la siguen. Si no da la vuelta entera, entran por un extremo y salen por el otro
  const detras = (REGIAS.length - 1) * HUECO, ciclo = () => (ruta.cerrado ? ruta.largo : ruta.largo + detras + 1.5);
  function coloca() {
    sombras.empieza(); CAR.forEach((c, i) => {
      const q = s - i * HUECO, m = c.malla; ruta.punto(q + EJE, a); ruta.punto(q - EJE, b); const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, borde = ruta.cerrado ? 1 : lim(Math.min(q - 0.32, ruta.largo - q - 0.32) / 0.16, 0, 1); c.fuera = borde <= 0; m.visible = !c.fuera; c.a = Math.atan2(dx, dz); c.s = q;
      m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.018, (a.z + b.z) / 2); m.rotation.set(-Math.atan2(a.y - b.y, l), c.a, 0); m.scale.setScalar(Math.max(0.01, borde)); m.updateMatrixWorld();
      if (!c.fuera) sombras.pon(m.position.x * U, m.position.y * U, m.position.z * U, 1.7 * borde, 3.3 * borde, c.a); charcos.setMatrixAt(i, M.compose(P.set(m.position.x, m.position.y + 0.012, m.position.z), Q.setFromEuler(m.rotation), E.set(1.05 * borde, 1, 1.45 * borde))); E.set(1, 1, 1);
    }); sombras.acaba(); charcos.instanceMatrix.needsUpdate = true;
  }
  // Parada, con «Reducir animaciones»: delante del belén y, si se puede, en un tramo recto, para que se vean todas
  function aparca() {
    let m = 0, mv = 1e9; for (let k = -16; k <= 16; k++) { const q = ruta.en + detras / 2 + k * 0.22; if (!ruta.cerrado && (q < detras + 0.5 || q > ruta.largo - 0.5)) continue; let g = null, v = Math.abs(k) * 0.12; for (let i = 0; i < 9; i++) { const u = q + EJE - ((detras + EJE * 2) * i) / 8; ruta.punto(u + 0.05, a); ruta.punto(u - 0.05, b); const h = Math.atan2(a.x - b.x, a.z - b.z); if (g != null) v += (1 - Math.cos(h - g)) * 2; g = h; } if (v < mv) { mv = v; m = q; } }
    return mv < 1e9 ? m : Math.max(0.5, ruta.largo - 0.5);
  }
  // En qué punto del pueblo queda alguien que va en la carroza c o detrás de ella
  const sitio = (q) => { const c = CAR[q.c]; if (q.pie) { ruta.punto(c.s + q.z, a); ruta.punto(c.s + q.z + 0.05, b); const g = Math.atan2(b.x - a.x, b.z - a.z); return [a.x + q.x * Math.cos(g), a.y + 0.018, a.z - q.x * Math.sin(g), g, c.fuera]; } P.set(q.x, q.y, q.z).applyMatrix4(c.malla.matrixWorld); return [P.x, P.y, P.z, c.a + q.a, c.fuera]; };
  let gente = [], mirones = [];

  return {
    get hay() { return !!ruta; }, get ruta() { return ruta; }, pasa: (i) => !!ruta && ruta.celdas.has(i), get carrozas() { return CAR; },
    // Lo que se mira al ir a verla: la primera carroza que se vea o, atras unidades por detrás de ella, el hueco hasta la segunda
    foco(atras) { if (!ruta) return null; const c = CAR.find((o) => !o.fuera), p = ruta.punto(c ? c.s - atras : ruta.en, {}); return { x: p.x, y: p.y, z: p.z, a: c ? c.a : 0 }; },
    choca: (x, z, r) => !!ruta && CAR.some((c) => { if (c.fuera) return false; const dx = x - c.malla.position.x, dz = z - c.malla.position.z, k = Math.cos(c.a), n = Math.sin(c.a); return Math.abs(dx * k - dz * n) < A + r && Math.abs(dx * n + dz * k) < L + r; }),
    // W: como en monta() de js/pueblo-fiestas.js · x, z: delante de qué tiene que pasar · postes: los de los arcos. Devuelve quién sale en ella
    monta(W, x, z, postes, nivel) {
      const C = camino(W.map, x, z), era = ruta; ruta = C && traza(C, W.suelo); grupo.visible = !!ruta; gente = []; mirones = []; fino = nivel > 2; if (!ruta) return []; if (!coronas) coronas = [1, 2, 3].map((i) => new THREE.Mesh(corona(i), mat));
      if (quieto) s = aparca(); else if (!era) s = ruta.en - 1.6; s = ruta.cerrado ? ((s % ruta.largo) + ruta.largo) % ruta.largo : quieto ? s : ((s % ciclo()) + ciclo()) % ciclo(); coloca();
      for (const q of SEQUITO) { const [X, Y, Z, g] = sitio(q), p = { ...q, k: `r${q.k}`, q, x: X, y: Y, z: Z, a: g, corona: q.rey ? coronas[q.rey - 1] : null, sube: q.sube || 0 }; gente.push(p); }
      // El público, a los dos lados de la calle, delante del belén
      let n = 0; for (let k = 0; k < 16 && n < 12; k++) for (const lado of [-1, 1]) {
        const h = hash2(k, lado, 63), q = ruta.en + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.17 + (h - 0.5) * 0.07; if (n >= 12 || (!ruta.cerrado && (q < 0.6 || q > ruta.largo - 0.6))) continue; ruta.punto(q + 0.12, a); ruta.punto(q, P); ruta.punto(q - 0.12, b); const g1 = Math.atan2(a.x - P.x, a.z - P.z), g2 = Math.atan2(P.x - b.x, P.z - b.z); if (Math.abs(g1 - g2) > 0.15) continue;
        const X = P.x + Math.cos(g1) * lado * 0.212, Z = P.z - Math.sin(g1) * lado * 0.212; if (postes.some(([u, v]) => Math.hypot(u - X, v - Z) < 0.06) || W.map[toCell(Z) * N + toCell(X)] >= 0) continue; const o = publico(n++), p = { k: `rp${k}${lado}`, x: X, y: null, z: Z, a: g1 - (lado * PI) / 2, v: o.v, n: o.n, s: q, sig: h * 5 }; mirones.push(p); gente.push(p);
      }
      return gente;
    },
    // dt: segundos · gente: los vecinos (js/gente.js) · cam: desde dónde se mira · yo: quien pasea, { x, z }, o null
    paso(dt, vecinos, cam, yo) {
      if (!ruta) return; detalla(cam);
      if (!quieto) { // si quien pasea se pone delante, esperan
        const tapa = yo && CAR.some((c) => { if (c.fuera) return false; const dx = yo.x - c.malla.position.x, dz = yo.z - c.malla.position.z, k = Math.cos(c.a), n = Math.sin(c.a), f = dx * n + dz * k; return f > 0 && f < L + 0.3 && Math.abs(dx * k - dz * n) < A + 0.05; }); prisa += lim((tapa ? 0 : 1) - prisa, -dt * 1.6, dt * 0.6); s = (s + VEL * prisa * dt) % ciclo(); coloca();
      }
      const cerca = !quieto && dt > 0 && CAR.some((c) => !c.fuera && c.malla.position.distanceTo(cam.position) < 4.5);
      for (const q of gente) {
        const p = vecinos.fijo(q.k); if (!p) continue;
        if (q.s != null) { // el público mira al rey que tiene más cerca y lo saluda
          let c = null, cd = 1.5; for (const o of CAR) { const d = o.fuera ? 9 : Math.hypot(o.malla.position.x - q.x, o.malla.position.z - q.z); if (d < cd) { cd = d; c = o; } } if (c && !quieto) { p.ve = [c.malla.position.x * U, (c.malla.position.y + 0.2) * U, c.malla.position.z * U]; p.atento = Math.max(p.atento, 0.3); if ((q.sig -= dt) < 0) { q.sig = 2.5 + Math.random() * 5; p.saluda(); } } continue;
        }
        const [x, y, z, g, fuera] = sitio(q.q); p.fuera = fuera; p.x = x * U; p.y = y * U; p.z = z * U; p.puesto.giro = g; p.puesto.vel = q.q.pie ? VEL * U * prisa : 0; if (quieto) { p.puesto.vel = 0; continue; } if (!q.q.pie) p.rumbo = g; else if (Math.abs(p.rumbo - g) > 1.5) p.rumbo = g;
        if (fuera || q.q.pie === 2) continue; if (q.sig == null) q.sig = Math.random() * 3; if ((q.sig -= dt) < 0) { q.sig = q.q.rey ? 3.4 + Math.random() * 3 : 2.6 + Math.random() * 2.6; p.saluda(); q.tira = q.q.pie ? 0 : 0.55; }
        if (q.tira > 0 && (q.tira -= dt) <= 0 && cerca) { const n = q.q.rey ? 5 : 7, lado = q.q.rey ? (Math.random() < 0.5 ? -1 : 1) * PI / 2 : 0; for (let i = 0; i < n; i++) { const w = g + lado + (Math.random() - 0.5) * 1.3, v = 0.1 + Math.random() * 0.2; D[turno = (turno + 1) % DULCES] = { x, y: y + 0.15, z, vx: Math.sin(w) * v, vz: Math.cos(w) * v, vy: 0.26 + Math.random() * 0.16, t: 0, y0: ruta.punto(CAR[q.q.c].s, a).y + 0.026, g: Math.random() * 6 }; } }
      }
      if (D.length) { let n = 0; for (let i = 0; i < DULCES; i++) { const d = D[i]; let e = 0; if (d) { d.t += dt; if (d.y > d.y0 || d.vy > 0) { d.vy -= 0.98 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y <= d.y0) { d.y = d.y0; if (d.vy < -0.12) { d.vy *= -0.3; d.vx *= 0.4; d.vz *= 0.4; } else d.vy = 0; } } e = lim((7 - d.t) * 2, 0, 1); if (e) n++; else D[i] = null; } dulces.setMatrixAt(i, M.compose(P.set(d ? d.x : 0, d ? d.y : -9, d ? d.z : 0), Q.setFromEuler(eu.set(d ? d.g + d.t * (d.vy ? 9 : 0) : 0, d ? d.g : 0, 0)), E.setScalar(e || 0.0001))); E.set(1, 1, 1); } dulces.count = n ? DULCES : 0; dulces.instanceMatrix.needsUpdate = true; if (!n) D.length = 0; }
    },
    luz(u, V) { for (const c of CAR) { c.luces.u.uE.value = u.uE.value; c.luces.u.uLejos.value.copy(u.uLejos.value); } charcoM.uniforms.uF.value = V.lamp * 0.34; charcos.visible = V.lamp > 0.03; },
    brilla(u) { for (const c of CAR) { c.luces.u.uT.value = u.uT.value; c.luces.u.uPx.value = u.uPx.value; } },
    suelta() { raiz.remove(grupo); for (const c of CAR) { for (const g of c.geo) if (g) g.dispose(); c.luces.suelta(); } sombras.suelta(); charcos.dispose(); charcoG.dispose(); charcoM.dispose(); dulces.dispose(); dulceG.dispose(); dulceM.dispose(); if (coronas) for (const c of coronas) { c.removeFromParent(); c.geometry.dispose(); } },
  };
}
