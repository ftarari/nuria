// El tablero de go, hecho para jugar deprisa, y el que piensa. Piensa acabando la partida miles de veces al azar desde cada jugada y
// quedándose con la que más veces gana (Monte Carlo en árbol, con las jugadas de toda la partida contando para la primera: RAVE).
// Los puntos van con un borde alrededor: p = (fila + 1) · L + columna + 1. Color 0 es un sitio, 1 es el otro; 2, vacío; 3, borde.
export class Tablero {
  constructor(n) {
    this.n = n; const L = this.L = n + 2, T = this.T = L * L; this.V = [-L, -1, 1, L]; this.D = [-L - 1, -L + 1, L - 1, L + 1];
    this.b = new Uint8Array(T).fill(3); this.puntos = []; for (let y = 1; y <= n; y++) for (let x = 1; x <= n; x++) { this.b[y * L + x] = 2; this.puntos.push(y * L + x); }
    this.jefe = new Int16Array(T); this.sig = new Int16Array(T); this.num = new Int16Array(T); // cada cadena: su jefe, un anillo con sus fichas y cuántas son
    this.lib = new Int16Array(T); this.sum = new Int32Array(T); this.cua = new Int32Array(T); // huecos que toca, contando los repetidos: cuántos, su suma y la de sus cuadrados
    this.libres = new Int16Array(T); this.donde = new Int16Array(T); this.nl = 0; for (const p of this.puntos) { this.donde[p] = this.nl; this.libres[this.nl++] = p; }
    this.ko = 0; this.pases = 0; this.presas = [0, 0];
  }
  copia(o) { for (const k of ['b', 'jefe', 'sig', 'num', 'lib', 'sum', 'cua', 'libres', 'donde']) this[k].set(o[k]); this.nl = o.nl; this.ko = o.ko; this.pases = o.pases; this.presas = [o.presas[0], o.presas[1]]; return this; }
  // ¿A la cadena de p le queda un solo hueco?
  apurada(p) { const j = this.jefe[p], l = this.lib[j]; return l * this.cua[j] === this.sum[j] * this.sum[j]; }
  hueco(p) { const j = this.jefe[p]; return this.sum[j] / this.lib[j]; } // el que le queda, si está apurada
  vale(p, c) {
    if (p === this.ko || this.b[p] !== 2) return false;
    for (let k = 0; k < 4; k++) { const q = p + this.V[k], x = this.b[q]; if (x === 2) return true; if (x < 2 && (x === c) !== this.apurada(q)) return true; }
    return false;
  }
  ojo(p, c) {
    for (let k = 0; k < 4; k++) { const x = this.b[p + this.V[k]]; if (x !== c && x !== 3) return false; }
    let m = 0, borde = 0; for (let k = 0; k < 4; k++) { const x = this.b[p + this.D[k]]; if (x === 1 - c) m++; else if (x === 3) borde = 1; }
    return m + borde < 2;
  }
  quita(p, c) { // toda la cadena de p
    let q = p, n = 0; const { b, V, jefe, lib, sum, cua, sig, libres, donde } = this;
    do { b[q] = 2; donde[q] = this.nl; libres[this.nl++] = q; n++; q = sig[q]; } while (q !== p);
    do { for (let k = 0; k < 4; k++) { const r = q + V[k]; if (b[r] < 2) { const j = jefe[r]; lib[j]++; sum[j] += q; cua[j] += q * q; } } q = sig[q]; } while (q !== p);
    this.presas[1 - c] += n; return n;
  }
  pon(p, c) {
    const { b, V, jefe, lib, sum, cua, sig, num, libres, donde } = this, o = 1 - c; this.pases = 0; this.ko = 0;
    const u = libres[--this.nl]; libres[donde[p]] = u; donde[u] = donde[p];
    b[p] = c; let j = p; jefe[p] = p; sig[p] = p; num[p] = 1; let l = 0, s = 0, q2 = 0;
    for (let k = 0; k < 4; k++) { const q = p + V[k]; if (b[q] === 2) { l++; s += q; q2 += q * q; } else if (b[q] < 2) { const h = jefe[q]; lib[h]--; sum[h] -= p; cua[h] -= p * p; } }
    lib[p] = l; sum[p] = s; cua[p] = q2;
    for (let k = 0; k < 4; k++) { const q = p + V[k]; if (b[q] !== c) continue; let h = jefe[q]; if (h === j) continue;
      if (num[h] > num[j]) { const t = h; h = j; j = t; } // la corta se une a la larga
      lib[j] += lib[h]; sum[j] += sum[h]; cua[j] += cua[h]; num[j] += num[h]; let r = h; do { jefe[r] = j; r = sig[r]; } while (r !== h); const t = sig[h]; sig[h] = sig[j]; sig[j] = t; }
    let presas = 0, una = 0; for (let k = 0; k < 4; k++) { const q = p + V[k]; if (b[q] === o && lib[jefe[q]] === 0) { presas += this.quita(q, o); una = q; } }
    if (presas === 1 && num[jefe[p]] === 1 && lib[jefe[p]] === 1) this.ko = una;
    return presas;
  }
  pasa() { this.ko = 0; this.pases++; }
}

// De quién es cada punto con todo jugado: cuenta las fichas y los huecos rodeados
const deQuien = (t, p) => { const x = t.b[p]; if (x < 2) return x; for (let k = 0; k < 4; k++) { const y = t.b[p + t.V[k]]; if (y < 2) return y; } return 2; };

// Acaba la partida al azar, sin taparse los ojos, y con dos cuidados: salvar la cadena recién amenazada y comerse la que esté a tiro
export function alAzar(t, c, dado, quien) {
  let ult = 0, pases = 0; const tope = t.puntos.length * 3;
  for (let k = 0; k < tope && pases < 2; k++) {
    let p = 0;
    if (ult) for (let z = 0; z < 4 && !p; z++) { const q = ult + t.V[z], x = t.b[q]; if (x === c && t.apurada(q) && dado(10) < 8) { const h = t.hueco(q); if (t.vale(h, c)) { let l = 0; for (let y = 0; y < 4; y++) { const r = h + t.V[y]; if (t.b[r] === 2) l++; else if (t.b[r] === c && !t.apurada(r)) l += 2; else if (t.b[r] === 1 - c && t.apurada(r)) l += 2; } if (l > 1) p = h; } } }
    if (!p && ult && t.b[ult] === 1 - c && t.apurada(ult) && dado(10) < 9) { const h = t.hueco(ult); if (t.vale(h, c)) p = h; }
    if (!p) { const n = t.nl; let i = n ? dado(n) : 0; for (let z = 0; z < n; z++, i = i + 1 === n ? 0 : i + 1) { const q = t.libres[i]; if (t.vale(q, c) && !t.ojo(q, c)) { p = q; break; } } }
    if (p) { t.pon(p, c); if (quien && quien[p] === 2) quien[p] = c; pases = 0; } else { t.pasa(); pases++; }
    ult = p; c = 1 - c;
  }
}

// Lo que queda para cada uno al acabar: { muertas: fichas sin salvación, de: dueño de cada punto (2, de nadie), puntos }
export function cuenta(t0, turno, dado, veces = 300) {
  const t = new Tablero(t0.n), suyo = new Int32Array(t.T); for (let k = 0; k < veces; k++) { t.copia(t0); alAzar(t, (turno + k) % 2, dado); for (const p of t.puntos) { const d = deQuien(t, p); if (d < 2) suyo[p] += d ? -1 : 1; } }
  const b = t0.b.slice(), muertas = [], visto = new Set();
  for (const p of t0.puntos) if (b[p] < 2 && !visto.has(p)) { const l = []; let q = p, s = 0; do { visto.add(q); l.push(q); s += suyo[q]; q = t0.sig[q]; } while (q !== p); if ((t0.b[p] ? s : -s) > .15 * veces * l.length) { muertas.push(...l); for (const r of l) b[r] = 2; } }
  const de = new Uint8Array(t.T).fill(2), puntos = [0, 0], ya = new Uint8Array(t.T);
  for (const p of t0.puntos) { if (b[p] < 2) { de[p] = b[p]; puntos[b[p]]++; continue; } if (ya[p]) continue; const l = [p]; ya[p] = 1; let toca = 0; for (const q of l) for (const v of t0.V) { const r = q + v; if (b[r] < 2) toca |= 1 << b[r]; else if (b[r] === 2 && !ya[r]) { ya[r] = 1; l.push(r); } } if (toca === 1 || toca === 2) { const c = toca - 1; for (const q of l) de[q] = c; puntos[c] += l.length; } }
  return { muertas, de, puntos, suyo };
}

// Piensa: { p } o { p: 0 } si es mejor pasar. komi: lo que se le suma al sitio 1
export function piensa(t0, c0, { komi, ms = 1500, veces = 1e9, ruido = 0, paso = false }) {
  const dado = (n) => Math.floor(Math.random() * n), t = new Tablero(t0.n), T = t.T;
  // Si ya está todo decidido, se pasa
  const ya = cuenta(t0, c0, dado, 240), util = [];
  for (const p of t0.puntos) if (t0.vale(p, c0) && !t0.ojo(p, c0)) util.push(p);
  const dudosos = util.filter((p) => Math.abs(ya.suyo[p]) < 240 * .82), dif = ya.puntos[c0] - ya.puntos[1 - c0] + (c0 ? komi : -komi);
  if (!util.length || (!dudosos.length && t0.nl < t0.puntos.length * .6)) return { p: 0 };
  void paso; void dif;
  if (ruido && Math.random() < ruido) return { p: (dudosos.length ? dudosos : util)[dado((dudosos.length ? dudosos : util).length)] };
  // El árbol, en listas: cada nodo tiene su punto, cuántas veces se ha pasado, cuántas se ha ganado, lo mismo con RAVE, y dónde están sus hijos
  const M = Math.min(700000, 4000 + Math.min(veces, 40000) * 40), P = new Int16Array(M), N = new Int32Array(M), G = new Float32Array(M), RN = new Float32Array(M), RG = new Float32Array(M), H = new Int32Array(M), K = new Int16Array(M); let m = 1;
  const n = t0.n, L = t0.L, linea = (p) => Math.min(p % L, (p / L) | 0, n + 1 - p % L, n + 1 - ((p / L) | 0));
  function abre(k, c, ult) {
    H[k] = m; let x = 0;
    for (let i = 0; i < t.nl; i++) { const p = t.libres[i]; if (!t.vale(p, c) || t.ojo(p, c)) continue; if (m >= M) break;
      // Lo que se supone antes de probar: comer y salvar es bueno; meterse donde se está apurado, malo; la orilla vacía, también
      let v = .5, come = 0, salva = 0, vacios = 0; for (let z = 0; z < 4; z++) { const q = p + t.V[z], y = t.b[q]; if (y === 2) vacios++; else if (y === 1 - c && t.apurada(q)) come += t.num[t.jefe[q]]; else if (y === c) { if (t.apurada(q)) salva += t.num[t.jefe[q]]; else vacios++; } }
      if (come) v += .2 + Math.min(.15, come * .04); if (salva && vacios > 1) v += .2; if (!come && vacios < 2) v -= .22;
      const li = linea(p); let cerca = 0; for (let z = 0; z < 4; z++) if (t.b[p + t.D[z]] < 2 || t.b[p + t.V[z]] < 2) cerca = 1; if (li === 1 && !cerca) v -= .2; else if (li > 2 && !cerca) v += .05;
      if (ult) { const d = Math.abs(p % L - ult % L) + Math.abs(((p / L) | 0) - ((ult / L) | 0)); if (d < 4) v += .08 * (4 - d) / 3; }
      P[m] = p; N[m] = 0; G[m] = 0; RN[m] = 12; RG[m] = 12 * v; H[m] = 0; m++; x++; }
    K[k] = x;
  }
  const quien = new Uint8Array(T), camino = new Int32Array(200), fin = performance.now() + ms; let v = 0;
  t.copia(t0); abre(0, c0, 0);
  for (; v < veces; v++) {
    if (!(v & 31) && performance.now() > fin) break;
    t.copia(t0); quien.fill(2); let k = 0, c = c0, d = 0; camino[d++] = 0; let ult = 0;
    while (K[k] && d < 199) {
      let mejor = -1, mx = -1; const h = H[k], f = h + K[k], raiz = Math.sqrt(Math.log(N[k] + 2)) * .12;
      for (let i = h; i < f; i++) { const ni = N[i], be = Math.sqrt(700 / (3 * ni + 700)), q = (ni ? (1 - be) * G[i] / ni : (1 - be) * .5) + be * RG[i] / RN[i] + raiz / Math.sqrt(ni + 1); if (q > mx) { mx = q; mejor = i; } }
      k = mejor; const p = P[k]; if (!t.vale(p, c)) break; t.pon(p, c); if (quien[p] === 2) quien[p] = c; camino[d++] = k; c = 1 - c; ult = p;
      if (!K[k] && !H[k]) { if (N[k] >= 3) abre(k, c, ult); break; }
    }
    alAzar(t, c, dado, quien);
    let s = -komi; for (const p of t.puntos) { const q = deQuien(t, p); if (q < 2) s += q ? -1 : 1; } const gana = s > 0 ? 0 : 1;
    let x = c0; for (let i = 0; i < d; i++) { const a = camino[i]; N[a]++; if (i && gana === 1 - x) G[a]++; // el nodo lo jugó el de antes
      if (K[a]) for (let y = H[a], f = y + K[a]; y < f; y++) if (quien[P[y]] === x) { RN[y]++; if (gana === x) RG[y]++; } x = 1 - x; }
  }
  let mejor = H[0]; for (let i = H[0]; i < H[0] + K[0]; i++) if (N[i] > N[mejor]) mejor = i;
  return { p: P[mejor], veces: v, seguro: N[mejor] ? G[mejor] / N[mejor] : 0, nodos: m };
}
