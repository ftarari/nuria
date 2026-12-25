// El cinquillo: la mesa, con una fila por palo, y las manos. Las reglas y los consejos están en cinquillo-reglas.js; los dibujos, en baraja.js.
import { h, tap } from '../ui.js';
import { pop, burst, flyIn } from '../anim.js';
import { suenaFicha, efecto } from '../efectos.js';
import { reglas, puede, consejo, CINCO, EXTRA } from './cinquillo-reglas.js';
import { carta, mini, DORSO, conEl, palo, orden, numero, PALOS } from './baraja.js';
import { manos } from './mano.js';
import { SITIOS, GUIA, quien, V, Y, lista, hojaMano } from './cartas.js';
import { enEste } from '../util.js';

export const cinquillo = {
  reglas,
  sitios: SITIOS,
  aparte: true,
  rival: [
    'Pone la primera carta que le vale.',
    'Pone antes las que abren camino a las suyas.',
    'Además, se guarda las que abren camino a los demás.',
    'Se acuerda de las cartas que no tiene cada uno.',
    'Piensa cómo pueden estar repartidas las que no ve.',
  ],
  opciones: [
    { key: 'meta', titulo: 'Partida', def: 3, valores: [[1, 'Una mano', 'Rápida'], [3, 'Tres manos', 'Gana quien sume más puntos'], [5, 'Cinco manos', 'Con más calma']] },
    GUIA,
  ],
  tiempo: [20, 40, 90],
  segundos: ({ opts, juegan, personas }) => { const n = juegan.length; return Math.round(opts.meta * (14 + 36 * (personas * 5.500 + (n - personas) * 1.500) / n)); },
  como: ({ opts, juegan }) => [
    'Se juega con la baraja española: del <b>1</b> al <b>7</b>, la <b>sota</b> (10), el <b>caballo</b> (11) y el <b>rey</b> (12) de cada palo.',
    'Abre quien tiene el <b>cinco de oros</b>. Después, en tu turno pones una carta: <b>otro cinco</b>, que abre su palo, o la que <b>sigue</b> a las que ya hay, hacia arriba o hacia abajo. Detrás del 7 va la sota.',
    'Toca una de las cartas que salen levantadas: son las que valen.',
    juegan.length === 2 ? enEste('Si no puedes poner ninguna, <b>robas una</b> del montón, y si vale la pones. Lo hace el móvil por ti.') : enEste('Si no puedes poner ninguna, <b>pasas</b>: lo hace el móvil por ti. Si puedes, hay que poner.'),
    `Gana la mano quien se queda antes <b>sin cartas</b>: se apunta ${EXTRA} puntos y uno más por cada carta que les quede a los demás.`,
    'La gracia está en elegir: pon antes las que abren camino a las tuyas y guarda las que se lo abrirían a otro.',
    ...(opts.meta > 1 ? [`Se juegan <b>${opts.meta} manos</b> y gana quien sume más puntos.`] : []),
  ],
  monta(escena, est, g) {
    const { juegan } = est, varias = g.solo == null, amplia = Math.min(innerWidth, innerHeight) >= 600;
    let ahora = est;
    const casa = [], tapete = h('div', { class: 'ci-tapete' }), pozo = h('div', { class: 'ca-pozo' }), mesa = h('div', { class: 'ca-mesa ci-mesa' }, tapete, est.juegan.length === 2 ? pozo : null);
    for (let c = 0; c < 40; c++) { const b = h('button', { class: 'ci-c', type: 'button', tabindex: '-1', 'aria-label': conEl(c) }); casa.push(b); tapete.append(b); tap(b, () => { if (b.classList.contains('vale')) g.juega({ t: 'pon', c }); }, 150); }
    const voz = g.voz(), M = manos(g, { voz, cls: 'ca-mano', cada: amplia ? 14 : 7, pieza: (c) => h('span', { class: 'ca-c', html: amplia ? carta(c) : mini(c) }), dorso: () => h('span', { class: 'ca-c' + (amplia ? '' : ' mini'), html: DORSO }), alTocar: (c) => g.juega({ t: 'pon', c }) });
    const fila = (lado) => { const l = g.mesa ? juegan.filter((i) => g.lado(i) === lado) : juegan; return h('div', { class: `do-fila n${l.length} ${lado}` }, ...l.map((i) => g.tarjeta(i))); };
    escena.classList.add('me-manos', 'me-cartas');
    if (g.mesa) escena.append(M.arriba, g.voz('arriba'), fila('arriba'), mesa, fila('abajo'), voz, M.abajo);
    else escena.append(fila(''), mesa, voz, M.abajo);

    // Una fila por palo, del 1 al rey. Lo que falta se ve en hueco: el número, y en la del cinco sin abrir, su palo
    function pintaMesa(e) {
      for (let c = 0; c < 40; c++) {
        const m = e.mesa[palo(c)], si = !!m && orden(c) >= m[0] && orden(c) <= m[1], b = casa[c];
        if (b.dataset.v !== String(si)) { b.dataset.v = si; b.innerHTML = si || (!m && orden(c) === CINCO) ? mini(c) : `<i>${numero(c)}</i>`; b.classList.toggle('esta', si); }
        if (!si && m && orden(c) === CINCO) b.innerHTML = '';
        b.classList.toggle('cinco', !si && orden(c) === CINCO);
      }
      if (e.juegan.length === 2) pozo.innerHTML = e.pozo.length ? `${DORSO}<span><b>${e.pozo.length}</b> en el montón</span>` : '<span>El montón se ha acabado</span>';
    }
    const luces = (l = [], rec = null) => casa.forEach((b, c) => { b.classList.toggle('vale', l.includes(c)); b.classList.toggle('rec', c === rec); });
    const notas = (e) => { for (const i of juegan) g.nota(i, `${V(e.manos[i].length, 'carta', 'cartas')}${e.meta > 1 ? `<span>${V(e.puntos[i], 'punto', 'puntos')}</span>` : ''}`); };
    const mano = (e, vale = null) => { if (!varias) M.pon(g.solo, e.manos[g.solo], vale); };

    // ---- La partida guiada ----
    function aconseja(e, i) {
      const x = consejo(e, i); if (!x) return null;
      const el = `<b>${conEl(x.c)}</b>`, tras = x.detras.length ? lista(x.detras) : '';
      let t = x.por === 'abre' ? (palo(x.c) ? `Nadie tiene el cinco de oros, así que abre ${el}.` : `Empiezas tú: ${el} abre siempre la mano.`)
        : x.por === 'ultima' ? `¡Es tu última carta! Pon ${el} y ganas la mano.`
          : x.por === 'solo' ? `Solo te vale ${el}, así que no hay que pensar.`
            : x.por === 'cinco' ? `Pon ${el}: así abres su palo, y detrás llevas ${tras}.`
              : x.por === 'camino' ? `Pon ${el}: detrás llevas ${tras}, y así te abres camino.`
                : x.por === 'segura' ? `Pon ${el}: es la punta de su fila y no le abre camino a nadie.`
                  : `Ninguna te abre camino. Pon ${el}, que es la que menos ayuda a los demás.`;
      if (x.guarda >= 0) t += ` Guárdate ${conEl(x.guarda)}, que le daría paso a otro.`;
      return { c: x.c, t };
    }
    const nuevas = (antes, c) => { const p = palo(c), o = orden(c), l = []; if (!antes.mesa[p]) l.push(c - 1, c + 1); else if (o < CINCO && o > 0) l.push(c - 1); else if (o > CINCO && o < 9) l.push(c + 1); return l; };

    notas(est); pintaMesa(est); mano(est); if (varias) M.tapa();
    const pide = (e) => (e.abre >= 0 ? `${quien(g, e.va)}: abres tú, con ${conEl(e.abre)}.` : `${quien(g, e.va)}: pon una de las que salen levantadas.`);
    const resumen = (r, e) => {
      efecto(g.personas.includes(r.gana) ? 'acierto' : 'ficha');
      return hojaMano(g, {
        titulo: r.gana === g.solo ? '¡Ganas la mano!' : `Gana ${g.nombre(r.gana)}`,
        html: `Se queda sin cartas y se apunta <b>${V(r.total, 'punto', 'puntos')}</b>: ${EXTRA} por ganar y ${r.total - EXTRA} por ${r.total - EXTRA === 1 ? 'la carta que les queda' : 'las cartas que les quedan'} a los demás.`,
        filas: juegan.map((i) => ({ i, uno: i === r.gana, html: r.manos[i].map(mini).join('') || '<small>Sin cartas</small>', n: e.meta > 1 ? r.puntos[i] : r.restos[i], sub: e.meta > 1 ? 'puntos' : r.restos[i] === 1 ? 'carta' : 'cartas' })),
        boton: e.fase === 'fin' ? 'Ver el resultado' : 'Siguiente mano',
      });
    };

    return {
      async activa(i, e) {
        ahora = e; luces();
        if (i == null) { if (!varias) mano(e); return; }
        const l = puede(e, i);
        g.di(pide(e));
        if (varias && !(M.actual && M.actual.i === i)) { await M.tapa(i, e.manos[i].length, 'Toca para ver tus cartas'); if (!g.viva() || ahora !== e) return; g.empieza(); }
        M.pon(i, e.manos[i], new Set(l));
        const x = g.opts.guia ? aconseja(e, i) : null; if (x) M.guia(i, x.t, x.c);
        luces(l, x && M.guiada ? x.c : null);
      },
      async pinta(antes, j, e) {
        luces();
        const v = JSON.parse(JSON.stringify(antes)), guiada = M.guiada; // v: lo que ya se ha enseñado
        for (const [q, i, ...x] of e.pasos) {
          if (!g.viva() && e.fase !== 'fin') return;
          if (q === 'pon') {
            const c = x[0], b = M.actual && M.actual.i === i && M.actual.piezas[c], de = (b || g.tarjeta(i)).getBoundingClientRect(), abre = nuevas(v, c);
            v.manos[i] = v.manos[i].filter((k) => k !== c); const p = palo(c), o = orden(c), m = v.mesa[p]; if (!m) v.mesa[p] = [o, o]; else if (o < m[0]) m[0] = o; else m[1] = o;
            if (varias) M.tapa(); else if (b) M.pon(i, v.manos[i]);
            g.di(`${quien(g, i)} ${antes.abre >= 0 ? 'abre con' : 'pone'} ${conEl(c)}.${guiada && !g.personas.includes(i) ? (abre.length ? ` Ahora vale${abre.length > 1 ? 'n' : ''} ${lista(abre)}.` : ' Esa fila acaba ahí.') : ''}`);
            pintaMesa(v); notas(v); suenaFicha();
            const w = casa[c].getBoundingClientRect().width; await flyIn(casa[c].firstElementChild, b ? de : { left: de.left + de.width / 2 - w / 2, top: de.top + de.height / 2 - w * .7, width: w, height: w * 1.42 }, { ms: 340 * g.ritmo() });
            await g.pausa(g.bot(i) ? (guiada ? 1100 : 420) : 160);
          } else if (q === 'roba') {
            const [c, si] = x; v.pozo.pop(); v.manos[i].push(c); v.manos[i].sort((a, b) => a - b);
            g.di(i === g.solo ? `No podías poner y robas ${conEl(c)}${si ? ', que sí vale' : '. Tampoco vale: pasas'}.` : `${quien(g, i)} no puede poner: roba una${si ? ' y la puede poner' : ' y pasa'}.`);
            pintaMesa(v); notas(v); pop(pozo, { to: 1.15 }); if (i === g.solo) { M.pon(i, v.manos[i]); M.marca(c); } suenaFicha(); await g.pausa(i === g.solo ? 1500 : guiada ? 1400 : 900);
          } else if (q === 'pasa') { g.di(i === g.solo ? 'No puedes poner ninguna: pasas.' : `${quien(g, i)} pasa: no tiene ninguna de las que valen.`); g.tarjeta(i).classList.add('pasa'); await g.pausa(guiada ? 1300 : 850); g.tarjeta(i).classList.remove('pasa'); }
          else if (q === 'mano') {
            const r = i; g.di(`${quien(g, r.gana)} se queda sin cartas y gana la mano.`, 'aviso'); pop(g.tarjeta(r.gana), { to: 1.06 }); burst(g.tarjeta(r.gana), { n: 16, spread: 50 });
            v.puntos = r.puntos; notas(v); await g.pausa(1000);
            if (!g.viva() && e.fase !== 'fin') return;
            await resumen(r, e);
          } else if (q === 'reparte') { ahora = e; pintaMesa(e); notas(e); if (!varias) M.pon(g.solo, e.manos[g.solo]); g.di(`Mano ${e.mano} de ${e.meta}. Abre ${quien(g, i)}.`); await g.pausa(1000); }
        }
        ahora = e; pintaMesa(e); notas(e);
      },
    };
  },
};
