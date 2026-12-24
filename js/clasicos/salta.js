// Una ficha que recorre el tablero a saltitos. La ficha b ya está puesta donde acaba y con la clase
// «va» (por encima de las demás y sin transición); desde ahí se cuenta por dónde ha venido.
//   puntos  [x, y, tamaño] de cada parada, de la primera a la última, en unidades del tablero · px: cuánto mide una en la pantalla
//   ms      lo que tarda cada salto (con muchos, menos) · ritmo: g.ritmo · alto: lo que sube, en píxeles
import { still } from '../anim.js';
import { suenaFicha } from '../efectos.js';

export async function recorre(b, puntos, { px, ms = 150, ritmo = () => 1, alto = 7 }) {
  const n = puntos.length - 1, [fx, fy, fz] = puntos[n], pos = (x, y, sube = 0) => `${(x - fx) * px}px ${(y - fy) * px - sube}px`;
  if (n > 0 && !still() && b.animate) {
    const cuadros = [];
    puntos.forEach(([x, y], i) => {
      if (i) { const [ax, ay] = puntos[i - 1]; cuadros.push({ translate: pos((x + ax) / 2, (y + ay) / 2, alto), scale: '1.2', offset: (i - .5) / n, easing: 'ease-in' }); }
      cuadros.push({ translate: pos(x, y), scale: String(i === n ? fz : i ? 1 : puntos[0][2]), offset: i / n, easing: 'ease-out' });
    });
    const paso = Math.max(45, Math.min(ms, 1500 / n)) * ritmo(), an = b.animate(cuadros, { duration: paso * n, fill: 'backwards' });
    let i = 0; const son = setInterval(() => { if (++i >= n || document.hidden) clearInterval(son); else if (n <= 8 || i % 2) suenaFicha(); }, paso);
    try { await an.finished; } catch (e) { /* se ha salido */ }
    clearInterval(son);
  }
  b.classList.remove('va');
  suenaFicha();
}
