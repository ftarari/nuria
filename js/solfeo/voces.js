// El sonido de las partituras y de las lecciones: un coro («ah») con un toque de piano al empezar cada nota, para que se oiga bien
// la entrada, o solo el piano. Son notas grabadas, una de cada tres; las de en medio salen de la más cercana.
// musica/solfeo/coro-1.bin y piano-1.bin: [cuántas] y, de cada una, [nota midi, largo] y su mp3. Los hace tools/lector/sonidos.py
import { begin, contexto, mezcla, screen, at, now } from '../sonido.js';

// Lo que se desvía cada nota grabada, en centésimas de semitono: se corrige al tocarla. El piano ya está en su sitio
const DESVIO = {
  coro: { 40: -20, 43: -10, 46: -17, 49: -34, 52: -29, 55: -26, 58: -12, 61: -23, 64: -12, 67: 5, 70: -2, 73: -24, 76: -1, 79: -13, 82: -16 },
};
const bancos = {};    // instrumento -> Promise de [{ m, b }]
const CORTE = 0.012;  // lo que tarda en empezar un mp3 decodificado, si el navegador no lo quita

async function trae(nombre) {
  const ac = begin(); if (!ac) throw new Error('sin sonido');
  const r = await fetch(`musica/solfeo/${nombre}-1.bin`); if (!r.ok) throw new Error('red');
  const b = await r.arrayBuffer(), v = new DataView(b), n = v.getUint32(0, true);
  let p = 4 + n * 8;
  const l = [];
  for (let i = 0; i < n; i++) { const m = v.getUint32(4 + i * 8, true), k = v.getUint32(8 + i * 8, true); l.push([m, b.slice(p, p + k)]); p += k; }
  return Promise.all(l.map(async ([m, x]) => { const s = await ac.decodeAudioData(x); return { m, ini: entrada(s), b: nombre === 'coro' ? sinCortes(s, ac) : s }; }));
}
export const prepara = (nombres = ['coro', 'piano']) => Promise.all(nombres.map((n) => bancos[n] || (bancos[n] = trae(n).catch((e) => { delete bancos[n]; throw e; }))));
const listos = {};
export async function carga() { const [c, p] = await prepara(); listos.coro = c; listos.piano = p; }

// Dónde empieza a sonar de verdad
function entrada(s) {
  const d = s.getChannelData(0); let mx = 0; for (let i = 0; i < d.length; i += 7) mx = Math.max(mx, Math.abs(d[i]));
  let i = 0; while (i < d.length && Math.abs(d[i]) < mx * 0.02) i++;
  return Math.min(0.08, Math.max(0, i / s.sampleRate - 0.002)) || CORTE * 0;
}
// Para sostener una nota larga se repite un trozo de la mitad. Su final se funde con lo que hay justo antes de su principio
const DE = 1.1, A = 2.7, FUNDE = 0.35;
function sinCortes(s, ac) {
  const o = ac.createBuffer(s.numberOfChannels, s.length, s.sampleRate), r = s.sampleRate, a = Math.round(DE * r), z = Math.min(s.length - 1, Math.round(A * r)), f = Math.round(FUNDE * r);
  for (let c = 0; c < s.numberOfChannels; c++) {
    const x = s.getChannelData(c), y = o.getChannelData(c); y.set(x);
    for (let i = 0; i < f; i++) { const k = (i / f) * Math.PI / 2; y[z - f + i] = x[z - f + i] * Math.cos(k) + x[a - f + i] * Math.sin(k); }
  }
  return o;
}

const suena = new Set();
function una(banco, m, { t, d, vol, sale, sueltaEn }) {
  const ac = contexto(), g = listos[banco].reduce((a, x) => (Math.abs(x.m - m) < Math.abs(a.m - m) ? x : a));
  const s = ac.createBufferSource(), v = ac.createGain();
  s.buffer = g.b; s.playbackRate.value = 2 ** ((m - g.m - ((DESVIO[banco] || {})[g.m] || 0) / 100) / 12);
  if (banco === 'coro') { s.loop = true; s.loopStart = DE; s.loopEnd = Math.min(g.b.duration - 0.01, A); }
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + 0.012);
  v.gain.setTargetAtTime(0, t + Math.max(0.05, d), sueltaEn);
  s.connect(v); v.connect(sale); s.start(t, g.ini); s.stop(t + d + sueltaEn * 7);
  const x = { s, v }; suena.add(x); s.onended = () => { suena.delete(x); v.disconnect(); };
}
// Una nota de coro o de piano. d: cuánto se sostiene, en segundos
export function nota(m, { t, d, timbre = 'coro', vol = 1, sale = mezcla() }) {
  if (timbre === 'piano') una('piano', m, { t, d: Math.min(d, 2.9), vol: 5.2 * vol, sale, sueltaEn: 0.09 });
  else {
    una('coro', m, { t, d: Math.max(0.09, d - 0.05), vol: 4.2 * vol, sale, sueltaEn: 0.06 });
    una('piano', m, { t, d: Math.min(d, 0.5), vol: 1.9 * vol, sale, sueltaEn: 0.16 });
  }
}
// El golpe del compás, como una claqueta de madera. El primero de cada compás, más agudo
export function golpe(t, fuerte, vol = 1, sale = mezcla()) {
  const ac = contexto(), o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(fuerte ? 1500 : 1050, t); o.frequency.exponentialRampToValueAtTime(fuerte ? 1100 : 780, t + 0.05);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
  o.connect(g); g.connect(sale); o.start(t); o.stop(t + 0.09);
  const x = { s: o, v: g }; suena.add(x); o.onended = () => { suena.delete(x); g.disconnect(); };
}
export function calla() {
  const ac = contexto(); if (!ac) return; const t = ac.currentTime;
  for (const { s, v } of suena) { try { v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(0, t, 0.02); s.stop(t + 0.15); } catch (e) { /* ya había terminado */ } }
  suena.clear();
}
export { begin, contexto, screen, at, now, mezcla };
