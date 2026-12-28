// Pantallas de las partidas a distancia: crear una e invitar a los demás, entrar en la de otro, contestar a una invitación, la revancha,
// la lista de las que hay en marcha y el aviso de Inicio. No sabe nada de cada juego: eso lo ponen js/clasicos/nucleo.js y js/main.js.
//   crea({ juego, nombre, el, sv, opts, puestos, t, … }, yo) → { ficha, sala, avisados }
//        nombre: «Parchís»; el: «el parchís», para las frases; puestos: [{ nombre, tipo: 'persona'|'movil', … } o null]; yo: mi puesto
//        lo demás se guarda tal cual en la partida: semilla, para partida.js; modo: 'estados' y est, para estados.js
//        avisados: promesa con los sitios a los que les ha llegado la invitación (buzon.js); los demás necesitan el código
//   abre(ficha) → sala, para dársela a partida() (partida.js) o a porEstados() (estados.js)
//   apunta(ficha, { t, d, … }) cada vez que cambia la partida, para que la lista esté al día sin preguntar a la nube
// Qué se recuerda de cada partida: fichas.js. Los avisos que salen encima de cualquier pantalla: avisos.js
import { h, tap, toast, openSheet, hideSheet, ICON } from '../ui.js';
import { listaY } from '../util.js';
import { pop } from '../anim.js';
import { hayNube, creaSala, entraSala, limpia, vale, NO } from './red.js';
import { datos, cambia, aparato, fichas, ficha, guarda, olvida, apunta, miNombre, gente, mirando } from './fichas.js';
import { miBuzon, conoce, conocidos, invitaA, contesta, recibe, buzonesDe } from './buzon.js';

export { hayNube, ficha, olvida, apunta, miNombre, conoce, conocidos, buzonesDe, mirando };
const VIEJA = 60 * 864e5; // lo mismo que en las normas de la base (reglas.json)
const ACABADA = 3 * 864e5; // las terminadas se quedan tres días en la lista, por si alguien pide la revancha
export const separa = (c) => c.slice(0, 3) + ' ' + c.slice(3);
const enlace = (c) => `${location.origin}${location.pathname}#partida/${c}`;
export const deFallo = (e) => (e && e.que === 'reparto' ? 'Este juego no se puede preparar ahora mismo. Prueba con otra temática.' : e && e.que === 'red' ? 'No hay conexión con la partida. Prueba otra vez dentro de un momento.' : e && e.que === 'quitada' ? 'Esa partida ya no está: la ha quitado quien te invitó.' : e && e.que === 'ocupado' ? 'En ese sitio ya ha entrado alguien, desde otro dispositivo.' : e && e.que === 'sabe' ? e.dice : 'Algo ha fallado al leer la partida. Prueba otra vez.');
const falla = (que, mas = {}) => Object.assign(new Error(que), { que, ...mas });
const nombres = (f, l) => listaY(l.map((i) => f.puestos[i].nombre));
const con = (f) => nombres(f, gente(f.puestos).filter((i) => !f.mios.includes(i) && !(f.inv && f.inv.i === i)));
const puede = (l) => (l.length > 1 ? 'pueden' : 'puede');

// Compartir con lo que tenga el aparato (en el móvil, WhatsApp y lo demás); si no se puede, se copia
async function comparte(text) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Copiado: pégalo en un mensaje.'); } catch (e) { toast('No se ha podido copiar.'); }
}
export const invita = (f) => comparte(`Te espero en una partida en NurIA: ${f.nombre}. El código es ${separa(f.codigo)}\n${enlace(f.codigo)}`);
export const avisa = (f) => comparte(`${f.t >= 0 && f.puestos[f.t] ? f.puestos[f.t].nombre + ', te toca' : 'Mira cómo ha quedado la partida'} en ${f.el}, en NurIA:\n${enlace(f.codigo)}`);

// ---------------- Crear y abrir ----------------
export async function crea({ juego, nombre, el = nombre, sv = 1, opts = {}, puestos, t, ...mas }, yo, revancha = null) {
  aparato();
  const [sala, b] = await Promise.all([creaSala({ ...mas, juego, nombre, el, sv, opts, puestos, t, creador: yo }), miBuzon()]);
  await sala.ocupa(yo, { nombre: puestos[yo].nombre, b });
  const f = { codigo: sala.codigo, juego, nombre, el, sv, puestos, mios: [yo], t, d: '', visto: 0, falta: gente(puestos).filter((i) => i !== yo), hora: Date.now() };
  cambia((d) => { d.yo = puestos[yo].nombre; }); guarda(f);
  const avisados = invitaA(f, revancha ? { rev: 1, vieja: revancha } : {}).then((avis) => { Object.assign(f, { avis }); const g = ficha(f.codigo); if (g) guarda({ ...g, avis }); return avis; }, () => []);
  return { ficha: f, sala, avisados };
}
export async function abre(f) {
  aparato(); const s = await entraSala(f.codigo);
  if (!s || dejada(s, f)) { olvida(f.codigo); if (s) s.cierra(); throw falla('ya no está'); }
  conoce(s, f.mios); return s;
}
const dejada = (s, f) => f.mios.length > 0 && f.mios.every((i) => s.ausente(i) === 'sale'); // la dejó en otro de sus dispositivos
// Se sienta en el sitio i y lo apunta en la lista. null: se ha adelantado otro
async function sienta(sala, i) {
  const { cab } = sala, p = cab.puestos[i];
  if (!sala.sitios[i] && !(await sala.ocupa(i, { nombre: p.nombre, b: await miBuzon() }))) return null;
  const x = sala.jugadas[sala.jugadas.length - 1], f = { codigo: sala.codigo, juego: cab.juego, nombre: cab.nombre, el: cab.el, sv: cab.sv, puestos: cab.puestos, mios: [i], t: x ? x.t : cab.t, d: x ? x.d : '', visto: 0, hora: sala.hora || Date.now() };
  cambia((d) => { d.yo = p.nombre; }); guarda(f); conoce(sala, [i]);
  return f;
}

// ---------------- Contestar a una invitación ----------------
// f: su ficha, o { codigo, inv }. sabe: como en hojaEntrar. Devuelve { ficha, sala } para abrirla, o falla y dice por qué (deFallo)
export async function acepta(f, { sala = null, sabe = () => true } = {}) {
  aparato();
  const s = sala || await entraSala(f.codigo), { i } = f.inv;
  if (!s || s.ausente(s.cab.creador)) { olvida(f.codigo); throw falla('quitada'); }
  const v = sabe(s.cab.juego, s.cab.sv, s.cab.opts); if (v !== true) throw falla('sabe', { dice: v });
  const libre = !s.sitios[i] || s.mia(s.sitios[i]), g = await sienta(s, i); if (!g || !libre) { olvida(f.codigo); throw falla('ocupado'); }
  cambia((d) => { d.l = d.l.filter((x) => x.codigo !== f.inv.vieja && x.rv !== f.codigo); }); // la que se acabó ya no hace falta
  contesta(f.inv, f.codigo, g.puestos[i].nombre, true);
  return { ficha: g, sala: s };
}
export async function rechaza(f) {
  aparato();
  const s = await entraSala(f.codigo, { ultima: true }), { i } = f.inv;
  if (s) { await s.ocupa(NO + i, { no: 1 }); contesta(f.inv, f.codigo, s.cab.puestos[i].nombre, false); }
  olvida(f.codigo); const v = f.inv.vieja && ficha(f.inv.vieja); if (v) guarda({ ...v, rv: f.codigo });
}
// Quien invitó vuelve a tener en su lista una partida que había quitado porque le dijeron que no, y al final sí
export async function recupera(codigo) { aparato(); const s = await entraSala(codigo), x = s && s.jugadas[s.jugadas.length - 1]; return s && !s.ausente(s.cab.creador) && s.mia(s.sitios[s.cab.creador]) && !(x && x.t < 0) ? { ficha: await sienta(s, s.cab.creador), sala: s } : null; }
// Deja las partidas de los códigos: salen de la lista, y a los demás les consta, para que no se queden esperando. Las invitaciones
// sin contestar se contestan con un «ahora no»
export function deja(...codigos) {
  const l = codigos.map(ficha).filter(Boolean); aparato(); olvida(...codigos);
  for (const f of l) {
    if (f.inv) rechaza(f).catch(() => {});
    else if (f.t >= 0) entraSala(f.codigo, { ultima: true }).then((s) => s && Promise.all(f.mios.filter((i) => s.mia(s.sitios[i])).map((i) => s.ocupa(NO + i, { sale: 1 })))).catch(() => {});
  }
}
const quienPide = (r) => r.de || String(r.d || '').replace(/ quiere la revancha$/, '');
export const titulo = (f) => (f.inv.rev ? `${f.inv.de} quiere la revancha` : `${f.inv.de} te invita a jugar`);

// La invitación, abierta desde la lista o desde Inicio. contestar(f, si)
export function hojaInvitacion(f, contestar) {
  const si = h('button', { class: 'btn', type: 'button' }, 'Aceptar'), no = h('button', { class: 'btn sec mt', type: 'button' }, 'Ahora no'), luego = h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Decidirlo luego');
  const n = f.puestos.filter(Boolean).length, mas = gente(f.puestos).filter((i) => i !== f.inv.i && f.puestos[i].nombre !== f.inv.de);
  tap(si, () => { hideSheet(); contestar(f, true); }); tap(no, () => { hideSheet(); contestar(f, false); }); tap(luego, hideSheet);
  openSheet(h('div', { class: 'in jn', role: 'dialog', 'aria-label': titulo(f) }, h('h3', {}, titulo(f)),
    h('p', { class: 'ex' }, h('b', {}, f.nombre), `, para ${n} jugadores${mas.length ? `. También ${mas.length > 1 ? 'juegan' : 'juega'} ${nombres(f, mas)}` : ''}. Se juega por turnos, sin tener que coincidir.`), si, no, luego));
}

// ---------------- La revancha ----------------
// Se pide, y cada uno la acepta o no. Queda dicha en la partida terminada, para quien siga mirándola, y va a los buzones, para quien ande
// por otra pantalla. Quien la pide espera la respuesta aquí mismo o se va: la partida nueva ya está en su lista. Cada uno busca su sitio
// por el nombre, porque en algunos juegos se cambian en la revancha.
// Devuelve { el, mira() cuando llega algo a la partida terminada, quita() }. nueva(): lo mismo que para crea(). alEntrar({ ficha, sala })
export function cajaRevancha(f, sala, { nueva, alEntrar, sabe, alCambiar = () => {} }) {
  const el = h('div', { class: 'jn-rev', 'aria-live': 'polite' }), yo = f.puestos[f.mios[0]].nombre, miSitio = (P) => P.findIndex((p) => p && p.tipo === 'persona' && p.nombre === yo);
  const negadas = new Set(f.rv && !ficha(f.rv) ? [f.rv] : []); // a las que ya se ha dicho que no
  let mia = null, nota = '', antes = '', vivo = true, crono = 0; // mia: la que se ha pedido desde aquí, { ficha, sala }
  const boton = (cls, t, fn) => { const b = h('button', { class: 'btn ' + cls, type: 'button' }, t); tap(b, () => { for (const x of el.querySelectorAll('button')) x.disabled = true; Promise.resolve(fn(b)).catch((e) => { if (!vivo) return; toast(deFallo(e), 3600); pinta(true); }); }); return b; };
  const suelta = () => { clearTimeout(crono); if (mia) { mirando.delete(mia.sala.codigo); mia.sala.cierra(); } mia = null; };
  const entra = (x) => { clearTimeout(crono); mirando.delete(x.sala.codigo); mia = null; if (vivo) alEntrar(x); else x.sala.cierra(); };
  // Si la han pedido más de una vez, vale la última, que solo llega al buzón: en la partida terminada no cabe más que la primera
  const pedida = () => { const g = fichas().find((x) => x.inv && x.inv.vieja === f.codigo), r = sala.revancha; return g ? { r: g.codigo, de: g.inv.de } : r && !sala.mia(r) ? r : null; };
  async function acepto() {
    const r = pedida(), s = await entraSala(r.r); if (!s) throw falla('quitada');
    const g = ficha(r.r), i = miSitio(s.cab.puestos);
    if (g && !g.inv) { entra({ ficha: g, sala: s }); return; } // ya se había aceptado, en otro dispositivo
    entra(await acepta({ codigo: r.r, inv: (g && g.inv) || { i, de: quienPide(r), rev: 1, vieja: f.codigo } }, { sala: s, sabe }));
  }
  async function digoQueNo() { const r = pedida(), s = await entraSala(r.r, { ultima: true }), g = ficha(r.r); if (s) await rechaza(g && g.inv ? g : { codigo: r.r, inv: { i: miSitio(s.cab.puestos), de: quienPide(r), rev: 1 } }); negadas.add(r.r); apunta(f, { rv: r.r }); pinta(true); }
  async function pido(b) {
    b.textContent = 'Avisando…'; nota = '';
    const x = nueva(), hecha = await crea(x, miSitio(x.puestos), f.codigo);
    const cod = sala.revancha ? (sala.mia(sala.revancha) ? hecha.sala.codigo : sala.revancha.r) : await sala.pideRevancha(hecha.sala.codigo, `${yo} quiere la revancha`, yo);
    if (cod !== hecha.sala.codigo) { deja(hecha.sala.codigo); hecha.sala.cierra(); await acepto(); return; } // alguien la ha pedido a la vez: se entra en la suya
    olvida(f.codigo); mia = hecha; antes = ''; mirando.add(hecha.sala.codigo);
    if (!vivo) { suelta(); return; }
    hecha.sala.escucha(() => pinta()); hecha.avisados.then(() => pinta(true)); pinta(true);
  }
  function pinta(entera = false) {
    if (!vivo) return;
    const r = pedida(), l = mia ? gente(mia.ficha.puestos).filter((i) => !mia.ficha.mios.includes(i)) : [];
    const van = l.map((i) => (mia.sala.sitios[i] ? 'si' : mia.sala.ausente(i) ? 'no' : '')), clave = [mia && mia.sala.codigo, r && r.r, negadas.size, nota, ...van].join();
    if (!entera && clave === antes) return; antes = clave;
    if (mia) {
      conoce(mia.sala, mia.ficha.mios); const de = (q) => l.filter((_, k) => van[k] === q), no = de('no'), si = de('si'), faltan = de('');
      if (no.length === l.length) { nota = `${nombres(f2(), no)} ahora no ${puede(no)}.`; olvida(mia.ficha.codigo); suelta(); pinta(true); return; }
      el.replaceChildren(h('p', { class: 'jn-quiere' }, !faltan.length ? '¡Revancha aceptada!' : 'Revancha pedida'),
        h('ul', { class: 'jn-quien' }, ...l.map((i, k) => h('li', { class: van[k] }, h('b', {}, mia.ficha.puestos[i].nombre), h('span', {}, van[k] === 'si' ? 'Acepta' : van[k] === 'no' ? 'Ahora no puede' : 'Sin contestar')))),
        ...(faltan.length ? [h('p', { class: 'du-note' }, `En cuanto ${faltan.length > 1 ? 'contesten' : 'conteste'}, empezáis. También puedes salir y seguir con otra cosa: te avisamos.`), boton('sec', 'Empezar sin esperar', () => entra(mia))] : []));
      if (!faltan.length && si.length) { clearTimeout(crono); const x = mia; crono = setTimeout(() => entra(x), 1100); }
    } else if (r && !negadas.has(r.r)) {
      el.replaceChildren(h('p', { class: 'jn-quiere' }, `${quienPide(r)} quiere la revancha`), h('div', { class: 'jn-dos' }, boton('sec', 'Ahora no', digoQueNo), boton('', 'Aceptar', acepto)));
      pop(el);
    } else if (r) el.replaceChildren(h('p', { class: 'du-note' }, `Le has dicho a ${quienPide(r)} que ahora no.`), boton('sec', 'Al final sí: jugar la revancha', acepto));
    else el.replaceChildren(...(nota ? [h('p', { class: 'jn-quiere no' }, nota)] : []), boton('', nota ? 'Pedir la revancha otra vez' : 'Pedir la revancha', pido));
    alCambiar();
  }
  const f2 = () => mia.ficha;
  pinta(); vistas.add({ el, pinta });
  return { el, mira: () => pinta(), quita: () => { vivo = false; suelta(); } };
}

// Recién creada: a quién se ha avisado y quién ha entrado, en directo. El código solo sale en grande si hace falta: con quien ya se ha
// jugado, la invitación llega sola. alSeguir: lo que hace «Empezar». alQuitar: si nadie puede y se quita
export function hojaEspera(f, sala, avisados, alSeguir, alQuitar = () => {}) {
  const box = h('div', { class: 'in jn', role: 'dialog', 'aria-label': 'Esperando a los demás' }), otros = gente(f.puestos).filter((i) => !f.mios.includes(i));
  let antes = '', listo = 0, c = 0, avis = null;
  const cierra = () => { clearInterval(c); clearTimeout(listo); }, sigue = () => { cierra(); hideSheet(); alSeguir(); };
  const pinta = () => {
    const como = (i) => (sala.sitios[i] ? 'si' : sala.ausente(i) ? 'no' : !avis ? 'va' : avis.includes(i) ? 'avis' : 'cod'), l = otros.map(como), clave = l.join();
    if (clave === antes) return; antes = clave; conoce(sala, f.mios);
    const de = (...q) => otros.filter((_, k) => q.includes(l[k])), cod = de('cod', 'va').filter((i) => !buzonesDe(f.puestos[i].nombre).length || l[otros.indexOf(i)] === 'cod'), faltan = de('avis', 'va', 'cod'), no = de('no'), nadie = no.length === otros.length;
    const manda = h('button', { class: 'btn' + (cod.length ? '' : ' sec mt'), type: 'button' }, cod.length ? 'Enviar el código' : 'Mandarle también un mensaje'), va = h('button', { class: 'btn' + (cod.length ? ' sec mt' : ''), type: 'button', 'data-back': true }, nadie ? 'Dejarla en la lista' : 'Empezar a jugar');
    const fuera = h('button', { class: 'btn sec mt', type: 'button' }, 'Quitar la partida');
    tap(manda, () => invita(f)); tap(va, sigue); tap(fuera, () => { cierra(); hideSheet(); alQuitar(); });
    const tit = nadie ? `${nombres(f, no)} ahora no ${puede(no)}` : !faltan.length ? '¡Ya estáis!' : cod.length ? 'Código de la partida' : `Esperando a ${nombres(f, faltan)}`;
    const txt = nadie ? `Si ${no.length > 1 ? 'cambian' : 'cambia'} de idea, ${puede(no)} entrar con el código ${separa(f.codigo)} mientras tengas la partida en tu lista.` : !faltan.length ? '' : cod.length ? `${nombres(f, cod)} ${cod.length > 1 ? 'lo escriben en su NurIA' : 'lo escribe en su NurIA'}, en Juegos, «De mesa», «Tengo un código». Es solo la primera vez: las siguientes, le${cod.length > 1 ? 's' : ''} llega la invitación.` : `Le${faltan.length > 1 ? 's' : ''} sale la invitación en su NurIA, y puede${faltan.length > 1 ? 'n' : ''} aceptarla o no.`;
    box.replaceChildren(h('h3', {}, tit), ...(cod.length && !nadie ? [h('div', { class: 'jn-cod', 'aria-label': [...f.codigo].join(' ') }, ...[...f.codigo].map((x) => h('span', {}, x)))] : []),
      ...(txt ? [h('p', { class: 'ex' }, txt, faltan.length ? ' Puedes empezar sin esperar.' : null)] : []),
      h('ul', { class: 'jn-quien' }, ...f.puestos.flatMap((p, i) => { if (!p) return []; const x = p.tipo !== 'persona' || f.mios.includes(i) ? 'si' : como(i); return [h('li', { class: x }, h('b', {}, p.nombre), h('span', {}, p.tipo !== 'persona' ? 'Lo mueve la app' : f.mios.includes(i) ? 'Tú' : { si: 'Ya está', no: 'Ahora no puede', va: 'Avisando…', avis: 'Invitación enviada', cod: 'Falta por entrar' }[x]))]; })),
      ...(nadie ? [fuera, va] : cod.length ? [manda, va] : faltan.length ? [va, manda, h('p', { class: 'jn-mini' }, `Código, por si hace falta: ${separa(f.codigo)}`)] : [va]));
    if (nadie) { fuera.className = 'btn'; va.className = 'btn sec mt'; }
    if (!faltan.length && !nadie && !listo) listo = setTimeout(() => { if (box.isConnected) sigue(); }, 1400); // ya están todos: empieza sola
  };
  pinta(); avisados.then((l) => { avis = l; if (box.isConnected) pinta(); });
  c = setInterval(() => { if (!box.isConnected) { cierra(); return; } if (!document.hidden) sala.mira().then(pinta, () => {}); }, 3000);
  openSheet(box);
  return () => box.isConnected && (pinta(), true); // ha llegado algo. false: ya se ha cerrado
}
// Mientras se juega, quien faltaba dice que no y no queda nadie más: se quita la partida o se deja por si cambia de idea
export function hojaSola(f, quienes, n, alQuitar) {
  const ya = h('button', { class: 'btn', type: 'button' }, 'Quitar la partida'), no = h('button', { class: 'btn sec mt', type: 'button', 'data-back': true }, 'Dejarla en la lista'); tap(ya, () => { hideSheet(); alQuitar(); }); tap(no, hideSheet);
  openSheet(h('div', { class: 'in jn' }, h('h3', {}, `${quienes} ahora no ${n > 1 ? 'pueden' : 'puede'}`), h('p', { class: 'ex' }, `Puedes quitar la partida, o dejarla en tu lista por si ${n > 1 ? 'cambian' : 'cambia'} de idea: ${n > 1 ? 'pueden' : 'puede'} entrar con el código ${separa(f.codigo)}.`), ya, no));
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
      if (sala.cab.modo === 'buzon') { mal.textContent = 'No hay ninguna partida con ese código. Míralo otra vez.'; return; }
      if (sala.cab.modo === 'union') { mal.textContent = 'Ese código no es de una partida: es para unir dos dispositivos. Se escribe en Ajustes, en «Tus dispositivos».'; return; }
      const s = sabe(sala.cab.juego, sala.cab.sv, sala.cab.opts);
      if (s !== true) { mal.textContent = s; return; }
      if (suya && !suya.inv) { hideSheet(); alEntrar(suya, sala); return; }
      if (suya) { const x = await acepta(suya, { sala, sabe }); hideSheet(); alEntrar(x.ficha, x.sala); return; } // ya le habían invitado: se sabe quién es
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
  const personas = gente(cab.puestos).filter((i) => sala.ausente(i) !== 'sale'), libres = personas.filter((i) => !sala.sitios[i]), n = cab.puestos.filter(Boolean).length;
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
const pideAlgo = (f) => !!f.inv || !!f.rev;
export const meToca = (f) => pideAlgo(f) || (f.t >= 0 && f.mios.includes(f.t));
const fuera = (f, k) => (f[k] && f[k].length ? f[k] : null);
export const nadieMas = (f) => { const l = gente(f.puestos).filter((i) => !f.mios.includes(i)); return !!fuera(f, 'no') && l.every((i) => f.no.includes(i)); };
const estado = (f) => (f.inv ? 'Contestar' : f.rev ? 'Revancha' : f.cola && f.cola.length ? 'Sin enviar' : f.t < 0 ? 'Terminada' : nadieMas(f) ? 'No puede' : meToca(f) ? 'Te toca' : 'En espera');
const detalle = (f) => (f.inv ? (f.inv.rev ? 'Quiere la revancha' : 'Te invita a jugar') : f.cola && f.cola.length ? 'Ábrela con conexión para mandar tu jugada' : f.t < 0 ? f.d : nadieMas(f) ? `${nombres(f, f.no)} ha dicho que ahora no` : fuera(f, 'falta') ? `${nombres(f, f.falta)} no ${f.falta.length > 1 ? 'han' : 'ha'} entrado todavía` : meToca(f) ? f.d : f.puestos[f.t].tipo !== 'persona' ? 'Juega un vecino' : [...(f.no || []), ...(f.sale || [])].includes(f.t) ? `Juega la app, por ${f.puestos[f.t].nombre}` : `Le toca a ${f.puestos[f.t].nombre}`);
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
        if (f.inv) { if (!s.sitios[f.inv.i] && !s.ausente(f.inv.i) && !s.ausente(s.cab.creador)) return false; const g = ficha(f.codigo); if (g && g.inv) olvida(f.codigo); return true; } // ya se ha contestado en otro sitio, o la han quitado
        if (dejada(s, f)) { olvida(f.codigo); return true; }
        conoce(s, f.mios);
        const c = f.cola || [];
        if (c.length) { // jugadas que se quedaron sin mandar: salen ahora, si nadie ha movido entre tanto
          if (c[0].k === s.jugadas.length) for (const x of c) await s.envia(x.k, x.i, x.j, x.m);
          const g = ficha(f.codigo); if (g) guarda({ ...g, cola: [] });
        }
        // Alguien pide la revancha: pasa a ser una invitación, como las que llegan al buzón
        const rev = s.revancha && !s.mia(s.revancha) && f.rv !== s.revancha.r ? s.revancha : null;
        if (rev) {
          const n = await entraSala(rev.r, { ultima: true }), yo = f.puestos[f.mios[0]].nombre, i = n ? n.cab.puestos.findIndex((p) => p && p.tipo === 'persona' && p.nombre === yo) : -1;
          if (i >= 0) await recibe({ c: rev.r, i, de: quienPide(rev), b: (n.sitios[n.cab.creador] || {}).b, rev: 1, vieja: f.codigo });
          const g = ficha(f.codigo); if (g) guarda({ ...g, rv: rev.r, rev: false }); return true;
        }
        const x = s.revancha || s.jugadas[s.jugadas.length - 1], n = { t: x ? x.t : s.cab.t, d: x && !x.r ? x.d : f.d, ...como(s, f) }, g = ficha(f.codigo);
        if (g && n.t < 0 && s.hora < Date.now() - ACABADA) { olvida(f.codigo); return true; }
        if (!g || (!g.rev && n.t === g.t && n.d === g.d && ['falta', 'no', 'sale'].every((k) => String(n[k]) === String(g[k] || [])))) return c.length > 0;
        guarda({ ...g, ...n, rev: false, hora: s.hora || g.hora }); return true;
      } catch (e) { return false; } // sin conexión: se queda lo que se sabía
    }));
    return r.some(Boolean);
  })().finally(() => { preguntando = null; }));
}
// Quién falta por entrar, quién ha dicho que no y quién la ha dejado
export function como(s, f) { const l = gente(f.puestos).filter((i) => !f.mios.includes(i)), q = l.map((i) => s.ausente(i)); return { falta: l.filter((i, k) => !s.sitios[i] && !q[k]), no: l.filter((_, k) => q[k] === 'no'), sale: l.filter((_, k) => q[k] === 'sale') }; }
// Para Inicio: a qué hay que contestar, o con quién y en qué juego toca, o null
export function teToca() {
  const l = fichas().filter(meToca), inv = l.filter((f) => f.inv), f = inv[0] || l[0];
  if (!f) return null;
  if (inv.length) return { ficha: inv.length === 1 ? f : null, inv: inv.length === 1, texto: inv.length > 1 ? `Tienes ${inv.length} invitaciones para jugar` : `${titulo(f)}: ${f.nombre}` };
  return { ficha: l.length === 1 ? f : null, texto: l.length > 1 ? `Te toca en ${l.length} partidas` : f.rev ? f.d : `Te toca en ${f.el}, con ${con(f)}` };
}
// Se pone al día al enseñarlo, al volver a la app y cuando llega un aviso (refresca), mientras siga en pantalla
const vistas = new Set();
export const refresca = () => { for (const v of [...vistas]) if (v.el.isConnected) v.pinta(); else vistas.delete(v); };
function vigila(el, pinta) {
  const mira = () => alDia().then((si) => { if (si && el.isConnected) pinta(); });
  const vuelve = () => { if (!el.isConnected) { document.removeEventListener('visibilitychange', vuelve); return; } if (!document.hidden) mira(); };
  pinta(); mira(); document.addEventListener('visibilitychange', vuelve); vistas.add({ el, pinta });
  return el;
}
// Aviso de Inicio: una línea con «Jugar», que solo sale cuando toca. Una invitación se contesta ahí mismo: contestar(f, si). Con
// varias partidas, lleva a la lista (alVer)
export function aviso(alAbrir, alVer, contestar) {
  const el = h('div', { class: 'jn-aviso', role: 'status', hidden: true });
  return vigila(el, () => {
    const t = hayNube() ? teToca() : null; el.hidden = !t; el.classList.toggle('inv', !!t && !!t.inv); if (!t) return;
    if (t.inv) {
      const si = h('button', { class: 'btn', type: 'button' }, 'Aceptar'), no = h('button', { class: 'btn sec', type: 'button' }, 'Ahora no'); tap(si, () => contestar(t.ficha, true)); tap(no, () => contestar(t.ficha, false));
      el.replaceChildren(h('b', {}, t.texto), h('span', { class: 'jn-dos' }, no, si)); return;
    }
    const b = h('button', { class: 'btn', type: 'button' }, t.ficha ? 'Jugar' : 'Ver'); tap(b, () => (t.ficha ? alAbrir(t.ficha) : alVer()));
    el.replaceChildren(h('b', {}, t.texto), b);
  });
}
// En la lista, por lo que hay que hacer con cada una
const GRUPOS = [['Por contestar', pideAlgo], ['Te toca a ti', meToca], ['Esperando a los demás', (f) => f.t >= 0], ['Terminadas', () => true]];
const enGrupos = () => { let l = fichas(); return GRUPOS.map(([t, si]) => { const g = l.filter(si); l = l.filter((f) => !si(f)); return [t, g]; }).filter(([, g]) => g.length); };
const enOrden = () => enGrupos().flatMap(([, g]) => g);
// Lista de partidas, con «Tengo un código». Sin ninguna, solo queda esa fila. alEntrar: abre la hoja del código
export function lista(alAbrir, alEntrar) {
  const el = h('div', { class: 'jn-lista' });
  const fila = (cls, titulo, sub, valor, f) => { const b = h('button', { class: 'lrow nav ' + cls, type: 'button' }, h('span', { class: 'lt' }, h('b', {}, titulo), sub ? h('small', {}, sub) : null), valor ? h('span', { class: 'lv' }, valor) : null, h('span', { class: 'chev', html: ICON.chev })); tap(b, f); return b; };
  const pinta = () => {
    const G = enGrupos(), quita = G.length ? h('button', { class: 'pillbtn', type: 'button' }, 'Quitar') : null; if (quita) tap(quita, () => hojaQuitar(refresca));
    el.replaceChildren(...(G.length ? [h('div', { class: 'jn-cab' }, h('h3', { class: 'lhead' }, 'Partidas a distancia'), quita)] : []),
      h('div', { class: 'list' }, ...G.flatMap(([t, l]) => [G.length > 1 ? h('h4', { class: 'jn-g' }, t) : null, ...l.map((f) => fila(meToca(f) ? 'jn-toca' : '', `${f.nombre}, con ${f.inv ? f.inv.de : con(f)}`, detalle(f), estado(f), () => alAbrir(f)))].filter(Boolean)),
        fila('', 'Tengo un código', G.length ? '' : 'Para jugar con quien está en otro dispositivo', '', alEntrar)));
  };
  return vigila(el, pinta);
}
// Quitar partidas de la lista de este dispositivo: se marcan y se quitan todas a la vez. Los demás siguen sin esperar a quien se va
function hojaQuitar(hecho) {
  const l = enOrden(), una = l.length === 1, marcadas = new Set(una ? [l[0].codigo] : []), acabadas = l.filter((f) => f.t < 0 && !pideAlgo(f));
  const filas = l.map((f) => {
    const b = h('button', { class: 'choice', type: 'button' }, h('span', { class: 'ct' }, h('b', {}, `${f.nombre}, con ${f.inv ? f.inv.de : con(f)}`), h('small', {}, `${f.inv ? detalle(f) : estado(f)}. Código ${separa(f.codigo)}`)), h('span', { class: 'ck', html: ICON.check }));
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
  tap(no, hideSheet); tap(ok, () => { const n = marcadas.size; deja(...marcadas); hideSheet(); hecho(); toast(n === 1 ? 'Partida quitada.' : `${n} partidas quitadas.`); });
  pinta();
  openSheet(h('div', { class: 'in jn jn-quitar', role: 'dialog', 'aria-label': 'Quitar partidas' }, h('h3', {}, una ? '¿Quitar esta partida?' : '¿Cuáles quieres quitar?'),
    h('p', { class: 'ex' }, una ? (l[0].inv ? `Le diremos a ${l[0].inv.de} que ahora no.` : l[0].t < 0 || nadieMas(l[0]) ? 'Desaparece de tu lista.' : 'Está sin acabar: si la quitas, no podrás volver a ella, y la app jugará en tu lugar para que los demás puedan terminarla.') : 'Marca todas las que quieras. En las que están sin acabar, la app jugará en tu lugar para que los demás puedan terminarlas.'),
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
    const n = turno >= 0 ? f.puestos[turno].nombre : '', falta = turno >= 0 && !mio && !bot && !sala.sitios[turno], no = falta && !!sala.ausente(turno), avis = falta && (f.avis || []).includes(turno);
    que = !enRed || turno < 0 || mio || bot ? '' : falta ? 'codigo' : 'avisa';
    texto.textContent = !enRed ? 'Sin conexión' : turno < 0 ? 'Partida terminada' : mio ? 'Te toca' : bot ? (f.puestos[turno].tipo === 'persona' ? `La app, por ${n}` : `Juega ${n}`) : no ? `${n} no puede` : avis ? `Esperando a ${n}` : falta ? `Falta ${n}` : `Le toca a ${n}`;
    boton.textContent = que === 'codigo' && !avis ? 'Código' : 'Avisar'; boton.setAttribute('aria-label', que === 'codigo' ? `Mandar a ${n} un mensaje con el código` : `Avisar a ${n} de que le toca`); boton.hidden = !que;
    texto.className = 'jn-est' + (!enRed ? ' mal' : mio ? ' mio' : '');
  };
  return { texto, boton, pon };
}
