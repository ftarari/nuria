// Una casa por fuera, sobre un solar de cualquier forma. Todo sale de su planta (planos.js): las ventanas están donde hay habitación.
// lod 0: con sus huecos, rejas y balcones · 1: de lejos, lo justo
// abierta: por plantas y con los huecos de verdad, para entrar o para verla por dentro
import { Malla, CAPA, tono, mediaDe } from './malla.js';
import { recorta, fueraDe, PISO, TECHO } from './planos.js';
import { aguasHogar } from './hogar.js';
import { CAL, ZOCALO, TEJA, MADERA, CERCO } from './fachadas.js';
import { azar, areaDe, corteDe, centroDe } from './solares.js';
import { dist, clamp } from './trazado.js';

const FORJA = 0x2B2C2E, SOMBRA = 0x4A4038, PIEDRA = 0xD2C29F, PIEDRA2 = 0xBDA983, BARRO = 0xB0623E, SOLERIA = 0xB9785A, BLANCO = 0xF4F0E7;
const PEND = 0.42, ALERO = 0.34, PRETIL = 0.98;
const uni = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
export const enMuro = (P, i) => { const a = P[i], b = P[(i + 1) % P.length], d = uni(b[0] - a[0], b[1] - a[1]), n = fueraDe(a, b); return { a, d, n, L: dist(a, b), p: (u, h, v) => [a[0] + d[0] * u + n[0] * v, h, a[1] + d[1] * u + n[1] * v] }; };
// Los muros de una casa, por el orden de pl.lado: { P: contorno, i: cuál de sus lados, l: qué es }
const murosDe = (pl) => pl.muros || pl.Q.map((_, i) => ({ P: pl.Q, i, l: pl.lado[i] }));
// Desplaza cada lado hacia fuera lo que diga g(i)
function desplaza(P, g) { const n = P.length, R = []; for (let i = 0; i < n; i++) { const j = (i + n - 1) % n, a = P[j], b = P[i], c = P[(i + 1) % n], n0 = fueraDe(a, b), n1 = fueraDe(b, c), p = [a[0] + n0[0] * g(j), a[1] + n0[1] * g(j)], q = [b[0] + n1[0] * g(i), b[1] + n1[1] * g(i)]; R.push(corteDe(p, [b[0] - a[0], b[1] - a[1]], q, [c[0] - b[0], c[1] - b[1]]) || q); } return R; }

// ---------------- Tejado ----------------
// Sube desde cada fachada y baja hacia el patio; en las esquinas dobla solo. Cada paño: { P, i: alero del que sale, h(x, y) }
function aguas(pl, Q, conAlero) {
  const E = pl.lado.map((l, i) => ({ l, i })).filter((e) => e.l === 'f' || e.l === 'l').map((e) => { const a = pl.Q[e.i], b = pl.Q[(e.i + 1) % pl.Q.length], n = fueraDe(a, b); return { ...e, a, n, d: (x, y) => -((x - a[0]) * n[0] + (y - a[1]) * n[1]) }; });
  const suelta = pl.lado.includes('l'), F = suelta ? 99 : pl.nf > 1 ? 8.5 : pl.F, R = conAlero ? desplaza(Q, (i) => (pl.lado[i] === 'f' || pl.lado[i] === 'l' ? ALERO : pl.lado[i] === 't' ? 0.24 : 0)) : Q, out = [];
  const parte = (P, f) => { const r = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = f(p[0], p[1]), b = f(q[0], q[1]); if (a <= 1e-7) r.push(p); if ((a < -1e-7 && b > 1e-7) || (a > 1e-7 && b < -1e-7)) { const t = a / (a - b); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return r.filter((p, i) => dist(p, r[(i + 1) % r.length]) > 1e-4); };
  for (const e of E) { let P = R; for (const o of E) if (o !== e && P.length > 2) P = parte(P, (x, y) => e.d(x, y) - o.d(x, y)); if (P.length < 3) continue; const A = parte(P, (x, y) => e.d(x, y) - F / 2), B = suelta ? [] : parte(P, (x, y) => F / 2 - e.d(x, y)); if (A.length > 2) out.push({ P: A, e, h: (x, y) => PEND * e.d(x, y) }); if (B.length > 2) out.push({ P: B, e, h: (x, y) => PEND * (F - e.d(x, y)), atras: 1 }); }
  return { panos: out, R, F, E, alto: (x, y) => { let m = 1e9; for (const e of E) m = Math.min(m, e.d(x, y)); return PEND * Math.min(m, F - m); } };
}
function tejado(M, pl, c, H, lite) {
  const t = TEJA[c.colT || 0], G = pl.hog ? aguasHogar(pl, PEND, ALERO) : aguas(pl, pl.Q, true), g = 0.1, y0 = H + g, enLinea = (P, a, b) => { for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], n = fueraDe(p, q), d = (v) => Math.abs((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]); if (d(a) < 0.004 && d(b) < 0.004) return i; } return -1; };
  for (const f of G.panos) {
    const h = (x, y) => y0 + f.h(x, y); if (lite) M.plancha(f.P, h, mediaDe(t[1], t[2]), CAPA.teja);
    else { // a franjas, como los demás tejados del pueblo
      const d = [-f.e.n[1], f.e.n[0]], U = f.P.map((p) => p[0] * d[0] + p[1] * d[1]), a = Math.min(...U), b = Math.max(...U), w = 0.75; for (let k = Math.floor(a / w); k * w < b; k++) { let S = recorta(f.P, [d[0] * k * w, d[1] * k * w], [-d[0], -d[1]]); S = recorta(S, [d[0] * (k + 1) * w, d[1] * (k + 1) * w], d); if (S.length > 2) M.plancha(S, h, k % 2 ? t[2] : t[1], CAPA.teja); }
    }
    for (let i = 0; i < f.P.length; i++) { // cantos y caballete
      const p = f.P[i], q = f.P[(i + 1) % f.P.length], b = pl.hog ? -1 : enLinea(G.R, p, q), n = fueraDe(p, q), nn = pl.hog ? G.alero(p, q) : b >= 0 && pl.lado[b] !== 'm' ? (pl.lado[b] === 't' ? 0.24 : ALERO) : 0; if (b >= 0 || nn) { const hp = h(...p), hq = h(...q); M.quad([p[0], hp + 0.008, p[1]], [q[0], hq + 0.008, q[1]], [q[0], hq - g - 0.04, q[1]], [p[0], hp - g - 0.04, p[1]], [n[0], 0, n[1]], t[2], CAPA.cal); if (!lite && nn) { const A = [p[0] - n[0] * nn, p[1] - n[1] * nn], B = [q[0] - n[0] * nn, q[1] - n[1] * nn]; M.quad([p[0], hp - g, p[1]], [q[0], hq - g, q[1]], [B[0], H + 0.02, B[1]], [A[0], H + 0.02, A[1]], [0, -1, 0], tono(BLANCO, 0.86)); } continue; }
      if (lite || f.atras || dist(p, q) < 0.5) continue; if (pl.hog) { if (!G.caballete(f, p, q)) continue; } else { const alto = Math.abs(f.e.d(...p) - G.F / 2) < 0.01 && Math.abs(f.e.d(...q) - G.F / 2) < 0.01, lima = !alto && pl.lado.includes('l'); if (!alto && !lima) continue; } const r = uni(q[0] - p[0], q[1] - p[1]), s = [-r[1], r[0]], w = 0.13, z = 0.1, hp = h(...p), hq = h(...q), cc = tono(t[2], 0.82);
      for (const sg of [-1, 1]) M.quad([p[0], hp + z, p[1]], [q[0], hq + z, q[1]], [q[0] + s[0] * w * sg, hq - 0.02, q[1] + s[1] * w * sg], [p[0] + s[0] * w * sg, hp - 0.02, p[1] + s[1] * w * sg], [s[0] * sg, 1, s[1] * sg], cc, CAPA.teja);
    }
  }
  return G;
}
// Muro ciego hasta el tejado, con la forma del hastial
function hastial(M, f, h0, H, G, col) { const X = [0, f.L], q = (u) => { const p = f.p(u, 0, 0); return H + 0.08 + Math.max(0, G ? G.alto(p[0], p[2]) : 0); }; if (G) for (const e of G.E) { const a = e.d(f.a[0], f.a[1]), b = e.d(f.a[0] + f.d[0] * f.L, f.a[1] + f.d[1] * f.L); if ((a - G.F / 2) * (b - G.F / 2) < 0) X.push((f.L * (a - G.F / 2)) / (a - b)); } X.sort((a, b) => a - b); for (let k = 0; k < X.length - 1; k++) if (X[k + 1] - X[k] > 0.01) M.quad(f.p(X[k], h0, 0), f.p(X[k + 1], h0, 0), f.p(X[k + 1], q(X[k + 1]), 0), f.p(X[k], q(X[k]), 0), [f.n[0], 0, f.n[1]], col, CAPA.cal, { ao: h0 < 0.1 }); }

// ---------------- Muros con huecos ----------------
// Un piso de un muro: lo que queda alrededor de los huecos. H: [{ u, w, y0, y1 }]. Los trozos se solapan un poco: si no, en las juntas se ven puntitos
function paño(M, f, H, h0, h1, col, o) {
  const s = 0.006, z = h0 > 0.1 ? h0 - s : h0; let u = 0; const N = [f.n[0], 0, f.n[1]], q = (a, b, c, d) => { if (b - a > 0.004 && d - c > 0.004) M.quad(f.p(a, c, 0), f.p(b, c, 0), f.p(b, d, 0), f.p(a, d, 0), N, col, CAPA.cal, o); };
  for (const h of H.slice().sort((a, b) => a.u - b.u)) { const a = h.u - h.w / 2, b = h.u + h.w / 2; q(u, a, z, h1); q(a - s, b + s, z, h0 + h.y0); q(a - s, b + s, h0 + h.y1, h1); u = b; } q(u, f.L, z, h1);
}
function barrotes(M, f, a, b, h0, h1, v, paso = 0.125, g = 0.017) { const n = Math.max(2, Math.round((b - a) / paso)); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; M.caja(f, u - g / 2, u + g / 2, h0, h1, v - g, v, FORJA, 0, { sin: 'ab' }); } }
const barra = (M, f, a, b, h, v, g = 0.02, al = 0.035) => M.caja(f, a, b, h, h + al, v - g, v, FORJA, 0);
function carpinteria(M, f, h, b, col, r, cristal, vid) { const detras = !cristal; // marco y cristal de una ventana o de un balcón
  const a0 = h.u - h.w / 2, a1 = h.u + h.w / 2, y0 = b + h.y0, y1 = b + h.y1, m = 0.06, v0 = -r, v1 = -r + 0.05; for (const [p, q] of [[a0, a0 + m], [a1 - m, a1], [h.u - 0.035, h.u + 0.035]]) M.caja(f, p, q, y0, y1, v0, v1, col, 0, { sin: 'ab', detras }); for (const [p, q] of [[y0, y0 + m], [y1 - m, y1], ...(h.y1 - h.y0 > 1.7 ? [[y0 + 0.62, y0 + 0.68], [y0 + 1.5, y0 + 1.55]] : [[y0 + (h.y1 - h.y0) * 0.55, y0 + (h.y1 - h.y0) * 0.55 + 0.045]])]) M.caja(f, a0, a1, p, q, v0 + 0.004, v1 - 0.004, col, 0, { sin: 'l', detras });
  if (h.t !== 'ventana' && h.t !== 'cierro') { if (detras) M.quad(f.p(a0, y0, v0 + 0.012), f.p(a1, y0, v0 + 0.012), f.p(a1, y0 + 0.62, v0 + 0.012), f.p(a0, y0 + 0.62, v0 + 0.012), [-f.n[0], 0, -f.n[1]], tono(col, 0.9), 0); M.quad(f.p(a0, y0, v0 + 0.03), f.p(a1, y0, v0 + 0.03), f.p(a1, y0 + 0.62, v0 + 0.03), f.p(a0, y0 + 0.62, v0 + 0.03), [f.n[0], 0, f.n[1]], tono(col, 0.9), 0); } if (cristal) M.quad(f.p(a0, y0, v0 + 0.02), f.p(a1, y0, v0 + 0.02), f.p(a1, y1, v0 + 0.02), f.p(a0, y1, v0 + 0.02), [f.n[0], 0, f.n[1]], 0, 0, { luz: vid });
}
export function hojaPuerta(M, f, a, b, h0, h1, v, col, cristal = null) { // hoja con cuarterones, de a a b
  M.caja(f, a, b, h0, h1, v - 0.05, v, col, CAPA.madera, { detras: 1 }); const w = b - a, cl = tono(col, 1.16), hh = h1 - h0, F = cristal != null ? [[0.06, 0.34]] : [[0.06, 0.3], [0.36, 0.66], [0.72, 0.95]]; for (const [p, q] of F) { M.caja(f, a + w * 0.16, b - w * 0.16, h0 + hh * p, h0 + hh * q, v, v + 0.018, cl, CAPA.madera); M.caja(f, a + w * 0.16, b - w * 0.16, h0 + hh * p, h0 + hh * q, v - 0.068, v - 0.05, cl, CAPA.madera, { detras: 1 }); }
  if (cristal != null) M.quad(f.p(a + w * 0.16, h0 + hh * 0.42, v + 0.006), f.p(b - w * 0.16, h0 + hh * 0.42, v + 0.006), f.p(b - w * 0.16, h0 + hh * 0.93, v + 0.006), f.p(a + w * 0.16, h0 + hh * 0.93, v + 0.006), [f.n[0], 0, f.n[1]], 0, 0, { luz: cristal });
}
const maceta = (M, x, h, y, s, col) => { M.cil(x, y, h, h + 0.2 * s, 0.09 * s, 0.13 * s, 7, BARRO); M.bola(x, h + 0.34 * s, y, 0.19 * s, 0x5C7E44); if (col) for (const [a, b, d] of [[0.1, 0.1, 0.06], [-0.08, 0.14, -0.05], [0.02, 0.2, 0.02], [-0.02, 0.06, 0.13]]) M.bola(x + a * s, h + (0.34 + b) * s, y + d * s, 0.065 * s, col, 0); };
const FLOR = [0xC9333C, 0xDB6E92, 0xE8902E, 0xF2EFE6, 0xC9333C];

// Cuánto se alarga una moldura en cada punta de un muro para que doble la esquina con la del siguiente. v: lo que sobresale · todo: también con los lados que no son fachada
function esquina(pl, i, f) { const T = murosDe(pl), P = T[i].P, n = P.length, A = [-1, 1].map((v) => { const j = T.findIndex((w) => w.P === P && w.i === (T[i].i + v + n) % n), g = enMuro(P, T[j].i), c = f.d[0] * g.d[0] + f.d[1] * g.d[1]; return { l: pl.lado[j], t: Math.min(3, Math.sqrt(Math.max(0, 1 - c) / Math.max(0.02, 1 + c))) }; }); return (k, v, todo) => (A[k].l === 'f' || (todo && A[k].l === 'l') ? v * A[k].t : 0); }

// c: la casa · pl: planoDe(c). Devuelve { M } o, si va abierta, { pisos: [Malla], cubierta: Malla, puertas: [{ …hueco, base }] }
export function fuera(c, pl, { lod = 0, abierta = false } = {}) {
  const muros = murosDe(pl), lite = lod > 0, cal = CAL[c.cal || 0][1], zoc = ZOCALO[c.zoc || 0][1], mad = MADERA[c.mad || 0][1], cer = CERCO[c.cer || 0][1], H = pl.alto, piso = H / pl.pl, unica = new Malla(pl.m), pisos = pl.plantas.map(() => (abierta ? new Malla(pl.m) : unica)), arriba = abierta ? new Malla(pl.m) : unica, sem = c.sem || 1, r = (k) => azar(sem, k), ven = c.ven || 0, ao = { ao: 1 };
  let nv = 0;
  // ---- cubierta ----
  const alto = pl.azotea ? H + PRETIL : H; let G = null;
  if (!pl.azotea) G = tejado(arriba, pl, c, H, lite); else azotea(arriba, pl, c, H, lite, cal, mad, abierta);
  // ---- muros ----
  for (let i = 0; i < muros.length; i++) {
    const f = enMuro(muros[i].P, muros[i].i), l = muros[i].l, N = [f.n[0], 0, f.n[1]]; if (f.L < 0.02) continue; const X = esquina(pl, i, f);
    if (l === 'm') { if (!abierta) hastial(unica, f, 0, alto - (pl.azotea ? 0.08 : 0), G, tono(cal, 0.97)); else { for (const p of pl.plantas) paño(pisos[p.k], f, [], p.k * PISO, (p.k + 1) * PISO, tono(cal, 0.97), p.k ? {} : ao); hastial(arriba, f, H, alto - (pl.azotea ? 0.08 : 0), G, tono(cal, 0.97)); } continue; }
    if (pl.azotea) paño(arriba, f, [], H, alto, cal, {}); else M0(arriba, f, H, cal);
    const mono = lite && !abierta; if (mono) unica.quad(f.p(0, 0, 0), f.p(f.L, 0, 0), f.p(f.L, H, 0), f.p(0, H, 0), N, cal, CAPA.cal, ao);
    for (const p of pl.plantas) {
      const M = pisos[p.k], b = p.k * PISO, L = p.huecos.filter((h) => h.i === i); if (!mono) paño(M, f, L, b, b + piso, cal, p.k ? {} : ao);
      if (mono) { for (const h of L) { const a0 = h.u - h.w / 2, a1 = h.u + h.w / 2, v = 0.05, q = (y0, y1, col, o, vv = v) => M.quad(f.p(a0, b + y0, vv), f.p(a1, b + y0, vv), f.p(a1, b + y1, vv), f.p(a0, b + y1, vv), N, col, 0, o); if (h.t === 'puerta' || h.t === 'patio') q(0, h.y1, mad, {}); else if (h.t === 'arco') q(0, h.y1, SOMBRA, {}); else q(h.y0, h.y1, 0, { luz: 0.05 + azar(sem, 90 + nv++) * 0.9 }); if (h.t === 'balcon' && c.bal !== 'corrido') M.caja(f, a0 - 0.25, a1 + 0.25, b - 0.1, b + 0.95, 0, 0.5, 0x5B5B5C, 0, { sin: 'b' }); if (h.t === 'cierro') M.caja(f, a0 - 0.2, a1 + 0.2, b - 0.1, b + 2.6, 0, 0.5, mad, 0, { sin: 'b' }); } }
      else for (const h of L) hueco(M, pl, c, f, h, b, { cal, mad, cer, ven, abierta, vid: 0.05 + azar(sem, 90 + nv++) * 0.9, flor: r(40 + nv) < 0.45 ? FLOR[Math.floor(r(60 + nv) * 5)] : 0, arriba: p.k > 0 });
      if (c.bal === 'corrido' && p.k && l === 'f') { const B = L.filter((h) => h.t === 'balcon'); if (B.length) { const a0 = Math.max(0.12, Math.min(...B.map((h) => h.u)) - 0.95), a1 = Math.min(f.L - 0.12, Math.max(...B.map((h) => h.u)) + 0.95); balcon(M, f, a0, a1, b, lite); } }
      if (p.k === 0 && zoc && l !== 't') { let u = 0; const h1 = 0.86, q = (a, d) => { if (d - a > 0.05) { if (!mono) { a -= a < 0.001 ? X(0, 0.03, zoc) : 0; d += d > f.L - 0.001 ? X(1, 0.03, zoc) : 0; } if (mono) M.quad(f.p(a, 0, 0.04), f.p(d, 0, 0.04), f.p(d, h1, 0.04), f.p(a, h1, 0.04), N, zoc, CAPA.cal, ao); else M.caja(f, a, d, 0, h1, 0, 0.03, zoc, CAPA.cal, { sin: 'b', ao: 1 }); } }; for (const h of L.filter((k) => k.y0 < 0.5).sort((x, y) => x.u - y.u)) { const m = h.w / 2 + (cer || c.pta === 2 ? 0.2 : 0.03); q(u, h.u - m); u = h.u + m; } q(u, f.L); }
      if (!lite && p.k && l === 'f' && cer) M.caja(f, -X(0, 0.05), f.L + X(1, 0.05), b - 0.14, b - 0.02, 0, 0.05, cer, CAPA.cal, { sin: 'l' }); // imposta
    }
    if (l === 'f') { const col = cer || tono(cal, 0.96); if (!lite) { arriba.caja(f, -X(0, 0.09), f.L + X(1, 0.09), H - 0.26, H - 0.12, 0, 0.09, col, CAPA.cal, { sin: 'l' }); arriba.caja(f, -X(0, 0.17), f.L + X(1, 0.17), H - 0.12, H + (pl.azotea ? 0.02 : 0), 0, 0.17, col, CAPA.cal, { sin: 'l' }); } }
    if (i === 0) { const p = pl.plantas[0].huecos.find((h) => h.t === 'puerta'); if (p) { const u = clamp(p.u + (p.u < f.L / 2 ? 1 : -1) * (p.w / 2 + 0.42), 0.3, f.L - 0.3), M = pisos[0], q = f.p(u, 2.35, 0.3); M.lamps.push([...M.punto(q[0], q[1], q[2])]); // farol y número
      if (!lite) { M.caja(f, u - 0.012, u + 0.012, 2.52, 2.56, 0, 0.3, FORJA, 0); M.caja(f, u - 0.07, u + 0.07, 2.22, 2.44, 0.22, 0.36, 0, 0, { luz: 0 }); M.caja(f, u - 0.1, u + 0.1, 2.44, 2.5, 0.19, 0.39, FORJA, 0); M.caja(f, u - 0.09, u + 0.09, 1.72, 1.86, 0, 0.015, 0x3E62A0, 0); M.caja(f, u - 0.075, u + 0.075, 1.735, 1.845, 0.01, 0.018, 0xF6F3EA, 0); } } }
  }
  if (abierta) for (const p of pl.plantas) canto(pisos[p.k], pl, (p.k + 1) * PISO);
  if (pl.patio) patio(pisos[0], pl, c, lite);
  if (!pl.azotea) { const s = pl.plantas[0].salas.find((q) => q.t === 'cocina') || pl.plantas[0].salas[0], q = centroDe(s.P), h = H + G.alto(q[0], q[1]), f = { n: [0, -1], d: [1, 0], p: (u, hh, v) => [q[0] + u, hh, q[1] - v] }; if (!lite) { arriba.caja(f, -0.3, 0.3, h - 0.3, h + 0.95, -0.25, 0.25, BLANCO, CAPA.cal, { detras: 1, sin: 'b' }); arriba.caja(f, -0.38, 0.38, h + 0.95, h + 1.05, -0.33, 0.33, TEJA[c.colT || 0][2], CAPA.cal, { detras: 1 }); arriba.caja(f, -0.16, 0.16, h + 1.05, h + 1.25, -0.13, 0.13, TEJA[c.colT || 0][2], CAPA.cal, { detras: 1 }); } if (r(71) < 0.4) arriba.humo.push(arriba.punto(q[0], h + 1.35, q[1])); }
  if (!abierta) return { M: unica }; return { pisos, cubierta: arriba };
}
// Remate entre el muro y el tejado: el muro llega justo debajo del alero
function M0(M, f, H, cal) { M.quad(f.p(0, H - 0.001, 0), f.p(f.L, H - 0.001, 0), f.p(f.L, H + 0.1, 0), f.p(0, H + 0.1, 0), [f.n[0], 0, f.n[1]], cal, CAPA.cal); }
// Grueso de los muros por arriba, para cuando se quita el tejado
function canto(M, pl, h) { const n = pl.Q.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = pl.Q[i], B = pl.Q[j], g = pl.g; const dentro = (k) => { const a = enMuro(pl.Q, (k + n - 1) % n), b = enMuro(pl.Q, k), p = a.p(0, 0, -g[(k + n - 1) % n]), q = b.p(0, 0, -g[k]); const x = corteDe([p[0], p[2]], a.d, [q[0], q[2]], b.d); return x || [q[0], q[2]]; }; const D = dentro(i), C = dentro(j); M.quad([A[0], h, A[1]], [B[0], h, B[1]], [C[0], h, C[1]], [D[0], h, D[1]], [0, 1, 0], 0xFFFDF6, 0); } }

function hueco(M, pl, c, f, h, b, o) {
  const a0 = h.u - h.w / 2, a1 = h.u + h.w / 2, y0 = b + h.y0, y1 = b + h.y1, R = o.abierta ? h.g : 0.2, D = [f.d[0], 0, f.d[1]], jam = tono(o.cal, 0.95), arco = h.t === 'arco', puerta = h.t === 'puerta' || h.t === 'patio' || arco;
  M.quad(f.p(a0, y0, 0), f.p(a0, y0, -R), f.p(a0, y1, -R), f.p(a0, y1, 0), D, jam); M.quad(f.p(a1, y0, 0), f.p(a1, y0, -R), f.p(a1, y1, -R), f.p(a1, y1, 0), [-D[0], 0, -D[2]], jam); M.quad(f.p(a0, y1, 0), f.p(a1, y1, 0), f.p(a1, y1, -R), f.p(a0, y1, -R), [0, -1, 0], tono(o.cal, 0.86)); if (!puerta || !o.abierta) M.quad(f.p(a0, y0, 0), f.p(a1, y0, 0), f.p(a1, y0, -R), f.p(a0, y0, -R), [0, 1, 0], puerta ? PIEDRA : jam);
  if (o.cer && h.l === 'f' && !(h.t === 'puerta' && c.pta === 2)) { const w = 0.13, v = 0.028, z = puerta ? y0 : y0 - (h.t === 'ventana' ? 0.02 : 0); M.caja(f, a0 - w, a0, z, y1 + w, 0, v, o.cer, CAPA.cal); M.caja(f, a1, a1 + w, z, y1 + w, 0, v, o.cer, CAPA.cal); M.caja(f, a0, a1, y1, y1 + w, 0, v, o.cer, CAPA.cal, { sin: 'l' }); }
  if (arco) { // paso abierto entre el patio y la casa: se ve el fondo en sombra y, arriba, la vuelta del arco
    M.quad(f.p(a0, y0, -R), f.p(a1, y0, -R), f.p(a1, y1, -R), f.p(a0, y1, -R), [f.n[0], 0, f.n[1]], SOMBRA); const w = h.w / 2, n = 6, z = Math.min(w, 0.55), yc = y1 - z, N = [f.n[0], 0, f.n[1]];
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const p = (k / n) * 1.5708, q = ((k + 1) / n) * 1.5708, A = [h.u + s * Math.cos(p) * w, yc + Math.sin(p) * z], B = [h.u + s * Math.cos(q) * w, yc + Math.sin(q) * z]; M.quad(f.p(A[0], A[1], 0.002), f.p(B[0], B[1], 0.002), f.p(B[0], y1, 0.002), f.p(A[0], y1, 0.002), N, o.cal, CAPA.cal); }
    M.caja(f, a0 - 0.05, a1 + 0.05, b, b + 0.05, -0.02, 0.1, PIEDRA, CAPA.losa, { sin: 'b' }); return;
  }
  if (puerta) {
    const cr = c.pta === 3 && h.t === 'puerta', mont = c.pta === 1 && h.t === 'puerta', yt = mont ? y0 + 2.02 : y1; if (mont) { M.caja(f, a0, a1, yt, yt + 0.07, -0.2, -0.13, o.mad, CAPA.madera, { sin: 'l', detras: o.abierta }); if (!o.abierta) M.quad(f.p(a0, yt, -0.17), f.p(a1, yt, -0.17), f.p(a1, y1, -0.17), f.p(a0, y1, -0.17), [f.n[0], 0, f.n[1]], 0, 0, { luz: o.vid }); for (let k = 1; k < 5; k++) { const u = a0 + ((a1 - a0) * k) / 5; M.caja(f, u - 0.012, u + 0.012, yt, y1, -0.16, -0.14, o.mad, 0, { sin: 'ab' }); } }
    if (!o.abierta) { const n = h.w > 1 ? 2 : 1; for (let k = 0; k < n; k++) { const p = a0 + ((a1 - a0) * k) / n, q = a0 + ((a1 - a0) * (k + 1)) / n; hojaPuerta(M, f, p + 0.006, q - 0.006, y0, yt, -0.14, o.mad, cr ? o.vid : null); } if (n === 2) M.caja(f, h.u - 0.1, h.u - 0.05, y0 + 1.02, y0 + 1.1, -0.13, -0.09, 0xC9A227, 0); }
    M.caja(f, a0 - 0.1, a1 + 0.1, b, b + 0.06, -0.02, h.l === 'f' ? 0.22 : 0.12, PIEDRA, CAPA.losa, { sin: 'b' });
    if (h.t === 'puerta' && c.pta === 2) { const w = 0.24, v = 0.07; for (const [p, q] of [[a0 - w, a0], [a1, a1 + w]]) { M.caja(f, p, q, y0, y1 + 0.02, 0, v, PIEDRA, CAPA.sillar); M.caja(f, p - 0.03, q + 0.03, y0, y0 + 0.3, 0, v + 0.03, PIEDRA2, CAPA.sillar); M.caja(f, p - 0.03, q + 0.03, y1 - 0.08, y1 + 0.02, 0, v + 0.03, PIEDRA2, CAPA.sillar); } M.caja(f, a0 - w, a1 + w, y1 + 0.02, y1 + 0.3, 0, v, PIEDRA, CAPA.sillar); M.caja(f, a0 - w - 0.09, a1 + w + 0.09, y1 + 0.3, y1 + 0.4, 0, v + 0.1, PIEDRA2, CAPA.sillar); }
    return;
  }
  carpinteria(M, f, h, b, o.mad, o.abierta ? Math.min(0.24, R - 0.06) : 0.17, !o.abierta, o.vid);
  if (h.t === 'balcon') { if (c.bal !== 'corrido') { balcon(M, f, Math.max(0.05, a0 - 0.3), Math.min(f.L - 0.05, a1 + 0.3), b); if (o.flor) for (const s of [-1, 1]) { const q = f.p(h.u + s * (h.w / 2 + 0.12), b, 0.32); maceta(M, q[0], b + 0.02, q[2], 0.85, o.flor); } } return; }
  if (h.t === 'cierro') { const w = 0.24, p0 = Math.max(0.03, a0 - w), p1 = Math.min(f.L - 0.03, a1 + w), v = 0.52, t = b + 2.72; M.caja(f, p0 - 0.05, p1 + 0.05, b - 0.16, b + 0.02, 0, v + 0.05, PIEDRA2, CAPA.sillar); M.caja(f, p0, p1, b + 0.02, b + 0.72, 0, v, o.mad, CAPA.madera, { sin: 'b' }); M.caja(f, p0 - 0.06, p1 + 0.06, t, t + 0.12, 0, v + 0.07, o.mad, CAPA.madera);
    if (!o.abierta) M.caja(f, p0 + 0.03, p1 - 0.03, b + 0.72, t, 0, v - 0.03, 0, 0, { luz: o.vid, sin: 'ab' }); const n = 4; for (let k = 0; k <= n; k++) { const u = p0 + ((p1 - p0 - 0.05) * k) / n; M.caja(f, u, u + 0.05, b + 0.72, t, v - 0.05, v, o.mad, 0, { sin: 'ab', detras: o.abierta }); } M.caja(f, p0, p1, b + 1.95, b + 2.0, v - 0.04, v - 0.002, o.mad, 0); return; }
  // ventana
  M.caja(f, a0 - 0.08, a1 + 0.08, y0 - 0.07, y0, 0, 0.1, h.l === 't' ? jam : PIEDRA, CAPA.losa); const baja = !o.arriba && h.w > 0.7 && h.l !== 't';
  if (baja && o.ven === 0) { barrotes(M, f, a0, a1, y0, y1, 0.0); barra(M, f, a0, a1, y0 + 0.2, 0.004); barra(M, f, a0, a1, y1 - 0.32, 0.004); }
  else if (baja && o.ven === 1) { const v = 0.24, p = a0 - 0.1, q = a1 + 0.1; M.caja(f, p - 0.05, q + 0.05, y0 - 0.16, y0 - 0.04, 0, v + 0.05, o.cer || PIEDRA, CAPA.cal); M.caja(f, p - 0.05, q + 0.05, y1 + 0.06, y1 + 0.14, 0, v + 0.05, o.cer || o.cal, CAPA.cal); barrotes(M, f, p, q, y0 - 0.04, y1 + 0.06, v); for (const y of [y0 + 0.2, y1 - 0.3]) barra(M, f, p, q, y, v + 0.004); for (const u of [p, q]) for (const w of [0.07, 0.15]) M.caja(f, u - 0.008, u + 0.008, y0 - 0.04, y1 + 0.06, w, w + 0.016, FORJA, 0, { sin: 'ab' }); if (o.flor) for (const s of [-0.28, 0, 0.28]) { const g = f.p(h.u + s, 0, 0.12); maceta(M, g[0], y0 - 0.04, g[2], 0.62, o.flor); } }
  if (o.ven === 2 && h.l === 'f') for (const s of [-1, 1]) { const p = s < 0 ? a0 - h.w / 2 - 0.02 : a1 + 0.02, q = p + h.w / 2, z = Math.max(0.02, p), w = Math.min(f.L - 0.02, q); if (w - z < 0.2) continue; M.caja(f, z, w, y0, y1, 0.01, 0.05, o.mad, CAPA.madera); M.caja(f, z + 0.07, w - 0.07, y0 + 0.1, y0 + (y1 - y0) * 0.46, 0.05, 0.062, tono(o.mad, 1.15), CAPA.madera); M.caja(f, z + 0.07, w - 0.07, y0 + (y1 - y0) * 0.54, y1 - 0.1, 0.05, 0.062, tono(o.mad, 1.15), CAPA.madera); }
  if (o.arriba && o.flor && h.l === 'f' && o.ven !== 0) for (const s of [-0.26, 0.26]) { const g = f.p(h.u + s, 0, 0.09); maceta(M, g[0], y0, g[2], 0.5, o.flor); }
}
function balcon(M, f, a, b, h, lite) { const v = 0.55; if (lite) { M.caja(f, a, b, h - 0.12, h + 0.95, 0, v, 0x5B5B5C, 0, { sin: 'b' }); return; } M.caja(f, a, b, h - 0.12, h, 0, v, PIEDRA2, CAPA.sillar); M.caja(f, a + 0.05, b - 0.05, h - 0.2, h - 0.12, 0, v - 0.12, tono(PIEDRA2, 0.9), CAPA.sillar); barrotes(M, f, a + 0.03, b - 0.03, h, h + 0.98, v - 0.03, 0.13, 0.016); barra(M, f, a + 0.02, b - 0.02, h + 0.98, v - 0.02, 0.035); barra(M, f, a + 0.02, b - 0.02, h + 0.1, v - 0.025, 0.02, 0.02); for (const u of [a + 0.03, b - 0.03]) { M.caja(f, u - 0.014, u + 0.014, h + 0.98, h + 1.015, 0, v - 0.03, FORJA, 0); for (const w of [0.11, 0.22, 0.33, 0.44]) M.caja(f, u - 0.008, u + 0.008, h, h + 0.98, w, w + 0.016, FORJA, 0, { sin: 'ab' }); } }

function azotea(M, pl, c, H, lite, cal, mad, abierta) {
  const L = murosDe(pl), n = L.length, T = H + PRETIL, t = 0.2, muro = (i) => enMuro(L[i].P, L[i].i); for (const P of pl.cuerpo || [pl.Q]) M.plancha(P, H + 0.02, SOLERIA, CAPA.losa); if (lite) { for (let i = 0; i < n; i++) { const f = muro(i); M.quad(f.p(0, H, -t), f.p(f.L, H, -t), f.p(f.L, T, -t), f.p(0, T, -t), [-f.n[0], 0, -f.n[1]], tono(cal, 0.92)); M.quad(f.p(0, T, 0), f.p(f.L, T, 0), f.p(f.L, T, -t), f.p(0, T, -t), [0, 1, 0], cal); } }
  else for (let i = 0; i < n; i++) { const f = muro(i), m = pl.lado[i] !== 'm'; M.quad(f.p(0, H, -t), f.p(f.L, H, -t), f.p(f.L, T, -t), f.p(0, T, -t), [-f.n[0], 0, -f.n[1]], tono(cal, 0.95), CAPA.cal); M.caja(f, 0, f.L, T, T + 0.07, -t - 0.04, m ? 0.05 : 0, tono(cal, 0.9), CAPA.cal, { detras: 1, sin: 'l' }); }
  const e = pl.esc; if (!e) return; const x0 = e.x0 - 0.1, x1 = e.x1 + 0.1, y0 = e.y0 + 0.95, y1 = e.y1 + 0.12, h = 2.25, P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  for (let i = 0; i < 4; i++) { const f = enMuro(P, i), hu = i === 2 ? [{ u: f.L / 2, w: 0.78, y0: 0, y1: 2 }] : []; paño(M, f, lite ? [] : hu, H, H + h, cal, {}); if (i === 2) { if (lite) M.quad(f.p(0.12, H, 0.04), f.p(f.L - 0.12, H, 0.04), f.p(f.L - 0.12, H + 2, 0.04), f.p(0.12, H + 2, 0.04), [f.n[0], 0, f.n[1]], mad, 0); else if (!abierta) hojaPuerta(M, f, f.L / 2 - 0.38, f.L / 2 + 0.38, H + 0.02, H + 2, -0.03, mad); } if (abierta) { const N = [-f.n[0], 0, -f.n[1]]; if (i !== 2) M.quad(f.p(0.1, H - 0.3, -0.1), f.p(f.L - 0.1, H - 0.3, -0.1), f.p(f.L - 0.1, H + h - 0.05, -0.1), f.p(0.1, H + h - 0.05, -0.1), N, tono(cal, 0.9)); else { M.quad(f.p(0.1, H + 2, -0.1), f.p(f.L - 0.1, H + 2, -0.1), f.p(f.L - 0.1, H + h - 0.05, -0.1), f.p(0.1, H + h - 0.05, -0.1), N, tono(cal, 0.9)); } } }
  M.plancha(P.map(([x, y], i) => [x + (i === 1 || i === 2 ? 0.1 : -0.1), y + (i > 1 ? 0.1 : -0.1)]), H + h + 0.08, TEJA[c.colT || 0][1], CAPA.losa); const f = { n: [0, -1], d: [1, 0], p: (u, hh, v) => [u, hh, -v] }; M.caja(f, x0 - 0.1, x1 + 0.1, H + h, H + h + 0.08, -y1 - 0.1, -y0 + 0.1, tono(cal, 0.9), CAPA.cal, { detras: 1, sin: 'a' });
  if (lite) return; // tendedero y macetas
  const s = pl.plantas[pl.pl - 1].salas, S = s.find((q) => q.id[0] === 'A') || s[0], q = centroDe(S.P), w = Math.min(1.7, Math.sqrt(areaDe(S.P)) / 2 - 0.3); for (const u of [-w, w]) M.caja(f, q[0] + u - 0.03, q[0] + u + 0.03, H, H + 1.9, -q[1] - 0.03, -q[1] + 0.03, FORJA, 0, { detras: 1 }); M.caja(f, q[0] - w, q[0] + w, H + 1.82, H + 1.835, -q[1] - 0.006, -q[1] + 0.006, 0xEDE8DC, 0, { detras: 1 });
  const TEL = [0xFDFBF5, 0xE8EEF4, 0xF6E3D4, 0xFDFBF5], N = Math.floor((2 * w - 0.3) / 0.95); for (let i = 0; i < N; i++) { const u = q[0] - w + 0.25 + i * 0.95, k = Math.floor(azar(c.sem || 1, 200 + i) * 4), y = H + 0.75 + azar(c.sem || 1, 210 + i) * 0.4; M.caja(f, u, u + 0.78, y, H + 1.83, -q[1] - 0.012, -q[1] + 0.012, TEL[k], 0, { detras: 1 }); }
  for (let i = 0; i < 3; i++) { const g = enMuro(pl.Q, 0), p = g.p(Math.min(g.L - 0.5, 0.6 + i * 0.55), 0, -0.45); maceta(M, p[0], H + 0.02, p[2], 1, i % 2 ? 0 : FLOR[i % 5]); }
}
// Lo que se ve desde fuera de lo que hay en un patio. q: dónde
const ADORNO = {
  limonero(M, q, lite) { M.cil(q[0], q[1], 0, 1.5, 0.12, 0.08, 6, 0x6B5443, CAPA.madera); M.bola(q[0], 2.35, q[1], 1.15, 0x4F7A3C); if (!lite) { M.bola(q[0] + 0.5, 2.0, q[1] + 0.3, 0.7, 0x5C8A46); for (let i = 0; i < 9; i++) { const a = i * 2.4, z = 0.35 + azar(i, 4) * 0.5; M.bola(q[0] + Math.cos(a) * 1.1 * z, 2.35 + (azar(i, 6) - 0.3) * 1.1, q[1] + Math.sin(a) * 1.1 * z * 1.3, 0.09, 0xF0C63A, 0); } } },
  pozo(M, q, lite) { M.cil(q[0], q[1], 0, 0.85, 0.62, 0.62, 10, BLANCO, CAPA.cal, { abierto: 1 }); M.cil(q[0], q[1], 0.8, 0.86, 0.68, 0.68, 10, PIEDRA2, CAPA.sillar); if (!lite) { const f = { n: [0, -1], d: [1, 0], p: (u, hh, v) => [q[0] + u, hh, q[1] - v] }; for (const u of [-0.62, 0.62]) M.caja(f, u - 0.03, u + 0.03, 0.8, 2, -0.03, 0.03, FORJA, 0, { detras: 1 }); M.caja(f, -0.65, 0.65, 1.97, 2.03, -0.03, 0.03, FORJA, 0, { detras: 1 }); M.cil(q[0], q[1], 0.86, 0.88, 0.5, 0.5, 10, 0x22303A, 0); } },
  fuente(M, q, lite) { M.cil(q[0], q[1], 0, 0.42, 0.72, 0.72, 10, 0x5B7DA6, CAPA.cal, { abierto: 1 }); M.cil(q[0], q[1], 0.38, 0.44, 0.76, 0.76, 10, PIEDRA2, CAPA.sillar); if (lite) return; M.cil(q[0], q[1], 0.44, 0.45, 0.62, 0.62, 10, 0x7FB2C4, 0); M.cil(q[0], q[1], 0.45, 1.05, 0.1, 0.07, 7, PIEDRA, CAPA.sillar); M.cil(q[0], q[1], 1.05, 1.15, 0.12, 0.3, 9, PIEDRA, CAPA.sillar); },
  maceta(M, q, lite, i) { if (!lite) maceta(M, q[0], 0.02, q[1], 1.1, FLOR[i % 5]); },
  trepa(M, q, lite, i) { for (let k = 0; k < (lite ? 2 : 5); k++) M.bola(q[0] + (azar(i, k) - 0.5) * 0.9, 1 + k * 0.32, q[1] + (azar(i, k + 9) - 0.5) * 0.2, 0.42, k % 2 ? 0x5C7E44 : 0xB8447A); },
};
function patio(M, pl, c, lite) {
  const P = pl.patio, n = P.length, h = pl.hog ? 2.7 : 2.35, t = 0.2, pat = c.pat || 'tiestos', dentro = (i) => { const a = P[i], b = P[(i + 1) % n]; return Math.abs(a[1] - pl.F) < 0.02 && Math.abs(b[1] - pl.F) < 0.02; };
  M.plancha(P, 0.02, pat === 'limonero' ? 0xC7A67A : 0xCFBB97, CAPA.losa); const s = 1 + (azar(c.sem || 1, 77) - 0.5) * 0.02;
  for (const f of pl.tapias ? pl.tapias.map((T) => enMuro(T, 0)) : P.map((_, i) => (dentro(i) ? null : enMuro(P, i)))) { if (!f) continue; const N = [f.n[0], 0, f.n[1]]; M.quad(f.p(0, 0, 0), f.p(f.L, 0, 0), f.p(f.L, h * s, 0), f.p(0, h * s, 0), N, tono(BLANCO, 0.97), CAPA.cal, { ao: 1 }); M.quad(f.p(0, 0, -t), f.p(f.L, 0, -t), f.p(f.L, h * s, -t), f.p(0, h * s, -t), [-N[0], 0, -N[2]], BLANCO, CAPA.cal, { ao: 1 }); M.quad(f.p(0, h * s, 0), f.p(f.L, h * s, 0), f.p(f.L, h * s, -t), f.p(0, h * s, -t), [0, 1, 0], lite ? BLANCO : TEJA[c.colT || 0][1], CAPA.cal); }
  if (pl.hog) { (c.cosas || []).forEach(([k, x, y], i) => { if (ADORNO[k]) ADORNO[k](M, [x, y], lite, i); }); return; } // lo que haya puesto dentro
  const q = centroDe(P), A = areaDe(P); if (A < 7) return; if (ADORNO[pat]) ADORNO[pat](M, q, lite);
  const fondo = P.findIndex((p, i) => !dentro(i) && P[(i + 1) % n][1] > pl.F + 1 && p[1] > pl.F + 1);
  if (!lite && fondo >= 0) { const f = enMuro(P, fondo); if (f.L > 1.5) for (let i = 0; i < Math.min(6, Math.floor((f.L - 0.8) / 0.6)); i++) { const p = f.p(0.6 + i * 0.6, 0, -0.5); maceta(M, p[0], 0.02, p[2], 0.9 + azar(i, 5) * 0.4, FLOR[(i + (c.sem || 0)) % 5]); } }
}
export { FORJA, BLANCO, PIEDRA, TECHO };
