// El índice: qué fotos, canciones, listas, letras y partituras hay entre todos los dispositivos unidos, quién las tiene y cuáles están
// en la nube. Aquí solo se decide, sin tocar nada; quien lo lleva a cabo es cosas.js.
//
// { f: formato, v: versión de la app, q: { dispositivo: { n: nombre, h: visto por última vez } }, z: [[v, n]…] trozos que sobran, c: { id: cosa } }
// Una cosa: { k: clase, u: cuándo cambió, f: su ficha, h: huella de lo que contiene, y: quién la tiene, s: dónde está en la nube (0, no está;
//   SIEMPRE; DE_PASO), v: nombre de sus trozos, n: cuántos, p: [[bytes, tipo]…] de qué se compone, b: { v, n, s, a, t } alguien la está subiendo }
// Quitada: { k, u, x: 1, por: la que se queda en su lugar, si estaba dos veces }
//
// Lo que pesa poco (fotos reducidas, los trozos de las canciones de «Lo mío», partituras) se queda en la nube, y así está siempre a mano.
// Las canciones enteras solo pasan por ella: se suben cuando a alguien le faltan y se borran cuando ya las tienen todos.
// Las listas y las letras son tan cortas que van enteras en su ficha.
import { igual } from './mezcla.js';

export const FORMATO = 1, SIEMPRE = 1, DE_PASO = 2;
export const CLASES = { f: 'foto', c: 'cancion', p: 'partitura', a: 'audio', l: 'lista', t: 'letra' };
export const conContenido = (k) => k === 'f' || k === 'c' || k === 'p' || k === 'a';
export const idLetra = (id) => 't:' + id, deLetra = (id) => id.slice(2);
// En la nube caben 1 GB en total y 10 GB de descarga al mes, y lo cifrado ocupa un tercio más. De ahí estos topes, en bytes sin cifrar
export const CABE_SIEMPRE = 185e6, CABE_DE_PASO = 370e6;
const DIA = 864e5, AUSENTE = 10 * DIA; // a quien lleva tanto sin aparecer no se le guarda nada de paso; cuando vuelva, se subirá otra vez
const VISTO = DIA / 2, PARADA = 36e5; // cada cuánto dice que sigue aquí; cuándo se da por parada una subida de otro

export const nuevo = (version) => ({ f: FORMATO, v: version, q: {}, z: [], c: {} });
export const pesa = (e) => (e.p ? e.p.reduce((a, [n]) => a + n, 0) : (e.f && e.f.peso) || 1e5);
const viva = (e) => !!e && !e.x;
const presentes = (j, ahora) => Object.keys(j.q).filter((a) => ahora - j.q[a].h < AUSENTE);
const leFalta = (e, quienes) => quienes.some((a) => !e.y.includes(a));
const fuera = (j, e) => { if (e.s) j.z.push([e.v, e.n]); if (e.b) j.z.push([e.b.v, e.b.n]); };
const vacia = (e) => { e.s = 0; delete e.v; delete e.n; delete e.b; };

// Junta el índice de la nube (nube, o null si no hay) con lo de este dispositivo.
//   aqui: { clase: Map(id → ficha), o null si no se ha podido leer }   base: { id: { f, u } } como estaba la última vez que se juntó
//   quitadas: { id: cuándo }   yo, nombre, version   ahora
//   subidas: { id: { v, n, p, s } } acabadas de subir   empiezo: { id: { v, n, s } } que se van a subir   rotas: { id: v } que en la nube están a medias
//   limpias: [v…] trozos que sobraban y ya se han borrado de la nube
//   huellas: { id: huella } de lo que no la lleva en la ficha
// Devuelve { j: el índice nuevo, cambia: si hay que guardarlo, hacer: lo que hay que cambiar aquí,
// seran: las que saldrán de cambiar otra que ya está aquí }. En hacer:
//   { que: 'pon' | 'ficha' | 'quita' | 'cambia', k, id, f, por }
export function cuadra({ nube, aqui, base = {}, quitadas = {}, yo, nombre, version, ahora, subidas = {}, empiezo = {}, rotas = {}, limpias = [], huellas = {} }) {
  const j = nube ? JSON.parse(JSON.stringify(nube)) : nuevo(version), c = j.c, hacer = [], seran = new Set(); let cambia = !nube;
  const quien = j.q[yo]; if (!quien || quien.n !== nombre || ahora - quien.h > VISTO) { j.q[yo] = { n: nombre, h: ahora }; cambia = true; }
  j.v = version;
  const mira = (k, id, f) => { // una cosa que está aquí
    let e = c[id]; const b = base[id], con = conContenido(k);
    if (!e || (e.x && !e.por && !b)) { // nueva, o vuelta a poner después de quitarla (de una copia de seguridad)
      e = c[id] = { k, u: ahora, f }; const h = f.huella || huellas[id]; if (h) e.h = h; if (con) { e.y = [yo]; e.s = 0; } cambia = true; return;
    }
    if (e.x) {
      if (!e.por && b && !igual(f, b.f)) { c[id] = { k, u: ahora, f, ...(e.h || f.huella ? { h: e.h || f.huella } : {}), ...(con ? { y: [yo], s: 0 } : {}) }; cambia = true; return; } // la han quitado en otro sin saber que aquí había cambiado
      hacer.push(e.por ? { que: 'cambia', k, id, por: e.por } : { que: 'quita', k, id }); return;
    }
    if (!igual(f, e.f)) { if (b && !igual(f, b.f)) { e.f = f; e.u = ahora; cambia = true; } else hacer.push({ que: 'ficha', k, id, f: e.f }); }
    if (con && !e.y.includes(yo)) { e.y.push(yo); cambia = true; }
  };
  const quita = (id, t) => { // la ha quitado ella en este
    const e = c[id]; if (!viva(e) || (e.u > t && e.u !== (base[id] || {}).u)) return; // la han cambiado en otro después: se queda
    fuera(j, e); c[id] = { k: e.k, u: t, x: 1 }; cambia = true;
  };
  // Primero lo que tiene contenido; después, las listas y las letras, que dependen de las canciones
  for (const k of ['f', 'c', 'p', 'a', 'l']) {
    const l = aqui[k]; if (!l) continue;
    for (const [id] of l) if (c[id] && c[id].por) seran.add(c[id].por);
    for (const [id, f] of l) mira(k, id, f);
    for (const id in c) { const e = c[id]; if (e.k !== k || l.has(id)) continue;
      if (quitadas[id]) quita(id, quitadas[id]);
      if (!viva(c[id])) continue;
      if (conContenido(k)) { if (e.y.includes(yo) && !seran.has(id)) { e.y = e.y.filter((a) => a !== yo); cambia = true; } } else hacer.push({ que: 'pon', k, id, f: e.f });
    }
  }
  if (repetidas(j, aqui, hacer, seran, ahora)) cambia = true;
  if (aqui.t && aqui.a) {
    for (const [id, f] of aqui.t) if (viva(c[id])) mira('t', idLetra(id), f);
    for (const id in c) { const e = c[id], can = deLetra(id); if (e.k !== 't') continue;
      if (!viva(c[can])) { delete c[id]; cambia = true; } else if (aqui.a.has(can) && !aqui.t.has(can)) hacer.push({ que: 'pon', k: 't', id, f: e.f });
    }
  }
  // Lo que se está subiendo
  for (const id in subidas) { const e = c[id], x = subidas[id]; if (viva(e) && e.s && e.v === x.v) continue; cambia = true; // ya constaba: se perdió la respuesta, no lo guardado
    if (!viva(e) || e.s || !(e.b && e.b.v === x.v)) { j.z.push([x.v, x.n]); if (viva(e) && e.b && e.b.v === x.v) delete e.b; continue; }
    delete e.b; Object.assign(e, { s: x.s, v: x.v, n: x.n, p: x.p });
  }
  for (const id in empiezo) { const e = c[id]; if (!viva(e) || e.s || (e.b && e.b.a !== yo && ahora - e.b.t < PARADA)) continue; if (e.b && e.b.v !== empiezo[id].v) j.z.push([e.b.v, e.b.n]); e.b = { ...empiezo[id], a: yo, t: ahora }; cambia = true; }
  for (const id in rotas) { const e = c[id]; if (viva(e) && e.s && e.v === rotas[id]) { fuera(j, e); vacia(e); cambia = true; } }
  // Lo que ya no hace falta en la nube: lo que solo pasa y ya tienen todos; y todo, si solo queda un dispositivo
  const l = presentes(j, ahora), solo = Object.keys(j.q).length < 2;
  for (const id in c) { const e = c[id]; if (!viva(e) || !e.y) continue;
    if (e.s && (solo || (e.s === DE_PASO && !leFalta(e, l)))) { fuera(j, e); vacia(e); cambia = true; }
    else if (e.b && (solo || e.s || ahora - e.b.t > DIA)) { j.z.push([e.b.v, e.b.n]); delete e.b; cambia = true; }
  }
  if (limpias.length && j.z.length) { const n = j.z.length; j.z = j.z.filter(([v]) => !limpias.includes(v)); if (j.z.length !== n) cambia = true; }
  // Si la que se quedaba también se ha quitado, la repetida se quita sin más
  for (const o of hacer) if (o.que === 'cambia') { while (c[o.por] && c[o.por].por) o.por = c[o.por].por; if (!viva(c[o.por])) { o.que = 'quita'; delete o.por; } }
  return { j, cambia, hacer, seran };
}

// La misma foto o canción, añadida por separado en dos dispositivos: se queda la que se añadió antes, y la otra pasa a ser ella
function repetidas(j, aqui, hacer, seran, ahora) {
  const c = j.c, vistas = new Map(); let hay = false;
  for (const id in c) { const e = c[id]; if (viva(e) && e.h && conContenido(e.k)) { const h = e.k + e.h; if (vistas.has(h)) vistas.get(h).push(id); else vistas.set(h, [id]); } }
  for (const l of vistas.values()) { if (l.length < 2) continue;
    l.sort((a, b) => (c[a].f.t || 0) - (c[b].f.t || 0) || (a < b ? -1 : 1)); const [gana, ...sobran] = l;
    for (const id of sobran) { const e = c[id], g = c[gana]; if (!aqui[e.k]) continue; // sin poder leer lo de aquí, no se toca
      if (e.f.nombre && !g.f.nombre) { g.f = { ...g.f, nombre: e.f.nombre }; g.u = ahora; }
      const suya = c[idLetra(id)]; if (viva(suya) && !viva(c[idLetra(gana)])) c[idLetra(gana)] = { ...suya, u: ahora };
      g.y = [...new Set([...g.y, ...e.y])]; fuera(j, e); c[id] = { k: e.k, u: ahora, x: 1, por: gana }; hay = true;
      if (aqui[e.k].has(id)) { for (let i = hacer.length - 1; i >= 0; i--) if (hacer[i].id === id) hacer.splice(i, 1); hacer.push({ que: 'cambia', k: e.k, id, por: gana }); if (!aqui[e.k].has(gana)) seran.add(gana); }
    }
  }
  // En las listas, la que se queda. También en las que llegan después de un dispositivo que aún no lo sabía
  const buena = (x) => { while (c[x] && c[x].por) x = c[x].por; return x; };
  for (const id in c) { const e = c[id]; if (e.k !== 'l' || !viva(e) || !e.f.ids.some((x) => c[x] && c[x].por)) continue;
    e.f = { ...e.f, ids: [...new Set(e.f.ids.map(buena))] }; e.u = ahora; hay = true;
    const p = hacer.find((x) => x.id === id && x.f); if (p) p.f = e.f; else if (aqui.l && aqui.l.has(id)) hacer.push({ que: 'ficha', k: 'l', id, f: e.f });
  }
  return hay;
}

// Qué toca ahora: { baja: [id…], sube: [[id, s]…] }, por orden: las partituras, las fotos y, al final, lo que más pesa.
//   seran: las que ya están aquí con otro nombre   poco: con datos del móvil solo pasan las partituras   mucho: ya se ha recibido demasiado este mes
const ORDEN = { p: 0, f: 1, c: 2, a: 3 };
export function plan(j, { yo, aqui, seran = new Set(), poco = false, mucho = false, ahora }) {
  const vivas = Object.entries(j.c).filter(([, e]) => viva(e) && e.y && aqui[e.k]).sort(([, a], [, b]) => ORDEN[a.k] - ORDEN[b.k] || (a.f.t || 0) - (b.f.t || 0));
  const puede = (e) => !poco || e.k === 'p', baja = [], sube = []; let fijo = 0, paso = 0;
  for (const [, e] of vivas) { const s = e.s || (e.b && e.b.a !== yo && ahora - e.b.t < PARADA ? e.b.s : 0); if (s === SIEMPRE) fijo += pesa(e); else if (s === DE_PASO) paso += pesa(e); }
  const l = presentes(j, ahora), todos = Object.keys(j.q);
  for (const [id, e] of vivas) {
    if (!aqui[e.k].has(id)) { if (e.s && puede(e) && !seran.has(id) && !(mucho && e.k !== 'p')) baja.push(id); continue; }
    if (e.s || !puede(e) || (e.b && e.b.a !== yo && ahora - e.b.t < PARADA)) continue;
    const n = pesa(e);
    if (e.k !== 'a' && fijo + n <= CABE_SIEMPRE) { if (leFalta(e, todos)) { sube.push([id, SIEMPRE]); fijo += n; } } else if (leFalta(e, l) && (!paso || paso + n <= CABE_DE_PASO)) { sube.push([id, DE_PASO]); paso += n; }
  }
  return { baja, sube };
}

// Cómo va, para enseñarlo: cuántas hay de cada clase entre todos, cuántas faltan aquí (y de esas, cuántas no están aún en la nube y quién
// las tiene), cuántas de aquí les faltan a los demás sin haber salido todavía y cuántas esperan en la nube a que las recojan (y quién)
export function cuenta(j, { yo, aqui, seran = new Set() }) {
  const r = { total: {}, faltan: {}, faltanBytes: 0, enNube: 0, quien: {}, mandar: 0, mandarBytes: 0, recoger: 0, recogen: {} }, otros = Object.keys(j.q).filter((a) => a !== yo);
  for (const id in j.c) { const e = j.c[id]; if (!viva(e) || !e.y || !aqui[e.k]) continue;
    r.total[e.k] = (r.total[e.k] || 0) + 1;
    if (!aqui[e.k].has(id) && !seran.has(id)) { r.faltan[e.k] = (r.faltan[e.k] || 0) + 1; r.faltanBytes += pesa(e); if (e.s) r.enNube++; else for (const a of e.y) if (j.q[a]) r.quien[a] = (r.quien[a] || 0) + 1; }
    else if (leFalta(e, otros)) { if (!e.s) { r.mandar++; r.mandarBytes += pesa(e); } else { r.recoger++; for (const a of otros) if (!e.y.includes(a)) r.recogen[a] = (r.recogen[a] || 0) + 1; } }
  }
  return r;
}
