// Dónde está cada clase de cosa en este dispositivo y cómo se saca, se mete, se cambia y se quita. Las clases, en indice.js.
// Una ficha viaja sin su identificador (va aparte) ni su miniatura (va con el contenido).
import * as mio from '../mio.js';

const piano = () => import('../piano/almacen.js'), karaoke = () => import('../karaoke/letra.js'), solfeo = () => import('../solfeo/almacen.js');
const ficha = ({ id, mini, ...f }) => f, porId = (l) => new Map(l.map((x) => [x.id, ficha(x)]));
const pasa = async (b, por) => new Uint8Array(await new Response(b.stream().pipeThrough(por)).arrayBuffer());

const deLoMio = (tipo) => ({
  async lista() { await mio.repasa(); return mio.disponible() ? porId(mio.enteras(tipo)) : null; },
  saca: (id) => mio.contenido(id), mete: (id, f, partes) => mio.mete(id, f, partes), ficha: (id, f) => mio.cambiaFicha(id, f), quita: (ids) => mio.quita(ids, true),
});
const E = {
  f: deLoMio('foto'), c: deLoMio('cancion'),
  p: {
    async lista() { return porId(await (await solfeo()).leeFichas()); },
    // Comprimidas ocupan unas quince veces menos
    async saca(id) { const x = await (await solfeo()).xmlDe(id); if (typeof x !== 'string') return [null]; return [new Blob([typeof CompressionStream === 'function' ? await pasa(new Blob([x]), new CompressionStream('gzip')) : x], { type: typeof CompressionStream === 'function' ? 'application/gzip' : 'text/xml' })]; },
    async mete(id, f, [b]) { await (await solfeo()).guarda({ id, ...f }, new TextDecoder().decode(b.type === 'application/gzip' ? await pasa(b, new DecompressionStream('gzip')) : await b.arrayBuffer())); },
    async ficha(id, f) { await (await solfeo()).nombra({ id, ...f }); },
    async quita(ids) { const s = await solfeo(); for (const id of ids) await s.quita(id, true); },
    async firma(id) { const x = await (await solfeo()).xmlDe(id); return typeof x === 'string' ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)))].slice(0, 16).map((n) => n.toString(16).padStart(2, '0')).join('') : ''; },
  },
  a: {
    async lista() { const P = await piano(); await P.repasa(); return P.disponible() ? porId(P.canciones()) : null; },
    async saca(id) { return [await (await piano()).audio(id)]; },
    async mete(id, f, [b]) { await (await piano()).llega(id, f, b); },
    async ficha(id, f) { await (await piano()).cambiaFicha(id, f); },
    async quita(ids) { const P = await piano(), K = await karaoke(); await P.quita(ids, true); await K.quitaLetras(ids).catch(() => {}); },
    async letra(de, a) { const K = await karaoke(), [x, y] = await Promise.all([K.letraDe(de), K.letraDe(a)]); if (x && !y) await K.guardaLetra({ ...x, id: a }); },
  },
  l: {
    async lista() { const P = await piano(); return P.disponible() ? porId(P.listas()) : null; },
    async ficha(id, f) { await (await piano()).ponLista(id, f); },
    async quita(ids) { const P = await piano(); for (const id of ids) await P.quitaLista(id, true); },
  },
  t: {
    async lista() { return porId(await (await karaoke()).leeTodas()); },
    async ficha(id, f) { await (await karaoke()).guardaLetra({ id, ...f }); },
  },
};

// Todo lo que hay aquí: { clase: Map(id → ficha), o null si ahora no se puede leer }. Que no se pueda leer no es que no haya nada
export async function mira() {
  const r = {}; for (const k in E) try { r[k] = await E[k].lista(); } catch (e) { console.warn('dispositivos', k, e); r[k] = null; }
  return r;
}
export const saca = async (k, id) => { const l = await E[k].saca(id); if (!l.length || l.some((b) => !b || !b.size)) throw new Error('no está ' + id); return l; };
export const mete = (k, id, f, partes) => E[k].mete(id, f, partes);
export const firma = (id) => E.p.firma(id).catch(() => '');
export const quita = (k, ids) => (E[k].quita ? E[k].quita(ids) : null);
export const ponFicha = (k, id, f) => E[k].ficha(k === 't' ? id.slice(2) : id, f);
// La que estaba repetida pasa a ser la otra
export async function cambia(k, de, a, f, aqui) {
  if (!aqui[k].has(a)) await mete(k, a, f, await saca(k, de));
  if (k === 'f') mio.otroNombre(de, a); if (k === 'a') await E.a.letra(de, a);
  await quita(k, [de]);
}
