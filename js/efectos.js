// Efectos de sonido: acertar, fallar, colocar una ficha, ganar monedas y terminar. No hay archivos: se hacen en el móvil con
// los instrumentos de sintes.js, la primera vez que hacen falta. Son cortos y suaves, y se callan en los juegos de música.
import { settings } from './store.js';
import { render } from './sintes.js';
import { altavoz, enciende } from './altavoz.js';
import { enJuegoDeMusica } from './sonido.js';
import { agacha } from './musica-fondo.js';

// Notas: [instrumento, nota, segundo en que entra, fuerza, lo que dura antes de apagarse]
const ACIERTOS = [[76, 81], [77, 82], [79, 84], [81, 86], [83, 88]]; // varios seguidos van subiendo
const SONES = {
  fallo: () => mezcla(.5, [['marimba', 70, 0, .5, .05], ['marimba', 66, .12, .5, .08]], 2200),
  bien: () => mezcla(1.3, [['marimba', 72, 0, .5, .5], ['marimba', 76, .09, .5, .5], ['marimba', 79, .18, .6, .8], ['campanilla', 84, .18, .1, .7]]),
  regular: () => mezcla(.9, [['marimba', 72, 0, .5, .25], ['marimba', 69, .15, .45, .35]], 2600),
  final: () => mezcla(3, [['arpa', 60, 0, .35, 2], ['arpa', 64, .1, .35, 2], ['arpa', 67, .2, .4, 2], ['arpa', 72, .3, .45, 2.2], ['marimba', 72, .3, .3, .8], ['arpa', 76, .44, .45, 2.2], ['arpa', 79, .58, .5, 2.4], ['campanilla', 84, .72, .16, 1.8], ['arpa', 84, .72, .45, 2.2]]),
  ficha, moneda, obra, dado,
};
ACIERTOS.forEach(([a, b], i) => { SONES['acierto' + i] = () => mezcla(.75, [['marimba', a, 0, .5, .16], ['marimba', b, .085, .62, .4], ['campanilla', b, .085, .07, .3]]); });
const FUERZA = { fallo: .24, bien: .26, regular: .22, final: .3, ficha: .2, moneda: .13, acierto: .26, obra: .4, dado: .24 };

const hechos = new Map(), ultimo = {};
let cola = [], racha = 0;

// Notas de la app, sumadas en un solo sonido. corte: hercios a partir de los que se apagan los agudos
function mezcla(seg, notas, corte) {
  const sr = altavoz().sampleRate, x = new Float32Array(Math.round(seg * sr));
  for (const [inst, m, t, v, dura] of notas) {
    const y = render(inst, m, sr), i0 = Math.round(t * sr), off = dura * sr, tau = .06 * sr;
    for (let i = 0; i < y.length && i0 + i < x.length; i++) x[i0 + i] += y[i] * v * (i > off ? Math.exp((off - i) / tau) : 1);
  }
  if (corte) { const k = 1 - Math.exp(-2 * Math.PI * corte / sr); let a = 0; for (let i = 0; i < x.length; i++) { a += k * (x[i] - a); x[i] = a; } }
  return x;
}
// Sonido hecho de parciales que se apagan: [hercios, fuerza, segundos que tarda]
function parciales(seg, P, ataque = .0015) {
  const sr = altavoz().sampleRate, x = new Float32Array(Math.round(seg * sr));
  for (const [f, a, d] of P) for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] += a * Math.min(1, t / ataque) * Math.exp(-t * 5 / d) * Math.sin(2 * Math.PI * f * t); }
  return x;
}
// Golpe de madera, como una ficha en un tablero
function ficha() { return parciales(.16, [[1150, .5, .07], [2300, .25, .035], [430, .45, .11]]); }
// Dado que bota y se para en la mesa: cuatro golpes cada vez más juntos y más flojos
function dado() {
  const sr = altavoz().sampleRate, y = parciales(.09, [[1720, .5, .045], [3100, .28, .025], [820, .4, .06]], .0008), x = new Float32Array(Math.round(.62 * sr));
  [[0, .5], [.2, 1], [.34, .62], [.43, .4], [.49, .22]].forEach(([t, v]) => { const d = Math.round(t * sr); for (let i = 0; i < y.length && d + i < x.length; i++) x[d + i] += y[i] * v; });
  return x;
}
// Tres martillazos sobre madera, al construir en el pueblo
function obra() {
  const sr = altavoz().sampleRate, y = parciales(.3, [[310, .6, .16], [742, .5, .1], [1480, .25, .05], [2650, .12, .025]], .001), x = new Float32Array(Math.round(.85 * sr));
  [[0, .8], [.19, .9], [.38, 1]].forEach(([t, v]) => { const d = Math.round(t * sr); for (let i = 0; i < y.length; i++) x[d + i] += y[i] * v; });
  return x;
}
// Moneda que cae sobre otras: un metal pequeño que da dos toques
function moneda() {
  const sr = altavoz().sampleRate, y = parciales(.42, [[3150, .5, .3], [4270, .4, .34], [5930, .22, .2], [7680, .1, .12]], .0008), x = y.slice(), d = Math.round(.055 * sr);
  for (let i = d; i < x.length; i++) x[i] = x[i] * .45 + y[i - d] * 1.06;
  return x;
}
function buffer(n) {
  let b = hechos.get(n);
  if (!b) {
    const ac = altavoz(), x = SONES[n](), cola = Math.min(x.length, Math.round(.03 * ac.sampleRate)); let max = 0;
    for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
    for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, (x.length - i) / cola) / max;
    b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); hechos.set(n, b);
  }
  return b;
}
function toca(n, fuerza, retraso = 0, tono = 1) {
  const ac = enciende(); if (!ac) return;
  try {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer(n); s.playbackRate.value = tono; g.gain.value = fuerza;
    s.connect(g); g.connect(ac.destination); s.start(ac.currentTime + .004 + retraso / 1000);
  } catch (e) { /* sin sonido */ }
}
const calla = (k) => { const s = settings(); return s.sound === false || !s[k] || document.hidden || enJuegoDeMusica(); };

// Golpecito al colocar una pieza
export function suenaFicha() { if (!calla('fichas')) toca('ficha', FUERZA.ficha, 0, .94 + Math.random() * .12); }
export function suenaDado() { if (!calla('fichas')) toca('dado', FUERZA.dado, 0, .96 + Math.random() * .08); }
// Pide un efecto: 'acierto', 'fallo', 'bien', 'regular' (cómo ha ido una partida), 'final' u 'obra'. retraso: milisegundos.
// En una misma jugada pueden pedirse muchos a la vez (uno por casilla): se juntan y suena uno solo
export function efecto(tipo, { retraso = 0 } = {}) {
  if (calla('efectos')) return;
  if (!cola.length) setTimeout(reparte, 0);
  cola.push([tipo, retraso]);
}
function reparte() {
  const c = cola, hay = (t) => c.filter((x) => x[0] === t), ya = performance.now(), hace = (t) => ya - (ultimo[t] ?? -1e9); cola = [];
  const ok = hay('acierto'), mal = hay('fallo'), fin = hay('final')[0], res = hay('bien')[0] || hay('regular')[0];
  const e = fin || res || (ok.length || mal.length ? (ok.length >= mal.length ? ok : mal)[0] : c[0]);
  if (hace('final') < 1600 && !fin) return;
  // El resultado de una partida no repite lo que acaba de sonar al responder
  if (e === res && Math.min(hace('acierto'), hace('fallo'), hace('bien')) < 1400) return;
  const [tipo, retraso] = e;
  if (hace(tipo) < 160 || (tipo === 'acierto' && hace('bien') < 900)) return;
  racha = tipo === 'acierto' && hace('acierto') < 1500 ? Math.min(racha + 1, ACIERTOS.length - 1) : 0;
  ultimo[tipo] = ya + retraso;
  agacha(tipo === 'final' ? 2.4 : .9);
  toca(tipo === 'acierto' ? 'acierto' + racha : tipo, FUERZA[tipo], retraso);
}
// Monedas que caen una a una, a la vez que se ven
export function suenanMonedas(n, quietas) {
  if (calla('efectos')) return;
  for (let k = 0; k < n; k++) toca('moneda', FUERZA.moneda * (1 - k * .06), (quietas ? 60 : 490) + k * 110, 1 + ((k * 2) % 5 - 2) * .025); // caen en coinRain(), en js/anim.js
}
// Una palabra que no vale, una jugada que no se puede: el tablero tiembla (clase «shake»)
if (typeof document !== 'undefined') document.addEventListener('animationstart', (e) => { if (e.animationName.startsWith('shake')) efecto('fallo'); });
export const dbg = { SONES, FUERZA, buffer }; // para las pruebas automáticas y las muestras
