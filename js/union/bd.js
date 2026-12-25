// Lo que se guarda en este aparato para poder juntar bien: cómo estaba todo cada vez que se mandó o se recibió (estados, por su marca)
// y las copias de antes de juntar (copias, por su hora), por si hiciera falta volver atrás.
const espera = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
// Una base con unas cuantas cajas de clave suelta. Sirve también para lo de cosas.js
export function creaBase(BASE, cajas) {
  let bd = null;
  function abre() {
    if (bd) return Promise.resolve(bd);
    return new Promise((ok, mal) => {
      const r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = () => cajas.forEach((c) => r.result.createObjectStore(c));
      r.onsuccess = () => { bd = r.result; bd.onversionchange = () => { bd.close(); bd = null; }; bd.onclose = () => { bd = null; }; ok(bd); };
      r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error('ocupada'));
    });
  }
  return {
    async cambia(caja, fn) {
      const t = (await abre()).transaction(caja, 'readwrite', { durability: 'strict' }); fn(t.objectStore(caja));
      await new Promise((ok, mal) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => mal(t.error || new Error('sin sitio')); });
    },
    lee: async (caja, k) => espera((await abre()).transaction(caja).objectStore(caja).get(k)),
    todo: async (caja) => espera((await abre()).transaction(caja).objectStore(caja).getAll()),
    claves: async (caja) => espera((await abre()).transaction(caja).objectStore(caja).getAllKeys()),
  };
}
const { cambia, lee, todo, claves } = creaBase('nuria-union', ['estados', 'copias']);
const deja = async (caja, l) => { const sobran = (await claves(caja)).filter((k) => !l.includes(k)); if (sobran.length) await cambia(caja, (s) => sobran.forEach((k) => s.delete(k))); };

// Si no se puede guardar o ya no está, se sigue sin ello: se juntará sin poder sumar (mezcla.js, «unidos»)
export const estado = (k) => lee('estados', k).catch(() => undefined);
export const ponEstado = (k, x) => cambia('estados', (s) => s.put(x, k)).catch((e) => console.warn('unión', e));
export const dejaEstados = (l) => deja('estados', l).catch(() => {});

const COPIAS = 8;
export async function copia(porque, data) {
  const t = Date.now(); await cambia('copias', (s) => s.put({ t, porque, data }, t));
  await deja('copias', (await claves('copias')).sort((a, b) => b - a).slice(0, COPIAS));
}
export const copias = async () => { try { return (await todo('copias')).sort((a, b) => b.t - a.t); } catch (e) { return []; } };
