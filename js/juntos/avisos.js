// Los avisos de las partidas a distancia: salen arriba, encima de cualquier pantalla de la app (un juego, el pueblo…), sin quitar lo que
// se estuviera haciendo. Una invitación o una revancha se contestan ahí mismo; si no se contestan, se quedan en Inicio y en la lista.
// En la partida de la que habla el aviso no salen, que ya lo cuenta ella; en Inicio, la invitación sale en su sitio de siempre.
//   inicia({ ruta(), puede(), jugando(), abre(ficha, sala), contesta(ficha, si) })
//     puede: false mientras no se deba interrumpir (la visita guiada) · jugando: el aviso tapa un juego, así que dura menos
import { h, tap, ICON } from '../ui.js';
import { anim } from '../anim.js';
import { efecto } from '../efectos.js';
import { oye } from './buzon.js';
import { ficha, olvida, mirando } from './fichas.js';
import { alDia, refresca, recupera, titulo, nadieMas } from './pantalla.js';

let casa = null, cola = [], sale = null, crono = 0; // sale: el que está a la vista, { x, el }

export function inicia(c) { casa = c; oye(llega); }

// que: 'inv', me invitan · 'si' y 'no', me contestan · 'ya', he contestado yo desde otro dispositivo. m: el recado, con el código (c) y quién contesta (de)
async function llega(que, f, m) {
  if (que === 'ya') { refresca(); if (sale && !sale.x.vale()) fuera(); return; }
  if (que === 'inv') {
    refresca(); if (mirando.has(f.inv.vieja)) return;
    if (casa.ruta() === 'inicio' && document.querySelector('.jn-aviso:not([hidden])') && !document.hidden) { efecto('bien'); return; }
    pon({ que, c: f.codigo, t: titulo(f), d: f.nombre, no: ['Ahora no', () => casa.contesta(ficha(f.codigo) || f, false)], si: ['Aceptar', () => casa.contesta(ficha(f.codigo) || f, true)], vale: () => { const g = ficha(f.codigo); return !!g && !!g.inv; } });
    return;
  }
  const visto = mirando.has(m.c);
  if (que === 'si') {
    if (visto) return;
    let sala = null; if (!f) { const x = await recupera(m.c).catch(() => null); if (!x) return; f = x.ficha; sala = x.sala; sala.cierra(); } else if (!(f.falta || []).some((i) => f.puestos[i].nombre === m.de)) return; // ya se sabía
    await alDia(); refresca();
    pon({ que, c: m.c, t: m.rev ? `${m.de} ha aceptado la revancha` : `${m.de} ha aceptado la invitación`, d: f.nombre, si: ['Jugar', () => casa.abre(ficha(m.c) || f)], vale: () => !!ficha(m.c) });
    return;
  }
  if (!f || visto) return;
  await alDia(); const g = ficha(m.c), solo = !!g && nadieMas(g); if (solo) olvida(m.c); // no queda nadie con quien jugarla
  refresca();
  pon({ que, c: m.c, t: `${m.de} ahora no puede`, d: solo ? `${f.nombre}. La partida se quita de tu lista.` : `${f.nombre}. La app jugará en su lugar.`, si: ['Entendido', () => {}], vale: () => true });
}

function pon(x) { cola = [...cola.filter((y) => y.c !== x.c), x]; if (sale && sale.x.c === x.c) fuera(); siguiente(); }
function siguiente() {
  clearTimeout(crono);
  while (cola.length && (!cola[0].vale() || mirando.has(cola[0].c))) cola.shift(); // mientras esperaba, ya se ha contestado o se ha entrado
  if (sale || !cola.length) return;
  if (document.hidden || !casa.puede()) { crono = setTimeout(siguiente, 1500); return; }
  muestra(cola.shift());
}
function fuera() {
  if (!sale) return;
  const { el } = sale; clearTimeout(sale.fin); sale = null;
  anim(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-24px)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }).then(() => el.remove());
  crono = setTimeout(siguiente, 500);
}
function muestra(x) {
  const boton = ([t, f], cls) => { const b = h('button', { class: 'btn ' + cls, type: 'button' }, t); tap(b, () => { fuera(); f(); }); return b; };
  const x2 = h('button', { class: 'jn-x', type: 'button', 'aria-label': x.que === 'inv' ? 'Decidirlo luego' : 'Cerrar', html: ICON.close }); tap(x2, fuera);
  const el = h('div', { class: 'jn-cartel ' + x.que, role: 'alert' }, h('span', { class: 'jn-cara', 'aria-hidden': 'true' }, (x.t.trim()[0] || '').toUpperCase()), h('span', { class: 'lt' }, h('b', {}, x.t), h('small', {}, x.d)), x2,
    h('span', { class: 'jn-dos' }, x.no ? boton(x.no, 'sec') : null, boton(x.si, '')));
  document.body.append(el); sale = { x, el };
  anim(el, [{ transform: 'translateY(-32px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' }); efecto('bien');
  const dura = () => { sale.fin = setTimeout(() => { if (document.hidden) { if (sale) dura(); return; } fuera(); }, casa.jugando() ? 15000 : 25000); }; dura();
}
// Al cambiar de pantalla: el aviso sigue, salvo que se haya entrado en su partida. Y de vez en cuando se mira cómo van todas: quien aún no
// ha estrenado el buzón (jugaba con una versión anterior a la 12.7) solo deja dicho en la partida que quiere la revancha
let mirado = 0;
export function cambiaPantalla() {
  if (sale && (mirando.has(sale.x.c) || !sale.x.vale())) fuera();
  if (Date.now() - mirado > 30000) { mirado = Date.now(); alDia().then((si) => si && refresca()); }
}
