// Taller de muebles: piezas sencillas (cajas con canto, torneados, tubos, cojines…) que se juntan en una sola malla.
// Medidas en metros. Cada vértice lleva su color, su capa de textura, su brillo y si da luz (ver casa-texturas.js).
import * as THREE from './lib/three.min.js';
import { CAPA, LADO, COSA } from './casa-texturas.js';

const V3 = THREE.Vector3, PI = Math.PI;
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(1, 1, 1), _v = new V3(), _n = new V3();

// ---------------- Materiales ----------------
// c: color · l: capa · r: aspereza (0 espejo, 1 mate) · m: metal · g: luz que da (0–1)
const mat = (c, l = 'liso', r = 0.8, m = 0, g = 0) => ({ c, l: CAPA[l], r, m, g });
export const madera = (c, r = 0.5) => mat(c, 'veta', r);
export const pintada = (c, r = 0.55) => mat(c, 'liso', r);
export const tela = (c, l = 'tela') => mat(c, l, 0.95);
export const M = {
  nogal: madera(0x7A4A2B), roble: madera(0xB98550), pino: madera(0xDCB077), caoba: madera(0x8A3E26, 0.38), castano: madera(0x9C683E), cerezo: madera(0xA95F38, 0.42), oscura: madera(0x4E3122), vieja: madera(0x8E7355, 0.85),
  blanca: pintada(0xF1ECE0), verde: pintada(0x4A7560), azul: pintada(0x6F95AD), negra: pintada(0x2A2523, 0.4), crema: pintada(0xE9DDC2),
  forja: mat(0x2C2D30, 'liso', 0.5, 0.55), hierro: mat(0x4A4A4C, 'liso', 0.6, 0.4), laton: mat(0xD9AE57, 'liso', 0.24, 1), cobre: mat(0xC9744A, 'liso', 0.3, 1), plata: mat(0xD8D8D6, 'liso', 0.22, 1), oro: mat(0xD8AC52, 'liso', 0.36, 0.9), espejo: mat(0xDDE6E8, 'liso', 0.04, 1),
  enea: mat(0xD8B878, 'enea', 0.9), mimbre: mat(0xD9A968, 'mimbre', 0.8), esparto: mat(0xCDAE74, 'esparto', 0.95), canas: mat(0xD2B27A, 'canas', 0.9), cuerda: mat(0xC9AE7D, 'tela', 0.95),
  marmol: mat(0xF6F3EC, 'marmol', 0.22), marmolV: mat(0x7FA08A, 'marmol', 0.22), marmolR: mat(0xC98C77, 'marmol', 0.25), loza: mat(0xFBF9F2, 'liso', 0.14), barro: mat(0xC67A50, 'cal', 0.85), barroO: mat(0xA15A38, 'cal', 0.8), vidriado: mat(0xA9672E, 'liso', 0.18), piedra: mat(0xD8C8A6, 'cal', 0.95), cal: mat(0xF6F2E8, 'cal', 0.95), ladrillo: mat(0xB9694A, 'cal', 0.95),
  cuero: mat(0x7C4529, 'liso', 0.5), cueroV: mat(0x3F5A48, 'liso', 0.5), hoja: mat(0x5F8A4A, 'liso', 0.7), hoja2: mat(0x3F6B3C, 'liso', 0.6), tierra: mat(0x5B4030, 'cal', 1), papel: mat(0xF6F0DF, 'liso', 0.95), negro: mat(0x1A1817, 'liso', 0.6), carbon: mat(0x332B27, 'cal', 1),
  sabana: mat(0xFBF8F1, 'liso', 0.95), encaje: mat(0xFFFFFF, 'ganchillo', 0.95), flores: mat(0xFFFFFF, 'flores', 0.95), libros: mat(0xFFFFFF, 'libros', 0.7), azulejo: mat(0xFFFFFF, 'azulejo', 0.2), cosas: mat(0xFFFFFF, 'cosas', 0.5),
  bombilla: mat(0xFFE2A8, 'liso', 1, 0, 1), pantalla: mat(0xF3E3BF, 'tela', 0.95, 0, 0.75), llama: mat(0xFFB347, 'liso', 1, 0, 1), ascua: mat(0xFF6A2A, 'liso', 1, 0, 0.9),
};
export { mat };

// ---------------- Constructor ----------------
export class Taller {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.A = []; this.m = new THREE.Matrix4(); this.st = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  get tris() { return this.P.length / 9; }
  // Añade triángulos sueltos. p, n: posiciones y normales · uv: opcional; si falta, se saca de la forma (g: eje de la veta)
  add(mt, p, n, uv, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    const L = _m.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q, _s), W = new THREE.Matrix4().multiplyMatrices(this.m, L), nm = new THREE.Matrix3().getNormalMatrix(W), lado = LADO[mt.l] * (o.esc || 1);
    let gx = o.g; if (gx == null) { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < a[k]) a[k] = p[i]; if (p[i] > b[k]) b[k] = p[i]; } const s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; gx = s[1] >= s[0] && s[1] >= s[2] ? 1 : s[0] >= s[2] ? 0 : 2; }
    _c.set(o.c != null ? o.c : mt.c); const off = o.off != null ? o.off : ((this.P.length * 0.137) % 1); // cada pieza, un trozo distinto de veta
    const flip = W.determinant() < 0;
    for (let i = 0; i < p.length / 3; i += 3) {
      const fx = Math.abs(n[i * 3] + n[i * 3 + 3] + n[i * 3 + 6]), fy = Math.abs(n[i * 3 + 1] + n[i * 3 + 4] + n[i * 3 + 7]), fz = Math.abs(n[i * 3 + 2] + n[i * 3 + 5] + n[i * 3 + 8]);
      const ax = fx >= fy && fx >= fz ? 0 : fy >= fz ? 1 : 2;
      for (const j of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        const k = j * 3; _v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(W); _n.set(n[k], n[k + 1], n[k + 2]).applyMatrix3(nm).normalize();
        this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(_c.r, _c.g, _c.b); this.A.push(mt.l, mt.r, mt.m, mt.g);
        if (uv) this.U.push(uv[j * 2], uv[j * 2 + 1]);
        else {
          // la veta (u) sigue el eje largo de la pieza; si la cara es perpendicular a él, sale a testa
          let u, v; const q = [p[k], p[k + 1], p[k + 2]];
          if (ax === gx) { u = q[(ax + 1) % 3] * 0.35; v = q[(ax + 2) % 3]; } else { u = q[gx]; v = q[3 - gx - ax]; }
          if (o.xy) { u = ax === 0 ? q[2] : q[0]; v = ax === 1 ? q[2] : q[1]; }
          this.U.push(u / lado + off, v / lado + off * 0.7);
        }
      }
    }
    return this;
  }
  geo(mt, g, o = {}) { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); this.add(mt, n.attributes.position.array, n.attributes.normal.array, o.uv ? n.attributes.uv.array : null, o); g.dispose(); return this; }
  // Caja apoyada en y, con el canto matado. o.b: canto · o.t: cuánto se estrecha por abajo (0–1) · o.t2: por arriba
  box(mt, w, h, d, x, y, z, o = {}) {
    const mn = Math.min(w, h, d), b = o.b != null ? Math.min(o.b, mn / 2.01) : mn < 0.012 ? 0 : Math.min(0.006, mn * 0.18), X = w / 2, Y = h / 2, Z = d / 2, P = [], N = [];
    const quad = (a, B, c, e, na, nb, nc, ne) => { for (const [v, n] of [[a, na], [B, nb], [c, nc], [a, na], [c, nc], [e, ne]]) { P.push(...v); N.push(...n); } };
    const ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], S = [X, Y, Z];
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
      const i = (k + 1) % 3, j = (k + 2) % 3, n = [0, 0, 0]; n[k] = s; const v = (a, c) => { const r = [0, 0, 0]; r[k] = s * S[k]; r[i] = a * (S[i] - b); r[j] = c * (S[j] - b); return r; };
      if (s > 0) quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1), n, n, n, n); else quad(v(-1, -1), v(-1, 1), v(1, 1), v(1, -1), n, n, n, n);
    }
    if (b > 0) {
      for (let k = 0; k < 3; k++) for (const si of [-1, 1]) for (const sj of [-1, 1]) { // aristas
        const i = (k + 1) % 3, j = (k + 2) % 3, ni = ax[i].map((v) => v * si), nj = ax[j].map((v) => v * sj);
        const vi = (e) => { const r = [0, 0, 0]; r[k] = e * (S[k] - b); r[i] = si * S[i]; r[j] = sj * (S[j] - b); return r; }, vj = (e) => { const r = [0, 0, 0]; r[k] = e * (S[k] - b); r[i] = si * (S[i] - b); r[j] = sj * S[j]; return r; };
        if (si * sj < 0) quad(vi(-1), vi(1), vj(1), vj(-1), ni, ni, nj, nj); else quad(vj(-1), vj(1), vi(1), vi(-1), nj, nj, ni, ni);
      }
      for (const a of [-1, 1]) for (const c of [-1, 1]) for (const e of [-1, 1]) { // esquinas
        const t = [[a * X, c * (Y - b), e * (Z - b)], [a * (X - b), c * Y, e * (Z - b)], [a * (X - b), c * (Y - b), e * Z]], n = [[a, 0, 0], [0, c, 0], [0, 0, e]], or = a * c * e > 0 ? [0, 1, 2] : [0, 2, 1];
        for (const q of or) { P.push(...t[q]); N.push(...n[q]); }
      }
    }
    if (o.t != null || o.t2 != null) for (let i = 0; i < P.length; i += 3) { const k = (P[i + 1] + Y) / h, f = (o.t != null ? o.t : 1) * (1 - k) + (o.t2 != null ? o.t2 : 1) * k; P[i] *= f; P[i + 2] *= f; }
    return this.add(mt, P, N, null, { ...o, x, y: o.cen ? y : y + h / 2, z });
  }
  // Torneado: perfil [[radio, altura]…] de abajo arriba. Un cambio brusco de dirección queda en arista viva
  torno(mt, pts, x, y, z, o = {}) {
    const seg = o.seg || 14, P = [], N = [], uv = [], n = pts.length, sn = [], arc = o.arc || PI * 2; let R = 0.001; for (const q of pts) R = Math.max(R, q[0]);
    for (let i = 0; i < n - 1; i++) { const dr = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    const nm = (i, s) => { const a = sn[s], b = sn[s === i ? i - 1 : i]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.55) return a; const q = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l]; };
    const reps = Math.max(1, Math.round((2 * PI * R) / (LADO[mt.l] * (o.esc || 1)))), lad = LADO[mt.l] * (o.esc || 1); let len = 0;
    for (let i = 0; i < n - 1; i++) {
      const [r0, y0] = pts[i], [r1, y1] = pts[i + 1], n0 = nm(i, i), n1 = nm(i + 1, i), l1 = len + Math.hypot(r1 - r0, y1 - y0);
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * arc, b = ((k + 1) / seg) * arc, V = (r, yy, t, q, l) => [r * Math.sin(t), yy, r * Math.cos(t), q[0] * Math.sin(t), q[1], q[0] * Math.cos(t), mt.l === CAPA.veta ? l / lad : (t / (2 * PI)) * reps, mt.l === CAPA.veta ? (t / (2 * PI)) * R * 6.28 / lad : l / lad];
        const A = V(r0, y0, a, n0, len), B = V(r0, y0, b, n0, len), D = V(r1, y1, b, n1, l1), E = V(r1, y1, a, n1, l1);
        const tr = (p, q, s) => { for (const t of [p, q, s]) { P.push(t[0], t[1], t[2]); N.push(t[3], t[4], t[5]); uv.push(t[6], t[7]); } };
        if (r0 > 1e-5) tr(A, B, D); if (r1 > 1e-5) tr(A, D, E);
      }
      len = l1;
    }
    return this.add(mt, P, N, uv, { ...o, x, y, z });
  }
  cil(mt, r0, r1, h, x, y, z, o = {}) { const b = o.b != null ? o.b : Math.min(0.004, h * 0.2, r0 * 0.3); return this.torno(mt, [[0, 0], [r0 - b, 0], [r0, b], [r1, h - b], [Math.max(0, r1 - b), h], [0, h]], x, y, z, o); }
  esf(mt, r, x, y, z, o = {}) { const n = o.n || 6, pts = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI * (o.medio ? 0.5 : 1) + (o.medio === 1 ? PI / 2 : 0); pts.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * (o.ay || 1)]); } return this.torno(mt, pts, x, y, z, { seg: 10, ...o }); }
  // Tubo que pasa por unos puntos. o.r2: radio al final
  tubo(mt, pts, r, o = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), !!o.cerrado, 'catmullrom', o.ten != null ? o.ten : 0.5), n = o.n || Math.max(2, (pts.length - 1) * 4), g = new THREE.TubeGeometry(c, n, r, o.seg || 6, !!o.cerrado);
    if (o.r2 != null) { const p = g.attributes.position, k = (o.seg || 6) + 1, q = new V3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const f = 1 + (o.r2 / r - 1) * (i / n); for (let j = 0; j < k; j++) { const t = i * k + j; p.setXYZ(t, q.x + (p.getX(t) - q.x) * f, q.y + (p.getY(t) - q.y) * f, q.z + (p.getZ(t) - q.z) * f); } } }
    return this.geo(mt, g, o);
  }
  aro(mt, R, r, x, y, z, o = {}) { return this.geo(mt, new THREE.TorusGeometry(R, r, o.seg || 6, o.n || 20, o.arc || PI * 2), { ...o, x, y, z }); }
  // Forma blanda (asientos, colchones, cojines): caja muy redondeada. o.e: 0 caja, 1 elipsoide · o.gor: abombado por arriba · o.tope: corta por arriba
  blando(mt, w, h, d, x, y, z, o = {}) {
    const e = o.e != null ? o.e : 0.3, nu = o.nu || 16, nv = o.nv || 8, sg = (v, p) => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), p)), G = [], NN = [];
    const pt = (i, j) => { const a = (i / nu) * 2 * PI, b = -PI / 2 + (j / nv) * PI, cb = sg(Math.cos(b), e), sb = sg(Math.sin(b), o.ev != null ? o.ev : e); let X = cb * sg(Math.cos(a), e), Z = cb * sg(Math.sin(a), e), Y = sb; if (o.pico) { const f = 1 - 0.75 * Math.pow(Math.max(Math.abs(X), Math.abs(Z)), 3) ; Y *= f; const k = 1 + 0.08 * Math.abs(X * Z); X *= k; Z *= k; } if (o.gor) Y += o.gor * (1 - X * X) * (1 - Z * Z) * (sb > 0 ? 1 : 0); if (o.hun) Y -= o.hun * Math.exp(-(X * X + Z * Z) * 3) * (sb > 0 ? 1 : 0); return [X * w / 2, o.tope != null ? Math.min(o.tope, Y * h / 2) : Y * h / 2, Z * d / 2]; };
    for (let j = 0; j <= nv; j++) { G.push([]); for (let i = 0; i <= nu; i++) G[j].push(pt(i, j)); }
    for (let j = 0; j <= nv; j++) { NN.push([]); for (let i = 0; i <= nu; i++) { const A = G[j][(i + 1) % nu], B = G[j][(i - 1 + nu) % nu], C = G[Math.min(nv, j + 1)][i], D = G[Math.max(0, j - 1)][i]; const u = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], v = [C[0] - D[0], C[1] - D[1], C[2] - D[2]]; let q = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; let l = Math.hypot(...q); if (j === 0 || j === nv || l < 1e-9) { q = [0, j < nv / 2 ? -1 : 1, 0]; l = 1; } NN[j].push(q.map((t) => t / l)); } }
    const P = [], N = []; const put = (j, i) => { P.push(...G[j][i]); N.push(...NN[j][i]); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { put(j, i); put(j + 1, i); put(j + 1, i + 1); put(j, i); put(j + 1, i + 1); put(j, i + 1); }
    return this.add(mt, P, N, null, { xy: true, ...o, x, y: o.cen ? y : y + h / 2, z });
  }
  // Tabla con silueta: puntos [[x, y]…] cerrados, con grueso g hacia +Z. o.curva: suaviza el contorno
  tabla(mt, pts, g, x, y, z, o = {}) {
    let q = pts; if (o.curva) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], 0)), true, 'catmullrom', o.ten != null ? o.ten : 0.5); q = c.getSpacedPoints(o.n || pts.length * 4).slice(0, -1).map((v) => [v.x, v.y]); }
    const s = new THREE.Shape(); q.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
    if (o.huecos) for (const hu of o.huecos) { const t = new THREE.Path(); hu.forEach(([a, b], i) => (i ? t.lineTo(a, b) : t.moveTo(a, b))); s.holes.push(t); }
    const bv = o.b != null ? o.b : Math.min(0.004, g * 0.2), G = new THREE.ExtrudeGeometry(s, { depth: g - 2 * bv, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 1, curveSegments: 6 }); G.translate(0, 0, bv - g / 2);
    return this.geo(mt, G, { ...o, x, y, z });
  }
  // Rectángulo suelto mirando a +Z (dibujos). cosa: nombre en COSA · o.u: trozo [u0, v0, u1, v1]
  cara(mt, w, h, x, y, z, o = {}) {
    let u = o.u; if (o.cosa) { const [a, b] = COSA[o.cosa]; u = [a / 4 + 0.002, b / 4 + 0.002, (a + 1) / 4 - 0.002, (b + 1) / 4 - 0.002]; if (o.sub) { const [p, q, r, s] = o.sub, W = u[2] - u[0], H = u[3] - u[1]; u = [u[0] + p * W, u[1] + q * H, u[0] + r * W, u[1] + s * H]; } }
    const X = w / 2, Y = h / 2, P = [-X, -Y, 0, X, -Y, 0, X, Y, 0, -X, -Y, 0, X, Y, 0, -X, Y, 0], N = Array(6).fill([0, 0, 1]).flat();
    return this.add(mt, P, N, u ? [u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[3], u[2], u[1], u[0], u[1]] : null, { xy: true, ...o, x, y, z });
  }
  // Disco mirando a +Z, con un dibujo dentro
  disco(mt, r, x, y, z, o = {}) { const [a, b] = COSA[o.cosa], n = o.n || 24, P = [], N = [], U = []; for (let i = 0; i < n; i++) for (const t of [null, i, i + 1]) { const c = t == null ? 0 : Math.cos((t / n) * 2 * PI), s = t == null ? 0 : Math.sin((t / n) * 2 * PI); P.push(c * r, s * r, 0); N.push(0, 0, 1); U.push((a + 0.5 + c * 0.488) / 4, (b + 0.5 - s * 0.488) / 4); } return this.add(mt, P, N, U, { ...o, x, y, z }); }
  // Hojas: láminas curvas que salen de un punto. n hojas de largo L y ancho w
  hojas(mt, n, L, w, x, y, z, o = {}) {
    const rnd = o.rnd || Math.random;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + rnd() * 0.7, up = o.up != null ? o.up : 0.9, l = L * (0.75 + rnd() * 0.4), k = up * (0.75 + rnd() * 0.5), P = [], N = [], S = 5, ca = Math.cos(a), sa = Math.sin(a), rows = [];
      for (let s = 0; s <= S; s++) { const t = s / S, ang = k - t * (o.cae != null ? o.cae : 1.6) * (0.8 + rnd() * 0.1), ww = w * Math.sin(Math.min(1, t * 0.92 + 0.1) * PI) ** 0.7 / 2, pr = rows[s - 1], ox = pr ? pr[0] + Math.cos(ang) * l / S : 0, oy = pr ? pr[1] + Math.sin(ang) * l / S : 0; rows.push([ox, oy, s === S ? 0.001 : ww, ang]); }
      const v = (r, sd) => [ca * r[0] - sa * r[2] * sd, r[1] + (sd ? r[2] * 0.25 : 0), sa * r[0] + ca * r[2] * sd], nn = (r) => [-Math.sin(r[3]) * ca, Math.cos(r[3]), -Math.sin(r[3]) * sa];
      for (let s = 0; s < S; s++) for (const sd of [-1, 1]) { const A = rows[s], B = rows[s + 1], q = [[v(A, 0), nn(A)], [v(A, sd), nn(A)], [v(B, sd), nn(B)], [v(B, 0), nn(B)]]; for (const f of [1, -1]) for (const j of (sd * f > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2])) { P.push(...q[j][0].map((c, h) => c + q[j][1][h] * 0.0008 * f)); N.push(...q[j][1].map((c) => c * (f > 0 ? 1 : 0.6))); } }
      this.add(mt, P, N, null, { x, y, z, xy: true, c: o.colores ? o.colores[i % o.colores.length] : undefined });
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('uv', f(this.U, 2)); g.setAttribute('color', f(this.C, 3)); g.setAttribute('capa', f(this.A, 4));
    g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}

// ---------------- Material de todos los muebles ----------------
// Uno solo para todos: la capa, el brillo y la luz van en cada vértice. on: si las partes que dan luz están encendidas
export const uLuz = { value: 1 }; // brillo de lo encendido (más de noche)
export function materialMuebles(tex, { on = false, extra = {} } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...extra });
  const uOn = { value: on ? 1 : 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCapas: { value: tex }, uOn, uLuz }, m.userData.uni || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 capa; varying vec4 vCapa; varying vec2 vUvM; varying vec3 vPosW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCapa = capa; vUvM = uv;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pw = vec4( transformed, 1.0 );\n #ifdef USE_INSTANCING\n pw = instanceMatrix * pw;\n #endif\n vPosW = ( modelMatrix * pw ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray; uniform sampler2DArray uCapas; uniform float uOn; uniform float uLuz; varying vec4 vCapa; varying vec2 vUvM; varying vec3 vPosW;' + (m.userData.pre || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= texture( uCapas, vec3( vUvM, floor( vCapa.x + 0.5 ) ) ).rgb;' + (m.userData.col || ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vCapa.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vCapa.z;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vCapa.w * uOn * uLuz;')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + (m.userData.luces || ''))
      .replace('#include <opaque_fragment>', (m.userData.fin || '') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'casa' + (m.userData.clave || '');
  m.userData.uOn = uOn;
  return m;
}
