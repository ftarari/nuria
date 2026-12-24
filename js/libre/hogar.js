// «Mi casa» por fuera: el plano de la casa propia (casa-datos.js) puesto en el mismo formato que las casas a medida (planos.js).
// Así la fachada, las ventanas, el patio y el tejado son los de la casa que se amuebla por dentro.
// En la casa, x va a lo largo de la fachada, de izquierda a derecha, y y hacia el fondo; en el plano, z va hacia la calle.
import { PLANOS, MURO, TABIQUE, ALTO, huecos, todas, conBalcones } from '../casa-datos.js';
import { marcoDe, fueraDe, PISO } from './planos.js';
import { dist } from './trazado.js';

// casa-datos.js y este archivo se necesitan el uno al otro: la lista se mira al pedirla, no al cargar
const plano = (id) => PLANOS.find((p) => p.id === id), junto = (a, b) => Math.abs(a - b) < 0.5, cruza = (a, b, c, d) => Math.min(b, d) - Math.max(a, c) > 0.2;
export const hayPlano = (id) => !!plano(id);
// Lo que ocupa un plano en la calle: { w, d } en metros, con sus muros y las tapias del patio
export function solarDe(id) { const f = forma(plano(id)); return { w: f.W, d: f.D }; }
// Cómo se ve si no se ha tocado nada
export const DE_FUERA = { casita: { zoc: 1 }, corral: { zoc: 3, mad: 1 }, patio: { zoc: 4, mad: 2, ven: 1 }, casona: { zoc: 5, pta: 2, ven: 1, cer: 4 }, cortijo: { zoc: 1, cer: 2, colT: 1 }, vecina: { zoc: 3, bal: 'sueltos', mad: 1 } };
export const aspecto = (id) => ({ pl: plano(id).pl || 1, cub: 0, colT: 0, cal: 0, zoc: 0, mad: 0, pta: 0, ven: 0, bal: 'no', cer: 0, pat: 'tiestos', sem: 7, ...(DE_FUERA[id] || {}) });

// De las habitaciones del plano a la forma de la casa. Se guarda, porque no cambia
const HECHAS = new Map();
function forma(p) {
  const y = HECHAS.get(p.id); if (y) return y;
  const paso = p.paso || 0, R = todas(p).map((s) => { const k = s.k || 0, q = s.q; return { s, k, x0: q[0] - k * paso, x1: q[2] - k * paso, z0: q[1], z1: q[3] }; }), C = R.filter((r) => !r.s.cielo), pa = R.find((r) => r.s.cielo);
  const min = (L, c) => Math.min(...L.map((r) => r[c])), max = (L, c) => Math.max(...L.map((r) => r[c])), X0 = min(C, 'x0') - MURO, Z1 = max(C, 'z1') + MURO, W = max(C, 'x1') + MURO - X0, Db = Z1 - min(C, 'z0') + MURO, D = Z1 - min(R, 'z0') + MURO;
  const poli = (r) => [[r.x0 - X0, Z1 - r.z1], [r.x1 - X0, Z1 - r.z1], [r.x1 - X0, Z1 - r.z0], [r.x0 - X0, Z1 - r.z0]];
  // el patio: por qué lados tiene la casa (I, D, el fondo A; por delante, siempre) y por cuáles una tapia
  let H = null; if (pa) { const B = C.filter((r) => !r.k), v = (f) => B.some(f); H = { x0: pa.x0 - X0, x1: pa.x1 - X0, y0: Z1 - pa.z1, y1: Z1 - pa.z0, I: v((r) => junto(r.x1, pa.x0) && cruza(r.z0, r.z1, pa.z0, pa.z1)), D: v((r) => junto(r.x0, pa.x1) && cruza(r.z0, r.z1, pa.z0, pa.z1)), A: v((r) => junto(r.z1, pa.z0) && cruza(r.x0, r.x1, pa.x0, pa.x1)) }; }
  // Contorno de la casa, contra el reloj, y el del patio cerrado, al revés: así todos los muros miran hacia fuera
  const lazos = []; if (!H) lazos.push([[0, 0], [W, 0], [W, Db], [0, Db]]);
  else if (H.A) lazos.push([[0, 0], [W, 0], [W, Db], [0, Db]], [[H.x0, H.y0], [H.x0, H.y1], [H.x1, H.y1], [H.x1, H.y0]]);
  else if (!H.I && !H.D) lazos.push([[0, 0], [W, 0], [W, H.y0], [0, H.y0]]);
  else lazos.push([[0, 0], [W, 0], ...(H.D ? [[W, Db], [H.x1, Db], [H.x1, H.y0]] : [[W, H.y0]]), ...(H.I ? [[H.x0, H.y0], [H.x0, Db], [0, Db]] : [[0, H.y0]])]);
  const enPatio = (a, b) => { if (!H) return false; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, n = fueraDe(a, b); return x + n[0] * 0.1 > H.x0 && x + n[0] * 0.1 < H.x1 && y + n[1] * 0.1 > H.y0 && y + n[1] * 0.1 < H.y1; };
  const muros = []; lazos.forEach((P) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = a[1] < 0.01 && b[1] < 0.01 ? 'f' : enPatio(a, b) ? 't' : p.entre && Math.abs(a[0] - b[0]) < 0.01 ? 'm' : 'l'; muros.push({ P, i, l }); }));
  // trozos convexos en que se parte la planta, para los suelos y las azoteas
  const caja = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cuerpo = !H ? [caja(0, 0, W, Db)] : [caja(0, 0, W, H.y0), ...(H.I ? [caja(0, H.y0, H.x0, Db)] : []), ...(H.D ? [caja(H.x1, H.y0, W, Db)] : []), ...(H.A ? [caja(H.x0, H.y1, H.x1, Db)] : [])];
  // tapias: los lados del patio donde no hay casa
  const T = []; if (H && !H.A) { const xa = H.I && D < Db + 0.02 ? H.x0 : H.I ? H.x0 - MURO : 0, xb = H.D && D < Db + 0.02 ? H.x1 : H.D ? H.x1 + MURO : W; if (!H.D || D > Db + 0.02) T.push([[xb, H.D ? Db : H.y0], [xb, D]]); T.push([[xb, D], [xa, D]]); if (!H.I || D > Db + 0.02) T.push([[xa, D], [xa, H.I ? Db : H.y0]]); }
  const patio = H && caja(H.I ? H.x0 : 0, H.y0, H.D ? H.x1 : W, H.A ? H.y1 : D);
  const f = { p, R, W, D, Db, H, X0, Z1, paso, lazos, muros, cuerpo, tapias: T, patio, poli, salas: R.filter((r) => !r.s.cielo) }; HECHAS.set(p.id, f); return f;
}

// Lo mismo que planoDe (planos.js), para la casa propia. c.hog: qué plano
export function planoHogar(c) {
  const p = conBalcones(plano(c.hog), c.bal), F = forma(p), m = marcoDe(c.poly), n = p.pl || 1, g = F.muros.map((w) => (w.l === 't' && !p.entre ? TABIQUE : MURO)), lado = F.muros.map((w) => w.l), alto = n > 1 ? n * PISO : (p.alto || ALTO) + 0.25;
  const plantas = Array.from({ length: n }, (_, k) => ({ k, salas: F.salas.filter((r) => r.k === k).map((r) => ({ id: r.s.id, k, t: r.s.tipo === 'cocina' ? 'cocina' : r.s.tipo, P: F.poli(r) })), puertas: [], huecos: [] }));
  const lados = F.muros.map((w) => { const a = w.P[w.i], b = w.P[(w.i + 1) % w.P.length], l = dist(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, b, l, d, n: fueraDe(a, b) }; });
  const cielo = new Set(p.salas.filter((s) => s.cielo).map((s) => s.id));
  for (const h of huecos(p)) {
    if (h.b && !cielo.has(h.a) && !cielo.has(h.b)) continue; // las puertas de dentro no se ven
    const sala = todas(p).find((s) => s.id === (cielo.has(h.a) ? h.b : h.a)), k = sala.k || 0, x = (h.x0 + h.x1) / 2 - k * F.paso - F.X0, y = F.Z1 - (h.z0 + h.z1) / 2, w = h.eje === 'x' ? h.z1 - h.z0 : h.x1 - h.x0; let mejor = null;
    lados.forEach((e, i) => { const u = (x - e.a[0]) * e.d[0] + (y - e.a[1]) * e.d[1], v = Math.abs((x - e.a[0]) * e.n[0] + (y - e.a[1]) * e.n[1]); if (u < w / 2 - 0.01 || u > e.l - w / 2 + 0.01 || (Math.abs(e.d[0]) > 0.5) !== (h.eje === 'z') || (h.b && lado[i] !== 't')) return; if (v < 0.6 && (!mejor || v < mejor.v)) mejor = { i, u, v }; }); if (!mejor) continue;
    const e = lados[mejor.i], t = h.tipo === 'calle' ? 'puerta' : h.b && h.tipo !== 'ventana' ? (h.tipo === 'arco' ? 'arco' : 'patio') : h.tipo;
    plantas[k].huecos.push({ i: mejor.i, u: mejor.u, s: sala.id, k, c: [e.a[0] + e.d[0] * mejor.u, e.a[1] + e.d[1] * mejor.u], d: e.d, n: e.n, g: g[mejor.i], l: lado[mejor.i], t, w, y0: h.y0, y1: h.y1 });
  }
  return { m, hog: p.id, L: [[0, 0], [F.W, 0], [F.W, F.D], [0, F.D]], Q: F.lazos[0], muros: F.muros, cuerpo: F.cuerpo, tapias: F.tapias, H: F.H, Db: F.Db, lado, I: F.lazos[0], W: F.W, F: F.H ? F.H.y0 : F.Db, patio: F.patio, patioPuerta: plantas[0].huecos.some((h) => h.t === 'patio' || h.t === 'arco'), plantas, pl: n, esc: null, xp: 0, vuelto: false, alto, azotea: c.cub === 1, g, nf: 1, metros: F.salas.reduce((a, r) => a + (r.x1 - r.x0) * (r.z1 - r.z0), 0) };
}
// Del plano de la casa (x, z) al dibujo de fuera, para lo que hay en el patio
export const alPatio = (id, x, z) => { const F = forma(plano(id)); return [x - F.X0, F.Z1 - z]; };

// ---------------- El tejado, con patio en medio o a un lado ----------------
// Sube desde todos los muros, los de fuera y los del patio, así que cada punto está a la altura del muro que tiene más cerca. Se parte en
// paños convexos: primero, por el lado del patio que queda más lejos (ahí manda ese), y luego, por el alero del que sale cada uno.
export function aguasHogar(pl, PEND, ALERO, dentro = 0.24) {
  const W = pl.W, D = pl.Db, H = pl.H, S = pl.muros.filter((w) => w.l === 'm').length, O = [{ id: 0, a: [0, 0], n: [0, -1], d: (x, y) => y }, ...(S ? [] : [{ id: 1, a: [W, 0], n: [1, 0], d: (x) => W - x }, { id: 3, a: [0, 0], n: [-1, 0], d: (x) => x }]), ...(H && !H.I && !H.D ? [] : [{ id: 2, a: [0, D], n: [0, 1], d: (x, y) => D - y }])];
  const K = !H ? [] : [{ id: 10, a: [0, H.y0], n: [0, 1], d: (x, y) => H.y0 - y }, ...(H.I ? [{ id: 13, a: [H.x0, 0], n: [1, 0], d: (x) => H.x0 - x }] : []), ...(H.D ? [{ id: 11, a: [H.x1, 0], n: [-1, 0], d: (x) => x - H.x1 }] : []), ...(H.A ? [{ id: 12, a: [0, H.y1], n: [0, -1], d: (x, y) => y - H.y1 }] : [])];
  const parte = (P, f) => { const r = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = f(p[0], p[1]), b = f(q[0], q[1]); if (a <= 1e-7) r.push(p); if ((a < -1e-7 && b > 1e-7) || (a > 1e-7 && b < -1e-7)) { const t = a / (a - b); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return r.filter((p, i) => dist(p, r[(i + 1) % r.length]) > 1e-4); };
  const sx = S ? 0 : ALERO, todo = [[-sx, -ALERO], [W + sx, -ALERO], [W + sx, D + ALERO], [-sx, D + ALERO]], panos = [];
  for (const k of K.length ? K : [null]) {
    let Z = todo; if (k) { Z = parte(Z, (x, y) => -dentro - k.d(x, y)); for (const o of K) if (o !== k && Z.length > 2) Z = parte(Z, (x, y) => o.d(x, y) - k.d(x, y)); } if (Z.length < 3) continue; const L = k ? [...O, k] : O;
    for (const e of L) { let P = Z; for (const o of L) if (o !== e && P.length > 2) P = parte(P, (x, y) => e.d(x, y) - o.d(x, y)); if (P.length > 2) panos.push({ P, e, h: (x, y) => PEND * e.d(x, y) }); }
  }
  const cual = (x, y) => { let k = null; for (const o of K) if (!k || o.d(x, y) > k.d(x, y)) k = o; let e = k; for (const o of O) if (!e || o.d(x, y) < e.d(x, y)) e = o; return e; };
  // Un canto del paño f, de p a q: ¿es alero, y de cuál? Si no, ¿lleva caballete? (los dos paños bajan hacia fuera; cada uno se pone una sola vez)
  const alero = (p, q) => { const n = fueraDe(p, q); for (const o of [...O, ...K]) { const v = o.id < 10 ? ALERO : dentro; if (o.n[0] * n[0] + o.n[1] * n[1] > 0.99 && Math.abs(o.d(...p) + v) < 0.004 && Math.abs(o.d(...q) + v) < 0.004) return v; } return 0; };
  const caballete = (f, p, q) => { const n = fueraDe(p, q), x = (p[0] + q[0]) / 2 + n[0] * 0.05, y = (p[1] + q[1]) / 2 + n[1] * 0.05, o = cual(x, y); return o.id !== f.e.id && f.e.id < o.id && o.d(x, y) < f.e.d(x, y) - 1e-4; };
  return { panos, E: O, F: S ? D : 99, alto: (x, y) => PEND * Math.max(0, cual(x, y).d(x, y)), alero, caballete };
}
