// «Instalar NurIA»: al abrir el enlace en el navegador del móvil se ofrece tenerla con su icono, como cualquier otra app.
// En Android lo hace el propio navegador (beforeinstallprompt); si aún no lo permite, y en el iPhone, se explican los pasos.
// Lo que se sabe se guarda en nuria.instalar = { no: no volver a ofrecerla sola, puesta: ya está instalada }. Es de cada móvil: no va en la copia de seguridad.
import { h, tap, toast, brandmark, openSheet, hideSheet } from './ui.js';
import { get, set } from './store.js';
import { enEste } from './util.js';

const UA = navigator.userAgent;
const ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const android = /Android/.test(UA);
// Navegadores que no dejan instalar: los que llevan dentro otras apps y, en el iPhone, los que no son Safari
const foreign = ios ? !/Version\/[\d.]+.*Safari\//.test(UA) || /CriOS|FxiOS|EdgiOS|OPT\/|OPiOS|GSA\/|DuckDuckGo/.test(UA) : /; wv\)|FBAN|FBAV|Instagram/.test(UA);
const isApp = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches);

const st = () => get('instalar', {});
const note = (x) => set('instalar', { ...st(), ...x });
let ask = null;     // el aviso de instalación que guarda el navegador; solo sirve una vez
const open = () => !!document.querySelector('.in.install');
let refresh = null; // la hoja abierta, para cambiarla si el aviso llega mientras se lee

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); ask = e;
  if (st().puesta) note({ puesta: false }); // la quitaron del móvil: se puede volver a poner
  if (refresh) refresh();
});
window.addEventListener('appinstalled', () => {
  ask = null; note({ puesta: true });
  if (open()) { refresh = null; hideSheet(); }
  toast(enEste('NurIA ya está instalada. Búscala entre las apps del móvil.'), 5000);
});

export const canInstall = () => !isApp() && !st().puesta && (ios || android || !!ask);

const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Compartir"><path d="M12 15V3.5M8.2 7L12 3.2 15.8 7M8 10.5H6.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H16"/></svg>';
const DOTS = '<svg viewBox="0 0 24 24" fill="currentColor" role="img" aria-label="tres puntos"><circle cx="12" cy="5.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="18.5" r="1.9"/></svg>';
const ic = (html) => h('span', { class: 'insic', html });
const steps = () => ios ? [
  ['Toca ', h('b', {}, 'Compartir'), ' ', ic(SHARE), ' abajo o en el menú que hay junto a la dirección.'],
  ['Baja por la lista y toca ', h('b', {}, '«Añadir a pantalla de inicio»'), '.'],
  ['Deja activado ', h('b', {}, '«Abrir como app web»'), ', si aparece, y toca ', h('b', {}, '«Añadir»'), '.'],
] : [
  ['Abre el menú ', ic(DOTS), ' del navegador.'],
  ['Toca ', h('b', {}, '«Instalar aplicación»'), ' o ', h('b', {}, '«Añadir a pantalla de inicio»'), '.'],
  ['Confirma con ', h('b', {}, '«Instalar»'), '.'],
];

// auto = la que sale sola al abrir el enlace; «Ahora no» hace que no vuelva a salir sola. despues(): se ha cerrado sin instalarla
export function installSheet({ go, auto = false, despues = () => {} } = {}) {
  let how = !auto; // desde Ajustes se va directamente a los pasos si el navegador no ofrece instalarla
  const box = h('div', { class: 'in install' });
  const shut = () => { refresh = null; hideSheet(); };
  const later = () => { note({ no: true }); shut(); if (auto) toast('Cuando quieras, está en Ajustes: «Instalar».', 3500); despues(); };
  const paint = () => {
    const kids = [h('div', { class: 'inshead' }, brandmark(54), h('div', {}, h('h3', {}, 'Instalar NurIA'), h('p', {}, enEste('Con su icono en el móvil, a pantalla completa y también sin conexión.'))))];
    let main = null;
    if (foreign) {
      kids.push(h('p', { class: 'ex' }, `Desde aquí no se puede. Copia la dirección y ábrela en ${ios ? 'Safari' : 'Chrome'}: allí te saldrá otra vez este aviso.`));
      main = h('button', { class: 'btn', type: 'button' }, 'Copiar la dirección');
      tap(main, async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname); toast('Dirección copiada.'); } catch (e) { toast(location.origin + location.pathname, 8000); } });
    } else if (ask || !how) {
      main = h('button', { class: 'btn', type: 'button' }, ask || !ios ? 'Instalar NurIA' : 'Ver cómo se instala');
      tap(main, async () => {
        if (!ask) { how = true; paint(); return; }
        const e = ask; ask = null; shut();
        try {
          await e.prompt(); const r = await e.userChoice;
          if (r.outcome === 'accepted') toast('Instalando… El icono tarda unos segundos en salir.', 4000); else { note({ no: true }); despues(); }
        } catch (err) { how = true; ask = null; installSheet({ go, despues }); }
      });
    } else {
      kids.push(h('ol', { class: 'inssteps' }, ...steps().map((x) => h('li', {}, h('span', {}, ...x)))));
      // En el iPhone la app instalada no ve lo que se ha guardado en Safari
      if (ios && go && Object.keys(get('days', {})).length) {
        const copy = h('button', { class: 'linkbtn', type: 'button' }, 'Hacer la copia');
        tap(copy, () => { shut(); go('ajustes/copia'); });
        kids.push(h('p', { class: 'insnote' }, 'Lo que llevas hecho aquí no pasa solo. Haz antes una copia de seguridad y recupérala en la app instalada. ', copy));
      }
    }
    const no = h('button', { class: 'btn ghost', type: 'button', 'data-back': true }, auto ? 'Ahora no' : 'Cerrar');
    tap(no, auto ? later : () => { shut(); despues(); });
    box.replaceChildren(...kids, h('div', { class: 'insbtns' }, main, no));
  };
  refresh = () => { if (box.isConnected) paint(); }; paint(); openSheet(box);
}

// Al abrir la app en Inicio desde el navegador del móvil, una sola vez hasta que se conteste. despues(): lo que toca al cerrarla,
// o enseguida si no hay nada que ofrecer. Si se instala no se llama: se sigue en la app instalada
export function offerInstall(where, go, despues = () => {}) {
  if (isApp()) { if (!st().puesta) note({ puesta: true }); setTimeout(despues, 500); return; } // en Android, el navegador comparte lo guardado y así lo sabe
  setTimeout(() => {
    const sheet = document.getElementById('sheet');
    if (where() === 'inicio' && sheet.hidden && !st().no && canInstall()) installSheet({ go, auto: true, despues }); else despues();
  }, 900);
}

// Para encontrarlo después: en la cabecera de Ajustes, mientras no esté instalada
export function installButton(go) {
  if (!canInstall()) return null;
  const b = h('button', { class: 'pillbtn', type: 'button', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14"/></svg><span>Instalar</span>', 'aria-label': 'Instalar NurIA' });
  tap(b, () => installSheet({ go }));
  return b;
}
