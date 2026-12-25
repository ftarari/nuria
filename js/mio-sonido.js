// Canciones de «Lo mío»: de cada una se guardan hasta tres fragmentos de unos nueve segundos, al mismo volumen que las
// demás grabaciones de NurIA. Aquí se eligen los trozos, se igualan y se escriben; no hay nada de pantalla.
import { enEste } from './util.js';
export const DUR = 9, SR = 48000;   // segundos de cada fragmento; muestras por segundo
const VOLUMEN = -17;                // LUFS (ITU-R BS.1770), como los fragmentos de ópera y zarzuela
const respira = () => new Promise((r) => setTimeout(r));

// ---------- Elegir los trozos ----------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let s = 2; s <= n; s <<= 1) {
    const a = -2 * Math.PI / s, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += s) for (let k = 0, cr = 1, ci = 0; k < s / 2; k++) {
      const p = i + k, q = p + s / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
      re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      const c = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = c;
    }
  }
}
// Qué notas suenan en cada cuarto de segundo (doce, sin distinguir la octava), respecto a lo habitual en la canción.
// Con esto se sabe si dos trozos dicen lo mismo: un estribillo que se repite, por ejemplo.
async function notas(x, sr) {
  const N = 4096, salto = sr / 4, n = Math.max(1, Math.floor((x.length - N) / salto) + 1), out = [], re = new Float64Array(N), im = new Float64Array(N);
  const clase = Array.from({ length: N / 2 }, (_, k) => { const f = k * sr / N; return f < 110 || f > 2100 ? -1 : ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12; });
  const media = new Float64Array(12);
  for (let i = 0; i < n; i++) {
    const at = Math.round(i * salto);
    for (let k = 0; k < N; k++) { re[k] = (x[at + k] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / N)); im[k] = 0; }
    fft(re, im);
    const c = new Float64Array(12); let s = 0;
    for (let k = 1; k < N / 2; k++) if (clase[k] >= 0) c[clase[k]] += Math.hypot(re[k], im[k]);
    for (const v of c) s += v * v; s = Math.sqrt(s) || 1;
    for (let k = 0; k < 12; k++) media[k] += (c[k] /= s) / n;
    out.push(c);
    if (i % 60 === 59) await respira();
  }
  for (const c of out) { let s = 0; for (let k = 0; k < 12; k++) { c[k] -= media[k]; s += c[k] * c[k]; } s = Math.sqrt(s) || 1; for (let k = 0; k < 12; k++) c[k] /= s; }
  return out;
}
// Parecido entre los trozos que empiezan en a y en b (en cuartos de segundo), aunque uno vaya adelantado: 1, idénticos
export function parecido(C, a, b, largo = DUR * 4) {
  let mejor = -1;
  for (let o = -16; o <= 16; o++) {
    let s = 0, n = 0;
    for (let i = Math.max(0, -o); i < largo - Math.max(0, o); i++) { const p = C[a + i], q = C[b + i + o]; if (!p || !q) continue; for (let k = 0; k < 12; k++) s += p[k] * q[k]; n++; }
    if (n >= 18) mejor = Math.max(mejor, s / n);
  }
  return mejor;
}
// x: la canción en mono, a sr muestras por segundo. Devuelve dónde empieza cada fragmento, en segundos, cuánto dura y si hay
// dos que suenan casi igual. Se busca uno en cada parte de la canción: con cuerpo, sin silencios, que empiece donde entra
// una frase y que no repita lo que ya hay en otro.
export async function eligeTrozos(x, sr) {
  const paso = 0.1, h = Math.round(sr * paso), n = Math.floor(x.length / h), E = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 1e-10; for (let k = i * h; k < (i + 1) * h; k++) s += x[k] * x[k]; E[i] = 10 * Math.log10(s / h); }
  const alto = Float32Array.from(E).sort()[Math.floor(n * 0.9)] ?? -100;
  if (n < 10 || alto < -60) return null; // no suena nada
  let a = 0, b = n; while (a < b && E[a] < alto - 30) a++; while (b > a && E[b - 1] < alto - 30) b--;
  const largo = (b - a) * paso;
  if (largo < DUR + 2) return { ini: [a * paso], dur: Math.min(DUR, largo), iguales: false };
  const cuantos = Math.min(3, Math.floor(largo / (DUR + 3))), W = DUR / paso, S = [0];
  for (let i = 0; i < n; i++) S.push(S[i] + E[i]);
  const media = (i, j) => { i = Math.max(0, Math.round(i)); j = Math.min(n, Math.round(j)); return j > i ? (S[j] - S[i]) / (j - i) : alto - 40; };
  const bajo = [0]; for (let i = 0; i < n; i++) bajo.push(bajo[i] + (E[i] < alto - 24));
  const nota = (s) => (media(s, s + W) - alto) / 6 - 6 * (bajo[Math.min(n, s + W)] - bajo[s]) / W + 0.13 * Math.max(0, Math.min(15, media(s + 1, s + 6) - media(s - 5, s)));
  const C = cuantos > 1 ? await notas(x, sr) : [], ancho = (b - W - a) / cuantos, sel = [];
  // Primero el de en medio, donde suele estar lo más conocido; los otros, distintos de él
  for (const z of [Math.floor(cuantos / 2), ...Array.from({ length: cuantos }, (_, i) => i).filter((i) => i !== Math.floor(cuantos / 2))]) {
    const l = []; for (let s = Math.ceil(a + z * ancho); s < a + (z + 1) * ancho; s++) l.push([nota(s), s]);
    l.sort((p, q) => q[0] - p[0]);
    let mejor = null;
    for (const [v, s] of l.slice(0, 160)) {
      if (mejor && v <= mejor.v) break; // los que quedan no pueden ganarle
      if (sel.some((o) => Math.abs(o.s - s) < W + 5)) continue;
      const p = sel.length ? Math.max(...sel.map((o) => parecido(C, Math.round(o.s * paso * 4), Math.round(s * paso * 4)))) : 0, t = v - 9 * Math.max(0, p - 0.5);
      if (!mejor || t > mejor.v) mejor = { v: t, s, p };
    }
    if (mejor) sel.push(mejor);
    await respira();
  }
  sel.sort((p, q) => p.s - q.s);
  return { ini: sel.map((o) => Math.max(0, o.s * paso - 0.08)), dur: DUR, iguales: sel.some((o) => o.p > 0.72) };
}

// ---------- Igualar el volumen ----------
const filtro = (x, [b0, b1, b2, a1, a2]) => { const y = new Float32Array(x.length); let p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * p + b2 * q - a1 * r - a2 * s; q = p; p = x[i]; s = r; r = y[i] = v; } return y; };
const K = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
export function sonoridad(ch) { // ch: canales a 48 kHz
  const f = ch.map((c) => filtro(filtro(c, K[0]), K[1])), B = 19200, H = 4800, l = [];
  for (let i = 0; i + B <= f[0].length; i += H) { let s = 0; for (const c of f) for (let k = i; k < i + B; k++) s += c[k] * c[k]; l.push(s / B); }
  const L = (z) => -0.691 + 10 * Math.log10(z + 1e-12), m = (v) => v.reduce((p, q) => p + q, 0) / (v.length || 1);
  const g = l.filter((z) => L(z) > -70), u = L(m(g)) - 10;
  return L(m(g.filter((z) => L(z) > u)));
}
// Recorta [ini, ini + dur] segundos, con entrada y salida suaves y al volumen de las demás
export function recorta(ch, ini, dur) {
  const a = Math.round(ini * SR), n = Math.min(Math.round(dur * SR), ch[0].length - a);
  let out = ch.slice(0, 2).map((c) => c.slice(a, a + n));
  if (out.length === 2) { // casi mono: un solo canal, que pesa la mitad
    let s = 0, d = 0; for (let i = 0; i < n; i += 3) { s += (out[0][i] + out[1][i]) ** 2; d += (out[0][i] - out[1][i]) ** 2; }
    if (d < s * 1e-4) out = [out[0]];
  }
  let pico = 0; for (const c of out) for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(c[i]));
  // Un solo canal suena por los dos altavoces: cuenta como dos
  const v = sonoridad(out.length === 1 ? [out[0], out[0]] : out), g = Math.min(10 ** ((VOLUMEN - v) / 20), 0.94 / (pico || 1));
  const e = 0.06 * SR, z = Math.min(0.9 * SR, n / 4);
  for (const c of out) for (let i = 0; i < n; i++) c[i] *= g * Math.min(1, i / e) * Math.sin(Math.PI / 2 * Math.min(1, (n - 1 - i) / z)) ** 2;
  return out;
}

// ---------- Escribir el fragmento ----------
const CRCO = new Uint32Array(256).map((_, n) => { let r = n << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04C11DB7 : r << 1; return r >>> 0; });
// Ogg con sonido Opus (RFC 7845): el que se guarda, unos 170 KB por fragmento
export function ogg(cab, paquetes, total) {
  const serie = Math.floor(Math.random() * 2 ** 32), partes = [], pre = cab[10] | (cab[11] << 8); let num = 0;
  const pagina = (l, gran, tipo) => {
    const seg = []; for (const p of l) { let k = p.length; for (; k >= 255; k -= 255) seg.push(255); seg.push(k); }
    const b = new Uint8Array(27 + seg.length + l.reduce((s, p) => s + p.length, 0)), v = new DataView(b.buffer);
    b.set([0x4F, 0x67, 0x67, 0x53, 0, tipo]); v.setUint32(6, gran, true); v.setUint32(14, serie, true); v.setUint32(18, num++, true); b[26] = seg.length; b.set(seg, 27);
    let at = 27 + seg.length; for (const p of l) { b.set(p, at); at += p.length; }
    let c = 0; for (let i = 0; i < b.length; i++) c = ((c << 8) ^ CRCO[((c >>> 24) ^ b[i]) & 255]) >>> 0;
    v.setUint32(22, c, true); partes.push(b);
  };
  const marca = new TextEncoder().encode('NurIA'), tags = new Uint8Array(8 + 4 + marca.length + 4), tv = new DataView(tags.buffer);
  tags.set(new TextEncoder().encode('OpusTags')); tv.setUint32(8, marca.length, true); tags.set(marca, 12);
  pagina([cab], 0, 2); pagina([tags], 0, 0);
  let l = [], seg = 0, pos = 0;
  paquetes.forEach(({ b, dur }, i) => {
    l.push(b); seg += Math.floor(b.length / 255) + 1; pos += dur;
    const ult = i === paquetes.length - 1, sig = ult ? 0 : Math.floor(paquetes[i + 1].b.length / 255) + 1;
    if (ult || l.length >= 50 || seg + sig > 255) { pagina(l, ult ? Math.min(pos, pre + total) : pos, ult ? 4 : 0); l = []; seg = 0; }
  });
  return new Blob(partes, { type: 'audio/ogg' });
}
const cabecera = (canales) => { const b = new Uint8Array(19), v = new DataView(b.buffer); b.set(new TextEncoder().encode('OpusHead')); b[8] = 1; b[9] = canales; v.setUint16(10, 312, true); v.setUint32(12, SR, true); return b; };
async function opus(ch) {
  const paq = []; let cab = null, mal = null;
  const e = new AudioEncoder({ error: (x) => { mal = x; }, output: (c, m) => {
    const d = m && m.decoderConfig && m.decoderConfig.description;
    if (d && !cab) { const x = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d); if (String.fromCharCode(...x.slice(0, 8)) === 'OpusHead') cab = x; }
    const b = new Uint8Array(c.byteLength); c.copyTo(b); paq.push({ b, dur: Math.round((c.duration || 20000) * SR / 1e6) });
  } });
  e.configure({ codec: 'opus', sampleRate: SR, numberOfChannels: ch.length, bitrate: ch.length === 2 ? 144000 : 88000 });
  const n = ch[0].length, B = 9600;
  for (let i = 0; i < n; i += B) {
    const k = Math.min(B, n - i), d = new Float32Array(k * ch.length); ch.forEach((c, j) => d.set(c.subarray(i, i + k), j * k));
    const a = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: k, numberOfChannels: ch.length, timestamp: Math.round(i / SR * 1e6), data: d });
    e.encode(a); a.close();
  }
  await e.flush(); e.close();
  if (mal || !paq.length) throw mal || new Error('sin sonido');
  return ogg(cab || cabecera(ch.length), paq, n);
}
// Sin codificador en el móvil (iPhone antiguos, Firefox en Android): WAV en mono y a 32 kHz
async function wav(ch) {
  const ac = contexto(1, Math.ceil(ch[0].length * 32000 / SR), 32000), b = ac.createBuffer(ch.length, ch[0].length, SR), s = ac.createBufferSource();
  ch.forEach((c, i) => b.getChannelData(i).set(c)); s.buffer = b; s.connect(ac.destination); s.start();
  const x = (await ac.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (at, s2) => [...s2].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  t(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 32000, true); v.setUint32(28, 64000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return new Blob([v.buffer], { type: 'audio/wav' });
}
export const contexto = (canales, n, sr) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(canales, n, sr);
export const descodifica = (buf) => new Promise((ok, mal) => { const p = contexto(2, 1, SR).decodeAudioData(buf, ok, mal); if (p && p.catch) p.catch(mal); });
let conOpus = typeof AudioEncoder === 'function' && typeof AudioData === 'function', probado = false;
export async function escribe(ch) {
  if (conOpus) {
    try {
      const b = await opus(ch);
      if (!probado) { const d = await descodifica(await b.arrayBuffer()); if (Math.abs(d.duration - ch[0].length / SR) > 0.2) throw new Error('no se oye igual'); probado = true; }
      return b;
    } catch (e) { console.warn('opus', e); conOpus = false; }
  }
  return wav(ch);
}

// ---------- Título y autor ----------
// Los que lleve el propio archivo (MP3, M4A, OGG, FLAC) o, si no lleva, los que diga su nombre
export function etiquetas(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length), out = {}, limpia = (s) => s.replace(/\0[\s\S]*$/, '').replace(/\s+/g, ' ').trim();
  const lat = (i, n) => { let s = ''; for (let k = i; k < Math.min(b.length, i + n); k++) s += String.fromCharCode(b[k]); return s; };
  try {
    if (lat(0, 3) === 'ID3') {
      const ver = b[3], syn = (i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3], fin = Math.min(b.length, 10 + syn(6)), corto = ver === 2;
      for (let p = 10; p < fin - 10;) {
        const id = lat(p, corto ? 3 : 4), n = corto ? (b[p + 3] << 16) | (b[p + 4] << 8) | b[p + 5] : ver === 4 ? syn(p + 4) : v.getUint32(p + 4), q = p + (corto ? 6 : 10);
        if (!/^[A-Z0-9]{3,4}$/.test(id) || n <= 0 || q + n > b.length) break;
        const k = { TIT2: 'titulo', TT2: 'titulo', TPE1: 'autor', TP1: 'autor' }[id];
        if (k && !out[k]) { const c = b[q], x = b.subarray(q + 1, q + n); out[k] = limpia(new TextDecoder(c === 0 ? 'windows-1252' : c === 3 ? 'utf-8' : c === 2 ? 'utf-16be' : x[0] === 0xFE ? 'utf-16be' : 'utf-16le').decode(x)); }
        p = q + n;
      }
    } else if (lat(4, 4) === 'ftyp') {
      for (const [m, k] of [['nam', 'titulo'], ['ART', 'autor']]) for (let i = 0; i < b.length - 24; i++) if (b[i] === 0xA9 && b[i + 1] === m.charCodeAt(0) && b[i + 2] === m.charCodeAt(1) && b[i + 3] === m.charCodeAt(2) && lat(i + 8, 4) === 'data') { out[k] = limpia(new TextDecoder().decode(b.subarray(i + 20, i + 4 + v.getUint32(i + 4)))); break; }
    } else if (['OggS', 'fLaC'].includes(lat(0, 4))) {
      const s = lat(0, Math.min(b.length, 200000));
      for (const [m, k] of [['title=', 'titulo'], ['artist=', 'autor']]) { const i = s.toLowerCase().indexOf(m); if (i > 4) { const n = v.getUint32(i - 4, true); if (n > m.length && n < 400) out[k] = limpia(new TextDecoder().decode(b.subarray(i + m.length, i + n))); } }
    }
  } catch (e) { /* etiquetas mal escritas: vale el nombre */ }
  return out;
}
export function deNombre(nombre) {
  const w = /^(AUD|PTT)-(\d{4})(\d\d)(\d\d)-WA/i.exec(nombre), M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  if (w && M[w[3] - 1]) return { titulo: `Audio del ${+w[4]} de ${M[w[3] - 1]} de ${w[2]}` };
  let s = nombre.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_+/g, ' ').replace(/[([{][^)\]}]*(official|oficial|video|v[ií]deo|audio|lyric|letra|kbps|hd|hq|remaster)[^)\]}]*[)\]}]/gi, ' ').replace(/^\s*\d{1,3}\s*[-.)]\s*|^\s*0\d\s+/, '').replace(/\s+/g, ' ').trim();
  const p = s.split(/\s+[-–—]\s+/); if (p.length >= 2) return { autor: p[0].trim(), titulo: p.slice(1).join(' - ').trim() };
  return { titulo: s };
}

// ---------- Todo junto ----------
const MAXMIN = 7; // hasta estos minutos se abre entera; las más largas, solo la parte de en medio (si es un MP3)
export const duracion = (f) => new Promise((ok) => { const a = new Audio(), u = URL.createObjectURL(f), fin = (x) => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); ok(x); }, t = setTimeout(() => fin(0), 6000); a.preload = 'metadata'; a.onloadedmetadata = () => fin(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => fin(0); a.src = u; });
// Primer cuadro de un MP3 a partir de i
export function cuadro(b, i) {
  const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], HZ = [44100, 48000, 32000];
  const mide = (p) => { if (b[p] !== 0xFF || (b[p + 1] & 0xE0) !== 0xE0 || ((b[p + 1] >> 1) & 3) !== 1) return 0; const ver = (b[p + 1] >> 3) & 3, br = b[p + 2] >> 4, hz = (b[p + 2] >> 2) & 3; if (ver === 1 || !br || br === 15 || hz === 3) return 0; const uno = ver === 3; return Math.floor((uno ? 144 : 72) * (uno ? BR : BR2)[br] * 1000 / (HZ[hz] / (uno ? 1 : ver === 2 ? 2 : 4))) + ((b[p + 2] >> 1) & 1); };
  for (; i < b.length - 4000; i++) { const n = mide(i); if (n && mide(i + n) && mide(i + n + mide(i + n))) return i; }
  return -1;
}
// De quién es y cómo se llama: { titulo, autor }
export async function quien(file) {
  const cab = new Uint8Array(await file.slice(0, 400000).arrayBuffer()), nom = deNombre(file.name || '');
  let et = etiquetas(cab);
  if (!et.titulo && cab[4] === 0x66 && cab[5] === 0x74) et = etiquetas(new Uint8Array(await new Blob([cab.slice(0, 32), file.slice(Math.max(0, file.size - 1500000))]).arrayBuffer())); // en los M4A pueden ir al final
  return { titulo: (et.titulo || nom.titulo || '').slice(0, 60), autor: (et.titulo ? et.autor || '' : et.autor || nom.autor || '').slice(0, 60) };
}
// Prepara una canción: { titulo, autor, dur, ini, iguales, blobs }. Falla con un mensaje para enseñar
export async function prepara(file) {
  const seg = await duracion(file), de = await quien(file), largo = seg ? seg > MAXMIN * 60 : file.size > 16e6;
  let buf = null;
  if (largo) {
    const parte = seg ? 360 / seg : 9e6 / file.size, a = Math.floor(file.size * (1 - parte) / 2), b = new Uint8Array(await file.slice(a, a + Math.ceil(file.size * parte)).arrayBuffer()), i = cuadro(b, 0);
    if (i >= 0) buf = b.slice(i).buffer;
    else if ((seg || 1e9) > 780) throw new Error('dura demasiado');
  }
  let ab;
  try { ab = await descodifica(buf || await file.arrayBuffer()); } catch (e) { throw new Error(enEste('formato que este móvil no puede leer')); }
  buf = null;
  const ch = Array.from({ length: Math.min(2, ab.numberOfChannels) }, (_, i) => ab.getChannelData(i)), R = 4, m = new Float32Array(Math.floor(ab.length / R));
  for (const c of ch) for (let i = 0; i < m.length; i++) m[i] += (c[i * R] + c[i * R + 1] + c[i * R + 2] + c[i * R + 3]) / (R * ch.length);
  await respira();
  if (ab.duration < 2) throw new Error('es demasiado corta');
  const t = await eligeTrozos(m, SR / R);
  if (!t) throw new Error('no se oye nada');
  const blobs = [];
  for (const i of t.ini) { blobs.push(await escribe(recorta(ch, i, t.dur))); await respira(); }
  return { ...de, dur: Math.round(seg || ab.duration), ini: t.ini, iguales: t.iguales, blobs };
}
