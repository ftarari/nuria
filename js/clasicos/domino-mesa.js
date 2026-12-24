// Dónde va cada ficha de dominó en la mesa. Se cuenta en medias fichas: una ficha mide 2 × 1. La primera va en el centro; el brazo
// de la derecha tuerce hacia abajo al llegar al borde, y el de la izquierda, hacia arriba, así que nunca se cruzan. Los dobles van
// atravesados, y la ficha que tuerce, de pie.
//   mesa: [[ficha, volteada]] de izquierda a derecha · n: cuántas hay a la izquierda de la primera · tope: medias fichas hasta el borde
//   esDoble(ficha) · → [{ x, y, g }]: el centro y los grados que gira la ficha, que sin girar está tumbada con su primer número a la izquierda
export function coloca(mesa, n, tope, esDoble) {
  const res = Array(mesa.length), d0 = esDoble(mesa[n][0]);
  res[n] = { x: 0, y: 0, g: d0 ? 90 : 0 };
  brazo(1); brazo(-1);
  return res;
  // El brazo izquierdo es el derecho girado media vuelta: se calcula igual y se cambia el signo
  function brazo(s) {
    let x = d0 ? .5 : 1, y = 0, dir = 1, u = d0; // x, y: el borde libre, a media altura de la fila; dir: hacia dónde se va
    for (let k = n + s; k >= 0 && k < mesa.length; k += s) {
      const d = esDoble(mesa[k][0]);
      let cx, cy, g;
      if (dir * x + 2 > tope && !u) { // tuerce: de pie, colgada de la última media ficha; la fila siguiente sale de su otra mitad
        cx = x - dir * .5; cy = y + 1.5; g = 90;
        res[k] = { x: s * cx, y: s * cy, g };
        y += 2; dir = -dir; u = false; x = cx + dir * .5;
        continue;
      }
      const w = d ? 1 : 2;
      cx = x + dir * w / 2; cy = y; g = d ? 90 : dir > 0 ? 0 : 180;
      res[k] = { x: s * cx, y: s * cy, g };
      x += dir * w; u = d;
    }
  }
}
// El sitio donde caería una ficha nueva en una punta (lado 1, derecha; 0, izquierda)
export function hueco(mesa, n, tope, esDoble, ficha, lado) {
  const m = lado ? [...mesa, [ficha, 0]] : [[ficha, 0], ...mesa], l = coloca(m, lado ? n : n + 1, tope, esDoble);
  return l[lado ? m.length - 1 : 0];
}
export const medida = (p) => (p.g % 180 ? [1, 2] : [2, 1]);
// Para una mesa de w × h píxeles, el tope con el que las fichas salen más grandes, contando con que quepa la mano más larga
const CABE = [[5.5, 13, 12], [6.5, 15, 10], [7.5, 16, 9.5], [10, 20, 8], [12, 24, 6]];
export const topeDe = (w, h) => CABE.map(([t, a, b]) => [Math.min(w / a, h / b), t]).sort((a, b) => b[0] - a[0])[0];
