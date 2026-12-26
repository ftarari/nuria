// Los actos que convoca Nuria en la Agenda (js/actos.js), en el pueblo: la verbena, con su tablao, sus farolillos y los vecinos bailando; el coro, si
// el concierto no es por Navidad; y a dónde acude la gente, también al cine y al fútbol. Lo que se monta aquí se va cuando el acto se acaba.
// Lo usa js/pueblo3d.js; cómo van los vecinos hasta su sitio está en js/gente.js. En unidades del pueblo (0,1 = 1 m), salvo donde se dice que va en metros.
import * as THREE from './lib/three.min.js';
import { byId, dims } from './pueblo-datos.js';
import { N, CELL, HALF, hash2 } from './pueblo-terreno.js';
import { Builder } from './pueblo-modelos.js';
import { esPlaza, eje, aContorno } from './libre/trazado.js';
import { mide } from './libre/plazas.js';
import { PAPELES, tablao, silla, guitarra, puesto, farolillo, papel } from './pueblo-feria.js';
import { brazo } from './pueblo-ferial.js';
import { crearLuces, crearCharco } from './pueblo-luces.js';
import { crearCoro } from './pueblo-coro.js';
import { vecino } from './gente-vecinos.js';
import { PALMA, BAILE, flamenca, deCorto, abriga } from './gente-fiestas.js';

const PI = Math.PI, U = 10, NO = { noao: true }, G = 0.25, suave = (t) => t * t * (3 - 2 * t), lim = (x, a, b) => (x < a ? a : x > b ? b : x); // G: el grano con el que se busca sitio, en metros
const PAREJAS = [2, 3, 3, 4, 5, 6, 7], CORRO = [10, 14, 18, 24, 30, 34, 38]; // por nivel de calidad: cuántas parejas bailan y cuántos sitios hay para mirar
const PISO = 0.016; // lo que levanta el suelo de las plazas dibujadas
// Lo que hay en la plaza del catálogo (MODELS.plaza): el arriate, los naranjos, los bancos y las farolas, en metros: x, z, cuánto ocupa
const ENSERES = [[0, 0, 4], ...[-1, 1].flatMap((i) => [-1, 1].map((j) => [i * 7.2, j * 7.2, 1.1])), ...[-1, 1].flatMap((k) => [-1, 0, 1].flatMap((i) => [[i * 0.8, k * 6, 0.75], [k * 6, i * 0.8, 0.75]])), [-4, 8.4, 0.45], [4, -8.4, 0.45], [8.4, 4, 0.45], [-8.4, -4, 0.45]];
const PASCUAS = [[0, -1.2, 4], [-7.2, -7.2, 1.1], [7.2, -7.2, 1.1], ...[-1, 0, 1].flatMap((i) => [[i * 0.8, -6.6, 0.75], [6, i * 0.8 - 1.2, 0.75], [-6, i * 0.8 - 1.2, 0.75]]), [-8.4, 8.4, 0.45], [8.4, 8.4, 0.45], [4, -8.4, 0.45], [-8.4, -4, 0.45]]; // por Navidad
const TOCA = () => [['upperarm_l', 0.62, -0.74, 0.28], ['lowerarm_l', -0.05, 0.62, 0.78], ['hand_l', -0.5, 0.5, 0.5, 0.6], ['upperarm_r', -0.6, -0.72, 0.3], ['lowerarm_r', 0.62, -0.1, 0.72], ['hand_r', 0.7, -0.5, 0.4, -0.8]];

// ---------------- Dónde se pone ----------------
// Las plazas del pueblo, en metros: { x, z, r: hasta dónde llega, a, area, den(x, z): a cuántos metros del borde, por dentro, y: el suelo o null }
function plazas(W) {
  const L = []; for (const r of W.recs) if (r.o.b === 'plaza' && !r.o.m) { const [w, d] = dims(byId.plaza, 0), a = (w * CELL * U) / 2, b = (d * CELL * U) / 2, c = Math.cos(r.a), s = Math.sin(r.a), x = r.x * U, z = r.z * U; L.push({ x, z, r: Math.hypot(a, b), a: r.a, area: 4 * a * b, hecha: r, y: r.y + 0.06, libre: (X, Z) => { const u = X - x, v = Z - z, U1 = u * c - v * s, V1 = u * s + v * c; return !(W.frio ? PASCUAS : ENSERES).some(([p, q, r1]) => Math.hypot(U1 - p, V1 - q) < r1) && !W.choca(X / U, Z / U, 0.03); }, den: (X, Z) => { const u = X - x, v = Z - z; return Math.min(a - Math.abs(u * c - v * s), b - Math.abs(u * s + v * c)); } }); }
  for (const c of (W.t.calles || []).filter(esPlaza)) { const e = eje(c), m = mide(c); L.push({ x: m.c[0], z: m.c[1], r: Math.max(...e.map((p) => Math.hypot(p[0] - m.c[0], p[1] - m.c[1]))), a: -m.a, area: m.area, y: null, den: (X, Z) => -aContorno(e, X, Z) }); }
  return L.sort((a, b) => b.area - a.area).slice(0, 5);
}
// Lo que hay libre en una plaza: a cuántos metros queda, en cada punto, lo más cercano con lo que se tropieza
function mapa(P, W) {
  const R = Math.min(P.r, 16), n = Math.ceil((2 * R) / G) + 1, x0 = P.x - R, z0 = P.z - R, D = new Float32Array(n * n).fill(99); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * G, z = z0 + j * G, f = P.den(x, z); if (f < 0.35 || !(P.libre ? P.libre(x, z) : W.libre(x / U, z / U)) || W.fijos.some((q) => Math.hypot(q.x * U - x, q.z * U - z) < 0.45)) D[j * n + i] = 0; }
  const M = { n, x0, z0, D, en: (x, z) => { const i = Math.round((x - x0) / G), j = Math.round((z - z0) / G); return i < 0 || j < 0 || i >= n || j >= n ? 0 : D[j * n + i]; }, mide() { // en dos pasadas
    const v = (k, j, i, q) => { if (i >= 0 && j >= 0 && i < n && j < n) D[k] = Math.min(D[k], D[j * n + i] + q); else D[k] = Math.min(D[k], q); }, d = G * 1.414;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (!D[k]) continue; v(k, j, i - 1, G); v(k, j - 1, i, G); v(k, j - 1, i - 1, d); v(k, j - 1, i + 1, d); } for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { const k = j * n + i; if (!D[k]) continue; v(k, j, i + 1, G); v(k, j + 1, i, G); v(k, j + 1, i + 1, d); v(k, j + 1, i - 1, d); }
  }, puntos(min) { const L = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (D[j * n + i] >= min) L.push([x0 + i * G, z0 + j * G, D[j * n + i]]); return L; },
  // Deja de estar libre un rectángulo { x, z, a, w, d } y lo que quede a m metros de él
  tapa(q, m = 0) { const c = Math.cos(q.a), s = Math.sin(q.a); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = x0 + i * G - q.x, v = z0 + j * G - q.z; if (Math.abs(u * c - v * s) < q.w / 2 + m && Math.abs(u * s + v * c) < q.d / 2 + m) D[j * n + i] = 0; else if (D[j * n + i]) D[j * n + i] = 99; } M.mide(); },
  cabe(q) { const c = Math.cos(q.a), s = Math.sin(q.a); for (let u = -q.w / 2; u <= q.w / 2 + 0.01; u += q.w / 8) for (let v = -q.d / 2; v <= q.d / 2 + 0.01; v += q.d / 6) if (!M.en(q.x + u * c + v * s, q.z - u * s + v * c)) return false; return true; } }; M.mide(); return M;
}
const ralea = (L, sep, cuantos, otros = []) => { const R = []; for (const p of L) { if (R.length >= cuantos) break; if (R.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) >= sep) && otros.every(([x, z, d]) => Math.hypot(x - p[0], z - p[1]) >= d)) R.push(p); } return R; };
const hacia = (x, z, a, u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)];

// El sitio de la verbena: { P: la plaza, c: el centro de la pista, a: hacia dónde mira el tablao, tabla, puesto, parejas, postes, sitios }, en metros, o null
function trazaVerbena(W, nivel) {
  let mejor = null; for (const P of plazas(W)) { const M = mapa(P, W), L = M.puntos(0.75); if (!L.length) continue; // donde más hueco haya alrededor, y cerca del centro
    let c = null; for (const p of L) { if (Math.round((p[0] - M.x0) / G) % 2 || Math.round((p[1] - M.z0) / G) % 2) continue; let v = 0; for (const q of L) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < 3.6) v += 1 - d / 7; } v -= Math.hypot(p[0] - P.x, p[1] - P.z) * 1.2; if (!c || v > c.v) c = { v, x: p[0], z: p[1] }; }
    const v = Math.min(c.v, 150) + Math.min(P.area, 400) * 0.05; if (!mejor || v > mejor.v) mejor = { v, P, M, c: [c.x, c.z] }; }
  if (!mejor) return null; const { P, M } = mejor; let c = mejor.c, tabla = null, venta = null;
  for (const [w, d] of [[3.4, 2.1], [2.4, 1.6], [0.9, 0.9]]) { let m = null; for (const r of [2.6, 3.2, 3.8, 4.6, 5.6]) for (let g = 0; g < 16; g++) { const a = P.a + (g * PI) / 8, q = { x: c[0] - Math.sin(a) * r, z: c[1] - Math.cos(a) * r, a, w, d }; if (!M.cabe(q)) continue; let f = 0; for (let k = 0.6; k < 4.5; k += 0.5) if (M.en(...hacia(q.x, q.z, a, 0, d / 2 + k)) > 0.4) f++; const p = f - r * 0.7 - (g % 4 ? 1 : 0); if (!m || p > m.p) m = { ...q, p }; } if (m) { tabla = m; break; } }
  if (tabla) M.tapa({ ...tabla, ...(([x, z]) => ({ x, z }))(hacia(tabla.x, tabla.z, tabla.a, 0, 0.25)), d: tabla.d + 0.5 }, 0.25); const a = tabla ? tabla.a : P.a;
  // La pista: las parejas, lo más cerca posible de la mitad, sin estorbarse
  const deC = (p) => Math.hypot(p[0] - c[0], p[1] - c[1]), parejas = ralea(M.puntos(0.72).sort((p, q) => deC(p) - deC(q)), 1.75, PAREJAS[nivel]); if (!parejas.length) return null; c = [0, 1].map((k) => parejas.reduce((s, p) => s + p[k], 0) / parejas.length); const pista = Math.max(2, ...parejas.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) + 1));
  if (nivel > 0) { let m = null; for (const p of M.puntos(1.1)) { const r = Math.hypot(p[0] - c[0], p[1] - c[1]); if (r < pista + 1.6 || r > 9 || (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a) > pista * 0.5) continue; for (let g = 0; g < 8; g++) { const h = P.a + (g * PI) / 4, q = { x: p[0], z: p[1], a: h, w: 4.8, d: 2.6 }, fr = Math.cos(h - Math.atan2(c[0] - p[0], c[1] - p[1])), v = fr * 2 - r * 0.25; if (fr < 0.3 || (m && v <= m.p) || !M.cabe(q)) continue; m = { ...q, p: v }; } } if (m) { venta = m; M.tapa({ ...venta, ...(([x, z]) => ({ x, z }))(hacia(venta.x, venta.z, venta.a, 0, 0.5)), d: venta.d + 1 }, 0.1); } }
  // Los postes de los farolillos, en rueda; y los sitios de los que miran, en corro, con quien juega delante
  const postes = []; for (let g = 0; g < 8; g++) { const h = a + ((g + 0.5) * PI) / 4; let m = null; for (let r = pista + 0.3; r < pista + 4; r += 0.25) { const p = hacia(c[0], c[1], h, 0, r); if (M.en(...p) >= 0.25 && (!m || Math.abs(r - pista - 1.3) < Math.abs(m.r - pista - 1.3))) m = { p, r }; } if (m) postes.push(m.p); }
  const lejos = parejas.map((p) => [p[0], p[1], 1.45]).concat(postes.map((p) => [...p, 0.4])), S = ralea(M.puntos(0.3).filter((p) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); return d > 1.6 && d < pista + 5 && ((p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)) / d < 0.8; }) /* por delante queda abierto, para que se vea */.sort((p, q) => Math.hypot(p[0] - c[0], p[1] - c[1]) - Math.hypot(q[0] - c[0], q[1] - c[1])), 0.72, CORRO[nivel] + 1, lejos).map(([x, z]) => ({ x, z, a: Math.atan2(c[0] - x, c[1] - z) }));
  let suyo = null; for (const [x, z] of M.puntos(0.45)) { const d = Math.hypot(x - c[0], z - c[1]); if (d < pista + 0.5 || d > pista + 4 || S.some((s) => Math.hypot(s.x - x, s.z - z) < 0.8)) continue; const v = Math.cos(Math.atan2(x - c[0], z - c[1]) - a) * 3 - Math.abs(d - pista - 1.6) * 0.5; if (!suyo || v > suyo.v) suyo = { v, x, z }; }
  return { P, c, a, pista, tabla, venta, parejas, postes, sitios: S, suyo: suyo || { x: c[0], z: c[1] } };
}

// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones» · avisa(): hay algo nuevo que dibujar
export function crearActo({ raiz, mat, quieto = false, avisa = () => {} }) {
  let cual = null, V = null, coro = null, grupo = null, corro = null, bultos = [], bailan = [], palmas = [], guitarrista = null, clave = '', nivel = 3, t = 0, nombre = '', compas = null; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), tinte = new THREE.Color();
  let cosas = null; const de = () => cosas || (cosas = { luces: crearLuces(260), ...(({ m, u }) => ({ papelM: m, papelU: u }))(papel()), ...(({ g, m }) => ({ charcoG: g, charcoM: m }))(crearCharco()) }); // lo que hace falta para la verbena, la primera vez
  const quita = () => { if (grupo) { raiz.remove(grupo); grupo.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.userData.suya) o.geometry.dispose(); }); grupo = null; } if (coro) { coro.suelta(); coro = null; } for (const s of (corro && corro.sitios) || []) if (s.de && s.de.aqui) { s.de.aqui = false; if (!s.de.puesto) s.de.fuerza = null; } V = null; bultos = []; bailan = []; palmas = []; guitarrista = null; corro = null; };
  let altas = []; // las plazas con el enlosado en alto
  const alza = (x, z) => { for (const q of altas) { const d = q.den(x * U, z * U); if (d > 0) return d > 1.4 ? 0.042 : d > 0.4 ? 0.034 : 0.022; } return 0; };
  const estorba = (q, margen = 0) => bultos.push({ x: q.x / U, z: q.z / U, c: Math.cos(q.a), n: Math.sin(q.a), a: q.w / 2 / U + margen, b: q.d / 2 / U + margen });

  // ---- La verbena ----
  function montaVerbena(W, ya) {
    const L = trazaVerbena(W, nivel); if (!L) return { lamps: [], gente: [] }; const C = de(), piso = (x, z) => (L.P.y != null ? L.P.y : W.suelo(x / U, z / U) + PISO), b = new Builder(163, nivel < 2 ? 1 : 0), gente = [], lamps = [], F = [], colgados = []; b.liso = true; grupo = new THREE.Group(); raiz.add(grupo); C.luces.empieza();
    // en(q, y): de un punto de la pieza q al pueblo
    const en = (q, y) => (u, v, w) => { const [x, z] = hacia(q.x / U, q.z / U, q.a, u, w); return [x, y + v, z]; }, pieza = (q, hace) => { const y = Math.max(piso(q.x, q.z), ...[-1, 1].flatMap((i) => [-1, 1].map((j) => piso(...hacia(q.x, q.z, q.a, (i * q.w) / 2, (j * q.d) / 2))))) + 0.002, l = [], va = en(q, y); b.push(q.x / U, y, q.z / U, q.a); hace(l); b.pop(); for (const [p, r, comba, k] of l) C.luces.pon(va(...p), va(...r), comba, k, q.x, 1); estorba(q); return va; };
    const alguien = (n, v, mas) => { gente.push({ n, v: { ...v, quieta: mas.quieta || v.quieta }, ...mas, k: `a${gente.length}` }); return gente[gente.length - 1]; }, unos = (() => { const ya = new Set(); return (de, cual) => { let n = de; while (ya.has(n) || !cual(vecino(n).f)) n++; ya.add(n); return n; }; })(), moza = (f) => f.hombre < 0.5 && f.edad >= 0.9 && f.edad < 1.8, mozo = (f) => f.hombre > 0.5 && f.edad >= 0.9 && f.edad < 1.9, ellos = (n) => (W.frio ? abriga(vecino(n), n) : vecino(n)), galas = (n, si) => { const v = ellos(n); if (W.frio) return v; if (si) return v.f.hombre > 0.5 ? deCorto(v, n, false) : flamenca(v, n); return v.f.hombre > 0.5 ? v : { ...v, f: { ...v.f, ropa: [...v.f.ropa.filter((r) => !/delantal|rebeca/.test(r[0])), ['flor', 0xD02A30]] } }; };
    if (L.tabla) {
      const q = L.tabla, w = q.w / U, d = q.d / U, chico = w < 0.2, va = pieza(q, () => { if (!chico) tablao(b, w, d); if (ya) { silla(b, 0, chico ? 0 : -d / 2 + 0.07, 0, 0x0D6E48, chico ? 0 : 0.039); guitarra(b, -0.004, chico ? 0.073 : 0.112, (chico ? 0.033 : -d / 2 + 0.103)); } }), y0 = chico ? 0 : 0.04, z = chico ? 0.01 : -d / 2 + 0.08, pon = (x, zz, y) => { const [X, Yy, Z] = va(x, y, zz); return { x: X, y: Yy, z: Z }; };
      if (ya) { const g = unos(3900, mozo), ve = [L.c[0] / U, piso(...L.c) + 0.12, L.c[1] / U]; guitarrista = alguien(g, galas(g, true), { ...pon(0, z, y0), a: q.a, sienta: 1, postura: 'sentada_b', fuerza: TOCA(), brazo: 0.7, mira: ve, callado: 'está tocando la guitarra.' });
        if (!chico) [-1, 1].slice(0, w > 0.3 ? 2 : 1).forEach((l, i) => { const m = unos(3930, i ? mozo : moza); palmas.push({ f: i * 0.5, q: alguien(m, galas(m, !i), { ...pon(l * 0.115, z + 0.005, y0), a: q.a - l * 0.3, fuerza: PALMA(), quieta: 'neutra', mira: ve, callado: 'está tocando las palmas.' }) }); }); }
      F.push([...va(0, chico ? 0.01 : 0.05, 0), 1.1]);
    }
    if (L.venta) { const va = pieza(L.venta, (l) => puesto(b, 'churros', l)), n = unos(3960, (f) => f.edad > 1), [X, Yy, Z] = va(0.02, 0, -0.03); void Yy; if (ya) alguien(n, ellos(n), { x: X, y: piso(L.venta.x, L.venta.z), z: Z, a: L.venta.a, quieta: 'neutra', callado: 'está vendiendo churros.' }); lamps.push({ p: new THREE.Vector3(...va(0, 0.22, 0.06)), s: 0.3, ph: 1 }); F.push([...va(0, 0.012, 0.2), 0.8]); }
    // Los farolillos: de poste a poste, en rueda, y cruzando la pista por encima
    const alto = 0.44, T = L.postes.map(([x, z]) => { const y = piso(x, z); b.push(x / U, y, z / U, 0); b.cyl(0.006, 0.0085, alto + 0.02, 6, 0, -0.02, 0, 0xF1EEE6, NO); b.ico(0.012, 0, alto + 0.005, 0, 0xE0A92F, NO); for (let i = 0; i < 3; i++) b.cyl(0.0088, 0.0092, 0.028, 6, 0, 0.05 + i * 0.12, 0, i % 2 ? 0xB3202A : 0x0D6E48, NO); b.pop(); estorba({ x, z, a: 0, w: 0.24, d: 0.24 }); return [x / U, y + alto, z / U]; }), tramos = T.map((p, i) => [p, T[(i + 1) % T.length]]); if (T.length > 3) for (let i = 0; i < T.length >> 1; i++) tramos.push([T[i], T[i + (T.length >> 1)]]); if (T.length < 3) tramos.length = Math.min(tramos.length, T.length - 1 < 0 ? 0 : T.length - 1);
    const paso = nivel > 3 ? 0.13 : nivel > 1 ? 0.17 : 0.26; tramos.forEach(([p, q], j) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]), comba = d * 0.06, k = Math.max(2, Math.round(d / paso)); if (j < T.length || nivel > 4) C.luces.pon(p, q, comba, 0, j * 0.7, j < T.length ? 0 : 2); for (let i = 1; i < k; i++) { const u = i / k; colgados.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - comba * 4 * u * (1 - u) - 0.004, p[2] + (q[2] - p[2]) * u, i + j]); } });
    lamps.push({ p: new THREE.Vector3(L.c[0] / U, piso(...L.c) + alto - 0.06, L.c[1] / U), s: 0.3, ph: 0 }); F.push([L.c[0] / U, piso(...L.c) + 0.006, L.c[1] / U, (L.pista * 2.4) / U + 0.2]);
    // Las parejas. En la primera baila ella, si está
    if (ya) L.parejas.forEach(([x, z], i) => { const y = piso(x, z), de2 = [moza, mozo].map((quien, e) => { const n = unos(4000, quien); return alguien(n, galas(n, i % 2 === 0), { x: x / U, y, z: z / U, a: 0, fuerza: BAILE(), brazo: 2.7, quieta: 'orgullosa', callado: 'está bailando sevillanas.', e }); }); bailan.push({ x: x / U, y, z: z / U, f: i, g: L.a + PI / 2 + i * 0.4, de: de2 }); });
    const m = b.build(), malla = new THREE.Mesh(m.geo, mat); malla.userData.suya = 1; malla.castShadow = malla.receiveShadow = true; grupo.add(malla); C.luces.acaba(); grupo.add(C.luces.malla);
    if (colgados.length) { const f = new THREE.InstancedMesh(farolillo(nivel > 4 ? 2 : nivel > 3 ? 1 : 0), C.papelM, colgados.length); f.userData.suya = 1; f.frustumCulled = false; colgados.forEach(([x, y, z, k], i) => { const e = 1.15 + hash2(i, k, 3) * 0.2; f.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, i * 1.7), E.set(e, e, e))); f.setColorAt(i, tinte.set(PAPELES[((k % 4) + 4) % 4])); }); grupo.add(f); }
    const ch = new THREE.InstancedMesh(C.charcoG, C.charcoM, F.length); ch.frustumCulled = false; ch.renderOrder = 1; F.forEach(([x, y, z, r], i) => ch.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), E.set(r, 1, r)))); E.set(1, 1, 1); grupo.add(ch);
    const yc = piso(...L.c), pt = (u, v, y) => { const [x, z] = hacia(L.c[0], L.c[1], L.a, u, v); return [x / U, yc + y, z / U]; }; V = { ...L, x: L.suyo.x / U, z: L.suyo.z / U, fx: L.c[0] / U, fz: L.c[1] / U, frente: { bx: L.c[0] / U, bz: L.c[1] / U, y: yc + 0.12, a: L.a, alto: 0.72, ancho: Math.max(0.62, (L.pista * 2) / U + 0.22), mira: [pt(0, 0, 0.12), pt(-1.6, 0.5, 0.12), pt(1.6, 0.5, 0.12), L.tabla ? pt(0, -2.4, 0.2) : pt(0, -1, 0.15)] } };
    corro = { suyo: L.suyo, sitios: L.sitios.map((s) => ({ ...s, de: null })), ve: [L.c[0], yc * U + 1.3, L.c[1]], baile: ya }; mueve(null); return { lamps, gente };
  }
  // Las sevillanas, como en el tablao de la feria (js/pueblo-ferial.js): paseíllos, pasadas en las que cambian de sitio, y vueltas
  const PASOS = [0, 0, 1, 0, 2, 1, 0, 1, 2, 1], DURA = 2.07; // 0 paseíllo · 1 pasada · 2 vuelta · segundos de cada uno: tres compases
  function mueve(vecinos) {
    const ella = vecinos && vecinos.pareja;
    for (const B of bailan) for (const q of B.de) {
      const T = (quieto ? 0.6 : t) + B.f * 0.9 * DURA, n = Math.floor(T / DURA), u = T / DURA - n, i = ((n % 10) + 10) % 10; let gir = 0; for (let k = 0; k < i; k++) if (PASOS[k] === 1) gir++; gir += Math.floor(n / 10) * 4; const e = suave(u), que = PASOS[i], g = (gir + (que === 1 ? e : 0)) * PI + B.g, l = q.e ? 1 : -1, r = 0.058 - (que === 1 ? Math.sin(u * PI) * 0.014 : 0) + (que === 0 ? Math.sin(u * PI * 2) * 0.012 : 0);
      const x = B.x + Math.sin(g) * r * l, z = B.z + Math.cos(g) * r * l, a = g + (l > 0 ? PI : 0) + (que === 1 ? Math.sin(u * PI) * 0.7 : que === 2 ? e * PI * 2 : 0), vel = quieto ? 0 : que === 0 ? 0.32 + 0.2 * Math.abs(Math.cos(u * PI * 2)) : 0.62, A = 0.5 - 0.5 * Math.cos((T * PI) / DURA + q.e * 0.5), w = T * 5.2; brazo(q.fuerza, 0, 1, A, w); brazo(q.fuerza, 3, -1, 1 - A * 0.85, w + 1.3);
      if (!vecinos) { Object.assign(q, { x, z, a }); continue; } const suya = ella && !B.f && q.e === (ella.ficha.hombre > 0.5 ? 1 : 0), p = vecinos.fijo(q.k); if (p) p.oculta = !!suya; for (const k of suya ? [p, ella] : [p]) { if (!k || !k.puesto) continue; k.x = x * U; k.y = B.y * U; k.z = z * U; k.rumbo = k.quiere = k.puesto.giro = a; k.puesto.vel = vel; if (k === ella) k.fuerza = q.fuerza; }
    }
    if (quieto || !vecinos) return; const palma = (F, f) => { const k = Math.pow(Math.abs(Math.sin(t * PI * 1.45 + f)), 0.6); for (const i of [0, 3]) F[i + 1][1] = (i ? 1 : -1) * (0.62 - k * 0.3); };
    for (const { q, f } of palmas) palma(q.fuerza, f); if (guitarrista) guitarrista.fuerza[4][2] = -0.12 + Math.sin(t * 9.1) * 0.1;
    if (corro && corro.baile) corro.sitios.forEach((s, i) => { const p = s.de; if (!p || !p.aqui || i % 3 === 1 || p.dist > 40) return; if (!p.fuerza) p.fuerza = PALMA(); palma(p.fuerza, i * 0.13); }); // en el corro, casi todos tocan las palmas
  }

  // ---- El concierto ----
  // S: dónde se ponen las gradas del coro. Los que escuchan, enfrente
  function anteElCoro(W, S) {
    const x0 = S.x * U, z0 = S.z * U, L = []; for (let r = 3.6; r < 9; r += 0.85) for (let g = -1.05; g <= 1.051; g += 0.8 / r) { if (Math.abs(g) * r < 0.7) continue; // un pasillo en medio, para que se vea
      const [x, z] = hacia(x0, z0, S.a + g + (hash2(Math.round(r * 9), Math.round(g * 90), 4) - 0.5) * 0.1, 0, r); const p = altas.find((q) => q.den(x, z) > 0.4); if ((p ? p.libre(x, z) : W.libre(x / U, z / U)) && !W.fijos.some((q) => Math.hypot(q.x * U - x, q.z * U - z) < 0.6)) L.push({ x, z, a: Math.atan2(x0 - x, z0 - z), de: null }); }
    corro = { sitios: L.slice(0, CORRO[nivel]), ve: [x0, S.y * U + 1.7, z0] };
  }
  // Con la plaza ya ocupada por otro montaje (W.llena), el coro se pone donde quede hueco, también en otra plaza. Si no lo hay, el concierto se oye igual, sin gradas
  const tropieza = (W, S) => { for (let u = -3.6; u < 3.7; u += 0.6) for (let v = -3.3; v < 2.8; v += 0.6) { const [x, z] = hacia(S.x * U, S.z * U, S.a, u, v); if (W.choca(x / U, z / U, 0.02)) return true; } return false; };
  function montaConcierto(W) {
    let gente = []; if (!W.coro) { // fuera de Navidad, el coro lo pone este archivo
      const r = W.recs.filter((q) => q.o.b === 'plaza' && !q.o.m)[0], S = r ? { x: r.x, y: r.y + 0.06, z: r.z, a: r.a, plaza: true } : null; coro = crearCoro({ raiz, mat, quieto, avisa, noel: false }); coro.nombra(nombre); if (compas) coro.compas(compas); const q = coro.monta(W.llena ? { ...W, bulto: (x, z) => (W.choca(x / U, z / U, 0.03) ? 0 : W.bulto(x, z)) } : W, S, W.gente, W.ella); if (!q || (W.llena && tropieza(W, coro.sitio))) { coro.suelta(); coro = null; return { lamps: [], gente }; }
      const C = coro.sitio; for (const [x, z, a, b] of q.estorba) { const [X, Z] = hacia(C.x, C.z, C.a, x, z); bultos.push({ x: X, z: Z, c: Math.cos(C.a), n: Math.sin(C.a), a, b }); } gente = q.gente; anteElCoro({ ...W, fijos: [...W.fijos, ...gente] }, C);
    } else anteElCoro(W, W.coro.sitio); return { lamps: [], gente };
  }

  return {
    get coro() { return coro && coro.hay ? coro : null; }, get verbena() { return V && V.frente ? V : null; }, get corro() { return corro; }, alza, dbg: { get t() { return t; }, set t(v) { t = v; }, get bailan() { return bailan; } },
    // La casilla i cae encima del tablao o del puesto: por ahí no pasea nadie
    ocupa: (i) => { if (!V || !V.frente) return false; const x = ((i % N) + 0.5) * CELL - HALF, z = (Math.floor(i / N) + 0.5) * CELL - HALF; return bultos.some((q) => { if (q.a < 0.04) return false; const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + 0.05 && Math.abs(dx * q.n + dz * q.c) < q.b + 0.05; }); },
    // Con lo que se tropieza paseando
    choca: (x, z, r) => bultos.some((q) => { const dx = x - q.x, dz = z - q.z; return Math.abs(dx * q.c - dz * q.n) < q.a + r && Math.abs(dx * q.n + dz * q.c) < q.b + r; }),
    // a: el acto que esté en marcha o a punto { id, k, s, ya: si ha empezado }, o null · W: { t, recs, suelo, bulto, libre(x, z): si se puede estar ahí, choca(x, z, r): lo que haya puesto la fiesta, fijos: los que ya tienen su sitio, frio: si van abrigados, coro: el de Navidad o null, llena: si la fiesta ocupa la plaza, gente: nivel, ella }
    // Devuelve { lamps, gente } para añadir a los del pueblo
    monta(W, a) {
      nivel = W.gente; const id = a ? `${a.id}${a.ya ? '!' : ''}` : ''; const antes = corro, era = cual, alli = antes ? antes.sitios.filter((s) => s.de && s.de.aqui).map((s) => s.de) : []; quita(); cual = a; clave = id; altas = []; if (!a) return { lamps: [], gente: [] }; if (a.k === 'verbena' || a.k === 'concierto') altas = plazas(W).filter((q) => q.libre);
      const q = a.k === 'verbena' ? montaVerbena(W, a.ya) : a.k === 'concierto' ? montaConcierto(W) : { lamps: [], gente: [] }; if (a.k === 'peli' || a.k === 'partido') { const b = a.k === 'partido' ? 'futbol' : a.s, r = W.recs.find((x) => x.o && x.o.b === b); if (r) corro = { sitios: [], rec: r }; }
      if (corro) { corro.id = a.id; corro.ya = !!a.ya; corro.sigue = !!antes && !!era && era.id === a.id; if (corro.sigue) for (const s of antes.sitios) if (s.de) { const n = corro.sitios.find((x) => !x.de && Math.hypot(x.x - s.x, x.z - s.z) < 0.4); if (n) { n.de = s.de; if (alli.includes(s.de)) s.de.aqui = true; } } } return q;
    },
    get clave() { return clave; }, nombra(n) { nombre = n; if (coro) coro.nombra(n); }, compas(f) { compas = f; if (coro) coro.compas(f); },
    // Dónde suena, y qué
    banda: () => (V && V.frente && cual && cual.ya && !quieto ? { x: V.tabla ? V.tabla.x / U : V.fx, z: V.tabla ? V.tabla.z / U : V.fz, toque: 'sevillanas' } : null),
    luz(L, niebla) { const e = lim(L.lamp, 0, 1); if (cosas) { cosas.luces.u.uE.value = e; cosas.luces.u.uLejos.value.set(niebla.near * 1.1, niebla.far); cosas.papelU.uE.value = e; cosas.charcoM.uniforms.uF.value = L.lamp * 0.3; cosas.charcoM.visible = L.lamp > 0.03; } if (coro) coro.luz(L); },
    paso(seg, cam, alto, dt, vecinos) { if (!cual) return; if (!quieto) t += dt; if (cosas) { if (!quieto) cosas.luces.u.uT.value = seg % 628.3; cosas.luces.u.uPx.value = (2 * Math.tan((cam.fov * PI) / 360)) / Math.max(1, alto); } if (coro) coro.paso(dt, vecinos); if (bailan.length) mueve(vecinos); },
    suelta() { quita(); if (cosas) { cosas.luces.suelta(); cosas.papelM.dispose(); cosas.charcoG.dispose(); cosas.charcoM.dispose(); cosas = null; } },
  };
}
