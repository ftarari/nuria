// «Karaoke»: la lista de canciones y lo que hace falta para cantar cada una. El escenario está en canta.js; las canciones de Nuria, en
// propias.js y mias.js. Se entra desde el piano bar del pueblo y desde la Sala de música.
import { h, tap, ICON } from '../ui.js';
import { CANCIONES, GRUPOS, cancion, desarrolla } from './canciones.js';
import { tocadora } from './banda.js';
import { canta, mando, prefs, recuerda, deCancion, recuerdaDe } from './canta.js';
import { micro, puede, nombreDe } from './micro.js';
import { dibujo } from './dibujos.js';
import { screen, end } from '../sonido.js';
import * as M from './mias.js';

export function pantalla(sub, ctx) {
  // De noche: el fondo y la barra de arriba del móvil se oscurecen mientras se está aquí
  const r = document.documentElement, meta = document.querySelector('meta[name=theme-color]'), antes = meta && meta.content; r.classList.add('kar-open'); if (meta) meta.content = '#120F2E';
  const [que, id] = sub.split('/'), c = cancion(que), sal = c ? deSerie(c, ctx) : que === 'm' && id ? M.mia(id, ctx) : lista(ctx);
  return () => { r.classList.remove('kar-open'); if (meta) meta.content = antes; if (sal) sal(); };
}

// ---------------- La lista ----------------
function lista(ctx) {
  const { layout, appbar, pager, go, vuelta } = ctx, w = layout({ bar: appbar({ title: 'Karaoke', back: () => go(vuelta) }), cls: 'fill kl' }); let sal = null; screen(true);
  const ficha = (c) => tap(h('button', { class: 'kl-c', type: 'button', 'data-g': c.grupo }, h('span', { class: 'kl-d', html: dibujo(c.dibujo) }), h('span', { class: 'kl-t' }, h('b', {}, c.titulo), h('small', {}, [c.obra && !c.titulo.includes(c.obra) ? c.obra : c.de.split(' · ')[0], c.idioma].filter(Boolean).join(' · ')))), () => go('karaoke/' + c.id));
  const serie = (x) => x.append(...GRUPOS.flatMap(([g, t]) => [h('h2', { class: 'kl-h' }, t), h('div', { class: 'kl-l' }, ...CANCIONES.filter((c) => c.grupo === g).map(ficha))]));
  M.hay().then((si) => { if (!w.isConnected) return; if (si) pager(w, [['Para cantar', serie], ['Las mías', (x) => { sal = M.lista(x, ctx); }]], 'karaoke'); else { const p = h('section', { class: 'page' }); serie(p); w.append(h('div', { class: 'pager' }, p)); } });
  return () => { if (sal) sal(); end(); };
}

// ---------------- Una canción de serie ----------------
function deSerie(c, ctx) {
  const d = desarrolla(c), p = prefs(), suyo = deCancion(c.id), f = tocadora(c, { tono: suyo.tono || 0, vel: suyo.vel || 1, vols: { banda: p.banda, guia: p.guia } }), canto = d.guia.filter((n) => n.canta);
  // Para cada tono, entre qué notas se mueve la voz
  const alto = (n) => (n >= 60 ? n >= 72 ? 'agudo' : 'central' : 'grave'), lo = Math.min(...canto.map((n) => n.n)) + c.base, hi = Math.max(...canto.map((n) => n.n)) + c.base;
  let sube = c.base + (suyo.tono || 0);
  // La cuenta atrás va con el pulso que se marca con el pie: ni muy deprisa ni muy despacio
  const seg = 60 / c.pulso, golpe = [c.compas, c.compas / 2, c.compas / 3, c.compas / 4].reduce((a, b) => (Math.abs(Math.log(b * seg / 0.7)) < Math.abs(Math.log(a * seg / 0.7)) ? b : a));
  const mic = puede() ? micro({ guia: canto, fuente: f, sube: () => sube, nombres: () => prefs().nombres }) : null;
  const versos = d.versos.map((v) => { const u = v.sil[v.sil.length - 1]; return { ...v, t: v.sil[0].t, d: u.t + u.d - v.sil[0].t }; });
  const porCiento = (x) => (x ? Math.round(x * 100) + ' %' : 'no suena');
  return canta(ctx, {
    id: c.id, titulo: c.titulo, de: c.de, idioma: c.idioma, marca: dibujo(c.dibujo), versos, golpe, fuente: f, mic, listo: f.carga, volver: () => ctx.go('karaoke'),
    tonoIni: suyo.tono || 0, alTono: (n) => { sube = c.base + n; recuerdaDe(c.id, { tono: n }); },
    tono: (n) => `De ${nombreDe(lo + n)} ${alto(lo + n)} a ${nombreDe(hi + n)} ${alto(hi + n)}`,
    mas: () => [mando('Acompañamiento', { min: 0, max: 1, paso: 0.01, valor: prefs().banda, dice: porCiento, al: (x) => { f.vol('banda', x); recuerda({ banda: x }); } }),
      mando('Melodía de guía', { min: 0, max: 1, paso: 0.01, valor: prefs().guia, dice: porCiento, al: (x) => { f.vol('guia', x); recuerda({ guia: x }); }, ayuda: 'Un instrumento que toca lo que hay que cantar. Cuando ya te la sepas, bájala.' })],
  });
}
