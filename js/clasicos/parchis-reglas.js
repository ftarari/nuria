// Parchís, sin pantalla: el tablero, las reglas y cómo elige el móvil. La pantalla está en parchis.js. Cumple lo que se pide al
// principio de nucleo.js: el estado son datos sueltos y todo el azar llega de fuera, así que una partida se repite igual con su
// lista de jugadas.
//
// Cada color hace su recorrido, que se cuenta desde su salida:
//   0 en casa · 1 a 64 por las 68 casillas de la vuelta (1 es su salida) · 65 a 71 su pasillo · 72 la meta
export const COLORES = ['amarillo', 'azul', 'rojo', 'verde'];
export const SALIDA = [5, 22, 39, 56];
export const SEGUROS = new Set([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68]);
export const PASILLO = 65, META = 72;
export const COME = 20, LLEGA = 10;

// Número de la casilla de la vuelta (1 a 68) en la que está el color c cuando va por el punto p de su recorrido; 0 si no está en ella
export const casilla = (c, p) => (p >= 1 && p < PASILLO ? ((SALIDA[c] + p - 2) % 68) + 1 : 0);

// juegan: colores que juegan, en orden de turno · fichas: cuántas tiene cada uno
const nueva = (juegan, fichas) => ({ juegan, fichas, p: COLORES.map((_, c) => (juegan.includes(c) ? Array(fichas).fill(0) : [])), sello: COLORES.map((_, c) => (juegan.includes(c) ? Array(fichas).fill(0) : [])), n: 0,
  va: juegan[0], fase: 'tira', dado: 0, seis: 0, ult: -1, premio: 0, pasos: [] });
export const copia = (e) => ({ ...e, p: e.p.map((x) => x.slice()), sello: e.sello.map((x) => x.slice()) });

// Fichas que hay en una casilla de la vuelta: [color, ficha]
export function ocupan(e, n) {
  const l = [];
  for (const c of e.juegan) e.p[c].forEach((p, k) => { if (casilla(c, p) === n) l.push([c, k]); });
  return l;
}
// Dos fichas del mismo color en una casilla cierran el paso a todos, también a las suyas
const barrera = (e, n) => { const l = ocupan(e, n); return l.length === 2 && l[0][0] === l[1][0]; };

export const enCasa = (e, c) => e.p[c].filter((p) => p === 0).length;
export const haLlegado = (e, c) => e.p[c].filter((p) => p === META).length;
export const gana = (e, c) => haLlegado(e, c) === e.fichas;
// Lo recorrido, de 0 a 1
export const avance = (e, c) => e.p[c].reduce((a, p) => a + p, 0) / (META * e.fichas);

// Lo que vale una tirada: el 6 cuenta 7 si ya no queda ninguna ficha en casa
export const vale = (e, c, dado) => (dado === 6 && !enCasa(e, c) ? 7 : dado);

// Mueve la ficha k del color c lo que diga v. Devuelve null si no puede, o { c, k, de, a, come: [color, ficha] | null, sale, llega }
export function mueve(e, c, k, v, { salida = false } = {}) {
  const de = e.p[c][k];
  if (de === META) return null;
  if (de === 0) {
    if (!salida) return null;
    const l = ocupan(e, SALIDA[c]);
    if (l.length < 2) return { c, k, de, a: 1, come: null, sale: true };
    // Con la salida llena, la ficha que sale se come a la de otro color que llegó la última. Si son dos suyas, no puede salir
    const otras = l.filter(([x]) => x !== c).sort((a, b) => e.sello[b[0]][b[1]] - e.sello[a[0]][a[1]]);
    return otras.length ? { c, k, de, a: 1, come: otras[0], sale: true } : null;
  }
  const a = de + v;
  if (a > META) return null;
  for (let q = de + 1; q <= Math.min(a, PASILLO - 1); q++) if (barrera(e, casilla(c, q))) return null;
  if (a === META) return { c, k, de, a, come: null, llega: true };
  if (a >= PASILLO) return e.p[c].filter((p) => p === a).length < 2 ? { c, k, de, a, come: null } : null;
  const n = casilla(c, a), l = ocupan(e, n);
  if (SEGUROS.has(n)) return l.length < 2 ? { c, k, de, a, come: null } : null;
  const otra = l.find(([x]) => x !== c);
  return { c, k, de, a, come: otra || null };
}

// Jugadas posibles con una tirada. Son obligatorias: con un 5, sacar ficha si se puede; con un 6, abrir la barrera propia
export function jugadas(e, c, dado) {
  if (dado === 5) {
    const k = e.p[c].indexOf(0), m = k >= 0 && mueve(e, c, k, 5, { salida: true });
    if (m) return { l: [m], motivo: 'salida' };
  }
  const v = vale(e, c, dado), l = [];
  e.p[c].forEach((_, k) => { const m = mueve(e, c, k, v); if (m) l.push(m); });
  if (dado === 6) {
    const abre = l.filter((m) => m.de < PASILLO && e.p[c].filter((p) => p === m.de).length === 2);
    if (abre.length) return { l: abre, motivo: abre.length < l.length ? 'barrera' : '' };
  }
  return { l, motivo: '' };
}
// Jugadas con las 20 casillas de comer o las 10 de llegar a la meta
export const premios = (e, c, v) => e.p[c].map((_, k) => mueve(e, c, k, v)).filter(Boolean);

// Hace la jugada en el estado e
export function haz(e, m) {
  if (m.come) { e.p[m.come[0]][m.come[1]] = 0; }
  e.p[m.c][m.k] = m.a;
  e.sello[m.c][m.k] = ++e.n;
  return m.come ? COME : m.llega ? LLEGA : 0;
}
// A casa, por sacar tres veces seguidas un 6. No vale con las que ya están en el pasillo o en la meta
export const vuelveACasa = (e, c, k) => k != null && e.p[c][k] > 0 && e.p[c][k] < PASILLO;

// Quita de una lista de jugadas las que son iguales a la vista: dos fichas del mismo color en la misma casilla
export function distintas(l) { const v = new Set(); return l.filter((m) => { if (v.has(m.de)) return false; v.add(m.de); return true; }); }

// ---------------- Cómo juega el móvil ----------------
// Da un valor a cómo queda el tablero para el color c: lo que ha avanzado, lo que tiene a salvo y lo que le pueden comer
function peligro(e, c, k) {
  const p = e.p[c][k];
  if (p < 1 || p >= PASILLO) return 0;
  const n = casilla(c, p);
  if (SEGUROS.has(n) || barrera(e, n)) return 0;
  let x = 0;
  for (const o of e.juegan) {
    if (o === c) continue;
    for (let j = 0; j < e.p[o].length; j++) {
      const q = e.p[o][j];
      if (q < 1 || q >= PASILLO) continue;
      const d = (n - casilla(o, q) + 68) % 68;
      if (!d || q + d >= PASILLO) continue; // se desvía antes a su pasillo
      if (d > 14 && d !== COME) continue;
      let tapa = false;
      for (let i = 1; i < d && !tapa; i++) tapa = barrera(e, ((casilla(o, q) + i - 1) % 68) + 1);
      if (tapa) continue;
      x += d <= 5 ? .17 : d <= 7 ? .13 : d <= 14 ? .035 : .05;
    }
  }
  return Math.min(.75, x);
}
export function valora(e, c, w) {
  let s = 0;
  e.p[c].forEach((p, k) => {
    if (p === META) { s += META + 14; return; }
    if (!p) return;
    s += p + 6; // fuera de casa ya puede jugar
    if (p >= PASILLO) s += 9;
    else if (SEGUROS.has(casilla(c, p))) s += w.seguro;
    s -= peligro(e, c, k) * (p + 8) * w.miedo;
  });
  for (const o of e.juegan) {
    if (o === c) continue;
    let t = 0;
    e.p[o].forEach((p, k) => { t += p === META ? META + 14 : p ? p + 6 - peligro(e, o, k) * (p + 8) * w.caza : 0; });
    s -= t * w.rivales / (e.juegan.length - 1);
  }
  // Una barrera propia que frena a los de detrás
  if (w.barrera) for (const n of new Set(e.p[c].filter((p) => p && p < PASILLO).map((p) => casilla(c, p)))) if (barrera(e, n)) {
    for (const o of e.juegan) if (o !== c) for (const q of e.p[o]) { const d = q && q < PASILLO ? (n - casilla(o, q) + 68) % 68 : 0; if (d && d <= 12 && q + d < PASILLO) s += w.barrera; }
  }
  return s;
}
// Por nivel: con qué frecuencia mueve sin pensar, y en qué se fija. Los dados son iguales para todos
export const NIVEL = [
  { azar: .75, seguro: 0, miedo: 0, caza: 0, rivales: .2, barrera: 0 },
  { azar: .38, seguro: 1, miedo: .15, caza: 0, rivales: .6, barrera: 0 },
  { azar: .14, seguro: 3, miedo: .5, caza: .1, rivales: 1, barrera: 0 },
  { azar: .04, seguro: 4, miedo: .85, caza: .25, rivales: 1, barrera: .8 },
  { azar: 0, seguro: 4, miedo: 1.05, caza: .4, rivales: 1.1, barrera: 1.6 },
];
export function elige(e, l, lv, azar = Math.random) {
  if (l.length < 2) return l[0] || null;
  const w = NIVEL[lv - 1];
  if (azar() < w.azar) return l[Math.floor(azar() * l.length)];
  let mejor = null, max = -Infinity;
  for (const m of l) {
    const f = copia(e), premio = haz(f, m);
    let v = valora(f, m.c, w);
    // Las 20 de comer o las 10 de llegar también cuentan, si alguna ficha las puede andar
    if (premio) { const q = premios(f, m.c, premio); if (q.length) v = Math.max(...q.map((x) => { const y = copia(f); haz(y, x); return valora(y, m.c, w); })); }
    v += azar() * .01;
    if (v > max) { max = v; mejor = m; }
  }
  return mejor;
}


// ---------------- La partida, jugada a jugada ----------------
// Jugadas: { t: 'tira' } y { t: 'mueve', f: ficha }. Cuando solo se puede hacer una cosa se hace en la misma jugada, y lo que ha
// ido pasando queda en e.pasos, para que la pantalla lo cuente:
//   ['dado', color, tirada] · ['mueve', jugada de mueve()] · ['premio', color, casillas] · ['nada', color, por qué] · ['castigo', color, ficha, desde] · ['otra', color]
const opciones = (e) => (e.fase === 'premio' ? { l: premios(e, e.va, e.premio), motivo: '' } : jugadas(e, e.va, e.dado));
function pasa(e) { e.va = e.juegan[(e.juegan.indexOf(e.va) + 1) % e.juegan.length]; e.fase = 'tira'; e.seis = 0; e.ult = -1; }
function sigue(e) {
  for (;;) {
    const c = e.va, l = distintas(opciones(e).l);
    if (l.length > 1) return;
    if (!l.length) {
      if (e.fase === 'premio') e.pasos.push(['nada', c, 'premio']);
      else if (e.dado !== 6) e.pasos.push(['nada', c, enCasa(e, c) + haLlegado(e, c) === e.fichas ? 'casa' : 'mueve']);
      break;
    }
    if (!pon(e, l[0])) break;
  }
  acabaTirada(e);
}
// Hace una jugada; true si queda un premio por andar
function pon(e, m) {
  e.pasos.push(['mueve', m]);
  const premio = haz(e, m); e.ult = m.k;
  if (gana(e, m.c)) return false;
  if (premio) { e.fase = 'premio'; e.premio = premio; e.pasos.push(['premio', m.c, premio]); }
  return !!premio;
}
function acabaTirada(e) {
  if (gana(e, e.va)) { e.fase = 'fin'; return; }
  if (e.dado === 6) { e.fase = 'tira'; e.pasos.push(['otra', e.va]); } else pasa(e);
}
export const reglas = {
  id: 'parchis', sv: 1, sitios: [2, 4],
  crea: ({ opts }) => ({ ...nueva(opts.juegan, opts.fichas), va: opts.primero }),
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas: (e) => (e.fase === 'fin' ? [] : e.fase === 'tira' ? [{ t: 'tira' }] : distintas(opciones(e).l).map((m) => ({ t: 'mueve', f: m.k }))),
  motivo: (e) => (e.fase === 'mueve' ? opciones(e).motivo : ''),
  destinos: (e) => (e.fase === 'mueve' || e.fase === 'premio' ? distintas(opciones(e).l) : []),
  aplica(e0, j, azar) {
    const e = copia(e0); e.pasos = [];
    if (j.t === 'tira' && e.fase === 'tira') {
      const c = e.va, d = azar(6) + 1;
      e.dado = d; e.pasos.push(['dado', c, d]);
      if (d === 6 && ++e.seis === 3) {
        const k = e.ult, a = k >= 0 && vuelveACasa(e, c, k);
        e.pasos.push(['castigo', c, a ? k : -1, a ? e.p[c][k] : 0]);
        if (a) e.p[c][k] = 0;
        pasa(e);
        return e;
      }
      e.fase = 'mueve';
      sigue(e);
      return e;
    }
    if (j.t === 'mueve' && (e.fase === 'mueve' || e.fase === 'premio')) {
      const l = opciones(e).l, m = l.find((x) => x.k === j.f);
      if (!m) return null;
      if (pon(e, m)) sigue(e); else acabaTirada(e);
      return e;
    }
    return null;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    const l = e.juegan.slice().sort((a, b) => gana(e, b) - gana(e, a) || avance(e, b) - avance(e, a));
    const orden = []; for (const c of l) { const u = orden[orden.length - 1]; if (u && !gana(e, u[0]) && avance(e, u[0]) === avance(e, c)) u.push(c); else orden.push([c]); }
    return { orden, puntos: Object.fromEntries(e.juegan.map((c) => [c, avance(e, c)])), detalle: Object.fromEntries(e.juegan.map((c) => [c, `${haLlegado(e, c)} de ${e.fichas} en la meta`])) };
  },
  piensa(e, lv) {
    if (e.fase === 'tira') return { t: 'tira' };
    return { t: 'mueve', f: elige(e, distintas(opciones(e).l), lv).k };
  },
};
