// Lo que Nuria puede dar a cantar al coro del pueblo, además de los villancicos de la app: las partituras que tenga en su Sala de música y
// sus grabaciones. Qué se canta y en qué orden, en js/coro/programa.js. Todo se lee de este dispositivo. Una partitura queda con la misma forma que en js/coro/partitura.js, en segundos.
import { OBRAS } from '../solfeo/obras.js';
import { lista, xmlDe, lo } from '../solfeo/almacen.js';
import { normaliza, musica, lee } from '../solfeo/obra.js';
import { pide, puede, descomprime, suelta as sueltaTaller } from '../solfeo/taller.js';
import { begin, mezcla } from '../sonido.js';
import * as Piano from '../piano/almacen.js';

const deSerie = () => OBRAS.map((o) => ({ id: o.id, titulo: o.titulo, de: o.autor }));
// Las suyas primero, tal como están en la Sala de música, y detrás las que trae la app
export async function partituras() { if (!puede()) return []; return [...(await lista()).map((f) => ({ id: f.id, titulo: f.titulo, de: f.autor || '', suya: true })), ...deSerie()]; }

export { sueltaTaller };

const hechas = new Map();
export function dePartitura(id) {
  if (!hechas.has(id)) { if (hechas.size > 3) hechas.delete(hechas.keys().next().value); hechas.set(id, prepara(id).catch((e) => { hechas.delete(id); throw e; })); }
  return hechas.get(id);
}
let turno = Promise.resolve();
async function prepara(id) {
  const serie = OBRAS.find((o) => o.id === id), ficha = serie ? { ...serie, autor: serie.autor, voz: (lo().obras || {})[id] } : (await lista()).find((f) => f.id === id); if (!ficha) throw new Error('no está');
  const xml = serie ? await descomprime(`musica/solfeo/obras/${serie.archivo}.bin`) : await xmlDe(id); if (!xml) throw new Error('no está');
  const o = normaliza(xml);
  // Los tiempos los da quien la dibuja, con sus repeticiones y sus ligaduras. De una en una: guarda solo la última que se le da
  const una = turno.then(async () => { await pide('pon', { clave: 'coro-' + id, xml: o.xml, ancho: 900, escala: 30, compases: 1 }); return pide('tiempos'); }); turno = una.catch(() => {});
  const mus = musica(await una, o.tempo), voces = o.voces.map((v) => ({ clase: v.clase, nombre: v.nombre, notas: [] }));
  mus.notas.sort((a, b) => a.a - b.a || b.m - a.m); const visto = new Map();
  // Las unidas por una ligadura son una sola: la que llega ligada alarga la anterior
  const atadas = new Set([...lee(o.xml).querySelectorAll('note[id]')].filter((n) => n.querySelector('tie[type="stop"], tied[type="stop"]')).map((n) => n.getAttribute('id')));
  for (const n of mus.notas) {
    const l = voces[n.v].notas; if (atadas.has(n.id)) { const q = l.slice(-12).reverse().find((x) => x.n === n.m && Math.abs(x.t + x.d - n.a) < 0.06); if (q) { q.d = n.z - q.t; continue; } }
    const k = `${n.v}:${n.a.toFixed(3)}`, x = { t: n.a, d: n.z - n.a, n: n.m, id: n.id }; if (visto.has(k)) visto.get(k).ac = x.ac = true; else visto.set(k, x); l.push(x);
  }
  for (const v of voces) v.notas.forEach((n, i) => { const s = v.notas[i + 1]; if (!s || s.t - n.t - n.d > 0.05) n.fin = true; }); // ahí se respira
  let mia = ficha.voz != null && voces[ficha.voz] ? ficha.voz : voces.findIndex((v) => v.clase === 'contralto'); if (mia < 0) mia = voces.findIndex((v) => v.clase === 'mezzo');
  if (mia < 0 || voces[mia].clase === 'piano') mia = voces.findIndex((v) => v.clase !== 'piano');
  const golpes = []; for (const c of mus.compases) { const [n, d] = o.pulsos[c.i] || [4, 4], k = d === 8 && n % 3 === 0 && n > 3 ? n / 3 : n; for (let q = 0; q < k; q++) golpes.push(c.a + (c.z - c.a) * q / k); }
  return { id, titulo: ficha.titulo, de: ficha.autor || '', idioma: '', pulso: 60, versos: letra(o.xml, voces, mia), voces, mia, cola: 2.6, golpes, largo: mus.fin };
}

// La letra, si la partitura la lleva: la de su voz y, donde no tenga, la de la que más tenga. Cada vez que se repite un trozo, la estrofa siguiente
function letra(xml, voces, mia) {
  const S = new Map();
  for (const n of lee(xml).querySelectorAll('note[id]')) {
    const l = [...n.children].filter((x) => x.tagName === 'lyric' && x.querySelector('text')).sort((a, b) => (parseInt(a.getAttribute('number'), 10) || 1) - (parseInt(b.getAttribute('number'), 10) || 1));
    if (l.length) S.set(n.getAttribute('id'), l.map((x) => { const y = x.querySelector('syllabic'); return { txt: [...x.querySelectorAll('text')].map((z) => z.textContent.trim()).join(' '), sigue: !!y && /begin|middle/.test(y.textContent) }; }));
  }
  const cuantas = (v) => (v.clase === 'piano' ? 0 : v.notas.filter((n) => S.has(n.id)).length), otra = voces.reduce((a, v) => (cuantas(v) > cuantas(a) ? v : a), voces[mia]), suya = renglones(voces[mia].notas, S);
  if (otra === voces[mia]) return suya;
  return [...suya, ...renglones(otra.notas, S).filter((v) => !suya.some((x) => v.t < x.t + x.d - 0.1 && v.t + v.d > x.t + 0.1))].sort((a, b) => a.t - b.t);
}
function renglones(notas, S) {
  const veces = new Map(), V = []; let v = null, fin = 0;
  for (const n of notas) {
    const k = veces.get(n.id) || 0, l = S.get(n.id), u = v && v.sil[v.sil.length - 1]; veces.set(n.id, k + 1);
    if (!l) { if (u && !n.ac && n.t - fin < 0.05 && n.t + n.d - u.t < 4) { u.d = n.t + n.d - u.t; u.n++; v.d = n.t + n.d - v.t; fin = n.t + n.d; } continue; } // la sílaba se alarga
    const s = l[Math.min(k, l.length - 1)];
    if (!v || (!u.sigue && (n.t - fin > 0.45 || v.texto.length > 30 || (v.texto.length > 12 && /[.,;:!?]\s*$/.test(v.texto)))) || n.t - fin > 2) { v = { t: n.t, d: 0, texto: '', estrofa: 0, sil: [] }; V.push(v); }
    const t = s.txt + (s.sigue ? '' : ' '); v.sil.push({ t: n.t, d: n.d, txt: t, n: 1, sigue: s.sigue }); v.texto += t; v.d = n.t + n.d - v.t; fin = n.t + n.d;
  }
  return V;
}

// ---------- Sus grabaciones ----------
// Están con la música del piano bar (js/piano/almacen.js), apuntadas con «coro»: así pasan solas a sus otros dispositivos y no se guardan dos veces
export async function grabaciones() { await Piano.carga(); return Piano.canciones().filter((f) => f.coro).map((f) => ({ id: f.id, titulo: f.titulo, de: f.autor || '', dur: f.dur })); }
export const caben = () => Piano.disponible();
export async function otras() { await Piano.carga(); return Piano.canciones().filter((f) => !f.coro).map((f) => ({ id: f.id, titulo: f.titulo, de: f.autor || '', dur: f.dur })); }
export const apunta = (ids, si = true) => Piano.apunta(ids, { coro: si ? 1 : 0 });
// Abre el selector de archivos y apunta lo que se elija. Devuelve lo mismo que Piano.elige, o null si no se elige nada. Hay que llamarla desde un toque
export async function anade() { const r = await Piano.elige(); if (r) await apunta([...r.nuevas, ...r.repetidas]); return r; }
export const alCambiar = (f) => Piano.alCambiar(f);

// Una grabación con los mismos mandos que js/coro/canto.js. No tiene partitura: ni letra ni voces que destacar
// lejos: se oye en la plaza, y sitio() dice cómo, según dónde se esté. Va por la mezcla de la app, porque en el iPhone el volumen de un <audio> no se puede bajar
export function crearGrabacion(id, { vol = 1, lejos = false } = {}) {
  const f = Piano.cancion(id) || {}, a = new Audio(); let url = '', va = false, ha = 0, alFin = null, alFallo = null, suelto = false, nivel = vol, G = null; a.preload = 'auto';
  const pon = (lado = 0, hz = 18000) => {
    const v = Math.max(0, Math.min(1, (f.vol || 0.5) * 1.6 * nivel)); if (!G) { a.volume = lejos ? 0 : v; return; } a.volume = 1;
    const t = G.ac.currentTime; G.vol.gain.setTargetAtTime(v, t, 0.25); G.corte.frequency.setTargetAtTime(Math.min(hz, G.ac.sampleRate * 0.45), t, 0.2); if (G.lado) G.lado.pan.setTargetAtTime(lado, t, 0.2);
  };
  function monta() {
    const ac = begin(); if (!ac) throw new Error('sin sonido'); const de = ac.createMediaElementSource(a), g = ac.createGain(), corte = ac.createBiquadFilter(), lado = ac.createStereoPanner ? ac.createStereoPanner() : null; g.gain.value = 0; corte.type = 'lowpass'; corte.Q.value = 0.4;
    de.connect(g); g.connect(corte); if (lado) { corte.connect(lado); lado.connect(mezcla()); } else corte.connect(mezcla()); G = { ac, vol: g, corte, lado, L: [de, g, corte, lado].filter(Boolean) };
  }
  a.addEventListener('ended', () => { va = false; ha = 0; if (alFin) alFin(); });
  return {
    P: { id, titulo: f.titulo, de: f.autor || '', pulso: 60, versos: [], voces: [], largo: f.dur || 0, golpe: 0.8, entra: 0 }, get largo() { return Number.isFinite(a.duration) && a.duration ? a.duration : f.dur || 0; }, seg: 1, acompana: false,
    async carga() { const b = await Piano.audio(id); if (suelto) return; url = URL.createObjectURL(b); a.src = url; if (lejos) monta(); pon(); await new Promise((ok, mal) => { a.addEventListener('canplay', ok, { once: true }); a.addEventListener('error', () => mal(new Error('formato')), { once: true }); a.load(); }); },
    suena: () => va, toca(p = ha) { if (suelto) return; va = true; if (Math.abs(a.currentTime - p) > 0.3) a.currentTime = p; a.play().catch((e) => { va = false; if (alFallo && !suelto && e.name !== 'AbortError') alFallo(); }); }, para() { if (!va) return; ha = a.currentTime; va = false; a.pause(); },
    alFin(g) { alFin = g; }, alFallo(g) { alFallo = g; }, salta(p) { ha = p; a.currentTime = p; }, ahora: () => (va ? a.currentTime : ha), destaca() {}, banda() {}, sitio(v, lado, hz) { nivel = v; pon(lado, hz); },
    suelta() { suelto = true; a.pause(); a.removeAttribute('src'); a.load(); if (url) URL.revokeObjectURL(url); url = ''; if (G) G.L.forEach((x) => x.disconnect()); G = null; },
  };
}
