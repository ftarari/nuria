// Las plazas de cualquier forma, amuebladas: los árboles, los bancos, las farolas y lo que hay en el centro. El suelo va con el de las calles (js/libre/suelos.js)
// y dónde va cada cosa lo dice js/libre/plazas.js. Lo usa js/pueblo-suelto.js. En unidades del pueblo (0,1 = 1 m), salvo donde se dice que va en metros.
import * as THREE from './lib/three.min.js';
import { byId, dePlaza, objDims, plantaDe } from './pueblo-datos.js';
import { N } from './pueblo-terreno.js';
import { Builder, MODELS, PAL, oak, orange, cypress } from './pueblo-modelos.js';
import { arbol } from './pueblo-navidad.js';
import { crearRed, eje, dist, aContorno, esPlaza } from './libre/trazado.js';
import { cajaDe } from './libre/casillas.js';
import { adorna, mide } from './libre/plazas.js';
import { sueloCalles } from './libre/suelos.js';

const E = 0.1, PISO = 0.016, NO = { noao: true }; // PISO: a qué altura queda el suelo de la plaza sobre el terreno
const HUECO = 6.2; // lo que hace falta alrededor para poner el belén en medio
const CORONA = [9.6, 7.5, 5.9]; // y para el altar de la coronación, en sus tres tamaños (js/pueblo-coronacion.js)

// ---------------- Las piezas ----------------
const sinLosa = (b, fn) => { b.lamp = () => b; b.plate = (w, d, c, o) => b.losa(w, d, o); fn(); delete b.plate; delete b.lamp; }; // las del catálogo, sin su suelo ni sus farolas
const alcorque = (b, w) => b.box(w, 0.006, w, 0, 0, 0, PAL.huerta, NO);
const PIEZA = {
  naranjo: (b, s) => { alcorque(b, 0.11); orange(b, 0, 0, 1.35 * s); }, cipres: (b, s) => { alcorque(b, 0.1); cypress(b, 0, 0, 1.5 * s); }, encina: (b, s) => { alcorque(b, 0.15); oak(b, 0, 0, 1.15 * s); },
  banco: (b) => b.bench(0, 0), farola: (b) => b.lamp(0, 0, 0.37),
  arbol: (b, s, navidad) => {
    b.cyl(0.17 * s, 0.18 * s, 0.055, 12, 0, 0, 0, PAL.cal); b.cyl(0.15 * s, 0.15 * s, 0.005, 12, 0, 0.055, 0, PAL.huerta, NO); b.push(0, 0.055, 0); if (navidad) arbol(b, 0.6 * s); else oak(b, 0, 0, 1.75 * s); b.pop();
    for (let i = 0; i < 4; i++) b.bench(Math.sin(i * Math.PI / 2) * 0.27 * s, Math.cos(i * Math.PI / 2) * 0.27 * s, i * Math.PI / 2);
  },
  fuente: (b, s) => { b.push(0, -0.012, 0, 0, s); sinLosa(b, () => MODELS.fuente(b, {})); b.pop(); b.props.forEach((p) => { if (p.t === 'water' && !p.w) { p.w = 1; p.r = 0.28 * s; } }); },
  templete: (b, s) => { b.push(0, -0.012, 0, 0, s); sinLosa(b, () => MODELS.kiosco(b, {})); b.prop('lamp', 0, 0.38, 0); b.pop(); },
  estatua: (b, s) => { b.push(0, 0, 0, 0, 0.95 * s); MODELS.estatua(b, {}); b.pop(); },
};
// L: lo que da adorna() · suelo(x, z): altura del terreno
function modela(c, L, suelo, lite, navidad) {
  const b = new Builder(c.id * 131 + 7, lite); b.id = 'plaza'; for (const q of L) { if (!PIEZA[q.t]) continue; const x = q.x * E, z = q.z * E; b.push(x, suelo(x, z) + PISO, z, q.a); PIEZA[q.t](b, q.s, navidad); b.pop(); } return b.build();
}

// Una pequeña, para la foto del catálogo: { grupo, w, d, alto }
export function plazaDeMuestra(matSuelo, mat) {
  const c = { id: 1, t: 'plaza', f: 'fuente', p: [[-12, 6], [-5, 9.5], [6, 8.5], [12, 2], [9, -8], [-3, -9.5], [-12, -5]] }, red = crearRed([c]), g = new THREE.Group(), { malla } = sueloCalles([c], red, red.contornos('f'), matSuelo), m = new THREE.Mesh(modela(c, adorna(c, { calles: [c], viejas: null, ocupado: () => false }), () => 0, 0, false).geo, mat);
  m.castShadow = m.receiveShadow = malla.receiveShadow = true; g.add(malla, m); return { grupo: g, w: 2.4, d: 1.9, alto: 0.5 };
}

// ---------------- Todas las del pueblo ----------------
// En Navidad, si no hay plaza de las del catálogo, el belén va en medio de la mayor que tenga sitio. Devuelve { c, x, z, a }, en metros, o null
export function paraElBelen(t) {
  if (t.objs.some((o) => o.b === 'plaza' && !o.m)) return null; let m = null; for (const c of (t.calles || []).filter(esPlaza)) { const q = mide(c); if (q.hondo > HUECO + 0.6 && (!c.f || c.f === 'arbol' || c.f === 'no') && (!m || q.hondo > m.h)) m = { h: q.hondo, c, x: q.c[0], z: q.c[1], a: -q.a }; } return m;
}
// Y dónde va el altar de la coronación: { c, x, z, a, h: lo que hay libre alrededor del centro, r: lo que ocupa }. Mejor donde no haya nada en medio; si no, se quita esos días
export function paraLaCoronacion(t) {
  let m = null; for (const c of (t.calles || []).filter(esPlaza)) { const q = mide(c), v = q.hondo + (!c.f || c.f === 'arbol' || c.f === 'no' ? 2 : 0); if (q.hondo > CORONA[2] && (!m || v > m.v)) m = { v, h: q.hondo, c, x: q.c[0], z: q.c[1], a: -q.a }; } if (m) m.r = CORONA.find((r) => m.h >= r); return m;
}
// El centro de la plaza más grande, en metros, o null
export function plazaMayor(t) { let m = null; for (const c of (t.calles || []).filter(esPlaza)) if (!m || mide(c).area > mide(m).area) m = c; return m && mide(m).c; }
export function crearPlazas({ grupo, mat, fiesta = '' }) {
  const navidad = /^(navidad|reyes)/.test(fiesta), centro = navidad || fiesta === 'aparte'; let L = [], sig = null;
  const quita = () => { for (const q of L) for (const k of ['lejos', 'cerca']) if (q[k]) { grupo.remove(q[k].m); q[k].m.geometry.dispose(); } L = []; };
  const malla = (r) => { const m = new THREE.Mesh(r.geo, mat); m.castShadow = m.receiveShadow = true; grupo.add(m); return { m, tris: r.tris, props: r.props }; };
  return {
    get lista() { return L; }, get conNombre() { return L.filter((q) => q.c.n); },
    // viejas: el contorno de las calles por casillas que queden cerca, o null · suelo(x, z): altura del terreno · rel: su relieve, para saber si cambia
    pon(t, viejas, suelo) {
      const P = (t.calles || []).filter(esPlaza); if (!P.length) { if (L.length) quita(); sig = null; return; }
      const puestos = t.objs.filter((o) => !o.L && dePlaza(byId[o.b])).map((o) => { const [w, d] = objDims(o), x = (o.x - N / 2) * 5, z = (o.y - N / 2) * 5; return plantaDe(o) || [[x, z + d * 5], [x + w * 5, z + d * 5], [x + w * 5, z], [x, z]]; }).filter((q) => P.some((c) => q.some((p) => aContorno(eje(c), p[0], p[1]) < 0)));
      const altar = fiesta === 'coronacion' && !t.objs.some((o) => o.b === 'plaza' && !o.m) ? paraLaCoronacion(t) : null, belen = centro ? paraElBelen(t) : altar, s = JSON.stringify([t.calles, puestos, belen && belen.c.id, t.rel, t.st]); if (s === sig) return; sig = s; quita();
      const ocupado = (x, z, r) => puestos.some((q) => aContorno([...q, q[0]], x, z) < r - 0.2);
      for (const c of P) { const e = eje(c), suyo = belen && belen.c === c, Q0 = adorna(suyo ? { ...c, f: altar ? 'no' : 'belen' } : c, { calles: t.calles, viejas, ocupado }), Q = suyo && altar ? [...Q0.filter((q) => Math.hypot(q.x - altar.x, q.z - altar.z) > altar.r + 0.4), { t: 'belen', x: altar.x, z: altar.z, a: 0, s: 1, r: altar.r }] : Q0, m = mide(c); L.push({ c, e, b: cajaDe(e), Q, puestos: puestos.filter((q) => q.some((p) => aContorno(e, p[0], p[1]) < 0)).map((q) => [...q, q[0]]), x: m.c[0] * E, z: m.c[1] * E, r: Math.max(...e.map((p) => dist(p, m.c))) * E, suelo, lejos: malla(modela(c, Q, suelo, 1, navidad)), cerca: null, fino: null }); }
    },
    // Enseña cada una con el detalle que toque: cam, de dónde se mira · hasta: a partir de qué distancia basta con lo sencillo. Devuelve lo que gasta
    mira(cam, hasta, fino) {
      let g = 0; for (const q of L) { const d = Math.hypot(cam.x - q.x, cam.y, cam.z - q.z) - q.r, si = d < hasta; if (si && (!q.cerca || q.fino !== fino)) { if (q.cerca) { grupo.remove(q.cerca.m); q.cerca.m.geometry.dispose(); } q.cerca = malla(modela(q.c, q.Q, q.suelo, fino ? -1 : 0, navidad)); q.fino = fino; } if (q.cerca) q.cerca.m.visible = si; q.lejos.m.visible = !si; g += (si ? q.cerca : q.lejos).tris; } return g;
    },
    // Lo que añaden a las luces, el agua y los bancos del pueblo: [{ k, p: [x, y, z], t, … }]
    get props() { return L.flatMap((q) => q.lejos.props.map((p) => ({ ...p, k: `P${q.c.id}` }))); },
    // Metros hasta lo que haya puesto en una plaza, negativos si está encima; 9 si no hay nada cerca. En metros
    bulto(x, z) { let m = 9; for (const q of L) { if (x < q.b[0] - 9 || x > q.b[2] + 9 || z < q.b[1] - 9 || z > q.b[3] + 9) continue; for (const p of q.Q) { const d = Math.hypot(p.x - x, p.z - z) - p.r; if (d < m) m = d; } for (const p of q.puestos) m = Math.min(m, aContorno(p, x, z)); } return m; },
    // ¿Tropieza ahí quien pasea? En unidades
    choca(x, z, r) { const X = x / E, Z = z / E; for (const q of L) { if (X < q.b[0] || X > q.b[2] || Z < q.b[1] || Z > q.b[3]) continue; for (const p of q.Q) { if (p.t === 'banco') { const c = Math.cos(p.a), s = Math.sin(p.a), u = X - p.x, v = Z - p.z; if (Math.abs(u * c - v * s) < 0.8 + r / E && Math.abs(u * s + v * c) < 0.25 + r / E) return true; } else if (p.t !== 'belen' && Math.hypot(p.x - X, p.z - Z) < p.r + r / E) return true; } } return false; },
    suelta() { quita(); },
  };
}
