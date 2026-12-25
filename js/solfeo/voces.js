// El sonido de la Sala de música: lecciones, partituras y juegos. Es el único sitio que toca notas grabadas.
// Hay cinco instrumentos (INSTRUMENTOS). Los que tienen familia dan a cada cuerda el suyo: en el coro cantan sopranos,
// contraltos, tenores y bajos distintos; en la cuerda y el viento, violines, violas, violonchelos… Las notas seguidas van unidas.
// Las lecciones y los juegos suenan con uno (lo().timbreLec) y las partituras, con otro (lo().timbre).
// musica/solfeo/<archivo>.bin: [largo de la cabecera][cabecera en JSON][mp3…]; los hace tools/instrumentos
// cabecera.n: de cada nota grabada, [cuerda, nota midi, principio y final del trozo que se repite (0, no se repite), largo]
import { begin, contexto, mezcla as salida, screen, at, now } from '../sonido.js';
import { lo } from './almacen.js';

// quien: qué grabación toca cada cuerda. vol: para que todos suenen igual de fuerte. ata y suelta: lo que tardan en entrar y en apagarse.
// liga: las notas seguidas se unen. sala: cuánto eco. antes: cuánto se adelanta, porque tarda en oírse la entrada
export const INSTRUMENTOS = {
  coro: { nombre: 'Coro', pie: 'Voces de verdad, distintas para cada cuerda', archivo: 'coro-2', quien: { S: 'S', A: 'A', T: 'T', B: 'B' }, vol: 1, ata: 0.07, suelta: 0.085, liga: 0.075, sala: 0.42, antes: 0.035, escurre: 0.35 },
  piano: { nombre: 'Piano', pie: 'El que mejor marca cada entrada', archivo: 'piano-2', vol: 0.95, ata: 0.002, suelta: 0.09, liga: 0, sala: 0.1, antes: 0 },
  organo: { nombre: 'Órgano', pie: 'De iglesia, con registros suaves', archivo: 'organo-2', vol: 0.78, ata: 0.025, suelta: 0.07, liga: 0, sala: 0.5, antes: 0.015 },
  cuerda: { nombre: 'Cuerda', pie: 'Violines, violas y violonchelos', archivo: 'cuerda-2', quien: { S: 'S', A: 'A', T: 'B', B: 'B' }, vol: 0.88, ata: 0.05, suelta: 0.1, liga: 0.08, corte: 0.05, sala: 0.3, antes: 0.04, escurre: 0.12 },
  viento: { nombre: 'Viento', pie: 'Flauta, clarinete y fagot', archivo: 'viento-2', quien: { S: 'S', A: 'A', T: 'A', B: 'B' }, vol: 1.25, ata: 0.02, suelta: 0.06, liga: 0.05, sala: 0.28, antes: 0.015, escurre: 0 },
};
const CUERDA = { soprano: 'S', mezzo: 'A', contralto: 'A', tenor: 'T', hombres: 'T', bajo: 'B' };
// Sin decir quién canta, es la contralto, salvo que la nota no sea de su voz
const deQuien = (c, m) => CUERDA[c] || (m < 48 ? 'B' : m < 53 ? 'T' : m > 77 ? 'S' : 'A');
const cualEs = (n, serie) => (INSTRUMENTOS[n] ? n : serie);
export const deLecciones = () => cualEs(lo().timbreLec, 'piano');
export const dePartituras = () => cualEs(lo().timbre, 'coro');

// ---- Las grabaciones ----
const bancos = {};   // instrumento -> { pide: Promise, notas: [{ c, m, a, z, x (mp3), b (AudioBuffer), ini }] }
async function trae(nombre) {
  const r = await fetch(`musica/solfeo/${INSTRUMENTOS[nombre].archivo}.bin`); if (!r.ok) throw new Error('red');
  const b = await r.arrayBuffer(), k = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k)));
  let p = 4 + k; return h.n.map(([c, m, a, z, n]) => { const x = b.slice(p, p + n); p += n; return { c, m, a, z, x, b: null, ini: 0, pide: null }; });
}
function banco(nombre) {
  const k = bancos[nombre] || (bancos[nombre] = { notas: null, pide: null });
  if (!k.pide) k.pide = trae(nombre).then((l) => { k.notas = l; }).catch((e) => { k.pide = null; throw e; });
  return k.pide;
}
// Se decodifican solo las que hacen falta: todas a la vez ocuparían unos 160 MB de memoria
const abre = (g) => g.pide || (g.pide = contexto().decodeAudioData(g.x.slice(0)).then((s) => { g.ini = g.z ? 0 : entrada(s); g.b = s; }).catch((e) => { g.pide = null; throw e; }));
// Dónde empieza a sonar de verdad (un mp3 puede traer un poco de silencio delante)
function entrada(s) {
  const d = s.getChannelData(0); let mx = 0; for (let i = 0; i < d.length; i += 7) mx = Math.max(mx, Math.abs(d[i]));
  let i = 0; while (i < d.length && Math.abs(d[i]) < mx * 0.02) i++;
  return Math.min(0.08, Math.max(0, i / s.sampleRate - 0.002));
}
// La grabación que toca una nota: la más cercana de su cuerda; si le queda a más de una tercera, la más cercana de cualquiera
const cerca = (l, m) => l.reduce((a, g) => (!a || Math.abs(g.m - m) < Math.abs(a.m - m) ? g : a), null);
function cual(nombre, c, m) {
  const q = INSTRUMENTOS[nombre].quien, l = bancos[nombre].notas, g = cerca(l.filter((x) => x.c === (q ? q[c] : 'X')), m);
  return g && Math.abs(g.m - m) <= 4 ? g : cerca(l, m);
}
export const hay = (nombre = deLecciones()) => !!(bancos[nombre] && bancos[nombre].notas);

// Deja listo un instrumento (sin decir cuál, el de las lecciones). notas: [[cuerda, midi]…], las que van a sonar; sin ellas, las de la contralto.
// Las demás se preparan al pedirlas, y la primera vez pueden entrar un pelo tarde
export async function carga(nombre = null, notas = null) {
  nombre = cualEs(nombre, deLecciones()); if (!begin()) throw new Error('sin sonido');
  await banco(nombre);
  await Promise.all((notas ? [...new Set(notas.map(([c, m]) => cual(nombre, deQuien(c, m), m)))] : bancos[nombre].notas.filter((g) => g.c === 'A' || g.c === 'X')).map(abre));
}
// Al cambiar de instrumento, se olvida lo preparado de los demás (el archivo se queda)
export function soloQuedan(l) { for (const [n, k] of Object.entries(bancos)) if (!l.includes(n)) for (const g of k.notas || []) { g.b = g.pide = null; } }

// ---- La sala: un eco corto y oscuro, igual para todos, que los sitúa en el mismo sitio ----
let mesa = null;
function sala(ac) {
  const s = 1.9, r = ac.sampleRate, n = Math.round(s * r), b = ac.createBuffer(2, n, r);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / r, k = 0.5 * Math.exp(-t * 2.2) + 0.05; lp += k * (Math.random() * 2 - 1 - lp); // los agudos se apagan antes
      d[i] = t < 0.018 ? 0 : lp * Math.exp(-t * 3.1) * Math.min(1, (t - 0.018) / 0.03);
    }
  }
  return b;
}
export function mezcla() {
  const ac = contexto(); if (mesa && mesa.ac === ac) return mesa.en;
  const en = ac.createGain(), c = ac.createConvolver(), eco = ac.createGain();
  c.buffer = sala(ac); eco.gain.value = 0.3; en.connect(salida()); en.connect(c); c.connect(eco); eco.connect(salida());
  mesa = { ac, en, eco, de: '' }; return en;
}
function ponSala(nombre) { if (mesa.de === nombre) return; mesa.de = nombre; mesa.eco.gain.setTargetAtTime(INSTRUMENTOS[nombre].sala, contexto().currentTime, 0.05); }

// ---- Las notas ----
const suena = new Set();
let ultimas = new Map(), tanda = 0;  // de cada voz, su última nota: para unirlas
const ids = new WeakMap(); let nid = 0;
const idDe = (o) => { if (!ids.has(o)) ids.set(o, ++nid); return ids.get(o); };
const VOLUMEN = 1.5;

// Una nota. d: cuánto se sostiene, en segundos. timbre: el instrumento (sin él, el de las lecciones). cuerda: quién canta (soprano, contralto…).
// acorde: varias notas a la vez de la misma voz, que no se unen. acompana: el piano que va con el coro, que no decide el eco
// Devuelve { hasta(t) }, para cambiar cuándo acaba mientras suena (al ir más deprisa o más despacio). Si aún se está preparando, nada
export function nota(m, o) {
  const { t, d, timbre = null, vol = 1, sale = mezcla(), cuerda = null, acorde = false, acompana = false } = o, ac = contexto(), c = deQuien(cuerda, m);
  let nombre = cualEs(timbre, deLecciones());
  if (!hay(nombre)) { banco(nombre).catch(() => {}); nombre = Object.keys(bancos).find(hay); if (!nombre) return; } // aún no ha llegado: suena otro
  const I = INSTRUMENTOS[nombre], g = cual(nombre, c, m);
  if (!g.b) { const mia = tanda; abre(g).then(() => { if (mia === tanda && t + d > ac.currentTime + 0.1) nota(m, { ...o, timbre: nombre }); }).catch(() => {}); return; }
  if (!acompana) ponSala(nombre);
  const voz = idDe(sale) + c + nombre, a = ultimas.get(voz), sigue = I.liga && !acorde && a && Math.abs(a.fin - t) < 0.07 && a.t < t - 0.05, une = sigue && a.m !== m;
  const s = ac.createBufferSource(), v = ac.createGain(), r = 2 ** ((m - g.m) / 12), T = Math.max(ac.currentTime + 0.003, t - (une ? I.liga / 2 : I.antes));
  s.buffer = g.b; s.playbackRate.value = r;
  let ini = g.ini;
  if (g.z) {
    s.loop = true; s.loopStart = g.a; s.loopEnd = g.z;
    // Unida a la anterior, entra ya en la parte sostenida, cada vez por un sitio; el coro, siempre
    if (une || nombre === 'coro') ini = g.a + Math.random() * (g.z - g.a) * 0.8;
  }
  if (sigue && a.m === m) { const q = Math.max(ac.currentTime, a.fin - (I.corte || 0.09), a.libre); a.v.gain.cancelScheduledValues(q); a.v.gain.setTargetAtTime(0, q, 0.03); a.corta = true; }
  if (une && I.escurre) { const de = Math.max(-0.9, Math.min(0.9, (a.m - m) * I.escurre)); s.playbackRate.setValueAtTime(r * 2 ** (de / 12), T); s.playbackRate.setTargetAtTime(r, T + 0.012, 0.022); }
  const ata = une ? I.liga : I.ata, V = vol * I.vol * VOLUMEN;
  if (nombre === 'piano') { v.gain.setValueAtTime(V, T); } else { v.gain.setValueAtTime(0, T); v.gain.setValueCurveAtTime(CURVA.map((x) => x * V), T, ata); }
  const fin = Math.max(T + ata + 0.01, t + d), tau = Math.min(I.suelta, 0.03 + d * 0.15);
  v.gain.setTargetAtTime(0, fin, tau);
  s.connect(v); v.connect(sale); s.start(T, ini); s.stop(fin + tau * 7);
  const x = { s, v }; suena.add(x); s.onended = () => { suena.delete(x); v.disconnect(); };
  const yo = { v, m, t, fin: t + d, libre: T + ata + 0.005 }; if (!acorde) ultimas.set(voz, yo);
  return { hasta(q) {
    if (!suena.has(x) || yo.corta || yo.fin < ac.currentTime + 0.02) return; // ya se apaga, o la siguiente ya la ha cortado
    const z = Math.max(q, ac.currentTime + 0.01, yo.libre); yo.fin = z;
    v.gain.cancelScheduledValues(Math.max(ac.currentTime, yo.libre)); v.gain.setTargetAtTime(0, z, tau); s.stop(z + tau * 7);
  } };
}
const CURVA = Array.from({ length: 24 }, (_, i) => Math.sin((i / 23) * Math.PI / 2));

// El golpe del compás, como una claqueta de madera. El primero de cada compás, más agudo
export function golpe(t, fuerte, vol = 1, sale = salida()) {
  const ac = contexto(), o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(fuerte ? 1500 : 1050, t); o.frequency.exponentialRampToValueAtTime(fuerte ? 1100 : 780, t + 0.05);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
  o.connect(g); g.connect(sale); o.start(t); o.stop(t + 0.09);
  const x = { s: o, v: g }; suena.add(x); o.onended = () => { suena.delete(x); g.disconnect(); };
}
export function calla() {
  const ac = contexto(); if (!ac) return; const t = ac.currentTime;
  for (const { s, v } of suena) { try { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, 0.02); s.stop(t + 0.15); } catch (e) { /* ya había terminado */ } }
  suena.clear(); ultimas = new Map(); tanda++;
}
export { begin, contexto, screen, at, now };
