// Búsqueda de jugadas del rival en el Tablero de palabras. Las reglas, los premios y el valor de las letras son los del
// juego en solitario (js/ex/mesa.js). Trabaja por líneas y con las letras que admite cada casilla ya calculadas, para que
// en el móvil tarde poco y las encuentre todas.
import { ALPHA } from '../ex/mesa.js';

// Todas las jugadas con las letras de rack ('?' es el comodín). Va línea a línea y entre una y otra cede el paso
// (await pause()), para que la pantalla no se quede parada mientras el rival piensa.
export async function allMoves(G, board, rack, valid, hasPre, pause = async () => {}) {
  const { n: N, RC, P, inB } = G;
  const L = (q) => (board[q] ? board[q].l : null);
  const cnt = {}; for (const l of rack) cnt[l] = (cnt[l] || 0) + 1;
  const out = [];
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    // Letras que admite cada casilla vacía por la palabra que se cruza (null: no se cruza ninguna)
    const cross = Array(N * N).fill(undefined);
    const admits = (q) => {
      if (cross[q] !== undefined) return cross[q];
      let [r, c] = RC(q), a = '', b = '', rr = r - dc, cc = c - dr;
      while (inB(rr, cc) && L(P(rr, cc))) { a = L(P(rr, cc)) + a; rr -= dc; cc -= dr; }
      rr = r + dc; cc = c + dr;
      while (inB(rr, cc) && L(P(rr, cc))) { b += L(P(rr, cc)); rr += dc; cc += dr; }
      return (cross[q] = a || b ? new Set(ALPHA.filter((l) => valid(a + l + b))) : null);
    };
    const ext = (r, c, w, placed, left, touch) => {
      const q = inB(r, c) ? P(r, c) : -1;
      if (q >= 0 && L(q)) { const nw = w + L(q); if (hasPre(nw)) ext(r + dr, c + dc, nw, placed, left, true); return; }
      if (placed.length && w.length >= 2 && touch && valid(w)) out.push(new Map(placed));
      if (q < 0 || !left) return;
      const ok = admits(q);
      for (const t of Object.keys(cnt)) {
        if (!cnt[t]) continue;
        cnt[t]--;
        for (const l of t === '?' ? ALPHA : [t]) {
          if (ok && !ok.has(l)) continue;
          if (t === '?' && cnt[l]) continue; // con la letra en la mano no se gasta el comodín
          const nw = w + l;
          if (!hasPre(nw)) continue;
          placed.push([q, { l, blank: t === '?' }]);
          ext(r + dr, c + dc, nw, placed, left - 1, touch || !!ok);
          placed.pop();
        }
        cnt[t]++;
      }
    };
    for (let line = 0; line < N; line++) {
      const useful = Array.from({ length: N }, (_, k) => { const r = dr ? k : line, c = dr ? line : k; return !!L(P(r, c)) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inB(r + a, c + b) && L(P(r + a, c + b))); });
      if (!useful.some(Boolean)) continue;
      for (let s = 0; s < N; s++) {
        const r = dr ? s : line, c = dr ? line : s;
        if (inB(r - dr, c - dc) && L(P(r - dr, c - dc))) continue;
        if (!useful.slice(s, s + rack.length + 1).some(Boolean)) continue;
        ext(r, c, '', [], rack.length, false);
      }
      await pause();
    }
  }
  return out;
}
