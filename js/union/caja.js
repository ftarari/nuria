// La caja de la nube donde se guarda el progreso de quien ha unido sus aparatos, y cómo se le pasa la llave a uno nuevo.
// La llave (secreto) es un número al azar de 256 bits que solo tienen los aparatos unidos: de él salen el nombre de la caja y la
// clave con la que se cifra todo antes de mandarlo. En la nube no hay nada que se pueda leer.
// Cada vez que se guarda, el número n de la caja sube uno; si otro aparato se ha adelantado, las normas de la base no lo dejan
// (Fallo 'no') y hay que leer lo suyo antes: así ninguno pisa lo del otro.
import { pide, creaSala, entraSala, Fallo } from '../juntos/red.js';

const enc = new TextEncoder(), dec = new TextDecoder(), azar = (n) => crypto.getRandomValues(new Uint8Array(n));
export const a64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hexa = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
export const secretoNuevo = () => a64(azar(32));
export const marcaNueva = () => hexa(azar(8)); // la de cada vez que se guarda

const hechas = new Map(); // la misma llave se usa muchas veces
// que: de qué caja. De la misma llave salen varias, y nadie puede saber que van juntas: 'caja', la del progreso; 'indice', la lista de
// fotos, música y partituras (indice.js); y una por cada trozo de lo que contienen (sitio)
export function llaves(secreto, que = 'caja') {
  const cual = que + ' ' + secreto;
  if (!hechas.has(cual)) {
    hechas.set(cual, (async () => {
      const k = await crypto.subtle.importKey('raw', de64(secreto), 'HKDF', false, ['deriveBits']);
      const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('nuria-union-1'), info: enc.encode(que) }, k, 384));
      return { id: hexa(b.slice(0, 16)), clave: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
    })());
  }
  return hechas.get(cual);
}
// Dónde va en la nube un trozo de una foto o una canción, y con qué clave
const maestras = new Map();
export async function sitio(secreto, v, i) {
  if (!maestras.has(secreto)) maestras.set(secreto, crypto.subtle.importKey('raw', de64(secreto), 'HKDF', false, ['deriveBits']));
  const sello = `${v}/${i}`, b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('nuria-union-1'), info: enc.encode('trozo ' + sello) }, await maestras.get(secreto), 128));
  return { ruta: 'd/' + hexa(b), sello, clave: (await llaves(secreto, 'trozos')).clave };
}

// ---------------- Guardar y leer ----------------
const pasa = async (b, por) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(por)).arrayBuffer());
// Comprimido ocupa unas diez veces menos. El primer byte dice si lo está
async function cierra(clave, x, que) {
  const t = enc.encode(JSON.stringify(x)), z = typeof CompressionStream === 'function' ? await pasa(t, new CompressionStream('gzip')) : t;
  const c = new Uint8Array(1 + z.length); c[0] = z === t ? 0 : 1; c.set(z, 1);
  const iv = azar(12), s = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(que) }, clave, c)), o = new Uint8Array(12 + s.length);
  o.set(iv); o.set(s, 12); return a64(o);
}
async function abre(clave, s, que) {
  const b = de64(s), c = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode(que) }, clave, b.slice(12)));
  return JSON.parse(dec.decode(c[0] ? await pasa(c.slice(1), new DecompressionStream('gzip')) : c.slice(1)));
}
const LENTO = 60000; // con mala cobertura, lo que pesa puede tardar
export const TOPE = 3000000; // letras que admiten las normas de la base (reglas.json)
// Por qué número va; 0 si no hay caja
export const numero = async (secreto, que) => (await pide(`d/${(await llaves(secreto, que)).id}/n`)) || 0;
// { n, c: lo guardado }, o null si no hay caja
export async function lee(secreto, que = 'caja') {
  const { id, clave } = await llaves(secreto, que), x = await pide('d/' + id, {}, '', LENTO);
  if (!x || !x.b) return null;
  return { n: x.n, c: await abre(clave, x.b, que) };
}
// Guarda con el número n, que tiene que ser el siguiente al que hay. rapido: la app se está cerrando, y el navegador lo manda igual si no pesa mucho
export async function pon(secreto, n, x, rapido = false, que = 'caja') {
  const { id, clave } = await llaves(secreto, que), b = await cierra(clave, x, que);
  if (b.length > TOPE) throw new Fallo('grande', String(b.length));
  await pide('d/' + id, { method: 'PUT', keepalive: rapido && b.length < 60000, body: JSON.stringify({ n, u: { '.sv': 'timestamp' }, b }) }, '?print=silent', LENTO);
}

export const borra = async (secreto, que) => pide('d/' + (await llaves(secreto, que)).id, { method: 'DELETE' });

// ---------------- Pasar la llave a otro aparato ----------------
// Con un código de seis letras, como el de las partidas. El código solo sirve para encontrarse: la llave viaja cifrada con una clave
// que acuerdan los dos aparatos en ese momento, así que saber el código más tarde no vale de nada
const CURVA = { name: 'ECDH', namedCurve: 'P-256' };
const pareja = async () => { const k = await crypto.subtle.generateKey(CURVA, false, ['deriveBits']); return { privada: k.privateKey, publica: a64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))) }; };
async function comun(privada, suya) {
  const p = await crypto.subtle.importKey('raw', de64(suya), CURVA, false, []);
  const k = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'ECDH', public: p }, privada, 256), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('nuria-union-1'), info: enc.encode('paso') }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Enseña un código y espera a que lo escriban en otro. Devuelve { codigo, llega, cierra }: llega se cumple con el nombre del otro
// aparato cuando ya tiene la llave, o con null si se cierra antes
export async function ofrece(secreto, nombre) {
  const yo = await pareja(), sala = await creaSala({ modo: 'union', k: yo.publica, nombre });
  let vivo = true, hecho; const fin = new Promise((ok) => { hecho = ok; });
  const llega = Promise.race([fin, (async () => {
    while (vivo) {
      const x = sala.jugadas[0];
      if (x) {
        const k = await comun(yo.privada, x.j.k), iv = azar(12), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(secreto)));
        for (let i = 0; vivo; i++) try { await sala.envia(1, 0, { iv: a64(iv), s: a64(c) }); return x.j.nombre; } catch (e) { if (i > 5) throw e; await espera(1500); }
      }
      await sala.mira().catch(() => {}); // sin conexión un momento: se sigue mirando
      if (!sala.jugadas[0]) await espera(1200);
    }
    return null;
  })()]).finally(() => { vivo = false; sala.cierra(); });
  return { codigo: sala.codigo, llega, cierra() { vivo = false; hecho(null); } };
}
// Con el código que enseña el otro, le pide la llave. Devuelve { secreto, nombre }. Fallos: 'nada' (no hay nadie con ese código),
// 'partida' (es de una partida), 'usado' (ya lo ha gastado otro aparato), 'calla' (el otro no contesta) y 'red'
export async function recibe(codigo, nombre, tope = 25000) {
  const sala = await entraSala(codigo); if (!sala) throw new Fallo('nada');
  if (sala.cab.modo !== 'union') throw new Fallo('partida');
  const yo = await pareja(), hasta = Date.now() + tope;
  try {
    if (sala.jugadas.length || !(await sala.envia(0, 1, { k: yo.publica, nombre }))) throw new Fallo('usado');
    let ultimo = null;
    while (Date.now() < hasta) {
      await sala.mira().then(() => { ultimo = null; }, (e) => { ultimo = e; });
      const x = sala.jugadas[1];
      if (x) return { nombre: sala.cab.nombre, secreto: dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(x.j.iv) }, await comun(yo.privada, sala.cab.k), de64(x.j.s))) };
      await espera(700);
    }
    throw ultimo || new Fallo('calla');
  } finally { sala.cierra(); }
}
