// El acompañamiento de cada canción: a partir de sus acordes y de su compás, qué toca cada instrumento. Es una cuenta, sin sonido:
// arreglo(canción, cuánto se sube o se baja) da la lista de golpes en negras, [{ t, i (instrumento), n (nota midi), d, v (fuerza), g (a qué volumen obedece), r (retraso en segundos) }]
// Las notas se eligen ya en el tono en que van a sonar: al cambiarlo, los bajos siguen siendo bajos.
import { desarrolla } from './canciones.js';

const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
// La nota más cercana a `cerca` que se llame `pc` (do = 0)
const junto = (pc, cerca) => { const m = Math.round(cerca), d = (((pc - m) % 12) + 12) % 12; return d > 6 ? m + d - 12 : m + d; };
// Un acorde de `cuantas` notas seguidas hacia arriba, alrededor de `centro`, moviéndose lo menos posible desde el anterior
function coloca(ac, tr, centro, cuantas, antes) {
  const pcs = [...new Set((ac.clase.length > 3 && cuantas === 3 ? [ac.clase[1], ac.clase[2], ac.clase[3]] : ac.clase).map((x) => (ac.raiz + x + tr + 120) % 12))].sort((a, b) => a - b);
  let mejor = null, nota = Infinity;
  for (let ini = 0; ini < pcs.length; ini++) for (const oct of [-12, 0]) {
    const l = [junto(pcs[ini], centro - 3) + oct]; for (let k = 1; k < cuantas; k++) { let m = l[k - 1] + 1; while (m % 12 !== pcs[(ini + k) % pcs.length]) m++; l.push(m); }
    const medio = l.reduce((a, b) => a + b) / l.length, mueve = antes ? l.reduce((s, m, k) => s + Math.abs(m - (antes[k] ?? m)), 0) / l.length : 0, q = Math.abs(medio - centro) * 0.7 + mueve;
    if (q < nota) { nota = q; mejor = l; }
  }
  return mejor;
}

// Cada estilo toca un compás: k.pon(instrumento, en qué tiempo del compás, nota, cuánto dura, fuerza), k.rasga (un rasgueo o un acorde),
// k.bajo(0: la fundamental; 1: la quinta) y k.con (cuánta gente toca ya: 0, al empezar; 1 y 2, según van pasando estrofas)
const ESTILOS = {
  nana(k) {
    k.nota('guitarra', 0, k.bajo(0, 0, 45), 2.4, 0.8); if (k.con) k.nota('bajo', 0, k.bajo(0, 0), 2.6, 0.75);
    [[0.5, 0], [1, 1], [1.5, 2], [2, 1], [2.5, 0]].forEach(([t, i]) => k.arpa('guitarra', t, i, 1.2, t % 1 ? 0.5 : 0.62));
    if (k.con > 1 && k.num % 4 === 0) k.golpe('triangulo', 0, 0.4);
  },
  villancico(k) {
    if (k.largo === 3) {
      k.nota('bajo', 0, k.bajo(0, k.num % 2), 0.9, 0.95); k.nota('guitarra', 0, k.bajo(0, k.num % 2, 45), 0.9, 0.7);
      k.rasga('guitarra', 1, 0.55, 0.7); k.rasga('guitarra', 2, 0.55, 0.6, true);
      [[0, 1], [1, 0.55], [1.5, 0.35], [2, 0.6]].forEach(([t, v]) => k.golpe('pandereta', t, v));
    } else {
      k.nota('bajo', 0, k.bajo(0, 0), 0.8, 1); k.nota('bajo', 1, k.bajo(1, 1), 0.8, 0.85); k.nota('guitarra', 0, k.bajo(0, 0, 45), 0.5, 0.65); k.nota('guitarra', 1, k.bajo(1, 1, 45), 0.5, 0.55);
      k.rasga('guitarra', 0.5, 0.4, 0.75); k.rasga('guitarra', 1.5, 0.4, 0.75); if (k.con > 1) k.rasga('guitarra', 1.75, 0.2, 0.4, true);
      [[0, 0.9], [0.5, 0.4], [0.75, 0.4], [1, 0.75], [1.5, 0.4], [1.75, 0.4]].forEach(([t, v]) => k.golpe('pandereta', t, v));
    }
    if (k.con > 1) (k.largo === 3 ? [1, 2] : [0.5, 1.5]).forEach((t, i) => k.golpe(i ? 'palmas2' : 'palmas', t, 0.7));
  },
  himno(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 1.9, 0.9); k.nota('bajo', 2, k.bajo(2, 0), 1.9, 0.8);
    [0, 1, 2, 3].forEach((t) => { k.rasga('piano', t, 0.95, t ? 0.5 : 0.7, false, 0); if (t % 2 === 0) k.nota('piano', t, k.bajo(t, 0, 43), 1.9, 0.6); });
    if (k.con > 1 && k.num % 2 === 0) k.golpe('triangulo', 0, 0.45);
  },
  habanera(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 0.72, 1); k.nota('bajo', 0.75, k.bajo(0.75, 1), 0.24, 0.7); k.nota('bajo', 1, k.bajo(1, 0), 0.5, 0.85); k.nota('bajo', 1.5, k.bajo(1.5, 1), 0.48, 0.8);
    k.nota('guitarra', 0, k.bajo(0, 0, 45), 0.8, 0.75); k.arpa('guitarra', 0.75, 0, 0.35, 0.6); k.arpa('guitarra', 1, 2, 0.6, 0.72); k.arpa('guitarra', 1.5, 1, 0.55, 0.66);
    if (k.con) k.rasga('guitarra', 1, 0.45, 0.45);
    if (k.con > 1) [[0, 0.7], [0.75, 0.45], [1, 0.6], [1.5, 0.6]].forEach(([t, v]) => k.golpe('castanuelas', t, v));
  },
  vals(k) {
    const u = k.largo / 3; k.nota('bajo', 0, k.bajo(0, k.num % 2), u * 1.4, 1); k.nota('piano', 0, k.bajo(0, k.num % 2, 45), u, 0.62);
    [1, 2].forEach((q) => { k.rasga('piano', q * u, u * 0.55, q === 1 ? 0.62 : 0.52, false, 0); if (k.con) k.rasga('guitarra', q * u, u * 0.5, 0.45, q === 2); });
    if (k.con > 1 && k.num % 2 === 0) k.golpe('triangulo', 0, 0.35);
  },
  tresillos(k) {
    for (let t = 0; t < 4; t++) { if (t % 2 === 0) { k.nota('bajo', t, k.bajo(t, 0), 1.9, 0.85); k.nota('piano', t, k.bajo(t, 0, 43), 1.6, 0.6); }
      [0, 1, 2].forEach((q) => k.arpa('piano', t + q / 3, t % 2 ? [2, 1, 0][q] : q, 0.6, q ? 0.4 : 0.52)); }
  },
  barcarola(k) {
    k.nota('bajo', 0, k.bajo(0, k.num % 2), 0.7, 0.95); k.nota('guitarra', 0, k.bajo(0, k.num % 2, 45), 0.7, 0.72);
    k.rasga('guitarra', 0.5, 0.35, 0.6); k.rasga('guitarra', 1, 0.35, 0.5, true); if (k.con > 1) k.arpa('guitarra', 1.25, 2, 0.25, 0.45);
  },
  seisocho(k) {
    [0, 1.5].forEach((t, i) => { k.nota('bajo', t, k.bajo(t, i), 0.8, 1); k.nota('guitarra', t, k.bajo(t, i, 45), 0.5, 0.7); k.rasga('guitarra', t + 0.5, 0.35, 0.6); k.rasga('guitarra', t + 1, 0.35, 0.7, true); });
    [[0, 0.8], [1, 0.4], [1.5, 0.7], [2.5, 0.4]].forEach(([t, v]) => k.con && k.golpe('pandereta', t, v)); if (k.con > 1) [0.5, 1, 2, 2.5].forEach((t, i) => k.golpe(i % 2 ? 'palmas2' : 'palmas', t, i % 2 ? 0.7 : 0.45));
  },
  balada(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 1.9, 0.85); k.nota('bajo', 2, k.bajo(2, 0), 1.9, 0.75); k.nota('piano', 0, k.bajo(0, 0, 43), 1.9, 0.6); k.nota('piano', 2, k.bajo(2, 0, 43), 1.9, 0.52);
    [0.5, 1, 1.5, 2.5, 3, 3.5].forEach((t, i) => k.arpa('piano', t, [0, 1, 2][i % 3], 1.1, t % 1 ? 0.42 : 0.5));
  },
  gospel(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 1.9, 0.95); if (k.num % 2) k.nota('bajo', 2, k.bajo(2, 1), 0.9, 0.7); k.nota('piano', 0, k.bajo(0, 0, 43), 1.9, 0.62);
    k.rasga('piano', 0, 1.9, 0.5, false, 0.03); k.rasga('piano', 2, 0.9, 0.55, false, 0.012); if (k.con) k.arpa('piano', 1.5, 2, 0.4, 0.36);
  },
  gospel4(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 1.4, 1); k.nota('bajo', 1.5, k.bajo(1.5, 1), 0.45, 0.6); k.nota('bajo', 2, k.bajo(2, 0), 1.8, 0.85); k.nota('piano', 0, k.bajo(0, 0, 43), 1.5, 0.6);
    [[0, 0.8, 0.5], [1, 0.8, 0.58], [2, 0.8, 0.48], [3, 0.6, 0.58]].forEach(([t, d, v]) => k.rasga('piano', t, d, v, false, 0.01));
    if (k.con) { k.golpe('palmas', 1, 0.7); k.golpe('palmas2', 3, 0.7); }
  },
  dixie(k) {
    k.nota('bajo', 0, k.bajo(0, 0), 1.3, 1); k.nota('bajo', 2, k.pasa(2) ?? k.bajo(2, 1), 1.3, 0.9); k.nota('piano', 0, k.bajo(0, 0, 45), 0.6, 0.55); k.nota('piano', 2, k.bajo(2, 1, 45), 0.6, 0.5);
    [1, 3].forEach((t) => { k.rasga('piano', t, 0.5, 0.62, false, 0); k.rasga('guitarra', t, 0.35, 0.8); }); if (k.con) k.rasga('guitarra', 3.5, 0.2, 0.4, true);
    if (k.con) { k.golpe('palmas', 1, 0.7); k.golpe('palmas2', 3, 0.7); } k.golpe('tambor', 0, 0.4); k.golpe('tambor', 2, 0.32);
  },
};
// La cuerda (o el acordeón) que sostiene los acordes por detrás, y desde cuándo entra
const COLCHON = { nana: ['cuerda', 1], himno: ['cuerda', 0], habanera: ['cuerda', 1], vals: ['cuerda', 1], tresillos: ['cuerda', 0], barcarola: ['cuerda', 2], balada: ['cuerda', 1], gospel: ['cuerda', 1], gospel4: ['cuerda', 2], seisocho: ['acordeon', 2], villancico: ['acordeon', 2] };

export function arreglo(c, sube = 0) {
  const d = desarrolla(c), tr = c.base + sube, l = [], r = azar(c.id.length * 7919 + c.pulso), S = c.compas, seg = 60 / c.pulso;
  const enAcorde = (t) => { let a = d.acordes[0]; for (const x of d.acordes) { if (x.t > t + 1e-6) break; a = x; } return a; };
  const estrofas = [...new Set(d.versos.map((v) => v.estrofa))], ultima = estrofas.length - 1;
  // Cuánta gente toca: el principio más desnudo y el final más lleno. Donde solo tocan los instrumentos, como la estrofa de al lado
  const cuantos = (t) => { let e = 0; for (const v of d.versos) { if (v.t > t + 0.5) break; e = estrofas.indexOf(v.estrofa); } return ultima < 1 ? 1 : e === 0 ? (t < d.versos[0].t ? 1 : 0) : e >= ultima * 0.6 ? 2 : 1; };
  // Lo más grave que da cada instrumento: por debajo, una octava más arriba
  const cabe = (i, n) => (n != null && n < ({ guitarra: 39, bajo: 27 }[i] || 0) ? n + 12 : n);
  const mete = (i, t, n, dur, v, g, ret = 0) => { if (t < d.largo - 1e-6 || g === 'fin') l.push({ t, i, n: cabe(i, n), d: Math.max(0.05, dur), v: v * (0.93 + r() * 0.14), g: g === 'fin' ? 'banda' : g, r: ret + r() * 0.012 }); };
  let voz = null;
  const cogido = new Map(); // el acorde ya colocado de cada momento, para que arpegio y rasgueo usen el mismo
  const puesto = (a) => { if (!cogido.has(a)) { voz = coloca(a, tr, 59, 4, voz); cogido.set(a, voz); } return cogido.get(a); };
  const n0 = c.entra > 0 ? -1 : 0, total = Math.ceil((d.largo - c.entra) / S - 1e-6);
  for (let num = n0; num < total; num++) {
    const ini = c.entra + num * S, con = cuantos(ini), dentro = (t) => ini + t >= -1e-6 && ini + t < d.largo - 1e-6;
    if (num < 0) continue; // la anacrusa va sola, con la melodía
    const k = {
      num, con, largo: S,
      // cual 0: la fundamental; 1: la quinta por debajo o por encima, la que quede más a mano
      bajo: (t, cual, cerca = 35) => { const a = enAcorde(ini + t), f = junto((a.raiz + tr + 120) % 12, cerca); return cual ? junto((a.raiz + a.clase[2] + tr + 120) % 12, f - 2) : f; },
      // Si después cambia el acorde, la nota de paso que lleva hasta él
      pasa: (t) => { const a = enAcorde(ini + t), b = enAcorde(ini + S); if (a === b || a.raiz === b.raiz) return null; const f = junto((b.raiz + tr + 120) % 12, 35); return f + ((((a.raiz - b.raiz) % 12) + 12) % 12 < 6 ? 2 : -1); },
      nota: (i, t, n, dur, v) => dentro(t) && mete(i, ini + t, n, dur, v, 'banda'),
      arpa: (i, t, cual, dur, v) => { if (dentro(t)) mete(i, ini + t, puesto(enAcorde(ini + t))[cual + 1], dur, v, 'banda'); },
      rasga: (i, t, dur, v, arriba = false, paso = 0.011) => { if (!dentro(t)) return; const a = puesto(enAcorde(ini + t)), q = arriba ? a.slice(1).reverse() : i === 'piano' ? a.slice(1) : a; q.forEach((n, x) => mete(i, ini + t, n, dur, v * (arriba ? 0.85 : 1), 'banda', x * paso)); },
      golpe: (i, t, v) => dentro(t) && mete(i, ini + t, null, 0.5, v, 'banda'),
    };
    ESTILOS[c.estilo](k);
  }
  // El colchón: cada acorde entero, atado si se repite
  const col = COLCHON[c.estilo];
  if (col) {
    let antes = null, ata = null;
    for (const a of d.acordes) {
      if (cuantos(a.t) < col[1] || a.t < c.entra - 1e-6) { ata = null; continue; }
      if (ata && ata.nombre === a.nombre && ata.fin - ata.t < S * 2 - 1e-6 && Math.abs(ata.fin - a.t) < 1e-6) { ata.fin = a.t + a.d; ata.l.forEach((x) => { x.d = ata.fin - ata.t; }); continue; }
      antes = coloca(a, tr, 64, 3, antes); const de = l.length; antes.forEach((n) => mete(col[0], a.t, n, a.d, 0.62, 'banda')); ata = { nombre: a.nombre, t: a.t, fin: a.t + a.d, l: l.slice(de) };
    }
  }
  // La melodía: en los solos la toca el instrumento con ganas; en lo que canta ella va debajo, de guía, y se puede quitar
  const flauta = c.guia === 'flauta' ? 12 : 0, solo = c.guia === 'acordeon' && Math.max(...d.guia.map((x) => x.n)) + tr + 12 <= 86 ? 12 : flauta;
  for (const x of d.guia) l.push({ t: x.t, i: c.guia, n: x.n + tr + (x.canta ? flauta : solo), d: x.d * 0.97, v: x.canta ? 0.75 : 0.95, g: x.canta ? 'guia' : 'solo', r: 0 });
  // Para terminar, el acorde de casa, abierto y largo, en el primer tiempo que viene
  const fin = c.entra + Math.ceil((d.largo - c.entra) / S - 1e-6) * S, casa = d.acordes[d.acordes.length - 1], largo = 3.2 / seg, f = junto((casa.raiz + tr + 120) % 12, 35), ult = coloca({ ...casa, clase: casa.clase.slice(0, 3) }, tr, 60, 4, voz);
  mete('bajo', fin, f, largo, 0.95, 'fin'); mete('piano', fin, f + 12, largo, 0.6, 'fin'); ult.forEach((n, x) => { mete(/nana|villancico|habanera|barcarola|seisocho/.test(c.estilo) ? 'guitarra' : 'piano', fin, n, largo, 0.7, 'fin', x * 0.05); });
  mete('guitarra', fin, ult[0] + 24, largo, 0.45, 'fin', 0.24); if (col) ult.slice(1).forEach((n) => mete(col[0], fin, n, largo * 0.8, 0.5, 'fin'));
  l.sort((a, b) => a.t - b.t);
  return { golpes: l, fin, cola: 3.4 / seg };
}
