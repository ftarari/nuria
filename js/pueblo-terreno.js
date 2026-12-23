// Terreno del pueblo: parcelas, alturas, ríos y paisaje de alrededor. Solo datos y cuentas; lo dibuja pueblo-paisaje.js.
//
// El mundo mide N × N casillas y su centro es el (0, 0) de la vista 3D. En cada pueblo se guarda:
//   land:  { parcela: monedas pagadas }. Las parcelas son de 6 × 6 casillas, con índice py * NP + px. Solo se construye en ellas
//   rel:   alturas. Un carácter por punto, por filas, con un punto cada 2 casillas (K × K puntos); cada nivel son STEP unidades
//   agua:  casillas de río. El agua va siempre por la cota 0 y sus orillas también
//   via:   casillas del camino que sigue por fuera; al comprar la parcela pasan a ser calle
//   campo: { k: paisaje, s: semilla }. Con qué se hizo lo de alrededor
export const N = 144, CELL = 0.5, HALF = (N * CELL) / 2;
export const PS = 6, NP = N / PS;           // casillas por lado de una parcela y parcelas por lado del mundo
export const K = N / 2 + 1, STEP = 0.125;   // puntos de altura por lado y lo que sube cada nivel
export const WATER_Y = -0.14, BED_Y = -0.38; // superficie del agua y fondo del río
const TOP = 63, MAXD = 4;                   // nivel más alto y diferencia máxima entre dos puntos seguidos
export const TOP_HAND = 44;                 // lo más que se puede subir a mano
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const CODE = new Uint8Array(128); [...ABC].forEach((c, i) => { CODE[c.charCodeAt(0)] = i; });

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const cellX = (x) => (x + 0.5) * CELL - HALF;       // centro de una casilla
export const toCell = (v) => Math.floor((v + HALF) / CELL); // casilla de una posición
export const parcelOf = (i) => Math.floor(Math.floor(i / N) / PS) * NP + Math.floor((i % N) / PS);

// ---------------- Ruido para el paisaje ----------------
export const hash2 = (x, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi, s), hash2(xi + 1, zi, s), u), lerp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), u), v);
}
export const fbm = (x, z, s) => vnoise(x, z, s) * 0.55 + vnoise(x * 2.03, z * 2.03, s + 1) * 0.3 + vnoise(x * 4.1, z * 4.1, s + 2) * 0.15;

// ---------------- Alturas ----------------
export const FLAT = '0'.repeat(K * K);
export function readRel(s) { const H = new Uint8Array(K * K); if (typeof s === 'string' && s.length === K * K) for (let i = 0; i < H.length; i++) H[i] = CODE[s.charCodeAt(i) & 127]; return H; }
export function writeRel(H) { let s = ''; for (let i = 0; i < H.length; i++) s += ABC[H[i]]; return s; }
// Altura del terreno natural. Cada cuadro entre cuatro puntos son dos triángulos, partidos por la diagonal (0,0)-(1,1)
export function heightAt(H, x, z) {
  const u = clamp(x + HALF, 0, K - 1), v = clamp(z + HALF, 0, K - 1), i = Math.min(K - 2, Math.floor(u)), k = Math.min(K - 2, Math.floor(v)), p = k * K + i;
  const fu = u - i, fv = v - k, a = H[p], d = H[p + K + 1];
  return STEP * (fu >= fv ? a + fu * (H[p + 1] - a) + fv * (d - H[p + 1]) : a + fv * (H[p + K] - a) + fu * (d - H[p + K]));
}
export const cornerH = (H, x, y) => heightAt(H, x * CELL - HALF, y * CELL - HALF); // altura en la esquina (x, y) de la retícula

// Lo que hace falta saber del terreno de un pueblo, ya leído. Se guarda mientras el pueblo no cambie
const cache = new WeakMap();
export function terrain(t) {
  let c = cache.get(t);
  if (c && c.rel === t.rel && c.agua === t.agua && c.land === t.land) return c;
  const H = c && c.rel === t.rel ? c.H : last.rel === t.rel ? last.H : readRel(t.rel);
  last = { rel: t.rel, H };
  const wet = new Uint8Array(N * N), own = new Uint8Array(NP * NP);
  for (const i of t.agua || []) wet[i] = 1;
  for (const p in t.land) own[p] = 1;
  c = { rel: t.rel, agua: t.agua, land: t.land, H, wet, own, mine: (x, y) => x >= 0 && y >= 0 && x < N && y < N && !!own[Math.floor(y / PS) * NP + Math.floor(x / PS)] };
  cache.set(t, c); return c;
}
let last = { rel: null, H: null };

// Un edificio va llano, a la altura de su fachada (o a la media, si no tiene que dar a la calle)
export const CUT = 0.42; // desnivel que puede salvar: lo que queda por encima se excava y lo que queda por debajo lleva muro
export function footing(H, x, y, w, d, r, front) {
  let lo = 1e9, hi = -1e9, s = 0, n = 0, f = 0, m = 0;
  for (let e = 0; e <= d; e++) for (let a = 0; a <= w; a++) {
    const h = cornerH(H, x + a, y + e); lo = Math.min(lo, h); hi = Math.max(hi, h); s += h; n++;
    if ((r === 0 && e === d) || (r === 1 && a === w) || (r === 2 && e === 0) || (r === 3 && a === 0)) { f += h; m++; }
  }
  const y0 = front ? f / m : s / n;
  return { y: y0, off: Math.max(hi - y0, y0 - lo) };
}

// ---------------- Parcelas ----------------
export const parcelXY = (p) => [(p % NP) * PS, Math.floor(p / NP) * PS]; // primera casilla
const beside = (p) => { const x = p % NP, y = Math.floor(p / NP), o = []; if (x) o.push(p - 1); if (x < NP - 1) o.push(p + 1); if (y) o.push(p - NP); if (y < NP - 1) o.push(p + NP); return o; };
// Un cuadrado de n × n parcelas en el centro
export function square(n) { const o = {}, a = (NP - n) / 2; for (let y = a; y < a + n; y++) for (let x = a; x < a + n; x++) o[y * NP + x] = 0; return o; }
// Parcelas que se pueden comprar: las que tocan lo que ya se tiene (o lo que se está eligiendo)
export function frontier(own, more = []) {
  const has = (p) => own[p] || more.includes(p), out = new Set();
  for (let p = 0; p < NP * NP; p++) if (has(p)) for (const q of beside(p)) if (!has(q)) out.add(q);
  return out;
}
// De lo elegido, lo que sigue unido al pueblo (al quitar una parcela pueden quedar otras sueltas)
export function linked(own, list) {
  const left = new Set(list), out = []; let grew = true;
  while (grew) { grew = false; for (const p of left) if (beside(p).some((q) => own[q] || out.includes(q))) { out.push(p); left.delete(p); grew = true; } }
  return list.filter((p) => out.includes(p));
}

// ---------------- Paisajes ----------------
export const FIELDS = [
  { id: 'todo', name: 'Río y cerros', desc: 'La sierra, con un río que pasa cerca.' },
  { id: 'rio', name: 'Con río', desc: 'Vega llana junto al agua.' },
  { id: 'cerros', name: 'Con cerros', desc: 'Cuestas y lomas, sin río.' },
  { id: 'llano', name: 'Llano', desc: 'Todo liso, para construir sin pensar en cuestas.' },
];
export const fieldOf = (t) => FIELDS.find((f) => f.id === (t.campo && t.campo.k)) || FIELDS[0];
export const newSeed = () => 1 + Math.floor(Math.random() * 99999);

// Baja o sube los puntos libres hasta que no haya un salto mayor de MAXD con los que están fijos, ni entre ellos
function relax(H, fixed) {
  const q = []; for (let i = 0; i < H.length; i++) if (fixed[i]) q.push(i);
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % K, y = Math.floor(i / K);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= K || b >= K) continue;
      const j = b * K + a, m = dx && dy ? Math.round(MAXD * 1.4) : MAXD, v = clamp(H[j], H[i] - m, H[i] + m);
      if (v !== H[j] && !fixed[j]) { H[j] = v; q.push(j); }
    }
  }
  return H;
}
// Puntos que toca una casilla
function pointsOf(i) { const x = (i % N) >> 1, y = Math.floor(i / N) >> 1, p = y * K + x; return [p, p + 1, p + K, p + K + 1]; }

// Camino que sale del pueblo desde la casilla (x, y) hacia el borde del mundo; dir: [1, 0] o [0, 1]
function road(x, y, dir, s) {
  const out = [], horiz = dir[0] === 1, a0 = horiz ? x : y, b0 = horiz ? y : x; let b = b0;
  for (let a = a0; a < N; a++) {
    const go = clamp(Math.round(b0 + (vnoise(a * 0.09, 3.7, s) - 0.5) * 22 * smooth(a0 + 2, a0 + 22, a)), 4, N - 5);
    out.push(horiz ? b * N + a : a * N + b);
    if (a > a0 + 1) while (b !== go) { b += Math.sign(go - b); out.push(horiz ? b * N + a : a * N + b); }
  }
  return out;
}

// Hace el paisaje de lo que todavía no es del pueblo. Lo que ya es suyo (land) no se toca: ni alturas, ni agua.
// Devuelve { rel, agua, via, campo } para guardarlos en el pueblo
export function landscape(t, kind, seed) {
  const c = terrain(t), own = c.own, H = new Uint8Array(K * K), wet = new Uint8Array(N * N), fixed = new Uint8Array(K * K);
  const hills = kind === 'todo' || kind === 'cerros', river = kind === 'todo' || kind === 'rio';
  const isOwn = (i) => own[parcelOf(i)];
  for (let i = 0; i < N * N; i++) if (isOwn(i)) { if (c.wet[i]) wet[i] = 1; for (const p of pointsOf(i)) { fixed[p] = 1; H[p] = c.H[p]; } }
  const via = (t.via || []).filter((i) => !isOwn(i)), viaPts = via.filter((_, k) => k % 3 === 0).map((i) => [cellX(i % N), cellX(Math.floor(i / N))]);
  // distancia de cada punto al terreno propio (en unidades)
  const near = new Float32Array(K * K).fill(99), q = [];
  for (let i = 0; i < near.length; i++) if (fixed[i]) { near[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % K, y = Math.floor(i / K); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < K && b < K && near[b * K + a] > near[i] + 1) { near[b * K + a] = near[i] + 1; q.push(b * K + a); } }
  // cauce: baja de norte a sur por el lado donde haya más sitio
  let bed = null;
  if (river) {
    let x0 = N, x1 = -1; for (let p = 0; p < NP * NP; p++) if (own[p]) { x0 = Math.min(x0, (p % NP) * PS); x1 = Math.max(x1, (p % NP) * PS + PS); }
    const west = x0 * CELL >= 5 || x0 >= N - x1, room = west ? x0 * CELL : (N - x1) * CELL;
    if (room >= 3.5) {
      const edge = west ? x0 * CELL - HALF : x1 * CELL - HALF, sg = west ? -1 : 1, mid = edge + sg * Math.min(room / 2, 4.6 + hash2(seed, 1, 5) * 1.4), amp = Math.min(room / 2 - 1.6, 3.4);
      bed = [];
      for (let k = 0; k <= 4 * (K - 1); k++) {
        const z = k / 4 - HALF, far = smooth(6, 30, Math.abs(z));
        let x = mid + amp * (Math.sin(z * 0.21 + seed) * 0.62 + Math.sin(z * 0.093 + seed * 1.7) * 0.5) + sg * far * Math.min(room / 2, 5) * (hash2(seed, z < 0 ? 2 : 3, 5) - 0.35);
        x = west ? clamp(x, -HALF + 1.6, edge - 1.7) : clamp(x, edge + 1.7, HALF - 1.6);
        bed.push([x, z, 0.82 + 0.3 * vnoise(z * 0.2, 1, seed)]);
      }
      for (const [x, z, r] of bed) {
        const cx = toCell(x), cy = toCell(z);
        for (let y = cy - 3; y <= cy + 3; y++) for (let a = cx - 3; a <= cx + 3; a++) if (a >= 0 && y >= 0 && a < N && y < N && !isOwn(y * N + a) && Math.hypot(cellX(a) - x, cellX(y) - z) < r) wet[y * N + a] = 1;
      }
    }
  }
  if (hills) {
    // lomas de cumbre ancha, para que arriba se pueda construir
    const L = [];
    for (let n = 0; n < 260 && L.length < 15; n++) {
      const x = (hash2(n, 1, seed) * 2 - 1) * (HALF - 3), z = (hash2(n, 2, seed) * 2 - 1) * (HALF - 3), R = 6 + hash2(n, 3, seed) * 6.5;
      const p = near[Math.round(z + HALF) * K + Math.round(x + HALF)];
      if (p < 4.5 || (bed && bed.some(([a, b], k) => k % 6 === 0 && Math.hypot(a - x, b - z) < R * 0.55 + 1.2)) || viaPts.some(([a, b]) => Math.hypot(a - x, b - z) < R * 0.5) || L.some((l) => Math.hypot(l.x - x, l.z - z) < (l.R + R) * 0.62)) continue;
      L.push({ x, z, R, h: (0.24 + 0.16 * hash2(n, 4, seed)) * R, e: 0.7 + hash2(n, 5, seed) * 0.6, a: hash2(n, 6, seed) * 3.14 });
    }
    for (let k = 0; k < K; k++) for (let i = 0; i < K; i++) {
      const p = k * K + i; if (fixed[p]) continue;
      const x = i - HALF, z = k - HALF; let h = (fbm(x * 0.13, z * 0.13, seed + 40) - 0.4) * 1.5 * smooth(0, 5, near[p]);
      for (const l of L) { const dx = x - l.x, dz = z - l.z, u = dx * Math.cos(l.a) + dz * Math.sin(l.a), v = -dx * Math.sin(l.a) + dz * Math.cos(l.a), r = Math.hypot(u / l.e, v * l.e) / l.R + (vnoise(x * 0.3, z * 0.3, seed + 9) - 0.5) * 0.25; if (r < 1) h = Math.max(h, h * 0.4 + l.h * smooth(1, 0.22, r)); }
      h += 4.2 * smooth(HALF - 13, HALF, -z) * (0.55 + 0.6 * vnoise(x * 0.12, 5, seed + 3)) * smooth(2, 12, near[p]); // al norte empieza la sierra
      let v = 9; for (const [a, b] of viaPts) v = Math.min(v, Math.hypot(a - x, b - z)); h *= 0.12 + 0.88 * smooth(0.8, 5, v);
      H[p] = clamp(Math.round(h / STEP), 0, TOP);
    }
  }
  const pin = fixed.slice();
  for (let i = 0; i < N * N; i++) if (wet[i]) for (const p of pointsOf(i)) if (!fixed[p]) { H[p] = 0; pin[p] = 1; }
  relax(H, pin); settle(H, pin);
  const agua = []; for (let i = 0; i < N * N; i++) if (wet[i] && pointsOf(i).every((p) => H[p] === 0)) agua.push(i);
  return { rel: writeRel(H), agua, via, campo: { k: kind, s: seed } };
}
// Sin saltos entre puntos libres: solo baja
function settle(H, pin) {
  for (let g = 0; g < 2; g++) {
    for (let i = 0; i < H.length; i++) { if (pin[i]) continue; const x = i % K; if (x) H[i] = Math.min(H[i], H[i - 1] + MAXD); if (i >= K) H[i] = Math.min(H[i], H[i - K] + MAXD); }
    for (let i = H.length - 1; i >= 0; i--) { if (pin[i]) continue; const x = i % K; if (x < K - 1) H[i] = Math.min(H[i], H[i + 1] + MAXD); if (i < K * (K - 1)) H[i] = Math.min(H[i], H[i + K] + MAXD); }
  }
}
// Los dos caminos que salen de un pueblo recién hecho: hacia el sur y hacia el este
export const roads = (sx, sy, ex, ey, s) => [...new Set([...road(sx, sy, [0, 1], s), ...road(ex, ey, [1, 0], s + 1)])];

// ---------------- Dar forma a mano ----------------
// Cada trazo parte del terreno como estaba al empezar (t) y recibe todas las casillas por las que ha pasado el dedo.
// how: 'subir' | 'bajar' | 'allanar' | 'rio' | 'seco' · wide: pincel ancho · m: mapa de casillas
// Devuelve { rel, agua, list (casillas que cambian) } sin tocar el pueblo
export function shape(t, m, how, path, wide) {
  const c = terrain(t), H = c.H.slice(), wet = c.wet.slice(), can = (i) => c.own[parcelOf(i)], list = new Set();
  const reach = (R, fn) => { for (const i of path) { const cx = i % N, cy = Math.floor(i / N), n = Math.ceil(R); for (let y = cy - n; y <= cy + n; y++) for (let x = cx - n; x <= cx + n; x++) if (x >= 0 && y >= 0 && x < N && y < N && Math.hypot(x - cx, y - cy) <= R) fn(y * N + x); } };
  const pin = new Uint8Array(K * K);
  if (how === 'rio' || how === 'seco') {
    reach(wide ? 1.6 : 0.6, (i) => { if (!can(i) || m[i] > 0 || !!wet[i] === (how === 'rio')) return; wet[i] = how === 'rio' ? 1 : 0; list.add(i); });
    if (how === 'rio') for (const i of list) for (const p of pointsOf(i)) { H[p] = 0; pin[p] = 1; }
  } else {
    const R = wide ? 3.2 : 1.45, up = new Float32Array(K * K), first = path[0], lv = Math.round(heightAt(c.H, cellX(first % N), cellX(Math.floor(first / N))) / STEP);
    for (const i of path) {
      const px = ((i % N) + 0.5) / 2, py = (Math.floor(i / N) + 0.5) / 2;
      for (let y = Math.max(0, Math.ceil(py - R)); y <= Math.min(K - 1, py + R); y++) for (let x = Math.max(0, Math.ceil(px - R)); x <= Math.min(K - 1, px + R); x++) { const d = Math.hypot(x - px, y - py); if (d <= R) up[y * K + x] = Math.max(up[y * K + x], smooth(R * 1.15, R * 0.3, d)); }
    }
    for (let p = 0; p < up.length; p++) {
      if (!up[p]) continue; const x = p % K, y = Math.floor(p / K);
      if (![[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => c.mine((x + a) * 2, (y + b) * 2))) continue; // solo lo propio
      const n = Math.max(1, Math.round(up[p] * (wide ? 5 : 3)));
      H[p] = how === 'allanar' ? (up[p] > 0.25 ? lv : H[p]) : how === 'subir' ? Math.max(H[p], Math.min(TOP_HAND, H[p] + n)) : Math.max(0, H[p] - n);
      if (H[p] !== c.H[p]) pin[p] = 1;
    }
  }
  if (how !== 'seco') {
    relax(H, pin);
    // el agua manda: junto al río el terreno vuelve a la cota 0
    const low = new Uint8Array(K * K); let hit = false;
    for (let i = 0; i < N * N; i++) if (wet[i]) for (const p of pointsOf(i)) { low[p] = 1; if (H[p]) { H[p] = 0; hit = true; } }
    if (hit) relax(H, low);
    for (let i = 0; i < N * N; i++) if (pointsOf(i).some((p) => H[p] !== c.H[p])) list.add(i);
  }
  const agua = []; for (let i = 0; i < N * N; i++) if (wet[i]) agua.push(i);
  return { rel: writeRel(H), agua, H, list: [...list] };
}
