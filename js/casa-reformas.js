// Techos de la casa: cada uno se construye según su «f» (ver TECHOS en casa-datos.js). Se ven paseando y al elegirlos en «Reformas».
import { LADO } from './casa-texturas.js';
import { mat, madera, pintada } from './casa-taller.js';

const PI = Math.PI, CAL = mat(0xFBF8F0, 'cal', 0.94);
const oscuro = (k, f) => { const c = [16, 8, 0].map((d) => Math.min(255, Math.round(((k >> d) & 255) * f))); return (c[0] << 16) | (c[1] << 8) | c[2]; };

const blanco = (k) => ((k >> 16) & 255) > 225 && (k & 255) > 200;

// Trozo de techo plano, mirando hacia abajo
function plano(t, m, x0, z0, x1, z1, y, giro = 0) {
  const L = LADO[m.l], P = [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1], U = []; for (let i = 0; i < 18; i += 3) U.push(...(giro ? [P[i + 2] / L, P[i] / L] : [P[i] / L, P[i + 2] / L]));
  t.add(m, P, Array(6).fill([0, -1, 0]).flat(), U);
}
// Superficie curva vista desde abajo: f(u, v) → [x, y, z] y uv(u, v) → metros de textura
function curva(t, m, f, uv, nu, nv) {
  const L = LADO[m.l], P = [], N = [], U = [], e = 1e-3, nor = (u, v) => { u = Math.max(u, 0.02); const a = f(Math.max(0, u - e), v), b = f(Math.min(1, u + e), v), c = f(u, Math.max(0, v - e)), d = f(u, Math.min(1, v + e)), A = b.map((x, i) => x - a[i]), B = d.map((x, i) => x - c[i]); let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = Math.hypot(...n) || 1, s = n[1] > 0 ? -1 : 1; n = n.map((x) => (x / l) * s); return n; };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]), p = q.map((k) => f(...k)), a = p[1].map((x, k) => x - p[0][k]), b = p[2].map((x, k) => x - p[0][k]), abajo = a[2] * b[0] - a[0] * b[2] < 0;
    for (const k of abajo ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...p[k]); N.push(...nor(...q[k])); const w = uv(...q[k]); U.push(w[0] / L, w[1] / L); }
  }
  t.add(m, P, N, U);
}
const hoja = (r0, r1, w, a) => { const s = Math.sin(a), c = Math.cos(a); return [[r0, 0], [(r0 * 2 + r1) / 3, -w * 0.8], [(r0 + r1 * 2) / 3, -w], [r1, 0], [(r0 + r1 * 2) / 3, w], [(r0 * 2 + r1) / 3, w * 0.8]].map(([x, y]) => [x * c - y * s, x * s + y * c]); };

export function techo(t, sala, H, d) {
  const q = sala.q, w = q[2] - q[0], l = q[3] - q[1], cx = (q[0] + q[2]) / 2, cz = (q[1] + q[3]) / 2, a = w <= l, L = a ? w : l, R = a ? l : w; // las vigas salvan siempre el lado corto
  const viga = (m, k, an, al, y = H - al, b = 0.012) => t.box(m, a ? L : an, al, a ? an : L, a ? cx : k, y, a ? k : cz, { b, g: a ? 0 : 2 }), en = (i, n) => (a ? q[1] : q[0]) + (i / n) * R;
  const cerco = (m, an, al, y = H - al, de = 0, b = 0.006) => { for (const [W, x, z, ry] of [[w - 2 * de, cx, q[1] + de + an / 2, 0], [w - 2 * de, cx, q[3] - de - an / 2, 0], [l - 2 * de, q[0] + de + an / 2, cz, PI / 2], [l - 2 * de, q[2] - de - an / 2, cz, PI / 2]]) t.box(m, W, al, an, x, y, z, { ry, b }); };
  const tiras = (x) => (a ? (k0, k1, f) => curva(t, x, (u, v) => { const k = k0 + (k1 - k0) * v; return [q[0] + u * w, f(v), k]; }, (u, v) => [u * w, (k1 - k0) * v * 1.06], 1, 8) : (k0, k1, f) => curva(t, x, (u, v) => { const k = k0 + (k1 - k0) * v; return [k, f(v), q[1] + u * l]; }, (u, v) => [u * l, (k1 - k0) * v * 1.06], 1, 8));
  const F = {
    liso() { plano(t, d.k ? mat(d.k, 'cal', 0.94) : CAL, ...q, H); },
    vigas() { plano(t, CAL, ...q, H); const n = Math.max(2, Math.round(R / 0.58)), m = blanco(d.k) ? pintada(d.k, 0.7) : madera(d.k, 0.75); for (let i = 0; i < n; i++) viga(m, en(i + 0.5, n), 0.105, 0.15); },
    bovedilla() {
      const n = Math.max(2, Math.round(R / 0.66)), m = madera(d.k, 0.75), c = d.l ? mat(0xFFFFFF, d.l, 0.92) : CAL, hace = tiras(c), g = 0.055; for (let i = 0; i <= n; i++) { const k = Math.min(Math.max(en(i, n), en(0, 1) + g), en(1, 1) - g); viga(m, k, 2 * g, 0.16, H - 0.21); }
      for (let i = 0; i < n; i++) hace(en(i, n), en(i + 1, n), (v) => H - 0.115 * Math.pow(Math.abs(2 * v - 1), 2.1) - 0.002);
    },
    tablas() { const b = blanco(d.k), v = b ? pintada(d.v, 0.6) : madera(d.v, 0.65), n = Math.max(2, Math.round(R / 1.15)); plano(t, b ? pintada(d.k, 0.6) : mat(d.k, 'tarima', 0.6), ...q, H, a ? 1 : 0); if (b) for (let i = 1, j = Math.round(L / 0.13); i < j; i++) { const x = (a ? q[0] : q[1]) + (i / j) * L; t.box(pintada(0x9E9788, 0.9), a ? 0.006 : R, 0.003, a ? R : 0.006, a ? x : cx, H - 0.003, a ? cz : x, { b: 0 }); } for (let i = 0; i < n; i++) viga(v, en(i + 0.5, n), 0.13, 0.17); cerco(v, 0.05, 0.09); },
    canizo() { plano(t, mat(0xF0DDB4, 'canas', 0.95), ...q, H, a ? 0 : 1); const n = Math.max(2, Math.round(R / 0.52)); for (let i = 0; i < n; i++) { const k = en(i + 0.5, n) + Math.sin(i * 7.3) * 0.02, r = 0.05 + Math.sin(i * 4.1) * 0.007, m = madera([0x8A6644, 0x7A5638, 0x94704C][i % 3], 0.85); t.cil(m, r * 1.12, r * 0.9, L, a ? q[0] : k, H - 0.06, a ? k : q[1], a ? { rz: -PI / 2, seg: 10 } : { rx: PI / 2, seg: 10 }); } },
    artesonado() { // cuarterones con su rosetón
      const lisa = d.l === 'cal', m = lisa ? CAL : madera(d.k, 0.55), m2 = lisa ? CAL : madera(oscuro(d.k, 0.8), 0.55), f = lisa ? CAL : madera(oscuro(d.k, 1.22), 0.5), nx = Math.max(2, Math.round(w / 0.86)), nz = Math.max(2, Math.round(l / 0.86)), W = w / nx, D = l / nz; plano(t, m2, ...q, H - 0.012);
      for (let i = 0; i <= nx; i++) t.box(m, i % nx ? 0.12 : 0.08, 0.15, l, Math.min(Math.max(q[0] + i * W, q[0] + 0.04), q[2] - 0.04), H - 0.15, cz, { b: 0.01, g: 2 }); for (let j = 0; j <= nz; j++) t.box(m, w, 0.15, j % nz ? 0.12 : 0.08, cx, H - 0.149, Math.min(Math.max(q[1] + j * D, q[1] + 0.04), q[3] - 0.04), { b: 0.01, g: 0 });
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = q[0] + (i + 0.5) * W, z = q[1] + (j + 0.5) * D, A = W - 0.12, B = D - 0.12; for (const s of [-1, 1]) { t.box(f, A, 0.05, 0.06, x, H - 0.062, z + s * (B / 2 - 0.03), { b: 0, g: 0 }); t.box(f, 0.06, 0.05, B - 0.12, x + s * (A / 2 - 0.03), H - 0.062, z, { b: 0, g: 2 }); } t.torno(f, [[0, -0.06], [0.035, -0.052], [0.045, -0.03], [0.085, -0.034], [0.11, -0.012]], x, H, z, { seg: 12 }); }
    },
    alfarje() { // vigas con cintas pintadas y tablero de colores con estrellas
      const m = madera(0x6A4229, 0.6), ro = mat(0x9C3F30, 'liso', 0.7), oro = mat(0xD3A24C, 'liso', 0.5), C = [mat(0x8E3B2E, 'veta', 0.7), mat(0x3F6A58, 'veta', 0.7), mat(0x36587C, 'veta', 0.7)], n = Math.max(2, Math.round(R / 0.62)), nc = Math.max(3, Math.round(L / 0.5)), P = R / n, Q = L / nc, g = 0.055, y = H - 0.012; plano(t, madera(0x4A2E1D, 0.7), ...q, H);
      for (let i = 0; i <= n; i++) { const k = Math.min(Math.max(en(i, n), en(0, 1) + g), en(1, 1) - g); viga(m, k, 2 * g, 0.15); viga(ro, k, 0.045, 0.004, H - 0.153, 0); for (const s of [-1, 1]) viga(oro, k + s * 0.034, 0.008, 0.004, H - 0.153, 0); }
      for (let i = 0; i < n; i++) for (let j = 0; j < nc; j++) { const k = en(i + 0.5, n), r = (a ? q[0] : q[1]) + (j + 0.5) * Q, x = a ? r : k, z = a ? k : r, A = P - 0.17, B = Q - 0.09, c = C[(i + j) % 3], X = (a ? B : A) / 2, Z = (a ? A : B) / 2; plano(t, c, x - X, z - Z, x + X, z + Z, y); for (const ry of [0, PI / 4]) t.box(oro, 0.13, 0.004, 0.13, x, y - 0.0045 - (ry ? 0.0012 : 0), z, { b: 0, ry }); t.box(c, 0.075, 0.004, 0.075, x, y - 0.0085, z, { b: 0, ry: PI / 4 }); }
    },
    boveda() { // de arista, rebajada: arranca en las esquinas y llega arriba en los cuatro muros
      const f = Math.min(0.62, H - 2.28), h = (v) => H - 0.004 - f * Math.pow(Math.abs(v), 2.2); for (let k = 0; k < 4; k++) { const enX = k < 2, s = k % 2 ? -1 : 1; curva(t, CAL, (u, v) => { const b = 2 * v - 1; return enX ? [cx + s * u * (w / 2), h(b * u), cz + b * u * (l / 2)] : [cx + b * u * (w / 2), h(b * u), cz + s * u * (l / 2)]; }, (u, v) => { const b = 2 * v - 1; return enX ? [s * u * (w / 2), b * u * (l / 2)] : [b * u * (w / 2), s * u * (l / 2)]; }, 9, 18); }
      t.torno(CAL, [[0, -0.05], [0.09, -0.045], [0.14, -0.02], [0.2, -0.018], [0.22, 0.01]], cx, H, cz, { seg: 24 });
    },
    moldura() { plano(t, CAL, ...q, H); cerco(CAL, 0.08, 0.09); cerco(CAL, 0.13, 0.04, H - 0.04); if (sala.tipo !== 'bano') t.torno(CAL, [[0, -0.05], [0.12, -0.05], [0.2, -0.03], [0.3, -0.035], [0.34, 0]], cx, H, cz, { seg: 28 }); },
    floron() {
      plano(t, CAL, ...q, H); cerco(CAL, 0.07, 0.13); cerco(CAL, 0.12, 0.075, H - 0.075); cerco(CAL, 0.18, 0.03, H - 0.03); const e = Math.min(0.42, Math.min(w, l) * 0.16); cerco(CAL, 0.035, 0.02, H - 0.02, e); cerco(CAL, 0.014, 0.014, H - 0.014, e + 0.07);
      const k = Math.min(1, Math.min(w, l) / 3.4), flor = (x, z, s, n) => { t.push(x, H, z, 0, s, PI / 2); for (let i = 0; i < n; i++) { const g = (i / n) * 2 * PI; t.tabla(CAL, hoja(0.13, 0.43, 0.075, g), 0.022, 0, 0, 0.004, { b: 0.008 }); t.tabla(CAL, hoja(0.05, 0.26, 0.05, g + PI / n), 0.03, 0, 0, 0.016, { b: 0.01 }); } t.pop(); };
      flor(cx, cz, k, 10); t.torno(CAL, [[0, -0.075], [0.05, -0.07], [0.075, -0.045], [0.095, -0.03]].map(([r, y]) => [r * k, y]), cx, H, cz, { seg: 20 }); t.torno(CAL, [[0.46, 0], [0.47, -0.022], [0.5, -0.026], [0.53, -0.02], [0.54, 0]].map(([r, y]) => [r * k, y]), cx, H, cz, { seg: 40 });
      for (const x of [q[0] + e + 0.05, q[2] - e - 0.05]) for (const z of [q[1] + e + 0.05, q[3] - e - 0.05]) flor(x, z, 0.3, 8);
    },
  };
  (F[d.f] || F.vigas)(); return t;
}
