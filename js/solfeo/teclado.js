// Un trozo de teclado de piano, para ver los tonos y los semitonos. Devuelve el SVG en texto
import { midi, nombre } from './pauta.js';
const LETRAS = 'CDEFGAB';
// de, a: primera y última tecla blanca. marca: notas que se señalan, con su nombre. pasos: poner entre las marcadas «tono» o «½»
export function teclado({ de = 'C4', a = 'C5', marca = [], pasos = false }) {
  const blancas = []; for (let o = +de[1], i = LETRAS.indexOf(de[0]); ; i++) { if (i === 7) { i = 0; o++; } blancas.push(LETRAS[i] + o); if (LETRAS[i] + o === a) break; }
  const W = 28, H = 104, Y = pasos ? 30 : 4, x = new Map(), m0 = marca.map((p) => midi(p)); let s = '', n = '';
  blancas.forEach((p, i) => { const si = m0.includes(midi(p)); x.set(midi(p), 2 + i * W + W / 2); s += `<rect class="te-b${si ? ' si' : ''}" x="${2 + i * W}" y="${Y}" width="${W}" height="${H}" rx="4"/>`; if (si) s += `<text class="te-t" x="${2 + i * W + W / 2}" y="${Y + H - 9}">${nombre(marca[m0.indexOf(midi(p))])}</text>`; });
  blancas.forEach((p, i) => { if ('CDFGA'.includes(p[0]) && i < blancas.length - 1) { const m = midi(p) + 1, si = m0.includes(m), X = 2 + (i + 1) * W; x.set(m, X); n += `<rect class="te-n${si ? ' si' : ''}" x="${X - 9}" y="${Y}" width="18" height="${H * 0.62}" rx="3"/>`; if (si) n += `<text class="te-t cl" x="${X}" y="${Y + H * 0.62 - 7}">${nombre(marca[m0.indexOf(m)])}</text>`; } });
  let g = ''; if (pasos) for (let i = 1; i < m0.length; i++) { const a1 = x.get(m0[i - 1]), b = x.get(m0[i]), d = Math.abs(m0[i] - m0[i - 1]); g += `<path class="te-p${d === 1 ? ' me' : ''}" d="M${a1 + 2} ${Y - 3}Q${(a1 + b) / 2} ${Y - 20} ${b - 2} ${Y - 3}"/><text class="te-t p${d === 1 ? ' me' : ''}" x="${(a1 + b) / 2}" y="${Y - 16}">${d === 1 ? '½' : d === 2 ? '1' : d / 2}</text>`; }
  return `<svg class="te" viewBox="0 0 ${blancas.length * W + 4} ${Y + H + 4}" role="img" aria-label="Teclado">${s}${n}${g}</svg>`;
}
