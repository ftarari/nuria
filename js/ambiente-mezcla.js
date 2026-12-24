// Qué se oye en el pueblo según dónde se mira, lo que hay construido, la hora y el mes. Solo cuentas: el sonido lo hace js/ambiente.js.
// Todo en metros (U por unidad del pueblo), como en js/gente.js.
import { N, CELL, byId, objDims, recinto, IGLESIAS } from './pueblo-datos.js';

const U = 10, lim = (x, a, b) => Math.max(a, Math.min(b, x)), mez = (a, b, t) => a + (b - a) * t;
// Sube de 0 a 1 entre a y b, y baja entre c y d
const tramo = (h, a, b, c, d) => lim(Math.min((h - a) / (b - a), (d - h) / (d - c)), 0, 1);

// Edificios que suenan: qué fondo y con cuánta fuerza
const SUENA = {
  mercado: ['mercado', 1], abastos: ['mercado', 1], churreria: ['gente', 0.7], escuela: ['ninos', 0.8], colegio: ['ninos', 1], infantil: ['ninos', 0.7], parque: ['ninos', 0.8], piscina: ['ninos', 1], futbol: ['ninos', 0.8],
  bar: ['gente', 1], restaurante: ['gente', 0.9], kiosco: ['gente', 0.7], caseta: ['gente', 1], plaza: ['gente', 0.7], cineverano: ['gente', 0.6], cine: ['gente', 0.6], teatro: ['gente', 0.5], pena: ['gente', 1], casino: ['gente', 0.8], pianobar: ['gente', 0.6], confiteria: ['gente', 0.5], musica: ['gente', 0.4],
  gallinero: ['gallinas', 1], cortijo: ['gallinas', 0.6], ovejas: ['rebano', 1], dehesa: ['rebano', 0.5],
};
const CAMPANA = [...IGLESIAS, 'convento', 'ermita', 'torre']; // de más a menos: toca la primera que haya

// Lo que hay en el pueblo t: { agua: [[x, z]], focos: { fondo: [[x, z, fuerza]] }, campana: [x, z] | null, hay: Set de edificios }
export function mapa(t) {
  const cen = (i) => (i - N / 2) * CELL * U, focos = {}, hay = new Set(); let campana = null, rango = 9;
  for (const o of t.objs) {
    const b = byId[o.b]; if (!b) continue; hay.add(o.b); if (IGLESIAS.includes(o.b)) hay.add('iglesia'); if (o.b === 'cine') hay.add('cineverano'); // las charlas valen para los dos cines
    const s = SUENA[o.b], k = CAMPANA.indexOf(o.b); if (!s && k < 0) continue;
    const [w, d] = objDims(o), x = cen(o.x + w / 2), z = cen(o.y + d / 2);
    if (s) (focos[s[0]] = focos[s[0]] || []).push([x, z, s[1]]); if (k >= 0 && k < rango) { rango = k; campana = [x, z]; }
  }
  if (t.ermita) { hay.add('ermita'); if (!campana) { const q = recinto(t.ermita); campana = [cen(q.x + q.w / 2), cen(q.y + q.d / 2)]; } } // la del campo también toca, si no hay otra
  return { agua: (t.agua || []).map((i) => [cen((i % N) + 0.5), cen(Math.floor(i / N) + 0.5)]), focos, campana, hay };
}

// Dónde queda un punto para quien escucha: distancia, de qué lado (-1 izquierda, 1 derecha) y si está detrás
export function donde(o, x, z) {
  const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), c = Math.cos(o.giro), s = Math.sin(o.giro), lado = dx * c - dz * s, frente = -(dx * s + dz * c);
  return { d, pan: d < 0.01 ? 0 : lim((lado / d) * Math.min(1, d / (o.pie ? 1.5 : o.r)), -1, 1), tras: d > 0.5 && frente < 0 ? -frente / d : 0 };
}

// Quien escucha: a pie, los ojos; desde arriba, el punto que se mira, con el radio r de lo que se ve
export function oyente(v) {
  if (v.pie) return { pie: true, x: v.pie.x * U, z: v.pie.z * U, giro: v.pie.giro, r: 12, alto: 0 };
  const c = v.cur; return { pie: false, x: c.x * U, z: c.z * U, giro: c.az, r: Math.max(6, c.dist * U * 0.42), alto: lim(Math.log(c.dist / 2.5) / Math.log(60 / 2.5), 0, 1) };
}

// v: lo que cuenta la vista (oye(), en js/pueblo3d.js) · m: mapa() · h: hora con decimales · mes: 1 a 12
// Devuelve { fondos: { nombre: [volumen, lado] }, ritmo: { grupo: veces por minuto }, o, dia, noche }
export function mezcla(v, m, h, mes) {
  const o = oyente(v), noche = lim(v.noche, 0, 1), dia = 1 - noche, cerca = 1 - o.alto, F = {}, pon = (k, g, pan = 0) => { if (g > 0.004) F[k] = [Math.min(1, g), pan]; };
  const alba = Math.max(tramo(h, 5.5, 7, 9.5, 11.5), 0.45 * tramo(h, 18.5, 19.5, 20.5, 21.5)) * mez(1, 0.25, noche);
  // Suma de varios focos iguales: cuánto se oyen entre todos y de qué lado
  const suma = (L, alcance, mas = 1) => { let g = 0, p = 0; for (const [x, z, f = 1] of L) { const q = donde(o, x, z), w = (o.pie ? 1 / (1 + (q.d / alcance) ** 2) : 1 / (1 + (q.d / o.r) ** 2) ** 1.5) * f; g += w; p += w * q.pan; } return [Math.min(1, g * mas), g ? p / g : 0]; };

  // Agua
  if (m.agua.length) {
    if (o.pie) { let d = 1e9, w = null; for (const [x, z] of m.agua) { const e = Math.hypot(x - o.x, z - o.z); if (e < d) { d = e; w = [x, z]; } } const q = donde(o, ...w); pon('arroyo', 0.75 / (1 + (d / 7) ** 1.7), q.pan * 0.7); pon('rio', 0.4 / (1 + (d / 26) ** 2), q.pan * 0.3); }
    else { let s = 0, p = 0; for (const [x, z] of m.agua) { const q = donde(o, x, z), w = 1 / (1 + (q.d / o.r) ** 2) ** 2; s += w; p += w * q.pan; } const parte = (s * (CELL * U) ** 2) / (Math.PI * o.r * o.r); pon('rio', Math.min(1, parte * 3) ** 0.4 * mez(0.66, 0.74, o.alto), s ? (p / s) * 0.6 : 0); }
  }
  if (v.fuentes.length) { const [g, p] = suma(v.fuentes.map((q) => [q.p.x * U, q.p.z * U]), 3.6); pon('fuente', g * (o.pie ? 0.8 : mez(0.7, 0.04, Math.sqrt(o.alto))), p * 0.8); }

  // Pájaros, insectos y viento
  const aire = o.pie ? 0.62 : mez(0.62, 0.8, o.alto);
  pon('amanecer', alba * aire); pon('dia', dia * tramo(h, 8.5, 11, 19.5, 21.5) * aire * 0.85);
  const frio = mes <= 3 || mes >= 11 ? 0.45 : 1; // en invierno, los grillos se oyen poco
  pon('grillos', Math.max(noche * 0.55, 0.25 * tramo(h, 19.5, 20.5, 21, 22) * dia) * frio); pon('grillo', noche * 0.4 * mez(1, 0.4, o.alto) * frio);
  if (mes >= 6 && mes <= 9) pon('chicharras', dia * tramo(h, 10.5, 12.5, 18.5, 20.5) * 0.4);
  if (mes >= 2 && mes <= 9 && F.rio) pon('ranas', noche * F.rio[0] * 0.45, F.rio[1]);
  pon('viento', o.pie ? 0.16 : mez(0.12, 0.42, o.alto));

  // La vida del pueblo
  const abre = { mercado: tramo(h, 8, 9, 14, 15), ninos: tramo(h, 8.5, 9.5, 20, 21.5) * dia, gente: Math.max(tramo(h, 8.5, 11, 23, 25), tramo(h + 24, 8.5, 11, 23, 25)) * mez(1, 0.75, noche), gallinas: dia, rebano: dia };
  const baja = { mercado: 0.6, ninos: 0.42, gente: 0.62, gallinas: 0.55, rebano: 0.6 }, lejos = { mercado: 11, ninos: 14, gente: 9, gallinas: 9, rebano: 14 };
  for (const k in baja) if (m.focos[k]) { const [g, p] = suma(m.focos[k], lejos[k]); pon(k, g * baja[k] * abre[k] * (o.pie ? 1 : mez(0.85, 0.12, Math.sqrt(o.alto))), p * 0.7); }
  // Rumor de la gente que anda cerca
  let n = 0; for (const p of v.gente) { const d = Math.hypot(p.x - o.x, p.z - o.z); n += o.pie ? (d < 40 && d > 0.3 ? 1 / (1 + (d / 8) ** 2) : 0) : 1 / (1 + (d / o.r) ** 2) ** 2; }
  const rumor = o.pie ? 0.34 * Math.min(1, n / 5) : Math.min(1, n / 9) * mez(0.34, 0.03, Math.sqrt(o.alto)); if (rumor > (F.gente ? F.gente[0] : 0)) pon('gente', Math.max(rumor, F.gente ? F.gente[0] : 0), F.gente ? F.gente[1] * 0.5 : 0);
  // El coche más cercano
  let c = null, cd = 1e9; for (const a of v.sueltos) if (a.cl === 'coche') { const d = Math.hypot(a.x * U - o.x, a.z * U - o.z); if (d < cd) { cd = d; c = a; } }
  if (c && cd < (o.pie ? 45 : o.r * 1.5)) { const q = donde(o, c.x * U, c.z * U); pon('coche', (o.pie ? 0.75 / (1 + (cd / 6) ** 2) : 0.3 * cerca ** 3 / (1 + (cd / o.r) ** 2)) * (c.quieto ? 0.45 : 1), q.pan * 0.9); }

  // Sonidos sueltos, al azar: cuántos por minuto
  const casas = m.hay.size ? 1 : 0.3, calor = mes >= 3 && mes <= 9;
  const ritmo = {
    mirlo: dia * (1.5 + 4 * alba), verdecillo: dia * 2.2, gorriones: dia * 2.4 * casas, tortola: dia * 1.3, golondrina: calor ? dia * 2 : 0, vencejo: mes >= 4 && mes <= 8 ? dia * 2.2 : 0,
    ruisenor: noche * (mes >= 3 && mes <= 7 ? 2 : 0.5), carabo: noche * 0.9, perro: (0.35 + noche * 0.25) * casas, ciguena: v.nidos.length ? dia * 1.4 : 0,
    gallo: m.focos.gallinas ? 0.7 * dia + 2.5 * alba : alba * casas * 0.8, oveja: m.focos.rebano ? 2.6 * dia : 0,
  };
  return { fondos: F, ritmo, o, dia, noche, alba };
}
