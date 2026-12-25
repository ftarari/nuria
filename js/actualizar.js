// Versiones nuevas de la app. sw.js descarga la nueva por detrás y la deja esperando; aquí se comprueba si la hay, se avisa
// en las pantallas con pestañas (nunca durante un juego, una lectura o en el pueblo) y se cambia a ella cuando Nuria lo pide.
// Lo guardado en el móvil no se toca: solo cambian los archivos de la app.
import { h, tap, toast, ICON } from './ui.js';
import { get, set } from './store.js';
import { dayKey } from './util.js';
import { VERSION } from './version.js';
import { cola } from './mio-entrada.js';
import { anotaNovedades } from './novedades.js';

const SW = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') ? navigator.serviceWorker : null;
let reg = null;
let cambiada = false;  // otra ventana de NurIA ya se ha pasado a la versión nueva: en esta falta volver a cargar
let cambiando = false, recargando = false;
let quitado = '';      // día en que se cerró el aviso: no vuelve a salir hasta el siguiente

export const hayNueva = () => cambiada || !!(reg && reg.waiting && SW.controller);

// Espera a que termine de descargarse. false: ha fallado (se volverá a intentar en la comprobación siguiente)
const descargada = (w) => new Promise((ok) => {
  const mira = () => { if (w.state === 'redundant') ok(false); else if (w.state !== 'installing') ok(true); };
  w.addEventListener('statechange', mira); mira();
});

export async function initVersiones() {
  // La primera vez que se abre una versión nueva, sea con el aviso o porque se cerró la app, main.js enseña sus novedades. Si no
  // tiene, se dice en una línea. En una instalación nueva, ni una cosa ni otra
  const antes = get('version', null);
  if (antes !== VERSION) {
    set('version', VERSION);
    if ((antes || Object.keys(get('days', {})).length) && !anotaNovedades(antes)) toast(`NurIA se ha actualizado a la versión ${VERSION}.`, 4000);
  }
  if (!SW) return;
  let habia = !!SW.controller; // la primera vez que se abre NurIA no hay versión anterior
  SW.addEventListener('controllerchange', () => {
    if (cambiando) { recarga(); return; }
    if (habia) { cambiada = true; ponAviso(); }
    habia = true;
  });
  // Si el navegador tarda en contestar, el resto del arranque no espera
  const pide = (async () => SW.register('sw.js'))().then((r) => { reg = r || null; if (reg) vigila(); }).catch(() => {});
  await Promise.race([pide, new Promise((ok) => setTimeout(ok, 4000))]);
}
function vigila() {
  const baja = async (w) => { if (w && await descargada(w)) ponAviso(); };
  reg.addEventListener('updatefound', () => baja(reg.installing));
  baja(reg.installing); ponAviso();
}

// Pregunta si hay versión nueva y, si la hay, espera a tenerla descargada (alBajar: se ha encontrado y empieza a descargarse).
// Devuelve 'nueva', 'igual', 'fallo' (no se ha podido mirar) o 'cortada' (la hay, pero no se ha podido descargar)
export async function buscaVersion(alBajar) {
  if (!reg) return SW ? 'fallo' : 'igual';
  try { await reg.update(); } catch (e) { return hayNueva() ? 'nueva' : 'fallo'; }
  const w = reg.installing;
  if (w && SW.controller) { if (alBajar) alBajar(); if (!await descargada(w)) return hayNueva() ? 'nueva' : 'cortada'; }
  return hayNueva() ? 'nueva' : 'igual';
}

const recarga = () => { if (recargando) return; recargando = true; location.reload(); };
// Cambia a la versión nueva: se vuelve a cargar la app en la misma pantalla. Devuelve false si ahora no se puede
export function cambia() {
  if (cambiando) return true;
  if (cola.activa) { toast('Espera a que terminen de añadirse tus fotos y canciones.', 3500); return false; }
  cambiando = true;
  if (cambiada || !reg.waiting) { recarga(); return true; }
  reg.waiting.postMessage('activar'); // al activarse llega «controllerchange». Si hay algo descargándose, espera a que termine
  setTimeout(recarga, 15000);
  return true;
}

// ---------- Aviso ----------
// Una barra encima de las pestañas. No tapa nada: la pantalla se encoge un poco. main.js la pide al montar cada pantalla
export function avisoVersion() {
  if (!hayNueva() || quitado === dayKey()) return null;
  const si = h('button', { class: 'btn', type: 'button' }, 'Actualizar');
  const no = h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Ahora no', html: ICON.close });
  const el = h('div', { class: 'nueva', role: 'status' }, h('b', {}, 'Hay una versión nueva'), si, no);
  tap(si, () => { if (cambia()) { si.disabled = true; si.textContent = 'Actualizando…'; } });
  tap(no, () => { quitado = dayKey(); el.remove(); });
  return el;
}
function ponAviso() {
  const t = document.querySelector('#app>.tabbar');
  if (!t || document.querySelector('#app>.nueva')) return;
  const a = avisoVersion();
  if (a) t.before(a);
}
