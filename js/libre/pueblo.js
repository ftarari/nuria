// El pueblo sin cuadrícula: sus calles y sus casas, y lo que se puede hacer con ellas. Solo datos; lo dibuja pueblo-suelto.js.
import { crearRed, anade, enLazo, avance, trazo, dist, mezcla } from './trazado.js';
import { crearSolares, azar, dentroDe, centroDe, NORMAL } from './solares.js';
import { MODELOS } from './fachadas.js';

const copia = (v) => JSON.parse(JSON.stringify(v));
export const LADO = 145; // el terreno llega hasta 145 m del centro
export const ANCHOS = [['Estrecha', 5.4], ['Normal', NORMAL], ['Ancha', 10.5]];
// Una casa cualquiera de las de siempre, para que en una calle no haya dos iguales seguidas
export function viste(sem, antes = -1) {
  const r = (k) => azar(sem, k); let m = [0, 0, 1, 2, 3, 0, 4, 5, 2, 1][Math.floor(r(1) * 10)]; if (m === antes) m = (m + 1) % 5; const o = { ...MODELOS[m].o };
  o.cal = r(2) < 0.7 ? 0 : [1, 1, 2, 4, 5, 6][Math.floor(r(3) * 6)]; o.colT = [0, 0, 1, 1, 2][Math.floor(r(4) * 5)]; if (r(5) < 0.4) o.zoc = [0, 1, 2, 3, 5, 6][Math.floor(r(6) * 6)]; if (r(7) < 0.4) o.mad = Math.floor(r(8) * 4); return { ...o, mo: m, sem };
}
export class Pueblo {
  // mundo: lo que hay además de lo libre (pueblo-libre.js): { viejas, estorba(poly), calle(p, t): motivo por el que no puede ir ahí }
  constructor(d, mundo = null) { this.mundo = mundo || {}; this.pon(d || { calles: [], casas: [], n: 1 }); this.atras = []; }
  pon(d) { this.d = copia(d); this.rehace(); }
  get calles() { return this.d.calles; } get casas() { return this.d.casas; }
  casa(id) { return this.d.casas.find((c) => c.id === id) || null; }
  calle(id) { return this.d.calles.find((c) => c.id === id) || null; }
  rehace() { this.red = crearRed(this.d.calles, this.mundo.viejas); this.F = this.d.calles.length || this.mundo.viejas ? this.red.contornos('f') : []; this.solares(); }
  solares() { this.Z = crearSolares(this.red, this.F, this.d.casas, this.mundo.estorba); }
  apunta() { this.atras.push(JSON.stringify(this.d)); if (this.atras.length > 60) this.atras.shift(); }
  deshaz() { const s = this.atras.pop(); if (!s) return false; this.pon(JSON.parse(s)); return true; }

  // ---- Calles ----
  // dedo: por dónde ha pasado el dedo, en metros. Devuelve cómo quedaría: { calles, nueva, quita } o { mal }
  prueba(dedo, t, rejilla, sentido = 0, suelo = '') {
    const p = trazo(dedo, { t, rejilla }); if (!p) return { mal: 'corta' }; if (!this.mundo.calle && p.some((q) => Math.abs(q[0]) > LADO || Math.abs(q[1]) > LADO)) return { mal: 'fuera' };
    const r = anade(this.d.calles, p, t, { rejilla, sentido, suelo, id: this.d.n, viejas: this.mundo.viejas, dura: (q) => this.d.casas.some((c) => !c.suelta && dist(centroDe(c.poly), q) < 22) }); if (r.mal) return r; const no = this.mundo.calle && this.mundo.calle(r.nueva); if (no) return { ...no, nueva: r.nueva }; const red = crearRed(r.calles, this.mundo.viejas); return { ...r, red, quita: this.d.casas.filter((c) => pisa(red, c.poly, this.red)) };
  }
  traza(r) { this.apunta(); this.d.calles = copia(r.calles); this.d.n++; if (r.quita.length) this.d.casas = this.d.casas.filter((c) => !r.quita.some((q) => q.id === c.id)); this.rehace(); return this.d.calles[this.d.calles.length - 1]; }
  quitaCalle(id) { // las casas que daban a ella se quedan sin calle: se van también
    this.apunta(); const era = this.red; this.d.calles = this.d.calles.filter((c) => c.id !== id); this.rehace(); const n = this.d.casas.length; this.d.casas = this.d.casas.filter((c) => c.suelta || (enLazo(this.F, ...mezcla(c.poly[0], c.poly[1], 0.5), 0.9) && !pisa(this.red, c.poly, era))); this.solares(); return n - this.d.casas.length;
  }
  enCalle(x, z) { return this.red.calleEn(x, z); }

  // ---- Casas ----
  // Hilera entre dos puntos, por el lado de la calle en el que se empieza
  hilera(a, b, { rejilla = false, chaflan = 0 } = {}) {
    const e = enLazo(this.F, a[0], a[1], 16); if (!e) return { mal: 'lejos' }; const f = enLazo([e.l], b[0], b[1], 1e9), w = avance(e.l, e.s, f.s), al = w > e.l.L / 2, W = al ? e.l.L - w : w; if (W < 2.5) return { mal: 'corta', P: [] };
    return { P: this.Z.enHilera(e.l, al ? f.s : e.s, al ? e.s : f.s, { rejilla, chaflan, semilla: this.d.n, sentido: al ? -1 : 1 }) };
  }
  una(x, z, o) { return this.Z.una(x, z, o); }
  suelta(x, z, a, w = 9, d = 8.4, menos) { return this.Z.suelta(x, z, a, w, d, menos); }
  // Para una casa suelta: mirando a la calle más cercana, o a la cuadrícula
  rumbo(x, z, rejilla) { const e = enLazo(this.F, x, z, 40); let a = 0; if (e) { const dx = e.q[0] - x, dz = e.q[1] - z; a = Math.atan2(dx, dz); } return rejilla ? Math.round(a / (Math.PI / 2)) * (Math.PI / 2) : a; }
  levanta(P, op = null) { // P: solares. op: cómo es la casa; si no, cada una distinta
    this.apunta(); let antes = -1; const L = P.map((p) => { const v = op ? { ...op, sem: this.d.n * 13 + 5 } : viste(this.d.n * 17 + 3, antes); antes = v.mo; if (p.esq && !op && v.pl === 1) v.pl = 2; return limpia({ ...v, id: this.d.n++, poly: p.poly, nf: p.nf, ...(p.suelta ? { suelta: 1, g: p.a, w: p.w, dd: p.d, x: p.x, z: p.z } : {}), ...(p.esq ? { esq: +p.esq.toFixed(3) } : {}) }); }); this.d.casas.push(...L); this.solares(); return L;
  }
  cambia(id, o, seguido = false) { const c = this.casa(id); if (!c) return null; if (!seguido) this.apunta(); Object.assign(c, copia(o)); if (o.poly) this.solares(); return c; }
  quita(ids) { this.apunta(); this.d.casas = this.d.casas.filter((c) => !ids.includes(c.id)); this.solares(); }
  chaflan(id, si) { const c = this.casa(id), e = c && c.esq && enLazo(this.F, ...c.poly[0], 1.2), f = e && enLazo([e.l], ...c.poly[c.nf], 1.2); if (!f) return null; const Z = this.Z, v = Z.vecinas(e.l, e.s, c), w = Z.vecinas(e.l, f.s, c); return Z.solar(e.l, e.s, f.s, { menos: c, chaflan: si ? 1.7 : 0, va: v.izq && v.izq.d < 0.1 ? v.izq : null, vb: w.der && w.der.d < 0.1 ? w.der : null }); }
  enCasa(x, z) { return this.d.casas.find((c) => dentroDe(c.poly, x, z)) || null; }
}
const limpia = (c) => ({ ...c, poly: c.poly.map((p) => p.map((v) => Math.round(v * 1000) / 1000)) });
// Lo que una casa se mete en la calle, en metros con signo menos. Las de esquina ya entran un poco en la acera redondeada: por eso, para saber si una calle nueva se lleva una casa, se mira si entra más que antes
const hondo = (red, P) => { let m = red.borde(...centroDe(P)); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.ceil(dist(a, b) / 1.2); for (let k = 0; k < n; k++) m = Math.min(m, red.borde(...mezcla(a, b, k / n))); } return m; };
const pisa = (red, P, antes) => { const h = hondo(red, P); return h < -0.12 && h < hondo(antes, P) - 0.15; };
