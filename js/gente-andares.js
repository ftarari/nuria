// Cómo se mueven los personajes. Las formas de andar y las posturas vienen de personas reales (captura de movimiento):
// 100STYLE (Mason, Starke y Komura, CC BY 4.0) y la base de la Universidad Carnegie Mellon (mocap.cs.cmu.edu).
// Un paso se guarda como serie de Fourier de cada articulación, así que el ciclo es continuo y ocupa muy poco.
const NB = 28, FASES = 64; // huesos y muestras de cada ciclo
let M = null, espera = null;

export async function cargaAndares(url) {
  if (M) return M;
  if (!espera) espera = (async () => {
    const r = await fetch(url); if (!r.ok) throw new Error('No se han podido leer los andares');
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true);
    M = { H: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), D: new Uint8Array(buf, 4 + n), t: {} }; return M;
  })();
  try { return await espera; } catch (e) { espera = null; throw e; }
}
export const andares = () => M;
export const huesoDe = (n) => M.H.huesos.indexOf(n);

function filas([o, n, c]) { // n valores para cada una de las c columnas
  const A = []; for (let k = 0; k < c; k++) { const x = new Int16Array(n), p = o + k * n * 2; let v = 0; for (let i = 0; i < n; i++) { const z = M.D[p + i] | (M.D[p + n + i] << 8); v += z & 1 ? -((z + 1) >> 1) : z >> 1; x[i] = v; } A.push(x); } return A;
}
// Tabla de giros (cuaterniones) y desplazamiento de la cadera, por muestra
function tabla(g, n) {
  const k = g + n; if (M.t[k]) return M.t[k]; const h = M.H[g][n]; if (!h) return null; const U = M.H.usa, nu = U.length; let N, val;
  if (g === 'anda') {
    const F = filas(h.c), arm = (F.length - 1) / 2, C = h.e.map((e, c) => Float32Array.from(F, (x) => x[c] * e)); N = FASES; // cada columna, un coeficiente
    val = (c, i) => { const q = (i / N) * Math.PI * 2, K = C[c]; let v = K[0]; for (let a = 1; a <= arm; a++) v += K[a] * Math.cos(a * q) - K[arm + a] * Math.sin(a * q); return v; };
  } else { const F = filas(h.c); N = h.n; val = (c, i) => F[c][i] * h.e; }
  const Q = new Float32Array(N * nu * 4), P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < nu; j++) { const x = val(j * 3, i), y = val(j * 3 + 1, i), z = val(j * 3 + 2, i), a = Math.hypot(x, y, z), s = a > 1e-6 ? Math.sin(a / 2) / a : 0.5, o = (i * nu + j) * 4; Q[o] = x * s; Q[o + 1] = y * s; Q[o + 2] = z * s; Q[o + 3] = Math.cos(a / 2); }
    for (let c = 0; c < 3; c++) P[i * 3 + c] = val(nu * 3 + c, i);
  }
  return (M.t[k] = { N, Q, P, t: h.t || N / h.hz, L: h.L || 0 });
}
// Mientras no se han leído los andares se suponen los de un adulto cualquiera
export const zancada = (n, pierna) => (M ? tabla('anda', n).L : 1.36) * pierna; // metros por ciclo
export const duracion = (n) => (M ? tabla('anda', n).t : 1.36); // segundos por ciclo
export const existe = (g, n) => !!(M && M.H[g][n]);

// ---- cuaterniones en arrays planos ----
function mul(o, i, ax, ay, az, aw, bx, by, bz, bw) { o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz; }
function eje(o, x, y, z, a) { const s = Math.sin(a / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; }

const IND = {}; // índice de cada hueso por su nombre
// ropa: lo que manda lo que lleva puesto: sep, cuánto separa los brazos; agarra, 'l' si lleva algo en la mano izquierda y 'a' si es un abanico
export function crearEsqueleto(J, { sep = 0, agarra = '' } = {}) {
  const H = M.H, pad = H.padre; if (!IND.pelvis && IND.pelvis !== 0) H.huesos.forEach((h, i) => { IND[h] = i; });
  const d = (a, b) => Math.hypot(J[a * 3] - J[b * 3], J[a * 3 + 1] - J[b * 3 + 1], J[a * 3 + 2] - J[b * 3 + 2]), I = IND, pierna = d(I.thigh_l, I.calf_l) + d(I.calf_l, I.foot_l), apoyos = [];
  for (const l of ['l', 'r']) { const f = I['foot_' + l] * 3, b = I['ball_' + l] * 3, ux = J[b] - J[f], uz = J[b + 2] - J[f + 2]; apoyos.push([f / 3, J[f] - ux * 0.35, 0, J[f + 2] - uz * 0.35], [f / 3, J[b], 0, J[b + 2]], [b / 3, J[b] + ux * 0.55, 0, J[b + 2] + uz * 0.55]); } // talón, planta y punta
  return { J, sep, agarra, pad, nombres: I, L: new Float32Array(NB * 4), W: new Float32Array(NB * 4), P: new Float32Array(NB * 3), m: new Float32Array(NB * 16), pierna, apoyos, r: new Float32Array(3) };
}
// Deja en e.L la postura de un ciclo (fase 0..1); w < 1 la mezcla con la que hubiera
function pon(e, T, f, w) {
  const U = M.H.usa, nu = U.length, x = (((f % 1) + 1) % 1) * T.N, i = Math.floor(x) % T.N, j = (i + 1) % T.N, k = x - Math.floor(x), Q = T.Q, L = e.L;
  for (let b = 0; b < nu; b++) {
    const a = (i * nu + b) * 4, c = (j * nu + b) * 4, o = U[b] * 4; let s = Q[a] * Q[c] + Q[a + 1] * Q[c + 1] + Q[a + 2] * Q[c + 2] + Q[a + 3] * Q[c + 3] < 0 ? -k : k; const r = 1 - k;
    let q0 = Q[a] * r + Q[c] * s, q1 = Q[a + 1] * r + Q[c + 1] * s, q2 = Q[a + 2] * r + Q[c + 2] * s, q3 = Q[a + 3] * r + Q[c + 3] * s; const v = w[b] != null ? w[b] : w;
    if (v < 1) { const d = L[o] * q0 + L[o + 1] * q1 + L[o + 2] * q2 + L[o + 3] * q3 < 0 ? -v : v, z = 1 - v; q0 = L[o] * z + q0 * d; q1 = L[o + 1] * z + q1 * d; q2 = L[o + 2] * z + q2 * d; q3 = L[o + 3] * z + q3 * d; }
    const l = 1 / Math.hypot(q0, q1, q2, q3); L[o] = q0 * l; L[o + 1] = q1 * l; L[o + 2] = q2 * l; L[o + 3] = q3 * l;
  }
  return (c) => T.P[i * 3 + c] * (1 - k) + T.P[j * 3 + c] * k;
}
const _q = new Float32Array(4);
function gira(e, b, x, y, z, a) { if (Math.abs(a) < 1e-4) return; const o = b * 4, L = e.L; eje(_q, x, y, z, a); mul(L, o, L[o], L[o + 1], L[o + 2], L[o + 3], _q[0], _q[1], _q[2], _q[3]); }
function antes(e, b, x, y, z, a) { if (Math.abs(a) < 1e-4) return; const o = b * 4, L = e.L; eje(_q, x, y, z, a); mul(L, o, _q[0], _q[1], _q[2], _q[3], L[o], L[o + 1], L[o + 2], L[o + 3]); }

// s: { anda, fase, quieta, t, k (0 quieto · 1 andando), viene: {quieta, w} (postura que se está dejando y cuánto queda de ella), gesto: {quieta, t, w, lado}, mira: [lado, arriba], manos: [izq, der] (-0.6 abierta · 0 relajada · 1 puño), aire (respiración), sep (brazos separados) }
const OCUPA = /jarras|cruzados|bolsillos|atras|movil|baston/;
export function posa(e, s) {
  if (e.agarra) { const o = (a, b) => (OCUPA.test(a) ? b : e.agarra === 'l' && /^sentada/.test(a) ? 'sentada_c' : a); s = { ...s, anda: o(s.anda, 'normal'), quieta: o(s.quieta, 'neutra'), viene: s.viene && { ...s.viene, quieta: o(s.viene.quieta, 'neutra') } }; } // con algo en la mano; sentada, el bolso va en el regazo
  const I = IND, A = tabla('anda', s.anda), Z = tabla('quieta', s.quieta), k = s.k; let p, q, r = e.r, esc = e.pierna / M.H.pierna;
  for (let i = 0; i < NB; i++) { e.L[i * 4] = e.L[i * 4 + 1] = e.L[i * 4 + 2] = 0; e.L[i * 4 + 3] = 1; }
  r[0] = r[1] = r[2] = 0;
  if (k < 1 && Z) {
    p = pon(e, Z, s.t / Z.t, 1); r[0] = p(0) * e.pierna; r[2] = p(2) * e.pierna;
    const V = s.viene && s.viene.w > 0.001 ? tabla('quieta', s.viene.quieta) : null; if (V) { const w = s.viene.w; p = pon(e, V, s.t / V.t, w); r[0] += (p(0) * e.pierna - r[0]) * w; r[2] += (p(2) * e.pierna - r[2]) * w; }
  }
  if (k > 0 && A) { q = pon(e, A, s.fase, k < 1 && Z ? k : 1); const z = Z ? 1 - k : 0, f = Z ? k : 1; r[0] = r[0] * z + q(0) * esc * f; r[2] = r[2] * z + q(2) * esc * f; }
  if (s.gesto && s.gesto.w > 0.001) { const G = tabla('quieta', s.gesto.quieta); if (G) { const w = (e.wg || (e.wg = new Float32Array(M.H.usa.length))); M.H.usa.forEach((b, i) => { const n = M.H.huesos[b]; w[i] = (n.endsWith(s.gesto.lado || '_r') && /clavicle|arm|hand/.test(n)) ? s.gesto.w : /neck|head|spine_03/.test(n) ? s.gesto.w * 0.35 : 0; }); pon(e, G, s.gesto.t / G.t, w); } }
  if (e.agarra === 'l' && k < 1 && !/^sentad/.test(s.quieta)) { // de pie, el brazo del bolso cuelga aunque el otro gesticule
    const w = e.wb || (e.wb = new Float32Array(M.H.usa.length)), N = tabla('quieta', 'neutra'), c = (1 - k) * (s.viene && /^sentad/.test(s.viene.quieta) ? 1 - s.viene.w : 1); M.H.usa.forEach((b, i) => { w[i] = /(arm|hand).*_l$/.test(M.H.huesos[b]) ? c : 0; }); pon(e, N, s.t / N.t, w);
  }
  // Respirar, separar los brazos del cuerpo y mirar
  const aire = s.aire || 0, re = Math.sin(aire * 1.55); gira(e, I.spine_02, 1, 0, 0, -0.012 * re); gira(e, I.spine_03, 1, 0, 0, -0.01 * re); gira(e, I.neck_01, 1, 0, 0, 0.018 * re); gira(e, I.clavicle_l, 0, 0, 1, 0.014 * re); gira(e, I.clavicle_r, 0, 0, 1, -0.014 * re);
  const lib = (a) => (/jarras|cruzados|bolsillos|atras/.test(a) ? 0 : 1), v = s.viene ? s.viene.w : 0, sep = Math.max(s.sep || 0, e.sep * ((lib(s.quieta) * (1 - v) + (v ? lib(s.viene.quieta) * v : 0)) * (1 - k) + lib(s.anda) * k));
  if (sep) { antes(e, I.upperarm_l, 0, 0, 1, sep); antes(e, I.upperarm_r, 0, 0, 1, -sep); }
  if (s.chepa) { gira(e, I.spine_02, 1, 0, 0, s.chepa * 0.5); gira(e, I.spine_03, 1, 0, 0, s.chepa * 0.5); gira(e, I.neck_01, 1, 0, 0, s.chepa * 0.2); gira(e, I.head, 1, 0, 0, -s.chepa * 0.9); }
  if (s.mira) { antes(e, I.spine_03, 0, 1, 0, s.mira[0] * 0.18); antes(e, I.neck_01, 0, 1, 0, s.mira[0] * 0.34); antes(e, I.head, 0, 1, 0, s.mira[0] * 0.48); gira(e, I.neck_01, 1, 0, 0, -s.mira[1] * 0.4); gira(e, I.head, 1, 0, 0, -s.mira[1] * 0.6); }
  for (const l of ['l', 'r']) { const E = M.H.ejes[l], c = e.agarra === (l === 'l' ? 'l' : 'a') ? 0.85 : s.manos ? s.manos[l === 'l' ? 0 : 1] : 0; gira(e, I['dedos1_' + l], E.dedos[0], E.dedos[1], E.dedos[2], c * 0.95); gira(e, I['dedos2_' + l], E.dedos[0], E.dedos[1], E.dedos[2], c * 1.1); gira(e, I['pulgar_' + l], E.pulgar[0], E.pulgar[1], E.pulgar[2], c * 0.45); }
  matrices(e, s.fuerza || (e.agarra === 'a' ? abanica(aire) : null));
}
// Con un abanico abierto en la mano: el antebrazo delante del pecho, y a ratos se da aire
function abanica(t) {
  const r = Math.min(1, Math.max(0, Math.sin(t * 0.45) * 3 + 0.6)), v = Math.sin(t * 7) * r;
  return [['upperarm_r', -0.42, -1, 0.10, 0], ['lowerarm_r', 0.55, 0.42 + v * 0.04, 0.86, 0], ['hand_r', 0.30 - v * 0.10, 0.92, 0.22 + v * 0.22, 0]];
}
// A qué altura le queda la cadera, después de posa()
export const altoCadera = (e) => e.P[IND.pelvis * 3 + 1];
// Gira v (de a hacia b, unitarios) y deja el cuaternión en o; g: cuánto se tuerce además sobre b
function arco(o, i, ax, ay, az, bx, by, bz, g) {
  let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, w = 1 + ax * bx + ay * by + az * bz; if (w < 1e-4) { x = 0; y = az; z = -ay; w = 0; if (Math.hypot(y, z) < 0.01) { y = 1; z = 0; } } const l = 1 / Math.hypot(x, y, z, w);
  if (!g) { o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; return; } eje(_q, bx, by, bz, g); mul(o, i, _q[0], _q[1], _q[2], _q[3], x * l, y * l, z * l, w * l);
}
const FZ = new Array(NB); // la dirección que se le manda a cada hueso
// F: [[hueso, x, y, z, torsión]…]: hacia dónde apunta un hueso, diga lo que diga la postura (llevar un cirio, una cruz a cuestas). Los que cuelgan de él lo siguen
function matrices(e, F) {
  const { J, pad, L, W, P, m, r } = e; if (F) { FZ.fill(null); for (const q of F) FZ[IND[q[0]]] = q; }
  for (let i = 0; i < NB; i++) {
    const o = i * 4, p = pad[i];
    if (p < 0) { for (let k = 0; k < 4; k++) W[k] = L[k]; P[0] = J[0] + r[0]; P[1] = J[1]; P[2] = J[2] + r[2]; } else {
      const a = p * 4; mul(W, o, W[a], W[a + 1], W[a + 2], W[a + 3], L[o], L[o + 1], L[o + 2], L[o + 3]);
      const x = J[i * 3] - J[p * 3], y = J[i * 3 + 1] - J[p * 3 + 1], z = J[i * 3 + 2] - J[p * 3 + 2], q0 = W[a], q1 = W[a + 1], q2 = W[a + 2], q3 = W[a + 3], tx = 2 * (q1 * z - q2 * y), ty = 2 * (q2 * x - q0 * z), tz = 2 * (q0 * y - q1 * x);
      P[i * 3] = P[p * 3] + x + q3 * tx + (q1 * tz - q2 * ty); P[i * 3 + 1] = P[p * 3 + 1] + y + q3 * ty + (q2 * tx - q0 * tz); P[i * 3 + 2] = P[p * 3 + 2] + z + q3 * tz + (q0 * ty - q1 * tx);
      const f = F && FZ[i]; if (f) { let h = pad.indexOf(i), x = 0, y = 1, z = 0; if (h > 0) { x = J[h * 3] - J[i * 3]; y = J[h * 3 + 1] - J[i * 3 + 1]; z = J[h * 3 + 2] - J[i * 3 + 2]; } const l = Math.hypot(x, y, z), k = Math.hypot(f[1], f[2], f[3]); arco(W, o, x / l, y / l, z / l, f[1] / k, f[2] / k, f[3] / k, f[4]); }
    }
    const x = W[o], y = W[o + 1], z = W[o + 2], w = W[o + 3], M_ = i * 16, xx = 2 * x * x, yy = 2 * y * y, zz = 2 * z * z, xy = 2 * x * y, xz = 2 * x * z, yz = 2 * y * z, wx = 2 * w * x, wy = 2 * w * y, wz = 2 * w * z, jx = J[i * 3], jy = J[i * 3 + 1], jz = J[i * 3 + 2];
    m[M_] = 1 - yy - zz; m[M_ + 1] = xy + wz; m[M_ + 2] = xz - wy; m[M_ + 4] = xy - wz; m[M_ + 5] = 1 - xx - zz; m[M_ + 6] = yz + wx; m[M_ + 8] = xz + wy; m[M_ + 9] = yz - wx; m[M_ + 10] = 1 - xx - yy; m[M_ + 15] = 1;
    m[M_ + 12] = P[i * 3] - (m[M_] * jx + m[M_ + 4] * jy + m[M_ + 8] * jz); m[M_ + 13] = P[i * 3 + 1] - (m[M_ + 1] * jx + m[M_ + 5] * jy + m[M_ + 9] * jz); m[M_ + 14] = P[i * 3 + 2] - (m[M_ + 2] * jx + m[M_ + 6] * jy + m[M_ + 10] * jz);
  }
  // El pie más bajo toca el suelo: al andar siempre hay uno apoyado
  let y = 1e9; for (const [b, x, h, z] of e.apoyos) { const o = b * 16, v = m[o + 1] * x + m[o + 5] * h + m[o + 9] * z + m[o + 13]; if (v < y) y = v; }
  for (let i = 0; i < NB; i++) { m[i * 16 + 13] -= y; P[i * 3 + 1] -= y; }
}
