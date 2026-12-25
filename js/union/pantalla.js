// Ajustes, «Tus dispositivos»: unir otro dispositivo con un código, ver si está todo al día y separarlo. Y la hoja que avisa cuando se ha
// construido en dos a la vez y ahora hay dos pueblos. Lo que pasa por debajo está en union.js.
import { h, tap, toast, openSheet, hideSheet, ICON } from '../ui.js';
import { exportProgress } from '../store.js';
import { MESES } from '../util.js';
import { normalize, population } from '../pueblo-datos.js';
import { limpia, vale } from '../juntos/red.js';
import { separa as parte } from '../juntos/pantalla.js';
import * as union from './union.js';
import * as cosas from './cosas.js';

const boton = (t, f, cls = '') => { const b = h('button', { class: 'btn' + (cls ? ' ' + cls : ''), type: 'button' }, t); tap(b, f); return b; };
const cancela = (t = 'Cancelar', f = hideSheet) => { const b = boton(t, f, 'ghost mt'); b.dataset.back = 'true'; return b; };
const listo = (f) => { const b = boton('Listo', f); b.dataset.back = 'true'; return b; };
const hoja = (titulo, ...x) => { const b = h('div', { class: 'in jn un', role: 'dialog', 'aria-label': titulo }, h('h3', {}, titulo), ...x); openSheet(b); return b; };
const dos = (n) => String(n).padStart(2, '0');
function cuando(t) {
  const d = new Date(t), hora = `${d.getHours()}:${dos(d.getMinutes())}`, dia = (x) => new Date(x).toDateString();
  return dia(t) === dia(Date.now()) ? `hoy a las ${hora}` : dia(t) === dia(Date.now() - 864e5) ? `ayer a las ${hora}` : `el ${d.getDate()} de ${MESES[d.getMonth()]} a las ${hora}`;
}
const FALLOS = {
  red: 'No hay conexión con la nube. Prueba otra vez dentro de un momento.',
  nada: 'No hay ningún dispositivo con ese código. Míralo otra vez.',
  partida: 'Ese código es de una partida. El de unir dispositivos sale en el otro, en Ajustes, «Tus dispositivos», «Unir otro dispositivo».',
  usado: 'Ese código ya se ha usado. Pide otro en el otro dispositivo.',
  calla: 'El otro dispositivo no contesta. Tiene que seguir encendido y enseñando el código. Pide otro y prueba de nuevo.',
  vieja: 'El otro dispositivo tiene una versión más nueva de NurIA. Actualiza este en Ajustes, «Acerca de NurIA», y vuelve a probar.',
  sitio: 'En este dispositivo no queda sitio para guardar lo del otro. No se ha cambiado nada.',
  grande: 'Hay demasiado guardado para mandarlo a la nube.',
};
const fallo = (e) => FALLOS[(e && e.que) || e] || 'Algo ha fallado, y no se ha cambiado nada. Prueba otra vez.';
const ESTADO = {
  red: 'Sin conexión. Se pondrá al día cuando vuelva.',
  vieja: 'Otro de tus dispositivos tiene una versión más nueva de NurIA. Actualiza este y se pondrá al día.',
  sitio: 'En este dispositivo no queda sitio para poner lo de los otros. Lo de aquí está a salvo.',
  grande: 'Hay demasiado guardado para mandarlo a la nube. Lo de aquí está a salvo.',
};

// ---------------- Lo que hay en cada uno, en una frase ----------------
const cuantos = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n.toLocaleString('es-ES')} ${varios}`);
function resumen(d) {
  const l = [d.pueblo, ...(d.pueblos || [])].map((t) => t && normalize(JSON.parse(JSON.stringify(t)))).filter(Boolean), t = l[0], retos = Object.values(d.days || {}).reduce((a, x) => a + (x.n || 0), 0), dias = Object.values(d.days || {}).filter((x) => x.n > 0 || x.art).length;
  const p = l.length > 1 ? cuantos(l.length, 'pueblo', 'pueblos') : t && (t.total > 0 || t.objs.length > 2) ? `el pueblo «${t.name || 'Guadalcanal'}», con ${cuantos(population(t), 'vecino', 'vecinos')} y ${cuantos(t.plata, 'moneda', 'monedas')}` : '';
  const x = [p, retos ? `${cuantos(retos, 'reto', 'retos')} en ${cuantos(dias, 'día', 'días')}` : ''].filter(Boolean);
  return x.join(', y ');
}
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------- Unir ----------------
// En el que ya tiene cosas: enseña el código y espera
async function hojaOfrece(hecho) {
  const espera = hoja('Unir otro dispositivo', h('p', { class: 'ex' }, 'Preparando el código…'), cancela());
  let o; try { o = await union.ofrece(); } catch (e) { if (espera.isConnected) hoja('Unir otro dispositivo', h('p', { class: 'ex' }, fallo(e)), cancela('Cerrar')); hecho(); return; }
  if (!espera.isConnected) { o.cierra(); hecho(); return; }
  hecho();
  const est = h('p', { class: 'un-espera', role: 'status' }, 'Esperando al otro dispositivo…');
  const b = hoja('Código para unir', h('div', { class: 'jn-cod', 'aria-label': [...o.codigo].join(' ') }, ...[...o.codigo].map((l) => h('span', {}, l))),
    h('ol', { class: 'un-pasos' }, h('li', {}, 'Abre NurIA en el otro dispositivo.'), h('li', {}, 'Entra en Ajustes, «Tus dispositivos», «Tengo un código».'), h('li', {}, 'Escribe este código. Deja aquí esta hoja abierta hasta que termine.')), est, cancela());
  const c = setInterval(() => { if (!b.isConnected) { clearInterval(c); o.cierra(); } }, 500);
  let quien; try { quien = await o.llega; } catch (e) { if (b.isConnected) est.textContent = fallo(e); return; }
  if (quien == null || !b.isConnected) return;
  hoja('Dispositivo unido', h('p', { class: 'ex' }, `${mayus(EL[quien] || 'el otro dispositivo')} ya tiene la llave. Termina allí de unirlo: desde entonces, lo que hagas en uno saldrá en el otro.`), o.dobles.length ? h('p', { class: 'ex' }, frase(o.dobles)) : null, listo(() => { hideSheet(); union.ponAlDia(); cosas.asoma(); hecho(); }));
}
const EL = { Móvil: 'el móvil', Tableta: 'la tableta', Ordenador: 'el ordenador' };
// En el otro: escribe el código, ve lo que hay en cada uno y decide
function hojaCodigo(hecho) {
  const inp = h('input', { class: 'jn-in', type: 'text', inputmode: 'text', maxlength: '9', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABC 234', 'aria-label': 'Código del otro dispositivo' });
  const mal = h('p', { class: 'jn-mal', role: 'alert' }), cod = () => limpia(inp.value), mira = () => { ok.disabled = cod().length !== 6; };
  async function entra() {
    const c = cod(); if (!vale(c)) { mal.textContent = 'Ese código no puede ser: no llevan ni I, ni L, ni O, ni ceros, ni unos. Míralo otra vez.'; return; }
    ok.disabled = inp.disabled = true; ok.textContent = 'Buscando el otro dispositivo…'; mal.textContent = '';
    try { const r = await union.mira(c); if (b.isConnected) { if (r.ya) hoja('Ya estaban unidos', h('p', { class: 'ex' }, 'Estos dos dispositivos ya llevan lo mismo.'), listo(hideSheet)); else hojaJuntar(r, hecho); } } catch (e) { if (!e.que) console.warn('unión', e); mal.textContent = fallo(e); } finally { inp.disabled = false; ok.textContent = 'Seguir'; mira(); }
  }
  const ok = boton('Seguir', entra);
  inp.addEventListener('input', () => { const c = cod().slice(0, 6); if (inp.selectionStart === inp.value.length) inp.value = c.length > 3 ? parte(c) : c; mal.textContent = ''; mira(); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !ok.disabled) entra(); });
  const b = hoja('Tengo un código', h('p', { class: 'ex' }, 'En el otro dispositivo, entra en Ajustes, «Tus dispositivos», y pulsa «Unir otro dispositivo». Escribe aquí el código que salga.'), inp, mal, ok, cancela());
  mira(); inp.focus();
}
function hojaJuntar(r, hecho) {
  const aqui = exportProgress().data, mio = resumen(aqui), suyo = resumen(r.suyo), n = (d) => 1 + (d.pueblos || []).length;
  const otro = EL[r.nombre] || 'el otro dispositivo', fila = (t, x) => h('li', {}, h('b', {}, t), h('span', {}, x ? mayus(x) + '.' : 'Todavía nada.'));
  const mal = h('p', { class: 'jn-mal', role: 'alert' });
  const ok = boton('Unirlos', async () => {
    ok.disabled = true; no.hidden = true; ok.textContent = 'Juntando lo de los dos…'; mal.textContent = ''; document.getElementById('sheet').classList.remove('modal'); // no se cierra tocando fuera a medio camino
    const x = await union.une(r.secreto);
    if (x.que) { ok.disabled = false; no.hidden = false; ok.textContent = 'Unirlos'; mal.textContent = fallo(x.que); document.getElementById('sheet').classList.add('modal'); return; }
    const ahora = n(exportProgress().data), mas = ahora > Math.max(n(aqui), n(r.suyo));
    hoja('Ya están unidos', h('p', { class: 'ex' }, 'Lo que hagas en uno saldrá en el otro en cuanto haya conexión. No tienes que hacer nada más.'), x.dobles.length ? h('p', { class: 'ex' }, frase(x.dobles)) : mas ? h('p', { class: 'ex' }, `Como cada uno tenía su pueblo, ahora hay ${ahora}. Se cambia de uno a otro en el pueblo, en «Tus pueblos».`) : null, listo(() => { hideSheet(); hecho(true); }));
  });
  const no = cancela();
  hoja('¿Unir los dos?', h('p', { class: 'ex' }, mio && suyo ? 'Los dos llevarán lo mismo. No se pierde nada: lo que hayas hecho en cada uno se junta.' : mio ? `Lo de este dispositivo saldrá también en ${otro}.` : `Lo ${otro.replace(/^el /, 'del ').replace(/^la /, 'de la ')} saldrá también aquí.`),
    h('ul', { class: 'un-dos' }, fila(mayus(otro), suyo), fila('Este dispositivo', mio)),
    h('p', { class: 'note' }, 'Hazlo solo con dispositivos tuyos: si el otro es de otra persona, se mezclaría lo de las dos.'), mal, ok, no);
}

// ---------------- Dos pueblos ----------------
function frase(l) {
  const { data } = exportProgress(), de = (id) => [data.pueblo, ...(data.pueblos || [])].find((t) => t && t.id === id), x = l[l.length - 1], a = de(x.de), b = de(x.id);
  return `Se había construido en dos dispositivos a la vez en el mismo pueblo. Para no perder nada, se han quedado los dos${a && b ? `: «${a.name}» y «${b.name}»` : ''}. Se cambia de uno a otro en el pueblo, en «Tus pueblos», y ahí se borra el que no quieras.`;
}
export function hojaDobles(l, seguir = () => {}) {
  const sigue = () => { hideSheet(); seguir(); }, ok = boton('Entendido', sigue); ok.dataset.back = 'true';
  hoja('Ahora hay dos pueblos', h('p', { class: 'ex' }, frase(l)), ok);
}

// ---------------- Separar y volver atrás ----------------
function hojaSepara(hecho) {
  const ok = boton('Dejar de unirlo', async () => { ok.disabled = true; await union.separa(); hideSheet(); toast('Este dispositivo va otra vez por su cuenta.', 3500); hecho(); }, 'danger');
  hoja('¿Dejar de unir este dispositivo?', h('p', { class: 'ex' }, 'No se borra nada: este dispositivo se queda con todo lo que tiene ahora, y los demás también. Lo que hagas o añadas aquí desde ese momento ya no saldrá en los otros.'), ok, cancela());
}
const PORQUE = { unir: 'Antes de unirlo', juntar: 'Copia automática', volver: 'Antes de volver atrás' };
async function hojaCopias() {
  const l = await union.copias(), lista = h('div', { class: 'choices' });
  for (const c of l) {
    const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'ct' }, h('b', {}, mayus(cuando(c.t))), h('small', {}, `${PORQUE[c.porque] || PORQUE.juntar}: ${resumen(c.data) || 'casi vacía'}`)));
    tap(b, () => {
      const ok = boton('Volver a esa copia', async () => { ok.disabled = true; try { await union.vuelveA(c); } catch (e) { hideSheet(); toast('No se ha podido recuperar esa copia.', 4000); return; } hideSheet(); toast('Hecho.'); setTimeout(() => { history.replaceState(null, '', '#inicio'); location.reload(); }, 600); }, 'danger');
      hoja('¿Volver a como estaba?', h('p', { class: 'ex' }, `Este dispositivo se quedará como estaba ${cuando(c.t)}, y dejará de estar unido a los otros, que no cambian. Lo de ahora se guarda en otra copia.`), ok, cancela());
    }, 100);
    lista.append(b);
  }
  hoja('Volver a como estaba', h('p', { class: 'ex' }, 'NurIA guarda una copia de este dispositivo antes de juntar lo de los otros.'), l.length ? lista : h('p', { class: 'note' }, 'Todavía no hay ninguna.'), cancela('Cerrar'));
}

// ---------------- Las fotos, la música y las partituras ----------------
const suma = (o) => Object.values(o).reduce((a, n) => a + n, 0), megas = (n) => (n < 1e6 ? 'menos de 1 MB' : n < 995e6 ? `${Math.round(n / 1e6)} MB` : `${(n / 1e9).toFixed(1).replace('.', ',')} GB`);
// «la tableta», «el otro móvil» o, si son varios, «tus otros dispositivos»
const elDe = (quienes, c) => { const l = Object.keys(quienes); if (l.length !== 1) return 'tus otros dispositivos'; const n = c.nombres[l[0]], el = EL[n]; return !el ? 'tu otro dispositivo' : n === union.queAparato() ? el.replace(' ', ' otro ').replace('la otro', 'la otra') : el; };
function estadoCosas(c) {
  const y = c.hay, nf = y ? suma(y.faltan) : 0, son = (n) => (n === 1 ? 'Falta 1' : `Faltan ${n}`);
  if (c.va) return { t: `${c.va.que === 'baja' ? 'Trayendo' : 'Mandando'} ${Math.min(c.va.hechas + 1, c.va.total)} de ${c.va.total}. Deja NurIA abierta hasta que termine.`, p: c.va.hechas / Math.max(1, c.va.total) };
  if (c.que === 'red') return { t: 'Sin conexión. Seguirán pasando cuando vuelva.' };
  if (c.que === 'vieja') return { t: 'Otro de tus dispositivos tiene una versión más nueva de NurIA. Actualiza este y seguirán pasando.', mal: 1 };
  if (c.que === 'sitio') return { t: `${nf ? son(nf) + ', y en' : 'En'} este dispositivo no queda sitio para más.`, mal: 1 };
  if (c.que) return { t: 'Algo ha fallado. Se volverá a intentar solo.', mal: 1 };
  if (!y) return { t: 'Mirando qué hay en cada uno…' };
  if (!c.otros) return { t: 'Empezarán a pasar cuando abras NurIA en el otro. Tiene que estar actualizada.' };
  const espera = (nf ? y.enNube : 0) + y.mandar;
  if (c.poco && espera) return { t: `${son(espera)} por pasar (${megas(y.faltanBytes + y.mandarBytes)}). ${espera === 1 ? 'Espera' : 'Esperan'} a que haya wifi.`, datos: 1 };
  if (c.mucho && y.enNube) return { t: `${son(nf)}. Este mes ya ha llegado mucha música: el resto vendrá a partir del día 1.` };
  if (nf > y.enNube) return { t: `${son(nf)} aquí. ${nf === 1 ? 'Está' : 'Están'} en ${elDe(y.quien, c)}: abre NurIA ${Object.keys(y.quien).length === 1 ? 'allí' : 'en alguno'} un momento, con wifi, y ${nf === 1 ? 'llegará' : 'llegarán'}.` };
  if (nf) return { t: `${son(nf)} por llegar.` };
  if (y.mandar) return { t: `Quedan ${y.mandar} por mandar. Saldrán cuando se hayan recogido las anteriores.` };
  if (y.recoger) return { t: `${y.recoger === 1 ? 'Ha salido 1. Llegará' : `Han salido ${y.recoger}. Llegarán`} ${`a ${elDe(y.recogen, c)}`.replace(/^a el /, 'al ')} cuando abras allí NurIA.`, bien: 1 };
  return { t: suma(y.total) ? 'Todo al día.' : 'Todavía no hay ninguna.', bien: 1 };
}
// Se rehace solo lo que cambia: mientras pasan, cambia a cada momento, y el interruptor tiene que poderse tocar
function lasCosas(m) {
  const est = h('div', { class: 'un-cosas', role: 'status' }), filas = h('div', { class: 'un-cuantas' }), dentro = h('div', {}, est, filas); let luz = null;
  const inter = m.lrow({ title: 'Fotos, música y partituras', sub: 'Lo que añadas en uno llega a los demás', toggle: { on: cosas.como().si, change: async (v) => { dentro.hidden = !v; await cosas.enciende(v); pinta(); } } });
  function pinta() {
    const c = cosas.como(), e = estadoCosas(c), y = c.hay; dentro.hidden = !c.si; if (!c.si) return;
    est.replaceChildren(...[h('p', { class: 'un-est' + (e.mal ? ' mal' : '') }, e.bien ? h('span', { class: 'ic', html: ICON.check }) : null, e.t), e.p != null ? h('div', { class: 'pbar' }, h('i', { style: { width: `${Math.round(100 * e.p)}%` } })) : null, e.datos ? boton('Pasarlas ahora con los datos', () => cosas.conDatos(), 'sec') : null].filter(Boolean));
    const fila = (t, ks) => { if (!y) return null; const n = ks.reduce((a, k) => a + (y.total[k] || 0), 0), f = ks.reduce((a, k) => a + (y.faltan[k] || 0), 0); return n ? m.lrow({ title: t, value: f ? `${n - f} de ${n}` : String(n) }) : null; };
    filas.replaceChildren(...[fila('Fotos de «Lo mío»', ['f']), fila('Canciones de «Lo mío»', ['c']), fila('Piano bar y karaoke', ['a']), fila('Partituras', ['p'])].filter(Boolean));
    // Con mucho por pasar, que no se apague la pantalla
    if (c.va && !luz && navigator.wakeLock) { luz = navigator.wakeLock.request('screen').catch(() => null); } else if (!c.va && luz) { luz.then((x) => x && x.release()).catch(() => {}); luz = null; }
  }
  const nodo = h('div', {}, h('div', { class: 'list' }, inter, dentro)); pinta();
  return { nodo, pinta, suelta() { if (luz) luz.then((x) => x && x.release()).catch(() => {}); luz = null; } };
}
const noPasan = (m) => m.group('Lo que no pasa de uno a otro',
  m.lrow({ title: 'Las películas del cine', sub: 'NurIA no las guarda: se abren del archivo cada vez. Para verlas en otro dispositivo, ten allí el archivo.' }),
  m.lrow({ title: 'Los ajustes de cada uno', sub: 'El tamaño de la letra, el sonido, las animaciones y la calidad de la imagen se eligen en cada dispositivo.' }));

// ---------------- La pantalla ----------------
// m: { lrow, group, go, unida(): se acaba de unir o de juntar algo y hay que ponerse al día }
export function pantalla(w, m) {
  let las = null;
  const pinta = () => {
    if (!w.isConnected) { quita(); quitaC(); clearInterval(cada); if (las) las.suelta(); return; }
    const hecho = (nuevo) => { m.unida(!!nuevo); if (!nuevo) pinta(); };
    const no = h('div', { class: 'un-no' }, ...noPasan(m));
    if (!union.unido()) {
      w.replaceChildren(h('div', { class: 'card un-que' }, h('p', {}, 'Si usas NurIA en más de un dispositivo, únelos y llevarán lo mismo: pueblos, monedas, niveles, personajes, estadísticas y partidas a distancia. También tus fotos, tus canciones y tus partituras.'), h('p', { class: 'note' }, 'Se hace una vez. Después se ponen al día solos cuando hay conexión; sin ella, se puede jugar igual.'),
        boton('Unir otro dispositivo', () => hojaOfrece(() => hecho())), boton('Tengo un código', () => hojaCodigo(hecho), 'sec mt')), no); if (las) las.suelta(); las = null;
      return;
    }
    const e = union.como(), cual = (x, i, l) => { const antes = l.slice(0, i).filter((y) => y.n === x.n).length; return x.n + (antes ? ` ${antes + 1}` : ''); };
    const est = e.ocupado && !e.h ? 'Poniéndose al día…' : e.que ? ESTADO[e.que] || 'Algo ha fallado al ponerse al día. Se volverá a intentar solo.' : e.h ? `Todo al día. Mirado ${cuando(e.h)}.` : 'Poniéndose al día…';
    las = las || lasCosas(m); las.pinta();
    w.replaceChildren(h('div', { class: 'card un-que' }, h('p', { class: 'un-est' + (e.que ? ' mal' : ''), role: 'status' }, e.que ? null : h('span', { class: 'ic', html: ICON.check }), est),
      e.que === 'vieja' ? boton('Buscar la actualización', () => m.go('ajustes/acerca')) : boton(e.ocupado ? 'Mirando…' : 'Poner al día ahora', () => union.ponAlDia(), 'sec')),
    las.nodo, ...m.group('Unidos', ...e.q.map((x, i, l) => m.lrow({ title: cual(x, i, l), sub: x.h ? `Último cambio, ${cuando(x.h)}` : '', value: x.a === e.yo ? 'Este' : null }))),
    h('div', { class: 'list un-mas' }, m.lrow({ title: 'Unir otro dispositivo', sub: 'Saca un código para escribirlo en el otro', onTap: () => hojaOfrece(() => hecho()) }), m.lrow({ title: 'Volver a como estaba', sub: 'Copias de antes de juntar', onTap: hojaCopias }), m.lrow({ title: 'Dejar de unir este dispositivo', sub: 'No se borra nada', onTap: () => hojaSepara(() => hecho()) })), no, h('p', { class: 'note lnote' }, 'Todo viaja cifrado, y solo lo pueden abrir tus dispositivos. Las canciones enteras se borran de la nube en cuanto han llegado.'));
  };
  const quita = union.alCambiar(pinta), quitaC = cosas.alCambiar(() => { if (!w.isConnected) pinta(); else if (las) las.pinta(); });
  const cada = setInterval(() => { if (!w.isConnected) pinta(); else if (!document.hidden) cosas.asoma(); }, 6000); // con esta pantalla delante, se mira más a menudo
  pinta(); if (union.unido()) { union.ponAlDia(); cosas.asoma(); }
}
