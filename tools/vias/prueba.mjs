// Partidas al azar y entre rivales, sin pantalla: node tools/vias/prueba.mjs [cuántas]. Comprueba que las jugadas ofrecidas valen,
// que no se pierde ninguna carta, que el estado aguanta JSON y que repetir las jugadas da la misma partida
import { reglas as R, suma } from '../../js/vias/reglas.js';
import { piensa } from '../../js/vias/rival.js';
import { azarDe } from '../../js/juntos/azar.js';
import { DURA, vias } from '../../js/vias/datos.js';
const N = +process.argv[2] || 120, SITIOS = [[0, 1], [0, 2], [1, 3], [0, 1, 2], [0, 2, 3], [0, 1, 2, 3]], igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), falla = (...x) => { console.error('FALLO', ...x); process.exit(1); };
let jugadas = 0;
for (let g = 0; g < N; g++) {
  const juegan = SITIOS[g % SITIOS.length], opts = { d: Object.keys(DURA)[g % 3], juegan, primero: juegan[g % juegan.length] }, s = 'p' + g, L = [];
  let e = R.crea({ n: 4, opts }, azarDe(s, -1)); const e0 = e;
  if (R.turno(e) !== opts.primero) falla('no empieza quien toca', g);
  while (R.turno(e) >= 0) {
    const l = R.jugadas(e), al = Math.random, j = g % 2 ? piensa(e, 1 + (L.length % 5)) : l[Math.floor(al() * l.length)], antes = JSON.stringify(e), x = R.aplica(e, j, azarDe(s, L.length));
    if (!x) falla('jugada rechazada', g, j); if (JSON.stringify(e) !== antes) falla('toca el estado', g, j); if (!igual(x, JSON.parse(JSON.stringify(x)))) falla('no es JSON', g);
    const c = x.mazo.length + x.monton.length + suma(x.mano.map(suma)) + x.vista.filter((k) => k >= 0).length; if (c !== 90) falla('cartas', c, g);
    x.tramos.forEach((t, p) => { if (t < 0 || t + suma(vias.map((v, i) => (x.via[i].includes(p) ? v.n : 0))) !== DURA[opts.d]) falla('tramos', g); });
    L.push(j); e = x; if (L.length > 4000) falla('no acaba', g);
  }
  const f = R.fin(e); if (!igual(f.orden.flat().sort(), juegan.slice().sort()) || Object.values(f.puntos).some((k) => !(k >= 0 && k <= 1))) falla('final', g, f);
  let r = e0; L.forEach((j, k) => { r = R.aplica(r, j, azarDe(s, k)); }); if (!igual(r, e)) falla('no se repite igual', g);
  for (const j of [{ t: 'toma', i: 9 }, { t: 'tiende', v: 999, c: 0, f: 0 }, { t: 'elige', q: [9] }, { t: 'pasa' }, null, {}]) if (R.aplica(e0, j, azarDe(s, 0))) falla('acepta', j);
  jugadas += L.length;
}
console.log(`${N} partidas, ${jugadas} jugadas: todo bien`);
