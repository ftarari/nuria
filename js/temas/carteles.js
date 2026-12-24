// Los carteles de las temáticas: los de las películas, los del teatro y los de las exposiciones. Se pintan al momento y sirven para la fachada, para el vestíbulo
// y para el visor. g: pincel con (0, 0) arriba a la izquierda · w, h: tamaño en puntos · im: la foto o el cuadro, si ya ha llegado
import { pintaDecorado } from './decorados.js';
import { letras } from '../visitas/laminas.js';

const css = (c) => (typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0')), PAPEL = 0xF6EBCF, TINTA = 0x241C1A, ORO = 0xD9AE57;
const mezcla = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
const SERIF = 'Fraunces,Georgia,serif', LISA = 'Figtree,system-ui,sans-serif';
// Parte un título en renglones que quepan y dice a qué tamaño: { L: renglones, a: alto }
function reparte(g, s, w, h, max, { fuente = SERIF, peso = 700, junto = 1.06 } = {}) {
  const P = s.split(' '); for (let a = max; a > 5; a *= 0.93) { g.font = `${peso} ${a}px ${fuente}`; const L = []; let r = ''; for (const p of P) { const q = r ? r + ' ' + p : p; if (r && g.measureText(q).width > w) { L.push(r); r = p; } else r = q; } L.push(r); if (L.length * a * junto <= h && L.every((x) => g.measureText(x).width <= w)) return { L, a }; } return { L: [s], a: 6 };
}
// El título, centrado en su hueco
function titular(g, s, x, y, w, h, max, color, o = {}) { const { L, a } = reparte(g, s, w, h, max, o), j = a * (o.junto || 1.06); L.forEach((r, i) => letras(g, r, x, y + (i - (L.length - 1) / 2) * j, a, color, { fuente: o.fuente || SERIF, peso: o.peso || 700 })); return L.length * j; }
// Una foto que llena su hueco, sin deformarse
export function llena(g, im, x, y, w, h, alto = 0.5) { const e = Math.max(w / im.width, h / im.height), a = w / e, b = h / e; g.drawImage(im, (im.width - a) / 2, (im.height - b) * alto, a, b, x, y, w, h); }
const marco = (g, c, x, y, w, h, gr) => { g.strokeStyle = css(c); g.lineWidth = gr; g.strokeRect(x, y, w, h); };
// Papel usado: dobleces y un poco de grano
function papel(g, w, h, a = 0.07) { g.save(); g.globalAlpha = a; g.fillStyle = '#5A3A20'; for (let i = 0; i < 160; i++) g.fillRect((i * 97.31) % w, (i * 57.73) % h, 1 + (i % 3), 1); g.globalAlpha = a * 1.3; for (const t of [1 / 3, 2 / 3]) g.fillRect(0, h * t, w, Math.max(1, h * 0.0025)); g.fillRect(w / 2, 0, Math.max(1, w * 0.003), h); g.restore(); }
// La foto teñida del color del cartel, como las litografías de entonces
function litografia(g, im, x, y, w, h, tinta) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (im) llena(g, im, x, y, w, h, 0.4); else { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, css(mezcla(tinta, 0xFFE9B8, 0.55))); q.addColorStop(1, css(tinta)); g.fillStyle = q; g.fillRect(x, y, w, h); }
  g.globalCompositeOperation = 'color'; g.fillStyle = css(mezcla(tinta, ORO, 0.32)); g.globalAlpha = im ? 0.85 : 0; g.fillRect(x, y, w, h); g.globalAlpha = 0.2; g.globalCompositeOperation = 'screen'; g.fillStyle = css(PAPEL); g.fillRect(x, y, w, h); g.restore();
}

// ---------- Cine ----------
const firma = (p) => (p.propia ? 'Una película de Nuria' : p.de), clase = (p) => (p.propia ? 'SESIÓN ESPECIAL' : `CINE MUDO · ${p.anyo}`);
export function cartelPeli(g, w, h, p, im, k = 0) {
  const T = p.tinta, C = mezcla(T, 0xFFF1D0, 0.86); g.save(); g.fillStyle = css(C); g.fillRect(0, 0, w, h); const m = w * 0.045;
  if (k % 2 === 0) { // la foto arriba y el título debajo, sobre el color
    litografia(g, im, 0, 0, w, h * 0.58, T); const q = g.createLinearGradient(0, h * 0.4, 0, h * 0.6); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, css(T)); g.fillStyle = q; g.fillRect(0, h * 0.4, w, h * 0.2); g.fillStyle = css(T); g.fillRect(0, h * 0.58, w, h * 0.42);
    titular(g, p.titulo.toUpperCase(), w / 2, h * 0.7, w * 0.88, h * 0.22, h * 0.105, 0xFBEFD2, { peso: 800 }); g.fillStyle = css(ORO); g.fillRect(w * 0.3, h * 0.828, w * 0.4, h * 0.006); titular(g, firma(p), w / 2, h * 0.875, w * 0.86, h * 0.07, h * 0.036, 0xFBEFD2, { fuente: LISA, peso: 600 }); letras(g, clase(p), w / 2, h * 0.95, h * 0.026, ORO, { fuente: LISA, peso: 700 });
  } else { // el título arriba, y la foto en un marco
    g.fillStyle = css(T); g.fillRect(0, 0, w, h * 0.04); g.fillRect(0, h * 0.96, w, h * 0.04); titular(g, p.titulo.toUpperCase(), w / 2, h * 0.17, w * 0.88, h * 0.22, h * 0.11, T, { peso: 800 }); litografia(g, im, m * 1.6, h * 0.31, w - m * 3.2, h * 0.46, T); marco(g, T, m * 1.6, h * 0.31, w - m * 3.2, h * 0.46, w * 0.012); titular(g, firma(p), w / 2, h * 0.835, w * 0.86, h * 0.08, h * 0.038, TINTA, { fuente: LISA, peso: 600 }); letras(g, clase(p), w / 2, h * 0.918, h * 0.026, T, { fuente: LISA, peso: 700 });
  } papel(g, w, h); marco(g, k % 2 ? T : ORO, m * 0.6, m * 0.6, w - m * 1.2, h - m * 1.2, w * 0.007); g.restore();
}

// ---------- Teatro ----------
export function cartelFuncion(g, w, h, f, k = 0) {
  g.save(); g.fillStyle = css(PAPEL); g.fillRect(0, 0, w, h); const T = f.tinta, y = h * 0.36, a = Math.min(w * 0.9 * 0.6, h * 0.34); letras(g, 'TEATRO', w / 2, h * 0.055, h * 0.03, T, { fuente: LISA, peso: 700 }); g.fillStyle = css(T); g.fillRect(w * 0.05, h * 0.085, w * 0.9, h * 0.075); letras(g, f.gen.toUpperCase(), w / 2, h * 0.126, h * 0.056, 0xFBEFD2, { peso: 700 });
  const c = document.createElement('canvas'); c.width = Math.round(w * 0.9); c.height = Math.round(a); pintaDecorado(c.getContext('2d'), c.width, c.height, f.deco); g.drawImage(c, w * 0.05, y - a / 2, w * 0.9, a); marco(g, TINTA, w * 0.05, y - a / 2, w * 0.9, a, w * 0.006); const z = y + a / 2; titular(g, f.titulo, w / 2, z + (h - z) * 0.27, w * 0.88, (h - z) * 0.42, h * 0.1, TINTA, { peso: 800 }); titular(g, `de ${f.de}`, w / 2, z + (h - z) * 0.56, w * 0.86, (h - z) * 0.12, h * 0.036, T, { fuente: LISA, peso: 600 }); g.fillStyle = css(ORO); g.fillRect(w * 0.28, z + (h - z) * 0.655, w * 0.44, h * 0.005);
  titular(g, `«${f.numero}»`, w / 2, z + (h - z) * 0.77, w * 0.84, (h - z) * 0.16, h * 0.036, TINTA, { peso: 500 }); void k; papel(g, w, h); marco(g, T, w * 0.022, w * 0.022, w - w * 0.044, h - w * 0.044, w * 0.01); g.restore();
}
// La colgadura de la fachada: tela del color de la obra, con el telón y el título
export function colgadura(g, w, h, f) {
  g.save(); g.fillStyle = css(f.tinta); g.fillRect(0, 0, w, h); const a = w * 0.88, c = document.createElement('canvas'); c.width = Math.round(a); c.height = Math.round(h * 0.38); const G = c.getContext('2d'), W = (c.height * 5) / 3; G.translate((c.width - W) / 2, 0); pintaDecorado(G, W, c.height, f.deco); g.drawImage(c, w * 0.06, h * 0.13, a, h * 0.38); marco(g, ORO, w * 0.06, h * 0.13, a, h * 0.38, w * 0.014); const claro = ((f.tinta >> 16) & 255) > 170 ? 0xFBEFD2 : ORO; letras(g, f.gen.toUpperCase(), w / 2, h * 0.072, h * 0.05, claro, { peso: 700, ancho: w * 0.84 }); titular(g, f.titulo.toUpperCase(), w / 2, h * 0.69, w * 0.88, h * 0.28, h * 0.085, 0xFBEFD2, { peso: 800 }); titular(g, f.de, w / 2, h * 0.895, w * 0.84, h * 0.08, h * 0.034, claro, { fuente: LISA, peso: 600 }); marco(g, ORO, w * 0.025, w * 0.025, w * 0.95, h - w * 0.05, w * 0.016); g.restore();
}

// ---------- Museo ----------
export function cartelExpo(g, w, h, e, im) {
  g.save(); g.fillStyle = '#F7F3EA'; g.fillRect(0, 0, w, h); if (im) llena(g, im, w * 0.06, w * 0.06, w * 0.88, h * 0.6, 0.3); else { const q = g.createLinearGradient(0, 0, w, h * 0.6); q.addColorStop(0, '#1E3A5C'); q.addColorStop(1, '#0D4A36'); g.fillStyle = q; g.fillRect(w * 0.06, w * 0.06, w * 0.88, h * 0.6); marco(g, ORO, w * 0.2, h * 0.14, w * 0.6, h * 0.42, w * 0.03); }
  letras(g, 'EXPOSICIÓN', w / 2, h * 0.715, h * 0.028, 0x8A6A2E, { fuente: LISA, peso: 700 }); titular(g, e.titulo, w / 2, h * 0.835, w * 0.88, h * 0.18, h * 0.07, 0x1E2A38, { peso: 700 }); letras(g, 'MUSEO', w / 2, h * 0.952, h * 0.032, 0x0D4A36, { peso: 700 }); marco(g, 0x8A6A2E, w * 0.02, w * 0.02, w * 0.96, h - w * 0.04, w * 0.006); g.restore();
}
// La banderola del museo: el cuadro, muy de cerca, y debajo de quién es
export function banderola(g, w, h, e, im) {
  g.save(); g.fillStyle = '#7B2430'; g.fillRect(0, 0, w, h); if (im) llena(g, im, 0, 0, w, h * 0.66, 0.25); const q = g.createLinearGradient(0, h * 0.5, 0, h * 0.68); q.addColorStop(0, 'rgba(123,36,48,0)'); q.addColorStop(1, '#7B2430'); g.fillStyle = q; g.fillRect(0, h * 0.5, w, h * 0.18); titular(g, e.titulo, w / 2, h * 0.79, w * 0.86, h * 0.2, w * 0.24, 0xFBEFD2, { peso: 700 }); letras(g, 'MUSEO', w / 2, h * 0.94, w * 0.13, ORO, { peso: 700 }); g.restore();
}
// El rótulo de la marquesina
export function rotulo(g, w, h, txt) { g.save(); g.fillStyle = '#FBF6E9'; g.fillRect(0, 0, w, h); letras(g, txt, w / 2, h * 0.54, h * 0.74, 0x7B2430, { fuente: LISA, peso: 800, ancho: w * 0.95 }); g.restore(); }
