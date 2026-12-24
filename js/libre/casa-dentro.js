// Una casa por dentro, con la misma planta que se ve desde fuera (planos.js): suelos, paredes, techos, escalera, muebles y la luz que entra por cada ventana.
// Se construye en metros, con x a lo largo de la fachada, y hacia arriba y z = -fondo; el grupo se gira y se encoge al ponerlo en el pueblo.
import * as THREE from '../lib/three.min.js';
import { Taller, M, mat, madera, materialMuebles } from '../casa-taller.js';
import { LADO } from '../casa-texturas.js';
import { MUEBLES } from '../casa-muebles3.js';
import { recorta, fueraDe, PISO, TECHO, TAB } from './planos.js';
import { ACERA } from './malla.js';
import { muebla } from './muebla.js';
import { MADERA } from './fachadas.js';
import { azar, areaDe, centroDe, dentroDe } from './solares.js';
import { clamp, dist, cercaDe } from './trazado.js';

const E = 0.1, NS = 96; // NS: puntos por lado de la luz de cada planta
export const HUECO = 1.1; // a partir de qué punto del tramo de escalera se abre el piso de arriba

// ---------------- Acabados ----------------
const SUELO = { entrada: mat(0xFFFFFF, 'hidra', 0.42), sala: mat(0xFFFFFF, 'hidra2', 0.42), comedor: mat(0xFFFFFF, 'hidra2', 0.42), cocina: mat(0xF3D3BC, 'barro', 0.6), despensa: mat(0xF3D3BC, 'barro', 0.6), paso: mat(0xC79A66, 'tarima', 0.42), dormitorio: mat(0xC79A66, 'tarima', 0.42), gabinete: mat(0xA9603E, 'tarima', 0.42), alcoba: mat(0xD2AE80, 'tarima', 0.42), aseo: mat(0xF1EDE2, 'losa', 0.22) };
const PARED = { sala: [0xF7EBD2, 0xEFE3CF, 0xF3DFC4, 0xE3E7D6], dormitorio: [0xE4ECF0, 0xF3E4DA, 0xEBEADB], alcoba: [0xF2E6D0, 0xE6ECE2, 0xF1E0DC], comedor: [0xF0DEC0, 0xE2E8DC], gabinete: [0xE9E2CF] };
const ZOC = { entrada: [mat(0xFFFFFF, 'azulejo', 0.2), 1.12], cocina: [mat(0xFFFFFF, 'azulejo2', 0.2), 1.12], aseo: [mat(0xF7F5EE, 'losa', 0.2), 1.7] };
const CAL = mat(0xFBF7EC, 'cal', 0.95), PELD = mat(0xF3D3BC, 'barro', 0.6), VIGA = madera(0x6B452C, 0.7);

// ---------------- Piezas ----------------
const v3 = (p, h) => [p[0], h, -p[1]];
function cara(t, m, A, B, C, D, N, uv) { // cuatro esquinas y hacia dónde mira
  const c = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])], ok = c[0] * N[0] + c[1] * N[1] + c[2] * N[2] > 0, Q = ok ? [A, B, C, A, C, D] : [A, C, B, A, D, C], U = ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  t.add(m, Q.flat(), Array(6).fill(N).flat(), U.flatMap((i) => uv[i]));
}
const horiz = (t, m, P, h, arriba = true) => { const L = LADO[m.l]; for (let i = 1; i < P.length - 1; i++) { const T = arriba ? [P[0], P[i], P[i + 1]] : [P[0], P[i + 1], P[i]]; t.add(m, T.flatMap((p) => v3(p, h)), Array(3).fill([0, arriba ? 1 : -1, 0]).flat(), T.flatMap((p) => [p[1] / L, p[0] / L])); } };
// Trozo de pared de u0 a u1 y de h0 a h1. w: { a, d, n } con n hacia la habitación · v: cuánto sale
const muro = (t, m, w, u0, u1, h0, h1, v = 0) => { if (u1 - u0 < 0.003 || h1 - h0 < 0.003) return; const L = LADO[m.l], p = (u, h) => [w.a[0] + w.d[0] * u + w.n[0] * v, h, -(w.a[1] + w.d[1] * u + w.n[1] * v)]; cara(t, m, p(u0, h0), p(u1, h0), p(u1, h1), p(u0, h1), [w.n[0], 0, -w.n[1]], [[u0 / L, -h0 / L], [u1 / L, -h0 / L], [u1 / L, -h1 / L], [u0 / L, -h1 / L]]); };
// Caja puesta en una pared
const listón = (t, m, w, u0, u1, h0, h1, v0, v1) => { const c = (u0 + u1) / 2, z = (v0 + v1) / 2, x = w.a[0] + w.d[0] * c + w.n[0] * z, y = w.a[1] + w.d[1] * c + w.n[1] * z; t.push(x, h0, -y, Math.atan2(w.d[1], w.d[0])); t.box(m, u1 - u0, h1 - h0, v1 - v0, 0, 0, 0, { b: 0 }); t.pop(); };
const quita = (P, x0, y0, x1, y1) => [recorta(P, [0, y0], [0, 1]), recorta(P, [0, y1], [0, -1]), recorta(recorta(recorta(P, [0, y0], [0, -1]), [0, y1], [0, 1]), [x0, 0], [1, 0]), recorta(recorta(recorta(P, [0, y0], [0, -1]), [0, y1], [0, 1]), [x1, 0], [-1, 0])].filter((p) => p.length > 2 && areaDe(p) > 1e-3);

// ---------------- La luz ----------------
// Cuánta claridad llega a cada punto desde las ventanas de su habitación (y algo por las puertas), y desde dónde.
function sonda(pl, muebles) {
  const X = pl.Q.map((p) => p[0]), Y = pl.Q.map((p) => p[1]), x0 = Math.min(...X) - 0.4, y0 = Math.min(...Y) - 0.4, w = Math.max(...X) + 0.4 - x0, h = Math.max(...Y) + 0.4 - y0, n = pl.pl, D = new Uint8Array(NS * NS * n * 4);
  for (const p of pl.plantas) {
    const F = new Map(p.salas.map((s) => [s.id, []])); for (const q of p.huecos) F.get(q.s).push({ c: q.c, n: [-q.n[0], -q.n[1]], s: q.w * (q.y1 - q.y0) * (q.t === 'puerta' || q.t === 'patio' ? 0.3 : 1), g: q.g }); if (pl.esc && p.k === pl.pl - 1 && pl.azotea) { const e = p.salas.find((s) => s.id[0] === 'E'); if (e) F.get(e.id).push({ c: [(pl.esc.x0 + pl.esc.x1) / 2, pl.esc.y1], n: [0, -1], s: 1.1, g: 0 }); }
    const en = (s, x, y) => { let r = 0, dx = 0, dy = 0; for (const f of F.get(s)) { const a = x - f.c[0], b = y - f.c[1], d2 = a * a + b * b + 0.5, l = Math.sqrt(d2), co = Math.max(0.12, (a * f.n[0] + b * f.n[1]) / l), v = (f.s * co) / (d2 + f.s * 0.9); r += v; dx -= (a / l) * v; dy -= (b / l) * v; } return [r, dx, dy]; };
    for (let v = 0; v < 2; v++) { const N = []; for (const q of p.puertas) { const A = en(q.a, q.c[0], q.c[1])[0], B = en(q.b, q.c[0], q.c[1])[0], sg = (id) => { const s = p.salas.find((k) => k.id === id), g = centroDe(s.P); return q.v ? [Math.sign(g[0] - q.c[0]), 0] : [0, Math.sign(g[1] - q.c[1])]; }; if (A > B * 1.15) N.push([q.b, { c: q.c, n: sg(q.b), s: q.w * q.h * A * 0.8, g: 0 }]); else if (B > A * 1.15) N.push([q.a, { c: q.c, n: sg(q.a), s: q.w * q.h * B * 0.8, g: 0 }]); } if (v) break; for (const [id, f] of N) F.get(id).push(f); }
    const bola = new Map(p.salas.map((s) => [s.id, Math.min(0.5, F.get(s.id).reduce((a, f) => a + f.s, 0) / (areaDe(s.P) + 4))])), mu = muebles.filter((m) => m.k === p.k && m.P && !m.h && !m.techo);
    for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) {
      const x = x0 + ((i + 0.5) / NS) * w, y = y0 + ((j + 0.5) / NS) * h; let s = p.salas.find((q) => dentroDe(q.P, x, y)), d = 0; if (!s) { let m = 1e9; for (const q of p.salas) { const c = cercaDe([...q.P, q.P[0]], x, y); if (c.d < m) { m = c.d; s = q; } } } else { d = cercaDe([...s.P, s.P[0]], x, y).d; }
      const [r, dx, dy] = en(s.id, x, y), L = (0.34 + bola.get(s.id) * 0.7 + Math.min(1.25, r) * 0.78) * (1 - 0.24 * Math.exp(-d / 0.2)), l = Math.max(r, 0.05); let oc = 1; for (const m of mu) { if (Math.abs(m.x - x) + Math.abs(m.y - y) > 3) continue; const q = dentroDe(m.P, x, y) ? 0 : cercaDe([...m.P, m.P[0]], x, y).d; oc = Math.min(oc, 1 - 0.42 * Math.exp(-q / 0.13)); }
      const o = ((p.k * NS + j) * NS + i) * 4; D[o] = clamp(L / 1.6, 0, 1) * 255; D[o + 1] = clamp(0.5 + (dx / l) * 0.5, 0, 1) * 255; D[o + 2] = clamp(0.5 + (dy / l) * 0.5, 0, 1) * 255; D[o + 3] = oc * 255;
    }
  }
  const t = new THREE.DataTexture(D, NS, NS * n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { t, b: [x0, y0, 1 / w, 1 / h], n };
}
const PRE = ' uniform sampler2D uSonda; uniform vec4 uSitio, uCaja; uniform vec3 uPlanta; uniform float uClaro, uLampara;';
// uLampara: de 0, de día, a 1, de noche y con las luces encendidas · uSitio: origen y dirección de la fachada · uCaja: lo que abarca la luz · uPlanta: plantas, alto de piso y altura de la acera (en unidades del pueblo)
const FIN = ` { vec3 nW = inverseTransformDirection( normal, viewMatrix ); vec2 q = ( vPosW.xz - uSitio.xy ) * 10.0, pp = vec2( dot( q, uSitio.zw ), q.x * uSitio.w - q.y * uSitio.z ), nn = vec2( dot( nW.xz, uSitio.zw ), nW.x * uSitio.w - nW.z * uSitio.z );
	float al = ( vPosW.y - uPlanta.z ) * 10.0 + 0.02, k = clamp( floor( al / uPlanta.y ), 0.0, uPlanta.x - 1.0 ), hh = al - k * uPlanta.y; vec2 st = clamp( ( pp + nn * 0.17 - uCaja.xy ) * uCaja.zw, 0.006, 0.994 ); vec4 so = texture2D( uSonda, vec2( st.x, ( st.y + k ) / uPlanta.x ) );
	vec2 di = ( so.gb * 2.0 - 1.0 ) * ( 1.0 - uLampara * 0.8 ); float L = mix( so.r * 1.6, 0.86, uLampara * 0.8 ) * ( 1.0 + 0.42 * dot( nn, di ) - 0.12 * max( 0.0, - nW.y ) ), pared = 1.0 - smoothstep( 0.3, 0.8, abs( nW.y ) ); L *= 1.0 - pared * ( 0.2 * exp( - hh / 0.16 ) + 0.16 * exp( - max( 0.0, ${TECHO.toFixed(2)} - hh ) / 0.22 ) ); if ( hh < 0.06 && nW.y > 0.5 ) L *= so.a;
	outgoingLight = reflectedLight.directDiffuse + reflectedLight.directSpecular + ( reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular ) * L * uClaro * mix( vec3( 1.0 ), vec3( 1.42, 1.04, 0.62 ), uLampara ) + totalEmissiveRadiance; }`;

let MAT = null;
const LAMP = { value: 0 }; export const tonoDentro = (v) => { LAMP.value = v; };
export function materialDentro(tex, env) {
  if (MAT && MAT.envMap === env) return MAT; const m = materialMuebles(tex, { on: true, extra: { envMap: env, envMapIntensity: 0.32 } }); m.userData.pre = PRE; m.userData.fin = FIN; m.userData.clave = 'libre';
  m.userData.uni = { uSonda: { value: null }, uSitio: { value: new THREE.Vector4() }, uCaja: { value: new THREE.Vector4() }, uPlanta: { value: new THREE.Vector3() }, uClaro: { value: 1.65 }, uLampara: LAMP }; m.userData.vidrio = new THREE.MeshLambertMaterial({ color: 0xE6F0F2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }); return (MAT = m);
}

// ---------------- La casa ----------------
// y: a qué altura está el suelo de la casa, en metros · devuelve { grupo, plantas: [{ obra, techo, cosas }], muebles, suelta() }
export function dentro(c, pl, { tex, env, q = 1, y = 0 }) {
  const mt = materialDentro(tex, env), sem = c.sem || 1, e = pl.esc, G = new THREE.Group(), { o, u } = pl.m, carp = madera(MADERA[c.mad || 0][1], 0.55), mallas = [], plantas = [], todos = [], sube = (k) => !!e && (k < pl.pl - 1 || pl.azotea);
  G.position.set(o[0] * E, (ACERA + y) * E, o[1] * E); G.rotation.y = Math.atan2(-u[1], u[0]); G.scale.setScalar(E);
  const malla = (t, som = true) => { if (!t.P.length) return null; const m = new THREE.Mesh(t.build(), mt); m.castShadow = som; m.receiveShadow = true; mallas.push(m); G.add(m); return m; };
  for (const p of pl.plantas) {
    const b = p.k * PISO, t = new Taller(), te = new Taller(), co = new Taller();
    for (const s of p.salas) {
      const n = s.P.length, ent = s.id[0] === 'E', ms = SUELO[s.t] || SUELO.sala, L = PARED[s.t], mp = L ? mat(L[Math.floor(azar(sem, 60 + p.k * 7 + s.id.charCodeAt(0)) * L.length)], 'cal', 0.95) : CAL, zo = ZOC[s.t];
      // suelo y techo, con el hueco de la escalera
      const bajo = ent && p.k > 0 && e, alto = ent && sube(p.k), Ps = bajo ? quita(s.P, e.x0, e.y0 + HUECO, e.x1, e.y1) : [s.P], Pt = alto ? quita(s.P, e.x0, e.y0 + HUECO, e.x1, e.y1) : [s.P]; for (const P of Ps) horiz(t, ms, P, b); for (const P of Pt) horiz(te, CAL, P, b + TECHO, false);
      if (alto) { const H = [[e.x0, e.y0 + HUECO], [e.x1, e.y0 + HUECO], [e.x1, e.y1], [e.x0, e.y1]]; for (let i = 0; i < 4; i++) { const A = H[i], B = H[(i + 1) % 4], f = fueraDe(A, B), l = dist(A, B); muro(te, CAL, { a: A, d: [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n: [-f[0], -f[1]] }, 0, l, b + TECHO, b + PISO); } }
      const X = s.P.map((v) => v[0]), xa = Math.min(...X), xb = Math.max(...X); if (s.t !== 'aseo' && !ent) for (let x = xa + 0.45; x < xb - 0.2; x += 0.72) { let y0 = 1e9, y1 = -1e9; for (const xx of [x - 0.07, x + 0.07]) { const R = recorta(recorta(s.P, [xx - 0.002, 0], [-1, 0]), [xx + 0.002, 0], [1, 0]); if (R.length < 3) { y0 = 1; y1 = 0; break; } const Y = R.map((v) => v[1]); y0 = Math.min(y0, Math.min(...Y)); y1 = Math.max(y1, Math.max(...Y)); } if (y1 - y0 > 0.6) te.box(VIGA, 0.13, 0.15, y1 - y0, x, b + TECHO - 0.14, -(y0 + y1) / 2, { b: 0, g: 2 }); }
      // paredes
      for (let i = 0; i < n; i++) {
        const a = s.P[i], B = s.P[(i + 1) % n], l = dist(a, B); if (l < 0.02) continue; const f = fueraDe(a, B), w = { a, d: [(B[0] - a[0]) / l, (B[1] - a[1]) / l], n: [-f[0], -f[1]] }, H = [];
        const mira = (h, y0, y1, int, dir) => { const t0 = (h.c[0] - a[0]) * w.d[0] + (h.c[1] - a[1]) * w.d[1], v = Math.abs((h.c[0] - a[0]) * w.n[0] + (h.c[1] - a[1]) * w.n[1]); if (Math.abs(dir[0] * w.d[0] + dir[1] * w.d[1]) > 0.985 && v < (int ? 0.09 : 0.5) && t0 > 0 && t0 < l) H.push({ a: Math.max(0, t0 - h.w / 2), b: Math.min(l, t0 + h.w / 2), y0, y1, int }); };
        for (const h of p.huecos) if (h.s === s.id) mira(h, h.y0, h.y1, 0, h.d); for (const h of p.puertas) if (h.a === s.id || h.b === s.id) mira(h, 0, h.h, 1, h.v ? [0, 1] : [1, 0]); H.sort((x, y) => x.a - y.a);
        const alza = (u0, u1, y0, y1) => { if (zo && y0 < zo[1]) { muro(t, zo[0], w, u0, u1, b + y0, b + Math.min(y1, zo[1])); y0 = Math.min(y1, zo[1]); } muro(t, mp, w, u0, u1, b + y0, b + y1); }; let x = 0;
        const zoc = (u0, u1) => { if (u1 - u0 < 0.05) return; if (zo) listón(t, mat(0x2F5F9A, 'liso', 0.3), w, u0, u1, b + zo[1], b + zo[1] + 0.03, 0, 0.012); else listón(t, ms === SUELO.cocina || ms === SUELO.despensa ? mat(0xB9694A, 'cal', 0.6) : carp, w, u0, u1, b, b + 0.09, 0, 0.012); };
        for (const h of H) { alza(x, h.a, 0, TECHO); zoc(x, h.a); alza(h.a, h.b, 0, h.y0); alza(h.a, h.b, h.y1, TECHO); if (h.y0 > (zo ? zo[1] : 0.3)) zoc(h.a, h.b); x = h.b; if (h.y0 < 0.3) { const g = 0.07; listón(t, carp, w, h.a - g, h.a, b, b + h.y1 + g, 0, 0.02); listón(t, carp, w, h.b, h.b + g, b, b + h.y1 + g, 0, 0.02); listón(t, carp, w, h.a, h.b, b + h.y1, b + h.y1 + g, 0, 0.02); } else listón(t, mat(0xC67A50, 'cal', 0.7), w, h.a - 0.05, h.b + 0.05, b + h.y0 - 0.03, b + h.y0, -0.03, 0.05); if (h.int) { const j = (uu, s2) => { const q0 = [a[0] + w.d[0] * uu, a[1] + w.d[1] * uu], q1 = [q0[0] - w.n[0] * TAB * 0.5, q0[1] - w.n[1] * TAB * 0.5]; cara(t, carp, v3(q0, b), v3(q1, b), v3(q1, b + h.y1), v3(q0, b + h.y1), [w.d[0] * s2, 0, -w.d[1] * s2], [[0, 0], [0.1, 0], [0.1, 2], [0, 2]]); }; j(h.a, 1); j(h.b, -1); } }
        alza(x, l, 0, TECHO); zoc(x, l);
      }
      const L0 = muebla(pl, p, s, ent && e ? [[[e.x0 - 0.02, e.y0 - 0.85], [e.x1, e.y0 - 0.85], [e.x1, e.y1 + 0.85], [e.x0 - 0.02, e.y1 + 0.85]]] : [], sem + p.k * 5);
      for (const m of L0) { if (m.techo && ent) { const y = e ? Math.min(...s.P.map((v) => v[1])) + 0.75 : m.y; m.y = y; } todos.push({ ...m, k: p.k, s: s.id }); co.push(m.x, b + (m.techo ? TECHO : m.h), -m.y, Math.atan2(m.n[0], -m.n[1])); try { MUEBLES[m.i](co, undefined, undefined, q); } catch (err) { /* un mueble que no salga no impide ver la casa */ } co.pop(); }
    }
    // umbrales
    for (const h of p.puertas) { const w = h.w / 2 + 0.002, g = TAB / 2 + 0.004, P = h.v ? [[h.c[0] - g, h.c[1] - w], [h.c[0] + g, h.c[1] - w], [h.c[0] + g, h.c[1] + w], [h.c[0] - g, h.c[1] + w]] : [[h.c[0] - w, h.c[1] - g], [h.c[0] + w, h.c[1] - g], [h.c[0] + w, h.c[1] + g], [h.c[0] - w, h.c[1] + g]]; horiz(t, mat(0xE8DCC4, 'marmol', 0.3), P, b + 0.004); const m = carp, y = b + h.h; horiz(t, m, P, y, false); }
    for (const h of p.huecos) if (h.y0 < 0.3) { const d = [h.d[0] * h.w / 2, h.d[1] * h.w / 2], n = [-h.n[0] * (h.g + 0.01), -h.n[1] * (h.g + 0.01)], P = [[h.c[0] - d[0], h.c[1] - d[1]], [h.c[0] + d[0], h.c[1] + d[1]], [h.c[0] + d[0] + n[0], h.c[1] + d[1] + n[1]], [h.c[0] - d[0] + n[0], h.c[1] - d[1] + n[1]]]; horiz(t, mat(0xE8DCC4, 'marmol', 0.3), areaDe(P) > 0 ? P : P.reverse(), b + 0.006); }
    if (sube(p.k)) escalera(t, e, b, carp, pl.vuelto, p.k);
    if (p.k > 0 && e) baranda(t, e, b, pl.vuelto);
    plantas.push({ obra: malla(t), techo: malla(te), cosas: malla(co, true) });
  }
  // cristales
  const gl = new Taller(); for (const p of pl.plantas) for (const h of p.huecos) if (h.t !== 'puerta' && h.t !== 'patio') { const w = { a: h.c, d: h.d, n: h.n }; muro(gl, M.loza, w, -h.w / 2, h.w / 2, p.k * PISO + h.y0, p.k * PISO + h.y1, -Math.min(0.2, h.g - 0.1)); }
  let vid = null; if (gl.P.length) { vid = new THREE.Mesh(gl.build(), mt.userData.vidrio); vid.renderOrder = 3; G.add(vid); mallas.push(vid); }
  const so = sonda(pl, todos), U = mt.userData.uni; if (U.uSonda.value) U.uSonda.value.dispose(); U.uSonda.value = so.t; U.uSitio.value.set(o[0] * E, o[1] * E, u[0], u[1]); U.uCaja.value.set(...so.b); U.uPlanta.value.set(so.n, PISO, (ACERA + y) * E); G.updateMatrixWorld(true);
  return { grupo: G, plantas, vidrio: vid, muebles: todos, get tris() { return mallas.reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0); }, suelta() { for (const m of mallas) m.geometry.dispose(); so.t.dispose(); if (U.uSonda.value === so.t) U.uSonda.value = null; } };
}
function escalera(t, e, b, carp, vuelto, k) {
  const n = e.n, r = PISO / n, w = e.x1 - e.x0, x = (e.x0 + e.x1) / 2, huella = mat(0xD9A27E, 'barro', 0.6), tabica = mat(0xFFFFFF, 'azulejo', 0.2);
  for (let i = 1; i < n; i++) { const y0 = e.y0 + (i - 1) * e.hu, y1 = y0 + e.hu, h = b + i * r, L = LADO[huella.l], T = LADO[tabica.l]; cara(t, huella, v3([e.x0, y0 - 0.02], h), v3([e.x1, y0 - 0.02], h), v3([e.x1, y1], h), v3([e.x0, y1], h), [0, 1, 0], [[0, 0], [w / L, 0], [w / L, 0.5], [0, 0.5]]); cara(t, tabica, v3([e.x0, y0], h - r), v3([e.x1, y0], h - r), v3([e.x1, y0], h), v3([e.x0, y0], h), [0, 0, 1], [[0, 0], [w / T, 0], [w / T, -r / T], [0, -r / T]]); }
  cara(t, tabica, v3([e.x0, e.y1], b + PISO - r), v3([e.x1, e.y1], b + PISO - r), v3([e.x1, e.y1], b + PISO), v3([e.x0, e.y1], b + PISO), [0, 0, 1], [[0, 0], [1.6, 0], [1.6, -0.33], [0, -0.33]]);
  // zanca: por debajo y por el lado del paso
  const p = (e.y1 - e.y0) / (PISO - r), g = 0.2, y = (h) => e.y0 + (h + g - r) * p, lx = vuelto ? e.x1 : e.x0, S = vuelto ? 1 : -1; const h0 = 0, h1 = PISO - r - 0.02; cara(t, CAL, v3([e.x0, y(h0)], b + h0), v3([e.x1, y(h0)], b + h0), v3([e.x1, y(h1)], b + h1), v3([e.x0, y(h1)], b + h1), [0, -0.8, -0.6], [[0, 0], [0.6, 0], [0.6, 3], [0, 3]]);
  for (let i = 1; i < n; i++) { const a = e.y0 + (i - 1) * e.hu, c = a + e.hu, top = b + i * r, f = (v) => b + Math.max(0, (v - e.y0) / p - g + r); cara(t, CAL, v3([lx, a], f(a)), v3([lx, c], f(c)), v3([lx, c], top), v3([lx, a], top), [S, 0, 0], [[a, 0], [c, 0], [c, 0.3], [a, 0.3]]); }
  // barandilla
  const X = lx - S * 0.04, bar = M.forja; for (let i = 1; i < n - (k < 0 ? 0 : 1); i += 1) { const yy = e.y0 + (i - 0.5) * e.hu, h = b + i * r; t.box(bar, 0.016, 0.88, 0.016, X, h, -yy, { b: 0 }); } const l = Math.hypot(e.y1 - e.y0, PISO), an = Math.atan2(PISO - r * 2, e.y1 - e.y0 - e.hu); t.push(X, b + PISO / 2 + 0.92, -(e.y0 + e.y1) / 2, 0, 1, an); t.box(carp, 0.055, 0.045, l * 0.94, 0, 0, 0, { b: 0.012, g: 2 }); t.pop();
}
function baranda(t, e, b, vuelto) { // la del hueco, en el piso al que se llega
  const lx = vuelto ? e.x1 + 0.03 : e.x0 - 0.03, y0 = e.y0 + HUECO, y1 = e.y1, x0 = Math.min(lx, vuelto ? e.x0 : e.x1), x1 = Math.max(lx, vuelto ? e.x0 : e.x1), n = Math.round((y1 - y0) / 0.13); for (let i = 0; i <= n; i++) t.box(M.forja, 0.016, 0.94, 0.016, lx, b, -(y0 + ((y1 - y0) * i) / n), { b: 0 }); t.box(VIGA, 0.055, 0.045, y1 - y0 + 0.05, lx, b + 0.94, -(y0 + y1) / 2, { b: 0.012, g: 2 }); const m = Math.round((x1 - x0) / 0.13); for (let i = 1; i <= m; i++) t.box(M.forja, 0.016, 0.94, 0.016, x0 + ((x1 - x0) * i) / m, b, -(y0 - 0.03), { b: 0 }); t.box(VIGA, x1 - x0, 0.045, 0.055, (x0 + x1) / 2, b + 0.94, -(y0 - 0.03), { b: 0.012, g: 0 });
}
