// Modelos 3D del pueblo: casas encaladas, olivares, iglesia... hechos con piezas sencillas.
// Cada modelo se construye en el espacio de su solar (1 × 1, centro en el origen, fachada hacia +Z).
import * as THREE from './lib/three.min.js';
import { capaDe, CAPA } from './pueblo-cerca.js';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);
const PI = Math.PI;

export const PAL = {
  cal: 0xF4F0E7, cal2: 0xE4DDCF, teja: 0xB9643F, teja2: 0xA9573A, cumbrera: 0x8F4A2E,
  ocre: 0xC9A05A, albero: 0xD9A845, gris: 0x8E8C86, anil: 0x5E7A99,
  madera: 0x6E4B2F, madera2: 0x8C6642, verde: 0x2F5E46, granate: 0x7B3A30, forja: 0x2B2C2E,
  piedra: 0xD2C29F, piedra2: 0xBDA983, piedra3: 0xA48E6C, ladrillo: 0xB0623E,
  tierra: 0xBC8F5F, tierra2: 0xA67B51, huerta: 0x7F5D3F, albero2: 0xE2C489,
  hoja: 0x5C7E44, hoja2: 0x4A6838, olivo: 0x919E70, olivo2: 0x7A8A5D, tronco: 0x6B5443, tronco2: 0x54433A,
  naranja: 0xE8902E, geranio: 0xC9333C, rosa: 0xDB6E92, blanco: 0xFFFFFF, agua: 0x6AAFC6, agua2: 0x9ACFDD,
  uva: 0x5A2D55, toldoV: 0x0D6E48, toldoB: 0xF7F3EA, oro: 0xC9A227, bronce: 0x8A6A3B, zinc: 0x6F7F86,
  hierba: 0x9FB06F, hierba2: 0x8EA262,
};

// Números pseudoaleatorios repetibles
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash3 = (x, y, z) => { let h = Math.imul(Math.round(x * 997) | 0, 73856093) ^ Math.imul(Math.round(y * 997) | 0, 19349663) ^ Math.imul(Math.round(z * 997) | 0, 83492791); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

const _c = new THREE.Color(), _c2 = new THREE.Color();
const _a = new V3(), _b = new V3(), _d = new V3(), _e = new V3(), _n = new V3(), _t = new V3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _eu = new THREE.Euler(), _p = new V3(), _s = new V3();

const _mm = new THREE.Matrix4();
// Vértices sueltos (sin índice) de una geometría de three.js, que se descarta
function flat(g) { const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position.array; if (n !== g) g.dispose(); n.dispose(); return p; }
// Las formas que se repiten se calculan una sola vez
const SHAPES = new Map(), shape = (k, make) => { let p = SHAPES.get(k); if (!p) { p = flat(make()); SHAPES.set(k, p); } return p; };
const boxP = (w, h, d) => { const u = shape('b', () => new THREE.BoxGeometry(1, 1, 1)), p = new Float32Array(u.length); for (let i = 0; i < u.length; i += 3) { p[i] = u[i] * w; p[i + 1] = u[i + 1] * h; p[i + 2] = u[i + 2] * d; } return p; };

const NOAO = { noao: true }, esHoja = (c) => { _c.set(c); return capaDe(_c.r, _c.g, _c.b, 0, 1) === CAPA.hoja; }, oscuro = (c, k) => _c.set(c).multiplyScalar(k).getHex();
// Qué hoja lleva cada copa, por su color: 0 ancha, 1 de olivo, 2 de pino o ciprés, 3 redonda (álamo)
const HOJAS = { [PAL.olivo]: 1, [PAL.olivo2]: 1, 0x4D6B3E: 2, 0x587647: 2, 0x3F5A36: 2, 0x7E9A55: 3, 0x8AA65E: 3 };
// Inclinación de cada vértice como media de las caras que se juntan en él, menos donde hay esquina. t0: primer triángulo
function suaviza(p, VN, t0) {
  const L = new Map(), F = [], nt = p.length / 9, k5 = (i) => `${Math.round(p[i] * 5000)},${Math.round(p[i + 1] * 5000)},${Math.round(p[i + 2] * 5000)}`, K = [];
  for (let t = 0; t < nt; t++) {
    const i = t * 9, ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2], n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], l = Math.hypot(...n);
    F.push([...n, l]); for (let v = 0; v < 3; v++) { const k = k5(i + v * 3); K.push(k); if (l > 1e-10) { const q = L.get(k); if (q) q.push(t); else L.set(k, [t]); } }
  }
  for (let t = 0; t < nt; t++) { const f = F[t], o = []; if (f[3] < 1e-10) continue; for (let v = 0; v < 3; v++) { let x = 0, y = 0, z = 0; for (const u of L.get(K[t * 3 + v])) { const g = F[u]; if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] > 0.62 * f[3] * g[3]) { x += g[0]; y += g[1]; z += g[2]; } } const l = Math.hypot(x, y, z) || 1; o.push(x / l, y / l, z / l); } VN[t0 + t] = o; }
}

const mixc = (a, b) => _c.set(a).lerp(_c2.set(b), 0.5).getHex();

// La fiesta que se celebra (js/fiestas.js): sabe qué poner en puertas, balcones, aleros y en la plaza. null: ninguna
let F = null;
export function engalana(f) { if (f !== F) { F = f; CACHE.clear(); } }

// Constructor de geometría: junta todas las piezas en una sola malla con colores por vértice.
// Con lite = 1 hace la versión sencilla (para verla de lejos): se salta rejas, macetas y demás
// detalles menudos y usa menos caras. Con lite = 2, la mínima (para verla muy lejos): el bulto y las luces. Lo que brilla de noche (cristales, faroles) va marcado en el color.
// Con lite = -1, la fina (solo en los niveles altos de js/calidad.js): lo redondo es redondo y las copas llevan hojas de verdad (ver follaje).
export class Builder {
  constructor(seed = 1, lite = 0) { this.P = []; this.C = []; this.m = new THREE.Matrix4(); this.st = []; this.props = []; this.rand = rng(seed); this.jr = rng(seed * 31 + 7); this.ao = 0.22; this.fino = lite < 0; this.ralo = lite < -1; // -2: fina con menos hojas y más grandes, para media distancia
    this.lite = Math.max(0, lite); this.VN = []; this.HJ = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) {
    this.st.push(this.m.clone());
    this.m.multiply(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new V3(s, s, s)));
    return this;
  }
  pop() { this.m = this.st.pop(); return this; }
  giro(ry = 0) { const e = this.m.elements; return Math.atan2(e[8], e[10]) + ry; } // hacia dónde mira algo girado ry, contando lo que ya estuviera girado
  prop(t, x, y, z, extra) { const p = new V3(x, y, z).applyMatrix4(this.m); this.props.push({ t, p: [p.x, p.y, p.z], ...(extra || {}) }); return this; }
  _col(color, y, o, f) {
    _c.set(color);
    const ao = o.noao ? 1 : (y < this.ao ? 0.8 + 0.2 * Math.max(0, y) / this.ao : 1);
    const k = f * ao;
    this.C.push(_c.r * k, _c.g * k, _c.b * k, 1);
  }
  // Pieza (geometría de three.js o lista de vértices): se transforma, se aplana y se pinta
  geo(g, color, M, o = {}) {
    const p = g.isBufferGeometry ? flat(g) : g.slice(), e = _mm.multiplyMatrices(this.m, M).elements;
    if (o.wob) { // deforma un poco los vértices (misma posición, mismo desplazamiento) para formas orgánicas
      for (let i = 0; i < p.length; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        p[i] += (hash3(x, y, z) - 0.5) * o.wob; p[i + 1] += (hash3(y, z, x) - 0.5) * o.wob; p[i + 2] += (hash3(z, x, y) - 0.5) * o.wob;
      }
    }
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      p[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    if (this.lite && (!o.keep || this.lite > 1)) { // de lejos no se ven las piezas finas ni las muy pequeñas
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
      const s = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b);
      if (this.lite > 1 ? s[2] < 0.17 || s[1] < 0.07 : !o.glow && (s[2] < 0.062 || s[1] < 0.027)) return this;
    }
    if (o.glow) { for (let i = 0; i < p.length; i += 3) { this.P.push(p[i], p[i + 1], p[i + 2]); this.C.push(o.vid || 0.5, o.vid ? 1 : 0, 0.5, 0); } return this; }
    const j = o.jit || 0, sua = this.fino && o.sua; if (sua) suaviza(p, this.VN, this.P.length / 9);
    for (let i = 0; i < p.length; i += 9) {
      const f = j ? 1 + (this.jr() - 0.5) * 2 * j : 1;
      for (let k = 0; k < 9; k += 3) { this.P.push(p[i + k], p[i + k + 1], p[i + k + 2]); this._col(color, p[i + k + 1], o, sua && j ? 1 + (hash3(p[i + k], p[i + k + 1], p[i + k + 2]) - 0.5) * 2 * j : f); }
    }
    return this;
  }
  // Hojas de una copa: ramilletes sueltos repartidos por la superficie de una bola (o de un cono, con alto). Se dibujan con un
  // recorte (hojas() en pueblo-cerca.js) y toman la luz como si fueran la copa entera, sin que se noten los planos.
  follaje(r, x, y, z, col, o, alto = 0) {
    const M = _mm.multiplyMatrices(this.m, this._tr(x, y, z, o)).clone(), e = M.elements, R = r * Math.cbrt(Math.abs(M.determinant())), tipo = HOJAS[col] || 0;
    const h = Math.min(0.075, Math.max(0.026, R * (alto ? 0.75 : 0.62))) * (tipo === 2 ? 1.1 : 1) * (this.ralo ? 1.75 : 1), n = Math.min(this.ralo ? 34 : 170, Math.round(((alto ? PI * r * alto * (R / r) ** 2 : 4 * PI * R * R) * (this.ralo ? 2.1 : 4)) / (h * h))), v = [0, 0, 0], c = [0, 0, 0], q = this.jr;
    const pt = (a, b, d, w) => [e[0] * a + e[4] * b + e[8] * d + w * e[12], e[1] * a + e[5] * b + e[9] * d + w * e[13], e[2] * a + e[6] * b + e[10] * d + w * e[14]];
    for (let i = 0; i < n; i++) {
      const g = i * 2.39996 + q() * 0.7, k = (i + 0.5) / n, den = !this.ralo && i % 5 < 2 ? 0.76 : 1; let s, u; // den: las de dentro, más oscuras, para que no se vea el hueco
      if (alto) { s = 1 - Math.sqrt(1 - k * 0.985); const w = r * (1 - s) * den; v[0] = Math.cos(g) * w; v[1] = (s - 0.5) * alto; v[2] = Math.sin(g) * w; u = [Math.cos(g), r / alto + s * 0.8, Math.sin(g)]; }
      else { s = 1 - 2 * k; const w = Math.sqrt(1 - s * s), t = r * (0.86 + q() * 0.16) * den; v[0] = Math.cos(g) * w * t; v[1] = s * t; v[2] = Math.sin(g) * w * t; u = [Math.cos(g) * w, s, Math.sin(g) * w]; }
      c.splice(0, 3, ...pt(v[0], v[1], v[2], 1)); const N = pt(u[0], u[1], u[2], 0), l = Math.hypot(...N) || 1; N[0] /= l; N[1] /= l; N[2] /= l;
      // el plano del ramillete: mira hacia fuera, bastante torcido
      _n.set(N[0] + (q() - 0.5) * 1.15, N[1] + (q() - 0.5) * 1.15 + 0.12, N[2] + (q() - 0.5) * 1.15).normalize(); _a.set(q() - 0.5, q() - 0.5, q() - 0.5).cross(_n).normalize(); _b.crossVectors(_n, _a);
      const w = h * (0.75 + q() * 0.5) * 0.5, tono = (0.6 + 0.3 * (N[1] * 0.5 + 0.5)) * (0.82 + q() * 0.42) * (den < 1 ? 0.72 : 1), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], men = Math.round(90 + 120 * Math.min(1, Math.max(0, c[1] * 2)));
      N[1] += 0.25; const L = Math.hypot(...N);
      for (const T of [[0, 1, 2], [0, 2, 3]]) { const t = this.P.length / 9, vn = [], hj = []; for (const j of T) { const [a, b] = K[j]; this.P.push(c[0] + (_a.x * a + _b.x * b) * w, c[1] + (_a.y * a + _b.y * b) * w, c[2] + (_a.z * a + _b.z * b) * w); vn.push(N[0] / L, N[1] / L, N[2] / L); hj.push((a + 1) / 2, (b + 1) / 2); this._col(col, 1, NOAO, tono * 1.35); } this.VN[t] = vn; this.HJ[t] = [tipo, men, ...hj]; }
    }
    return this;
  }
  _tr(x, y, z, o) {
    _eu.set(o.rx || 0, o.ry || 0, o.rz || 0);
    _q.setFromEuler(_eu);
    return _m.compose(_p.set(x, y, z), _q, _s.set(o.sx || 1, o.sy || 1, o.sz || 1));
  }
  // Caja apoyada: (x, y, z) es el centro de la base
  box(w, h, d, x, y, z, col, o = {}) { return this.geo(boxP(w, h, d), col, this._tr(x, y + h / 2, z, o), o); }
  // Caja centrada
  cbox(w, h, d, x, y, z, col, o = {}) { return this.geo(boxP(w, h, d), col, this._tr(x, y, z, o), o); }
  cyl(rt, rb, h, seg, x, y, z, col, o = {}) { if (this.lite) seg = Math.min(seg, 6); else if (this.fino && seg > 4) { seg = Math.min(28, seg * 2); o = { ...o, sua: 1 }; } return this.geo(shape(`c${rt},${rb},${h},${seg},${o.open ? 1 : 0},${o.t0 || 0},${o.tl || 0}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, !!o.open, o.t0 || 0, o.tl || PI * 2)), col, this._tr(x, y + (o.center ? 0 : h / 2), z, o), o); }
  cone(r, h, seg, x, y, z, col, o = {}) {
    if (this.lite) seg = Math.min(seg, 5); else if (this.fino && seg > 4) { const verde = r > 0.03 && esHoja(col); seg = Math.min(24, seg * 2); o = { ...o, sua: 1 }; if (verde) { this.follaje(r, x, y + h / 2, z, col, o, h); r *= 0.86; h *= 0.96; col = oscuro(col, 0.6); } }
    return this.geo(shape(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), col, this._tr(x, y + h / 2, z, o), o);
  }
  ico(r, x, y, z, col, o = {}) {
    let det = this.lite ? 0 : o.det || 0; if (this.fino) { det = Math.min(3, det + (r > 0.03 ? 2 : 1)); o = { ...o, sua: 1 }; if (r > 0.024 && esHoja(col)) { this.follaje(r, x, y, z, col, o); r *= this.ralo ? 0.76 : 0.64; det = this.ralo ? 0 : 1; col = oscuro(col, 0.6); o.wob = (o.wob || 0) * 0.6; } }
    return this.geo(det ? new THREE.IcosahedronGeometry(r, det) : shape('i', () => new THREE.IcosahedronGeometry(1, 0)).map((v) => v * r), col, this._tr(x, y, z, o), o);
  }
  sph(r, ws, hs, x, y, z, col, o = {}) { if (this.lite) { ws = 6; hs = 3; } else if (this.fino) { ws = Math.max(ws, 16); hs = Math.max(hs, 10); o = { ...o, sua: 1 }; } return this.geo(new THREE.SphereGeometry(r, ws, hs, 0, PI * 2, 0, o.half ? PI / 2 : PI), col, this._tr(x, y, z, o), o); }
  // Triángulo en coordenadas locales; si se da un centro, se orienta hacia fuera
  tri(a, b, c, col, ctr, o = {}) {
    _a.set(a[0], a[1], a[2]).applyMatrix4(this.m); _b.set(b[0], b[1], b[2]).applyMatrix4(this.m); _d.set(c[0], c[1], c[2]).applyMatrix4(this.m);
    if (ctr) {
      _e.subVectors(_b, _a); _t.subVectors(_d, _a); _n.crossVectors(_e, _t);
      _t.set(ctr[0], ctr[1], ctr[2]).applyMatrix4(this.m);
      _e.subVectors(_a, _t).add(_b).sub(_t).add(_d).sub(_t);
      if (_n.dot(_e) < 0) { const tmp = _b.clone(); _b.copy(_d); _d.copy(tmp); }
    }
    if (o.glow) { for (const v of [_a, _b, _d]) { this.P.push(v.x, v.y, v.z); this.C.push(0.5, 0.5, 0.5, 0); } return this; }
    const f = o.jit ? 1 + (this.jr() - 0.5) * 2 * o.jit : 1;
    for (const v of [_a, _b, _d]) { this.P.push(v.x, v.y, v.z); this._col(col, v.y, o, f); }
    return this;
  }
  quad(a, b, c, d, col, ctr, o) { this.tri(a, b, c, col, ctr, o); return this.tri(a, c, d, col, ctr, o); }
  // Losa: cara superior p0..p3 (en orden) con grosor t hacia abajo; la cara superior puede ir a franjas
  slab(p, t, col, o = {}) {
    const q = p.map((v) => [v[0], v[1] - t, v[2]]);
    const ctr = [0, 1, 2].map((k) => (p.reduce((s, v) => s + v[k], 0) + q.reduce((s, v) => s + v[k], 0)) / 8);
    let n = o.stripes || 1;
    if (this.lite && o.col2 && !o.wide) { n = 1; col = mixc(col, o.col2); o = { ...o, col2: null }; }
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      const L = (A, B, u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u];
      this.quad(L(p[0], p[1], u0), L(p[0], p[1], u1), L(p[3], p[2], u1), L(p[3], p[2], u0), (i % 2 && o.col2) ? o.col2 : col, ctr, o);
    }
    this.quad(q[0], q[1], q[2], q[3], o.under || col, ctr, o);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(p[i], p[j], q[j], q[i], o.edge || col, ctr, o); }
    return this;
  }
  // Tejado a dos aguas con el caballete paralelo a X; y0 = altura del alero
  gable(w, d, h, x, y0, z, o = {}) {
    const ov = o.ov ?? 0.05, t = o.t ?? 0.032, col = o.col ?? PAL.teja, wall = o.wall ?? PAL.cal;
    const hw = w / 2, hd = d / 2, slope = h / hd;
    this.push(x, 0, z, o.ry || 0);
    for (const sx of [-1, 1]) this.tri([sx * hw, y0, hd], [sx * hw, y0, -hd], [sx * hw, y0 + h, 0], wall, [0, y0 + h / 3, 0]);
    const ex = hw + (o.ovx ?? ov), ez = hd + ov, ey = y0 - ov * slope + t * 0.5, top = y0 + h + t * 0.6;
    const stripes = Math.max(3, Math.round((2 * ex) / 0.075));
    for (const sz of [-1, 1]) this.slab([[-ex, top, 0], [ex, top, 0], [ex, ey, sz * ez], [-ex, ey, sz * ez]], t, col, { stripes, col2: o.col2 ?? PAL.teja2, under: PAL.cal2, edge: PAL.teja2 });
    this.cbox(2 * ex + 0.01, 0.03, 0.05, 0, top + 0.004, 0, o.ridge ?? PAL.cumbrera);
    if (F && F.alero) F.alero(this, ex, ez, ey, top);
    this.pop();
    return this;
  }
  // Tejado a una sola agua: alto detrás (-Z), bajo delante (+Z)
  lean(w, d, hi, lo, x, z, o = {}) {
    const ov = o.ov ?? 0.04, t = 0.03, hw = w / 2 + ov, hd = d / 2;
    this.push(x, 0, z, o.ry || 0);
    this.slab([[-hw, hi + t, -hd - 0.01], [hw, hi + t, -hd - 0.01], [hw, lo + t - ov * 0.4, hd + ov], [-hw, lo + t - ov * 0.4, hd + ov]], t, o.col ?? PAL.teja, { stripes: Math.max(3, Math.round(2 * hw / 0.075)), col2: PAL.teja2, under: PAL.cal2, edge: PAL.teja2 });
    for (const sx of [-1, 1]) this.tri([sx * w / 2, lo, hd], [sx * w / 2, hi, -hd], [sx * w / 2, lo, -hd], o.wall ?? PAL.cal, [0, lo - 0.1, 0]);
    this.pop();
    return this;
  }
  // Tejado a cuatro aguas (con w = d es una pirámide)
  hip(w, d, h, x, y0, z, o = {}) {
    const ov = o.ov ?? 0.05, col = o.col ?? PAL.teja, col2 = o.col2 ?? PAL.teja2;
    const ex = w / 2 + ov, ez = d / 2 + ov, ey = y0 - ov * (h / (Math.min(w, d) / 2)), top = y0 + h;
    const along = w >= d, r = Math.abs(w - d) / 2;
    const ctr = [0, ey + h * 0.3, 0];
    this.push(x, 0, z, o.ry || 0);
    const R1 = along ? [-r, top, 0] : [0, top, -r], R2 = along ? [r, top, 0] : [0, top, r];
    const A = [-ex, ey, ez], B = [ex, ey, ez], C = [ex, ey, -ez], D = [-ex, ey, -ez];
    const face = (p, q, s1, s2, c) => (Math.hypot(s1[0] - s2[0], s1[2] - s2[2]) < 1e-4 ? this.tri(p, q, s1, c, ctr) : this.quad(p, q, s2, s1, c, ctr));
    if (along) { face(A, B, R1, R2, col); face(C, D, R2, R1, col); this.tri(B, C, R2, col2, ctr); this.tri(D, A, R1, col2, ctr); }
    else { face(B, C, R2, R1, col); face(D, A, R1, R2, col); this.tri(A, B, R2, col2, ctr); this.tri(C, D, R1, col2, ctr); }
    this.quad(A, B, C, D, PAL.cal2, ctr);
    this.box(2 * ex, 0.025, 2 * ez, 0, ey - 0.025, 0, o.edge ?? PAL.teja2, { noao: true });
    if (F && F.alero) F.alero(this, ex, ez, ey - 0.012);
    this.pop();
    return this;
  }
  // Suelo del solar (losa con baldosas de tonos variados)
  // Apunta un suelo enlosado, para que lo que se pone encima no se hunda en él · losaEn(x, z): cuánto sube ahí, en las medidas de lo que se está haciendo
  losa(w, d, o = {}) { const x = o.x || 0, z = o.z || 0; (this.losas = this.losas || []).push({ i: this.m.clone().invert(), x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: new V3(x, o.y ?? 0.02, z).applyMatrix4(this.m).y }); return this; }
  losaEn(x, z) { const p = new V3(x, 0, z).applyMatrix4(this.m), q = new V3(); let y = p.y; for (const l of this.losas || []) { q.copy(p).applyMatrix4(l.i); if (q.x > l.x0 && q.x < l.x1 && q.z > l.z0 && q.z < l.z1 && l.y - p.y < 0.035) y = Math.max(y, l.y); } return (y - p.y) / Math.hypot(this.m.elements[4], this.m.elements[5], this.m.elements[6]); }
  plate(w, d, col, o = {}) {
    this.losa(w, d, o);
    let n = o.n || 1, m = o.m || n;
    if (this.lite) { n = m = 1; if (o.col2) { col = mixc(col, o.col2); o = { ...o, col2: null }; } }
    const y = o.y ?? 0.02, x0 = (o.x || 0) - w / 2, z0 = (o.z || 0) - d / 2, jit = o.jit ?? 0;
    const ctr = [o.x || 0, -1, o.z || 0];
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const a = x0 + (w * i) / n, b = x0 + (w * (i + 1)) / n, c = z0 + (d * k) / m, e = z0 + (d * (k + 1)) / m;
      const cc = o.col2 && (i + k) % 2 ? o.col2 : col;
      this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], cc, ctr, { noao: true, jit });
    }
    const sx = [x0, x0 + w], sz = [z0, z0 + d];
    this.quad([sx[0], y, sz[1]], [sx[1], y, sz[1]], [sx[1], 0, sz[1]], [sx[0], 0, sz[1]], o.side || col, ctr, { noao: true });
    this.quad([sx[1], y, sz[0]], [sx[0], y, sz[0]], [sx[0], 0, sz[0]], [sx[1], 0, sz[0]], o.side || col, ctr, { noao: true });
    this.quad([sx[1], y, sz[1]], [sx[1], y, sz[0]], [sx[1], 0, sz[0]], [sx[1], 0, sz[1]], o.side || col, ctr, { noao: true });
    this.quad([sx[0], y, sz[0]], [sx[0], y, sz[1]], [sx[0], 0, sz[1]], [sx[0], 0, sz[0]], o.side || col, ctr, { noao: true });
    return this;
  }
  // Disco de suelo
  disc(r, seg, col, o = {}) { return this.cyl(r, r, o.h ?? 0.02, seg, o.x || 0, 0, o.z || 0, col, { noao: true, jit: o.jit }); }
  // Ventana en un muro que mira a +Z (tras push/ry). (x, y) = centro; z = plano del muro
  win(x, y, z, w, h, o = {}) {
    this.push(x, y, z, o.ry || 0);
    if (this.lite) { // de lejos, solo el cristal y las contraventanas
      const q = (cx, ww, col, z0, op) => this.quad([cx - ww / 2, -h / 2, z0], [cx + ww / 2, -h / 2, z0], [cx + ww / 2, h / 2, z0], [cx - ww / 2, h / 2, z0], col, [cx, 0, -1], op);
      q(0, w, 0, 0.014, { glow: true });
      if (o.shut && this.lite < 2) for (const sx of [-1, 1]) q(sx * w * 0.77, w * 0.5, o.shut, 0.012, { noao: true });
      this.pop(); return this;
    }
    if (o.frame) this.cbox(w + 0.045, h + 0.045, 0.01, 0, 0, 0.004, o.frame, { noao: true });
    this.cbox(w, h, 0.012, 0, 0, 0.008, 0, { glow: true, vid: this.fino ? 0.05 + this.jr() * 0.9 : 0 });
    if (this.fino) { // marco y cruceta de madera
      const c = o.shut || 0xEDE6D8, m = Math.min(0.009, w * 0.09); for (const s of [-1, 1]) { this.cbox(m, h, 0.008, s * (w - m) / 2, 0, 0.0155, c, NOAO); this.cbox(w, m, 0.008, 0, s * (h - m) / 2, 0.0155, c, NOAO); }
      this.cbox(m * 0.8, h, 0.007, 0, 0, 0.0155, c, NOAO); if (h > 0.07) this.cbox(w, m * 0.6, 0.006, 0, h * 0.16, 0.0155, c, NOAO);
    }
    if (o.reja !== false) {
      const n = Math.max(2, Math.round(w / 0.035));
      for (let i = 1; i < n; i++) this.cbox(0.008, h + 0.012, 0.008, -w / 2 + (w * i) / n, 0, 0.022, PAL.forja, { noao: true });
      this.cbox(w + 0.012, 0.008, 0.008, 0, h * 0.18, 0.022, PAL.forja, { noao: true });
      if (o.voladiza) { this.cbox(w + 0.02, 0.012, 0.05, 0, -h / 2 - 0.006, 0.03, PAL.forja, { noao: true }); this.cbox(w + 0.02, 0.012, 0.05, 0, h / 2 + 0.006, 0.03, PAL.forja, { noao: true }); }
    }
    this.cbox(w + 0.04, 0.016, 0.045, 0, -h / 2 - 0.008, 0.016, o.sill ?? PAL.cal2, { noao: true });
    if (o.shut) for (const sx of [-1, 1]) this.cbox(w * 0.5, h, 0.012, sx * (w * 0.75 + 0.006), 0, 0.006, o.shut, { noao: true });
    if (o.pot) this.pots(0, -h / 2, 0.03, w * 0.8, o.pot);
    this.pop();
    return this;
  }
  // Macetas con flores sobre una línea horizontal
  pots(x, y, z, w, col) {
    if (this.lite) return this;
    const n = Math.max(1, Math.round(w / 0.045));
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + (w * (i + 0.5)) / n;
      this.cyl(0.013, 0.01, 0.024, 6, px, y, z, PAL.ladrillo, { noao: true });
      this.ico(0.019, px, y + 0.036, z, PAL.hoja, { noao: true });
      this.ico(0.011, px + 0.006, y + 0.05, z + 0.008, typeof col === 'number' && col > 1 ? col : (i % 2 ? PAL.rosa : PAL.geranio), { noao: true });
    }
    return this;
  }
  // Puerta en un muro que mira a +Z, desde el suelo
  door(x, z, w, h, col, o = {}) {
    this.push(x, 0, z, o.ry || 0);
    if (o.frame) this.box(w + 0.05, h + 0.03, 0.012, 0, 0, 0.003, o.frame, { noao: true });
    this.box(w, h, 0.016, 0, 0, 0.008, col, { noao: true });
    if (o.arch) this.cyl(w / 2, w / 2, 0.016, 10, 0, h, 0.008, col, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true });
    if (o.arch && o.frame) this.cyl(w / 2 + 0.025, w / 2 + 0.025, 0.012, 10, 0, h, 0.003, o.frame, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true });
    this.cbox(0.012, 0.012, 0.01, w * 0.3, h * 0.5, 0.02, PAL.oro, { noao: true });
    this.box(w + 0.07, 0.022, 0.055, 0, 0, 0.03, PAL.piedra, { noao: true });
    if (F && F.puerta) F.puerta(this, w, h);
    this.pop();
    return this;
  }
  // Balcón de forja en un muro que mira a +Z
  balcony(x, y, z, w) {
    this.push(x, y, z); if (F && F.balcon) F.balcon(this, w);
    if (this.lite) { this.box(w, 0.13, 0.085, 0, 0, 0.045, 0x55565A, { noao: true }); return this.pop(); }
    this.box(w, 0.02, 0.09, 0, 0, 0.045, PAL.piedra2, { noao: true });
    this.cbox(w, 0.01, 0.01, 0, 0.13, 0.085, PAL.forja, { noao: true });
    const n = Math.max(3, Math.round(w / 0.028));
    for (let i = 0; i <= n; i++) this.box(0.006, 0.13, 0.006, -w / 2 + (w * i) / n, 0.02, 0.085, PAL.forja, { noao: true });
    for (const sx of [-1, 1]) this.cbox(0.01, 0.01, 0.08, sx * w / 2, 0.13, 0.045, PAL.forja, { noao: true });
    this.pop();
    return this;
  }
  chimney(x, z, y0, h, smoke = true) {
    this.box(0.075, h, 0.075, x, y0, z, PAL.cal);
    this.box(0.1, 0.022, 0.1, x, y0 + h, z, PAL.teja2, { noao: true });
    this.box(0.03, 0.03, 0.03, x, y0 + h + 0.022, z, PAL.teja2, { noao: true });
    if (smoke) this.prop('smoke', x, y0 + h + 0.05, z);
    return this;
  }
  lamp(x, z, h = 0.34, o = {}) {
    this.box(0.04, 0.03, 0.04, x, 0, z, PAL.piedra2, { noao: true });
    this.cyl(0.008, 0.012, h, 5, x, 0.03, z, PAL.forja, { noao: true });
    this.box(0.034, 0.05, 0.034, x, h + 0.02, z, 0, { glow: true });
    this.box(0.05, 0.012, 0.05, x, h + 0.07, z, PAL.forja, { noao: true });
    this.cone(0.03, 0.03, 4, x, h + 0.082, z, PAL.forja, { noao: true, ry: PI / 4 });
    this.box(0.04, 0.01, 0.04, x, h + 0.012, z, PAL.forja, { noao: true });
    this.prop('lamp', x, h + 0.045, z, o);
    return this;
  }
  bench(x, z, ry = 0) { // a tamaño natural aunque lo de alrededor esté agrandado: el asiento a 45 cm, para quien se siente (js/gente.js)
    const g = Math.hypot(this.m.elements[0], this.m.elements[2]), e = Math.min(g, 1.12), y = this.losaEn(x, z); this.prop('banco', x, y, z, { a: this.giro(ry), e }); this.push(x, y, z, ry, e / g);
    this.box(0.16, 0.008, 0.046, 0, 0.038, 0, PAL.madera2, { noao: true });
    this.box(0.16, 0.038, 0.008, 0, 0.054, -0.024, PAL.madera2, { noao: true });
    for (const sx of [-1, 1]) { this.box(0.01, 0.038, 0.042, sx * 0.07, 0, 0, PAL.forja, { noao: true }); this.box(0.008, 0.05, 0.008, sx * 0.07, 0.04, -0.028, PAL.forja, { noao: true }); }
    this.pop();
    return this;
  }
  // Letrero con letras de 3 × 5 puntos (y tilde, si la llevan) en un muro que mira a +Z; (x, y) = centro
  text(str, x, y, z, hh, col) {
    if (this.lite) return this;
    const u = hh / 5, W = (str.length * 4 - 1) * u;
    for (let n = 0; n < str.length; n++) {
      const tilde = 'ÁÉÍÓÚÑ'.indexOf(str[n]), g = FONT[tilde < 0 ? str[n] : 'AEIOUN'[tilde]]; if (!g) continue;
      const x0 = x - W / 2 + n * 4 * u;
      if (tilde === 5) { const t = y + hh / 2; this.quad([x0 + u * 0.3, t + u * 0.45, z], [x0 + u * 2.7, t + u * 0.45, z], [x0 + u * 2.7, t + u * 1.15, z], [x0 + u * 0.3, t + u * 1.15, z], col, [x0, t, z - 1], { noao: true }); } else if (tilde >= 0) { const t = y + hh / 2; this.quad([x0 + u, t + u * 0.35, z], [x0 + u * 1.9, t + u * 0.35, z], [x0 + u * 2.8, t + u * 1.35, z], [x0 + u * 1.7, t + u * 1.35, z], col, [x0, t, z - 1], { noao: true }); }
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
        if (g[r * 3 + c] !== '1') continue;
        let e = c; while (e < 2 && g[r * 3 + e + 1] === '1') e++;
        const a = x0 + c * u, b = x0 + (e + 1) * u, t = y + hh / 2 - r * u, k = t - u;
        this.quad([a, k, z], [b, k, z], [b, t, z], [a, t, z], col, [a, k, z - 1], { noao: true });
        c = e;
      }
    }
    return this;
  }
  // Malla final: posición, normal (plana) y color. Se quitan las caras que nunca se ven (las que miran
  // al suelo a ras de tierra; en la versión sencilla, todas las que miran hacia abajo).
  build() {
    const P = this.P, C = this.C, nt = P.length / 9, keep = [];
    const N = new Float32Array(nt * 3);
    for (let t = 0; t < nt; t++) {
      const i = t * 9;
      const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue;
      nx /= l; ny /= l; nz /= l;
      if (ny < -0.9 && (this.lite || Math.max(P[i + 1], P[i + 4], P[i + 7]) < 0.05)) continue;
      N[t * 3] = nx; N[t * 3 + 1] = ny; N[t * 3 + 2] = nz; keep.push(t);
    }
    const n = keep.length * 3, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), hoj = this.HJ.length ? new Uint8Array(n * 4) : null;
    let hgt = 0, r2 = 0;
    keep.forEach((t, k) => {
      const q0 = t * 9, c0 = t * 12, vn = this.VN[t], hj = this.HJ[t], capa = this.liso || hj ? 0 : capaDe(C[c0], C[c0 + 1], C[c0 + 2], N[t * 3 + 1], Math.max(P[q0 + 1], P[q0 + 4], P[q0 + 7])); // de qué está hecha la cara, para verla de cerca
      for (let v = 0; v < 3; v++) {
        const o = k * 3 + v, i = t * 9 + v * 3, c = (t * 3 + v) * 4;
        pos[o * 3] = P[i]; pos[o * 3 + 1] = P[i + 1]; pos[o * 3 + 2] = P[i + 2];
        hgt = Math.max(hgt, P[i + 1]); r2 = Math.max(r2, P[i] * P[i] + P[i + 2] * P[i + 2]);
        for (let q = 0; q < 3; q++) { nor[o * 4 + q] = Math.round((vn ? vn[v * 3 + q] : N[t * 3 + q]) * 127); col[o * 4 + q] = Math.round(Math.sqrt(Math.max(0, Math.min(1, C[c + q]))) * 255); }
        col[o * 4 + 3] = C[c + 3] ? 255 - 8 * capa : 0;
        if (hj) { hoj[o * 4] = hj[2 + v * 2] * 255; hoj[o * 4 + 1] = hj[3 + v * 2] * 255; hoj[o * 4 + 2] = 1 + hj[0]; hoj[o * 4 + 3] = hj[1]; }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); // raíz cuadrada del color lineal; alfa: 0 = brilla y, si no, 255 menos 8 por la capa de detalle
    if (hoj) g.setAttribute('hoja', new THREE.BufferAttribute(hoj, 4)); // sitio en el dibujo del ramillete, tipo de hoja (0 = no es hoja) y cuánto la mueve el viento
    g.computeBoundingSphere(); g.computeBoundingBox();
    return { geo: g, tris: keep.length, props: this.props, h: hgt, r: Math.sqrt(r2) };
  }
}
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', J: '001001001101010', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  '+': '000010111010000', '.': '000000000000010', 1: '010110010010111', 2: '110001010100111',
};

// ---------------- Árboles ----------------
export function olive(b, x, z, s = 1, r = b.rand) {
  const lean = (r() - 0.5) * 0.5;
  b.cyl(0.018 * s, 0.034 * s, 0.13 * s, 5, x, 0, z, PAL.tronco2, { rz: lean, wob: 0.006, noao: true });
  b.cyl(0.012 * s, 0.02 * s, 0.1 * s, 5, x + 0.03 * s, 0.09 * s, z, PAL.tronco, { rz: -0.6, noao: true });
  const n = 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + r() * 1.5, d = 0.05 * s;
    b.ico(0.085 * s * (0.85 + r() * 0.3), x + Math.cos(a) * d, (0.19 + r() * 0.05) * s, z + Math.sin(a) * d, i % 2 ? PAL.olivo2 : PAL.olivo, { sy: 0.78, wob: 0.03 * s, jit: 0.06, noao: true });
  }
}
export function oak(b, x, z, s = 1, r = b.rand) {
  b.cyl(0.03 * s, 0.05 * s, 0.17 * s, 6, x, 0, z, PAL.tronco2, { wob: 0.008, noao: true });
  b.cyl(0.018 * s, 0.026 * s, 0.12 * s, 5, x - 0.04 * s, 0.13 * s, z, PAL.tronco2, { rz: 0.7, noao: true });
  const blobs = [[0, 0.3, 0, 0.17], [-0.12, 0.26, 0.04, 0.12], [0.12, 0.27, -0.03, 0.13], [0.02, 0.27, 0.12, 0.11], [-0.02, 0.28, -0.12, 0.12]];
  for (const [bx, by, bz, br] of blobs) b.ico(br * s * (0.9 + r() * 0.2), x + bx * s, by * s, z + bz * s, r() < 0.5 ? PAL.hoja2 : 0x55743F, { det: 1, sy: 0.72, wob: 0.035 * s, jit: 0.05, noao: true });
}
export function orange(b, x, z, s = 1, r = b.rand) {
  b.cyl(0.016 * s, 0.02 * s, 0.07 * s, 5, x, 0, z, PAL.cal, { noao: true });
  b.cyl(0.013 * s, 0.016 * s, 0.07 * s, 5, x, 0.07 * s, z, PAL.tronco, { noao: true });
  const cy = 0.2 * s, cr = 0.105 * s;
  b.ico(cr, x, cy, z, 0x4F7A3C, { det: 1, wob: 0.02 * s, jit: 0.05, noao: true });
  for (let i = 0; i < 9; i++) {
    const th = r() * PI * 2, ph = 0.25 + r() * 1.1;
    if (b.lite) { if (i < 4) b.ico(0.026 * s, x + Math.cos(th) * Math.sin(ph) * cr * 0.95, cy + Math.cos(ph) * cr * 0.95, z + Math.sin(th) * Math.sin(ph) * cr * 0.95, PAL.naranja, { noao: true, keep: true }); continue; }
    b.ico(0.017 * s, x + Math.cos(th) * Math.sin(ph) * cr * 0.95, cy + Math.cos(ph) * cr * 0.95, z + Math.sin(th) * Math.sin(ph) * cr * 0.95, PAL.naranja, { noao: true });
  }
}
export function pine(b, x, z, s = 1, r = b.rand) {
  b.cyl(0.014 * s, 0.024 * s, 0.32 * s, 5, x, 0, z, PAL.tronco, { rz: (r() - 0.5) * 0.2, noao: true });
  b.ico(0.13 * s, x, 0.36 * s, z, 0x4D6B3E, { det: 1, sy: 0.42, wob: 0.03 * s, jit: 0.05, noao: true });
  b.ico(0.09 * s, x + 0.06 * s, 0.33 * s, z - 0.03 * s, 0x587647, { det: 0, sy: 0.5, wob: 0.02 * s, noao: true });
}
export function cypress(b, x, z, s = 1) {
  b.cyl(0.012 * s, 0.014 * s, 0.04 * s, 5, x, 0, z, PAL.tronco, { noao: true });
  b.cone(0.05 * s, 0.34 * s, 6, x, 0.03 * s, z, 0x3F5A36, { wob: 0.01 * s, jit: 0.05, noao: true });
}
export function bush(b, x, z, s = 1, col = 0x5E7A45) { b.ico(0.05 * s, x, 0.03 * s, z, col, { sy: 0.7, wob: 0.015 * s, jit: 0.08, noao: true }); }

// ---------------- Piezas de casas ----------------
export const ZOC = [PAL.ocre, PAL.gris, PAL.albero, PAL.anil, PAL.ocre, PAL.albero];
export const DOOR = [PAL.verde, PAL.madera, PAL.granate, PAL.verde, PAL.madera2];
export const SHUT = [null, PAL.verde, null, 0x3E5F7C, null, PAL.verde];

// Casa básica: cuerpo encalado, zócalo, tejado, puerta y ventanas en la fachada (+Z)
export function house(b, o) {
  const { w, d, h } = o, x = o.x || 0, z = o.z || 0, fz = z + d / 2;
  b.box(w, h, d, x, 0, z, PAL.cal);
  if (o.zc) b.box(w + 0.008, 0.07, d + 0.008, x, 0, z, o.zc, { noao: true });
  if (o.corn) b.box(w + 0.03, 0.028, d + 0.03, x, h - 0.028, z, o.corn, { noao: true });
  if (o.pil) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.035, h - 0.07, 0.035, x + sx * (w / 2 - 0.012), 0.07, z + sz * (d / 2 - 0.012), o.pil, { noao: true });
  const rh = o.rh ?? 0.17;
  if (o.roof === 'hip') b.hip(w, d, rh, x, h, z);
  else if (o.roof === 'gableZ') b.gable(d, w, rh, x, h, z, { ry: PI / 2 });
  else if (o.roof !== 'none') b.gable(w, d, rh, x, h, z);
  if (o.door !== false) b.door(x + (o.dx || 0), fz, o.dw || 0.12, o.dh || 0.24, o.dc || PAL.verde, { frame: o.dframe, arch: o.darch });
  for (const wx of o.wins || []) b.win(x + wx, o.wy || 0.2, fz, o.ww || 0.1, o.wh || 0.12, { frame: o.trim, shut: o.shut, pot: o.pot && wx === o.wins[0] ? 1 : 0, voladiza: o.vol });
  if (o.side) for (const sx of [-1, 1]) b.win(x + sx * w / 2, o.wy || 0.2, z + (o.sideZ || 0), 0.09, 0.11, { ry: sx * PI / 2, frame: o.trim, shut: o.shut });
  return fz;
}

// ---------------- Catálogo de modelos ----------------
export const MODELS = {};

MODELS.casa = (b, c) => {
  const v = c.v % 3, zc = ZOC[c.v % ZOC.length], dc = DOOR[(c.v >> 2) % DOOR.length], shut = SHUT[(c.v >> 1) % SHUT.length];
  if (v === 0) {
    house(b, { w: 0.7, d: 0.5, h: 0.38, z: -0.1, zc, dc, shut, dx: -0.13, wins: [0.12], pot: 1, side: true });
    b.chimney(0.2, -0.2, 0.38, 0.22);
    b.pots(-0.13 + 0.12, 0.3, 0.155, 0.12);
    b.plate(0.24, 0.16, PAL.piedra, { z: 0.24, x: -0.13, y: 0.012, n: 3, m: 2, jit: 0.05 });
  } else if (v === 1) {
    house(b, { w: 0.56, d: 0.5, h: 0.42, x: -0.12, z: -0.08, zc, dc, shut, dx: 0.1, wins: [-0.12], pot: 1, rh: 0.16 });
    // anexo con tejado a una agua
    b.box(0.28, 0.27, 0.42, 0.29, 0, -0.12, PAL.cal);
    b.box(0.288, 0.07, 0.428, 0.29, 0, -0.12, zc, { noao: true });
    b.lean(0.28, 0.42, 0.33, 0.25, 0.29, -0.12);
    b.win(0.29, 0.15, 0.09, 0.08, 0.1, { shut });
    b.chimney(-0.28, -0.22, 0.42, 0.2);
    b.pots(0.29, 0.24, 0.1, 0.16);
    orange(b, 0.32, 0.3, 0.8);
  } else {
    // casa con patio delantero y tapia
    house(b, { w: 0.74, d: 0.42, h: 0.4, z: -0.24, zc, dc, shut, dx: 0, wins: [-0.22, 0.22], pot: 1, rh: 0.16 });
    b.chimney(-0.24, -0.32, 0.4, 0.2);
    for (const sx of [-1, 1]) { b.box(0.03, 0.15, 0.48, sx * 0.355, 0, 0.21, PAL.cal); b.box(0.04, 0.02, 0.49, sx * 0.355, 0.15, 0.21, PAL.cal2, { noao: true }); }
    for (const sx of [-1, 1]) { b.box(0.27, 0.15, 0.03, sx * 0.22, 0, 0.435, PAL.cal); b.box(0.28, 0.02, 0.04, sx * 0.22, 0.15, 0.435, PAL.cal2, { noao: true }); }
    b.plate(0.68, 0.44, PAL.albero2, { z: 0.21, y: 0.008, n: 1, jit: 0.03 });
    orange(b, -0.2, 0.2, 0.85);
    b.pots(0.22, 0.17, 0.455, 0.2);
    b.cyl(0.035, 0.03, 0.06, 6, 0.2, 0, 0.12, PAL.ladrillo); b.ico(0.045, 0.2, 0.09, 0.12, PAL.hoja, { noao: true }); b.ico(0.02, 0.22, 0.12, 0.13, PAL.geranio, { noao: true });
  }
};

MODELS.casa2 = (b, c) => {
  const v = c.v % 2, zc = ZOC[(c.v + 1) % ZOC.length], dc = DOOR[(c.v >> 1) % DOOR.length], trim = v ? PAL.albero : null;
  const w = 0.74, d = 0.56, h = 0.66, z = -0.06, fz = z + d / 2;
  house(b, { w, d, h, z, zc, dc, dx: 0, dh: 0.25, wins: [-0.23, 0.23], wy: 0.19, trim, roof: v ? 'hip' : 'gable', rh: 0.17, corn: PAL.cal2, vol: true, side: true });
  // planta alta
  b.box(w + 0.01, 0.02, d + 0.01, 0, 0.34, z, trim || PAL.cal2, { noao: true });
  b.win(0, 0.5, fz, 0.1, 0.18, { reja: false, frame: trim });
  b.balcony(0, 0.39, fz, 0.22);
  b.pots(0, 0.41, fz + 0.06, 0.18);
  for (const sx of [-1, 1]) b.win(sx * 0.23, 0.5, fz, 0.1, 0.13, { frame: trim, shut: v ? PAL.verde : null, reja: !v, pot: !v });
  b.chimney(-0.22, -0.18, h, 0.2);
};

MODELS.casona = (b, c) => {
  const v = c.v % 2;
  const w = 0.88, d = 0.66, h = 0.7, z = -0.08, fz = z + d / 2;
  house(b, { w, d, h, z, zc: PAL.gris, door: false, roof: 'hip', rh: 0.2, corn: PAL.albero, pil: PAL.albero, wins: [-0.3, -0.15, 0.15, 0.3], wy: 0.2, ww: 0.09, wh: 0.14, trim: PAL.albero, vol: true, side: true });
  // portada de piedra
  b.box(0.28, 0.46, 0.03, 0, 0, fz, PAL.piedra);
  b.box(0.3, 0.04, 0.05, 0, 0.46, fz, PAL.piedra2);
  for (const sx of [-1, 1]) b.box(0.035, 0.42, 0.045, sx * 0.105, 0.02, fz + 0.01, PAL.piedra2);
  b.door(0, fz + 0.03, 0.13, 0.26, PAL.madera, { arch: true });
  b.box(0.03, 0.06, 0.03, 0, 0.5, fz + 0.01, PAL.piedra2); // escudo
  b.balcony(0, 0.52, fz + 0.03, 0.26);
  b.win(0, 0.61, fz + 0.03, 0.1, 0.16, { reja: false, frame: PAL.piedra });
  for (const sx of [-1, 1]) for (const wx of [0.3, 0.17]) b.win(sx * wx, 0.53, fz, 0.08, 0.13, { reja: false, shut: v ? PAL.verde : null, frame: PAL.albero });
  b.balcony(-0.235, 0.44, fz, 0.32); b.balcony(0.235, 0.44, fz, 0.32);
  b.pots(-0.235, 0.46, fz + 0.06, 0.28); b.pots(0.235, 0.46, fz + 0.06, 0.28);
  b.chimney(0.3, -0.22, h, 0.22); b.chimney(-0.3, -0.22, h, 0.22, false);
  b.plate(0.5, 0.1, PAL.piedra, { z: fz + 0.07, y: 0.012, n: 5, m: 1, jit: 0.05 });
};

MODELS.cortijo = (b, c) => {
  b.plate(0.96, 0.96, PAL.albero2, { y: 0.01, n: 4, jit: 0.04 });
  // ala de atrás
  b.box(0.9, 0.36, 0.26, 0, 0, -0.32, PAL.cal); b.box(0.908, 0.065, 0.268, 0, 0, -0.32, PAL.albero, { noao: true });
  b.gable(0.9, 0.26, 0.12, 0, 0.36, -0.32);
  b.door(-0.16, -0.19, 0.11, 0.22, PAL.verde); b.win(0.16, 0.21, -0.19, 0.09, 0.11, { shut: PAL.verde });
  b.win(0.32, 0.21, -0.19, 0.09, 0.11, { shut: PAL.verde }); b.win(-0.32, 0.21, -0.19, 0.09, 0.11, { shut: PAL.verde });
  // alas laterales
  for (const sx of [-1, 1]) {
    b.box(0.22, 0.3, 0.5, sx * 0.34, 0, 0.07, PAL.cal); b.box(0.228, 0.065, 0.508, sx * 0.34, 0, 0.07, PAL.albero, { noao: true });
    b.gable(0.5, 0.22, 0.09, sx * 0.34, 0.3, 0.07, { ry: PI / 2 });
    b.win(sx * 0.23, 0.18, 0.07, 0.08, 0.1, { ry: -sx * PI / 2, shut: PAL.verde });
  }
  b.door(0.34, 0.32, 0.1, 0.2, PAL.madera); b.win(-0.34, 0.18, 0.32, 0.08, 0.1, { shut: PAL.verde });
  // tapia con portón
  for (const sx of [-1, 1]) b.box(0.13, 0.17, 0.03, sx * 0.165, 0, 0.42, PAL.cal);
  b.box(0.06, 0.25, 0.04, -0.1, 0, 0.42, PAL.cal); b.box(0.06, 0.25, 0.04, 0.1, 0, 0.42, PAL.cal);
  b.box(0.27, 0.04, 0.05, 0, 0.25, 0.42, PAL.cal); b.box(0.29, 0.02, 0.06, 0, 0.29, 0.42, PAL.teja2, { noao: true });
  // torre palomar
  b.box(0.18, 0.62, 0.18, 0.32, 0, -0.32, PAL.cal); b.hip(0.18, 0.18, 0.12, 0.32, 0.62, -0.32, { ov: 0.03 });
  for (let i = 0; i < 3; i++) b.cbox(0.025, 0.035, 0.01, 0.27 + i * 0.05, 0.54, -0.225, 0x3A3A3A, { noao: true });
  b.win(0.32, 0.4, -0.225, 0.06, 0.08, { reja: false });
  // pozo y árbol en el patio
  b.cyl(0.05, 0.055, 0.08, 8, -0.12, 0, 0.12, PAL.cal); b.cyl(0.04, 0.04, 0.005, 8, -0.12, 0.08, 0.12, 0x2E3A40, { noao: true });
  for (const sx of [-1, 1]) b.box(0.01, 0.14, 0.01, -0.12 + sx * 0.05, 0.08, 0.12, PAL.forja, { noao: true });
  b.cbox(0.11, 0.01, 0.01, -0.12, 0.22, 0.12, PAL.forja, { noao: true });
  olive(b, 0.12, 0.12, 0.9);
  b.chimney(-0.3, -0.36, 0.36, 0.14);
  b.prop('crop', 0, 0.3, 0);
};

MODELS.huerto = (b, c) => {
  b.plate(0.9, 0.9, PAL.huerta, { y: 0.015, n: 1 });
  const rows = 5;
  for (let i = 0; i < rows; i++) {
    const z = -0.32 + i * 0.16;
    if (b.lite) { b.box(0.72, 0.07, 0.07, -0.05, 0.015, z, [0x76994A, 0x5E853C, 0x5A8E46][i % 3], { noao: true }); continue; }
    b.box(0.72, 0.025, 0.07, -0.05, 0.015, z, 0x6E4F35, { noao: true });
    for (let k = 0; k < 7; k++) {
      const x = -0.37 + k * 0.105;
      if (i % 3 === 0) b.ico(0.032, x, 0.06, z, k % 2 ? 0x7FA04E : 0x6C9142, { det: 0, sy: 0.7, noao: true });
      else if (i % 3 === 1) { b.cyl(0.003, 0.003, 0.14, 3, x, 0.03, z, PAL.madera2, { noao: true }); b.ico(0.028, x, 0.1, z, 0x5E853C, { sy: 1.3, noao: true }); b.ico(0.012, x + 0.018, 0.09, z + 0.012, 0xC8402E, { noao: true }); }
      else b.cone(0.025, 0.06, 5, x, 0.035, z, 0x5A8E46, { noao: true });
    }
  }
  // pozo
  b.cyl(0.06, 0.065, 0.09, 8, 0.36, 0, -0.33, PAL.piedra); b.cyl(0.048, 0.048, 0.005, 8, 0.36, 0.09, -0.33, 0x2E3A40, { noao: true });
  b.box(0.012, 0.16, 0.012, 0.31, 0.09, -0.33, PAL.madera); b.box(0.012, 0.16, 0.012, 0.41, 0.09, -0.33, PAL.madera);
  b.cbox(0.13, 0.015, 0.015, 0.36, 0.25, -0.33, PAL.madera);
  // valla
  for (let i = 0; i <= 8; i++) { const t = -0.44 + i * 0.11; b.box(0.012, 0.09, 0.012, t, 0, 0.45, PAL.madera2, { noao: true }); b.box(0.012, 0.09, 0.012, 0.45, 0, t, PAL.madera2, { noao: true }); b.box(0.012, 0.09, 0.012, -0.45, 0, t, PAL.madera2, { noao: true }); }
  b.box(0.9, 0.01, 0.01, 0, 0.07, 0.45, PAL.madera2, { noao: true }); b.box(0.01, 0.01, 0.9, 0.45, 0.07, 0, PAL.madera2, { noao: true }); b.box(0.01, 0.01, 0.9, -0.45, 0.07, 0, PAL.madera2, { noao: true });
  b.prop('crop', 0, 0.15, 0);
};

MODELS.olivar = (b, c) => {
  b.plate(0.94, 0.94, PAL.tierra, { y: 0.012, n: 3, jit: 0.04 });
  const r = rng(c.v + 7);
  for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24], [0, 0]]) {
    const jx = (r() - 0.5) * 0.05, jz = (r() - 0.5) * 0.05;
    b.cyl(0.08, 0.085, 0.006, 8, x + jx, 0.012, z + jz, PAL.tierra2, { noao: true });
    olive(b, x + jx, z + jz, x === 0 ? 1.15 : 1.05, r);
  }
  b.prop('crop', 0, 0.3, 0);
};

MODELS.vinedo = (b, c) => {
  b.plate(0.92, 0.92, PAL.tierra, { y: 0.012, n: 3, jit: 0.04 });
  for (let i = 0; i < 4; i++) {
    const z = -0.33 + i * 0.22;
    if (b.lite) { b.box(0.8, 0.07, 0.07, 0, 0.06, z, 0x66883F, { noao: true }); continue; }
    for (const x of [-0.4, 0, 0.4]) b.box(0.012, 0.15, 0.012, x, 0, z, PAL.madera, { noao: true });
    b.cbox(0.8, 0.004, 0.004, 0, 0.13, z, 0x555555, { noao: true });
    for (let k = 0; k < 8; k++) {
      const x = -0.35 + k * 0.1;
      b.cyl(0.006, 0.01, 0.07, 4, x, 0, z, PAL.tronco, { noao: true });
      b.ico(0.045, x, 0.11, z, k % 2 ? 0x6E8F45 : 0x5F8040, { sy: 0.8, sx: 1.3, wob: 0.01, noao: true });
      b.ico(0.014, x + 0.02, 0.075, z + 0.03, PAL.uva, { noao: true });
    }
  }
  b.prop('crop', 0, 0.2, 0);
};

MODELS.horno = (b, c) => {
  b.plate(0.9, 0.8, PAL.piedra, { y: 0.01, n: 4, m: 3, jit: 0.05, z: 0.02 });
  house(b, { w: 0.5, d: 0.44, h: 0.36, x: -0.16, z: -0.1, zc: PAL.ocre, dc: PAL.madera, dx: 0.06, wins: [-0.13], pot: 1, rh: 0.15 });
  // horno de bóveda
  b.box(0.3, 0.12, 0.3, 0.26, 0, -0.08, PAL.cal);
  b.sph(0.14, 10, 6, 0.26, 0.12, -0.08, PAL.cal, { half: true });
  b.door(0.26, 0.07, 0.08, 0.07, 0x2A2522, { arch: true });
  b.chimney(0.3, -0.2, 0.16, 0.26);
  // leña
  for (let i = 0; i < 6; i++) b.cyl(0.018, 0.018, 0.16, 6, 0.25 + (i % 3) * 0.038 - 0.04, 0.018 + Math.floor(i / 3) * 0.033, 0.25, PAL.madera2, { rx: PI / 2, center: true, noao: true });
  b.chimney(-0.3, -0.2, 0.36, 0.16, false);
  b.prop('crop', 0, 0.3, 0);
};

MODELS.almazara = (b, c) => {
  b.plate(0.96, 0.96, PAL.albero2, { y: 0.01, n: 3, jit: 0.04 });
  house(b, { w: 0.6, d: 0.42, h: 0.4, x: -0.16, z: -0.24, zc: PAL.ocre, dc: PAL.verde, dw: 0.16, dh: 0.27, dx: 0.06, wins: [-0.17], rh: 0.15, side: true });
  // chimenea de ladrillo
  b.box(0.12, 0.08, 0.12, 0.3, 0, -0.3, PAL.piedra2);
  b.cyl(0.035, 0.05, 0.8, 8, 0.3, 0.08, -0.3, PAL.ladrillo, { noao: true });
  b.cyl(0.05, 0.04, 0.04, 8, 0.3, 0.88, -0.3, 0x8E4C30, { noao: true });
  // molino de rulos
  b.cyl(0.2, 0.21, 0.08, 12, 0.12, 0, 0.2, PAL.piedra);
  b.cyl(0.17, 0.17, 0.005, 12, 0.12, 0.08, 0.2, 0x7B6A4A, { noao: true });
  b.cyl(0.015, 0.015, 0.22, 6, 0.12, 0.08, 0.2, PAL.madera, { noao: true });
  for (const s of [-1, 1]) b.cyl(0.035, 0.065, 0.1, 10, 0.12 + s * 0.075, 0.145, 0.2, PAL.piedra3, { rz: s * PI / 2, center: true, noao: true });
  b.cbox(0.3, 0.015, 0.015, 0.12, 0.19, 0.2, PAL.madera, { noao: true });
  // tinajas
  for (const [x, z] of [[-0.36, 0.1], [-0.36, 0.25], [-0.24, 0.35]]) { b.ico(0.055, x, 0.06, z, PAL.ladrillo, { sy: 1.15, noao: true }); b.cyl(0.025, 0.03, 0.03, 6, x, 0.11, z, PAL.ladrillo, { noao: true }); }
  b.prop('crop', 0, 0.3, 0);
};

MODELS.bodega = (b, c) => {
  b.plate(0.96, 0.9, PAL.piedra, { y: 0.01, n: 4, m: 3, jit: 0.05, z: 0.02 });
  const w = 0.84, d = 0.48, h = 0.42, z = -0.2, fz = z + d / 2;
  house(b, { w, d, h, z, zc: PAL.albero, door: false, wins: [-0.3, 0.3], wy: 0.27, ww: 0.08, wh: 0.1, rh: 0.16, side: true });
  b.door(0, fz, 0.22, 0.24, PAL.madera, { arch: true, frame: PAL.albero });
  b.box(0.06, 0.06, 0.02, 0.3, 0.12, fz, PAL.albero); b.box(0.06, 0.06, 0.02, -0.3, 0.12, fz, PAL.albero);
  // barricas
  const barrel = (x, y, zz) => { b.cyl(0.055, 0.055, 0.15, 10, x, y + 0.055, zz, 0x7A4E2C, { rz: PI / 2, center: true, noao: true }); for (const s of [-1, 1]) b.cyl(0.057, 0.057, 0.012, 10, x + s * 0.05, y + 0.055, zz, 0x3A3A3A, { rz: PI / 2, center: true, noao: true }); };
  barrel(-0.25, 0.01, 0.22); barrel(-0.08, 0.01, 0.22); barrel(-0.165, 0.105, 0.22);
  barrel(0.2, 0.01, 0.3);
  b.cyl(0.055, 0.06, 0.14, 10, 0.34, 0.01, 0.12, 0x7A4E2C, { noao: true });
  b.prop('crop', 0, 0.3, 0);
};

MODELS.fuente = (b, c) => {
  b.plate(0.96, 0.96, PAL.piedra, { y: 0.015, n: 6, jit: 0.05, col2: PAL.piedra2 });
  b.cyl(0.32, 0.33, 0.1, 8, 0, 0.015, 0, PAL.piedra2);
  b.cyl(0.34, 0.34, 0.025, 8, 0, 0.1, 0, PAL.piedra, { noao: true });
  b.cyl(0.29, 0.29, 0.01, 8, 0, 0.09, 0, PAL.agua, { noao: true });
  b.cyl(0.045, 0.06, 0.26, 8, 0, 0.09, 0, PAL.piedra);
  b.cyl(0.12, 0.05, 0.045, 8, 0, 0.3, 0, PAL.piedra);
  b.cyl(0.105, 0.105, 0.005, 8, 0, 0.343, 0, PAL.agua2, { noao: true });
  b.cyl(0.025, 0.03, 0.06, 6, 0, 0.345, 0, PAL.piedra);
  b.ico(0.03, 0, 0.42, 0, PAL.piedra, { noao: true });
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; b.bench(Math.cos(a) * 0.43, Math.sin(a) * 0.43, -a + PI / 2); }
  b.prop('water', 0, 0.1, 0, { r: 0.28 });
};

MODELS.plaza = (b, c) => {
  if (F && F.plaza) return F.plaza(b);
  b.plate(1, 1, PAL.piedra, { y: 0.02, n: 8, jit: 0.04, col2: 0xC9B893 });
  b.box(0.96, 0.006, 0.96, 0, 0.02, 0, 0xC7B48D, { noao: true });
  b.plate(0.86, 0.86, 0xD9CBAA, { y: 0.03, n: 6, jit: 0.04 });
  // arriate central con árbol
  b.cyl(0.17, 0.18, 0.07, 10, 0, 0.03, 0, PAL.cal); b.cyl(0.15, 0.15, 0.005, 10, 0, 0.1, 0, PAL.huerta, { noao: true });
  b.push(0, 0.1, 0); oak(b, 0, 0, 1.25); b.pop();
  for (const [x, z] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) { b.box(0.1, 0.012, 0.1, x, 0.03, z, PAL.huerta, { noao: true }); b.push(x, 0.03, z); orange(b, 0, 0, 0.8); b.pop(); }
  for (const [x, z, ry] of [[0, 0.3, 0], [0, -0.3, PI], [0.3, 0, PI / 2], [-0.3, 0, -PI / 2]]) { b.push(0, 0.03, 0); b.bench(x, z, ry); b.pop(); }
  for (const [x, z] of [[-0.2, 0.42], [0.2, -0.42], [0.42, 0.2], [-0.42, -0.2]]) { b.push(0, 0.03, 0); b.lamp(x, z, 0.32); b.pop(); }
};

MODELS.kiosco = (b, c) => {
  b.plate(0.96, 0.96, PAL.piedra, { y: 0.015, n: 6, jit: 0.04 });
  b.cyl(0.36, 0.37, 0.09, 8, 0, 0.015, 0, PAL.cal);
  b.cyl(0.37, 0.37, 0.015, 8, 0, 0.1, 0, PAL.piedra2, { noao: true });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + PI / 8;
    b.cyl(0.01, 0.012, 0.3, 5, Math.cos(a) * 0.32, 0.115, Math.sin(a) * 0.32, 0x2F5444, { noao: true });
  }
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * PI * 2 + PI / 8, a1 = ((i + 1) / 8) * PI * 2 + PI / 8, mx = (Math.cos(a0) + Math.cos(a1)) / 2 * 0.32, mz = (Math.sin(a0) + Math.sin(a1)) / 2 * 0.32;
    if (i !== 1) b.cbox(0.245, 0.01, 0.01, mx, 0.2, mz, 0x2F5444, { ry: -((a0 + a1) / 2) + PI / 2, noao: true });
  }
  b.cyl(0.36, 0.33, 0.03, 8, 0, 0.415, 0, 0x2F5444, { noao: true });
  b.cone(0.42, 0.2, 8, 0, 0.445, 0, 0x3D6B57, { ry: PI / 8, noao: true });
  b.cyl(0.008, 0.008, 0.06, 4, 0, 0.64, 0, PAL.oro, { noao: true });
  b.ico(0.02, 0, 0.71, 0, PAL.oro, { noao: true });
  b.box(0.14, 0.05, 0.1, 0, 0.015, 0.39, PAL.piedra2);
  b.lamp(-0.42, 0.42, 0.3); b.lamp(0.42, -0.42, 0.3);
};

MODELS.ermita = (b, { v = 0 } = {}) => {
  const zc = [PAL.cal2, PAL.anil, PAL.albero][v % 3], filo = [PAL.piedra, PAL.anil, PAL.albero][v % 3];
  b.plate(0.9, 0.96, PAL.albero2, { y: 0.01, n: 1 });
  const w = 0.4, d = 0.62, h = 0.36, z = -0.06, fz = z + d / 2;
  b.box(w, h, d, 0, 0, z, PAL.cal);
  b.box(w + 0.008, 0.06, d + 0.008, 0, 0, z, zc, { noao: true });
  b.gable(d, w, 0.17, 0, h, z, { ry: PI / 2 });
  for (const sx of [-1, 1]) for (const zz of [-0.24, 0.04]) b.box(0.05, 0.24, 0.07, sx * (w / 2 + 0.02), 0, z + zz, PAL.cal);
  // espadaña
  if (v % 3) { b.box(0.215, 0.018, 0.06, 0, h + 0.285, fz - 0.02, filo, { noao: true, keep: true }); for (const sx of [-1, 1]) b.box(0.035, h, 0.012, sx * (w / 2 - 0.016), 0, fz, filo, { noao: true }); }
  b.box(0.2, 0.2, 0.045, 0, h + 0.1, fz - 0.02, PAL.cal);
  b.push(0, h + 0.3, fz - 0.02); b.tri([-0.1, 0, 0.0225], [0.1, 0, 0.0225], [0, 0.07, 0.0225], PAL.cal, [0, 0, 0]); b.tri([-0.1, 0, -0.0225], [0.1, 0, -0.0225], [0, 0.07, -0.0225], PAL.cal, [0, 0, 0]); b.pop();
  b.cbox(0.075, 0.1, 0.05, 0, h + 0.2, fz - 0.02, 0x3B3A38, { noao: true });
  b.cone(0.028, 0.045, 8, 0, h + 0.17, fz - 0.02, PAL.bronce, { noao: true });
  b.cbox(0.012, 0.06, 0.012, 0, h + 0.39, fz - 0.02, PAL.forja, { noao: true }); b.cbox(0.04, 0.012, 0.012, 0, h + 0.4, fz - 0.02, PAL.forja, { noao: true });
  b.door(0, fz, 0.12, 0.2, PAL.madera, { arch: true, frame: filo });
  b.win(0, 0.33, fz, 0.05, 0.05, { reja: false });
  for (const sx of [-1, 1]) b.win(sx * w / 2, 0.24, z - 0.1, 0.05, 0.1, { ry: sx * PI / 2, reja: false });
  cypress(b, -0.34, 0.34, 1.1); cypress(b, 0.34, 0.34, 1.0); cypress(b, 0.36, -0.3, 0.9);
  b.bench(-0.3, 0.12, PI / 2);
};

MODELS.iglesia = (b, { v = 0 } = {}) => {
  // cómo cambia de una a otra: a qué lado va la torre, sus colores y el chapitel
  const [s, T1, T2, C, K1, K2, alto] = [[1, PAL.piedra, PAL.piedra2, PAL.piedra2, 0x5E8E9A, 0x4E7D8A, 0.2], [-1, PAL.cal, PAL.albero, PAL.albero, PAL.teja, PAL.teja2, 0.15], [1, PAL.cal, 0x9A4632, 0x9A4632, 0x5F6B74, 0x515C64, 0.34]][v % 3];
  b.plate(1, 1, PAL.piedra, { y: 0.02, n: 6, jit: 0.04 });
  const w = 0.46, d = 0.78, h = 0.5, x = -0.1 * s, z = -0.06, fz = z + d / 2;
  b.box(w, h, d, x, 0, z, PAL.cal);
  b.box(w + 0.008, 0.07, d + 0.008, x, 0, z, C, { noao: true });
  b.gable(d, w, 0.2, x, h, z, { ry: PI / 2 });
  // contrafuertes
  for (const zz of [-0.3, -0.05, 0.2]) b.box(0.06, 0.34, 0.07, x - s * (w / 2 + 0.025), 0, z + zz, PAL.cal);
  // ábside
  b.cyl(0.18, 0.18, 0.4, 8, x, 0, z - d / 2, PAL.cal, { t0: PI / 2, tl: PI });
  b.cone(0.215, 0.13, 8, x, 0.4, z - d / 2, PAL.teja, { noao: true });
  // fachada: portada y óculo
  b.box(0.2, 0.36, 0.035, x, 0, fz, PAL.piedra);
  b.door(x, fz + 0.035, 0.11, 0.2, PAL.madera, { arch: true });
  b.box(0.22, 0.03, 0.05, x, 0.36, fz, PAL.piedra2);
  b.cyl(0.05, 0.05, 0.012, 10, x, 0.47, fz + 0.006, 0, { rx: PI / 2, center: true, glow: true });
  b.cyl(0.062, 0.062, 0.01, 10, x, 0.47, fz + 0.002, PAL.piedra, { rx: PI / 2, center: true, noao: true });
  for (const zz of [-0.2, 0.05]) b.win(x - (s * w) / 2, 0.36, z + zz, 0.05, 0.13, { ry: (-s * PI) / 2, reja: false });
  // torre
  const tx = 0.26 * s, tz = 0.18, tw = 0.24;
  b.box(tw, 0.86, tw, tx, 0, tz, T1); if (v % 3) { b.box(tw + 0.008, 0.07, tw + 0.008, tx, 0, tz, C, { noao: true }); for (const a of [-1, 1]) for (const e of [-1, 1]) b.box(0.03, 1.12, 0.03, tx + a * (tw / 2 - 0.012), 0, tz + e * (tw / 2 - 0.012), T2, { noao: true }); }
  for (const y of [0.3, 0.6]) b.box(tw + 0.02, 0.025, tw + 0.02, tx, y, tz, T2, { noao: true });
  b.box(tw - 0.02, 0.26, tw - 0.02, tx, 0.86, tz, PAL.cal);
  for (let i = 0; i < 4; i++) {
    b.push(tx, 0, tz, i * PI / 2);
    b.box(0.09, 0.15, 0.02, 0, 0.92, (tw - 0.02) / 2 - 0.009, 0x2E2C2A, { noao: true });
    b.cyl(0.045, 0.045, 0.02, 8, 0, 1.07, (tw - 0.02) / 2 - 0.009, 0x2E2C2A, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true });
    b.cone(0.03, 0.05, 8, 0, 0.96, (tw - 0.02) / 2 - 0.03, PAL.bronce, { noao: true });
    b.win(0, 0.45, tw / 2, 0.04, 0.09, { reja: false });
    b.pop();
  }
  b.box(tw + 0.03, 0.03, tw + 0.03, tx, 1.12, tz, T2, { noao: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.ico(0.022, tx + sx * 0.12, 1.17, tz + sz * 0.12, PAL.cal, { noao: true });
  b.hip(tw - 0.04, tw - 0.04, alto, tx, 1.15, tz, { ov: 0.01, col: K1, col2: K2, edge: T2 });
  b.cbox(0.01, 0.1, 0.01, tx, 1.2 + alto, tz, PAL.forja, { noao: true }); b.cbox(0.05, 0.01, 0.01, tx, 1.21 + alto, tz, PAL.forja, { noao: true });
  // nido de cigüeña en el tejado
  b.cyl(0.07, 0.05, 0.035, 8, x, h + 0.2, z - 0.22, 0x8A7254, { wob: 0.01, noao: true });
  b.prop('stork', x, h + 0.235, z - 0.22);
  b.prop('bell', tx, 1.0, tz);
  cypress(b, 0.38 * s, -0.38, 1.0); cypress(b, 0.24 * s, -0.4, 0.85);
  b.bench(0.28 * s, -0.1, (-s * PI) / 2);
};

MODELS.escuela = (b, c) => {
  b.plate(0.96, 0.96, PAL.albero2, { y: 0.01, n: 1 });
  const w = 0.84, d = 0.4, h = 0.42, z = -0.26, fz = z + d / 2;
  house(b, { w, d, h, z, zc: PAL.verde, door: false, roof: 'hip', rh: 0.14, wins: [-0.32, -0.19, 0.19, 0.32], wy: 0.24, ww: 0.08, wh: 0.16, reja: false, trim: PAL.cal2 });
  // pórtico con frontón y reloj
  b.box(0.24, 0.52, 0.08, 0, 0, fz + 0.03, PAL.cal);
  b.push(0, 0.52, fz + 0.03); b.tri([-0.13, 0, 0.041], [0.13, 0, 0.041], [0, 0.1, 0.041], PAL.cal, [0, 0, 0]); b.tri([-0.13, 0, -0.041], [0.13, 0, -0.041], [0, 0.1, -0.041], PAL.cal, [0, 0, 0]); b.pop();
  b.gable(0.1, 0.26, 0.1, 0, 0.52, fz + 0.03, { ry: PI / 2, ov: 0.02 });
  b.cyl(0.045, 0.045, 0.012, 14, 0, 0.42, fz + 0.075, PAL.blanco, { rx: PI / 2, center: true, noao: true });
  b.cyl(0.05, 0.05, 0.008, 14, 0, 0.42, fz + 0.072, PAL.forja, { rx: PI / 2, center: true, noao: true });
  b.cbox(0.006, 0.03, 0.004, 0, 0.432, fz + 0.083, PAL.forja, { noao: true }); b.cbox(0.022, 0.006, 0.004, 0.01, 0.42, fz + 0.083, PAL.forja, { noao: true });
  b.door(0, fz + 0.07, 0.12, 0.24, PAL.verde, { arch: true });
  // espadaña con campana
  b.box(0.09, 0.1, 0.03, 0, h + 0.12, z, PAL.cal); b.cbox(0.045, 0.05, 0.035, 0, h + 0.17, z, 0x3A3836, { noao: true }); b.cone(0.016, 0.03, 6, 0, h + 0.15, z, PAL.bronce, { noao: true });
  // patio
  for (let i = 0; i <= 10; i++) { const t = -0.46 + i * 0.092; b.box(0.008, 0.08, 0.008, t, 0, 0.46, PAL.forja, { noao: true }); }
  b.box(0.92, 0.008, 0.008, 0, 0.075, 0.46, PAL.forja, { noao: true });
  oak(b, 0.32, 0.22, 0.85); b.bench(-0.3, 0.32, 0);
  b.box(0.02, 0.18, 0.02, -0.38, 0, 0.12, PAL.forja); b.box(0.12, 0.08, 0.01, -0.38, 0.14, 0.12, PAL.blanco, { noao: true }); // canasta
};

MODELS.mercado = (b, c) => {
  b.plate(1, 1, PAL.piedra, { y: 0.02, n: 6, jit: 0.04, col2: PAL.piedra2 });
  const w = 0.88, d = 0.36, h = 0.4, z = -0.3, fz = z + d / 2;
  house(b, { w, d, h, z, zc: PAL.albero, door: false, roof: 'gable', rh: 0.13, corn: PAL.albero, pil: PAL.albero, wins: [], side: true });
  for (let i = 0; i < 3; i++) { const x = -0.28 + i * 0.28; b.door(x, fz, 0.14, 0.22, i === 1 ? PAL.verde : 0x3A3A3A, { arch: true, frame: PAL.albero }); }
  // puestos con toldo de rayas
  const stall = (x, z, fruit) => {
    b.box(0.24, 0.08, 0.14, x, 0.02, z, PAL.madera2);
    for (let i = 0; i < 6; i++) b.ico(0.02, x - 0.09 + i * 0.036, 0.115, z + ((i % 2) - 0.5) * 0.04, fruit[i % fruit.length], { noao: true });
    for (const sx of [-1, 1]) b.box(0.01, 0.24, 0.01, x + sx * 0.12, 0.02, z - 0.07, PAL.forja, { noao: true });
    for (const sx of [-1, 1]) b.box(0.01, 0.2, 0.01, x + sx * 0.12, 0.02, z + 0.08, PAL.forja, { noao: true });
    b.slab([[x - 0.14, 0.27, z - 0.08], [x + 0.14, 0.27, z - 0.08], [x + 0.14, 0.22, z + 0.12], [x - 0.14, 0.22, z + 0.12]], 0.01, PAL.toldoV, { stripes: 7, col2: PAL.toldoB, noao: true });
  };
  stall(-0.28, 0.12, [PAL.naranja, 0xE0B03C]); stall(0.04, 0.2, [0xC8402E, 0x7FA04E]); stall(0.32, 0.06, [0x7FA04E, 0xE0B03C, PAL.naranja]);
  for (let i = 0; i < 3; i++) b.box(0.07, 0.05, 0.05, -0.38 + i * 0.08, 0.02, 0.38, PAL.madera2);
  b.lamp(0.4, 0.4, 0.3);
  b.prop('crop', 0, 0.35, 0);
};

MODELS.ayuntamiento = (b, c) => {
  b.plate(1, 1, PAL.piedra, { y: 0.02, n: 6, jit: 0.04 });
  const w = 0.88, d = 0.58, h = 0.76, z = -0.12, fz = z + d / 2;
  b.box(w, h, d, 0, 0, z, PAL.cal);
  b.box(w + 0.03, 0.035, d + 0.03, 0, h - 0.035, z, PAL.albero, { noao: true });
  b.box(w + 0.02, 0.025, d + 0.02, 0, 0.38, z, PAL.albero, { noao: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.04, h - 0.035, 0.04, sx * (w / 2 - 0.012), 0, z + sz * (d / 2 - 0.012), PAL.albero, { noao: true });
  b.hip(w, d, 0.18, 0, h, z);
  // soportales
  b.box(w, 0.04, 0.16, 0, 0.32, fz + 0.08, PAL.cal);
  for (let i = 0; i < 5; i++) { const x = -0.4 + i * 0.2; b.box(0.04, 0.32, 0.04, x, 0, fz + 0.14, PAL.piedra); b.box(0.055, 0.02, 0.055, x, 0, fz + 0.14, PAL.piedra2, { noao: true }); }
  for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.2; b.cyl(0.08, 0.08, 0.02, 10, x, 0.32, fz + 0.16, PAL.cal, { rx: PI / 2, center: true, t0: PI / 2, tl: PI, noao: true }); }
  b.box(w, 0.012, 0.18, 0, 0.02, fz + 0.08, PAL.piedra2, { noao: true });
  b.door(0, fz, 0.14, 0.25, PAL.madera, { frame: PAL.piedra });
  for (const x of [-0.3, 0.3]) b.win(x, 0.18, fz, 0.1, 0.14, {});
  // planta noble
  b.balcony(0, 0.42, fz + 0.16, 0.5);
  for (const x of [-0.16, 0, 0.16]) b.win(x, 0.53, fz, 0.08, 0.17, { reja: false, frame: PAL.albero });
  for (const x of [-0.36, 0.36]) b.win(x, 0.55, fz, 0.07, 0.12, { reja: false, shut: PAL.verde, frame: PAL.albero });
  b.pots(0, 0.44, fz + 0.22, 0.44);
  // espadaña del reloj
  b.box(0.26, 0.22, 0.06, 0, h + 0.02, fz - 0.05, PAL.cal);
  b.box(0.28, 0.025, 0.07, 0, h + 0.24, fz - 0.05, PAL.albero, { noao: true });
  b.cyl(0.055, 0.055, 0.012, 16, 0, h + 0.12, fz - 0.015, PAL.blanco, { rx: PI / 2, center: true, noao: true });
  b.cyl(0.063, 0.063, 0.008, 16, 0, h + 0.12, fz - 0.02, PAL.albero, { rx: PI / 2, center: true, noao: true });
  b.cbox(0.006, 0.04, 0.004, 0, h + 0.135, fz - 0.006, PAL.forja, { noao: true }); b.cbox(0.03, 0.006, 0.004, 0.012, h + 0.12, fz - 0.006, PAL.forja, { noao: true });
  b.box(0.1, 0.12, 0.06, 0, h + 0.265, fz - 0.05, PAL.cal); b.cbox(0.05, 0.07, 0.065, 0, h + 0.33, fz - 0.05, 0x3A3836, { noao: true });
  b.cone(0.018, 0.035, 6, 0, h + 0.3, fz - 0.05, PAL.bronce, { noao: true });
  b.push(0, h + 0.385, fz - 0.05); b.tri([-0.05, 0, 0.03], [0.05, 0, 0.03], [0, 0.05, 0.03], PAL.cal, [0, 0, 0]); b.tri([-0.05, 0, -0.03], [0.05, 0, -0.03], [0, 0.05, -0.03], PAL.cal, [0, 0, 0]); b.pop();
  b.lamp(-0.44, 0.44, 0.3); b.lamp(0.44, 0.44, 0.3);
};

MODELS.caseta = (b, c) => {
  b.plate(0.96, 0.96, PAL.albero2, { y: 0.012, n: 4, jit: 0.04 });
  const w = 0.8, d = 0.66, h = 0.3, z = -0.05;
  const stripe = [PAL.toldoV, PAL.toldoB];
  // paredes de lona a rayas (laterales y fondo)
  const n = 10;
  for (let i = 0; i < n; i++) b.box(w / n, h, 0.012, -w / 2 + (w / n) * (i + 0.5), 0, z - d / 2, stripe[i % 2], { noao: true });
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) b.box(0.012, h, d / 8, sx * w / 2, 0, z - d / 2 + (d / 8) * (i + 0.5), stripe[i % 2], { noao: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.015, h + 0.02, 0.015, sx * w / 2, 0, z + sz * d / 2, PAL.cal, { noao: true });
  // tejado a rayas
  for (const sz of [-1, 1]) b.slab([[-w / 2 - 0.02, h + 0.16, z], [w / 2 + 0.02, h + 0.16, z], [w / 2 + 0.02, h, z + sz * (d / 2 + 0.03)], [-w / 2 - 0.02, h, z + sz * (d / 2 + 0.03)]], 0.012, PAL.toldoV, { stripes: 10, col2: PAL.toldoB, noao: true });
  for (const sx of [-1, 1]) b.tri([sx * w / 2, h, z + d / 2], [sx * w / 2, h, z - d / 2], [sx * w / 2, h + 0.16, z], PAL.toldoB, [0, h, z], { noao: true });
  // faldón con picos
  for (let i = 0; i < 10; i++) { const x0 = -w / 2 + (w / 10) * i; b.tri([x0, h, z + d / 2 + 0.031], [x0 + w / 10, h, z + d / 2 + 0.031], [x0 + w / 20, h - 0.045, z + d / 2 + 0.031], i % 2 ? PAL.toldoV : PAL.toldoB, [x0 + w / 20, h, z], { noao: true }); }
  // farolillos
  const cols = [0xC8323A, 0xF2E9D8, 0x0D6E48, 0xE0B03C];
  for (let i = 0; i < 9; i++) b.ico(0.022, -0.36 + i * 0.09, h - 0.06 - Math.sin((i / 8) * PI) * 0.02, z + d / 2 + 0.06, cols[i % 4], { sy: 1.2, noao: true });
  b.cbox(0.82, 0.004, 0.004, 0, h - 0.04, z + d / 2 + 0.06, 0x444444, { noao: true });
  for (let i = 0; i < 5; i++) b.ico(0.02, -0.3 + i * 0.15, h + 0.02, z - 0.1, cols[(i + 1) % 4], { sy: 1.2, noao: true });
  // mesas y sillas
  for (const [x, zz] of [[-0.2, -0.1], [0.18, -0.15], [0, 0.12]]) {
    b.cyl(0.06, 0.06, 0.01, 8, x, 0.1, zz, PAL.cal, { noao: true }); b.cyl(0.008, 0.008, 0.1, 4, x, 0, zz, PAL.forja, { noao: true });
    for (const s of [-1, 1]) { b.box(0.04, 0.012, 0.04, x + s * 0.09, 0.06, zz, 0x2F5E46, { noao: true }); b.box(0.04, 0.05, 0.008, x + s * 0.11, 0.06, zz, 0x2F5E46, { noao: true, ry: PI / 2 }); }
  }
  b.box(0.3, 0.12, 0.08, 0, 0, z - d / 2 + 0.06, PAL.madera2);
  b.prop('lamp', 0, h - 0.06, z + d / 2 + 0.06, { warm: 1 });
};

MODELS.torre = (b, c) => {
  b.plate(0.8, 0.8, PAL.hierba2, { y: 0.01, n: 1 });
  for (let i = 0; i < 9; i++) { const a = i * 0.7; b.ico(0.04, Math.cos(a) * (0.3 + (i % 3) * 0.04), 0.03, Math.sin(a) * (0.3 + (i % 3) * 0.04), PAL.piedra3, { sy: 0.6, jit: 0.1 }); }
  b.cyl(0.17, 0.22, 1.0, 4, 0, 0, 0, PAL.piedra, { ry: PI / 4, wob: 0.0 });
  b.cyl(0.19, 0.19, 0.05, 4, 0, 1.0, 0, PAL.piedra2, { ry: PI / 4, noao: true });
  for (let i = 0; i < 4; i++) {
    b.push(0, 0, 0, i * PI / 2);
    for (const sx of [-1, 0, 1]) b.box(0.05, 0.07, 0.04, sx * 0.1, 1.05, 0.115, PAL.piedra2, { noao: true });
    b.win(0, 0.7, 0.135, 0.04, 0.08, { reja: false });
    b.box(0.03, 0.06, 0.02, 0, 0.3, 0.158, 0x3A3632, { noao: true });
    b.pop();
  }
  b.box(0.2, 0.012, 0.2, 0, 1.0, 0, PAL.piedra3, { noao: true });
  // nidos
  b.cyl(0.08, 0.06, 0.045, 8, 0, 1.05, 0, 0x8A7254, { wob: 0.012, noao: true });
  b.prop('stork', 0, 1.095, 0);
  b.door(0, 0.2, 0.08, 0.16, PAL.madera, { arch: true });
  oak(b, 0.3, 0.32, 0.7);
};

MODELS.naranjo = (b, c) => {
  const r = rng(c.v + 3);
  for (const [x, z] of [[-0.2, -0.18], [0.2, 0.2]]) {
    b.box(0.16, 0.025, 0.16, x, 0, z, PAL.piedra, { noao: true });
    b.box(0.12, 0.027, 0.12, x, 0, z, PAL.huerta, { noao: true });
    orange(b, x, z, 1.25, r);
  }
  b.bench(0.2, -0.22, 0);
};

MODELS.encina = (b, c) => {
  const r = rng(c.v + 5);
  oak(b, 0, 0, 1.55, r);
  for (let i = 0; i < 6; i++) { const a = r() * PI * 2, d = 0.3 + r() * 0.12; bush(b, Math.cos(a) * d, Math.sin(a) * d, 0.6 + r() * 0.5, i % 2 ? 0x8E9F5E : 0x7C9050); }
};

MODELS.flores = (b, c) => {
  b.plate(0.9, 0.9, PAL.albero2, { y: 0.008, n: 1 });
  const bed = (x, z, w, d) => {
    b.box(w, 0.08, d, x, 0, z, PAL.cal);
    if (b.lite) { b.box(w - 0.03, 0.04, d - 0.03, x, 0.08, z, 0x7F6B4C, { noao: true }); b.box(w * 0.6, 0.02, d * 0.6, x, 0.12, z, PAL.geranio, { noao: true }); return; }
    b.box(w - 0.03, 0.005, d - 0.03, x, 0.08, z, PAL.huerta, { noao: true });
    const nx = Math.max(1, Math.round(w / 0.07)), nz = Math.max(1, Math.round(d / 0.07));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const px = x - w / 2 + (w * (i + 0.5)) / nx, pz = z - d / 2 + (d * (k + 0.5)) / nz;
      b.ico(0.03, px, 0.1, pz, PAL.hoja, { sy: 0.8, noao: true });
      b.ico(0.014, px + 0.01, 0.125, pz, [PAL.geranio, PAL.rosa, 0xF4EFE6, PAL.geranio][(i + k) % 4], { noao: true });
    }
  };
  bed(-0.28, -0.28, 0.28, 0.28); bed(0.28, -0.28, 0.28, 0.28); bed(-0.28, 0.28, 0.28, 0.28); bed(0.28, 0.28, 0.28, 0.28);
  b.cyl(0.06, 0.045, 0.11, 8, 0, 0, 0, PAL.ladrillo); b.ico(0.075, 0, 0.15, 0, PAL.hoja, { det: 1, noao: true });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.ico(0.018, Math.cos(a) * 0.05, 0.19, Math.sin(a) * 0.05, PAL.geranio, { noao: true }); }
};

MODELS.farola = (b, c) => {
  b.plate(0.5, 0.5, PAL.piedra, { y: 0.015, n: 3, jit: 0.05, x: 0.1, z: 0.1 });
  b.push(0, 0.015, 0); b.lamp(0.25, 0.25, 0.36); b.pop();
  b.push(0, 0.015, 0); b.bench(0.02, 0.18, 0); b.pop();
  b.cyl(0.04, 0.03, 0.06, 6, -0.12, 0.015, 0.3, PAL.ladrillo); b.ico(0.045, -0.12, 0.1, 0.3, PAL.hoja, { noao: true }); b.ico(0.02, -0.11, 0.13, 0.31, PAL.rosa, { noao: true });
  bush(b, -0.3, -0.25, 1.2); bush(b, 0.3, -0.3, 0.9);
};

// Algunos edificios se hicieron para un solar pequeño (2 × 2 casillas) y ahora ocupan más:
// se amplían para que guarden proporción con las casas. Los de pueblos antiguos siguen pequeños (mini).
export const GROW = { cortijo: 1.5, escuela: 1.5, ayuntamiento: 1.5, mercado: 1.5, ermita: 1.5, plaza: 2, iglesia: 2 };
const VARIANTS = { casa: 18, casa2: 4, casona: 2, olivar: 3, naranjo: 3, encina: 3, casita: 6, hilera: 3, chalet: 2, arbol: 3, macetas: 2 };
// En estos la variante va en los millares de v (nuevaV en pueblo-datos.js): los de antes, por debajo de mil, siguen como eran
const CARAS = { iglesia: 3, ermita: 3, mudejar: 2, gotica: 2, barroca: 2, convento: 2 };

// Construye (y guarda) el modelo de un edificio: detallado (lite = 0), sencillo (1) o mínimo (2)
const CACHE = new Map();
export const modelKey = (id, v = 0, mini = false) => { const n = VARIANTS[id] || 1; return id + ':' + (CARAS[id] ? Math.floor((v || 0) / 1000) % CARAS[id] : ((v % n) + n) % n) + (mini && GROW[id] ? ':m' : ''); };
export function model(id, v = 0, mini = false, lite = 0) {
  const base = modelKey(id, v, mini), key = base + (lite ? ':l' + +lite : ''); // lite = -1: el fino
  if (CACHE.has(key)) return CACHE.get(key);
  const vv = +base.split(':')[1];
  const b = new Builder(vv * 7919 + id.length, lite); b.id = id; b.mini = mini;
  if (GROW[id] && !mini) b.push(0, 0, id === 'iglesia' ? 0.12 : 0, 0, GROW[id]);
  (MODELS[id] || MODELS.casa)(b, { v: vv });
  let res = b.build(); if (lite > 1 && res.tris < 12) res = model(id, v, mini, 1); // de los más menudos no quedaría nada
  CACHE.set(key, res);
  return res;
}
