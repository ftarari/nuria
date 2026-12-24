// Los tambores de las fiestas: los de la banda que cierra la procesión y los que acompañan a la cabalgata. No son grabaciones: se
// calculan aquí la primera vez, así que no pesan nada. Los usa js/ambiente.js, que decide el volumen y cuándo hay sonido.
const PI2 = Math.PI * 2;
// Cada golpe, en muestras. Caja: el parche y los bordones; bombo: un tono que baja, con armónicos para que se oiga en el altavoz de un móvil; redoble: muchos golpes de caja seguidos
function golpes(hz) {
  const caja = (dur, f, bordon) => { const n = Math.round(hz * dur), x = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { const t = i / hz, r = Math.random() * 2 - 1; s += 0.42 * (r - s); x[i] = (r - s) * bordon * 1.25 * Math.exp(-t * 19) + Math.sin(PI2 * f * t * (1 + 0.3 * Math.exp(-t * 60))) * 0.42 * Math.exp(-t * 26); } return x; };
  const bombo = () => { const n = Math.round(hz * 0.7), x = new Float32Array(n); let f = 0, s = 0; for (let i = 0; i < n; i++) { const t = i / hz; f += (PI2 * (68 + 60 * Math.exp(-t * 26))) / hz; s += 0.14 * (Math.random() * 2 - 1 - s); x[i] = Math.sin(f) * 0.42 * Math.exp(-t * 8) + Math.sin(f * 2.1) * 0.34 * Math.exp(-t * 11) + Math.sin(f * 3.4) * 0.16 * Math.exp(-t * 17) + s * 1.5 * Math.exp(-t * 32); } return x; };
  const redoble = () => { const n = Math.round(hz * 0.62), x = new Float32Array(n), g = caja(0.12, 205, 0.5); for (let k = 0; k < 16; k++) { const en = Math.round((k / 16) * 0.5 * hz), v = 0.25 + 0.75 * (k / 15) ** 1.5; for (let i = 0; i < g.length && en + i < n; i++) x[en + i] += g[i] * v * (k % 2 ? 0.8 : 1); } return x; };
  return { c: [caja(0.26, 196, 0.55), caja(0.26, 201, 0.5), caja(0.24, 191, 0.6)], b: [bombo()], r: [redoble()] };
}
// Un compás: [en qué pulso, qué, cuánto]. pulso: segundos. El de la procesión va con el paso de los costaleros (js/pueblo-semana.js)
const TOQUES = {
  procesion: { pulso: 1.164, dura: 8, son: [[0, 'b', 1], [0, 'c', 0.7], [1, 'c', 0.55], [2, 'b', 0.8], [2, 'c', 0.7], [2.5, 'c', 0.4], [3, 'c', 0.6], [4, 'b', 1], [4, 'c', 0.7], [5, 'c', 0.55], [5.5, 'c', 0.35], [6, 'b', 0.8], [6, 'c', 0.7], [6.25, 'c', 0.35], [6.5, 'c', 0.45], [7, 'r', 0.6]] },
  luto: { pulso: 1.164, dura: 4, son: [[0, 'b', 0.95], [2, 'b', 0.65], [3, 'r', 0.3]] }, // el Viernes Santo por la tarde, solo el bombo y un redoble sordo
  reyes: { pulso: 0.54, dura: 8, son: [[0, 'b', 1], [0, 'c', 0.6], [0.5, 'c', 0.35], [1, 'c', 0.65], [1.5, 'c', 0.35], [1.75, 'c', 0.35], [2, 'b', 0.85], [2, 'c', 0.6], [3, 'c', 0.7], [3.5, 'c', 0.45], [4, 'b', 1], [4, 'c', 0.6], [4.5, 'c', 0.35], [5, 'c', 0.65], [5.5, 'c', 0.35], [5.75, 'c', 0.35], [6, 'b', 0.85], [6, 'c', 0.6], [7, 'r', 0.7]] },
};
const ADELANTO = 0.6; // cuánto se programa por delante, en segundos

// ac: el AudioContext · sale: a dónde va · eco: el rebote de las calles
export function crearBanda(ac, sale, eco) {
  const G = {}, S = golpes(24000), g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), e = ac.createGain(); let toque = null, compas = 0, i = 0, van = new Set();
  for (const k in S) G[k] = S[k].map((x) => { const b = ac.createBuffer(1, x.length, 24000); b.getChannelData(0).set(x); return b; });
  g.gain.value = 0; f.type = 'lowpass'; e.gain.value = 0.5; f.connect(g); g.connect(l); l.connect(sale); g.connect(e); e.connect(eco);
  const da = (k, v, t) => { const s = ac.createBufferSource(), q = ac.createGain(), L = G[k]; s.buffer = L[Math.floor(Math.random() * L.length)]; s.playbackRate.value = 0.98 + Math.random() * 0.04; q.gain.value = v * (0.9 + Math.random() * 0.2); s.connect(q); q.connect(f); s.start(t); van.add(s); s.onended = () => { van.delete(s); q.disconnect(); }; };
  return {
    // cada cuarto de segundo · cual: qué toque, o null si están callados · v: volumen · pan: a qué lado · corte: hercios
    paso(cual, v, pan, corte) {
      const t = ac.currentTime; g.gain.setTargetAtTime(cual ? v : 0, t, cual ? 0.3 : 0.5); f.frequency.setTargetAtTime(corte, t, 0.2); if (l.pan) l.pan.setTargetAtTime(pan, t, 0.15); if (!cual || v < 0.004) { toque = null; return; }
      const T = TOQUES[cual]; if (toque !== cual || compas + T.dura * T.pulso < t) { toque = cual; compas = t + 0.15; i = 0; }
      for (;;) { const q = T.son[i], en = compas + q[0] * T.pulso; if (en > t + ADELANTO) break; if (en >= t) da(q[1], q[2], en + Math.random() * 0.008); if (++i >= T.son.length) { i = 0; compas += T.dura * T.pulso; } }
    },
    get suenan() { return van.size; }, suelta() { for (const s of van) try { s.stop(); } catch (x) { /* ya parado */ } van.clear(); for (const n of [g, f, l, e]) n.disconnect(); },
  };
}
