// Partidas a distancia: guardar en la nube las jugadas de una partida y enterarse de las de los demás.
// Se entra con un código de seis letras. De él salen el nombre de la partida en la nube y la clave con la que se cifra todo
// antes de mandarlo: en la nube no hay ni el código, ni los nombres, ni las jugadas a la vista.
// Cada jugada va en su casilla numerada y la primera que llega se queda (lo hacen cumplir las normas de la base).
import { NUBE } from './nube.js';

let base = NUBE;
export const usarNube = (dir) => { base = dir; }; // para las pruebas
export const hayNube = () => !!base;
export const direccion = (ruta) => `${base}/${ruta}.json`;

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin las que se confunden: I, L, O, 0 y 1
export const codigoNuevo = () => { let c = ''; while (c.length < 6) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < 248) c += LETRAS[x % 31]; } return c; };
export const limpia = (t) => String(t).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const vale = (c) => c.length === 6 && [...c].every((l) => LETRAS.includes(l));

const enc = new TextEncoder(), dec = new TextDecoder();
const a64 = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// Sacar la clave cuesta a propósito (para que no se puedan probar códigos deprisa), así que se guarda mientras la app está abierta
const hechas = new Map();
const llaves = (codigo) => { let x = hechas.get(codigo); if (!x) { x = saca(codigo); hechas.set(codigo, x); x.catch(() => hechas.delete(codigo)); } return x; };
async function saca(codigo) {
  const k = await crypto.subtle.importKey('raw', enc.encode(codigo), 'PBKDF2', false, ['deriveBits']);
  const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('nuria-juntos-1'), iterations: 150000 }, k, 384));
  return { id: Array.from(b.slice(0, 16), (x) => x.toString(16).padStart(2, '0')).join(''), clave: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
// sitio: dónde va guardado; entra en el cifrado para que un trozo no valga en otra casilla
async function cifra(clave, sitio, x) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(sitio) }, clave, enc.encode(JSON.stringify(x))));
  const t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12);
  return a64(t);
}
async function descifra(clave, sitio, s) {
  const b = de64(s);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode(sitio) }, clave, b.slice(12))));
}

// Fallos: 'red' (sin conexión o la nube no contesta; se puede repetir), 'no' (las normas no lo dejan: la casilla ya estaba)
export class Fallo extends Error { constructor(que, d) { super(que + (d ? ': ' + d : '')); this.que = que; } }
export async function pide(ruta, cfg = {}, busca = '', tope = 15000) {
  let r;
  try { r = await fetch(`${base}/${ruta}.json${busca}`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(tope), ...cfg }); } catch (e) { throw new Fallo('red', e.message); }
  if (r.status === 401 || r.status === 403) throw new Fallo('no');
  if (!r.ok) throw new Fallo('red', String(r.status));
  return r.status === 204 ? null : r.json().catch(() => { throw new Fallo('red', 'respuesta cortada'); });
}
const AHORA = { '.sv': 'timestamp' };
const casilla = (k) => String(k).padStart(5, '0');
// Los sitios van de 0 a 3. En la casilla NO + i dice quien iba a jugar en el sitio i que no puede ({ no: 1 }), o que deja la partida
// ({ sale: 1 }): la suya no se puede ni borrar ni cambiar
export const NO = 4;
// Marca de este aparato, para reconocer lo propio. La pantalla la guarda, para que sea la misma al volver a abrir la app
let aparato = Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, '0')).join('');
export const marca = (a) => { if (a) aparato = a; return aparato; };

// cab: lo que no cambia de la partida. Si cab.modo es 'estados', cada casilla lleva la partida entera (estados.js) y al entrar
// basta con leer la última; si no, lleva una jugada (partida.js) y se leen todas
export async function creaSala(cab) {
  for (let i = 0; i < 4; i++) {
    const codigo = codigoNuevo(), { id, clave } = await llaves(codigo);
    try { await pide('p/' + id, { method: 'PATCH', body: JSON.stringify({ c: await cifra(clave, 'c', cab), u: AHORA }) }); } catch (e) { if (e.que === 'no' && i < 3) continue; throw e; } // código ya usado: otro
    return entraSala(codigo);
  }
}
// Devuelve null si no hay ninguna partida con ese código
// ultima: leer solo la última casilla, para saber cómo va sin abrirla · desde: las anteriores a esa ya se han leído (los buzones)
export async function entraSala(codigo, { ultima: solo = false, desde = 0 } = {}) {
  const { id, clave } = await llaves(codigo);
  const [c, s0, u0, j0] = await Promise.all([pide(`p/${id}/c`), pide(`p/${id}/s`), pide(`p/${id}/u`), pide(`p/${id}/j`, {}, '?orderBy="$key"&limitToLast=1')]);
  if (!c) return null;
  const cab = await descifra(clave, 'c', c), jugadas = [], sitios = {};
  let fuente = null, avisa = null, vivo = true, espera = 1000, crono = 0, enCurso = null, otra = false, ultima = u0, tarda = 0;

  let revancha = null; // código de la partida siguiente, si alguien la ha pedido: va en la casilla de después de la última
  const toma = async (o) => { // jugadas seguidas a partir de la última conocida
    const de = jugadas.length;
    if (revancha) return false;
    for (let k = de, s; (s = o && o[casilla(k)]); k = jugadas.length) {
      const x = await descifra(clave, 'j' + casilla(k), s);
      if (x.r) { revancha = x; return true; }
      if (jugadas.length === k) jugadas.push(x); // mientras se descifraba puede haberla puesto envia()
    }
    return jugadas.length > de;
  };
  // La base devuelve los sitios como lista, con huecos (null) donde no hay nadie
  const tomaSitios = async (o) => { let hay = false; for (const i in o || {}) if (o[i] && !sitios[i]) { sitios[i] = await descifra(clave, 's' + i, o[i]); hay = true; } return hay; };
  await tomaSitios(s0);
  const una = solo || cab.modo === 'estados';
  if (j0 && una) jugadas.length = Number(Object.keys(j0)[0]); // las anteriores quedan sin leer
  else if (desde) jugadas.length = desde;
  if (j0) await toma(una ? j0 : await pide(`p/${id}/j`, {}, desde ? `?orderBy="$key"&startAt="${casilla(desde)}"` : ''));

  // Mira si hay algo nuevo. Si ya se está mirando, se vuelve a mirar al acabar
  function mira() {
    if (enCurso) { otra = true; return enCurso; }
    enCurso = (async () => {
      let nuevo = false;
      do {
        otra = false;
        const [j, s] = await Promise.all([pide(`p/${id}/j`, {}, `?orderBy="$key"&startAt="${casilla(jugadas.length)}"`), pide(`p/${id}/s`)]);
        nuevo = (await toma(j)) || nuevo; nuevo = (await tomaSitios(s)) || nuevo;
      } while (otra);
      if (nuevo && avisa && vivo) avisa();
    })().finally(() => { enCurso = null; });
    return enCurso;
  }
  // Si no se puede leer (la conexión va y viene), se repite, cada vez más despacio: puede no llegar otro aviso
  let repite = 0, pausa = 2000;
  const quieto = () => { clearTimeout(repite); return mira().then(() => { pausa = 2000; }, () => { if (vivo && avisa) { clearTimeout(repite); repite = setTimeout(quieto, pausa); pausa = Math.min(pausa * 2, 30000); } }); };
  // Oye la hora de la última jugada: cuando cambia, se piden las nuevas. Si se corta, se vuelve a conectar, cada vez más despacio
  function oye() {
    if (!vivo) return;
    clearTimeout(crono); if (fuente) fuente.close();
    fuente = new EventSource(`${base}/p/${id}/u.json`);
    const llega = (e) => { espera = 1000; let u = null; try { u = JSON.parse(e.data).data; } catch (x) { /* se mira igual */ } if (u !== ultima || tarda) { ultima = u; tarda = 0; quieto(); } };
    fuente.addEventListener('put', llega); fuente.addEventListener('patch', llega);
    const corta = () => { if (!vivo) return; fuente.close(); tarda = 1; clearTimeout(crono); crono = setTimeout(oye, espera); espera = Math.min(espera * 2, 30000); };
    fuente.addEventListener('cancel', corta); fuente.onerror = corta;
  }
  const vuelve = () => { if (vivo && avisa && (typeof document === 'undefined' || !document.hidden)) { espera = 1000; pausa = 2000; tarda = 1; oye(); } };

  return {
    codigo, cab, jugadas, sitios, mira,
    get hora() { return ultima; }, // cuándo se movió por última vez, en milisegundos
    mia: (x) => !!x && x.a === aparato,
    // ¿Falta el del sitio i? 'no': ha dicho que no puede; 'sale': ha dejado la partida; '': ni una cosa ni la otra. Quien dijo que no y luego entra, juega
    ausente: (i) => { const x = sitios[NO + i]; return !x ? '' : x.sale ? 'sale' : sitios[i] ? '' : 'no'; },
    // Quita de la nube una partida abandonada. Las normas solo lo dejan pasados 60 días sin movimiento
    borra: () => pide('p/' + id, { method: 'DELETE' }).then(() => true, () => false),
    // f(): ha llegado algo (jugadas o alguien que se ha sentado)
    escucha(f) { avisa = f; oye(); if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', vuelve); window.addEventListener('online', vuelve); } },
    // Pone la jugada número k. true: puesta (aunque la respuesta se hubiera perdido la primera vez); false: esa casilla ya la
    // había llenado otro aparato, y su jugada ya está en jugadas. Sin conexión, lanza Fallo('red') y se puede repetir igual
    // Con ella van a quién le toca después (t; -1: terminada) y lo que ha pasado, en una frase (d): para la lista de partidas
    async envia(k, i, j, { t = null, d = '' } = {}) {
      const c = casilla(k), x = { i, j, a: aparato, t, d };
      try { await pide('p/' + id, { method: 'PATCH', keepalive: true, body: JSON.stringify({ ['j/' + c]: await cifra(clave, 'j' + c, x), u: AHORA }) }); if (jugadas.length === k) jugadas.push(x); else await mira(); return true; } catch (e) {
        if (e.que !== 'no') throw e;
        await mira();
        if (!jugadas[k]) throw new Fallo('red', 'casilla sin leer');
        return jugadas[k].a === aparato && JSON.stringify(jugadas[k].j) === JSON.stringify(j);
      }
    },
    // Quién ha pedido la revancha y su código: { r: código, d: frase, de: nombre (desde la 12.7) }, o null
    get revancha() { return revancha; },
    // Pide la revancha en otra partida ya creada. Devuelve el código que vale: el suyo, o el de quien se haya adelantado
    async pideRevancha(cod, d, de) {
      const k = jugadas.length, c = casilla(k), x = { r: cod, a: aparato, t: -1, d, de };
      try { await pide('p/' + id, { method: 'PATCH', body: JSON.stringify({ ['j/' + c]: await cifra(clave, 'j' + c, x), u: AHORA }) }); revancha = x; } catch (e) { if (e.que !== 'no') throw e; await mira(); if (!revancha) throw new Fallo('red', 'casilla sin leer'); }
      return revancha.r;
    },
    // Se sienta en el sitio i, o deja dicho en NO + i que no está. false: ya había alguien
    async ocupa(i, datos) {
      const x = { ...datos, a: aparato };
      try { await pide('p/' + id, { method: 'PATCH', body: JSON.stringify({ ['s/' + i]: await cifra(clave, 's' + i, x), u: AHORA }) }); sitios[i] = x; return true; } catch (e) { if (e.que !== 'no') throw e; await mira(); return !!sitios[i] && sitios[i].a === aparato; }
    },
    cierra() { vivo = false; avisa = null; clearTimeout(crono); clearTimeout(repite); if (fuente) fuente.close(); if (typeof document !== 'undefined') { document.removeEventListener('visibilitychange', vuelve); window.removeEventListener('online', vuelve); } },
  };
}
