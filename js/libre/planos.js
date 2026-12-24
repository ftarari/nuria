// La planta de una casa a partir de su solar, sea cual sea su forma: habitaciones, escalera, puertas y ventanas.
// De aquí salen lo de fuera (casa-fuera.js) y lo de dentro (casa-dentro.js), así que siempre coinciden.
// Medidas en metros. En la casa, x va a lo largo de la fachada, de izquierda a derecha, y y hacia el fondo; los polígonos, contra el reloj.
import { clamp, dist, haciaDentro } from './trazado.js';
import { azar, areaDe, dentroDe } from './solares.js';
import { planoHogar, hayPlano } from './hogar.js';

export const PISO = 3.15, TECHO = 2.88, TAB = 0.12; // de suelo a suelo, alto libre y grueso de los tabiques
const GR = { f: 0.42, l: 0.38, t: 0.34, m: 0.16 }; // grueso de los muros: fachada, lateral, trasera y medianera
const uni = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// ---------------- Polígonos ----------------
// Lo que queda de P al lado de la recta por a con normal n (n apunta a lo que se quita)
export function recorta(P, a, n) {
  const R = [], f = (p) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], d = f(p), e = f(q); if (d <= 1e-7) R.push(p); if ((d < -1e-7 && e > 1e-7) || (d > 1e-7 && e < -1e-7)) { const t = d / (d - e); R.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
  return R.filter((p, i) => dist(p, R[(i + 1) % R.length]) > 1e-4);
}
export const fueraDe = (a, b) => uni(b[1] - a[1], a[0] - b[0]); // normal hacia fuera del lado a → b
export const encoge = (P, g) => { let R = P; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = fueraDe(a, b), t = g(i); R = recorta(R, [a[0] - n[0] * t, a[1] - n[1] * t], n); } return R; };
const eneY = (P, y) => { let a = 1e9, b = -1e9; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] - y) * (q[1] - y) > 0) continue; const t = Math.abs(q[1] - p[1]) < 1e-9 ? 0 : (y - p[1]) / (q[1] - p[1]); for (const x of Math.abs(q[1] - p[1]) < 1e-9 ? [p[0], q[0]] : [p[0] + (q[0] - p[0]) * t]) { a = Math.min(a, x); b = Math.max(b, x); } } return [a, b]; };
const eneX = (P, x) => eneY(P.map((p) => [p[1], p[0]]), x);

// ---------------- El sitio ----------------
// De las coordenadas de la casa a las del pueblo y al revés
export function marcoDe(poly) { const o = poly[0], u = uni(poly[1][0] - o[0], poly[1][1] - o[1]), n = haciaDentro(u); return { o, u, n, a: (x, y) => [o[0] + u[0] * x + n[0] * y, o[1] + u[1] * x + n[1] * y], de: (x, z) => [(x - o[0]) * u[0] + (z - o[1]) * u[1], (x - o[0]) * n[0] + (z - o[1]) * n[1]] }; }

// c: { poly, nf, hog: si es la casa propia, qué plano (hogar.js), suelta, pl: plantas, cub: 0 teja o 1 azotea, pat: patio, bal: balcones, sem } (ver fachadas.js)
export function planoDe(c) {
  if (c.hog && hayPlano(c.hog)) return planoHogar(c);
  const m = marcoDe(c.poly), L = c.poly.map((p) => m.de(p[0], p[1])), nf = c.nf, W = L[1][0], sem = c.sem || 1;
  // cuerpo de la casa y patio: lo irregular del fondo se lo queda el patio
  let Q = L, patio = null, F = Math.max(...L.map((p) => p[1])); const hondo = F;
  if (nf === 1 && !c.suelta && c.pat !== 'no') for (const f of [8.5, 7.9, 7.3]) { const a = recorta(L, [0, f], [0, 1]), b = recorta(L, [0, f], [0, -1]); if (hondo - f > 2.1 && b.length > 2 && areaDe(b) > 9) { Q = a; patio = b; F = f; break; } }
  const lado = Q.map((a, i) => { const b = Q[(i + 1) % Q.length], en = (p, q, r) => Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / dist(p, q) < 0.01; for (let k = 0; k < nf; k++) if (en(L[k], L[k + 1], a) && en(L[k], L[k + 1], b)) return 'f'; if (c.suelta) return 'l'; return patio && Math.abs(a[1] - F) < 0.01 && Math.abs(b[1] - F) < 0.01 ? 't' : 'm'; });
  const g = (i) => GR[lado[i]], I = encoge(Q, g);
  // la entrada y la escalera van junto a la medianera que menos se tuerza hacia dentro
  let vuelto = false; if (nf === 1) { const i0 = eneY(Q, Math.min(F - 0.3, 6)), a = i0[0], b = W - i0[1]; vuelto = Math.abs(a - b) < 0.25 ? azar(sem, 3) > 0.5 : a > b; }
  const X = (p) => (vuelto ? [W - p[0], p[1]] : p), P = vuelto ? I.map(X).reverse() : I;
  const y0 = GR.f, prof = eneX(P, clamp(eneY(P, 2)[0] + 1.6, 0, 99))[1];
  let pl = clamp(c.pl || 1, 1, 3); const azotea = c.cub === 1;
  // escalera: recta, pegada al tabique, para que la medianera pueda ir torcida
  let esc = null; const quiere = pl > 1 || azotea;
  if (quiere) for (const [ini, hu, pas, anc] of [[1.4, 0.25, 0.98, 0.9], [1.25, 0.23, 0.92, 0.86], [1.15, 0.205, 0.88, 0.8]]) {
    const n = 17, l = hu * (n - 1), ys = y0 + ini, ye = ys + l; let xi = -1e9; for (let y = y0 + 0.02; y <= ye + 0.3; y += 0.4) xi = Math.max(xi, eneY(P, y)[0]); const xp = xi + pas + anc, fin = Math.min(eneX(P, xp - 0.05)[1], eneX(P, xp - anc)[1]), der = eneY(P, 2.4)[1];
    if (fin - ye < 0.78 || der - xp - TAB < 2.3) continue; esc = { x0: xp - anc, x1: xp, y0: ys, y1: ye, n, hu }; break;
  }
  if (!esc) pl = 1;
  let xp; if (esc) xp = esc.x1; else { let xi = -1e9; for (let y = y0 + 0.02; y < prof - 0.1; y += 0.4) xi = Math.max(xi, eneY(P, y)[0]); xp = xi + 1.45; if (eneY(P, 2.4)[1] - xp < 2.7) xp = xi + 1.2; }
  const R = recorta(P, [xp + TAB, 0], [-1, 0]), yr = Math.max(...R.map((p) => p[1])), T = recorta(P, [xp, 0], [1, 0]);
  const fondoR = eneX(P, xp + 0.5)[1]; let yc = y0 + (Math.min(yr, fondoR + 1.5) - y0) * 0.54; if (esc) yc = Math.min(yc, esc.y1 - 0.25); const una = yr - y0 < 4.6; if (una) yc = yr + 1;
  const Fr = una ? R : recorta(R, [0, yc], [0, 1]), Re = una ? null : recorta(R, [0, yc + TAB], [0, -1]); const anchoDe = (S, y) => { const [a, b] = eneY(S, y); return b - a; };
  const wF = anchoDe(Fr, y0 + 1.4), wR = Re && Re.length > 2 ? anchoDe(Re, yc + TAB + 1.2) : 0;
  const corta = (S, x) => [recorta(S, [x - TAB / 2, 0], [1, 0]), recorta(S, [x + TAB / 2, 0], [-1, 0])];
  const xF = wF > 7.4 ? xp + TAB + (nf > 1 ? wF * 0.44 : wF * 0.5) : null, xR = (niv) => (wR > (niv ? 5 : pl > 1 ? 6.4 : 4.4) ? xp + TAB + (niv ? wR - 2.1 : wR * 0.5) : null);
  const plantas = [];
  for (let k = 0; k < pl; k++) {
    const salas = [], puertas = [], S = (id, n, poly) => { if (!poly || poly.length < 3 || areaDe(poly) < 1.2) return null; const s = { id: `${id}${k}`, k, t: n, P: poly }; salas.push(s); return s; };
    const nom = pl === 1 ? ['entrada', 'sala', 'comedor', 'cocina', 'alcoba'] : k === 0 ? ['entrada', 'sala', 'comedor', 'cocina', wR > 8 ? 'alcoba' : 'despensa'] : ['paso', 'dormitorio', 'gabinete', 'alcoba', 'aseo'], xr = xR(k);
    const E = S('E', nom[0], T), [f1, f2] = xF ? corta(Fr, xF) : [Fr, null], A = S('A', nom[1], f1), B = f2 && S('B', pl === 1 && !xr ? 'dormitorio' : nom[2], f2); let C = null, D = null; if (Re && Re.length > 2 && areaDe(Re) > 3.5) { const [r1, r2] = xr ? corta(Re, xr) : [Re, null]; C = S('C', nom[3], r1); D = r2 && S('D', nom[4], r2); }
    const pv = (x, y, w, a, b, h = 2.08) => puertas.push({ c: [x + TAB / 2, y], v: 1, w, h, a: a.id, b: b.id }), ph = (x, y, w, a, b, h = 2.08) => puertas.push({ c: [x, y + TAB / 2], v: 0, w, h, a: a.id, b: b.id });
    if (A) pv(xp, esc ? y0 + Math.min(0.72, (esc.y0 - y0) / 2 + 0.05) : y0 + (Math.min(yc, yr) - y0) * 0.5, esc ? Math.min(0.86, esc.y0 - y0 - 0.32) : 0.9, E, A);
    if (B) pv(xF - TAB / 2, y0 + (yc - y0) * 0.62, 0.86, A, B);
    if (C) { const fin = Math.min(eneX(P, xp - 0.02)[1], eneX(P, xp + TAB + 0.02)[1]), a = Math.max(yc + TAB, esc ? esc.y1 : 0) + 0.06, b = fin - 0.06; if (b - a > 0.66) pv(xp, clamp((a + b) / 2, a + 0.43, a + 0.9), Math.min(0.84, b - a), E, C); else if (A) { const [x0, x1] = eneY(C.P, yc + TAB + 0.02); ph(clamp((x0 + x1) / 2, x0 + 0.5, x0 + 1.2), yc, 0.84, A, C); } }
    if (D) { const de = !k && pl === 1 ? (B && eneY(B.P, yc - 0.02)[0] < eneY(D.P, yc + TAB + 0.02)[1] - 0.9 ? B : A) : null, [d0, d1] = eneY(D.P, yc + TAB + 0.02); let ok = false; if (de) { const [a0, a1] = eneY(de.P, yc - 0.02), x0 = Math.max(a0, d0) + 0.12, x1 = Math.min(a1, d1) - 0.12; if (x1 - x0 > 0.8) { ph(clamp((x0 + x1) / 2, x0 + 0.42, x1 - 0.42), yc, 0.82, de, D); ok = true; } } if (!ok) { const fin = eneX(P, xr)[1], y = yc + TAB; pv(xr - TAB / 2, clamp((y + fin) / 2, y + 0.55, y + 1.3), Math.min(0.78, fin - y - 0.2), C, D); } }
    plantas.push({ k, salas, puertas, huecos: [] });
  }
  // de vuelta a las coordenadas de la casa
  if (vuelto) for (const p of plantas) { for (const s of p.salas) s.P = s.P.map(X).reverse(); for (const d of p.puertas) d.c = X(d.c); } if (vuelto && esc) { const a = W - esc.x1; esc.x1 = W - esc.x0; esc.x0 = a; }
  const xpv = vuelto ? W - xp : xp;

  // ---- Huecos a la calle y al patio ----
  // Trozo de un lado del cuerpo que le toca a una habitación: [desde, hasta], medido por fuera
  const trozo = (s, i) => { const a = Q[i], b = Q[(i + 1) % Q.length], n = fueraDe(a, b), u = uni(b[0] - a[0], b[1] - a[1]), t = g(i), l = dist(a, b); let r = null; for (let j = 0; j < s.P.length; j++) { const p = s.P[j], q = s.P[(j + 1) % s.P.length], d = (v) => (v[0] - a[0]) * n[0] + (v[1] - a[1]) * n[1] + t; if (Math.abs(d(p)) > 0.012 || Math.abs(d(q)) > 0.012) continue; const e = [p, q].map((v) => (v[0] - a[0]) * u[0] + (v[1] - a[1]) * u[1]).sort((v, w) => v - w); r = r ? [Math.min(r[0], e[0]), Math.max(r[1], e[1])] : e; } return r && [Math.max(r[0], 0.36), Math.min(r[1], l - 0.36)]; };
  const pon = (p, s, i, u, o) => { const a = Q[i], b = Q[(i + 1) % Q.length], d = uni(b[0] - a[0], b[1] - a[1]); p.huecos.push({ i, u, s: s.id, k: p.k, c: [a[0] + d[0] * u, a[1] + d[1] * u], d, n: fueraDe(a, b), g: g(i), l: lado[i], ...o }); };
  for (const p of plantas) for (const s of p.salas) for (let i = 0; i < Q.length; i++) {
    if (lado[i] === 'm') continue; const r = trozo(s, i); if (!r) continue; const len = r[1] - r[0], ent = s.id[0] === 'E', cor = p.k > 0;
    if (ent && i === 0 && !cor) { const w = Math.min(1.12, len - 0.1); pon(p, s, i, esc ? clamp(vuelto ? r[1] - w / 2 - 0.12 : r[0] + w / 2 + 0.12, r[0] + w / 2, r[1] - w / 2) : (r[0] + r[1]) / 2, { t: 'puerta', w, y0: 0, y1: 2.42 }); continue; }
    if (ent && lado[i] === 't' && !cor) { pon(p, s, i, (r[0] + r[1]) / 2, { t: 'patio', w: Math.min(0.9, len - 0.1), y0: 0, y1: 2.12 }); continue; }
    if (len < (ent ? 0.95 : 1.25)) continue; if (lado[i] === 'l' && ent && !cor) continue;
    const chico = s.t === 'aseo' || s.t === 'despensa', n = lado[i] !== 'f' ? (len > 6.4 ? 2 : 1) : len < 4.5 ? 1 : len < 7.8 ? 2 : 3;
    for (let q = 0; q < n; q++) { let u = r[0] + ((q + 0.5) * len) / n; if (ent && cor && i === 0 && plantas[0].huecos[0]) { const d0 = plantas[0].huecos.find((h) => h.t === 'puerta'); if (d0) u = d0.u; } const w = Math.min(lado[i] === 'f' ? 1.04 : chico ? 0.6 : 0.9, len - 0.12); pon(p, s, i, u, { t: 'ventana', w, y0: chico ? 1.45 : cor ? 0.92 : 0.98, y1: chico ? 2.15 : cor ? 2.3 : 2.42 }); }
  }
  // Balcones de los pisos altos
  for (const p of plantas) if (p.k) { const H = p.huecos.filter((h) => h.l === 'f'), v = c.bal || 'no'; if (v === 'no') continue; const M = H.filter((h) => h.i === 0), cen = M.slice().sort((a, b) => Math.abs(a.u - W / 2) - Math.abs(b.u - W / 2))[0]; for (const h of H) if (v === 'sueltos' || v === 'corrido' || h === cen) Object.assign(h, { t: v === 'cierro' ? 'cierro' : 'balcon', y0: 0.02, y1: 2.32 }); }
  const patioPuerta = plantas[0].huecos.some((h) => h.t === 'patio');
  return { m, L, Q, lado, I, W, F, patio, patioPuerta, plantas, pl, esc, xp: xpv, vuelto, alto: pl * PISO, azotea, g: Q.map((_, i) => g(i)), nf: lado.filter((l) => l === 'f').length };
}
// En qué habitación cae un punto de la casa
export const salaEn = (pl, x, y) => pl.salas.find((s) => dentroDe(s.P, x, y)) || null;
