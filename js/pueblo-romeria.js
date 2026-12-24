// La romería de Guaditoca en marcha: el guion, los caballistas, la Virgen de pastora a hombros, los romeros a pie y las carretas de
// bueyes. En abril va de la ermita al pueblo y en septiembre, del pueblo a la ermita. De cuando en cuando paran a cantarle y bailarle;
// en septiembre se anda en silencio. La monta js/pueblo-fiestas.js y la ermita es la de js/pueblo-ermita.js.
import * as THREE from './lib/three.min.js';
import { hash2 } from './pueblo-terreno.js';
import { traza } from './pueblo-ruta.js';
import { Builder } from './pueblo-modelos.js';
import { crearManchas } from './gente-lejos.js';
import { crearCuadra, CAPAS, BUEYES, SILLA } from './pueblo-caballos.js';
import { hazPaso, hazImagenes } from './pueblo-pasos.js';
import { brazo } from './pueblo-ferial.js';
import { romeros } from './gente-fiestas.js';

const PI = Math.PI, U = 10, NO = { noao: true }, lim = (x, a, b) => (x < a ? a : x > b ? b : x), suave = (x) => x * x * (3 - 2 * x);
const VEL = 0.085, PASO = 1.42, RUEDA = 0.066, YUNTA = 0.315; // unidades por segundo · metros que avanza un caballo en cada ciclo · radio de las ruedas · del eje de la carreta a los bueyes
const COMPAS = 2.07; // segundos: el de js/ambiente-banda.js

// ---------------- Las carretas ----------------
// En unidades del pueblo, con el eje en el origen y la yunta hacia +Z
const LAZOS = [[0xB3202A, 0xE0A92F], [0x0D6E48, 0xD9788A], [0x2B5C9B, 0xE0A92F]], MADERA = 0x6B4427, CLARA = 0x8C6238, LONA = 0xF4F0E6;
function carreta(b, i) {
  const [c1, c2] = LAZOS[i % 3], w = 0.078, l = 0.14, y = 0.09, n = b.lite ? 6 : 12; b.box(w * 2, 0.012, l * 2, 0, y - 0.012, 0, CLARA, NO); for (const s of [-1, 1]) { b.box(0.008, 0.034, l * 2, s * w, y, 0, MADERA, NO); b.cbox(0.012, 0.012, 0.012, s * (w + 0.012), RUEDA, 0, MADERA, NO); } b.box(w * 2, 0.034, 0.008, 0, y, -l, MADERA, NO); b.cbox(w * 2 + 0.05, 0.012, 0.012, 0, RUEDA, 0, MADERA, NO);
  b.cbox(0.012, 0.012, 0.27, 0, 0.094, l + 0.12, MADERA, { noao: true, rx: -0.13 }); b.cbox(0.118, 0.014, 0.014, 0, 0.141, YUNTA + 0.065, MADERA, NO); for (const s of [-1, 1]) b.box(w * 2 - 0.012, 0.034, 0.028, 0, y, s * 0.06, CLARA, NO); // el pértigo, el yugo y los asientos
  // El toldo: un medio cañón sobre dos paredes, con volantes en las bocas y guirnaldas de flores de papel
  const P = (k) => { const a = PI - (k / n) * PI; return [Math.cos(a) * (w + 0.006), 0.196 + Math.sin(a) * 0.07]; }; for (let k = 0; k < n; k++) { const [x0, y0] = P(k), [x1, y1] = P(k + 1); for (const [m, ctr] of [[1, 0.19], [0.985, 0.6]]) b.quad([x0 * m, y0, l + 0.012], [x1 * m, y1, l + 0.012], [x1 * m, y1, -l - 0.012], [x0 * m, y0, -l - 0.012], m === 1 ? LONA : 0xDDD5C4, [0, ctr === 0.6 ? 0.6 : 0.19, 0], NO); }
  for (const s of [-1, 1]) { for (const z of [-1, -0.33, 0.33, 1]) b.cbox(0.005, 0.075, 0.005, s * (w + 0.003), y + 0.07, z * l, MADERA, NO); for (let k = 0; k < 6; k++) b.quad([s * (w + 0.007), 0.2, -l + (k * l) / 3], [s * (w + 0.007), 0.2, -l + ((k + 1) * l) / 3], [s * (w + 0.012), 0.176, -l + ((k + 0.9) * l) / 3], [s * (w + 0.012), 0.176, -l + ((k + 0.1) * l) / 3], k % 2 ? c1 : LONA, [0, 0.19, -l + ((k + 0.5) * l) / 3], NO); }
  for (const z of [l + 0.016, -l - 0.016]) for (let k = 0; k <= (b.lite ? 8 : 16); k++) { const u = k / (b.lite ? 8 : 16), a = PI * u, x = Math.cos(a) * (w + 0.009), yy = 0.198 + Math.sin(a) * 0.075; b.ico(b.lite ? 0.013 : 0.0088, x, yy, z, [c1, LONA, c2, 0x4E7A46][k % 4], { noao: true, keep: true }); }
  if (!b.lite) for (const s of [-1, 1]) { for (let k = 0; k <= 12; k++) { const u = k / 12, yy = 0.118 - 0.016 * Math.sin(((u * 3) % 1) * PI); b.ico(0.0062, s * (w + 0.008), yy, -l + u * l * 2, [c2, LONA, c1][k % 3], NO); } for (let k = 0; k < 4; k++) b.cbox(0.004, 0.034, 0.002, s * 0.05 + (k - 1.5) * 0.004, 0.117, YUNTA + 0.075, k % 2 ? c1 : c2, NO); }
}
function rueda(b) { for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, e = ((i + 1) / 14) * PI * 2, q = (r, t, x) => [x, Math.sin(t) * r, Math.cos(t) * r], R = RUEDA, r = RUEDA * 0.84; for (const s of [-1, 1]) { b.quad(q(r, a, s * 0.0045), q(R, a, s * 0.0045), q(R, e, s * 0.0045), q(r, e, s * 0.0045), MADERA, [0, Math.sin(a) * 0.055, Math.cos(a) * 0.055], NO); } b.quad(q(R, a, -0.0045), q(R, a, 0.0045), q(R, e, 0.0045), q(R, e, -0.0045), 0x4A4A4C, [0, 0, 0], NO); b.quad(q(r, a, -0.0045), q(r, a, 0.0045), q(r, e, 0.0045), q(r, e, -0.0045), MADERA, [0, Math.sin(a) * 9, Math.cos(a) * 9], NO); } for (let i = 0; i < 7; i++) b.cbox(0.005, RUEDA * 1.72, 0.0055, 0, 0, 0, CLARA, { noao: true, keep: true, rx: (i / 7) * PI }); b.cyl(0.0105, 0.0105, 0.02, 10, 0, 0, 0, MADERA, { noao: true, rz: PI / 2, center: true }); }
// El guion de la hermandad: blanco y oro, con la M de María
function guion(b) { const O = 0xC79A35, z = 0.036; b.cyl(0.0016, 0.0016, 0.25, 6, 0, 0.055, z, 0xC4C9CE, NO); b.cbox(0.074, 0.003, 0.003, 0, 0.288, z, O, NO); b.ico(0.005, 0, 0.31, z, O, NO); for (const [d, c, e] of [[0.0015, 0xF6F2E8, 0], [0.001, O, 0.0035]]) { const w = 0.034 + e * 0.8, y1 = 0.287, y0 = 0.175 - e, p = [[-w, y1], [w, y1], [w, y0], [w * 0.5, y0 + 0.018], [0, y0 - 0.014], [-w * 0.5, y0 + 0.018], [-w, y0]]; for (const s of [1, -1]) for (let i = 1; i < p.length - 1; i++) b.tri([...p[0], z + s * d], [...p[i], z + s * d], [...p[i + 1], z + s * d], c, [0, 0.23, z - s], NO); } for (const [x, a] of [[-0.013, 0], [0.013, 0], [-0.0065, 0.55], [0.0065, -0.55]]) for (const s of [1, -1]) b.cbox(0.0035, a ? 0.022 : 0.034, 0.001, x, a ? 0.244 : 0.238, z + s * 0.0022, O, { noao: true, rz: a }); }

// raiz: de dónde cuelga · mat: el material de los edificios · quieto: «Reducir animaciones» · sube: del pueblo a la ermita
export function crearRomeria({ raiz, mat, quieto, sube }) {
  const grupo = new THREE.Group(), S = new THREE.Group(), sombras = crearManchas(6); raiz.add(grupo); S.scale.setScalar(1 / U); S.add(sombras.malla); grupo.add(S); grupo.visible = false;
  let ruta = null, calles = null, red = null, nivel = 3, s = 0, marcha = quieto ? 0 : 1, prisa = 1, anda = !quieto, reloj = 30, t = 0, largo = 0, gente = [], jinetes = [], carros = [], cuadra = null, vivo = true, virgen = null, dV = 0; const a = {}, b = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), E = new THREE.Vector3(1, 1, 1), eu = new THREE.Euler(0, 0, 0, 'YXZ');

  // ---- La Virgen, en sus andas ----
  const V = (() => { const geo = [1, 0].map((l) => hazPaso('pastora', l).geo), malla = new THREE.Mesh(geo[0], mat); malla.rotation.order = 'YXZ'; malla.receiveShadow = true; grupo.add(malla); return { geo, malla, im: null, de: null, pide: false, fuera: true, a: 0, y: 0 }; })();
  function viste(vecinos) {
    const o = vecinos.sastre(); if (V.im && V.de === o.taller) { for (const f of V.im.figs) f.malla.material = o.mat; return; } if (V.pide) return;
    V.pide = true; hazImagenes('pastora', o.taller, o.mat, mat, true).then((im) => { V.pide = false; if (!vivo || vecinos.sastre().taller !== o.taller) { im.suelta(); return; } if (V.im) { V.malla.remove(V.im.g); V.im.suelta(); } V.im = im; V.de = o.taller; V.malla.add(im.g); }, () => { setTimeout(() => { V.pide = false; }, 5000); });
  }
  const estandarte = (() => { const q = new Builder(195, 0); q.liso = true; guion(q); const m = new THREE.Mesh(q.build().geo, mat); grupo.add(m); return m; })(), ruedaG = (() => { const q = new Builder(196, 0); q.liso = true; rueda(q); return q.build().geo; })(), carrosG = []; let ruedas = null;

  // ---- El orden, de delante atrás. d: a qué distancia de la cabeza · lx: a qué lado ----
  function forma(tope) {
    const L = [], rico = nivel > 2; jinetes = []; carros = []; let D = 0, c = 0; const va = (k, que, d, lx, mas) => L.push({ k, que, d, lx, ...mas }), monta = (x, grupa) => { const i = c++; jinetes.push({ d: D, x, f: hash2(i, 5, 8), capa: CAPAS[(i * 5 + 1) % 6] }); va(`j${i}`, 'jinete', D, x, { c: i }); if (grupa) va(`g${i}`, 'grupa', D, x, { c: i, atras: 1 }); };
    va('gui', 'guion', D, 0); D += 0.34; for (const x of nivel > 1 ? [-1, 1] : [0]) monta(x * 0.085, rico && x > 0); D += 0.32;
    const pie = (filas, g) => { for (let f = 0; f < filas; f++) { const n = 3 + ((f + g) % 2); for (let i = 0; i < n; i++) { const h = hash2(f * 7 + i, g, 12), pareja = f === 1 && i < 2 ? g * 2 : null; va(`p${g}.${f}.${i}`, pareja != null ? (i ? 'el' : 'ella') : h < 0.1 && f ? 'nene' : h < 0.6 ? 'ella' : 'el', D + (hash2(f, i, g + 5) - 0.5) * 0.045, (i - (n - 1) / 2) * 0.075 + (h - 0.5) * 0.02, { pareja, e: i, f: h }); } D += 0.115; } };
    pie(nivel > 3 ? 3 : 2, 1); D += 0.17; dV = D; for (const x of [-1, 1]) for (const z of nivel > 1 ? [0.168, 0.112, -0.112, -0.168] : [0.14, -0.14]) va(`v${x}${z}`, 'porta', D - z, x * 0.0555, { l: -x }); D += 0.33; pie(nivel > 3 ? 4 : nivel > 1 ? 3 : 2, 2); D += 0.2;
    for (let f = 0; f < (nivel > 3 ? 3 : nivel > 1 ? 2 : 1); f++) { for (const x of [-1, 1]) monta(x * 0.085 + (hash2(f, x, 3) - 0.5) * 0.02, rico && f === 1 && x < 0); D += 0.32; } D += 0.3;
    const n = nivel > 3 ? 3 : nivel > 1 ? 2 : 1; for (let i = 0; i < n; i++) { if (D + 0.9 > tope) break; carros.push({ d: D + 0.2, i }); va(`b${i}`, 'boyero', D - 0.26, -0.155, {}); [[-0.036, 0.062, 0], [0.036, 0.062, 0], [0.036, -0.058, 1], [-0.036, -0.058, 0]].slice(0, rico ? 4 : 2).forEach(([x, z], j) => va(`d${i}.${j}`, j === 2 ? 'nene' : (i + j) % 3 === 2 ? 'el' : 'ella', D + 0.2, x, { dentro: 1, c: i, lz: z })); D += 0.86; } if (nivel > 1) pie(1, 3); largo = D; return L;
  }

  const ciclo = () => ruta.largo + largo + 0.8, fuera = (q) => q < 0.12 || q > ruta.largo - 0.12, rumbo = (q, e) => { ruta.punto(q + e, a); ruta.punto(q - e, b); return Math.atan2(a.x - b.x, a.z - b.z); };
  // El punto que va a q del principio, x hacia un lado: [x, y, z, rumbo, cuesta]
  const en = (q, x, e = 0.06) => { const g = rumbo(q, e), y = (a.y + b.y) / 2, cu = Math.atan2(a.y - b.y, 2 * e); ruta.punto(q, a); return [a.x + x * Math.cos(g), y + 0.018, a.z - x * Math.sin(g), g, cu]; };
  function coloca(cam) {
    sombras.empieza(); const q = s - dV, m = V.malla; V.fuera = fuera(q); m.visible = !V.fuera; if (!V.fuera) { const [x, y, z, g, cu] = en(q, 0, 0.17), k = s * U * 0.72 * PI; V.a = g; m.rotation.set(-cu, g, Math.sin(k) * 0.012 * marcha); m.position.set(x, y + Math.abs(Math.cos(k)) * 0.0016 * marcha, z); m.updateMatrixWorld(); sombras.pon(x * U, y * U, z * U, 0.7, 1.7, g); }
    if (cuadra) { cuadra.empieza(); const v = marcha * prisa, cerca = (x, y, z) => !!cam && (nivel > 2 ? 3.4 : 1.4) > Math.hypot(cam.position.x - x, cam.position.y - y, cam.position.z - z); for (const j of jinetes) { const p = s - j.d; j.h = null; if (fuera(p)) continue; const [x, y, z, g, cu] = en(p, j.x); j.h = { x, y: y - 0.004, z, a: g, in: cu, f: (p * U) / PASO + j.f }; cuadra.pon('caballo', x * U, (y - 0.004) * U, z * U, g, j.h.f, v, t + j.f * 7, j.capa, cerca(x, y, z), cu, 1); }
      carros.forEach((c, i) => { const p = s - c.d, no = fuera(p + 0.05) || fuera(p + YUNTA); c.malla.visible = !no; c.no = no; if (no) return; const [x, y, z, g, cu] = en(p, 0, 0.12); c.x = x; c.y = y; c.z = z; c.a = g; eu.set(-cu, g, 0); c.malla.position.set(x, y - 0.004, z); c.malla.rotation.copy(eu); c.malla.updateMatrixWorld(); sombras.pon(x * U, y * U, z * U, 1.05, 1.9, g); for (const l of [-1, 1]) { const [X, Y, Z, h, k] = en(p + YUNTA, l * 0.039); cuadra.pon('buey', X * U, (Y - 0.004) * U, Z * U, h, ((p * U) / PASO + (l > 0 ? 0.45 : 0)) * 0.9, v * 0.8, t + i * 3 + l, BUEYES[(i + (l > 0 ? 1 : 0)) % 2], cerca(X, Y, Z), k, 1); } });
      cuadra.acaba(); if (ruedas) { carros.forEach((c, i) => [-1, 1].forEach((l, j) => { if (c.no) { ruedas.setMatrixAt(i * 2 + j, M.makeScale(0, 0, 0)); return; } M.compose(P.set(l * 0.093, RUEDA, 0), Q.setFromEuler(eu.set(((s - c.d) / RUEDA) % (PI * 2), 0, 0)), E); ruedas.setMatrixAt(i * 2 + j, M.premultiply(c.malla.matrixWorld)); })); ruedas.instanceMatrix.needsUpdate = true; } } sombras.acaba();
  }
  // Dónde está cada cual: [x, y, z, hacia dónde mira, si no se ve]
  function sitio(q) {
    if (q.que === 'jinete' || q.que === 'grupa') { const h = jinetes[q.c].h; if (!h) return [0, 0, 0, 0, true]; const at = q.atras ? -0.036 : 0.004; return [h.x + Math.sin(h.a) * at, h.y + (q.atras ? 0.1025 : (SILLA * 1.03 - 0.71) / U) + Math.abs(Math.sin(h.f * PI * 2)) * 0.0018 * marcha * prisa + Math.sin(h.in) * at, h.z + Math.cos(h.a) * at, h.a + (q.atras ? PI / 2 : 0), false]; }
    if (q.dentro) { const c = carros[q.c]; if (c.no) return [0, 0, 0, 0, true]; const k = Math.cos(c.a), n = Math.sin(c.a); return [c.x + q.lx * k + q.lz * n, c.y + 0.079, c.z - q.lx * n + q.lz * k, c.a + (q.lz > 0 ? 0 : PI), false]; } const p = s - q.d; if (fuera(p)) return [0, 0, 0, 0, true]; const [x, y, z, g] = en(p, q.lx); return [x, y, z, g, false];
  }

  const banda = () => { if (!ruta || quieto) return null; const p = s - dV; if (fuera(p)) return null; ruta.punto(p, a); return { x: a.x, z: a.z, toque: marcha < 0.3 ? 'romeria' : sube ? null : 'camino' }; }; // en septiembre se anda en silencio
  const cerca = (x, z, X, Z, g, ancho, hondo) => { const dx = x - X, dz = z - Z, k = Math.cos(g), m = Math.sin(g); return Math.abs(dx * k - dz * m) < ancho && Math.abs(dx * m + dz * k) < hondo; };

  return {
    banda, get hay() { return !!ruta; }, get ruta() { return ruta; }, pasa: (i) => !!calles && calles.has(red.casilla(i)), get marcha() { return marcha; }, get largo() { return largo; },
    foco(atras) { if (!ruta) return null; const p = lim(s - dV, 0.3, ruta.largo - 0.3), g = rumbo(p, 0.1); ruta.punto(p - atras * 0.3, a); return { x: a.x, y: a.y, z: a.z, a: g }; },
    mira(d) { const p = lim(s - d, 0.3, ruta.largo - 0.3), g = rumbo(p, 0.1); ruta.punto(p, a); return { x: a.x, y: a.y, z: a.z, a: g }; }, // para las pruebas
    choca: (x, z, r) => !!ruta && ((!V.fuera && cerca(x, z, V.malla.position.x, V.malla.position.z, V.a, 0.08 + r, 0.2 + r)) || carros.some((c) => !c.no && cerca(x, z, c.x + Math.sin(c.a) * 0.13, c.z + Math.cos(c.a) * 0.13, c.a, 0.11 + r, 0.3 + r)) || jinetes.some((j) => j.h && cerca(x, z, j.h.x, j.h.z, j.h.a, 0.03 + r, 0.12 + r))),
    // Como la procesión (js/pueblo-semana.js). W trae además la ermita
    monta(W, x, z, postes, calidad) {
      const L = W.ermita && W.ermita.hasta(x, z), era = ruta; nivel = calidad; gente = []; if (cuadra) cuadra.suelta(); cuadra = null; if (ruedas) { grupo.remove(ruedas); ruedas.dispose(); ruedas = null; } for (const c of carros) grupo.remove(c.malla); carros = []; ruta = L && L.length > 11 ? traza({ L: sube ? [...L].reverse() : L, cerrado: false, en: 0 }, W.suelo, null, W.red.centro) : null; red = W.red; grupo.visible = !!ruta; calles = ruta && new Set(L.filter((i) => W.map[i] < 0)); if (!ruta) return [];
      const F = romeros(forma(ruta.largo - 1)); for (const c of carros) { if (!carrosG[c.i]) { const q = new Builder(197 + c.i, 0); q.liso = true; carreta(q, c.i); carrosG[c.i] = q.build().geo; } c.malla = new THREE.Mesh(carrosG[c.i], mat); c.malla.receiveShadow = true; grupo.add(c.malla); } if (carros.length) { ruedas = new THREE.InstancedMesh(ruedaG, mat, carros.length * 2); ruedas.frustumCulled = false; grupo.add(ruedas); } cuadra = crearCuadra(S, carros.length ? ['caballo', 'buey'] : ['caballo'], Math.max(jinetes.length, carros.length * 2));
      // Al entrar, la Virgen va por mitad del campo; con «Reducir animaciones», ahí se queda, con todos detrás
      const campo = W.ermita.sitio.campo, mitad = lim(sube ? ruta.largo - campo * 0.5 : campo * 0.5, 0.8, ruta.largo - 0.8); if (quieto) s = lim(mitad + dV, Math.min(largo + 0.2, ruta.largo - 0.2), ruta.largo - 0.2); else if (!era) s = mitad + dV; s = ((s % ciclo()) + ciclo()) % ciclo(); coloca(null);
      for (const q of F) { const [X, Y, Z, g] = sitio(q); gente.push({ ...q, x: X, y: Y, z: Z, a: g, k: `r${q.k}` }); }
      // Unos cuantos esperan delante de la ermita
      const E0 = W.ermita, D = [[-0.35, 1.25, 0.3], [-0.28, 1.34, 2.6], [0.4, 1.12, -0.6], [0.48, 1.2, -1.2], [-0.75, 1.55, 1.2], [0.2, 1.3, 0.2]].slice(0, nivel > 2 ? 6 : 3), W2 = romeros([...F.map(({ k, que }) => ({ k, que })), ...D.map((_, i) => ({ k: `m${i}`, que: i % 2 ? 'el' : 'ella' }))]).slice(F.length); D.forEach(([u, v, g], i) => { const [X, Z] = E0.alli(u, v), q = W2[i]; gente.push({ k: `rm${i}`, x: X, y: null, z: Z, a: E0.sitio.a + g, n: q.n, v: q.v, fijo: 1 }); });
      return gente;
    },
    // dt, segundos · yo: quien pasea, o null
    paso(dt, vecinos, cam, yo) {
      if (!ruta) return; viste(vecinos); const lejos = V.fuera ? 99 : V.malla.position.distanceTo(cam.position), k = lejos < (nivel > 2 ? 5 : 1.6) ? 1 : 0; if (V.malla.geometry !== V.geo[k]) V.malla.geometry = V.geo[k]; if (V.im) { V.im.g.visible = lejos < 45; V.im.nivel(lejos < 0.75 && nivel > 3 ? 0 : lejos < 2.4 ? 1 : 2); }
      if (!quieto) { // andan un rato y paran a cantar. Si quien pasea se pone delante, esperan
        t = (t + dt) % 628.3; const tapa = yo && [[s, 0.1], [s - dV + 0.2, 0.3], ...carros.map((c) => [s - c.d + 0.5, 0.35])].some(([q, h]) => { if (fuera(q)) return false; const g = rumbo(q, 0.06); ruta.punto(q, a); return cerca(yo.x, yo.z, a.x + Math.sin(g) * h * 0.5, a.z + Math.cos(g) * h * 0.5, g, 0.13, h * 0.5); }); prisa += lim((tapa ? 0 : 1) - prisa, -dt * 1.6, dt * 0.6);
        if ((reloj -= dt) < 0) { anda = !anda; reloj = anda ? 34 + Math.random() * 14 : 15 + Math.random() * 5; } marcha += lim((anda ? 1 : 0) - marcha, -dt * 0.7, dt * 0.5); s = (s + VEL * marcha * prisa * dt) % ciclo();
      } coloca(cam); const para = quieto ? 0 : suave(lim((0.5 - marcha) * 2, 0, 1)), f = t / COMPAS;
      for (const q of gente) {
        if (q.fijo) continue; const [x, y, z, g, no] = sitio(q); if (q.que === 'guion') { estandarte.visible = !no; if (!no) { estandarte.position.set(x, y, z); estandarte.rotation.y = g; } }
        const p = vecinos.fijo(q.k); if (!p) continue; p.fuera = no; if (no) continue; p.x = x * U; p.y = y * U; p.z = z * U; p.puesto.giro = p.rumbo = p.quiere = g; p.puesto.vel = q.que === 'jinete' || q.que === 'grupa' || q.dentro ? 0 : VEL * U * marcha * prisa;
        if (q.baile && para > 0.02) { // las parejas bailan; los demás las acompañan con las palmas
          const l = q.e ? -1 : 1, h = Math.sin(f * PI) * 0.5, F = q.baile, k1 = 0.5 + 0.5 * Math.sin(f * PI + q.e * PI), k2 = 1 - k1; brazo(F, 0, 1, k1, t * 3 + q.e); brazo(F, 3, -1, k2, t * 3 + 1 + q.e); p.fuerza = para > 0.35 ? F : null; p.puesto.brazo = p.fuerza ? 2.7 : 0; p.puesto.giro = p.quiere = p.rumbo = g + para * (l * (PI / 2) + h); p.x += Math.cos(g) * -l * 0.12 * para; p.z -= Math.sin(g) * -l * 0.12 * para;
        } else if (q.palma) { p.fuerza = para > 0.35 ? q.palma : null; if (p.fuerza) { const c = Math.pow(Math.abs(Math.sin(f * PI * 3 + (q.f > 0.5 ? PI / 2 : 0))), 0.6); for (const i of [0, 3]) q.palma[i + 1][1] = -(i ? -1 : 1) * (0.62 - c * 0.3); if (!V.fuera) { p.ve = [V.malla.position.x * U, (V.malla.position.y + 0.32) * U, V.malla.position.z * U]; p.atento = Math.max(p.atento, 0.3); } } }
      }
    },
    luz() {}, brilla() {},
    suelta() { vivo = false; raiz.remove(grupo); for (const g of V.geo) g.dispose(); if (V.im) V.im.suelta(); estandarte.geometry.dispose(); ruedaG.dispose(); for (const g of carrosG) if (g) g.dispose(); if (ruedas) ruedas.dispose(); if (cuadra) cuadra.suelta(); sombras.suelta(); },
  };
}
