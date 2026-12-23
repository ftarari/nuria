// Convierte una imagen en un dibujo para colorear por números: zonas, colores, contornos y sitio de cada número.
// Solo hace cuentas (no toca la pantalla). El resultado depende únicamente de la imagen y de las opciones, para poder
// seguir más tarde un dibujo que se dejó a medias.
//   1. se suaviza la imagen sin emborronar los bordes;
//   2. se parte en trozos de un mismo color y se van juntando los que menos se distinguen, hasta tener las zonas pedidas;
//   3. las zonas se reparten entre los colores de la paleta y las demasiado finas para tocarlas se unen a la de al lado;
//   4. los contornos se siguen y se suavizan, para que al ampliar no se vean escalones.

// sRGB → Lab
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
function aLab(d, n) {
  const o = new Float32Array(n * 3), f = (t) => (t > .008856 ? Math.cbrt(t) : 7.787 * t + .13793);
  for (let i = 0; i < n; i++) {
    const r = LIN[d[i * 4]], g = LIN[d[i * 4 + 1]], b = LIN[d[i * 4 + 2]];
    const x = f((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
    o[i * 3] = 116 * y - 16; o[i * 3 + 1] = 500 * (x - y); o[i * 3 + 2] = 200 * (y - z);
  }
  return o;
}
// Suavizado que respeta los bordes (bilateral 5 × 5)
function suaviza(L, w, h, pasos, fuerza) {
  // Peso de cada vecino según cuánto se diferencia, en tabla: calcularlo cada vez es lo más lento de todo
  const top = 9 * fuerza * fuerza, N = 512, TB = Float32Array.from({ length: N + 1 }, (_, i) => Math.exp(-(i / N) * 4.5)), q = N / top, D = []; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) D.push([x, y, Math.exp(-(x * x + y * y) / 5)]);
  let A = L;
  for (let s = 0; s < pasos; s++) {
    const B = new Float32Array(A.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3, l = A[i], a = A[i + 1], b = A[i + 2]; let sl = 0, sa = 0, sb = 0, sw = 0;
      for (const [dx, dy, g] of D) {
        const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const j = (v * w + u) * 3, p = A[j] - l, o = A[j + 1] - a, m = A[j + 2] - b, e = p * p + o * o + m * m; if (e > top) continue;
        const k = g * TB[(e * q) | 0];
        sl += A[j] * k; sa += A[j + 1] * k; sb += A[j + 2] * k; sw += k;
      }
      B[i] = sl / sw; B[i + 1] = sa / sw; B[i + 2] = sb / sw;
    }
    A = B;
  }
  return A;
}
// k colores representativos de los puntos P (Lab), con peso W. Empieza por los más alejados entre sí, sin azar.
function paleta(P, W, n, k, vueltas = 14) {
  const c = [], d = new Float32Array(n).fill(Infinity);
  let m = 0; for (let i = 1; i < n; i++) if (W[i] > W[m]) m = i;
  while (c.length < Math.min(k, n)) {
    c.push([P[m * 3], P[m * 3 + 1], P[m * 3 + 2]]); const t = c[c.length - 1]; let best = -1;
    for (let i = 0; i < n; i++) { const e = (P[i * 3] - t[0]) ** 2 + (P[i * 3 + 1] - t[1]) ** 2 + (P[i * 3 + 2] - t[2]) ** 2; if (e < d[i]) d[i] = e; const v = d[i] * Math.sqrt(W[i]); if (v > best) { best = v; m = i; } }
    if (best <= 0) break;
  }
  const lab = new Uint8Array(n);
  for (let v = 0; v < vueltas; v++) {
    const s = c.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let b = 0, e0 = Infinity; for (let j = 0; j < c.length; j++) { const t = c[j], e = (P[i * 3] - t[0]) ** 2 + (P[i * 3 + 1] - t[1]) ** 2 + (P[i * 3 + 2] - t[2]) ** 2; if (e < e0) { e0 = e; b = j; } }
      lab[i] = b; const q = s[b], w = W[i]; q[0] += P[i * 3] * w; q[1] += P[i * 3 + 1] * w; q[2] += P[i * 3 + 2] * w; q[3] += w;
    }
    s.forEach((q, j) => { if (q[3]) c[j] = [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; });
  }
  return { c, lab };
}
// Trozos conexos con la misma etiqueta
function trozos(E, w, h) {
  const n = w * h, R = new Int32Array(n).fill(-1), st = new Int32Array(n); let k = 0;
  for (let p = 0; p < n; p++) {
    if (R[p] >= 0) continue;
    let t = 0; st[t++] = p; R[p] = k; const e = E[p];
    while (t) { const q = st[--t], x = q % w; if (x && R[q - 1] < 0 && E[q - 1] === e) { R[q - 1] = k; st[t++] = q - 1; } if (x < w - 1 && R[q + 1] < 0 && E[q + 1] === e) { R[q + 1] = k; st[t++] = q + 1; } if (q >= w && R[q - w] < 0 && E[q - w] === e) { R[q - w] = k; st[t++] = q - w; } if (q < n - w && R[q + w] < 0 && E[q + w] === e) { R[q + w] = k; st[t++] = q + w; } }
    k++;
  }
  return { R, k };
}
// Quién toca a quién y con cuánto borde, y color medio de cada zona
function grafo(R, k, L, w, h) {
  const ar = new Float64Array(k), me = new Float64Array(k * 3), ve = Array.from({ length: k }, () => new Map());
  const une = (a, b) => { ve[a].set(b, (ve[a].get(b) || 0) + 1); ve[b].set(a, (ve[b].get(a) || 0) + 1); };
  for (let p = 0; p < w * h; p++) { const r = R[p]; ar[r]++; for (let q = 0; q < 3; q++) me[r * 3 + q] += L[p * 3 + q]; if (p % w < w - 1 && R[p + 1] !== r) une(r, R[p + 1]); if (p < w * (h - 1) && R[p + w] !== r) une(r, R[p + w]); }
  for (let r = 0; r < k; r++) for (let q = 0; q < 3; q++) me[r * 3 + q] /= ar[r];
  return { ar, me, ve };
}
const dist2 = (me, a, b) => (me[a * 3] - me[b * 3]) ** 2 + (me[a * 3 + 1] - me[b * 3 + 1]) ** 2 + (me[a * 3 + 2] - me[b * 3 + 2]) ** 2;
// Montón (cola con prioridad) de [coste, a, b, versión]
class Monton {
  constructor() { this.a = []; }
  mete(x) { const a = this.a; let i = a.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= x[0]) break; a[i] = a[p]; i = p; } a[i] = x; }
  saca() { const a = this.a, r = a[0], x = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; } return r; }
}
// Va juntando la pareja de zonas vecinas que menos cambia el dibujo hasta que quedan «meta»
function junta(R, k, L, w, h, meta) {
  const { ar, me, ve } = grafo(R, k, L, w, h), pa = Int32Array.from({ length: k }, (_, i) => i), ver = new Int32Array(k), M = new Monton();
  const raiz = (i) => { while (pa[i] !== i) { pa[i] = pa[pa[i]]; i = pa[i]; } return i; };
  // Coste de unir: cuánto se distinguen, cuánto ocupan y qué poco borde comparten
  const coste = (a, b) => dist2(me, a, b) * (ar[a] * ar[b]) / (ar[a] + ar[b]) / Math.sqrt(ve[a].get(b));
  const apunta = (a, b) => M.mete([coste(a, b), a, b, ver[a] + ver[b]]);
  for (let a = 0; a < k; a++) for (const b of ve[a].keys()) if (b > a) apunta(a, b);
  let n = k;
  while (n > meta && M.a.length) {
    const [, a, b, v] = M.saca(); if (pa[a] !== a || pa[b] !== b || v !== ver[a] + ver[b]) continue;
    const t = ar[a] + ar[b]; for (let q = 0; q < 3; q++) me[a * 3 + q] = (me[a * 3 + q] * ar[a] + me[b * 3 + q] * ar[b]) / t;
    ar[a] = t; pa[b] = a; ver[a]++; ver[b]++; ve[a].delete(b);
    for (const [c, l] of ve[b]) { if (c === a) continue; ve[a].set(c, (ve[a].get(c) || 0) + l); ve[c].delete(b); ve[c].set(a, ve[a].get(c)); }
    ve[b].clear(); n--;
    for (const c of ve[a].keys()) apunta(a, c);
  }
  const nu = new Map(), S = new Int32Array(R.length);
  for (let p = 0; p < R.length; p++) { const r = raiz(R[p]); if (!nu.has(r)) nu.set(r, nu.size); S[p] = nu.get(r); }
  return { R: S, k: nu.size };
}
// Punto más interior de cada zona y su distancia al borde (en celdas)
function centros(R, k, w, h) {
  const n = w * h, D = new Float32Array(n), INF = 1e9, R2 = Math.SQRT2;
  // Distancia en dos pasadas (ortogonal 1, diagonal √2)
  const borde = (p, x, y) => x === 0 || y === 0 || x === w - 1 || y === h - 1 || R[p - 1] !== R[p] || R[p + 1] !== R[p] || R[p - w] !== R[p] || R[p + w] !== R[p];
  for (let p = 0; p < n; p++) { const x = p % w; D[p] = borde(p, x, (p - x) / w) ? .5 : INF; }
  const baja = (p, q, c) => { if (R[q] === R[p] && D[q] + c < D[p]) D[p] = D[q] + c; };
  for (let p = w; p < n; p++) { const x = p % w; if (D[p] < 1) continue; baja(p, p - 1, 1); baja(p, p - w, 1); baja(p, p - w - 1, R2); if (x < w - 1) baja(p, p - w + 1, R2); }
  for (let p = n - w - 1; p >= 0; p--) { const x = p % w; if (D[p] < 1) continue; baja(p, p + 1, 1); baja(p, p + w, 1); baja(p, p + w + 1, R2); if (x) baja(p, p + w - 1, R2); }
  const at = new Int32Array(k).fill(-1), ra = new Float32Array(k);
  for (let p = 0; p < n; p++) if (D[p] > ra[R[p]]) { ra[R[p]] = D[p]; at[R[p]] = p; }
  return { at, ra };
}

// ---- Contornos ----
// Cada línea entre dos zonas se recorre una sola vez, de cruce a cruce, y se suaviza; las dos zonas comparten la misma,
// así que encajan sin huecos. Devuelve { linea: [{ a, b, p: [x, y, x, y…] }], de: por zona, sus anillos [[línea, sentido]…] }
function contornos(R, k, w, h) {
  const V = w + 1, z = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : R[y * w + x]);
  // Lados con borde que salen de cada vértice: 0 derecha, 1 abajo, 2 izquierda, 3 arriba
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const hay = (x, y, d) => (d === 0 ? x < w && z(x, y - 1) !== z(x, y) : d === 1 ? y < h && z(x - 1, y) !== z(x, y) : d === 2 ? x > 0 && z(x - 1, y - 1) !== z(x - 1, y) : y > 0 && z(x - 1, y - 1) !== z(x, y - 1));
  const izq = (x, y, d) => (d === 0 ? z(x, y - 1) : d === 1 ? z(x, y) : d === 2 ? z(x - 1, y) : z(x - 1, y - 1)); // zona a la izquierda al avanzar
  const der = (x, y, d) => (d === 0 ? z(x, y) : d === 1 ? z(x - 1, y) : d === 2 ? z(x - 1, y - 1) : z(x, y - 1));
  const gr = new Uint8Array(V * (h + 1)), visto = new Uint8Array(V * (h + 1));
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { let g = 0; for (let d = 0; d < 4; d++) if (hay(x, y, d)) g++; gr[y * V + x] = g; }
  const cruce = (x, y) => gr[y * V + x] > 2 || ((x === 0 || x === w) && (y === 0 || y === h)); // las esquinas de la lámina no se redondean
  const linea = [];
  const sigue = (x0, y0, d0) => {
    let x = x0, y = y0, d = d0; const p = [x, y], a = izq(x, y, d), b = der(x, y, d);
    for (;;) {
      visto[y * V + x] |= 1 << d; x += DX[d]; y += DY[d]; visto[y * V + x] |= 1 << ((d + 2) % 4); p.push(x, y);
      if (cruce(x, y) || (x === x0 && y === y0)) break;
      for (let e = 0; e < 4; e++) if (e !== (d + 2) % 4 && hay(x, y, e)) { d = e; break; }
    }
    linea.push({ a, b, p: liso(p), v0: y0 * V + x0, v1: y * V + x, marco: a < 0 || b < 0 });
  };
  for (const solo of [true, false]) for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    if (solo && !cruce(x, y)) continue;
    for (let d = 0; d < 4; d++) if (hay(x, y, d) && !(visto[y * V + x] & (1 << d))) sigue(x, y, d);
  }
  // Anillos de cada zona: se encadenan las líneas que la tienen al lado
  const sale = Array.from({ length: k }, () => new Map()), mete = (r, v, l, s) => { if (r < 0) return; const m = sale[r]; if (!m.has(v)) m.set(v, []); m.get(v).push([l, s]); };
  linea.forEach((l, i) => { mete(l.a, l.v0, i, 1); mete(l.b, l.v1, i, -1); });
  const de = sale.map((m) => {
    const an = [];
    for (const [v, l] of m) while (l.length) { const r = []; let q = v; for (;;) { const c = m.get(q); if (!c || !c.length) break; const t = c.pop(); r.push(t); q = t[1] > 0 ? linea[t[0]].v1 : linea[t[0]].v0; if (q === v) break; } an.push(r); }
    return an;
  });
  return { linea, de };
}
// Quita los escalones: media de cada punto con los de al lado, tres veces, sin mover los extremos
function liso(p) {
  const n = p.length / 2, anillo = p[0] === p[2 * n - 2] && p[1] === p[2 * n - 1] && n > 4; let A = Float32Array.from(p);
  if (n < 3) return A;
  for (let s = 0; s < 4; s++) {
    const B = A.slice();
    for (let i = 1; i < n - 1; i++) for (const q of [0, 1]) B[2 * i + q] = (A[2 * i - 2 + q] + 2 * A[2 * i + q] + A[2 * i + 2 + q]) / 4;
    if (anillo) for (const q of [0, 1]) B[q] = B[2 * n - 2 + q] = (A[2 * n - 4 + q] + 2 * A[q] + A[2 + q]) / 4;
    A = B;
  }
  return A;
}

// Las zonas demasiado finas para tocarlas se unen a la vecina más parecida
function gruesas({ R, k }, L, w, h, fina) {
  for (let v = 0; v < 40; v++) {
    const { ra } = centros(R, k, w, h), fi = [...Array(k).keys()].filter((i) => ra[i] < fina); if (!fi.length || k < 3) break;
    const { me, ve, ar } = grafo(R, k, L, w, h), a = Int32Array.from({ length: k }, (_, i) => i), usada = new Uint8Array(k);
    for (const r of fi.sort((p, q) => ar[p] - ar[q])) {
      if (usada[r]) continue; let b = -1, e0 = Infinity;
      for (const [c, l] of ve[r]) { if (usada[c]) continue; const e = (dist2(me, r, c) + 30) / l; if (e < e0) { e0 = e; b = c; } }
      if (b >= 0) { a[r] = b; usada[r] = usada[b] = 1; }
    }
    for (let p = 0; p < R.length; p++) R[p] = a[R[p]];
    ({ R, k } = trozos(R, w, h));
  }
  return { R, k };
}

// d: puntos de la imagen (RGBA) de w × h. zonas y colores: cuántos se buscan. fina: radio mínimo de una zona, en celdas
export function dibujo(d, w, h, { zonas = 120, colores = 18, fina = 1.7 } = {}) {
  const n = w * h, L0 = aLab(d, n), L = suaviza(L0, w, h, 3, 9), uno = new Float32Array(n).fill(1);
  // Trozos de partida: 40 colores, sacados de uno de cada tres puntos
  const m = Math.floor(n / 3), Q = new Float32Array(m * 3); for (let i = 0; i < m; i++) for (let q = 0; q < 3; q++) Q[i * 3 + q] = L[i * 9 + q];
  const c0 = paleta(Q, uno, m, 40, 7).c, E = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let e0 = Infinity; for (let j = 0; j < c0.length; j++) { const t = c0[j], e = (L[i * 3] - t[0]) ** 2 + (L[i * 3 + 1] - t[1]) ** 2 + (L[i * 3 + 2] - t[2]) ** 2; if (e < e0) { e0 = e; E[i] = j; } } }
  // Al quitar las zonas finas quedan menos de las pedidas: se vuelve a probar partiendo de más, hasta acercarse
  const T0 = trozos(E, w, h); let R, k, meta = Math.round(zonas * 1.35), mejor = null;
  for (let v = 0; v < 4; v++) {
    ({ R, k } = gruesas(junta(T0.R, T0.k, L, w, h, meta), L, w, h, fina));
    if (k > zonas) ({ R, k } = junta(R, k, L, w, h, zonas));
    if (!mejor || k > mejor.k) mejor = { R, k };
    if (k > zonas * .88 || meta >= T0.k) break;
    meta = Math.min(T0.k, Math.round(meta * Math.min(2.2, 1.15 * zonas / k)));
  }
  ({ R, k } = mejor);
  // Colores: los de la paleta, repartidos entre las zonas; dos vecinas del mismo color son una sola
  let g = grafo(R, k, L0, w, h), P = Float32Array.from(g.me), pe = Float32Array.from(g.ar, Math.sqrt), { lab } = paleta(P, pe, k, colores);
  const T = new Uint8Array(n); for (let p = 0; p < n; p++) T[p] = lab[R[p]];
  ({ R, k } = trozos(T, w, h));
  const col = new Uint8Array(k); for (let p = 0; p < n; p++) col[R[p]] = T[p];
  // Numerados de claro a oscuro por familias de color: vecinos en la paleta, parecidos en el dibujo
  const suma = new Map(); for (let p = 0; p < n; p++) { const s = suma.get(T[p]) || [0, 0, 0, 0, 0, 0, 0]; for (let q = 0; q < 3; q++) { s[q] += d[p * 4 + q]; s[4 + q] += L0[p * 3 + q]; } s[3]++; suma.set(T[p], s); }
  const usados = [...suma].map(([c, s]) => { const l = s[4] / s[3], a = s[5] / s[3], b = s[6] / s[3], viv = Math.hypot(a, b); return { c, rgb: [0, 1, 2].map((q) => Math.round(s[q] / s[3])), l, tono: viv < 9 ? -1 : (Math.atan2(b, a) * 180 / Math.PI + 380) % 360 }; });
  usados.sort((x, y) => (x.tono < 0 ? 0 : 1 + Math.floor(x.tono / 45)) - (y.tono < 0 ? 0 : 1 + Math.floor(y.tono / 45)) || y.l - x.l);
  const num = {}; usados.forEach((u, i) => { num[u.c] = i; });
  const { at, ra } = centros(R, k, w, h);
  return { w, h, R, n: k, num: Uint8Array.from(col, (c) => num[c]), colores: usados.map((u) => ({ rgb: u.rgb, l: u.l })), at, ra, ...contornos(R, k, w, h) };
}
