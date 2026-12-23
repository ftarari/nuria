// Síntesis de los sonidos de NurIA. Todo se calcula en el propio móvil: no hay grabaciones.
// Funciones puras (sin Web Audio) para poder probarlas fuera del navegador.
//   piano, órgano, flauta, violín, clarinete, trompeta: síntesis aditiva con envolventes por parcial
//   guitarra y arpa: Karplus-Strong con retardo fraccionario (paso todo) y caja de resonancia
//   campana: parciales de campana de carillón, afinados a la nota de golpe (zumbido, octava, duodécima…) en dobletes
//   campanilla, marimba, xilófono: barras y campanas de mano con sus parciales propios
//   palmas, cajón, castañuelas, pandereta, tambor, triángulo: ruido filtrado y modos resonantes

export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Generador pseudoaleatorio con semilla: cada nota suena siempre igual
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1; };
}

// Suma un parcial: seno recursivo (sin llamar a Math.sin en cada muestra) con envolvente
// env: { a: ataque (s), d1/d2: constantes de caída (s) de dos tramos, mix: peso del tramo lento, s: nivel sostenido }
function partial(out, sr, f, amp, env, phase = 0, vib = null) {
  if (f <= 20 || f >= sr * 0.45 || amp <= 0) return;
  const n = out.length;
  const att = Math.max(1, Math.round((env.a || 0.003) * sr));
  const k1 = env.d1 ? Math.exp(-1 / (env.d1 * sr)) : 1;
  const k2 = env.d2 ? Math.exp(-1 / (env.d2 * sr)) : 1;
  const mix = env.mix ?? 0;
  const sus = env.s ?? 0;
  let e1 = 1 - mix, e2 = mix;
  if (!vib) {
    const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w);
    let y1 = Math.sin(phase - w), y2 = Math.sin(phase - 2 * w);
    for (let i = 0; i < n; i++) {
      const y = c * y1 - y2; y2 = y1; y1 = y;
      const a = i < att ? 0.5 - 0.5 * Math.cos(Math.PI * i / att) : 1;
      out[i] += amp * a * (sus + (1 - sus) * (e1 + e2)) * y;
      if (i >= att) { e1 *= k1; e2 *= k2; }
    }
    return;
  }
  // Con vibrato: fase acumulada (más cara, solo para instrumentos sostenidos)
  let ph = phase;
  const vd = Math.round((vib.delay || 0) * sr), vr = Math.round((vib.ramp || 0.3) * sr);
  for (let i = 0; i < n; i++) {
    const g = i < vd ? 0 : Math.min(1, (i - vd) / vr);
    const fi = f * (1 + g * vib.depth * Math.sin(2 * Math.PI * vib.rate * i / sr));
    ph += 2 * Math.PI * fi / sr;
    const a = i < att ? 0.5 - 0.5 * Math.cos(Math.PI * i / att) : 1;
    out[i] += amp * a * (sus + (1 - sus) * (e1 + e2)) * Math.sin(ph);
    if (i >= att) { e1 *= k1; e2 *= k2; }
  }
}

// Filtro bicuadrático (RBJ) aplicado en el sitio
function biquad(x, sr, type, f0, Q, gainDb = 0) {
  const A = Math.pow(10, gainDb / 40), w = 2 * Math.PI * f0 / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * Q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
  else { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cs; a2 = 1 - al / A; } // pico
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y;
  }
  return x;
}

// Ruido con envolvente exponencial
function noiseBurst(n, sr, seed, decay, att = 0.0005) {
  const r = rng(seed), out = new Float32Array(n);
  const k = Math.exp(-1 / (decay * sr)), na = Math.max(1, Math.round(att * sr));
  let e = 1;
  for (let i = 0; i < n; i++) { out[i] = r() * (i < na ? i / na : e); if (i >= na) e *= k; }
  return out;
}
function addInto(out, x, g = 1, at = 0) { for (let i = 0; i < x.length && i + at < out.length; i++) out[i + at] += g * x[i]; }
function normalize(out, peak = 0.9) {
  let m = 0; for (let i = 0; i < out.length; i++) m = Math.max(m, Math.abs(out[i]));
  if (m > 0) { const g = peak / m; for (let i = 0; i < out.length; i++) out[i] *= g; }
  return out;
}
function fadeTail(out, sr, ms = 40) {
  const n = Math.min(out.length, Math.round(ms * sr / 1000));
  for (let i = 0; i < n; i++) out[out.length - 1 - i] *= i / n;
  return out;
}

// ---------- Instrumentos de altura definida ----------
function piano(f, sr, m) {
  const dur = Math.max(1.6, Math.min(3.2, 3.2 - (m - 48) * 0.03));
  const out = new Float32Array(Math.round(dur * sr));
  const B = 0.00008 + 0.00045 * Math.pow(f / 1000, 1.4);  // inarmonicidad de la cuerda
  const bright = Math.max(0.5, Math.min(1.2, 1.15 - (m - 60) * 0.012));
  const N = Math.min(18, Math.floor(7000 / f));
  for (let n = 1; n <= N; n++) {
    const fn = n * f * Math.sqrt(1 + B * n * n);
    // Espectro del martillo (golpe a 1/7 de la cuerda) y caída con la frecuencia
    const comb = Math.abs(Math.sin(Math.PI * n / 7)) * 0.75 + 0.25;
    const amp = comb * Math.pow(n, -1.15) * Math.exp(-(n - 1) * (0.11 / bright)) * (n === 1 ? 1 : 0.9);
    const d1 = (0.42 / (1 + 0.32 * (n - 1))) * (440 / f) ** 0.35;
    const d2 = (2.6 / (1 + 0.18 * (n - 1))) * (440 / f) ** 0.45;
    const env = { a: 0.002 + 0.0006 * n, d1, d2, mix: 0.32 };
    // Dos cuerdas por nota, ligeramente desafinadas: el batido da cuerpo
    const det = 1 + (0.00045 + 0.0001 * (n % 3));
    partial(out, sr, fn, amp * 0.55, env, 0.3 * n);
    if (n <= 8) partial(out, sr, fn * det, amp * 0.45, env, 1.1 * n);
    else partial(out, sr, fn, amp * 0.45, env, 0.3 * n + 0.8);
  }
  // Golpe del martillo
  const ham = noiseBurst(Math.round(0.03 * sr), sr, 7 + m, 0.006);
  biquad(ham, sr, 'lp', Math.min(6000, f * 6), 0.7);
  addInto(out, ham, 0.05);
  return normalize(fadeTail(out, sr, 400), 0.85);
}

function organo(f, sr, m) {
  const out = new Float32Array(Math.round(3.6 * sr));
  // Registros de 8', 4', 2 2/3', 2', 1 3/5', 1'
  const reg = [[1, 1], [2, 0.55], [3, 0.32], [4, 0.36], [5, 0.12], [6, 0.12], [8, 0.08]];
  for (const [r, a] of reg) {
    partial(out, sr, f * r, a, { a: 0.03, s: 1 }, r);
    partial(out, sr, f * r * 1.0012, a * 0.35, { a: 0.04, s: 1 }, r * 2.1);
  }
  // Soplo de arranque
  const ch = noiseBurst(Math.round(0.08 * sr), sr, 11 + m, 0.02, 0.005);
  biquad(ch, sr, 'bp', Math.min(5000, f * 3), 2);
  addInto(out, ch, 0.12);
  return normalize(out, 0.7);
}

function flauta(f, sr, m) {
  const out = new Float32Array(Math.round(3.6 * sr));
  const vib = { rate: 5.2, depth: 0.0035, delay: 0.25, ramp: 0.35 };
  partial(out, sr, f, 1, { a: 0.07, s: 0.85, d1: 0.6 }, 0, vib);
  partial(out, sr, 2 * f, 0.22, { a: 0.09, s: 0.85, d1: 0.6 }, 1, vib);
  partial(out, sr, 3 * f, 0.08, { a: 0.1, s: 0.85, d1: 0.6 }, 2, vib);
  // Aire
  const air = noiseBurst(out.length, sr, 13 + m, 0.35, 0.03);
  biquad(air, sr, 'bp', Math.min(8000, f * 2), 1.2);
  addInto(out, air, 0.06);
  return normalize(out, 0.7);
}

function violin(f, sr, m) {
  const out = new Float32Array(Math.round(3.6 * sr));
  const vib = { rate: 5.6, depth: 0.006, delay: 0.18, ramp: 0.3 };
  const N = Math.min(24, Math.floor(9000 / f));
  // Resonancias del cuerpo del violín (aproximadas)
  const body = (x) => 0.35 + Math.exp(-(((x - 520) / 220) ** 2)) * 0.9 + Math.exp(-(((x - 3000) / 900) ** 2)) * 0.7 + Math.exp(-(((x - 1500) / 500) ** 2)) * 0.4;
  for (let n = 1; n <= N; n++) partial(out, sr, n * f, body(n * f) / n, { a: 0.09 + 0.004 * n, s: 0.9, d1: 0.8 }, n * 0.7, vib);
  const bow = noiseBurst(out.length, sr, 17 + m, 0.5, 0.05);
  biquad(bow, sr, 'bp', 2500, 0.8);
  addInto(out, bow, 0.015);
  return normalize(out, 0.7);
}

function clarinete(f, sr, m) {
  const out = new Float32Array(Math.round(3.6 * sr));
  const amps = [1, 0.06, 0.55, 0.05, 0.32, 0.04, 0.2, 0.03, 0.12, 0.02, 0.07];
  amps.forEach((a, i) => partial(out, sr, (i + 1) * f, a, { a: 0.04 + 0.004 * i, s: 0.9, d1: 0.9 }, i, { rate: 4.5, depth: 0.0015, delay: 0.3, ramp: 0.4 }));
  return normalize(out, 0.7);
}

function trompeta(f, sr, m) {
  const out = new Float32Array(Math.round(3.6 * sr));
  const N = Math.min(16, Math.floor(9000 / f));
  for (let n = 1; n <= N; n++) {
    const a = Math.exp(-0.18 * Math.abs(n - 3)) / (1 + 0.05 * n);
    // Los armónicos agudos entran más tarde: el «metal» se abre
    partial(out, sr, n * f, a, { a: 0.02 + 0.007 * n, s: 0.8, d1: 0.5 }, n, { rate: 5, depth: 0.003, delay: 0.35, ramp: 0.4 });
  }
  return normalize(out, 0.7);
}

// Karplus-Strong con retardo fraccionario, posición de pulsación y caja de resonancia
function cuerdaPulsada(f, sr, m, { dur = 3, t60 = 3, bright = 0.5, pos = 0.14, bodyRes = true, seed = 1 } = {}) {
  const n = Math.round(dur * sr);
  const out = new Float32Array(n);
  // El filtro de promedio añade medio muestreo de retardo
  const P = sr / f - 0.5;
  const N = Math.floor(P);
  const frac = P - N;
  const C = (1 - frac) / (1 + frac);               // paso todo para afinar la fracción
  const g = Math.pow(10, -3 / (f * t60));          // pérdida por periodo para el T60 deseado
  const buf = new Float32Array(N + 2);
  const r = rng(seed + m * 31);
  // Excitación: ruido suavizado y peine según el punto de pulsación
  const ex = new Float32Array(N + 2);
  for (let i = 0; i < ex.length; i++) ex[i] = r();
  let lp = 0; for (let i = 0; i < ex.length; i++) { lp += bright * (ex[i] - lp); ex[i] = lp; }
  const d = Math.max(1, Math.round(pos * N));
  for (let i = 0; i < buf.length; i++) buf[i] = ex[i] - (i >= d ? ex[i - d] : 0);
  let mean = 0; for (const v of buf) mean += v; mean /= buf.length; for (let i = 0; i < buf.length; i++) buf[i] -= mean;
  let idx = 0, prev = 0, apX = 0, apY = 0;
  const L = buf.length;
  for (let i = 0; i < n; i++) {
    const cur = buf[idx];
    const avg = 0.5 * (cur + prev); prev = cur;
    const y = C * avg + apX - C * apY; apX = avg; apY = y;   // paso todo de primer orden
    out[i] = cur;
    buf[idx] = g * y;
    idx++; if (idx >= N) idx = 0;
  }
  if (L > N) { /* el búfer extra solo sirve de margen */ }
  // Bloqueo de continua
  let x1 = 0, y1 = 0; for (let i = 0; i < n; i++) { const y = out[i] - x1 + 0.995 * y1; x1 = out[i]; y1 = y; out[i] = y; }
  if (bodyRes) {
    const b1 = biquad(Float32Array.from(out), sr, 'bp', 105, 6);
    const b2 = biquad(Float32Array.from(out), sr, 'bp', 220, 5);
    const b3 = biquad(Float32Array.from(out), sr, 'bp', 480, 3);
    for (let i = 0; i < n; i++) out[i] += 1.2 * b1[i] + 0.8 * b2[i] + 0.4 * b3[i];
  }
  return normalize(fadeTail(out, sr, 60), 0.85);
}
const guitarra = (f, sr, m) => cuerdaPulsada(f, sr, m, { dur: 3, t60: Math.max(1.4, 4.2 - (m - 40) * 0.07), bright: 0.45, pos: 0.13, seed: 3 });
const arpa = (f, sr, m) => cuerdaPulsada(f, sr, m, { dur: 3.2, t60: Math.max(2, 5 - (m - 40) * 0.06), bright: 0.3, pos: 0.5, bodyRes: false, seed: 5 });

// Campana de torre afinada como las de un carillón: la nota de golpe f manda, y el zumbido (una octava por debajo),
// la octava, la duodécima y la doble octava están exactamente en su sitio.
// La tercera menor propia de las campanas de iglesia choca con las melodías en modo mayor (dos campanas seguidas suenan
// desafinadas aunque no lo estén): aquí solo da color al golpe y se apaga enseguida.
function campana(f, sr, m) {
  const out = new Float32Array(Math.round(4 * sr));
  const P = [ // [razón, amplitud, caída (s)]
    [0.5, 0.2, 2.6], [1, 1, 2.1], [1.2, 0.07, 0.35], [2, 0.6, 1.5], [3, 0.34, 0.95],
    [4, 0.2, 0.6], [5, 0.08, 0.35], [6.02, 0.06, 0.25], [8.1, 0.05, 0.14], [10.9, 0.03, 0.08],
  ];
  const sc = Math.pow(330 / f, 0.35);
  for (const [r, a, d] of P) {
    const env = { a: r < 1 ? 0.02 : 0.0015, d1: d * sc * 0.35, d2: d * sc, mix: 0.7 };
    // El fuerte, exacto; el flojo, a menos de medio hercio: la campana «late» despacio sin moverse de la nota
    partial(out, sr, f * r, a * 0.75, env, r * 3);
    partial(out, sr, f * r + 0.4, a * 0.25, env, r * 3 + 0.9);
  }
  const hit = noiseBurst(Math.round(0.05 * sr), sr, 19 + m, 0.006);
  biquad(hit, sr, 'hp', 2500, 0.7);
  addInto(out, hit, 0.05);
  return normalize(fadeTail(out, sr, 300), 0.85);
}

// Campana de mano: fundamental muy clara (para ordenar por altura sin dudas)
function campanilla(f, sr, m) {
  const out = new Float32Array(Math.round(2.6 * sr));
  const P = [[1, 1, 1.9], [3.0, 0.22, 0.9], [5.4, 0.07, 0.35], [8.9, 0.03, 0.15]];
  for (const [r, a, d] of P) {
    partial(out, sr, f * r, a * 0.85, { a: 0.002, d1: d * 0.4, d2: d, mix: 0.75 }, r);
    partial(out, sr, f * r * 1.0004, a * 0.15, { a: 0.002, d1: d * 0.4, d2: d, mix: 0.75 }, r + 1);
  }
  return normalize(fadeTail(out, sr, 80), 0.8);
}

function marimba(f, sr, m) {
  const out = new Float32Array(Math.round(1.6 * sr));
  partial(out, sr, f, 1, { a: 0.003, d1: 0.9 * Math.pow(262 / f, 0.4) });
  partial(out, sr, 3.93 * f, 0.22, { a: 0.002, d1: 0.18 });
  partial(out, sr, 9.2 * f, 0.06, { a: 0.001, d1: 0.05 });
  const mal = noiseBurst(Math.round(0.02 * sr), sr, 23 + m, 0.003);
  biquad(mal, sr, 'lp', 2500, 0.7);
  addInto(out, mal, 0.06);
  return normalize(fadeTail(out, sr), 0.8);
}
function xilofono(f, sr, m) {
  const out = new Float32Array(Math.round(1.1 * sr));
  partial(out, sr, f, 1, { a: 0.001, d1: 0.35 * Math.pow(523 / f, 0.4) });
  partial(out, sr, 3.0 * f, 0.4, { a: 0.001, d1: 0.12 });
  partial(out, sr, 6.0 * f, 0.15, { a: 0.001, d1: 0.05 });
  return normalize(fadeTail(out, sr), 0.8);
}

// ---------- Percusión ----------
function palmas(sr, v = 0) {
  const out = new Float32Array(Math.round(0.35 * sr));
  // Varias manos casi a la vez y una cola breve
  [0, 0.009, 0.017, 0.026].forEach((t, k) => addInto(out, noiseBurst(Math.round(0.012 * sr), sr, 29 + k + v * 7, 0.003), k === 3 ? 1 : 0.7, Math.round(t * sr)));
  addInto(out, noiseBurst(Math.round(0.3 * sr), sr, 31 + v, 0.045, 0.002), 0.5, Math.round(0.026 * sr));
  biquad(out, sr, 'bp', 1300 + v * 120, 1.1);
  biquad(out, sr, 'hp', 500, 0.7);
  return normalize(out, 0.85);
}
function cajon(sr, grave = true, v = 0) {
  const n = Math.round(0.5 * sr), out = new Float32Array(n);
  if (grave) {
    // Bajo: modo de la tapa con una pequeña caída de altura
    let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; const fr = 72 + 55 * Math.exp(-t / 0.025); ph += 2 * Math.PI * fr / sr; out[i] = Math.sin(ph) * Math.exp(-t / 0.13); }
    const s = noiseBurst(Math.round(0.05 * sr), sr, 37 + v, 0.008); biquad(s, sr, 'lp', 900, 0.7); addInto(out, s, 0.25);
  } else {
    // Golpe agudo («slap») con la bordonera
    const s = noiseBurst(Math.round(0.25 * sr), sr, 41 + v, 0.05); biquad(s, sr, 'bp', 2400, 0.9); addInto(out, s, 0.8);
    let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * 330 / sr; out[i] += 0.35 * Math.sin(ph) * Math.exp(-t / 0.03); }
  }
  return normalize(out, 0.85);
}
function castanuelas(sr) {
  const out = new Float32Array(Math.round(0.25 * sr));
  for (const [t, g] of [[0, 0.8], [0.03, 1]]) {
    const c = noiseBurst(Math.round(0.06 * sr), sr, 43 + t * 100, 0.004);
    const a = biquad(Float32Array.from(c), sr, 'bp', 2300, 9), b = biquad(Float32Array.from(c), sr, 'bp', 3900, 8);
    for (let i = 0; i < c.length; i++) c[i] = a[i] + 0.6 * b[i];
    addInto(out, c, g, Math.round(t * sr));
  }
  return normalize(out, 0.85);
}
function pandereta(sr) {
  const n = Math.round(0.6 * sr), out = new Float32Array(n);
  const r = rng(47);
  for (let i = 0; i < n; i++) { const t = i / sr; out[i] = r() * Math.exp(-t / 0.12) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 38 * t)); }
  biquad(out, sr, 'hp', 5000, 0.7);
  for (const fr of [5200, 7300, 9100]) partial(out, sr, fr, 0.08, { a: 0.001, d1: 0.15 });
  const skin = noiseBurst(Math.round(0.08 * sr), sr, 53, 0.02); biquad(skin, sr, 'bp', 400, 2); addInto(out, skin, 0.3);
  return normalize(out, 0.8);
}
function tambor(sr) {
  const n = Math.round(0.7 * sr), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; const fr = 110 + 60 * Math.exp(-t / 0.03); ph += 2 * Math.PI * fr / sr; out[i] = Math.sin(ph) * Math.exp(-t / 0.22) + 0.35 * Math.sin(ph * 1.59) * Math.exp(-t / 0.1); }
  const s = noiseBurst(Math.round(0.3 * sr), sr, 59, 0.07); biquad(s, sr, 'bp', 1800, 0.6); addInto(out, s, 0.25);
  return normalize(out, 0.85);
}
function triangulo(sr) {
  const out = new Float32Array(Math.round(3 * sr));
  for (const [fr, a, d] of [[1250, 0.4, 1.8], [3410, 0.7, 2.4], [4870, 0.5, 2.0], [6730, 0.35, 1.5], [8650, 0.2, 1.0]]) partial(out, sr, fr, a, { a: 0.001, d1: d });
  return normalize(fadeTail(out, sr, 100), 0.6);
}

export const INSTR = {
  piano: { name: 'Piano', fn: piano, sustain: false },
  guitarra: { name: 'Guitarra', fn: guitarra, sustain: false },
  arpa: { name: 'Arpa', fn: arpa, sustain: false },
  campana: { name: 'Campana', fn: campana, sustain: false, tau: 0.3 },
  campanilla: { name: 'Campanilla', fn: campanilla, sustain: false },
  marimba: { name: 'Marimba', fn: marimba, sustain: false },
  xilofono: { name: 'Xilófono', fn: xilofono, sustain: false },
  organo: { name: 'Órgano', fn: organo, sustain: true },
  flauta: { name: 'Flauta', fn: flauta, sustain: true },
  violin: { name: 'Violín', fn: violin, sustain: true },
  clarinete: { name: 'Clarinete', fn: clarinete, sustain: true },
  trompeta: { name: 'Trompeta', fn: trompeta, sustain: true },
};
export const PERC = {
  palmas: { name: 'Palmas', fn: (sr) => palmas(sr) },
  palmas2: { name: 'Palmas', fn: (sr) => palmas(sr, 3) },
  cajon: { name: 'Cajón', fn: (sr) => cajon(sr, true) },
  cajon2: { name: 'Cajón', fn: (sr) => cajon(sr, false) },
  castanuelas: { name: 'Castañuelas', fn: castanuelas },
  pandereta: { name: 'Pandereta', fn: pandereta },
  tambor: { name: 'Tambor', fn: tambor },
  triangulo: { name: 'Triángulo', fn: triangulo },
};

// Devuelve las muestras de una nota (o de un golpe de percusión si m es null)
export function render(inst, m, sr) {
  if (PERC[inst]) return fadeTail(PERC[inst].fn(sr), sr, 30);
  const I = INSTR[inst] || INSTR.piano;
  return fadeTail(I.fn(hz(m), sr, m), sr, 30);
}
