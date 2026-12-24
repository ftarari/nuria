// Azar repetible: con la misma semilla y el mismo número de jugada sale siempre lo mismo, en cualquier aparato. Así, en una
// partida a distancia basta con mandar las jugadas: el dado y el mazo salen iguales para todos.
//   azarDe(semilla, k) -> azar;  azar(n): entero de 0 a n-1;  azar.baraja(lista): copia barajada;  azar.uno(lista): un elemento
// k es el número de la jugada (0, 1, 2…); para crear la partida se usa -1.
const mezcla = (s) => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
export function azarDe(semilla, k) {
  let a = mezcla(`${semilla}/${k}`);
  // mulberry32: solo operaciones de 32 bits, iguales en todos los navegadores
  const paso = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
  paso();
  const azar = (n) => { const tope = Math.floor(4294967296 / n) * n; let x = paso(); while (x >= tope) x = paso(); return x % n; };
  azar.baraja = (l) => { const b = l.slice(); for (let i = b.length - 1; i > 0; i--) { const j = azar(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  azar.uno = (l) => l[azar(l.length)];
  return azar;
}
export const semillaNueva = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('');
