// Las reglas de la brisca, sin pantalla. Una carta es un número de 0 a 39 (baraja.js). Cada uno tiene tres; sale uno, los demás echan la que
// quieran (no hay que seguir el palo) y gana la baza el triunfo más alto o, si no hay, la más alta del palo que salió. Quien gana roba primero
// y vuelve a salir. Con tres jugadores se quitan los doses, para que las cartas salgan justas.
//  estado  { juegan, parejas, meta, juegos, mano, da, va, triunfo, muestra, mazo, manos, baza, ganadas, bazas, fase, pasos, ultima }
//    meta, juegos: cuántos hay que ganar y cuántos lleva cada sitio · triunfo: el palo · muestra: la carta que lo dice, que es la última en
//    robarse (-1 si ya no está) · baza: [[sitio, carta], …] en el orden en que se han echado
import { equipos } from './escoba-reglas.js';
export { equipos };
const palo = (c) => (c / 10) | 0, orden = (c) => c % 10, L4 = (l) => l.map((x) => x.slice());
const PUNTOS = [11, 0, 10, 0, 0, 0, 0, 2, 3, 4], FUERZA = [10, 1, 9, 2, 3, 4, 5, 6, 7, 8];
export const puntos = (c) => PUNTOS[c % 10], fuerza = (c) => FUERZA[c % 10], total = (l) => l.reduce((a, c) => a + PUNTOS[c % 10], 0);
const copia = (e) => ({ ...e, juegos: e.juegos.slice(), mazo: e.mazo.slice(), manos: L4(e.manos), baza: L4(e.baza), ganadas: L4(e.ganadas), bazas: e.bazas.slice(), pasos: [] });
const sigue = (e, i) => e.juegan[(e.juegan.indexOf(i) + 1) % e.juegan.length], antes = (e, i) => e.juegan[(e.juegan.indexOf(i) + e.juegan.length - 1) % e.juegan.length];
export const socio = (e, i, k) => i === k || (e.parejas && i % 2 === k % 2);
// ¿La carta b le gana a la a, que va ganando?
export const mata = (a, b, triunfo) => (palo(a) === palo(b) ? fuerza(b) > fuerza(a) : palo(b) === triunfo);
export const ganando = (baza, triunfo) => baza.reduce((m, x) => (!m || mata(m[1], x[1], triunfo) ? x : m), null);
// La muestra se puede cambiar por el siete de triunfo si es una carta con puntos, y por el dos si es del cuatro al siete. Al salir, y después de ganar alguna baza
export function cambio(e, i) {
  if (e.fase === 'fin' || e.muestra < 0 || e.baza.length || i !== e.va || !e.juegan.some((k) => socio(e, i, k) && e.bazas[k])) return -1;
  const c = e.triunfo * 10 + (puntos(e.muestra) ? 6 : 1); return e.muestra !== c && e.manos[i].includes(c) ? c : -1;
}

function reparte(e, azar, da) {
  const l = Array.from({ length: 40 }, (_, c) => c).filter((c) => e.juegan.length !== 3 || orden(c) !== 1);
  e.mazo = azar.baraja(l); e.manos = [[], [], [], []]; e.ganadas = [[], [], [], []]; e.bazas = [0, 0, 0, 0]; e.baza = []; e.mano++;
  e.da = da; let i = da; for (const _ of e.juegan) { i = sigue(e, i); e.manos[i] = e.mazo.splice(0, 3).sort((a, b) => a - b); }
  e.muestra = e.mazo[e.mazo.length - 1]; e.triunfo = palo(e.muestra); e.va = sigue(e, da);
}
// Se cierra la baza: se la lleva quien gana, y roban empezando por quien ha ganado
function cierra(e) {
  const [w] = ganando(e.baza, e.triunfo), b = e.baza; e.ganadas[w].push(...b.map((x) => x[1])); e.bazas[w]++; e.baza = []; e.va = w;
  const robo = []; if (e.mazo.length) for (let k = 0, i = w; k < e.juegan.length; k++, i = sigue(e, i)) { const c = e.mazo.shift(); if (c === e.muestra) e.muestra = -1; e.manos[i].push(c); e.manos[i].sort((x, y) => x - y); robo.push([i, c]); }
  return { w, b, robo };
}
export const cuenta = (e) => equipos(e).map((sitios) => { const l = sitios.flatMap((i) => e.ganadas[i]); return { sitios, cartas: l, n: total(l) }; });
function acaba(e, azar) {
  const q = cuenta(e), m = Math.max(...q.map((x) => x.n)), g = q.filter((x) => x.n === m), ganan = g.length === 1 ? g[0].sitios : [];
  for (const i of ganan) e.juegos[i]++;
  e.ultima = { equipos: q, ganan }; e.pasos.push(['mano', { equipos: q, ganan, juegos: e.juegos.slice() }]);
  if (e.meta <= 1 || Math.max(...e.juegos) >= e.meta) { e.fase = 'fin'; return; }
  reparte(e, azar, sigue(e, e.da)); e.pasos.push(['reparte', e.da]);
}

export const reglas = {
  id: 'brisca', sv: 1,
  crea({ n, opts }, azar) {
    const juegan = opts.juegan || Array.from({ length: n }, (_, i) => i);
    const e = { juegan, parejas: juegan.length === 4 && opts.modo === 'parejas', meta: opts.meta || 1, juegos: [0, 0, 0, 0], mano: 0, da: 0, va: 0, triunfo: 0, muestra: -1, mazo: [], manos: [], baza: [], ganadas: [], bazas: [], ultima: null, fase: 'juega', pasos: [] };
    reparte(e, azar, antes(e, juegan.includes(opts.primero) ? opts.primero : juegan[0]));
    return e;
  },
  turno: (e) => (e.fase === 'fin' ? -1 : e.va),
  jugadas(e) { if (e.fase === 'fin') return []; const x = cambio(e, e.va); return [...(x >= 0 ? [{ t: 'cambia', c: x }] : []), ...e.manos[e.va].map((c) => ({ t: 'juega', c }))]; },
  aplica(e0, j, azar) {
    if (!j || e0.fase === 'fin' || !e0.manos[e0.va].includes(j.c)) return null;
    const e = copia(e0), i = e.va;
    if (j.t === 'cambia') {
      if (cambio(e0, i) !== j.c) return null;
      const m = e.muestra; e.manos[i] = e.manos[i].map((c) => (c === j.c ? m : c)).sort((a, b) => a - b); e.muestra = j.c; e.mazo[e.mazo.length - 1] = j.c; e.pasos.push(['cambia', i, j.c, m]); return e;
    }
    if (j.t !== 'juega') return null;
    e.manos[i] = e.manos[i].filter((c) => c !== j.c); e.baza.push([i, j.c]); e.pasos.push(['juega', i, j.c]);
    if (e.baza.length < e.juegan.length) { e.va = sigue(e, i); return e; }
    const { w, b, robo } = cierra(e); e.pasos.push(['baza', w, b]); if (robo.length) e.pasos.push(['roba', robo]);
    if (e.juegan.every((k) => !e.manos[k].length)) acaba(e, azar);
    return e;
  },
  fin(e) {
    if (e.fase !== 'fin') return null;
    const de = (i) => e.ultima.equipos.find((q) => q.sitios.includes(i)).n, v = (i) => (e.meta > 1 ? e.juegos[i] : de(i)), l = e.juegan.slice().sort((a, b) => v(b) - v(a)), orden = [];
    for (const i of l) { const u = orden[orden.length - 1]; if (u && v(u[0]) === v(i)) u.push(i); else orden.push([i]); }
    return { orden, puntos: Object.fromEntries(l.map((i) => [i, e.meta > 1 ? Math.min(1, e.juegos[i] / e.meta) : Math.min(1, de(i) / (e.juegan.length === 2 || e.parejas ? 61 : 50))])), detalle: Object.fromEntries(l.map((i) => [i, e.meta > 1 ? `${e.juegos[i]} ${e.juegos[i] === 1 ? 'juego' : 'juegos'}` : `${de(i)} puntos`])), texto: '' };
  },
  piensa(e, lv) {
    const l = e.manos[e.va].map((c) => ({ t: 'juega', c })), x = cambio(e, e.va);
    if (lv <= 1) return l[Math.floor(Math.random() * l.length)];
    if (x >= 0) return { t: 'cambia', c: x };
    if (l.length === 1) return l[0];
    if (lv >= 4) return prueba(e, l, lv === 4 ? 14 : 160);
    if (lv === 2) { const g = ganando(e.baza, e.triunfo), b = total(e.baza.map((y) => y[1])); return mejor(l, (j) => (g && b > 1 && mata(g[1], j.c, e.triunfo) && !socio(e, e.va, g[0]) ? 20 - fuerza(j.c) * .3 : -puntos(j.c) - (palo(j.c) === e.triunfo ? 2 : 0))); }
    return mejor(l, (j) => nota(e, j.c));
  },
};
const mejor = (l, f) => { let m = l[0], v = -Infinity; for (const x of l) { const y = f(x) + Math.random() * .01; if (y > v) { v = y; m = x; } } return m; };

// Lo que cuesta desprenderse de una carta: los triunfos valen para ganar más adelante
const guarda = (e, c) => { if (palo(c) !== e.triunfo) return fuerza(c) * .04; const f = fuerza(c); return e.manos.some((m) => m.length < 3) && !e.mazo.length ? f * .25 : f >= 9 ? 7 + f * .3 : 2.6 + f * .35; };
export function nota(e, c) {
  const i = e.va, g = ganando(e.baza, e.triunfo), P = total(e.baza.map((x) => x[1])), p = puntos(c), quedan = e.juegan.length - e.baza.length - 1;
  // Al salir: lo que vale puntos se lo puede llevar cualquiera
  if (!g) return -p * (palo(c) === e.triunfo ? .25 : .75) - guarda(e, c);
  const gana = mata(g[1], c, e.triunfo), mia = gana || socio(e, i, g[0]);
  // Los que faltan por jugar, contando solo a los contrarios, pueden quitársela
  let rivales = 0; for (let k = 0, x = i; k < quedan; k++) { x = sigue(e, x); if (!socio(e, i, x)) rivales++; }
  const mandada = gana ? c : g[1], firme = palo(mandada) === e.triunfo ? 1 - .055 * (10 - fuerza(mandada)) : .5 + (fuerza(mandada) >= 9 ? .06 : 0), q = mia ? firme ** rivales : .12 * (quedan - rivales > 0 && e.parejas ? 1 : 0);
  return (P + p) * (2 * q - 1) + (mia ? .8 : 0) * q - guarda(e, c);
}
// Veterano y Leyenda: reparte muchas veces lo que no ve, juega hasta el final en cada reparto y elige lo que mejor resultado da de media
// Con base (una de las de l), solo se aparta de ella si otra resulta claramente mejor, y no por el azar de los repartos
function prueba(e, l, N, base = null) {
  const yo = e.va, vistas = new Set([...e.manos[yo], ...e.baza.map((x) => x[1]), ...e.ganadas.flat(), e.muestra]), tot = l.map(() => 0), uno = l.map(() => []);
  const o = [...e.mazo.slice(0, e.muestra >= 0 ? -1 : undefined), ...e.juegan.flatMap((i) => (i === yo ? [] : e.manos[i]))].filter((c) => !vistas.has(c));
  for (let k = 0; k < N; k++) {
    const b = o.slice(); for (let x = b.length - 1; x > 0; x--) { const y = Math.floor(Math.random() * (x + 1)); [b[x], b[y]] = [b[y], b[x]]; }
    // La muestra que alguien se ha llevado puede estar en su mano: aquí se reparte como las demás
    const manos = e.manos.map((m, i) => (i === yo ? m : b.splice(0, m.length)));
    for (let i = 0; i < 4; i++) while (manos[i].length < e.manos[i].length) manos[i].push(e.manos[i][manos[i].length]);
    const mazo = e.muestra >= 0 ? [...b, e.muestra] : b;
    l.forEach((j, q) => {
      const x = { ...e, manos: L4(manos), mazo: mazo.slice(), baza: L4(e.baza), ganadas: L4(e.ganadas), bazas: e.bazas.slice() }; let c = j.c;
      for (;;) {
        const i = x.va; x.manos[i] = x.manos[i].filter((y) => y !== c); x.baza.push([i, c]);
        if (x.baza.length === x.juegan.length) { cierra(x); if (x.juegan.every((y) => !x.manos[y].length)) break; } else x.va = sigue(x, i);
        let v = -Infinity; for (const y of x.manos[x.va]) { const n = nota(x, y) + Math.random() * .3; if (n > v) { v = n; c = y; } }
      }
      const t = cuenta(x), mio = t.find((y) => socio(e, yo, y.sitios[0])).n, otro = Math.max(...t.filter((y) => !socio(e, yo, y.sitios[0])).map((y) => y.n));
      const r = (mio - otro) / 40 + Math.sign(mio - otro); tot[q] += r; if (base) uno[q].push(r);
    });
  }
  if (base) {
    const b = l.findIndex((j) => j.c === base.c), claro = l.filter((j, q) => { const d = uno[q].map((r, k) => r - uno[b][k]), m = d.reduce((a, y) => a + y, 0) / N, s = Math.sqrt(d.reduce((a, y) => a + (y - m) ** 2, 0) / N / N); return m > 2 * s + .02; });
    return claro.length ? mejor(claro, (j) => tot[l.indexOf(j)]) : base;
  }
  return mejor(l.map((j, q) => ({ j, v: tot[q] / N + nota(e, j.c) * .012 })), (x) => x.v).j;
}

// ---------------- Para la partida guiada ----------------
// La carta la elige como un rival de los buenos; por qué, sale de cómo está la baza
// { t: 'cambia' | 'juega', c, por, hay: puntos en la mesa, gana: con quién va la baza }
//   por: 'cambia' · 'sale' | 'saleVale' | 'saleTriunfo' · 'mata' (sin triunfo) | 'falla' (con triunfo) · 'carga' (gana la pareja) · 'nadie' (no se puede ganar) · 'deja' (no compensa)
export function consejo(e, i) {
  const x = cambio(e, i); if (x >= 0) return { t: 'cambia', c: x, por: 'cambia', hay: 0 };
  const l = e.manos[i]; if (!l.length) return null;
  const js = l.map((y) => ({ t: 'juega', c: y })), c = l.length > 1 ? prueba(e, js, 90, mejor(js, (j) => nota(e, j.c))).c : l[0], g = ganando(e.baza, e.triunfo), hay = total(e.baza.map((y) => y[1])), T = palo(c) === e.triunfo;
  if (!g) return { t: 'juega', c, por: T ? 'saleTriunfo' : puntos(c) ? 'saleVale' : 'sale', hay };
  const gana = mata(g[1], c, e.triunfo), ultimo = e.baza.length === e.juegan.length - 1;
  const por = gana ? (T && palo(g[1]) !== e.triunfo ? 'falla' : 'mata') : socio(e, i, g[0]) ? 'carga' : l.some((y) => mata(g[1], y, e.triunfo)) ? 'deja' : 'nadie';
  return { t: 'juega', c, por, hay, ultimo, sola: l.length === 1 };
}
