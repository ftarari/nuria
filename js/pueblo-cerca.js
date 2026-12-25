// Detalle del pueblo visto de cerca, para pasear: empedrado, cal, tejas, madera, sillares, hojas, hierba y tierra.
// Los colores siguen siendo los de cada modelo; aquí se les añade grano y relieve con una textura en capas que se
// dibuja sola la primera vez que se sale a la calle. Visto desde arriba no se usa (uPie = 0) y no cuesta nada, salvo en los
// niveles altos de calidad (js/calidad.js), que la usan también desde arriba y añaden hojas, reflejos y agua viva (#ifdef FINO).
import * as THREE from './lib/three.min.js';

let S = 256; // lado de cada textura, en puntos
export const CAPAS = ['nada', 'cal', 'teja', 'madera', 'sillar', 'losa', 'hoja', 'hierba', 'tierra', 'empedrado', 'asfalto', 'mamposteria', 'paseo', 'adoquin', 'espiga', 'remiendos'];
export const CAPA = Object.fromEntries(CAPAS.map((k, i) => [k, i]));
const LADO = [1.7, 0.45, 0.176, 0.105, 0.26, 0.2, 0.16, 0.2, 0.32, 0.15, 0.22, 0.2, 0.3, 0.16, 0.16, 0.45]; // lo que mide cada textura, en unidades del pueblo (0,1 = 1 m)
// Los adoquines van atravesados a la calle, así que su capa lleva también hacia dónde va ella: 64 direcciones en media vuelta, de la 16 en adelante
export const girada = (capa, dx, dz) => 16 + (capa - CAPA.adoquin) * 64 + (((Math.round((Math.PI / (capa === CAPA.espiga ? 4 : 2) - Math.atan2(-dz, dx)) / Math.PI * 64) % 64) + 64) % 64);
export const uPie = { value: 0 }, uDet = { value: null }, uLejosDet = { value: new THREE.Vector2(5, 13) }; // entre qué distancias se va el relieve
{ const t = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; uDet.value = t; }

// ---- De qué es cada cara, por su color y hacia dónde mira ----
export function capaDe(r, g, b, ny, y) {
  const m = Math.max(r, g, b), n = Math.min(r, g, b); if (m < 0.022) return 0; const s = (m - n) / m; if (s < 0.3) return ny > 0.9 && y < 0.05 ? CAPA.losa : CAPA.cal;
  const h = m === r ? ((g - b) / (m - n)) * 60 : m === g ? 120 + ((b - r) / (m - n)) * 60 : 240 + ((r - g) / (m - n)) * 60, suelo = ny > 0.9 && y < 0.05;
  if (h < 20 && h > -20 && s > 0.7) return ny > 0.25 && ny < 0.98 ? CAPA.teja : suelo ? CAPA.losa : CAPA.cal;
  if (h >= 20 && h < 36 && s > 0.6) return suelo ? CAPA.tierra : m < 0.36 ? CAPA.madera : CAPA.cal;
  if (h >= 28 && h < 58) return s < 0.68 ? (Math.abs(ny) < 0.5 ? CAPA.sillar : CAPA.losa) : suelo ? CAPA.tierra : CAPA.cal;
  if (h >= 58 && h < 140) return suelo ? CAPA.hierba : CAPA.hoja;
  if (h >= 140 && h < 170) return CAPA.madera;
  return CAPA.cal;
}

// ---- Dibujo de las texturas: altura (para el relieve) y tono ----
const H1 = (a, b, s) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n, sm = (t) => t * t * (3 - 2 * t), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), paso = (a, b, v) => sm(cl((v - a) / (b - a)));
function ruido(n, s) { const G = new Float32Array(n * n); for (let i = 0; i < n * n; i++) G[i] = H1(i % n, (i / n) | 0, s); return (u, v) => { const x = mod(u, 1) * n, y = mod(v, 1) * n, i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), i1 = (i + 1) % n, j1 = (j + 1) % n; return (G[(j % n) * n + (i % n)] * (1 - a) + G[(j % n) * n + i1] * a) * (1 - b) + (G[j1 * n + (i % n)] * (1 - a) + G[j1 * n + i1] * a) * b; }; }
function nubes(n, oct, s) { const L = []; for (let i = 0; i < oct; i++) L.push(ruido(n << i, s + i)); return (u, v) => { let a = 0.5, t = 0, w = 0; for (const f of L) { t += f(u, v) * a; w += a; a *= 0.5; } return t / w; }; }
// Piedras sueltas: distancia al centro de la más cercana, a la junta, y un número por piedra
function piedras(nx, ny, jit, s) {
  const X = new Float64Array(nx * ny), Y = new Float64Array(nx * ny), I = new Float64Array(nx * ny); for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) { const k = q * nx + p; X[k] = 0.5 + (H1(p, q, s) - 0.5) * jit; Y[k] = 0.5 + (H1(p, q, s + 1) - 0.5) * jit; I[k] = H1(p, q, s + 2); }
  return (u, v) => { const x = mod(u, 1) * nx, y = mod(v, 1) * ny, i0 = Math.floor(x), j0 = Math.floor(y); let a = 81, b = 81, id = 0; for (let j = j0 - 1; j <= j0 + 1; j++) { const q = (j < 0 ? j + ny : j >= ny ? j - ny : j) * nx; for (let i = i0 - 1; i <= i0 + 1; i++) { const k = q + (i < 0 ? i + nx : i >= nx ? i - nx : i), dx = i + X[k] - x, dy = j + Y[k] - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = I[k]; } else if (d < b) b = d; } } a = Math.sqrt(a); return [a, Math.sqrt(b) - a, id]; };
}
// Un adoquín visto desde arriba: x, y dentro de él, lo que mide, su número y dos ruidos. Devuelve altura y tono
const bloque = (x, y, w, h, id, n, g) => { const c = 0.2, dx = Math.max(0, c - x, x - w + c), dy = Math.max(0, c - y, y - h + c), k = 1 - paso(0.1, 0.19, Math.hypot(dx, dy)); return [k * 1.9 + n * 0.9 * k + g * 0.3, 0.5 + k * 0.42 + (id - 0.5) * 0.26 * k + (n - 0.5) * 0.22 + (g - 0.5) * 0.1]; };
const DIB = {
  nada() { const f = nubes(3, 6, 3); return (u, v) => { const n = f(u, v); return [0, n * 2]; }; },
  cal() { const a = nubes(4, 5, 11), b = ruido(128, 17), c = nubes(12, 3, 21); return (u, v) => { const n = a(u, v), g = b(u, v), k = c(u, v * 0.5); return [n * 1.6 + k * 0.9 + g * 0.22, 0.93 + n * 0.1 + (g - 0.5) * 0.035 + (k - 0.5) * 0.04]; }; },
  teja() { const a = nubes(8, 4, 31), b = ruido(64, 33); return (u, v) => { const x = u * 8, i = Math.floor(x), f = x - i, y = v * 4 + (i % 2) * 0.5, j = mod(Math.floor(y), 4), r = y - Math.floor(y), id = H1(i, j, 5), cob = i % 2 === 0, w = cob ? Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) : 0.25 - 0.25 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), sol = 1 - paso(0, 0.13, r); return [w * 3.4 + (1 - r) * 0.9 - sol * 0.8, (cob ? 0.96 + w * 0.12 : 0.62) + (id - 0.5) * 0.26 + (a(u, v) - 0.5) * 0.3 - sol * 0.26 + (b(u, v) - 0.5) * 0.08]; }; },
  madera() { const a = ruido(32, 41), b = nubes(16, 3, 43); return (u, v) => { const x = u * 6, i = Math.floor(x), f = x - i, j = paso(0, 0.06, f) * paso(0, 0.06, 1 - f), g = a(u * 3, v * 0.16 + H1(i, 0, 4)) * 0.6 + b(u, v * 0.25) * 0.5; return [j * 1.6 + g * 0.6, 0.78 + j * 0.18 + (g - 0.5) * 0.34 + (H1(i, 1, 7) - 0.5) * 0.12]; }; },
  sillar() { const a = nubes(8, 5, 51), b = ruido(100, 53); return (u, v) => { const y = v * 6, j = Math.floor(y), n = 3 + (H1(j, 2, 3) > 0.5 ? 1 : 0), x = mod(u + H1(j, 0, 9), 1) * n, i = Math.floor(x), fx = (x - i) / n, fy = (y - j) / 6, d = Math.min(fx, 1 / n - fx, fy, 1 / 6 - fy), k = paso(0.002, 0.012, d), t = a(u, v); return [k * 2.2 + t * 1.5 + b(u, v) * 0.3, 0.74 + k * 0.2 + (H1(i, j, 6) - 0.5) * 0.16 + (t - 0.5) * 0.34]; }; },
  losa() { const a = nubes(8, 5, 61), b = ruido(120, 63); return (u, v) => { const y = v * 4, j = Math.floor(y), x = mod(u + (j % 2) * 0.125, 1) * 4, i = Math.floor(x), fx = (x - i) / 4, fy = (y - j) / 4, d = Math.min(fx, 0.25 - fx, fy, 0.25 - fy), k = paso(0.002, 0.01, d), t = a(u, v); return [k * 1.5 + t * 0.8 + b(u, v) * 0.25, 0.74 + k * 0.2 + (H1(i, j, 8) - 0.5) * 0.14 + (t - 0.5) * 0.24]; }; },
  hoja() { const a = piedras(17, 17, 1, 71), b = piedras(9, 9, 1, 75); return (u, v) => { const [d, , id] = a(u, v), [e] = b(u, v); return [(1 - d) * 2.6 + (1 - e) * 1.6, 0.5 + (1 - cl(d)) * 0.42 + (id - 0.5) * 0.4 + (1 - cl(e)) * 0.24]; }; },
  hierba() { const a = nubes(5, 4, 81), L = []; for (let i = 0; i < 2600; i++) L.push([H1(i, 0, 3), H1(i, 1, 3), (H1(i, 2, 3) - 0.5) * 1.3, 0.025 + H1(i, 3, 3) * 0.045, H1(i, 4, 3)]); const T = new Float32Array(S * S), Z = new Float32Array(S * S); for (const [x, y, g, l, t] of L) { const n = Math.ceil(l * S); for (let k = 0; k < n; k++) { const f = k / n, X = mod(Math.round((x + Math.sin(g) * f * l) * S), S), Y = mod(Math.round((y + Math.cos(g) * f * l) * S), S), q = Y * S + X; if (f + t * 0.4 >= Z[q]) { Z[q] = f + t * 0.4; T[q] = 0.62 + f * 0.5 + (t - 0.5) * 0.4; } } } return (u, v) => { const q = Math.min(S - 1, (v * S) | 0) * S + Math.min(S - 1, (u * S) | 0), n = a(u, v); return [Z[q] * 0.75 + n * 0.8, (T[q] || 0.72) + (n - 0.5) * 0.3]; }; },
  tierra() { const a = nubes(6, 5, 91), b = piedras(37, 37, 0.9, 93), c = ruido(128, 97); return (u, v) => { const n = a(u, v), [d, , id] = b(u, v), p = id > 0.72 ? cl(1 - d * 2.9) : 0; return [n * 1.6 + Math.sqrt(p) * 0.7 + c(u, v) * 0.35, 0.82 + n * 0.28 + (p > 0 ? (id - 0.8) * 0.9 : 0) + (c(u, v) - 0.5) * 0.12]; }; },
  empedrado() { const a = piedras(12, 12, 0.72, 101), b = nubes(16, 3, 103), g = nubes(3, 3, 105); return (u, v) => { const [d, e, id] = a(u, v), k = paso(0.04, 0.24, e), n = b(u, v); return [k * 2.6 * (1.15 - d * 0.7) + n * 0.5, 0.58 + k * 0.4 + (id - 0.5) * 0.3 * k + (n - 0.5) * 0.16 + (g(u, v) - 0.5) * 0.16]; }; },
  asfalto() { const a = ruido(128, 111), b = nubes(4, 4, 113), c = ruido(200, 117); return (u, v) => { const r = a(u, v) * 0.6 + c(u, v) * 0.4; return [r * 0.9, 0.86 + (r - 0.5) * 0.4 + (b(u, v) - 0.5) * 0.24 + 0.08]; }; },
  paseo() { const a = nubes(8, 5, 65), b = ruido(120, 67); return (u, v) => { const y = v * 6, j = Math.floor(y), x = mod(u + H1(j, 4, 9), 1) * 4, i = Math.floor(x), fx = (x - i) / 4, fy = (y - j) / 6, d = Math.min(fx, 0.25 - fx, fy, 1 / 6 - fy), k = paso(0.0015, 0.006, d), t = a(u, v); return [k * 1.1 + t * 0.7 + b(u, v) * 0.2, 0.7 + k * 0.24 + (H1(i, j, 8) - 0.5) * 0.16 + (t - 0.5) * 0.24]; }; },
  // Adoquines en hileras, a matajunta: ocho por hilera, de unos 20 × 10 cm, cada uno con su canto gastado
  adoquin() { const a = nubes(8, 4, 131), b = ruido(128, 133), c = ruido(24, 137); return (u, v) => { const y = v * 16, j = Math.floor(y), x = mod(u + (j % 2) / 16 + (H1(j, 0, 21) - 0.5) * 0.03, 1) * 8, i = Math.floor(x), w = (c(u, v) - 0.5) * 0.05; return bloque((x - i) * 2 + w, y - j + w, 2, 1, H1(i, j, 23), a(u, v), b(u, v)); }; },
  // Los mismos, en espiga: uno tumbado y otro de pie, en escalera
  espiga() { const a = nubes(8, 4, 141), b = ruido(128, 143); return (u, v) => { const x = u * 16, y = v * 16, i = Math.floor(x), j = Math.floor(y), m = mod(i - j, 4), fx = x - i, fy = y - j; return m < 2 ? bloque(fx + m, fy, 2, 1, H1(mod(i - m, 16), j, 27), a(u, v), b(u, v)) : bloque(fy + 3 - m, fx, 2, 1, H1(i, mod(j - 3 + m, 16), 29), a(u, v), b(u, v)); }; },
  // Alquitrán con años: grietas finas, algún remiendo y el árido a la vista
  remiendos() { const a = ruido(128, 151), c = ruido(200, 153), b = nubes(3, 4, 155), g = piedras(5, 5, 1, 157), h = piedras(3, 3, 1, 161), o = nubes(10, 3, 159), P = [[0.12, 0.16, 0.2, 0.13], [0.62, 0.55, 0.16, 0.24]]; return (u, v) => { const r = a(u, v) * 0.6 + c(u, v) * 0.4, d = (o(u, v) - 0.5) * 0.1, e = (o(v, u) - 0.5) * 0.1, q = g(u + d, v + e)[1], s = h(u + e, v + d)[1], k = Math.min(paso(0.004, 0.045, q + (b(u, v) - 0.5) * 0.12), paso(0.004, 0.03, s)); let p = 0, l = 1; for (const [x, y, w, z] of P) { const t = Math.min(u - x, x + w - u, v - y, y + z - v) + d * 0.05; if (t > 0) p = 1; l = Math.min(l, paso(0, 0.006, Math.abs(t))); } if (p) { return [r * 0.5 + l * 0.5 + 0.4, 0.68 + (r - 0.5) * 0.22 + l * 0.05]; } return [r * 0.9 + k * 1.3 + l * 0.3, 0.6 + k * 0.32 + l * 0.05 + (r - 0.5) * 0.42 + (b(u, v) - 0.5) * 0.2]; }; },
  mamposteria() { const a = piedras(6, 9, 0.8, 121), b = nubes(12, 4, 123); return (u, v) => { const [d, e, id] = a(u, v), k = paso(0.05, 0.2, e), n = b(u, v); return [k * 2.4 * (1.1 - d * 0.4) + n * 1.2, 0.72 + k * 0.2 + (id - 0.5) * 0.34 * k + (n - 0.5) * 0.36]; }; },
};
let hecha = 0, haciendo = 0;
const hueco = () => new Promise((ok) => setTimeout(ok, 0));
// Rojo y verde, la inclinación; azul, el tono (0,5 = el color tal cual); alfa, sin usar.
// La primera vez, a 256 y del tirón. A 512 se hace a ratos mientras se sigue viendo la de antes, y se cambia al acabar
function* capas(lado) {
  S = lado; const D = new Uint8Array(S * S * 4 * CAPAS.length), Hh = new Float32Array(S * S), fza = 0.42 * (S / 256);
  for (let c = 0; c < CAPAS.length; c++) {
    S = lado; const f = DIB[CAPAS[c]](), o = c * S * S * 4;
    for (let j = 0; j < S; j++) { for (let i = 0; i < S; i++) { const [h, t] = f((i + 0.5) / S, (j + 0.5) / S); Hh[j * S + i] = h; D[o + (j * S + i) * 4 + 2] = Math.round(cl(t / 2) * 255); } if (j % 16 === 15) yield; }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const q = o + (j * S + i) * 4, dx = Hh[j * S + ((i + 1) % S)] - Hh[j * S + ((i + S - 1) % S)], dy = Hh[((j + 1) % S) * S + i] - Hh[((j + S - 1) % S) * S + i]; D[q] = Math.round(cl(0.5 - dx * fza) * 255); D[q + 1] = Math.round(cl(0.5 - dy * fza) * 255); D[q + 3] = 255; }
    yield;
  }
  return D;
}
export function preparaDetalle(anis = 4, lado = 256, alAcabar = null) {
  if (uDet.value.image.width > 1) { uDet.value.anisotropy = Math.max(uDet.value.anisotropy, anis); }
  if (hecha >= lado || haciendo >= lado) return; const pon = (D, l) => { const t = new THREE.DataArrayTexture(D, l, l, CAPAS.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true; const v = uDet.value; uDet.value = t; v.dispose(); hecha = l; if (alAcabar) alAcabar(); };
  if (!hecha) { const g = capas(256); let r; do r = g.next(); while (!r.done); pon(r.value, 256); if (lado <= 256) return; } const g = capas(lado);
  haciendo = lado; (async () => { let r = { done: false }; while (!r.done) { const t = performance.now(); do r = g.next(); while (!r.done && performance.now() - t < 6); if (!r.done) await hueco(); } haciendo = 0; if (hecha < lado) pon(r.value, lado); })();
}
// Un retal de suelo visto desde arriba, para elegirlo por su dibujo. c: su color · w × h, en puntos
export function retal(capa, c, w = 120, h = 72) {
  const f = DIB[CAPAS[capa]](), k = 0.75 / w, g = document.createElement('canvas'); g.width = w; g.height = h; const x = g.getContext('2d'), I = x.createImageData(w, h), A = [], c0 = new THREE.Color(c), q = new THREE.Color(), n = w + 1; for (let j = 0; j <= h; j++) for (let i = 0; i < n; i++) A.push(f((i + 0.5) * k + 0.03, (j + 0.5) * k + 0.03));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = A[j * n + i], d = (a[0] - A[j * n + i + 1][0] + a[0] - A[(j + 1) * n + i][0]) * 0.17, o = (j * w + i) * 4; q.copy(c0).multiplyScalar(cl(a[1] * (1 + cl(d, -0.4, 0.5)), 0, 1.6)); q.getRGB(q, THREE.SRGBColorSpace); I.data[o] = cl(q.r) * 255; I.data[o + 1] = cl(q.g) * 255; I.data[o + 2] = cl(q.b) * 255; I.data[o + 3] = 255; }
  x.putImageData(I, 0, 0); return g.toDataURL('image/png');
}
export const detalleListo = () => hecha > 0 && !haciendo;

// ---- Hojas ----
// Cuatro ramilletes en un cuadro de 2 × 2: hoja ancha, de olivo, de pino y redonda. Rojo: claridad de cada hoja · alfa: recorte
const uHojas = { value: null };
export const uViento = { value: 0 };
export function preparaHojas(anis = 8) {
  if (uHojas.value) return; const L = 512, q = L / 2, hace = (fondo) => { const c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = fondo; g.fillRect(0, 0, L, L); return g; }, A = hace('#000'), T = hace('#8a8a8a');
  const hoja = (x, y, a, l, w, k, tono) => { for (const g of [A, T]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = g === A ? '#fff' : `rgb(${tono},${tono},${tono})`; g.beginPath(); if (k === 3) g.ellipse(l * 0.55, 0, l * 0.48, w, 0, 0, 7); else { g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); } g.fill(); if (g === T && k !== 2) { g.strokeStyle = `rgba(255,255,255,.28)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(l * 0.1, 0); g.lineTo(l * 0.9, 0); g.stroke(); } g.restore(); } };
  for (let k = 0; k < 4; k++) {
    const ox = (k % 2) * q, oy = (k >> 1) * q; for (const g of [A, T]) { g.save(); g.beginPath(); g.rect(ox + 3, oy + 3, q - 6, q - 6); g.clip(); }
    const n = [92, 120, 150, 70][k]; for (let i = 0; i < n; i++) { const a = H1(i, k, 41) * 6.283, d = Math.sqrt(H1(i, k, 42)) * q * [0.36, 0.36, 0.32, 0.37][k], l = q * [0.17, 0.2, 0.24, 0.12][k] * (0.75 + H1(i, k, 43) * 0.5), w = q * [0.1, 0.042, 0.015, 0.05][k], x = ox + q / 2 + Math.cos(a) * d, y = oy + q / 2 + Math.sin(a) * d; hoja(x, y, a + (H1(i, k, 44) - 0.5) * 2.2, l, w, k, Math.round(70 + (i / n) * 120 + H1(i, k, 45) * 50)); }
    for (const g of [A, T]) g.restore();
  }
  const a = A.getImageData(0, 0, L, L).data, t = T.getImageData(0, 0, L, L).data, D = new Uint8Array(L * L * 4); for (let i = 0; i < D.length; i += 4) { D[i] = D[i + 1] = D[i + 2] = t[i]; D[i + 3] = a[i]; }
  const x = new THREE.DataTexture(D, L, L); x.format = THREE.RGBAFormat; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = anis; x.needsUpdate = true; uHojas.value = x;
}
const HOJA_V = `#ifdef FINO
	vHoja = vec3( hoja.xy / 255.0, hoja.z ); if ( hoja.z > 0.5 ) { vec3 o = transformed;
	#ifdef USE_INSTANCING
		o = ( instanceMatrix * vec4( o, 1.0 ) ).xyz;
	#endif
	float f = uViento * 1.4 + dot( o.xz, vec2( 0.9, 1.3 ) ), r = sin( f ) * 0.6 + sin( f * 2.7 + o.y * 11.0 ) * 0.3; transformed.xz += vec2( r, sin( f * 1.9 + o.x * 9.0 ) * 0.4 ) * hoja.w * 0.00003; }
	#endif`;
const HOJA_F = `#ifdef FINO
	vec2 qH = clamp( vHoja.xy, 0.01, 0.99 ) * 0.5 + vec2( mod( vHoja.z - 1.0, 2.0 ), floor( ( vHoja.z - 0.5 ) * 0.5 ) ) * 0.5, dH = fwidth( vHoja.xy ) * 256.0; vec4 tH = texture2D( uHojas, qH );
	float aH = tH.a * ( 1.0 + log2( max( max( dH.x, dH.y ), 1.0 ) ) * 0.3 ), wH = max( fwidth( aH ), 0.001 );
	if ( vHoja.z > 0.5 ) { diffuseColor.a = clamp( ( aH - 0.45 ) / wH + 0.5, 0.0, 1.0 ); if ( diffuseColor.a < 0.1 ) discard; diffuseColor.rgb *= mix( vec3( 0.52, 0.56, 0.62 ), vec3( 1.42, 1.36, 1.0 ), tH.r ); }
	#endif`;
// Sombra de las hojas: con el mismo recorte, para que no la hagan los cuadros enteros
export function sombraDeHojas() {
  const m = new THREE.MeshDepthMaterial(); m.side = THREE.DoubleSide; m.onBeforeCompile = (sh) => {
    sh.uniforms.uHojas = uHojas; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 hoja; varying vec3 vHoja;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvHoja = vec3( hoja.xy / 255.0, hoja.z );');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHoja; uniform sampler2D uHojas;').replace('#include <map_fragment>', '#include <map_fragment>\n\tif ( vHoja.z > 0.5 && texture2D( uHojas, clamp( vHoja.xy, 0.01, 0.99 ) * 0.5 + vec2( mod( vHoja.z - 1.0, 2.0 ), floor( ( vHoja.z - 0.5 ) * 0.5 ) ) * 0.5 ).a < 0.4 ) discard;');
  }; m.customProgramCacheKey = () => 'pueblo-sombra-hojas'; return m;
}

// ---- Cielo que se refleja en cristales y agua ----
export const uCielo = { value: [0, 1, 2].map(() => new THREE.Color()) }, uSol = { value: new THREE.Vector3(0, 1, 0) }, uSolCol = { value: new THREE.Color() };
export const REFLEJO = `uniform vec3 uCielo[ 3 ], uSol, uSolCol;
vec3 reflejo( vec3 d ) { vec3 c = mix( mix( uCielo[ 0 ], uCielo[ 1 ], smoothstep( 0.0, 0.2, d.y ) ), uCielo[ 2 ], smoothstep( 0.12, 0.8, d.y ) ); return mix( uCielo[ 0 ] * vec3( 0.52, 0.5, 0.4 ), c, smoothstep( -0.05, 0.05, d.y ) ); }`;
// Cristal: refleja el cielo, más cuanto más de lado se mira, y cada uno está un poco torcido. De noche no están todos encendidos
export const CRISTAL = `#ifdef FINO
	if ( vGlow > 0.5 && vVid.y > 0.5 ) {
		float h = fract( vVid.x * 7.31 + vVid.z ); vec3 ve = normalize( cameraPosition - vPw ), n = normalize( normalize( vNw ) + vec3( h - 0.5, fract( h * 13.0 ) - 0.5, fract( h * 29.0 ) - 0.5 ) * 0.07 + sin( vPw.yzx * 37.0 + h * 6.0 ) * 0.006 ), r = reflect( - ve, n );
		float f = 0.16 + 0.84 * pow( 1.0 - max( dot( ve, n ), 0.0 ), 3.0 ), e = step( h, 0.62 ); vec3 dentro = mix( vec3( 0.045, 0.055, 0.065 ), uGlow * ( 0.75 + h * 0.6 ), max( uNoche * e, 0.12 * ( 1.0 - uNoche ) ) );
		outgoingLight = dentro + reflejo( r ) * f * mix( 0.85, 0.5, uNoche ) + uSolCol * pow( max( dot( r, uSol ), 0.0 ), 400.0 ) * 2.5;
	} else outgoingLight = mix( outgoingLight, uGlow * ( 1.0 + uNoche * 1.2 ), vGlow );
	#else
	outgoingLight = mix( outgoingLight, uGlow, vGlow );
	#endif`;
export const uNoche = { value: 0 };
export const finos = () => ({ uHojas, uViento, uCielo, uSol, uSolCol, uNoche });

// ---- Lo que se añade a los materiales del pueblo ----
const VERT_A = '#include <common>\nvarying vec3 vPw, vNw; varying float vAlt;', HOJA_A = '\n#ifdef FINO\nattribute vec4 hoja; varying vec3 vHoja; uniform float uViento;\n#endif';
const VERT_B = `#include <begin_vertex>
	__HOJA__
	{ vec4 pw = vec4( transformed, 1.0 ); vNw = normal; vAlt = transformed.y;
	#ifdef USE_INSTANCING
		pw = instanceMatrix * pw; vNw = mat3( instanceMatrix ) * vNw;
	#endif
	vPw = ( modelMatrix * pw ).xyz; vNw = mat3( modelMatrix ) * vNw; }`;
const FRAG_A = `#include <common>
varying vec3 vPw, vNw; varying float vAlt; uniform float uPie; uniform vec2 uLejosDet; uniform mediump sampler2DArray uDet;
const float LADO[ ${LADO.length} ] = float[ ${LADO.length} ]( ${LADO.map((v) => (1 / v).toFixed(4)).join(', ')} );
vec3 relieve = vec3( 0.0 ); mat2 giro = mat2( 1.0 ); // giro: cuánto va torcida la textura, en los adoquines
// Desde qué inclinación se pone la textura en planta: en el suelo, casi siempre, para que no haga remolinos en las lomas
const float TUMBADA = __TUMBADA__;
// El detalle de una capa sobre la cara: devuelve el tono y deja apuntada la inclinación. «alto» es la altura desde el suelo del edificio
float deCerca( float capa, float alto, float fuerza ) {
	vec3 n = normalize( vNw ); bool llano = n.y > TUMBADA; vec3 T = llano || n.y < - 0.985 ? vec3( 1.0, 0.0, 0.0 ) : normalize( vec3( n.z, 0.0, - n.x ) ), B = llano ? vec3( 0.0, 0.0, - 1.0 ) : cross( n, T ), p = vec3( vPw.x, alto, vPw.z );
	int c = int( capa + 0.5 ); vec2 q = giro * vec2( dot( p, T ), dot( p, B ) ) * LADO[ c ]; vec4 d = texture( uDet, vec3( q, float( c ) ) ); float lej = distance( vPw, cameraPosition );
	#ifdef FINO
	if ( llano && ( c == 7 || c == 8 ) ) d = mix( d, texture( uDet, vec3( mat2( 0.8, 0.6, - 0.6, 0.8 ) * q * 0.37, float( c ) ) ), 0.5 ); // dos tamaños a la vez: así no se nota que se repite
	#endif

	float lejos = 1.0 - smoothstep( uLejosDet.x, uLejosDet.y, lej ), m = ( texture( uDet, vec3( q / LADO[ c ] * 0.55, 0.0 ) ).b * 2.0 - 1.0 ) * ( 1.0 - smoothstep( uLejosDet.y, uLejosDet.y * 3.0, lej ) );
	vec2 inc = ( d.xy - 0.5 ) * giro; relieve += ( viewMatrix * vec4( T * inc.x + B * inc.y, 0.0 ) ).xyz * 2.2 * lejos * fuerza;
	return mix( 1.0, d.b * 2.0, 0.35 + 0.65 * lejos ) * ( 1.0 + m * 0.22 );
}`;
const FRAG_N = '#include <normal_fragment_maps>\n\tif ( uPie > 0.5 ) normal = normalize( normal + relieve );';
// hojas: si el material puede llevar ramilletes (los edificios y los árboles, no el suelo)
export function cerca(sh, cuerpo, hojas = false) {
  sh.uniforms.uPie = uPie; sh.uniforms.uDet = uDet; sh.uniforms.uLejosDet = uLejosDet; Object.assign(sh.uniforms, finos());
  sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_A + (hojas ? HOJA_A : '')).replace('#include <begin_vertex>', VERT_B.replace('__HOJA__', hojas ? HOJA_V : ''));
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_A.replace('__TUMBADA__', hojas ? '0.985' : '0.5') + `\n#ifdef FINO\n${hojas ? 'varying vec3 vHoja; uniform sampler2D uHojas;' : ''} uniform float uNoche; ${REFLEJO}\n#endif`).replace('#include <color_fragment>', `#include <color_fragment>\n\t${hojas ? HOJA_F : ''}\n\tif ( uPie > 0.5 ) {\n${cuerpo}\n\t}`).replace('#include <normal_fragment_maps>', FRAG_N);
}
const LIN = (h) => new THREE.Color(h).toArray().map((v) => v.toFixed(4)).join(', ');
// Edificios, árboles y mobiliario: la capa viene en el alfa del color. La cal, un poco gastada junto al suelo
export const CERCA_PUEBLO = `		float capa = floor( vCapa + 0.5 ); if ( capa > 0.5 ) { diffuseColor.rgb *= deCerca( capa, vAlt, capa == 1.0 ? 0.45 : 1.0 ); if ( capa == 1.0 ) diffuseColor.rgb *= mix( vec3( 0.86, 0.82, 0.76 ), vec3( 1.0 ), smoothstep( 0.0, 0.07, vAlt + ( texture( uDet, vec3( vPw.xz * 1.3 + vPw.y, 0.0 ) ).b - 0.5 ) * 0.09 ) ); }`;
// Suelo: donde no hay capa puesta, hierba o tierra según lo verde que sea
export const CERCA_SUELO = `		float capa = floor( vCapa + 0.5 ); if ( capa > 15.5 ) { float n = capa - 16.0, g = mod( n, 64.0 ) * 0.04908739; capa = 13.0 + floor( n / 64.0 ); giro = mat2( cos( g ), sin( g ), - sin( g ), cos( g ) ); }
		if ( capa > 0.5 ) {
			vec3 liso = capa == 9.0 ? vec3( ${LIN(0xC3B493)} ) : capa == 8.0 ? vec3( ${LIN(0xD4C198)} ) : capa == 12.0 ? vec3( ${LIN(0xE3D5B8)} ) : diffuseColor.rgb; // sin el ajedrezado con el que se ven desde arriba
			float mx = max( diffuseColor.r, diffuseColor.g ), viv = smoothstep( 0.6, 0.72, 1.0 - diffuseColor.b / max( mx, 0.001 ) ) * step( 0.45, mx ); liso = mix( liso, diffuseColor.rgb, viv ); // el ladrillo y el albero de las plazas conservan su color
			diffuseColor.rgb = mix( diffuseColor.rgb, liso, 0.8 ) * deCerca( capa, vPw.y, 1.0 );
		} else {
			float v = texture( uDet, vec3( vPw.xz * 0.9, 0.0 ) ).b, h = smoothstep( -0.02, 0.05, diffuseColor.g - diffuseColor.r * 0.97 + ( v - 0.5 ) * 0.08 ); diffuseColor.rgb *= deCerca( h > 0.5 ? 7.0 : 8.0, vPw.y, 1.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.16, 1.02, 0.74 ), h * smoothstep( 0.45, 0.75, v ) * 0.7 ); }`;
// Cielo: unas nubes blandas por encima del degradado
export function cieloDeCerca(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPie = uPie; sh.uniforms.uDet = uDet; sh.uniforms.uNube = uNube; sh.uniforms.uSoplo = uSoplo; sh.uniforms.uSol = uSol; sh.uniforms.uSolCol = uSolCol;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir;').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvDir = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir; uniform float uPie, uSoplo; uniform vec4 uNube; uniform vec3 uSol, uSolCol; uniform mediump sampler2DArray uDet;').replace('#include <color_fragment>', `#include <color_fragment>
	if ( uPie > 0.5 && vDir.y > 0.01 ) { vec3 d = normalize( vDir ); vec2 q = d.xz / ( d.y + 0.16 ); q.x += uSoplo;
		float a = textureLod( uDet, vec3( q * 0.11, 0.0 ), 0.0 ).b, b = textureLod( uDet, vec3( q * 0.37 + 0.3, 0.0 ), 0.0 ).b, c = textureLod( uDet, vec3( q * 1.3 - 0.2, 0.0 ), 0.0 ).b, n = a * 0.58 + b * 0.3 + c * 0.12;
		float k = smoothstep( 0.49, 0.6, n ) * smoothstep( 0.02, 0.2, d.y ); diffuseColor.rgb = mix( diffuseColor.rgb, uNube.rgb * ( 0.86 + 0.2 * smoothstep( 0.5, 0.8, b ) ), k * uNube.a ); }
	#ifdef FINO
	{ float s = max( dot( normalize( vDir ), uSol ), 0.0 ); diffuseColor.rgb += uSolCol * ( pow( s, 900.0 ) * 1.6 + pow( s, 40.0 ) * 0.09 + pow( s, 6.0 ) * 0.035 ); }
	#endif`);
  }; mat.customProgramCacheKey = () => 'pueblo-cielo'; return mat;
}
export const uNube = { value: new THREE.Vector4(1, 1, 1, 0.85) }, uSoplo = { value: 0 };

// ---- Hierba y flores alrededor de quien pasea ----
// donde(x, z): null, o { y, c: color del suelo } si ahí hay hierba. Se guarda lo calculado de cada mata
// mas: cuántas veces más matas que en un móvil
export function crearHierba(mat, mas = 1) {
  const mata = (n, alto, flor) => { const P = [], C = [], N = [], v = (x, y, z, k, col) => { P.push(x, y, z); N.push(0, 1, 0); C.push(...(col || [k, k, k * 0.92]), 1); }; for (let i = 0; i < n; i++) { const g = H1(i, 1, flor ? 9 : 5) * 6.283, r = H1(i, 2, 5) * 0.017, x = Math.cos(g * 3.1) * r, z = Math.sin(g * 3.1) * r, a = alto * (0.55 + H1(i, 3, 5) * 0.75), w = 0.0019, d = alto * (0.15 + H1(i, 4, 5) * 0.5), dx = Math.cos(g), dz = Math.sin(g), t = 0.9 + H1(i, 6, 5) * 0.3; v(x - dz * w, 0, z + dx * w, 0.72); v(x + dz * w, 0, z - dx * w, 0.72); v(x + dx * d, a, z + dz * d, t); }
    if (flor) for (let i = 0; i < 3; i++) { const x = (H1(i, 7, 5) - 0.5) * 0.03, z = (H1(i, 8, 5) - 0.5) * 0.03, y = alto * (1 + H1(i, 9, 5) * 0.4), R = 0.0052; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283, b = ((k + 1) / 6) * 6.283; v(x, y - 0.001, z, 1, [flor[0] * 0.8, flor[1] * 0.7, flor[2] * 0.7]); v(x + Math.cos(b) * R, y + 0.0015, z + Math.sin(b) * R, 1, flor); v(x + Math.cos(a) * R, y + 0.0015, z + Math.sin(a) * R, 1, flor); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return g; };
  const TIPOS = [mata(9, 0.014), mata(6, 0.022, [1.35, 0.35, 0.25]), mata(6, 0.019, [1.45, 1.4, 1.3]), mata(6, 0.02, [1.45, 1.15, 0.3])], MAX = [2600, 160, 160, 160].map((v) => Math.round(v * mas)), g = new THREE.Group(), im = TIPOS.map((q, i) => { const m = new THREE.InstancedMesh(q, mat, MAX[i]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX[i] * 3).fill(1), 3); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; });
  g.visible = false; const Q = 0.056, visto = new Map(), M = new THREE.Matrix4(); let ux = 1e9, uz = 1e9;
  return { g, mas, suelta() { im.forEach((m) => { m.geometry.dispose(); m.dispose(); }); }, olvida() { visto.clear(); ux = 1e9; }, pon(cx, cz, R, donde) {
    if (Math.hypot(cx - ux, cz - uz) < 0.1) return; ux = cx; uz = cz; if (visto.size > 40000) visto.clear(); const n = [0, 0, 0, 0], i0 = Math.floor((cx - R) / Q), i1 = Math.ceil((cx + R) / Q), k0 = Math.floor((cz - R) / Q), k1 = Math.ceil((cz + R) / Q);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const x = (i + H1(i, k, 21)) * Q, z = (k + H1(i, k, 22)) * Q, d = Math.hypot(x - cx, z - cz); if (d > R) continue; const key = i * 65536 + k; let o = visto.get(key); if (o === undefined) { const w = donde(x, z); if (w) { const r = H1(i, k, 23), cl1 = H1(i >> 4, k >> 4, 25); o = { x, z, y: w.y, c: w.c.map((v) => Math.sqrt(v)), t: r > 0.955 && cl1 > 0.35 ? 1 + (Math.floor(cl1 * 97 + (r > 0.985 ? 1 : 0)) % 3) : 0, a: r * 40, s: 0.75 + H1(i, k, 24) * 0.7 }; } else o = null; visto.set(key, o); }
      if (!o || n[o.t] >= MAX[o.t]) continue; const s = o.s * cl((R - d) / (R * 0.35)), a = Math.cos(o.a) * s, b = Math.sin(o.a) * s; M.set(a, 0, b, o.x, 0, s, 0, o.y, -b, 0, a, o.z, 0, 0, 0, 1); im[o.t].setMatrixAt(n[o.t], M); im[o.t].instanceColor.array.set(o.c, n[o.t] * 3); n[o.t]++; }
    im.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  } };
}
