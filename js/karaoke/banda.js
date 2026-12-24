// Toca el acompañamiento de las canciones de serie (js/karaoke/arreglo.js) con notas grabadas, en cualquier tono y velocidad.
// musica/karaoke/banda-1.bin: [largo de la cabecera][cabecera][mp3…]; lo hace tools/karaoke/banda.py. Solo se descomprimen los instrumentos que hacen falta.
import { begin, contexto, mezcla } from '../sonido.js';
import { render, PERC } from '../sintes.js';
import { arreglo } from './arreglo.js';

// Cuánto pesa cada instrumento en la mezcla y cuánto tarda en apagarse al soltarlo
const PESO = { guitarra: 0.88, bajo: 0.95, piano: 0.75, cuerda: 0.34, acordeon: 0.28, clarinete: 1.8, flauta: 1.45, pandereta: 0.18, palmas: 0.26, palmas2: 0.26, castanuelas: 0.24, tambor: 0.45, triangulo: 0.1 };
const GUIA = { acordeon: 1.5 };
const SUELTA = { guitarra: 0.12, bajo: 0.07, piano: 0.12, cuerda: 0.22, acordeon: 0.06, clarinete: 0.05, flauta: 0.06 };
const LADO = { guitarra: -0.28, piano: 0.24, cuerda: 0.1, pandereta: 0.35, palmas: -0.3, palmas2: 0.3, castanuelas: 0.3 };
export const fuerza = (c) => 1.35 * ({ nana: 1.3, balada: 1.25, tresillos: 1.2, barcarola: 1.1 }[c.estilo] || 1);
const SOSTIENE = new Set(['cuerda', 'acordeon', 'clarinete', 'flauta']);
const DE = 1, A = 2.5, FUNDE = 0.4; // el trozo que se repite para sostener una nota larga, en segundos

let archivo = null;
const notas = {}; // instrumento -> Promise de [{ m, vol, b, ini }]
async function baja() {
  const r = await fetch('musica/karaoke/banda-1.bin'); if (!r.ok) throw new Error('red');
  const b = await r.arrayBuffer(), k = new DataView(b).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k)));
  let p = 4 + k; return cab.n.map(([i, m, vol, n]) => { const x = { i, m, vol, de: p, n }; p += n; return x; }).map((x) => ({ ...x, mp3: b.slice(x.de, x.de + x.n) }));
}
// El final del trozo que se repite se funde con lo que hay justo antes de su principio: así no se nota la vuelta
function sinCortes(s, ac) {
  const o = ac.createBuffer(s.numberOfChannels, s.length, s.sampleRate), r = s.sampleRate, a = Math.round(DE * r), z = Math.round(A * r), f = Math.round(FUNDE * r);
  for (let c = 0; c < s.numberOfChannels; c++) {
    const x = s.getChannelData(c), y = o.getChannelData(c); y.set(x); if (x.length < z) continue;
    for (let i = 0; i < f; i++) { const q = (i / f) * Math.PI / 2; y[z - f + i] = x[z - f + i] * Math.cos(q) + x[a - f + i] * Math.sin(q); }
  }
  return o;
}
// Dónde empieza a sonar de verdad: los mp3 llevan un poco de silencio delante
function entrada(s) { const d = s.getChannelData(0); let mx = 0; for (let i = 0; i < d.length; i += 7) mx = Math.max(mx, Math.abs(d[i])); let i = 0; while (i < d.length && Math.abs(d[i]) < mx * 0.03) i++; return Math.min(0.08, Math.max(0, i / s.sampleRate - 0.002)); }
async function trae(inst, ac) {
  if (PERC[inst]) { const x = render(inst, null, ac.sampleRate), b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); return [{ m: null, vol: 1, b, ini: 0 }]; }
  archivo = archivo || baja().catch((e) => { archivo = null; throw e; });
  return Promise.all((await archivo).filter((x) => x.i === inst).map(async (x) => { const s = await ac.decodeAudioData(x.mp3.slice(0)); return { m: x.m, vol: x.vol, ini: entrada(s), b: SOSTIENE.has(inst) ? sinCortes(s, ac) : s }; }));
}
const listos = {};
export const prepara = (insts, ac = begin()) => Promise.all(insts.map((i) => notas[i] || (notas[i] = trae(i, ac).then((l) => (listos[i] = l)).catch((e) => { delete notas[i]; throw e; }))));
export const instrumentos = (c) => [...new Set(arreglo(c).golpes.map((g) => g.i))];

// Un golpe del arreglo en el instante t; seg: segundos que dura una negra. Devuelve cómo callarlo
export function suena(ac, g, t, seg, sale) {
  const l = listos[g.i]; if (!l) return null;
  const x = g.n == null ? l[0] : l.reduce((a, b) => (Math.abs(b.m - g.n) < Math.abs(a.m - g.n) ? b : a)), s = ac.createBufferSource(), v = ac.createGain(), d = g.d * seg, sost = SOSTIENE.has(g.i);
  s.buffer = x.b; if (g.n != null) s.playbackRate.value = 2 ** ((g.n - x.m) / 12);
  const vol = g.v * x.vol * (g.g !== 'banda' && GUIA[g.i] ? GUIA[g.i] : PESO[g.i]), ata = g.i === 'cuerda' ? Math.min(0.18, d * 0.3) : sost ? 0.03 : 0.004;
  if (sost && d > 2) { s.loop = true; s.loopStart = DE; s.loopEnd = A; }
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + ata);
  let fin = t + x.b.duration;
  if (g.n != null) { const q = SUELTA[g.i]; v.gain.setTargetAtTime(0, t + Math.max(ata, d), q); fin = t + d + q * 7; }
  s.connect(v); if (LADO[g.i] && g.g === 'banda' && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = LADO[g.i]; v.connect(p); p.connect(sale); } else v.connect(sale);
  s.start(t, x.ini); s.stop(fin);
  return { s, v, t, fin };
}

// Toca una canción. vols: { banda, guia } de 0 a 1. Los instantes de la canción van en negras
export function tocadora(c, { tono = 0, vel = 1, vols = {} } = {}) {
  let alFin = null;
  let ar = arreglo(c, tono), ac = null, gr = null, reloj = 0, i = 0, p0 = 0, t0 = 0, va = false, ha = 0, vivos = new Set();
  const seg = () => 60 / (c.pulso * vel), en = (t) => p0 + (t - t0) / seg(), cuando = (p) => t0 + (p - p0) * seg(), VOL = { banda: 1, guia: 0.75, ...vols };
  // El oído nota el volumen por escalones iguales: el mando va al cuadrado. Las canciones más desnudas suben un poco
  const curva = (x) => x * x * fuerza(c);
  function monta() {
    ac = begin(); if (!ac || gr) return; gr = {};
    for (const n of ['banda', 'solo', 'guia']) { gr[n] = ac.createGain(); gr[n].gain.value = curva(n === 'guia' ? VOL.guia : VOL.banda); gr[n].connect(mezcla()); }
  }
  const indice = (p) => { let a = 0; while (a < ar.golpes.length && ar.golpes[a].t < p - 1e-6) a++; return a; };
  function calla(q = 0.05) { const t = ac ? ac.currentTime : 0; for (const x of vivos) { try { x.v.gain.cancelScheduledValues(t); x.v.gain.setTargetAtTime(0, t, q / 3); x.s.stop(t + q * 2); } catch (e) { /* ya había acabado */ } } vivos.clear(); }
  function mira() {
    const t = ac.currentTime, tope = en(t + (document.hidden ? 1.2 : 0.3));
    for (const x of vivos) if (x.fin < t) vivos.delete(x);
    while (i < ar.golpes.length && ar.golpes[i].t < tope) { const g = ar.golpes[i++], x = suena(ac, g, Math.max(t + 0.002, cuando(g.t) + g.r), seg(), gr[g.g]); if (x) vivos.add(x); }
    if (en(t) > ar.fin + ar.cola * 0.8) { para(); ha = 0; if (alFin) alFin(); }
  }
  function desde(p, falta = 0.12) { calla(); p0 = p; t0 = ac.currentTime + falta; i = indice(p); if (!reloj) reloj = setInterval(mira, 60); mira(); }
  function para() { if (!va) return; ha = Math.max(0, en(ac.currentTime)); va = false; clearInterval(reloj); reloj = 0; calla(); }
  const yo = {
    largo: ar.fin,
    carga: () => { monta(); return prepara(instrumentos(c)); },
    suena: () => va,
    toca(p = ha) { monta(); va = true; desde(p); },
    para, alFin(f) { alFin = f; },
    salta(p) { ha = p; if (va) desde(p); },
    // Por dónde va lo que se está oyendo ahora mismo, contando lo que tarda en salir por el altavoz
    ahora: () => (va ? en(ac.currentTime - (ac.outputLatency || ac.baseLatency || 0)) : ha),
    // El instante del reloj del audio en que se oye cada momento, para comparar con el micrófono
    instante: (p) => cuando(p), seg,
    // Al cambiar de tono o de velocidad la canción sigue por donde iba, sin perder el compás
    tono(n) { tono = n; const p = va ? en(ac.currentTime + 0.06) : 0; ar = arreglo(c, n); if (va) desde(p, 0.06); },
    vel(x) { const p = va ? en(ac.currentTime + 0.06) : 0; vel = x; if (va) desde(p, 0.06); },
    vol(n, x) { VOL[n] = x; if (!gr) return; for (const k of n === 'banda' ? ['banda', 'solo'] : [n]) gr[k].gain.setTargetAtTime(curva(x), ac.currentTime, 0.03); },
    suelta() { para(); if (gr) for (const k in gr) gr[k].disconnect(); gr = null; },
  };
  return yo;
}
