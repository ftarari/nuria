// Las casas del pueblo, dibujadas por zonas: cada zona, un dibujo sencillo para lejos y otro detallado para cerca.
// Lo usan la muestra (vista.js) y el pueblo de la app (pueblo3d.js). Las medidas de las casas, en metros.
import * as THREE from '../lib/three.min.js';
import { model } from '../pueblo-modelos.js';
import { deModelo, aGeo } from './malla.js';
import { planoDe } from './planos.js';
import { fuera } from './casa-fuera.js';
import { centroDe } from './solares.js';
import { dist } from './trazado.js';

const E = 0.1, TROZO = 56;
export const firma = (c) => JSON.stringify([c.poly, c.nf, c.pl, c.cub, c.colT, c.cal, c.zoc, c.mad, c.pta, c.ven, c.bal, c.cer, c.pat, c.sem, c.ig, c.suelta, ...(c.hog ? [c.hog, c.cosas] : [])]);
const sube = (d, y) => { if (y) for (let i = 1; i < d.pos.length; i += 3) d.pos[i] += y; return d; };

// grupo: donde se cuelgan · mat: material de los edificios · pie(c): { y, baja } altura del suelo de la casa y lo que baja el terreno por fuera, en metros
export function crearLotes({ grupo, mat, pie = null }) {
  const plano = new Map(), trozos = new Map(); let cola = [], ultimas = [], salta = new Set();
  const NADA = { y: 0, baja: 0 };
  // Lo que hace falta de cada casa, guardado mientras no cambie: plano, altura, centro, radio y sus dibujos
  function de(c) {
    let r = plano.get(c.id); const s = pie ? pie(c) : NADA, f = firma(c) + (s.y || s.baja ? `|${s.y.toFixed(2)}|${s.baja.toFixed(2)}` : ''); if (r && r.f === f) return r;
    if (c.ig) { const g = model('iglesia', 0, false, 0), q = centroDe(c.poly); r = { f, c, ig: 1, alto: 26, y: s.y, lejos: sube(deModelo(g.geo, q[0] * E, q[1] * E, c.g || 0), s.y * E) }; r.fina = r.lejos; }
    else { const pl = planoDe(c); pl.m.baja = s.baja; const M = fuera(c, pl, { lod: 1 }).M; r = { f, c, pl, y: s.y, luces: M.lamps, humo: M.humo, alto: pl.alto + (pl.azotea ? 1 : 2.2), lejos: sube(M.datos(), s.y * E), fina: null }; }
    r.q = centroDe(c.poly); r.R = Math.max(...c.poly.map((p) => dist(p, r.q))); plano.set(c.id, r); return r;
  }
  const fina = (r) => { if (!r.fina) r.fina = sube(fuera(r.c, r.pl).M.datos(), r.y * E); return r.fina; };
  const malla = (L) => { if (!L.length) return null; const m = new THREE.Mesh(aGeo(L), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; grupo.add(m); return m; }, tira = (m) => { if (m) { grupo.remove(m); m.geometry.dispose(); } };
  const clave = (r) => Math.floor(r.q[0] / TROZO) + ',' + Math.floor(r.q[1] / TROZO), junta = (t) => { t.cerca = malla(t.L.map((r) => r.fina)); t.tc = t.L.reduce((a, r) => a + r.fina.n / 3, 0); };
  // casas: todas · menos: las que no se dibujan (Set de ids)
  function pon(casas = ultimas, menos = salta) {
    ultimas = casas; salta = menos; const vivas = new Set(casas.map((c) => c.id)); for (const id of plano.keys()) if (!vivas.has(id)) plano.delete(id);
    const G = new Map(); for (const c of casas) { const r = de(c); if (menos.has(c.id)) continue; const k = clave(r); if (!G.has(k)) G.set(k, []); G.get(k).push(r); }
    for (const [k, t] of trozos) if (!G.has(k)) { tira(t.lejos); tira(t.cerca); trozos.delete(k); }
    for (const [k, L] of G) {
      const s = L.map((r) => r.c.id + r.f).join('|'); let t = trozos.get(k); if (t && t.s === s) continue; if (!t) { t = { k }; trozos.set(k, t); } t.s = s; t.L = L; tira(t.lejos); t.lejos = malla(L.map((r) => r.lejos)); t.tl = L.reduce((a, r) => a + r.lejos.n / 3, 0);
      const X = L.map((r) => r.q); t.q = [X.reduce((a, q) => a + q[0], 0) / X.length, X.reduce((a, q) => a + q[1], 0) / X.length]; t.R = Math.max(...L.map((r) => dist(r.q, t.q) + r.R));
      if (L.every((r) => r.fina)) { tira(t.cerca); junta(t); } else if (t.cerca) { const faltan = L.filter((r) => !r.fina); tira(t.cerca); if (faltan.length < 5) { faltan.forEach(fina); junta(t); } else t.cerca = null; }
    }
    cola = [];
  }
  // Qué zonas se ven de cerca: las más próximas a (x, z), mientras quepan en q triángulos. lejania: metros que se suman por mirar desde arriba. Devuelve los que gasta
  function reparte(x, z, lejania, q) {
    const L = [...trozos.values()].map((t) => ({ t, d: Math.max(0, dist(t.q, [x, z]) - t.R) + lejania })).sort((a, b) => a.d - b.d), q0 = q; cola = [];
    for (const { t, d } of L) { const est = t.tc || t.L.length * 2900, si = d < 330 && (q > est * 0.6 || d < 25); if (si) q -= est; if (si && !t.cerca) cola.push(t); const ve = si && !!t.cerca; if (t.cerca) t.cerca.visible = ve; if (t.lejos) t.lejos.visible = !ve; } return q0 - q;
  }
  // Va haciendo las casas detalladas poco a poco, sin que se note. alListo(quedan): cuando acaba una zona. Devuelve si queda trabajo
  function refina(ms, alListo) { if (!cola.length) return false; const t0 = performance.now(); while (cola.length && performance.now() - t0 < ms) { const t = cola[0], r = t.L.find((x) => !x.fina); if (r) { fina(r); continue; } junta(t); cola.shift(); alListo(cola.length); } return cola.length > 0; }
  // En sombras hechas de lejos basta el dibujo sencillo: lo cambia, y devuelve cómo dejarlo igual que estaba
  function sencillas() { const v = [...trozos.values()].map((t) => [t.lejos, t.lejos && t.lejos.visible, t.cerca, t.cerca && t.cerca.visible]); for (const t of trozos.values()) if (t.cerca) { t.cerca.visible = false; t.lejos.visible = true; } return () => { for (const [a, b, c, d] of v) { if (a) a.visible = b; if (c) c.visible = d; } }; }
  return { plano, trozos, de, fina, pon, reparte, refina, sencillas, get pendientes() { return cola.length; }, suelta() { for (const t of trozos.values()) { tira(t.lejos); tira(t.cerca); } trozos.clear(); plano.clear(); } };
}
