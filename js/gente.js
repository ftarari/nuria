// Los vecinos del pueblo: a dónde va cada uno, con quién se para a charlar, dónde se sienta y cómo mira o saluda a quien pasea.
// Los que están cerca se dibujan de cuerpo entero (js/gente-taller.js) y los demás, con un muñeco sencillo (js/gente-lejos.js).
// Todo va en metros; el pueblo mide en unidades de 10 m, así que el grupo entero se dibuja a escala 0,1.
import * as THREE from './lib/three.min.js';
import { N, CELL, byId, dims } from './pueblo-datos.js';
import { toCell, hash2 } from './pueblo-terreno.js';
import { crearPersona, corto } from './gente-vida.js';
import { crearTaller, finura } from './gente-taller.js';
import { crearLejanos, libra } from './gente-lejos.js';
import { deLejos } from './gente-fichas.js';
import { vecino, FIJOS } from './gente-vecinos.js';
import { abriga, deFeria } from './gente-fiestas.js';
import { huesoDe } from './gente-andares.js';
import { creaCuadrillas } from './gente-familia.js';
import { deGala } from './coro/elenco.js';
import { cabeza, ponTocado } from './coro/adornos.js';
import { crearFaena } from './gente-faena.js';

const U = 10, PI2 = Math.PI * 2, OJOS = 0.93; // metros por unidad · altura de los ojos, sobre la estatura
// Por nivel de calidad: cuántos vecinos de cuerpo entero, hasta qué distancia (m) con el modelo fino y con el medio, y si llevan luz fina
const TOPE = [4, 6, 9, 14, 18, 22, 30], CERCA = [0, 0, 1.6, 2.4, 4, 6, 9], MEDIO = [5, 7, 9, 12, 17, 22, 32], FINA = [0, 0, 0, 1, 1, 1, 1];
const LEJANOS = 240, FIJOS_MAX = 60, DESFILE_MAX = 112, MISA_MAX = 160, MIRA = 5, SALUDA = 3.2, AMBIENTE = 9; // AMBIENTE: cuántos se procura que haya cerca de quien pasea
const ESPERA = 240; // segundos que se queda donde la mandan, antes de seguir a su aire
const ORILLA = 2.2; // por la carretera van por el borde, a esta distancia del centro (m)
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)];

// grupo: dónde se cuelgan · quieto: «Reducir animaciones» · avisa(): hay que volver a dibujar
// donde(): dónde se dejó el personaje de quien juega, { x, z, rumbo } en metros, o null
// ropa: 'abrigo', con ropa de invierno, como en Navidad, o 'feria' y 'romeria', vestidos para ellas · en un puesto, fuerza: a dónde apuntan sus brazos (js/gente-andares.js), y brazo: cuánto los alza el muñeco de lejos; baja: cuánto se le hunde, a caballo
export function creaGente({ grupo, quieto = false, avisa = () => {}, ropa = null, donde = () => null }) {
  const raiz = new THREE.Group(); raiz.scale.setScalar(1 / U); grupo.add(raiz);
  const lejos = crearLejanos(LEJANOS); raiz.add(lejos.malla, lejos.sombra);
  const viste = ropa === 'abrigo' ? abriga : ropa === 'feria' || ropa === 'romeria' || ropa === 'aparte' ? deFeria : (v) => v; let W = null, L = [], corros = [], fijos = new Map(), nivel = 3, sombras = 0, taller = null, mat = null, vivo = true, encargos = 0, reparto = 0, repone = 0, cuerpos = 0, yo = null, propios = [], ausente = null, posada = false, casa = null; // posada: aunque se pasee en primera persona, a la de Nuria se la ve desde fuera, en un banco

  // ---------------- Nacer ----------------
  // mio: si es uno de los personajes creados en la app, lo que se sabe de él { id, nombre, yo, casa, f, anda, quieta }
  const nace = (n, q) => {
    const v = q && (q.id || q.fijo) ? q : viste(q || vecino(n), n), p = crearPersona(v.f, { anda: v.anda, quieta: v.quieta, semilla: hash2(n, 7, 11) });
    return Object.assign(p, { n, nombre: v.nombre, lado: Math.random(), ritmo: al(0.9, 1.06), color: libra(deLejos(v.f)), pts: null, i: 0, fin: null, para: 0, corro: null, puesto: null, visto: 0, dicho: 0, atento: 0, hola: 0, cel: -1, atasco: 0, alza: 0, gordo: 1 + Math.max(-0.12, (v.f.peso || 0) * 0.16), pide1: 0, dx: 0, dz: 0, dist: 1e9, pide2: null, viendo: false, mio: q && q.id ? q : null });
  };
  // Lo que hace quien tiene sitio fijo en la calle: leer o hacer punto en el banco, barrer su puerta. k: la clave del sitio; unos sí y otros no, y siempre los mismos
  const ENSER = new THREE.MeshLambertMaterial({ vertexColors: true });
  const labor = (k, q, p) => { if (q.v || p.ficha.edad < 0.8) return null; const h = hash2(Math.round(q.x * 7), Math.round(q.z * 7), 41), o = p.ficha.hombre > 0.5, i = Math.floor(h * 997); return q.sienta ? (h < 0.34 ? { id: o ? 'periodico' : 'libro', i } : h < 0.6 ? { id: o ? 'libro' : 'punto', i } : null) : /^[lc]/.test(k) && h < 0.5 ? { id: 'barre', i } : null; };
  const deja = (p) => { if (p.faena) p.faena.suelta(); p.faena = null; };
  const tocadoDe = (p) => (p.puesto ? p.puesto.corona : p.tocado) || null; // lo que lleva en la cabeza aparte de su ropa: la corona de un rey, el gorro de Papá Noel
  const muere = (p) => { deja(p); if (tocadoDe(p)) tocadoDe(p).removeFromParent(); quita(p); if (p.fig) { raiz.remove(p.fig.malla); p.fig.dispose(); p.fig = null; cuerpos--; } p.muerto = true; if (p.corro) deshace(p.corro); };
  const suelo = (p) => { const y = (p.puesto ? p.puesto.y : p.canta && W.hueco ? W.hueco.y : W.suelo(p.x / U, p.z / U)) * U; if (!p.pisa || Math.abs(p.y - y) > 1.5) { p.y = y; p.pisa = true; } else p.y += lim(y - p.y, -0.06, 0.06); };

  // ---------------- Caminos ----------------
  // Una «celda» es un punto de la red del pueblo (js/pueblo-red.js): una casilla o un sitio de una calle libre
  const cel = (x, z) => toCell(z / U) * N + toCell(x / U), cx = (i) => W.red.X(i) * U, cz = (i) => W.red.Z(i) * U;
  let viene = new Int32Array(N * N), cola = new Int32Array(N * N);
  // El punto por el que se puede andar más cercano a (x, z), a r casillas como mucho
  const pisable = (x, z, r = 2) => W.red.cercano(x / U, z / U, r, W.va);
  function celdas(a, b) { // el camino más corto por las calles; con varios iguales, no siempre el mismo
    if (a < 0 || b < 0) return null; if (a === b) return [a]; const R0 = W.red; if (viene.length < R0.total) { viene = new Int32Array(R0.total + 200); cola = new Int32Array(R0.total + 200); } viene.fill(-1); let q = 0, n = 0; cola[n++] = a; viene[a] = a; const alreves = Math.random() < 0.5;
    while (q < n) { const c = cola[q++]; if (c === b) break; const D = R0.vec(c), m = D.length; for (let k = 0; k < m; k++) { const j = D[alreves ? m - 1 - k : k]; if (viene[j] >= 0 || !W.va(j)) continue; viene[j] = c; cola[n++] = j; } }
    if (viene[b] < 0) return W.acto && !W.cruza ? cruza(a, b) : null; const R = [b]; for (let c = b; c !== a;) R.push((c = viene[c])); return R.reverse();
  }
  // Si la plaza de un acto no está unida a la calle, se cruza por donde menos campo haya, hasta 45 metros
  function cruza(a, b) {
    const deAqui = []; for (let i = 0; i < viene.length; i++) if (viene[i] >= 0) deAqui.push(i); W.cruza = true; celdas(b, a); W.cruza = false; let m = null; const alli = []; for (let i = 0; i < viene.length; i++) if (viene[i] >= 0) alli.push(i); if (deAqui.length * alli.length > 3e5) return null;
    for (const j of alli) { const x = cx(j), z = cz(j); for (const i of deAqui) { const d = Math.hypot(cx(i) - x, cz(i) - z); if (d < 45 && (!m || d < m[0])) m = [d, i, j]; } } if (!m) return null; const A = celdas(a, m[1]), B = celdas(m[2], b); return A && B ? [...A, ...B] : null;
  }
  // Hacia dónde va la calle en un punto, y qué queda a su derecha
  const rumboDe = (i) => { const v = W.red.vec(i).find((j) => W.va(j)); if (v == null) return [1, 0]; const x = cx(v) - cx(i), z = cz(v) - cz(i), l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  // De casillas a puntos: cada uno anda por su derecha, y en las esquinas pasa de una acera a la otra. suyo: por dónde le gusta ir, de 0 a 1
  function puntos(C, suyo) {
    const P = [], n = C.length, u = []; for (let i = 0; i < n - 1; i++) { const x = cx(C[i + 1]) - cx(C[i]), z = cz(C[i + 1]) - cz(C[i]), l = Math.hypot(x, z) || 1; u.push([x / l, z / l]); }
    for (let i = 0; i < n; i++) { const lado = W.lado(C[i], suyo), a = u[i - 1] || u[i], b = u[i] || u[i - 1]; if (!a) { P.push([cx(C[i]), cz(C[i])]); continue; } const k = lado / Math.max(0.55, 1 + a[0] * b[0] + a[1] * b[1]); P.push([cx(C[i]) - (a[1] + b[1]) * k, cz(C[i]) + (a[0] + b[0]) * k]); } return P;
  }
  function manda(p, celda, extra, fin) { const C = celdas(pisable(p.x, p.z), celda); if (!C) return false; const P = puntos(C, p.lado); if (P.length > 1 && Math.hypot(P[1][0] - p.x, P[1][1] - p.z) < Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1])) P.shift(); if (extra) { if (P.length > 1) P.pop(); P.push(extra); } p.pts = P; p.i = 0; p.fin = fin || null; p.atasco = 0; return true; }

  // ---------------- Los que van juntos ----------------
  const tropa = creaCuadrillas({ suelo, busca: (p, g) => manda(p, pisable(g.x, g.z)), coches: (p) => { const c = pisable(p.x, p.z, 1); return c >= 0 && !!W.coches(c); } });
  // Se paran todos a charlar donde están
  function reunion(p) {
    const M = [p, ...p.sigo]; if (corros.length > W.corros + 1 || M.length > 6 || M.some((q) => q.corro || q.para > 0 || Math.hypot(q.x - p.x, q.z - p.z) > 4)) return false; const k = pisable(p.x, p.z); if (k < 0 || W.coches(k)) return false;
    const [ux, uz] = rumboDe(k), s = W.lado(k, 0.7), x = cx(k) - uz * s, z = cz(k) + ux * s; if (corros.some((c) => Math.hypot(c.x - x, c.z - z) < 4)) return false; corrillo(M, x, z, Math.atan2(ux, uz) + al(-0.4, 0.4), al(14, 35)); for (const q of M) if (!manda(q, k, [q.sitio[0], q.sitio[1]], () => { q.llego = true; })) { deshace(q.corro); return false; } return true;
  }

  // ---------------- Qué hace cada uno ----------------
  function plan(p) {
    const r = Math.random(), m = p.mio; if (p.mando) { p.mando = null; p.para = ESPERA; return; } // la han mandado a un sitio: se queda un rato en él
    if (m && m.yo && W.hueco && W.hora() && !quieto) { if (!p.viendo) { alCoro(p); return; } if (manda(p, pisable(W.hueco.x * U, W.hueco.z * U, 6), [W.hueco.x * U, W.hueco.z * U], () => alCoro(p))) return; } // a cantar: andando, si se la está viendo
    if (W.acto && !quieto && acude(p)) return;
    if (p.sigo && Math.random() < 0.35 && reunion(p)) return;
    if (m && casa && (m.yo || m.casa) && Math.random() < 0.3 && manda(p, casa.cel, [casa.x + al(-0.4, 0.4), casa.z], () => { p.quiere = casa.giro + Math.PI; p.para = al(3, 8); })) return; // vuelven a su casa
    if (r < 0.4 && W.frentes.length) { // a la puerta de alguna casa o comercio, no muy lejos
      let b = null, bv = 1e9; for (let i = 0; i < 5; i++) { const f = una(W.frentes), d = Math.hypot(f.x - p.x, f.z - p.z); if (d > 6 && d < bv) { bv = d; b = f; } }
      if (b && manda(p, b.cel, [b.x + al(-0.5, 0.5) * Math.cos(b.giro), b.z - al(-0.5, 0.5) * Math.sin(b.giro)], () => { p.quiere = b.giro + Math.PI; p.para = al(3, 8); p.entra = !p.viendo; })) return;
    } else if (r < (m ? 0.8 : 0.62) && corros.length < W.corros) { const o = libre(p); if (o && cita([p, o])) return; }
    const c = una(W.calles); if (!manda(p, c, null, () => { p.para = Math.random() < 0.35 ? al(1.5, 5) : 0; })) p.para = al(2, 5);
  }
  // ---------------- A los actos que convoca Nuria (js/pueblo-actos.js) ----------------
  // Cada uno coge un sitio del corro y se queda mirando; al cine y al campo, entra. A algunos no les apetece. Quien está lejos y no se ve, aparece ya de camino
  function acude(p, ya = false) {
    const A = W.acto, yo = p.mio && p.mio.yo; if (!A || (!yo && p.lado < 0.12)) return false; if (yo && A.baile && baila(p, ya)) return true;
    if (A.sale) { if (p.fui === A.id || ya) return false; const { x, z, giro, cel: c } = A.sale; acerca(p, x, z); return manda(p, c, [x + al(-0.7, 0.7) * Math.cos(giro), z - al(-0.7, 0.7) * Math.sin(giro)], () => { p.fui = A.id; p.quiere = giro + Math.PI; p.para = al(20, 50); p.fuera = p.entra = true; }); }
    const libres = A.sitios.filter((s) => !s.de || s.de.muerto || s.de === p); let s = A.sitios.find((q) => q.de === p); if (!s) { if (!libres.length) return false; s = libres[Math.floor(Math.random() ** 2 * libres.length)]; s.de = p; }
    const alli = () => { p.quiere = s.a; p.para = al(25, 60); p.aqui = true; }; if (ya) { p.x = s.x; p.z = s.z; p.rumbo = s.a; p.vel = 0; p.pts = p.fin = null; p.pisa = false; alli(); suelo(p); return true; }
    if (Math.hypot(p.x - s.x, p.z - s.z) < 0.7) { alli(); if (!A.baile && Math.random() < 0.3) p.para = al(6, 14); return true; } acerca(p, s.x, s.z); if (manda(p, pisable(s.x, s.z, 6), [s.x, s.z], alli)) return true; s.de = null; return false;
  }
  const seVe = (p, d = p.dist) => p.viendo && !(p.px * p.dist < 8 * d); // desde muy arriba, a d metros, no se distingue
  function acerca(p, x, z) { if (seVe(p) || Math.hypot(p.x - x, p.z - z) < 42) return; for (let i = 0; i < 10; i++) { const a = al(0, PI2), d = al(18, 34), c = pisable(x + Math.sin(a) * d, z + Math.cos(a) * d, 1); if (c < 0 || W.coches(c)) continue; const [X, Z] = [cx(c), cz(c)]; if (camara) { V.set(X / U, 0.1, Z / U); const d = V.distanceTo(camara.position) * U; V.project(camara); if (!(p.px * p.dist > 8 * d)) { coloca(p, c); p.para = 0; return; } if (Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1 && V.z < 1) continue; } coloca(p, c); p.para = 0; return; } }
  // El personaje de quien juega, en la pista: lo mueve quien lleva el baile, igual que a los demás. Hasta que se le manda a otro sitio
  function baila(p, ya) {
    const A = W.acto, { x, z } = A.suyo, en = () => { if (W.acto !== A || p.mando) return; if (p.corro) deshace(p.corro); p.baila = true; p.puesto = { giro: p.rumbo, vel: 0, callado: '' }; p.pts = p.fin = null; }; if (ya || Math.hypot(p.x - x, p.z - z) < 1.6) { p.para = 0; en(); return true; } acerca(p, x, z); return manda(p, pisable(x, z, 6), [x, z], en);
  }
  function noBaila(p) { if (!p || !p.baila) return; p.baila = false; p.puesto = p.fuerza = null; p.pisa = false; p.para = 2; }
  // Al empezar un acto, cada uno deja lo que tenía entre manos. Si ya estaba en marcha al llegar, muchos están ya en su sitio
  function convoca(M) {
    const A = W.acto; for (const p of M) { if (!A || !A.sigue) p.aqui = false; if (!A) { if (!p.puesto && p.fuerza) p.fuerza = null; continue; } if (A.sigue && !A.nueva) continue; if (p.mando || p.canta || p.baila || p.puesto) continue; if (A.ya && !seVe(p) && !p.mio && Math.random() < 0.6 && !A.sale) { if (p.corro) deshace(p.corro); if (acude(p, true)) continue; } if (p.corro) p.corro.dur = Math.min(p.corro.dur, p.corro.en + al(2, 9)); else { p.para = Math.min(p.para, al(0.2, 6)); if (!p.fin || !p.pts || Math.random() < 0.7) { p.pts = p.fin = null; } } }
  }

  // Otro que ande cerca y sin nada mejor que hacer
  function libre(p) { let b = null, bv = 45; for (const o of L) if (o !== p && !o.puesto && !o.canta && !o.corro && !o.muerto && !o.mando && !o.jefe && o.alto > 1.4 === p.alto > 1.4) { const d = Math.hypot(o.x - p.x, o.z - p.z) * al(0.6, 1.4) * (p.mio && o.mio ? 0.35 : 1); if (d < bv) { bv = d; b = o; } } return b; }

  function anda(p, dt) {
    const P = p.pts, u = P.length - 1; let q = P[p.i], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz);
    while (p.i < u && (d < 0.9 || dx * (P[p.i + 1][0] - q[0]) + dz * (P[p.i + 1][1] - q[1]) < 0 && d < 2.6)) { q = P[++p.i]; dx = q[0] - p.x; dz = q[1] - p.z; d = Math.hypot(dx, dz); }
    if (p.i === u && d < 0.3) { p.pts = null; p.pide = 0; const f = p.fin; p.fin = null; if (f) f(); return; }
    if (p.i < u && d < 2.4) { const s = P[p.i + 1], k = (1 - d / 2.4) * 0.4; dx += (s[0] - q[0]) * k; dz += (s[1] - q[1]) * k; }
    let l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let v = tropa.alPaso(p, p.paso()), ap = 0;
    // Se aparta de quien viene de frente o está parado en medio, y no pisa los talones al de delante
    const evita = (ox, oz, ovx, ovz, r) => { const ex = ox - p.x, ez = oz - p.z, f = ex * dx + ez * dz, s = ex * -dz + ez * dx; if (f < -0.2 || f > 2.4 || Math.abs(s) > r) return; const mismo = ovx * dx + ovz * dz > 0.3; if (mismo && f < 1.1) { v *= 0.55; return; } if (!mismo) ap += (s > 0.02 ? -1 : 1) * (r - Math.abs(s)) * (1 - f / 2.8) * 1.5; if (f > 0 && f < 0.42 && Math.abs(s) < 0.3) v *= 0.25; };
    for (const o of W.cerca(p)) if (o !== p && !(p.tropa && o.tropa === p.tropa)) evita(o.x, o.z, Math.sin(o.rumbo) * o.vel, Math.cos(o.rumbo) * o.vel, 0.72); if (yo && yo.pie) evita(yo.x, yo.z, 0, 0, 0.85);
    const ax = dx - dz * ap, az = dz + dx * ap; p.quiere = Math.atan2(ax, az); const g = Math.abs(corto(p.quiere - p.rumbo)); p.pide = v * (g > 1.3 ? 0.12 : g > 0.65 ? 0.55 : 1) * (p.i === u && d < 0.9 ? 0.55 : 1);
    if (p.vel < 0.12) { p.atasco += dt; if (p.atasco > 5) { const f = p.mando && p.fin; p.pts = null; p.fin = null; p.para = 0.5; if (f) f(); } } else p.atasco = Math.max(0, p.atasco - dt);
  }
  // A donde la mandan desde arriba va más ligera cuanto más lejos está la cámara, para que cruzar el pueblo no se haga eterno: es ir más deprisa en todo, también en las zancadas. Y si el camino es largo, lo hace en medio minuto (mando)
  function apura(p, dt) { const k = Math.max(p.mando, lim(p.dist / 15, 1.25, 7)), n = Math.ceil(k * 1.2); for (let i = 0; i < n && p.pts; i++) { const d = (dt * k) / n; anda(p, d); p.vive(d); suelo(p); } }
  // Lo que ve: a quien pasea, si está cerca, y a los demás al cruzarse. Los de la procesión (puesto.callado) no saludan. dice: 1 si saluda a quien pasea, 2 si a otro vecino (lo recoge js/ambiente.js)
  function atiende(p, dt) {
    p.visto -= dt; p.dicho -= dt; p.hola -= dt; if (p.atento > 0) p.atento -= dt; else p.ve = (p.puesto && p.puesto.ve) || (p.canta && !p.llega && W.hueco && W.hueco.ve) || (p.aqui && p.para > 0 && W.acto && W.acto.ve) || null;
    if (yo && yo.pie && p.dist < MIRA) { const a = Math.abs(corto(Math.atan2(yo.x - p.x, yo.z - p.z) - p.rumbo)); if (a < 1.5 || p.para > 0 && a < 2.2) { if (p.visto < 0) { p.atento = al(1.6, 3.2); p.visto = al(5, 9); } if (p.atento > 0) p.ve = [yo.x, yo.y, yo.z]; if (p.dist < SALUDA && p.dicho < 0 && a < 1.1) { p.dicho = al(35, 70); if (Math.random() < 0.55 && p.k < 2 && !(p.puesto && p.puesto.callado)) { p.saluda(); p.dice = 1; } } return; } }
    if (p.hola < 0 && p.vel > 0.3 && !(p.puesto && p.puesto.callado)) for (const o of W.cerca(p)) if (o !== p && !o.corro) { const ex = o.x - p.x, ez = o.z - p.z, d = Math.hypot(ex, ez); if (d < 3.2 && d > 0.8 && Math.abs(corto(Math.atan2(ex, ez) - p.rumbo)) < 0.9 && Math.abs(corto(o.rumbo + Math.PI - p.rumbo)) < 1.3) { p.hola = al(9, 20); p.atento = 1.7; p.ve = [o.x, o.y + o.alto * OJOS, o.z]; if (Math.random() < 0.3) { p.saluda(); p.dice = 2; } if (o.hola < 0) { o.hola = al(9, 20); o.atento = 1.7; o.ve = [p.x, p.y + p.alto * OJOS, p.z]; } break; } }
  }

  // ---------------- El personaje de quien juega, en el coro ----------------
  // Va a las horas de concierto (W.hora) y cuando se empieza uno a mano. Mientras canta va vestido como los demás (js/coro/elenco.js), y al irse vuelve a lo suyo.
  // No se guarda: es solo lo que se ve
  function muda(p, f) { p.ficha = f; p.color = libra(deLejos(f)); p.muda = !!p.fig; }
  function alCoro(p) {
    const q = W.hueco; if (!q) return; noBaila(p); p.x = q.x * U; p.z = q.z * U; p.rumbo = p.quiere = q.a; p.vel = p.pide = 0; p.pts = p.fin = p.mando = null; p.para = 0; p.pisa = false; if (p.corro) deshace(p.corro);
    if (!p.canta) { p.canta = true; muda(p, deGala(p.mio.f)); if (q.gorro) { p.tocado = new THREE.Mesh(q.gorro, q.mat); p.tocado.userData.gorro = 1; } } suelo(p); reparto = 0;
    const E = p.llega; p.llega = null; if (E) E.fin();
  }
  // Al empezar un concierto llega andando desde un lado del coro, ya vestida: p.llega, { P: los puntos por los que pasa, t: cuánto lleva esperando a que esté hecha su figura, fin() }
  function llega(p, dt) {
    const E = p.llega, q = E.P[0], dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), sola = E.P.length < 2; p.para = 0; if ((!p.fig || p.muda) && (E.t += dt) < 2.5) { p.pide = 0; return; }
    if (sola && d < 0.3) { const k = 1 - Math.exp(-dt * 6); p.pide = 0; p.x += dx * k; p.z += dz * k; p.quiere = W.hueco.a; if (Math.abs(corto(p.quiere - p.rumbo)) < 0.12 && d < 0.03) alCoro(p); return; } // ya en su sitio, se vuelve hacia la plaza
    if (!sola && d < 0.5) { E.P.shift(); return; } p.quiere = Math.atan2(dx, dz); p.pide = Math.max(1.4, p.paso()) * (Math.abs(corto(p.quiere - p.rumbo)) > 0.9 ? 0.3 : sola && d < 0.8 ? 0.6 : 1);
  }
  // Se acabó de cantar: sale de la fila, andando o de golpe, y luego sigue a lo suyo
  function sale(p, ya) {
    delCoro(p); const x = p.x + Math.sin(p.rumbo) * 1.4, z = p.z + Math.cos(p.rumbo) * 1.4; if (ya) { p.x = x; p.z = z; p.para = 3; suelo(p); return; } p.pts = [[x, z]]; p.i = 0; p.atasco = 0; p.fin = () => { p.para = 3; };
  }
  function delCoro(p) { p.llega = null; if (!p.canta) return; p.canta = false; if (p.tocado) p.tocado.removeFromParent(); p.tocado = null; muda(p, p.mio.f); p.pisa = false; }

  // ---------------- Corrillos ----------------
  // Dos o tres que se paran a charlar a un lado de la calle: uno habla y los demás lo miran y asienten
  function corrillo(M, x, z, giro, dur) { const c = { M, x, z, giro, t: 0, dur, habla: 0, sig: 0, en: 0 }; const r = M.length > 3 ? 0.66 + (M.length - 3) * 0.17 : M.length > 2 ? 0.66 : 0.52; M.forEach((p, i) => { const a = giro + (i / M.length) * PI2; p.corro = c; p.sitio = [x + Math.sin(a) * r, z + Math.cos(a) * r, a + Math.PI]; p.llego = false; }); corros.push(c); return c; }
  function cita(M) {
    const C = celdas(pisable(M[0].x, M[0].z), pisable(M[1].x, M[1].z)); if (!C || C.length > 16) return false; const k = C[C.length >> 1]; if (W.coches(k)) return false; const [ux, uz] = rumboDe(k), s = (Math.random() < 0.5 ? 1 : -1) * W.lado(k, 0.8), t = al(-1, 1), x = cx(k) + ux * t - uz * s, z = cz(k) + uz * t + ux * s;
    for (const c of corros) if (Math.hypot(c.x - x, c.z - z) < 4) return false; corrillo(M, x, z, Math.atan2(ux, uz) + al(-0.4, 0.4), al(18, 55)); for (const p of M) if (!manda(p, k, [p.sitio[0], p.sitio[1]], () => { p.llego = true; })) { deshace(p.corro); return false; } return true;
  }
  function deshace(c) { const i = corros.indexOf(c); if (i >= 0) corros.splice(i, 1); for (const p of c.M) if (p.corro === c) { p.corro = null; p.llego = false; p.postura(p.propia); p.para = al(0.3, 1.6); p.fin = null; p.pts = null; } }
  const HABLA = ['charla_a', 'charla_b', 'charla_a', 'neutra'], OYE = ['cruzados', 'jarras', 'neutra', 'bolsillos', 'orgullosa'];
  function charla(c, dt) {
    c.t += dt; if (!c.M.every((p) => p.llego)) { if (c.t > 45) deshace(c); return; } c.en += dt;
    const G = c.guion; c.guion = null; // [quién, cuántos segundos], si es una charla que se oye (js/ambiente.js)
    if (G || (c.sig -= dt) < 0) { c.sig = G ? G[1] : al(3.5, 8); c.habla = G ? G[0] : c.en < 1 ? 0 : Math.floor(Math.random() * c.M.length); c.oido = al(0.8, 2.5); c.M.forEach((p, i) => { p.postura(i === c.habla ? una(HABLA) : Math.random() < 0.6 ? p.propia : una(OYE)); }); }
    const h = c.M[c.habla]; c.M.forEach((p, i) => { const o = p === h ? c.M[(i + 1 + (Math.floor(c.en / 3) % (c.M.length - 1))) % c.M.length] : h, si = p !== h && (c.sig * 1.3 + i) % c.oido < 0.75 ? Math.sin(c.en * 9) * 0.06 : 0; p.pide = 0; p.quiere = p.sitio[2]; if (!(p.atento > 0)) p.ve = [o.x, o.y + o.alto * OJOS + si, o.z]; });
    if (c.en > c.dur && !c.siempre) { for (const p of c.M) if (Math.random() < 0.5) p.saluda(); deshace(c); }
  }

  // ---------------- El pueblo cambia ----------------
  // P: { va(i): se puede andar, coches(i): además pasan coches, calles: casillas, suelo(x, z), recs, bancos, puestos, cuantos, hueco: el sitio en el coro de quien juega, hora(): si el coro está cantando }. En unidades del pueblo
  const casillas = new Map();
  // avisos: los vecinos que quieren algo de la alcaldesa (número → 'nuevo', 'sigue' o 'gracias') y los que aún no conoce ('busca'); en .van, los que ya conoce. Esos salen siempre a la calle
  let avisos = new Map(); const pide = (p) => !p.mio && avisos.has(p.n); // también si está en el belén o en el coro
  const oculto = (n) => n < FIJOS.length && !avisos.has(n) && !!avisos.van && !avisos.van.has(n); // a los que tienen nombre no se les ve por la calle hasta que se da con ellos (mision.js)
  let ultimo = null; const nudo = (id) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 90001; return 10000 + h; };
  function pueblo(P) {
    const era = W && W.acto; ultimo = P; W = { ...P, frentes: [], corros: 0, cerca: (p) => casillas.get(p.cel) || [], lado: (i, k) => (i < N * N && P.coches(i) ? ORILLA : P.red.lado(i, P.pasa(i) ? 1 : k)) };
    for (const r of P.recs) if (r.libre) { if (!r.puerta) continue; const [x, z] = r.puerta.map((v) => v * U), c = pisable(x, z, 1); if (c >= 0 && Math.hypot(cx(c) - x, cz(c) - z) < 9) W.frentes.push({ x, z, giro: r.a, cel: c, k: r.k }); } else { const [, d] = dims(byId[r.o.b], 0, !!r.o.m), v = ((d * CELL) / 2 + 0.07) * U, s = Math.sin(r.a), k = Math.cos(r.a), x = r.x * U + v * s, z = r.z * U + v * k, c = pisable(x, z, 1); if (c >= 0 && Math.hypot(cx(c) - x, cz(c) - z) < 4.5) W.frentes.push({ x, z, giro: r.a, cel: c }); }
    // Los que pasean: siguen los que ya estaban si su calle sigue ahí
    const r = P.casa >= 0 && P.recs.find((q) => q.k === P.casa); casa = null; if (r) for (const f of W.frentes) { if (f.k === r.k) { casa = { ...f, d: 0 }; break; } const d = Math.hypot(f.x / U - r.x, f.z / U - r.z); if (f.giro === r.a && d < 2.5 && (!casa || d < casa.d)) casa = { ...f, d }; }
    const M = P.calles.length ? propios.map((q) => { const v = L.find((p) => p.mio && p.mio.id === q.id) || (ausente && q.yo ? ausente : null); if (v) { v.mio = q; return v; } const p = nace(nudo(q.id), q), c = casa && (q.yo || q.casa) ? pisable(casa.x + al(-14, 14), casa.z + al(-14, 14), 6) : -1; const e = q.yo && donde(); if (e) { p.x = e.x; p.z = e.z; p.rumbo = p.quiere = e.rumbo || 0; p.para = 20; p.pisa = false; suelo(p); } else coloca(p, c >= 0 ? c : una(P.calles)); p.recien = true; return p; }) : [];
    for (const p of M) if (p.mio.yo && p !== ausente) { if (W.hueco && (p.canta || p.recien) && (mas || W.hora())) { p.canta = false; if (p.tocado) p.tocado.removeFromParent(); alCoro(p); } else delCoro(p); }
    if (W.acto) { const A = W.acto; A.nueva = !era || era.id !== A.id || (A.ya && !era.ya); if (A.rec) { const r = A.rec, [, d] = dims(byId[r.o.b], 0, !!r.o.m), v = ((d * CELL) / 2 + 0.05) * U, x = r.x * U + v * Math.sin(r.a), z = r.z * U + v * Math.cos(r.a), c = pisable(x, z, 4); A.sale = c < 0 ? null : { x, z, giro: r.a, cel: c }; } } for (const p of M) if (p.baila && !(W.acto && W.acto.baile)) noBaila(p);
    tropa.cuadra(M); for (const p of M) { if (p.recien && p.jefe) tropa.junta(p, p.jefe); p.recien = false; }
    for (const p of L) if (p.mio && !M.includes(p)) muere(p);
    const papeles = (P.fiesta || []).filter((q) => q.n != null), fuera = new Set(papeles.map((q) => q.n)), piden = [...avisos.keys(), ...(avisos.tambien || [])].filter((n) => !fuera.has(n)), cuantos = P.calles.length ? Math.max(piden.length, P.cuantos - M.length) : 0; W.corros = quieto ? 0 : Math.min(7, Math.ceil((cuantos + M.length) / 7)); let vivos = L.filter((p) => { if (p.puesto || p.mio) return false; if (!fuera.has(p.n) && !oculto(p.n)) return true; muere(p); return false; }); // quien sale en el belén o en el coro no está además paseando
    for (const p of vivos) if (p.pts && p.pts.some(([x, z]) => !W.va(pisable(x, z, 1)))) { p.pts = null; p.fin = null; } for (const c of corros.slice()) if (pisable(c.x, c.z, 0) < 0) deshace(c);
    const faltan = cuantos ? piden.filter((n) => !vivos.some((p) => p.n === n)) : []; if (vivos.length > cuantos - faltan.length) vivos.sort((a, b) => pide(b) - pide(a) || !!b.viendo - !!a.viendo); // quien quiere algo sale siempre
    while (vivos.length > cuantos - faltan.length) muere(vivos.pop()); const antes = vivos.length + (L.some((p) => p.mio) ? 1 : 0); for (const n of faltan) { const p = nace(n); coloca(p, una(P.calles)); vivos.push(p); } const usados = new Set([...vivos.map((p) => p.n), ...fuera]); for (let n = 0; vivos.length < cuantos; n++) if (!usados.has(n) && !oculto(n)) { const p = nace(n); coloca(p, una(P.calles)); vivos.push(p); } vivos = [...M.filter((p) => p !== ausente), ...vivos];
    const sueltos = vivos.filter((p) => !p.tropa); if (!antes) for (let i = 0; i + 1 < sueltos.length && corros.length < Math.ceil(W.corros * 0.7); i += 2) yaCharlan(sueltos.slice(i, i + (i % 3 === 2 && sueltos[i + 2] ? 3 : 2)));
    // Los que tienen sitio fijo: en su puerta, en un banco, en el mercado…
    const F = [], tope = Math.min(P.muchos ? MISA_MAX : DESFILE_MAX, FIJOS_MAX + Math.max(0, (P.fiesta || []).length - 30)), pon = (k, q) => { if (F.length < tope) F.push([k, q]); }; // si hay procesión, caben más, y en la coronación (muchos), más todavía
    // Quien tiene su sitio al aire libre (Paco junto a la encina: alAire, en js/pueblo3d.js) se queda en él aunque la fiesta le dé un papel
    // en el belén o en el coro: si no, saldría dos veces y la guía llevaría al que no es. El papel lo hace otro vecino, sin nombre:
    // el primero del mismo sexo y de edad parecida, con la ropa del papel
    const enSuSitio = new Set((P.fiesta || []).filter((q) => q.sitio).map((q) => q.n)), clase = (e) => (e < 0.5 ? 0 : e > 1.6 ? 2 : 1);
    const suplente = (q) => { const f = q.v.f; for (let s = 2400 + q.n * 250, k = 0; k < 250; k++, s++) { const b = vecino(s); if (b.f.hombre === f.hombre && clase(b.f.edad) === clase(f.edad)) return { ...q, n: s, v: { ...b, quieta: q.v.quieta, f: { ...b.f, ropa: f.ropa } } }; } return null; };
    for (const q0 of P.fiesta || []) { const q = q0.sitio || q0.n == null || !q0.v || !enSuSitio.has(q0.n) ? q0 : suplente(q0); if (q) pon(q.k, { ...q, x: q.x * U, z: q.z * U, giro: q.a, mira: q.mira && q.mira.map((v) => v * U) }); }
    for (const b of P.bancos) for (const s of [-1, 1]) if (hash2(Math.round(b.x * 50), Math.round(b.z * 50), 5 + s) < 0.34) { const e = b.e || 1, u = s * 0.04 * e, v = 0.012 * e, c = Math.cos(b.a), n = Math.sin(b.a); pon(`b${b.k}${s}`, { x: (b.x + u * c + v * n) * U, z: (b.z - u * n + v * c) * U, y: b.y, giro: b.a, sienta: 1, alto: b.alto }); }
    for (const q of P.puestos) pon(`p${q.k}`, { x: q.x * U, z: q.z * U, y: q.y, giro: q.a, camisa: q.c }); const casas = P.recs.filter((r) => (r.libre && r.puerta) || (r.o.b.startsWith('cas') && r.o.b !== 'caseta'));
    for (const r of casas) if (r.libre) { const id = r.o.L.id; if (F.length < tope && (hash2(id, 3, 77) < 0.16 || casas.length < 4)) { const u = 0.8 + hash2(id, 5, 78) * 0.5, v = -0.35; pon(`l${id}`, { x: r.puerta[0] * U + u * Math.cos(r.a) + v * Math.sin(r.a), z: r.puerta[1] * U - u * Math.sin(r.a) + v * Math.cos(r.a), y: null, giro: r.a }); } } else if (F.length < tope && (hash2(r.o.x, r.o.y, 77) < 0.22 || casas.length < 4)) { const [w, d] = dims(byId[r.o.b], 0, !!r.o.m), u = (hash2(r.o.x, r.o.y, 78) - 0.5) * w * CELL * 0.5, v = (d * CELL) / 2 + 0.03, c = Math.cos(r.a), s = Math.sin(r.a); pon(`c${r.o.x},${r.o.y}`, { x: (r.x + u * c + v * s) * U, z: (r.z - u * s + v * c) * U, y: null, giro: r.a }); }
    const hay = new Map(); let n = 1000; for (const [k, q] of F) { let p = fijos.get(k); if (p && q.v && q.n != null && p.n !== q.n) { muere(p); p = null; } if (!p) { const c = Math.floor(hash2(k.length * 7 + n, Math.round(q.x), Math.round(q.z)) * 4000), s = c + 15 < FIJOS.length ? c + 4015 : c + 15, b = vecino(s); p = q.v ? nace(q.n, { ...q.v, fijo: 1 }) : nace(s, q.camisa == null ? b : { ...b, f: { ...b.f, ropa: b.f.ropa.map((r, i) => (i ? r : [r[0], q.camisa])) } }); } n++; if (q.y == null) q.y = P.suelo(q.x / U, q.z / U); if (tocadoDe(p) && tocadoDe(p) !== q.corona) tocadoDe(p).removeFromParent(); quita(p, q.prendas); p.puesto = q; p.fuerza = q.fuerza || null; p.x = q.x; p.z = q.z; if (!hay.has(k)) p.rumbo = p.quiere = q.giro; const w = labor(k, q, p); if (!w || (p.faena && p.faena.id !== w.id)) deja(p); if (w && !p.faena) p.faena = crearFaena(p, w, { mat: ENSER, s: q.sienta ? { y: 0.46 } : null, sombra: !!sombras }); if (q.sienta && !p.faena) p.postura(q.postura || una(['sentada_a', 'sentada_b', 'sentada_c', 'sentada_d']), true); suelo(p); hay.set(k, p); }
    for (const [k, p] of fijos) if (!hay.has(k)) muere(p); fijos = hay; L = [...vivos, ...hay.values()]; if (W.acto !== era) convoca(vivos); if (posada && ausente) L.push(ausente); else posada = false; reparto = 0;
  }
  function coloca(p, c) { const [ux, uz] = rumboDe(c), s = (Math.random() < 0.5 ? 1 : -1) * W.lado(c, Math.random()), t = al(-1.8, 1.8); p.x = cx(c) + ux * t - uz * s; p.z = cz(c) + uz * t + ux * s; p.rumbo = p.quiere = al(0, PI2); p.vel = 0; p.pts = null; p.fin = null; p.para = al(0, 3); p.pisa = false; p.entra = false; suelo(p); }
  function yaCharlan(M) { const k = una(W.calles); if (W.coches(k)) return; const [ux, uz] = rumboDe(k), s = (Math.random() < 0.5 ? 1 : -1) * W.lado(k, 0.8), x = cx(k) - uz * s, z = cz(k) + ux * s; if (M.some((p) => p.alto < 1.4) || corros.some((c) => Math.hypot(c.x - x, c.z - z) < 5)) return; corrillo(M, x, z, Math.atan2(ux, uz) + al(-0.4, 0.4), al(12, 60)); for (const p of M) { p.x = p.sitio[0]; p.z = p.sitio[1]; p.rumbo = p.quiere = p.sitio[2]; p.para = 0; p.pts = null; p.llego = true; suelo(p); } }

  // ---------------- Quién se ve y con cuánto detalle ----------------
  const V = new THREE.Vector3(); let tx = 1, ty = 1, camara = null;
  function mide(p, cam) { if (p.fuera) { p.viendo = false; p.dist = 1e9; return; } V.set(p.x / U, (p.y + p.alto / 2) / U, p.z / U); p.dist = V.distanceTo(cam.position) * U; V.applyMatrix4(cam.matrixWorldInverse); const z = -V.z * U; p.viendo = z > -0.5 && Math.abs(V.x * U) < z * tx + 1.2 && Math.abs(V.y * U) < z * ty + 1.6; }
  function reparte(cam, alto) {
    const pie = yo.pie, K = alto / (2 * ty), cerca = L.map((p) => { const px = (p.alto / Math.max(0.3, p.dist)) * K; p.px = px; return [px * (p.viendo ? 1 : pie ? 0.3 : 0.05) * (p.fig && p.fig.malla.visible ? 1.2 : 1) * (p.mio || pide(p) || tocadoDe(p) || (p.puesto && p.puesto.canta) ? 1.5 : 1) * (mas && p.n === primero ? 3 : 1) + (mas && nivel > 1 && p.puesto && p.puesto.prima ? 1e6 : 0), p]; }).sort((a, b) => b[0] - a[0]), n = TOPE[nivel] + (nivel > 1 ? mas : 0), minimo = pie ? 15 : 24;
    cerca.forEach(([v, p], i) => { const toca = i < n && v > minimo; p.quiso = toca; if (toca && (!p.fig || p.muda) && !p.encargo && encargos < 2) encarga(p); });
    if (cuerpos > n * 1.6 + 4) { const c = cerca.filter(([, p]) => p.fig && !p.quiso); for (let i = c.length - 1; i >= 0 && cuerpos > n * 1.6 + 4; i--) { const p = c[i][1]; raiz.remove(p.fig.malla); p.fig.dispose(); p.fig = null; cuerpos--; } }
  }
  const sastre = () => { if (!taller) { taller = crearTaller({ nivel, donde: 'pueblo' }); taller.alCambiar(avisa); mat = taller.material(!!FINA[nivel]); } return { taller, mat }; };
  async function encarga(p) {
    sastre(); p.encargo = true; encargos++; const suyo = taller, f = p.ficha; p.muda = false;
    try { const { fig, g } = await taller.figura(f, mat); if (!vivo || p.muerto || suyo !== taller) fig.dispose(); else { if (p.fig) { raiz.remove(p.fig.malla); p.fig.dispose(); cuerpos--; } if (p.tocado) p.tocado.removeFromParent(); fig.malla.material = mat; fig.malla.receiveShadow = nivel > 1; fig.malla.castShadow = !!sombras; fig.malla.visible = false; p.encarna(fig, g); p.cab = tocadoDe(p) && cabeza(g); raiz.add(fig.malla); cuerpos++; avisa(); } } catch (e) { p.falla = (p.falla || 0) + 1; await new Promise((r) => setTimeout(r, 4000 * p.falla)); }
    p.encargo = false; encargos--;
  }
  // En las calles por las que se pasea siempre hay alguien: los que quedan lejos y no se ven, vuelven a aparecer más cerca
  function repon() {
    const lejanos = L.filter((p) => !p.puesto && !p.corro && !p.viendo && p.dist > 48), mios = lejanos.filter((p) => p.mio || pide(p)), solo = mios.length && !L.some((p) => (p.mio || pide(p)) && p.dist < 42); // y que se encuentre con los suyos y con quien la busca
    if (!lejanos.length || (!solo && L.filter((p) => !p.puesto && p.dist < 42).length >= AMBIENTE)) return; const p = una(solo || (mios.length && Math.random() < 0.4) ? mios : lejanos);
    for (let i = 0; i < 14; i++) { const a = al(0, PI2), d = al(17, 44), c = pisable(yo.x + Math.sin(a) * d, yo.z + Math.cos(a) * d, 0); if (c < 0 || (Math.abs(corto(a - yo.rumbo)) < 1 && d < 38)) continue; coloca(p, c); if (manda(p, pisable(yo.x + al(-14, 14), yo.z + al(-14, 14), 4))) { p.para = 0; const q = p.pts[Math.min(1, p.pts.length - 1)]; p.rumbo = Math.atan2(q[0] - p.x, q[1] - p.z); } return; }
  }

  // La corona de un rey va con su cabeza: con el hueso, si se le ve de cuerpo entero, y si no, encima del muñeco. Está hecha en unidades del pueblo
  const K = new THREE.Matrix4(); let CAB = -1;
  function corona(p, m) {
    const c = tocadoDe(p), A = p.alto; c.matrixAutoUpdate = false; c.matrixWorldNeedsUpdate = true; if (c.parent !== (m || raiz)) (m || raiz).add(c); if (c.userData.gorro) { ponTocado(c.matrix, p, m && p.cab); if (!m && p.puesto && p.puesto.sienta) c.matrix.elements[13] -= (0.36 * A) / 1.65; return; }
    if (m) { if (CAB < 0) CAB = huesoDe('head'); c.matrix.fromArray(p.esq.m, CAB * 16).multiply(K.makeScale(U, U, U).setPosition(0, A - 0.02, p.esq.J[CAB * 3 + 2] + 0.02)); } else c.matrix.makeRotationY(p.rumbo).scale(V.set(U, U, U)).setPosition(p.x, p.y + A - (p.puesto.sienta ? (0.36 * A) / 1.65 : 0), p.z);
  }

  // Lo demás que lleva encima alguien y no es de tela (puesto.prendas, una lista de { malla, hueso, recto }): va con ese hueso o, si es recto, solo a donde él esté, sin girar.
  // Sin hueso va a sus pies, a su tamaño, y se ve también de lejos, con el muñeco
  const J = new THREE.Vector3();
  function prendas(p, m) {
    for (const q of p.puesto.prendas) {
      const c = q.malla; c.visible = !!m || !q.hueso; if (!c.visible) continue; c.matrixAutoUpdate = false; c.matrixWorldNeedsUpdate = true; if (c.parent !== (m || raiz)) (m || raiz).add(c);
      if (!q.hueso) { const e = (U * p.alto) / 1.7; if (m) c.matrix.makeScale(e, e, e); else c.matrix.makeRotationY(p.rumbo).scale(V.set(e, e, e)).setPosition(p.x, p.y, p.z); continue; }
      const h = huesoDe(q.hueso); c.matrix.fromArray(p.esq.m, h * 16); if (q.recto) { J.fromArray(p.esq.J, h * 3).applyMatrix4(c.matrix); c.matrix.makeScale(U, U, U).setPosition(J); } else c.matrix.multiply(K.makeScale(U, U, U));
    }
  }
  const quita = (p, menos) => { if (p.puesto && p.puesto.prendas) for (const q of p.puesto.prendas) if (!menos || !menos.some((o) => o.malla === q.malla)) q.malla.removeFromParent(); };

  // A pie, Nuria es su personaje: no se la ve, y al volver arriba sigue donde se quedó
  let antes = null; function turno(era) {
    if (yo.pie && !ausente) { const p = L.find((q) => q.mio && q.mio.yo); if (!p) return; if (p.corro) deshace(p.corro); noBaila(p); delCoro(p); if (p.fig) p.fig.malla.visible = false; ausente = p; L = L.filter((q) => q !== p); }
    else if (!yo.pie && ausente) vuelve(era && era.pie ? era : null);
  }
  function levanta() { if (!posada) return; const p = ausente; posada = false; L = L.filter((q) => q !== p); deja(p); p.puesto = null; p.oculta = false; p.postura(p.propia, true); if (p.fig) p.fig.malla.visible = false; }
  function vuelve(q) { levanta(); const p = ausente; ausente = null; if (q) { p.x = q.x; p.z = q.z; p.rumbo = p.quiere = q.rumbo; } p.vel = 0; p.pts = p.fin = p.mando = null; p.para = 20; p.pisa = false; suelo(p); L.push(p); reparto = 0; }

  // El rótulo del personaje de quien juega, desde arriba: se ve siempre. Si cae fuera de lo que se ve, va al borde con una flecha (borde: hacia dónde, en radianes desde la derecha)
  function suya(p, cam, w, h, m) {
    const q = { id: p.mio.id, yo: 1, pin: 1, nombre: p.mio.nombre, lejos: false, dist: 0 }; V.set(p.x / U, (p.y + p.alto + 0.16) / U, p.z / U).applyMatrix4(cam.matrixWorldInverse); const tras = V.z > 0; V.applyMatrix4(cam.projectionMatrix); let x = ((V.x + 1) / 2) * w, y = ((1 - V.y) / 2) * h;
    const r = m.rincon, W = 48, bajo = (a, b) => r && a < r.x + W && b < r.y + 24; // W: medio rótulo
    if (!tras && x > m.x0 && x < m.x1 && y > m.y0 && y < m.y1 && !bajo(x, y - 26)) return { ...q, x, y }; const cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2; let dx = x - cx, dy = y - cy; if (tras) { dx = -dx; dy = -dy; }
    const k = Math.min((m.x1 - m.x0) / 2 / Math.max(1e-3, Math.abs(dx)), (m.y1 - m.y0) / 2 / Math.max(1e-3, Math.abs(dy))); let ex = cx + dx * k, ey = cy + dy * k; if (bajo(ex, ey)) { ey = Math.min(r.y + 24, m.y1); if (!tras) { dx = x - ex; dy = y - ey; } }
    return { ...q, x: ex, y: ey, borde: Math.atan2(dy, dx) };
  }

  let quietos = false, cantaban = true, mas = 0, primero = null, coral = null, velada = false, claro = false;
  return {
    pueblo, /* durante un concierto o viendo un desfile de cerca, unos cuantos más de cuerpo entero y, antes que nadie, quien dirige y los puestos con «prima» */ masCerca(n, q, c = false) { mas = n; primero = q; claro = c; /* claro: quien esté tan cerca que tape el desfile no se dibuja */ reparto = 0; const p = L.find((x) => x.mio && x.mio.yo); if (!n && p && p.canta && !W.hora()) sale(p, true); }, entero(q) { const p = L.find((x) => x.n === q); return !!(p && p.fig); }, coral(l) { coral = l; }, /* mientras se mira desde su sitio, a quien juega no se le ve */ oculta(si) { velada = !!si; }, /* y, si andaba por ahí, vuelve con el coro: de golpe o, con R, andando por esos puntos (en unidades del pueblo) y avisando al llegar. false: ya estaba, o no hay quien vaya */
    aSuSitio(R = null, fin = () => {}) { const p = L.find((q) => q.mio && q.mio.yo); if (!p || !W || !W.hueco || (p.canta && !p.llega)) return false; alCoro(p); if (!R || quieto) return false; const P = [...R, [W.hueco.x, W.hueco.z]].map((q) => [q[0] * U, q[1] * U]), [a, b] = P; P.shift(); Object.assign(p, { x: a[0], z: a[1], rumbo: Math.atan2(b[0] - a[0], b[1] - a[1]), pisa: false, llega: { P, t: 0, fin } }); p.quiere = p.rumbo; suelo(p); return true; }, /* los del coro que cantan en las gradas, cuando solo son muñecos (js/coro/gradas.js) */ get lista() { return L; }, get cuerpos() { return cuerpos; }, get corros() { return corros; },
    // Los personajes creados en la app
    propios(l) { propios = l || []; if (ultimo) pueblo(ultimo); },
    avisos(m) { avisos = m || new Map(); if (ultimo) pueblo(ultimo); },
    // Dónde están en la imagen los personajes propios que se ven, y los vecinos que quieren algo, para rotularlos. tapa(x, z): si hay un edificio ahí (en unidades del pueblo)
    rotulos(cam, w, h, tapa, marco = null) {
      const R = []; if (!yo) return R; const S = !yo.pie && marco && L.find((p) => p.mio && p.mio.yo); if (S) R.push(suya(S, cam, w, h, marco)); for (const p of L) if (p !== S && (p.mio || pide(p)) && p.viendo && (!yo.pie || p.dist < (p.mio ? 16 : 70))) { let tras = false;
        if (yo.pie) { const n = Math.ceil(p.dist); let no = false; for (let i = 1; i < n && !no; i++) no = tapa((yo.x + ((p.x - yo.x) * i) / n) / U, (yo.z + ((p.z - yo.z) * i) / n) / U); if (no) { if (p.mio) continue; tras = true; } }
        V.set(p.x / U, (p.y + p.alto + 0.16) / U, p.z / U).project(cam); if (Math.abs(V.x) < 1 && Math.abs(V.y) < 1) if (!p.mio) R.push({ id: '#' + p.n, pide: avisos.get(p.n), tras, nombre: avisos.get(p.n) === 'busca' ? 'Por conocer' : p.nombre, lejos: yo.pie ? p.dist > 14 : p.px < 14, x: ((V.x + 1) / 2) * w, y: ((1 - V.y) / 2) * h, dist: p.dist }); else R.push({ id: p.mio.id, yo: p.mio.yo, nombre: p.mio.nombre, lejos: !yo.pie && p.px < 8, x: ((V.x + 1) / 2) * w, y: ((1 - V.y) / 2) * h, dist: p.dist });
      } return R;
    },
    get todos() { return L; }, // para las pruebas
    // El personaje de quien juega, visto desde arriba: { p, x, z } en unidades del pueblo, y lo que le queda por andar
    get yo() { const p = ausente || L.find((q) => q.mio && q.mio.yo), f = p && p.canta ? 1.4 : 0; return p ? { p, x: (p.x + Math.sin(p.rumbo) * f) / U, z: (p.z + Math.cos(p.rumbo) * f) / U, /* si está en el coro, delante: de ahí se sale andando */ rumbo: p.rumbo, ruta: p.mando && p.pts ? [[p.x / U, p.z / U], ...p.pts.slice(p.i).map((q) => [q[0] / U, q[1] / U])] : null } : null; },
    // Que vaya por ahí: R, el camino en unidades del pueblo · fin(): al llegar · ya: sin andar, de golpe
    manda(R, fin = () => {}, ya = false) {
      const p = L.find((q) => q.mio && q.mio.yo); if (!p || !W) return false; if (p.corro) deshace(p.corro); noBaila(p); delCoro(p); const u = R[R.length - 1], v = R[R.length - 2] || [p.x / U, p.z / U];
      if (ya || quieto) { p.x = u[0] * U; p.z = u[1] * U; p.rumbo = p.quiere = Math.atan2(u[0] - v[0], u[1] - v[1]); p.vel = p.pide = 0; p.pts = p.fin = null; p.pisa = false; p.mando = null; p.para = ESPERA; suelo(p); reparto = 0; fin(); return true; }
      p.pts = R.slice(1).map((q) => [q[0] * U, q[1] * U]); if (!p.pts.length) p.pts = [[p.x, p.z]]; p.i = 0; p.fin = fin; p.para = p.atasco = p.atento = 0; p.entra = false; p.mando = Math.max(1, R.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - R[i - 1][0], q[1] - R[i - 1][1]) : 0), 0) / 4.5); return true;
    },
    // Deja de ir a pie: ahí está otra vez, sin esperar al cuadro siguiente. En unidades del pueblo
    vuelve(x, z, rumbo) { if (ausente) vuelve({ x: x * U, z: z * U, rumbo }); },
    // A pie, el personaje de Nuria: viste(), que se vaya haciendo su figura · vestida: si ya está · posa(q, f): se la ve en un banco (q, en metros, con y en unidades del pueblo) haciendo f (js/gente-faena.js) · levanta(): deja de verse
    viste() { if (ausente && (!ausente.fig || ausente.muda) && !ausente.encargo) encarga(ausente); }, get vestida() { return !!(ausente && ausente.fig && !ausente.muda); }, get posada() { return posada ? ausente : null; }, levanta,
    posa(q, f) { const p = ausente; if (!p || !p.fig) return null; levanta(); posada = true; Object.assign(p, { puesto: { ...q, sienta: 1 }, x: q.x, z: q.z, rumbo: q.giro, quiere: q.giro, pide: 0, pts: null, corro: null, pisa: false, atento: 0, ve: null, gesto: null, quiso: true }); p.faena = crearFaena(p, f, { mat: ENSER, s: { y: 0.46, alto: q.alto }, sombra: !!sombras }); suelo(p); L.push(p); return p; },
    vacia() { for (const p of L) if (p.mio) muere(p); L = L.filter((p) => !p.mio); },
    para() { const p = L.find((q) => q.mio && q.mio.yo); if (p && p.mando) { p.pts = p.fin = p.mando = null; p.para = ESPERA; } },
    // El personaje de quien juega, si está bailando · que salga a bailar: si está cerca de la pista, ya
    get pareja() { return L.find((q) => q.baila) || null; }, baila() { const p = L.find((q) => q.mio && q.mio.yo); if (!p || !W || !W.acto || !W.acto.baile || quieto) return false; p.mando = null; if (p.corro) deshace(p.corro); delCoro(p); return p.baila || baila(p, false); },
    fijo: (k) => fijos.get(k), // quien tiene un puesto, por su clave
    sastre, // { taller, mat }: para vestir con lo mismo a las imágenes de los pasos. Cambian si cambia la calidad
    // Por su id: los personajes propios y, con '#' y su número, los vecinos
    mio: (id) => { const p = String(id)[0] === '#' ? L.find((q) => !q.mio && '#' + q.n === id) : L.find((q) => q.mio && q.mio.id === id); return p && { p, x: p.x / U, z: p.z / U }; },
    // cam: la cámara, con sus matrices al día · pie: si se pasea · alto: alto de la imagen en puntos
    paso(dt, cam, pie, alto) {
      if (!W || !L.length) { lejos.empieza(); lejos.acaba(); return; }
      camara = cam; ty = Math.tan((cam.fov * Math.PI) / 360) / (cam.zoom || 1); tx = ty * cam.aspect; const e = cam.matrixWorld.elements; yo = { x: cam.position.x * U, y: cam.position.y * U, z: cam.position.z * U, rumbo: Math.atan2(-e[8], -e[10]), pie }; const eran = antes; antes = yo; turno(eran);
      casillas.clear(); for (const p of L) { p.cel = cel(p.x, p.z); for (const d of [0, 1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) { const k = p.cel + d; let l = casillas.get(k); if (!l) casillas.set(k, (l = [])); l.push(p); } }
      tropa.cuadra(L); if (!quieto) for (const c of corros.slice()) charla(c, dt); reparto -= dt; const toca = reparto <= 0, cantan = W.hora(); if (cantan && !cantaban) for (const p of L) if (p.mio && p.mio.yo && !p.mando && !p.canta && W.hueco) { if (p.corro) deshace(p.corro); p.pts = p.fin = null; p.para = Math.min(p.para, 1); } cantaban = cantan; // al dar la hora deja lo que esté haciendo y va a cantar
      for (const p of L) {
        if (!quieto || !quietos) { // con «Reducir animaciones» están, pero no se mueven
          if (p.canta && !mas && !cantan) sale(p); if (p !== ausente) atiende(p, dt); if (p.llega) llega(p, dt); else if (p.canta) { p.pide = 0; p.para = 0; p.quiere = p.atento > 0 && p.mirando != null && !W.hueco ? p.mirando : W.hueco ? W.hueco.a + (W.hueco.mece || 0) : p.rumbo; } else if (p.puesto) { p.pide = p.puesto.vel || 0; if (!p.puesto.sienta && p.para > 0) p.quiere = p.mirando; else p.quiere = p.puesto.giro; p.para -= dt; } else if (p.para > 0) { p.para -= dt; p.pide = 0; if (p.para <= 0 && p.entra && !p.viendo && !p.corro) { p.fuera = false; coloca(p, una(W.frentes).cel); } p.entra = p.entra && p.para > 0; } else if (p.mando && p.pts) { apura(p, dt); mide(p, cam); continue; } else if (p.jefe && !p.corro && tropa.sigue(p, dt, W.cerca(p))) p.atasco = 0; else if (p.pts) anda(p, dt); else if (!p.corro) plan(p);
          p.vive(quieto ? 0 : dt); if (!p.puesto) suelo(p); else if (p.faena && p.quiso) p.faena.paso(quieto ? 0 : dt, quieto);
        } mide(p, cam);
      }
      quietos = true; if (toca) { reparto = 0.25; reparte(cam, alto); } if (pie && !quieto && (repone -= dt) < 0) { repone = 0.8; repon(); }
      lejos.empieza(); const viva = sombras && pie;
      if (coral) for (const q of coral) lejos.pon(q.x, q.y, q.z, q.rumbo, q.alto, q.color, 0, 0);
      for (const p of L) {
        const m = p.fig && p.fig.malla, no = (velada && p.canta) || (claro && p.dist < (!p.puesto ? 3.6 : p.puesto.publico ? 2.2 : p.puesto.prima ? 0 : 1.5)), si = m && !no && p.quiso && (p.viendo || (viva && p.dist < 25)); if (m) m.visible = !!si && !p.oculta; if (tocadoDe(p)) tocadoDe(p).visible = (si || p.viendo) && !p.oculta && !no; const lleva = p.puesto && p.puesto.prendas; if (lleva && (p.oculta || no || !(si || p.viendo))) for (const q of lleva) q.malla.visible = false; if (no || p.oculta || (!si && !p.viendo)) continue;
        if (si) { p.fig.nivel(p.dist < CERCA[nivel] ? 0 : p.dist < MEDIO[nivel] ? 1 : 2); if (p.faena && quieto) p.faena.paso(0, true); p.dibuja(); if (p.faena) p.faena.tras(p.dist < 24); if (p.puesto && p.puesto.sienta) m.position.y += p.puesto.sube || 0; if (tocadoDe(p)) corona(p, m); if (lleva) prendas(p, m); if (!viva) lejos.mancha(p.x, p.y, p.z, 0.34 * p.gordo); } else { if (tocadoDe(p)) corona(p, null); if (lleva) prendas(p, null); lejos.pon(p.x, p.y - ((p.puesto && p.puesto.baja) || 0), p.z, p.rumbo, p.alto, p.color, p.fase, p.k, p.gordo, p.puesto && p.puesto.sienta ? 1 : 0, p.gesto ? p.gesto.w * 2.3 : (p.puesto && p.puesto.brazo) || 0); if (p.px > 6) lejos.mancha(p.x, p.y, p.z, 0.32 * p.gordo); }
      }
      lejos.acaba();
    },
    calidad(o) {
      nivel = o.nivel; sombras = o.sombras;
      if (o.rehaz && taller && taller.finura !== finura(nivel)) { // otras texturas: se vuelven a vestir todos
        for (const p of ausente ? [...L, ausente] : L) if (p.fig) { raiz.remove(p.fig.malla); p.fig.dispose(); p.fig = null; cuerpos--; } taller.alCambiar(() => {}); taller.deja(); taller = mat = null;
      }
      if (taller) { mat = taller.material(!!FINA[nivel]); for (const p of L) if (p.fig) { p.fig.malla.material = mat; p.fig.malla.castShadow = !!sombras; p.fig.malla.receiveShadow = nivel > 1; } } reparto = 0;
    },
    // El vecino que hay bajo el dedo. o: origen del rayo, d: dirección, tope: hasta dónde. En unidades del pueblo
    toca(o, d, tope) { let v = null, vt = tope; for (const p of L) { const x = p.x / U - o.x, z = p.z / U - o.z; for (const h of [0.35, 0.65, 0.9]) { const y = (p.y + p.alto * h) / U - o.y, t = x * d.x + y * d.y + z * d.z; if (t > 0.03 && t < vt && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.032 + t * 0.01) { vt = t; v = p; } } } return v && { p: v, t: vt }; },
    // ¿Hay alguien justo delante? Para que frenen los coches. En unidades del pueblo
    delante(x, z, dx, dz) { for (const p of casillas.get(cel(x * U, z * U)) || []) { const ex = p.x - x * U, ez = p.z - z * U, f = ex * dx + ez * dz; if (f > 0 && f < 4.5 && Math.abs(ex * dz - ez * dx) < 1.05) return true; } return false; },
    // Le hablan: se para, se vuelve y saluda
    llama(p, seg = 4) { if (!yo) return; p.atento = seg; p.visto = 6; p.dicho = 40; p.ve = [yo.x, yo.y, yo.z]; const a = Math.atan2(yo.x - p.x, yo.z - p.z); if (!p.corro) { p.para = Math.max(p.para, seg); p.quiere = p.mirando = a; } p.saluda(); },
    // Ya le han atendido: sigue con lo suyo
    deja(p) { p.para = Math.min(p.para, 0.8); p.atento = Math.min(p.atento, 0.8); },
    // Pone a un vecino delante de quien pasea, si hay sitio
    trae(n) {
      const p = L.find((q) => !q.mio && !q.puesto && q.n === n); if (!p || !yo || !yo.pie || !W) return false; if (p.corro) deshace(p.corro);
      for (const d of [2.3, 3, 1.7, 4]) for (const a of [0, 0.35, -0.35, 0.8, -0.8]) { const x = yo.x + Math.sin(yo.rumbo + a) * d, z = yo.z + Math.cos(yo.rumbo + a) * d; if (pisable(x, z, 0) < 0) continue; p.x = x; p.z = z; p.vel = 0; p.pts = p.fin = null; p.pisa = false; p.rumbo = p.quiere = p.mirando = Math.atan2(yo.x - x, yo.z - z); p.para = 20; suelo(p); return true; }
      return false;
    },
    suelta() { vivo = false; ENSER.dispose(); for (const p of ausente ? [...L, ausente] : L) muere(p); L = []; ausente = null; corros = []; grupo.remove(raiz); lejos.suelta(); if (taller) { taller.alCambiar(() => {}); taller.deja(); } },
  };
}
