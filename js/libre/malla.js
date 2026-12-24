// Montón de caras con el mismo formato que los edificios del pueblo (Builder.build en pueblo-modelos.js), pero en metros y con lo de
// cada casa: x a lo largo de la fachada, h hacia arriba, y hacia el fondo. Al guardar cada punto se pasa a las unidades del pueblo.
import * as THREE from '../lib/three.min.js';
import { CAPA } from '../pueblo-cerca.js';

const _c = new THREE.Color(), tintas = new Map();
export const tinta = (hex) => { let v = tintas.get(hex); if (!v) { _c.set(hex); v = [_c.r, _c.g, _c.b]; tintas.set(hex, v); } return v; };
export const tono = (hex, k) => _c.set(hex).multiplyScalar(k).getHex(), mediaDe = (a, b, t = 0.5) => { const p = tinta(a), q = tinta(b); return _c.setRGB(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t).getHex(); };
const E = 0.1; // unidades del pueblo por metro
export const ACERA = 0.13; // altura de la acera: a ella va el suelo de las casas. Lo que está justo a 0 baja hasta el terreno
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 0), p = (g.index ? g.toNonIndexed() : g).attributes.position.array; return Float32Array.from(p); })();

export class Malla {
  constructor(m = null) { this.P = []; this.N = []; this.C = []; this.lamps = []; this.humo = []; this.pon(m); }
  pon(m) { this.m = m || { o: [0, 0], u: [1, 0], n: [0, -1] }; return this; } // m.baja: cuántos metros baja hasta el terreno lo que está a 0
  get tris() { return this.P.length / 9; }
  punto(x, h, y) { const { o, u, n } = this.m; return [(o[0] + u[0] * x + n[0] * y) * E, (h > 0.001 ? h + ACERA : h - (this.m.baja || 0)) * E, (o[1] + u[1] * x + n[1] * y) * E]; }
  // Triángulo que mira hacia N (en las coordenadas de la casa). capa: de qué es, para verlo de cerca · k: más claro o más oscuro · ao: sombra junto al suelo · luz: cristal o farol
  tri(a, b, c, N, col, capa = CAPA.cal, o = {}) {
    let A = this.punto(a[0], a[1], a[2]), B = this.punto(b[0], b[1], b[2]), D = this.punto(c[0], c[1], c[2]); const { u, n } = this.m, wx = u[0] * N[0] + n[0] * N[2], wy = N[1], wz = u[1] * N[0] + n[1] * N[2];
    const e0 = B[0] - A[0], e1 = B[1] - A[1], e2 = B[2] - A[2], f0 = D[0] - A[0], f1 = D[1] - A[1], f2 = D[2] - A[2]; let x = e1 * f2 - e2 * f1, y = e2 * f0 - e0 * f2, z = e0 * f1 - e1 * f0; const l = Math.hypot(x, y, z); if (l < 1e-10) return this;
    if (x * wx + y * wy + z * wz < 0) { x = -x; y = -y; z = -z; [B, D] = [D, B]; [b, c] = [c, b]; } x = Math.round((x / l) * 127); y = Math.round((y / l) * 127); z = Math.round((z / l) * 127);
    const q = tinta(col), k = o.k || 1, al = o.luz != null ? 0 : 255 - 8 * capa;
    for (const [p, v] of [[A, a], [B, b], [D, c]]) { this.P.push(p[0], p[1], p[2]); this.N.push(x, y, z, 0); if (o.luz != null) { this.C.push(Math.round(o.luz * 255), o.luz ? 255 : 0, 128, 0); continue; } const f = k * (o.ao && v[1] < 2.2 ? 0.8 + 0.2 * Math.max(0, v[1]) / 2.2 : 1); this.C.push(raiz(q[0] * f), raiz(q[1] * f), raiz(q[2] * f), al); }
    return this;
  }
  quad(a, b, c, d, N, col, capa, o) { this.tri(a, b, c, N, col, capa, o); return this.tri(a, c, d, N, col, capa, o); }
  // Polígono convexo a una altura, o con una altura por punto (alto: función de x, y)
  plancha(P, alto, col, capa, o = {}) { const f = typeof alto === 'function' ? alto : () => alto, N = [0, o.abajo ? -1 : 1, 0], v = P.map((p) => [p[0], f(p[0], p[1]), p[1]]); for (let i = 1; i < v.length - 1; i++) this.tri(v[0], v[i], v[i + 1], N, col, capa, o); return this; }
  // Caja apoyada en un muro. f: marco del muro (enMuro) · u: a lo largo · h: alturas · v: hacia fuera
  caja(f, u0, u1, h0, h1, v0, v1, col, capa = CAPA.cal, o = {}) {
    const p = (u, h, v) => f.p(u, h, v), n = [f.n[0], 0, f.n[1]], d = [f.d[0], 0, f.d[1]], s = o.sin || '';
    this.quad(p(u0, h0, v1), p(u1, h0, v1), p(u1, h1, v1), p(u0, h1, v1), n, col, capa, o);
    if (!s.includes('l')) { this.quad(p(u1, h0, v0), p(u1, h0, v1), p(u1, h1, v1), p(u1, h1, v0), d, col, capa, o); this.quad(p(u0, h0, v0), p(u0, h0, v1), p(u0, h1, v1), p(u0, h1, v0), [-d[0], 0, -d[2]], col, capa, o); }
    if (!s.includes('a')) this.quad(p(u0, h1, v0), p(u1, h1, v0), p(u1, h1, v1), p(u0, h1, v1), [0, 1, 0], col, capa, o); if (!s.includes('b')) this.quad(p(u0, h0, v0), p(u1, h0, v0), p(u1, h0, v1), p(u0, h0, v1), [0, -1, 0], col, capa, o);
    if (o.detras) this.quad(p(u0, h0, v0), p(u1, h0, v0), p(u1, h1, v0), p(u0, h1, v0), [-n[0], 0, -n[2]], col, capa, o); return this;
  }
  cil(x, y, h0, h1, r0, r1, seg, col, capa = CAPA.cal, o = {}) { for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.2832, b = ((i + 1) / seg) * 6.2832, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], N = [A[0] + B[0], 0, A[1] + B[1]]; this.quad([x + A[0] * r0, h0, y + A[1] * r0], [x + B[0] * r0, h0, y + B[1] * r0], [x + B[0] * r1, h1, y + B[1] * r1], [x + A[0] * r1, h1, y + A[1] * r1], N, col, capa, o); if (r1 > 0.02 && !o.abierto) this.tri([x, h1, y], [x + A[0] * r1, h1, y + A[1] * r1], [x + B[0] * r1, h1, y + B[1] * r1], [0, 1, 0], col, capa, o); } return this; }
  bola(x, h, y, r, col, capa = CAPA.hoja, o = {}) { const p = ICO, s = o.sh || 1; for (let i = 0; i < p.length; i += 9) { const v = [0, 3, 6].map((j) => [p[i + j] * r, p[i + j + 1] * r * s, p[i + j + 2] * r]); this.tri(...v.map((q) => [x + q[0], h + q[1], y + q[2]]), [v[0][0] + v[1][0] + v[2][0], v[0][1] + v[1][1] + v[2][1], v[0][2] + v[1][2] + v[2][2]], col, capa, { k: 0.92 + ((i / 9) % 5) * 0.04 }); } return this; }
  // Las tres listas, compactas: { pos, nor, col, n }
  datos() { return { pos: Float32Array.from(this.P), nor: Int8Array.from(this.N), col: Uint8Array.from(this.C), n: this.P.length / 3 }; }
  geo() { return aGeo([this.datos()]); }
}
const raiz = (v) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255);
// Une varias en una sola geometría
export function aGeo(L) {
  const n = L.reduce((s, d) => s + d.n, 0), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4); let o = 0; for (const d of L) { pos.set(d.pos, o * 3); nor.set(d.nor, o * 4); col.set(d.col, o * 4); o += d.n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.computeBoundingSphere(); return g;
}
// De una geometría de Builder (los modelos del pueblo), puesta en su sitio y girada, a estas listas
export function deModelo(geo, X, Z, ry, s = 1) { const p = geo.attributes.position.array, q = geo.attributes.normal.array, c = geo.attributes.color.array, n = p.length / 3, pos = new Float32Array(p.length), nor = new Int8Array(n * 4), a = Math.cos(ry), b = Math.sin(ry); for (let i = 0; i < n; i++) { const x = p[i * 3] * s, z = p[i * 3 + 2] * s; pos[i * 3] = X + x * a + z * b; pos[i * 3 + 1] = p[i * 3 + 1] * s; pos[i * 3 + 2] = Z - x * b + z * a; const u = q[i * 4], w = q[i * 4 + 2]; nor[i * 4] = Math.round(u * a + w * b); nor[i * 4 + 1] = q[i * 4 + 1]; nor[i * 4 + 2] = Math.round(-u * b + w * a); } return { pos, nor, col: Uint8Array.from(c), n }; }
export { CAPA };
