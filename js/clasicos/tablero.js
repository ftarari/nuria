// La pantalla de los juegos de tablero a dos, en los que se toca una pieza y después adónde va (damas, ajedrez, molino…) o solo dónde
// se pone una ficha nueva (reversi, go…). Cada juego dice cómo es su tablero; de los toques, las marcas y las animaciones se ocupa esto.
//   T = {
//     w, h         medidas del tablero, en unidades del dibujo · tam: lo que mide una pieza
//     svg(est, v)  dibujo del tablero (los <rect>, <path>…; el marco lo pone aquí .tb-svg). Si se mira desde el otro lado, v es true y se
//                  gira solo; con derecho: true no se gira, y lo que haya que cambiar lo cambia svg()
//     punto(p)     [x, y] del punto p · fichas(e): [{ p, c, k }]: dónde está cada pieza, de qué sitio es y de qué clase
//     pieza(c, k)  el dibujo de una pieza
//     de(j), a(j)  de dónde sale una jugada (null si pone una ficha nueva) y dónde acaba (null si no se hace en el tablero, como pasar)
//     pide(e, i)   lo que se dice al pedir la jugada · nota(e, i): la línea de debajo del nombre
//     pregunta(l)  si hay varias jugadas con el mismo principio y final, elige una (promesa; opcional)
//     cuenta(e, i) lo que se dice cuando la jugada ya se ha visto, o nada (opcional) · marca(e): puntos que se señalan, como un rey en jaque
//     cuatro       true si juegan de dos a cuatro: el tablero tiene que ser cuadrado (opcional)
//     gira         true si las piezas de enfrente se ven al revés en el modo «en la mesa» · salta: true si las piezas van por alto
//     halo(e)      false si no hace falta señalar las piezas que se pueden mover, porque son casi todas (opcional)
//     zona(x, y, p) lo lejos que está un toque del punto p, si no se mide en línea recta (una columna entera, por ejemplo; opcional)
//     radio        lo cerca que hay que tocar, en unidades (por defecto, lo que mide una pieza)
//   }
// Los pasos que entiende de e.pasos (lo que ha ido pasando, para animarlo):
//   ['va', p, [paradas]] la pieza de p va saltando por esas paradas · ['come', p] se quita la de p · ['pon', p, c, k] sale una nueva
//   ['raya', [puntos]] los señala · ['vacia'] se quitan todas · ['di', texto, ms] lo dice y espera · cualquier otro, a T.paso(q, p, resto, e)
//   ['cambia', p, k, c]  la de p pasa a ser de otra clase o de otro bando · ['espera', ms]
import { h, tap, fit } from '../ui.js';
import { esc } from '../util.js';
import { zoomable } from '../zoom.js';
import { anim, pop, burst, still } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { recorre } from './salta.js';

// El marco de un juego de dos: la tarjeta de cada uno a su lado del tablero y, debajo, lo que va pasando. Con una sola persona, su lado
// queda siempre abajo: si es el del sitio 1, vuelta es true y punto() ya lo tiene en cuenta
export function marco(escena, est, g, T) {
  const vuelta = !g.mesa && g.solo === 1, punto = (p) => { const [x, y] = T.punto(p); return vuelta ? [T.w - x, T.h - y] : [x, y]; };
  const capa = h('div', { class: 'tb-capa' }), tab = h('div', { class: `tb-tab tb-${g.id}`, style: { aspectRatio: `${T.w}/${T.h}`, '--tb': T.tam / T.w * 100 + '%' }, html: `<svg class="tb-svg${vuelta && !T.derecho ? ' vuelta' : ''}" viewBox="0 0 ${T.w} ${T.h}" aria-hidden="true">${T.svg(est, vuelta)}</svg>` }, capa);
  const [arriba, abajo] = vuelta ? [0, 1] : [1, 0];
  escena.classList.add('me-duo'); escena.style.setProperty('--ar', T.w / T.h);
  const vz = g.voz();
  escena.append(g.tarjeta(arriba), h('div', { class: 'me-tabl' }, fit(zoomable(tab), T.w / T.h, 200)), g.tarjeta(abajo), vz);
  g.tarjeta(arriba).classList.add('de-arriba'); g.tarjeta(abajo).classList.add('de-abajo');
  if (g.mesa) escena.append(g.voz('arriba'));
  return { tab, capa, punto, arriba, abajo, vuelta };
}

// El de los juegos de dos a cuatro: el tablero cuadrado y una tarjeta en cada esquina, como en el parchís
function marcoCuatro(escena, est, g, T) {
  const capa = h('div', { class: 'tb-capa' }), tab = h('div', { class: `tb-tab tb-${g.id}`, style: { aspectRatio: '1', '--tb': T.tam / T.w * 100 + '%' }, html: `<svg class="tb-svg" viewBox="0 0 ${T.w} ${T.h}" aria-hidden="true">${T.svg(est, false)}</svg>` }, capa);
  escena.classList.add('me-cuadro');
  escena.append(...g.juegan.map((i) => g.tarjeta(i)), h('div', { class: 'me-tabl' }, fit(zoomable(tab), 1, 200)), g.voz());
  if (g.mesa) escena.append(g.voz('arriba'));
  return { tab, capa, punto: T.punto, arriba: -1 };
}

export function tablero(escena, est, g, T) {
  const { tab, capa, punto, arriba } = (T.cuatro ? marcoCuatro : marco)(escena, est, g, T);
  let en = new Map(), opciones = null, sel = null, ahora = est;
  const pon = (el, p) => { const [x, y] = punto(p); el.style.left = x / T.w * 100 + '%'; el.style.top = y / T.h * 100 + '%'; };
  const viste = (el, c, k) => { el.className = `tb-f c${c} k-${k}${T.gira && g.mesa && c === arriba ? ' girada' : ''}`; el.innerHTML = T.pieza(c, k); el.dataset.c = c; el.dataset.k = k; };
  const nueva = (p, c, k) => { const el = h('span'); viste(el, c, k); pon(el, p); capa.append(el); en.set(p, el); return el; };
  // Pone las piezas como dice el estado; las que ya están bien no se tocan
  function coloca(e) {
    const l = new Map(T.fichas(e).map((f) => [f.p, f]));
    for (const [p, el] of en) if (!l.has(p)) { el.remove(); en.delete(p); }
    for (const [p, { c, k }] of l) { const el = en.get(p); if (!el) nueva(p, c, k); else { if (el.dataset.c !== String(c) || el.dataset.k !== String(k)) viste(el, c, k); pon(el, p); } }
  }
  const marcas = h('div', { class: 'tb-marcas' }); capa.append(marcas);
  const marca = (p, cls, dentro = '') => { const m = h('span', { class: 'tb-m ' + cls, html: dentro }); pon(m, p); marcas.append(m); return m; };
  const limpia = (cls) => marcas.querySelectorAll(cls).forEach((x) => x.remove());
  const notas = (e) => { for (const i of g.juegan) g.nota(i, T.nota(e, i)); };
  function ultima(e) {
    limpia('.ult,.ojo,.raya');
    for (const [q, p, x] of e.pasos) { if (q === 'va') { marca(p, 'ult'); marca(x[x.length - 1], 'ult'); } else if (q === 'pon') marca(p, 'ult'); }
    for (const p of (T.marca ? T.marca(e) : [])) marca(p, 'ojo');
  }
  coloca(est); notas(est); ultima(est);

  // ---- Tocar ----
  const libres = () => { limpia('.dest,.sel,.mueve'); for (const el of en.values()) el.classList.remove('alza'); };
  function ofrece() { // sin nada elegido: las piezas que se pueden mover, o los sitios donde poner
    libres(); sel = null;
    const de = new Set(opciones.map(T.de).filter((p) => p != null));
    if (de.size) for (const p of de) marca(p, 'mueve'); else for (const p of new Set(opciones.map(T.a))) marca(p, 'dest' + (en.has(p) ? ' come' : ' pon'), '<i></i>');
  }
  function escoge(p) {
    libres(); sel = p; marca(p, 'sel'); en.get(p)?.classList.add('alza');
    for (const q of new Set(opciones.filter((j) => T.de(j) === p).map(T.a))) marca(q, 'dest' + (en.has(q) && q !== p ? ' come' : ''), '<i></i>');
  }
  async function juega(l) {
    libres(); const o = opciones; opciones = null; sel = null;
    const j = l.length > 1 && T.pregunta ? await T.pregunta(l) : l[0];
    if (!j) { opciones = o; ofrece(); return; }
    g.juega(j);
  }
  tap(tab, (ev) => {
    if (!opciones) return;
    const r = tab.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * T.w, y = (ev.clientY - r.top) / r.height * T.h;
    const cerca = (l) => { let m = null, min = Math.max(T.radio || T.tam * .62, 21 / r.width * T.w); for (const p of l) { const [a, b] = punto(p), d = T.zona ? T.zona(x, y, p) : Math.hypot(a - x, b - y); if (d < min) { min = d; m = p; } } return m; };
    const origenes = [...new Set(opciones.map(T.de))].filter((p) => p != null);
    if (!origenes.length) { const p = cerca(new Set(opciones.map(T.a))); if (p != null) juega(opciones.filter((j) => T.a(j) === p)); return; }
    const des = sel == null ? [] : [...new Set(opciones.filter((j) => T.de(j) === sel).map(T.a))], p = cerca([...des, ...origenes]);
    if (p == null) { if (sel != null) ofrece(); return; }
    if (des.includes(p)) { juega(opciones.filter((j) => T.de(j) === sel && T.a(j) === p)); return; }
    if (p === sel) ofrece(); else { escoge(p); suenaFicha(); }
  }, 60);

  // ---- Lo que pasa ----
  const px = () => tab.clientWidth / T.w;
  // La comida se va hacia la tarjeta de quien se la lleva
  function seVa(p, quien, ms = 340) {
    const el = en.get(p); if (!el) return null; en.delete(p); el.classList.add('va');
    const a = el.getBoundingClientRect(), b = g.tarjeta(quien).getBoundingClientRect();
    return anim(el, [{ translate: '0 0', scale: '1', opacity: 1 }, { translate: `${(b.left + b.width / 2 - a.left - a.width / 2) * .55}px ${(b.top + b.height / 2 - a.top - a.height / 2) * .55}px`, scale: '.45', opacity: 0 }], { duration: ms * Math.max(.4, g.ritmo()), easing: 'ease-in' }).then(() => el.remove(), () => el.remove());
  }
  return {
    en, tab, marca, limpia, punto,
    activa(i, e) {
      ahora = e; opciones = null; libres(); tab.classList.remove('eligiendo');
      if (i == null) return;
      opciones = g.R.jugadas(e).filter((j) => T.a(j) != null); g.di(T.pide(e, i)); tab.classList.add('eligiendo'); tab.classList.toggle('sin-halo', !!T.halo && !T.halo(e)); ofrece();
    },
    async pinta(antes, j, e) {
      libres(); limpia('.ult,.ojo,.raya'); const quien = g.R.turno(antes), espera = [];
      for (const [q, p, ...x] of e.pasos) {
        if (!g.viva() && g.R.turno(e) >= 0) return;
        if (q === 'va') {
          const el = en.get(p); if (!el) continue;
          const de = punto(p), pts = x[0].map((s) => punto(s)), fin = x[0][x[0].length - 1];
          marca(p, 'ult'); en.delete(p);
          // Si había otra pieza en el destino, se quita al llegar
          if (en.has(fin)) espera.push(seVa(fin, quien));
          en.set(fin, el); el.classList.add('va'); pon(el, fin);
          await recorre(el, [[...de, 1], ...pts.map((s) => [...s, 1])], { px: px(), ms: x[0].length > 1 ? 300 : 260, ritmo: () => Math.max(.45, g.ritmo()), alto: Math.max(8, T.tam * px() * (x[0].length > 1 || T.salta ? .42 : .16)) });
        } else if (q === 'come') { espera.push(seVa(p, quien)); efecto('ficha'); await g.pausa(70); }
        else if (q === 'pon') { const el = nueva(p, x[0], x[1]); if (T.cae) await T.cae(el, p, g); else if (!still()) await anim(el, [{ scale: '1.7', opacity: 0, translate: '0 -40%' }, { scale: '1', opacity: 1, translate: '0 0' }], { duration: 240 * Math.max(.45, g.ritmo()), easing: 'cubic-bezier(.4,0,.7,1)' }); suenaFicha(); }
        else if (q === 'cambia') {
          const el = en.get(p); if (!el) continue; const [k, c] = x;
          if (el.dataset.c !== String(c)) { // cambia de bando: se da la vuelta
            await anim(el, [{ rotate: 'y 0deg' }, { rotate: 'y 90deg' }], { duration: 90 * Math.max(.4, g.ritmo()) }); viste(el, c, k); espera.push(anim(el, [{ rotate: 'y 90deg' }, { rotate: 'y 0deg' }], { duration: 120 })); suenaFicha();
          } else { viste(el, c, k); pop(el, { to: 1.35, ms: 380 }); burst(el, { n: 12, spread: 40 }); efecto('acierto'); await g.pausa(160); }
        } else if (q === 'raya') { // puntos que se señalan: tres en línea
          for (const z of p) { marca(z, 'raya'); if (en.has(z)) pop(en.get(z), { to: 1.18, ms: 420 }); } efecto('acierto'); await g.pausa(520);
        } else if (q === 'vacia') { espera.push(...[...en.keys()].map((z) => seVa(z, +en.get(z).dataset.c, 420))); limpia('.ult,.raya'); await Promise.all(espera); }
        else if (q === 'di') { g.di(p, 'aviso'); await g.pausa(x[0] || 900); }
        else if (q === 'espera') await g.pausa(p);
        else if (T.paso) await T.paso(q, p, x, e);
      }
      await Promise.all(espera.filter(Boolean));
      coloca(e); notas(e); ultima(e);
      const t = T.cuenta && T.cuenta(e, quien); if (t) { g.di(t, 'aviso'); await g.pausa(700); }
      const va = g.R.turno(e); if (va >= 0 && g.bot(va)) g.di(`Le toca a <b>${esc(g.nombre(va))}</b>.`);
    },
    quita() {},
  };
}
// Lo que tienen en común los juegos de dos bandos: con dos sitios, empieza siempre el mismo y en la revancha se cambian los colores
export const dosBandos = (nombres, colores) => ({ nombres, colores, min: 2, inicio: [0, 1], lado: ['abajo', 'arriba'], orden: [0, 1] });
