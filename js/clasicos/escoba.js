// La escoba: las cartas de la mesa, la cuenta hasta 15 y las manos. Las reglas y los consejos están en escoba-reglas.js; los dibujos, en baraja.js.
import { h, tap } from '../ui.js';
import { esc, listaY } from '../util.js';
import { pop, burst, flyIn, ghostFly, wiggle } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas, vale, sumas, consejo, cuenta as cuentaDe } from './escoba-reglas.js';
import { carta, DORSO, conEl, orden } from './baraja.js';
import { manos } from './mano.js';
import { SITIOS, GUIA, quien, V, lista, hojaMano, reparto } from './cartas.js';

const formula = (l) => `${l.map(vale).join('\u00a0+\u00a0')}\u00a0=\u00a0${l.reduce((a, c) => a + vale(c), 0)}`;
// Las figuras llevan escrito lo que valen aquí, que no es el número que tienen en la esquina
const dibuja = (c) => h('span', { class: 'ca-c' + (orden(c) > 6 ? ' vale8' : ''), html: carta(c), 'data-v': 'vale ' + vale(c) });

export const escoba = {
  reglas,
  sitios: SITIOS,
  aparte: true,
  parejas: ({ opts, juegan }) => juegan.length === 4 && opts.modo === 'parejas',
  rival: [
    'Pone una carta cualquiera, y si suma, suma.',
    'Se lleva las más que puede.',
    'Va a por los oros, los sietes y las escobas, y cuida lo que deja.',
    'Además, se acuerda de las cartas que ya han salido.',
    'Piensa cómo puede acabar la mano con cada carta.',
  ],
  opciones: [
    { key: 'meta', titulo: 'Partida', def: 0, valores: [[0, 'Una mano', 'Unos cinco minutos'], [10, 'A 10 puntos', 'Dos o tres manos'], [21, 'A 21 puntos', 'La de siempre']] },
    { key: 'modo', titulo: 'Con cuatro jugadores', def: 'parejas', valores: [['parejas', 'Por parejas', 'Con quien está enfrente'], ['solos', 'Cada uno por su cuenta', '']], si: ({ juegan }) => juegan.length === 4 },
    GUIA,
  ],
  tiempo: [30, 60, 120],
  segundos: ({ opts, juegan, personas }) => { const n = juegan.length, par = n === 4 && opts.modo === 'parejas', manosN = opts.meta ? (opts.meta + 2) / (n === 2 || par ? 3.6 : n === 3 ? 2.9 : 2.3) : 1; return Math.round(manosN * (25 + 36 * (personas * 10 + (n - personas) * 2.600) / n)); },
  como: ({ opts, juegan }) => [
    'Hay cuatro cartas en la mesa y cada uno tiene <b>tres</b>. En tu turno juegas una, y si con ella y las que quieras de la mesa <b>sumas 15 justos</b>, te las llevas todas.',
    'Del 1 al 7, cada carta vale su número. La <b>sota vale 8</b>, el <b>caballo 9</b> y el <b>rey 10</b>: lo llevan escrito.',
    'Toca una carta tuya y después las de la mesa: al llegar a 15 te las llevas. Si no suma, pulsa <b>Dejarla en la mesa</b>. Si la carta que eliges sí puede sumar 15, hay que llevárselas.',
    'Si te llevas <b>todo</b> lo que hay en la mesa, es <b>escoba</b>. Cuando nadie tiene cartas se reparten otras tres, hasta acabar la baraja, y lo que quede en la mesa es para el último que se llevó algo.',
    'Al final se cuenta: un punto por cada <b>escoba</b>, otro por el <b>siete de oros</b>, y otro para quien tenga <b>más cartas</b>, <b>más oros</b> y <b>más sietes</b>. Si hay empate, ese punto no es para nadie.',
    ...(opts.meta ? [`Se juegan manos hasta que alguien llega a <b>${opts.meta} puntos</b>.`] : []),
    ...(juegan.length === 4 && opts.modo === 'parejas' ? ['Vas <b>con quien tienes enfrente</b>: lo que os llevéis se junta.'] : []),
  ],
  monta(escena, est, g) {
    const { juegan } = est, varias = g.solo == null, amplia = Math.min(innerWidth, innerHeight) >= 600;
    let ahora = est, mio = null, sel = { c: -1, l: [] }, enMesa = {}, repite = null, consejoYa = null; // mio: a quién le toca elegir · enMesa: carta → botón · repite: vuelve a sacar el consejo
    const capa = h('div', { class: 'es-capa' }), cuenta = h('div', { class: 'es-cuenta' }), mesa = h('div', { class: 'ca-mesa es-mesa' }, capa, cuenta);
    const voz = g.voz(), M = manos(g, { voz, cls: 'ca-mano ca-tres', cada: 4, pieza: dibuja, dorso: () => h('span', { class: 'ca-c', html: DORSO }), alTocar: tocaMano });
    const fila = (lado) => { const l = g.mesa ? juegan.filter((i) => g.lado(i) === lado) : juegan; return h('div', { class: `do-fila n${l.length} ${lado}` }, ...l.map((i) => g.tarjeta(i))); };
    escena.classList.add('me-manos', 'me-cartas');
    if (g.mesa) escena.append(M.arriba, g.voz('arriba'), fila('arriba'), mesa, fila('abajo'), voz, M.abajo);
    else escena.append(fila(''), mesa, voz, M.abajo);

    // ---- La mesa ----
    function coloca(l, ya = false) {
      const W = capa.clientWidth, H = capa.clientHeight, P = reparto(l.length, W, H, amplia ? 128 : 88);
      capa.classList.toggle('ya', ya);
      for (const [c, b] of Object.entries(enMesa)) if (!l.includes(+c)) { b.remove(); delete enMesa[c]; }
      l.forEach((c, k) => {
        let b = enMesa[c]; if (!b) { b = enMesa[c] = h('button', { class: 'es-t', type: 'button', 'aria-label': conEl(c) }, dibuja(c)); tap(b, () => tocaMesa(c), 120); capa.append(b); }
        b.style.left = P.l[k][0] + 'px'; b.style.top = P.l[k][1] + 'px'; b.style.width = P.w + 'px';
      });
    }
    const marcas = () => { for (const [c, b] of Object.entries(enMesa)) { b.classList.toggle('sel', sel.l.includes(+c)); b.disabled = mio == null; } };
    function pintaCuenta() {
      const t = [...(sel.c >= 0 ? [sel.c] : []), ...sel.l], s = t.reduce((a, c) => a + vale(c), 0);
      if (mio == null || !t.length) { cuenta.innerHTML = ahora.mazo.length ? `<span class="ca-pozo">${DORSO}<span>Quedan <b>${ahora.mazo.length}</b> por repartir</span></span>` : '<span class="ca-pozo"><span>Son las últimas cartas</span></span>'; return; }
      const falta = 15 - s, txt = h('span', { class: 'es-suma' + (falta < 0 ? ' mal' : ''), html: `<b>${t.length > 1 ? formula(t) : s}</b><small>${falta > 0 ? `Faltan ${falta}` : falta < 0 ? 'Te pasas de 15' : 'Ahora, tu carta'}</small>` });
      let b = null; if (sel.c >= 0 && !sel.l.length) { b = h('button', { class: 'es-deja', type: 'button' }, 'Dejarla en la mesa'); tap(b, deja); }
      cuenta.replaceChildren(txt, ...(b ? [b] : []));
    }
    function revisa() {
      if (repite) { repite(); repite = null; }
      M.marca(sel.c); marcas(); pintaCuenta();
      if (sel.c >= 0 && sel.l.length && [sel.c, ...sel.l].reduce((a, c) => a + vale(c), 0) === 15) juega({ t: 'pon', c: sel.c, l: sel.l.slice().sort((a, b) => a - b) });
    }
    function juega(j) { mio = null; sel = { c: -1, l: [] }; g.juega(j); }
    function tocaMano(c) { if (mio == null) return; sel.c = sel.c === c ? -1 : c; revisa(); }
    function tocaMesa(c) { if (mio == null) return; sel.l = sel.l.includes(c) ? sel.l.filter((x) => x !== c) : [...sel.l, c]; revisa(); }
    function deja() {
      if (sel.c < 0 || mio == null) return;
      if (sumas(ahora.mesa, sel.c).length) { g.di(`Con ${conEl(sel.c)} sí puedes sumar 15: busca con qué cartas de la mesa.`, 'aviso'); wiggle(cuenta); repite = consejoYa; return; }
      juega({ t: 'pon', c: sel.c, l: [] });
    }

    // ---- La partida guiada ----
    function aconseja(e, i) {
      const x = consejo(e, i); if (!x) return null;
      const { c, l } = x.j, el = `<b>${conEl(c)}</b>`, con = l.length ? `Juega ${el} y llévate ${lista(l)}: ${formula([c, ...l])}.` : '', no = x.puede ? `Mejor deja ${el}:` : !e.mesa.length ? `No hay nada en la mesa. Deja ${el}:` : `Ninguna suma 15. Deja ${el}:`;
      if (!l.length && e.manos[i].length === 1) return { c, l, t: `Solo te queda ${el}${e.mesa.length ? ' y no suma 15' : ''}, así que toca dejarl${orden(c) === 7 ? 'a' : 'o'} en la mesa.` };
      const t = x.por === 'escoba' ? `¡Hay escoba! ${con}`
        : x.por === 'velo' ? `${con} El siete de oros vale un punto él solo.`
          : x.por === 'siete' ? `${con} Quien junta más sietes se apunta un punto.`
            : x.por === 'oros' ? `${con} Quien junta más oros se apunta un punto.`
              : x.por === 'cartas' ? `${con} Quien junta más cartas se apunta un punto.`
                : x.por === 'segura' ? `${no} ${x.suma > 14 ? `la mesa sumará ${x.suma}, y de 15 en adelante nadie puede hacer escoba.` : `la mesa sumará ${x.suma}, y con una sola carta nadie llega a 15.`}`
                  : x.por === 'pobre' ? `${no} no es oro ni siete, así que regalas poco.` : `${no} es lo que menos regala.`;
      return { c, l, t };
    }

    // Por parejas, lo que llevan entre los dos
    const notas = (e) => { for (const { sitios, cartas, escobas } of cuentaDe(e)) for (const i of sitios) g.nota(i, `${V(cartas, 'carta', 'cartas')}${escobas || !e.meta ? `<span>${V(escobas, 'escoba', 'escobas')}</span>` : ''}${e.meta ? `<span>${V(e.puntos[i], 'punto', 'puntos')}</span>` : ''}`); };
    const mano = (e, si = null) => { if (!varias) M.pon(g.solo, e.manos[g.solo], si); };
    const obs = new ResizeObserver(() => { if (capa.clientWidth) coloca(ahora.mesa, true); });
    notas(est); mano(est); if (varias) M.tapa(); pintaCuenta();
    requestAnimationFrame(() => { coloca(ahora.mesa, true); obs.observe(capa); });
    const pide = (e) => (e.salida ? `Las cuatro primeras sumaban ${e.salida.n * 15}: ${quien(g, e.salida.i)}, que reparte, se las lleva y se apunta ${e.salida.n > 1 ? 'dos escobas' : 'una escoba'}. ` : '') + `${quien(g, e.va)}: ${e.mesa.length ? 'elige una carta tuya y suma 15 con las de la mesa.' : 'no hay nada en la mesa, así que deja una carta.'}`;

    // La cuenta de la mano: una columna por jugador o por pareja, y en dorado lo que da punto
    function resumen(r, e) {
      const q = r.equipos, m = Math.max(...q.map((x) => x.total)), ganan = q.filter((x) => x.total === m), suyo = ganan.length === 1 && ganan[0].sitios.includes(g.solo);
      const filaT = (t, f) => [h('span', { class: 'es-que' }, t), ...q.map((x) => { const [n, si] = f(x); return h('span', { class: si ? 'si' : '' }, String(n)); })];
      const cab = [h('span'), ...q.map((x) => h('span', { class: 'es-cab' }, h('span', { class: 'es-caras' }, ...x.sitios.map((i) => { const c = g.cara(i); c.style.setProperty('--pc', g.color(i).c); return c; })), h('b', {}, listaY(x.sitios.map(g.nombre)))))];
      const extra = h('div', { class: 'es-tabla', style: { '--n': q.length } }, ...cab,
        ...filaT('Escobas', (x) => [x.escobas, x.escobas > 0]), ...filaT('Cartas', (x) => [x.cartas, x.da.cartas]), ...filaT('Oros', (x) => [x.oros, x.da.oros]), ...filaT('Sietes', (x) => [x.sietes, x.da.sietes]), ...filaT('Siete de oros', (x) => [x.velo ? 'Sí' : 'No', x.velo]),
        ...[h('b', { class: 'es-que tot' }, 'En esta mano'), ...q.map((x) => h('b', { class: 'tot' }, String(x.total)))], ...(e.meta ? [h('b', { class: 'es-que' }, `De ${e.meta}, lleva${q[0].sitios.length > 1 ? 'n' : ''}`), ...q.map((x) => h('b', {}, String(r.puntos[x.sitios[0]])))] : []));
      efecto(ganan.length < q.length && ganan.some((x) => x.sitios.some((i) => g.personas.includes(i))) ? 'acierto' : 'ficha');
      return hojaMano(g, { titulo: ganan.length > 1 ? 'Mano empatada' : suyo ? (ganan[0].sitios.length > 1 ? '¡Ganáis la mano!' : '¡Ganas la mano!') : `${ganan[0].sitios.length > 1 ? 'Ganan' : 'Gana'} la mano ${listaY(ganan[0].sitios.map(g.nombre))}`, html: 'Lo dorado da punto: uno por escoba, y uno por tener más cartas, más oros, más sietes y el siete de oros.', extra, boton: e.fase === 'fin' ? 'Ver el resultado' : 'Siguiente mano' });
    }

    return {
      async activa(i, e) {
        ahora = e; mio = repite = consejoYa = null; sel = { c: -1, l: [] }; for (const b of Object.values(enMesa)) b.classList.remove('rec');
        if (i == null) { if (!varias) mano(e); marcas(); pintaCuenta(); return; }
        g.di(pide(e));
        if (varias && !(M.actual && M.actual.i === i)) { await M.tapa(i, e.manos[i].length, 'Toca para ver tus cartas'); if (!g.viva() || ahora !== e) return; g.empieza(); }
        mio = i; M.pon(i, e.manos[i], new Set(e.manos[i])); marcas(); pintaCuenta();
        const x = g.opts.guia ? aconseja(e, i) : null;
        consejoYa = x && (() => M.guia(i, (e.salida ? pide(e).split(`${quien(g, e.va)}: `)[0] : '') + x.t, x.c));
        if (x) { consejoYa(); if (M.guiada) for (const c of x.l) enMesa[c] && enMesa[c].classList.add('rec'); }
      },
      async pinta(antes, j, e) {
        mio = null; sel = { c: -1, l: [] }; for (const b of Object.values(enMesa)) b.classList.remove('rec');
        const v = JSON.parse(JSON.stringify(antes)), guiada = M.guiada; ahora = v; v.salida = null; marcas();
        for (const [q, i, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'pon') {
            const [c, l, limpia] = x, b = M.actual && M.actual.i === i && M.actual.piezas[c], de = (b || g.tarjeta(i)).getBoundingClientRect();
            v.manos[i] = v.manos[i].filter((k) => k !== c); v.mesa.push(c);
            if (varias) M.tapa(); else if (b) M.pon(i, v.manos[i]);
            coloca(v.mesa); marcas(); const w = parseFloat(enMesa[c].style.width);
            g.di(l.length ? `${quien(g, i)} pone ${conEl(c)} y se lleva ${lista(l)}: ${formula([c, ...l])}.${limpia ? ' <b>¡Escoba!</b>' : ''}` : `${quien(g, i)} deja ${conEl(c)}.`, limpia ? 'aviso' : '');
            suenaFicha(); await flyIn(enMesa[c].firstElementChild, b ? de : { left: de.left + de.width / 2 - w / 2, top: de.top + de.height / 2 - w * .77, width: w, height: w * 1.55 }, { ms: 360 * g.ritmo() });
            if (l.length) {
              const t = [c, ...l]; for (const k of t) enMesa[k].classList.add('cae');
              await g.pausa(g.bot(i) ? (guiada ? 1700 : 1000) : 550);
              if (limpia) { burst(mesa, { n: 22, spread: 80 }); efecto(g.personas.includes(i) ? 'acierto' : 'ficha'); }
              for (const k of t) enMesa[k].classList.remove('cae');
              await Promise.all(t.map((k, n) => { const b2 = enMesa[k], p = ghostFly(b2.firstElementChild, g.tarjeta(i), { ms: 380 * g.ritmo(), delay: n * 45, scale: .3, fade: true }); b2.style.visibility = 'hidden'; return p; }));
              v.mesa = v.mesa.filter((k) => !t.includes(k)); v.ganadas[i].push(...t); if (limpia) v.escobas[i]++;
              pop(g.tarjeta(i), { to: 1.05 }); coloca(v.mesa); notas(v); await g.pausa(limpia ? 700 : 200);
            } else await g.pausa(g.bot(i) ? (guiada ? 1100 : 550) : 200);
          } else if (q === 'tres') { v.manos = e.manos; v.mazo = e.mazo; ahora = v; if (!varias) M.pon(g.solo, []); pintaCuenta(); g.di('Se reparten otras tres cartas.'); mano(e); suenaFicha(); await g.pausa(700); }
          else if (q === 'resto') { v.mazo = []; g.di(`${quien(g, i)} fue el último en llevarse algo: ${x[0].length > 1 ? `las ${x[0].length} que quedan son suyas` : 'la que queda es suya'}.`); await g.pausa(1100); await Promise.all(x[0].map((k) => { const p = ghostFly(enMesa[k].firstElementChild, g.tarjeta(i), { ms: 380, scale: .3, fade: true }); enMesa[k].style.visibility = 'hidden'; return p; })); v.mesa = []; v.ganadas[i].push(...x[0]); coloca([]); notas(v); await g.pausa(300); }
          else if (q === 'mano') { v.puntos = i.puntos; notas(v); await g.pausa(400); if (!g.viva() && e.fase !== 'fin') return; await resumen(i, e); }
          else if (q === 'reparte') { ahora = e; coloca(e.mesa); notas(e); mano(e); pintaCuenta(); g.di(`Mano nueva. Reparte ${quien(g, i)}.`); await g.pausa(900); }
        }
        ahora = e; coloca(e.mesa); notas(e); pintaCuenta();
      },
      quita() { obs.disconnect(); },
    };
  },
};
