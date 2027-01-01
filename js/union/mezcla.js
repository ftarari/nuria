// Junta el progreso de dos aparatos que han seguido cada uno por su lado, sin perder nada de ninguno. No toca nada de la app: recibe
// datos y devuelve datos, así que se puede probar solo.
//   mezcla(base, mio, suyo, { nombra, llega, ids })
//     base   como estaba todo la última vez que los dos eran iguales; null si nunca lo han sido
//     mio    lo de este aparato · suyo: lo de la nube · los tres, { clave: valor } con las claves de la copia de seguridad (store.js)
//     nombra(t, l, mio)   cómo se llama el pueblo que se guarda aparte cuando se ha construido en los dos, o cuando cada uno tenía el
//                 suyo y se llaman igual; l: los nombres que ya hay; mio: es el de este aparato
//     casaNueva   la casa como viene al principio (casa-datos.js), para saber si se ha tocado
//     unidos      han estado unidos, aunque se haya perdido la base: no se suma nunca, se queda la cuenta mayor
//     llega       este aparato acaba de unirse: en lo que no se puede tener doble (pueblo abierto, ajustes) manda lo de la nube
//   Devuelve { data, dobles: [{ id, de, nombre }] }: los pueblos que se han quedado por duplicado
// La regla es la misma en todo: lo que solo ha cambiado uno, vale como lo tiene él (también si ha borrado algo). Solo cuando han
// cambiado los dos hay que juntar: lo que se cuenta (monedas, retos, partidas), se suma; los récords, el mejor; las listas, todo lo de
// las dos; y lo que no se puede partir (lo construido en un pueblo, un personaje), se guarda dos veces.
import { sanea } from '../parentesco.js'; // tampoco tocan nada: datos y nada más
import { nuevo } from '../niveles.js';

const obj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
// Igual por dentro, sin mirar el orden de las claves ni lo que no está puesto
export function igual(a, b) {
  if (a === b) return true;
  if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return a == null && b == null;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => igual(x, b[i]));
  for (const k in a) if (!igual(a[k], b[k])) return false;
  for (const k in b) if (!(k in a) && b[k] !== undefined) return false;
  return true;
}
const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const r3 = (x) => Math.round(x * 1000) / 1000;

// Una pieza: si solo ha cambiado uno, lo suyo; si han cambiado los dos, lo que diga f(base, mio, suyo). Que los dos hayan llegado a lo
// mismo no quiere decir que sea lo mismo (diez monedas ganadas en cada uno son veinte), salvo si vienen de la misma copia
let mismaCopia = false;
const tres = (b, m, s, f) => (igual(b, s) || (mismaCopia && igual(m, s)) ? m : igual(b, m) ? s : f(b, m, s));
// Un objeto, clave a clave
function claves(b, m, s, f) {
  const B = obj(b) ? b : {}, M = obj(m) ? m : {}, S = obj(s) ? s : {}, out = {};
  for (const k of new Set([...Object.keys(M), ...Object.keys(S)])) { const v = tres(B[k], M[k], S[k], (x, y, z) => f(x, y, z, k)); if (v !== undefined) out[k] = v; }
  return out;
}
const mia = (b, m, s) => (m === undefined ? s : m); // los dos lo han cambiado y no se pueden tener los dos: el de aquí; borrarlo no cuenta
const mayor = (b, m, s) => (m === undefined ? s : s === undefined ? m : m > s ? m : s);

// ---------------- Lo que se cuenta ----------------
// suma: sin base, las dos cuentas son de cosas distintas y se suman. Si no (los dos vienen de la misma copia), vale la mayor
const cuenta = (suma) => {
  const una = (b, m, s) => {
    if (typeof m !== 'number' || typeof s !== 'number') return mia(b, m, s);
    return typeof b === 'number' ? Math.max(0, r3(m + s - b)) : suma ? r3(m + s) : Math.max(m, s);
  };
  const todo = (tope) => (b, m, s, k) => {
    if (tope.has(k)) return mayor(b, m, s);
    if (Array.isArray(m) && Array.isArray(s)) return m.map((x, i) => una(Array.isArray(b) ? b[i] : undefined, x, s[i]));
    if (obj(m) && obj(s)) return claves(b, m, s, todo(tope));
    return una(b, m, s);
  };
  return { una, todo };
};
const TOPES = new Set(['maxL', 'mx', 'mis', 'v']); // de cada día: el nivel más alto, si se hizo la misión y el formato

// El primer día en que no coinciden es aquel en que se separaron: tiene una parte común y no se puede sumar. Los demás, sí
function dias(b, m, s, suma) {
  const distintos = b ? [] : Object.keys(obj(m) ? m : {}).filter((k) => obj(s) && k in s && !igual(m[k], s[k])).sort();
  return claves(b, m, s, (x, y, z, k) => (y === undefined ? z : z === undefined ? y : cuenta(x ? true : suma || k !== distintos[0]).todo(TOPES)(x, y, z)));
}
const tiempos = (b, m, s, suma) => claves(b, m, s, (x, y, z) => claves(x, y, z, (p, q, r) => {
  if (!q || !r) return q || r;
  const { una } = cuenta(suma), mejor = q.b <= r.b ? q : r;
  return { ...mejor, n: una(p && p.n, q.n, r.n), s: una(p && p.s, q.s, r.s) };
}));
const mejores = (b, m, s) => claves(b, m, s, (p, q, r) => (obj(q) && obj(r) ? claves(p, q, r, mayor) : mayor(p, q, r))); // las marcas: la mejor de los dos
const recientes = (m, s) => { const v = new Map(); for (const [id, t] of [...(m || []), ...(s || [])]) v.set(id + '|' + t, [id, t]); return [...v.values()].sort((a, z) => a[1] - z[1]).slice(-600); };
// Listas sin repetidos: lo de aquí, más lo que ha añadido el otro, menos lo que ha quitado
const lista = (b, m, s) => { const B = b || [], S = s || []; return [...(m || []).filter((x) => S.includes(x) || !B.includes(x)), ...S.filter((x) => !B.includes(x) && !(m || []).includes(x))]; };

// ---------------- El día de hoy ----------------
function hoy(b, m, s) {
  if (!m || !s) return m || s;
  if (m.date !== s.date) return m.date > s.date ? m : s;
  const va = (d) => (d.mission ? (d.mission.done ? 1000 : 0) + (d.mission.idx || 0) : 0), x = va(s) > va(m) ? s : m; // la misión que va más adelantada
  const B = b && b.date === m.date ? b : null;
  return { ...x, free: cuenta(true).una(B ? B.free || 0 : undefined, m.free || 0, s.free || 0) };
}

// ---------------- Los niveles ----------------
// El nivel más alto de los dos, con las partidas de ambos en orden. Las rachas son las del que ha jugado el último
const niveles = (b, m, s) => claves(b, m, s, (x, y, z) => {
  if (!y || !z) return y || z;
  const h = new Map(); for (const p of [...(y.h || []), ...(z.h || [])]) h.set(p.join(), p);
  const l = [...h.values()].sort((a, c) => a[0] - c[0]).slice(-20), ult = (e) => ((e.h || []).at(-1) || [0])[0];
  return { ...nuevo(), ...(ult(z) > ult(y) ? z : y), n: Math.max(y.n || 1, z.n || 1), h: l };
});

// ---------------- Logros, carretes, artículos, solfeo ----------------
const logros = (b, m, s) => claves(b, m, s, (x, y, z, k) => {
  if (/^(nv|rec)(50)?$/.test(k)) return claves(x, y, z, mayor);
  // los días en que cada juego ha dado monedas: los de los dos, sin contar dos veces los que ya estaban
  if (k === 'us') return claves(x, y, z, (p, q, r) => { const falta = (p || []).slice(), nuevos = (r || []).filter((d) => { const i = falta.indexOf(d); if (i < 0) return true; falta.splice(i, 1); return false; }); return [...(q || []), ...nuevos].sort().slice(-4); });
  return mia(x, y, z);
});
const retales = (b, m, s, suma) => {
  if (!m || !s) return m || s;
  if (!b && !suma) return (m.total || 0) >= (s.total || 0) ? m : s;
  const { una } = cuenta(true), B = b || {}; return { ...s, ...m, n: una(B.n || 0, m.n || 0, s.n || 0), total: una(B.total || 0, m.total || 0, s.total || 0) };
};
const articulos = (b, m, s) => claves(b, m, s, (x, y, z, k) => {
  if (k === 'leidos') return claves(x, y, z, (p, q, r) => { if (!q || !r) return q || r; const a = (q.ok ?? -1) >= (r.ok ?? -1) ? q : r; return { ...(a === q ? r : q), ...a }; });
  if (k === 'hoy') return y && z ? (y.d >= z.d ? y : z) : y || z;
  return mia(x, y, z);
});
// El curso y la práctica (solfeo/camino.js y cuenta.js). De lo que dice cómo se va ahora (el nivel de una clase, cuándo se vio una lección), lo
// último; de los intentos, los de los dos
const ultima = (e) => (obj(e) && Array.isArray(e.h) && e.h.length ? e.h[e.h.length - 1][0] : 0), DE_SOLFEO = {
  v: mayor, lec: (b, m, s) => claves(b, m, s, mayor), vis: (b, m, s) => claves(b, m, s, mayor), reps: (b, m, s) => claves(b, m, s, mayor),
  prac: (b, m, s) => claves(b, m, s, (x, y, z) => (!y || !z ? y || z : ultima(z) > ultima(y) ? z : y)),
  rep: (b, m, s) => claves(b, m, s, (x, y, z) => (!y || !z ? y || z : z[0] > y[0] || (z[0] === y[0] && z[3] > y[3]) ? z : y)),
  hab: (b, m, s) => claves(b, m, s, (x, y, z) => (!y || !z ? y || z : z[1] > y[1] ? z : y)),
  his: (b, m, s) => { const ya = new Set(), l = []; for (const x of [...(m || []), ...(s || [])]) { const k = `${x[0]} ${x[1]}`; if (!ya.has(k)) { ya.add(k); l.push(x); } } return l.sort((x, y) => x[0] - y[0]).slice(-120); },
};
const solfeo = (b, m, s) => claves(b, m, s, (x, y, z, k) => (DE_SOLFEO[k] || mia)(x, y, z));

// ---------------- Ajustes ----------------
// De cada aparato: lo que depende de la pantalla, del altavoz o de lo que puede mover
export const DE_CADA_ATRIL = ['talla', 'mic']; // en la Sala de música: el tamaño de la partitura, que depende de la pantalla, y si se usa el micrófono, que pide permiso en cada aparato
export const DE_CADA_UNO = ['textSize', 'motion', 'reduceMotion', 'haptic', 'sound', 'musica', 'musicaVol', 'efectos', 'fichas'];
function ajustes(b, m, s, llega) {
  const out = claves(b, m, s, (x, y, z, k) => (k === 'fav' ? lista(x, y, z) : ['off', 'clock', 'noHelp', 'mias', 'themes', 'fams', 'modo', 'mosaico'].includes(k) ? claves(x, y, z, llega ? (p, q, r) => mia(p, r, q) : mia) : llega ? mia(x, z, y) : mia(x, y, z)));
  for (const k of DE_CADA_UNO) { const v = (m || {})[k]; if (v === undefined) delete out[k]; else out[k] = v; }
  return out;
}

// ---------------- Personajes ----------------
const TOPE = 30; // los que caben (personajes-datos.js)
function personajes(b, m, s) {
  const de = (x) => new Map(((x && Array.isArray(x.lista) && x.lista) || []).filter((p) => p && p.id).map((p) => [p.id, p])), B = de(b), M = de(m), S = de(s), out = [], aparte = [];
  for (const id of new Set([...M.keys(), ...S.keys()])) {
    const x = B.get(id), y = M.get(id), z = S.get(id), v = tres(x, y, z, (p, q, r) => { if (q && r && !igual(q, r)) aparte.push(r); return q || r; });
    if (v) out.push(v);
  }
  // Solo una es quien juega. Si cada aparato tenía la suya, la otra se queda guardada, sin salir a la calle
  const yo = out.filter((p) => p.yo), pasa = {}; if (yo.length > 1) { const q = yo.find((p) => M.has(p.id) && M.get(p.id).yo) || yo[0]; for (const p of yo) if (p !== q) { pasa[p.id] = q.id; const i = out.indexOf(p); out[i] = { ...p, yo: 0, donde: 'no' }; } }
  for (const p of aparte) if (out.length < TOPE) out.push({ ...p, id: (p.id + 'b').slice(-20), yo: 0, donde: 'no' });
  const { arbol: _, ...resto } = { ...s, ...m }, A = parentescos(b && b.arbol, m && m.arbol, s && s.arbol, pasa, out); return { v: 1, ...resto, lista: out, ...(Object.keys(A).length ? { arbol: A } : {}) };
}
// Las familias (parentesco.js): de cada uno, quiénes son sus padres y su pareja. Si han cambiado los dos, los padres de las dos, hasta que haya
// dos, y la pareja de aquí. pasa: quien juega era otra en el otro aparato, y su familia es ahora la de quien se queda
function parentescos(b, m, s, pasa, lista) {
  const id = (x) => pasa[x] || x, de = (t) => { const o = {}; for (const [k, n] of Object.entries(obj(t) ? t : {})) if (obj(n) && Array.isArray(n.p)) { const y = id(k), q = { ...n, p: n.p.map(id) }; if (n.c) q.c = id(n.c); o[y] = o[y] ? dos(null, o[y], q) : q; } return o; };
  const dos = (x, y, z) => (!y || !z ? y || z : claves(x, y, z, (p, q, r, k) => (k === 'p' && q && r ? [...new Set([...q, ...r])].slice(0, 2) : mia(p, q, r))));
  return sanea(claves(de(b), de(m), de(s), dos), lista);
}

// ---------------- Juegos de mesa y entre varios ----------------
const jugadas = (p) => (p && Array.isArray(p.jugadas) ? p.jugadas.length : 0);
const clasicos = (b, m, s, suma) => claves(b, m, s, (x, y, z, k) => {
  if (k === 'cuenta') return claves(x, y, z, (p, q, r) => claves(p, q, r, (f, g, h) => (!g || !h ? g || h : cuenta(suma).todo(new Set())(f, g, h))));
  if (k === 'nombres') return lista(x, y, z);
  if (k === 'save') return claves(x, y, z, (p, q, r) => (!q || !r ? q || r : jugadas(r) > jugadas(q) ? r : q)); // de cada juego solo cabe una a medias: la que va más adelantada
  return obj(y) && obj(z) ? claves(x, y, z, mia) : mia(x, y, z);
});
// La lista de partidas a distancia. La cola de jugadas sin enviar es de cada aparato y no viaja (union.js)
function juntos(b, m, s) {
  const de = (x) => new Map(((x && Array.isArray(x.l) && x.l) || []).map((f) => [f.codigo, f])), B = de(b), M = de(m), S = de(s), l = [];
  for (const c of new Set([...M.keys(), ...S.keys()])) {
    const v = tres(B.get(c), M.get(c), S.get(c), (p, q, r) => { if (!q || !r) return q || r; if (!!q.inv !== !!r.inv) return q.inv ? r : q; const a = (q.hora || 0) >= (r.hora || 0) ? q : r; return { ...a, visto: Math.max(q.visto || 0, r.visto || 0), ...(q.cobrada || r.cobrada ? { cobrada: 1 } : {}), mios: q.mios }; });
    if (v) l.push(v);
  }
  // Los buzones (js/juntos/buzon.js) se escuchan todos en los dos. De la gente, lo último que se sabe y los buzones de los dos
  const bz = [...new Set([...((m && m.bz) || []), ...((s && s.bz) || [])])].sort(), gente = claves(null, m && m.gente, s && s.gente, (x, y, z) => (!y || !z ? y || z : { ...(y.h >= z.h ? y : z), b: [...new Set([...(y.h >= z.h ? y : z).b, ...(y.h >= z.h ? z : y).b])].slice(0, 3) }));
  return { ...s, ...m, l, ...(bz.length ? { bz } : {}), ...(Object.keys(gente || {}).length ? { gente } : {}) };
}

// ---------------- Pueblos ----------------
// Lo que no es de la obra. Todo lo demás, también lo que se añada más adelante, va junto: si ha cambiado en los dos, hay dos pueblos
const SUELTO = ['id', 'name', 'n', 'dif', 'plata', 'total', 'peak', 'harvest', 'hoy', 'open', 'encargos', 'hogar', 'favs', 'v'];
const obra = (t) => { const o = {}; for (const k in t) if (!SUELTO.includes(k)) o[k] = t[k]; return o; };
// La misión de hoy del pueblo (js/mision.js): sigue la que va más adelantada. Si es la misma en los dos, la que está cumplida; y si no lo está, con lo hecho en los dos
const mision = (y, z) => {
  if (!y || !z || !Array.isArray(y.l) || !Array.isArray(z.l)) return y || z; if ((y.n || 0) !== (z.n || 0)) return (y.n || 0) > (z.n || 0) ? y : z; if (y.h || z.h) return y.h && z.h ? { ...y, v: Math.max(y.v || 0, z.v || 0) } : y.h ? y : z;
  return { ...y, l: y.l.map((c) => { const o = z.l.find((d) => d.k === c.k && d.q === c.q); return !o ? c : c.k === 'gana' ? { ...c, js: lista(null, c.js, o.js).slice(0, c.n) } : c.v == null && o.v == null ? c : { ...c, v: Math.max(c.v || 0, o.v || 0) }; }) };
};
// Lo de la directora del coro (js/coro/encargo.js): el primer día en que pasó cada cosa, y el nombre del coro, el último que se le haya puesto
const coro = (b, m = {}, s = {}) => { const o = {}; for (const k of ['d', 'g']) { const x = [m[k], s[k]].filter(Boolean).sort()[0]; if (x) o[k] = x; } const n = tres(b && b.n, m.n, s.n, mia); if (n) o.n = n; return o; };
// Los actos que ha convocado (js/actos.js), cada uno con su clave: los de los dos. El que uno haya quitado se va, y si ha ido en uno, ha ido. Al quitarlos todos queda la lista vacía:
// si uno de los dos no trae ni la lista, es que lleva una versión de la app que no los conoce, y no ha quitado nada
const actos = (b, m, s) => claves(b, m, s, (x, y, z) => (!y || !z ? y || z : { ...y, ...(y.f || z.f ? { f: 1 } : {}) }));
const encargos = (b, m, s, suma) => {
  if (!m || !s) return m || s;
  const { una } = cuenta(suma), B = b || {};
  return { ...m, hechos: una(b && (B.hechos || 0), m.hechos || 0, s.hechos || 0), por: claves(B.por, m.por, s.por, (x, y, z) => una(b && (x || 0), y || 0, z || 0)), reg: lista(B.reg, m.reg, s.reg), vistos: lista(B.vistos, m.vistos, s.vistos),
    ...(m.enc || s.enc ? { enc: claves(null, m.enc, s.enc, (x, y, z) => (!y || !z ? y || z : y < z ? y : z)) } : {}), ...(m.mis || s.mis ? { mis: mision(m.mis, s.mis) } : {}), ...(m.coro || s.coro ? { coro: coro(B.coro, m.coro, s.coro) } : {}), ...(m.actos || s.actos ? { actos: actos(B.actos, m.actos || B.actos, s.actos || B.actos) } : {}) }; // enc: los vecinos que ya se conocen
};
const ganado = (b, m, s, suma) => (b ? cuenta(true).una(b.total || 0, m.total || 0, s.total || 0) : suma ? (m.total || 0) + (s.total || 0) : Math.max(m.total || 0, s.total || 0));
// Solo con mirar la casa se apunta en qué edificio está (ed) y qué balcones tiene (bal): eso no es haberla cambiado. Y la casa como
// viene al principio, sin haber tocado nada, es como si no estuviera
let deSerie = null;
const lisa = (h) => { const { ed, bal, u, ...x } = h || {}; return x; };
const casa = (t) => (t.hogar && !igual(lisa(t.hogar), lisa(deSerie)) ? t.hogar : null);
const mismaCasa = (x, y) => (!x || !y ? x === y : igual(lisa(x), lisa(y)) && (!x.ed || !y.ed || igual(x.ed, y.ed)));
// ¿Está en la obra de a, tal cual, el edificio donde se vive en c? Si no, no se puede poner la casa de uno en el pueblo del otro
const cabeCasa = (a, c) => { const { ed } = c.hogar || {}, en = (t) => (t.objs || []).find((o) => o.x === ed[0] && o.y === ed[1]); return !ed || (!!en(a) && igual(en(a), en(c))); };
// ¿Está en a todo lo que hay en z? Entonces z es a de hace un tiempo
// Los nombres de las calles y su suelo: ponerle uno a la que no lo tenía es de después; cambiarlo o quitarlo, no se sabe
const sinNombre = ({ n, tr, ...c }) => c, enOrden = (c) => JSON.stringify(Object.entries(c).sort(([x], [y]) => (x < y ? -1 : 1))), sinSuelo = ({ k, kr, ...c }) => c, firmes = (a, z) => Object.keys(z.suelos || {}).every((k) => { const X = new Set((a.suelos || {})[k] || []); return z.suelos[k].every((i) => X.has(i)); }), rotulos = (a, z) => (z.rotulos || []).every((r) => { const q = (a.rotulos || []).find((o) => o.n === r.n); return q && ['h', 'v'].every((x) => { const X = new Set(q[x]); return (r[x] || []).every((i) => X.has(i)); }); });
const contiene = (a, z) => { const S = new Set((a.objs || []).map((o) => JSON.stringify(o))), C = new Set((a.calles || []).flatMap((o) => [o, sinNombre(o), ...(o.t === 'plaza' ? [] : [sinSuelo(o), sinSuelo(sinNombre(o))])].map(enOrden))); return (a.total || 0) >= (z.total || 0) && (z.objs || []).every((o) => S.has(JSON.stringify(o))) && (z.calles || []).every((o) => C.has(enOrden(o))) && rotulos(a, z) && firmes(a, z) && Object.keys(z.st || {}).every((k) => { const X = new Set((a.st || {})[k] || []); return (z.st[k] || []).every((i) => X.has(i)); }) && (!casa(z) || mismaCasa(a.hogar, z.hogar)); };
// Un pueblo que está en los dos. Devuelve [el que sigue, el que se guarda aparte o null]
function pueblo(b, m, s, suma) {
  const resto = (t) => ({
    ...t,
    name: tres(b && b.name, m.name, s.name, mia), dif: tres(b && b.dif, m.dif, s.dif, mia),
    peak: Math.max(m.peak || 0, s.peak || 0), open: [...new Set([...(m.open || []), ...(s.open || [])])],
    harvest: mayor(null, m.harvest || '', s.harvest || ''), total: ganado(b, m, s, suma),
    hoy: tres(b && b.hoy, m.hoy, s.hoy, (x, y, z) => (!y || !z ? y || z : y.d !== z.d ? (y.d > z.d ? y : z) : { d: y.d, n: cuenta(suma).una(x && x.d === y.d ? x.n : b ? 0 : undefined, y.n, z.n) })),
    encargos: tres(b && b.encargos, m.encargos, s.encargos, (x, y, z) => encargos(x, y, z, suma)),
    favs: tres(b && b.favs, m.favs, s.favs, (x, y, z) => { const l = lista(x, y, z); return l.length ? l : undefined; }), // los sitios de los accesos directos; sin ninguno, no está
  });
  const limpia = (t) => { for (const k in t) if (t[k] === undefined) delete t[k]; return t; };
  const plata = () => (b ? Math.max(0, (m.plata || 0) + (s.plata || 0) - (b.plata || 0)) : suma ? (m.plata || 0) + (s.plata || 0) : (m.total || 0) >= (s.total || 0) ? m.plata : s.plata);
  const oB = b && obra(b), oM = obra(m), oS = obra(s), hB = b && casa(b), hM = casa(m), hS = casa(s);
  const obraM = !b || !igual(oB, oM), obraS = !b || !igual(oB, oS), casaM = !b || !mismaCasa(hB, hM), casaS = !b || !mismaCasa(hB, hS);
  if (igual(oM, oS) && mismaCasa(hM, hS)) return [limpia(resto({ ...m, plata: plata() })), null];
  if (!b && !suma) for (const [a, z] of [[m, s], [s, m]]) if (contiene(a, z)) return [limpia(resto({ ...a, plata: a.plata })), null];
  if (b && !obraM && !casaM) return [limpia(resto({ ...s, plata: plata() })), null];
  if (b && !obraS && !casaS) return [limpia(resto({ ...m, plata: plata() })), null];
  // Uno ha arreglado la casa y el otro ha construido fuera
  if (b && !(obraM && obraS) && !(casaM && casaS)) { const [f, c] = obraM ? [m, s] : [s, m]; if (cabeCasa(f, c)) return [limpia(resto({ ...f, hogar: c.hogar, plata: plata() })), null]; }
  // Han construido los dos. El de aquí sigue, con lo que ha ganado el otro; el otro se guarda como estaba
  const suyo = b ? Math.max(0, (s.total || 0) - (b.total || 0)) : 0;
  return [limpia(resto({ ...m, plata: (m.plata || 0) + suyo })), copia(s)];
}
// Un pueblo recién hecho, en el que no se ha puesto nada todavía: la casa, la encina y el camino
const sinEstrenar = (t) => !!t && Array.isArray(t.objs) && t.objs.length <= 2 && !t.calles && !t.ermita && Object.keys(t.land || {}).length <= 16 && Object.keys(t.st || {}).every((k) => k === 'camino' || !(t.st[k] || []).length) && !casa(t);

function pueblos(b, m, s, { suma, llega, nombra, ids }) {
  const usados = [];
  const de = (x) => { const l = [...(x && x.pueblo ? [x.pueblo] : []), ...((x && Array.isArray(x.pueblos) && x.pueblos) || [])].filter((t) => t && t.objs), v = new Map(); for (const t of l) if (!v.has(t.id)) v.set(t.id, t); return v; };
  const B = de(b), M = de(m), S = de(s), out = new Map(), dobles = [], abre = (x) => (x && x.pueblo ? x.pueblo.id : undefined);
  let activo = llega ? tres(abre(b), abre(s), abre(m), (x, y, z) => y ?? z) : tres(abre(b), abre(m), abre(s), mia);
  for (const id of new Set([...M.keys(), ...S.keys()])) {
    const x = B.get(id), y = M.get(id), z = S.get(id);
    if (!y || !z) { const t = y || z; if (x && igual(x, t)) continue; out.set(id, t); continue; } // borrado en uno y sin tocar en el otro: se borra
    if ((!suma && igual(y, z)) || (x && igual(x, z))) { out.set(id, y); continue; }
    if (x && igual(x, y)) { const A = x.encargos && x.encargos.actos; out.set(id, A && z.encargos && !z.encargos.actos ? { ...z, encargos: { ...z.encargos, actos: A } } : z); continue; } // sin la lista de actos: la ha perdido una versión de la app que no los conoce
    const [t, otro] = pueblo(x, y, z, suma); out.set(id, t);
    if (otro) { const nuevo = { ...otro, id: ids(), n: Math.max(0, ...[...M.values(), ...S.values()].map((q) => q.n || 0)) + 1 + dobles.length }; nuevo.name = nombra(otro, [...M.values(), ...S.values()].map((q) => q.name).concat(usados)); usados.push(nuevo.name); const E = nuevo.encargos; if (E && E.enc) nuevo.encargos = { v: 1, l: [], enc: E.enc, ...(E.mis ? { mis: E.mis } : {}), ...(E.coro ? { coro: E.coro } : {}), ...(E.actos ? { actos: E.actos } : {}) }; else delete nuevo.encargos; out.set(nuevo.id, nuevo); dobles.push({ id: nuevo.id, de: id, nombre: nuevo.name }); }
  }
  // Al unirse, el pueblo que se hizo solo en el aparato nuevo sobra; lo que tuviera ganado pasa al otro
  if (!b) for (const [de0, a] of [[M, S], [S, M]]) for (const [id, t] of de0) if (!a.has(id) && out.has(id) && out.size > 1 && sinEstrenar(t)) {
    const q = out.get(abre(a === S ? s : m)) || [...out.values()].find((k) => k.id !== id); if (!q || q.id === id) continue;
    out.delete(id); if (t.total > 0) out.set(q.id, { ...q, plata: (q.plata || 0) + t.total, total: (q.total || 0) + t.total });
    if (activo === id) activo = q.id;
  }
  if (!b) for (const [id, t] of out) if (id !== activo && [...out].some(([k, q]) => k !== id && q.name === t.name)) out.set(id, { ...t, name: nombra(t, [...out.values()].map((q) => q.name), !S.has(id)) });
  if (!out.has(activo)) activo = [abre(m), abre(s), ...out.keys()].find((id) => out.has(id));
  const cab = out.get(activo); out.delete(activo);
  return { pueblo: cab, pueblos: [...out.values()], dobles };
}

// ¿Vienen de la misma copia de seguridad, aunque nunca se hayan unido? Entonces no se puede sumar: habría cosas contadas dos veces
export function parientes(m, s) {
  const ids = (x) => new Set([...(x.pueblo ? [x.pueblo] : []), ...(x.pueblos || []), ...((x.personajes && x.personajes.lista) || [])].map((t) => t && t.id).filter(Boolean)), a = ids(m), z = ids(s);
  if ([...a].some((id) => z.has(id))) return true;
  return ['days', 'dias'].some((c) => Object.entries(m[c] || {}).some(([k, x]) => { const y = (s[c] || {})[k]; return x.ms > 0 && y && y.ms === x.ms && y.n === x.n; }));
}

// Los juegos que han abierto los vecinos (js/candados.js): los de uno y los de otro. Estrenado en uno, estrenado en todos
function abiertos(b, m, s) { const y = (m && m.l) || {}, z = (s && s.l) || {}, l = { ...z, ...y }; for (const id in l) if (y[id] && z[id] && l[id].n && !(y[id].n && z[id].n)) { l[id] = { ...l[id] }; delete l[id].n; } return { v: 1, l }; }

const VACIAS = { pueblos: [] }; // sin la clave es lo mismo que con la lista vacía
let serie = 0;
export function mezcla(base, mio, suyo, { nombra = (t) => t.name + ' 2', llega = false, unidos = false, casaNueva = null, ids = () => Date.now().toString(36) + (serie++).toString(36) + Math.floor(Math.random() * 46656).toString(36) } = {}) {
  deSerie = casaNueva;
  const b = base || null, m = mio || {}, s = suyo || {}, suma = b ? true : !unidos && !parientes(m, s), data = {}; mismaCopia = !suma;
  const P = { ...VACIAS, ...pueblos(b, m, s, { suma, llega, nombra, ids }) };
  const F = {
    settings: (x, y, z) => ajustes(x, y, z, llega), days: (x, y, z) => dias(x, y, z, suma), dias: (x, y, z) => dias(x, y, z, suma), best: mejores, marcas: mejores, niveles,
    recent: (x, y, z) => recientes(y, z), day: hoy, gameLv: (x, y, z) => claves(x, y, z, (p, q, r) => (!q || !r ? q || r : (q.level || 0) >= (r.level || 0) ? q : r)),
    times: (x, y, z) => tiempos(x, y, z, suma), tiempos: (x, y, z) => tiempos(x, y, z, suma), logros, articulos, clasicos: (x, y, z) => clasicos(x, y, z, suma), juntos, personajes, retales: (x, y, z) => retales(x, y, z, suma), armario: (x, y, z) => ({ ...z, ...y }), mosaicos: (x, y, z) => ({ ...z, ...y }), solfeo, abiertos,
  };
  for (const k of new Set([...Object.keys(m), ...Object.keys(s)])) {
    if (k === 'pueblo' || k === 'pueblos') continue;
    // Lo de cada aparato no sale de él aunque solo haya cambiado el otro
    const v = k === 'settings' && (s[k] || m[k]) ? ajustes(b && b[k], m[k], s[k], llega) : tres(b ? b[k] : undefined, m[k], s[k], F[k] || mia);
    if (v !== undefined) data[k] = v;
  }
  if (P.pueblo) data.pueblo = P.pueblo; if (P.pueblos.length || m.pueblos || s.pueblos) data.pueblos = P.pueblos;
  return { data: copia(data), dobles: P.dobles };
}
