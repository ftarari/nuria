// Accesos directos del pueblo: el panel de abajo al entrar (tu casa, los favoritos y los sitios principales), la lista de todos los sitios
// y la estrella que los marca. Lo usa js/pueblo.js, que es quien sabe ir a cada uno. Salen solos de lo que hay construido:
// un edificio nuevo del catálogo no necesita nada aquí. Los favoritos se guardan con el pueblo (pueblo-favoritos.js).
import { h, tap, toast } from './ui.js';
import { esc } from './util.js';
import { N, CATS, byId, town, saveTown, objDims, llamado, recinto, iglesiaMayor, K_ERMITA, ERMITA } from './pueblo-datos.js';
import { esPlaza } from './libre/trazado.js';
import { mide } from './libre/plazas.js';
import { visitable } from './visitas/visitas.js';
import { claveDe, sitioCon, favoritos, esFavorito, cambia } from './pueblo-favoritos.js';

const ESTRELLA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.400l2.650 5.500 6 .850-4.350 4.200 1.050 6L12 17.100l-5.350 2.850 1.050-6-4.350-4.200 6-.850z"/></svg>';
const SIGUE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.500 15.500 12 9 18.500"/></svg>';
// De qué grupos del catálogo sale todo, y en qué orden se enseñan. De los demás (casas, campo, jardines), solo donde se entra, lo que tiene nombre y los favoritos
const GRUPOS = ['ocio', 'comercio', 'servicios', 'iglesias', 'campo', 'casas', 'jardin'], ENTEROS = ['ocio', 'comercio', 'servicios', 'iglesias'], CERCANOS = 4, PRINCIPALES = 8;
const metro = (c) => (c - N / 2) * 5;
export const metros = (m) => (m < 1000 ? `${m < 20 ? Math.max(1, Math.round(m)) : Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);

// Los sitios del pueblo: { clave, q: adónde ir ({ k } un edificio o { p, c } una plaza), n: nombre, tipo, cat, fav, x, z: en metros, o }. mia: el edificio donde se vive, que va aparte
export function lugares(t, mia = -1) {
  const L = [], pon = (o, q, n, tipo, cat, x, z) => L.push({ clave: claveDe(t, o), o, q, n, tipo, cat, x, z, fav: esFavorito(t, o) });
  t.objs.forEach((o, k) => {
    const b = byId[o.b]; if (k === mia || !b) return; if (!ENTEROS.includes(b.cat) && !o.n && !visitable(o) && !esFavorito(t, o)) return;
    const [w, d] = objDims(o); pon(o, { k }, o.L ? o.n || 'Casa' : llamado(o), b.name, b.cat, o.L ? metro(o.x + o.cw / 2) : o.g != null ? o.X : metro(o.x + w / 2), o.L ? metro(o.y + o.cd / 2) : o.g != null ? o.Z : metro(o.y + d / 2));
  });
  for (const c of (t.calles || []).filter(esPlaza)) { const [x, z] = mide(c).c; pon(c, { p: [x, z], c: c.id }, c.n || 'Plaza', 'Plaza', 'ocio', x, z); }
  if (t.ermita) { const r = recinto(t.ermita); pon(t.ermita, { k: K_ERMITA }, llamado(t.ermita), byId[ERMITA].name, 'iglesias', metro(r.x + r.w / 2), metro(r.y + r.d / 2)); }
  return L;
}
// Los que se proponen mientras haya pocos favoritos: uno de cada clase, primero lo que tiene nombre, donde se entra y lo que hace pueblo
function principales(t, L) {
  const mayor = iglesiaMayor(t), vale = (s) => (s.o.n ? 3 : 0) + (visitable(s.o) || s.q.k === K_ERMITA ? 2 : 0) + (s.o === mayor || s.tipo === 'Plaza' || s.o.b === 'ayuntamiento' ? 4 : 0) + (byId[s.o.b] ? Math.min(1.9, byId[s.o.b].cost / 800) : 0), una = new Set();
  return L.filter((s) => !s.fav && s.cat !== 'jardin').map((s) => [vale(s), s]).sort((a, b) => b[0] - a[0]).map((v) => v[1]).filter((s) => !una.has(s.tipo) && una.add(s.tipo));
}

// pv: { abre: openTray, cierra: closeTray, cabeza: head, vista(), mia(): el edificio donde se vive o -1, entra: a su casa por dentro, o null, ir(q): mandarla a un sitio, foto(img, fn): pone la miniatura cuando toque, yo(): dónde está }
export function crearAccesos(pv) {
  const panel = h('section', { class: 'pa', 'aria-label': 'Accesos directos' }), fila = h('div', { class: 'pa-fila' }), todos = h('button', { class: 'pa-todos', type: 'button', html: `Ver todos${SIGUE}` }); let puesto = '';
  tap(todos, () => lista(), 200); panel.append(h('div', { class: 'pa-cab' }, h('h3', {}, 'Accesos directos'), todos), fila);
  const llevar = (e) => { if (e.deltaY && !e.deltaX && fila.scrollWidth > fila.clientWidth) { fila.scrollLeft += e.deltaY; e.preventDefault(); } }; fila.addEventListener('wheel', llevar, { passive: false }); // con ratón, la rueda la recorre

  // Las miniaturas ya hechas se guardan: la lista se rehace entera al marcar un favorito y no tienen que volver a salir una a una
  const HECHAS = new Map(), NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  const cual = (s) => { if (s === 'hogar') { const t = town(), o = t.objs.find((q) => q.L && q.L.hog); return ['hogar', o ? o.L : t.hogar && t.hogar.c]; } return s.q.c != null ? ['via:plaza'] : s.o.L ? ['casa', s.o.L] : s.q.k === K_ERMITA ? [ERMITA] : [s.o.b, byId[s.o.b].caras ? s.o.v || 0 : 0, !!s.o.m]; };
  const foto = (s, lado) => {
    const q = cual(s), clave = JSON.stringify(q), im = h('img', { alt: '', width: lado, height: lado, src: HECHAS.get(clave) || NADA });
    if (!HECHAS.has(clave)) pv.foto(im, (v) => { if (!HECHAS.has(clave)) HECHAS.set(clave, q[0] === 'casa' ? v.thumbCasa(q[1]) : v.thumb(...q.slice(0, q[0] === 'hogar' ? 1 : 3))); return HECHAS.get(clave); });
    return im;
  };

  // ---------- el panel de abajo ----------
  // extra: otros botones que van en la fila, después de la casa (la cosecha, el día que la hay)
  function pinta(extra = []) {
    const t = town(), L = lugares(t, pv.mia()), favs = favoritos(t).map((o) => L.find((s) => s.o === o)).filter(Boolean), van = [...favs, ...principales(t, L).slice(0, Math.max(0, PRINCIPALES - favs.length))];
    const es = JSON.stringify([t.id, t.hogar && t.hogar.c, !!pv.entra, van.map((s) => [s.clave, s.n, s.fav, s.o.v]), extra.map((e) => e.clave)]); if (es === puesto) return; puesto = es; const x = fila.scrollLeft; todos.hidden = !L.length;
    const ficha = (s) => { const b = h('button', { class: 'pa-sitio' + (s.fav ? ' fav' : ''), type: 'button', 'aria-label': `${s.fav ? 'Favorito: ' : ''}ir a ${s.n}` }, foto(s, 46), h('span', {}, s.n), s.fav ? h('i', { html: ESTRELLA }) : null); tap(b, () => pv.ir(s.q), 250); return b; };
    const casa = pv.entra && (() => { const b = h('button', { class: 'pa-sitio pa-casa', type: 'button', 'aria-label': 'Entrar en mi casa' }, foto('hogar', 46), h('span', {}, 'Mi casa')); tap(b, () => pv.entra(), 300); return b; })();
    fila.replaceChildren(...[casa, ...extra.map((e) => e.boton), ...van.map(ficha), van.length ? null : h('p', { class: 'pa-nada' }, 'Las plazas, las tiendas, las iglesias… saldrán aquí cuando las construyas.')].filter(Boolean)); fila.scrollLeft = x;
  }

  // ---------- la estrella ----------
  // ya: si está marcado, cuando se sabe. Leer el pueblo entero por cada renglón de la lista la hacía lentísima
  function estrella(clave, alCambiar = null, ya = null) {
    const sale = () => { const t = town(), o = sitioCon(t, clave); return !!o && esFavorito(t, o); }, b = h('button', { class: 'pv-x pa-estrella', type: 'button', html: ESTRELLA }), pon = (si) => { b.classList.toggle('on', si); b.setAttribute('aria-pressed', si ? 'true' : 'false'); b.title = si ? 'Quitar de favoritos' : 'Añadir a favoritos'; b.setAttribute('aria-label', b.title); }; pon(ya == null ? sale() : ya);
    tap(b, () => { const y = town(), q = sitioCon(y, clave); if (!q) return; const si = cambia(y, q); saveTown(y); pon(si); pinta0(); if (si && favoritos(y).length === 1) toast('Es tu primer favorito. Saldrá siempre en los accesos directos.', 3200); if (alCambiar) alCambiar(si); }, 200); return b;
  }
  const pinta0 = () => { puesto = ''; if (pv.repinta) pv.repinta(); };

  // ---------- todos los sitios ----------
  function lista(baja = 0) {
    const t = town(), mia = pv.mia(), y = pv.yo(), L = lugares(t, mia).map((s) => ({ ...s, lejos: y ? Math.hypot(s.x - y.x, s.z - y.z) : null })), favs = favoritos(t).map((o) => L.find((s) => s.o === o)).filter(Boolean);
    const caja = h('div', { class: 'pv-scroll pa-lista' }), rehaz = () => lista(caja.scrollTop);
    const renglon = (s) => {
      const b = h('button', { class: 'pa-ir', type: 'button' }, foto(s, 50), h('span', {}, h('b', {}, s.n), h('small', {}, [s.n !== s.tipo ? s.tipo : '', s.lejos == null ? '' : `a ${metros(s.lejos)}`].filter(Boolean).join(' · ').replace(/^a/, 'A')))); tap(b, () => pv.ir(s.q), 250);
      return h('div', { class: 'pa-renglon' }, b, estrella(s.clave, rehaz, s.fav));
    };
    if (pv.entra) {
      const b = h('button', { class: 'pa-ir', type: 'button' }, foto('hogar', 64), h('span', {}, h('b', {}, 'Mi casa'), h('small', {}, 'Entrar'))); tap(b, () => pv.entra(), 300);
      const va = mia >= 0 ? h('button', { class: 'pa-hasta', type: 'button' }, 'Ir hasta ella') : null; if (va) tap(va, () => pv.ir({ k: mia }), 250); caja.append(h('div', { class: 'pa-renglon pa-mia' }, b, va));
    }
    const grupo = (n, l) => { if (l.length) caja.append(h('h4', {}, n), h('div', { class: 'pa-grupo' }, ...l.map(renglon))); };
    if (favs.length) grupo('Favoritos', favs); else if (L.length) caja.append(h('p', { class: 'pa-pista', html: `<i>${ESTRELLA}</i>${esc('Marca con la estrella los sitios a los que más vayas y saldrán los primeros.')}` }));
    const resto = L.filter((s) => !s.fav), veces = {};
    for (const g of GRUPOS) grupo(CATS.find((c) => c.id === g).name, resto.filter((s) => s.cat === g).sort((a, b) => a.n.localeCompare(b.n, 'es') || (a.lejos || 0) - (b.lejos || 0)).filter((s) => s.o.n || (veces[s.tipo] = (veces[s.tipo] || 0) + 1) <= CERCANOS)); // de lo que se repite y no tiene nombre, los más cercanos
    if (!L.length) caja.append(h('p', { class: 'pv-small' }, 'Todavía no hay sitios a los que ir. Las plazas, las tiendas y las iglesias saldrán aquí cuando las construyas.'));
    pv.abre('sitios', [pv.cabeza('Accesos directos', L.length ? 'Toca un sitio para ir' : ''), caja]); caja.scrollTop = baja;
  }
  return { panel, pinta, lista, estrella, olvida: () => { puesto = ''; } };
}
