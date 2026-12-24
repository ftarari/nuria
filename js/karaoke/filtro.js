// Baja la voz del cantante y cambia el tono de una grabación, mientras suena. Es un AudioWorklet: corre en el hilo del sonido.
// La voz: en casi todos los discos está en el centro, igual en los dos lados. Para cada frecuencia se calcula qué parte es común a los
// dos (Vickers, «Frequency-domain two- to three-channel upmix», 2009) y se quita, menos los graves, donde están el bajo y el bombo.
// El tono: cada pico del espectro se corre a su sitio con las frecuencias de alrededor (Laroche y Dolson, 1999), los dos lados a la vez.
const N = 4096, M = N / 2, SALTO = 1024;
const COS = new Float32Array(M), SEN = new Float32Array(M), VUELTA = new Uint16Array(N), VENT = new Float32Array(N);
for (let i = 0; i < M; i++) { COS[i] = Math.cos(2 * Math.PI * i / N); SEN[i] = -Math.sin(2 * Math.PI * i / N); }
for (let i = 0, b = 12; i < N; i++) { let r = 0; for (let k = 0; k < b; k++) if (i & (1 << k)) r |= 1 << (b - 1 - k); VUELTA[i] = r; VENT[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); }
function fft(re, im) {
  for (let i = 0; i < N; i++) { const j = VUELTA[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let t = 2; t <= N; t <<= 1) { const m = t >> 1, p = N / t; for (let i = 0; i < N; i += t) for (let j = 0, k = 0; j < m; j++, k += p) { const a = i + j, b = a + m, x = re[b] * COS[k] - im[b] * SEN[k], y = re[b] * SEN[k] + im[b] * COS[k]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
}
const F = () => new Float32Array(M + 1);

registerProcessor('nuria-voz', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.eL = new Float32Array(N); this.eR = new Float32Array(N); this.sL = new Float32Array(N); this.sR = new Float32Array(N); this.p = 0; this.n = 0;
    this.re = new Float32Array(N); this.im = new Float32Array(N); [this.a, this.b, this.c, this.d, this.e, this.f, this.g, this.h, this.mag, this.gira, this.giraN, this.alfa] = Array.from({ length: 12 }, F);
    this.voz = 0; this.vozYa = 0; this.beta = 1; this.lados = 0; this.centro = 0; this.vistos = 0; this.dicho = 0;
    this.banda = F(); for (let k = 0; k <= M; k++) { const hz = k * sampleRate / N, s = (x, a, z) => Math.max(0, Math.min(1, (x - a) / (z - a))); this.banda[k] = s(hz, 90, 190) * (1 - s(hz, 9000, 13000)); }
    this.port.onmessage = (m) => { if (m.data.voz != null) this.voz = m.data.voz; if (m.data.tono != null) { const b = 2 ** (m.data.tono / 12); if ((b === 1) !== (this.beta === 1)) this.gira.fill(0); this.beta = b; } };
  }
  cuadro() {
    const { re, im, a, b, c, d, eL, eR, sL, sR, p } = this;
    for (let i = 0; i < N; i++) { const j = (p + i) & (N - 1), w = VENT[i]; re[i] = eL[j] * w; im[i] = eR[j] * w; }
    if (this.voz < 0.005 && this.vozYa < 0.005 && this.beta === 1) { for (let i = 0; i < N; i++) { const j = (p + i) & (N - 1), w = VENT[i] * 0.5; sL[j] += re[i] * w; sR[j] += im[i] * w; } return; }
    fft(re, im); this.vozYa += (this.voz - this.vozYa) * 0.35; let S = 0, D = 0;
    for (let k = 0; k <= M; k++) { // a, b: el lado izquierdo; c, d: el derecho
      const q = (N - k) & (N - 1); let lr = (re[k] + re[q]) / 2, li = (im[k] - im[q]) / 2, rr = (im[k] + im[q]) / 2, ri = (re[q] - re[k]) / 2;
      const sr = lr + rr, si = li + ri, dr = lr - rr, di = li - ri, s2 = sr * sr + si * si, d2 = dr * dr + di * di; S += s2; D += d2;
      const al = Math.max(0, 0.5 * (1 - Math.sqrt(d2 / (s2 + 1e-12)))); this.alfa[k] += (al - this.alfa[k]) * (al > this.alfa[k] ? 0.75 : 0.45);
      const g = this.alfa[k] * this.vozYa * this.banda[k]; a[k] = lr - g * sr; b[k] = li - g * si; c[k] = rr - g * sr; d[k] = ri - g * si;
    }
    // ¿Es estéreo de verdad? Si los dos lados son iguales, quitar el centro la dejaría muda
    if (S > 1) { this.lados += D; this.centro += S; if (++this.vistos % 90 === 0 && this.dicho < 4) { this.dicho++; this.port.postMessage({ mono: this.lados / this.centro < 2e-4 }); } }
    let [w, x, y, z] = [a, b, c, d]; if (this.beta !== 1) { this.corre(); w = this.e; x = this.f; y = this.g; z = this.h; }
    re[0] = w[0]; im[0] = y[0]; re[M] = w[M]; im[M] = y[M];
    // De vuelta, los dos lados a la vez. La transformada inversa es la directa con todo conjugado
    for (let k = 1; k < M; k++) { re[k] = w[k] - z[k]; im[k] = -(x[k] + y[k]); re[N - k] = w[k] + z[k]; im[N - k] = -(y[k] - x[k]); } im[0] = -im[0]; im[M] = -im[M];
    fft(re, im); for (let i = 0; i < N; i++) { const j = (p + i) & (N - 1), v = VENT[i] * 0.5 / N; sL[j] += re[i] * v; sR[j] -= im[i] * v; }
  }
  corre() {
    const { a, b, c, d, e, f, g, h, mag, gira, giraN, beta } = this; e.fill(0); f.fill(0); g.fill(0); h.fill(0); giraN.fill(0);
    for (let k = 0; k <= M; k++) mag[k] = a[k] * a[k] + b[k] * b[k] + c[k] * c[k] + d[k] * d[k];
    let ini = 0, pico = -1;
    const pon = (fin) => { // el trozo [ini, fin) alrededor de su pico
      const l = Math.log(mag[pico - 1] + 1e-20), m = Math.log(mag[pico] + 1e-20), r = Math.log(mag[pico + 1] + 1e-20), q = l - 2 * m + r, fr = pico + (q ? Math.max(-0.5, Math.min(0.5, 0.5 * (l - r) / q)) : 0), sube = fr * (beta - 1), dk = Math.round(sube);
      let fase = gira[pico] + 2 * Math.PI * sube * SALTO / N; fase -= 2 * Math.PI * Math.floor(fase / (2 * Math.PI)); const co = Math.cos(fase), se = Math.sin(fase);
      for (let k = ini; k < fin; k++) { giraN[k] = fase; const t = k + dk; if (t < 1 || t >= M) continue; e[t] += a[k] * co - b[k] * se; f[t] += a[k] * se + b[k] * co; g[t] += c[k] * co - d[k] * se; h[t] += c[k] * se + d[k] * co; }
    };
    for (let k = 2; k < M - 1; k++) if (mag[k] > mag[k - 1] && mag[k] > mag[k - 2] && mag[k] >= mag[k + 1] && mag[k] >= mag[k + 2]) {
      if (pico < 0) { pico = k; continue; } let v = pico; for (let j = pico + 1; j < k; j++) if (mag[j] < mag[v]) v = j; pon(v); ini = v; pico = k;
    }
    if (pico > 0) pon(M); this.gira = giraN; this.giraN = gira;
  }
  process([en], [sal]) {
    const l = en[0], r = en[1] || en[0], n = sal[0].length, L = sal[0], R = sal[1] || sal[0];
    for (let i = 0; i < n; i++) {
      const p = this.p; L[i] = this.sL[p]; R[i] = this.sR[p]; this.sL[p] = this.sR[p] = 0; this.eL[p] = l ? l[i] : 0; this.eR[p] = r ? r[i] : 0;
      this.p = (p + 1) & (N - 1); if (++this.n === SALTO) { this.n = 0; this.cuadro(); }
    }
    return true;
  }
});
