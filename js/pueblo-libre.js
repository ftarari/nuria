// Las calles y casas sin cuadrícula del pueblo de la app: une los datos guardados (pueblo-datos.js) con el trazado libre (js/libre/).
// Aquí se decide qué se puede hacer, qué cuesta y cómo se guarda. No dibuja nada. Las medidas del trazado, en metros.
import { byId, dims, dePlaza, objDims, STREETS, LIBRE, CUESTA, LIMITE, plantaDe, polyDe, level, cells, terrain, population, saveTown, costeVias, costeCasa, mideCasa, sueloCasa, paid, toCell, limpiaNombre } from './pueblo-datos.js';
import { N, heightAt } from './pueblo-terreno.js';
import { nombraPiezas } from './pueblo-calles.js';
import { enfirma } from './libre/firmes.js';
import { dayKey } from './util.js';
import { Pueblo } from './libre/pueblo.js';
import { callesViejas, casillaDe, pisadas, cajaDe } from './libre/casillas.js';
import { eje, dist, mezcla, enLazo, puntoEn, dirEn, haciaDentro, cercaDe, aContorno, esPlaza, TIPOS } from './libre/trazado.js';
import { solape, dentroDe, centroDe } from './libre/solares.js';
import { trazoPlaza } from './libre/plazas.js';
import { solarDe, alPatio, aspecto } from './libre/hogar.js';
import { hogar, miCasa, edificio, plano, salaEn } from './casa-datos.js';

const copia = (v) => JSON.parse(JSON.stringify(v)), en = (x, z) => { const a = casillaDe(x), b = casillaDe(z); return a < 0 || b < 0 || a >= N || b >= N ? -1 : b * N + a; };
const sinMundo = (q) => Math.max(Math.abs(q[0]), Math.abs(q[1])) > LIMITE - 0.5; // en el borde mismo del mundo no se pone nada: al volver a abrir, lo que pasa de ahí no se admite y se perdería
export const PORQUE = {
  corta: 'Arrastra un poco más para trazar la calle.', encima: 'Ahí ya hay una calle. Trázala un poco más lejos.', fuera: 'Se sale de tu terreno. Se puede ampliar en Construir, Terreno.',
  edificio: 'Ahí hay un edificio en medio.', cuesta: 'Hay demasiada cuesta. Busca un sitio más llano o allánalo en Construir, Terreno.', agua: 'Una calle puede cruzar el río, pero no ir por dentro.', pobre: 'No te llegan las monedas.', lejos: 'Tiene que dar a una calle.', mia: 'Por ahí está tu casa. Muévela antes.',
  rodea: 'Rodea el sitio con el dedo: la plaza se cierra sola.', grande: 'Es demasiado grande para una plaza.', rio: 'Una plaza no puede ir encima del río.', plaza: 'Eso ya es plaza.', torcida: 'Hay demasiada cuesta para una plaza. Busca un sitio más llano o allánalo en Construir, Terreno.',
};
// Cuántas plantas se pueden levantar según lo que haya crecido el pueblo
export const plantasDe = (t) => { const p = Math.max(population(t), t.peak || 0); return p >= 30 ? 3 : p >= 8 ? 2 : 1; };

// El trazado del pueblo t: un Pueblo de js/libre/pueblo.js que sabe además lo que hay por casillas. Se rehace si cambia el pueblo
export function trazado(t, menos = -1) { // menos: un edificio que se está moviendo
  const m = cells(t), g = terrain(t), plaza = new Set(t.objs.map((o, k) => (o.b === 'plaza' && o.g == null ? k + 1 : 0)).filter(Boolean)), girados = t.objs.map((o, k) => (o.g != null && k !== menos ? { o, P: polyDe(o) } : null)).filter(Boolean), viejas = callesViejas((i) => (m[i] < 0 && m[i] !== LIBRE) || plaza.has(m[i]));
  const deCasillas = (i) => m[i] > 0 && m[i] !== menos + 1 && !plantaDe(t.objs[m[i] - 1]), H = (x, z) => heightAt(g.H, x / 10, z / 10) * 10; let porque = null;
  const estorba = (P) => { // el agua, lo de fuera, los edificios por casillas y la cuesta
    porque = null; if (P.some(sinMundo)) { porque = 'fuera'; return true; } for (const [i, p] of pisadas(P)) { if (p < 0.04) continue; if (!g.mine(i % N, Math.floor(i / N))) { porque = 'fuera'; return true; } if (g.wet[i]) { porque = 'agua'; return true; } if (deCasillas(i)) { porque = 'edificio'; return true; } }
    if (girados.some((q) => solape(P, q.P) > 0.22)) { porque = 'edificio'; return true; }
    if (sueloCasa(g.H, { poly: P }).off > CUESTA) { porque = 'cuesta'; return true; } return false;
  };
  const calle = (c) => { // ¿puede ir por ahí esta calle?
    if (esPlaza(c)) return plazaEn(c); const e = eje(c), f = TIPOS[c.t].f; if (c.p.some(sinMundo)) return { mal: 'fuera' }; let agua = 0, antes = null;
    for (let i = 0; i < e.length - 1; i++) { const l = dist(e[i], e[i + 1]), n = Math.max(1, Math.ceil(l / 1.5)), u0 = [(e[i + 1][0] - e[i][0]) / l, (e[i + 1][1] - e[i][1]) / l]; for (let k = 0; k <= n; k++) { const q = mezcla(e[i], e[i + 1], k / n); for (const s of [0, -f + 0.3, f - 0.3]) { const j = en(q[0] - u0[1] * s, q[1] + u0[0] * s); if (j < 0 || !g.mine(j % N, Math.floor(j / N))) return { mal: 'fuera' }; if ((deCasillas(j) && !plaza.has(m[j])) || girados.some((u) => dentroDe(u.P, q[0] - u0[1] * s, q[1] + u0[0] * s))) return { mal: 'edificio' }; if (!s) { if (g.wet[j]) { agua += l / (n + 1); if (agua > 34) return { mal: 'agua' }; } else agua = 0; } } const h = H(q[0], q[1]); if (antes && dist(q, antes.q) > 4) { if (Math.abs(h - antes.h) / dist(q, antes.q) > 0.3) return { mal: 'cuesta' }; antes = { q, h }; } else if (!antes) antes = { q, h }; } } return null;
  };
  const plazaEn = (c) => { // ¿y esta plaza? Lo que se puede poner en ella (bancos, árboles, fuentes) se queda dentro
    const e = eje(c), [x0, z0, x1, z1] = cajaDe(e); if (c.p.some(sinMundo)) return { mal: 'fuera' }; for (const [i, k] of pisadas(e)) { if (k < 0.04) continue; if (!g.mine(i % N, Math.floor(i / N))) return { mal: 'fuera' }; if (g.wet[i]) return { mal: 'rio' }; }
    if (p.edificios().some((q) => !dePlaza(byId[q.o.b]) && mete(e, q.P))) return { mal: 'edificio' };
    for (let x = x0; x < x1; x += 4) for (let z = z0; z < z1; z += 4) if (aContorno(e, x, z) < 0) { const h = H(x, z); if (Math.abs(H(x + 4, z) - h) > 0.8 || Math.abs(H(x, z + 4) - h) > 0.8) return { mal: 'torcida' }; } return null;
  };
  const casas = t.objs.filter((o) => o.L).map((o) => o.L), n = 1 + Math.max(0, ...casas.map((c) => c.id), ...(t.calles || []).map((c) => c.id));
  const p = new Pueblo({ calles: t.calles || [], casas, n }, { viejas, estorba, calle }); p.t = t; p.altura = H; p.pisado = (x, z) => { const j = en(x, z); return j >= 0 && deCasillas(j) && !plaza.has(m[j]) ? true : girados.some((q) => dentroDe(q.P, x, z)); }; Object.defineProperty(p, 'porque', { get: () => porque });
  let E = null; p.edificios = () => E || (E = t.objs.flatMap((o, k) => { if (o.L || k === menos) return []; const [w, d] = objDims(o), x = (o.x - N / 2) * 5, z = (o.y - N / 2) * 5; return [{ o, P: plantaDe(o) || [[x, z + d * 5], [x + w * 5, z + d * 5], [x + w * 5, z], [x, z]] }]; })); // los de siempre, con su planta en metros
  return p;
}
// ¿Se mete una plaza (su contorno e) en una planta más de un metro escaso?
function mete(e, P) {
  const [x0, z0, x1, z1] = cajaDe(P), [a0, b0, a1, b1] = cajaDe(e); if (x1 < a0 || x0 > a1 || z1 < b0 || z0 > b1) return false; const Q = [...P, P[0]], den = (x, z) => aContorno(e, x, z) < -0.9;
  if (den(...centroDe(P))) return true; for (let i = 0; i < P.length; i++) for (let k = 0, n = Math.ceil(dist(Q[i], Q[i + 1]) / 1.5); k < n; k++) if (den(...mezcla(Q[i], Q[i + 1], k / n))) return true; return e.some((q) => aContorno(Q, q[0], q[1]) < -0.9);
}

// ---------------- Los edificios de siempre, fuera de la cuadrícula ----------------
// p: trazado(t, el que se mueve) · q: { X, Z, g } en metros. ¿Cabe ahí?
const TORCIDO = { street: 'Tiene que dar a una calle.', busy: 'No cabe: hay algo debajo.' };
export function cabeSuelto(p, b, q, mini = false, junto = true) { // junto: si tiene que dar a una calle, según la dificultad
  return cabePlanta(p, polyDe({ b: b.id, X: q.X, Z: q.Z, g: q.g, m: mini ? 1 : 0 }), q.g, junto && level(p.t).street && !b.free, 0, dePlaza(b));
}
function cabePlanta(p, P, g, junto, menos = 0, mueble = false) { // menos: el número de la casa que se está moviendo
  const no = (code, why) => ({ ok: false, code, why: why || TORCIDO[code] });
  if (p.mundo.estorba(P)) { const k = p.porque; return no({ fuera: 'out', agua: 'wet', cuesta: 'steep' }[k] || 'busy', k === 'agua' ? 'Ahí hay agua.' : PORQUE[k]); }
  if (p.casas.some((c) => c.id !== menos && solape(P, c.poly) > 0.22)) return no('busy');
  if (mueble && p.calles.some((c) => esPlaza(c) && P.every((q) => aContorno(eje(c), q[0], q[1]) < 0.1))) { const [x, z] = centroDe(P), r = dist(P[0], P[2]) * 0.4; return p.calles.some((c) => !esPlaza(c) && cercaDe(eje(c), x, z).d < TIPOS[c.t].r + r) ? no('busy', 'Pisa una calle.') : { ok: true }; } // dentro de una plaza
  const n = 10; for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) { const [x, z] = mezcla(P[i], P[(i + 1) % 4], k / n); if (p.red.borde(x, z, 'f') < -0.3) return no('busy', 'Pisa una calle.'); }
  const sx = Math.sin(g) * 0.5, sz = Math.cos(g) * 0.5; // medio metro delante de la fachada
  if (junto && ![0.15, 0.5, 0.85].some((k) => { const [x, z] = mezcla(P[0], P[1], k); return p.red.borde(x + sx, z + sz, 'f') < 3; })) return no('street');
  return { ok: true };
}
// Pega un edificio a la calle que tenga cerca, mirando a ella, y al vecino que quede a su lado, para que no haya huecos.
// Devuelve { X, Z, g }, o null si no hay ninguna calle a mano
export const arrima = (p, b, q, mini = false, tope = 7) => arrimaPlanta(p, ...dims(b, 0, mini).map((v) => v * 5), q, tope);
function arrimaPlanta(p, w, d, q, tope = 7, menos = 0) {
  const e = enLazo(p.F, q.X, q.Z, d / 2 + tope); if (!e) return null;
  const n = haciaDentro(dirEn(e.l, e.s)), g = Math.atan2(-n[0], -n[1]), ax = Math.cos(g), az = -Math.sin(g); // n: hacia dentro de la manzana · a: a lo largo de la fachada
  let X = e.q[0] + n[0] * (d / 2), Z = e.q[1] + n[1] * (d / 2);
  // ¿Hay algo a v metros del centro, un metro por detrás de la fachada?
  const lleno = (v) => { const x = e.q[0] + n[0] + ax * v, z = e.q[1] + n[1] + az * v; return p.pisado(x, z) || p.casas.some((c) => c.id !== menos && dentroDe(c.poly, x, z)); };
  // A cada lado, dónde está el canto del vecino, al centímetro; se va al que quede más cerca
  const m = w / 2, canto = (s) => { const pisa = lleno(s * (m - 0.05)); let v = m - 0.05; for (let i = 0; i < (pisa ? 30 : 26); i++) { const n = v + (pisa ? -0.1 : 0.1); if (lleno(s * n) !== pisa) { let a = v, b = n; for (let k = 0; k < 5; k++) { const c = (a + b) / 2; if (lleno(s * c) === pisa) a = c; else b = c; } return s * ((a + b) / 2 - m); } v = n; } return null; };
  let paso = null; for (const s of [-1, 1]) { const k = canto(s); if (k != null && (paso == null || Math.abs(k) < Math.abs(paso))) paso = k; }
  if (paso) { X += ax * paso; Z += az * paso; }
  let hondo = 0; for (let k = -5; k <= 5; k++) { const u = (w / 2) * (k / 5); hondo = Math.max(hondo, -p.red.borde(X + ax * u - n[0] * (d / 2), Z + az * u - n[1] * (d / 2), 'f')); } // si la calle hace curva hacia él, se retira lo justo
  return hondo > 4 ? null : { X: X + n[0] * hondo, Z: Z + n[1] * hondo, g };
}
// El sitio con calle más cercano a un punto donde quepa, o null
export function huecoSuelto(p, b, X, Z, mini = false, lejos = 80) {
  const L = [], d = dims(b, 0, mini)[1] * 2.5; for (const l of p.F) for (let s = 1; s < l.L; s += 3) { const q = puntoEn(l, s), n = haciaDentro(dirEn(l, s)), x = q[0] + n[0] * d, z = q[1] + n[1] * d, r = Math.hypot(x - X, z - Z); if (r < lejos) L.push([r, x, z, Math.atan2(-n[0], -n[1])]); }
  L.sort((u, v) => u[0] - v[0]); for (const [, x, z, g] of L.slice(0, 500)) { const q = arrima(p, b, { X: x, Z: z, g }, mini); if (q && cabeSuelto(p, b, q, mini).ok) return q; } return null;
}

// ---------------- La casa propia, en el pueblo ----------------
// Un edificio más de t.objs, como las casas a medida, pero con la forma de su plano (js/libre/hogar.js): L.hog dice cuál es. q: { X, Z, g }, como arriba
const plantaHogar = (id, q) => { const { w, d } = solarDe(id), c = Math.cos(q.g), s = Math.sin(q.g); return [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]].map(([u, v]) => [Math.round((q.X + u * c + v * s) * 1000) / 1000, Math.round((q.Z - u * s + v * c) * 1000) / 1000]); };
export const cabeHogar = (p, id, q, menos = 0) => ({ poly: plantaHogar(id, q), ...cabePlanta(p, plantaHogar(id, q), q.g, false, menos) });
export const arrimaHogar = (p, id, q, menos = 0) => { const { w, d } = solarDe(id); return arrimaPlanta(p, w, d, q, 5, menos); };
// Sitio para ella lo más cerca posible de un punto: junto a una calle o, si no hay ninguna con sitio, en el campo
export function huecoHogar(p, id, X, Z, menos = 0) {
  const { w, d } = solarDe(id), L = [], vale = (q) => q && cabeHogar(p, id, q, menos).ok; for (const l of p.F) for (let s = 1; s < l.L; s += 3) { const q = puntoEn(l, s), n = haciaDentro(dirEn(l, s)), x = q[0] + n[0] * (d / 2), z = q[1] + n[1] * (d / 2); L.push([Math.hypot(x - X, z - Z), { X: x, Z: z, g: Math.atan2(-n[0], -n[1]) }]); }
  L.sort((u, v) => u[0] - v[0]); for (const [, q] of L.slice(0, 700)) { const r = arrimaPlanta(p, w, d, q, 7, menos); if (vale(r)) return r; }
  for (let r = 0; r < 160; r += 5) for (let i = 0; i < (r ? 12 : 1); i++) { const q = { X: X + Math.cos(i * 0.5236) * r, Z: Z + Math.sin(i * 0.5236) * r, g: 0 }; if (vale(q)) return q; } return null;
}
// Lo que se ve del patio desde fuera: lo que ella haya puesto dentro
const VISTO = { limonero: 'limonero', pozo: 'pozo', fuente: 'fuente', buganvilla: 'trepa', macetas_pared: 'trepa', aspidistra: 'maceta', helecho: 'maceta', kentia: 'maceta', geranio: 'maceta' };
const cosas = (h) => { const p = plano(h); return h.m.filter((o) => { const s = VISTO[o.i] && salaEn(p, o.x, o.z, 0.2); return s && s.cielo; }).slice(0, 16).map((o) => [VISTO[o.i], ...alPatio(h.c, o.x, o.z).map((v) => Math.round(v * 100) / 100)]); };
// La pone en q o la cambia a ese sitio. Si ya estaba, sigue con su fachada
export function ponHogar(t, q, seguido = false) {
  const h = hogar(t), k = miCasa(t), { w, d } = solarDe(h.c), L = { poly: plantaHogar(h.c, q), nf: 1, suelta: 1, hog: h.c, g: q.g, w, dd: d, x: q.X, z: q.Z }; if (!seguido) guarda(t);
  if (k >= 0) { const o = t.objs[k], otra = o.L.hog !== h.c, a = aspecto(h.c); o.L = { ...o.L, ...L, pl: a.pl, bal: otra ? a.bal : o.L.bal, cosas: cosas(h) }; mideCasa(o); saveTown(t); return k; }
  const n = 1 + Math.max(0, ...t.objs.map((o) => (o.L ? o.L.id : 0)), ...(t.calles || []).map((c) => c.id)); t.objs.push(mideCasa({ b: 'vivienda', v: 0, d: dayKey(), c: 0, L: { ...aspecto(h.c), ...L, id: n, cosas: cosas(h) } })); saveTown(t); return t.objs.length - 1;
}
// Pone al día lo que se ve del patio, si ha cambiado algo dentro. No guarda: se llama justo antes
export function miraPatio(t) { const o = t.objs[miCasa(t)], h = t.hogar; if (o && h && o.L.hog === h.c) o.L.cosas = cosas(h); }
// Al mudarse, la casa nueva sale en el pueblo: en el sitio de la de antes, si cabe, o en el más cercano. Devuelve su número o -1 si no hay sitio
export function mudaHogar(t) {
  const h = hogar(t), k = miCasa(t), o = t.objs[k >= 0 ? k : edificio(t, h)], menos = k >= 0 ? o.L.id : 0, p = trazado(t); let q = null, X = 0, Z = 0;
  if (o) { const [cw, cd] = objDims(o), P = plantaDe(o) || [[(o.x - N / 2) * 5, (o.y - N / 2) * 5], [(o.x + cw - N / 2) * 5, (o.y + cd - N / 2) * 5]]; X = P.reduce((a, v) => a + v[0], 0) / P.length; Z = P.reduce((a, v) => a + v[1], 0) / P.length; }
  if (k >= 0) { const { d } = solarDe(h.c), v = (o.L.dd - d) / 2; for (const l of [0, 1, -1, 2, -2, 4, -4]) { const g = o.L.g, r = { X: o.L.x + Math.sin(g) * v + Math.cos(g) * l, Z: o.L.z + Math.cos(g) * v - Math.sin(g) * l, g }; if (cabeHogar(p, h.c, r, menos).ok) { q = r; break; } } } // con la fachada donde estaba
  q = q || huecoHogar(p, h.c, X, Z, menos); if (q) return ponHogar(t, q, true); if (k >= 0) { t.objs.splice(k, 1); saveTown(t); } return -1;
}

// ---------------- Lo que se hace ----------------
// Cada cambio guarda cómo estaba, para poder deshacerlo
const ATRAS = []; const foto = (t) => ({ id: t.id, calles: copia(t.calles || []), casas: copia(t.objs.filter((o) => o.L)), rot: t.rotulos, sue: t.suelos, plata: t.plata });
const guarda = (t) => { ATRAS.push(foto(t)); if (ATRAS.length > 40) ATRAS.shift(); };
export const hayAtras = (t) => ATRAS.some((q) => q.id === t.id);
export function deshaz(t) { let q = null; while (ATRAS.length && !q) { const x = ATRAS.pop(); if (x.id === t.id) q = x; } if (!q) return false; t.calles = q.calles; if (!t.calles.length) delete t.calles; if (q.rot) t.rotulos = q.rot; else delete t.rotulos; if (q.sue) t.suelos = q.sue; else delete t.suelos; t.objs = [...t.objs.filter((o) => !o.L), ...q.casas]; t.plata = q.plata; saveTown(t); return true; }
const pon = (t, calles) => { t.plata -= costeVias(calles) - costeVias(t.calles); if (calles.length) t.calles = copia(calles); else delete t.calles; };
const quitaCasas = (t, ids) => { for (let k = t.objs.length - 1; k >= 0; k--) if (t.objs[k].L && ids.has(t.objs[k].L.id)) { t.plata += paid(t.objs[k]); t.objs.splice(k, 1); } };

// Cómo quedaría una calle trazada con el dedo: { nueva, calles, quita, coste } o { mal, nueva? }
export function pruebaCalle(p, dedo, tipo, rejilla, sentido = 0, suelo = '') { const r = p.prueba(dedo, tipo, rejilla, sentido, suelo); if (r.mal) return r; if (r.quita.some((c) => c.hog)) return { ...r, mal: 'mia' }; r.coste = costeVias(r.calles) - costeVias(p.calles) - r.quita.reduce((a, c) => a + paid(p.t.objs.find((o) => o.L && o.L.id === c.id)), 0); if (r.coste > p.t.plata) return { ...r, mal: 'pobre' }; return r; }
// Lo mismo con una plaza: las casas que pilla dentro se van
export function pruebaPlaza(p, dedo, rejilla) {
  const r = trazoPlaza(dedo, { rejilla, calle: (x, z) => p.red.borde(x, z, 'f'), obras: [...p.casas.map((c) => c.poly), ...p.edificios().filter((q) => !dePlaza(byId[q.o.b])).map((q) => q.P)] }); if (!r.p) return r; const nueva = { id: p.d.n, t: 'plaza', p: r.p }; if (r.mal) return { ...r, nueva };
  const e = eje(nueva); if (p.calles.some((c) => esPlaza(c) && e.every((q) => aContorno(eje(c), q[0], q[1]) < 0.5))) return { mal: 'plaza', nueva }; const no = p.mundo.calle(nueva); if (no) return { ...no, nueva };
  const quita = p.casas.filter((c) => mete(e, c.poly)), calles = [...p.calles, nueva]; if (quita.some((c) => c.hog)) return { nueva, quita, mal: 'mia' }; const coste = costeVias(calles) - costeVias(p.calles) - quita.reduce((a, c) => a + paid(p.t.objs.find((o) => o.L && o.L.id === c.id)), 0);
  return { nueva, calles, quita, coste, ...(coste > p.t.plata ? { mal: 'pobre' } : {}) };
}
export function trazaCalle(t, r) { guarda(t); pon(t, r.calles); quitaCasas(t, new Set(r.quita.map((c) => c.id))); saveTown(t); }
// Quita una calle libre y las casas que se quedan sin salida. Devuelve cuántas
export function quitaCalle(t, id) { const p = trazado(t), antes = new Set(p.casas.map((c) => c.id)), n = p.quitaCalle(id); guarda(t); for (const c of p.casas) antes.delete(c.id); pon(t, p.calles); quitaCasas(t, antes); saveTown(t); return n; }
// Lo que costaría levantar en estos solares, y hasta cuántos llega el dinero
export function cuentaCasas(t, P, viste) { let coste = 0, caben = 0; const tope = plantasDe(t), L = P.map((s, i) => { const v = viste(s, i); return { ...v, pl: Math.min(v.pl || 1, tope), poly: s.poly }; }); for (const c of L) { const k = costeCasa(c, t); if (coste + k > t.plata) break; coste += k; caben++; } return { coste, caben, L }; }
// Levanta casas en los solares dados. viste(solar, i): cómo es cada una (js/libre/pueblo.js, viste)
export function levanta(t, P, viste) {
  const p = trazado(t), tope = plantasDe(t), { caben } = cuentaCasas(t, P, viste); if (!caben) return []; guarda(t); let n = p.d.n; const R = [];
  P.slice(0, caben).forEach((s, i) => { const v = viste(s, i), L = { ...v, pl: Math.min(v.pl || 1, tope), id: n++, poly: s.poly.map((q) => q.map((k) => Math.round(k * 1000) / 1000)), nf: s.nf }; if (s.suelta) Object.assign(L, { suelta: 1, g: s.a, w: s.w, dd: s.d, x: s.x, z: s.z }); if (s.esq) L.esq = +s.esq.toFixed(3); const c = costeCasa(L, t); t.plata -= c; const o = mideCasa({ b: 'vivienda', v: Math.floor(Math.random() * 1000), d: dayKey(), c, L }); t.objs.push(o); R.push(o); }); saveTown(t); return R;
}
// Cambia algo de una casa. Si cambia lo que vale (plantas, solar), se cobra o se devuelve la diferencia. Devuelve false si no llega
export function cambiaCasa(t, k, q, seguido = false) { const o = t.objs[k]; if (!o || !o.L) return false; const L = { ...o.L, ...copia(q) }, a = costeCasa(o.L, t), b = costeCasa(L, t); if (b - a > t.plata) return false; if (!seguido) guarda(t); o.L = L; if (b !== a) { t.plata -= b - a; o.c = Math.max(0, paid(o) + b - a); } mideCasa(o); saveTown(t); return true; }
export function quitaCasa(t, k) { guarda(t); const [o] = t.objs.splice(k, 1); t.plata += paid(o); saveTown(t); return paid(o); }
// Cambia de una calle libre lo que no toca a las casas: el sentido (s), hacia dónde va (p al revés) o lo que lleva una plaza (k, a, f, m, n)
export function cambiaCalle(t, id, q) { const c = (t.calles || []).find((k) => k.id === id); if (!c) return; guarda(t); t.calles = t.calles.map((k) => { if (k !== c) return k; const n = { ...copia(k), ...q }; for (const k of ['s', 'n', 'tr', 'k', 'kr']) if (!n[k]) delete n[k]; return n; }); saveTown(t); }
// Pone nombre a unos tramos de calle (js/pueblo-calles.js), o se lo quita
export function nombraCalle(t, piezas, n) { guarda(t); nombraPiezas(t, piezas, limpiaNombre(n)); saveTown(t); }
// Cambia el suelo de unos tramos (js/libre/firmes.js). No cuesta nada, como el de las plazas
export function sueloCalle(t, piezas, k) { guarda(t); enfirma(t, piezas, k); saveTown(t); }
export { STREETS, byId, solape, toCell };
