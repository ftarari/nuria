// Solares a lo largo de una calle: casas pegadas unas a otras, que comparten la medianera, también en las curvas y en las esquinas.
// Medidas en metros. Un solar: { poly: [[x, z]…] empezando por la fachada, de izquierda a derecha según se mira desde la calle,
//   nf: cuántos lados dan a la calle (2 en una esquina, 3 si va achaflanada), l, s0, s1: sitio en el contorno, esq }
import { recorta, fueraDe } from './planos.js';
import { clamp, dist, mezcla, puntoEn, dirEn, normalEn, enLazo, avance, enTapaDe } from './trazado.js';

export const FONDO = 12.5, MINIMO = 5, NORMAL = 7.4; // hasta dónde llega un solar, lo menos y lo corriente de fachada
export const RAD = Math.PI / 180, AGUDA = 50 * RAD; // con menos ángulo no cabe una casa: queda una plazuela
const uni = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }, cruz = (a, b) => a[0] * b[1] - a[1] * b[0];
// Pseudoaleatorio repetible
export const azar = (n, s = 1) => { let h = Math.imul((n | 0) ^ 0x9e3779b9, 374761393) ^ Math.imul((s | 0) + 77, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const corteDe = (a, d, b, e) => { const k = cruz(d, e); if (Math.abs(k) < 1e-6) return null; const t = cruz([b[0] - a[0], b[1] - a[1]], e) / k; return [a[0] + d[0] * t, a[1] + d[1] * t]; };
export const dentroDe = (P, x, z) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
export const areaDe = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += cruz(p, q); } return a / 2; };
export const centroDe = (P) => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };
// Cuánto se meten dos polígonos convexos uno en otro (0 si solo se tocan)
export function solape(A, B) { let m = 1e9; for (const [P, O] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = uni(b[1] - a[1], a[0] - b[0]); let p0 = 1e9, p1 = -1e9, q0 = 1e9, q1 = -1e9; for (const v of P) { const d = v[0] * n[0] + v[1] * n[1]; if (d < p0) p0 = d; if (d > p1) p1 = d; } for (const v of O) { const d = v[0] * n[0] + v[1] * n[1]; if (d < q0) q0 = d; if (d > q1) q1 = d; } m = Math.min(m, Math.min(p1, q1) - Math.max(p0, q0)); if (m <= 0) return 0; } return m; }

// red: crearRed · lazos: contornos de fachada · casas: [{ poly, nf, suelta? }…]
// estorba(poly): si ahí no se puede construir por otra cosa (agua, un edificio, terreno de fuera, mucha cuesta)
export function crearSolares(red, lazos, casas, estorba = null) {
  const cajas = casas.map((c) => { const X = c.poly.map((p) => p[0]), Z = c.poly.map((p) => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; });
  // Qué trozos de cada contorno están ya ocupados: [{ s0, s1, c }]
  const puestas = new Map(lazos.map((l) => [l, []]));
  // (la casa propia no toma la forma del solar, pero si está puesta en la acera también cuenta: las de al lado se pegan a ella)
  for (const c of casas) { if (c.suelta && !c.hog) continue; const a = enLazo(lazos, ...c.poly[0], 1.2), b = enLazo(lazos, ...c.poly[c.nf], 1.2); if (!a || !b || a.l !== b.l) continue; if (avance(a.l, a.s, b.s) > 60) continue; puestas.get(a.l).push({ s0: a.s, s1: b.s, c }); }
  for (const L of puestas.values()) L.sort((a, b) => a.s0 - b.s0);
  // Hasta dónde se puede entrar desde el punto s: hasta que queda más cerca otra calle (así, los solares de dos calles nunca se pisan)
  const guardado = new Map();
  function hondo(l, s, N) {
    const P = puntoEn(l, s), e = 1.2, k0 = clamp(red.borde(P[0] + N[0] * e, P[1] + N[1] * e) / e, 0.55, 1); let t = 1.6;
    const vale = (t) => { const x = P[0] + N[0] * t, z = P[1] + N[1] * t; return red.borde(x, z) >= Math.min(k0 * t - 0.05 - t * 0.012, 12.4); };
    while (t < FONDO && vale(t + 0.5)) t += 0.5; if (t >= FONDO) return FONDO; let a = t, b = t + 0.5; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (vale(m)) a = m; else b = m; } return a;
  }
  // La medianera en s. Si ahí ya acaba una casa, es la suya
  function lado(l, s, vec) {
    if (vec) { const c = vec.c, [a, b] = vec.fin ? [c.poly[c.nf], c.poly[(c.nf + 1) % c.poly.length]] : [c.poly[0], c.poly[c.poly.length - 1]], N = uni(b[0] - a[0], b[1] - a[1]); if (N[0] * normalEn(l, s)[0] + N[1] * normalEn(l, s)[1] > 0.75) return { P: a, N, d: Math.max(dist(a, b), Math.min(hondo(l, s, N), FONDO)), v: dist(a, b) }; }
    const key = l.L.toFixed(2) + '|' + s.toFixed(3); let r = guardado.get(key); if (!r) { const N = normalEn(l, s); r = { P: puntoEn(l, s), N, d: hondo(l, s, N) }; guardado.set(key, r); } return r;
  }
  const chocan = (poly, menos) => { const X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z); return (estorba && estorba(poly)) || casas.some((c, i) => c !== menos && cajas[i][0] < x1 && cajas[i][1] > x0 && cajas[i][2] < z1 && cajas[i][3] > z0 && solape(poly, c.poly) > 0.22); };
  // Solar entre s0 y s1. va, vb: casas con las que comparte la medianera
  function solar(l, s0, s1, { va = null, vb = null, menos = null, fondo = FONDO, chaflan = 0 } = {}) {
    const W = avance(l, s0, s1), a = lado(l, s0, va), b = lado(l, s1, vb), K = l.esq.filter((e) => { const d = avance(l, s0, e.s); return d > 0.3 && d < W - 0.3; }); if (K.length > 1 || (K.length && K[0].k !== 'esq')) return null;
    const front = [a.P]; if (K.length) { const q = puntoEn(l, K[0].s); if (chaflan) front.push(mezcla(q, a.P, Math.min(0.3, chaflan / dist(q, a.P))), mezcla(q, b.P, Math.min(0.3, chaflan / dist(q, b.P)))); else front.push(q); } front.push(b.P);
    let mejor = null; for (const k of [1, 0.88, 0.76, 0.64, 0.54]) {
      let da = Math.min(a.d, fondo) * k, db = Math.min(b.d, fondo) * k, A2 = [a.P[0] + a.N[0] * da, a.P[1] + a.N[1] * da], B2 = [b.P[0] + b.N[0] * db, b.P[1] + b.N[1] * db], poly;
      const X = corteDe(a.P, a.N, b.P, b.N); // si las medianeras se cruzan antes, ahí acaba
      if (X) { const ta = (X[0] - a.P[0]) * a.N[0] + (X[1] - a.P[1]) * a.N[1], tb = (X[0] - b.P[0]) * b.N[0] + (X[1] - b.P[1]) * b.N[1]; if (ta > 0 && tb > 0 && (ta < da + 0.6 || tb < db + 0.6)) { if (K.length || dist(A2, B2) < 1.4) { A2 = B2 = X; } else { const f = clamp(Math.min(ta, tb) - 2.2, 3, 99); da = Math.min(da, f); db = Math.min(db, f); A2 = [a.P[0] + a.N[0] * da, a.P[1] + a.N[1] * da]; B2 = [b.P[0] + b.N[0] * db, b.P[1] + b.N[1] * db]; } } }
      poly = [...front, ...(dist(A2, B2) < 1.2 ? [mezcla(A2, B2, 0.5)] : [B2, A2])]; if (!convexo(poly)) { if (!K.length) continue; const m = mezcla(A2, B2, 0.5); poly = [...front, m]; if (!convexo(poly)) continue; }
      if (Math.min(da, db) < 4.6 && !K.length) break; mejor = { poly, nf: front.length - 1, l, s0, s1, esq: K.length ? K[0].a : 0 }; if (cabe(poly) && !chocan(poly, menos)) return mejor;
    }
    return null;
  }
  // Las casas que hay a un lado y a otro de s: { izq: { s, c } | null, der } con lo que falta hasta ellas
  function vecinas(l, s, menos) { let izq = null, der = null, en = null; for (const o of puestas.get(l) || []) { if (o.c === menos) continue; const W = avance(l, o.s0, o.s1), d = avance(l, o.s0, s); if (d > 0.02 && d < W - 0.02) { en = o; continue; } const a = avance(l, o.s1, s), b = avance(l, s, o.s0); if (!izq || a < izq.d) izq = { d: a, s: o.s1, c: o.c, fin: 1 }; if (!der || b < der.d) der = { d: b, s: o.s0, c: o.c, fin: 0 }; } return { izq, der, en }; }
  // Puntos por los que no se puede pasar con una casa: rincones, puntas de calle
  const topes = (l) => l.esq.filter((e) => e.k !== 'esq').map((e) => e.s);
  function hastaTope(l, s, sg) { let m = l.L; for (const t of topes(l)) { let d = sg > 0 ? avance(l, s, t) : avance(l, t, s); if (d < 1e-4) d = l.L; if (d < m) m = d; } return m; }
  // Lo que ocupa una casa de esquina a cada lado, según el ángulo
  const pata = (a) => clamp(8.6 / Math.tan(a / 2), 6.2, a < 65 * RAD ? 12.5 : 11);
  // Hueco libre alrededor de s: { a, b: hasta dónde, va, vb: vecinas o null, ta, tb: si acaba en un tope }
  function hueco(l, s, menos) {
    const v = vecinas(l, s, menos); if (v.en || enTapaDe(l, s)) return null; let a = hastaTope(l, s, -1), b = hastaTope(l, s, 1), va = null, vb = null; if (v.izq && v.izq.d <= a) { a = v.izq.d; va = v.izq; } if (v.der && v.der.d <= b) { b = v.der.d; vb = v.der; } if (a + b > l.L - 0.01) { a = Math.min(a, l.L / 2); b = Math.min(b, l.L / 2); } return { a, b, va, vb };
  }

  // ---------------- Una hilera ----------------
  // De sa a sb en el sentido del contorno, llenando lo que esté libre. rejilla: anchos de media casilla
  function hilera(l, sa, sb, { rejilla = false, semilla = 1, chaflan = 0, sentido = 1 } = {}) {
    const W = Math.min(avance(l, sa, sb), l.L - 0.01), out = [], L = puestas.get(l) || [];
    const zonas = []; { let x = 0; const oc = L.map((o) => ({ a: avance(l, sa, o.s0), w: avance(l, o.s0, o.s1), o })).flatMap((o) => (o.a + o.w > l.L + 0.02 ? [{ ...o, a: o.a - l.L }, o] : [o])).filter((o) => o.a < W && o.a + o.w > 0.02).sort((p, q) => p.a - q.a); let va = null; for (const o of oc) { if (o.a > x + 0.05) zonas.push({ a: x, b: o.a, va, vb: { c: o.o.c, fin: 0 } }); x = Math.max(x, o.a + o.w); va = { c: o.o.c, fin: 1 }; } if (x < W - 0.05) zonas.push({ a: x, b: W, va, vb: null }); }
    // las puntas del trazo se estiran hasta la vecina, el rincón o la esquina si queda poco
    if (zonas.length) {
      const z = zonas[0], u = zonas[zonas.length - 1];
      if (!z.va) { const h = hueco(l, sa + Math.min(0.03, W / 2)); if (h && h.a < 5.2) { z.a -= h.a - 0.03; z.va = h.va; z.fija = 1; } }
      if (!u.vb) { const h = hueco(l, sb - Math.min(0.03, W / 2)); if (h && h.b < 5.2) { u.b += h.b - 0.03; u.vb = h.vb; u.fijb = 1; } }
    }
    for (const z of zonas) {
      const T = topes(l).map((t) => avance(l, sa, t)).flatMap((t) => [t, t - l.L]).filter((t) => t > z.a + 0.05 && t < z.b - 0.05).sort((p, q) => p - q), xs = [z.a, ...T, z.b];
      for (let i = 0; i < xs.length - 1; i++) { const m = (xs[i] + xs[i + 1]) / 2; if (enTapaDe(l, sa + m)) continue; llena(l, sa, xs[i], xs[i + 1], { va: i ? null : z.va, vb: i < xs.length - 2 ? null : z.vb, fa: i > 0 || z.va || z.fija, fb: i < xs.length - 2 || z.vb || z.fijb }, { rejilla, semilla, chaflan, sentido }, out); }
    }
    return out;
  }
  function llena(l, o, a, b, v, op, out) {
    const E = l.esq.filter((e) => e.k === 'esq').map((e) => ({ x: avance(l, o, e.s), ...e })).flatMap((e) => [e, { ...e, x: e.x - l.L }]), dentro = E.filter((e) => e.x > a + 0.02 && e.x < b - 0.02).sort((p, q) => p.x - q.x);
    // si la hilera acaba cerca de una esquina, no se la come: se queda donde empieza la casa de la esquina, o la hace si llega a ella
    const recto = []; let x = a, va = v.va, fa = v.fa;
    for (const [i, e] of dentro.entries()) {
      if (e.a < AGUDA) { const k = Math.min(6.4 / Math.tan(e.a / 2), 24); recto.push({ a: x, b: Math.max(x, e.x - k), va, vb: null, fa, fb: 1 }); x = Math.max(x, Math.min(b, e.x + k)); va = null; fa = 1; continue; }
      let p = pata(e.a), q = p; const la = e.x - x, lb = b - e.x; if (la - p < MINIMO) { if (fa || la < p) p = la > 13.5 ? p : la; } if (lb - q < MINIMO && (v.fb || lb < q)) q = lb > 13.5 ? q : lb;
      const otra = dentro[i + 1]; if (otra && otra.x - e.x < q + pata(otra.a) + MINIMO) { const d = otra.x - e.x; q = Math.min(q, d < 7 ? d : d / 2); } // dos esquinas seguidas: se reparten lo que hay entre ellas
      if (Math.min(p, q) < 3.4 || Math.max(p, q) < 5.5) { if (!v.fb && q < 3.4) { recto.push({ a: x, b: Math.max(x, e.x - pata(e.a)), va, vb: null, fa, fb: 1 }); x = b; va = null; continue; } if (p < 3.4 && !fa) { p = pata(e.a); } else if (p < 3 || q < 3) { recto.push({ a: x, b: e.x - 0.02, va, vb: null, fa, fb: 1 }); x = Math.max(x, e.x + 0.02); va = null; fa = 1; continue; } }
      recto.push({ a: x, b: e.x - p, va, vb: null, fa, fb: 1 }); out.push({ x0: e.x - p, x1: e.x + q, esq: 1, va: e.x - p <= x + 0.05 ? va : null, vb: e.x + q >= b - 0.05 ? v.vb : null }); x = e.x + q; va = null; fa = 1;
    }
    recto.push({ a: x, b, va, vb: v.vb, fa, fb: v.fb });
    for (const r of recto) {
      const L = r.b - r.a; if (L < (r.fa && r.fb ? 3.9 : 2.4)) continue; let n = Math.max(1, Math.round(L / NORMAL)), w = [];
      if (op.rejilla && Math.abs(L / 2.5 - Math.round(L / 2.5)) < 0.05) { let q = Math.round(L / 2.5); const A = [3, 2, 3, 4, 3, 3, 2, 4]; let i = 0; while (q > 0) { let k = A[(i + op.semilla) % 8]; if (q - k < 2) k = q <= 5 ? q : q - 3; w.push(k * 2.5); q -= k; i++; } if (w.length > 1 && w[w.length - 1] < 5) { w[w.length - 2] += w.pop(); } }
      else if (r.fa && r.fb) { for (let i = 0; i < n; i++) w.push(1 + (azar(op.semilla * 31 + i, 5) - 0.5) * 0.36); const s = w.reduce((p, q) => p + q, 0); w = w.map((q) => (q * L) / s); }
      else { const v = []; let s = 0, i = 0; while (s < L - 3.4 || !v.length) { const q = NORMAL * (1 + (azar(op.semilla * 31 + i++, 5) - 0.5) * 0.36); v.push(q); s += q; } w = r.fa || !r.fb ? v : v.reverse(); if (!r.fa && r.fb) { let q = r.b - s; w.forEach((k, i) => { out.push({ x0: q, x1: q + k, va: null, vb: i === w.length - 1 ? r.vb : null }); q += k; }); continue; } if (!r.fa && op.sentido < 0) { let q = r.b; for (const k of w) { out.push({ x0: q - k, x1: q }); q -= k; } continue; } }
      let q = r.a; w.forEach((k, i) => { out.push({ x0: q, x1: q + k, va: i ? null : r.va, vb: i === w.length - 1 && r.fb ? r.vb : null }); q += k; });
    }
  }
  function enHilera(l, sa, sb, op = {}) {
    const L = hilera(l, sa, sb, op).sort((a, b) => a.x0 - b.x0), out = []; for (const h of L) { const p = solar(l, sa + h.x0, sa + h.x1, { va: h.va, vb: h.vb, chaflan: h.esq ? op.chaflan : 0 }); if (p && !out.some((o) => solape(o.poly, p.poly) > 0.22)) out.push(p); } return out;
  }

  // ---------------- Una casa suelta en la hilera ----------------
  // La que mejor cabe alrededor de un punto. ancho: el que se pide · pegar: arrimarse a la vecina que tenga cerca y no dejar huecos que no valgan
  function una(x, z, { ancho = NORMAL, pegar = true, rejilla = false, chaflan = 0, menos = null, tope = 15 } = {}) {
    const e = enLazo(lazos, x, z, tope); if (!e) return null; const { l, s } = e, h = hueco(l, s, menos); if (!h) return null; const libre = h.a + h.b; if (libre < 3.9) return null;
    const K = l.esq.filter((k) => k.k === 'esq').map((k) => { const a = avance(l, k.s, s), b = avance(l, s, k.s); return { ...k, d: Math.min(a, b), x: b < a ? b : -a }; }).filter((k) => k.x > -h.a && k.x < h.b).sort((p, q) => p.d - q.d)[0];
    if (K && K.d < 5.2 && K.a >= AGUDA) { // casa de esquina
      let p = pata(K.a), q = p; const la = K.x + h.a, lb = h.b - K.x; if (la - p < MINIMO) p = Math.min(la, 13.5); if (lb - q < MINIMO) q = Math.min(lb, 13.5); if (Math.min(p, q) > 3.3 && Math.max(p, q) > 5.5) return solar(l, s + K.x - p, s + K.x + q, { va: la - p < 0.05 ? h.va : null, vb: lb - q < 0.05 ? h.vb : null, menos, chaflan });
    }
    let A = -h.a, B = h.b, va = h.va, vb = h.vb; for (const k of l.esq) { if (k.k !== 'esq') continue; const d = avance(l, s, k.s), g = d > l.L / 2 ? d - l.L : d, m = k.a < AGUDA ? Math.min(6.4 / Math.tan(k.a / 2), 24) : 0; if (g > 0 && g - m < B) { B = g - m; vb = null; } if (g < 0 && g + m > A) { A = g + m; va = null; } }
    const L = B - A; if (L < 3.9 || A > 0.01 || B < -0.01) return null; let w = Math.min(ancho, L); if (!pegar) { const m = Math.max(A + (va ? 3 : 0), -w / 2), a = clamp(m, A, B - w), p = solar(l, s + a, s + a + w, { menos }); return p; }
    let a = -w / 2; if (rejilla) { const d = dirEn(l, s), P = puntoEn(l, s); const i = Math.abs(d[0]) > 0.999 ? 0 : Math.abs(d[1]) > 0.999 ? 1 : -1; if (i >= 0) { w = Math.max(5, Math.round(w / 2.5) * 2.5); const c = P[i] + d[i] * a; a += (Math.round(c / 2.5) * 2.5 - c) * d[i]; } }
    a = clamp(a, A, Math.max(A, B - w)); let b = a + w; if (a - A < MINIMO) a = A, b = Math.min(Math.max(b, a + w), B); if (B - b < MINIMO) { b = B; if (a - A >= MINIMO) a = Math.max(A, Math.min(a, b - w)); if (b - a > 12.5) b = a + w; } if (b - a > 13.5) b = a + w;
    return solar(l, s + a, s + b, { va: a - A < 0.03 ? va : null, vb: B - b < 0.03 ? vb : null, menos });
  }
  // Casa aislada, con cualquier orientación (a: giro). Vale si no pisa calles ni otras casas
  function suelta(x, z, a, w, d, menos) { const c = Math.cos(a), s = Math.sin(a), P = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); let ok = !chocan(P, menos); for (let i = 0; ok && i < 4; i++) for (let k = 0; ok && k < 8; k++) { const q = mezcla(P[i], P[(i + 1) % 4], k / 8); if (red.borde(q[0], q[1]) < 0.1) ok = false; } return { poly: P, nf: 1, suelta: 1, ok, a, w, d, x, z }; }
  return { puestas, solar, enHilera, una, suelta, chocan, vecinas, hueco, enLazo: (x, z, t) => enLazo(lazos, x, z, t) };
}
// Si dentro hay sitio para vivir: quitando 1,75 m por cada lado todavía queda algo, y la fachada da para una puerta y una ventana
function cabe(P) { const g = areaDe(P) > 0 ? 1 : -1; let R = P; for (let i = 0; i < P.length && R.length > 2; i++) { const n = fueraDe(P[i], P[(i + 1) % P.length]).map((v) => v * g); R = recorta(R, [P[i][0] - n[0] * 1.75, P[i][1] - n[1] * 1.75], n); } return R.length > 2 && Math.abs(areaDe(R)) > 0.5 && dist(P[0], P[1]) > 3.4; }
export function convexo(P) { const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n]; if (dist(a, b) < 0.05) return false; if (cruz([b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]) > 0.02) return false; } return true; }
