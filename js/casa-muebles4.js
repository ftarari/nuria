// Muebles de la casa (4): los de más solera, muy trabajados y caros. Dormitorio de nogal y caoba, y sillas de laca pintadas a mano.
// Igual que en casa-muebles.js: en metros, apoyados en y = 0, centrados y con el frente hacia +Z.
// Los dibujos (telas, pinturas, porcelana) van en «laminas»: piezas aparte con su propio lienzo, que se pinta en casa-solera.js solo si hace falta.
import * as THREE from './lib/three.min.js';
import { M, Taller, mat, pintada } from './casa-taller.js';
import { rng } from './pueblo-modelos.js';
import { PI, W, cornisa, oscuro, claro } from './casa-muebles.js';
import { MUEBLES, malla, liston, punta } from './casa-muebles3.js';

const D2 = [-1, 1], LINO = mat(0xFFFFFF, 'liso', 0.95);
// ---------------- Láminas ----------------
// Añade a L una pieza con dibujo. d: cuál (casa-solera.js) · v: variante · f(t): la construye sin mover · uv(x, y, z, nx, ny, nz, u, v): qué punto del dibujo le toca · en: [x, y, z, ry, rx, rz]
function lamina(L, d, v, f, uv, en = []) {
  const a = new Taller(), m = new THREE.Matrix4().compose(new THREE.Vector3(en[0] || 0, en[1] || 0, en[2] || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(en[4] || 0, en[3] || 0, en[5] || 0, 'YXZ')), new THREE.Vector3(1, 1, 1)), p = new THREE.Vector3(), n = new THREE.Vector3(); f(a);
  let q = L.find((x) => x.d === d && x.v === v); if (!q) L.push((q = { d, v, t: new Taller() })); const t = q.t; let U = 0, V = 0; for (let i = 0; i < a.U.length; i += 2) { U = Math.max(U, a.U[i]); V = Math.max(V, a.U[i + 1]); }
  for (let i = 0; i < a.P.length / 3; i++) { const j = i * 3; p.fromArray(a.P, j); n.fromArray(a.N, j); t.U.push(...uv(p.x, p.y, p.z, n.x, n.y, n.z, a.U[i * 2] / U, a.U[i * 2 + 1] / V)); p.applyMatrix4(m); n.transformDirection(m); t.P.push(p.x, p.y, p.z); t.N.push(n.x, n.y, n.z); }
  for (const x of a.C) t.C.push(x); for (const x of a.A) t.A.push(x);
}
const suave = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(n).map((v) => [v.x, v.y]);
// Contorno simétrico: el lado derecho, de abajo a arriba, y su reflejo
const simetrico = (R) => [...R, ...R.slice().reverse().filter(([x]) => x > 1e-4).map(([x, y]) => [-x, y])];
// Voluta tallada: un hilo que se enrosca y adelgaza. a: por dónde empieza · v: vueltas · s: sentido
const voluta = (t, m, x, y, z, r, a, v = 1.2, s = 1, g = r * 0.24) => { const n = Math.round(v * 9), p = []; for (let i = 0; i <= n; i++) { const k = i / n, q = a + s * v * 2 * PI * k, R = r * (1 - 0.82 * k); p.push([x + Math.cos(q) * R, y + Math.sin(q) * R, z]); } t.tubo(m, p, g, { n, seg: 5, r2: g * 0.55 }); };
const cordon = (t, m, w, d, y, r, n = 44) => { const p = [], sg = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.4); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, X = sg(Math.cos(a)), Z = sg(Math.sin(a)), k = 1 + 0.08 * Math.abs(X * Z); p.push([(X * k * w) / 2, y, (Z * k * d) / 2]); } t.tubo(m, p, r, { n, seg: 5, cerrado: 1 }); };
// Almohada con dibujo, tumbada y con la parte de arriba hacia -z; en: cómo se coloca. ri: color del ribete
function almohada(t, L, d, v, w, h, f, en, ri, mt = LINO, rep = 0) {
  lamina(L, d, v, (a) => a.blando(mt, w, h, f, 0, 0, 0, { pico: 1, e: 0.4, ev: 0.6, nu: 24, nv: 8, cen: 1 }), (x, y, z) => (rep ? [x / rep, z / rep] : [0.5 + (x / w) * 0.92, 0.5 + (z / f) * 0.92]), en);
  if (ri) { t.push(en[0], en[1], en[2], en[3] || 0, 1, en[4] || 0, en[5] || 0); cordon(t, ri, w, f, 0, 0.0065); t.pop(); }
}

// ---------------- Laca pintada ----------------
const LACA = pintada(0x2A2523, 0.36), BRONCE = mat(0xA9743C, 'liso', 0.42, 0.55), GUINDA = pintada(0xC9432F, 0.4), PINTURA = mat(0xFFFFFF, 'liso', 0.36), ENEA = mat(0xB79168, 'enea', 0.92);
// Palo torneado de A a B, por tramos: ['l', largo, adorno] liso · ['a'] aro de bronce · ['c', largo, cuántas, r al final] cuentas · ['p', largo] punta con su bolita
function poste(t, A, B, r, T) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...d), e = L / T.reduce((s, q) => s + (q[1] || 0), 0), pf = [[r * 0.8, 0]]; let y = 0; t.push(A[0], A[1], A[2], 0, 1, Math.atan2(d[2], d[1]), -Math.asin(d[0] / L));
  for (const [c, l = 0, n = 0, r1 = r] of T) {
    const h = l * e;
    if (c === 'a') t.cil(BRONCE, r * 1.1, r * 1.1, 0.0075, 0, y - 0.004, 0, { seg: 9, b: 0 });
    if (c === 'l') { pf.push([r * 0.9, y + 0.003], [r, y + 0.01], [r, y + h - 0.01], [r * 0.9, y + h - 0.003]); if (n) { const c1 = y + h * 0.5; for (const s of D2) t.esf(BRONCE, r * 0.42, 0, c1 + s * r * 0.75, r * 0.8, { n: 3, seg: 5, ay: 1.5 }); t.esf(GUINDA, r * 0.32, 0, c1, r * 0.92, { n: 3, seg: 5 }); } }
    if (c === 'c') for (let i = 0; i < n; i++) { const a = h / n, R = r + ((r1 - r) * (i + 0.5)) / n, y0 = y + i * a; pf.push([R * 0.62, y0], [R, y0 + a * 0.28], [R, y0 + a * 0.72], [R * 0.62, y0 + a]); t.esf(BRONCE, R * 0.34, 0, y0 + a * 0.5, R * 0.86, { n: 2, seg: 6 }); }
    if (c === 'p') { const R = r * 0.62; pf.push([R, y], [R * 1.05, y + h * 0.1], [R * 0.45, y + h * 0.62], [0, y + h * 0.66]); t.esf(BRONCE, h * 0.24, 0, y + h * 0.78, 0, { n: 6, seg: 9 }); }
    y += h;
  }
  if (pf[pf.length - 1][0] > 0) pf.push([0, y]); t.torno(LACA, pf, 0, 0, 0, { seg: 9 }); t.pop();
}
// Copete pintado de ancho w, con su medallón. en: dónde queda el centro de abajo
const COPETE = simetrico([...suave([[0, 2.6], [9, 2.3], [18, 1.4], [26, 0.6]], 10).slice(1), ...suave([[26, 9.4], [21.4, 10.4], [17, 13.6], [13.6, 18.2], [10.4, 22.4], [6, 25.1], [0, 25.9]], 20)]).concat([[0, 2.6]]);
const copete = (L, v, w, en) => { const e = w / 52; lamina(L, 'copete', v, (a) => a.tabla(PINTURA, COPETE.map(([x, y]) => [x * e, y * e]), 0.022, 0, 0, 0, { b: 0.003 }), (x, y, z, nx, ny, nz) => (nz > 0.6 ? [0.5 + x / w, 1 - y / (w / 2)] : [0.004, 0.03]), en); };
// Travesaño pintado; c: cuánto se comba hacia arriba
const travesano = (L, w, h, c, en) => { const A = suave([[-w / 2, -h / 2], [0, -h / 2 + c], [w / 2, -h / 2]], 12), B = suave([[w / 2, h / 2], [0, h / 2 + c * 1.3], [-w / 2, h / 2]], 12); lamina(L, 'travesano', '', (a) => a.tabla(PINTURA, [...A, ...B], 0.016, 0, 0, 0, { b: 0.002 }), (x, y, z, nx, ny, nz) => (nz > 0.6 ? [0.5 + x / (h * 5.4), 0.5 - (y - c * (1 - (4 * x * x) / (w * w))) / (h * 1.02)] : [0.004, 0.03]), en); };
const asiento = (t, w, d, y) => t.blando(ENEA, w, 0.055, d, 0, y, 0, { e: 0.16, ev: 0.5, esc: w / 0.2, nu: 20, hun: 0.3, off: 0.5 });
const ESPALDA = (alto) => [['l', 0.1], ['a'], ['l', 0.1, 1], ['a'], ['l', 0.09], ['a'], ['l', 0.13, 1], ['a'], ['l', 0.07], ['a'], ['c', 0.05, 2], ['a'], ['l', 0.08, 1], ['a'], ['c', 0.05, 2], ['a'], ['l', alto, 1], ['a'], ['c', 0.15, 5, 0.015], ['p', 0.055]];

const N4 = {
  // ---------------- Dormitorio ----------------
  cama_aros(t, k, ar, q) { // de matrimonio: siete aros en cada testero, copete tallado y pináculos torneados
    const m = W(k, 'nogal'), o = oscuro(m, 0.7), L = [], w = 1.56, ZC = -1.02, ZP = 1.0, V = ['marino', 'oliva'].includes(q) ? q : 'granate';
    const tablero = (z, y) => { // y: donde se apoya el larguero de arriba
      t.box(m, w - 0.05, 0.085, 0.062, 0, y, z, { g: 0, b: 0.014 }); for (const a of [0.022, 0.037, 0.052]) t.box(o, w - 0.09, 0.004, 0.064, 0, y + a, z, { b: 0, g: 0 }); t.box(m, 1.33, 0.02, 0.05, 0, y - 0.02, z, { g: 0 }); t.box(m, 1.33, 0.055, 0.046, 0, y - 0.2, z, { g: 0, b: 0.01 }); t.box(o, 1.31, 0.004, 0.048, 0, y - 0.175, z, { b: 0, g: 0 });
      for (const s of D2) { t.box(m, 0.06, y - 0.24, 0.046, s * 0.635, 0.22, z); for (const e of D2) t.box(o, 0.004, y - 0.28, 0.048, s * 0.635 + e * 0.012, 0.24, z, { b: 0 }); }
      const yc = y - 0.083; for (let i = -3; i <= 3; i++) { const x = i * 0.171; t.aro(m, 0.051, 0.0125, x, yc, z, { n: 18, seg: 5 }); t.aro(o, 0.037, 0.0085, x, yc, z, { n: 16, seg: 4 }); for (const s of D2) t.box(m, 0.012, 0.014, 0.012, x, yc + (s > 0 ? 0.061 : -0.075), z, { b: 0 }); }
      for (let i = -3; i <= 4; i++) { const x = (i - 0.5) * 0.171, f = i === -3 || i === 4; if (!f) t.cil(m, 0.004, 0.004, 0.05, x - 0.025, yc, z, { rz: -PI / 2, seg: 5, b: 0 }); for (const s of f ? [i === 4 ? -0.6 : 0.6] : D2) t.esf(m, 0.0125, x + s * 0.0125, yc, z, { n: 4, seg: 7 }); }
      t.box(m, 1.24, y - 0.44, 0.02, 0, 0.24, z, { g: 0 }); for (const x of [-0.41, 0, 0.41]) t.box(m, 0.35, y - 0.54, 0.034, x, 0.29, z, { b: 0.012, g: 0 });
    };
    tablero(ZC, 1.17); tablero(ZP, 0.8);
    const poste1 = (x, z, y, R) => { // y: alto del dado en el que entra el larguero · R: bola del remate
      t.torno(m, [[0.026, 0], [0.036, 0.015], [0.036, 0.04], [0.026, 0.06], [0.038, 0.1]], x, 0, z, { seg: 12 }); t.box(m, 0.078, 0.32, 0.078, x, 0.1, z, { b: 0.008 }); const h = y - 0.42; t.torno(m, [[0.037, 0], [0.04, 0.012], [0.026, 0.03], [0.034, 0.05], [0.034, 0.06], [0.027, 0.075], [0.033, h * 0.42], [0.036, h - 0.16], [0.024, h - 0.13], [0.042, h - 0.09], [0.042, h - 0.06], [0.026, h - 0.035], [0.04, h - 0.015], [0.04, h]], x, 0.42, z, { seg: 12 }); t.box(m, 0.084, 0.16, 0.084, x, y, z, { b: 0.009 });
      const Y = y + 0.16; t.torno(m, [[0.04, 0], [0.043, 0.008], [0.03, 0.018], [0.018, 0.028], [0.022, 0.034]], x, Y, z, { seg: 12 }); t.esf(m, R, x, Y + 0.03 + R * 0.9, z, { n: 8, seg: 14, ay: 0.92 }); t.torno(m, [[R * 0.42, 0], [R * 0.5, 0.006], [R * 0.32, 0.014], [R * 0.14, 0.05], [0.012, 0.056], [0.004, 0.06]], x, Y + 0.025 + R * 1.78, z, { seg: 10 }); t.esf(m, 0.0125, x, Y + 0.092 + R * 1.78, z, { n: 5, seg: 8 });
    };
    for (const s of D2) { poste1(s * (w / 2), ZC, 1.12, 0.042); poste1(s * (w / 2), ZP, 0.74, 0.06); t.box(m, 0.032, 0.17, ZP - ZC, s * (w / 2 - 0.03), 0.2, (ZP + ZC) / 2); }
    // copete: dos alas con volutas, el pedestal y la concha de arriba
    t.push(0, 1.255, ZC); for (const s of D2) {
      const A = [[0.15, 0], [0.45, 0], [0.47, 0.02], [0.455, 0.055], [0.42, 0.064], [0.39, 0.048], [0.36, 0.034], [0.32, 0.036], [0.27, 0.052], [0.23, 0.086], [0.185, 0.106], [0.15, 0.108]].map(([x, y]) => [x * s, y]); t.tabla(m, s < 0 ? A.reverse() : A, 0.03, 0, 0, 0, { curva: 1, ten: 0.4, n: 56 }); voluta(t, m, s * 0.428, 0.034, 0.016, 0.026, PI / 2, 1.3, s); voluta(t, m, s * 0.215, 0.05, 0.016, 0.034, PI / 2, 1.3, -s); t.tubo(m, [[s * 0.4, 0.03, 0.014], [s * 0.33, 0.016, 0.016], [s * 0.26, 0.028, 0.016]], 0.007, { n: 8, seg: 5, r2: 0.004 });
      t.tabla(m, [[0.475, 0], [0.655, 0], [0.665, 0.018], [0.652, 0.034], [0.632, 0.032], [0.62, 0.016], [0.56, 0.01], [0.475, 0.008]].map(([x, y]) => [x * s, y])[s < 0 ? 'reverse' : 'slice'](), 0.024, 0, 0, 0, { curva: 1, ten: 0.35, n: 26 }); voluta(t, o, s * 0.644, 0.018, 0.012, 0.011, PI / 2, 1.1, s, 0.004); voluta(t, o, s * 0.055, 0.115, 0.026, 0.034, s > 0 ? 0 : PI, 1.4, s, 0.007); voluta(t, o, s * 0.085, 0.052, 0.026, 0.026, s > 0 ? PI : 0, 1.3, s, 0.006); voluta(t, m, s * 0.155, 0.246, 0.014, 0.03, PI / 2, 1.3, -s); voluta(t, m, s * 0.085, 0.284, 0.016, 0.03, PI / 2, 1.3, s); t.tubo(m, [[s * 0.14, 0.226, 0.014], [s * 0.08, 0.232, 0.016], [s * 0.03, 0.262, 0.016], [s * 0.015, 0.31, 0.014]], 0.007, { n: 10, seg: 5, r2: 0.004 });
    }
    t.tabla(m, [[-0.17, 0], [0.17, 0], [0.142, 0.165], [-0.142, 0.165]], 0.044, 0, 0, 0, { g: 0 }); t.box(o, 0.24, 0.006, 0.05, 0, 0.012, 0, { b: 0, g: 0 }); t.box(m, 0.34, 0.018, 0.064, 0, 0.165, 0.004, { g: 0 }); t.box(m, 0.385, 0.02, 0.078, 0, 0.183, 0.006, { g: 0, b: 0.006 }); t.box(m, 0.36, 0.01, 0.066, 0, 0.203, 0.004, { g: 0 });
    t.tabla(m, simetrico([[0.17, 0], [0.19, 0.03], [0.165, 0.062], [0.125, 0.062], [0.105, 0.09], [0.07, 0.108], [0.035, 0.112], [0, 0.138]]), 0.026, 0, 0.212, 0, { curva: 1, ten: 0.4, n: 64 }); t.esf(m, 0.022, 0, 0.3, 0.012, { n: 5, seg: 9, ay: 1.3 }); for (let i = -2; i <= 2; i++) t.tubo(o, [[0, 0.226, 0.016], [Math.sin(i * 0.42) * 0.03, 0.226 + Math.cos(i * 0.42) * 0.03, 0.02], [Math.sin(i * 0.42) * 0.05, 0.226 + Math.cos(i * 0.42) * 0.045, 0.015]], 0.0045, { n: 4, seg: 4 }); t.pop();
    // ropa
    t.box(M.sabana, 1.42, 0.24, 1.9, 0, 0.29, -0.01, { b: 0.05, xy: true }); const yt = 0.575, tela = (a, w1, l1, h1) => a.blando(LINO, w1, h1, l1, 0, yt - h1, 0, { e: 0.12, ev: 0.26, gor: 0.09, nu: 32, nv: 10 }); lamina(L, 'toile', V, (a) => tela(a, 1.52, 1.72, 0.36), (x, y, z, nx, ny, nz) => { const c = Math.max(0, yt - y); return [(x + Math.sign(x) * c * Math.abs(nx)) / 0.62, (z + c * Math.abs(nz)) / 0.62]; }, [0, 0, 0.08]); t.blando(M.sabana, 1.525, 0.33, 0.22, 0, 0.25, -0.73, { e: 0.2, ev: 0.4, nu: 20 });
    const RI = mat(0xB98F55, 'tela', 0.95); for (const s of D2) { almohada(t, L, 'toile', V, 0.68, 0.17, 0.44, [s * 0.36, 0.63, -0.72, 0, 0.3], null, LINO, 0.62); almohada(t, L, 'retales', '', 0.68, 0.15, 0.5, [s * 0.345, 0.775, -0.63, -s * 0.05, 0.92], RI); } almohada(t, L, 'florteja', '', 0.47, 0.15, 0.47, [0.03, 0.745, -0.43, 0.16, 0.8, 0.12], mat(0xC9B28E, 'tela', 0.95));
    return { laminas: L };
  },
  armario_lunas(t, k) { // de dos lunas biseladas, con columnas torneadas y dos cajones
    const m = W(k, 'caoba'), o = oscuro(m, 0.68), c = claro(m, 1.35), w = 1.26, d = 0.5, F = d / 2, LA = mat(0xB08D4E, 'liso', 0.34, 0.9);
    t.box(m, w + 0.05, 0.09, d + 0.04, 0, 0, 0.012, { g: 0, b: 0.012 }); t.box(m, w, 0.46, d, 0, 0.09, 0, { g: 0 }); t.box(m, w + 0.05, 0.032, d + 0.05, 0, 0.55, 0.015, { g: 0, b: 0.01 }); t.box(m, w - 0.05, 1.38, d - 0.04, 0, 0.582, -0.02); t.box(m, w + 0.04, 0.034, d + 0.04, 0, 1.96, 0.01, { g: 0, b: 0.01 }); t.box(m, w - 0.02, 0.2, d - 0.03, 0, 1.994, -0.015, { g: 0 }); cornisa(t, m, w - 0.02, d - 0.03, 2.19, 1.35);
    // cajones: el de arriba con rombos y asas de latón; el de abajo, liso
    for (const [y, h] of [[0.115, 0.17], [0.32, 0.2]]) { t.box(o, w - 0.09, h + 0.012, 0.012, 0, y - 0.006, F, { b: 0, g: 0 }); t.box(m, w - 0.12, h - 0.012, 0.022, 0, y + 0.006, F + 0.006, { b: 0.007, g: 0 }); t.torno(LA, [[0, 0], [0.013, 0.002], [0.011, 0.005], [0, 0.006]], 0, y + h * (y > 0.2 ? 0.78 : 0.55), F + 0.017, { rx: PI / 2, seg: 10 }); t.box(M.negro, 0.004, 0.011, 0.002, 0, y + h * (y > 0.2 ? 0.78 : 0.55) - 0.007, F + 0.023, { b: 0 }); }
    for (const s of D2) { punta(t, m, 0.3, 0.13, s * 0.2, 0.42, F + 0.0172, 0.007, true); t.box(LA, 0.085, 0.045, 0.004, s * 0.45, 0.4, F + 0.019, { b: 0.0015 }); t.tubo(LA, [[s * 0.45 - 0.032, 0.427, F + 0.022], [s * 0.45 - 0.03, 0.408, F + 0.036], [s * 0.45 + 0.03, 0.408, F + 0.036], [s * 0.45 + 0.032, 0.427, F + 0.022]], 0.0038, { n: 10, seg: 5 }); }
    // puertas con luna
    const z = F - 0.036; for (const s of D2) {
      const x = s * 0.264, a = 0.515, b = 1.35, y = 0.592; for (const e of D2) { t.box(m, 0.078, b, 0.03, x + e * (a / 2 - 0.039), y, z); t.box(m, a - 0.15, e < 0 ? 0.095 : 0.08, 0.03, x, e < 0 ? y : y + b - 0.08, z, { g: 0 }); } const mw = a - 0.156, mh = b - 0.175; t.box(M.espejo, mw - 0.004, mh, 0.018, x, y + 0.095, z - 0.004, { b: 0.0085 });
      for (const e of D2) { t.box(o, 0.009, mh, 0.012, x + e * (mw / 2), y + 0.095, z + 0.012, { b: 0.003 }); t.box(o, mw, 0.009, 0.012, x, y + 0.09 + (e > 0 ? mh : 0), z + 0.012, { b: 0.003, g: 0 }); } t.box(LA, 0.036, 0.11, 0.004, s * 0.043, 1.2, z + 0.017, { b: 0.0015 }); t.box(LA, 0.062, 0.03, 0.0035, s * 0.05, 1.24, z + 0.0168, { b: 0.001 }); t.esf(LA, 0.0085, s * 0.043, 1.225, z + 0.024, { n: 4, seg: 8 });
      // columna de la esquina
      const X = s * (w / 2 - 0.022), Z = F - 0.018; t.box(m, 0.075, 0.03, 0.075, X, 0.582, Z, { b: 0.006 }); t.torno(m, [[0.03, 0], [0.035, 0.012], [0.024, 0.028], [0.017, 0.04], [0.031, 0.09], [0.034, 0.13], [0.022, 0.19], [0.018, 0.2], [0.029, 0.212], [0.029, 0.224], [0.02, 0.236], [0.024, 0.27], [0.026, 0.42], [0.022, 0.6], [0.018, 0.615], [0.03, 0.628], [0.03, 0.642], [0.019, 0.655], [0.031, 0.7], [0.034, 0.735], [0.02, 0.8], [0.029, 0.812], [0.029, 0.824], [0.019, 0.836], [0.025, 0.87], [0.026, 1.0], [0.021, 1.12], [0.029, 1.132], [0.029, 1.144], [0.018, 1.156], [0.033, 1.21], [0.031, 1.25], [0.018, 1.29], [0.033, 1.305], [0.036, 1.32]], X, 0.612, Z, { seg: 12 }); t.box(m, 0.082, 0.028, 0.082, X, 1.932, Z, { b: 0.006 });
      t.box(o, 0.004, 1.2, d - 0.17, s * (w / 2 - 0.024), 0.66, -0.03, { b: 0 }); t.box(m, 0.012, 1.17, d - 0.2, s * (w / 2 - 0.024), 0.675, -0.03, { b: 0.005 }); // costado
    }
    t.box(m, 0.022, 1.35, 0.012, 0, 0.592, z + 0.017, { b: 0.004 }); // tapajuntas
    { const zf = F - 0.028, R = [[-0.27, 0], [0, 0.075], [0.27, 0], [0, -0.075]]; t.box(o, w - 0.14, 0.15, 0.004, 0, 2.018, zf - 0.002, { b: 0, g: 0 }); t.box(m, w - 0.16, 0.13, 0.008, 0, 2.028, zf, { b: 0.003, g: 0 }); for (let i = 0; i < 4; i++) { const [a, b] = R[i], [e, f] = R[(i + 1) % 4]; liston(t, c, a, 2.093 + b * 0.8, e, 2.093 + f * 0.8, zf + 0.0045, 0.006, 0.002); } }
  },
  mesilla_copete(t, k) { // alta, con mármol y respaldo
    const m = W(k, 'caoba'), r = !k || k === 'caoba' || k === 'nogal' ? M.oscura : oscuro(m, 0.6), o = oscuro(m, 0.68), LA = mat(0xB08D4E, 'liso', 0.34, 0.9), w = 0.42, d = 0.33, F = d / 2;
    t.box(m, w + 0.03, 0.07, d + 0.03, 0, 0, 0.006, { g: 0, b: 0.01 }); t.box(m, w - 0.02, 0.73, d - 0.02, 0, 0.07, -0.01); t.box(m, w + 0.012, 0.016, d + 0.012, 0, 0.6, 0.002, { g: 0 }); t.box(m, w + 0.02, 0.02, d + 0.02, 0, 0.782, 0.002, { g: 0, b: 0.006 });
    t.tabla(mat(0xEFE9DB, 'marmol', 0.2), [[-0.245, -0.18], [0.245, -0.18], [0.245, 0.155], [0.19, 0.155], [0.172, 0.19], [-0.172, 0.19], [-0.19, 0.155], [-0.245, 0.155]], 0.028, 0, 0.817, 0, { rx: PI / 2, b: 0.006 });
    t.box(o, 0.31, 0.142, 0.01, 0, 0.627, F - 0.018, { b: 0, g: 0 }); t.box(m, 0.295, 0.128, 0.02, 0, 0.634, F - 0.014, { b: 0.006, g: 0 }); t.box(LA, 0.03, 0.05, 0.004, 0, 0.685, F - 0.002, { b: 0.0015 }); t.aro(LA, 0.013, 0.003, 0, 0.69, F + 0.004, { n: 14, seg: 5 }); t.esf(LA, 0.005, 0, 0.705, F + 0.003, { n: 3, seg: 6 });
    t.box(o, 0.3, 0.5, 0.01, 0, 0.09, F - 0.018, { b: 0 }); for (const s of D2) { t.box(m, 0.05, 0.488, 0.022, s * 0.12, 0.096, F - 0.014); t.box(m, 0.2, 0.05, 0.022, 0, s < 0 ? 0.096 : 0.534, F - 0.014, { g: 0 }); } t.box(m, 0.188, 0.386, 0.014, 0, 0.147, F - 0.014, { b: 0.006 }); t.box(LA, 0.022, 0.05, 0.004, -0.122, 0.34, F - 0.001, { b: 0.0015 }); t.box(M.negro, 0.004, 0.012, 0.002, -0.122, 0.352, F + 0.002, { b: 0 });
    for (const s of D2) for (const [y, h] of [[0.07, 0.53], [0.616, 0.166]]) { const X = s * (w / 2 - 0.018), Z = F - 0.012, g = h > 0.3; t.box(m, 0.036, g ? 0.07 : 0.03, 0.036, X, y, Z, { b: 0.004 }); t.box(m, 0.036, g ? 0.05 : 0.026, 0.036, X, y + h - (g ? 0.05 : 0.026), Z, { b: 0.004 }); const a = y + (g ? 0.07 : 0.03), l = h - (g ? 0.12 : 0.056); t.torno(m, g ? [[0.015, 0], [0.018, 0.012], [0.009, 0.03], [0.017, 0.07], [0.01, 0.12], [0.013, 0.13], [0.013, 0.27], [0.01, 0.28], [0.017, 0.33], [0.009, l - 0.04], [0.018, l - 0.014], [0.015, l]] : [[0.015, 0], [0.009, 0.02], [0.016, l / 2], [0.009, l - 0.02], [0.015, l]], X, a, Z, { seg: 10 }); }
    const zr = -0.158; t.box(r, 0.43, 0.27, 0.018, 0, 0.831, zr); t.tabla(r, simetrico([[0.17, 0], [0.17, 0.018], [0.13, 0.03], [0.075, 0.085], [0.03, 0.105], [0, 0.112]]), 0.02, 0, 1.1, zr, { b: 0.003 }); liston(t, r, -0.175, 1.118, 0, 1.222, zr + 0.004, 0.014, 0.032); liston(t, r, 0, 1.222, 0.175, 1.118, zr + 0.004, 0.014, 0.032); t.esf(r, 0.013, 0, 1.236, zr); t.box(r, 0.4, 0.014, 0.075, 0, 1.03, zr + 0.032, { g: 0 }); t.box(r, 0.34, 0.12, 0.008, 0, 0.88, zr + 0.01, { b: 0.004, g: 0 });
    for (const s of D2) { t.torno(r, [[0.016, 0], [0.018, 0.02], [0.011, 0.04], [0.014, 0.1], [0.011, 0.17], [0.018, 0.19], [0.018, 0.27], [0.01, 0.28], [0.017, 0.298], [0.017, 0.31], [0.006, 0.335], [0.008, 0.34], [0, 0.352]], s * 0.205, 0.831, zr + 0.006, { seg: 10 }); t.tabla(r, [[0, 0], [0.06, 0], [0.045, -0.03], [0.012, -0.075], [0, -0.09]], 0.012, s * 0.185, 1.03, zr + 0.008, { ry: -PI / 2, b: 0.002 }); }
  },
  lampara_tulipa(t) { // de bronce, con tulipa de cristal
    const b = mat(0x8E6C3E, 'liso', 0.36, 0.8), c = mat(0xF0DFBC, 'liso', 0.3, 0, 0.7), s = mat(0xC29557, 'liso', 0.5, 0, 0.3);
    t.torno(b, [[0.062, 0], [0.068, 0.006], [0.062, 0.014], [0.046, 0.02], [0.04, 0.03], [0.018, 0.042], [0.012, 0.055], [0.02, 0.066], [0.011, 0.078], [0.017, 0.1], [0.022, 0.125], [0.014, 0.15], [0.009, 0.165], [0.018, 0.175], [0.018, 0.182], [0.009, 0.192], [0.01, 0.225], [0.022, 0.236], [0.026, 0.25], [0.01, 0.258], [0.008, 0.38], [0, 0.38]], 0, 0, 0, { seg: 18 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; t.esf(b, 0.0105, Math.cos(a) * 0.058, 0.01, Math.sin(a) * 0.058, { n: 4, seg: 6 }); }
    t.torno(c, [[0.012, 0.372], [0.054, 0.352], [0.08, 0.324], [0.101, 0.29], [0.115, 0.243], [0.119, 0.243], [0.119, 0.252], [0.105, 0.292], [0.084, 0.328], [0.057, 0.357], [0.026, 0.374], [0.012, 0.377]], 0, 0, 0, { seg: 26 });
    for (const [y, r, g] of [[0.268, 0.1155, 0.0035], [0.374, 0.027, 0.0026]]) for (const f of [0, PI]) { const p = [], n = r > 0.1 ? 90 : 36, v = r > 0.1 ? 22 : 9; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, e = v * a + f; p.push([Math.cos(a) * (r + Math.cos(e) * g * 0.8), y + Math.sin(e) * g * 0.8, Math.sin(a) * (r + Math.cos(e) * g * 0.8)]); } t.tubo(s, p, g, { cerrado: 1, n, seg: 4 }); }
    t.torno(b, [[0.014, 0.376], [0.018, 0.384], [0.008, 0.392], [0.011, 0.402], [0.004, 0.414], [0, 0.422]], 0, 0, 0, { seg: 10 }); t.esf(M.bombilla, 0.022, 0, 0.31, 0); return { luces: [{ p: [0, 0.33, 0], c: 0xFFD6A0, i: 3.1, d: 5 }] };
  },
  cuadro_noche(t) { // ovalado, con marco de carey y calado de oro
    const L = [], a = 0.42, b = 0.232, f = mat(0x4A3516, 'liso', 0.6), or = mat(0xCDA250, 'liso', 0.34, 0.85), n = 60, G = (pf) => pf.map(([d, z]) => Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * 2 * PI; return [Math.cos(q) * (a + d), Math.sin(q) * (b + d), z]; })), B = (m, pf) => malla(t, m, G(pf), { s: -1 });
    B(or, [[-0.006, 0.012], [-0.003, 0.018], [0.002, 0.019], [0.006, 0.016]]); lamina(L, 'carey', '', (e) => malla(e, mat(0xFFFFFF, 'liso', 0.14), G([[0.005, 0.016], [0.013, 0.023], [0.024, 0.026], [0.035, 0.024], [0.041, 0.019]]), { s: -1 }), (x, y) => [x / 0.08, y / 0.08]); B(or, [[0.04, 0.019], [0.043, 0.023], [0.047, 0.023], [0.05, 0.019]]); B(f, [[0.049, 0.018], [0.082, 0.013]]); B(or, [[0.08, 0.013], [0.083, 0.018], [0.088, 0.018], [0.092, 0.012], [0.092, 0]]);
    const N = 46; for (let i = 0; i < N; i++) { const q = (i / N) * 2 * PI, X = Math.cos(q) * (a + 0.065), Y = Math.sin(q) * (b + 0.065); t.aro(or, 0.011, 0.0028, X, Y, 0.0185, { n: 9, seg: 4 }); const r = ((i + 0.5) / N) * 2 * PI; for (const [d, g] of [[0.056, 0.004], [0.075, 0.004], [0.0655, 0.005]]) t.esf(or, g, Math.cos(r) * (a + d), Math.sin(r) * (b + d), 0.018, { n: 2, seg: 5 }); }
    lamina(L, 'noche', '', (e) => { const P = [], N = [], m = 48; for (let i = 0; i < m; i++) for (const j of [null, i, i + 1]) { const q = ((j || 0) / m) * 2 * PI, k = j == null ? 0 : 1; P.push(Math.cos(q) * a * k, Math.sin(q) * b * k, 0.011); N.push(0, 0, 1); } e.add(mat(0xFFFFFF, 'liso', 0.16), P, N); }, (x, y) => [0.5 + (x / a) * 0.497, 0.5 - (y / b) * 0.497]); return { laminas: L };
  },
  baul_viaje(t, k) { // de chapa oscura y listones con tachuelas
    const m = W(k, 'cerezo'), li = oscuro(m, 0.9), ta = oscuro(W(k, 'cerezo'), 0.62), ch = mat(0x54382F, 'marmol', 0.4, 0.15), ne = mat(0x211D1C, 'liso', 0.45, 0.3), w = 0.98, d = 0.52, X = w / 2, Z = d / 2, cl = mat(0x9A7A4A, 'liso', 0.4, 0.8), clavo = (x, y, z, o) => t.esf(cl, 0.0055, x, y, z, { n: 2, seg: 6, ...o });
    t.box(ne, w + 0.012, 0.07, d + 0.012, 0, 0, 0, { b: 0.004 }); t.box(ch, w, 0.3, d, 0, 0.05, 0, { b: 0.003, g: 0 }); t.box(ne, w + 0.008, 0.02, d + 0.008, 0, 0.345, 0, { b: 0.003 }); t.box(ch, w, 0.13, d, 0, 0.368, 0, { b: 0.008, g: 0 });
    for (const x of [-0.455, -0.23, 0, 0.23, 0.455]) for (const s of D2) { t.box(li, 0.05, 0.275, 0.014, x, 0.07, s * (Z + 0.006), { b: 0.004 }); t.box(li, 0.05, 0.1, 0.014, x, 0.372, s * (Z + 0.006), { b: 0.004 }); for (const y of [0.09, 0.2, 0.325, 0.39, 0.455]) clavo(x, y, s * (Z + 0.013)); }
    for (const s of D2) for (const z of [-0.17, 0.17]) { t.box(li, 0.014, 0.275, 0.05, s * (X + 0.006), 0.07, z, { b: 0.004 }); t.box(li, 0.014, 0.1, 0.05, s * (X + 0.006), 0.372, z, { b: 0.004 }); for (const y of [0.09, 0.325, 0.42]) clavo(s * (X + 0.013), y, z); }
    for (const z of [-0.205, -0.07, 0.07, 0.205]) { t.box(ta, w - 0.02, 0.016, 0.075, 0, 0.494, z, { b: 0.005, g: 0 }); for (const x of [-0.45, -0.15, 0.15, 0.45]) clavo(x, 0.511, z); } for (const x of D2) t.box(ne, 0.05, 0.02, d + 0.006, x * (X - 0.022), 0.492, 0, { b: 0.004 });
    for (const x of D2) for (const z of D2) for (const y of [0.07, 0.43]) t.box(ne, 0.055, 0.055, 0.055, x * (X - 0.02), y, z * (Z - 0.02), { b: 0.01 });
    t.box(ne, 0.1, 0.13, 0.012, 0, 0.27, Z + 0.02, { b: 0.004 }); t.box(cl, 0.05, 0.06, 0.012, 0, 0.315, Z + 0.028, { b: 0.004 }); t.cil(ne, 0.009, 0.009, 0.005, 0, 0.342, Z + 0.033, { rx: PI / 2, seg: 10 }); for (const s of D2) { t.box(ne, 0.04, 0.12, 0.01, s * 0.342, 0.29, Z + 0.008, { b: 0.003 }); t.box(cl, 0.022, 0.05, 0.012, s * 0.342, 0.325, Z + 0.012, { b: 0.004 }); t.tubo(M.cuero, [[s * (X + 0.01), 0.27, -0.09], [s * (X + 0.034), 0.235, -0.05], [s * (X + 0.034), 0.235, 0.05], [s * (X + 0.01), 0.27, 0.09]], 0.012, { n: 12 }); for (const z of D2) t.box(ne, 0.012, 0.05, 0.04, s * (X + 0.012), 0.25, z * 0.095, { b: 0.004 }); }
  },

  // ---------------- Laca pintada a mano ----------------
  silla_laca(t, k) {
    const L = [], rx = Math.atan2(-0.09, 0.7), Z = -0.175, S = (y) => Z - Math.max(0, y - 0.46) * 0.128, v = k === 'flamenca' ? k : 'torero';
    for (const s of D2) { poste(t, [s * 0.205, 0, Z + 0.004], [s * 0.205, 1.17, Z - 0.075], 0.0205, ESPALDA(0.14)); poste(t, [s * 0.215, 0, 0.2], [s * 0.215, 0.48, 0.2], 0.0215, [['l', 0.05], ['a'], ['l', 0.1, 1], ['a'], ['c', 0.17, 5], ['a'], ['l', 0.11, 1], ['a'], ['l', 0.025]]); t.esf(LACA, 0.021, s * 0.215, 0.478, 0.2, { ay: 0.45, seg: 10 }); }
    for (const s of D2) { t.box(LACA, 0.026, 0.04, 0.36, s * 0.21, 0.405, 0.01, { g: 2 }); for (const y of [0.13, 0.26]) t.cil(LACA, 0.0105, 0.0105, 0.36, s * 0.21, y, -0.165, { rx: PI / 2, seg: 7 }); } for (const [z, y] of [[0.2, 0.405], [-0.17, 0.405]]) t.box(LACA, 0.4, 0.04, 0.026, 0, y, z, { g: 0 }); t.cil(LACA, 0.0105, 0.0105, 0.39, -0.195, 0.2, -0.18, { rz: -PI / 2, seg: 7 });
    asiento(t, 0.45, 0.42, 0.432); travesano(L, 0.4, 0.062, 0.004, [0, 0.2, 0.2]); for (const y of [0.6, 0.735]) travesano(L, 0.385, 0.056, 0.026, [0, y, S(y), 0, rx]); copete(L, v, 0.39, [0, 0.845, S(0.845), 0, rx]); return { laminas: L };
  },
  mecedora_laca(t, k) {
    const L = [], v = k === 'torero' ? k : 'flamenca', A = [0.262, 0.05, -0.165], B = [0.272, 1.2, -0.36], rx = Math.atan2(B[2] - A[2], B[1] - A[1]), S = (y) => A[2] + ((y - A[1]) * (B[2] - A[2])) / (B[1] - A[1]);
    for (const s of D2) {
      poste(t, [s * A[0], A[1], A[2]], [s * B[0], B[1], B[2]], 0.0235, [['l', 0.12], ['a'], ['l', 0.12, 1], ['a'], ['l', 0.13, 1], ['a'], ['l', 0.1], ['a'], ['c', 0.06, 2], ['a'], ['l', 0.1, 1], ['a'], ['l', 0.17, 1], ['a'], ['c', 0.2, 6, 0.016], ['p', 0.06]]); poste(t, [s * 0.3, 0.045, 0.235], [s * 0.312, 0.655, 0.235], 0.025, [['l', 0.06], ['a'], ['l', 0.12, 1], ['a'], ['l', 0.13, 1], ['a'], ['l', 0.05], ['a'], ['c', 0.24, 7]]);
      const R = [[0.236, -0.29], [0.285, -0.29], [0.325, -0.12], [0.37, 0.08], [0.398, 0.23], [0.388, 0.33], [0.33, 0.362], [0.27, 0.33], [0.262, 0.25], [0.29, 0.14], [0.282, 0.0], [0.254, -0.15]].map(([x, z]) => [s * x, z]); t.tabla(LACA, R, 0.026, 0, 0.67, 0, { rx: PI / 2, curva: 1, n: 48, b: 0.006, g: 2 }); // brazo
      const P = [], Q = []; for (let i = 0; i <= 14; i++) { const z = -0.5 + (i / 14) * 0.94; P.push([-z, 0.24 * z * z]); Q.push([-z, 0.24 * z * z + 0.046]); } t.tabla(pintada(0x6F808C, 0.6), [...P, ...Q.reverse()], 0.034, s * 0.28, 0, 0, { ry: PI / 2, b: 0.005, g: 2 }); // balancín
      t.box(LACA, 0.03, 0.045, 0.4, s * 0.28, 0.36, 0.03, { g: 2 }); t.cil(LACA, 0.0125, 0.0125, 0.4, s * 0.28, 0.2, -0.17, { rx: PI / 2, seg: 7 });
    }
    t.box(LACA, 0.57, 0.045, 0.03, 0, 0.36, 0.235, { g: 0 }); t.box(LACA, 0.52, 0.045, 0.03, 0, 0.36, -0.21, { g: 0 }); t.cil(LACA, 0.0125, 0.0125, 0.52, -0.26, 0.2, -0.19, { rz: -PI / 2, seg: 7 }); asiento(t, 0.6, 0.5, 0.39); 
    travesano(L, 0.56, 0.075, 0.004, [0, 0.2, 0.237]); travesano(L, 0.5, 0.06, 0.024, [0, 0.6, S(0.6), 0, rx]); copete(L, v, 0.52, [0, 0.8, S(0.8), 0, rx]);
    const en = [0, 0.612, -0.155, 0, 1.36], OR = mat(0xC8964A, 'tela', 0.7); almohada(t, L, 'raso', '', 0.48, 0.15, 0.36, en, null, mat(0xFFFFFF, 'liso', 0.42)); t.push(...en.slice(0, 3), 0, 1, en[4]); cordon(t, OR, 0.48, 0.36, 0, 0.0065); for (const s of D2) for (const e of [-0.6, 0.6]) t.push(s * 0.243, 0.012, -0.182, e, 1, -PI / 2, s * 0.5 + e).aro(OR, 0.016, 0.0035, e * 0.03, 0, 0, { n: 10, seg: 4 }).tubo(OR, [[0, 0, 0], [e * 0.03, -0.03, 0.004], [e * 0.035, -0.062, 0]], 0.003, { n: 5, seg: 4 }).pop(); t.pop();
    return { mece: 1, laminas: L };
  },
  jarron_paisaje(t) { // de porcelana, con un paisaje azul y mimosas
    const L = [], pz = mat(0xFFFFFF, 'liso', 0.12); lamina(L, 'porcelana', '', (a) => a.torno(pz, [[0.052, 0.016], [0.066, 0.035], [0.088, 0.085], [0.1, 0.135], [0.103, 0.17], [0.098, 0.21], [0.083, 0.25], [0.062, 0.28], [0.05, 0.292]], 0, 0, 0, { seg: 26 }), (x, y, z, nx, ny, nz, u, v) => [0.25 + u, 1 - v]); t.torno(mat(0xF7F5EF, 'liso', 0.14), [[0.05, 0], [0.058, 0.004], [0.058, 0.01], [0.051, 0.017]], 0, 0, 0, { seg: 22 }); t.torno(mat(0xF7F5EF, 'liso', 0.14), [[0.05, 0.291], [0.053, 0.298], [0.049, 0.3], [0.042, 0.294], [0.04, 0.27], [0, 0.265]], 0, 0, 0, { seg: 22 });
    const r = rng(33), am = [mat(0xF2C531, 'liso', 0.9), mat(0xE3AC22, 'liso', 0.9)], te = mat(0x6E7F44, 'liso', 0.8); t.hojas(M.hoja, 9, 0.22, 0.05, 0, 0.28, 0, { rnd: r, up: 1.0, cae: 1.5 }); t.hojas(M.hoja2, 7, 0.27, 0.045, 0, 0.28, 0, { rnd: r, up: 1.35, cae: 1.2 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + r() * 0.5, q = 0.09 + r() * 0.08, y = 0.36 + r() * 0.16, X = Math.cos(a) * q, Z = Math.sin(a) * q; t.tubo(te, [[0, 0.28, 0], [X * 0.45, 0.28 + (y - 0.28) * 0.8, Z * 0.45], [X, y, Z], [X * 1.25, y - 0.05, Z * 1.25]], 0.0028, { n: 6, seg: 4 }); for (let j = 0; j < 15; j++) { const e = r() * 0.62 + 0.62, h = (r() - 0.5) * 0.04; t.esf(am[j & 1], 0.0065 + r() * 0.0045, X * e + (r() - 0.5) * 0.036, y - Math.max(0, e - 0.9) * 0.16 + h, Z * e + (r() - 0.5) * 0.036, { n: 3, seg: 6 }); } } return { laminas: L };
  },
  columna_pano(t, k) { // pie de madera para un jarrón, con paño de red
    const m = W(k, 'oscura'), re = mat(0xCDB084, 'ganchillo', 0.95); t.box(m, 0.3, 0.05, 0.3, 0, 0, 0, { b: 0.01 }); t.box(m, 0.24, 0.035, 0.24, 0, 0.05, 0, { b: 0.012 }); t.torno(m, [[0.1, 0], [0.105, 0.012], [0.085, 0.03], [0.095, 0.045], [0.07, 0.06], [0.062, 0.075], [0.066, 0.3], [0.056, 0.68], [0.07, 0.7], [0.06, 0.715], [0.085, 0.75], [0.12, 0.785], [0.13, 0.8]], 0, 0.085, 0, { seg: 18 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; t.tubo(m, [[Math.sin(a) * 0.064, 0.17, Math.cos(a) * 0.064], [Math.sin(a) * 0.066, 0.4, Math.cos(a) * 0.066], [Math.sin(a) * 0.057, 0.76, Math.cos(a) * 0.057]], 0.007, { n: 4, seg: 5 }); } t.cil(m, 0.15, 0.155, 0.045, 0, 0.885, 0, { seg: 26, b: 0.01 });
    const n = 20, h = 0.25, G = []; for (let j = 0; j <= n; j++) { G.push([]); for (let i = 0; i <= n; i++) { const u = ((i / n) * 2 - 1) * h, v = ((j / n) * 2 - 1) * h, x = (u + v) * 0.7071, z = (v - u) * 0.7071, R = Math.hypot(x, z), a = Math.atan2(z, x), R0 = 0.164, f = Math.max(0, R - R0), q = R > R0 ? (R0 + f * 0.16 + f * 0.13 * Math.cos(a * 12)) / R : 1; G[j].push([x * q, 0.935 - f * 0.97 , z * q]); } } const uv = (j, i) => [((i / n) * 2 * h) / 0.16, ((j / n) * 2 * h) / 0.16]; for (const s of D2) malla(t, re, G, { s: -s, uv });
    const oc = pintada(0xB9812F, 0.9); for (const [x, y, a, l, c] of [[0, 0.845, 2.2, 0.05, oc], [0, 0.845, 0.9, 0.05, oc], [0, 0.86, 1.57, 0.045, oc], [-0.02, 0.825, 3.5, 0.045, oc], [0.02, 0.825, -0.4, 0.045, oc], [0, 0.82, -1.57, 0.035, pintada(0xA93A2C, 0.9)]]) t.push(x, y, 0.178 + (0.93 - y) * 0.16, 0, 1, 0.12, a).tabla(c, [[0, 0], [l * 0.35, l * 0.22], [l * 0.75, l * 0.16], [l, 0], [l * 0.75, -l * 0.16], [l * 0.35, -l * 0.22]], 0.002, 0, 0, 0, { b: 0 }).pop();
  },
};

for (const k in N4) MUEBLES[k] = N4[k];
export { MUEBLES };
