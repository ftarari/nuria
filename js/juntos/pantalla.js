// Pantallas de las partidas a distancia: crear una y dar su código, entrar en la de otro, la lista de las que hay en marcha y el
// aviso de Inicio. No sabe nada de cada juego: eso lo ponen js/clasicos/nucleo.js y js/main.js.
//   crea({ juego, nombre, el, sv, opts, puestos, t, … }, yo) → { ficha, sala }
//        nombre: «Parchís»; el: «el parchís», para las frases; puestos: [{ nombre, tipo: 'persona'|'movil', … } o null]; yo: mi puesto
//        lo demás se guarda tal cual en la partida: semilla, para partida.js; modo: 'estados' y est, para estados.js
//   abre(ficha) → sala, para dársela a partida() (partida.js) o a porEstados() (estados.js)
//   apunta(ficha, { t, d, … }) cada vez que cambia la partida, para que la lista esté al día sin preguntar a la nube
// Ficha: lo que se recuerda en este aparato de cada partida { codigo, juego, nombre, el, sv, puestos, mios, t, d, hora } y, de los
// juegos de mesa, visto (jugadas ya vistas aquí), cola (las que no se han podido mandar), cobrada (carretes ya dados) y rev (piden revancha)
import { h, tap, toast, openSheet, hideSheet, ICON } from '../ui.js';
import { get, set } from '../store.js';
import { listaY } from '../util.js';
import { hayNube, creaSala, entraSala, limpia, vale, marca } from './red.js';

export { hayNube };
const VIEJA = 60 * 864e5; // lo mismo que en las normas de la base (reglas.json)
const ACABADA = 3 * 864e5; // las terminadas se quedan tres días en la lista, por si alguien pide la revancha
const datos = () => ({ yo: '', l: [], ...get('juntos', {}) });
const cambia = (f) => { const d = datos(); f(d); set('juntos', d); return d; };
// La marca de este aparato va aparte, fuera de la copia de seguridad: al recuperarla en otro, cada uno sigue teniendo la suya
const aparato = () => { const a = get('aparato', ''); if (a) marca(a); else set('aparato', marca()); };
export const fichas = () => datos().l.slice().sort((a, b) => b.hora - a.hora);
export const ficha = (codigo) => datos().l.find((x) => x.codigo === codigo) || null;
const guarda = (f) => cambia((d) => { d.l = [f, ...d.l.filter((x) => x.codigo !== f.codigo)]; });
export const olvida = (...codigos) => cambia((d) => { d.l = d.l.filter((x) => !codigos.includes(x.codigo)); });
export const apunta = (f, x) => { Object.assign(f, x, { hora: Date.now() }); const g = ficha(f.codigo); if (g) guarda({ ...g, ...x, hora: f.hora }); };
export const miNombre = () => datos().yo;

export const separa = (c) => c.slice(0, 3) + ' ' + c.slice(3);
const enlace = (c) => `${location.origin}${location.pathname}#partida/${c}`;
export const deFallo = (e) => (e && e.que === 'reparto' ? 'Este juego no se puede preparar ahora mismo. Prueba con otra temática.' : e && e.que === 'red' ? 'No hay conexión con la partida. Prueba otra vez dentro de un momento.' : 'Algo ha fallado al leer la partida. Prueba otra vez.');
const gente = (p) => p.flatMap((x, i) => (x && x.tipo === 'persona' ? [i] : []));
const con = (f) => listaY(gente(f.puestos).filter((i) => !f.mios.includes(i)).map((i) => f.puestos[i].nombre));

// Compartir con lo que tenga el aparato (en el móvil, WhatsApp y lo demás); si no se puede, se copia
async function comparte(text) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Copiado: pégalo en un mensaje.'); } catch (e) { toast('No se ha podido copiar.'); }
}
export const invita = (f) => comparte(`Te espero en una partida en NurIA: ${f.nombre}. El código es ${separa(f.codigo)}\n${enlace(f.codigo)}`);
export const avisa = (f) => comparte(`${f.t >= 0 && f.puestos[f.t] ? f.puestos[f.t].nombre + ', te toca' : 'Mira cómo ha quedado la partida'} en ${f.el}, en NurIA:\n${enlace(f.codigo)}`);

// ---------------- Crear y abrir ----------------
export async function crea({ juego, nombre, el = nombre, sv = 1, opts = {}, puestos, t, ...mas }, yo) {
  aparato();
  const sala = await creaSala({ ...mas, juego, nombre, el, sv, opts, puestos, t, creador: yo });
  await sala.ocupa(yo, { nombre: puestos[yo].nombre });
  const f = { codigo: sala.codigo, juego, nombre, el, sv, puestos, mios: [yo], t, d: '', visto: 0, hora: Date.now() };
  cambia((d) => { d.yo = puestos[yo].nombre; }); guarda(f);
  return { ficha: f, sala };
}
export async function abre(f) { aparato(); const s = await entraSala(f.codigo); if (!s) { olvida(f.codigo); throw new Error('ya no está'); } return s; }
// Se sienta en el sitio i y lo apunta en la lista. null: se ha adelantado otro
async function sienta(sala, i) {
  const { cab } = sala, p = cab.puestos[i];
  if (!sala.sitios[i] && !(await sala.ocupa(i, { nombre: p.nombre }))) return null;
  const x = sala.jugadas[sala.jugadas.length - 1], f = { codigo: sala.codigo, juego: cab.juego, nombre: cab.nombre, el: cab.el, sv: cab.sv, puestos: cab.puestos, mios: [i], t: x ? x.t : cab.t, d: x ? x.d : '', visto: 0, hora: sala.hora || Date.now() };
  cambia((d) => { d.yo = p.nombre; }); guarda(f);
  return f;
}
// La revancha: si alguien la ha pedido ya, se entra en la suya; si no, se crea con lo que diga nueva() (lo mismo que para crea())
// y se deja dicho en la partida terminada, para que a los demás les salga sin tener que mandarles otro código. Cada uno busca su sitio por
// el nombre, porque en algunos juegos se cambian en la revancha
export async function revancha(f, sala, nueva) {
  const yo = f.puestos[f.mios[0]].nombre, mio = (puestos) => puestos.findIndex((p) => p && p.tipo === 'persona' && p.nombre === yo);
  let hecha = null, cod = sala.revancha && sala.revancha.r;
  if (!cod) { const x = nueva(); hecha = await crea(x, mio(x.puestos)); cod = await sala.pideRevancha(hecha.sala.codigo, `${yo} quiere la revancha`); if (cod !== hecha.sala.codigo) { hecha.sala.cierra(); olvida(hecha.sala.codigo); hecha = null; } }
  if (!hecha) { const s = await entraSala(cod); if (!s) throw new Error('ya no está'); hecha = { sala: s, ficha: ficha(cod) || (await sienta(s, mio(s.cab.puestos))) }; if (!hecha.ficha) throw new Error('sitio ocupado'); }
  olvida(f.codigo);
  return hecha;
}

// Hoja con el código, para decírselo a los demás. sala: para ver en directo quién ha entrado. alSeguir: lo que hace «Empezar»
export function hojaCodigo(f, sala, alSeguir, boton = 'Empezar a jugar') {
  const hay = f.puestos.flatMap((p, i) => (p ? [i] : [])), filas = hay.map((i) => h('li', {}, h('b', {}, f.puestos[i].nombre), h('span', {}, '')));
  const pinta = () => hay.forEach((i, q) => {
    const p = f.puestos[i], li = filas[q], dentro = p.tipo !== 'persona' || sala.sitios[i] || f.mios.includes(i);
    li.className = dentro ? 'si' : ''; li.lastChild.textContent = p.tipo !== 'persona' ? 'Lo mueve la app' : f.mios.includes(i) ? 'Tú' : sala.sitios[i] ? 'Ya está' : 'Falta por entrar';
  });
  pinta();
  const manda = h('button', { class: 'btn', type: 'button' }, 'Enviar el código'), sigue = h('button', { class: 'btn sec mt', type: 'button', 'data-back': true }, boton);
  tap(manda, () => invita(f)); tap(sigue, () => { clearInterval(c); hideSheet(); if (alSeguir) alSeguir(); });
  const box = h('div', { class: 'in jn', role: 'dialog', 'aria-label': 'Código de la partida' }, h('h3', {}, 'Código de la partida'),
    h('div', { class: 'jn-cod', 'aria-label': [...f.codigo].join(' ') }, ...[...f.codigo].map((l) => h('span', {}, l))),
    h('p', { class: 'ex' }, 'Los demás lo escriben en su NurIA, en «Tengo un código». No hace falta esperarlos: puedes empezar y que entren cuando quieran.'),
    h('ul', { class: 'jn-quien' }, ...filas), manda, sigue);
  const c = setInterval(() => { if (!box.isConnected) { clearInterval(c); return; } if (!document.hidden) sala.mira().then(pinta, () => {}); }, 4000);
  openSheet(box);
}

// ---------------- Entrar en la partida de otro ----------------
// alEntrar(ficha, sala). codigo: si viene de un enlace. sabe(juego, sv): ¿esta versión de la app puede jugarla? (true, o por qué no)
export function hojaEntrar(alEntrar, { codigo = '', sabe = () => true } = {}) {
  const inp = h('input', { class: 'jn-in', type: 'text', inputmode: 'text', maxlength: '9', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABC 234', 'aria-label': 'Código de la partida' });
  const mal = h('p', { class: 'jn-mal', role: 'alert' }), ok = h('button', { class: 'btn', type: 'button' }, 'Entrar'), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
  const cod = () => limpia(inp.value);
  const mira = () => { ok.disabled = cod().length !== 6; };
  inp.addEventListener('input', () => { const c = cod().slice(0, 6), fin = inp.selectionStart === inp.value.length; if (fin) inp.value = c.length > 3 ? separa(c) : c; mal.textContent = ''; mira(); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !ok.disabled) entra(); });
  async function entra() {
    const c = cod(), suya = ficha(c);
    if (!vale(c)) { mal.textContent = 'Ese código no puede ser: no llevan ni I, ni L, ni O, ni ceros, ni unos. Míralo otra vez.'; return; }
    ok.disabled = true; ok.textContent = 'Buscando la partida…'; mal.textContent = ''; aparato();
    try {
      const sala = await entraSala(c);
      if (!box.isConnected) return;
      if (!sala) { mal.textContent = 'No hay ninguna partida con ese código. Míralo otra vez.'; return; }
      if (sala.cab.modo === 'union') { mal.textContent = 'Ese código no es de una partida: es para unir dos dispositivos. Se escribe en Ajustes, en «Tus dispositivos».'; return; }
      const s = sabe(sala.cab.juego, sala.cab.sv, sala.cab.opts);
      if (s !== true) { mal.textContent = s; return; }
      if (suya) { hideSheet(); alEntrar(suya, sala); return; }
      hojaQuien(sala, alEntrar);
    } catch (e) { mal.textContent = deFallo(e); } finally { ok.textContent = 'Entrar'; mira(); }
  }
  tap(no, hideSheet); tap(ok, entra);
  const box = h('div', { class: 'in jn', role: 'dialog', 'aria-label': 'Entrar en una partida' }, h('h3', {}, 'Tengo un código'), h('p', { class: 'ex' }, 'Escribe el código que te han mandado. Son seis letras y números.'), inp, mal, ok, no);
  openSheet(box);
  if (codigo) { inp.value = separa(limpia(codigo).slice(0, 6)); mira(); if (!ok.disabled) entra(); } else { mira(); inp.focus(); }
}
function hojaQuien(sala, alEntrar) {
  const { cab } = sala, l = h('div', { class: 'choices' }), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
  const personas = gente(cab.puestos), libres = personas.filter((i) => !sala.sitios[i]), n = cab.puestos.filter(Boolean).length;
  const elige = async (i) => {
    try { const f = await sienta(sala, i); if (!f) { toast(`${cab.puestos[i].nombre} ya ha entrado desde otro dispositivo.`); hojaQuien(sala, alEntrar); return; } hideSheet(); alEntrar(f, sala); } catch (e) { toast(deFallo(e), 3600); }
  };
  for (const i of [...libres, ...personas.filter((x) => sala.sitios[x])]) {
    const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'ct' }, h('b', {}, cab.puestos[i].nombre), h('small', {}, sala.sitios[i] ? 'Ya está jugando. Elígelo si eres tú, en otro dispositivo' : 'Sitio libre')));
    tap(b, () => elige(i)); l.append(b);
  }
  tap(no, hideSheet);
  openSheet(h('div', { class: 'in jn', role: 'dialog', 'aria-label': '¿Quién eres?' }, h('h3', {}, '¿Quién eres?'), h('p', { class: 'ex' }, `${cab.nombre}, para ${n} jugadores${libres.length ? '' : '. Ya han entrado todos'}.`), l, no));
}

// ---------------- Las que hay en marcha ----------------
export const meToca = (f) => !!f.rev || (f.t >= 0 && f.mios.includes(f.t));
const estado = (f) => (f.rev ? 'Revancha' : f.cola && f.cola.length ? 'Sin enviar' : f.t < 0 ? 'Terminada' : meToca(f) ? 'Te toca' : 'En espera');
const detalle = (f) => (f.cola && f.cola.length ? 'Ábrela con conexión para mandar tu jugada' : f.t < 0 || meToca(f) ? f.d : f.puestos[f.t].tipo === 'persona' ? `Le toca a ${f.puestos[f.t].nombre}` : 'Juega un vecino');
// Pregunta a la nube cómo van. Devuelve si algo ha cambiado. Las que ya no están se olvidan, y las abandonadas se borran
let preguntando = null;
export function alDia() {
  if (!hayNube() || !datos().l.length) return Promise.resolve(false);
  return (preguntando ||= (async () => {
    aparato();
    const r = await Promise.all(fichas().map(async (f) => {
      try {
        const s = await entraSala(f.codigo, { ultima: true });
        if (!s) { olvida(f.codigo); return true; }
        if (s.hora && s.hora < Date.now() - VIEJA) { await s.borra(); olvida(f.codigo); return true; }
        const c = f.cola || [];
        if (c.length) { // jugadas que se quedaron sin mandar: salen ahora, si nadie ha movido entre tanto
          if (c[0].k === s.jugadas.length) for (const x of c) await s.envia(x.k, x.i, x.j, x.m);
          const g = ficha(f.codigo); if (g) guarda({ ...g, cola: [] });
        }
        const x = s.revancha || s.jugadas[s.jugadas.length - 1], n = { t: x ? x.t : s.cab.t, d: x ? x.d : '', rev: !!s.revancha && !s.mia(s.revancha) }, g = ficha(f.codigo);
        if (g && n.t < 0 && !n.rev && s.hora < Date.now() - ACABADA) { olvida(f.codigo); return true; }
        if (!g || (n.t === g.t && n.d === g.d && n.rev === !!g.rev)) return c.length > 0;
        guarda({ ...g, ...n, hora: s.hora || g.hora }); return true;
      } catch (e) { return false; } // sin conexión: se queda lo que se sabía
    }));
    return r.some(Boolean);
  })().finally(() => { preguntando = null; }));
}
// Para Inicio: con quién y en qué juego toca, o null
export function teToca() {
  const l = fichas().filter(meToca), f = l[0];
  return !f ? null : { ficha: l.length === 1 ? f : null, texto: l.length > 1 ? `Te toca en ${l.length} partidas` : f.rev ? f.d : `Te toca en ${f.el}, con ${con(f)}` };
}
// Se pone al día al enseñarlo y al volver a la app, mientras siga en pantalla
function vigila(el, pinta) {
  const mira = () => alDia().then((si) => { if (si && el.isConnected) pinta(); });
  const vuelve = () => { if (!el.isConnected) { document.removeEventListener('visibilitychange', vuelve); return; } if (!document.hidden) mira(); };
  pinta(); mira(); document.addEventListener('visibilitychange', vuelve);
  return el;
}
// Aviso de Inicio: una línea con «Jugar», que solo sale cuando toca. Con varias partidas, lleva a la lista (alVer)
export function aviso(alAbrir, alVer) {
  const el = h('div', { class: 'jn-aviso', role: 'status', hidden: true });
  return vigila(el, () => {
    const t = hayNube() ? teToca() : null; el.hidden = !t; if (!t) return;
    const b = h('button', { class: 'btn', type: 'button' }, t.ficha ? 'Jugar' : 'Ver'); tap(b, () => (t.ficha ? alAbrir(t.ficha) : alVer()));
    el.replaceChildren(h('b', {}, t.texto), b);
  });
}
const enOrden = () => fichas().sort((a, b) => (meToca(b) - meToca(a)) || ((b.t >= 0) - (a.t >= 0)));
// Lista de partidas, con «Tengo un código». Sin ninguna, solo queda esa fila. alEntrar: abre la hoja del código
export function lista(alAbrir, alEntrar) {
  const el = h('div', { class: 'jn-lista' });
  return vigila(el, () => {
    const l = enOrden();
    const fila = (cls, titulo, sub, valor, f) => { const b = h('button', { class: 'lrow nav ' + cls, type: 'button' }, h('span', { class: 'lt' }, h('b', {}, titulo), sub ? h('small', {}, sub) : null), valor ? h('span', { class: 'lv' }, valor) : null, h('span', { class: 'chev', html: ICON.chev })); tap(b, f); return b; };
    const quita = l.length ? h('button', { class: 'pillbtn', type: 'button' }, 'Quitar') : null; if (quita) tap(quita, () => hojaQuitar(pinta));
    const pinta = () => { if (el.isConnected) { const n = lista(alAbrir, alEntrar); el.replaceWith(n); } };
    el.replaceChildren(...(l.length ? [h('div', { class: 'jn-cab' }, h('h3', { class: 'lhead' }, 'Partidas a distancia'), quita)] : []),
      h('div', { class: 'list' }, ...l.map((f) => fila(meToca(f) ? 'jn-toca' : '', `${f.nombre}, con ${con(f)}`, detalle(f), estado(f), () => alAbrir(f))),
        fila('', 'Tengo un código', l.length ? '' : 'Para jugar con quien está en otro dispositivo', '', alEntrar)));
  });
}
// Quitar partidas de la lista de este aparato (los demás las siguen teniendo): se marcan y se quitan todas a la vez
function hojaQuitar(hecho) {
  const l = enOrden(), una = l.length === 1, marcadas = new Set(una ? [l[0].codigo] : []), acabadas = l.filter((f) => f.t < 0 && !f.rev);
  const filas = l.map((f) => {
    const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'ct' }, h('b', {}, `${f.nombre}, con ${con(f)}`), h('small', {}, `${estado(f)}. Código ${separa(f.codigo)}`)), h('span', { class: 'ck', html: ICON.check }));
    tap(b, () => { if (!marcadas.delete(f.codigo)) marcadas.add(f.codigo); pinta(); }, 60); return b;
  });
  const marcaSolo = (que) => { const ya = que.length === marcadas.size && que.every((f) => marcadas.has(f.codigo)); marcadas.clear(); if (!ya) for (const f of que) marcadas.add(f.codigo); pinta(); };
  const todas = h('button', { class: 'pillbtn', type: 'button' }, 'Todas'), fin = h('button', { class: 'pillbtn', type: 'button' }, acabadas.length === 1 ? 'La terminada' : 'Las terminadas');
  tap(todas, () => marcaSolo(l), 60); tap(fin, () => marcaSolo(acabadas), 60);
  const ok = h('button', { class: 'btn', type: 'button' }, ''), no = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cancelar');
  const pinta = () => {
    const n = marcadas.size, son = (que) => String(n === que.length && que.every((f) => marcadas.has(f.codigo)));
    filas.forEach((b, i) => b.setAttribute('aria-pressed', String(marcadas.has(l[i].codigo)))); todas.setAttribute('aria-pressed', son(l)); fin.setAttribute('aria-pressed', son(acabadas));
    ok.disabled = !n; ok.textContent = !n ? 'Quitar' : n === 1 ? 'Quitar una partida' : `Quitar ${n} partidas`;
  };
  tap(no, hideSheet); tap(ok, () => { const n = marcadas.size; olvida(...marcadas); hideSheet(); hecho(); toast(n === 1 ? 'Partida quitada.' : `${n} partidas quitadas.`); });
  pinta();
  openSheet(h('div', { class: 'in jn jn-quitar', role: 'dialog', 'aria-label': 'Quitar partidas' }, h('h3', {}, una ? '¿Quitar esta partida?' : '¿Cuáles quieres quitar?'),
    h('p', { class: 'ex' }, una ? 'Desaparece de este dispositivo, pero los demás la siguen teniendo. Con su código puedes volver a entrar.' : 'Marca todas las que quieras. Desaparecen de este dispositivo, pero los demás las siguen teniendo.'),
    una ? null : h('div', { class: 'jn-marca', role: 'group', 'aria-label': 'Marcar de una vez' }, todas, acabadas.length && acabadas.length < l.length ? fin : null),
    h('div', { class: 'choices' }, ...filas), ok, no));
}

// ---------------- Mientras se juega ----------------
// Para la cabecera de la partida: a quién se espera (texto) y un botón para mandarle el código o avisarle. pon({ turno, mio, bot,
// enRed, sala }) los pone al día. En la cabecera no le quitan sitio al tablero
export function cabecera(f) {
  const texto = h('span', { class: 'jn-est', role: 'status' }), boton = h('button', { class: 'pillbtn jn-avisar', type: 'button', hidden: true }, '');
  let que = '';
  tap(boton, () => (que === 'codigo' ? invita(f) : avisa(f)));
  const pon = ({ turno, mio, bot, enRed, sala }) => {
    const n = turno >= 0 ? f.puestos[turno].nombre : '', falta = turno >= 0 && !mio && !bot && !sala.sitios[turno];
    que = !enRed || turno < 0 || mio || bot ? '' : falta ? 'codigo' : 'avisa';
    texto.textContent = !enRed ? 'Sin conexión' : turno < 0 ? 'Partida terminada' : mio ? 'Te toca' : bot ? `Juega ${n}` : falta ? `Falta ${n}` : `Le toca a ${n}`;
    boton.textContent = que === 'codigo' ? 'Código' : 'Avisar'; boton.setAttribute('aria-label', que === 'codigo' ? `Enviar el código a ${n}` : `Avisar a ${n} de que le toca`); boton.hidden = !que;
    texto.className = 'jn-est' + (!enRed ? ' mal' : mio ? ' mio' : '');
  };
  return { texto, boton, pon };
}
