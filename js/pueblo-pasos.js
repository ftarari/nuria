// Los pasos de la Semana Santa: la canastilla, los faroles, el palio, las flores y las imágenes que van encima.
// Las imágenes son figuras como las de los vecinos (js/gente-taller.js), con su postura fija. Quién sale cada día está en
// js/semana-santa.js, y cómo se mueven, en js/pueblo-semana.js.
import * as THREE from './lib/three.min.js';
import { Builder } from './pueblo-modelos.js';
import { crearPersona } from './gente-vida.js';

const PI = Math.PI, NO = { noao: true }, LISO = { noao: true, sua: 1 }, FINO = { noao: true, fina: 1 };
export const ANCHO = 1.15, LARGO = 2.45; // medio ancho y medio largo de un paso, en metros: aquí todo va en metros
// Con qué está hecho cada uno: [color, sombra, realce]
const ORO = [0xC08C2C, 0x8E6220, 0xE6C25E], CAOBA = [0x55271A, 0x3A190F, 0xBFC4CA], OSCURA = [0x43241A, 0x2C1610, 0xD0A040], PLATA = [0xB9BEC4, 0x868D95, 0xE6E9EC];
const CERA = 0xF1E4C4, MADERA = 0x3B2418, LINO = 0xEDE6D8, BLANCO = 0xF4F0E6;
const suerte = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------- Piezas ----------------
// Formas de un metro, con las caras justas: un paso lleva cientos de ellas
const lista = (g) => (g.index ? g.toNonIndexed() : g).attributes.position.array, M4 = new THREE.Matrix4(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), CU = new THREE.Quaternion(), EU = new THREE.Euler();
const BOLA = lista(new THREE.IcosahedronGeometry(1, 0)), ESFERA = lista(new THREE.SphereGeometry(1, 9, 6)), MEDIA = lista(new THREE.SphereGeometry(1, 8, 3, 0, PI * 2, 0, PI / 2).rotateX(PI / 2)), FINA = lista(new THREE.SphereGeometry(1, 16, 11)), TUBOS = {};
const pon = (b, g, x, y, z, c, o, sx, sy, sz) => b.geo(g, c, M4.compose(V1.set(x, y, z), CU.setFromEuler(EU.set(o.rx || 0, o.ry || 0, o.rz || 0)), V2.set(sx, sy, sz)), o === NO ? LISO : { ...o, noao: true, sua: 1 });
export const esf = (b, r, x, y, z, c, o = NO) => pon(b, r < 0.035 && !(o.fina && b.rico) ? BOLA : r > 0.13 || b.rico && r > 0.08 ? FINA : ESFERA, x, y, z, c, o, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1)); // una bola · fina: redonda aunque sea pequeña
export const gota = (b, r, x, y, z, c, o = NO) => pon(b, MEDIA, x, y, z, c, o, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1)); // media, pegada a una pared que mira a +Z: los adornos tallados
export function tubo(b, r2, r1, h, seg, x, y, z, c, o = NO) { if (b.lite) seg = Math.min(seg, 5); const k = `${r2},${r1},${seg},${o.tapa ? 1 : 0}`; const g = TUBOS[k] || (TUBOS[k] = lista(new THREE.CylinderGeometry(r2, r1, 1, seg, 1, !o.tapa))); return pon(b, g, x, y + h / 2, z, c, o, 1, h, o.sz || 1); }
// Una superficie a partir de una rejilla de puntos, filas de abajo arriba. pinta(i, j): color de cada trozo · dentro: un punto hacia el que no mira
export function lamina(b, R, pinta, dentro) {
  const n = R.length, m = R[0].length, W = R.map((f) => f.map((v) => new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(b.m))), D = new THREE.Vector3(...dentro).applyMatrix4(b.m), gira = W.every((f) => f[0].distanceToSquared(f[m - 1]) < 1e-10), a = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3();
  const X = W.map((f, i) => f.map((v, j) => { const l = j ? f[j - 1] : gira ? f[m - 2] : v, r = j < m - 1 ? f[j + 1] : gira ? f[1] : v; return new THREE.Vector3().crossVectors(a.subVectors(r, l), c.subVectors(W[Math.min(n - 1, i + 1)][j], W[Math.max(0, i - 1)][j])).normalize(); }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], [A, B, C, E] = q.map(([u, v]) => W[u][v]), col = typeof pinta === 'function' ? pinta(i, j) : pinta; e.copy(A).add(B).add(C).add(E).multiplyScalar(0.25).sub(D); const s = c.crossVectors(a.subVectors(C, A), new THREE.Vector3().subVectors(E, B)).dot(e) < 0 ? -1 : 1; for (const t of s > 0 ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]) { b.VN[b.P.length / 9] = t.flatMap((k) => { const v = X[q[k][0]][q[k][1]]; return [v.x * s, v.y * s, v.z * s]; }); for (const k of t) { const v = W[q[k][0]][q[k][1]]; b.P.push(v.x, v.y, v.z); b._col(col, 1, NO, 1); } } }
}
// Moldura de planta rectangular: [alto, cuánto sale, color] de abajo arriba
export function moldura(b, A, L, P) { for (let i = 0; i < P.length - 1; i++) { const [y0, s0, c] = P[i], [y1, s1] = P[i + 1], q = (y, s) => [[-A - s, y, L + s], [A + s, y, L + s], [A + s, y, -L - s], [-A - s, y, -L - s]], a = q(y0, s0), d = q(y1, s1); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(a[k], a[n], d[n], d[k], c, [0, (y0 + y1) / 2, 0], NO); } } }
// Los puntos del contorno, cada paso metros, con hacia dónde mira cada uno
function contorno(A, L, paso) { const R = []; for (const [n, w, d, a] of [[0, A, L, 0], [1, L, A, PI / 2], [2, A, L, PI], [3, L, A, -PI / 2]]) { const k = Math.round((w * 2) / paso), s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < k; i++) { const u = -w + ((i + 0.5) * w * 2) / k; R.push({ x: u * c + d * s, z: -u * s + d * c, a, u, w, n, i, k }); } } return R; }

// Faldones, respiraderos y, si es de Cristo, la canastilla. Devuelve a qué altura queda el suelo
export function mesa(b, M, tela, { canasta = true, A = ANCHO, L = LARGO } = {}) {
  const [c, s, r] = M; b.box(A * 2 - 0.16, 1, L * 2 - 0.16, 0, 0.12, 0, 0x17120F, NO);
  // El terciopelo, con sus pliegues y su fleco
  const n = b.lite ? 1 : 2, P = contorno(A - 0.03, L - 0.03, b.lite ? 0.6 : 0.16), tono = (k) => new THREE.Color(tela).multiplyScalar(k).getHex(); for (const p of P) { const h = (p.w * 2) / p.k / 2, S = Math.sin(p.a), C = Math.cos(p.a), q = (u, d, y) => [p.x + u * C + d * S, y, p.z - u * S + d * C], o = b.lite ? 0 : 0.028; for (let i = 0; i < n; i++) { const u0 = -h + (i * h * 2) / n, u1 = u0 + (h * 2) / n, d0 = i ? o : 0, d1 = i ? 0 : o; b.quad(q(u0, d0 * 1.5, 0.09), q(u1, d1 * 1.5, 0.09), q(u1, d1, 1.1), q(u0, d0, 1.1), tono(i ? 0.86 : 1.06), [0, 0.6, 0], NO); b.quad(q(u0, d0 * 1.5 + 0.006, 0.07), q(u1, d1 * 1.5 + 0.006, 0.07), q(u1, d1 * 1.5 + 0.006, 0.15), q(u0, d0 * 1.5 + 0.006, 0.15), i ? r : c, [0, 0.6, 0], NO); } }
  gota(b, 0.17, 0, 0.62, L + 0.02, r, { noao: true, sy: 1.25, sz: 0.16 }); gota(b, 0.12, 0, 0.62, L + 0.035, tono(0.9), { noao: true, sy: 1.25, sz: 0.16 }); b.cbox(0.03, 0.2, 0.02, 0, 0.62, L + 0.058, r, NO); b.cbox(0.12, 0.03, 0.02, 0, 0.66, L + 0.058, r, NO); // el escudo
  // Respiraderos: un calado entre dos molduras
  moldura(b, A, L, [[1.06, -0.02, s], [1.08, 0.03, c], [1.12, 0.035, c], [1.14, 0, s], [1.3, 0, s], [1.32, 0.035, c], [1.36, 0.045, r], [1.38, 0.01, c], [1.38, -0.4, s]]);
  if (!b.lite) for (const p of contorno(A, L, b.rico ? 0.2 : 0.29)) { b.push(p.x, 1.22, p.z, p.a); gota(b, 0.062, 0, 0, 0.006, p.i % 2 ? c : r, { noao: true, sz: 0.3, sy: 1.1 }); gota(b, 0.03, 0, 0, 0.022, p.i % 2 ? r : s, { noao: true, sz: 0.4 }); for (const k of [-1, 1]) gota(b, 0.034, k * 0.074, 0.028, 0.006, c, { noao: true, sx: 0.55, sy: 1.5, sz: 0.4, rz: k * 0.7 }); b.pop(); }
  if (!canasta) return 1.38;
  // La canastilla: abombada abajo, recogida en medio y abierta arriba
  moldura(b, A, L, [[1.38, -0.1, s], [1.42, -0.02, c], [1.5, 0.03, c], [1.57, 0.02, s], [1.62, -0.07, c], [1.72, -0.11, s], [1.8, -0.08, c], [1.86, 0, c], [1.89, 0.03, r], [1.92, 0.01, c], [1.92, -0.35, s]]);
  if (!b.lite) {
    for (const p of contorno(A - 0.03, L - 0.03, b.rico ? 0.26 : 0.38)) { b.push(p.x, 0, p.z, p.a); for (const k of [-1, 1]) { gota(b, 0.05, k * 0.05, 1.505, 0.055, r, { noao: true, sx: 0.5, sy: 1.5, sz: 0.4, rz: k * -0.75 }); gota(b, 0.045, k * 0.052, 1.75, -0.03, c, { noao: true, sx: 0.5, sy: 1.6, sz: 0.4, rz: k * 0.6 }); } gota(b, 0.026, 0, 1.47, 0.07, c, NO); gota(b, 0.022, 0, 1.83, 0.012, r, NO); b.pop(); }
    for (const [x, z, a, e] of [[0, L, 0, 1], [0, -L, PI, 1], [A, 0, PI / 2, 1.15], [-A, 0, -PI / 2, 1.15], [A, 1.45, PI / 2, 0.85], [-A, 1.45, -PI / 2, 0.85], [A, -1.45, PI / 2, 0.85], [-A, -1.45, -PI / 2, 0.85]]) { // cartelas
      b.push(x, 1.66, z, a, e); gota(b, 0.2, 0, 0, -0.03, c, { noao: true, sy: 1.05, sz: 0.42 }); gota(b, 0.15, 0, 0, 0.012, s, { noao: true, sy: 1.05, sz: 0.38 }); gota(b, 0.105, 0, 0, 0.04, r, { noao: true, sy: 1.1, sz: 0.3 }); for (const k of [-1, 1]) { gota(b, 0.07, k * 0.22, -0.04, 0, r, { noao: true, sx: 0.6, sy: 1.5, sz: 0.5, rz: k * 0.5 }); gota(b, 0.055, k * 0.3, 0.07, 0, c, { noao: true, sx: 0.6, sy: 1.5, sz: 0.5, rz: k * -0.6 }); } gota(b, 0.05, 0, 0.23, 0, r, { noao: true, sx: 1.5, sz: 0.6 }); b.pop();
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.push(x * (A - 0.02), 0, z * (L - 0.02), (x * PI) / 4 + (z < 0 ? x * PI / 2 : 0)); gota(b, 0.075, 0, 1.52, 0.04, r, { noao: true, sx: 0.8, sy: 2, sz: 0.7 }); gota(b, 0.06, 0, 1.76, 0.0, c, { noao: true, sx: 0.8, sy: 2, sz: 0.7 }); b.pop(); }
  }
  return 1.92;
}
// Una rosa abierta, de radio 1: dos vueltas de pétalos y el cogollo
const ROSA = (() => { const N = 10, R = [[0.5, -0.55, 0], [1.02, 0.02, 0], [0.62, 0.2, 0], [0.7, 0.5, 1], [0.3, 0.4, 1]], v = (i, j) => { const [r, y, g] = R[i], a = (j / N) * PI * 2, o = Math.cos(a * 5 + g * PI), q = r * (1 + (i % 2 ? 0.16 : 0) * o); return [Math.sin(a) * q, y + (i % 2 ? 0.1 * o : 0), Math.cos(a) * q]; }, L = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) L.push(...v(i, j), ...v(i, j + 1), ...v(i + 1, j + 1), ...v(i, j), ...v(i + 1, j + 1), ...v(i + 1, j)); for (let j = 0; j < N; j += 2) L.push(...v(4, j), ...v(4, j + 2), 0, 0.62, 0); return L; })();
// Un manto de flores. alto(x, z): cuánto levanta · rosas: de cerca, rosas con sus pétalos
export function flores(b, y, C, alto, { A = ANCHO - 0.2, L = LARGO - 0.2, n = 420, r = 0.052, libre = () => true, rosas = false } = {}) {
  const V = 6, H = 10, R = []; for (let i = 0; i <= H; i++) { const F = []; for (let j = 0; j <= V; j++) { const x = -A + (j / V) * A * 2, z = L - (i / H) * L * 2; F.push([x, y + alto(x, z) - 0.03, z]); } R.push(F); } lamina(b, R, (i, j) => (b.lite ? C[(i * 3 + j) % C.length] : 0x35502F), [0, -5, 0]); if (b.lite) return;
  if (rosas && b.rico) { // en filas al tresbolillo, casi tocándose, y con hojas entre medias
    const p = r * 1.62; for (let i = 0, z = -L; z <= L; i++, z += p * 0.87) for (let j = 0, x = -A + (i % 2) * p * 0.5; x <= A; j++, x += p) { const m = i * 31 + j, X = x + (suerte(m, 1) - 0.5) * p * 0.45, Z = z + (suerte(m, 2) - 0.5) * p * 0.45, h = suerte(m, 3); if (!libre(X, Z)) continue; const k = r * (0.86 + h * 0.36), Y = y + alto(X, Z) + (h - 0.4) * 0.03; if (m % 7 === 3) { gota(b, 0.05, X, Y + 0.012, Z, m % 2 ? 0x4A6B40 : 0x5F8450, { noao: true, sx: 0.6, sy: 1.3, sz: 0.25, rx: -1 + h, ry: h * 6 }); continue; } b.geo(ROSA, C[Math.floor(suerte(m, 4) * C.length)], new THREE.Matrix4().compose(new THREE.Vector3(X, Y, Z), new THREE.Quaternion().setFromEuler(new THREE.Euler((suerte(m, 5) - 0.5) * 0.7, h * 6, (suerte(m, 6) - 0.5) * 0.7)), new THREE.Vector3(k, k, k)), { noao: true, jit: 0.03, sua: 1 }); } return;
  }
  const N = b.rico ? n : n >> 1, k = b.rico ? r : r * 1.35; for (let i = 0; i < N; i++) { const x = (suerte(i, 1) * 2 - 1) * A, z = (suerte(i, 2) * 2 - 1) * L; if (!libre(x, z)) continue; const h = suerte(i, 3); b.geo(BOLA, C[Math.floor(suerte(i, 4) * C.length)], new THREE.Matrix4().compose(new THREE.Vector3(x, y + alto(x, z) + (h - 0.4) * 0.04, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(h * 6, x * 9, 0)), new THREE.Vector3(k, k * 0.75, k)), { noao: true, jit: 0.1 }); }
}
// Un cirio o un codal, con su llama apuntada en F
export const vela = (b, F, x, y, z, h, r = 0.02, c = CERA) => { tubo(b, r * 0.92, r, h, 7, x, y, z, c, { noao: true, keep: true }); F.push([x, y + h + r * 1.4 + 0.012, z, Math.max(0.7, r / 0.022)]); };
// Candelabro de guardabrisas: un pie con brazos y una tulipa en cada uno
export function guardabrisas(b, F, x, y, z, M, { n = 6, h = 0.85, R = 0.23, k: luce = 1.5 } = {}) {
  const [c, s, r] = M; b.push(x, y, z); tubo(b, 0.05, 0.11, 0.1, 10, 0, 0, 0, c, NO); esf(b, 0.065, 0, 0.16, 0, r, NO); tubo(b, 0.022, 0.032, h, 8, 0, 0.1, 0, c, { noao: true, keep: true }); esf(b, 0.05, 0, h * 0.62, 0, r, NO); esf(b, 0.04, 0, h * 0.85, 0, s, NO);
  const tulipa = (px, py, pz) => { tubo(b, 0.045, 0.02, 0.04, 10, px, py, pz, r, NO); tubo(b, 0.05, 0.036, 0.17, 10, px, py + 0.04, pz, 0xF3E6CC, { noao: true, keep: true }); tubo(b, 0.036, 0.05, 0.03, 10, px, py + 0.21, pz, 0xF8F0DC, NO); F.push([px + x, y + py + 0.15, pz + z, luce]); };
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.4, e = i % 2, q = R * (e ? 1 : 0.86), py = h * (e ? 0.72 : 0.96), px = Math.sin(a) * q, pz = Math.cos(a) * q; let o = [0, h * 0.55, 0]; for (let k = 1; k <= 3 && !b.lite; k++) { const t = k / 3, p = [px * t, h * 0.55 + (py - h * 0.55) * t - Math.sin(t * PI) * 0.07, pz * t]; palo(b, o, p, 0.012, c, NO, 0.012, 5); o = p; } tulipa(px, py, pz); } tulipa(0, h + 0.1, 0); b.pop();
}
// Una barra de p a q
export const palo = (b, p, q, r, c, o = NO, r2 = r, seg = 6) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), M = new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.geo(new THREE.CylinderGeometry(r2, r, l, b.lite ? 4 : seg, 1, r < 0.03), c, M, { ...o, sua: 1 }); };
const viga = (b, p, q, w, h, c, o = NO) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), M = new THREE.Matrix4().compose(new THREE.Vector3((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); b.geo(new THREE.BoxGeometry(w, l, h), c, M, { ...o, keep: true }); };
function farol(b, F, x, y, z, M, h = 0.75) {
  const [c, s, r] = M; b.push(x, y, z); tubo(b, 0.05, 0.1, 0.08, 10, 0, 0, 0, c, NO); tubo(b, 0.02, 0.028, h, 8, 0, 0.06, 0, c, { noao: true, keep: true }); esf(b, 0.045, 0, h * 0.5, 0, r, NO); const y0 = h + 0.06; tubo(b, 0.11, 0.05, 0.05, 6, 0, y0, 0, c, NO); tubo(b, 0.13, 0.1, 0.3, 6, 0, y0 + 0.05, 0, 0xF3DFAE, { noao: true, keep: true });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; palo(b, [Math.sin(a) * 0.104, y0 + 0.05, Math.cos(a) * 0.104], [Math.sin(a) * 0.134, y0 + 0.35, Math.cos(a) * 0.134], 0.009, r); } tubo(b, 0.05, 0.16, 0.09, 6, 0, y0 + 0.35, 0, c, NO); tubo(b, 0.015, 0.05, 0.08, 6, 0, y0 + 0.44, 0, r, NO); esf(b, 0.022, 0, y0 + 0.54, 0, r, NO); b.pop(); F.push([x, y + y0 + 0.2, z, 1.9]);
}
// Una corona de espinas y unas potencias, con el origen en lo alto de la cabeza
const espinas = (b) => { for (let k = 0; k < 3; k++) b.geo(new THREE.TorusGeometry(0.092 + k * 0.004, 0.0075, 6, 22), k % 2 ? 0x4A3420 : 0x5C452A, new THREE.Matrix4().compose(new THREE.Vector3(0, -0.055 + k * 0.011, -0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 + (k - 1) * 0.09 + 0.1, (k - 1) * 0.07, 0)), new THREE.Vector3(0.9, 1.12, 1)), NO); for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 0.098; b.cone(0.003, 0.03, 4, Math.sin(a) * r * 0.92, -0.05 + (i % 3) * 0.01, Math.cos(a) * r * 1.12, 0x6B5334, { noao: true, rx: Math.cos(a) * 1.1, rz: -Math.sin(a) * 1.1 }); } };
const potencias = (b) => { for (const [a, x, z] of [[0, 0, -0.012], [1.15, 0.085, -0.01], [-1.15, -0.085, -0.01]]) for (let k = -2; k <= 2; k++) { const g = a + k * 0.13, l = 0.13 - Math.abs(k) * 0.022, y = a ? -0.075 : -0.012; palo(b, [x, y, z], [x + Math.sin(g) * l, y + Math.cos(g) * l, z], 0.005, k % 2 ? ORO[0] : ORO[2], NO, 0.0015); } };
// La corona de la Virgen, con su ráfaga
export function coronaReal(b, M) { const [c, , r] = M; b.push(0, 0.03, 0.005, 0, 1.12); tubo(b, 0.095, 0.085, 0.05, 20, 0, -0.045, -0.01, c, { noao: true, open: 1 }); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; esf(b, 0.013, Math.sin(a) * 0.092, -0.02, -0.01 + Math.cos(a) * 0.092, r, FINO); let o = [Math.sin(a) * 0.095, 0.005, -0.01 + Math.cos(a) * 0.095]; for (let i = 1; i <= 4; i++) { const t = i / 4, q = 0.095 + Math.sin(t * PI) * 0.035 - t * 0.09, p = [Math.sin(a) * q, 0.005 + Math.sin((t * PI) / 2) * 0.12, -0.01 + Math.cos(a) * q]; palo(b, o, p, 0.006, i % 2 ? r : c); o = p; } } esf(b, 0.02, 0, 0.145, -0.01, r, FINO);
  for (let i = 0; i < 26; i++) { const a = -2.05 + (i / 25) * 4.1, l = i % 2 ? 0.27 : 0.2, y = 0.02, z = -0.035; palo(b, [Math.sin(a) * 0.12, y + Math.cos(a) * 0.12, z], [Math.sin(a) * l, y + Math.cos(a) * l, z], 0.0055, i % 2 ? r : c, NO, 0.0025); if (i % 2) esf(b, 0.0155, Math.sin(a) * (l + 0.012), y + Math.cos(a) * (l + 0.012), z, r, { noao: true, sz: 0.4, fina: 1 }); } b.pop(); }
// El paño de pureza, ceñido a la cadera (en la postura de reposo del cuerpo)
function sudario(b, c = LINO) {
  const R = [], N = 30, o = 0xD8CEBB; for (const [y, x, zd, zt, on] of [[0.7, 0.212, 0.165, 0.15, 0.022], [0.76, 0.212, 0.168, 0.165, 0.016], [0.84, 0.206, 0.168, 0.172, 0.012], [0.92, 0.196, 0.158, 0.16, 0.01], [0.985, 0.184, 0.148, 0.14, 0.008], [1.0, 0.176, 0.138, 0.13, 0]]) { const F = []; for (let i = 0; i <= N; i++) { const a = (i / N) * PI * 2, s = Math.sin(a), k = Math.cos(a), q = 1 + Math.sin(a * 9 + y * 26) * on * 2; F.push([s * x * q, y + Math.sin(a + 0.6) * 0.022, k * (k > 0 ? zd : zt) * q]); } R.push(F); }
  lamina(b, R, c, [0, 0.86, 0]); lamina(b, R.map((f) => f.map((v) => [v[0] * 0.97, v[1], v[2] * 0.97])), o, [0, 0.3, 0]);
  esf(b, 0.045, -0.2, 0.97, 0.04, c, { noao: true, sy: 0.9, sz: 1.2 }); for (const [z, l, a] of [[0.07, 0.3, 0.1], [0.02, 0.4, 0.02], [0.045, 0.24, 0.16]]) { const T = [[], [], [], []]; for (let i = 0; i <= 5; i++) { const t = i / 5, w = 0.02 + t * 0.045; for (let k = 0; k < 4; k++) T[k].push([-0.215 - a * t * 0.4 - (k % 2) * 0.012, 0.965 - t * l, z + (k / 3 - 0.5) * w * 2]); } lamina(b, T, (i) => (i % 2 ? o : c), [0, 0.8, z]); lamina(b, T, o, [-1, 0.8, z]); }
}

// ---------------- El palio ----------------
// col: color del palio · manto · M: con qué está labrado
function palio(b, F, { col, manto, borda = ORO[0], M = PLATA, tela, flor }) {
  const y = mesa(b, M, tela, { canasta: false }), [c, s, r] = M, A = ANCHO - 0.06, L = LARGO - 0.08, techo = 3.72;
  // Varales, seis por banda
  for (const x of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -L + (i * L * 2) / 5; tubo(b, 0.024, 0.028, techo - y, 8, x * A, y, z, c, { noao: true, keep: true }); tubo(b, 0.05, 0.065, 0.12, 10, x * A, y, z, r, NO); for (const h of [0.42, 0.95, 1.5]) esf(b, 0.042, x * A, y + h, z, h < 1 ? r : c, { noao: true, sy: 1.3 }); b.cone(0.03, 0.12, 8, x * A, techo + 0.12, z, r, NO); esf(b, 0.022, x * A, techo + 0.25, z, r, NO); }
  // Techo, crestería y bambalinas
  b.box(A * 2 + 0.06, 0.05, L * 2 + 0.06, 0, techo, 0, col, NO); b.box(A * 2 - 0.1, 0.01, L * 2 - 0.1, 0, techo - 0.012, 0, borda, NO); b.box(A * 2 - 0.3, 0.01, L * 2 - 0.3, 0, techo - 0.02, 0, col, NO); moldura(b, A + 0.03, L + 0.03, [[techo + 0.04, 0, c], [techo + 0.07, 0.03, r], [techo + 0.1, 0.01, c], [techo + 0.1, -0.05, s]]);
  for (const p of contorno(A + 0.035, L + 0.035, b.lite ? 0.55 : b.rico ? 0.275 : 0.36)) {
    const h = p.w / p.k, S = Math.sin(p.a), C = Math.cos(p.a), q = (u, d, v) => [p.x + u * C + d * S, v, p.z - u * S + d * C], N = b.lite ? 2 : b.rico ? 6 : 4, R = [[], [], [], []]; for (let i = 0; i <= N; i++) { const t = i / N, u = -h + t * h * 2, caida = 0.3 + Math.sin(t * PI) * 0.15; [caida, caida - 0.035, 0.05, 0].forEach((v, k) => R[k].push(q(u, k < 2 ? 0.012 : 0, techo + 0.05 - v))); } lamina(b, R, (i) => (i === 1 ? col : borda), [0, techo - 0.2, 0]); lamina(b, R.map((f) => f.map((v) => [v[0] - S * 0.02, v[1], v[2] - C * 0.02])), (i) => (i === 1 ? col : borda), [p.x + S * 9, techo, p.z + C * 9]);
    if (!b.lite) { b.push(p.x, techo - 0.16, p.z, p.a); gota(b, 0.045, 0, 0, 0.012, borda, { noao: true, sz: 0.14, sy: 1.25 }); for (const k of [-1, 1]) for (const [a, d, g] of [[0.066, 0.02, 0.7], [0.07, -0.055, -0.6]]) gota(b, 0.03, k * a, d, 0.01, borda, { noao: true, sx: 0.45, sy: 1.4, sz: 0.14, rz: k * g }); gota(b, 0.02, 0, -0.115, 0.014, borda, { noao: true, sz: 0.2 }); b.pop(); b.push(p.x + h * C, techo - 0.27, p.z - h * S, p.a); tubo(b, 0.012, 0.02, 0.07, 7, 0, 0, 0.012, borda, NO); b.pop(); } // bordados y borlas
    if (!b.lite) b.cone(0.028, 0.1, 6, p.x, techo + 0.1, p.z, p.i % 2 ? r : c, { noao: true, ry: p.a, sz: 0.4 });
  }
  // La candelería, en filas que suben hacia la Virgen, y las jarras de flores
  for (let i = 0; i < 7; i++) { const z = L - 0.16 - i * 0.2, n = 9 - Math.floor(i / 2) - (i > 4 ? 2 : 0), h = 0.24 + i * 0.075; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.2 * (i % 2 ? 1.02 : 1); if (i > 3 && Math.abs(x) < 0.24 && i > 5) continue; if (b.lite && (i + k) % 2) continue; const p = 0.13 + i * 0.045; tubo(b, 0.012, 0.034, p, 7, x, y, z, i % 2 ? c : r, NO); tubo(b, 0.03, 0.014, 0.025, 7, x, y + p, z, c, NO); vela(b, F, x, y + p + 0.02, z, h, 0.0165); } }
  const ramo = (x, z, e) => { b.push(x, y, z, 0, e); tubo(b, 0.035, 0.06, 0.04, 10, 0, 0, 0, c, NO); esf(b, 0.065, 0, 0.11, 0, r, { noao: true, sy: 1.15 }); tubo(b, 0.06, 0.03, 0.09, 10, 0, 0.17, 0, c, NO); esf(b, 0.13, 0, 0.38, 0, 0x42603A, { noao: true, sy: 1.25, keep: true }); const nf = b.rico ? 24 : 11; for (let i = 0; i < (b.lite ? 0 : nf); i++) { const k = (i + 0.5) / nf, a = i * 2.4, h = 1 - 1.7 * k, q = Math.sqrt(Math.max(0, 1 - h * h)) * 0.15; esf(b, 0.034, Math.cos(a) * q, 0.39 + h * 0.19, Math.sin(a) * q, flor[i % flor.length], { noao: true, jit: 0.08, sx: b.rico ? 1 : 1.4, sy: b.rico ? 1 : 1.4, sz: b.rico ? 1 : 1.4 }); } b.pop(); }; for (const x of [-1, 1]) for (let i = 0; i < 5; i++) ramo(x * (A - 0.01), -L + (L * 2 * (i + 0.5)) / 5, 1.05);
  for (const x of [-0.62, 0.62]) ramo(x, 0.55, 1.15);
  // Candelabros de cola, detrás
  for (const x of [-1, 1]) guardabrisas(b, F, x * (A - 0.2), y, -L + 0.22, M, { n: 5, h: 0.95, R: 0.17 });
  // La peana y el manto, que cae hasta el final del paso
  tubo(b, 0.36, 0.44, 0.1, 12, 0, y, -0.55, c, NO); tubo(b, 0.32, 0.36, 0.24, 12, 0, y + 0.1, -0.55, s, NO); tubo(b, 0.4, 0.34, 0.06, 12, 0, y + 0.34, -0.55, r, NO);
  b.push(0, y + PEANA, -0.55); capa(b, manto, borda, 1.42, PEANA - 0.04); b.pop();
}
const PEANA = 0.4;
export const GLORIA = { A: 1.05, L: 1.85 }; // medio ancho y medio largo del paso de gloria
// Una jarra con varas de nardos y rosas blancas
function nardos(b, x, y, z, e) {
  const [c, , r] = ORO; b.push(x, y, z, 0, e); tubo(b, 0.04, 0.065, 0.05, 10, 0, 0, 0, c, NO); esf(b, 0.072, 0, 0.12, 0, r, { noao: true, sy: 1.15 }); tubo(b, 0.066, 0.034, 0.1, 10, 0, 0.18, 0, c, NO); esf(b, 0.13, 0, 0.37, 0, 0x4A6B40, { noao: true, sy: 0.9, keep: true }); if (b.lite) { esf(b, 0.15, 0, 0.5, 0, 0xF6F2E8, { noao: true, sy: 1.4 }); b.pop(); return; }
  const n = b.rico ? 13 : 7; for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.04 + suerte(i, 21) * 0.11, h = 0.5 + suerte(i, 22) * 0.26, X = Math.sin(a) * q, Z = Math.cos(a) * q; palo(b, [X * 0.4, 0.3, Z * 0.4], [X * 1.5, h, Z * 1.5], 0.006, 0x6F8F55, NO, 0.004, 4); for (let k = 0; k < 5; k++) { const t = 0.55 + k * 0.11; esf(b, 0.021 - k * 0.0022, X * (0.4 + 1.1 * t) + Math.sin(k * 2.2) * 0.016, 0.3 + (h - 0.3) * t, Z * (0.4 + 1.1 * t) + Math.cos(k * 2.2) * 0.016, k > 3 ? 0xF3DCD2 : 0xFBF8F0, NO); } }
  for (let i = 0; i < (b.rico ? 16 : 9); i++) { const a = i * 2.4, h = 1 - (i + 0.5) / 9 * 0.9, q = Math.sqrt(Math.max(0.05, 1 - h * h)) * 0.145; esf(b, 0.036, Math.sin(a) * q, 0.36 + h * 0.11, Math.cos(a) * q, i % 4 === 3 ? 0xF7E3DC : 0xFBF8F0, { noao: true, jit: 0.06 }); } b.pop();
}
// El manto de la Virgen, desde la cabeza. cola: cuánto llega hacia atrás · baja: lo que hay hasta el suelo por debajo de sus pies
export function capa(b, col, borda, cola = 0.5, baja = 0) {
  const R = [], H = 14, N = b.lite ? 10 : 26, y0 = 1.685, osc = new THREE.Color(col).multiplyScalar(0.78).getHex(); // [alto, medio ancho, delante, detrás]
  const P = [[0, 0.03, 0.03, 0.03], [0.012, 0.085, 0.085, 0.075], [0.055, 0.122, 0.105, 0.125], [0.15, 0.138, 0.085, 0.145], [0.25, 0.158, 0.075, 0.16], [0.32, 0.21, 0.06, 0.18], [0.42, 0.29, 0.06, 0.22], [0.6, 0.36, 0.09, 0.28], [0.8, 0.43, 0.12, 0.37], [1, 0.5, 0.13, 0.5], [1.2, 0.57, 0.12, 0.68], [1.42, 0.65, 0.1, 0.9], [1.58, 0.7, 0.08, 1.12], [1.665, 0.72, 0.07, 1.3]];
  for (let i = 0; i < H; i++) { const [y, w, f, d] = P[i], F = [], t = i / (H - 1), k = i < 5 ? 0 : ((i - 5) / (H - 6)) ** 1.6; for (let j = 0; j <= N; j++) { const u = (j / N) * 2 - 1, a = u * (PI * (0.5 + 0.17 * Math.min(1, i / 3))), c = Math.cos(a), s = Math.sin(a), pl = 1 + Math.sin(u * 21) * 0.02 * t * (b.lite ? 0 : 1), atras = c > 0 ? c ** 0.8 * (d * (1 - k) + (d + (cola - 1.3)) * k) : c * f * 1.6; F.push([s * w * pl * (1 + k * 0.22 * Math.max(0, c)), y0 - y - baja * k * Math.max(0, c) ** 0.5, -atras * pl]); } R.push(F); }
  R.reverse(); lamina(b, R, (i, j) => (i < 1 || (i < 2 && !(j % 2)) || j < 1 || j > N - 2 ? borda : col), [0, 1, 0.1]);
  if (!b.lite) for (let i = 1; i < 8; i++) for (let j = 2 + (i % 2) * 2; j < N - 2; j += 4) { // los bordados: rombos
    const p = (u, v) => new THREE.Vector3(...R[u][v]).lerp(new THREE.Vector3(...R[u + 1][v]), 0.5), q = (v, t) => new THREE.Vector3(...R[t][v]).lerp(new THREE.Vector3(...R[t][v + 1]), 0.5), K = [q(j, i), p(i, j + 1), q(j, i + 1), p(i, j)], c = K[0].clone().add(K[2]).multiplyScalar(0.5), f = c.clone().sub(new THREE.Vector3(0, c.y, 0.1)).normalize().multiplyScalar(0.008), E = K.map((k) => k.lerp(c, 0.2).add(f).toArray()); b.quad(...E, borda, [0, c.y, 0.1], NO); } lamina(b, R.map((f) => f.map((v) => [v[0] * 0.985, v[1], v[2] * 0.985 + 0.004])), osc, [0, 1, -9]);
}
// El rostrillo: el encaje que le enmarca la cara (con el origen en lo alto de la cabeza)
export function toca(b, c = BLANCO) {
  const N = 28, o = 0xDCD2C0, R = []; for (const [x, y, z, on] of [[0.066, 0.098, 0.082, 0], [0.074, 0.108, 0.098, 0], [0.089, 0.126, 0.094, 0.07], [0.104, 0.142, 0.066, 0.05], [0.112, 0.15, 0.015, 0]]) { const F = []; for (let j = 0; j <= N; j++) { const a = (j / N) * PI * 2, k = Math.cos(a), q = 1 + (j % 2 ? on : 0); F.push([Math.sin(a) * x * q, -0.118 + k * y * q * (k < 0 ? 1.12 : 1), z - (k < 0 ? k * k * 0.012 : k * 0.028)]); } R.push(F); } lamina(b, R, (i, j) => (i === 3 ? o : c), [0, -0.12, -0.3]);
  const P = []; for (let i = 0; i <= 7; i++) { const t = i / 7, F = []; for (let j = 0; j <= 8; j++) { const u = j / 4 - 1; F.push([u * (0.07 + Math.sin(t * PI) * 0.045 - t * 0.02), -0.235 - t * 0.23 - (1 - u * u) * 0.03, 0.082 + Math.sin(t * 2.4) * 0.028 - u * u * 0.05 + (i % 2) * 0.008]); } P.push(F); } P.reverse(); lamina(b, P, (i) => (i % 2 ? c : o), [0, -0.3, -0.5]);
}
// La saya, de campana, con su bordado; y el fajín
export function saya(b, col, borda, faja) {
  const N = b.lite ? 12 : 30, R = [], S = [[-0.02, 0.44, 0.33], [0.05, 0.43, 0.32], [0.09, 0.42, 0.31], [0.3, 0.37, 0.27], [0.55, 0.305, 0.225], [0.8, 0.235, 0.18], [0.98, 0.17, 0.145], [1.06, 0.15, 0.135]]; for (const [y, x, z] of S) { const F = []; for (let j = 0; j <= N; j++) { const a = (j / N) * PI * 2, q = 1 + Math.sin(a * 12) * 0.018 * (1.06 - y); F.push([Math.sin(a) * x * q, y, Math.cos(a) * z * q]); } R.push(F); }
  lamina(b, R, (i) => (i === 1 ? borda : col), [0, 0.5, 0]); if (b.lite) return; const en = (a, y) => { let i = 1; while (i < S.length - 1 && S[i][0] < y) i++; const [y0, x0, z0] = S[i - 1], [y1, x1, z1] = S[i], t = (y - y0) / (y1 - y0); return [Math.sin(a) * (x0 + (x1 - x0) * t), y, Math.cos(a) * (z0 + (z1 - z0) * t)]; };
  const hoja = (a, y, r, g, e = 2.2) => { const [x, , z] = en(a, y); b.push(x, y, z, a); gota(b, r, 0, 0, 0.004, borda, { noao: true, sx: 0.42, sy: e * 0.5, sz: 0.14, rz: g, rx: -0.32 }); b.pop(); }; for (let k = 0; k < 7; k++) { hoja(0, 0.2 + k * 0.105, 0.036 - k * 0.002, k % 2 ? 0 : PI / 2, 1.6); for (const s of [-1, 1]) { hoja(s * (0.2 + (k % 2) * 0.05), 0.17 + k * 0.105, 0.045 - k * 0.003, s * -0.8); hoja(s * (0.48 + (k % 3) * 0.05), 0.17 + k * 0.1, 0.046 - k * 0.004, s * 0.7); hoja(s * 0.92, 0.18 + k * 0.1, 0.04 - k * 0.004, s * (k % 2 ? 0.6 : -0.6)); } }
  tubo(b, 0.148, 0.156, 0.09, 20, 0, 1.02, 0, faja, { noao: true, sz: 0.9 }); for (const [s, l] of [[-1, 0.4], [1, 0.32]]) b.cbox(0.055, l, 0.012, 0.05 + s * 0.035, 1.0 - l / 2, 0.165 + l * 0.12, faja, { noao: true, rx: -0.24 }); // el fajín
  gota(b, 0.05, 0.05, 1.05, 0.13, borda, { noao: true, sz: 0.4 });
}

// El manto corto de la pastora, desde los hombros y abierto por delante
const ALZADA = 0.3;
function esclavina(b, col, borda) {
  const N = b.lite ? 10 : 24, S = [[1.465, 0.09, 0.085], [1.42, 0.19, 0.125], [1.32, 0.25, 0.17], [1.19, 0.275, 0.195], [1.05, 0.3, 0.2], [0.8, 0.345, 0.25], [0.5, 0.41, 0.32], [0.22, 0.47, 0.39], [0.12, 0.485, 0.41]].reverse(), en = (k) => S.map(([y, x, z]) => { const F = []; for (let j = 0; j <= N; j++) { const u = (j / N) * 2 - 1, a = PI + u * PI * (0.64 + 0.3 * Math.min(1, Math.max(0, (y - 1) / 0.35))), q = k * (1 + Math.sin(u * 19) * 0.022 * (1.5 - y)); F.push([Math.sin(a) * x * q, y, Math.cos(a) * z * q - 0.015]); } return F; });
  lamina(b, en(1), (i, j) => (i < 1 || j < 1 || j > N - 2 ? borda : col), [0, 0.8, 0]); lamina(b, en(0.97), 0xDCD3C0, [0, 0.8, -9]);
}
function oveja(b) { const c = 0xF1EBDC, o = 0x4A3B32; for (const [x, y, z, r] of [[0, 0.42, 0, 0.2], [0, 0.44, 0.17, 0.17], [0, 0.44, -0.18, 0.18], [0.07, 0.5, 0.05, 0.14], [-0.07, 0.5, -0.06, 0.14]]) esf(b, r, x, y, z, c, NO); esf(b, 0.085, 0, 0.6, 0.38, o, { noao: true, sz: 1.35, sy: 0.95 }); esf(b, 0.1, 0, 0.66, 0.31, c, NO); for (const s of [-1, 1]) { esf(b, 0.045, s * 0.1, 0.62, 0.33, o, { noao: true, sx: 1.4, sy: 0.5 }); for (const z of [-0.18, 0.18]) tubo(b, 0.03, 0.026, 0.28, 6, s * 0.09, 0, z, o, NO); } }

// ---------------- Las imágenes ----------------
const cristo = (ropa, mas = {}) => ({ hombre: 1, edad: 1.28, peso: -0.3, musculo: 0.1, tono: [236, 210, 192], ojos: 0, pelo: ['larga', 'castano'], barba: 0.95, cejas: 1, ovalo: 5, cara: { arco: 0.8, inclina: -0.7, relleno: -0.45, pomulos: 0.4, boca: -0.2, perfil: 0.2 }, torso: !ropa.some((r) => r[0] === 'tunica'), ropa, ...mas });
const virgen = (saya) => ({ hombre: 0, edad: 1.02, peso: -0.25, tono: 'palida', ojos: 0, pelo: ['calvo', 'castano'], labios: 0.3, cejas: 1, ovalo: 2, cara: { arco: 0.9, inclina: -0.6, cejas: 0.6, ojos: 0.35, nariz: -0.3, boca: -0.3, relleno: 0.1, menton: -0.2 }, ropa: [['tunica', saya]] });
const LLORA = [['upperarm_l', 0.2, -0.92, 0.36], ['lowerarm_l', -0.3, 0.12, 1, 0.5], ['hand_l', -0.1, 0.1, 1, 0.9], ['upperarm_r', -0.2, -0.92, 0.36], ['lowerarm_r', 0.3, 0.12, 1, -0.5], ['hand_r', 0.1, 0.1, 1, -0.9]];
// La Virgen, en su peana: con rostrillo y corona; el pañuelo en una mano y el rosario en la otra
const dolorosa = (sa, M, mas = {}) => ({ f: virgen(sa), extra: (b) => saya(b, sa, M === PLATA && sa < 0x333333 ? 0x8A7A4A : ORO[0], 0x9A1C28), F: LLORA, mira: [0, -0.2], ojos: 0.28, cabeza: (b) => { toca(b); coronaReal(b, M); }, manos: { hand_r: (b) => { for (const [y, w] of [[0, 0.05], [0.05, 0.075], [0.11, 0.05]]) b.cbox(w, 0.06, 0.012, 0.01, -0.09 - y, 0.03, BLANCO, NO); }, hand_l: (b) => { for (let i = 0; i < 22; i++) { const t = i / 21; b.ico(0.0075, 0.02 * Math.sin(t * PI), -0.07 - Math.sin(t * PI) * 0.0, 0.03, ORO[2], NO); } } }, x: 0, y: PEANA, z: -0.55, a: 0, ...mas });
// San Juan, a su lado
const juan = (x, z, a) => ({ f: { hombre: 1, edad: 0.95, tono: 'trigo', ojos: 1, pelo: ['larga', 'castano'], barba: 0, cara: { arco: 0.7, inclina: -0.3 }, ropa: [['tunica', 0x2F5E46], ['capa', 0x8E1F28]] }, F: [['upperarm_r', -0.25, -0.85, 0.45], ['lowerarm_r', 0.35, 0.35, 0.85, -0.6]], mira: [a * -0.3, -0.1], x, y: 0.04, z, a, cabeza: (b) => aureola(b) });
const aureola = (b) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2, l = i % 2 ? 0.15 : 0.13; palo(b, [Math.sin(a) * 0.1, -0.09 + Math.cos(a) * 0.1, -0.09], [Math.sin(a) * l, -0.09 + Math.cos(a) * l, -0.09], 0.004, ORO[2], NO, 0.002); } b.geo(new THREE.TorusGeometry(0.1, 0.006, 6, 22), ORO[0], new THREE.Matrix4().makeTranslation(0, -0.09, -0.09), NO); };
const romano = (x, y, z, a, mas = {}) => ({ detalle: 1, f: { hombre: 1, edad: 1.2, musculo: 0.5, tono: 'tostada', pelo: ['corto', 'negro'], barba: 0.25, cara: { arco: 0.6, menton: 0.4 }, ropa: [['camiseta_m', 0x9C6A2C], ['falda_corta', 0x8E1F28], ['capa', 0x9E1B22], ['zapato', 0x5A3A22]] }, x, y, z, a, cabeza: (b) => { b.sph(0.118, 18, 12, 0, -0.085, -0.006, ORO[0], { noao: true, half: 1, sz: 1.18, sy: 1.05 }); tubo(b, 0.128, 0.122, 0.02, 18, 0, -0.095, -0.004, ORO[2], { noao: true, sz: 1.16 }); for (let k = 0; k < 11; k++) { const t = -1.1 + k * 0.24; b.cbox(0.022, 0.075, 0.035, 0, -0.085 + Math.cos(t) * 0.165, -0.006 + Math.sin(t) * -0.175, k % 2 ? 0xB3202A : 0x9A1820, { noao: true, rx: -t }); } }, ...mas });
const verdugo = (x, y, z, a, ropa, mas = {}) => ({ detalle: 1, f: { hombre: 1, edad: 1.3, peso: 0.2, musculo: 0.6, tono: 'tostada', pelo: ['rapado', 'negro'], barba: 0.7, cejas: 1, cara: { arco: 0.8, nariz: 0.5, menton: 0.4 }, ropa }, x, y, z, a, ...mas });
// Colgado de la cruz
const CLAVADO = [['upperarm_l', 0.93, 0.33, 0.02, 0.6], ['lowerarm_l', 0.92, 0.36, 0.05, 1.2], ['hand_l', 0.95, 0.2, 0.2, 1.5], ['upperarm_r', -0.93, 0.33, 0.02, -0.6], ['lowerarm_r', -0.92, 0.36, 0.05, -1.2], ['hand_r', -0.95, 0.2, 0.2, -1.5], ['spine_01', 0.05, 1, 0.02], ['spine_03', 0, 1, 0.08], ['neck_01', -0.3, 0.72, 0.6], ['head', -0.36, 0.7, 0.6], ['thigh_l', -0.09, -1, 0.17], ['calf_l', -0.07, -1, -0.24], ['foot_l', -0.1, -0.85, 0.5], ['thigh_r', 0.09, -1, 0.21], ['calf_r', 0.07, -1, -0.21], ['foot_r', 0.12, -0.85, 0.52]];
const ECHADO = [['upperarm_l', 0.2, -1, 0.02], ['lowerarm_l', -0.12, -1, 0.14], ['upperarm_r', -0.2, -1, 0.02], ['lowerarm_r', 0.12, -1, 0.14], ['foot_l', 0.1, -0.7, 0.7], ['foot_r', -0.1, -0.7, 0.7]];
const monte = (h) => (x, z) => h * Math.max(0, 1 - (x / 1.05) ** 2) * (1 - 0.55 * Math.abs(z / 2.3) ** 2);
const ROJO = [0xB01C28, 0xC22A34, 0x9A1420], LIRIO = [0x5B2C83, 0x7446A0, 0x4A2270], BLANCAS = [0xF6F2E8, 0xFBF8F0, 0xEDE6D4];
const cruz = (b, x, y, z, alto, brazo, h, w = 0.13, c = MADERA) => { b.cbox(w, alto, w * 0.8, x, y + alto / 2, z, c, { noao: true, keep: true }); b.cbox(brazo * 2, w, w * 0.8, x, y + h, z, c, { noao: true, keep: true }); };

// Cada paso: tela: el faldón · hace(b, F): lo que no es figura; F, las llamas · imagenes: las figuras. y: su altura, sobre el suelo del paso
export const PASOS = {
  borriquita: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, ORO, 0x1F5C86); flores(b, y, [0xF6F2E8, 0xE9C94A, 0xF3E3A0], monte(0.1)); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, ORO);
      // La palmera y la borriquita, con su pollino
      let px = -0.35, py = y; for (let k = 0; k < 13; k++) { tubo(b, 0.065, 0.088, 0.17, 9, px, py, -1.55, k % 2 ? 0x8A623C : 0x74502F, NO); py += 0.15; px += 0.012 * k * 0.5; } for (let k = 0; k < 13; k++) { const a = k * 0.483, l = 0.95 + suerte(k) * 0.2; let q = [px, py, -1.55]; for (let h = 1; h <= 6; h++) { const t = h / 6, r = t * l, p = [px + Math.sin(a) * r, py + 0.34 * Math.sin(t * PI * 0.75) - t * t * 0.42, -1.55 + Math.cos(a) * r], w = 0.12 * Math.sin(Math.min(1, t * 1.6 + 0.2) * PI * 0.6) * (1.15 - t * 0.75), n = [Math.cos(a) * w, 0, -Math.sin(a) * w]; for (const f of [-1, 1]) b.quad(q, [q[0] + n[0] * f * 1.1, q[1] - 0.05, q[2] + n[2] * f * 1.1], [p[0] + n[0] * f, p[1] - 0.06, p[2] + n[2] * f], p, k % 2 ? 0x55803C : 0x3F6B32, [px, py - 3, -1.55], NO); q = p; } }
      b.push(0, y + 0.1, 0.12); burra(b, 1); b.pop(); b.push(0.62, y + 0.06, -0.25, 0.12, 0.62); burra(b, 0.8); b.pop();
    },
    imagenes: [
      { f: cristo([['tunica', 0xE9DFC8], ['capa', 0x9A2A34]], { cara: { arco: 0.4, inclina: -0.3, relleno: -0.3 } }), F: [['spine_01', 0, 1, 0.04], ['thigh_l', 0.62, -0.55, 0.62], ['calf_l', 0.12, -1, -0.12], ['foot_l', 0.15, -0.3, 1], ['thigh_r', -0.62, -0.55, 0.62], ['calf_r', -0.12, -1, -0.12], ['foot_r', -0.15, -0.3, 1], ['upperarm_r', -0.4, -0.62, 0.62], ['lowerarm_r', -0.12, 0.82, 0.55, -0.4], ['hand_r', -0.05, 1, 0.15, -1.2], ['upperarm_l', 0.25, -0.9, 0.3], ['lowerarm_l', -0.25, -0.15, 1]], mira: [0, -0.08], x: 0, y: 0.62, z: 0.02, a: 0, sienta: 1, cabeza: potencias },
      { detalle: 1, f: { hombre: 0, edad: 0.3, tono: 'morena', pelo: ['larga', 'negro'], cara: { sonrisa: 0.5 }, ropa: [['tunica', 0xC98F4A]] }, F: [['upperarm_r', -0.35, 0.2, 0.9], ['lowerarm_r', 0.05, 0.9, 0.4]], mira: [0.4, 0.3], x: -0.6, y: 0.08, z: 1.05, a: 0.6, manos: { hand_r: (b) => palma(b) } },
      { detalle: 1, f: { hombre: 1, edad: 1.1, tono: 'trigo', pelo: ['raya', 'negro'], barba: 0.8, ropa: [['tunica', 0x3E5A7C], ['capa', 0xB98F47]] }, F: [['upperarm_l', 0.35, -0.7, 0.5], ['lowerarm_l', -0.1, 0.5, 0.8]], mira: [-0.4, 0.15], x: 0.62, y: 0.06, z: 1.2, a: -0.5 },
    ],
  },
  pena: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, CAOBA, 0x1E4A36); flores(b, y, ROJO, monte(0.12)); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, [0xB9BEC4, 0x868D95, 0xE6E9EC]);
      for (const [x, z, r, sy] of [[0, 0.02, 0.46, 0.85], [0.2, -0.22, 0.4, 1], [-0.22, -0.18, 0.38, 0.95], [0.02, 0.38, 0.3, 0.55]]) b.ico(r, x, y + 0.14, z, 0x7C7264, { noao: true, sy, wob: 0.09, jit: 0.1, keep: true }); // la peña
    },
    imagenes: [
      { f: cristo([]), q: 'sentada_a', sienta: 1, F: [['spine_01', 0, 1, 0.22], ['spine_03', 0, 1, 0.3], ['neck_01', -0.12, 0.85, 0.5], ['head', -0.16, 0.86, 0.42], ['upperarm_r', -0.28, -0.72, 0.66], ['lowerarm_r', 0.36, 0.9, 0.24, -0.6], ['hand_r', 0.3, 0.9, 0.1, -1], ['upperarm_l', 0.2, -0.88, 0.4], ['lowerarm_l', -0.55, -0.12, 0.8]], mira: [0, -0.1], ojos: 0.3, x: 0, y: 0.1, z: 0.12, a: 0, cadera: sudario, cabeza: (b) => { espinas(b); potencias(b); } },
      romano(0.62, 0.05, -1.15, -0.25, { F: [['upperarm_r', -0.35, -0.75, 0.35], ['lowerarm_r', -0.25, 0.3, 0.9]], junto: { hand_r: (b) => { palo(b, [-0.02, -0.98, 0.09], [-0.02, 1.3, 0.03], 0.016, 0x5A3A22); b.cone(0.032, 0.2, 6, -0.02, 1.28, 0.03, PLATA[0], NO); } } }),
      verdugo(-0.62, 0.05, -1.05, 0.35, [['camisa_m', 0x9A7A3E], ['chaleco', 0x5A2E22], ['traje_pant', 0x3E4A3A], ['zapato', 0x3A2A1E], ['panuelo', 0xB33A2A]], { F: [['upperarm_l', 0.3, -0.7, 0.55], ['lowerarm_l', -0.5, 0.15, 0.8]] }),
    ],
  },
  columna: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, OSCURA, 0x1F5B38); flores(b, y, ROJO, monte(0.1)); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, ORO);
      b.push(0, y + 0.04, 0.42); b.cbox(0.44, 0.1, 0.44, 0, 0.05, 0, 0xB9AE98, NO); tubo(b, 0.115, 0.15, 0.12, 14, 0, 0.1, 0, 0xCFC5B0, NO); tubo(b, 0.1, 0.115, 0.5, 16, 0, 0.2, 0, 0x7E4A3A, { noao: true, keep: true }); tubo(b, 0.15, 0.1, 0.1, 14, 0, 0.7, 0, 0xCFC5B0, NO); tubo(b, 0.02, 0.02, 0.06, 8, 0, 0.8, 0, ORO[0], NO); for (let k = 0; k < 3; k++) b.geo(new THREE.TorusGeometry(0.105, 0.012, 6, 18), 0xB99A5E, new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 0.6 + k * 0.025, 0), NO); b.pop();
    },
    imagenes: [
      { f: cristo([]), F: [['spine_01', 0, 1, 0.12], ['spine_03', 0, 1, 0.24], ['neck_01', 0.14, 0.85, 0.45], ['head', 0.2, 0.86, 0.36], ['upperarm_l', 0.18, -0.93, 0.3], ['lowerarm_l', -0.45, -0.62, 0.72], ['upperarm_r', -0.18, -0.93, 0.3], ['lowerarm_r', 0.45, -0.62, 0.72], ['thigh_l', 0.06, -1, 0.12], ['calf_l', 0, -1, -0.12]], mira: [0, 0], ojos: 0.25, x: 0, y: 0.08, z: 0.02, a: 0, cadera: sudario, cabeza: potencias, extra: (b) => { for (const s of [-1, 1]) b.geo(new THREE.TorusGeometry(0.036, 0.009, 6, 14), 0xB99A5E, new THREE.Matrix4().makeRotationX(0.9).setPosition(s * 0.02, 0.93, 0.35), NO); } },
      verdugo(-0.62, 0.05, -0.75, 0.75, [['traje_pant', 0x6B4A30], ['chaleco', 0x7A5A34], ['zapato', 0x3A2A1E]], { F: [['upperarm_r', -0.75, 0.55, -0.2], ['lowerarm_r', -0.1, 0.95, 0.15], ['spine_03', 0.06, 1, 0]], manos: { hand_r: (b) => { palo(b, [0, -0.02, 0], [0, -0.24, 0], 0.014, 0x3A2A1E); for (let k = -1; k <= 1; k++) palo(b, [0, -0.24, 0], [k * 0.05, -0.6, -0.12], 0.006, 0x5A4630); } } }),
      romano(0.62, 0.05, -1.1, -0.35, { F: [['upperarm_l', 0.2, -0.9, 0.35], ['lowerarm_l', -0.3, 0.1, 0.9]] }),
    ],
  },
  nazareno: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, ORO, 0x3C1F55); flores(b, y, LIRIO, monte(0.12)); for (const x of [-1, 1]) for (const z of [-1, 1]) farol(b, F, x * 0.93, y, z * 2.22, ORO);
      // La cruz, al hombro izquierdo; el palo largo cae hacia atrás
const w = 0.12, a = [0.24, y + 1.8, 0.66], q = [0.2, y + 0.2, -2.02], v3 = (p) => new THREE.Vector3(...p), d = v3(a).sub(v3(q)).normalize(), e = new THREE.Vector3(0.3, 0.82, -0.49).normalize(), t = v3(a).addScaledVector(d, -0.42), p1 = t.clone().addScaledVector(e, 0.62), p2 = t.clone().addScaledVector(e, -0.5); viga(b, q, a, w, w * 0.85, MADERA); viga(b, p1.toArray(), p2.toArray(), w, w * 0.85, MADERA); for (const [u, n] of [[v3(a), d], [p1, e], [p2, e.clone().negate()], [v3(q), d.clone().negate()]]) viga(b, u.clone().addScaledVector(n, -0.05).toArray(), u.clone().addScaledVector(n, 0.03).toArray(), w + 0.025, w + 0.01, ORO[0]);
    },
    imagenes: [
      { f: cristo([['tunica', 0x4A1F5E]]), F: [['spine_01', 0, 1, 0.2], ['spine_03', 0, 1, 0.36], ['neck_01', -0.12, 0.8, 0.55], ['head', -0.16, 0.86, 0.42], ['upperarm_l', 0.35, -0.55, 0.78], ['lowerarm_l', -0.02, 0.62, 0.72, 0.4], ['upperarm_r', -0.2, -0.7, 0.7], ['lowerarm_r', 0.62, 0.42, 0.66, -0.4], ['thigh_l', 0, -1, 0.34], ['calf_l', 0, -1, -0.06], ['thigh_r', 0, -1, -0.12], ['calf_r', 0, -1, -0.34], ['foot_r', 0, -0.62, 0.7]], ojos: 0.3, mira: [0, 0], x: 0, y: 0.1, z: 0.1, a: 0, cabeza: (b) => { espinas(b); potencias(b); } },
      { detalle: 1, f: { hombre: 1, edad: 1.45, musculo: 0.2, tono: 'tostada', pelo: ['corto', 'gris'], barba: 0.9, ropa: [['camisa_m', 0xB98F47], ['chaleco', 0x4E3A28, 0x4E3A28], ['traje_pant', 0x5A4632], ['zapato', 0x3A2A1E]] }, F: [['spine_01', 0, 1, 0.35], ['spine_03', 0, 1, 0.42], ['upperarm_l', 0.1, -0.7, 0.75], ['lowerarm_l', -0.1, -0.25, 0.95], ['upperarm_r', -0.1, -0.7, 0.75], ['lowerarm_r', 0.1, -0.25, 0.95], ['thigh_l', 0, -1, 0.25], ['thigh_r', 0, -1, -0.12], ['calf_r', 0, -1, -0.25]], mira: [0, 0.1], x: 0.14, y: 0.06, z: -1.95, a: 0 },
    ],
  },
  sepulcro: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, ORO, 0x17151A); flores(b, y, [0xF6F2E8, 0x5B2C83, 0xFBF8F0], monte(0.05)); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, ORO);
      // La urna, de cristal y oro
      b.push(0, y + 0.05, 0); const [c, s, r] = ORO, A = 0.5, L = 1.18; b.push(0, -1.26, 0); moldura(b, A + 0.02, L + 0.02, [[1.26, 0.14, s], [1.36, 0.1, c], [1.44, 0.02, c], [1.52, 0.08, r], [1.56, 0.04, c], [1.56, -0.4, s]]); b.pop(); b.box(A * 2 - 0.06, 0.1, L * 2 - 0.06, 0, 0.28, 0, 0xEDE6D8, NO); b.box(0.52, 0.09, 0.3, 0, 0.37, -L + 0.3, 0xF4F0E6, NO);
      for (const x of [-1, 1]) for (const z of [-1, -0.33, 0.33, 1]) { tubo(b, 0.022, 0.028, 0.66, 8, x * A, 0.3, z * L, z * z === 1 ? r : c, { noao: true, keep: true }); esf(b, 0.036, x * A, 0.62, z * L, r, NO); } b.push(0, -1.26, 0); moldura(b, A, L, [[2.2, 0.02, c], [2.24, 0.07, r], [2.3, 0.05, c], [2.36, -0.08, s], [2.5, -0.26, c], [2.56, -0.3, r], [2.56, -0.5, c]]); b.pop(); esf(b, 0.07, 0, 1.36, 0, r, NO); b.cbox(0.03, 0.26, 0.03, 0, 1.52, 0, r, NO); b.cbox(0.15, 0.03, 0.03, 0, 1.56, 0, r, NO); b.pop();
      for (const x of [-1, 1]) for (const z of [-1, 1]) { b.push(x * 0.62, y + 0.04, z * 1.42, (x * PI) / 4 + (z < 0 ? x * PI / 2 : 0)); angel(b); b.pop(); }
    },
    imagenes: [{ f: cristo([]), F: ECHADO, ojos: 1, mira: [0, 0], x: 0, y: 0.52, z: -0.86, a: PI, echado: 1, cadera: sudario }],
  },
  soledad: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, ORO, 0x17151A); flores(b, y, BLANCAS, monte(0.06), { libre: (x, z) => Math.abs(x) > 0.55 || z > 0.5 || z < -1.5 }); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, ORO); for (let i = 0; i < 3; i++) for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.19, z = 1.95 - i * 0.2, p = 0.12 + i * 0.05; tubo(b, 0.012, 0.034, p, 7, x, y + 0.03, z, PLATA[0], NO); vela(b, F, x, y + 0.03 + p, z, 0.26 + i * 0.07, 0.0165); }
      cruz(b, 0, y, -1.55, 3, 0.85, 2.35, 0.14); for (const s of [-1, 1]) { const x0 = s * 0.42; viga(b, [x0 - 0.13, y, -1.05], [x0 * 0.62 - 0.13, y + 2.45, -1.45], 0.045, 0.045, 0x6B4A2E); viga(b, [x0 + 0.13, y, -1.05], [x0 * 0.62 + 0.13, y + 2.45, -1.45], 0.045, 0.045, 0x6B4A2E); for (let k = 1; k < 9; k++) { const t = k / 9.2, xc = x0 + (x0 * 0.62 - x0) * t; viga(b, [xc - 0.13, y + 2.45 * t, -1.05 - 0.4 * t], [xc + 0.13, y + 2.45 * t, -1.05 - 0.4 * t], 0.03, 0.03, 0x7A5838); } } // la cruz vacía, con las escaleras y el sudario
      const R = []; for (let i = 0; i <= 10; i++) { const u = i / 10, x = -0.8 + u * 1.6, h = y + 2.43 - (Math.abs(x) < 0.5 ? (0.25 - x * x) * 1.7 : 0); R.push([[x, h - (Math.abs(x) > 0.55 ? 0.75 : 0.16), -1.46], [x, h - 0.08, -1.44], [x, h, -1.46]]); } const T = [0, 1, 2].map((k) => R.map((f) => f[k])); lamina(b, T, (i, j) => (j % 2 ? BLANCO : 0xE0D8C8), [0, y + 2, -3]);
      tubo(b, 0.36, 0.44, 0.1, 12, 0, y, -0.15, ORO[0], NO); tubo(b, 0.32, 0.36, 0.24, 12, 0, y + 0.1, -0.15, ORO[1], NO); tubo(b, 0.4, 0.34, 0.06, 12, 0, y + 0.34, -0.15, ORO[2], NO); b.push(0, y + PEANA, -0.15); capa(b, 0x16141A, ORO[0], 1.05, PEANA - 0.06); b.pop();
    },
    imagenes: [dolorosa(0x1A171D, PLATA, { z: -0.15 })],
  },
  aguas: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, CAOBA, 0x7E1722); flores(b, y, ROJO, monte(0.28)); cruz(b, 0, y + 0.1, -0.1, 3.05, 0.95, 2.42, 0.14); b.cbox(0.34, 0.2, 0.03, 0, y + 3.0, -0.02, 0xD9CDB0, NO); for (const [x, yy] of [[-0.97, 2.52], [0.97, 2.52], [0, 3.17]]) esf(b, 0.075, x, y + yy, -0.1, PLATA[0], NO);
      for (const x of [-1, 1]) for (const z of [-1, 1]) { b.push(x * 0.9, y, z * 2.16, (x * PI) / 4 + (z < 0 ? x * PI / 2 : 0)); evangelista(b); b.pop(); vela(b, F, x * 0.98, y + 0.25, z * 2.24, 1.15, 0.045, 0xE9D9B0); tubo(b, 0.07, 0.05, 0.06, 10, x * 0.98, y + 0.5, z * 2.24, PLATA[0], NO); }
    },
    imagenes: [{ f: cristo([]), F: CLAVADO, ojos: 0.9, mira: [0, 0], x: 0, y: 0.78, z: 0.05, a: 0, cadera: sudario, cabeza: (b) => { espinas(b); potencias(b); } }],
  },
  resucitado: {
    alto: 1.92, hace(b, F) {
      const y = mesa(b, ORO, 0xE9E0CC); flores(b, y, [0xF6F2E8, 0xE9C94A, 0xF2B8C0, 0xFBF8F0], monte(0.14)); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * 0.93, y, z * 2.22, ORO);
      b.box(0.8, 0.34, 1.05, 0, y + 0.08, -0.55, 0xC9BFA9, NO); b.box(0.9, 0.06, 1.15, 0, y + 0.42, -0.55, 0xDDD3BC, NO); b.cbox(0.92, 0.08, 1.2, 0.62, y + 0.3, -0.75, 0xBFB49C, { noao: true, rz: -0.95 }); b.box(0.6, 0.02, 0.8, 0, y + 0.48, -0.5, 0xF4F0E6, NO); // el sepulcro abierto
    },
    imagenes: [{ f: cristo([['capa', 0xB3202A]], { cara: { relleno: -0.25, pomulos: 0.3 } }), F: [['upperarm_r', -0.55, -0.35, 0.62], ['lowerarm_r', -0.12, 0.93, 0.3, -0.5], ['hand_r', 0, 1, 0.05, -1.3], ['upperarm_l', 0.35, -0.82, 0.3], ['lowerarm_l', 0.25, 0.25, 0.85]], mira: [0, 0.05], x: 0, y: 0.5, z: -0.5, a: 0, cadera: sudario, cabeza: potencias, junto: { hand_l: (b) => { palo(b, [0.02, -1.0, 0.1], [0.02, 1.15, 0.07], 0.014, ORO[0]); palo(b, [-0.17, 0.92, 0.07], [0.21, 0.92, 0.07], 0.012, ORO[0]); const R = [[], [], []]; for (let i = 0; i <= 8; i++) { const t = i / 8, x = 0.02 + t * 0.62, w = Math.sin(t * 6) * 0.05; R[0].push([x, 0.5 - t * 0.12 + w * 0.3, 0.07 + w]); R[1].push([x, 0.67 - t * 0.08, 0.07 + w]); R[2].push([x, 0.84 - t * 0.04 - w * 0.3, 0.07 + w]); } for (const z of [-9, 9]) lamina(b, R, (i, j) => (j === 3 ? 0xB3202A : BLANCO), [0.3, 0.7, z]); } } }],
  },
  paz: { alto: 1.38, hace: (b, F) => palio(b, F, { col: 0xC9CCD0, manto: 0xE8E2D4, borda: 0x9DA3AA, tela: 0x1E4A36, flor: BLANCAS }), imagenes: [dolorosa(0xF1ECDF, PLATA)] },
  cruz: { alto: 1.38, hace: (b, F) => palio(b, F, { col: 0x1C5A38, manto: 0x174A30, tela: 0x1C5A38, flor: BLANCAS }), imagenes: [dolorosa(0xEDE6D4, ORO)] },
  amargura: { alto: 1.38, hace: (b, F) => palio(b, F, { col: 0x1A2850, manto: 0x1B2F69, tela: 0x18244A, flor: BLANCAS }), imagenes: [dolorosa(0xE9DFC8, ORO, { x: -0.12 }), juan(0.62, -0.28, -0.55)] },
  dolores: { alto: 1.38, hace: (b, F) => palio(b, F, { col: 0x8A1622, manto: 0x1B1D3A, tela: 0x8A1622, flor: BLANCAS }), imagenes: [dolorosa(0xF1ECDF, ORO, { x: -0.12 }), juan(0.62, -0.28, -0.55)] },
  // La Virgen de Guaditoca, de reina, el día de su coronación (js/pueblo-coronacion.js): en un paso de gloria, más corto que los de Semana Santa. La
  // corona va suelta, porque se la ponen
  gloria: {
    alto: 1.92, hace(b, F) {
      const { A, L } = GLORIA, [c, s, r] = ORO, y = mesa(b, ORO, 0x24488F, GLORIA); for (const x of [-1, 1]) for (const z of [-1, 1]) guardabrisas(b, F, x * (A - 0.2), y, z * (L - 0.2), ORO, { h: 0.8, R: 0.2, k: 0.94 });
      const libre = (x, z) => Math.hypot(x / 0.62, (z + 0.2) / 0.62) > 1; flores(b, y, [0xFFFDF8, 0xFFFFFF, 0xFFF8EE, 0xFFFDF8, 0xFBE4E2, 0xFFFFFF], (x, z) => 0.05 + 0.2 * Math.max(0, 1 - Math.hypot(x / 0.95, (z + 0.2) / 1.5)), { A: A - 0.1, L: L - 0.1, n: 460, r: 0.066, libre, rosas: true });
      for (const x of [-1, 1]) for (const z of [-0.62, 0.62]) nardos(b, x * (A - 0.19), y, z, 1); for (const x of [-0.36, 0.36]) nardos(b, x, y + 0.03, L - 0.24, 0.9); // las jarras, con nardos y rosas
      if (!b.lite) for (const s of [-1, 1]) { b.push(s * 0.6, y + 0.12, 0.5, s * 0.35, 1.1); angel(b); b.pop(); }
      const z = -0.2; tubo(b, 0.56, 0.62, 0.12, 8, 0, y, z, c, NO); tubo(b, 0.42, 0.5, 0.2, 16, 0, y + 0.12, z, s, NO); tubo(b, 0.5, 0.42, 0.05, 16, 0, y + 0.3, z, r, { noao: true, tapa: 1 }); if (!b.lite) for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; b.push(Math.sin(a) * 0.45, y + 0.215, z + Math.cos(a) * 0.45, a); gota(b, 0.075, 0, 0, 0, k % 2 ? r : c, { noao: true, sy: 1.1, sz: 0.4 }); b.pop(); }
      b.push(0, y + PEANA - 0.05, z); capa(b, 0x24488F, ORO[2], 1.0, PEANA - 0.09); b.pop();
    },
    imagenes: [{ f: { ...virgen(0xF6F2E8), pelo: ['monobajo', 'castano'], ojos: 0, labios: 0.4, cara: { arco: 0.8, inclina: -0.35, cejas: 0.3, ojos: 0.3, nariz: -0.35, boca: -0.2, relleno: 0.3, menton: -0.3, sonrisa: 0.45 } }, extra: (b) => { saya(b, 0xF6F2E8, ORO[0], 0x7FA3D8); }, F: [['upperarm_r', -0.42, -0.72, 0.5], ['lowerarm_r', 0.1, 0.3, 0.95, -0.5], ['hand_r', 0.05, 0.5, 0.85, -0.6], ['upperarm_l', 0.42, -0.78, 0.42], ['lowerarm_l', -0.02, 0.2, 0.98, 0.6], ['hand_l', -0.1, 0.35, 0.9, 1.2]], mira: [0, -0.06], ojos: 0.06, x: 0, y: PEANA - 0.05, z: -0.2, a: 0,
      cabeza: (b) => { toca(b); for (const l of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4; esf(b, 0.03, l * (0.012 + t * 0.052), -0.034 - t * t * 0.052, 0.072 - t * 0.03, i % 2 ? 0x4A2E1C : 0x553522, { noao: true, fina: 1, sx: 0.95, sy: 0.72, sz: 0.75, rz: l * (-0.35 - t * 0.6) }); } }, corona: (b) => coronaReal(b, ORO), // con raya en medio, por debajo de la toca
      junto: { hand_r: (b) => { const p = (t) => [-0.02 - t * 0.2, t, 0.045 + t * 0.12], u = p(0.44); palo(b, p(-0.26), u, 0.011, ORO[0], NO, 0.009, 8); for (const t of [-0.26, -0.08, 0.14, 0.34]) esf(b, 0.019, ...p(t), ORO[2], FINO); esf(b, 0.034, ...p(0.46), ORO[2], { noao: true, sy: 1.2, fina: 1 }); const q = p(0.525); b.cbox(0.012, 0.08, 0.01, ...q, ORO[2], { noao: true, rz: 0.2 }); b.cbox(0.046, 0.012, 0.01, q[0], q[1] + 0.006, q[2], ORO[2], { noao: true, rz: 0.2 }); }, // el cetro y, en la otra mano, un rosario
        hand_l: (b) => { for (let i = 0; i < 22; i++) { const t = i / 21, x = 0.0 + Math.sin(t * PI) * (t < 0.5 ? 0.035 : 0.05), y = 0.0 - Math.sin(t * PI) * 0.17; esf(b, i % 7 === 3 ? 0.0085 : 0.006, x - (t > 0.5 ? 0.03 : 0), y, 0.05 + t * 0.03, ORO[2], NO); } b.cbox(0.008, 0.05, 0.006, 0.02, -0.2, 0.065, ORO[2], NO); b.cbox(0.032, 0.008, 0.006, 0.02, -0.192, 0.065, ORO[2], NO); } } }],
  },
  // La Virgen de Guaditoca, de pastora y en unas andas que se llevan a hombros (js/pueblo-romeria.js)
  pastora: {
    alto: 1.74, hace(b) {
      const [c, s, r] = ORO, A = 0.5, L = 0.68; for (const x of [-1, 1]) { b.cbox(0.075, 0.075, 3.9, x * 0.37, 1.475, 0, 0x5A3823, NO); for (const z of [-1, 1]) esf(b, 0.05, x * 0.37, 1.475, z * 1.96, r, NO); } for (const z of [-0.62, 0.62]) b.cbox(0.84, 0.06, 0.08, 0, 1.475, z, 0x5A3823, NO);
      moldura(b, A, L, [[1.5, 0.05, s], [1.54, 0.07, c], [1.6, 0.02, s], [1.68, 0.03, c], [1.73, 0.07, r], [1.76, 0.03, c], [1.76, -0.3, s]]); for (const q of contorno(A, L, 0.16)) gota(b, 0.05, q.x, 1.63, q.z, r, { noao: true, ry: q.a, sy: 1.1, sz: 0.4 });
      flores(b, 1.74, [0xF6F2E8, 0xF2B8C0, 0xFBF8F0, 0xE9C94A, 0xF6F2E8], (x, z) => 0.05 + 0.05 * Math.max(0, 1 - Math.hypot(x, z) * 1.6), { A: 0.46, L: 0.64, n: 210, r: 0.052, libre: (x, z) => Math.hypot(x, z + 0.06) > 0.24 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.push(x * 0.44, 1.74, z * 0.6); tubo(b, 0.055, 0.035, 0.13, 10, 0, 0, 0, PLATA[0], NO); for (let i = 0; i < (b.lite ? 5 : 16); i++) { const a = i * 2.4, k = 0.02 + suerte(i, 7) * 0.09; esf(b, 0.034, Math.sin(a) * k, 0.17 + (0.11 - k) * 1.3 + suerte(i, 9) * 0.05, Math.cos(a) * k, [0xF6F2E8, 0xF2B8C0, 0x5F7F4A, 0xFBF8F0][i % 4], NO); } b.pop(); } // las jarras, en las esquinas
      tubo(b, 0.24, 0.29, 0.08, 12, 0, 1.74, -0.06, c, NO); tubo(b, 0.21, 0.23, 0.17, 12, 0, 1.82, -0.06, s, NO); tubo(b, 0.26, 0.22, 0.05, 12, 0, 1.99, -0.06, r, NO); // la peana
      b.push(0, 1.74 + ALZADA, -0.06); esclavina(b, 0xF1ECDE, c); b.pop(); for (const [x, z, a] of [[-0.3, 0.32, 0.5], [0.27, 0.36, -0.7]]) { b.push(x, 1.8, z, a, 0.36); oveja(b); b.pop(); }
    },
    imagenes: [{ f: { ...virgen(0xF6F2E8), pelo: ['larga', 'castano'], ojos: 2 }, extra: (b) => { saya(b, 0xF6F2E8, ORO[0], 0xC79A35); }, F: [['upperarm_l', 0.42, -0.88, 0.2], ['lowerarm_l', 0.3, 0.02, 0.95, 0.4], ['hand_l', -0.1, 0.1, 0.95, 0.6], ['upperarm_r', -0.42, -0.8, 0.42], ['lowerarm_r', -0.12, 0.5, 0.85, -0.4], ['hand_r', 0, 0.6, 0.8, -0.9]], mira: [0.08, -0.12], ojos: 0.1, x: 0, y: ALZADA, z: -0.06, a: 0,
      cabeza: (b) => { const P = 0xE3C988; b.push(0, 0.012, -0.02); b.m.multiply(new THREE.Matrix4().makeRotationX(-0.24)); tubo(b, 0.21, 0.225, 0.012, 24, 0, -0.045, 0, P, { noao: true, tapa: 1 }); tubo(b, 0.092, 0.108, 0.075, 20, 0, -0.036, 0, P, { noao: true, tapa: 1 }); tubo(b, 0.11, 0.112, 0.022, 20, 0, -0.034, 0, ORO[0], NO); for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; esf(b, 0.017, Math.sin(a) * 0.115, -0.018, Math.cos(a) * 0.115, i % 2 ? 0xF2B8C0 : 0xF6F2E8, NO); } b.pop(); },
      junto: { hand_r: (b) => { palo(b, [0, -0.95, 0.05], [0, 0.62, 0.05], 0.013, ORO[1]); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 1.45, e = ((i + 1) / 9) * PI * 1.45; palo(b, [0.075 - Math.cos(a) * 0.075, 0.62 + Math.sin(a) * 0.075, 0.05], [0.075 - Math.cos(e) * 0.075, 0.62 + Math.sin(e) * 0.075, 0.05], 0.012, ORO[2]); } for (const s of [-1, 1]) b.cbox(0.035, 0.2, 0.012, s * 0.028, 0.43, 0.065, 0xF6F2E8, { noao: true, rz: s * 0.22 }); }, // el cayado
        hand_l: (b) => { b.push(0.02, 0.045, 0, -0.5, 0.88); tubo(b, 0.055, 0.1, 0.3, 12, 0, -0.06, 0, 0xF6F2E8, NO); tubo(b, 0.101, 0.103, 0.018, 12, 0, -0.06, 0, ORO[0], NO); esf(b, 0.056, 0, 0.3, 0.008, 0xEBC9A8, { noao: true, sy: 1.12 }); esf(b, 0.059, 0, 0.318, -0.008, 0x6B4526, NO); tubo(b, 0.098, 0.105, 0.008, 16, 0, 0.342, 0, 0xE3C988, { noao: true, tapa: 1 }); tubo(b, 0.045, 0.052, 0.034, 12, 0, 0.348, 0, 0xE3C988, { noao: true, tapa: 1 }); for (const s of [-1, 1]) { palo(b, [s * 0.05, 0.2, 0.01], [s * 0.1, 0.14, 0.09], 0.02, 0xF6F2E8, NO, 0.016, 7); esf(b, 0.018, s * 0.1, 0.14, 0.1, 0xEBC9A8, NO); } b.pop(); } } }], // el Niño
  },
};
function palma(b) { for (let k = 0; k < 9; k++) { const t = k / 9; for (const s of [-1, 1]) b.cbox(0.012, 0.3 - t * 0.12, 0.006, s * 0.03 * (1 - t), -0.25 - t * 0.55, s * 0.01, k % 2 ? 0xE6D48A : 0xD8C36E, { noao: true, rz: s * 0.35 }); } palo(b, [0, 0.12, 0], [0, -0.95, 0], 0.008, 0xCDB765); }
// La burra, de pie, mirando a +Z. e: su tamaño ya va en push()
function burra(b) {
  const c = 0x8D8378, o = 0x5A5048, h = 0xCFC6B8, E = (r, x, y, z, k, sx, sy, sz, m = {}) => esf(b, r, x, y, z, k, { noao: true, keep: true, sx, sy, sz, ...m }); E(0.25, 0, 0.82, 0.02, c, 0.86, 0.92, 1.9); E(0.22, 0, 0.84, -0.32, c, 1, 1, 1.1); E(0.2, 0, 0.84, 0.36, c, 0.95, 1.1, 1);
  for (const [x, z, d] of [[-0.12, 0.38, 0.03], [0.12, 0.42, -0.02], [-0.12, -0.4, -0.05], [0.12, -0.36, 0.04]]) { palo(b, [x, 0.72, z], [x, 0.38, z + d], 0.065, c, { noao: true, keep: true }, 0.045, 10); palo(b, [x, 0.4, z + d], [x, 0.05, z + d * 0.4], 0.042, c, { noao: true, keep: true }, 0.032, 10); tubo(b, 0.038, 0.05, 0.07, 10, x, 0, z + d * 0.4 + 0.01, 0x2E2824, NO); }
  palo(b, [0, 0.92, 0.45], [0, 1.24, 0.74], 0.13, c, { noao: true, keep: true }, 0.085, 12); E(0.105, 0, 1.28, 0.8, c, 0.9, 1, 1.2); palo(b, [0, 1.25, 0.84], [0, 1.1, 1.03], 0.085, c, NO, 0.06, 12); E(0.062, 0, 1.08, 1.05, h, 1, 0.95, 1); for (const s of [-1, 1]) { E(0.05, s * 0.075, 1.45, 0.73, c, 0.55, 2.5, 0.6, { rz: s * -0.22 }); E(0.015, s * 0.082, 1.3, 0.87, 0x14100E, 1, 1, 1); } for (let i = 0; i < 9; i++) b.cbox(0.03, 0.09, 0.05, 0, 1.0 + i * 0.045, 0.42 + i * 0.036, o, { noao: true, rx: 0.7 }); palo(b, [0, 0.95, -0.55], [0, 0.45, -0.66], 0.022, o, NO, 0.03);
}
// Un ángel dorado, de medio metro
function angel(b) { const [c, , r] = ORO; b.cone(0.13, 0.36, 12, 0, 0, 0, c, NO); esf(b, 0.075, 0, 0.36, 0, r, { noao: true, sy: 1.2 }); esf(b, 0.055, 0, 0.5, 0.01, 0xE9C9A4, NO); esf(b, 0.058, 0, 0.515, -0.008, 0x8A5A30, NO); for (const s of [-1, 1]) { esf(b, 0.13, s * 0.13, 0.42, -0.06, r, { noao: true, sx: 0.55, sy: 1.5, sz: 0.2, rz: s * -0.5 }); palo(b, [s * 0.07, 0.42, 0.02], [s * 0.03, 0.34, 0.13], 0.02, c); } }
// Un evangelista de caoba, sentado
function evangelista(b) { const [c, s, r] = CAOBA; esf(b, 0.16, 0, 0.14, 0, c, { noao: true, sy: 0.9 }); b.cone(0.12, 0.34, 12, 0, 0.14, -0.02, 0x6B3525, NO); esf(b, 0.058, 0, 0.51, 0.01, 0x8A5038, NO); esf(b, 0.06, 0, 0.5, -0.012, s, NO); b.cbox(0.13, 0.1, 0.02, 0.03, 0.28, 0.13, r, { noao: true, rx: -0.5 }); }

// La geometría de un paso (en unidades del pueblo) y dónde lleva las llamas. lite: como en las carrozas
export function hazPaso(id, lite) {
  const b = new Builder(140, lite), F = []; b.liso = true; b.rico = lite < 0; if (lite < 1) b.fino = true; b.push(0, 0, 0, 0, 0.1); PASOS[id].hace(b, F); b.pop(); return { geo: b.build().geo, llamas: F.map(([x, y, z, k]) => [x / 10, y / 10, z / 10, k]) };
}
// Las figuras de un paso, ya puestas en su sitio. taller: el de los vecinos · mat: el material de los edificios, para coronas y mantos.
// Lo que llevan puesto va en una sola pieza, y de lejos se quita lo menudo. nivel(k): 0, de cerca; 2, de lejos · corona: la que va suelta, si la hay, ya en su sitio
export async function hazImagenes(id, taller, matGente, mat, todas) {
  const P = PASOS[id], g = new THREE.Group(), figs = [], R = P.imagenes.filter((q) => todas || !q.detalle), C = await Promise.all(R.map((q) => taller.figura(q.f, matGente))), gordo = new Builder(150, 0), fino = new Builder(151, 0); g.scale.setScalar(0.1);
  for (const b of [gordo, fino]) { b.liso = b.fino = true; b.rico = true; } let corona = null; const M = new THREE.Matrix4(), D = new THREE.Matrix4(), QU = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  R.forEach((q, n) => {
    const { fig, g: cuerpo } = C[n], p = crearPersona(q.f, { quieta: q.q || 'neutra', semilla: 0.3 + n * 0.1 }); p.encarna(fig, cuerpo); Object.assign(p, { fuerza: q.F, mira: q.mira || [0, 0], ojos: q.ojos || 0, t: 1 }); p.dibuja();
    const s = new THREE.Group(); s.position.set(q.x, P.alto + q.y, q.z); s.rotation.order = 'YXZ'; s.rotation.set(q.echado ? -PI / 2 : 0, q.a, 0); s.add(fig.malla); g.add(s); figs.push(fig); D.compose(s.position, QU.setFromEuler(eu.set(s.rotation.x, q.a, 0)), new THREE.Vector3(1, 1, 1));
    // hueso: a cuál va pegada, en su postura · b: si se quita de lejos
    const pieza = (b, hace, hueso, x = 0, y = 0, z = 0) => { b.push(); b.m.multiply(D); if (hueso) b.m.multiply(M.fromArray(p.esq.m, p.esq.nombres[hueso] * 16)); b.push(x, y, z); hace(b); b.pop(); b.pop(); }, J = (h) => { const i = p.esq.nombres[h] * 3; return [cuerpo.J[i], cuerpo.J[i + 1], cuerpo.J[i + 2]]; };
    if (q.extra) pieza(gordo, q.extra); if (q.cadera) pieza(gordo, q.cadera, 'pelvis'); const alza = [0, cuerpo.alto - 0.012, J('head')[2] + 0.02]; if (q.cabeza) pieza(fino, q.cabeza, 'head', ...alza); if (q.corona) { const c = new Builder(152, 0); c.liso = c.fino = c.rico = true; q.corona(c); corona = new THREE.Mesh(c.build().geo, mat); corona.matrixAutoUpdate = false; corona.matrix.copy(D).multiply(M.fromArray(p.esq.m, p.esq.nombres.head * 16)).multiply(new THREE.Matrix4().makeTranslation(...alza)); corona.receiveShadow = true; g.add(corona); } for (const k in q.manos || {}) pieza(fino, q.manos[k], k, ...J(k)); for (const k in q.junto || {}) { const i = p.esq.nombres[k] * 3; pieza(gordo, q.junto[k], null, ...p.esq.P.subarray(i, i + 3)); }
  });
  const mallas = [gordo, fino].map((b) => { if (!b.P.length) return null; const m = new THREE.Mesh(b.build().geo, mat); m.receiveShadow = true; g.add(m); return m; });
  return { g, figs, corona, nivel(k) { for (const f of figs) f.nivel(k); if (mallas[1]) mallas[1].visible = k < 2; }, suelta() { for (const f of figs) f.dispose(); for (const m of [...mallas, corona]) if (m) m.geometry.dispose(); } };
}
