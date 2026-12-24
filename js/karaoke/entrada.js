// La puerta del karaoke: el acceso de la Sala de música y la pantalla, que se carga al entrar. Es lo único que conocen js/main.js y js/solfeo
import { h, tap } from '../ui.js';
import { MICRO } from './dibujos.js';

// El botón de la barra de la Sala de música
export const karaokeBoton = (abre) => tap(h('button', { class: 'kar-ir', type: 'button', html: MICRO + '<span>Karaoke</span>' }), abre);
// sub: '', '<canción de serie>', 'm/<canción suya>'. Devuelve cómo salir de la pantalla
export function karaokeScreen(sub, ctx) {
  let sal = null, fuera = false;
  import('./pantalla.js').then((m) => { if (!fuera) sal = m.pantalla(sub, ctx); }).catch((e) => { console.warn('karaoke', e); });
  return () => { fuera = true; if (sal) sal(); };
}
export function karaokeCreditos() {
  const e = (url, t) => h('a', { href: url, target: '_blank', rel: 'noopener' }, t);
  return h('div', { class: 'card' }, h('b', {}, 'Karaoke'),
    h('p', { class: 'note' }, 'Las canciones son populares o de autores en dominio público. Las melodías se han tomado de partituras libres reunidas en ', e('https://zenodo.org/records/15571083', 'PDMX'), ' (CC BY 4.0) y, la de «La verbena de la Paloma», de una edición antigua; los acompañamientos son propios. Los instrumentos son notas grabadas de FluidR3 GM, de Frank Wen (', e('https://creativecommons.org/licenses/by/3.0/deed.es', 'CC BY 3.0'), '). ', e('musica/karaoke/LICENCIAS.txt', 'De dónde sale cada una'), '.'));
}
