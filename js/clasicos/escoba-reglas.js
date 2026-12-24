// Las reglas de la escoba, sin pantalla. Una carta es un número de 0 a 39 (baraja.js) y vale su orden más uno: del 1 al 7, sota 8, caballo 9 y
// rey 10. En cada turno se pone una carta: si con las que hay en la mesa suma 15, hay que llevárselas; si no, se queda. Dejar la mesa vacía es escoba.
//  estado  { juegan, parejas, meta, puntos, mano, da, va, mazo, manos, mesa, ganadas, escobas, ultimo, salida, fase, pasos, ultima }
//    ganadas, escobas: por sitio, lo que lleva cada uno en la mano · ultimo: el último que se ha llevado algo · salida: null o { i, l, n }, si
//    las cuatro primeras de la mesa sumaban 15 (una escoba) o 30 (dos) y se las ha llevado quien reparte
export const vale = (c) => c % 10 + 1, VELO = 6, siete = (c) => c % 10 === 6, oro = (c) => c < 10;
const suma = (l) => l.reduce((a, c) => a + vale(c), 0), L4 = (l) => l.map((x) => x.slice());
const copia = (e) => ({ ...e, puntos: e.puntos.slice(), mazo: e.mazo.slice(), manos: L4(e.manos), mesa: e.mesa.slice(), ganadas: L4(e.ganadas), escobas: e.escobas.slice(), pasos: [] });
const sigue = (e, i) => e.juegan[(e.juegan.indexOf(i) + 1) % e.juegan.length], antes = (e, i) => e.juegan[(e.juegan.indexOf(i) + e.juegan.length - 1) % e.juegan.length];
const socio = (e, i, k) => i === k || (e.parejas && i % 2 === k % 2);
export const equipos = (e) => (e.parejas ? [[0, 2], [1, 3]] : e.juegan.map((i) => [i]));

// Todas las maneras de llegar a 15 con la carta c y las de la mesa
export function sumas(mesa, c) {
  const l = mesa.slice().sort((a, b) => a - b), r = [], va = [];
  const busca = (k, falta) => { if (!falta) { r.push(va.slice()); return; } for (let i = k; i < l.length; i++) { const v = vale(l[i]); if (v <= falta) { va.push(l[i]); busca(i + 1, falta - v); va.pop(); } } };
  busca(0, 15 - vale(c)); return r;
}
export const opciones = (e, i) => e.manos[i].flatMap((c) => { const s = sumas(e.mesa, c); return s.length ? s.map((l) => ({ t: 'pon', c, l })) : [{ t: 'pon', c, l: [] }]; });

const tres = (e) => { for (const i of e.juegan) e.manos[i] = e.mazo.splice(0, 3).sort((a, b) => a - b); };
function reparte(e, azar, da) {
  e.mazo = azar.baraja(Array.from({ length: 40 }, (_, c) => c)); e.manos = [[], [], [], []]; e.ganadas = [[], [], [], []]; e.escobas = [0, 0, 0, 0]; e.ultimo = -1; e.salida = null; e.mano++;
  tres(e); e.mesa = e.mazo.splice(0, 4); e.da = da; e.va = sigue(e, da);
  const s = suma(e.mesa); if (s === 15 || s === 30) { e.salida = { i: da, l: e.mesa, n: s / 15 }; e.ganadas[da] = e.mesa; e.escobas[da] = s / 15; e.ultimo = da; e.mesa = []; }
}
// Lo que se apunta cada equipo: un punto por escoba, por tener más cartas, más oros o más sietes, y por el siete de oros
export function cuenta(e) {
  const q = equipos(e).map((sitios) => { const l = sitios.flatMap((i) => e.ganadas[i]); return { sitios, escobas: sitios.reduce((a, i) => a + e.escobas[i], 0), cartas: l.length, oros: l.filter(oro).length, sietes: l.filter(siete).length, velo: l.includes(VELO) ? 1 : 0, da: {} }; });
  for (const k of ['cartas', 'oros', 'sietes']) { const m = Math.max(...q.map((x) => x[k])), l = q.filter((x) => x[k] === m); if (l.length === 1) l[0].da[k] = 1; }
  for (const x of q) x.total = x.escobas + x.velo + (x.da.cartas || 0) + (x.da.oros || 0) + (x.da.sietes || 0);
  return q;
}
function acaba(e, azar) {
  if (e.mesa.length && e.ultimo >= 0) { e.ganadas[e.ultimo].push(...e.mesa); e.pasos.push(['resto', e.ultimo, e.mesa]); e.mesa = []; }
  const q = cuenta(e); for (const x of q) for (const i of x.sitios) e.puntos[i] += x.total;
  e.ultima = q; e.pasos.push(['mano', { equipos: q, puntos: e.puntos.slice() }]);
  const p = q.map((x) => e.puntos[x.sitios[0]]), m = Math.max(...p);
  if (!e.meta || (m >= e.meta && p.filter((x) => x === m).length === 1)) { e.fase = 'fin'; return; }
  reparte(e, azar, sigue(e, e.da)); e.pasos.push(['reparte', e.da]);
}

export const reglas = {
  id: 'escoba', sv: 1,
  crea({ n, opts }, azar) {
    const juegan = opts.juegan || Array.from({ length: n }, (_, i) => i);
    const e = { juegan, parejas: juegan.length === 4 && opts.modo === 'parejas', meta: opts.meta || 0, puntos: [0, 0, 0, 0], mano: 0, da: 0, va: 0, mazo: [], manos: [], mesa: [], ganadas: [], escobas: [], ultimo: -1, salida: null, ultima: null, fase: 'juega', pasos: [] };
    reparte(e, azar, antes(e, juegan.includes(opts.primero) ? opts.primero : juegan[0]));
    return e;
  },
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas: (e) => (e.fase === 'fin' ? [] : opciones(e, e.va)),
  aplica(e0, j, azar) {
    if (!j || j.t !== 'pon' || e0.fase === 'fin' || !Array.isArray(j.l) || !opciones(e0, e0.va).some((x) => x.c === j.c && x.l.join() === j.l.join())) return null;
    const e = copia(e0), i = e.va; pon(e, i, j.c, j.l);
    e.salida = null; e.pasos.push(['pon', i, j.c, j.l, j.l.length > 0 && !e.mesa.length]);
    e.va = sigue(e, i);
    if (e.juegan.every((k) => !e.manos[k].length)) { if (e.mazo.length) { tres(e); e.pasos.push(['tres']); } else acaba(e, azar); }
    return e;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    const v = (i) => e.puntos[i], l = e.juegan.slice().sort((a, b) => v(b) - v(a)), orden = [], t = e.juegan.reduce((a, i) => a + v(i), 0) / (e.parejas ? 2 : 1);
    for (const i of l) { const u = orden[orden.length - 1]; if (u && v(u[0]) === v(i)) u.push(i); else orden.push([i]); }
    return { orden, puntos: Object.fromEntries(l.map((i) => [i, e.meta ? Math.min(1, v(i) / e.meta) : t ? Math.min(1, v(i) / t * 1.4) : 0])), detalle: Object.fromEntries(l.map((i) => [i, `${v(i)} ${v(i) === 1 ? 'punto' : 'puntos'}`])), texto: '' };
  },
  piensa(e, lv) {
    const l = opciones(e, e.va);
    if (l.length === 1 || lv <= 1) return l[Math.floor(Math.random() * l.length)];
    if (lv >= 5) return prueba(e, l, 90);
    if (lv === 2) return mejor(l, (j) => (j.l.length ? 1 + j.l.length + (j.l.length === e.mesa.length ? 6 : 0) : 0));
    return mejor(l, (j) => nota(e, j, lv >= 4));
  },
};
function pon(e, i, c, l) {
  e.manos[i] = e.manos[i].filter((x) => x !== c);
  if (!l.length) { e.mesa.push(c); return; }
  e.mesa = e.mesa.filter((x) => !l.includes(x)); e.ganadas[i].push(c, ...l); e.ultimo = i; if (!e.mesa.length) e.escobas[i]++;
}
const mejor = (l, f) => { let m = l[0], v = -Infinity; for (const x of l) { const y = f(x) + Math.random() * .01; if (y > v) { v = y; m = x; } } return m; };
// Lo que vale una carta ganada (o regalada), en puntos de la mano
const peso = (c) => .055 + (oro(c) ? .16 : 0) + (siete(c) ? .3 : 0) + (c === VELO ? 1 : 0);
// Las que no ve el sitio i: por valor, cuántas quedan fuera de su mano, de la mesa y de lo ya ganado
export function ocultas(e, i) { const vistas = new Set([...e.manos[i], ...e.mesa, ...e.ganadas.flat()]); return Array.from({ length: 40 }, (_, c) => c).filter((c) => !vistas.has(c)); }
// Qué deja una mesa a los que vienen detrás: el riesgo de escoba (0 a 1) y lo que podrían llevarse. fino: contando las cartas que faltan
export function riesgo(e, mesa, i, fino) {
  const T = suma(mesa), f = 15 - T, k = sigue(e, i), n = e.manos[k].length || 3; if (!mesa.length) return 0;
  if (f < 1 || f > 10) return 0; if (!fino) return .28;
  const o = ocultas(e, i), q = o.filter((c) => vale(c) === f).length; if (!q) return 0;
  let p = 1; for (let x = 0; x < n; x++) p *= Math.max(0, (o.length - q - x) / Math.max(1, o.length - x)); return 1 - p;
}
export function nota(e, j, fino) {
  const i = e.va, mesa = j.l.length ? e.mesa.filter((c) => !j.l.includes(c)) : [...e.mesa, j.c]; let s = 0;
  if (j.l.length) { s += [j.c, ...j.l].reduce((a, c) => a + peso(c), 0); if (!mesa.length) s += 1; }
  // Lo que queda en la mesa se lo puede llevar el siguiente
  const rival = !socio(e, i, sigue(e, i)); if (rival) { s -= riesgo(e, mesa, i, fino) * 1.05; for (const c of mesa) s -= peso(c) * .38; }
  return s;
}
// Leyenda: reparte muchas veces lo que no ve, juega la mano hasta el final en cada reparto y elige lo que mejor resultado da de media
function prueba(e, l, N) {
  const yo = e.va, o = ocultas(e, yo), total = l.map(() => 0);
  if (l.length > 6) { const n = l.map((j) => nota(e, j, true)); l = l.map((j, k) => [j, n[k]]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]); }
  for (let k = 0; k < N; k++) {
    const b = o.slice(); for (let x = b.length - 1; x > 0; x--) { const y = Math.floor(Math.random() * (x + 1)); [b[x], b[y]] = [b[y], b[x]]; }
    const manos = e.manos.map((m, i) => (i === yo ? m : b.splice(0, m.length)));
    l.forEach((j, q) => {
      const x = { ...e, manos: L4(manos), mazo: b.slice(), mesa: e.mesa.slice(), ganadas: L4(e.ganadas), escobas: e.escobas.slice() };
      pon(x, yo, j.c, j.l); x.va = sigue(x, yo);
      for (;;) { if (x.juegan.every((i) => !x.manos[i].length)) { if (!x.mazo.length) break; tres(x); } const y = mejor(opciones(x, x.va), (z) => nota(x, z, false)); pon(x, x.va, y.c, y.l); x.va = sigue(x, x.va); }
      if (x.mesa.length && x.ultimo >= 0) x.ganadas[x.ultimo].push(...x.mesa);
      let v = 0; const c = cuenta(x); for (const z of c) v += socio(e, yo, z.sitios[0]) ? z.total : -z.total / (c.length - 1); total[q] += v;
    });
  }
  return mejor(l.map((j, q) => ({ j, v: total[q] / N + nota(e, j, true) * .1 })), (x) => x.v).j;
}

// ---------------- Para la partida guiada ----------------
// { j, por, mesa: lo que sumaría la mesa, riesgo }. por: 'escoba' | 'velo' | 'siete' | 'oros' | 'cartas' | 'segura' | 'pobre' | 'nada'
export function consejo(e, i) {
  const l = opciones(e, i); if (!l.length) return null;
  const j = mejor(l, (x) => nota(e, x, true)), t = [j.c, ...j.l], mesa = j.l.length ? e.mesa.filter((c) => !j.l.includes(c)) : [...e.mesa, j.c], S = suma(mesa), puede = l.some((x) => x.l.length);
  const por = j.l.length ? (!mesa.length ? 'escoba' : t.includes(VELO) ? 'velo' : t.some(siete) ? 'siete' : t.some(oro) ? 'oros' : 'cartas') : S < 5 || S > 14 ? 'segura' : !oro(j.c) && !siete(j.c) ? 'pobre' : 'nada';
  return { j, por, suma: S, oros: t.filter(oro).length, sietes: t.filter(siete).length, cuantas: t.length, puede };
}
