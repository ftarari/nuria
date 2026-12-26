// El catálogo: de qué clase es cada juego, en qué grupo sale, qué da, para cuántos es y de qué va. De aquí salen las pestañas de Juegos,
// las marcas de las tarjetas, los selectores de «Todos», las listas de Favoritos, de «Las monedas» y la de quitar juegos en Ajustes.
// Cada juego sale una sola vez, en su clase y en su grupo. Uno nuevo necesita su línea en CLASES, sus palabras en DE, su icono
// (iconos.js) y sus textos en ayuda.js. Los de mesa y de cartas tienen su nombre y su frase en clasicos/fichas.js.
import { CLASICO, CLASICOS, DE_CARTAS } from './clasicos/fichas.js';
import { DUELO } from './duelo/juegos.js';

// Las frases, de menos de treinta letras: en un móvil pequeño salen también en la cabecera del juego, y ahí las largas se cortan
const mesa = (l) => l.map((id) => [id, CLASICO[id].desc]);
// { id, n: la pestaña, grupos: [[título, [[juego, frase], …]], …] }
export const CLASES = [
  { id: 'mentales', n: 'Mentales', grupos: [
    ['Palabras', [['escondida', 'Con pistas de colores'], ['tablero', 'Cruza palabras, a tu ritmo'], ['formar', 'Con fichas o uniendo letras'], ['crucigrama', 'Con todas las letras cruzadas'], ['sopa', 'Busca las palabras escondidas'],
      ['intrusa', '¿Cuál no encaja, y por qué?'], ['sinonimos', 'Junta iguales y contrarias'], ['anagrama', 'Ordena varias y sale otra'], ['analogias', 'Completa las comparaciones']]],
    ['Memoria', [['memoria', 'Fíjate bien y responde'], ['parejas', 'Con imágenes o con sonidos']]],
    ['Atención', [['gemelas', 'Mahjong de parejas iguales'], ['hilera', 'Alinea tres azulejos iguales'], ['diferencias', 'Dos imágenes casi iguales'], ['colorear', 'Pinta un cuadro por números']]],
    ['Lógica', [['sudoku', 'Con números o con dibujos'], ['logica', 'Qué le toca a cada persona'], ['caso', 'Dónde estaba cada sospechoso'], ['nonograma', 'Pinta según los números'], ['caminos', 'Une los puntos del mismo color'], ['solitario', 'El clásico de toda la vida'], ['combinar', 'Junta letras iguales para subir']]],
    ['Visión espacial', [['puzle', 'Recompón una imagen'], ['bloques', 'Arrastra y gira las piezas'], ['deslizante', 'Mueve piezas hasta ordenarlo']]],
  ] },
  { id: 'mesa', n: 'De mesa', grupos: [ // «Ferrocarriles del Sur», el último
    ['Tablero', mesa(CLASICOS.filter((id) => id !== 'vias' && !DE_CARTAS.includes(id)))],
    ['Cartas', mesa(DE_CARTAS)],
    ['Trenes', mesa(['vias'])],
  ] },
  { id: 'musica', n: 'De música', grupos: [
    ['Leer música', [['tocar', 'Lee las notas en un teclado'], ['cambiada', 'Caza la nota equivocada'], ['revuelta', 'Pon los compases en su orden']]],
    ['De oído', [['eco', 'Repite de memoria el toque'], ['escalera', 'Ordénalas de grave a aguda'], ['palmas', 'Repite el ritmo con palmas']]],
  ] },
];
// Lo que no es un reto ni una partida, y por eso no da nada: sale en Juegos, al final de los de música, y se abre en la Sala de música.
// No están en las demás listas (favoritos, monedas, quitar): no tienen nivel ni se pueden quitar
export const POR_GUSTO = ['Por gusto', [['practicar', 'Leer, cantar y palmear, sin fin'], ['karaoke', 'Canta con la letra a compás']]];
const NOMBRE = { practicar: 'Practicar', karaoke: 'Karaoke' };
export const esExtra = (id) => id in NOMBRE;
export const nombreExtra = (id) => NOMBRE[id];

// De qué es cada uno: lo primero, lo principal. Se elige en «Son de»
export const TIPOS = {
  palabras: ['Palabras', 'Vocabulario y letras'],
  memoria: ['Memoria', 'Acordarse de lo visto u oído'],
  atencion: ['Atención', 'Fijarse bien y encontrar'],
  logica: ['Lógica', 'Deducir paso a paso'],
  espacial: ['Visión espacial', 'Piezas, formas y caminos'],
  estrategia: ['Estrategia', 'Pensar la jugada siguiente'],
  oido: ['Oído y ritmo', 'Escuchar y leer notas'],
  suerte: ['Suerte', 'Lo que digan los dados o las cartas'],
};
const DE = {
  escondida: 'palabras logica', tablero: 'palabras estrategia', formar: 'palabras', crucigrama: 'palabras', sopa: 'palabras atencion', intrusa: 'palabras logica', sinonimos: 'palabras', anagrama: 'palabras', analogias: 'palabras logica',
  memoria: 'memoria atencion', parejas: 'memoria oido', gemelas: 'atencion', hilera: 'atencion estrategia', diferencias: 'atencion', colorear: 'atencion',
  sudoku: 'logica', logica: 'logica', caso: 'logica', nonograma: 'logica', solitario: 'logica estrategia suerte', combinar: 'logica estrategia', puzle: 'espacial atencion', bloques: 'espacial', deslizante: 'espacial logica', caminos: 'logica espacial',
  parchis: 'suerte estrategia', oca: 'suerte', domino: 'estrategia suerte', damas: 'estrategia', ajedrez: 'estrategia espacial', tresraya: 'estrategia', cuatro: 'estrategia', molino: 'estrategia', zorro: 'estrategia', reversi: 'estrategia', mancala: 'estrategia',
  damaschinas: 'estrategia espacial', backgammon: 'suerte estrategia', go: 'estrategia espacial', vias: 'estrategia', cinquillo: 'suerte estrategia', escoba: 'atencion suerte', brisca: 'memoria estrategia suerte',
  tocar: 'oido', cambiada: 'oido atencion', revuelta: 'oido memoria', eco: 'oido memoria', escalera: 'oido', palmas: 'oido memoria', practicar: 'oido', karaoke: 'oido',
};
// Qué da: monedas para el pueblo, carretes para la ropa de los personajes, o nada
export const DAN = { monedas: ['Monedas', 'Para construir el pueblo'], carretes: ['Carretes', 'Para la ropa de tus personajes'], nada: ['Nada', 'Practicar y el karaoke, por gusto'] };
export const queDa = (id) => (esExtra(id) ? 'nada' : CLASICO[id] ? 'carretes' : 'monedas');
export const conGente = (id) => !!(CLASICO[id] || DUELO[id]); // se juega con más gente, o con los vecinos
export const aSolas = (id) => !CLASICO[id];

// Uno por uno: { id, desc, clase, da, de }. EXTRAS, lo que va por gusto: no se cuenta como juego
const enLista = (l) => l.flatMap(({ id: clase, grupos }) => grupos.flatMap(([, l]) => l.map(([id, desc]) => ({ id, desc, clase, da: queDa(id), de: DE[id].split(' ') }))));
export const JUEGOS = enLista(CLASES), EXTRAS = enLista([{ id: 'musica', grupos: [POR_GUSTO] }]);
export const fraseDe = (id) => ([...JUEGOS, ...EXTRAS].find((j) => j.id === id) || {}).desc;
