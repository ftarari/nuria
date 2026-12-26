// Entrar paseando en los edificios de siempre (iglesia, bar, tiendas…). Hace lo mismo que js/libre/interior.js con las casas a medida, y js/pueblo3d.js
// los usa a través de crearEntradas(), que reparte según el edificio. Solo hay uno abierto cada vez: al alejarse, se suelta entero.
// x, z del pueblo en sus unidades (0,1 = 1 m); lo de dentro, en metros y en las coordenadas del edificio.
import * as THREE from '../lib/three.min.js';
import { byId } from '../pueblo-datos.js';
import { crearInterior, prepara } from '../libre/interior.js';
import { firma } from '../libre/lotes.js';
import { monta } from './montaje.js';
import { SITIOS } from './sitios.js';
import './sitios2.js';
import './sitios3.js';
import './sitios4.js';
import './sitios5.js';
import './sitios6.js';
import './sitios7.js';
import './sitios8.js';
import { crearConcurrencia } from './gente.js';
import { LUZ, suelta as sueltaLuz } from './luz.js';
import { fuerza as fuerzaSol } from './sol.js';
import { carta, enAsiento } from './pedidos.js';

const E = 0.1, PI = Math.PI, lim = (v, a, b) => (v < a ? a : v > b ? b : v), respira = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(r)));
// ¿Se puede entrar en este edificio? o: el del pueblo. Los pequeños de los pueblos antiguos (m) no tienen sitio para nadie
export const visitable = (o) => !!o && !o.L && !o.m && !!SITIOS[o.b];
const BOLSA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.500 8.500h13l-1 11.500h-11z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/></svg>';
const EL = { iglesia: 'En la iglesia', bar: 'En el bar', tienda: 'En los ultramarinos', abastos: 'En la plaza de abastos' };

function crearVisita({ grupo, mat, renderer, cambia, calidad, quieto, quien }) {
  let A = null, turno = 0, haciendo = null, lamp = 0; const sol = [0.4, 0.8, 0.5]; // hacia dónde está
  function alumbra() { fuerzaSol(1 - lamp); if (A) A.V.sol([sol[0] * A.c0 - sol[2] * A.s0, sol[1], sol[0] * A.s0 + sol[2] * A.c0]); }
  const de = (x, z) => { const r = A.rec, a = (x - r.x) / E, b = (z - r.z) / E; return [a * A.c0 - b * A.s0, a * A.s0 + b * A.c0]; }, aW = (u, v) => [A.rec.x + (u * A.c0 + v * A.s0) * E, A.rec.z + (v * A.c0 - u * A.s0) * E];

  // Se construye a trozos, entre imagen e imagen
  async function abre(c) {
    if (A && A.c.id === c.id && A.rec === c.rec) return A; if (haciendo && haciendo.id === c.id) return haciendo.p; const n = ++turno, hace = async () => {
      const { tex, env } = await prepara(renderer); if (n !== turno) return null; const o = c.rec.o, q = calidad(), it = monta({ o, def: SITIOS[o.b](o), matCiudad: mat, tex, env, fino: q.fino, q: q.interior >= 4 ? 2 : 1 }); let V = null;
      for (;;) { const t = performance.now(); let r; do r = it.next(); while (!r.done && performance.now() - t < 7); if (r.done) { V = r.value; if (n !== turno) { V.suelta(); return null; } break; } await respira(); if (n !== turno) { it.return(); return null; } }
      cierra(false); turno = n; const r = c.rec, g = V.grupo; g.scale.setScalar(E); g.position.set(r.x, r.y, r.z); g.rotation.y = r.a; V.ciudad.position.copy(g.position); V.ciudad.rotation.y = r.a;
      A = { c, f: null, rec: r, V, c0: Math.cos(r.a), s0: Math.sin(r.a), r: { q: [r.x / E, r.z / E], R: r.rad / E, y: r.y / E } }; V.pinta(); LUZ.uLampara.value = lamp; alumbra(); grupo.add(g, V.ciudad); r.hide = true;
      A.gente = crearConcurrencia({ V, grupo: g, nivel: q.gente, semilla: Math.abs(Math.round((r.x * 31 + r.z * 17) * 10)) + 1, quieto, titular: quien(r.k), avisa: cambia }); cambia(); return A;
    }; const p = hace().finally(() => { if (haciendo && haciendo.p === p) haciendo = null; }); haciendo = { id: c.id, p }; return p;
  }
  function cierra(avisa = true) { turno++; haciendo = null; if (!A) return; const a = A; A = null; a.gente.suelta(); grupo.remove(a.V.grupo, a.V.ciudad); a.V.suelta(); sueltaLuz(); a.rec.hide = false; if (avisa) cambia(); }

  // x, z: dónde está quien pasea · cam: la cámara · alto: alto de la imagen en puntos
  function paso(dt, x, z, cam, alto) {
    if (!A) return false; const V = A.V, [u, v] = de(x, z); let mov = false; if (V.puertas.length > 1) for (const h of V.puertas) if (Math.hypot(h.o[0] - u, h.o[2] - v) < 0.9) A.por = h;
    for (const m of V.hojas) { const d = m.userData, meta = Math.hypot(u - d.q[0], v - d.q[1]) < 2.7 ? 1 : 0; if (Math.abs(meta - d.ab) <= 0.002) continue; d.ab += lim(meta - d.ab, -dt * 2.4, dt * 2.4); const t = d.ab * d.ab * (3 - 2 * d.ab); m.rotation.y = d.ry + d.s * t * d.tope; mov = true; }
    if (V.vive.paso && V.vive.paso(dt, { x: u, z: v, y: V.alto(u, v) + 1.52, dentro: V.dentro(u, v) })) A.anima = true; const cerca = V.dentro(u, v) || V.puertas.some((h) => Math.hypot(u - h.o[0], v - h.o[2]) < 12) || A.gente.nuria.dentro; // por cualquiera de sus puertas, y siempre que se la esté viendo dentro
    if (cam && cerca) { const K = (alto || 600) / (2 * Math.tan((cam.fov * Math.PI) / 360)); A.vivo = A.gente.paso(dt, { x: u, z: v, y: V.alto(u, v) + 1.52 }, K); } else A.vivo = false; return mov;
  }
  const es = (x, z) => !!A && A.V.dentro(...de(x, z)), cerca = (x, z, m = 1.2) => !!A && Math.hypot(x / E - A.r.q[0], z / E - A.r.q[1]) < A.r.R + m;
  const umbral = (x, z) => cerca(x, z) && A.V.umbral(...de(x, z));
  function libre(x, z) { if (!A || !cerca(x, z)) return undefined; const [u, v] = de(x, z); if (A.V.libre(u, v)) return true; return A.V.dentro(u, v) || A.V.casi(u, v) ? false : undefined; }
  const suelo = (x, z) => { if (!A || !cerca(x, z)) return null; const [u, v] = de(x, z); return A.V.casi(u, v) || A.V.dentro(u, v) ? A.rec.y + A.V.alto(u, v) * E : null; };
  const altura = (x, z) => { const y = suelo(x, z); return y == null ? null : (y - A.rec.y) / E; };
  // La puerta por la que ha entrado; desde fuera, la que tenga más a mano
  const puerta = (x, z) => { const P = A.V.puertas; if (x == null || P.length < 2) return P[0]; const [u, v] = de(x, z); if (A.V.dentro(u, v)) return A.por || P[0]; return P.reduce((m, h) => (Math.hypot(h.o[0] - u, h.o[2] - v) < Math.hypot(m.o[0] - u, m.o[2] - v) - 2 ? h : m)); };
  function zaguan(x, z) { const h = puerta(x, z), V = A.V; for (let d = V.llega; d > 0.5; d -= 0.1) for (const u of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5]) { const a = h.o[0] + h.d[0] * u - h.n[0] * (h.g + d), b = h.o[2] + h.d[1] * u - h.n[1] * (h.g + d); if (V.libre(a, b)) return aW(a, b); } return null; }
  function calle(x, z) { const h = puerta(x, z), p = aW(h.o[0] + h.n[0] * 1.15, h.o[2] + h.n[1] * 1.15), d = h.g + 0.5; return { x: p[0], z: p[1], giro: Math.atan2(-h.n[0], -h.n[1]) + A.rec.a, antes: A.V.libre(h.o[0] - h.n[0] * d, h.o[2] - h.n[1] * d) ? aW(h.o[0] - h.n[0] * d, h.o[2] - h.n[1] * d) : null }; } // mirando hacia fuera. antes: el punto de dentro, enfrente de la puerta, por el que pasar para no rozar la jamba
  // Hacia dónde mirar al llegar a un punto de dentro: al vecino que está ahí, si se le ve desde la puerta, o a lo que más merece la pena
  function mirando(x, z) { const [u, v] = de(x, z), q = A.gente && A.gente.suyo, f = q && A.V.salaEn(u, v) === A.V.salaEn(q.x, q.z) ? [q.x, q.z] : A.V.foco; if (!f) return null; return Math.atan2(u - f[0], v - f[1]) + A.rec.a; }
  // El vecino con nombre que vive o trabaja ahí, si está en la misma sala que quien mira: { n, x, z, y: hasta dónde llega su cabeza, quien: él }
  function suyo(x, z) { const [u, v] = de(x, z), q = A && A.gente && A.gente.suyo; if (!q || A.V.salaEn(u, v) !== A.V.salaEn(q.x, q.z)) return null; const p = aW(q.x, q.z); return { n: q.n, quien: q, x: p[0], z: p[1], y: A.rec.y + (q.y + q.alto - (q.silla ? 0.42 : 0)) * E }; }
  // Quien atiende y tiene algo que ofrecer, si está a mano: su botón
  const suCarta = (p) => (A && p.ficha0 && p.ficha0.hace === 'atiende' ? carta(A.V.b, p.papel) : null), PEDIR = { svg: BOLSA, texto: 'Pedir', pide: 1 };
  function aMano(u, v) { let m = null, d = 4.8; for (const p of A.gente.lista) { const l = Math.hypot(p.base[0] - u, p.base[1] - v); if (l < d && A.V.salaEn(u, v) === A.V.salaEn(p.x, p.z) && suCarta(p)) { d = l; m = p; } } return m; }
  // ---------- El personaje de Nuria, visto desde fuera (js/visitas/protagonista.js) ----------
  // Si alguien (p), en ese punto, se pone por medio entre a y b. Quien está en b no cuenta
  const cruza = (a, b, p, x, z) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz || 1, t = ((x - a[0]) * dx + (z - a[2]) * dz) / l; return Math.hypot(x - b[0], z - b[2]) > 0.3 && t > 0 && t < 1 && Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < 0.27 && a[1] + (b[1] - a[1]) * t < p.y + p.alto - (p.silla ? 0.42 : 0); };
  const silla = (q) => { const p = aW(q.x, q.z); return { x: p[0], z: p[1], y: q.y + 0.72, giro: q.giro + A.rec.a, s: q }; }; // un asiento, en unidades del pueblo
  const nuria = {
    get mia() { return A && A.gente.nuria; }, carta: suCarta, aMano: (x, z) => (A ? aMano(...de(x, z)) : null), asiento: (s) => (A && s.s ? enAsiento(A.V.b, A.gente.nuria.mesa(s.s)) : []),
    pide(p, q, x, z, dice) { const [u, v] = de(x, z), r = A.gente.nuria.pide(p, q, { yo: { x: u, z: v }, dice }); if (!r) return null; const w = aW(r.x, r.z); return { x: w[0], z: w[1], giro: r.giro + PI + A.rec.a }; },
    // Lo que necesita la cámara para verla: js/pueblo-toma.js
    vista() {
      const V = A.V, N = A.gente.nuria, r = A.rec, sala = V.salaEn(N.ella.x, N.ella.z), lleno = V.dados(N.ella.x, N.ella.z), L = () => A ? A.gente.lista : [];
      return { escena: () => (N.dentro ? N.escena() : null), a: (x, y, z) => { const p = aW(x, z); return [p[0], r.y + y * E, p[1]]; },
        cabe: (x, y, z, solo) => V.salaEn(x, z) === sala && !lleno(x, y, z) && [[0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17]].every(([i, j]) => V.salaEn(x + i, z + j) === sala && (solo || !lleno(x + i, y, z + j))),
        tapa: (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let d = 0.07; d < l - 0.2; d += 0.07) { const t = d / l; if (lleno(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)) return true; } return L().some((p) => cruza(a, b, p, p.x, p.z) || (!p.yo && !p.silla && !(p.faena && p.faena.id === 'sirve') && cruza(a, b, p, p.base[0], p.base[1]))); } };
    },
    // Dónde se queda al volver: si estaba sentada, en su silla
    donde() { const p = A.gente.nuria.ella, w = aW(p.x, p.z); return { x: w[0], z: w[1], giro: p.rumbo + PI + A.rec.a, s: p.silla && silla(p.silla) }; },
  };
  function estado(x, z) { if (!A) return null; const [u, v] = de(x, z), s = A.V.salaEn(u, v), o = A.rec.o; return { id: A.c.id, dentro: A.V.dentro(u, v), k: 0, tope: 0, azotea: false, sala: s ? s.id : null, titulo: o.n || (s && s.titulo) || A.V.titulo || EL[o.b] || byId[o.b].name, mando: A.V.mando || (aMano(u, v) ? PEDIR : null) }; } // mando: lo que se puede hacer ahí, con su botón: { svg, texto, hace }
  // Lo que hay bajo el dedo: alguien, un asiento o algo del sitio. P, d: rayo, en unidades del pueblo. Devuelve { t, persona | asiento | hace } o null
  function toca(P, d) {
    if (!A) return null; const V = A.V, [x, z] = de(P.x, P.z), o = { x, y: (P.y - A.rec.y) / E, z }, w = { x: d.x * A.c0 - d.z * A.s0, y: d.y, z: d.x * A.s0 + d.z * A.c0 }; let m = null; const g = A.gente.toca(o, w); if (g) m = { t: g.t, persona: g.p };
    if (V.vive.toca) { const q = V.vive.toca(o, w); if (q && (!m || q.d < m.t)) m = q.asiento ? { t: q.d, asiento: silla(q.asiento) } : { t: q.d, hace: q.hace }; }
    if (!m) for (const s of V.asientos) { if (A.gente.lista.some((p) => p.silla === s)) continue; const y = V.alto(s.x, s.z) + s.y + 0.1, t = (s.x - o.x) * w.x + (y - o.y) * w.y + (s.z - o.z) * w.z; if (t > 0.4 && t < 15 && (!m || t < m.t) && Math.hypot(s.x - o.x - w.x * t, y - o.y - w.y * t, s.z - o.z - w.z * t) < 0.24 + Math.max(0, t - 5) * 0.015 && (t < 7 || V.salaEn(s.x, s.z) === V.salaEn(o.x, o.z))) m = { t, asiento: silla(s) }; }
    return m;
  }
  // Una butaca libre desde la que se vea bien, mirando ya a la pantalla o al escenario, y un punto a su lado por el que se llegue: { x, z, s: el asiento }, en unidades del pueblo, o null. Solo donde se va a ver algo
  function butaca(x, z, libre) {
    const f = A && A.V.butaca; if (!f) return null; const L = A.V.asientos.filter((s) => s.y < 1 && A.V.salaEn(s.x, s.z) === A.V.salaEn(f[0], f[1]) && !A.gente.lista.some((p) => p.silla === s)).sort((a, b) => Math.hypot(a.x - f[0], (a.z - f[1]) * 1.3) - Math.hypot(b.x - f[0], (b.z - f[1]) * 1.3));
    for (const s of L.slice(0, 12)) for (const r of [0.45, 0.6, 0.8, 1.1, 1.5, 2]) for (let g = 0; g < 10; g++) { const p = aW(s.x + Math.sin((g * PI) / 5) * r, s.z + Math.cos((g * PI) / 5) * r); if (libre(...p)) return { x: p[0], z: p[1], s: { ...silla(s), giro: silla(s).giro + Math.atan2(f[2] - s.x, f[3] - s.z) - s.giro } }; } return null;
  }
  // Para el sonido (js/ambiente.js): en qué sitio y en qué sala, a cuántos metros de la puerta y quién hay. donde(p): dónde está alguien de dentro, en metros del pueblo, y su sala
  function sitio(x, z) {
    if (!A || !cerca(x, z, 8)) return null; const [u, v] = de(x, z), V = A.V, s = V.salaEn(u, v); return { b: A.rec.o.b, k: A.c.id, dentro: V.dentro(u, v), sala: s ? s.id : null, puerta: Math.min(...V.puertas.map((h) => Math.hypot(h.o[0] - u, h.o[2] - v))), gente: A.gente.lista, donde(p) { if (!A || A.V !== V) return null; const q = aW(p.x, p.z), r = V.salaEn(p.x, p.z); return [q[0] / E, q[1] / E, r ? r.id : null]; } };
  }
  const banda = () => { const b = A && !quieto && A.gente.baile; if (!b) return null; const p = aW(b[0], b[1]); return { x: p[0], z: p[1], toque: 'sevillanas' }; };
  return { nuria, butaca, mirando, suyo, banda, sitio, abre, cierra, paso, es, cerca, umbral, libre, suelo, altura, pisa() {}, zaguan, calle, escalera: () => null, estado, toca, llama: (p) => A && A.gente.llama(p), frase: (p) => (A ? A.gente.frase(p) : null), luz(v, dir) { lamp = v; LUZ.uLampara.value = v; if (dir) { sol[0] = dir.x; sol[1] = dir.y; sol[2] = dir.z; } alumbra(); }, get abierta() { return A; }, get haciendo() { return haciendo && haciendo.id; }, get pies() { return 0; }, set pies(v) { void v; }, get vivo() { return !!A && (A.vivo || A.anima); } };
}

// Las dos maneras de entrar, detrás de la misma puerta. calidad(): { fino, interior, gente } · quieto: sin animaciones
export function crearEntradas({ grupo, mat, renderer, lote, cambia, calidad, quieto, quien = () => -1 }) { // quien(k): el vecino con nombre que está en ese edificio, o -1
  const casas = crearInterior({ grupo, mat, renderer, lote, cambia }), sitios = crearVisita({ grupo, mat, renderer, cambia, calidad, quieto, quien }), T = () => (sitios.abierta ? sitios : casas);
  return {
    // c: la casa a medida, o { id, rec } si es un edificio de siempre
    abre(c) { if (c.rec) { casas.cierra(false); return sitios.abre(c); } sitios.cierra(false); return casas.abre(c); }, cierra(a = true) { const hay = T().abierta; sitios.cierra(false); casas.cierra(false); if (hay && a) cambia(); },
    paso: (...a) => T().paso(...a), es: (x, z) => T().es(x, z), cerca: (x, z, m) => T().cerca(x, z, m), umbral: (x, z) => T().umbral(x, z), libre: (x, z) => T().libre(x, z), suelo: (x, z) => T().suelo(x, z), altura: (x, z) => T().altura(x, z), pisa: (x, z) => T().pisa(x, z), zaguan: (x, z) => T().zaguan(x, z), calle: (x, z) => T().calle(x, z), escalera: (...a) => T().escalera(...a), estado: (x, z) => T().estado(x, z),
    luz(v, dir) { casas.luz(v); sitios.luz(v, dir); }, mirando: (x, z) => (sitios.abierta ? sitios.mirando(x, z) : null), suyo: (x, z) => (sitios.abierta ? sitios.suyo(x, z) : null), toca: (P, d) => (sitios.abierta ? sitios.toca(P, d) : null), llama: sitios.llama, frase: sitios.frase, nuria: sitios.nuria, butaca: (x, z, libre) => (sitios.abierta ? sitios.butaca(x, z, libre) : null), visitable, ficha: (r) => (r.libre ? r.o.L : visitable(r.o) ? { id: 'v:' + r.key, rec: r } : null),
    // Dónde está la puerta de los que la tienen dentro de su recinto (la capilla del cementerio), en unidades del pueblo; null si está en la fachada
    adentro(r) { const p = !r.libre && visitable(r.o) && SITIOS[r.o.b].en; if (!p) return null; const c = Math.cos(r.a), s = Math.sin(r.a); return [r.x + (p[0] * c + p[1] * s) * E, r.z + (p[1] * c - p[0] * s) * E]; },
    // Dónde se baila, para que suene (js/ambiente.js)
    banda: () => (sitios.abierta ? sitios.banda() : null),
    // En qué edificio se está, para que suene a lo que es (js/ambiente.js)
    sitio(x, z) { if (sitios.abierta) return sitios.sitio(x, z); const s = casas.abierta && casas.estado(x, z); if (!s || !s.dentro || s.azotea || s.sala === 'patio') return null; const h = casas.calle(x, z); return { b: 'casa', k: s.id, dentro: true, sala: null, puerta: s.k ? 99 : Math.hypot(h.x - x, h.z - z) / E, gente: [], donde: () => null }; },
    // Tras cambiar el pueblo: si el edificio abierto ya no está, o ya no es igual, se cierra. Los que siguen, sin su dibujo de siempre
    repasa(recs, objs) { const a = T().abierta; if (!a) return; if (a.rec) { if (recs.includes(a.rec)) a.rec.hide = true; else sitios.cierra(false); } else if (!objs.some((o) => o.L && o.L.id === a.c.id && firma(o.L) === a.f)) casas.cierra(false); },
    get visita() { return sitios.abierta && sitios.abierta.rec; }, get vivo() { return sitios.vivo; }, get abierta() { return T().abierta; }, get haciendo() { return sitios.haciendo; }, get pies() { return T().pies; }, set pies(v) { T().pies = v; },
  };
}
void THREE;
