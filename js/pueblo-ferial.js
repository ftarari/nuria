// El ferial: dónde se pone, qué hay en él y cómo se mueve. Busca un llano junto a una calle, a ser posible en lo propio, y monta
// lo que quepa: la portada, las casetas, el paseo de caballos, el tablao, la noria, el tiovivo y los puestos.
// Lo usa js/pueblo-fiestas.js. Las piezas están en js/pueblo-feria.js y la gente, en js/gente-fiestas.js.
import * as THREE from './lib/three.min.js';
import { N, CELL, terrain } from './pueblo-datos.js';
import { HALF, cellX, toCell, hash2 } from './pueblo-terreno.js';
import { Builder } from './pueblo-modelos.js';
import { LONAS, PAPELES, portada, caseta, puesto, silla, tablao, guitarra, noria, tiovivo, farolillo, papel, cintas } from './pueblo-feria.js';
import { crearLuces, crearCharco } from './pueblo-luces.js';
import { crearCuadra, CAPAS, SILLA } from './pueblo-caballos.js';
import { feriantes } from './gente-fiestas.js';

const PI = Math.PI, U = 10, NO = { noao: true }, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (t) => t * t * (3 - 2 * t);
const VEL = 0.115, PASEA = 0.082; // unidades por segundo: los caballos al paso y la gente
// Los planos, de mayor a menor. En unidades, con el frente (la portada) hacia +z. w, d: casillas de ancho y de fondo · caballos y
// paseo: las vueltas que dan, [x0, x1, z0, z1, de qué lado giran] · postes: de dónde cuelgan los farolillos · guirnaldas: entre qué postes
const PLANOS = [
  { w: 12, d: 10, puerta: [1.8, 2.26], casetas: [[-0.92, 1.42, 1], [0.92, 1.42, -1], [-0.92, 0.74, 1], [0.92, 0.74, -1], [-0.92, 0.06, 1], [0.92, 0.06, -1]], caballos: [0.25, 1.72, -0.52, 1.93, 1], paseo: [-1.7, -0.27, -0.5, 1.93, 1], jinetes: 6, tablao: [-2.35, 0.7, PI / 2, 0.8, 0.54], noria: [1.28, -1.6, 0.76, 10], tiovivo: [-0.2, -1.45, 0.45, 8], puestos: [['churros', -1.5, -1.45, 0], ['turron', 2.42, 0.35, -PI / 2], ['globos', 0.36, -1.02, 0]], cintas: [1.72, 0.85, 0.56], atados: [[2.42, 1.35, -PI / 2], [2.42, 1.6, -PI / 2]], calle: [0.6, -0.28, 1.76, 4], fuera: [[-2.7, -0.45], [-0.9, -0.85], [0.42, -0.82], [2.7, -0.4], [-2.75, 1.75], [2.75, 1.9], [-1.95, 1.85], [2.05, 1.85]] },
  { w: 8, d: 8, puerta: [1.6, 1.8], casetas: [[-0.86, 1.03, 1], [0.86, 1.03, -1], [-0.86, 0.36, 1], [0.86, 0.36, -1]], caballos: [0.22, 1.56, -0.2, 1.5, 1], paseo: [-1.54, -0.24, -0.2, 1.5, 1], jinetes: 4, tablao: [-1.28, -0.75, 0, 0.8, 0.5], noria: [1.18, -1.28, 0.6, 8], tiovivo: [0.02, -1.3, 0.4, 6], puestos: [['churros', -1.28, -1.62, 0], ['globos', 0.36, -0.68, 0]], cintas: [1.56, 0.7, 0.5], atados: [], calle: [0.55, 0.03, 1.36, 3], fuera: [[-1.85, -0.3], [-0.6, -0.5], [0.62, -0.5], [1.85, -0.3]] },
  { w: 6, d: 5, puerta: [1.35, 1.06], casetas: [[-0.98, 0.36, 1], [0.98, 0.36, -1]], paseo: [-0.42, 0.42, 0.3, 0.82, 1], jinetes: 0, tablao: [0, -0.42, 0, 0.7, 0.46], noria: [-0.95, -0.72, 0.42, 8], tiovivo: [0.92, -0.72, 0.38, 6], puestos: [['globos', 0.42, -0.02, 0]], atados: [], calle: [0.6, 0.03, 0.7, 2], fuera: [] },
  { w: 4, d: 4, puerta: [1.15, 0.84], casetas: [[-0.6, 0.02, 1]], jinetes: 0, tablao: [0.36, -0.42, 0, 0.62, 0.44], puestos: [['turron', 0.74, 0.16, -PI / 2]], atados: [], calle: [0.52, -0.31, 0.36, 2], fuera: [] },
];

// Una vuelta con las esquinas redondas. punto(s): x, z y hacia dónde va. El rumbo gira siempre hacia el mismo lado
function vuelta([x0, x1, z0, z1]) {
  const r = Math.min(0.26, (x1 - x0) / 2.01, (z1 - z0) / 2.01), a = z1 - z0 - 2 * r, b = x1 - x0 - 2 * r, q = (PI / 2) * r, largo = 2 * (a + b) + 4 * q;
  // sube por x0 hacia -z, cruza por z0 hacia +x, baja por x1 y vuelve por z1
  const T = [[a, x0, z1 - r, PI], [q, x0 + r, z0 + r, PI, 1], [b, x0 + r, z0, PI / 2], [q, x1 - r, z0 + r, PI / 2, 1], [a, x1, z0 + r, 0], [q, x1 - r, z1 - r, 0, 1], [b, x1 - r, z1, -PI / 2], [q, x0 + r, z1 - r, -PI / 2, 1]];
  return { largo, punto(s, o) { s = ((s % largo) + largo) % largo; for (const [l, x, z, g, c] of T) { if (s > l) { s -= l; continue; } if (!c) { o.x = x + Math.sin(g) * s; o.z = z + Math.cos(g) * s; o.a = g; } else { const h = g - s / r; o.a = h; o.x = x + Math.cos(h) * r; o.z = z - Math.sin(h) * r; } return o; } return o; } };
}

// ---------------- Dónde se pone ----------------
// El mayor de los planos que quepa cerca del centro. Junto a una calle o, si no, con una senda hasta ella
function busca(W, cx, cz) {
  const { map } = W, T = terrain(W.t), A = 26, X0 = lim(toCell(cx) - A, 1, N - 2), Y0 = lim(toCell(cz) - A, 1, N - 2), X1 = lim(toCell(cx) + A, 1, N - 2), Y1 = lim(toCell(cz) + A, 1, N - 2), w = X1 - X0 + 1, h = Y1 - Y0 + 1, S = new Int32Array((w + 1) * (h + 1)), F = new Int32Array((w + 1) * (h + 1));
  const via = new Set(W.t.via || []); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Y0 + y) * N + X0 + x, k = (y + 1) * (w + 1) + x + 1; S[k] = S[k - 1] + S[k - w - 1] - S[k - w - 2] + (map[i] || W.roza(i) || T.wet[i] || via.has(i) ? 1 : 0); F[k] = F[k - 1] + F[k - w - 1] - F[k - w - 2] + (T.mine(X0 + x, Y0 + y) ? 0 : 1); }
  const suma = (M, x, y, a, b) => M[(y + b) * (w + 1) + x + a] - M[y * (w + 1) + x + a] - M[(y + b) * (w + 1) + x] + M[y * (w + 1) + x], libre = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !map[y * N + x] && !W.roza(y * N + x) && !T.wet[y * N + x];
  // A cuántas casillas está la calle más cercana, por lo que esté libre, y por dónde se va
  const salto = new Int16Array(N * N).fill(-1), por = new Int32Array(N * N), cola = []; for (let y = Math.max(0, Y0 - 9); y <= Math.min(N - 1, Y1 + 9); y++) for (let x = Math.max(0, X0 - 9); x <= Math.min(N - 1, X1 + 9); x++) if (map[y * N + x] < 0 || via.has(y * N + x)) { salto[y * N + x] = 0; cola.push(y * N + x); }
  for (let q = 0; q < cola.length; q++) { const i = cola[q], x = i % N, y = (i / N) | 0; if (salto[i] > 12) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (libre(x + a, y + b) && salto[i + b * N + a] < 0) { salto[i + b * N + a] = salto[i] + 1; por[i + b * N + a] = i; cola.push(i + b * N + a); } }
  for (const P of PLANOS) {
    let m = null; for (let k = 0; k < 4; k++) { // k: hacia dónde mira la portada: +z, +x, -z, -x
      const a = k % 2 ? P.d : P.w, b = k % 2 ? P.w : P.d; for (let y = 0; y + b <= h; y++) for (let x = 0; x + a <= w; x++) {
        if (suma(S, x, y, a, b)) continue; const X = X0 + x, Y = Y0 + y, mx = X + a / 2, my = Y + b / 2, D = Math.hypot((mx - toCell(cx)) * CELL, (my - toCell(cz)) * CELL), fu = suma(F, x, y, a, b) / (a * b);
        const calles = cola.length > 0, puerta = (k === 0 ? [[mx - 1, Y + b], [mx, Y + b]] : k === 2 ? [[mx - 1, Y - 1], [mx, Y - 1]] : k === 1 ? [[X + a, my - 1], [X + a, my]] : [[X - 1, my - 1], [X - 1, my]]).map(([u, v]) => Math.floor(v) * N + Math.floor(u)), g = Math.max(...puerta.map((i) => (salto[i] < 0 ? (calles ? 99 : 0) : salto[i]))); if (g > 12) continue; // las dos casillas que hay delante de la puerta
        let ve = 0; for (let i = 0; i < 12; i++) { const u = (i % 4) - 2, r = (i >> 2) + (k < 2 ? 0 : 1), [p, q] = k === 0 ? [mx + u, Y + b + r] : k === 2 ? [mx + u, Y - r] : k === 1 ? [X + a + r, my + u] : [X - r, my + u]; if (map[Math.floor(q) * N + Math.floor(p)] > 0) ve++; } // casas que taparían la portada
        const v = D + fu * 5 + ve * 0.4 + g * 0.35 + (k === 0 ? 0 : k === 2 ? 0.8 : 0.4); if (m && v > m.v + 2.4) continue;
        let y0 = 1e9, y1 = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const q = W.suelo((X + (a * i) / 4) * CELL - HALF, (Y + (b * j) / 4) * CELL - HALF); y0 = Math.min(y0, q); y1 = Math.max(y1, q); } const des = y1 - y0; if (des > 0.12 + a * 0.03) continue; const p = v + des * 9; if (m && p >= m.p) continue;
        const senda = [], dentro = (i) => { const u = i % N, w = (i / N) | 0; return u >= X && u < X + a && w >= Y && w < Y + b; }; let i = salto[puerta[0]] < salto[puerta[1]] ? puerta[0] : puerta[1]; while (g && salto[i] > 0 && !dentro(i)) { senda.push(i); i = por[i]; } if (g && dentro(i)) continue; if (g) senda.push(i);
        m = { P, p, v, a: (k * PI) / 2, x: mx * CELL - HALF, z: my * CELL - HALF, y: W.suelo(mx * CELL - HALF, my * CELL - HALF), senda, X, Y, A: a, B: b };
      }
    }
    if (m) return m;
  }
  return null;
}

// Lo que hacen los brazos al bailar: entre abajo, por delante del talle, y arriba, sobre la cabeza. l: 1 el izquierdo, -1 el derecho
const ALTO = [[0.5, 0.82, 0.12], [-0.42, 0.86, 0.22]], BAJO = [[0.62, -0.7, 0.3], [-0.62, 0.02, 0.76]];
export function brazo(F, i, l, k, t) { for (let j = 0; j < 2; j++) { const q = F[i + j]; q[1] = (BAJO[j][0] + (ALTO[j][0] - BAJO[j][0]) * k) * l; q[2] = BAJO[j][1] + (ALTO[j][1] - BAJO[j][1]) * k; q[3] = BAJO[j][2] + (ALTO[j][2] - BAJO[j][2]) * k + Math.sin(k * PI) * 0.35; } const m = F[i + 2]; m[1] = l * (-0.5 + 0.5 * Math.cos(t)); m[2] = k * 0.8 + 0.3 * Math.sin(t); m[3] = 0.5 - k * 0.3; m[4] = l * Math.sin(t) * 0.9; }

// raiz: dónde se cuelga · mat: el material de los edificios · quieto: «Reducir animaciones»
export function crearFerial({ raiz, mat, quieto }) {
  const grupo = new THREE.Group(), S = new THREE.Group(); raiz.add(grupo); S.scale.setScalar(1 / U); grupo.add(S); grupo.visible = false;
  let sitio = null, nivel = 3, clave = '', fija = null, suelo = null, cuadra = null, rueda = null, caballitos = null, faroles = null, charcos = null, gente = [], bultos = [], celdas = new Set(), jinetes = [], monturas = [], colgados = [], lamparas = [], W = null, t = 0, s1 = 0, s2 = 0, prisa = 1, prisa2 = 1, lejos = 0, cal = null; const o = {}, tramos = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const { m: papelM, u: papelU } = papel(), { g: charcoG, m: charcoM } = crearCharco(); charcoM.uniforms.uF.value = 0;
  const albero = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  // De un punto del recinto (el frente, hacia +z) al pueblo
  const alli = (x, z) => { const k = Math.cos(sitio.a), n = Math.sin(sitio.a); return [sitio.x + x * k + z * n, sitio.z - x * n + z * k]; }, alto = (x, z) => W.suelo(...alli(x, z)), asienta = (x, z, a, b) => Math.max(alto(x, z), alto(x - a, z - b), alto(x + a, z - b), alto(x - a, z + b), alto(x + a, z + b));
  const estorba = (x, z, a, b, g = 0) => { const [X, Z] = alli(x, z); bultos.push({ x: X, z: Z, c: Math.cos(sitio.a + g), n: Math.sin(sitio.a + g), a, b }); };
  const quita = (m) => { if (!m) return null; grupo.remove(m); m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); return null; };

  // El albero: una tela pegada al terreno que se deshace en los bordes
  function alberea() {
    for (let y = 0; y < sitio.B; y++) for (let x = 0; x < sitio.A; x++) celdas.add((sitio.Y + y) * N + sitio.X + x); for (const i of sitio.senda) if (!W.map[i]) celdas.add(i);
    const R = sitio.P, a = (R.w * CELL) / 2, b = (R.d * CELL) / 2, H = 0.125, nx = Math.round((2 * a) / H), nz = Math.round((2 * b) / H), G = [], C = [], I = [], tierra = (X, Z, k) => { const h = hash2(Math.round(X * 9), Math.round(Z * 9), 5), y = W.suelo(X, Z) + 0.016; G.push(X, y, Z); c.set(0xD7A24B).multiplyScalar(0.88 + h * 0.16); C.push(c.r, c.g, c.b, k); }, pon = (x, z, k) => tierra(...alli(x, z), k);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -a + i * H, z = -b + j * H, e = Math.min(a - Math.abs(x), b - Math.abs(z)) + (hash2(i, j, 77) - 0.5) * 0.2; pon(x, z, z > b - 0.3 && Math.abs(x) < R.puerta[0] / 2 ? 0.95 : lim(e / 0.22, 0, 0.95)); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
    if (sitio.senda.length) { // la senda hasta la calle: un hilo de casillas, con la tierra más clara hacia los lados
      const L = [alli(0, b - 0.1), alli(0, b + CELL * 0.4), ...sitio.senda.map((i) => [cellX(i % N), cellX((i / N) | 0)])], ve = new Set(), cerca = (x, z) => { let m = 9; for (let k = 0; k < L.length - 1; k++) { const [p, q] = [L[k], L[k + 1]], u = q[0] - p[0], w = q[1] - p[1], t = lim(((x - p[0]) * u + (z - p[1]) * w) / (u * u + w * w || 1), 0, 1); m = Math.min(m, Math.hypot(p[0] + u * t - x, p[1] + w * t - z)); } return m; };
      for (const i of sitio.senda) { if (W.map[i] < 0) continue; for (const [u, w] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = i + w * N + u; if (!W.map[q] && (q === i || !celdas.has(q))) ve.add(q); } }
      for (const i of ve) { const de = G.length / 3, X = (i % N) * CELL - HALF, Z = ((i / N) | 0) * CELL - HALF; for (let j = 0; j <= 4; j++) for (let k = 0; k <= 4; k++) { const x = X + k * H, z = Z + j * H; tierra(x, z, lim((0.3 + (hash2(Math.round(x * 8), Math.round(z * 8), 78) - 0.5) * 0.12 - cerca(x, z)) / 0.13, 0, 0.92)); } for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) { const q = de + j * 5 + k; I.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q.setIndex(I); q.computeVertexNormals(); suelo = new THREE.Mesh(q, albero); suelo.receiveShadow = true; grupo.add(suelo);
  }

  // ---- Lo que no se mueve, en una sola malla ----
  function construye() {
    const R = sitio.P, b = new Builder(160, nivel < 2 ? 1 : 0), G = [], F = []; b.liso = true; tramos.length = 0; colgados = []; lamparas = []; bultos = []; let L = [];
    // en(x, z, giro, medio ancho, medio fondo): la pieza que venga, ahí; sus luces, con ella
    const en = (x, z, g, a, d, hace, choca = true) => { const [X, Z] = alli(x, z), y = asienta(x, z, g ? d : a, g ? a : d) + 0.012, h = sitio.a + g, k = Math.cos(h), n = Math.sin(h), va = ([u, v, w]) => [X + u * k + w * n, y + v, Z - u * n + w * k]; L = []; b.push(X, y, Z, h); hace(b, L); b.pop(); for (const [p, q, comba, col] of L) tramos.push([va(p), va(q), comba, col, x + z, 1]); if (choca) estorba(x, z, a, d, g); return { va, y }; };
    const [pw, pz] = R.puerta; en(0, pz, 0, pw / 2, 0.06, (q, l) => { const p = portada(q, pw, l); for (const x of p.pilares) estorba(x, pz, 0.075, 0.075); }, false);
    R.casetas.forEach(([x, z, lado], i) => { const k = [1, 0, 0, 1, 2, 3][i % 6], { va, y } = en(x, z, (lado * PI) / 2, 0.31, 0.3, (q, l) => caseta(q, 0.62, 0.6, LONAS[k][0], i, l)); lamparas.push({ p: new THREE.Vector3(...va([0, 0.3, 0])), s: 0.34, ph: i }); F.push([...va([0, 0.036, 0.02]), 0.95]); sitio.pisos.push({ va, y, i }); });
    if (R.tablao) { const [x, z, g, w, d] = R.tablao; sitio.tabla = en(x, z, g, w / 2, d / 2, (q) => { tablao(q, w, d); silla(q, 0, -d / 2 + 0.07, 0, 0x0D6E48, 0.039); guitarra(q, -0.004, 0.112, -d / 2 + 0.103); }); F.push([...sitio.tabla.va([0, 0.05, 0]), 1.2]); }
    for (const [que, x, z, g] of R.puestos) { const p = en(x, z, g, que === 'globos' ? 0.03 : 0.23, que === 'globos' ? 0.03 : 0.12, (q, l) => puesto(q, que, l)); sitio.puestos[que] = p; if (que !== 'globos') { lamparas.push({ p: new THREE.Vector3(...p.va([0, 0.22, 0.06])), s: 0.3, ph: x }); F.push([...p.va([0, 0.02, 0.2]), 0.8]); } }
    if (R.cintas && nivel > 0) { const [x, z, w] = R.cintas; en(x, z, 0, w / 2, 0.02, (q) => cintas(q, w), false); for (const s of [-1, 1]) estorba(x + (s * w) / 2, z, 0.02, 0.02); }
    if (R.atados.length) { const x = R.atados[0][0] - 0.2, z = (R.atados[0][1] + R.atados[1][1]) / 2; en(x, z, 0, 0.02, 0.3, (q) => { for (const k of [-0.26, 0, 0.26]) q.box(0.016, 0.13, 0.016, 0, -0.03, k, 0x8A5A34, NO); q.box(0.012, 0.012, 0.6, 0, 0.09, 0, 0x8A5A34, NO); }); for (const [a, d] of R.atados) estorba(a, d, 0.14, 0.05); }
    // Los postes y las guirnaldas de farolillos: a los dos lados de la calle, cruzándola en zigzag, y por fuera
    const V = [], poste = (x, z, h = 0.62) => { const [X, Z] = alli(x, z), y = alto(x, z); b.push(X, y, Z, 0); b.cyl(0.0065, 0.009, h + 0.03, 5, 0, -0.03, 0, 0xF1EEE6, NO); b.ico(0.013, 0, h + 0.005, 0, 0xE0A92F, NO); for (let i = 0; i < 4; i++) b.cyl(0.0094, 0.0098, 0.03, 5, 0, 0.06 + i * 0.12, 0, i % 2 ? 0xB3202A : 0x0D6E48, NO); b.pop(); estorba(x, z, 0.012, 0.012); return [X, y + h, Z]; };
    const [cx, z0, z1, n] = R.calle, A = [], B = []; for (let i = 0; i < n; i++) { const z = z0 + ((z1 - z0) * i) / (n - 1); A.push(poste(-cx, z)); B.push(poste(cx, z)); } for (let i = 0; i < n; i++) { V.push([A[i], B[i]]); if (i) V.push(i % 2 ? [A[i - 1], B[i]] : [B[i - 1], A[i]]); }
    const O = R.fuera.map(([x, z]) => poste(x, z, 0.58)); if (O.length >= 4) { V.push([O[0], O[1]], [O[1], O[2]], [O[2], O[3]], [O[1], A[0]], [O[2], B[0]]); if (O.length > 7) V.push([O[4], O[6]], [O[6], A[n - 1]], [O[5], O[7]], [O[7], B[n - 1]]); }
    const paso = nivel > 3 ? 0.13 : nivel > 1 ? 0.17 : 0.26; V.forEach(([p, q], j) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.max(2, Math.round(d / paso)), comba = d * 0.075; tramos.push([p, q, comba, j % 3 === 1 ? 2 : 0, j * 0.7, 0]); for (let i = 1; i < k; i++) { const u = i / k; colgados.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - comba * 4 * u * (1 - u) - 0.004, p[2] + (q[2] - p[2]) * u, i + j]); } });
    for (let i = 0; i < n; i += 2) { const z = z0 + ((z1 - z0) * i) / (n - 1), [X, Z] = alli(0, z); F.push([X, alto(0, z) + 0.024, Z, 1.9]); } { const [X, Z] = alli(0, pz - 0.05); F.push([X, alto(0, pz) + 0.024, Z, 2.2]); }
    const m = b.build(); G.push(...m.props); for (const q of m.props) if (q.t === 'smoke') sitio.humo.push({ p: new THREE.Vector3(...q.p), ph: 3 }); fija = new THREE.Mesh(m.geo, mat); fija.castShadow = fija.receiveShadow = true; grupo.add(fija);
    if (R.noria) gira(R); charcos = new THREE.InstancedMesh(charcoG, charcoM, F.length); charcos.frustumCulled = false; charcos.renderOrder = 1; F.forEach(([x, y, z, r], i) => charcos.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), E.set(r, 1, r)))); E.set(1, 1, 1); grupo.add(charcos);
  }
  // Las guirnaldas de aquí y las que se cuelgan en las calles: todas juntas
  function cuelga(mas) {
    if (faroles) { grupo.remove(faroles); faroles.geometry.dispose(); faroles.dispose(); faroles = null; } const L = [...colgados, ...mas]; if (!L.length) return; faroles = new THREE.InstancedMesh(farolillo(nivel > 4 ? 2 : nivel > 3 ? 1 : 0), papelM, L.length); faroles.frustumCulled = false; raiz.add(faroles);
    L.forEach(([x, y, z, k], i) => { const e = 1.15 + hash2(i, k, 3) * 0.2; faroles.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, i * 1.7), E.set(e, e, e))); faroles.setColorAt(i, c.set(PAPELES[((k % 4) + 4) % 4])); }); E.set(1, 1, 1);
  }

  // ---- La noria y el tiovivo: cada uno gira con sus luces ----
  function gira(R) {
    const n = R.noria && noria(R.noria[2], R.noria[3]), v = R.tiovivo && tiovivo(R.tiovivo[2], R.tiovivo[3]), pon = (g, x, z, y) => { const m = new THREE.Mesh(g, mat), [X, Z] = alli(x, z); m.position.set(X, y, Z); m.rotation.y = sitio.a; m.receiveShadow = true; grupo.add(m); return m; }, enciende = (m, L) => { const l = crearLuces(L.length); l.empieza(); L.forEach(([p, q, comba, k], i) => l.pon(p, q, comba, k, i * 0.13, 1)); l.acaba(); m.add(l.malla); if (cal) for (const k of ['uE', 'uPx', 'uT']) l.u[k].value = cal[k].value; if (cal) l.u.uLejos.value.copy(cal.uLejos.value); return l; };
    if (n) { const [x, z, r] = R.noria, y = asienta(x, z, r * 0.6, 0.25) + 0.012, pie = pon(n.pie, x, z, y), g = pon(n.rueda, x, z, y + n.y), B = n.barcas.map((q) => { const m = new THREE.InstancedMesh(q, mat, n.n / 2); m.frustumCulled = false; grupo.add(m); return m; }); pie.castShadow = true; rueda = { pie, g, B, r, n: n.n, luces: enciende(g, n.luces), a: 0.2 }; estorba(x, z, r * 0.64, 0.26); estorba(x + r * 0.52, z + 0.3, 0.07, 0.06); }
    if (v) { const [x, z, r] = R.tiovivo, y = asienta(x, z, r * 0.8, r * 0.8) + 0.012, pie = pon(v.pie, x, z, y), g = pon(v.rueda, x, z, y); pie.castShadow = true; caballitos = { pie, g, r, y, sitios: v.sitios, luces: enciende(g, v.luces), a: 0 }; estorba(x, z, r * 1.06, r * 1.06); }
  }
  function mueveRueda() {
    if (rueda) { const { g, B, r, n, a } = rueda, k = Math.cos(sitio.a), m = Math.sin(sitio.a); g.rotation.set(0, sitio.a, a, 'YXZ'); Q.setFromAxisAngle(Y, sitio.a); for (let i = 0; i < n; i++) { const h = a + (i / n) * PI * 2, x = Math.cos(h) * r; B[i % 2].setMatrixAt(i >> 1, M.compose(P.set(g.position.x + x * k, g.position.y + Math.sin(h) * r, g.position.z - x * m), Q, E)); } for (const q of B) q.instanceMatrix.needsUpdate = true; }
    if (caballitos) caballitos.g.rotation.y = sitio.a + caballitos.a;
  }

  // ---- Los caballos: los del paseo, los atados y los del tiovivo ----
  const rosa = [[0xF1EEE6, 0xE0A92F], [0xD9788A, 0xF1EEE6], [0x8FB6D9, 0xF1EEE6], [0xE9D9B0, 0xB3202A]], ANDAR = 1.42;
  let ida = null, ronda = null; const enCaballos = (s) => { ida.punto(s, o); const [X, Z] = alli(o.x, o.z), a = o.a + sitio.a, e = 0.07, y = (W.suelo(X + Math.sin(a) * e, Z + Math.cos(a) * e) + W.suelo(X - Math.sin(a) * e, Z - Math.cos(a) * e)) / 2 + 0.014; return { x: X, y, z: Z, a, in: Math.atan2(W.suelo(X + Math.sin(a) * e, Z + Math.cos(a) * e) - W.suelo(X - Math.sin(a) * e, Z - Math.cos(a) * e), 2 * e), lx: o.x, lz: o.z }; };
  function ensilla(cam) {
    if (!cuadra) return; cuadra.empieza(); const cerca = (x, y, z) => nivel > 2 && Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) < (nivel > 4 ? 1.8 : 1.1), v = quieto ? 0 : prisa;
    for (const j of jinetes) { const h = j.h; cuadra.pon('caballo', h.x * U, h.y * U, h.z * U, h.a, ((s1 + j.s) * U) / ANDAR + j.f, v, t + j.f * 7, j.capa, cerca(h.x, h.y, h.z), h.in, 1); }
    for (const q of monturas) cuadra.pon('caballo', q.x * U, q.y * U, q.z * U, q.a, 0, 0, t + q.f * 9, q.capa, cerca(q.x, q.y, q.z), 0, 1);
    if (caballitos && lejos < 14) caballitos.sitios.forEach(([a, r], i) => { const h = a + caballitos.a + sitio.a, x = caballitos.g.position.x + Math.sin(h) * r, z = caballitos.g.position.z + Math.cos(h) * r; cuadra.pon('caballo', x * U, (caballitos.y + 0.062 + sube(i)) * U, z * U, h + PI / 2, 0.12, 0.9, 0, rosa[i % 4], nivel > 4 && cerca(x, caballitos.y, z), 0, 0.56); }); cuadra.acaba();
  }
  const sube = (i) => 0.016 + Math.sin(t * 1.5 + i * 2.1) * 0.014;

  // ---- La gente ----
  // q: el papel de cada uno (js/gente-fiestas.js). Aquí se le da su sitio y, al que se mueve, su manera de moverse
  function reparte() {
    const R = sitio.P, L = feriantes({ nivel, casetas: R.casetas.length, jinetes: jinetes.length, paseo: ronda ? Math.round(ronda.largo * (nivel > 1 ? 1.7 : 1.1)) : 0, tablao: !!R.tablao, tiovivo: R.tiovivo ? R.tiovivo[3] : 0, puestos: R.puestos.map((p) => p[0]), atado: R.atados[0], cuerda: R.cintas }); gente = [];
    for (const q of L) { let p = null; const g = { ...q }; const de = (lugar, x, z, y = 0) => { const [X, Yy, Z] = lugar.va([x, y, z]); return { x: X, y: Yy, z: Z }; }, a = q.a || 0;
      if (q.en === 'caseta') { const C = sitio.pisos[q.c], h = (R.casetas[q.c][2] * PI) / 2; p = { ...de(C, q.x, q.z, 0.03), a: sitio.a + h + a }; }
      else if (q.en === 'tablao') { const h = R.tablao[2]; p = { ...de(sitio.tabla, q.x, q.z, q.y == null ? 0.04 : q.y), a: sitio.a + h + a }; if (q.y != null) p.y = null; if (q.mira) g.mira = sitio.tabla.va(q.mira); }
      else if (q.en === 'puesto') { const D = sitio.puestos[q.c], h = R.puestos.find((k) => k[0] === q.c)[3]; p = { ...de(D, q.x, q.z), a: sitio.a + h + a }; if (!q.sube) p.y = null; }
      else if (q.en === 'recinto') { const [X, Z] = alli(q.x, q.z); p = { x: X, y: null, z: Z, a: sitio.a + a }; }
      else if (q.en === 'noria') { const [x, z, r] = R.noria, [X, Z] = alli(x + q.x * r, z + q.z); p = { x: X, y: null, z: Z, a: sitio.a + a }; }
      else if (q.en === 'espera') { const [x, z, r] = R.tiovivo, [X, Z] = alli(x + Math.sin(q.g) * (r + 0.13), z + Math.cos(q.g) * (r + 0.13)); p = { x: X, y: null, z: Z, a: sitio.a + q.g + PI }; }
      else p = { x: sitio.x, y: sitio.y, z: sitio.z, a: 0 };
      gente.push({ ...g, lx: q.x, lz: q.z, ...p, k: `e${q.k}` });
    } mueveGente(null, 0); return gente;
  }
  function mueveGente(vecinos, dt) {
    const pon = (q, x, y, z, a, vel) => { const p = vecinos && vecinos.fijo(q.k); if (!p) { if (!vecinos) Object.assign(q, { x, y, z, a }); return null; } p.x = x * U; p.y = y * U; p.z = z * U; p.puesto.giro = p.rumbo = p.quiere = a; p.puesto.vel = vel; return p; };
    for (const q of gente) {
      if (q.va === 'monta') { const j = jinetes[q.c]; if (!j) continue; const h = j.h, at = q.grupa ? -0.036 : 0.004, base = q.grupa ? 0.1025 : (SILLA * 1.03 - 0.71) / U, y = h.y + base + Math.abs(Math.sin((((s1 + j.s) * U) / ANDAR + j.f) * PI * 2)) * 0.0018 * (quieto ? 0 : prisa) + Math.sin(h.in) * at; pon(q, h.x + Math.sin(h.a) * at, y, h.z + Math.cos(h.a) * at, h.a + (q.grupa ? PI / 2 : 0), 0); if (q.alza) alza(q, h, dt); }
      else if (q.va === 'gira') { if (!caballitos) continue; const [a, r] = caballitos.sitios[q.c], h = a + caballitos.a + sitio.a; pon(q, caballitos.g.position.x + Math.sin(h) * r, caballitos.y + 0.062 + sube(q.c) + (SILLA * 0.56) / U - q.pierna, caballitos.g.position.z + Math.cos(h) * r, h + PI / 2, 0); }
      else if (q.va === 'pasea') { ronda.punto(s2 + q.s * ronda.largo, o); const x = o.x + q.lado * Math.cos(o.a), z = o.z - q.lado * Math.sin(o.a), [X, Z] = alli(x, z); pon(q, X, W.suelo(X, Z) + 0.018, Z, o.a + sitio.a, quieto ? 0 : PASEA * U * prisa2); }
      else if (q.va === 'baila') baila(q, pon);
      else if (q.va === 'palmas') { const k = quieto ? 0.4 : Math.pow(Math.abs(Math.sin(t * PI * 1.45 + q.f)), 0.6), F = q.fuerza; for (const i of [0, 3]) { const l = i ? -1 : 1; F[i + 1][1] = -l * (0.62 - k * 0.3); } }
      else if (q.va === 'toca' && !quieto) { q.fuerza[4][2] = -0.12 + Math.sin(t * 9.1) * 0.1; }
    }
  }
  // Al pasar bajo la cuerda, alza el brazo para coger la cinta
  function alza(q, h, dt) { const R = sitio.P.cintas; if (!R) return; const d = Math.hypot(h.lx - R[0], h.lz - R[1]), k = suave(lim((0.34 - d) / 0.24, 0, 1)); q.alzado = k; const F = q.fuerza; F[3][1] = -0.3 + k * 0.12; F[3][2] = -0.92 + k * 1.86; F[3][3] = 0.12 + k * 0.2; F[4][1] = 0.05 * (1 - k) - 0.05 * k; F[4][2] = -0.5 + k * 1.48; F[4][3] = 0.82 - k * 0.6; }
  // Las sevillanas: paseíllos, pasadas en las que cambian de sitio, y vueltas. Cada pareja, a lo suyo
  const PASOS = [0, 0, 1, 0, 2, 1, 0, 1, 2, 1], DURA = 2.07; // 0 paseíllo · 1 pasada · 2 vuelta · segundos de cada uno: tres compases
  function baila(q, pon) {
    const T = (quieto ? 0.6 : t) + q.c * 0.9 * DURA, n = Math.floor(T / DURA), u = T / DURA - n, i = ((n % 10) + 10) % 10; let gir = 0; for (let k = 0; k < i; k++) if (PASOS[k] === 1) gir++; gir += Math.floor(n / 10) * 4; const e = suave(u), que = PASOS[i], g = (gir + (que === 1 ? e : 0)) * PI + q.g0, l = q.e ? 1 : -1, r = 0.056 - (que === 1 ? Math.sin(u * PI) * 0.014 : 0) + (que === 0 ? Math.sin(u * PI * 2) * 0.012 : 0);
    const x = q.lx + Math.sin(g) * r * l, z = q.lz + Math.cos(g) * r * l, [X, Yy, Z] = sitio.tabla.va([x, 0.04, z]), mira = sitio.a + sitio.P.tablao[2] + g + (l > 0 ? PI : 0) + (que === 1 ? Math.sin(u * PI) * 0.7 : que === 2 ? e * PI * 2 : 0); pon(q, X, Yy, Z, mira, quieto ? 0 : que === 0 ? 0.32 + 0.2 * Math.abs(Math.cos(u * PI * 2)) : 0.62);
    const A = 0.5 - 0.5 * Math.cos((T * PI) / DURA + q.e * 0.5), w = T * 5.2; brazo(q.fuerza, 0, 1, A, w); brazo(q.fuerza, 3, -1, 1 - A * 0.85, w + 1.3);
  }

  return {
    get hay() { return !!sitio; }, get sitio() { return sitio; }, ocupa: celdas, tiene: (i) => celdas.has(i), get tramos() { return tramos; }, get jinetes() { return jinetes; }, dbg: { get t() { return t; }, set t(v) { t = v; }, get rueda() { return rueda; }, get suelo() { return suelo; }, get faroles() { return faroles; } },
    // Dónde suena la feria, y qué: donde se baila
    banda: () => { if (!sitio || quieto) return null; const [x, z] = sitio.P.tablao ? alli(sitio.P.tablao[0], sitio.P.tablao[1]) : [sitio.x, sitio.z]; return { x, z, toque: 'sevillanas' }; },
    choca: (x, z, r) => !!sitio && (bultos.some((q) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + r && Math.abs(dx * q.n + dz * q.c) < q.b + r; }) || jinetes.some((j) => { const dx = x - j.h.x, dz = z - j.h.z, k = Math.cos(j.h.a), m = Math.sin(j.h.a); return Math.abs(dx * k - dz * m) < 0.03 + r && Math.abs(dx * m + dz * k) < 0.12 + r; })),
    // cx, cz: el centro del pueblo. Devuelve quién va a cada sitio, o null si no cabe en ninguna parte
    monta(w, cx, cz, calidad) {
      W = w; nivel = calidad; const era = sitio, m = busca(W, cx, cz); sitio = m && Object.assign(m, { pisos: [], puestos: {}, humo: [], bx: m.x, bz: m.z }); const k = m ? [m.x, m.z, m.a, m.P.w, m.y.toFixed(3), m.senda.length, nivel].join() : ''; grupo.visible = !!m; if (k && k === clave) { sitio = era; return sitio.gente; } clave = k; // en el mismo sitio, no hay nada que rehacer
      this.vacia(); if (!m) return null; const R = m.P; ida = R.caballos ? vuelta(R.caballos) : null; ronda = R.paseo ? vuelta(R.paseo) : null; alberea(); construye();
      const n = ida ? (nivel > 1 ? R.jinetes : Math.ceil(R.jinetes / 2)) : 0; jinetes = Array.from({ length: n }, (_, i) => ({ s: ((i + (hash2(i, 3, 8) - 0.5) * 0.4) / n) * ida.largo, f: hash2(i, 5, 8), capa: CAPAS[(i * 5 + 1) % 6] })); monturas = R.atados.map(([x, z, a], i) => { const [X, Z] = alli(x, z); return { x: X, y: alto(x, z) + 0.013, z: Z, a: sitio.a + a, f: i * 0.4, capa: CAPAS[(i * 2 + 3) % 6] }; });
      const cupo = n + monturas.length + (R.tiovivo ? R.tiovivo[3] : 0); if (cupo) cuadra = crearCuadra(S, ['caballo'], cupo); for (const j of jinetes) j.h = enCaballos(s1 + j.s); mueveRueda(); sitio.gente = reparte(); sitio.lamps = lamparas;
      const f = R.d * CELL; Object.assign(sitio, { mira: [[0, 0.3, R.puerta[1]], [-R.w * 0.15, 0.2, 0.3], [R.w * 0.15, 0.2, 0.3]].map(([x, y, z]) => { const [X, Z] = alli(x, z); return [X, sitio.y + y, Z]; }), ancho: R.puerta[0] / 2 + 0.45, alto: 1.05, desde: 0.2 }); [sitio.bx, sitio.bz] = alli(0, f * 0.24); return sitio.gente;
    },
    cuelga,
    vacia() { fija = quita(fija); suelo = quita(suelo); for (const q of [rueda, caballitos]) if (q) { quita(q.pie); q.luces.suelta(); quita(q.g); for (const m of q.B || []) quita(m); } rueda = caballitos = null; if (charcos) { grupo.remove(charcos); charcos.dispose(); charcos = null; } if (faroles) { raiz.remove(faroles); faroles.geometry.dispose(); faroles.dispose(); faroles = null; } if (cuadra) cuadra.suelta(); cuadra = null; jinetes = []; monturas = []; gente = []; bultos = []; celdas = new Set(); colgados = []; tramos.length = 0; },
    luz(u, V) { cal = u; papelU.uE.value = u.uE.value; for (const q of [rueda, caballitos]) if (q) { q.luces.u.uE.value = u.uE.value; q.luces.u.uLejos.value.copy(u.uLejos.value); } charcoM.uniforms.uF.value = V.lamp * 0.3; if (charcos) charcos.visible = V.lamp > 0.03; },
    brilla(u) { for (const q of [rueda, caballitos]) if (q) { q.luces.u.uT.value = u.uT.value; q.luces.u.uPx.value = u.uPx.value; } },
    // dt: segundos · yo: quien pasea, o null. Si se pone delante de un caballo, esperan todos
    paso(dt, vecinos, cam, yo) {
      if (!sitio) return; P.set(sitio.x, sitio.y + 0.5, sitio.z); lejos = cam.position.distanceTo(P); const R = Math.hypot(sitio.P.w, sitio.P.d) * CELL * 0.55 + 0.4, ty = Math.tan((cam.fov * PI) / 360) / (cam.zoom || 1), tx = ty * cam.aspect; P.applyMatrix4(cam.matrixWorldInverse); // si no entra en la imagen, no se dibuja
      const ve = (grupo.visible = -P.z > -R && Math.abs(P.x) < -P.z * tx + R * Math.hypot(1, tx) && Math.abs(P.y) < -P.z * ty + R * Math.hypot(1, ty));
      if (!quieto) {
        const delante = (h, l, a) => { const dx = yo.x - h.x, dz = yo.z - h.z, k = Math.cos(h.a), m = Math.sin(h.a), f = dx * m + dz * k; return f > 0 && f < l && Math.abs(dx * k - dz * m) < a; }; prisa += lim((yo && jinetes.some((j) => delante(j.h, 0.36, 0.09)) ? 0 : 1) - prisa, -dt * 1.8, dt * 0.7); prisa2 += lim((yo && ronda && gente.some((q) => { const p = q.va === 'pasea' && vecinos.fijo(q.k); return p && delante({ x: p.x / U, z: p.z / U, a: p.rumbo }, 0.12, 0.05); }) ? 0 : 1) - prisa2, -dt * 2.4, dt);
        t += dt; if (ida) s1 = (s1 + VEL * prisa * dt) % (ida.largo * 1000); if (ronda) s2 = (s2 + PASEA * prisa2 * dt) % (ronda.largo * 1000); if (rueda) rueda.a = (rueda.a + dt * 0.16) % (PI * 2); if (caballitos) caballitos.a = (caballitos.a + dt * 0.36) % (PI * 2);
      }
      for (const j of jinetes) j.h = enCaballos(s1 + j.s); mueveGente(vecinos, dt); if (!ve) return; mueveRueda(); ensilla(cam);
    },
    suelta() { this.vacia(); raiz.remove(grupo); papelM.dispose(); charcoG.dispose(); charcoM.dispose(); albero.dispose(); },
  };
}
