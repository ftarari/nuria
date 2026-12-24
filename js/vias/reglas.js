// Reglas del juego de los trenes, sin nada de pantalla: una cuenta exacta que da lo mismo en cualquier aparato. El azar entra
// siempre por el argumento «azar» (js/juntos/azar.js) y el estado y las jugadas son datos sueltos que aguantan pasar por JSON.
//
// Jugadas:
//   { t: 'elige', q: [i…] }     con qué encargos se queda, de los que tiene por mirar (e.mira)
//   { t: 'toma', i }            coge la carta i de las que están a la vista, o del mazo (i = -1). Se cogen dos por turno
//   { t: 'tiende', v, c, f }    tiende la vía v con cartas de la mercancía c, de las que f son faroles
//   { t: 'pide' }               pide encargos nuevos; después, en el mismo turno, elige
//   { t: 'pasa' }               solo si no se puede hacer nada más
import { MERC, FAROL, LIBRE, CARTAS, PUNTOS, DURA, RED_MAYOR, est, vias, sale, encargos, N_LARGOS, concesiones } from './datos.js';

export const VISTA = 4;           // cartas a la vista
const DE_SALIDA = 4, MINIMO = 2;  // encargos que se reciben al empezar y con cuántos hay que quedarse
const AL_PEDIR = 3;               // encargos que salen al pedir; hay que quedarse con uno
const QUEDAN = 2;                 // con estos tramos o menos se acaba: un turno más para cada uno

const copia = (x) => JSON.parse(JSON.stringify(x));
export const suma = (l) => l.reduce((a, x) => a + x, 0);

// ---------------- Preguntas sobre el estado ----------------
export const minimo = (e, p) => (e.enc[p].length ? 1 : Math.min(MINIMO, e.mira[p].length));
export const esMia = (e, p, v) => e.via[v].includes(p);
// Cartas que le cuesta la vía v al jugador p, o 0 si no la puede tender. Si otro ya la tiene, se tiende al lado con una carta más
export function precio(e, p, v) { const q = e.via[v]; return q.includes(p) || q.length > 1 || e.tramos[p] < vias[v].n ? 0 : vias[v].n + q.length; }
// Maneras de pagar la vía v: [mercancía, faroles], con los menos faroles posibles en cada mercancía
export function pagos(e, p, v) {
  const n = precio(e, p, v), m = e.mano[p], out = [];
  if (!n) return out;
  for (let c = 0; c < 7; c++) {
    if (vias[v].c !== LIBRE && vias[v].c !== c) continue;
    const f = Math.max(0, n - m[c]);
    if (f <= m[FAROL] && f < n) out.push([c, f]);
  }
  if (m[FAROL] >= n) out.push([vias[v].c === LIBRE ? 0 : vias[v].c, n]);
  return out;
}
// Estaciones unidas entre sí por las vías de p: el número de red de cada una
export function redes(e, p) {
  const r = est.map(() => -1); let k = 0;
  for (let i = 0; i < est.length; i++) {
    if (r[i] >= 0) continue;
    const pila = [i]; r[i] = k;
    while (pila.length) for (const [v, w] of sale[pila.pop()]) if (r[w] < 0 && esMia(e, p, v)) { r[w] = k; pila.push(w); }
    k++;
  }
  return r;
}
export const cumplido = (r, i) => r[encargos[i].a] === r[encargos[i].b];
export function mayor(e, p) { const n = {}; for (const k of redes(e, p)) n[k] = (n[k] || 0) + 1; const m = Math.max(...Object.values(n)); return m > 1 ? m : 0; }
export const llega = (e, p, s) => sale[s].some(([v]) => esMia(e, p, v));
export const hayCartas = (e) => e.mazo.length + e.monton.length > 0;
export const hayEncargos = (e) => e.bolsa.length > 0;

// ---------------- Cómo cambia ----------------
function robar(e, azar) {
  if (!e.mazo.length) { e.mazo = azar.baraja(e.monton); e.monton = []; }
  return e.mazo.length ? e.mazo.pop() : -1;
}
// Rellena las cartas a la vista. Si casi todas son faroles, se cambian, pero solo una vez, por si no hay otra cosa
function muestra(e, azar) {
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < VISTA; i++) if (e.vista[i] < 0) e.vista[i] = robar(e, azar);
    if (e.vista.filter((c) => c === FAROL).length < 3) return;
    e.monton.push(...e.vista.filter((c) => c >= 0)); e.vista = Array(VISTA).fill(-1);
  }
  for (let i = 0; i < VISTA; i++) if (e.vista[i] < 0) e.vista[i] = robar(e, azar);
}
function concede(e, p) {
  for (const c of e.conc) if (c.de < 0 && concesiones[c.i].est.every((s) => llega(e, p, s))) { c.de = p; e.pts[p] += concesiones[c.i].pts; e.ult[p].conc = [...(e.ult[p].conc || []), c.i]; }
}
function acabaTurno(e) {
  const p = e.turno;
  e.paso = 0;
  if (e.quedan > 0) e.quedan--;
  else if (e.quedan < 0 && e.tramos[p] <= QUEDAN) { e.quedan = e.n; e.avisa = p; }
  if (e.quedan === 0) { cierra(e); return; }
  e.turno = (p + 1) % e.n; e.jugados++;
}
function cierra(e) {
  const red = Array.from({ length: e.n }, (_, p) => mayor(e, p)), top = Math.max(...red);
  e.final = red.map((r, p) => {
    const q = redes(e, p), si = e.enc[p].filter((i) => cumplido(q, i)), no = e.enc[p].filter((i) => !cumplido(q, i));
    const d = { vias: e.pvias[p], conc: suma(e.conc.filter((c) => c.de === p).map((c) => concesiones[c.i].pts)), si: suma(si.map((i) => encargos[i].pts)), no: suma(no.map((i) => multa(i))), nsi: si.length, nno: no.length, red: top && r === top ? RED_MAYOR : 0, est: r };
    e.pts[p] = d.vias + d.conc + d.si - d.no + d.red;
    return d;
  });
  e.turno = -1;
}
export const multa = (i) => Math.floor(encargos[i].pts / 2); // un encargo sin cumplir resta la mitad

export const reglas = {
  id: 'vias', sv: 1,
  // opts.d: 'corta', 'normal' o 'larga' · opts.juegan: los sitios ocupados · opts.primero: el que empieza.
  // Por dentro los jugadores van seguidos, de 0 a e.n - 1; e.j dice en qué sitio está cada uno
  crea({ n: hay, opts = {} }, azar) {
    const j = opts.juegan || Array.from({ length: hay }, (_, i) => i), n = j.length;
    const l = azar.baraja(encargos.map((x, i) => i).filter((i) => i < N_LARGOS)), m = azar.baraja(encargos.map((x, i) => i).filter((i) => i >= N_LARGOS));
    const uno = () => Array.from({ length: n }, () => 0), d = DURA[opts.d] ? opts.d : 'normal';
    const e = {
      n, j, d, turno: Math.max(0, j.indexOf(opts.primero)), paso: 0, jugados: 0, quedan: -1, avisa: -1,
      mazo: azar.baraja(CARTAS.flatMap((k, c) => Array(k).fill(c))), monton: [], vista: Array(VISTA).fill(-1),
      mano: Array.from({ length: n }, () => MERC.map(() => 0)), enc: Array.from({ length: n }, () => []),
      mira: Array.from({ length: n }, () => [...(d === 'corta' ? m.splice(0, 1) : l.splice(0, 1)), ...m.splice(0, DE_SALIDA - 1)]), bolsa: [],
      tramos: uno().map(() => DURA[d]), pts: uno(), pvias: uno(), via: vias.map(() => []), conc: [], ult: Array.from({ length: n }, () => ({})), final: null,
    };
    e.bolsa = azar.baraja([...m, ...(d === 'corta' ? [] : l)]);
    for (let k = 0; k < 4; k++) for (let p = 0; p < n; p++) e.mano[p][e.mazo.pop()]++;
    muestra(e, azar);
    // Tres concesiones que no compartan estaciones
    const usa = new Set();
    for (const i of azar.baraja(concesiones.map((x, k) => k))) if (e.conc.length < 3 && !concesiones[i].est.some((s) => usa.has(s))) { concesiones[i].est.forEach((s) => usa.add(s)); e.conc.push({ i, de: -1 }); }
    return e;
  },
  turno: (e) => (e.turno < 0 ? -1 : e.j[e.turno]),
  jugadas(e) {
    const p = e.turno, out = [];
    if (p < 0) return out;
    if (e.mira[p].length) {
      const m = e.mira[p], k = minimo(e, p);
      for (let b = 1; b < 1 << m.length; b++) { const q = m.map((x, i) => i).filter((i) => b & (1 << i)); if (q.length >= k) out.push({ t: 'elige', q }); }
      return out;
    }
    e.vista.forEach((c, i) => { if (c >= 0 && !(e.paso && c === FAROL)) out.push({ t: 'toma', i }); });
    if (hayCartas(e)) out.push({ t: 'toma', i: -1 });
    if (e.paso) return out.length ? out : [{ t: 'pasa' }];
    vias.forEach((x, v) => { for (const [c, f] of pagos(e, p, v)) out.push({ t: 'tiende', v, c, f }); });
    if (hayEncargos(e)) out.push({ t: 'pide' });
    return out.length ? out : [{ t: 'pasa' }];
  },
  aplica(e0, j, azar) {
    const p = e0.turno;
    if (p < 0 || !j) return null;
    const e = copia(e0), mira = e.mira[p];
    if ((j.t === 'elige') !== mira.length > 0) return null;
    if (!e.paso && !(j.t === 'elige')) e.ult[p] = {};
    const u = e.ult[p];
    if (j.t === 'elige') {
      const q = Array.isArray(j.q) ? [...new Set(j.q)].filter((i) => Number.isInteger(i) && i >= 0 && i < mira.length) : [];
      if (q.length < minimo(e, p)) return null;
      const nuevos = !!e.enc[p].length;
      e.enc[p].push(...q.map((i) => mira[i]));
      e.bolsa.unshift(...mira.filter((x, i) => !q.includes(i))); e.mira[p] = [];
      if (nuevos) { u.enc = q.length; acabaTurno(e); } // los del principio no gastan el turno
      return e;
    }
    if (j.t === 'toma') {
      let c;
      if (j.i === -1) { c = robar(e, azar); if (c < 0) return null; u.mazo = (u.mazo || 0) + 1; }
      else {
        c = e.vista[j.i];
        if (c == null || c < 0 || (e.paso && c === FAROL)) return null;
        e.vista[j.i] = -1; u.toma = [...(u.toma || []), c];
      }
      e.mano[p][c]++;
      muestra(e, azar);
      if (e.paso || (c === FAROL && j.i >= 0)) acabaTurno(e);
      else { e.paso = 1; if (!hayCartas(e) && !e.vista.some((x) => x >= 0 && x !== FAROL)) acabaTurno(e); }
      return e;
    }
    if (e.paso) { if (j.t !== 'pasa' || reglas.jugadas(e0)[0].t !== 'pasa') return null; acabaTurno(e); return e; }
    if (j.t === 'tiende') {
      const v = vias[j.v], n = v ? precio(e, p, j.v) : 0, { c, f } = j;
      if (!n || !(Number.isInteger(c) && c >= 0 && c < 7) || (v.c !== LIBRE && v.c !== c) || !(Number.isInteger(f) && f >= 0 && f <= n)) return null;
      if (e.mano[p][FAROL] < f || e.mano[p][c] < n - f) return null;
      e.mano[p][c] -= n - f; e.mano[p][FAROL] -= f;
      for (let i = 0; i < n; i++) e.monton.push(i < f ? FAROL : c);
      const da = e.via[j.v].length ? 0 : PUNTOS[v.n];
      e.via[j.v].push(p); e.tramos[p] -= v.n; e.pts[p] += da; e.pvias[p] += da; u.via = j.v; u.da = da;
      concede(e, p); muestra(e, azar); acabaTurno(e);
      return e;
    }
    if (j.t === 'pide') {
      if (!e.bolsa.length) return null;
      e.mira[p] = e.bolsa.splice(-AL_PEDIR); u.pide = 1;
      return e;
    }
    if (j.t === 'pasa') { if (reglas.jugadas(e0)[0].t !== 'pasa') return null; u.pasa = 1; acabaTurno(e); return e; }
    return null;
  },
  // A igualdad de puntos, más encargos cumplidos; si también empatan, comparten puesto
  fin(e) {
    if (!e.final) return null;
    const k = e.pts.map((x, p) => x * 100 + e.final[p].nsi), top = Math.max(1, ...e.pts), orden = [...new Set(k)].sort((a, b) => b - a).map((x) => e.j.filter((s, p) => k[p] === x));
    const de = (f) => Object.fromEntries(e.j.map((s, p) => [s, f(p)]));
    return { orden, puntos: de((p) => Math.max(0, e.pts[p]) / top), detalle: de((p) => `${e.pts[p]} ${e.pts[p] === 1 ? 'punto' : 'puntos'}`) };
  },
};
