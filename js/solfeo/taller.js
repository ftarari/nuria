// Con quien habla la pantalla para leer un PDF y dibujar partituras: el obrero (obrero.js), que trabaja aparte
let w = null, n = 0;
const espera = new Map();
export function pide(que, con, pasa) {
  if (!w) {
    w = new Worker(new URL('./obrero.js', import.meta.url));
    w.onmessage = ({ data }) => { const p = espera.get(data.id); if (!p) return; espera.delete(data.id); if (data.mal) p[1](new Error(data.mal)); else p[0](data.r); };
    w.onerror = () => { for (const p of espera.values()) p[1](new Error('red')); espera.clear(); w.terminate(); w = null; };
  }
  return new Promise((ok, mal) => { const id = ++n; espera.set(id, [ok, mal]); w.postMessage({ id, que, con }, pasa || []); });
}
// Suelta la memoria que ocupa, que es mucha, si no le queda nada por hacer. Olvida la partitura que tuviera puesta
export function suelta() { if (w && !espera.size) { w.terminate(); w = null; } }
export const puede = () => typeof Worker === 'function' && typeof WebAssembly === 'object' && typeof DecompressionStream === 'function';
export async function descomprime(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('red');
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
}
