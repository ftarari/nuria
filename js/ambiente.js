// El sonido del pueblo. Desde arriba, el río, los pájaros, las campanas y la vida de lo construido; al pasear, además, los vecinos.
// Los sonidos van en dos paquetes (ambiente/*.bin) que se piden la primera vez que hacen falta. Qué suena y cuánto se decide en
// js/ambiente-mezcla.js; de quién es cada grabación está en tools/ambiente/CREDITOS.md.
// Dentro de un edificio la calle se queda fuera y suena lo del sitio: a qué suena cada uno, en js/ambiente-sitios.js. Sus sonidos van
// sueltos (sonidos/*.bin) y se bajan la primera vez que se entra. Aquí llevan delante «d:» para distinguirlos de los de la calle.
import { get } from './store.js';
import { PUEBLO, VOCES, CHARLAS, MARGEN } from './ambiente-lista.js';
import { mapa, mezcla, donde } from './ambiente-mezcla.js';
import { VOZ } from './gente-vecinos.js';
import { fuerza, seOye, alDejar } from './ambiente-volumen.js';
import { CLIPS, CABECERA } from './ambiente-sitios-lista.js';
import { interior } from './ambiente-sitios.js';
import { SALUDO } from './gente-tarjeta.js';
import { crearBanda } from './ambiente-banda.js';
import { crearSonidoCampo } from './temas/sonido-campo.js';
import { anexo } from './anexos.js';

const U = 10, PASO = 250, al = (a, b) => a + Math.random() * (b - a), una = (l) => l[Math.floor(Math.random() * l.length)], lim = (x, a, b) => Math.max(a, Math.min(b, x));

// La hora del pueblo, según la luz elegida
const hora = () => { const l = get('puebloLuz', 'auto'), d = new Date(); return l === 'noche' ? 23 : l === 'manana' ? 8.8 : l === 'tarde' ? 13.5 : l === 'atardecer' ? 20 : d.getHours() + d.getMinutes() / 60; };

// ---------------- Paquetes ----------------
const paquetes = {};
const paquete = (n) => (paquetes[n] = paquetes[n] || fetch(`ambiente/${n}.bin`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); }).catch((e) => { delete paquetes[n]; throw e; }));
// Se descomprime a menos muestras por segundo que las del aparato: ocupa la mitad de memoria y ninguno de estos sonidos tiene más
async function descomprime(ac, datos, hz) {
  const pide = (c, d) => new Promise((si, no) => { const p = c.decodeAudioData(d, si, no); if (p && p.catch) p.catch(no); }), O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  try { return await pide(new O(1, 1, hz), datos.slice(0)); } catch (e) { return pide(ac, datos); }
}

const SUELTOS = { // archivos, volumen y, si salen de un sitio, de cuál
  mirlo: [['mirlo1', 'mirlo2', 'mirlo3'], 0.42], verdecillo: [['verdecillo1', 'verdecillo2'], 0.26], gorriones: [['gorriones'], 0.4], tortola: [['tortola'], 0.36], golondrina: [['golondrina1', 'golondrina2'], 0.3],
  vencejo: [['vencejo1', 'vencejo2'], 0.24], ruisenor: [['ruisenor'], 0.34], carabo: [['carabo'], 0.36], perro: [['perro1', 'perro2'], 0.16], ciguena: [['ciguena'], 0.4, 'nidos'],
  gallo: [['gallo1', 'gallo2', 'gallo3'], 0.34, 'gallinas'], oveja: [['oveja1', 'oveja2', 'oveja3', 'cabra'], 0.32, 'rebano'],
};

// ---------------- Voces ----------------
// Las que trae un añadido (js/anexos.js), que no van en el paquete: sus claves son x0, x1…
const aparte = (n) => { const a = anexo(); return a && a.voz ? a.voz(n) : null; };
const FICHA = (p) => (p.mio && p.mio.f) || p.ficha || {}, EDAD = (p) => { const e = FICHA(p).edad; return e == null ? 1 : e; }, HOMBRE = (p) => FICHA(p).hombre > 0.5;
// La voz de cada uno, siempre la misma, y con ella su acento: h2, hb, m2, ma y n2 sesean y las demás no (tools/ambiente/voces.json).
// Los vecinos fijos la tienen escrita junto a su ficha. Los personajes creados en la app solo usan las que tienen grabadas sus frases
const LAS = { h: ['h1', 'h2', 'h3'], m: ['m1', 'm2', 'm3'], hm: ['ha', 'hb'], mm: ['ma', 'mb'] }, LAS_MIAS = { h: ['h1', 'h2'], m: ['m2', 'm3'], hm: ['ha'], mm: ['ma'] };
export function voz(p) {
  if (p.voz) return p.voz; if (!p.mio && VOZ[p.n]) return (p.voz = VOZ[p.n]);
  const e = EDAD(p), s = HOMBRE(p) ? 'h' : 'm', k = Math.abs(p.n || 0); if (e < (p.mio ? 0.35 : 0.5)) return (p.voz = s === 'h' ? 'n1' : 'n2');
  const l = (p.mio ? LAS_MIAS : LAS)[e > 1.6 ? s + 'm' : s]; return (p.voz = l[k % l.length]);
}

// vista(): lo que se ve (oye(), en js/pueblo3d.js) · saludo(): «Buenos días», «Buenas tardes»…
export function crearAmbiente({ vista, saludo }) {
  let ac = null, sale = null, calle = null, sala = null, fiesta = null, partido = null, eco = null, nave = null, reloj = 0, vivo = true, andaba = false, oido = null, plano = null, planoDe = null, mudo = false, banda = null, campo = null;
  let yo = null, antes = '', entro = 0; // el sitio en el que se está (interior(), en js/ambiente-sitios.js), cuál era y cuándo se entró
  const fondos = new Map(), clips = new Map(), sonando = new Set(), listo = {}, charlas = new Map(), dichas = [];

  // ---------- salida ----------
  function enciende() {
    if (ac || !vivo || !(window.AudioContext || window.webkitAudioContext)) return;
    // En iPhone: respeta el interruptor de silencio y no corta la música que se esté oyendo
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* no lo tiene */ }
    try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'balanced' }); } catch (e) { return; }
    const tope = ac.createDynamicsCompressor(); tope.threshold.value = -10; tope.knee.value = 8; tope.ratio.value = 10; tope.attack.value = 0.004; tope.release.value = 0.2;
    sale = ac.createGain(); sale.gain.value = 0; sale.connect(tope); tope.connect(ac.destination);
    // Cuatro caminos hasta la salida: la calle, que se apaga al entrar en un sitio; la sala, que es lo de dentro; y la música de la fiesta y el partido,
    // que según dónde se esté son de fuera o de dentro
    calle = camino(1); sala = camino(0); fiesta = camino(1); partido = camino(1); nave = null;
    // Un poco de calle alrededor de las voces y de los sonidos sueltos: rebotes cortos en las fachadas
    const n = Math.round(ac.sampleRate * 0.55), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let s = 0; for (let i = Math.round(ac.sampleRate * 0.012); i < n; i++) { s += 0.45 * (Math.random() * 2 - 1 - s); x[i] = s * Math.exp((-i / ac.sampleRate) * 11); } }
    eco = ac.createConvolver(); eco.buffer = b; const m = ac.createGain(); m.gain.value = 0.55; eco.connect(m); m.connect(calle.g);
    if (ac.state !== 'running') ac.resume().catch(() => {});
    sube(1.6);
  }
  const camino = (v) => { const g = ac.createGain(), f = ac.createBiquadFilter(); g.gain.value = v; f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.4; g.connect(f); f.connect(sale); return { g, f }; };
  const abre = (c, v, hz, s) => { const t = ac.currentTime; c.g.gain.setTargetAtTime(v, t, s); c.f.frequency.setTargetAtTime(Math.min(hz, ac.sampleRate * 0.45), t, s); };
  // El eco de una sala: seg, lo que tarda en apagarse. Los agudos se van antes que los graves, y cuanto mayor es, más tarda en volver el primer rebote
  function resuena(seg) {
    if (nave && nave.seg === seg) return; const hz = ac.sampleRate, n = Math.round(hz * Math.min(seg * 0.85, 2.8)), b = ac.createBuffer(2, n, hz), ini = Math.round(hz * Math.min(0.028, 0.006 + seg * 0.008));
    for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let s = 0, a = 1, d = 1; const ka = Math.exp(-6.9 / (hz * seg * 0.42)), kd = Math.exp(-6.9 / (hz * seg)); for (let i = ini; i < n; i++) { const r = Math.random() * 2 - 1; s += 0.16 * (r - s); a *= ka; d *= kd; x[i] = (r - s) * 0.5 * a + s * 1.5 * d; } }
    if (nave) { const v = nave; v.g.gain.setTargetAtTime(0, ac.currentTime, 0.2); setTimeout(() => { v.c.disconnect(); v.g.disconnect(); }, 1500); }
    const c = ac.createConvolver(), g = ac.createGain(); c.buffer = b; g.gain.value = 0.9; c.connect(g); g.connect(sala.g); nave = { seg, c, g };
  }
  const sube = (s = 0.4) => { if (ac) { const t = ac.currentTime; sale.gain.cancelScheduledValues(t); sale.gain.setTargetAtTime(fuerza() * 0.9, t, s / 3); } };
  const despierta = () => { if (ac && ac.state !== 'running' && !document.hidden && fuerza()) ac.resume().catch(() => {}); };
  const alVer = () => { if (!ac) return; if (document.hidden) { calla(); ac.suspend().catch(() => {}); } else despierta(); };

  // ---------- sonidos ----------
  function trae(p, n) { // de qué paquete y cuál. Se guardan los últimos ya descomprimidos
    let q = clips.get(n); if (q) { q.t = performance.now(); return q.b; }
    if (n.startsWith('d:')) { const k = n.slice(2), c = CLIPS[k]; q = { t: performance.now(), b: fetch(`sonidos/${k}-${c[0]}.bin`).then((r) => { if (!r.ok) throw new Error(`${k}: ${r.status}`); return r.arrayBuffer(); }).then((b) => descomprime(ac, b.slice(CABECERA), c[2] ? 24000 : 32000)) }; clips.set(n, q); q.b.catch(() => clips.delete(n)); return q.b; }
    const suya = p === 'voces' && !VOCES[n] && aparte(n); if (suya) { q = { t: performance.now(), b: descomprime(ac, suya, 24000) }; clips.set(n, q); q.b.catch(() => clips.delete(n)); return q.b; }
    const [de, largo] = (p === 'voces' ? VOCES : PUEBLO)[n]; q = { t: performance.now(), b: paquete(p).then((b) => descomprime(ac, b.slice(de, de + largo), p === 'voces' ? 24000 : 32000)) }; clips.set(n, q); q.b.catch(() => clips.delete(n)); return q.b;
  }
  function limpia() { const T = performance.now(); for (const [n, q] of clips) if (T - q.t > 45000 && !fondos.has(n)) clips.delete(n); }
  const lado = (pan) => { if (!ac.createStereoPanner) { const g = ac.createGain(); return { nodo: g, pan: null }; } const p = ac.createStereoPanner(); p.pan.value = lim(pan, -1, 1); return { nodo: p, pan: p.pan }; };

  // Un fondo suena dos veces a la vez, desde puntos distintos de la grabación: una a cada lado. Con una sola pista se oye ancho
  const ANCHO = { rio: 0.75, arroyo: 0.35, fuente: 0.25, coche: 0.12, viento: 0.9, amanecer: 0.75, dia: 0.75, grillos: 0.85, grillo: 0.2, chicharras: 0.8, ranas: 0.4, gente: 0.6, mercado: 0.35, ninos: 0.35, gallinas: 0.25, rebano: 0.45 };
  const dentro = (n) => n.startsWith('d:'), ancho = (n) => ANCHO[n] ?? 0.55, sinred = {};
  async function empieza(n) {
    if (sinred[n] > performance.now()) return; const f = { n, g: null, L: [], v: 0, t: 0, pan: 0 }; fondos.set(n, f);
    try {
      const b = await trae('pueblo', n); if (!vivo || !ac || fondos.get(n) !== f) return; const dur = dentro(n) ? CLIPS[n.slice(2)][1] : PUEBLO[n][2]; f.g = ac.createGain(); f.g.gain.value = 0; f.g.connect((n === 'd:grada' ? partido : dentro(n) ? sala : calle).g); const ini = Math.random() * dur;
      for (const s of [-1, 1]) { const src = ac.createBufferSource(), l = lado(f.pan + s * ancho(n)); src.buffer = b; src.loop = true; src.loopStart = MARGEN; src.loopEnd = MARGEN + dur; src.playbackRate.value = 1 + s * 0.008; src.connect(l.nodo); l.nodo.connect(f.g); src.start(0, MARGEN + ((ini + (s > 0 ? dur * 0.47 : 0)) % dur)); f.L.push({ src, pan: l.pan, s }); }
    } catch (e) { fondos.delete(n); sinred[n] = performance.now() + 20000; } // sin conexión: se vuelve a pedir al rato
  }
  function acaba(f) { for (const { src } of f.L) try { src.stop(); } catch (e) { /* ya parado */ } if (f.g) f.g.disconnect(); fondos.delete(f.n); }

  // Un sonido que se oye una vez. sitio(): [volumen, lado, hercios], que se vuelve a mirar mientras dura. por: el camino por el que sale; hueco: cuánto eco
  async function toca(p, n, sitio, { rate = 1, hueco = 0.3, por = calle } = {}) {
    let b; try { b = await trae(p, n); } catch (e) { return null; } if (!vivo || !ac || ac.state !== 'running') return null;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), q = sitio(), l = lado(q[1]), e = ac.createGain(); f.type = 'lowpass'; f.frequency.value = q[2]; g.gain.value = q[0]; e.gain.value = hueco;
    src.buffer = b; src.playbackRate.value = rate; src.connect(f); f.connect(g); g.connect(l.nodo); l.nodo.connect(por.g); g.connect(e); e.connect(por === sala && nave ? nave.c : eco);
    const s = { src, f, g, l, sitio, p, n, dur: b.duration / rate, corta(t = 0.12) { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, t); try { src.stop(ac.currentTime + t * 5); } catch (x) { /* ya parado */ } } };
    sonando.add(s); src.onended = () => { sonando.delete(s); g.disconnect(); e.disconnect(); l.nodo.disconnect(); }; src.start(); return s;
  }

  // ---------- los vecinos ----------
  // Los de dentro de un edificio llevan sus propias medidas: donde(), en js/visitas/visitas.js, dice dónde caen en el pueblo. Desde otra sala se les oye menos
  const lugar = (p) => (p.interior ? (oido.v.sitio && oido.v.sitio.donde(p)) || [oido.o.x, oido.o.z, null] : [p.x, p.z]);
  const cerca = (p) => { const s = lugar(p); if (p.interior && oido.v.sitio && s[2] !== oido.v.sitio.sala) { const [g, l] = suelta1(p, s); return [g * 0.3, l, 1100]; } return suelta1(p, s); };
  const suelta1 = (p, s) => { const q = donde(oido.o, s[0], s[1]), g = q.d > 26 ? 0 : (1.6 / Math.max(1.6, q.d)) ** 1.15 * (1 - q.tras * 0.25); return [g * 1.15, q.pan * 0.85, lim(11000 * Math.exp(-q.d / 16) * (1 - q.tras * 0.4), 900, 11000)]; };
  // Por dónde sale la voz de alguien y con cuánto eco: el de su sala o el de la calle
  const boca = (p) => (p.interior && yo ? { por: sala, hueco: yo.f.eco[1] * 0.45 } : { hueco: 0.16 });
  const FIESTA = new Set(['baila', 'palmas', 'guitarra', 'canta']); // estos no están de charla
  let turno = 0, ultimo = 0, calma = 0; // ultimo: cuándo se dijo el último saludo · calma: hasta cuándo no empieza otra charla
  const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });
  // Lo que se dice al tocar a alguien. claves: saludos («dias», «adios_v»…) y frases de los personajes propios («p:3»)
  async function habla(p, claves) {
    if (!ac || !fuerza()) return; const v = voz(p), yo = ++turno; if (p.corro) calla(p.corro); ultimo = performance.now();
    for (const k of claves) { const n = k.startsWith('p:') ? `p_${v}_${k.slice(2)}` : `s_${v}_${k}`; if ((!VOCES[n] && !aparte(n)) || yo !== turno) continue; const s = await toca('voces', n, () => (oido && oido.o.pie ? cerca(p) : [0.7, 0, 9000]), boca(p)); if (!s) return; await espera(s.dur * 1000 + 60); }
  }
  const trozo = () => SALUDO[saludo()];
  function saluda(p, nuevo) { // al cruzarse, sin que nadie lo toque
    const T = performance.now(); if (T - ultimo < 4500 || Math.hypot(p.x - oido.o.x, p.z - oido.o.z) > 9) return; ultimo = T;
    const v = voz(p), k = trozo(), o = [k, k, nuevo ? `${k}_v` : 'buenas', nuevo ? 'adios_v' : 'luego', 'buenas'].filter((x) => VOCES[`s_${v}_${x}`]); if (aparte(`s_${v}_x0`)) o.push('x0', 'x1', 'x0', 'x1', 'x0', 'x1'); if (o.length) toca('voces', `s_${v}_${una(o)}`, () => cerca(p), { hueco: 0.16 });
  }
  // Una charla: cada frase sale de quien la dice, que es quien mueve las manos (guion, en js/gente.js)
  const vale = (c) => { const m = oido.mes, h = { dias: 'm', tardes: 't', noches: 'n' }[trozo()], d = new Date().getDate(); return (!c.mes || c.mes.includes(m)) && (!c.hora || c.hora.includes(h)) && (!c.desde || d >= c.desde) && (!c.hasta || d <= c.hasta) && (!c.si || c.si.some((b) => plano.hay.has(b))); };
  function elige(M) {
    const R = []; for (const c of CHARLAS) { if (!vale(c)) continue; c.d.forEach(([a, b], g) => { for (const p of M) if (voz(p) === a) for (const q of M) if (q !== p && voz(q) === b) { const k = dichas.lastIndexOf(c.id); R.push([(k < 0 ? -1000 : k) + Math.random() * 8, c, p, q, g]); } }); }
    if (!R.length) return null; R.sort((x, y) => x[0] - y[0]); return R[0];
  }
  async function charla(c, M) {
    const e = elige(M); if (!e) return void charlas.set(c, { sig: performance.now() + 20000 }); const [, t, a, b, g] = e, frase = (i) => `c_${t.id}_${g}_${i}`, van = [...Array(t.n).keys()], S = { t, corta: false, s: null, sig: Infinity }; charlas.set(c, S); dichas.push(t.id); if (dichas.length > 60) dichas.shift();
    const total = van.reduce((s, i) => s + VOCES[frase(i)][2] + 0.6, 0); if (c.dur != null) c.dur = Math.max(c.dur, c.en + total + 1.5);
    try { await Promise.all(van.map((i) => trae('voces', frase(i)))); } catch (x) { S.sig = performance.now() + 30000; return; }
    for (let i = 0; i < t.n && !S.corta && vivo; i++) {
      const p = i % 2 ? b : a; S.s = await toca('voces', frase(i), () => cerca(p), boca(p)); if (!S.s) break; if (c.M) c.guion = [c.M.indexOf(p), S.s.dur + al(0.25, 0.6)]; await espera(S.s.dur * 1000 + al(220, 520));
    }
    S.s = null; S.sig = performance.now() + al(4000, 10000); calma = performance.now() + al(1500, 5000);
  }
  function calla(c) { for (const [k, S] of charlas) if (!c || k === c) { S.corta = true; if (S.s) S.s.corta(); S.s = null; } if (!c) for (const s of sonando) if (s.p === 'voces') s.corta(); }
  // Quién puede estar hablando: los corrillos y, en los bancos, quienes están sentados juntos. Con «Reducir animaciones» no hay corrillos: dos que estén cerca
  function grupos(v) {
    if (yo && v.sitio.dentro) { // dentro de un edificio: los que están charlando y los que comparten mesa
      if (!yo.f.habla) return []; const G = [], L = v.sitio.gente, ya = new Set(); for (const p of L) for (const q of L) { if (p === q || ya.has(p) || ya.has(q) || FIESTA.has(p.ficha0.hace) || !(p.con === q || (p.silla && q.silla && Math.hypot(p.x - q.x, p.z - q.z) < 1.7))) continue; ya.add(p); ya.add(q); const [x, z] = lugar(p); G.push([p, [p, q], x, z]); } return G;
    }
    const G = v.corros.filter((c) => c.M.length > 1 && c.M.every((p) => p.llego)).map((c) => [c, c.M, c.x, c.z]), S = v.gente.filter((p) => !p.corro && !(p.mio && p.mio.yo) && !(p.puesto && p.puesto.callado) && (v.quieto || (p.puesto && p.puesto.sienta)) && Math.hypot(p.x - oido.o.x, p.z - oido.o.z) < 18);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) if (Math.hypot(S[i].x - S[j].x, S[i].z - S[j].z) < (v.quieto ? 9 : 2.4)) G.push([S[i], [S[i], S[j]], S[i].x, S[i].z]); return G;
  }
  function conversa(v) {
    const T = performance.now(), G = grupos(v).map((g) => [Math.hypot(g[2] - oido.o.x, g[3] - oido.o.z), ...g]).sort((a, b) => a[0] - b[0]), hay = new Set(G.filter((g) => g[0] < 24).map((g) => g[1])); let n = 0;
    for (const [c, S] of charlas) { if (S.sig === Infinity && !S.corta) n++; if (!hay.has(c)) { if (S.s) S.s.corta(0.2); S.corta = true; if (S.sig !== Infinity || !S.s) charlas.delete(c); } }
    // De una en una, para que se entienda: empieza la del grupo más cercano
    for (const [d, c, M] of G) { if (n || d > 18 || T < calma) break; const S = charlas.get(c); if ((S && T < S.sig) || (!S && c.en < 1.2)) continue; n++; charla(c, M); }
    for (const p of v.gente) if (p.dice) { const nuevo = p.dice === 1; p.dice = 0; if (!p.corro && !(v.sitio && v.sitio.dentro)) saluda(p, nuevo); }
  }

  // ---------- los pájaros, el gallo, las campanas ----------
  function azar(r) {
    for (const k in SUELTOS) {
      const [L, g, sitio] = SUELTOS[k], T = performance.now(); if (!(r.ritmo[k] > 0) || T < (listo[k] || 0) || Math.random() > (r.ritmo[k] * PASO) / 60000) continue; listo[k] = T + 4000; const o = r.o;
      const P = sitio === 'nidos' ? (oido.v.nidos || []).map((q) => [q.p.x * U, q.p.z * U]) : sitio ? plano.focos[sitio] : null, q = P && P.length ? una(P) : null;
      if (q) { const de = () => { const w = donde(oido.o, q[0], q[1]), c = oido.o.pie ? 1 / (1 + (w.d / 14) ** 1.5) : lim(1.4 - oido.o.alto, 0.55, 1.2) / (1 + (w.d / (oido.o.r * 1.4)) ** 2); return [g * c, w.pan * 0.8, oido.o.pie ? lim(12000 * Math.exp(-w.d / 60), 1800, 12000) : 9000]; }; if (de()[0] > 0.02) toca('pueblo', una(L), de, { rate: al(0.96, 1.05), hueco: 0.3 }); }
      else { const lejos = Math.random(), x = [g * (1 - lejos * 0.7), al(-0.85, 0.85), 13000 - lejos * 7000]; toca('pueblo', una(L), () => x, { rate: al(0.95, 1.05), hueco: 0.25 + lejos * 0.35 }); }
    }
  }
  // El reloj de la torre: los cuartos con un toque y las horas con los suyos
  let cuarto = -1;
  async function campanas() {
    const d = new Date(), q = d.getHours() * 4 + Math.floor(d.getMinutes() / 15); if (cuarto < 0 || !plano.campana) { cuarto = q; return; } if (q === cuarto) return; cuarto = q; dan(q % 4 ? 1 : d.getHours() % 12 || 12);
  }
  const deTorre = (n) => { const [x, z] = plano.campana, de = () => { const w = donde(oido.o, x, z); return [(oido.o.pie ? 0.7 / (1 + (w.d / 60) ** 1.4) : 0.95 * lim(1.2 - oido.o.alto * 0.8, 0.5, 1) / (1 + (w.d / (oido.o.r * 2.5)) ** 2)) * lim(1.1 - n * 0.02, 0.7, 1), w.pan * 0.6, lim(12000 * Math.exp(-w.d / 220), 2500, 12000)]; }; return de; };
  async function dan(n) {
    const de = deTorre(n);
    // Desde dentro de una iglesia, o de la torre, se oye a través de los muros
    const alli = () => { const q = de(), k = yo && yo.f.campana; return k ? [0.5 * k, 0, k < 1 ? 1500 : 6000] : q; };
    for (let i = 0; i < n && vivo; i++) { const den = yo && yo.dentro === 1 && yo.f.campana; if (!(await toca('pueblo', 'campana', den ? alli : de, den ? { por: sala, hueco: yo.f.eco[1] * 0.6 } : { hueco: 0.35 }))) return; await espera(2300); }
  }

  // Lo que se celebra en la coronación (fervor(), en js/pueblo-coronacion.js): las campanas a vuelo y los aplausos de la plaza
  let repican = false, palmean = 0;
  async function repique() { if (repican || !plano.campana) return; repican = true; for (let i = 0; vivo && oido.v.fervor && oido.v.fervor.repica; i++) { if (!(await toca('pueblo', 'campana', deTorre(5), { rate: [1, 1.26, 0.84, 1.12][i % 4] * al(0.99, 1.01), hueco: 0.35 }))) break; await espera(al(430, 620)); } repican = false; }
  function celebran(v, habla) {
    const D = v.fervor; if (!D) return; if (D.repica) repique(); const T = performance.now(); if (T < palmean) return; palmean = T + CLIPS.aplausos[1] * 700;
    toca('pueblo', 'd:aplausos', () => { const w = donde(oido.o, D.x * U, D.z * U), F = oido.v.fervor; return [(oido.o.pie ? 1 / (1 + (w.d / 22) ** 1.6) : lim(1.25 - oido.o.alto, 0.15, 0.9) / (1 + (w.d / (oido.o.r * 1.4)) ** 2)) * (F ? F.fuerza : 0) * 0.6 * habla, w.pan * 0.5, oido.o.pie ? lim(13000 * Math.exp(-w.d / 60), 1500, 13000) : 9000]; }, { hueco: 0.25 });
  }

  // ---------- los tambores de la procesión y de la cabalgata (dónde van: banda(), en js/pueblo-semana.js y js/pueblo-reyes.js) ----------
  function tambores(v, habla) {
    const D = v.banda; if (!D) { if (banda) banda.paso(null, 0, 0, 8000); return; } if (!banda) banda = crearBanda(ac, fiesta.g, eco);
    const w = donde(oido.o, D.x * U, D.z * U), g = oido.o.pie ? 1.2 / (1 + (w.d / 14) ** 1.6) : (1.1 * lim(1.35 - oido.o.alto, 0.3, 1)) / (1 + (w.d / (oido.o.r * 1.5)) ** 2); banda.paso(D.toque, g * habla, w.pan * 0.7, oido.o.pie ? lim(12000 * Math.exp(-w.d / 45), 700, 12000) : lim(9000 - oido.o.alto * 5000, 2500, 9000));
  }

  // ---------- el partido (qué pasa en él: suena(), en js/temas/campo.js) ----------
  // Con público, una grada de verdad: se baja al acercarse a pie. k: 'gol' o 'palmas'. false: aún no está, y suena lo calculado
  const GRADA = { gol: ['d:ovacion', 1], palmas: ['d:aplausos', 0.55] }; let nivel = [0, 0, 12000];
  function clamor(k, v, en) {
    const c = GRADA[k]; if (!c || !oido.o.pie) return false; const q = clips.get(c[0]); if (!q || !q.ya) return false;
    setTimeout(() => { if (vivo && ac) toca('pueblo', c[0], () => [nivel[0] * c[1] * v, nivel[1], nivel[2]], { por: partido, hueco: 0.2 }); }, en * 1000); return true;
  }
  function futbol(v, habla) {
    const D = v.campo; if (!D) { grada = null; if (campo) campo.paso(null, 0, 0, 8000); return; } if (!campo) campo = crearSonidoCampo(ac, partido.g, eco, clamor);
    const w = donde(oido.o, D.x * U, D.z * U), g = oido.o.pie ? 1.1 / (1 + (w.d / 26) ** 1.8) : (1.15 * lim(1.3 - oido.o.alto, 0.12, 1)) / (1 + (w.d / (oido.o.r * 1.3)) ** 2); const corte = oido.o.pie ? lim(13000 * Math.exp(-w.d / 60), 800, 13000) : lim(11000 - oido.o.alto * 6000, 2500, 11000); nivel = [g * habla, w.pan * 0.6, corte];
    if (D.hay && oido.o.pie && w.d < 60) for (const k in GRADA) { const q = clips.get(GRADA[k][0]); if (!q) { if (!(sinred[k] > performance.now())) { sinred[k] = performance.now() + 20000; trae('pueblo', GRADA[k][0]).then(() => { const x = clips.get(GRADA[k][0]); if (x) x.ya = 1; }, () => {}); } } else q.t = performance.now(); }
    grada = D.hay && oido.o.pie && w.d < 60 ? [(0.42 + D.animo * 0.5) * g, w.pan * 0.4] : null; const real = fondos.get('d:grada'); campo.paso(D, g * habla, w.pan * 0.6, corte, real && real.g ? 0.25 : 1);
  }

  // ---------- dentro de un edificio (a qué suena cada uno: js/ambiente-sitios.js) ----------
  const VOCERIO = ['gente', 'ninos', 'mercado'];
  let toque = [], grada = null; // toque: desde cuándo puede sonar cada suelto de la sala · grada: lo que se oye al público del campo
  // Cuánto se abre cada camino. Mientras se ve una película o una función, todo baja; los pasos y las voces de la sala, algo menos
  function caminos() {
    if (!ac) return; const d = seOye(), den = yo ? yo.dentro * (d < 0.2 ? d : Math.max(d, 0.7)) : 0, [g, hz] = yo ? yo.calle : [1, 20000], s = yo ? 0.22 : 0.4;
    abre(calle, g * d, hz, s); abre(sala, den, 20000, s); abre(fiesta, yo && yo.b === 'caseta' && yo.en ? d : g * d, yo && yo.b === 'caseta' && yo.en ? 20000 : hz, s); abre(partido, yo && yo.b === 'futbol' ? d : yo && yo.en && yo.f.calla ? 0 : g * d, Math.min(yo && yo.b === 'futbol' ? 20000 : hz, nivel[2]), s);
  }
  function adentro(v, r, T) {
    const s = r.o.pie ? v.sitio : null; if (!s) { if (yo) { yo = null; antes = ''; toque = []; } caminos(); return; }
    const I = interior(s, s.gente.length), sitio = `${s.k}|${s.dentro}|${s.sala}`, llega = s.dentro && yo && !yo.en && yo.k === s.k; yo = { ...I, b: s.b, k: s.k, en: s.dentro, hueco: s.dentro ? I.f.eco[1] : 0.06 }; caminos(); resuena(I.f.eco[0]);
    for (const n in I.fondos) if (I.fondos[n] > 0) r.fondos['d:' + n] = [I.fondos[n], 0];
    if (s.dentro && I.f.calla) { for (const n of VOCERIO) delete r.fondos[n]; if (sitio !== antes) { turno++; calla(); } } // en una iglesia no se oye hablar a nadie, tampoco a los de la calle
    if (sitio !== antes) { antes = sitio; entro = T; toque = I.sueltos.map((x, i) => T + (i ? al(5000, 16000) : al(1500, 4000))); if (I.f.entra) trae('d', 'd:' + I.f.entra).catch(() => {}); }
    if (llega && I.f.entra) toca('d', 'd:' + I.f.entra, () => [0.3, 0, 12000], { por: sala, hueco: yo.hueco * 0.6 });
    I.sueltos.forEach(([L, g, ritmo, de], i) => { // el primero suena al poco de llegar; los demás, al azar
      if (T < toque[i] || (T - entro > 5000 && Math.random() > (ritmo * PASO) / 60000) || (i && T - entro <= 5000)) return; toque[i] = T + 3000; suelto(una(L), g, de, i);
    });
  }
  async function suelto(n, g, de, i) {
    const es = antes, c = CLIPS[n]; try { await trae('d', 'd:' + n); } catch (e) { toque[i] = performance.now() + 20000; return; } if (!yo || es !== antes) return; toque[i] = performance.now() + c[1] * 1000 + 1500;
    const P = v0().gente.filter((p) => (p.ficha0.hace === 'atiende') === (de === 'atiende') && !FIESTA.has(p.ficha0.hace)), p = de && P.length ? una(P) : null, x = [g * al(0.45, 0.85), al(-0.8, 0.8), al(6000, 12000)];
    const { k, sala: aqui } = v0(), sitio = () => { // si se sale de la sala, se oye menos; en otro edificio, nada
      const s = v0(); if (!s || s.k !== k) return [0, 0, 8000]; if (!p) return s.sala === aqui ? x : [x[0] * 0.4, x[1], 2500]; const q = lugar(p), w = donde(oido.o, q[0], q[1]), otra = q[2] !== s.sala;
      return [(g * 1.3 * (otra ? 0.35 : 1)) / (1 + (w.d / 5) ** 1.4), w.pan * 0.8, otra ? 1400 : lim(15000 * Math.exp(-w.d / 25), 2500, 15000)];
    };
    toca('d', 'd:' + n, sitio, { rate: c[1] < 5 ? al(0.95, 1.05) : 1, por: sala, hueco: yo.hueco });
  }
  const v0 = () => oido.v.sitio;

  // ---------- cada cuarto de segundo ----------
  function paso() {
    if (!vivo) return; if (!fuerza()) { if (ac && !mudo) { mudo = true; calla(); sube(0.3); setTimeout(() => { if (mudo && ac) { for (const f of [...fondos.values()]) acaba(f); ac.suspend().catch(() => {}); } }, 700); } return; }
    if (mudo) { mudo = false; despierta(); sube(); } enciende(); if (!ac || ac.state !== 'running' || document.hidden) return;
    const v = vista(), T = performance.now(); if (!v || !v.t) return; if (!plano || planoDe !== v.t) { plano = mapa(v.t); planoDe = v.t; }
    if (!!v.pie !== andaba) { andaba = !!v.pie; for (const p of v.gente) p.dice = 0; } // los saludos de antes ya pasaron
    const h = hora(), mes = new Date().getMonth() + 1, r = mezcla(v, plano, h, mes); oido = { ...r, v, h, mes }; adentro(v, r, T); if (grada && v.campo) r.fondos['d:grada'] = grada; const cuela = yo ? yo.calle[0] : 1;
    for (const n in r.fondos) if (!fondos.has(n) && r.fondos[n][0] * (dentro(n) ? 1 : cuela) > 0.012) empieza(n);
    let habla = 1; for (const s of sonando) if (s.p === 'voces' && s.g.gain.value > 0.2) habla = 0.6; // mientras alguien habla cerca, lo demás baja un poco
    for (const f of [...fondos.values()]) {
      const q = r.fondos[f.n], soplo = f.n === 'viento' ? 0.62 + 0.38 * Math.sin(T / 5300) * Math.sin(T / 3100 + 1) : 1, g = q ? q[0] * soplo * habla : 0; f.pan = q ? q[1] : f.pan; if (g > 0.008) f.t = T; else if (f.t && T - f.t > 6000) { acaba(f); continue; } else if (!f.t) f.t = T;
      if (!f.g) continue; const c = ac.currentTime, s = f.n === 'coche' ? 0.18 : r.o.pie ? 0.5 : 0.8; f.g.gain.setTargetAtTime(g, c, s); for (const l of f.L) if (l.pan) l.pan.setTargetAtTime(lim(f.pan + l.s * ancho(f.n) * (1 - Math.abs(f.pan) * 0.5), -1, 1), c, 0.25);
    }
    for (const s of sonando) { const q = s.sitio(), c = ac.currentTime; s.g.gain.setTargetAtTime(q[0], c, 0.12); s.f.frequency.setTargetAtTime(q[2], c, 0.15); if (s.l.pan) s.l.pan.setTargetAtTime(lim(q[1], -1, 1), c, 0.12); }
    if (r.o.pie) conversa(v); else if (charlas.size) { calla(); charlas.clear(); }
    tambores(v, habla); celebran(v, habla); futbol(v, habla); azar(r); campanas(); if (Math.random() < 0.05) limpia();
  }
  document.addEventListener('visibilitychange', alVer); for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.addEventListener(e, despierta, true);
  const yaNoBaja = alDejar(() => caminos()); if (fuerza()) enciende(); reloj = setInterval(paso, PASO); paso();

  return {
    habla, cambia() { sube(0.3); paso(); },
    // para pruebas automáticas
    get dbg() { return { banda, dichas, ac, sale, yo, calle, sala, partido, grada, fondos, sonando, charlas, clips, oido, plano, dan, toca, paso }; },
    suelta() {
      if (!vivo) return; vivo = false; yaNoBaja(); clearInterval(reloj); document.removeEventListener('visibilitychange', alVer); for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown']) document.removeEventListener(e, despierta, true);
      if (ac) { const c = ac, t = c.currentTime; sale.gain.cancelScheduledValues(t); sale.gain.setTargetAtTime(0, t, 0.07); setTimeout(() => { c.close().catch(() => {}); }, 420); ac = null; banda = null; campo = null; nave = null; yo = null; } fondos.clear(); clips.clear(); sonando.clear(); charlas.clear();
      try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { /* no lo tiene */ }
    },
  };
}
