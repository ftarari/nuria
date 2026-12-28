// El buzón: así se entera alguien, esté donde esté dentro de la app, de que le invitan a una partida o le piden la revancha, y quien
// invita, de lo que le han contestado. Es una sala como las de las partidas (red.js), pero en vez de jugadas lleva recados, uno
// detrás de otro. Se crea la primera vez que se juega a distancia, y su código no lo ve nadie: va dentro del sitio que cada uno ocupa
// en las partidas, y así lo aprenden los demás. Por eso el código de la partida solo hace falta la primera vez.
//   Recados  { t: 'inv', c: código de la partida, i: sitio que le guardan, de: quién invita, b: su buzón, rev, vieja, h: hora }
//            { t: 'res', c, de: quién contesta, b: su buzón, si: 1 | 0, rev, h }
//            { t: 'ya', c, si, h }: a uno mismo, para los demás dispositivos de «Tus dispositivos»: ya he contestado a esa
//   Decir que no se apunta también en la propia partida (sala.ausente): el recado solo sirve para que se entere antes.
// Con la app cerrada no llega nada: se lee al abrirla. Dentro de «Tus dispositivos», el buzón es el mismo en todos (js/union/mezcla.js)
import { get, set } from '../store.js';
import { norm } from '../util.js';
import { hayNube, creaSala, entraSala, NO } from './red.js';
import { datos, cambia, aparato, ficha, guarda, olvida, gente } from './fichas.js';

const VIVE = 15 * 864e5; // un recado más viejo ya no se enseña
const mios = () => datos().bz || [];
let llega = null, creando = null; // llega(que, ficha, recado): lo pone quien enseña los avisos (avisos.js)

// Mi buzón, para dejarlo dicho en el sitio que se ocupa. Si no se puede crear ahora, se juega igual, con el código
export const miBuzon = async () => {
  if (!mios().length) { try { await (creando ||= creaSala({ modo: 'buzon' }).then((s) => { cambia((d) => { d.bz = [...new Set([...(d.bz || []), s.codigo])]; }); }).finally(() => { creando = null; })); oye(); } catch (e) { return undefined; } }
  return mios().slice(0, 2);
};

// ---------------- La gente con la que ya se ha jugado ----------------
// Por el nombre que tenía en la partida. b: sus buzones, primero el último que se ha conocido (puede jugar desde dos dispositivos sin unir)
export const conocidos = () => Object.values(datos().gente || {}).sort((a, b) => b.h - a.h).map((x) => x.n);
export const buzonesDe = (nombre) => ((datos().gente || {})[norm(nombre)] || { b: [] }).b;
function aprende(nombre, b) {
  const k = norm(nombre), ya = (datos().gente || {})[k], l = (Array.isArray(b) ? b : []).filter((c) => !mios().includes(c)), nuevos = l.filter((c) => !ya || !ya.b.includes(c));
  if (nuevos.length) cambia((d) => { d.gente = { ...d.gente, [k]: { n: nombre, b: [...nuevos, ...(ya ? ya.b : [])].slice(0, 3), h: Date.now() } }; });
}
// Aprende el buzón de quienes están sentados en una partida
export const conoce = (sala, propios) => { for (const i of gente(sala.cab.puestos)) if (!propios.includes(i) && sala.sitios[i]) aprende(sala.cab.puestos[i].nombre, sala.sitios[i].b); };

// ---------------- Mandar ----------------
async function deja(codigo, x) {
  const s = await entraSala(codigo, { ultima: true }); if (!s || s.cab.modo !== 'buzon') return false;
  for (let v = 0; v < 8; v++) if (await s.envia(s.jugadas.length, -1, x)) return true; // si otro ha dejado el suyo a la vez, en la casilla siguiente
  return false;
}
// true si le ha llegado al menos a uno de sus buzones
async function manda(l, x) { aparato(); return (await Promise.all(l.map((c) => deja(c, { ...x, h: Date.now() }).catch(() => false)))).some(Boolean); }
// Avisa a los demás de una partida recién creada. Devuelve los sitios a los que les ha llegado
export async function invitaA(f, { rev = 0, vieja = '' } = {}) {
  const yo = f.puestos[f.mios[0]].nombre, l = gente(f.puestos).filter((i) => !f.mios.includes(i));
  return (await Promise.all(l.map(async (i) => { const b = buzonesDe(f.puestos[i].nombre); return b.length && await manda(b, { t: 'inv', c: f.codigo, i, de: yo, b: mios(), ...(rev ? { rev: 1, vieja } : {}) }) ? [i] : []; }))).flat();
}
export async function contesta(inv, codigo, de, si) {
  if (get('union', null)) manda(mios(), { t: 'ya', c: codigo, si: si ? 1 : 0 });
  return manda(inv.b && inv.b.length ? inv.b : buzonesDe(inv.de), { t: 'res', c: codigo, de, b: await miBuzon(), si: si ? 1 : 0, rev: inv.rev ? 1 : 0 });
}

// ---------------- Recibir ----------------
// Una invitación, venga del buzón o de una partida terminada (pantalla.js, alDia). Se mira si sigue en pie y se apunta en la lista.
// Devuelve su ficha, o null si ya no hay nada que contestar
export async function recibe({ c, i, de, b, rev, vieja }) {
  const ya = ficha(c); if (ya) return null;
  const s = await entraSala(c, { ultima: true }), P = s && s.cab.puestos;
  if (!s || !P[i] || s.sitios[i] || s.ausente(i) || s.ausente(s.cab.creador)) return null;
  const x = s.jugadas[s.jugadas.length - 1], f = { codigo: c, juego: s.cab.juego, nombre: s.cab.nombre, el: s.cab.el, sv: s.cab.sv, puestos: P, mios: [], t: x ? x.t : s.cab.t, d: x ? x.d : '', visto: 0, hora: Date.now(), inv: { i, de, b, ...(rev ? { rev: 1, vieja } : {}) } };
  if (ficha(c)) return null; // ha llegado por los dos lados a la vez
  guarda(f); if (b) aprende(de, b);
  if (llega) llega('inv', f);
  return f;
}
async function atiende(x) {
  const m = x.j; if (!m || x.a === aparato() || Date.now() - m.h > VIVE) return;
  if (m.t === 'inv') await recibe(m);
  else if (m.t === 'ya') {
    const g = ficha(m.c), v = g && g.inv; if (!v) return; // el resto lo trae la unión, que tarda algo más
    if (m.si) { guarda({ ...g, inv: undefined, mios: [v.i] }); if (v.vieja) olvida(v.vieja); } else olvida(m.c);
    if (llega) llega('ya');
  }
  else if (m.t === 'res' && llega) { aprende(m.de, m.b); await llega(m.si ? 'si' : 'no', ficha(m.c), m); }
}
const oidos = new Map(), leido = () => get('buzon', {}); // hasta dónde ha leído este dispositivo cada buzón: no viaja a los demás
export async function oye(alLlegar) {
  if (alLlegar) llega = alLlegar;
  if (!llega || !hayNube()) return;
  for (const c of mios()) if (!oidos.has(c)) {
    oidos.set(c, null);
    try {
      let k = leido()[c] || 0, leyendo = false, otra = false;
      const s = await entraSala(c, { desde: k });
      if (!s) { cambia((d) => { d.bz = (d.bz || []).filter((y) => y !== c); }); continue; } // ya no existe: se creará otro
      oidos.set(c, s);
      const lee = async () => {
        if (leyendo) { otra = true; return; }
        leyendo = true;
        try { do { otra = false; while (k < s.jugadas.length) { if (s.jugadas[k]) await atiende(s.jugadas[k]).catch((e) => { if (e.que === 'red') throw e; console.warn('recado', e); }); k++; set('buzon', { ...leido(), [c]: k }); } } while (otra); } catch (e) { setTimeout(lee, 15000); } finally { leyendo = false; } // sin conexión: se vuelve a intentar desde ese recado
      };
      s.escucha(lee); lee();
    } catch (e) { oidos.delete(c); setTimeout(oye, 30000); }
  }
}
