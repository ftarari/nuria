// La casa en la que se entra paseando: se cambia su dibujo por otro con los huecos de verdad (casa-fuera.js) y con todo lo de dentro (casa-dentro.js),
// se le ponen puertas que se abren al acercarse y se dice por dónde se anda. Solo hay una abierta. Lo usa pueblo3d.js.
// x, z del pueblo en sus unidades (0,1 = 1 m); lo de dentro de la casa y las alturas, en metros desde su suelo.
import * as THREE from '../lib/three.min.js';
import { texturas } from '../casa-texturas.js';
import { entorno } from '../casa-luz.js';
import { camino } from '../andar.js';
import { Malla, ACERA } from './malla.js';
import { PISO, encoge } from './planos.js';
import { fuera, hojaPuerta } from './casa-fuera.js';
import { dentro, tonoDentro, HUECO } from './casa-dentro.js';
import { MADERA } from './fachadas.js';
import { firma } from './lotes.js';
import { dentroDe, centroDe } from './solares.js';
import { dist, clamp } from './trazado.js';

const E = 0.1;
const COMUN = { de: null, tex: null, env: null }; // texturas y reflejos, que valen para todas las visitas mientras dure el lienzo
export async function prepara(renderer) { if (COMUN.de === renderer) return COMUN; const tex = await texturas(256); tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return Object.assign(COMUN, { de: renderer, tex, env: entorno(renderer) }); }

// grupo: donde se cuelga · mat: material de los edificios · lote: las casas dibujadas (lotes.js) · cambia(): se ha abierto, cerrado o movido algo
export function crearInterior({ grupo, mat, renderer, lote, cambia }) {
  let A = null, pies = 0, turno = 0; // pies: a qué altura se está, desde el suelo de la casa abierta

  // ---------- Abrir y cerrar ----------
  async function abre(c) {
    const f = firma(c); if (A && A.c.id === c.id && A.f === f) return A; const n = ++turno, { tex, env } = await prepara(renderer); if (n !== turno) return null; cierra(false);
    const r = lote.de(c), F = fuera(c, r.pl, { abierta: true }), D = dentro(c, r.pl, { tex, env, q: 1, y: r.y }), g = new THREE.Group(), pone = (m) => { const x = new THREE.Mesh(m.geo(), mat); x.castShadow = x.receiveShadow = true; g.add(x); return x; }; g.position.y = r.y * E;
    A = { c, f, r, pl: r.pl, D, g, pisos: F.pisos.map(pone), cubierta: pone(F.cubierta), hojas: puertas(c, r.pl, g), andar: porDonde(c, r.pl, D) }; pies = 0; era = ''; grupo.add(g, D.grupo); cambia(); return A;
  }
  function cierra(avisa = true) { turno++; if (!A) return; const a = A; A = null; pies = 0; grupo.remove(a.g, a.D.grupo); a.g.traverse((m) => m.geometry && m.geometry.dispose()); a.D.suelta(); if (avisa) cambia(); }

  // Hojas de las puertas que dan a la calle, al patio y a la azotea
  function puertas(c, pl, g) {
    const L = [], col = MADERA[c.mad || 0][1];
    const pon = (q, d, n, w, h, base, v, una) => {
      for (let k = 0; k < (una ? 1 : 2); k++) {
        const M = new Malla(), l = una ? w : w / 2, s = k ? -1 : 1, f = { d: [1, 0], n: [0, -1], p: (u, hh, vv) => [u, hh, -vv] }; hojaPuerta(M, f, s > 0 ? 0.004 : -l + 0.004, s > 0 ? l - 0.004 : -0.004, 0.02, h - 0.02, 0.025, col, c.pta === 3 && base === 0 && w > 1 ? 0.4 : null);
        const m = new THREE.Mesh(M.geo(), mat), a = pl.m.a(q[0] - d[0] * (w / 2) * s - n[0] * v, q[1] - d[1] * (w / 2) * s - n[1] * v), U = pl.m.u, N = pl.m.n, dw = [U[0] * d[0] + N[0] * d[1], U[1] * d[0] + N[1] * d[1]];
        m.position.set(a[0] * E, base * E, a[1] * E); m.castShadow = m.receiveShadow = true; m.userData = { ry: Math.atan2(-dw[1], dw[0]), s, q: pl.m.a(q[0], q[1]), base, ab: 0 }; m.rotation.y = m.userData.ry; g.add(m); L.push(m);
      }
    };
    for (const p of pl.plantas) for (const h of p.huecos) if (h.t === 'puerta' || h.t === 'patio') pon(h.c, h.d, h.n, h.w, c.pta === 1 && h.t === 'puerta' ? 2.02 : h.y1, p.k * PISO, 0.18, h.w < 1);
    if (pl.esc && pl.azotea) pon([(pl.esc.x0 + pl.esc.x1) / 2, pl.esc.y1 + 0.12], [-1, 0], [0, 1], 0.78, 2, pl.alto, 0.06, true); return L;
  }
  // Las abre al acercarse. x, z: dónde se está. Devuelve si alguna se ha movido
  function paso(dt, x, z) {
    if (!A) return false; let mov = false;
    for (const m of A.hojas) { const u = m.userData, meta = Math.abs(pies - u.base) < 1.6 && Math.hypot(x / E - u.q[0], z / E - u.q[1]) < 2.6 ? 1 : 0; if (Math.abs(meta - u.ab) <= 0.002) continue; u.ab += clamp(meta - u.ab, -dt * 2.6, dt * 2.6); const t = u.ab * u.ab * (3 - 2 * u.ab); m.rotation.y = u.ry + u.s * t * 1.5; mov = true; }
    muebles(x, z); return mov;
  }
  // De los muebles, solo se dibujan los de la planta en la que se está, y al ir por la escalera también los de la otra
  let era = ''; function muebles(x, z) { const den = es(x, z), L = A.D.plantas.map((_, i) => (den ? Math.abs(pies / PISO - i) < 0.92 : i === 0)), f = L.join() + den; if (f === era) return; era = f; A.D.plantas.forEach((p, i) => { if (p.cosas) p.cosas.visible = L[i]; }); cambia(); }

  // ---------- Por dónde se anda ----------
  // Todo en metros y en las coordenadas de la casa
  function porDonde(c, pl, D) {
    const e = pl.esc, sube = (k) => e && (k < pl.pl - 1 || pl.azotea);
    const W = pl.plantas.map((p) => ({
      k: p.k, h: p.k * PISO, S: p.salas.map((s) => encoge(s.P, () => 0.2)), M: D.muebles.filter((m) => m.k === p.k && m.P && m.h === 0).map((m) => m.P),
      V: p.puertas.map((d) => { const w = d.w / 2 - 0.17, g = 0.42; return d.v ? [d.c[0] - g, d.c[1] - w, d.c[0] + g, d.c[1] + w] : [d.c[0] - w, d.c[1] - g, d.c[0] + w, d.c[1] + g]; }),
      X: p.huecos.filter((h) => h.t === 'puerta' || h.t === 'patio').map((h) => ({ c: h.c, d: h.d, n: h.n, w: h.w / 2 - 0.17, g: h.g + 0.36, f: 0.45 })),
    }));
    const patio = pl.patio ? { P: encoge(pl.patio, () => 0.38), q: centroDe(pl.patio), r: c.pat === 'limonero' ? 0.4 : c.pat === 'pozo' ? 0.95 : 0 } : null, terraza = pl.azotea ? encoge(pl.Q, () => 0.42) : null;
    const enV = (v, x, y) => x > v[0] && x < v[2] && y > v[1] && y < v[3], enX = (h, x, y) => { const u = (x - h.c[0]) * h.d[0] + (y - h.c[1]) * h.d[1], v = (x - h.c[0]) * h.n[0] + (y - h.c[1]) * h.n[1]; return Math.abs(u) < h.w && v > -h.g && v < h.f; };
    const tramo = (x, y) => e && x > e.x0 + 0.12 && x < e.x1 + 0.02 && y > e.y0 && y < e.y1, enTramo = (x, y, m) => e && x > e.x0 - m && x < e.x1 + 0.1 && y > e.y0 && y < e.y1;
    const enMueble = (P, x, y) => { for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], l = dist(p, q) || 1, n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l], o = centroDe(P), s = Math.sign((o[0] - p[0]) * n[0] + (o[1] - p[1]) * n[1]) || 1; if (((x - p[0]) * n[0] + (y - p[1]) * n[1]) * s < -0.17) return false; } return true; };
    // Alturas que se pisan en un punto, de menos a más; la más cercana a los pies es la buena
    function alturas(x, y) {
      const R = [], esc = enTramo(x, y, 0.16), ok = esc && tramo(x, y), fr = e ? (y - e.y0) / (e.y1 - e.y0) : 0;
      for (const w of W) {
        if (Math.abs(w.h + (esc ? fr * PISO : 0) - pies) > 1.9) continue; if (esc && sube(w.k)) { if (ok) R.push(w.h + fr * PISO); continue; } if (esc && w.k > 0 && y > e.y0 + HUECO - 0.2) continue;
        if (!w.S.some((P) => dentroDe(P, x, y)) && !w.V.some((v) => enV(v, x, y)) && !w.X.some((h) => enX(h, x, y))) continue; if (w.M.some((m) => enMueble(m, x, y))) continue; R.push(w.h);
      }
      if (patio && dentroDe(patio.P, x, y) && Math.hypot(x - patio.q[0], y - patio.q[1]) > patio.r) R.push(0.02);
      if (terraza && !(esc && y < e.y1)) { const cs = e && x > e.x0 - 0.36 && x < e.x1 + 0.36 && y > e.y0 + 0.7 && y < e.y1 + 0.38, pt = e && Math.abs(x - (e.x0 + e.x1) / 2) < 0.24 && y > e.y1 - 0.05; if ((dentroDe(terraza, x, y) || pt) && (!cs || pt)) R.push(pl.alto + 0.02); }
      return R;
    }
    return { alturas, de: pl.m.de, a: pl.m.a };
  }
  const cerca = (x, z, m = 1.2) => !!A && dist(A.r.q, [x / E, z / E]) < A.r.R + m;
  // ¿Está ese punto en el solar de la casa abierta?
  const es = (x, z) => !!A && dentroDe(A.c.poly, x / E, z / E);
  // La altura que se pisa ahí, o null si no es de la casa o no se puede estar
  function altura(x, z) { if (!cerca(x, z)) return null; const [u, v] = A.andar.de(x / E, z / E), H = A.andar.alturas(u, v); if (!H.length) return null; let m = H[0]; for (const h of H) if (Math.abs(h - pies) < Math.abs(m - pies)) m = h; return m; }
  // Delante de la puerta de la calle no estorban las jambas
  const umbral = (x, z) => { if (!cerca(x, z)) return false; const [u, v] = A.andar.de(x / E, z / E); return A.pl.plantas[0].huecos.some((h) => h.t === 'puerta' && Math.abs((u - h.c[0]) * h.d[0] + (v - h.c[1]) * h.d[1]) < h.w / 2 - 0.17); };
  // Lo que se le pregunta desde pueblo-pie.js: si se puede estar en un punto, o undefined si no es cosa de la casa
  function libre(x, z) { if (!A) return undefined; const h = altura(x, z); if (h != null) return Math.abs(h - pies) < 0.75; return es(x, z) || pies > 0.75 ? false : undefined; }
  function pisa(x, z) { if (!A) return; const h = altura(x, z); if (h != null) pies = h; else if (!es(x, z)) pies = 0; }
  const suelo = (x, z) => { const h = altura(x, z); return h == null ? null : (A.r.y + ACERA + h) * E; };

  // ---------- Ir a un sitio ----------
  // Unos pasos más allá de la puerta: [x, z]
  function zaguan() { const de0 = pies, s = A.pl.plantas[0].salas[0], h = A.pl.plantas[0].huecos.find((q) => q.t === 'puerta'); let r = null; pies = 0; for (let d = 2.1; d > 0.7 && !r; d -= 0.1) for (const u of [0, 0.15, -0.15, 0.3, -0.3]) { const a = h.c[0] + h.d[0] * u - h.n[0] * d, b = h.c[1] + h.d[1] * u - h.n[1] * d, q = A.andar.a(a, b), x = q[0] * E, z = q[1] * E; if (dentroDe(s.P, a, b) && altura(x, z) != null) { r = [x, z]; break; } } pies = de0; return r; }
  // A la calle: delante de la puerta. { x, z, giro }, mirando hacia fuera
  function calle() { const h = A.pl.plantas[0].huecos.find((q) => q.t === 'puerta'), p = A.pl.m.a(h.c[0] + h.n[0] * 1.1, h.c[1] + h.n[1] * 1.1), n = A.pl.m.n; return { x: p[0] * E, z: p[1] * E, giro: Math.atan2(n[0], n[1]) }; }
  // Por la escalera hasta la planta k: puntos por los que pasar, y hacia dónde mirar al llegar; o null
  function escalera(mundo, x, z, k) {
    const pl = A.pl, e = pl.esc, P = (a, b) => { const p = pl.m.a(a, b); return [p[0] * E, p[1] * E]; }, ya = Math.round(pies / PISO); if (!e || k === ya || k < 0 || k > (pl.azotea ? pl.pl : pl.pl - 1)) return null;
    const xm = (e.x0 + e.x1) / 2, lx = pl.vuelto ? e.x1 + 0.45 : e.x0 - 0.45, abajo = P(xm, e.y0 - 0.42), arriba = P(xm, e.y1 + 0.36), lado = P(lx, e.y1 + 0.3), ladoB = P(lx, e.y0 - 0.3), va = camino(mundo, x, z, ...(k > ya ? abajo : arriba)); if (!va) return null;
    const R = va.slice(1), s = k > ya ? 1 : -1; for (let i = ya; i !== k; i += s) { if (i !== ya) R.push(...(s > 0 ? [lado, ladoB, abajo] : [ladoB, lado, arriba])); R.push(s > 0 ? arriba : abajo); } return { ruta: R, giro: haciaDonde(R[R.length - 1], k * PISO) };
  }
  function haciaDonde(q, h) { const de0 = pies; pies = h; let m = 0, g = null; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; let l = 0; while (l < 0.9 && altura(q[0] - Math.sin(a) * l, q[1] - Math.cos(a) * l) != null) l += 0.02; if (l > m) { m = l; g = a; } } pies = de0; return g; }
  // En qué habitación se está, y cuántas plantas se pueden subir
  function estado(x, z) { if (!A) return null; const den = es(x, z), k = Math.round(pies / PISO), [u, v] = A.andar.de(x / E, z / E), p = A.pl.plantas[k], s = den && p && p.salas.find((q) => dentroDe(q.P, u, v)), tope = !A.pl.esc ? 0 : A.pl.azotea ? A.pl.pl : A.pl.pl - 1; return { id: A.c.id, dentro: den, k, tope, azotea: !!A.pl.azotea && k === A.pl.pl, sala: s ? s.t : den && A.pl.patio && dentroDe(A.pl.patio, u, v) ? 'patio' : null }; }

  return {
    abre, cierra, paso, es, cerca, umbral, libre, suelo, altura, pisa, zaguan, calle, escalera, estado, luz: tonoDentro,
    get abierta() { return A; }, get pies() { return pies; }, set pies(v) { pies = v; },
  };
}
