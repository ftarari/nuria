// Lo que comparten las lecciones de las etapas 2 a 6
import { fila } from './frases.js';
import { teclado } from './teclado.js';
import { g, S } from './pauta.js';

// Una frase del banco de corales: su BWV, cuál y qué voces (0, soprano; 1, contralto; 2, tenor; 3, bajo)
export function coral(bwv, n = 0, quien = [1], mas = {}) {
  const f = fila(bwv, n), varias = quien.length > 1;
  return { voces: quien.map((i) => ({ n: f.voces[i], nom: varias ? 'SCTB'[i] : '', clave: ['sol', 'sol', 'sol8', 'fa'][i] })), mia: varias ? quien.indexOf(1) : null, arm: f.arm, modo: f.modo, compas: f.compas, ...mas };
}
export const teclas = (o) => teclado(o);
export const C44 = [4, 4], C34 = [3, 4], C24 = [2, 4], C68 = [6, 8];
// Una melodía de una sola voz
export const linea = (n, mas = {}) => ({ n, compas: C44, ...mas });
// Las mismas voces con otras letras delante (hay partituras que ponen la A de «alto»)
export const conNom = (par, noms) => ({ ...par, voces: par.voces.map((v, i) => ({ ...v, nom: noms[i] })) });
// Un silencio de muchos compases: la barra gruesa con su número
export const espera = (n) => { const y = (k) => 62 - k * 5, w = { 1: 7, 2: 16.5, 4: 16.5, 6: 16, 8: 15.5 }; let x = 116 - [...String(n)].reduce((s, c) => s + w[c], 0) / 2, t = ''; for (const c of String(n)) { t += g('n' + c, x, y(12)); x += w[c]; } return `<svg class="pt" viewBox="0 0 200 74" style="--w:200" role="img" aria-label="Silencio de ${n} compases">${[0, 2, 4, 6, 8].map((k) => `<path class="pt-l" d="M8 ${y(k)}H192"/>`).join('')}${g('clave', 10, y(2))}<path class="pt-b" d="M48 ${y(8)}V${y(0)}M191.5 ${y(8)}V${y(0)}"/><path d="M58 ${y(5)}H176V${y(3)}H58z" fill="currentColor"/><path d="M58 ${y(6)}V${y(2)}M176 ${y(6)}V${y(2)}" stroke="currentColor" stroke-width="1.6"/>${t}</svg>`; };
// Un signo suelto, para enseñarlo
export const suelto = (n, w = 60, alto = 60) => `<svg class="pt" viewBox="0 0 ${w} ${alto}" style="--w:${w}" role="img">${S[n] ? g(n, w / 2 - 12, alto / 2 + 10) : ''}</svg>`;
