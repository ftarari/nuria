// Cómo juega el móvil. Solo mira lo que vería una persona en su sitio: sus cartas y sus encargos, lo que hay a la vista y el mapa.
// Hace un plan (qué vías le faltan para cumplir sus encargos con el menor gasto), junta cartas para él y tiende cuando puede.
// Los niveles cambian lo que piensa el plan, las veces que se despista y si vigila lo que hacen los demás.
import { FAROL, LIBRE, PUNTOS, DURA, vias, est, encargos, concesiones, caminos } from './datos.js';
import { reglas, minimo, precio, pagos, esMia, redes, cumplido, llega, hayEncargos, hayCartas, multa } from './reglas.js';

// despiste: veces que hace otra cosa · ordenes: cuántos planes compara · pide: hasta qué parte de los tramos gastada pide más encargos
// conc: si va a por las concesiones, una vez cumplidos los encargos · vigila: si se adelanta en las vías que otros parecen necesitar · carta: si elige bien las cartas
const NIVEL = [null,
  { despiste: .5, ordenes: 1, pide: 0, conc: 0, vigila: 0, carta: .4, suelta: .3 },
  { despiste: .33, ordenes: 1, pide: 0, conc: 0, vigila: 0, carta: .7, suelta: .15 },
  { despiste: .26, ordenes: 2, pide: .3, conc: .4, vigila: 0, carta: .8, suelta: .05 },
  { despiste: .15, ordenes: 4, pide: .5, conc: 1, vigila: 0, carta: .92, suelta: 0 },
  { despiste: 0, ordenes: 30, pide: .62, conc: 1, vigila: .5, carta: 1, suelta: 0 },
];
// Pesos de sus cuentas, ajustados haciéndolo jugar contra sí mismo miles de partidas
const W = { kp: .15, fijo: .8, kg: 1.15, ke: 1.35, ap: .8, mu: 1.6, fa: 2, va: 2, fv: 1.2, ro: 1.3, lu: .85, p0: .6, p1: .25, gr: .5, um: .3, pn: .3, ur: 4, nl: .1 };
const al = (l) => l[Math.floor(Math.random() * l.length)];
const desordena = (l) => { const b = l.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const mejorDe = (l, f) => { let m = null, x = -Infinity; for (const a of l) { const y = f(a); if (y > x) { x = y; m = a; } } return m; };

// Lo que le cuesta contar con una vía: nada si es suya; si es de otro, una carta más y ningún punto
function gasto(e, p, v) {
  const q = e.via[v];
  if (q.includes(p)) return 0;
  if (q.length > 1) return Infinity;
  return vias[v].n + (q.length ? 2.2 : 0) - (q.length ? 0 : PUNTOS[vias[v].n] * W.kp) + W.fijo;
}
// Vías que faltan para unir todas las parejas, uniéndolas en ese orden
function une(e, p, pares) {
  const mete = new Set(); let n = 0;
  for (const [a, b] of pares) {
    const [d, por] = caminos(a, (v) => (mete.has(v) ? 0 : gasto(e, p, v)));
    if (d[b] === Infinity) return null;
    for (let s = b; s !== a;) { const v = por[s]; if (!esMia(e, p, v) && !mete.has(v)) { mete.add(v); n += vias[v].n; } s = vias[v].a === s ? vias[v].b : vias[v].a; }
  }
  return { faltan: [...mete], n, gasto: [...mete].reduce((a, v) => a + gasto(e, p, v), 0) };
}
function mejorUnion(e, p, pares, ordenes) {
  let m = null;
  for (let k = 0; k < Math.max(1, Math.min(ordenes, pares.length < 2 ? 1 : pares.length < 3 ? 2 : ordenes)); k++) {
    const x = une(e, p, k ? desordena(pares) : pares);
    if (x && (!m || x.gasto < m.gasto)) m = x;
  }
  return m;
}
// De los encargos por cumplir, el grupo que más compensa con los tramos que quedan
function plan(e, p, N, mas = []) {
  const r = redes(e, p), l = [...e.enc[p], ...mas].filter((i) => !cumplido(r, i)).sort((a, b) => encargos[b].pts - encargos[a].pts).slice(0, 6);
  let m = { faltan: [], n: 0, valor: 0, hace: [] };
  const grupos = N.ordenes < 2 ? l.map((x, i) => (1 << (i + 1)) - 1).reverse().concat(l.map((x, i) => 1 << i)) : Array.from({ length: (1 << l.length) - 1 }, (x, i) => i + 1);
  for (const g of grupos) {
    const hace = l.filter((x, i) => g & (1 << i)), x = mejorUnion(e, p, hace.map((i) => [encargos[i].a, encargos[i].b]), N.ordenes);
    if (!x || x.n > e.tramos[p]) continue;
    const valor = hace.reduce((a, i) => a + encargos[i].pts + multa(i), 0) + x.faltan.reduce((a, v) => a + (e.via[v].length ? 0 : PUNTOS[vias[v].n]), 0) - x.gasto * W.kg;
    if (valor > m.valor) m = { faltan: x.faltan, n: x.n, valor, hace };
  }
  return m;
}
// Concesión que pilla cerca: vías que le faltan para llegar a sus estaciones, si compensan
function concesion(e, p, sobran) {
  let m = null;
  for (const c of e.conc) {
    if (c.de >= 0) continue;
    const q = concesiones[c.i], pon = [], fin = new Set(); let n = 0;
    for (const s of q.est) {
      if (llega(e, p, s) || fin.has(s)) continue;
      const v = mejorDe(vias.map((x, i) => i).filter((i) => (vias[i].a === s || vias[i].b === s) && precio(e, p, i)), (i) => -gasto(e, p, i) - (llega(e, p, vias[i].a === s ? vias[i].b : vias[i].a) ? 0 : .5));
      if (v == null) { n = Infinity; break; }
      pon.push(v); fin.add(vias[v].a).add(vias[v].b); n += vias[v].n;
    }
    const v = q.pts - n * .9;
    if (n <= sobran && v > 0 && (!m || v > m.v)) m = { v, faltan: pon, n };
  }
  return m;
}
// Cartas que le faltan para la vía v con la mercancía que mejor le viene. pillo: cuántas tiene ya gastadas en otras del plan
function falta(e, p, v, mano) {
  const n = vias[v].n + e.via[v].length; let m = null;
  for (let c = 0; c < 7; c++) if (vias[v].c === LIBRE || vias[v].c === c) { const x = Math.max(0, n - mano[c]); if (!m || x < m.x) m = { c, x, n }; }
  return m;
}
// Cuánto le urge a otro una vía: si ya llega a sus dos puntas y no las tiene unidas
function apuro(e, p, v) {
  let n = 0;
  for (let q = 0; q < e.n; q++) {
    if (q === p || e.via[v].length) continue;
    const a = llega(e, q, vias[v].a), b = llega(e, q, vias[v].b);
    if (a && b) { const r = redes(e, q); n += r[vias[v].a] === r[vias[v].b] ? .2 : 1.6; } else if (a || b) n += .5;
  }
  return n;
}
// Para pagar: la mercancía que menos falta le hace en el resto del plan y con menos faroles
function paga(e, p, v, resto) {
  const l = pagos(e, p, v); if (!l.length) return null;
  const pide = Array(7).fill(0);
  for (const w of resto) if (w !== v && vias[w].c !== LIBRE) pide[vias[w].c] += vias[w].n;
  return mejorDe(l, ([c, f]) => -f * 3 - Math.max(0, pide[c] - (e.mano[p][c] - (precio(e, p, v) - f))) + e.mano[p][c] * .1);
}

function elige(e, p, N) {
  const m = e.mira[p], k = minimo(e, p), todas = [];
  for (let b = 1; b < 1 << m.length; b++) { const q = m.map((x, i) => i).filter((i) => b & (1 << i)); if (q.length >= k) todas.push(q); }
  if (N.ordenes < 2) return al(todas.filter((q) => q.length === k));
  const libres = e.tramos[p], ya = plan(e, p, N);
  return mejorDe(todas, (q) => {
    const x = plan(e, p, { ...N, ordenes: Math.min(N.ordenes, 4) }, q.map((i) => m[i])), hechos = q.filter((i) => x.hace.includes(m[i]) || cumplido(redes(e, p), m[i]));
    let v = -q.filter((i) => !hechos.includes(i)).reduce((a, i) => a + multa(m[i]) * W.mu, 0) + hechos.reduce((a, i) => a + encargos[m[i]].pts, 0) - (x.n - ya.n) * W.ke;
    if (x.n > libres * W.ap) v -= (x.n - libres * W.ap) * 2.5; // sin apurar los tramos
    return v;
  });
}

export function piensa(e, nivel) {
  const p = e.turno, N = NIVEL[Math.max(1, Math.min(5, nivel || 1))], l = reglas.jugadas(e);
  if (l.length === 1) return l[0];
  if (l[0].t === 'elige') return { t: 'elige', q: elige(e, p, N) };
  const mano = e.mano[p], ultimo = e.quedan > 0 && e.quedan <= e.n;
  const tiende = l.filter((j) => j.t === 'tiende'), coge = l.filter((j) => j.t === 'toma');
  // Despiste: una carta cualquiera o una vía que se podía tender
  if (Math.random() < N.despiste) { if (tiende.length && Math.random() < N.suelta) return al(tiende); if (coge.length && !ultimo) return al(coge); }
  const P = plan(e, p, N); let resto = P.faltan.slice();
  const sobran = e.tramos[p] - P.n;
  if (!P.faltan.length && Math.random() < N.conc) { const c = concesion(e, p, sobran); if (c) resto = c.faltan; }
  const nueva = (v) => (e.via[v].length ? 0 : PUNTOS[vias[v].n]);

  if (!e.paso) {
    // En el último turno, lo que más puntos dé
    const quedaPoco = Math.min(...e.tramos) <= 5 || ultimo;
    const puede = [...new Set(tiende.map((j) => j.v))];
    if (ultimo && puede.length) {
      const antes = redes(e, p), vale = (v) => { const e2 = { ...e, via: e.via.map((q, i) => (i === v ? [...q, p] : q)) }, r = redes(e2, p); return nueva(v) + e.enc[p].reduce((a, i) => a + (!cumplido(antes, i) && cumplido(r, i) ? encargos[i].pts + multa(i) : 0), 0); };
      const v = mejorDe(puede, vale); if (vale(v) > 0) { const [c, f] = paga(e, p, v, []); return { t: 'tiende', v, c, f }; }
    }
    const mias = puede.filter((v) => resto.includes(v));
    if (mias.length) {
      const [v, val] = mias.map((v) => [v, nueva(v) * W.pn + (N.vigila ? apuro(e, p, v) * W.ur * N.vigila : 0) + (quedaPoco ? 5 : 0) - (paga(e, p, v, resto) || [0, 0])[1] * W.fv]).sort((a, b) => b[1] - a[1])[0];
      const [c, f] = paga(e, p, v, resto);
      // Con faroles de más se espera, salvo que corra prisa
      if (!(f > W.fa && val < W.va && N.carta === 1 && hayCartas(e))) return { t: 'tiende', v, c, f };
    }
    // Sin nada pendiente: más encargos, si queda sitio, o vías que den puntos
    const usado = 1 - e.tramos[p] / DURA[e.d];
    if (!P.faltan.length && !quedaPoco && hayEncargos(e) && usado < N.pide && Math.min(...e.tramos) > 9) return { t: 'pide' };
    if (!P.faltan.length || sobran > 6 || N.ordenes < 2) {
      const libres = puede.filter((v) => nueva(v) >= (N.ordenes < 2 ? 1 : 5) && (sobran >= vias[v].n || !P.faltan.length));
      const roba = (v) => { const x = paga(e, p, v, P.faltan); if (!x) return 99; const m = mano.slice(); m[x[0]] -= precio(e, p, v) - x[1]; m[FAROL] -= x[1]; return P.faltan.reduce((a, w) => a + falta(e, p, w, m).x - falta(e, p, w, mano).x, 0) + x[1]; };
      const v = mejorDe(libres, (w) => nueva(w) / vias[w].n + nueva(w) * W.nl - roba(w) * W.ro + (N.vigila ? apuro(e, p, w) * .8 * N.vigila : 0));
      if (v != null && (roba(v) <= 0 || !P.faltan.length)) { const [c, f] = paga(e, p, v, P.faltan); if (!P.faltan.length || f === 0) return { t: 'tiende', v, c, f }; }
    }
    if (!P.faltan.length) resto = resto.length ? resto : desordena(vias.map((x, i) => i).filter((v) => precio(e, p, v) && nueva(v) >= 5)).sort((a, b) => falta(e, p, a, mano).x / nueva(a) - falta(e, p, b, mano).x / nueva(b)).slice(0, 3);
  } else if (!resto.length) resto = vias.map((x, i) => i).filter((v) => precio(e, p, v) && nueva(v) >= 5).sort((a, b) => falta(e, p, a, mano).x / nueva(a) - falta(e, p, b, mano).x / nueva(b)).slice(0, 3);

  // Qué carta coger: la que más acerca a las vías del plan, empezando por las que están a punto
  if (!coge.length) return al(l);
  const pide = Array(8).fill(0), queda = mano.slice(); let hueco = 0;
  for (const v of resto.slice().sort((a, b) => falta(e, p, a, mano).x - falta(e, p, b, mano).x)) {
    const x = falta(e, p, v, queda); if (!x) continue;
    if (x.x) { pide[x.c] += 1 / (W.p0 + x.x * W.p1) + (N.vigila ? apuro(e, p, v) * .3 : 0); hueco += x.x; if (vias[v].c === LIBRE) for (let c = 0; c < 7; c++) if (queda[c] === queda[x.c]) pide[c] = Math.max(pide[c], W.gr); }
    queda[x.c] = Math.max(0, queda[x.c] - x.n);
  }
  if (Math.random() > N.carta) return al(coge);
  const m = mejorDe(coge.filter((j) => j.i >= 0), (j) => (e.vista[j.i] === FAROL ? (hueco > 1 ? W.lu : .2) : pide[e.vista[j.i]]));
  const v = m ? (e.vista[m.i] === FAROL ? (hueco > 1 ? W.lu : .2) : pide[e.vista[m.i]]) : 0, mazo = coge.find((j) => j.i < 0);
  return m && (v > W.um || !mazo) ? m : mazo || m;
}

