// Comprueba las canciones del karaoke: que cuadren sílabas, notas y acordes, que cada estrofa caiga a compás
// y entre qué notas se mueve cada una con el tono de fábrica. Uso: node tools/karaoke/comprueba.mjs [-v]
import { CANCIONES, GRUPOS, desarrolla } from '../../js/karaoke/canciones.js';
const NOMBRE = ['do', 'do#', 're', 'mib', 'mi', 'fa', 'fa#', 'sol', 'lab', 'la', 'sib', 'si'];
const nota = (m) => NOMBRE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
let mal = 0;
for (const c of CANCIONES) {
  const d = desarrolla(c), avisos = [...d.fallos];
  if (!GRUPOS.some((g) => g[0] === c.grupo)) avisos.push('grupo desconocido');
  // La primera sílaba larga o acentuada de cada estrofa tiene que caer donde empezó la primera vez esa frase
  const cae = {};
  for (const v of d.versos) {
    const p = +((((v.t - c.entra) % c.compas) + c.compas) % c.compas).toFixed(3), k = v.sil.map((s) => s.notas.map((n) => n.n + ':' + n.d).join()).join('|');
    if (k in cae && Math.abs(cae[k] - p) > 0.01) avisos.push(`«${v.texto}» empieza en el tiempo ${p} y antes en el ${cae[k]}`);
    cae[k] = p;
  }
  // Notas largas o en tiempo fuerte que no están en el acorde
  let fuera = 0, total = 0;
  for (const n of d.guia) {
    const p = (((n.t - c.entra) % c.compas) + c.compas) % c.compas;
    if (p > 0.01 && n.d < 1.4) continue;
    const a = d.acordes.find((x) => n.t >= x.t - 1e-6 && n.t < x.t + x.d - 1e-6);
    total += n.d;
    if (!a.clase.some((i) => (a.raiz + i - n.n) % 12 === 0)) { fuera += n.d; if (process.argv[2] === '-v') console.log('   ', c.id, nota(n.n), n.d, 'sobre', a.nombre, 'en', n.t); }
  }
  const ns = d.guia.filter((x) => x.canta).map((x) => x.n + c.base), seg = (d.largo * 60) / c.pulso;
  console.log(c.id.padEnd(10), `${d.versos.length} versos, ${Math.floor(seg / 60)}:${String(Math.round(seg % 60)).padStart(2, '0')}, de ${nota(Math.min(...ns))} a ${nota(Math.max(...ns))}, fuera de acorde ${Math.round((100 * fuera) / total)} %`, avisos.length ? '' : 'bien');
  for (const a of avisos) { console.log('   ✗', a); mal++; }
}
console.log(mal ? `${mal} fallos` : 'todo cuadra');
process.exit(mal ? 1 : 0);
