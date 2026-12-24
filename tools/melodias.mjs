// Pasa las melodías de js/melodias.js de la app (nota y duración, sin compases) a partituras: compás, armadura, anacrusa y rayas de
// compás, transportadas a la voz de contralto (de sol grave a re agudo). Se para si un compás no cuadra o una nota se sale.
// Uso: node tools/melodias.mjs RUTA/js/melodias.js > js/ex/lectura-melodias.js
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const { MELODIAS, midiOf } = await import(pathToFileURL(path.resolve(process.argv[2])));
// id: [compás, armadura de la partitura, lugares que baja, semitonos que baja, anacrusa en negras, cuántos compases valen, dificultad 1 a 7, cuántas frases]
const Q = {
  estrellita: [[4, 4], 0, 0, 0, 0, 12, 1], martinillo: [[4, 4], 0, 0, 0, 0, 8, 1], alegria: [[4, 4], 0, 0, 0, 0, 16, 1], cascabeles: [[4, 4], 0, 0, 0, 0, 16, 1],
  westminster: [[3, 4], 0, 0, 0, 0, 8, 2], largo: [[4, 4], 0, 0, 0, 0, 8, 2], lascia: [[3, 4], 0, 0, 0, 0, 8, 3],
  nochepaz: [[3, 4], 1, 3, 5, 0, 24, 3], cumple: [[3, 4], 1, 3, 5, 1, 99, 3], cornupcial: [[2, 4], 1, 3, 5, 0, 16, 4], toreador: [[4, 4], 0, 0, 0, 0, 6, 4],
  gitanos: [[4, 4], 1, 3, 5, 0, 7, 4], minueto: [[3, 4], 0, 4, 7, 0, 16, 5], orfeo: [[4, 4], 1, 3, 5, 1, 6, 5], granvals: [[3, 4], 1, 1, 2, 0, 4, 5],
  barcarola: [[6, 8], -1, 4, 7, 0, 8, 5], laci: [[2, 4], 1, 3, 5, 0, 99, 6, 4], serenata: [[4, 4], 1, 0, 0, 0, 4, 5], quinta: [[2, 4], -3, 0, 0, 0, 4, 6],
  preludiocarmen: [[2, 4], 1, 3, 5, 0, 4, 6], elisa: [[3, 8], 1, 3, 5, 0.5, 99, 7],
};
const L = 'CDEFGAB', ST = [0, 2, 4, 5, 7, 9, 11], FIG = { 6: 'w.', 4: 'w', 3: 'h.', 2: 'h', 1.5: 'q.', 1: 'q', 0.75: 'e.', 0.5: 'e', 0.25: 's', 0.3333: 'e3' };
const baja = (p, g, s) => { const k = +p.at(-1) * 7 + L.indexOf(p[0]) - g, o = Math.floor(k / 7), l = ((k % 7) + 7) % 7, m = midiOf(p) - s, a = m - (12 * (o + 1) + ST[l]); if (Math.abs(a) > 1) throw new Error('alteración ' + p); return L[l] + (a > 0 ? '#' : a < 0 ? 'b' : '') + o; };
const figuras = (d) => { const out = []; let r = d; while (r > 1e-3) { const f = Object.keys(FIG).map(Number).sort((a, b) => b - a).find((x) => x <= r + 1e-3); if (!f) throw new Error('duración ' + d); out.push(FIG[f]); r -= f; } return out; };
const sale = [];
for (const [id, [compas, arm, g, s, ana, cuantos, dif, nfr = 99]] of Object.entries(Q)) {
  const m = MELODIAS.find((x) => x.id === id), largo = compas[0] * 4 / compas[1], C = [[]], frases = [0]; let t = ana ? largo - ana : 0, hueco = largo - t;
  const lleno = () => { C.push([]); hueco = largo; };
  let ini = true;
  const toks = m.n.trim().split(' | ').slice(0, nfr).join(' | ').split(/\s+/);
  for (const [j, tok] of toks.entries()) {
    if (tok === '|') { ini = true; continue; }
    if (hueco < 1e-3) lleno();
    if (C.length > cuantos) break; // lo que sigue lleva adornos que no se escriben aquí
    if (ini && j) { const k = C.length - 1; if (!C[k].length && !frases.includes(k)) frases.push(k); } ini = false;
    let [p, d] = tok.split(':'); d = +d; const q = p === 'r' ? 'r' : baja(p, g, s);
    if (q !== 'r' && (midiOf(q) < 55 || midiOf(q) > 74)) { if (C.length <= cuantos) throw new Error(id + ' se sale: ' + q); }
    while (d > 1e-3) {
      if (hueco < 1e-3) lleno();
      const x = Math.min(d, hueco), sigue = d - x > 1e-3, f = figuras(x);
      f.forEach((y, i) => C[C.length - 1].push(q + (y === 'q' ? '' : ':' + y) + (q !== 'r' && (sigue || i < f.length - 1) ? '~' : ''))); d -= x; hueco -= x; if (Math.abs(hueco) < 2e-3) hueco = 0;
    }
  }
  const ultimo = C.length - 1; let queda = hueco; const n = Math.min(cuantos, C.length);
  if (n === C.length && queda > 1e-3 && Math.abs(queda - ana) > 1e-3) { // la app no apunta el silencio del final
    if (ana) throw new Error(`${id}: el compás ${ultimo + 1} no cuadra, faltan ${queda}`);
    console.error(`${id}: silencio final de ${queda}`); C[ultimo].push(...figuras(queda).map((f) => 'r' + (f === 'q' ? '' : ':' + f)));
  }
  const dentro = C.slice(0, n), fr = frases.filter((k) => k < n);
  sale.push({ id, t: m.t, a: m.a, y: m.y, op: m.op, from: m.from, info: m.info, dif, compas, arm, ana: ana || undefined, pulso: m.bpm, frases: fr, c: dentro.map((c) => c.join(' ')) });
}
console.log('// Lo hace tools/melodias.mjs a partir de js/melodias.js: no editar a mano. Melodías conocidas, de dominio público, escritas en compases');
console.log('// c: los compases (como en js/solfeo/grabado.js). ana: anacrusa. frases: en qué compás empieza cada una. dif: dificultad para leerla, de 1 a 7');
console.log('export const CONOCIDAS = [');
for (const x of sale) console.log('  ' + JSON.stringify(x) + ',');
console.log('];');
