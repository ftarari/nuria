// Lo que se oye en el campo de fútbol: el murmullo de la grada, los golpes al balón, el silbato y el gol. No son grabaciones: se calculan
// la primera vez que hacen falta. A pie y con público, el murmullo y las ovaciones son de una grada de verdad (js/ambiente.js). Lo usa js/ambiente.js, que decide el volumen según lo cerca que se esté.
const PI2 = Math.PI * 2;
function haz(hz) {
  const ruido = (n) => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; return x; };
  // Una vocal: ruido y un tono con sus armónicos, por dos resonancias. f0: el tono · F: las resonancias
  const paso = (x, f, q) => { const w = (PI2 * f) / hz, a = Math.sin(w) / (2 * q), c = Math.cos(w), b0 = a / (1 + a), a1 = (-2 * c) / (1 + a), a2 = (1 - a) / (1 + a), y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const coro = (voces, dur, F, alza) => { const n = Math.round(hz * dur), x = new Float32Array(n); for (let k = 0; k < voces; k++) { const f0 = (k % 3 ? 135 : 235) * (0.86 + Math.random() * 0.3), en = Math.random() * 0.22, va = 4 + Math.random() * 2, fi = Math.random() * 6; let p = Math.random(); for (let i = 0; i < n; i++) { const t = i / hz - en; if (t < 0) continue; const f = f0 * (1 + alza * Math.min(1, t * 2.4) * Math.exp(-t * 0.35) + 0.018 * Math.sin(t * va * PI2 + fi)); p += f / hz; p -= Math.floor(p); x[i] += (p * 2 - 1) * Math.min(1, t * 9) * Math.exp(-Math.max(0, t - dur * 0.45) * 2.2); } } const y = new Float32Array(n), s = ruido(n); for (const [f, q, g] of F) { const a = paso(x, f, q), b = paso(s, f, q); for (let i = 0; i < n; i++) y[i] += (a[i] / Math.sqrt(voces) + b[i] * 0.5 * Math.exp(-i / hz / (dur * 0.4))) * g; } let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) y[i] = (y[i] / m) * Math.min(1, (n - i) / (hz * 0.25)); return y; };
  const murmullo = () => { const n = hz * 7, x = ruido(n), y = new Float32Array(n), lento = [0.31, 0.47, 0.83, 1.3].map((f) => [Math.round(f * 7) / 7, Math.random() * 6]); for (const [f, q, g] of [[330, 1.1, 1], [620, 1.4, 0.8], [1150, 1.6, 0.36], [2400, 1.2, 0.12]]) { const a = paso(x, f, q); for (let i = 0; i < n; i++) y[i] += a[i] * g; } for (let i = 0; i < n; i++) { let v = 0.72; for (const [f, p] of lento) v += 0.12 * Math.sin((i / hz) * PI2 * f + p); y[i] *= v; } const c = Math.round(hz * 0.4), z = y.slice(0, n - c); for (let i = 0; i < c; i++) { const k = i / c; z[i] = y[i] * Math.sqrt(k) + y[n - c + i] * Math.sqrt(1 - k); } return z; };
  const pito = (dur) => { const n = Math.round(hz * dur), x = new Float32Array(n), r = ruido(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / hz, tr = 1 + 0.028 * Math.sin(PI2 * 31 * t); a += (2850 * tr) / hz; b += (3080 * tr) / hz; x[i] = (Math.sin(a * PI2) * 0.4 + Math.sin(b * PI2) * 0.34 + r[i] * 0.05) * Math.min(1, t * 90) * Math.min(1, (dur - t) * 40) * (0.8 + 0.2 * Math.sin(PI2 * 31 * t)); } return x; };
  const golpe = () => { const n = Math.round(hz * 0.16), x = new Float32Array(n); let w = 0, s = 0; for (let i = 0; i < n; i++) { const t = i / hz; w += (PI2 * (95 + 150 * Math.exp(-t * 60))) / hz; s += 0.35 * (Math.random() * 2 - 1 - s); x[i] = Math.sin(w) * 0.8 * Math.exp(-t * 32) + s * 1.1 * Math.exp(-t * 130); } return x; };
  const palmas = () => { const n = Math.round(hz * 3.2), x = new Float32Array(n); for (let k = 0; k < 330; k++) { const en = Math.random() ** 1.3 * 2.9, i0 = Math.round(en * hz), f = 900 + Math.random() * 900, v = (0.35 + Math.random() * 0.65) * Math.exp(-en * 0.7), m = Math.round(hz * 0.03), g = paso(ruido(m), f, 1.4); for (let i = 0; i < m && i0 + i < n; i++) x[i0 + i] += g[i] * v * Math.exp(-(i / hz) * 130); } return x; };
  const O = [[430, 4, 1], [820, 5, 0.75], [2500, 5, 0.14]], U = [[340, 4, 1], [700, 5, 0.55], [2300, 5, 0.1]];
  return { murmullo: murmullo(), gol: coro(26, 4.2, O, 0.34), uy: coro(18, 1.3, U, -0.12), pita: pito(0.42), pitalargo: pito(1.1), golpe: golpe(), palmas: palmas() };
}
const VOL = { gol: 1, uy: 0.55, pita: 0.3, pitalargo: 0.32, golpe: 0.5, palmas: 0.7 };

// ac: el AudioContext · sale: a dónde va · eco: el rebote de las calles · clamor(k, v, en): toca la grabación de esa ovación, si está; si no, false
export function crearSonidoCampo(ac, sale, eco, clamor = () => false) {
  const hz = 22050, g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), e = ac.createGain(), fondo = ac.createGain(); let B = null, bucle = null, calla = 0; const van = new Set();
  g.gain.value = 0; fondo.gain.value = 0; f.type = 'lowpass'; e.gain.value = 0.35; fondo.connect(f); f.connect(g); g.connect(l); l.connect(sale); g.connect(e); e.connect(eco);
  const da = (k, v = 1, en = 0) => { if (clamor(k, v, en)) return; const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = B[k]; s.playbackRate.value = k === 'golpe' ? 0.9 + Math.random() * 0.2 : 1; q.gain.value = v * VOL[k]; s.connect(q); q.connect(f); s.start(ac.currentTime + en); van.add(s); s.onended = () => { van.delete(s); q.disconnect(); }; };
  return {
    // cada cuarto de segundo · c: lo que pasa en el campo (suena(), en js/temas/campo.js), o null · v: volumen · pan: a qué lado · corte: hercios · poco: cuánto del murmullo calculado, si ya suena uno de verdad
    paso(c, v, pan, corte, poco = 1) {
      const t = ac.currentTime, oye = !!c && v > 0.006; g.gain.setTargetAtTime(oye ? v : 0, t, 0.25); f.frequency.setTargetAtTime(corte, t, 0.2); if (l.pan) l.pan.setTargetAtTime(pan, t, 0.15);
      if (!oye) { if (c) for (const q of c.sucesos) q.sono = 1; if (bucle && ++calla > 12) { bucle.stop(); bucle = null; } return; } calla = 0;
      if (!B) { B = haz(hz); for (const k in B) { const b = ac.createBuffer(1, B[k].length, hz); b.getChannelData(0).set(B[k]); B[k] = b; } for (const q of c.sucesos) q.sono = 1; }
      if (c.hay && !bucle) { bucle = ac.createBufferSource(); bucle.buffer = B.murmullo; bucle.loop = true; bucle.connect(fondo); bucle.start(0, Math.random() * 5); } fondo.gain.setTargetAtTime(c.hay ? (0.16 + c.animo * 0.4) * poco : 0, t, 0.4);
      for (const q of c.sucesos) if (!q.sono) {
        q.sono = 1; if (q.q === 'gol') { if (c.hay) { da('gol'); da('palmas', 1, 1.2); } da('pita', 0.8, 0.5); } else if (q.q === 'tiro') da('golpe', 1); else if (q.q === 'toque') da('golpe', 0.4); else if (q.q === 'palo') { da('golpe', 0.7); if (c.hay) da('uy', 1, 0.15); } else if (q.q === 'parada') { da('golpe', 0.6); if (c.hay) { da('uy', 0.7, 0.1); da('palmas', 0.4, 0.8); } }
        else if (q.q === 'descanso' || q.q === 'final') { da('pita', 1); da('pita', 1, 0.6); da('pitalargo', 1, 1.2); if (c.hay) da('palmas', 0.9, 1.6); } else if (['saque', 'vuelve', 'pita'].includes(q.q)) da('pita', 1);
      }
    },
    get suenan() { return van.size; },
  };
}
