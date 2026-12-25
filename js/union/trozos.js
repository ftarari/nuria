// Subir y bajar un trozo cifrado de una foto o una canción. No depende de nada más de la app: lo hace trozos-obrero.js aparte, para no
// dar tirones, y si el navegador no puede, se hace aquí mismo. Cada trozo va en su caja de la nube, y una vez puesto no cambia.
//   x: { url, clave, sello (dónde va: entra en el cifrado, para que un trozo no valga en otro sitio), blob }
const enc = new TextEncoder(), TOPE = 120000;
export const TROZO = 2200000; // bytes: cifrados y en letras no llegan a los tres millones que admiten las normas (reglas.json)
const fallo = (que, d) => Object.assign(new Error(que + ': ' + d), { que });
async function pide(url, cfg, vale = () => false) {
  let r; try { r = await fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(TOPE), ...cfg }); } catch (e) { throw fallo('red', e.message); }
  if (!r.ok && !vale(r.status)) throw fallo('red', r.status);
  return r;
}
const a64 = (b) => (b.toBase64 ? Promise.resolve(b.toBase64()) : new Promise((ok, mal) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => mal(f.error); f.readAsDataURL(new Blob([b])); }));
const de64 = (s) => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };

// Si ya estaba (se había subido y no llegó la respuesta), las normas no dejan ponerlo otra vez, y da igual
export async function manda({ url, clave, sello, blob }) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(sello) }, clave, await blob.arrayBuffer())), o = new Uint8Array(12 + c.length);
  o.set(iv); o.set(c, 12);
  await pide(url + '?print=silent', { method: 'PUT', body: `{"n":1,"u":{".sv":"timestamp"},"b":"${await a64(o)}"}` }, (s) => s === 401 || s === 403);
}
export const esta = async ({ url }) => (await (await pide(url.replace(/\.json$/, '/n.json'))).json()) != null;
// Los bytes, o null si no está
export async function trae({ url, clave, sello }) {
  let s; const r = await pide(url.replace(/\.json$/, '/b.json')); try { s = await r.json(); } catch (e) { throw fallo('red', 'cortado'); }
  if (typeof s !== 'string') return null;
  const b = de64(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: enc.encode(sello) }, clave, b.subarray(12));
}
export const tira = async ({ url }) => { await pide(url, { method: 'DELETE' }); };
