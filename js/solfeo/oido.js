// La app escucha: saca del micrófono la altura de la voz y la compara con lo que había que cantar. Todo ocurre en el aparato y
// en la memoria: no se graba ni se guarda nada, y el micrófono se cierra al salir de la lección.
import * as V from './voces.js';

let flujo = null, fuente = null, an = null, buf = null, filtro = null;
export const puede = () => typeof navigator !== 'undefined' && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
export const abierto = () => !!flujo;
export async function abre() {
  if (flujo) return true;
  const ac = V.begin(); if (!ac || !puede()) throw new Error('no');
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { /* solo en iPhone */ }
  // Sin los arreglos de las llamadas: quitan notas largas creyendo que son ruido
  flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  if (ac.state !== 'running') ac.resume().catch(() => {}); // sin esperar: al ir a sonar algo ya se espera, y se avisa si no arranca
  fuente = ac.createMediaStreamSource(flujo); filtro = ac.createBiquadFilter(); filtro.type = 'highpass'; filtro.frequency.value = 70;
  an = ac.createAnalyser(); an.fftSize = 4096; buf = new Float32Array(4096); fuente.connect(filtro); filtro.connect(an);
  return true;
}
export function cierra() {
  if (!flujo) return; flujo.getTracks().forEach((t) => t.stop());
  try { fuente.disconnect(); filtro.disconnect(); } catch (e) { /* ya estaba suelto */ }
  flujo = fuente = an = filtro = null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* solo en iPhone */ }
}

// ---- Altura de una voz: el método YIN (de Cheveigné y Kawahara, 2002), con la señal a la mitad de muestras ----
const MIN = 75, MAX = 900, UMBRAL = 0.16;
// x: muestras; sr: cuántas por segundo. Devuelve { hz, claro (0 a 1), rms }; hz es 0 si no hay una nota clara
export function altura(x, sr) {
  const n = x.length >> 1, y = new Float32Array(n); let e = 0;
  for (let i = 0; i < n; i++) { y[i] = (x[2 * i] + x[2 * i + 1]) / 2; e += y[i] * y[i]; }
  const r = sr / 2, T = Math.min(Math.floor(r / MIN), n - 600), W = Math.min(1024, n - T), rms = Math.sqrt(e / n); if (rms < 0.0015) return { hz: 0, claro: 0, rms };
  const de = n - W - T, d = new Float32Array(T + 1); let suma = 0, mejor = -1;
  for (let t = 1; t <= T; t++) { let s = 0; for (let i = 0; i < W; i++) { const q = y[de + i] - y[de + i + t]; s += q * q; } suma += s; d[t] = suma ? s * t / suma : 1; }
  for (let t = Math.floor(r / MAX); t < T; t++) if (d[t] < UMBRAL) { while (t + 1 < T && d[t + 1] < d[t]) t++; mejor = t; break; }
  if (mejor < 0) return { hz: 0, claro: 0, rms };
  const a = d[mejor - 1], b = d[mejor], c = d[mejor + 1], q = a + c - 2 * b, fino = mejor + (q ? (a - c) / (2 * q) : 0);
  return { hz: r / fino, claro: 1 - b, rms };
}
export const aMidi = (hz) => 69 + 12 * Math.log2(hz / 440);
// Lo que se canta ahora mismo: { t, m (altura midi con decimales, o null), rms }
export function oye() {
  if (!an) return null; const ac = V.contexto(); an.getFloatTimeDomainData(buf); const h = altura(buf, ac.sampleRate);
  return { t: ac.currentTime - 0.035, m: h.hz ? aMidi(h.hz) : null, rms: h.rms };
}
// Va apuntando lo que se canta hasta que se le dice que pare
export function escucha(cada) { const l = [], id = setInterval(() => { const o = oye(); if (o) { l.push(o); if (cada) cada(o); } }, 28); return () => { clearInterval(id); return l; }; }

const mediana = (l) => { const s = l.slice().sort((a, b) => a - b); return s[s.length >> 1]; };
// notas: [{ i, m, a, z }] (altura y de cuándo a cuándo tocaba, en segundos). oido: lo que apuntó escucha()
// La octava da igual (un hombre canta estas notas una octava más abajo), y se descuenta lo que tarda el aparato, que es fijo
export function valora(notas, oido) {
  const v = oido.filter((o) => o.m != null); if (v.length < 4) return { notas: notas.map((n) => ({ i: n.i, e: 'calla' })), bien: 0, de: notas.length, corrida: 0, nada: true };
  const mira = (s, oct, tol) => { let c = 0; for (const n of notas) for (const o of v) if (o.t >= n.a + s + 0.04 && o.t <= n.z + s && Math.abs(o.m - n.m - oct) < tol) c++; return c; };
  let mejor = [-1, 0, 0]; for (const oct of [0, -12, 12, -24]) for (let s = 0; s <= 0.36; s += 0.03) { const c = mira(s, oct, 0.6) + (oct ? 0 : 0.5) - s * 0.5; if (c > mejor[0]) mejor = [c, s, oct]; }
  let [c0, s, oct] = mejor;
  if (c0 < v.length * 0.15) { const dif = mediana(notas.flatMap((n) => v.filter((o) => o.t >= n.a + 0.1 && o.t <= n.z + 0.1).map((o) => o.m - n.m)).concat(0)); oct = Math.round(dif / 12) * 12; s = 0.1; } // ha cantado en otro tono
  const paso = 0.028, l = notas.map((n) => {
    const d = n.z - n.a, w = v.filter((o) => o.t >= n.a + s + Math.min(0.12, d * 0.22) && o.t <= n.z + s - 0.02);
    if (w.length < Math.max(2, d / paso * 0.22)) return { i: n.i, e: 'calla' };
    const q = mediana(w.map((o) => o.m)) - n.m - oct; return { i: n.i, d: q, e: Math.abs(q) <= (d < 0.32 ? 0.7 : 0.5) ? 'ok' : q > 0 ? 'alta' : 'baja' };
  });
  const con = l.filter((x) => x.d != null), med = con.length ? mediana(con.map((x) => x.d)) : 0;
  const corrida = Math.abs(med) > 0.5 && con.length >= notas.length * 0.7 && con.filter((x) => Math.abs(x.d - med) <= 0.55).length >= con.length * 0.7 ? med : 0;
  return { notas: l, bien: l.filter((x) => x.e === 'ok').length, de: notas.length, corrida };
}
