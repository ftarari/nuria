// Enseña a jugar al backgammon: la red juega contra sí misma y, después de cada jugada, acerca lo que pensaba a lo que piensa ahora
// (aprendizaje por diferencias temporales). Con 24 neuronas y 15 minutos juega unas 200 000 partidas.
//   node tools/backgammon/entrena.mjs [neuronas] [segundos]     escribe js/clasicos/backgammon-red.js
import { writeFileSync } from 'fs';
import { finales, reglas } from '../../js/clasicos/backgammon-reglas.js';
import { Red, NE } from './red.mjs';
const H = +(process.argv[2] || 24), SEG = +(process.argv[3] || 900), R = new Red(H), t0 = Date.now(), dado = () => 1 + Math.floor(Math.random() * 6); let n = 0;
for (;;) {
  const t = (Date.now() - t0) / 1000 / SEG; if (t > 1) break;
  if (n % 20000 === 0) console.log(n, 'partidas', Math.round(t * 100) + ' %');
  // Una de cada ocho, con tres fichas. El paso se va acortando al final
  const paso = t < .6 ? .1 : .1 * Math.pow(.1, (t - .6) / .4), e = reglas.crea({ opts: { primero: 0, n: Math.random() < .12 ? 3 : 15 } });
  let [a, b] = e.f, antes = null;
  for (let v = 0; v < 400; v++) {
    const p = dado(); let q = dado(); while (!v && q === p) q = dado();
    let m = -1, y = null; for (const z of finales([a, b], 0, p === q ? [p, p, p, p] : [p, q])) { const w = z.a[0] === e.n ? 2 : R.da(z.a, z.b); if (w > m) { m = w; y = z; } }
    if (antes) R.aprende(...antes, m === 2 ? 0 : 1 - m, paso);
    if (m === 2) break;
    antes = [y.a, y.b]; a = y.b; b = y.a;
  }
  n++;
}
// Los pesos se guardan en un byte cada uno, con la escala de cada neurona
const escala = [], q = new Int8Array(NE * H); for (let j = 0; j < H; j++) { let m = 0; for (let i = 0; i < NE; i++) m = Math.max(m, Math.abs(R.W[i * H + j])); escala.push(m / 127); for (let i = 0; i < NE; i++) q[i * H + j] = Math.round(R.W[i * H + j] / m * 127); }
const lista = (l) => '[' + [...l].map((x) => +x.toPrecision(4)).join(', ') + ']';
writeFileSync(new URL('../../js/clasicos/backgammon-red.js', import.meta.url), `// Lo que sabe el rival del backgammon: una red pequeña que ha aprendido sola, jugando ${n.toLocaleString('es-ES')} partidas contra sí misma (la entrena
// tools/backgammon/entrena.mjs). gana(a, b) dice con qué probabilidad gana a, que acaba de mover, contra b, que tira ahora.
//   Entradas: por cada uno y cada casilla, si hay una ficha, dos o más, tres o más y las que pasan de tres; las de la barra y las sacadas
const H = ${H}, C = ${+R.c.toPrecision(4)}, B = ${lista(R.B)},
  V = ${lista(R.V)},
  E = ${lista(escala)};
const W = new Float32Array(196 * H);
Uint8Array.from(atob('${Buffer.from(q.buffer).toString('base64')}'), (x) => x.charCodeAt(0)).forEach((x, i) => { W[i] = (x > 127 ? x - 256 : x) * E[i % H]; });
const h = new Float32Array(H), mas = (i, v) => { for (let j = 0, o = i * H; j < H; j++, o++) h[j] += W[o] * v; };
export function gana(a, b) {
  h.set(B);
  for (const [x, o] of [[a, 0], [b, 98]]) {
    for (let q = 1; q < 25; q++) { const k = x[q], z = o + (q - 1) * 4; if (k === 1) mas(z, 1); else if (k) { mas(z + 1, 1); if (k > 2) mas(z + 2, 1); if (k > 3) mas(z + 3, (k - 3) / 2); } }
    if (x[25]) mas(o + 96, x[25] / 2); if (x[0]) mas(o + 97, x[0] / 15);
  }
  let s = C; for (let j = 0; j < H; j++) s += V[j] / (1 + Math.exp(-h[j])); return 1 / (1 + Math.exp(-s));
}
`);
console.log('Hecho:', n, 'partidas');
