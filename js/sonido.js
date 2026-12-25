// Reproducción del sonido (Web Audio). Las notas se sintetizan en el móvil (ver sintes.js),
// se guardan en memoria y se programan con el reloj de audio para que suenen a tiempo.
import { esMia, sonido } from './mio.js';
import { render, INSTR } from './sintes.js';
import { settings } from './store.js';
import { calla } from './musica-fondo.js';

let AC = null, bus = null, master = null;
const buffers = new Map();   // «instrumento:nota» -> AudioBuffer
const live = new Set();      // fuentes sonando
let timers = [];
let gen = 0;                 // se incrementa al parar: las secuencias en curso se cancelan
let activeScreen = false;    // hay un juego de música en pantalla
export function screen(on) { activeScreen = on; }
export const enJuegoDeMusica = () => activeScreen;

// Mientras suene algo de aquí, o haya un juego de música en pantalla, la música de fondo se calla
let vela = 0;
function callaFondo() {
  calla('juego', true);
  if (vela) return;
  let quieto = 0;
  vela = setInterval(() => { quieto = activeScreen || live.size || timers.length ? 0 : quieto + 1; if (quieto > 3) sueltaFondo(); }, 1000);
}
function sueltaFondo() { clearInterval(vela); vela = 0; calla('juego', false); }

export const soundOn = () => settings().sound !== false;
export const audioAvailable = () => typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);

// Respuesta al impulso para una reverberación de sala pequeña (ruido con caída exponencial)
function impulse(ac, secs = 1.5, decay = 3) {
  const n = Math.round(secs * ac.sampleRate), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; lp += 0.35 * (r - lp); d[i] = lp * Math.pow(1 - i / n, decay) * (i < 0.004 * ac.sampleRate ? 0 : 1); }
  }
  return b;
}

// Crea (o reanuda) el contexto de audio. Llamar desde un toque: los navegadores lo exigen.
export function begin() {
  if (!audioAvailable()) return null;
  callaFondo();
  if (!AC) {
    // En iPhone, que suene aunque el interruptor de silencio esté puesto (es un juego de música elegido a propósito)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const Ctor = window.AudioContext || window.webkitAudioContext;
    AC = new Ctor({ latencyHint: 'interactive' });
    master = AC.createGain(); master.gain.value = 0.9;
    const comp = AC.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
    bus = AC.createGain(); bus.gain.value = 0.8;
    const rev = AC.createConvolver(); rev.buffer = impulse(AC, 1.4, 3.2);
    const wet = AC.createGain(); wet.gain.value = 0.16;
    bus.connect(master); bus.connect(rev); rev.connect(wet); wet.connect(master);
    master.connect(comp); comp.connect(AC.destination);
  }
  if (AC.state !== 'running') AC.resume().catch(() => {});
  // Truco para iOS antiguos: una muestra en silencio desbloquea la salida
  try { const s = AC.createBufferSource(); s.buffer = AC.createBuffer(1, 1, AC.sampleRate); s.connect(AC.destination); s.start(0); } catch (e) {}
  return AC;
}
export const contexto = () => AC;
export const mezcla = () => bus; // donde se conecta lo que no pasa por play() (js/solfeo/voces.js)
export const now = () => (AC ? AC.currentTime : 0);
export const running = () => !!AC && AC.state === 'running';
// Si el aparato no da salida (auriculares a medio conectar, altavoz ocupado…), el reloj del audio no se mueve y lo que se programa no
// llega a sonar. siNoAnda(fn): llama a fn si, unos segundos después de pedir que suene algo, sigue quieto. No se da antes por perdido:
// unos auriculares sin cable tardan en despertar
export const SIN_SONIDO = 'No sale sonido. Mira los auriculares o el altavoz.';
export function siNoAnda(fn, seg = 4) { const t = now(); setTimeout(() => { if (AC && now() === t && !document.hidden) fn(); }, seg * 1000); }

// Al salir de una pantalla con sonido: silencio y se libera el audio del móvil
export function end() {
  activeScreen = false;
  stopAll(); sueltaFondo();
  if (AC && AC.state === 'running') AC.suspend().catch(() => {});
  try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {}
}

if (typeof document !== 'undefined') {
  // Al salir a otra aplicación el sonido se congela y sigue al volver (las partidas no se rompen)
  document.addEventListener('visibilitychange', () => {
    if (!AC) return;
    if (document.hidden) AC.suspend().catch(() => {});
    else if (activeScreen) AC.resume().catch(() => {});
  });
  // Si el sistema suspendió el audio (llamada, otra app), el siguiente toque lo reanuda
  document.addEventListener('pointerdown', () => { if (AC && AC.state === 'suspended' && activeScreen) AC.resume().catch(() => {}); }, true);
}

const key = (inst, m) => inst + ':' + (m ?? '');
function bufferFor(inst, m) {
  const k = key(inst, m);
  let b = buffers.get(k);
  if (b) return b;
  const ac = AC || begin();
  const x = render(inst, m, ac.sampleRate);
  b = ac.createBuffer(1, x.length, ac.sampleRate);
  b.copyToChannel ? b.copyToChannel(x, 0) : b.getChannelData(0).set(x);
  buffers.set(k, b);
  if (buffers.size > 160) buffers.delete(buffers.keys().next().value);
  return b;
}

// Prepara de antemano las notas que se van a usar, sin bloquear la pantalla
export async function prepare(list) {
  if (!AC) begin();
  if (!AC) return;
  for (const [inst, m] of list) {
    if (buffers.has(key(inst, m))) continue;
    bufferFor(inst, m);
    await new Promise((r) => setTimeout(r, 0));
  }
}

// Una nota. at: tiempo del reloj de audio (0 = ya). dur: cuándo se apaga (s). ring: deja sonar (campanas)
export function play(inst, m, { at = 0, dur = 0.8, vel = 0.85, pan = 0, ring = false } = {}) {
  const ac = AC || begin();
  if (!ac) return 0;
  callaFondo();
  const t = Math.max(ac.currentTime + 0.005, at || 0);
  const src = ac.createBufferSource();
  src.buffer = bufferFor(inst, m);
  const g = ac.createGain();
  g.gain.setValueAtTime(vel, t);
  const sustain = INSTR[inst]?.sustain;
  const len = src.buffer.duration;
  if (!ring) {
    // Apagado: amortiguador del piano, mano sobre la cuerda o fin del soplo
    const off = t + Math.min(dur, len - 0.1);
    const tau = INSTR[inst]?.tau || (sustain ? 0.06 : inst === 'guitarra' || inst === 'arpa' ? 0.18 : 0.12);
    g.gain.setTargetAtTime(0, off, tau);
  }
  let node = src;
  node.connect(g);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(bus); }
  else g.connect(bus);
  src.start(t);
  src.stop(t + len);
  const rec = { src, g };
  live.add(rec);
  src.onended = () => live.delete(rec);
  return t;
}

// Llama a fn cuando suene el instante t del reloj de audio (para iluminar la tecla a la vez)
export function at(t, fn) {
  const lat = AC ? (AC.outputLatency || AC.baseLatency || 0) : 0;
  const ms = Math.max(0, (t - now() + lat) * 1000);
  const g = gen;
  const id = setTimeout(() => { timers = timers.filter((x) => x !== id); if (g === gen) fn(); }, ms);
  timers.push(id);
  return id;
}

// Secuencia: [{ inst, m, t (s desde el inicio), d (s), vel, ring }]. onNote(i, ev) al sonar cada una.
// Devuelve una promesa que se cumple con true al terminar o con false si se ha parado antes.
export function seq(events, { onNote, onOff, lead = 0.12, tail = 0.15 } = {}) {
  const ac = AC || begin();
  if (!ac || !events.length) return Promise.resolve(true);
  const g = gen;
  const t0 = ac.currentTime + lead;
  let last = 0;
  events.forEach((ev, i) => {
    const t = t0 + ev.t;
    play(ev.inst, ev.m, { at: t, dur: ev.d, vel: ev.vel ?? 0.85, ring: ev.ring, pan: ev.pan || 0 });
    if (onNote) at(t, () => onNote(i, ev));
    if (onOff) at(t + Math.max(0.08, ev.d * 0.9), () => onOff(i, ev));
    last = Math.max(last, ev.t + ev.d);
  });
  return new Promise((res) => { at(t0 + last + tail, () => res(true)); const chk = setInterval(() => { if (g !== gen) { clearInterval(chk); res(false); } }, 120); at(t0 + last + tail + 0.01, () => clearInterval(chk)); });
}

// ---------- Grabaciones (audio/*.mp3) ----------
// Se descargan una vez y el service worker las guarda aparte (caché «nuria-audio»), así que luego suenan sin conexión.
const clips = new Map();     // id -> AudioBuffer
const MAX_CLIPS = 12;        // cada una ocupa hasta 4 MB de memoria ya descomprimida (en estéreo)
const clipUrl = (id) => `audio/${id}.mp3`;
async function loadClip(id) {
  if (clips.has(id)) return;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  try {
    let data;
    if (esMia(id)) data = await sonido(id); // de «Lo mío»: está guardada en el móvil
    else {
      const r = await fetch(clipUrl(id), { signal: ctl.signal });
      if (!r.ok) throw new Error('audio ' + r.status);
      data = await r.arrayBuffer();
    }
    const b = await new Promise((ok, ko) => { const x = AC.decodeAudioData(data, ok, ko); if (x && x.catch) x.catch(ko); });
    clips.set(id, b);
  } finally { clearTimeout(timer); }
}
// Carga las grabaciones de una partida. Devuelve las que no se han podido cargar (sin conexión, por ejemplo)
export async function prepareClips(ids) {
  if (!AC) begin();
  if (!AC) return [...ids];
  for (const k of [...clips.keys()]) if (clips.size + ids.length > MAX_CLIPS && !ids.includes(k)) clips.delete(k);
  const bad = [], queue = [...new Set(ids)];
  const worker = async () => { for (let id; (id = queue.shift());) { try { await loadClip(id); } catch (e) { bad.push(id); } } };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return bad;
}
// Suena una grabación. Promesa: true si llega al final, false si se para antes
export function clip(id, { vel = 1 } = {}) {
  const ac = AC || begin(), b = clips.get(id);
  if (!ac || !b) return Promise.resolve(true);
  callaFondo();
  const g = gen, src = ac.createBufferSource(), v = ac.createGain();
  src.buffer = b; v.gain.value = vel;
  src.connect(v); v.connect(master); // sin la reverberación: la sala ya está en el disco
  const rec = { src, g: v };
  live.add(rec);
  return new Promise((res) => { src.onended = () => { live.delete(rec); res(g === gen); }; src.start(ac.currentTime + 0.01); });
}
// De estas grabaciones, las que ya están guardadas en el móvil
export async function savedClips(ids) {
  try {
    const c = await caches.open('nuria-audio'), have = new Set((await c.keys()).map((r) => r.url.split('/').pop()));
    return ids.filter((id) => have.has(id + '.mp3'));
  } catch (e) { return []; }
}
// Descarga con calma las demás, para poder jugar otro día sin conexión. No lo hace si el móvil pide ahorrar datos.
// `ids` son todas las que hay: las que quedaran de versiones anteriores se borran.
let saving = false;
export async function saveClips(ids) {
  if (saving || typeof caches === 'undefined' || navigator.connection?.saveData || !navigator.serviceWorker?.controller) return;
  saving = true;
  try {
    const c = await caches.open('nuria-audio'), valen = new Set(ids.map((id) => id + '.mp3'));
    for (const r of await c.keys()) if (!valen.has(r.url.split('/').pop())) await c.delete(r);
    for (const id of ids) {
      if (await caches.match(clipUrl(id))) continue;
      const r = await fetch(clipUrl(id), { priority: 'low' });
      if (!r.ok) break;
      await r.arrayBuffer();
      await new Promise((ok) => setTimeout(ok, 250));
    }
  } catch (e) {} // sin conexión: se seguirá otro día
  saving = false;
}

// Silencio inmediato (con un fundido muy corto para que no chasquee)
export function stopAll() {
  gen++;
  for (const id of timers) clearTimeout(id);
  timers = [];
  if (!AC) return;
  const t = AC.currentTime;
  for (const r of live) { try { r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, 0.015); r.src.stop(t + 0.1); } catch (e) {} }
  live.clear();
}
export const generation = () => gen;
