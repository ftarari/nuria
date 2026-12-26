// Las cuentas del Mosaico escondido, línea a línea, sin tocar la pantalla. Una línea es una fila o una columna; lo que se sabe de cada
// casilla es 1 (pintada), 0 (vacía) o -1 (sin decidir)
export const clueOf = (line) => { const out = []; let k = 0; for (const v of line) { if (v) k++; else if (k) { out.push(k); k = 0; } } if (k) out.push(k); return out.length ? out : [0]; };
export const lineOf = (n, k, row) => Array.from({ length: n }, (_, i) => (row ? k * n + i : i * n + k));

// Prueba todas las formas de colocar los grupos que respetan lo que ya se sabe. null: no hay ninguna, así que algo está mal. Si no:
//   fijo   lo que vale cada casilla en todas ellas (-1 si depende)
//   pos    dónde empieza cada grupo, si es siempre en el mismo sitio (-1 si no)
export function mira(clue, known) {
  const n = known.length, blocks = clue[0] === 0 ? [] : clue, yes = Array(n).fill(0), arr = Array(n).fill(0), va = [], pos = []; let total = 0;
  const rec = (bi, start) => {
    if (bi === blocks.length) {
      for (let i = start; i < n; i++) if (known[i] === 1) return;
      for (let i = 0; i < n; i++) yes[i] += i < start ? arr[i] : 0;
      va.forEach((p, j) => { if (!total) pos[j] = p; else if (pos[j] !== p) pos[j] = -1; });
      total++; return;
    }
    let need = 0; for (let j = bi + 1; j < blocks.length; j++) need += blocks[j] + 1;
    for (let p = start; p + blocks[bi] + need <= n; p++) {
      if (p > start && known[p - 1] === 1) break;
      let ok = true; for (let i = p; i < p + blocks[bi]; i++) if (known[i] === 0) { ok = false; break; }
      const q = p + blocks[bi]; if (ok && q < n && known[q] === 1) ok = false;
      if (!ok) continue;
      for (let i = start; i < p; i++) arr[i] = 0; for (let i = p; i < q; i++) arr[i] = 1; if (q < n) arr[q] = 0;
      va[bi] = p; rec(bi + 1, Math.min(n, q + 1));
    }
  };
  rec(0, 0);
  return total ? { fijo: yes.map((k) => (k === total ? 1 : k === 0 ? 0 : -1)), pos } : null;
}
// Qué números se pueden tachar: los que ya tienen su grupo pintado entero y no puede ser el de otro número
export const hechos = (clue, known, m = mira(clue, known)) => clue.map((k, j) => !!m && k > 0 && m.pos[j] >= 0 && known.slice(m.pos[j], m.pos[j] + k).every((v) => v === 1));

// Se resuelve línea a línea, sin probar a ver qué pasa. Devuelve cuántas vueltas hacen falta (0: no se puede)
export function rounds(rows, cols, n) {
  const g = Array(n * n).fill(-1);
  for (let it = 1; it < 60; it++) {
    let changed = false;
    for (const row of [true, false]) for (let k = 0; k < n; k++) {
      const idx = lineOf(n, k, row), known = idx.map((p) => g[p]); if (known.every((v) => v >= 0)) continue;
      const m = mira(row ? rows[k] : cols[k], known); if (!m) return 0;
      m.fijo.forEach((v, i) => { if (v >= 0 && known[i] < 0) { g[idx[i]] = v; changed = true; } });
    }
    if (g.every((v) => v >= 0)) return it;
    if (!changed) return 0;
  }
  return 0;
}
// Los números de un dibujo y cuánto da que pensar: más vueltas para resolverlo, más grupos en cada línea y menos líneas vacías
export function numeros({ n, sol }) {
  const de = (row) => Array.from({ length: n }, (_, k) => clueOf(lineOf(n, k, row).map((p) => sol[p]))), rows = de(true), cols = de(false);
  const it = rounds(rows, cols, n), grupos = [...rows, ...cols].reduce((k, x) => k + (x[0] ? x.length : -1), 0) / (2 * n);
  return { rows, cols, it, reto: Math.min(it, 8) + 4 * grupos };
}
