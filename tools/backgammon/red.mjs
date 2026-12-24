// La red del backgammon mientras aprende. Las entradas son las de js/clasicos/backgammon-red.js, donde se guarda ya aprendida
export const NE = 196;
function mira(a, b, ix, vx) {
  let n = 0; const mas = (i, v) => { ix[n] = i; vx[n++] = v; };
  for (const [x, o] of [[a, 0], [b, 98]]) {
    for (let q = 1; q < 25; q++) { const k = x[q], z = o + (q - 1) * 4; if (k === 1) mas(z, 1); else if (k) { mas(z + 1, 1); if (k > 2) mas(z + 2, 1); if (k > 3) mas(z + 3, (k - 3) / 2); } }
    if (x[25]) mas(o + 96, x[25] / 2); if (x[0]) mas(o + 97, x[0] / 15);
  }
  return n;
}
export class Red {
  constructor(H) { const azar = () => (Math.random() - .5) * .2; this.H = H; this.W = Float32Array.from({ length: NE * H }, azar); this.V = Float32Array.from({ length: H }, azar); this.B = new Float32Array(H); this.c = 0; this.h = new Float32Array(H); this.ix = new Int32Array(120); this.vx = new Float32Array(120); }
  // Probabilidad de que gane a, que acaba de mover, contra b, que tira ahora
  da(a, b) {
    const { H, W, V, h, ix, vx } = this, n = this.n = mira(a, b, ix, vx); h.set(this.B);
    for (let k = 0; k < n; k++) for (let j = 0, o = ix[k] * H; j < H; j++, o++) h[j] += W[o] * vx[k];
    let s = this.c; for (let j = 0; j < H; j++) { h[j] = 1 / (1 + Math.exp(-h[j])); s += V[j] * h[j]; } return 1 / (1 + Math.exp(-s));
  }
  aprende(a, b, meta, paso) {
    const y = this.da(a, b), { H, W, V, B, h, ix, vx, n } = this, g = paso * (meta - y); this.c += g;
    for (let j = 0; j < H; j++) { const d = g * V[j] * h[j] * (1 - h[j]); V[j] += g * h[j]; B[j] += d; for (let k = 0; k < n; k++) W[ix[k] * H + j] += d * vx[k]; }
  }
}
