// Qué partituras sirven y cuáles no: la explicación de antes de elegir el archivo y lo que se dice cuando no vale
import { h, tap, openSheet, hideSheet, ICON } from '../ui.js';

const ORIGINAL = 'Pregunta en el coro si alguien tiene el PDF original, el que sale del programa de música, o el archivo MusicXML.';
const ENCARGO = 'Si no lo hay, dásela a quien te instaló NurIA: puede prepararla para que se abra aquí.';

// Cada motivo: título, qué pasa y, si se puede hacer algo, qué
const MOTIVOS = {
  escaneo: ['Es una foto o un escaneo', 'Ahí dentro solo hay una imagen del papel. Yo necesito las notas, y todavía no sé sacarlas de una imagen.', ORIGINAL, ENCARGO],
  grande: ['Es un archivo demasiado grande', 'Cuando una partitura pesa tanto, casi siempre es porque está escaneada, y todavía no sé leer escaneos.', ORIGINAL, ENCARGO],
  vacio: ['No encuentro la partitura', 'En este PDF hay texto o dibujos, pero ningún pentagrama. ¿Será solo la letra?'],
  clave: ['Está protegido', 'Este PDF tiene contraseña o está bloqueado, y no puedo ver lo que hay dentro.', 'Pide una copia sin proteger a quien te lo pasó.'],
  roto: ['El archivo está dañado', 'Puede que no se descargara entero.', 'Descárgalo otra vez y vuelve a probar.'],
  raro: ['Este PDF no lo entiendo', 'Sale de un programa de música, pero está dibujado de una forma que no conozco.', 'Pregunta en el coro si alguien lo tiene como archivo MusicXML, que lo leo mejor.', ENCARGO],
  medias: ['Solo lo leo a medias', 'Me faltan notas en tantos compases que no te serviría para ensayar.', 'Pregunta en el coro si alguien lo tiene como archivo MusicXML, que lo leo mejor.', ENCARGO],
  programa: ['Es de un programa de música', 'Este archivo solo lo abre el programa con el que se escribió.', 'Pide a quien te lo pasó que lo guarde desde ese programa como MusicXML o como PDF.'],
  sonido: ['Es una grabación', 'Aquí se abren partituras. Tus canciones puedes guardarlas en «Lo mío», dentro de Juegos.'],
  midi: ['Es un archivo MIDI', 'Trae los sonidos, pero no la partitura escrita.', ORIGINAL],
  documento: ['Es un documento, no una partitura', 'Puede que la partitura esté dentro como imagen, y todavía no sé leer imágenes.', ORIGINAL, ENCARGO],
  sinNotas: ['No tiene ninguna nota', 'La partitura se abre, pero está vacía.'],
  otro: ['Esto no es una partitura', 'Sirven el PDF que sale de un programa de música y el archivo MusicXML.'],
  red: ['Hace falta conexión', 'La primera vez tengo que descargar el lector de partituras. Después funciona sin conexión.', 'Conéctate y vuelve a probar.'],
};
export const falla = (cual) => Object.assign(new Error(cual), { motivo: cual });
const motivo = (e) => MOTIVOS[e && e.motivo] || ['No la he podido abrir', 'Algo ha fallado al leerla.', 'Vuelve a probar. Si sigue igual, prueba con otro archivo.'];

// Lo que se puede saber sin leerlo entero: por cómo empieza y por cómo se llama. Devuelve un motivo, o nada si puede valer
const PROGRAMAS = /\.(mscz|mscx|sib|musx?|mus|cap|capx|enc|dorico|nwc|ove|gp[x345]?|ftm)$/i;
export function noVale(a, cab) {
  const n = a.name || '', t = a.type || '';
  if (/^image\//.test(t) || /^(\xFF\xD8|\x89PNG|GIF8|II\*\0|MM\0\*|BM)/.test(cab) || /\.(jpe?g|png|heic|heif|webp|gif|bmp|tiff?)$/i.test(n)) return 'escaneo';
  if (PROGRAMAS.test(n)) return 'programa';
  if (/^MThd/.test(cab) || /\.(midi?|kar)$/i.test(n)) return 'midi';
  if (/^(audio|video)\//.test(t) || /^(ID3|OggS|RIFF|fLaC)/.test(cab) || /\.(mp3|m4a|aac|ogg|opus|wav|flac|wma|mp4|mov|3gp)$/i.test(n)) return 'sonido';
  if (/\.(docx?|odt|rtf|pptx?|pages)$/i.test(n)) return 'documento';
  if (a.size > 80e6) return 'grande';
  return '';
}
// Un vistazo a un PDF antes de leerlo. Un escaneo se reconoce enseguida, porque es casi todo imágenes grandes y no trae
// letras de música; el lector, con un cancionero entero, tarda medio minuto en decir lo mismo
export function miraPdf(bytes) {
  const s = new TextDecoder('latin1').decode(bytes); let grandes = 0, pesan = 0, imagen = false;
  for (let i = s.indexOf('/Image'), f; i >= 0; i = s.indexOf('/Image', f)) {
    f = i + 6; if (!/\/Subtype\s*$/.test(s.slice(i - 14, i)) || /\w/.test(s[f])) continue;
    imagen = true; const d = s.indexOf('stream', i), z = s.indexOf('endstream', d); if (d < 0 || d - i > 3000 || z < 0) continue;
    const w = /\/Width\s+(\d+)/.exec(s.slice(Math.max(s.lastIndexOf('obj', i), i - 3000), d));
    if (w && +w[1] >= 700) { grandes++; pesan += z - d; }
    f = z;
  }
  const letras = /\/Length1\b|\/Type1C\b|\/CIDFontType0C\b|\/OpenType\b/.test(s);
  return { imagen, clave: /\/Encrypt\b/.test(s), escaneo: grandes > 30 || (grandes > 0 && !letras && pesan > 0.9 * s.length) };
}
// Por qué no se ha podido leer: por lo que contesta el lector y por lo que hay en el archivo
export const porQuePdf = (no, { imagen, clave }) => (clave ? 'clave' : /scan|picture|no staves/i.test(no) ? (imagen ? 'escaneo' : 'vacio') : /not a PDF|invalid/i.test(no) ? 'roto' : 'raro');

// ---------------- Lo que se ve ----------------
const NOTA = '<path d="M10 40h92M10 52h92M10 64h92M10 76h92M10 88h92" stroke-width="1.6"/><path d="M41.6 69V31M79.6 57V24M41.6 31L79.6 24v7L41.6 38z" stroke-width="2.6" fill="currentColor"/><ellipse cx="34" cy="70" rx="8.6" ry="6" transform="rotate(-20 34 70)" fill="currentColor"/><ellipse cx="72" cy="58" rx="8.6" ry="6" transform="rotate(-20 72 58)" fill="currentColor"/>';
const dibujo = (mal) => `<svg viewBox="0 0 112 112" fill="none" stroke="currentColor" aria-hidden="true">${mal ? `<g transform="rotate(-3 56 56)" filter="url(#sol-borr)">${NOTA}</g><defs><filter id="sol-borr" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.9"/></filter></defs>` : NOTA}</svg>`;
const marca = (ok) => h('span', { class: 'sol-ck ' + (ok ? 'si' : 'no'), html: ok ? ICON.check : ICON.close, 'aria-hidden': 'true' });
const linea = (ok, t) => h('li', {}, marca(ok), h('span', {}, h('span', { class: 'sr' }, ok ? 'Sirve: ' : 'No sirve: '), t));
const cerrar = (t = 'Entendido') => tap(h('button', { class: 'btn', type: 'button', 'data-back': true }, t), hideSheet);

export const queSirve = () => h('ul', { class: 'sol-vale' },
  linea(true, 'El PDF que sale de un programa de música, o un archivo MusicXML'),
  linea(false, 'Una foto o un papel escaneado, aunque sea un PDF'));
export const enlace = (t, fn) => tap(h('button', { class: 'sol-enlace', type: 'button' }, t), fn, 300);

export function explica() {
  const cara = (ok, t, x) => h('figure', { class: ok ? 'si' : 'no' }, h('div', { html: dibujo(!ok) }), h('figcaption', {}, marca(ok), h('span', {}, h('b', {}, t), h('small', {}, x))));
  openSheet(h('div', { class: 'in sol-sirve' }, h('h3', {}, '¿Me sirve esta partitura?'),
    h('p', { class: 'ex' }, 'Abre el PDF y amplía una nota con dos dedos, todo lo que puedas.'),
    h('div', { class: 'sol-caras' }, cara(true, 'Nítida', 'Sirve'), cara(false, 'Borrosa o con dientes', 'Es un escaneo: no sirve')),
    h('p', { class: 'ex' }, 'Si la hoja sale torcida, con sombras o con apuntes a lápiz, también es un escaneo.'),
    h('h4', {}, 'Si es un escaneo'), h('p', { class: 'ex' }, `${ORIGINAL} ${ENCARGO}`),
    h('p', { class: 'ex' }, 'Por probar no pasa nada: si no sirve, te digo por qué y no se guarda.'), cerrar()));
}

// Una que no vale: por qué y qué hacer
export function pinta(caja, e, otra) {
  const [t, que, ...hacer] = motivo(e), esc = ['escaneo', 'grande'].includes(e && e.motivo);
  caja.replaceChildren(...[h('h3', {}, t), h('p', { class: 'ex' }, que),
    hacer.length ? h('h4', {}, 'Qué puedes hacer') : null, hacer.length ? h('ul', { class: 'sol-hacer' }, ...hacer.map((x) => h('li', {}, x))) : null,
    esc ? enlace('¿Cómo distingo las que sirven?', explica) : null,
    tap(h('button', { class: 'btn', type: 'button' }, 'Elegir otra'), () => { hideSheet(); otra(); }, 300), tap(h('button', { class: 'btn ghost mt', type: 'button', 'data-back': true }, 'Cerrar'), hideSheet)].filter(Boolean));
}
// Varias que no valen: una línea por archivo y, al final, lo que se puede hacer
export function pintaVarias(mal) {
  const pedir = mal.some(([, e]) => motivo(e).includes(ORIGINAL));
  return [h('ul', { class: 'sol-mal' }, ...mal.map(([n, e]) => { const [t, que] = motivo(e); return h('li', {}, h('b', {}, n), h('span', {}, `${t}. ${que}`)); })), pedir ? h('p', { class: 'ex' }, `${ORIGINAL} ${ENCARGO}`) : null].filter(Boolean);
}
