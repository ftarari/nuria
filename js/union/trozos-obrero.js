// Sube y baja los trozos (trozos.js) fuera del hilo de la pantalla
import * as T from './trozos.js';
self.onmessage = async ({ data: { n, que, x } }) => {
  try { const r = await T[que](x); self.postMessage({ n, r }, r instanceof ArrayBuffer ? [r] : []); } catch (e) { self.postMessage({ n, mal: e.que || 'mal', dice: String(e && e.message) }); }
};
self.postMessage({ listo: true });
