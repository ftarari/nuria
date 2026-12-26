// Lo que suena en las fiestas: los tambores de la banda que cierra la procesión y de la cabalgata, y la guitarra, las palmas y las
// castañuelas del tablao de la feria. No son grabaciones: se calculan aquí la primera vez, así que no pesan nada. Lo usa
// js/ambiente.js, que decide el volumen y cuándo hay sonido.
const PI2 = Math.PI * 2;
// Cada golpe, en muestras. Caja: el parche y los bordones; bombo: un tono que baja, con armónicos para que se oiga en el altavoz de un móvil; redoble: muchos golpes de caja seguidos
function golpes(hz) {
  const caja = (dur, f, bordon) => { const n = Math.round(hz * dur), x = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { const t = i / hz, r = Math.random() * 2 - 1; s += 0.42 * (r - s); x[i] = (r - s) * bordon * 1.25 * Math.exp(-t * 19) + Math.sin(PI2 * f * t * (1 + 0.3 * Math.exp(-t * 60))) * 0.42 * Math.exp(-t * 26); } return x; };
  const bombo = () => { const n = Math.round(hz * 0.7), x = new Float32Array(n); let f = 0, s = 0; for (let i = 0; i < n; i++) { const t = i / hz; f += (PI2 * (68 + 60 * Math.exp(-t * 26))) / hz; s += 0.14 * (Math.random() * 2 - 1 - s); x[i] = Math.sin(f) * 0.42 * Math.exp(-t * 8) + Math.sin(f * 2.1) * 0.34 * Math.exp(-t * 11) + Math.sin(f * 3.4) * 0.16 * Math.exp(-t * 17) + s * 1.5 * Math.exp(-t * 32); } return x; };
  const redoble = () => { const n = Math.round(hz * 0.62), x = new Float32Array(n), g = caja(0.12, 205, 0.5); for (let k = 0; k < 16; k++) { const en = Math.round((k / 16) * 0.5 * hz), v = 0.25 + 0.75 * (k / 15) ** 1.5; for (let i = 0; i < g.length && en + i < n; i++) x[en + i] += g[i] * v * (k % 2 ? 0.8 : 1); } return x; };
  return { c: [caja(0.26, 196, 0.55), caja(0.26, 201, 0.5), caja(0.24, 191, 0.6)], b: [bombo()], r: [redoble()] };
}
// Un compás: [en qué pulso, qué, cuánto]. pulso: segundos. El de la procesión va con el paso de los costaleros (js/pueblo-semana.js)
// Los de la feria. Palma: un chasquido con el hueco de la mano; castañuela: madera seca; guitarra: cuerdas pulsadas (Karplus y Strong), rasgueadas de una en una
const ACORDES = { A: [110, 164.81, 220, 261.63, 329.63], G: [98, 123.47, 146.83, 196, 246.94, 392], F: [87.31, 130.81, 174.61, 220, 261.63, 349.23], E: [82.41, 123.47, 164.81, 207.65, 246.94, 329.63], C: [130.81, 164.81, 196, 261.63, 329.63] };
function feriales(hz) {
  const palma = (f, ap, dur) => { const n = Math.round(hz * dur), x = new Float32Array(n), w = (PI2 * f) / hz, q = 0.86; let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / hz, r = (Math.random() * 2 - 1) * (Math.exp(-t * 260) + 0.4 * Math.exp(-Math.max(0, t - 0.007) * 230) * (t > 0.007)), y = r + 2 * q * Math.cos(w) * a - q * q * b; b = a; a = y; x[i] = y * 0.42 * Math.exp(-t * ap); } return x; };
  const madera = (f) => { const n = Math.round(hz * 0.09), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / hz; x[i] = (Math.sin(PI2 * f * t) * 0.5 + Math.sin(PI2 * f * 1.73 * t) * 0.3 + (Math.random() * 2 - 1) * 0.35 * Math.exp(-t * 500)) * Math.exp(-t * 95); } return x; };
  const carretilla = () => { const n = Math.round(hz * 0.3), x = new Float32Array(n), g = madera(1720); for (let k = 0; k < 5; k++) { const en = Math.round(k * 0.043 * hz), v = 0.45 + k * 0.13; for (let i = 0; i < g.length && en + i < n; i++) x[en + i] += g[i] * v; } return x; };
  const parche = (f) => { const n = Math.round(hz * 0.34), x = new Float32Array(n); let w = 0, s = 0; for (let i = 0; i < n; i++) { const t = i / hz; w += (PI2 * f * (1 + 0.35 * Math.exp(-t * 55))) / hz; s += 0.3 * (Math.random() * 2 - 1 - s); x[i] = Math.sin(w) * 0.6 * Math.exp(-t * 15) + Math.sin(w * 1.59) * 0.22 * Math.exp(-t * 24) + s * 0.7 * Math.exp(-t * 90); } return x; }; // el tamboril
  const rasga = (F, sube, dur, cae) => {
    const n = Math.round(hz * dur), x = new Float32Array(n), C = sube ? F.slice(-4).reverse() : F; C.forEach((f, c) => { const p = Math.max(2, Math.round(hz / f - 0.5)), L = new Float32Array(p), en = Math.round(c * (sube ? 0.007 : 0.011) * hz); let s = 0; for (let i = 0; i < p; i++) { s += 0.62 * (Math.random() * 2 - 1 - s); L[i] = s; } let j = 0; for (let i = en; i < n; i++) { const k = (j + 1) % p, v = L[j]; L[j] = (v + L[k]) * 0.5 * cae; j = k; x[i] += v * 0.36; } });
    for (let i = 0; i < n; i++) { const t = i / hz; x[i] = x[i] * Math.min(1, (dur - t) / 0.06) + (Math.random() * 2 - 1) * 0.05 * Math.exp(-t * 90); } return x; // y el roce de las uñas
  };
  const S = { p: [palma(1350, 22, 0.13), palma(1480, 24, 0.13), palma(1240, 21, 0.13)], q: [palma(620, 26, 0.12), palma(680, 28, 0.12)], k: [madera(1650), madera(1790)], t: [carretilla()], m: [parche(128), parche(134)] }; for (const a in ACORDES) { S['g' + a] = [rasga(ACORDES[a], false, 1.05, 0.994)]; S['u' + a] = [rasga(ACORDES[a], true, 0.5, 0.988)]; } return S;
}
// El compás de sevillanas: tres por cuatro. Cada letra, un compás de guitarra
const sevillanas = (acordes) => [...acordes].flatMap((a, c) => { const t = c * 3, fin = c % 4 === 3; return [[t, 'g' + a, 0.95], [t, 'q', 0.5], [t, 'k', 0.4], [t + 0.5, 'u' + a, 0.4], [t + 1, 'p', 0.7], [t + 1, 'g' + a, 0.55], ...(fin ? [] : [[t + 1, 't', 0.42]]), [t + 1.5, 'u' + a, 0.45], [t + 1.5, 'q', 0.35], [t + 2, 'p', 0.85], [t + 2, 'g' + a, 0.6], [t + 2, 'k', 0.45], [t + 2.5, 'u' + a, 0.4], ...(fin ? [[t + 2.5, 'p', 0.6]] : [[t + 2.5, 'k', 0.35]])]; });
// Con el tamboril, por el camino
const TAMBORIL = Array.from({ length: 16 }, (_, c) => [[c * 3, 'm', 0.95], [c * 3 + 1.5, 'm', 0.4], [c * 3 + 2, 'm', 0.7], ...(c % 4 === 3 ? [[c * 3 + 2.5, 'm', 0.5]] : [])]).flat();
const con = (...L) => L.flat().sort((a, b) => a[0] - b[0]);

const TOQUES = {
  sevillanas: { nivel: 0.6, pulso: 0.345, dura: 48, son: sevillanas('AAGGFFEEAGCCFFEE') }, // va con los pasos del baile (js/pueblo-ferial.js)
  romeria: { nivel: 0.6, pulso: 0.345, dura: 48, son: con(sevillanas('AAGGFFEEAGCCFFEE'), TAMBORIL) }, camino: { nivel: 0.7, pulso: 0.345, dura: 48, son: con(TAMBORIL, Array.from({ length: 16 }, (_, c) => [[c * 3 + 1, 'p', 0.45], [c * 3 + 2, 'p', 0.6]]).flat()) }, // parados y andando
  procesion: { pulso: 1.164, dura: 8, son: [[0, 'b', 1], [0, 'c', 0.7], [1, 'c', 0.55], [2, 'b', 0.8], [2, 'c', 0.7], [2.5, 'c', 0.4], [3, 'c', 0.6], [4, 'b', 1], [4, 'c', 0.7], [5, 'c', 0.55], [5.5, 'c', 0.35], [6, 'b', 0.8], [6, 'c', 0.7], [6.25, 'c', 0.35], [6.5, 'c', 0.45], [7, 'r', 0.6]] },
  luto: { pulso: 1.164, dura: 4, son: [[0, 'b', 0.95], [2, 'b', 0.65], [3, 'r', 0.3]] }, // el Viernes Santo por la tarde, solo el bombo y un redoble sordo
  gloria: { pulso: 0.582, dura: 16, son: [[0, 'b', 1], [0, 'c', 0.6], [1, 'c', 0.45], [1.5, 'c', 0.35], [2, 'b', 0.8], [2, 'c', 0.55], [3, 'c', 0.45], [3.5, 'c', 0.35], [3.75, 'c', 0.35], [4, 'b', 1], [4, 'c', 0.6], [5, 'c', 0.45], [6, 'b', 0.8], [6, 'c', 0.55], [6.5, 'c', 0.35], [7, 'r', 0.5], [8, 'b', 1], [8, 'c', 0.6], [9, 'c', 0.45], [9.5, 'c', 0.35], [10, 'b', 0.8], [10, 'c', 0.55], [11, 'c', 0.45], [12, 'b', 1], [12, 'c', 0.6], [12.5, 'c', 0.4], [13, 'c', 0.5], [14, 'b', 0.9], [14, 'r', 0.7], [15, 'b', 0.7], [15, 'c', 0.6]] }, // la de la coronación, al mismo paso y más alegre
  reyes: { pulso: 0.54, dura: 8, son: [[0, 'b', 1], [0, 'c', 0.6], [0.5, 'c', 0.35], [1, 'c', 0.65], [1.5, 'c', 0.35], [1.75, 'c', 0.35], [2, 'b', 0.85], [2, 'c', 0.6], [3, 'c', 0.7], [3.5, 'c', 0.45], [4, 'b', 1], [4, 'c', 0.6], [4.5, 'c', 0.35], [5, 'c', 0.65], [5.5, 'c', 0.35], [5.75, 'c', 0.35], [6, 'b', 0.85], [6, 'c', 0.6], [7, 'r', 0.7]] },
};
const ADELANTO = 0.6; // cuánto se programa por delante, en segundos

// ac: el AudioContext · sale: a dónde va · eco: el rebote de las calles
export function crearBanda(ac, sale, eco) {
  const G = {}, g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), e = ac.createGain(); let toque = null, compas = 0, i = 0, van = new Set();
  const hazte = (S) => { for (const k in S) G[k] = S[k].map((x) => { const b = ac.createBuffer(1, x.length, 24000); b.getChannelData(0).set(x); return b; }); };
  g.gain.value = 0; f.type = 'lowpass'; e.gain.value = 0.5; f.connect(g); g.connect(l); l.connect(sale); g.connect(e); e.connect(eco);
  const da = (k, v, t) => { const s = ac.createBufferSource(), q = ac.createGain(), L = G[k]; s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = 0.98 + Math.random() * 0.04; q.gain.value = v * (0.9 + Math.random() * 0.2); s.connect(q); q.connect(f); s.start(t); van.add(s); s.onended = () => { van.delete(s); q.disconnect(); }; };
  return {
    // cada cuarto de segundo · cual: qué toque, o null si están callados · v: volumen · pan: a qué lado · corte: hercios
    paso(cual, v, pan, corte) {
      const t = ac.currentTime; g.gain.setTargetAtTime(cual ? v * ((TOQUES[cual] || 0).nivel || 1) : 0, t, cual ? 0.3 : 0.5); f.frequency.setTargetAtTime(corte, t, 0.2); if (l.pan) l.pan.setTargetAtTime(pan, t, 0.15); if (!cual || v < 0.004) { toque = null; return; }
      const T = TOQUES[cual]; if (!T) return; if (!G[T.son[0][1]]) hazte(/sevillanas|romeria|camino/.test(cual) ? feriales(24000) : golpes(24000)); // solo los de esta fiesta
      if (toque !== cual || compas + T.dura * T.pulso < t) { toque = cual; compas = t + 0.15; i = 0; }
      for (;;) { const q = T.son[i], en = compas + q[0] * T.pulso; if (en > t + ADELANTO) break; if (en >= t) da(q[1], q[2], en + Math.random() * 0.008); if (++i >= T.son.length) { i = 0; compas += T.dura * T.pulso; } }
    },
    get suenan() { return van.size; }, suelta() { for (const s of van) try { s.stop(); } catch (x) { /* ya parado */ } van.clear(); for (const n of [g, f, l, e]) n.disconnect(); },
  };
}
