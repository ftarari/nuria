// Ajustes → Sonido: cada cosa con su interruptor, y uno que lo quita todo
import { h, tap } from './ui.js';
import { settings } from './store.js';
import * as musica from './musica-fondo.js';
import { efecto, suenaFicha } from './efectos.js';
import { VOLUMENES as DEL_PUEBLO, volumen, ponVolumen } from './ambiente-volumen.js';

// Lo que se lee en la fila de Ajustes
export function enBreve(s) {
  if (s.sound === false) return 'Nada: todo en silencio';
  const si = [s.musica && 'música', s.efectos && 'efectos', 'juegos de música'].filter(Boolean), t = si.join(', ').replace(/, ([^,]*)$/, ' y $1');
  return t[0].toUpperCase() + t.slice(1);
}

// w: dónde se monta. Lo demás son piezas de Ajustes (js/main.js): filas, grupos, botones en línea, hoja para elegir y cómo se guarda
export function pantallaSonido(w, { lrow, group, seg, choiceSheet, upd }) {
  const cambia = (k) => (v) => { upd((x) => { x[k] = v; }); musica.ajusta(); pinta(); };
  let deja = null;
  function pinta() {
    const s = settings(); if (deja) { deja(); deja = null; }
    const filas = [h('div', { class: 'list' }, lrow({ icon: 'sonido', tone: 'plum', title: 'Sonido', sub: s.sound !== false ? 'Quítalo y no sonará nada' : 'Todo en silencio y sin juegos de música', toggle: { on: s.sound !== false, change: cambia('sound') } }))];
    if (s.sound !== false) {
      filas.push(...group('Música de fondo',
        lrow({ title: 'Música de fondo', sub: 'Tranquila: piano, cuerda y guitarra', toggle: { on: s.musica, change: cambia('musica') } }),
        s.musica ? h('div', { class: 'lrow son-vol' }, h('span', { class: 'lt' }, h('b', {}, 'Volumen')), seg(musica.VOLUMENES.map(([id, n]) => [id, n]), s.musicaVol, cambia('musicaVol'))) : null,
        s.musica ? ahora() : null));
      filas.push(...group('Al jugar',
        lrow({ title: 'Efectos', sub: 'Al acertar, al ganar monedas y al terminar', toggle: { on: s.efectos, change: (v) => { cambia('efectos')(v); if (v) efecto('bien'); } } }),
        lrow({ title: 'Fichas', sub: 'Un golpecito al colocar cada pieza', toggle: { on: s.fichas, change: (v) => { cambia('fichas')(v); if (v) suenaFicha(); } } })));
      filas.push(...group('En el pueblo', lrow({ title: 'Sonidos del pueblo', sub: 'El río, los pájaros y los vecinos', value: DEL_PUEBLO[volumen()][1], onTap: () => choiceSheet('Sonidos del pueblo', null, DEL_PUEBLO.map(([id, n]) => [id, n]), volumen(), (v) => { ponVolumen(v); pinta(); }) })));
      if (s.musica) filas.push(h('p', { class: 'note lnote' }, 'La música se calla en el pueblo, en los juegos de música y cuando suenan tus canciones. Cada pieza se descarga una sola vez y ocupa unos 2 MB.'));
    }
    w.replaceChildren(...filas);
  }
  // La pieza que suena, con un botón para pasar a otra
  function ahora() {
    const t = h('b', {}), quien = h('small', {}), otra = h('button', { class: 'btn sec small', type: 'button', 'aria-label': 'Pasar a otra pieza' }, 'Otra');
    const r = h('div', { class: 'lrow son-ahora' }, h('span', { class: 'lt' }, t, quien), otra);
    const dice = () => {
      const q = musica.queSuena();
      t.textContent = q.pieza ? q.pieza.titulo : q.sinRed ? 'Ahora no se puede descargar' : 'Buscando la primera pieza…';
      quien.textContent = q.pieza ? q.pieza.autor : q.sinRed ? 'Sonará cuando haya conexión' : '';
      otra.disabled = !q.pieza;
    };
    tap(otra, () => musica.otra(), 600);
    dice(); deja = musica.alCambiar(() => { if (r.isConnected) dice(); else if (deja) { deja(); deja = null; } });
    return r;
  }
  pinta();
}
