// Las partituras que se añaden y lo que se recuerda del solfeo. Las partituras se guardan en este dispositivo (IndexedDB) y solo salen
// de él, cifradas, para llegar a los otros que se hayan unido (union/cosas.js); no van en la copia de seguridad. Lo demás (lecciones
// hechas, voz, velocidad…) va en «solfeo», con el resto del progreso.
import { get, set } from '../store.js';
import { toca, apuntaQuitadas } from '../union/avisos.js';
const BASE = 'nuria-partituras';
let bd = null;
const espera = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
function abre() {
  if (bd) return Promise.resolve(bd);
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fichas', { keyPath: 'id' }); r.result.createObjectStore('notas'); };
    r.onsuccess = () => { bd = r.result; bd.onversionchange = () => { bd.close(); bd = null; }; bd.onclose = () => { bd = null; }; ok(bd); };
    r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error('ocupada'));
  });
}
const cambia = async (fn) => { const b = await abre(), t = b.transaction(['fichas', 'notas'], 'readwrite'); fn(t.objectStore('fichas'), t.objectStore('notas')); await new Promise((ok, mal) => { t.oncomplete = ok; t.onerror = t.onabort = () => mal(t.error || new Error('sin sitio')); }); };
export const leeFichas = async () => { const b = await abre(); return espera(b.transaction('fichas').objectStore('fichas').getAll()); }; // falla si no se puede leer
export const lista = async () => { try { return (await leeFichas()).sort((a, z) => z.t - a.t); } catch (e) { return []; } };
export const xmlDe = async (id) => { const b = await abre(); return espera(b.transaction('notas').objectStore('notas').get(id)); };
export const guarda = async (f, xml) => { await cambia((a, b) => { a.put(f); b.put(xml, f.id); }); toca(); };
export const nombra = async (f) => { await cambia((a) => a.put(f)); toca(); };
// deFuera: se ha quitado en otro dispositivo
export const quita = async (id, deFuera = false) => { await cambia((a, b) => { a.delete(id); b.delete(id); }); if (!deFuera) apuntaQuitadas([id]); };

// v: 2, desde que hay que dominar cada lección para pasar a la siguiente (store.js, en junta(), borra lo de antes)
const DE_SERIE = { v: 2, voz: 'contralto', timbre: 'coro', timbreLec: 'piano', vel: 80, mezcla: 'fuerte', vols: null, mano: null, solo: 0, nombres: 1, cuenta: 1, golpe: 0, talla: 1, lec: {} };
export const lo = () => ({ ...DE_SERIE, ...get('solfeo', {}) });
export const pon = (x) => { const v = { ...lo(), ...x }; set('solfeo', v); return v; };
