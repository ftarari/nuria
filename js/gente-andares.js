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

// s: { anda, fase, quieta, t, k (0 quieto · 1 andando), viene: {quieta, w} (postura que se está dejando y cuánto queda de ella), gesto: {quieta, t, w, lado}, mira: [lado, arriba], manos: [izq, der] (-0.6 abierta · 0 relajada · 1 puño), aire (respiración), sep (brazos separados),
// tronco: { cad: se dobla por la cadera, inc: encorva la espalda, gir: la gira, lad: la ladea, cuello }, en radianes · apoyo: la cadera a una altura y los pies en su sitio (apoya) · toca: { l, r }: dónde tienen que llegar las manos (alcanza) }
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
  const T = s.tronco; if (T) { if (T.cad) gira(e, I.pelvis, 1, 0, 0, T.cad); for (const b of [I.spine_02, I.spine_03]) { if (T.gir) antes(e, b, 0, 1, 0, T.gir * 0.5); if (T.lad) gira(e, b, 0, 0, 1, T.lad * 0.5); if (T.inc) gira(e, b, 1, 0, 0, T.inc * 0.5); } if (T.cuello) { gira(e, I.neck_01, 1, 0, 0, T.cuello * 0.45); gira(e, I.head, 1, 0, 0, T.cuello * 0.55); } }
  matrices(e, s.fuerza || (e.agarra === 'a' ? abanica(aire) : null));
  if (s.apoyo && s.apoyo.w > 0.001) apoya(e, s.apoyo);
  if (s.toca) for (const l of ['l', 'r']) if (s.toca[l] && s.toca[l].w > 0.001) alcanza(e, l, s.toca[l]);
}
// Con un abanico abierto en la mano: el antebrazo delante del pecho, y a ratos se da aire
function abanica(t) {
  const r = Math.min(1, Math.max(0, Math.sin(t * 0.45) * 3 + 0.6)), v = Math.sin(t * 7) * r;
  return [['upperarm_r', -0.42, -1, 0.10, 0], ['lowerarm_r', 0.55, 0.42 + v * 0.04, 0.86, 0], ['hand_r', 0.30 - v * 0.10, 0.92, 0.22 + v * 0.22, 0]];
}
// A qué altura le queda la cadera, después de posa()
export const altoCadera = (e) => e.P[IND.pelvis * 3 + 1];
export const altoDePie = (e) => e.J[IND.pelvis * 3 + 1]; // y a cuál estando de pie, bien derecho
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
      const a = p * 4; mul(W, o, W[a], W[a + 1], W[a + 2], W[a + 3], L[o], L[o + 1], L[o + 2], L[o + 3]); cuelga(e, i, p);
      const f = F && FZ[i]; if (f) { let h = pad.indexOf(i), x = 0, y = 1, z = 0; if (h > 0) { x = J[h * 3] - J[i * 3]; y = J[h * 3 + 1] - J[i * 3 + 1]; z = J[h * 3 + 2] - J[i * 3 + 2]; } const l = Math.hypot(x, y, z), k = Math.hypot(f[1], f[2], f[3]); arco(W, o, x / l, y / l, z / l, f[1] / k, f[2] / k, f[3] / k, f[4]); }
    }
    matriz(e, i);
  }
  // El pie más bajo toca el suelo: al andar siempre hay uno apoyado
  let y = 1e9; for (const [b, x, h, z] of e.apoyos) { const o = b * 16, v = m[o + 1] * x + m[o + 5] * h + m[o + 9] * z + m[o + 13]; if (v < y) y = v; }
  for (let i = 0; i < NB; i++) { m[i * 16 + 13] -= y; P[i * 3 + 1] -= y; }
}
// Dónde queda un hueso, colgado de su padre (p), que ya está puesto
function cuelga(e, i, p) {
  const { J, W, P } = e, a = p * 4, x = J[i * 3] - J[p * 3], y = J[i * 3 + 1] - J[p * 3 + 1], z = J[i * 3 + 2] - J[p * 3 + 2], q0 = W[a], q1 = W[a + 1], q2 = W[a + 2], q3 = W[a + 3], tx = 2 * (q1 * z - q2 * y), ty = 2 * (q2 * x - q0 * z), tz = 2 * (q0 * y - q1 * x);
  P[i * 3] = P[p * 3] + x + q3 * tx + (q1 * tz - q2 * ty); P[i * 3 + 1] = P[p * 3 + 1] + y + q3 * ty + (q2 * tx - q0 * tz); P[i * 3 + 2] = P[p * 3 + 2] + z + q3 * tz + (q0 * ty - q1 * tx);
}
// Su matriz, con el giro y el sitio que ya tiene
function matriz(e, i) {
  const { J, W, P, m } = e, o = i * 4, x = W[o], y = W[o + 1], z = W[o + 2], w = W[o + 3], M_ = i * 16, xx = 2 * x * x, yy = 2 * y * y, zz = 2 * z * z, xy = 2 * x * y, xz = 2 * x * z, yz = 2 * y * z, wx = 2 * w * x, wy = 2 * w * y, wz = 2 * w * z, jx = J[i * 3], jy = J[i * 3 + 1], jz = J[i * 3 + 2];
  m[M_] = 1 - yy - zz; m[M_ + 1] = xy + wz; m[M_ + 2] = xz - wy; m[M_ + 4] = xy - wz; m[M_ + 5] = 1 - xx - zz; m[M_ + 6] = yz + wx; m[M_ + 8] = xz + wy; m[M_ + 9] = yz - wx; m[M_ + 10] = 1 - xx - yy; m[M_ + 15] = 1;
  m[M_ + 12] = P[i * 3] - (m[M_] * jx + m[M_ + 4] * jy + m[M_ + 8] * jz); m[M_ + 13] = P[i * 3 + 1] - (m[M_ + 1] * jx + m[M_ + 5] * jy + m[M_ + 9] * jz); m[M_ + 14] = P[i * 3 + 2] - (m[M_ + 2] * jx + m[M_ + 6] * jy + m[M_ + 10] * jz);
}

// ---- La mano, donde se le diga ----
const vec = (x, y, z) => [x, y, z], resta = (a, b) => vec(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mas = (a, b, k) => vec(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k), punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return vec(a[0] / l, a[1] / l, a[2] / l); }, recto = (a, b) => unit(mas(a, b, -punto(a, b))); // recto: lo que a tiene de perpendicular a b
// El giro que lleva la pareja (a, b) a la (c, d). a y c, unitarios; b y d, perpendiculares a ellos
function pareja(a, b, c, d) {
  const x = cruz(a, b), y = cruz(c, d), R = (i, j) => c[i] * a[j] + d[i] * b[j] + y[i] * x[j], m00 = R(0, 0), m11 = R(1, 1), m22 = R(2, 2), t = m00 + m11 + m22; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(R(2, 1) - R(1, 2)) / s, (R(0, 2) - R(2, 0)) / s, (R(1, 0) - R(0, 1)) / s, s / 4]; } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (R(0, 1) + R(1, 0)) / s, (R(0, 2) + R(2, 0)) / s, (R(2, 1) - R(1, 2)) / s]; } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(R(0, 1) + R(1, 0)) / s, s / 4, (R(1, 2) + R(2, 1)) / s, (R(0, 2) - R(2, 0)) / s]; } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(R(0, 2) + R(2, 0)) / s, (R(1, 2) + R(2, 1)) / s, s / 4, (R(1, 0) - R(0, 1)) / s]; } return q;
}
// Lo que hay que saber de un brazo tal y como se hizo la figura
function brazoDe(e, l) {
  const k = 'brazo_' + l; if (e[k]) return e[k]; const I = IND, J = (n) => vec(e.J[I[n + '_' + l] * 3], e.J[I[n + '_' + l] * 3 + 1], e.J[I[n + '_' + l] * 3 + 2]), H = J('upperarm'), C = J('lowerarm'), M_ = J('hand'), D = J('dedos1'), T = J('pulgar'), u = resta(C, H), f = resta(M_, C), d = resta(D, M_), ud = unit(u), fd = unit(f), dd = unit(d), pu = recto(resta(T, M_), dd), palma = l === 'l' ? cruz(dd, pu) : cruz(pu, dd);
  return (e[k] = { a: Math.hypot(...u), b: Math.hypot(...f), c: Math.hypot(...d), ud, fd, dd, palma, gozneU: recto(cruz(ud, [0, 0, 1]), ud), gozneF: recto(cruz(ud, [0, 0, 1]), fd), cuelgan: ['lowerarm', 'hand', 'dedos1', 'dedos2', 'pulgar'].map((n) => I[n + '_' + l]) });
}
const mezclaQ = (W, o, q, w) => { const s = W[o] * q[0] + W[o + 1] * q[1] + W[o + 2] * q[2] + W[o + 3] * q[3] < 0 ? -w : w, z = 1 - w; let a = W[o] * z + q[0] * s, b = W[o + 1] * z + q[1] * s, c = W[o + 2] * z + q[2] * s, d = W[o + 3] * z + q[3] * s; const n = 1 / Math.hypot(a, b, c, d); W[o] = a * n; W[o + 1] = b * n; W[o + 2] = c * n; W[o + 3] = d * n; }, porQ = (a, b) => { const o = [0, 0, 0, 0]; mul(o, 0, ...a, ...b); return o; };
// l: 'l' izquierda, 'r' derecha. q: { p: [x, y, z], el punto, en metros y visto desde la figura (de pie en el origen, mirando a +z) · en: qué parte de la mano llega a él (0 la muñeca, 1 los nudillos, 1.8 la yema)
// · d: hacia dónde apuntan los dedos · n: hacia dónde mira la palma · codo: hacia dónde se abre el codo · w: cuánto (0 nada, 1 del todo) }. Si el punto queda lejos, se estira hacia él
function alcanza(e, l, q) {
  const { W, P, L, pad } = e, B = brazoDe(e, l), iu = IND['upperarm_' + l], il = IND['lowerarm_' + l], ih = IND['hand_' + l], S = vec(P[iu * 3], P[iu * 3 + 1], P[iu * 3 + 2]), d = q.d ? unit(q.d) : null, en = q.en == null ? 1 : q.en;
  let T = d ? mas(q.p, d, -B.c * en) : q.p; if (!d && en) { const v = unit(resta(q.p, S)); T = mas(q.p, v, -B.c * en); }
  let v = resta(T, S), D = Math.hypot(...v); const tope = (B.a + B.b) * 0.995, v1 = unit(v); if (D > tope) { D = tope; T = mas(S, v1, D); } D = Math.max(D, Math.abs(B.a - B.b) + 0.02);
  const k = recto(q.codo || (l === 'l' ? [0.6, -0.7, -0.4] : [-0.6, -0.7, -0.4]), v1), c = Math.max(-1, Math.min(1, (B.a * B.a + D * D - B.b * B.b) / (2 * B.a * D))), s = Math.sqrt(1 - c * c), E = mas(mas(S, v1, B.a * c), k, B.a * s), ud = unit(resta(E, S)), fd = unit(resta(T, E)), g = cruz(k, v1);
  const QU = pareja(B.ud, B.gozneU, ud, recto(g, ud)); let QF = pareja(B.fd, B.gozneF, fd, recto(g, fd)), QH = null;
  if (d) { const n = recto(q.n || [0, -1, 0], d); QH = pareja(B.dd, B.palma, d, n); const inv = [-QF[0], -QF[1], -QF[2], QF[3]], R = porQ(inv, QH); let t = 2 * Math.atan2(R[0] * B.fd[0] + R[1] * B.fd[1] + R[2] * B.fd[2], R[3]); if (t > Math.PI) t -= 2 * Math.PI; if (t < -Math.PI) t += 2 * Math.PI; QF = porQ(QF, eje([0, 0, 0, 0], ...B.fd, t * 0.55)); } // la muñeca no se retuerce sola: medio giro lo hace el antebrazo
  const w = q.w; mezclaQ(W, iu * 4, QU, w); matriz(e, iu);
  for (const i of B.cuelgan) { const p = pad[i], a = p * 4, o = i * 4; cuelga(e, i, p); mul(W, o, W[a], W[a + 1], W[a + 2], W[a + 3], L[o], L[o + 1], L[o + 2], L[o + 3]); if (i === il) mezclaQ(W, o, QF, w); else if (i === ih && QH) mezclaQ(W, o, QH, w); matriz(e, i); }
}
// La cadera a la altura que se diga y cada pie en su sitio, que el resto de la pierna ya se acomoda: sentarse, agacharse, arrodillarse.
// q: { alto: de la cadera, en metros desde el suelo · pies: { l, r }: [x, z, abre, sube, pica]: dónde va el tobillo, cuánto se abre la punta, a qué altura sobre la de estar de pie y cuánto baja la punta · rodilla: hacia dónde va, por lado · w }
function piernaDe(e, l) {
  const k = 'pierna_' + l; if (e[k]) return e[k]; const I = IND, J = (n) => vec(e.J[I[n + '_' + l] * 3], e.J[I[n + '_' + l] * 3 + 1], e.J[I[n + '_' + l] * 3 + 2]), H = J('thigh'), C = J('calf'), F = J('foot'), u = resta(C, H), f = resta(F, C), ud = unit(u), fd = unit(f), g = cruz([0, 0, 1], ud);
  return (e[k] = { a: Math.hypot(...u), b: Math.hypot(...f), ud, fd, gozneU: recto(g, ud), gozneF: recto(g, fd), tobillo: F[1], cuelgan: ['calf', 'foot', 'ball'].map((n) => I[n + '_' + l]) });
}
export const muslo = (e) => piernaDe(e, 'l').a; // del ala de la cadera a la rodilla
export const espinilla = (e) => piernaDe(e, 'l').b + piernaDe(e, 'l').tobillo; // de la rodilla al suelo
function apoya(e, q) {
  const { W, P, L, pad, m } = e, w = q.w, dy = (q.alto - P[IND.pelvis * 3 + 1]) * w; for (let i = 0; i < NB; i++) { m[i * 16 + 13] += dy; P[i * 3 + 1] += dy; }
  if (q.pies) for (const l of ['l', 'r']) {
    const t = q.pies[l]; if (!t) continue; const B = piernaDe(e, l), it = IND['thigh_' + l], ic = IND['calf_' + l], ip = IND['foot_' + l], S = vec(P[it * 3], P[it * 3 + 1], P[it * 3 + 2]); let T = vec(t[0], B.tobillo + (t[3] || 0), t[1]);
    const v = resta(T, S), v1 = unit(v), D = Math.max(Math.abs(B.a - B.b) + 0.02, Math.min((B.a + B.b) * 0.998, Math.hypot(...v))); T = mas(S, v1, D); const k = recto((q.rodilla && q.rodilla[l]) || [l === 'l' ? 0.12 : -0.12, 0.25, 1], v1), c = Math.max(-1, Math.min(1, (B.a * B.a + D * D - B.b * B.b) / (2 * B.a * D))), s = Math.sqrt(1 - c * c), E = mas(mas(S, v1, B.a * c), k, B.a * s), ud = unit(resta(E, S)), fd = unit(resta(T, E)), g = cruz(k, v1), ab = (t[2] || 0) * (l === 'l' ? 1 : -1);
    mezclaQ(W, it * 4, pareja(B.ud, B.gozneU, ud, recto(g, ud)), w); matriz(e, it); const QF = pareja(B.fd, B.gozneF, fd, recto(g, fd)), QP = porQ(eje([0, 0, 0, 0], 0, 1, 0, ab), eje([0, 0, 0, 0], 1, 0, 0, t[4] || 0));
    for (const i of B.cuelgan) { const p = pad[i], a = p * 4, o = i * 4; cuelga(e, i, p); mul(W, o, W[a], W[a + 1], W[a + 2], W[a + 3], L[o], L[o + 1], L[o + 2], L[o + 3]); if (i === ic) mezclaQ(W, o, QF, w); else if (i === ip) mezclaQ(W, o, QP, w); matriz(e, i); }
  }
}
// Dónde está un hueso después de posa(), y cómo está girado: para lo que se lleva en la mano
export const dondeHueso = (e, n) => { const i = IND[n]; return { p: [e.P[i * 3], e.P[i * 3 + 1], e.P[i * 3 + 2]], q: [e.W[i * 4], e.W[i * 4 + 1], e.W[i * 4 + 2], e.W[i * 4 + 3]] }; };
// La mano, para ponerle algo dentro: p, el centro de la palma; q, el giro que lleva la mano tendida (los dedos hacia +z y el dorso hacia arriba) a como está ahora
export function agarre(e, l) {
  const B = brazoDe(e, l), i = IND['hand_' + l], W = [e.W[i * 4], e.W[i * 4 + 1], e.W[i * 4 + 2], e.W[i * 4 + 3]], q = porQ(W, B.enMano || (B.enMano = pareja([0, 0, 1], [0, 1, 0], B.dd, vec(-B.palma[0], -B.palma[1], -B.palma[2])))), g = (v) => { const [x, y, z, w] = W, a = cruz([x, y, z], v), b = cruz([x, y, z], a); return vec(v[0] + 2 * (w * a[0] + b[0]), v[1] + 2 * (w * a[1] + b[1]), v[2] + 2 * (w * a[2] + b[2])); };
  return { p: mas(mas(vec(e.P[i * 3], e.P[i * 3 + 1], e.P[i * 3 + 2]), g(B.dd), B.c * 0.95), g(B.palma), 0.028), q };
}
