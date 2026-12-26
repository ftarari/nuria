// Añadidos cerrados: piezas que viajan con la app sin abrir y que se abren solas cuando les llega el momento. Hasta entonces no hacen nada y la app es la
// de siempre. Van cifradas en js/anexos-datos.js y la llave no está escrita aquí: sale del propio momento, por el reloj de este dispositivo.
// Un añadido son módulos que usan los de la app; dónde se asoman a ella: buscar anexo() en js/.
import { get, set } from './store.js';

const SELLO = { vueltas: 300000, sal: 'I6XfQxEV2Dj0J73aLhMoqg==', prueba: 'UuM6fmGoBglZk/7vykFHu5ZoKKWze9QLxIf2mzPdY7BYmlWq' }; // lo escribe la herramienta que los cierra

const ahora = () => { const d = new Date(); return `${d.getMonth()}.${d.getDate()}`; }, bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let abierto = null, visto = '', va = null, reloj = 0; const oyen = new Set();

// Lo que hay abierto en este momento, o null
export const anexo = () => (abierto && abierto.de === ahora() ? abierto.que : null);
// f(): se ha abierto o se ha cerrado algo con la app en marcha. Devuelve cómo dejar de oírlo
export const alCambiar = (f) => { oyen.add(f); return () => oyen.delete(f); };

// Prueba la llave de este momento. Se puede llamar cuantas veces haga falta: solo hace el trabajo una vez al día
export function abre() {
  const de = ahora(); if (va && visto === de) return va; visto = de;
  return (va = prueba(de).then((que) => { abierto = que && { de, que }; return que; }, (e) => { console.warn('Añadidos:', e && e.message); va = null; return null; }));
}
// Sacar la llave cuesta unas décimas de segundo: si la de hoy ya no valió, no se vuelve a probar
const hoyNo = (de) => `${de} ${SELLO.sal.slice(0, 8)}`;
async function prueba(de) {
  if (!SELLO.sal || !globalThis.crypto || !crypto.subtle || get('anexoNo', '') === hoyNo(de)) return null;
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(de), 'PBKDF2', false, ['deriveKey']), llave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(SELLO.sal), iterations: SELLO.vueltas }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const lee = (b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, llave, b.subarray(12));
  try { await lee(bytes(SELLO.prueba)); } catch (e) { set('anexoNo', hoyNo(de)); return null; } // aún no es su momento
  const caja = await lee(bytes((await import('./anexos-datos.js')).default)), n = new DataView(caja).getUint32(0), indice = JSON.parse(new TextDecoder().decode(new Uint8Array(caja, 4, n))), url = {};
  const trozos = Object.fromEntries(Object.entries(indice.trozos).map(([k, [a, l]]) => [k, caja.slice(4 + n + a, 4 + n + a + l)]));
  for (const [k, txt] of indice.modulos) url[k] = URL.createObjectURL(new Blob([txt.replace(/\b(from|import\()\s*'\.\/([\w./-]+)'/g, (_, a, f) => `${a} '${url[f] || new URL(f, import.meta.url)}'`)], { type: 'text/javascript' }));
  return seguro((await import(url[indice.modulos.at(-1)[0]])).default(trozos));
}
// Si algo de un añadido falla, la app sigue como si no estuviera
function seguro(q) { const r = Object.create(q); for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(q))) if (typeof d.value === 'function') r[k] = (...a) => { try { return d.value.apply(q, a); } catch (e) { console.warn('Añadidos:', k, e && e.message); return undefined; } }; return r; }

// Con la app abierta, al cambiar de día y al volver a ella
async function mira() {
  clearTimeout(reloj); const d = new Date(), queda = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d; reloj = setTimeout(mira, Math.min(queda + 500, 3600000)); if (visto === ahora()) return;
  const antes = abierto && abierto.que, que = await abre(); if (antes && antes.cierra) antes.cierra(); if (antes || que) for (const f of [...oyen]) f();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) mira(); }); mira();
