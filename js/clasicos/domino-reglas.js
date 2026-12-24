// El dominó, sin pantalla: las 28 fichas, las reglas y cómo elige el móvil. La pantalla está en domino.js. Cumple lo que se pide al
// principio de nucleo.js: el estado son datos sueltos y todo el azar (barajar) llega de fuera.
//
// Cada ficha es un número, de 0 (la blanca doble) a 27 (el seis doble): su posición en FICHAS. Siete para cada uno. Con cuatro no
// sobra ninguna y quien no puede poner, pasa; con dos o tres, las que sobran son el pozo, y se roba hasta poder poner.
// Pasar y robar no se eligen: se hacen solos al llegar el turno, y queda dicho en e.pasos.
export const FICHAS = [];
for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) FICHAS.push([a, b]);
export const tantos = (f) => FICHAS[f][0] + FICHAS[f][1];
export const doble = (f) => FICHAS[f][0] === FICHAS[f][1];
export const suma = (l) => l.reduce((s, f) => s + tantos(f), 0);
const otro = (f, n) => (FICHAS[f][0] === n ? FICHAS[f][1] : FICHAS[f][0]);
const casa = (f, n) => FICHAS[f][0] === n || FICHAS[f][1] === n;

// mesa: [[ficha, volteada]] de izquierda a derecha; ext: los números de las dos puntas · sale: quién abrió la mano · abre: la ficha
// con la que hay que abrir, o -1 · falta: números que se sabe que no tiene cada uno, porque ha pasado o ha robado
const copia = (e) => ({ ...e, manos: e.manos.map((x) => x.slice()), pozo: e.pozo.slice(), mesa: e.mesa.slice(), ext: e.ext.slice(), puntos: e.puntos.slice(), falta: e.falta.map((x) => x.slice()), pasos: [] });
const aLaVez = (e, i) => (e.parejas ? e.juegan.filter((k) => (k - i) % 2 === 0) : [i]);
const sigue = (e, i) => e.juegan[(e.juegan.indexOf(i) + 1) % e.juegan.length];

function reparte(e, azar, sale = null) {
  const l = azar.baraja(FICHAS.map((_, k) => k));
  e.manos = [[], [], [], []]; for (const i of e.juegan) e.manos[i] = l.splice(0, 7).sort((a, b) => a - b);
  e.pozo = l; e.mesa = []; e.ext = []; e.falta = [[], [], [], []]; e.abre = -1; e.fase = 'juega';
  if (sale == null) {
    // La primera mano la abre el doble más alto; si no hay ninguno repartido, la ficha que más valga
    const en = e.juegan.flatMap((i) => e.manos[i].map((f) => [f, i])), v = ([f]) => (doble(f) ? 100 : 0) + tantos(f) * 1 + FICHAS[f][1] / 10;
    const [f, i] = en.sort((a, b) => v(b) - v(a))[0];
    e.abre = f; sale = i;
  }
  e.sale = e.va = sale;
  e.mano++;
}
export function puede(e, i) {
  if (!e.mesa.length) return e.abre >= 0 ? [{ t: 'pon', f: e.abre, l: 1 }] : e.manos[i].map((f) => ({ t: 'pon', f, l: 1 }));
  const r = [];
  for (const f of e.manos[i]) { if (casa(f, e.ext[1])) r.push({ t: 'pon', f, l: 1 }); if (e.ext[0] !== e.ext[1] && casa(f, e.ext[0])) r.push({ t: 'pon', f, l: 0 }); }
  return r;
}
function pon(e, f, l) {
  e.manos[e.va].splice(e.manos[e.va].indexOf(f), 1);
  const [a, b] = FICHAS[f];
  if (!e.mesa.length) { e.mesa.push([f, 0]); e.ext = [a, b]; e.abre = -1; } else if (l) { e.mesa.push([f, a === e.ext[1] ? 0 : 1]); e.ext[1] = otro(f, e.ext[1]); } else { e.mesa.unshift([f, b === e.ext[0] ? 0 : 1]); e.ext[0] = otro(f, e.ext[0]); }
}
const apunta = (e, i, n) => { if (!e.falta[i].includes(n)) e.falta[i].push(n); };
// Busca al siguiente que pueda poner. false: no puede nadie, la mano se cierra
function pasaTurno(e) {
  let i = e.va;
  for (let k = 0; k < e.juegan.length; k++) {
    i = sigue(e, i);
    if (puede(e, i).length) { e.va = i; return true; }
    const n = [];
    while (e.pozo.length && !puede(e, i).length) { const f = e.pozo.pop(); e.manos[i].push(f); n.push(f); }
    if (n.length) { e.pasos.push(['roba', i, n]); e.falta[i] = []; }
    for (const x of new Set(e.ext)) apunta(e, i, x);
    if (puede(e, i).length) { e.va = i; return true; }
    e.pasos.push(['pasa', i]);
  }
  return false;
}
// Acaba la mano: gana quien se ha quedado sin fichas o, si se ha cerrado, quien tenga menos tantos (la pareja, entre los dos)
function acaba(e, azar, cierre) {
  const restos = e.manos.map(suma), total = restos.reduce((a, b) => a + b, 0), equipos = e.parejas ? [e.juegan.filter((i) => i % 2 === 0), e.juegan.filter((i) => i % 2)] : e.juegan.map((i) => [i]);
  let ganan = aLaVez(e, e.va);
  if (cierre) {
    const s = equipos.map((q) => q.reduce((a, i) => a + restos[i], 0)), m = Math.min(...s), l = equipos.filter((_, k) => s[k] === m);
    ganan = l.length === 1 ? l[0] : [];
  }
  for (const i of ganan) e.puntos[i] += total;
  e.pasos.push(['mano', { cierre, ganan, total: ganan.length ? total : 0, restos, manos: e.manos.map((x) => x.slice()), puntos: e.puntos.slice() }]);
  e.ultima = { ganan, restos };
  if (!e.meta || Math.max(...e.puntos) >= e.meta) { e.fase = 'fin'; return; }
  reparte(e, azar, sigue(e, e.sale));
  e.pasos.push(['reparte', e.sale]);
}

export const reglas = {
  id: 'domino', sv: 1,
  crea({ n, opts }, azar) {
    const juegan = opts.juegan || Array.from({ length: n }, (_, i) => i);
    const e = { juegan, parejas: juegan.length === 4 && opts.modo === 'parejas', meta: opts.meta, puntos: [0, 0, 0, 0], mano: 0, ultima: null, manos: [], pozo: [], mesa: [], ext: [], falta: [], sale: 0, abre: -1, va: 0, fase: 'juega', pasos: [] };
    reparte(e, azar);
    return e;
  },
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas: (e) => (e.fase === 'fin' ? [] : puede(e, e.va)),
  aplica(e0, j, azar) {
    if (!j || j.t !== 'pon' || e0.fase === 'fin' || !puede(e0, e0.va).some((x) => x.f === j.f && x.l === j.l)) return null;
    const e = copia(e0);
    pon(e, j.f, j.l); e.pasos.push(['pon', e.va, j.f, j.l]);
    if (!e.manos[e.va].length) acaba(e, azar, false); else if (!pasaTurno(e)) acaba(e, azar, true);
    return e;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    const v = (i) => (e.meta ? e.puntos[i] : e.ultima.ganan.includes(i) ? 1 : 0), l = e.juegan.slice().sort((a, b) => v(b) - v(a)), orden = [];
    for (const i of l) { const u = orden[orden.length - 1]; if (u && v(u[0]) === v(i)) u.push(i); else orden.push([i]); }
    return { orden, puntos: Object.fromEntries(l.map((i) => [i, e.meta ? Math.min(1, e.puntos[i] / e.meta) : v(i) || .5 * (1 - e.ultima.restos[i] / 60)])), detalle: Object.fromEntries(l.map((i) => [i, e.meta ? `${e.puntos[i]} puntos` : e.ultima.restos[i] ? `Le quedan ${e.ultima.restos[i]}` : 'Sin fichas'])) };
  },
  piensa(e, lv) {
    const l = puede(e, e.va);
    if (l.length === 1 || lv <= 1) return l[Math.floor(Math.random() * l.length)];
    if (lv >= 5) return prueba(e, l);
    // 2: los dobles y la que más pese · 3: además, quedarse con números variados · 4: además, lo que les falta a los demás
    return mejor(l, (j) => nota(e, j, lv));
  },
};
const mejor = (l, f) => { let m = l[0], v = -Infinity; for (const x of l) { const y = f(x) + Math.random() * .01; if (y > v) { v = y; m = x; } } return m; };
function nota(e, j, lv) {
  const i = e.va, f = j.f; let s = tantos(f) * .5;
  if (doble(f)) s += 4;
  if (lv < 3) return s;
  const ext = !e.mesa.length ? FICHAS[f] : j.l ? [e.ext[0], otro(f, e.ext[1])] : [otro(f, e.ext[0]), e.ext[1]];
  const quedan = e.manos[i].filter((x) => x !== f);
  for (const n of new Set(ext)) s += Math.min(3, quedan.filter((x) => casa(x, n)).length) * 2;
  if (lv >= 4) {
    const amigos = aLaVez(e, i); let k = i, peso = 4.5;
    for (let q = 1; q < e.juegan.length; q++) { k = sigue(e, k); for (const n of new Set(ext)) if (e.falta[k].includes(n)) s += (amigos.includes(k) ? -.8 : 1) * peso; peso *= .6; if (!amigos.includes(k) && e.manos[k].length <= 2) s += (e.falta[k].includes(ext[0]) && e.falta[k].includes(ext[1]) ? 6 : 0); }
  }
  return s;
}
// Leyenda: reparte muchas veces las fichas que no ve, respetando lo que se sabe que le falta a cada uno, juega la mano hasta el final
// en cada reparto y se queda con la ficha que mejor resultado da de media. No mira las manos de los demás
function prueba(e, l) {
  const yo = e.va, ocultas = [...e.pozo, ...e.juegan.flatMap((i) => (i === yo ? [] : e.manos[i]))], cuantas = e.juegan.map((i) => e.manos[i].length), total = l.map(() => 0);
  const N = l.length > 6 ? 36 : 60;
  for (let k = 0; k < N; k++) {
    const m = imagina(e, yo, ocultas, cuantas);
    l.forEach((j, q) => { total[q] += acabaMano(e, m, j, yo); });
  }
  return mejor(l.map((j, q) => ({ j, v: total[q] / N })), (x) => x.v).j;
}
function imagina(e, yo, ocultas, cuantas) {
  for (let intento = 0; ; intento++) {
    const l = ocultas.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    const manos = [[], [], [], []]; let bien = true;
    // Primero quien más cosas no puede tener
    for (const i of e.juegan.filter((x) => x !== yo).sort((a, b) => e.falta[b].length - e.falta[a].length)) {
      const n = cuantas[e.juegan.indexOf(i)];
      for (let k = 0; k < n; k++) { let q = l.findIndex((f) => !FICHAS[f].some((x) => e.falta[i].includes(x))); if (q < 0) { if (intento < 8) { bien = false; break; } q = 0; } manos[i].push(l.splice(q, 1)[0]); }
      if (!bien) break;
    }
    if (bien) { manos[yo] = e.manos[yo].slice(); return { manos, pozo: l }; }
  }
}
function acabaMano(e, m, j, yo) {
  const x = { ...e, manos: m.manos.map((q) => q.slice()), pozo: m.pozo.slice(), mesa: e.mesa.slice(), ext: e.ext.slice(), falta: [[], [], [], []], pasos: [] };
  for (;;) {
    pon(x, j.f, j.l);
    const cierre = x.manos[x.va].length ? !pasaTurno(x) : false;
    if (cierre || !x.manos[x.va].length) {
      const r = x.manos.map(suma), t = r.reduce((a, b) => a + b, 0), am = aLaVez(e, yo);
      if (!cierre) return am.includes(x.va) ? t : -t;
      const mio = am.reduce((a, i) => a + r[i], 0), otros = e.parejas ? t - mio : Math.min(...e.juegan.filter((i) => i !== yo).map((i) => r[i]));
      return mio < otros ? t : mio === otros ? 0 : -t;
    }
    const l = puede(x, x.va); j = l.length === 1 ? l[0] : mejor(l, (q) => nota(x, q, 3));
  }
}
