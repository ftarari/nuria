// Vacía un edificio de los de siempre para poder entrar: se construye su modelo de nuevo apuntando dónde pone cada puerta y cada ventana,
// se quitan las hojas y los cristales de las que dan a lo que se visita, y se recorta ahí la pared. Así lo de dentro coincide siempre con lo de fuera.
// Todo en metros y en las coordenadas del modelo: x a lo largo de la fachada, y hacia arriba, z hacia la calle.
import * as THREE from '../lib/three.min.js';
import { Builder, MODELS, GROW, modelKey, PAL } from '../pueblo-modelos.js';

const PI = Math.PI, SALE = 0.0275; // hasta dónde se recorta por delante de la pared, en unidades del modelo: las hojas y los marcos; las rejas de las ventanas quedan
const SALEV = 0.0178;

// Contornos de un hueco: puntos [u, v] en el sentido contrario al reloj, vistos desde fuera
export const rectangulo = (w, h, v0 = 0) => [[-w / 2, v0], [w / 2, v0], [w / 2, v0 + h], [-w / 2, v0 + h]];
export const medioPunto = (w, h, n = 10) => { const P = [[-w / 2, 0], [w / 2, 0]]; for (let i = 0; i <= n; i++) { const a = (i / n) * PI; P.push([Math.cos(a) * w / 2, h + Math.sin(a) * w / 2]); } return P; };
export const redondo = (r, n = 16) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * r, Math.sin((i / n) * 2 * PI) * r]);
export const apuntado = (w, h, alto, n = 6) => { // arco ojival: dos arcos de circunferencia que se cruzan arriba
  const P = [[-w / 2, 0], [w / 2, 0]], R = (alto * alto + (w * w) / 4) / w, an = Math.asin(Math.min(1, alto / R)); for (let i = 0; i <= n; i++) { const a = (i / n) * an; P.push([w / 2 - R + Math.cos(a) * R, h + Math.sin(a) * R]); } for (let i = n - 1; i >= 0; i--) { const a = (i / n) * an; P.push([-(w / 2 - R + Math.cos(a) * R), h + Math.sin(a) * R]); } return P;
};

export const PICO = Math.SQRT1_2, ojiva = (w, h) => apuntado(w, h, w * PICO); // la de los modelos de la 6.7: h, hasta el arranque

// Marco de un hueco en metros: o, el punto [0, 0] de su contorno; n, hacia la calle; d, a lo largo de la pared
const marco = (m, x, y, z, ry) => { const e = m.elements, s = Math.hypot(e[0], e[1], e[2]), p = new THREE.Vector3(x, y, z).applyMatrix4(m), a = Math.atan2(e[8], e[10]) + ry; return { o: [p.x * 10, p.y * 10, p.z * 10], n: [Math.sin(a), Math.cos(a)], d: [Math.cos(a), -Math.sin(a)], s: s * 10, giro: a }; };

// El constructor de siempre, que además apunta los huecos. toca(o, n): si ese hueco da a lo que se visita
class Apunta extends Builder {
  constructor(seed, lite, toca) { super(seed, lite); this.huecos = []; this.toca = toca; this.calla = null; }
  hueco(tipo, m, poly, mas = {}) { const h = { tipo, ...m, poly: poly.map(([u, v]) => [u * m.s, v * m.s]), sale: tipo === 'puerta' ? SALE : SALEV, ...mas }; this.huecos.push(h); return h; }
  door(x, z, w, h, col, o = {}) {
    const m = marco(this.m, x, 0, z, o.ry || 0), r = this.toca(m.o, m.n, 'puerta'); if (!r) return super.door(x, z, w, h, col, o);
    const q = this.hueco('puerta', m, o.arch ? medioPunto(w, h) : rectangulo(w, h), { col, w: w * m.s, h: h * m.s, umbral: 0.022 * m.s, arco: !!o.arch }); const de = this.calla; this.calla = 'puerta'; super.door(x, z, w, h, col, o); this.calla = de; q.de = r; return this;
  }
  win(x, y, z, w, h, o = {}) {
    const m = marco(this.m, x, y, z, o.ry || 0), r = this.toca(m.o, m.n, 'ventana'); if (!r) return super.win(x, y, z, w, h, o);
    this.hueco('ventana', m, rectangulo(w, h, -h / 2), { col: o.shut || 0xE9E2D2, w: w * m.s, h: h * m.s }).de = r; const de = this.calla; this.calla = 'ventana'; super.win(x, y, z, w, h, o); this.calla = de; if (o.reja !== false && !this.lite) this.reja(x, y, z, w, h, o.ry || 0, m.s); return this;
  }
  // La reja de lejos es de barrotes gordos: de cerca se hace fina, a su tamaño (e: metros por unidad)
  reja(x, y, z, w, h, ry, e) {
    const n = Math.max(2, Math.round((w * e) / 0.13)), g = 0.016 / e, a = 0.028 / e, H = h + 0.012, op = { noao: true }; this.push(x, y, z, ry); for (let i = 0; i <= n; i++) this.cbox(g, H, g, -w / 2 + (w * i) / n, 0, 0.022, PAL.forja, op);
    for (const v of [-0.5, -0.22, 0.22, 0.5]) this.cbox(w + a, a, g * 0.7, 0, v * H * 0.98, 0.022 + g, PAL.forja, op); for (const s of [-1, 1]) for (const v of [-0.4, 0.4]) this.cbox(g, g, 0.02, s * (w / 2 + g), v * H, 0.012, PAL.forja, op); this.pop();
  }
  // Las ojivas de los modelos son planas y miran hacia su +z: un cuadro y, encima, la punta a triángulos
  quad(a, b, c, d, col, ref, o = {}) {
    this.salta = false; if (!o.glow || this.calla || this.lite) return super.quad(a, b, c, d, col, ref, o); const w = b[0] - a[0], h = d[1] - a[1], H = h + w * PICO, m = marco(this.m, (a[0] + b[0]) / 2, a[1] + H / 2, a[2], 0); if (w * m.s < 0.45) return super.quad(a, b, c, d, col, ref, o);
    const r = this.toca(m.o, m.n, 'cristal'); if (!r) return super.quad(a, b, c, d, col, ref, o); this.salta = true; this.hueco('cristal', m, ojiva(w, h).map(([u, v]) => [u, v - H / 2]), { col: 0x6E4B2F, w: w * m.s, h: H * m.s, fino: 0.05 }).de = r; return this;
  }
  tri(a, b, c, col, ref, o = {}) { if (this.salta && o.glow) return this; return super.tri(a, b, c, col, ref, o); }
  geo(g, color, M, o = {}) {
    if (this.calla === 'puerta' && color === PAL.oro) return this; if (this.calla === 'ventana' && (o.glow || color === PAL.forja)) return this;
    if (!this.calla && o.glow && !this.lite) { // un cristal suelto: escaparates, óculos y vidrieras
      const t0 = this.P.length; super.geo(g, color, M, o); const c = cristal(this.P, t0); if (!c) return this; const r = this.toca(c.o, c.n, 'cristal'); if (!r) return this;
      this.P.length = t0; this.C.length = (t0 / 3) * 4; this.hueco('cristal', { ...c, s: 1 }, c.poly, { col: 0x6E4B2F, w: c.w, h: c.h }).de = r; return this;
    }
    return super.geo(g, color, M, o);
  }
}
// Un cristal es una placa fina paralela a una de las paredes. Devuelve su marco y su contorno, o null si es otra cosa (un farol)
function cristal(P, t0) {
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = t0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], P[i + k]); b[k] = Math.max(b[k], P[i + k]); }
  const s = a.map((v, k) => (b[k] - v) * 10), c = a.map((v, k) => (b[k] + v) * 5), f = s[0] < s[2] ? 0 : 2, l = 2 - f; if (s[f] > 0.6 || s[l] < 0.45 || s[1] < 0.45) return null;
  const redonda = (P.length - t0) / 9 > 14 && Math.abs(s[l] - s[1]) < 0.12 * s[1];
  return { o: c, f, n: null, w: s[l], h: s[1], giro: 0, fino: s[f], poly: redonda ? redondo(s[1] / 2) : rectangulo(s[l], s[1], -s[1] / 2) };
}

// ---------------- Recortar ----------------
// Cada punto lleva detrás del sitio lo que haya que repartir al cortar: color, inclinación…
const mezcla = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function parte(P, f) { // lo que queda a cada lado de un plano: [dentro (f ≤ 0), fuera]
  const D = P.map(f), I = [], O = []; for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, a = D[i], b = D[j]; if (a <= 1e-7) I.push(P[i]); if (a >= -1e-7) O.push(P[i]); if ((a < -1e-7 && b > 1e-7) || (a > 1e-7 && b < -1e-7)) { const q = mezcla(P[i], P[j], a / (a - b)); I.push(q); O.push(q); } } return [I, O];
}
const area3 = (P) => { let x = 0, y = 0, z = 0; for (let i = 1; i + 1 < P.length; i++) { const a = P[0], b = P[i], c = P[i + 1], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; x += u[1] * v[2] - u[2] * v[1]; y += u[2] * v[0] - u[0] * v[2]; z += u[0] * v[1] - u[1] * v[0]; } return Math.hypot(x, y, z) / 2; };
// S: volúmenes convexos que se vacían, { planos: [f(p)…], caja: [x0, x1, y0, y1, z0, z1] }, en unidades del modelo
function vacia(b, S) {
  const { P, C, VN, HJ } = b, nt = P.length / 9, P2 = [], C2 = [], VN2 = [], HJ2 = [], pon = (t, L) => { for (let i = 1; i + 1 < L.length; i++) { const k = P2.length / 9; if (VN[t]) VN2[k] = []; for (const q of [L[0], L[i], L[i + 1]]) { P2.push(q[0], q[1], q[2]); C2.push(q[3], q[4], q[5], q[6]); if (VN[t]) VN2[k].push(q[7], q[8], q[9]); } if (HJ[t]) HJ2[k] = HJ[t]; } };
  for (let t = 0; t < nt; t++) {
    const i = t * 9, c = t * 12, T = [0, 1, 2].map((v) => [P[i + v * 3], P[i + v * 3 + 1], P[i + v * 3 + 2], C[c + v * 4], C[c + v * 4 + 1], C[c + v * 4 + 2], C[c + v * 4 + 3], ...(VN[t] ? VN[t].slice(v * 3, v * 3 + 3) : [0, 0, 0])]);
    const m = [0, 1, 2].map((k) => Math.min(T[0][k], T[1][k], T[2][k])), M = [0, 1, 2].map((k) => Math.max(T[0][k], T[1][k], T[2][k])); let L = [T];
    for (const s of S) {
      const q = s.caja; if (M[0] < q[0] || m[0] > q[1] || M[1] < q[2] || m[1] > q[3] || M[2] < q[4] || m[2] > q[5]) continue; const R = [];
      for (const poly of L) { let den = poly; const fuera = []; for (const f of s.planos) { const [I, O] = parte(den, f); if (O.length > 2) fuera.push(O); den = I; if (den.length < 3) break; } if (den.length < 3 || area3(den) < 1e-8) R.push(poly); else if (HJ[t]) { /* una hoja no se corta: se quita */ } else for (const o of fuera) if (area3(o) > 1e-9) R.push(o); }
      L = R; if (!L.length) break;
    }
    for (const q of L) pon(t, q);
  }
  b.P = P2; b.C = C2; b.VN = VN2; b.HJ = HJ2;
}
// El volumen de un hueco: su contorno, de g metros por dentro de la pared a lo que sobresale por fuera
function prisma(h, g) {
  const { o, n, d, poly } = h, E = 0.1, F = h.sale * h.s * (h.tipo === 'cristal' ? 0 : 1) + (h.tipo === 'cristal' ? h.fino / 2 + 0.02 : 0), v0 = h.umbral ?? -1e9, P = poly.map(([u, v]) => [u, Math.max(v, v0 - 0.002)]), planos = [];
  const U = (p) => (p[0] / E - o[0]) * d[0] + (p[2] / E - o[2]) * d[1], N = (p) => (p[0] / E - o[0]) * n[0] + (p[2] / E - o[2]) * n[1], V = (p) => p[1] / E - o[1];
  planos.push((p) => (N(p) - F) * E, (p) => (-g - N(p)) * E); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); if (l < 1e-5) continue; planos.push((p) => (((U(p) - a[0]) * y - (V(p) - a[1]) * x) / l) * E); }
  const X = [], Y = [], Z = []; for (const [u, v] of P) for (const w of [-g, F]) { X.push((o[0] + d[0] * u + n[0] * w) * E); Y.push((o[1] + v) * E); Z.push((o[2] + d[1] * u + n[1] * w) * E); }
  return { planos, caja: [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y), Math.min(...Z), Math.max(...Z)] };
}
// El de una sala: su planta (convexa), del subsuelo al techo
function volumen(s, m = s.holgura ?? 0.12) {
  const E = 0.1, P = s.P, n = P.length, c = [0, 1].map((k) => P.reduce((a, p) => a + p[k], 0) / n), planos = [(p) => -0.2 - p[1], (p) => p[1] - s.y1 * E], X = [], Z = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = (b[1] - a[1]) / l, z = (a[0] - b[0]) / l; if ((c[0] - a[0]) * x + (c[1] - a[1]) * z > 0) { x = -x; z = -z; } planos.push((p) => ((p[0] / E - a[0]) * x + (p[2] / E - a[1]) * z - m) * E); }
  for (const p of P) { X.push(p[0]); Z.push(p[1]); }
  // con bóveda o a dos aguas se vacía también lo de encima, siguiendo su forma por fuera
  if (s.techo === 'cupula') { // hasta las pechinas, cuadrado; de ahí arriba, redondo
    const c = [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Z) + Math.max(...Z)) / 2], k = cotas(s), r = k.r + 0.05, A = []; planos[1] = (p) => p[1] - (k.anillo + 0.01) * E; for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, x = Math.cos(a), z = Math.sin(a); A.push((p) => ((p[0] / E - c[0]) * x + (p[2] / E - c[1]) * z - r) * E); } A.push((p) => (k.anillo - 0.5 - p[1] / E) * E, (p) => (p[1] / E - k.alto - 0.05) * E);
    return [{ planos, caja: [(Math.min(...X) - m) * E, (Math.max(...X) + m) * E, -0.2, (k.anillo + 0.01) * E, (Math.min(...Z) - m) * E, (Math.max(...Z) + m) * E] }, { planos: A, caja: [(c[0] - r) * E, (c[0] + r) * E, (k.anillo - 0.5) * E, (k.alto + 0.05) * E, (c[1] - r) * E, (c[1] + r) * E] }];
  }
  let alto = s.y1; if (s.sube && s.techo !== 'plano') { const y0 = s.y + s.h, k = 0.06, cx = (Math.min(...X) + Math.max(...X)) / 2, cz = (Math.min(...Z) + Math.max(...Z)) / 2, x = s.eje === 'x', W = (x ? Math.max(...Z) - cz : Math.max(...X) - cx) + k, h = s.sube + k, u = (p) => ((x ? p[2] / E - cz : p[0] / E - cx) / W), v = (p) => (p[1] / E - y0) / h; alto = y0 + h; planos[1] = (p) => p[1] - alto * E;
    if (s.techo === 'canon' || s.techo === 'ojival') for (let g = 1; g < 12; g++) { const a = Math.cos((g / 12) * PI), b = Math.sin((g / 12) * PI); planos.push((p) => (u(p) * a + v(p) * b - 1) * E); } else if (s.techo === 'par') for (const q of [-1, 1]) planos.push((p) => (u(p) * q + v(p) - 1) * E); else if (s.techo === 'agua') planos.push((p) => (v(p) - (1 + u(p) * (s.hacia || 1)) / 2 - 0.02) * E);
    else if (s.techo === 'concha') { const c = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], R = Math.max(...P.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) + k; for (let i = 0; i < 8; i++) for (const e of [0.35, 0.8, 1.2]) { const a = (i / 8) * 2 * PI, dx = Math.cos(a) * Math.cos(e), dz = Math.sin(a) * Math.cos(e), dy = Math.sin(e); planos.push((p) => (((p[0] / E - c[0]) * dx + (p[2] / E - c[1]) * dz) / R + v(p) * dy - 1) * E); } } }
  return { planos, caja: [(Math.min(...X) - m) * E, (Math.max(...X) + m) * E, -0.2, alto * E, (Math.min(...Z) - m) * E, (Math.max(...Z) + m) * E] };
}

// Alturas de una cúpula sobre pechinas: s.P cuadrada, s.r radio del tambor, s.tambor su alto y s.domo lo que sube la media naranja
export function cotas(s) { const R = Math.max(...s.P.map((p) => Math.abs(p[0] - s.P[0][0]))) / 2, r = s.r || R * 0.86, y = s.y + s.h, anillo = y + Math.sqrt(2 * R * R - r * r); return { R, r, y, anillo, tambor: anillo + (s.tambor || 0), alto: anillo + (s.tambor || 0) + (s.domo || r) }; }

function parteLuna(b, h, a) {
  const y0 = h.o[1] - h.h / 2, y1 = y0 + h.h, en = (u, y) => [h.o[0] + h.d[0] * u, y, h.o[2] + h.d[1] * u], luna = (u0, u1, v0, v1) => { if (u1 - u0 > 0.15 && v1 - v0 > 0.15) b.huecos.push({ ...h, o: en((u0 + u1) / 2, (v0 + v1) / 2), w: u1 - u0, h: v1 - v0, poly: rectangulo(u1 - u0, v1 - v0, (v0 - v1) / 2) }); };
  b.huecos.splice(b.huecos.indexOf(h), 1); luna(-h.w / 2, a.u - a.w / 2, y0, y1); luna(a.u + a.w / 2, h.w / 2, y0, y1); luna(a.u - a.w / 2, a.u + a.w / 2, a.h, y1);
  b.huecos.push({ ...h, tipo: 'puerta', o: en(a.u, 0), s: 10, sale: SALE, w: a.w, h: a.h, umbral: y0, poly: rectangulo(a.w, a.h), col: 0xC9CDD2, arco: false, vidrio: 1 });
}
const dentroDe = (P, x, z) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-9) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };
// salas: [{ id, P: planta [x, z]…, y1: hasta dónde llega por dentro }] · grueso: lo más que puede medir una pared
// no(h): huecos que se dejan como están. Devuelve { geo, tris, huecos }
export function ahueca(o, { salas, pasos = [], grueso = 1.1, no = null, prepara = null, acceso = null, mas = [], modelo = null }) {
  const id = o.b, v = o.v || 0, mini = !!o.m, vv = +modelKey(id, v, mini).split(':')[1];
  // ¿A qué sala da un hueco? Se mira un poco hacia dentro de la pared
  const toca = (p, n, tipo) => {
    const dirs = n ? [n] : [[0, 1], [0, -1], [1, 0], [-1, 0]]; for (const s of salas) { if (p[1] > (s.y2 ?? s.y1) || p[1] < -0.5) continue; for (const q of dirs) for (const g of [0.25, 0.45, 0.7, grueso]) if (dentroDe(s.P, p[0] - q[0] * g, p[2] - q[1] * g) && !dentroDe(s.P, p[0] + q[0] * 0.02, p[2] + q[1] * 0.02)) return no && no({ tipo, o: p, n: q, sala: s.id }) ? null : { sala: s.id, n: q }; } return null;
  };
  const hace = (lite) => {
    const b = new Apunta(vv * 7919 + id.length, lite, toca); b.id = id; b.mini = mini; if (GROW[id] && !mini) b.push(0, 0, id === 'iglesia' ? 0.12 : 0, 0, GROW[id]); (modelo || MODELS[id] || MODELS.casa)(b, { v: vv }); if (prepara) prepara(b);
    // los cristales sueltos no saben hacia dónde miran: se lo dice la sala que tienen detrás. Los repetidos en el mismo sitio (cristal y marco) cuentan una vez
    for (const h of b.huecos) if (!h.n) { h.n = h.de.n; h.d = [h.n[1], -h.n[0]]; h.giro = Math.atan2(h.n[0], h.n[1]); }
    // Entradas de cristal: se parte la luna y en medio queda una puerta · mas: huecos que el modelo no hace con door ni win (cocheras)
    if (acceso) for (const h of b.huecos.filter((q) => q.tipo === 'cristal')) { const a = acceso(h); if (a) parteLuna(b, h, { u: 0, w: 1.8, h: h.o[1] + h.h / 2, ...a }); }
    for (const a of mas) { const n = a.n || [0, 1]; b.huecos.push({ tipo: 'puerta', o: [a.x, 0, a.z], n, d: [n[1], -n[0]], s: 10, giro: Math.atan2(n[0], n[1]), poly: a.punta ? ojiva(a.w, a.h) : rectangulo(a.w, a.h), sale: a.sale || SALE, col: a.col || 0x46545E, w: a.w, h: a.h, umbral: a.umbral ?? 0.02, arco: false, punta: !!a.punta, de: { sala: a.sala, n }, abierto: a.hoja ? 0 : 1 }); }
    vacia(b, [...b.huecos.map((h) => prisma(h, grueso)), ...pasos.map((h) => prisma({ ...h, sale: 0.03, s: 10 }, h.g || 0.4)), ...salas.flatMap((s) => volumen(s))]); return b;
  };
  const b = hace(o.fino ? -1 : 0), r = b.build(); return { geo: r.geo, tris: r.tris, huecos: b.huecos, props: r.props, h: r.h };
}
export { dentroDe };
