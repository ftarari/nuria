// Ajustes de los gráficos: a qué nivel se dibuja cada parte y a cuál se queda fijo si se quiere. Lo usan Ajustes, el pueblo,
// el paseo y la casa, y en estos tres se ve el cambio al momento. Los niveles y las cuentas están en js/calidad.js
import { h, tap, ICON } from './ui.js';
import { PARTES, NOMBRES, fijadas, elegir, general, ultimo } from './calidad.js';

const SITIOS = [['pueblo', 'Pueblo'], ['pie', 'Paseo'], ['casa', 'Casa']];
const DONDE = { pueblo: 'desde arriba', pie: 'en el paseo', casa: 'en casa' };
const PORQUE = {
  mejor: 'Es la mejor que hay.',
  justo: 'Con la siguiente, este aparato no va suelto.',
  ritmo: 'Este aparato limita las imágenes por segundo, así que subir o bajar no cambia nada.',
  tope: 'Sola no pasa de aquí, para no calentar el móvil ni gastar batería. Si quieres más, elígela tú.',
  sube: 'Si ve que sobra, subirá sola cuando la imagen esté quieta un momento.',
  fijo: 'La has elegido tú.',
};
const deTantas = (n) => `${n + 1} de ${NOMBRES.length}`;
// Una raya por nivel, llenas hasta el que hay
const rayas = (n, fija) => h('span', { class: 'gr-rayas' + (fija ? ' fija' : ''), 'aria-hidden': 'true' }, ...NOMBRES.map((_, i) => h('i', { class: i <= n ? 'si' : '' })));

// Una línea para enseñar fuera del panel. reg: el regulador de lo que se está viendo
export function enBreve(reg) { const g = general(); return g === 'auto' ? `Automática: ahora, calidad ${NOMBRES[reg.n].toLowerCase()}, la ${deTantas(reg.n)}.` : g == null ? `Por partes: unas con la calidad que has elegido y otras en automático${reg.porque === 'fijo' ? '' : `, ahora en ${NOMBRES[reg.n].toLowerCase()}, la ${deTantas(reg.n)}`}.` : `Fija en calidad ${NOMBRES[g].toLowerCase()}, la ${deTantas(g)}.`; }

// reg(): el regulador de lo que se está viendo, o null si no hay nada dibujándose (en Ajustes) · alCambiar(): hay que aplicar lo elegido
export function panelGraficos({ reg = () => null, alCambiar = () => {} } = {}) {
  const ahora = h('div', { class: 'gr-ahora' }), lista = h('div', { class: 'gr-lista' }); let abierta = null, visto = '';
  function resumen() {
    const R = reg(); ahora.innerHTML = '';
    if (R) {
      ahora.append(h('div', { class: 'gr-l' }, h('b', {}, `Ahora, ${DONDE[R.lugar]}`), h('span', {}, `${NOMBRES[R.n]} · ${deTantas(R.n)}`)), rayas(R.n, R.porque === 'fijo'),
        h('small', {}, (R.porque === 'tope' && R.tope !== 4 ? 'En este aparato, sola no pasa de aquí. Si quieres más, elígela tú.' : PORQUE[R.porque]) + (R.va ? ` En movimiento va a ${Math.round(R.va)} imágenes por segundo.` : ''))); return;
    }
    const L = SITIOS.map(([k, n]) => [n, ultimo(k)]).filter(([, r]) => r);
    if (!L.length) { ahora.append(h('small', {}, 'Cuando entres en el pueblo o en la casa, NurIA medirá lo que da de sí este aparato y aquí verás con qué calidad se ven.')); return; }
    for (const [n, r] of L) ahora.append(h('div', { class: 'gr-l' }, h('b', {}, n), rayas(r.n, r.porque === 'fijo'), h('span', {}, `${NOMBRES[r.n]} · ${deTantas(r.n)}`)));
    ahora.append(h('small', {}, 'Es lo de la última vez. NurIA mide cada sitio por separado y elige la mejor con la que este aparato va suelto.'));
  }
  // Al nivel de una parte en automático se llega por lo que se ve ahora o, en Ajustes, por lo último que se vio
  function deUna(k, f) { if (k in f) return f[k]; const R = reg(); if (R && (k === 'gente' || (k === 'interior') === (R.lugar === 'casa'))) return R.n; const r = ultimo(k === 'interior' ? 'casa' : 'pueblo') || (k === 'gente' && ultimo('casa')); return r ? r.n : null; }
  function fila(k, nombre, sobre) {
    const f = fijadas(), todo = k === 'todo', v = todo ? general() : k in f ? f[k] : 'auto', n = todo ? null : deUna(k, f), abre = abierta === k;
    const dice = v == null ? 'Por partes' : v === 'auto' ? (n == null ? 'Automática' : `Automática · ${NOMBRES[n]}`) : NOMBRES[v];
    const b = h('button', { class: 'gr-fila', type: 'button', 'aria-expanded': String(abre) }, h('span', { class: 'gr-t' }, h('span', { class: 'gr-l' }, h('b', {}, nombre), h('span', {}, dice)), h('span', { class: 'gr-l' }, h('small', {}, sobre), n == null ? null : rayas(n, v !== 'auto'))), h('span', { class: 'chev', html: ICON.chev }));
    tap(b, () => { abierta = abre ? null : k; pinta(); if (!abre) { const d = lista.querySelector('.gr-abre'); if (d) d.scrollIntoView({ block: 'nearest' }); } }, 120);
    const caja = h('div', { class: 'gr-parte' + (abre ? ' gr-abre' : '') }, b);
    if (abre) caja.append(h('div', { class: 'gr-op', role: 'radiogroup', 'aria-label': nombre }, ...['auto', ...NOMBRES.keys()].map((x) => { const on = x === v, o = h('button', { class: 'pv-tab' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on) }, x === 'auto' ? 'Automática' : NOMBRES[x]); tap(o, () => { elegir(k, x); alCambiar(); pinta(); }, 200); return o; })));
    return caja;
  }
  function pinta() { visto = ''; mira(); lista.innerHTML = ''; lista.append(fila('todo', 'Todo a la vez', 'Cambia todas las partes'), ...PARTES.map((q) => fila(...q))); }
  function mira() { const R = reg(), k = R ? [R.lugar, R.n, R.porque, Math.round(R.va / 3)].join() : '-'; if (k === visto) return; visto = k; resumen(); }
  // En automático el nivel puede cambiar con el panel abierto
  let nivel = null, puesto = false; const reloj = setInterval(() => {
    if (!panel.isConnected) { if (puesto) clearInterval(reloj); return; } puesto = true;
    const R = reg(); if (R && R.n !== nivel) { nivel = R.n; pinta(); } else mira();
  }, 500);
  const panel = h('div', { class: 'gr' }, ahora, lista); pinta(); return panel;
}
