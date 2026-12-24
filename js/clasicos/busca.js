// Cómo piensan los rivales en los juegos de tablero sin azar y con todo a la vista (damas, molino, reversi…): miran unas cuantas
// jugadas por delante y se quedan con la que mejor acaba si el otro juega bien. Cada juego pone:
//   mueve(e)  las jugadas que valen, mejor si van primero las que comen · haz(e, j) el estado siguiente, sin tocar e
//   nota(e)   lo buena que es la posición para quien tiene el turno (100: una ficha) · fin(e) null, o la nota final para quien tiene el turno
//   viva(e)   true si no se puede parar aquí a contar, porque hay fichas a medio comer (opcional) · mismo(a, b) true si en b sigue
//             jugando el mismo que en a (opcional)
//   nivel     { prof: jugadas por delante, ruido: lo que se despista, en notas, tope: posiciones que mira como mucho }
export const GANA = 1e6;
export function busca(J, e, { prof, ruido = 0, tope = 60000 }) {
  let n = 0; const basta = {};
  const l = J.mueve(e);
  if (l.length < 2) return l[0];
  const hijo = (x, j, p, a, b) => { const y = J.haz(x, j); return J.mismo && J.mismo(x, y) ? mira(y, p, a, b) : -mira(y, p, -b, -a); };
  function mira(x, p, a, b) {
    if (++n > tope) throw basta;
    const f = J.fin(x); if (f != null) return f > 0 ? f + p : f < 0 ? f - p : 0; // ganar antes vale más
    if (p <= 0 && !(J.viva && p > -12 && J.viva(x))) return J.nota(x);
    let m = -Infinity;
    for (const j of J.mueve(x)) { const v = hijo(x, j, p - 1, a, b); if (v > m) { m = v; if (v > a) a = v; if (a >= b) break; } }
    return m;
  }
  // Cada vez una jugada más allá, empezando por la que iba mejor: si se acaba el tope, vale lo ya mirado
  const azar = new Map(l.map((j) => [j, (Math.random() - Math.random()) * ruido]));
  let orden = l.slice().sort(() => Math.random() - .5), mejor = orden[0];
  try {
    for (let p = 1; p <= prof; p++) {
      let a = -Infinity; const notas = new Map();
      // Lo que queda por debajo de la mejor, aun contando el despiste, no hace falta medirlo del todo
      for (const j of orden) { const v = hijo(e, j, p - 1, a - 2 * ruido, Infinity) + azar.get(j); notas.set(j, v); if (v > a) a = v; }
      orden = orden.slice().sort((x, y) => notas.get(y) - notas.get(x)); mejor = orden[0];
      if (a > GANA / 2) break;
    }
  } catch (x) { if (x !== basta) throw x; }
  return mejor;
}
