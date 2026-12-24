// Lo que cada jugador tiene en la mano (fichas de dominó, cartas) y los demás no pueden ver.
// Con una sola persona, su mano está siempre a la vista. Con varias en la misma pantalla queda tapada, y cada una la destapa al
// llegarle el turno; en el modo «en la mesa» hay un panel a cada lado, y el de enfrente sale girado hacia quien juega allí.
//   pieza(id)   → el dibujo de una ficha o de una carta · dorso() → el de su revés
//   alTocar(id) → se ha tocado una de las que valen · cada: cuántas caben en una fila antes de repartirlas en dos
// En las partidas guiadas (g.opts.guia), guia(i, html, id) da el consejo, con id la carta que se recomienda. Sale en la línea de lo que va
// pasando (voz) o, en la mesa, encima de la mano de quien juega, que es quien lo puede leer.
import { h, tap } from '../ui.js';
import { esc } from '../util.js';
import { deal, pop } from '../anim.js';

const LUZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6.500 6.500 0 0 0-4 11.600c.8.700 1.200 1.400 1.200 2.400h5.600c0-1 .4-1.700 1.200-2.400A6.500 6.500 0 0 0 12 3Z" fill="#F4C542" stroke="#9A6B0B" stroke-width="1.600" stroke-linejoin="round"/><path d="M9.600 19.200h4.800M10.500 21.500h3" fill="none" stroke="#9A6B0B" stroke-width="1.700" stroke-linecap="round"/></svg>';

export function manos(g, { pieza, dorso, alTocar, cls = '', cada = 9, voz = null }) {
  const panel = (lado) => h('div', { class: `me-mano ${cls} ${lado}` }), abajo = panel('abajo'), arriba = g.mesa ? panel('arriba') : null;
  const de = (i) => (arriba && g.lado(i) === 'arriba' ? arriba : abajo);
  let actual = null; // la mano destapada: { i, piezas: { id: botón } }
  const fila = (l) => h('div', { class: 'me-fila-mano', style: { '--k': l.length, '--c': l.length > cada ? Math.ceil(l.length / Math.ceil(l.length / cada)) : Math.max(Math.min(7, cada), l.length) } });
  const ordena = (l) => l.slice().sort((a, b) => a - b);

  // ---- El consejo de la partida guiada ----
  let guiada = !!g.opts.guia, dicho = null; // dicho: { i, html, id }
  const caja = guiada ? h('div', { class: 'me-guia' }) : null;
  if (caja) g.escena.classList.add('guiada', 'guiando');
  function guia(i, html, id) { dicho = { i, html, id }; cuenta(); }
  function cuenta() {
    if (!caja || !dicho || !actual || actual.i !== dicho.i) return;
    for (const [k, b] of Object.entries(actual.piezas)) b.classList.toggle('rec', guiada && dicho.id === +k);
    const b = h('button', { type: 'button' }, guiada ? 'Ocultar' : 'Ver consejos'), en = g.mesa ? de(dicho.i) : voz;
    tap(b, () => { guiada = !guiada; g.recuerda('guia', guiada ? 1 : 0); cuenta(); });
    caja.classList.toggle('no', !guiada); g.escena.classList.toggle('guiando', guiada);
    caja.replaceChildren(...(guiada ? [h('span', { class: 'gu-luz', html: LUZ })] : []), h('span', { class: 'gu-tx' }, h('span', { html: guiada ? dicho.html + ' ' : g.mesa ? '' : dicho.antes || '' }), b));
    if (g.mesa) { if (caja.parentNode !== en) en.prepend(caja); } else { if (caja.parentNode !== en) { dicho.antes = en.innerHTML + ' '; if (!guiada) caja.querySelector('span span').innerHTML = dicho.antes; en.replaceChildren(caja); } en.classList.toggle('guia', guiada); }
    if (guiada) pop(caja, { from: .97, ms: 200 });
  }

  // Enseña la mano del sitio i. vale: las que se pueden jugar, o null si no le toca
  function pon(i, lista, vale = null) {
    const p = de(i), l = ordena(lista), antes = actual && actual.i === i ? actual.piezas : {}, piezas = {}, nuevas = [];
    const f = fila(l);
    for (const id of l) {
      const b = antes[id] || h('button', { class: 'me-pieza', type: 'button' }, pieza(id));
      if (!antes[id]) { tap(b, () => { if (b.classList.contains('vale')) alTocar(id); }, 150); if (Object.keys(antes).length) nuevas.push(b); }
      b.classList.toggle('vale', !!vale && vale.has(id)); b.classList.toggle('no', !!vale && !vale.has(id)); b.classList.remove('sel');
      piezas[id] = b; f.append(b);
    }
    p.replaceChildren(f); p.classList.remove('tapada');
    if (!Object.keys(antes).length && l.length) deal([...f.children], { step: 35, ms: 260 }); else for (const b of nuevas) pop(b, { from: .5 });
    actual = { i, piezas }; dicho = null;
    return piezas;
  }
  // Las tapa. Con quien: sale un botón con su nombre, y al tocarlo se destapan (la promesa avisa)
  function tapa(i = null, cuantas = 0, quien = '') {
    actual = null; dicho = null;
    for (const p of [abajo, arriba]) if (p) { p.replaceChildren(); p.classList.add('tapada'); }
    if (i == null) return null;
    const p = de(i), f = fila(Array(cuantas).fill(0)); for (let k = 0; k < cuantas; k++) f.append(h('span', { class: 'me-pieza' }, dorso()));
    return new Promise((ok) => {
      const b = h('button', { class: 'me-destapa', type: 'button' }, h('span', { html: `<b>${esc(g.nombre(i))}</b>, te toca` }), h('small', {}, quien || 'Toca para ver tu mano'));
      tap(b, () => ok());
      p.append(f, b); pop(b, { from: .9 });
    });
  }
  return { abajo, arriba, pon, tapa, guia, get guiada() { return guiada; }, get actual() { return actual; }, marca(id) { if (actual) for (const [k, b] of Object.entries(actual.piezas)) b.classList.toggle('sel', +k === id); }, panel: de };
}
