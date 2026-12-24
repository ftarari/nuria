// Las reglas del cinquillo, sin pantalla. Una carta es un número de 0 a 39 (baraja.js): palo × 10 + orden, con los órdenes 0 a 6 para
// el 1 al 7 y 7, 8 y 9 para sota, caballo y rey. Abre el cinco de oros; después se pone otro cinco o la que sigue, hacia arriba o hacia
// abajo, a una escalera de su palo. Quien no puede, pasa. Con dos jugadores no se reparte todo: queda un montón y, en vez de pasar, se roba.
//  estado  { juegan, meta, puntos, mano, sale, va, abre, manos, pozo, mesa, sin, fase, pasos, ultima }
//    mesa: por palo, null o [la más baja, la más alta] · meta: a cuántas manos se juega · abre: la carta que tiene que abrir, o -1 · sin: por sitio, las que se sabe que no tiene
export const CINCO = 4, EXTRA = 5;
const palo = (c) => (c / 10) | 0, orden = (c) => c % 10, copia = (e) => ({ ...e, puntos: e.puntos.slice(), manos: e.manos.map((m) => m.slice()), pozo: e.pozo.slice(), mesa: e.mesa.map((m) => m && m.slice()), sin: e.sin.map((x) => x.slice()), pasos: [] });
const sigue = (e, i) => e.juegan[(e.juegan.indexOf(i) + 1) % e.juegan.length];
export const vale = (e, c) => { if (e.abre >= 0) return c === e.abre; const m = e.mesa[palo(c)], o = orden(c); return m ? o === m[0] - 1 || o === m[1] + 1 : o === CINCO; };
export const puede = (e, i) => e.manos[i].filter((c) => vale(e, c));
// Todas las que podría poner ahora quien las tuviera
export const libres = (e) => { const l = []; for (let p = 0; p < 4; p++) { const m = e.mesa[p]; if (!m) l.push(p * 10 + CINCO); else { if (m[0] > 0) l.push(p * 10 + m[0] - 1); if (m[1] < 9) l.push(p * 10 + m[1] + 1); } } return l; };

function reparte(e, azar, extra) {
  const n = e.juegan.length;
  for (;;) {
    const l = azar.baraja(Array.from({ length: 40 }, (_, c) => c)); e.manos = [[], [], [], []];
    if (n === 2) { for (const i of e.juegan) e.manos[i] = l.splice(0, 12); e.pozo = l; } else {
      // Con tres sobra una carta: le toca cada vez a uno
      const cual = extra == null ? e.juegan[azar(n)] : extra; e.pozo = [];
      for (const i of e.juegan) e.manos[i] = l.splice(0, Math.floor(40 / n)); if (l.length) e.manos[cual].push(l.pop()); e.extra = cual;
    }
    for (const i of e.juegan) e.manos[i].sort((a, b) => a - b);
    // Abre el cinco de oros; si está en el montón, el de copas, el de espadas o el de bastos
    for (let p = 0; p < 4; p++) { const c = p * 10 + CINCO, i = e.juegan.find((x) => e.manos[x].includes(c)); if (i != null) { e.abre = c; e.va = e.sale = i; e.mesa = [null, null, null, null]; e.sin = [[], [], [], []]; e.mano++; return; } }
  }
}
function pon(e, i, c) { const p = palo(c), o = orden(c), m = e.mesa[p]; e.manos[i] = e.manos[i].filter((x) => x !== c); if (!m) e.mesa[p] = [o, o]; else if (o < m[0]) m[0] = o; else m[1] = o; e.abre = -1; }
// Al siguiente que pueda poner. Los que no pueden, roban o pasan por el camino
function pasaTurno(e) {
  for (;;) {
    const i = e.va = sigue(e, e.va); if (puede(e, i).length) return;
    e.sin[i] = libres(e);
    if (e.pozo.length) { const c = e.pozo.pop(), si = vale(e, c); e.manos[i].push(c); e.manos[i].sort((a, b) => a - b); e.pasos.push(['roba', i, c, si]); if (si) return; } else e.pasos.push(['pasa', i]);
  }
}
function acaba(e, azar) {
  const g = e.va, restos = e.manos.map((m) => m.length), total = EXTRA + restos.reduce((a, b) => a + b, 0);
  e.puntos[g] += total; e.ultima = { gana: g, restos };
  e.pasos.push(['mano', { gana: g, total, restos, manos: e.manos.map((m) => m.slice()), puntos: e.puntos.slice() }]);
  if (e.mano >= e.meta) { e.fase = 'fin'; return; }
  reparte(e, azar, e.extra == null ? null : sigue(e, e.extra)); e.pasos.push(['reparte', e.sale]);
}

export const reglas = {
  id: 'cinquillo', sv: 1,
  crea({ n, opts }, azar) {
    const e = { juegan: opts.juegan || Array.from({ length: n }, (_, i) => i), meta: opts.meta || 1, puntos: [0, 0, 0, 0], mano: 0, sale: 0, va: 0, abre: -1, manos: [], pozo: [], mesa: [], sin: [], extra: null, ultima: null, fase: 'juega', pasos: [] };
    reparte(e, azar, null);
    return e;
  },
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas: (e) => (e.fase === 'fin' ? [] : puede(e, e.va).map((c) => ({ t: 'pon', c }))),
  aplica(e0, j, azar) {
    if (!j || j.t !== 'pon' || e0.fase === 'fin' || !e0.manos[e0.va].includes(j.c) || !vale(e0, j.c)) return null;
    const e = copia(e0);
    pon(e, e.va, j.c); e.pasos.push(['pon', e.va, j.c]);
    if (!e.manos[e.va].length) acaba(e, azar); else pasaTurno(e);
    return e;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    // A una mano, los demás quedan según las cartas que les sobraron
    const v = (i) => (e.meta > 1 ? e.puntos[i] : -e.ultima.restos[i]), l = e.juegan.slice().sort((a, b) => v(b) - v(a)), orden = [];
    for (const i of l) { const u = orden[orden.length - 1]; if (u && v(u[0]) === v(i)) u.push(i); else orden.push([i]); }
    const t = (n) => (n === 0 ? 'Sin cartas' : n === 1 ? 'Le queda 1 carta' : `Le quedan ${n} cartas`);
    return { orden, puntos: Object.fromEntries(l.map((i) => [i, e.meta > 1 ? (v(i) ? e.puntos[i] / v(l[0]) : 0) : i === e.ultima.gana ? 1 : .5 * (1 - e.ultima.restos[i] / 14)])), detalle: Object.fromEntries(l.map((i) => [i, e.meta > 1 ? `${e.puntos[i]} ${e.puntos[i] === 1 ? 'punto' : 'puntos'}` : t(e.ultima.restos[i])])), texto: '' };
  },
  piensa(e, lv) {
    const l = puede(e, e.va).map((c) => ({ t: 'pon', c }));
    if (l.length === 1 || lv <= 1) return l[Math.floor(Math.random() * l.length)];
    if (lv >= 4) return prueba(e, l, lv === 4 ? 16 : 200);
    return mejor(l, (j) => (lv === 2 ? mira(e, e.va, j.c).propias : nota(e, e.va, j.c)));
  },
};
const mejor = (l, f) => { let m = l[0], v = -Infinity; for (const x of l) { const y = f(x) + Math.random() * .01; if (y > v) { v = y; m = x; } } return m; };

// Lo que pasa al poner la carta c, mirado desde la mano de i: a quién le abre camino.
//   propias: cuánto adelantan las suyas de detrás · regala: las que no tiene y podrían poner otros enseguida · detras: las suyas que esperaban por c
export function mira(e, i, c) {
  const p = palo(c), o = orden(c), m = e.mesa[p], tengo = new Set(e.manos[i]), dirs = o === CINCO && !m ? [-1, 1] : o < CINCO ? [-1] : [1];
  let propias = 0, regala = 0; const detras = [], dadas = [];
  for (const d of dirs) {
    let ajenas = 0;
    for (let k = o + d; k >= 0 && k <= 9; k += d) { const x = p * 10 + k; if (tengo.has(x)) { detras.push(x); propias += 3 * .55 ** ajenas; } else ajenas++; }
    // Las que se regalan: las seguidas que no son suyas, hasta la primera propia (que vuelve a cerrar el paso)
    let k = o + d; if (k >= 0 && k <= 9 && !tengo.has(p * 10 + k)) { dadas.push(p * 10 + k); regala += 2.2; for (k += d; k >= 0 && k <= 9 && !tengo.has(p * 10 + k); k += d) regala += .5; }
  }
  return { propias, regala, detras, dadas };
}
export const nota = (e, i, c) => { const m = mira(e, i, c); return m.propias - m.regala; };

// Veterano y Leyenda: reparte muchas veces las cartas que no ve, con lo que sabe que no tiene cada uno, y juega la mano hasta el final
function prueba(e, l, N) {
  const yo = e.va, ocultas = [...e.pozo, ...e.juegan.flatMap((i) => (i === yo ? [] : e.manos[i]))], total = l.map(() => 0);
  for (let k = 0; k < N; k++) { const x = imagina(e, yo, ocultas); l.forEach((j, q) => { total[q] += hastaElFinal(e, x, j.c, yo); }); }
  return mejor(l.map((j, q) => ({ j, v: total[q] / N + nota(e, yo, j.c) * .05 })), (x) => x.v).j;
}
function imagina(e, yo, ocultas) {
  for (let intento = 0; ; intento++) {
    const l = ocultas.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    const manos = [[], [], [], []]; let bien = true; manos[yo] = e.manos[yo];
    for (const i of e.juegan.filter((x) => x !== yo).sort((a, b) => e.sin[b].length - e.sin[a].length)) for (let k = e.manos[i].length; k > 0 && bien; k--) {
      let q = l.findIndex((c) => !e.sin[i].includes(c)); if (q < 0) { if (intento < 8) { bien = false; break; } q = 0; } manos[i].push(l.splice(q, 1)[0]);
    }
    if (bien) return { manos, pozo: l };
  }
}
function hastaElFinal(e, m, c, yo) {
  const x = { ...e, manos: m.manos.map((q) => q.slice()), pozo: m.pozo.slice(), mesa: e.mesa.map((q) => q && q.slice()) };
  for (;;) {
    pon(x, x.va, c);
    if (!x.manos[x.va].length) { const r = x.manos.reduce((a, q) => a + q.length, 0) + EXTRA; return x.va === yo ? r : -r / (e.juegan.length - 1) - x.manos[yo].length * .3; }
    let l; do { x.va = sigue(x, x.va); l = puede(x, x.va); if (!l.length && x.pozo.length) { const r = x.pozo.pop(); x.manos[x.va].push(r); if (vale(x, r)) l = [r]; } } while (!l.length);
    if (l.length === 1) c = l[0]; else { let v = -Infinity; for (const y of l) { const n = nota(x, x.va, y) + Math.random() * .5; if (n > v) { v = n; c = y; } } }
  }
}

// ---------------- Para la partida guiada: qué carta conviene y por qué ----------------
// { c, por: 'solo' | 'ultima' | 'abre' | 'cinco' | 'camino' | 'segura' | 'menos', detras, dadas, guarda }. guarda: la que es mejor no soltar todavía
export function consejo(e, i) {
  const l = puede(e, i); if (!l.length) return null;
  const n = l.map((c) => ({ c, v: nota(e, i, c), ...mira(e, i, c) })).sort((a, b) => b.v - a.v), m = n[0], peor = n[n.length - 1];
  const por = e.abre >= 0 ? 'abre' : e.manos[i].length === 1 ? 'ultima' : l.length === 1 ? 'solo' : m.detras.length ? (orden(m.c) === CINCO ? 'cinco' : 'camino') : !m.dadas.length ? 'segura' : 'menos';
  return { c: m.c, por, detras: m.detras, dadas: m.dadas, cuantas: l.length, guarda: l.length > 1 && peor.v < 0 && peor.dadas.length && peor.c !== m.c ? peor.c : -1, abre: guardaAbre(peor) };
}
const guardaAbre = (x) => (x && x.dadas.length ? x.dadas[0] : -1);
