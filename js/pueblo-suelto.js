// Lo que va suelto en el pueblo, dibujado: las calles y las casas sin cuadrícula (js/libre/), tendidas sobre las cuestas del terreno.
// Lo usa js/pueblo3d.js. En unidades del pueblo (0,1 = 1 m) salvo donde se dice que va en metros.
import * as THREE from './lib/three.min.js';
import { LIBRE, sueloCasa, sueloObj, polyDe, terrain, STREETS } from './pueblo-datos.js';
import { N, CELL, HALF, heightAt, toCell } from './pueblo-terreno.js';
import { Soup } from './pueblo-paisaje.js';
import { CAPA } from './pueblo-cerca.js';
import { crearLotes } from './libre/lotes.js';
import { aGeo } from './libre/malla.js';
import { sueloCalles } from './libre/suelos.js';
import { crearRed, eje, cercaDe, aContorno, esPlaza, dist, TIPOS } from './libre/trazado.js';
import { callesViejas, casillaDe, centroCas, cajaDe, pisadas, deCalle, corta } from './libre/casillas.js';
import { crearPlazas } from './pueblo-plazas.js';
import { dentroDe, areaDe } from './libre/solares.js';

const E = 0.1;
// Triángulos que se posan en el terreno: se parten por donde el suelo hace arista, y se quitan de encima de las calles de casillas
class Tendido extends Soup {
  constructor(H, vieja) { super(); this.H = H; this.vieja = vieja; }
  tri(a, b, c, col, f = 1, own = 1) {
    const X = [a[0], b[0], c[0]], Z = [a[2], b[2], c[2]], x0 = Math.floor(Math.min(...X) + HALF), x1 = Math.ceil(Math.max(...X) + HALF), z0 = Math.floor(Math.min(...Z) + HALF), z1 = Math.ceil(Math.max(...Z) + HALF), H = this.H, W = N * CELL + 1; let llano = true, limpio = true; const h0 = H[Math.max(0, z0) * W + Math.max(0, x0)];
    for (let j = Math.max(0, z0); j <= Math.min(W - 1, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(W - 1, x1); i++) { if (H[j * W + i] !== h0) llano = false; if (limpio && i < W - 1 && j < W - 1 && this.sucia(i, j)) limpio = false; }
    if (llano && limpio) { const y = heightAt(H, a[0], a[2]); super.tri([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], [c[0], c[1] + y, c[2]], col, f, own); return; }
    for (let i = x0; i < x1; i++) {
      const T1 = corta(corta([a, b, c], -1, 0, HALF - i), 1, 0, i + 1 - HALF); if (T1.length < 3) continue;
      for (let j = z0; j < z1; j++) {
        const T2 = corta(corta(T1, 0, -1, HALF - j), 0, 1, j + 1 - HALF); if (T2.length < 3) continue; const pl = i >= 0 && j >= 0 && i < W - 1 && j < W - 1 && H[j * W + i] === H[j * W + i + 1] && H[j * W + i] === H[(j + 1) * W + i] && H[j * W + i] === H[(j + 1) * W + i + 1], k = i - j; // el cuadro tiene su arista de una esquina a la otra
        let L = pl ? [T2] : [corta(T2, 1, -1, k), corta(T2, -1, 1, -k)]; if (i >= 0 && j >= 0 && i < W - 1 && j < W - 1 && this.sucia(i, j)) { const R = []; for (const q of L) for (let u = 0; u < 4; u++) { const cx = i * 2 + (u % 2), cz = j * 2 + (u >> 1); if (this.vieja[cz * N + cx]) continue; const X0 = cx * CELL - HALF, Z0 = cz * CELL - HALF; R.push(corta(corta(corta(corta(q, -1, 0, -X0), 1, 0, X0 + CELL), 0, -1, -Z0), 0, 1, Z0 + CELL)); } L = R; }
        for (const q of L) { if (q.length < 3) continue; const v = q.map((p) => [p[0], p[1] + heightAt(H, p[0], p[2]), p[2]]); for (let u = 1; u < v.length - 1; u++) super.tri(v[0], v[u], v[u + 1], col, f, own); }
      }
    }
  }
  sucia(i, j) { const a = j * 2 * N + i * 2, V = this.vieja; return !!(V && (V[a] || V[a + 1] || V[a + N] || V[a + N + 1])); }
}

// Lo que hay de un punto al borde de una calle, o al de una plaza; dentro de la plaza, negativo
const hasta = (c, e, x, z) => (esPlaza(c) ? aContorno(e, x, z) : cercaDe(e, x, z).d - TIPOS[c.t].f);
export function crearSuelto({ grupo, calleMat, cityMat, piedraMat, fiesta = '' }) {
  const g = new THREE.Group(); grupo.add(g); const pies = new Map(); let casas = [], calles = [], red = null, T = null, tr = null, mallas = [], sig = '', ocultas = new Set(), tapa = null, corte = null, cerca = new Map(), girados = [], de = new Map(); // girados: los edificios de siempre fuera de la cuadrícula, { o, k, poly, y }; de: por qué casillas asoman
  const plazas = crearPlazas({ grupo: g, mat: cityMat, fiesta }); let vias = null; // vias: el contorno de las calles por casillas que tocan a las libres
  const lote = crearLotes({ grupo: g, mat: cityMat, pie: (c) => pies.get(c.id) }), H = (x, z) => heightAt(tr.H, x, z);
  const quita = () => { for (const m of mallas) { g.remove(m); m.geometry.dispose(); } mallas = []; };

  // t: pueblo · map: mapa de casillas. Rehace lo que haya cambiado
  function pon(t, map) {
    T = t; tr = terrain(t); casas = t.objs.filter((o) => o.L).map((o) => o.L); calles = t.calles || []; girados = t.objs.map((o, k) => (o.g == null ? null : { o, k, poly: polyDe(o), y: sueloObj(tr.H, o).y })).filter(Boolean); de = new Map(); const hay = casas.length || calles.length || girados.length; pies.clear(); if (!hay && !sig && !lote.trozos.size) { plazas.pon(t); tapa = corte = null; cerca = new Map(); return; }
    for (const c of casas) { const s = sueloCasa(tr.H, c); pies.set(c.id, { y: s.y / E, baja: s.baja / E + (s.baja > 0.004 ? 0.15 : 0), llano: s.off < 0.004 }); } lote.pon(casas, ocultas);
    const vieja = (i) => (map[i] < 0 && map[i] !== LIBRE) || (map[i] > 0 && t.objs[map[i] - 1].b === 'plaza' && t.objs[map[i] - 1].g == null), s = calles.length ? JSON.stringify([calles, t.agua, STREETS.map((k) => (t.st[k] || []).join())], (k, v) => (k === 'n' || k === 'tr' ? undefined : v)) + /* el nombre no cambia el dibujo */ t.rel + t.objs.filter((o) => o.b === 'plaza' && o.g == null).map((o) => `${o.x},${o.y},${o.r},${o.m || 0}`).join(';') : '';
    if (s !== sig) { sig = s; quita(); red = null; vias = null; if (calles.length) tiende(vieja); } const deAhora = tr; plazas.pon(t, vias, (x, z) => heightAt(deAhora.H, x, z));
    tapa = new Uint8Array(N * N); corte = new Map(); cerca = new Map();
    for (const c of casas) { const llano = pies.get(c.id).llano; for (const [i] of pisadas(c.poly)) { tapa[i] = 1; if (!cerca.has(i)) cerca.set(i, []); cerca.get(i).push(c); if (!llano) { if (!corte.has(i)) corte.set(i, []); corte.get(i).push(c); } } }
    for (const q of girados) for (const [i, p] of pisadas(q.poly)) { tapa[i] = 1; if (p > 0.02) { if (!de.has(i)) de.set(i, []); de.get(i).push(q); } if (!corte.has(i)) corte.set(i, []); corte.get(i).push(q); }
    for (const c of calles) { const e = eje(c), m = 3 + TIPOS[c.t].f, [x0, z0, x1, z1] = cajaDe(e); for (let y = Math.max(0, casillaDe(z0 - m)); y <= Math.min(N - 1, casillaDe(z1 + m)); y++) for (let x = Math.max(0, casillaDe(x0 - m)); x <= Math.min(N - 1, casillaDe(x1 + m)); x++) if (!tapa[y * N + x] && hasta(c, e, centroCas(x), centroCas(y)) < 3) tapa[y * N + x] = 1; }
  }
  function tiende(vieja) {
    const V = new Uint8Array(N * N), W = new Uint8Array(N * N); let hay = false; // las de antes que quedan cerca: la acera nueva llega hasta ellas y no las pisa
    for (const c of calles) { const e = eje(c), m = TIPOS[c.t].f + 18, [x0, z0, x1, z1] = cajaDe(e); for (let y = Math.max(0, casillaDe(z0 - m)); y <= Math.min(N - 1, casillaDe(z1 + m)); y++) for (let x = Math.max(0, casillaDe(x0 - m)); x <= Math.min(N - 1, casillaDe(x1 + m)); x++) { const i = y * N + x; if (W[i]) continue; W[i] = 1; if (vieja(i)) { V[i] = 1; hay = true; } } }
    const viejas = (vias = hay ? callesViejas((i) => V[i]) : null); red = crearRed(calles, viejas); const S = new Tendido(tr.H, hay ? V : null), { malla } = sueloCalles(calles, red, red.contornos('f'), calleMat, { sopa: S, viejas }); if (malla) { g.add(malla); mallas.push(malla); }
    const P = new Soup(); for (const c of calles) if (!esPlaza(c)) puente(P, c, V); const m = P.mesh(piedraMat); if (m) { m.castShadow = true; g.add(m); mallas.push(m); }
  }
  // Donde una calle libre pasa sobre el río: pretil a los dos lados y arcos debajo
  function puente(S, c, V) {
    const mojada = (x, z) => { const a = toCell(x), b = toCell(z); return a >= 0 && b >= 0 && a < N && b < N && !!tr.wet[b * N + a]; }; const e = eje(c); if (!deCalle(c).some((i) => tr.wet[i])) return; const f = TIPOS[c.t].f * E, col = new THREE.Color(0xD6C9AE);
    for (const l of [-1, 1]) {
      const Q = []; let s = 0; for (let i = 0; i < e.length - 1; i++) { const a = e[i], b = e[i + 1], L = dist(a, b), n = Math.max(1, Math.round(L / 0.5)), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let k = 0; k < n; k++) { const t = k / n, x = (a[0] + (b[0] - a[0]) * t) * E - u[1] * l * f, z = (a[1] + (b[1] - a[1]) * t) * E + u[0] * l * f; Q.push({ x, z, s: s + L * t, n: [-u[1] * l, u[0] * l], w: mojada(x, z) }); } s += L; }
      const lejos = Q.map((q, i) => { for (let k = -4; k <= 4; k++) if (Q[i + k] && Q[i + k].w) return true; return false; }), libre = (q) => !V[Math.min(N - 1, Math.max(0, toCell(q.z))) * N + Math.min(N - 1, Math.max(0, toCell(q.x)))] && red.borde(q.x / E, q.z / E, 'f') > -0.35;
      let i = 0; while (i < Q.length) { if (!lejos[i]) { i++; continue; } let j = i; while (j + 1 < Q.length && lejos[j + 1]) j++; const s0 = Q[i].s, L = Q[j].s - s0, ojos = Math.max(1, Math.round((L - 4) / 5)), arco = (d) => { const t = ((d - 2) / (L - 4)) * ojos, u = t - Math.floor(t); return d < 2 || d > L - 2 ? -0.33 : -0.33 + 0.26 * Math.sqrt(Math.max(0, 1 - ((2 * u - 1) / 0.86) ** 2)); };
        for (let k = i; k < j; k++) { const a = Q[k], b = Q[k + 1]; if (!libre(a) || !libre(b)) continue; const p = (q, h, o) => [q.x + q.n[0] * o, H(q.x, q.z) + h, q.z + q.n[1] * o], cara = (A, B, C, D, m) => (l > 0 ? S.quad(A, B, C, D, col, m) : S.quad(D, C, B, A, col, m)); S.capa = CAPA.sillar;
          cara(p(b, 0.1, 0.03), p(a, 0.1, 0.03), p(a, -0.03, 0.03), p(b, -0.03, 0.03), 0.95); cara(p(a, 0.1, -0.03), p(b, 0.1, -0.03), p(b, 0, -0.03), p(a, 0, -0.03), 0.9); cara(p(a, 0.1, 0.03), p(b, 0.1, 0.03), p(b, 0.1, -0.03), p(a, 0.1, -0.03), 1.05);
          const y0 = arco(a.s - s0), y1 = arco(b.s - s0); cara(p(b, -0.03, 0.03), p(a, -0.03, 0.03), p(a, y0, 0.03), p(b, y1, 0.03), 0.88); cara(p(b, y1, 0.03), p(a, y0, 0.03), p(a, y0, -0.25), p(b, y1, -0.25), 0.55); }
        for (const [q, d] of [[Q[i], 1], [Q[j], -1]]) if (libre(q)) { const p = (a, h, o) => [q.x + q.n[0] * o + -q.n[1] * a, H(q.x, q.z) + h, q.z + q.n[1] * o + q.n[0] * a], t = 0.05; for (const [A, B] of [[[-t, -t], [t, -t]], [[t, -t], [t, t]], [[t, t], [-t, t]], [[-t, t], [-t, -t]]]) S.quad(p(A[0], 0.15, A[1]), p(A[0], -0.05, A[1]), p(B[0], -0.05, B[1]), p(B[0], 0.15, B[1]), col, 0.94); S.quad(p(-t, 0.15, -t), p(t, 0.15, -t), p(t, 0.15, t), p(-t, 0.15, t), col, 1.06); void d; }
        i = j + 1; }
    }
  }

  // El sitio que queda delante de la puerta de la calle, a unos metros de ella
  function puertaDe(r, m) { const h = r.pl && r.pl.plantas[0].huecos.find((q) => q.t === 'puerta'); if (!h) return null; const p = r.pl.m.a(h.c[0], h.c[1] - m); return [p[0] * E, p[1] * E]; }
  // Ficha de una casa para la vista (como la de los demás edificios)
  const clave = (o) => 'L' + o.L.id + ':' + lote.de(o.L).f;
  function ficha(o, k) {
    const c = o.L, r = lote.de(c), [x0, z0, x1, z1] = cajaDe(c.poly), a = c.poly[0], b = c.poly[1], l = dist(a, b) || 1, w = areaDe(c.poly) > 0 ? 1 : -1, n = [((b[1] - a[1]) / l) * w, ((a[0] - b[0]) / l) * w], A = Math.atan2(n[0], n[1]), rec = { libre: true, key: clave(o), id: 'libre', o, k, x: ((x0 + x1) / 2) * E, z: ((z0 + z1) / 2) * E, w: (x1 - x0) * E, d: (z1 - z0) * E, h: r.alto * E, rad: Math.max(r.R, r.alto / 2) * E + 0.05, y: r.y * E, a: A, m: new THREE.Matrix4(), mesh: null, hide: false, frente: [((a[0] + b[0]) / 2) * E, ((a[1] + b[1]) / 2) * E], puerta: puertaDe(r, 0.7), lo: { props: [], tris: 0 } };
    rec.m.makeTranslation(rec.x, rec.y, rec.z); for (const p of r.luces || []) rec.lo.props.push({ t: 'lamp', p: [p[0] - rec.x, p[1], p[2] - rec.z], warm: false }); for (const p of r.humo || []) rec.lo.props.push({ t: 'smoke', p: [p[0] - rec.x, p[1], p[2] - rec.z] }); return rec;
  }
  // Una casa suelta de su zona, con el origen en su centro, para animarla
  function sola(rec) { const r = lote.de(rec.o.L), q = aGeo([lote.fina(r)]); q.translate(-rec.x, -rec.y, -rec.z); const m = new THREE.Mesh(q, cityMat); m.castShadow = m.receiveShadow = true; return m; }
  function oculta(S) { if (S.size === ocultas.size && [...S].every((k) => ocultas.has(k))) return; ocultas = S; lote.pon(casas, ocultas); }
  // La casa que hay en un punto
  const casaEn = (x, z) => { const L = cerca.get(toCell(z) * N + toCell(x)); return (L && L.find((c) => dentroDe(c.poly, x / E, z / E))) || null; };
  // El edificio girado que hay en un punto: { o, k, poly, y }
  const giradoEn = (x, z) => { const L = de.get(toCell(z) * N + toCell(x)); return (L && L.find((q) => dentroDe(q.poly, x / E, z / E))) || null; };
  // Hasta dónde llega un rayo antes de dar con la casa c, o -1. O, d: origen y dirección
  function choca(O, d, c, extra = 0) {
    const r = lote.de(c), gx = r.q[0] * E - O[0], gz = r.q[1] * E - O[2], gt = Math.max(0, gx * d[0] + gz * d[2]) / (d[0] * d[0] + d[2] * d[2] || 1); if (Math.hypot(gx - d[0] * gt, gz - d[2] * gt) > r.R * E) return -1; let a = 0, b = 1e9;
    const lado = (n, k) => { const v = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], s = k - (n[0] * O[0] + n[1] * O[1] + n[2] * O[2]); if (Math.abs(v) < 1e-9) { if (s < 0) b = -1; return; } const t = s / v; if (v > 0) b = Math.min(b, t); else a = Math.max(a, t); };
    lado([0, 1, 0], (r.y + (r.pl && !r.pl.azotea ? r.pl.alto + 0.9 : r.alto) + extra) * E); lado([0, -1, 0], -r.y * E + 0.3); const P = c.poly, w = areaDe(P) > 0 ? 1 : -1; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], n = [(q[1] - p[1]) * w, 0, (p[0] - q[0]) * w]; lado(n, (n[0] * p[0] + n[2] * p[1]) * E); } return a < b ? a : -1;
  }
  return {
    grupo: g, lote, plazas, pon, ficha, clave, sola, oculta, casaEn, choca, pies,
    get hay() { return casas.length > 0; }, get casas() { return casas; }, get red() { return red; }, get tapa() { return tapa; }, get corte() { return corte; }, roza: (i) => cerca.has(i) || de.has(i), // si por esa casilla asoma algo
    get girados() { return girados; }, giradoEn,
    giro: (P) => (areaDe(P) > 0 ? 1 : -1),
    // ¿Es calle o casa libre ese punto? Para que no salga hierba
    pisa(x, z) { if (!tapa) return false; const i = toCell(z) * N + toCell(x); if (!tapa[i]) return false; return (red && red.borde(x / E, z / E, 'f') < 0.15) || !!casaEn(x, z) || !!giradoEn(x, z); },
    techo(x, z) { const c = casaEn(x, z); if (!c || ocultas.has(c.id)) return -1; const r = lote.de(c); return (r.y + r.alto) * E; },
    alto: (id) => { const r = lote.plano.get(id); return r ? r.alto : 6; },
    suelta() { quita(); plazas.suelta(); lote.suelta(); grupo.remove(g); },
  };
}

