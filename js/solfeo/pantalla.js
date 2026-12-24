// «Sala de música»: el curso y las partituras. Cada lección la hace andar clase.js y cada partitura, atril.js
import { h, tap, openSheet, hideSheet, toast, ICON } from '../ui.js';
import { LECCIONES, BLOQUES, leccion } from './lecciones.js';
import { clase, repaso } from './clase.js';
import { atril } from './atril.js';
import { normaliza } from './obra.js';
import { OBRAS } from './obras.js';
import { lista, xmlDe, guarda, nombra, quita, lo, pon } from './almacen.js';
import { pide, puede, descomprime } from './taller.js';
import { repasa } from './dudas.js';
import { falla, noVale, miraPdf, porQuePdf, queSirve, explica, enlace, pinta, pintaVarias } from './avisos.js';
import { confetti } from '../anim.js';

const dib = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MAS = dib('<path d="M6 12h12M12 6v12"/>'), PAPEL = dib('<path d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M11 16.2V10l3.5-1v5.8"/><circle cx="9.7" cy="16.3" r="1.3"/><circle cx="13.2" cy="15" r="1.3"/>');
const boton = (t, fn, cls = '') => tap(h('button', { class: 'btn ' + cls, type: 'button' }, t), fn, 300);
const una = (fn) => { try { return fn(); } catch (e) { console.warn('solfeo', e); return null; } };

export function pantalla(sub, ctx) {
  const [que, id] = sub.split('/');
  if (que === 'leccion') {
    const l = id === 'repaso' ? repaso(lo().lec) : leccion(id);
    if (l) return deClase(l, ctx);
  }
  if (que === 'obra') return deObra(id, ctx);
  return portada(ctx);
}

// Con conexión, deja guardado lo que hace falta para usarlo luego sin ella (en el ensayo, por ejemplo): son 6 MB, una sola vez.
// Con datos del móvil o con el ahorro de datos puesto, solo las obras, que no pesan; lo demás se guarda al usarlo
async function guardaTodo() {
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller || !navigator.onLine) return;
  const c = navigator.connection || {}, l = OBRAS.map((o) => `obras/${o.archivo}`);
  if (!c.saveData && c.type !== 'cellular') l.push('verovio-1', 'coro-1', 'piano-1', 'lector-1');
  for (const n of l) { const u = `musica/solfeo/${n}.bin`; try { if (!await caches.match(u)) await fetch(u); } catch (e) { return; } }
}
// ---------------- Portada: aprender y partituras ----------------
function portada(ctx) {
  const { layout, appbar, pager, go } = ctx, st = lo();
  const w = layout({ bar: appbar({ title: 'Sala de música' }), tab: 'solfeo', cls: 'fill solfeo' });
  let vivo = true, misObras = null;
  const hechas = st.lec, sig = LECCIONES.find((l) => !hechas[l.id]), n = LECCIONES.filter((l) => hechas[l.id]).length;
  const p = pager(w, [['Aprender', aprender], ['Partituras', (x) => { misObras = x; partituras(x); }]], 'solfeo');

  function aprender(pg) {
    const rep = repaso(hechas);
    const cab = h('section', { class: 'sol-hero' }, h('h2', {}, sig ? (n ? 'Siguiente lección' : 'Empezar desde cero') : 'Curso terminado'), h('p', {}, sig ? `${sig.n}: ${sig.d.charAt(0).toLowerCase()}${sig.d.slice(1)}.` : 'Ya puedes seguir tu línea en una partitura. Repasa cuando quieras.'),
      h('div', { class: 'dots', 'aria-label': `${n} de ${LECCIONES.length} lecciones hechas` }, ...LECCIONES.map((l) => h('i', { class: hechas[l.id] ? 'on' : '' }))),
      h('div', { class: 'row' }, boton(sig ? (n ? 'Seguir' : 'Empezar') : 'Ir a las partituras', () => (sig ? go('solfeo/leccion/' + sig.id) : p.show(1, true))), rep ? boton('Repasar notas', () => go('solfeo/leccion/repaso'), 'claro') : null));
    pg.append(cab);
    for (const [b, nom] of BLOQUES) {
      const l = LECCIONES.filter((x) => x.b === b);
      pg.append(h('h3', { class: 'lhead' }, nom), h('div', { class: 'list' }, ...l.map((x) => {
        const i = LECCIONES.indexOf(x) + 1, ok = !!hechas[x.id];
        return tap(h('button', { class: 'lrow nav sol-lec' + (ok ? ' ok' : x === sig ? ' sig' : ''), type: 'button' }, h('span', { class: 'sol-num', html: ok ? ICON.check : String(i) }), h('span', { class: 'lt' }, h('b', {}, x.n), h('small', {}, x.d)), ok ? h('span', { class: 'sr' }, 'Hecha') : null, h('span', { class: 'chev', html: ICON.chev })), () => go('solfeo/leccion/' + x.id));
      })));
    }
  }

  async function partituras(pg) {
    const entra = h('input', { type: 'file', multiple: true, hidden: true, 'aria-hidden': 'true', tabindex: '-1' });
    entra.addEventListener('change', async () => { const l = [...entra.files]; entra.value = ''; if (l.length) await anyade(l, { go, al: () => { if (vivo) partituras(pg); }, otra: elige }); });
    const elige = () => (puede() ? entra.click() : toast('Este móvil es demasiado antiguo para leer partituras.', 4000));
    const mias = await lista(); if (!vivo) return;
    const fila = (f, propia) => tap(h('button', { class: 'lrow nav', type: 'button' }, h('span', { class: 'lic ' + (propia ? '' : 'gold'), html: PAPEL }), h('span', { class: 'lt' }, h('b', {}, f.titulo), h('small', {}, propia ? [f.autor, f.voces].filter(Boolean).join(' · ') : f.autor)), h('span', { class: 'chev', html: ICON.chev })), () => go('solfeo/obra/' + f.id));
    pg.replaceChildren(
      h('section', { class: 'card sol-sube' }, h('b', {}, 'Ensaya con tus partituras'), h('p', {}, 'Oirás tu voz por encima de las demás y verás qué nota suena.'), queSirve(), boton('Añadir una partitura', elige), enlace('¿Cómo sé si me sirve?', explica), entra),
      ...(mias.length ? [h('h3', { class: 'lhead' }, 'Tus partituras'), h('div', { class: 'list' }, ...mias.map((f) => fila(f, true)))] : []),
      h('h3', { class: 'lhead' }, 'Para empezar'), h('div', { class: 'list' }, ...OBRAS.map((f) => fila(f, false))),
      h('p', { class: 'sol-nota' }, 'Las que añades se guardan solo en este aparato: no se envían a ningún sitio y no van en la copia de seguridad.'));
  }
  setTimeout(guardaTodo, 1500);
  return () => { vivo = false; };
}

// ---------------- Añadir ----------------
const limpio = (t) => { // «ADESTE ADESTE FIDELES FIDELES»: el título sale a veces dos veces, y a gritos
  t = String(t || '').replace(/\s+/g, ' ').trim(); if (!t || /music21|untitled|sin t[ií]tulo|\.(mxl|xml|musicxml|pdf|mscz)$/i.test(t)) return '';
  t = t.split(' ').filter((x, i, l) => x.toLowerCase() !== (l[i - 1] || '').toLowerCase()).join(' ');
  return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
};
const deArchivo = (n) => { const t = n.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim(); return t.charAt(0).toUpperCase() + (t === t.toUpperCase() ? t.slice(1).toLowerCase() : t.slice(1)); };
const nuevoId = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
const resumen = (o) => { const n = o.voces.filter((v) => v.clase !== 'piano').length; return `${n} ${n === 1 ? 'voz' : 'voces'}${o.voces.some((v) => v.clase === 'piano') ? ' y piano' : ''}`; };

// Devuelve [{ titulo, autor, xml, huecos, dudas, o }] o lanza el motivo por el que no se puede (avisos.js)
async function abreArchivo(a) {
  const cab = String.fromCharCode(...new Uint8Array(await a.slice(0, 8).arrayBuffer())), no = cab.includes('%PDF') && a.size <= 80e6 ? '' : noVale(a, cab);
  if (no) throw falla(no);
  const b = await a.arrayBuffer();
  const una1 = (xml, huecos = [], t = '') => { let o; try { o = normaliza(xml); } catch (e) { throw falla(e.message === 'vacia' ? 'sinNotas' : 'otro'); } return { titulo: t || limpio(o.titulo) || deArchivo(a.name), autor: limpio(o.autor).replace(/[\s,;:.·-]+$/, ''), xml, huecos, o }; };
  if (cab.includes('%PDF')) {
    const ve = miraPdf(b); if (ve.escaneo) throw falla('escaneo');
    let r; try { r = await pide('pdf', { bytes: b }, [b]); } catch (e) { throw falla(e.message === 'red' || /fetch|network/i.test(e.message) ? 'red' : 'raro'); }
    if (r.no) throw falla(porQuePdf(r.no, ve));
    const huecos = [...new Set(r.huecos)]; if (r.huecos.length > r.partes * 0.5 || huecos.length > r.compases * 0.5) throw falla('medias');
    const q = una(() => repasa(r.xml, r.sospechas)) || { xml: r.xml, dudas: [] };
    return [{ ...una1(q.xml, huecos), dudas: q.dudas.filter((c) => !huecos.includes(c)), dePdf: true }];
  }
  if (cab.startsWith('PK')) {
    const { abre } = await import('../zip.js'); let m; try { m = await abre(new Blob([b])); } catch (e) { throw falla('roto'); }
    const hay = (r) => [...m.keys()].find((k) => r.test(k)), x = [...m.keys()].find((k) => /\.(xml|musicxml)$/i.test(k) && !/META-INF|container\.xml$/i.test(k));
    if (hay(/\.mscx$/i)) throw falla('programa'); if (hay(/^(word|ppt|xl)\/|^content\.xml$/)) throw falla('documento'); if (!x) throw falla('otro');
    return [una1(await texto(await m.get(x).arrayBuffer()))];
  }
  const t = await texto(b);
  if (/^\s*\{/.test(t)) { // varias ya leídas, en un solo archivo
    let j; try { j = JSON.parse(t); } catch (e) { throw falla('roto'); }
    if (j.app !== 'nuria' || j.tipo !== 'partituras' || !Array.isArray(j.obras)) throw falla('otro');
    return j.obras.map((x) => ({ ...una1(x.xml, x.huecos || [], x.titulo), dudas: x.dudas || [], autor: x.autor || '', titulo: x.titulo }));
  }
  if (/^(\uFEFF)?\s*</.test(t)) return [una1(t)];
  throw falla('otro');
}
const texto = async (b) => { const u = new Uint8Array(b); return new TextDecoder(u[0] === 0xFF && u[1] === 0xFE ? 'utf-16le' : u[0] === 0xFE && u[1] === 0xFF ? 'utf-16be' : 'utf-8').decode(b); };

async function anyade(archivos, { go, al, otra }) {
  const caja = h('div', { class: 'in sol-lee', role: 'dialog', 'aria-label': 'Leyendo' }, h('div', { class: 'at-carga' }, h('i'), h('span', {}, archivos.length > 1 ? 'Leyendo las partituras…' : 'Leyendo la partitura…')), h('p', { class: 'ex' }, 'La primera vez tarda un poco más.'));
  openSheet(caja, { modal: true }); const mia = () => caja.isConnected;
  const bien = [], mal = [];
  for (const a of archivos) try { bien.push(...await abreArchivo(a)); } catch (e) { if (!e.motivo) console.warn('partitura', e); mal.push([a.name, e]); }
  if (!mia()) { if (!bien.length) return; }
  const t0 = Date.now(); // las que llegan juntas se quedan en su orden
  const guardar = async (x) => { const f = { id: nuevoId(), titulo: x.titulo, autor: x.autor, voces: resumen(x.o), huecos: x.huecos, dudas: x.dudas || [], t: t0 - bien.indexOf(x) }; await guarda(f, x.xml); return f; };
  const listo = (t = 'Entendido') => tap(h('button', { class: 'btn', type: 'button', 'data-back': true }, t), hideSheet);
  try {
    if (bien.length === 1 && !mal.length) {
      const x = bien[0], t = h('input', { class: 'mio-inp', type: 'text', value: x.titulo, maxlength: '80', 'aria-label': 'Título', autocomplete: 'off', enterkeyhint: 'done' });
      const alto = x.o.voces.find((v) => v.clase === lo().voz), N = x.o.compases.length, nh = x.huecos.length, nd = (x.dudas || []).length;
      const abrir = boton('Abrirla', async () => { x.titulo = t.value.trim() || x.titulo; try { const f = await guardar(x); hideSheet(); al(); go('solfeo/obra/' + f.id); } catch (e) { toast('No hay sitio en el móvil para guardarla.', 4000); } });
      caja.replaceChildren(...[h('h3', {}, 'Ya la he leído'), t, h('p', { class: 'ex' }, `Tiene ${x.o.voces.map((v) => v.nombre.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1')}, en ${N} compases. ${alto ? `Sonará destacada la voz de ${alto.nombre.toLowerCase()}.` : 'Dentro podrás elegir cuál es tu voz.'}${nh ? ` En ${nh} ${nh === 1 ? 'compás' : 'compases'} hay algo que no he sabido leer.` : ''}`), x.dePdf ? h('p', { class: 'ex' }, `${nd ? `En ${nd === 1 ? 'un compás' : nd + ' compases'} tengo dudas: dentro ${nd === 1 ? 'lo verás en un recuadro' : 'los verás en un recuadro'}. ` : ''}La primera vez, síguela con el papel delante: al leer un PDF se me puede escapar algo.`) : null, abrir, tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'No guardarla'), hideSheet)].filter(Boolean));
      return;
    }
    if (mal.length === 1 && !bien.length) { pinta(caja, mal[0][1], otra); return; }
    for (const x of bien) await guardar(x);
    al();
    caja.replaceChildren(h('h3', {}, bien.length ? `${bien.length === 1 ? 'Una partitura añadida' : bien.length + ' partituras añadidas'}` : 'No he podido leerlas'),
      ...(mal.length && bien.length ? [h('p', { class: 'ex' }, mal.length === 1 ? 'Esta no he podido leerla:' : 'Estas no he podido leerlas:')] : []), ...(mal.length ? pintaVarias(mal) : []), listo());
  } catch (e) { caja.replaceChildren(h('h3', {}, 'No se ha podido guardar'), h('p', { class: 'ex' }, 'Puede que no quede sitio en el móvil.'), listo()); }
}

// ---------------- Una partitura ----------------
function deObra(id, ctx) {
  const { go } = ctx; let sal = null, fuera = false;
  const volver = () => go('solfeo');
  (async () => {
    const serie = OBRAS.find((o) => o.id === id); let ficha = serie, xml = null;
    try {
      if (!puede()) throw new Error('viejo');
      if (serie) { ficha = { ...serie, voz: (lo().obras || {})[id] }; xml = await descomprime(`musica/solfeo/obras/${serie.archivo}.bin`); }
      else { ficha = (await lista()).find((f) => f.id === id); if (ficha) xml = await xmlDe(id); }
      if (fuera) return; if (!xml) { go('solfeo'); return; }
      const antes = ficha.voz;
      sal = atril({ ...ctx, volver, ficha, xml, huecos: ficha.huecos || [], dudas: ficha.dudas || [], sinDudas: () => { ficha.dudas = []; nombra(ficha).catch(() => {}); }, quita: serie ? null : () => pregunta(ficha, volver) });
      // La voz elegida se recuerda para cada obra
      const s = sal; sal = () => { s(); if (ficha.voz === antes) return; if (serie) pon({ obras: { ...(lo().obras || {}), [id]: ficha.voz } }); else nombra(ficha).catch(() => {}); };
    } catch (e) {
      if (fuera) return; console.warn('partitura', e);
      const w = ctx.layout({ bar: ctx.appbar({ title: (ficha && ficha.titulo) || 'Partitura', back: volver }) });
      w.append(h('div', { class: 'card' }, h('p', {}, e.message === 'viejo' ? 'Este móvil es demasiado antiguo para mostrar partituras.' : 'La primera vez hace falta conexión para abrirla. Después funciona sin ella.'), boton('Volver', volver)));
    }
  })();
  return () => { fuera = true; if (sal) una(sal); };
}
function pregunta(ficha, volver) {
  const no = tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Dejarla'), hideSheet);
  openSheet(h('div', { class: 'in' }, h('h3', {}, '¿Borrar esta partitura?'), h('p', { class: 'ex' }, `«${ficha.titulo}» se borrará de este aparato. El archivo original no se toca.`), boton('Borrarla', async () => { hideSheet(); await quita(ficha.id).catch(() => {}); volver(); }), no));
}

// ---------------- Una lección ----------------
function deClase(l, ctx) {
  const { go } = ctx;
  return clase(ctx, l, { salir: () => go('solfeo'), fin: (r, pinta, { boton: b, pie }) => {
    const nueva = l.id !== 'repaso' && !lo().lec[l.id];
    if (l.id !== 'repaso') pon({ lec: { ...lo().lec, [l.id]: Math.max(1, lo().lec[l.id] || 0, Math.round(100 * r.bien / Math.max(1, r.de))) } });
    const i = LECCIONES.indexOf(l), sig = i >= 0 ? LECCIONES[i + 1] : null, n = LECCIONES.filter((x) => lo().lec[x.id]).length;
    pinta(h('div', { class: 'sol-fin' }, h('span', { class: 'sol-sello', html: ICON.check }), h('h2', {}, l.id === 'repaso' ? 'Repaso hecho' : sig || n < LECCIONES.length ? 'Lección hecha' : 'Has terminado el curso'),
      h('p', { class: 'sol-x' }, `${r.de ? `Has acertado ${r.bien} de ${r.de} a la primera. ` : ''}${sig ? `La siguiente es «${sig.n}».` : l.obra ? 'Ahora, esa misma obra entera, con las cuatro voces.' : ''}`)), h('div', { class: 'grow' }),
      pie(l.obra ? b('Abrir la partitura', () => go('solfeo/obra/' + l.obra)) : sig ? b('Siguiente lección', () => go('solfeo/leccion/' + sig.id)) : null, b(l.id === 'repaso' ? 'Terminar' : 'Dejarlo por hoy', () => go('solfeo'), l.id === 'repaso' ? '' : 'ghost')));
    if (nueva) confetti(30);
  } });
}
