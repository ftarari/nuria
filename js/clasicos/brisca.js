// La brisca: el mazo con el triunfo, la baza y las manos. Las reglas y los consejos están en brisca-reglas.js; los dibujos, en baraja.js.
import { h, tap } from '../ui.js';
import { listaY } from '../util.js';
import { pop, burst, flyIn, ghostFly } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas, puntos, total, ganando, cambio, cuenta, consejo } from './brisca-reglas.js';
import { carta, mini, simbolo, DORSO, conEl, palo, orden, PALOS } from './baraja.js';
import { manos } from './mano.js';
import { SITIOS, GUIA, quien, V, hojaMano, reparto } from './cartas.js';

// En la partida guiada, las que valen puntos lo llevan escrito
const dibuja = (c) => h('span', { class: 'ca-c' + (puntos(c) ? ' vale8' : ''), html: carta(c), 'data-v': 'vale ' + puntos(c) });
const parejasDe = ({ opts, juegan }) => juegan.length === 4 && opts.modo === 'parejas';

export const brisca = {
  reglas,
  sitios: SITIOS,
  parejas: parejasDe,
  aparte: true,
  rival: [
    'Echa una carta cualquiera.',
    'Gana la baza si hay puntos, y si no echa la más baja.',
    'Guarda los triunfos buenos para cuando hacen falta.',
    'Cuenta las cartas que han salido.',
    'Además, piensa cómo pueden estar repartidas las que faltan.',
  ],
  opciones: [
    { key: 'meta', titulo: 'Partida', def: 1, valores: [[1, 'Un juego', 'Unos cuatro minutos'], [2, 'A dos juegos', 'Gana quien antes gane dos'], [3, 'A tres juegos', 'Con más calma']] },
    { key: 'modo', titulo: 'Con cuatro jugadores', def: 'parejas', valores: [['parejas', 'Por parejas', 'Con quien está enfrente'], ['solos', 'Cada uno por su cuenta', '']], si: ({ juegan }) => juegan.length === 4 },
    GUIA,
  ],
  tiempo: [20, 45, 90],
  segundos: (x) => { const { opts, juegan, personas } = x, n = juegan.length, q = n === 2 || parejasDe(x) ? 2 : n; return Math.round((opts.meta > 1 ? 1 + (opts.meta - 1) * (q === 2 ? 1.5 : q === 3 ? 2 : 2.4) : 1) * (20 + 40 * (personas * 6.500 + (n - personas) * 2.100) / n)); },
  como: (x) => { const { opts, juegan } = x, n = juegan.length, dos = n === 2 || parejasDe(x); return [
    'Cada uno tiene <b>tres cartas</b>. La que está boca arriba debajo del mazo dice qué palo es el <b>triunfo</b>.',
    'Quien sale echa una carta y los demás echan la que quieran: <b>no hay que seguir el palo</b>. Gana la baza el triunfo más alto; si no hay ninguno, la más alta <b>del palo que salió</b>.',
    'El orden no es el de los números. De más a menos: <b>as, tres, rey, caballo, sota</b>, 7, 6, 5, 4 y 2.',
    'Valen puntos el <b>as</b> (11), el <b>tres</b> (10), el <b>rey</b> (4), el <b>caballo</b> (3) y la <b>sota</b> (2). Las demás, nada.',
    'Quien gana la baza se lleva las cartas, roba primero y vuelve a salir. Cuando se acaba el mazo se juegan las que quedan.',
    `Hay 120 puntos: gana ${dos ? 'quien pasa de <b>60</b>' : '<b>quien junte más</b>'}.${opts.guia ? ' Con la partida guiada ves los que llevas; sin ella, hay que contarlos de cabeza.' : ' Los que lleva cada uno no se ven hasta el final: hay que contarlos de cabeza.'}`,
    'Al salir, si ya has ganado alguna baza, puedes <b>cambiar</b> la carta del triunfo por el <b>7</b> de su palo, si es una con puntos, o por el <b>2</b>, si no los tiene.',
    ...(n === 3 ? ['Con tres jugadores se quitan los doses, para que las cartas salgan justas.'] : []),
    ...(parejasDe(x) ? ['Vas <b>con quien tienes enfrente</b>: si la baza es suya, échale puntos.'] : []),
    ...(opts.meta > 1 ? [`Gana la partida quien antes gane <b>${opts.meta === 2 ? 'dos' : 'tres'} juegos</b>.`] : []),
  ]; },
  monta(escena, est, g) {
    const { juegan } = est, varias = g.solo == null, amplia = Math.min(innerWidth, innerHeight) >= 600;
    let ahora = est, mio = null, puestas = {}, cual = ''; // puestas: carta → su caja en la baza · cual: el mazo que está dibujado
    const mazo = h('div', { class: 'br-mazo' }), capa = h('div', { class: 'es-capa br-baza' }), mesa = h('div', { class: 'ca-mesa br-mesa' }, mazo, capa);
    const voz = g.voz(), M = manos(g, { voz, cls: 'ca-mano ca-tres', cada: 4, pieza: dibuja, dorso: () => h('span', { class: 'ca-c', html: DORSO }), alTocar: (c) => juega({ t: 'juega', c }) });
    const fila = (lado) => { const l = g.mesa ? juegan.filter((i) => g.lado(i) === lado) : juegan; return h('div', { class: `do-fila n${l.length} ${lado}` }, ...l.map((i) => g.tarjeta(i))); };
    escena.classList.add('me-manos', 'me-cartas');
    if (g.mesa) escena.append(M.arriba, g.voz('arriba'), fila('arriba'), mesa, fila('abajo'), voz, M.abajo);
    else escena.append(fila(''), mesa, voz, M.abajo);
    function juega(j) { if (mio == null) return; mio = null; g.juega(j); }

    // ---- El mazo y el triunfo ----
    function pintaMazo(e, siete = -1, rec = false) {
      const n = e.mazo.length, k = [n, e.muestra, e.triunfo, siete, rec].join(); if (k === cual) return; cual = k;
      const b = siete >= 0 ? h('button', { class: 'es-deja' + (rec ? ' rec' : ''), type: 'button' }, `Cambiar por\u00a0el\u00a0${orden(siete) + 1}`) : null; if (b) tap(b, () => juega({ t: 'cambia', c: siete }));
      mazo.replaceChildren(h('div', { class: 'br-pila' }, e.muestra >= 0 ? h('span', { class: 'br-muestra' }, dibuja(e.muestra)) : null, n > 1 ? h('span', { class: 'br-dorso', html: DORSO }) : null),
        h('div', { class: 'br-triunfo', html: `<small>Triunfo</small><span>${simbolo(e.triunfo)}<b>${PALOS[e.triunfo]}</b></span><small>${n ? `Quedan ${n}` : 'Sin mazo'}</small>` }), ...(b ? [b] : []));
    }
    // ---- La baza: en el orden en que se han echado, con el nombre de quien la ha puesto ----
    function coloca(l, ya = false) {
      const W = capa.clientWidth, H = capa.clientHeight, alto = 1.55 + 22 / 80, P = reparto(juegan.length, W, H, amplia ? 124 : 92, 8, alto), va = ganando(l, ahora.triunfo);
      capa.classList.toggle('ya', ya);
      for (const [c, b] of Object.entries(puestas)) if (!l.some((x) => x[1] === +c)) { b.remove(); delete puestas[c]; }
      l.forEach(([i, c], k) => {
        let b = puestas[c]; if (!b) { b = puestas[c] = h('span', { class: 'es-t br-c' }, dibuja(c), h('i', {}, g.nombre(i))); b.style.setProperty('--pc', g.color(i).c); b.style.setProperty('--pt', g.color(i).t); capa.append(b); }
        b.style.left = P.l[k][0] + 'px'; b.style.top = P.l[k][1] + 'px'; b.style.width = P.w + 'px'; b.classList.toggle('va', l.length > 1 && va[1] === c);
      });
    }
    const obs = new ResizeObserver(() => { if (capa.clientWidth) coloca(ahora.baza, true); });
    // Por parejas, lo que llevan entre los dos
    const notas = (e) => { const q = cuenta(e); for (const i of juegan) { const m = q.find((x) => x.sitios.includes(i)); g.nota(i, `${V(m.sitios.reduce((a, k) => a + e.bazas[k], 0), 'baza', 'bazas')}${M.guiada ? `<span>${V(m.n, 'punto', 'puntos')}</span>` : ''}${e.meta > 1 ? `<span>${V(e.juegos[i], 'juego', 'juegos')}</span>` : ''}`); } };
    const mano = (e, si = null) => { if (!varias) M.pon(g.solo, e.manos[g.solo], si); };
    notas(est); mano(est); if (varias) M.tapa(); pintaMazo(est);
    requestAnimationFrame(() => { coloca(ahora.baza, true); obs.observe(capa); });

    // ---- Lo que se dice ----
    const enMesa = (e) => total(e.baza.map((x) => x[1]));
    const pide = (e) => (!e.baza.length ? `${quien(g, e.va)}: sales tú, con la carta que quieras.` : `${quien(g, e.va)}: echa una carta. ${enMesa(e) ? `Hay ${V(enMesa(e), 'punto', 'puntos')} en la mesa.` : 'De momento no hay puntos en la mesa.'}`);
    function aconseja(e, i) {
      const x = consejo(e, i); if (!x) return null;
      const { c } = x, el = `<b>${conEl(c)}</b>`, T = palo(c) === e.triunfo, p = puntos(c), l = e.manos[i], va = ganando(e.baza, e.triunfo), con = p ? `, que vale ${p}` : '', hay = V(x.hay, 'punto', 'puntos'), a = va ? `a ${conEl(va[1])}`.replace('a el ', 'al ') : '';
      const t = x.por === 'cambia' ? `Pulsa <b>Cambiar por el ${orden(c) + 1}</b>: te quedas con ${conEl(e.muestra)}, que es mejor triunfo${puntos(e.muestra) ? ` y vale ${puntos(e.muestra)}` : ''}, y después juegas igual.`
        : x.sola ? `Te queda solo ${el}: échal${orden(c) === 7 ? 'a' : 'o'}.`
          : x.por === 'sale' ? `Sales tú. Echa ${el}: no vale puntos ni es triunfo, así que no arriesgas nada.`
            : x.por === 'saleVale' ? `Sales tú. Echa ${el}${con}: ${l.every((y) => puntos(y) >= p) ? 'es la que menos puntos arriesga' : l.some((y) => palo(y) === e.triunfo) ? 'así guardas los triunfos' : 'es la que menos te hace falta'}.`
              : x.por === 'saleTriunfo' ? orden(c) === 0 ? `Sales tú. Echa ${el}: es el triunfo más alto, así que nadie te puede quitar la baza.` : `Sales tú. Echa ${el}: es triunfo, así que cuesta quitártel${orden(c) === 7 ? 'a' : 'o'}${p ? '' : ', y no vale puntos'}.`
                : x.por === 'falla' ? `Echa ${el}: es triunfo y le gana ${x.hay ? 'a todo lo que hay' : a}.${x.hay + p ? ` ${x.ultimo ? 'Te llevas' : 'Vas a por'} ${V(x.hay + p, 'punto', 'puntos')}.` : ''}`
                  : x.por === 'mata' ? `Echa ${el}: es más alt${orden(c) === 7 ? 'a' : 'o'} que ${conEl(va[1])}, del mismo palo.${x.hay + p ? ` ${x.ultimo ? 'Te llevas' : 'Vas a por'} ${V(x.hay + p, 'punto', 'puntos')}.` : ''}`
                    : x.por === 'carga' ? `Va ganando ${g.nombre(va[0])}, que va contigo. ${p ? `Échale ${el}${con}: es para los dos.` : `Echa ${el} y guarda lo demás.`}`
                      : x.por === 'nadie' ? `No puedes ganar esta baza. Echa ${el}${p ? con + (l.every((y) => puntos(y) >= p) ? ', lo menos que puedes perder' : ', y guarda lo demás') : T ? ', que no vale puntos' : ', que no vale nada'}.`
                        : `${x.hay ? `Por ${hay} no compensa gastar una carta buena.` : 'No hay puntos en la mesa: no compensa ganarla.'} Echa ${el}${p ? `${con}: ${l.length > 1 && l.every((y) => puntos(y) || palo(y) === e.triunfo) ? 'es lo que menos pierdes' : 'así guardas lo demás'}` : T ? '' : ', que no vale nada'}.`;
      return { t, c, x };
    }
    function resumen(r, e) {
      const suyo = r.ganan.includes(g.solo); efecto(r.ganan.some((i) => g.personas.includes(i)) ? 'acierto' : 'ficha');
      return hojaMano(g, {
        titulo: !r.ganan.length ? 'Empate: este juego no cuenta' : suyo ? (r.ganan.length > 1 ? '¡Ganáis el juego!' : '¡Ganas el juego!') : `${r.ganan.length > 1 ? 'Ganan' : 'Gana'} ${listaY(r.ganan.map(g.nombre))}`,
        html: 'Estas son las cartas con puntos que ha juntado cada uno: el as vale 11; el tres, 10; el rey, 4; el caballo, 3; y la sota, 2.'.replace('cada uno', e.parejas ? 'cada pareja' : 'cada uno'),
        filas: r.equipos.map((q) => ({ i: q.sitios[0], nombre: listaY(q.sitios.map(g.nombre)), uno: r.ganan.includes(q.sitios[0]), html: q.cartas.filter(puntos).sort((a, b) => puntos(b) - puntos(a)).map(mini).join('') || '<small>Ninguna con puntos</small>', n: q.n, sub: e.meta > 1 ? `puntos, ${V(r.juegos[q.sitios[0]], 'juego', 'juegos')}` : 'puntos' })),
        boton: e.fase === 'fin' ? 'Ver el resultado' : 'Siguiente juego',
      });
    }

    return {
      async activa(i, e) {
        ahora = e; mio = null;
        if (i == null) { if (!varias) mano(e); pintaMazo(e); return; }
        g.di(pide(e));
        if (varias && !(M.actual && M.actual.i === i)) { await M.tapa(i, e.manos[i].length, 'Toca para ver tus cartas'); if (!g.viva() || ahora !== e) return; g.empieza(); }
        mio = i; M.pon(i, e.manos[i], new Set(e.manos[i]));
        const x = g.opts.guia ? aconseja(e, i) : null; if (x) M.guia(i, x.t, x.x.t === 'cambia' ? null : x.c);
        pintaMazo(e, cambio(e, i), !!x && M.guiada && x.x.t === 'cambia'); notas(e);
      },
      async pinta(antes, j, e) {
        mio = null; const v = JSON.parse(JSON.stringify(antes)), guiada = M.guiada; ahora = v;
        for (const [q, i, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'cambia') {
            const [c, m] = x; v.manos[i] = v.manos[i].map((k) => (k === c ? m : k)); v.muestra = c; v.mazo[v.mazo.length - 1] = c;
            g.di(`${quien(g, i)} cambia ${conEl(c)} por ${conEl(m)}.`); if (varias) M.tapa(); else if (i === g.solo) M.pon(i, v.manos[i]); pintaMazo(v); pop(mazo, { to: 1.08 }); suenaFicha(); await g.pausa(g.bot(i) ? 1300 : 500);
          } else if (q === 'juega') {
            const c = x[0], b = M.actual && M.actual.i === i && M.actual.piezas[c], de = (b || g.tarjeta(i)).getBoundingClientRect();
            v.manos[i] = v.manos[i].filter((k) => k !== c); v.baza.push([i, c]); if (varias) M.tapa(); else if (b) M.pon(i, v.manos[i]);
            coloca(v.baza); pintaMazo(v); const w = parseFloat(puestas[c].style.width), sale = v.baza.length === 1;
            g.di(`${quien(g, i)} ${sale ? 'sale con' : 'echa'} ${conEl(c)}.${guiada && !g.personas.includes(i) ? (palo(c) === v.triunfo ? ' Es triunfo.' : '') + (puntos(c) ? ` Vale ${puntos(c)}.` : '') : ''}`);
            suenaFicha(); await flyIn(puestas[c].firstElementChild, b ? de : { left: de.left + de.width / 2 - w / 2, top: de.top + de.height / 2 - w * .77, width: w, height: w * 1.55 }, { ms: 340 * g.ritmo() });
            await g.pausa(g.bot(i) ? (guiada ? 1000 : 600) : 200);
          } else if (q === 'baza') {
            const b = x[0], n = total(b.map((y) => y[1])), m = b.find((y) => y[0] === i)[1], T = palo(m) === v.triunfo, varios = b.filter((y) => palo(y[1]) === v.triunfo).length > 1;
            v.ganadas[i].push(...b.map((y) => y[1])); v.bazas[i]++;
            g.di(`Baza para ${quien(g, i)}${guiada ? `: ${conEl(m)} ${T ? (varios ? 'es el triunfo más alto' : 'es triunfo') : palo(m) === palo(b[0][1]) && b.some((y) => y[1] !== m && palo(y[1]) === palo(m)) ? 'es la más alta del palo que salió' : 'manda, porque nadie echó triunfo ni otra de su palo'}` : ''}. ${n ? `Se lleva ${V(n, 'punto', 'puntos')}.` : 'No había puntos.'}`);
            puestas[m].classList.add('cae'); await g.pausa(guiada ? 1900 : 1150); if (n >= 14) burst(puestas[m], { n: 14, spread: 50 });
            await Promise.all(b.map(([, c], k) => { const el = puestas[c], p = ghostFly(el.firstElementChild, g.tarjeta(i), { ms: 380 * g.ritmo(), delay: k * 45, scale: .3, fade: true }); el.style.visibility = 'hidden'; return p; }));
            v.baza = []; coloca([]); notas(v); pop(g.tarjeta(i), { to: 1.05 });
          } else if (q === 'roba') {
            for (const [k, c] of i) { v.mazo.shift(); if (c === v.muestra) v.muestra = -1; v.manos[k].push(c); v.manos[k].sort((a, b) => a - b); if (k === g.solo) M.pon(k, v.manos[k]); }
            pintaMazo(v); suenaFicha(); if (!v.mazo.length) { g.di('Se acaba el mazo: ahora se juegan las cartas que quedan.'); await g.pausa(1300); } else await g.pausa(250);
          } else if (q === 'mano') { v.juegos = i.juegos; notas(v); await g.pausa(300); if (!g.viva() && e.fase !== 'fin') return; await resumen(i, e); }
          else if (q === 'reparte') { ahora = e; coloca([]); notas(e); mano(e); pintaMazo(e); g.di(`Juego nuevo. El triunfo es ${PALOS[e.triunfo]}.`); await g.pausa(1100); }
        }
        ahora = e; coloca(e.baza); notas(e); pintaMazo(e);
      },
      quita() { obs.disconnect(); },
    };
  },
};
