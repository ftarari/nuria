// Cómo se juega a cada cosa (hoja del botón «?») y qué cambia con el nivel en cada juego.
// Al cambiar un generador hay que repasar aquí su línea de NIVEL.
import { tier } from './util.js';
import { levelOf } from './ex/mesa.js';
import { THEME_WORD } from './ex/vocab.js';

// Qué cambia en cada juego de palabras si se elige una temática (d: «del cine», «de la música»…)
const CON_TEMA = {
  escondida: (d) => `una palabra ${d}`, tablero: (d) => `las palabras ${d} valen el doble`, atril: (d) => `fichas de una palabra ${d}`,
  vecinas: (d) => `con palabras ${d} escondidas`, crucigrama: (d) => `solo palabras ${d}`, sopa: (d) => `solo palabras ${d}`,
};
const META = 'Las palabras que se piden son la meta, no el máximo: arriba pone cuántas se pueden formar. Al conseguirla puedes pulsar «Terminar» o seguir: cada palabra más da monedas extra.';
const DOS_DEDOS = 'Si las casillas te quedan pequeñas, amplía el tablero con dos dedos.';

const COMO = {
  // Palabras
  escondida: ['Hay que adivinar una palabra. Escribe una que tenga las mismas letras y pulsa «Enviar».',
    'Los colores dicen cómo has ido. Verde: la letra está en su sitio. Ocre: está en la palabra, pero en otro sitio. Gris: no está.',
    'Antes de enviarla puedes corregir una sola letra: toca su casilla y escribe la nueva.',
    'Puedes probar con cualquier palabra del diccionario o de las temáticas. Si eliges una temática, la escondida es de ella.'],
  tablero: ['Forma palabras en fila o en columna, unidas a alguna letra del tablero.',
    'Toca una ficha y después una casilla, o arrástrala. Para quitarla, vuelve a tocarla. Con la palabra puesta, pulsa «Enviar».',
    'Intenta llegar a la meta de puntos antes de que se acaben los turnos.',
    'Cada letra vale los puntos de su esquina, y las casillas de color multiplican los de la letra o los de toda la palabra. La ficha ✱ vale por cualquier letra, pero no suma.',
    'Usar las siete fichas en una jugada da 25 puntos más.',
    'Valen las palabras del diccionario y las de todas las temáticas. Si eliges una, las suyas valen el doble.',
    DOS_DEDOS],
  atril: ['Forma palabras con las fichas. En cada palabra, cada ficha se usa una vez.', 'Toca una ficha para usarla y vuelve a tocarla para devolverla. Cuando tengas la palabra, pulsa «Enviar».', META, 'Vale cualquier palabra del diccionario o de las temáticas que tenga las letras que se piden. Si eliges una temática, las fichas salen de una palabra suya.'],
  vecinas: ['Forma palabras uniendo letras que se toquen, también en diagonal.', 'Ve tocando las letras o pasa el dedo de una a otra. Toca la última para quitarla. Una línea une las que llevas; cuando tengas la palabra, pulsa «Enviar».', META,
    'Aparte de la meta hay un extra: una palabra escondida, con su pista. No hace falta encontrarla, pero cuenta como una más y también da monedas.',
    'Vale cualquier palabra del diccionario o de las temáticas que tenga las letras que se piden. Si eliges una temática, en el cuadro hay escondidas palabras suyas.'],
  crucigrama: ['Toca una casilla y escribe la palabra que responde a la definición de abajo.', 'Toca otra vez la misma casilla para cambiar entre horizontal y vertical.', 'Si eliges una temática, todas las palabras son de ella.', DOS_DEDOS],
  grupos: ['Hay dieciséis palabras, y van de cuatro en cuatro. Busca cuatro que tengan algo en común.', 'Tócalas y pulsa «Enviar».'],
  sopa: ['Busca en el cuadro las palabras de la lista.', 'Pasa el dedo de la primera letra a la última, o toca una y después la otra.', 'Si eliges una temática, todas las palabras son de ella.', DOS_DEDOS],
  // Fichas y lógica
  gemelas: ['Retira las fichas de dos en dos: tienen que ser iguales y estar libres.', 'Una ficha está libre si no tiene otra encima y le queda libre un lado, el izquierdo o el derecho.'],
  hilera: ['Cambia de sitio dos azulejos vecinos para que queden tres iguales en línea.', 'Toca un azulejo y después el de al lado, o desliza el dedo.', 'Arriba ves cuántos hay que reunir de cada uno. Puedes hacer todos los movimientos que quieras.'],
  solitario: ['Retira todas las cartas de las columnas.', 'Puedes coger la última carta de una columna si es una más o una menos que la del montón. El palo da igual.', 'Si no hay jugada, saca otra carta del mazo.'],
  combinar: ['Desliza el dedo hacia un lado: todas las fichas se mueven a la vez.', 'Cuando chocan dos letras iguales se convierten en la siguiente: dos A forman una B, dos B una C…', 'Arriba ves hasta qué letra hay que llegar.'],
  sudoku: ['Rellena el cuadro de modo que cada figura salga una sola vez en cada fila, en cada columna y en cada recuadro.', 'Toca una casilla vacía y después la figura.'],
  nonograma: ['Los números dicen cuántas casillas seguidas se pintan en cada fila y en cada columna. «3 1» son tres seguidas, un hueco y una más.', 'Toca una vez para pintar, otra para marcar con ✕ las que seguro que no van, y otra para borrar.', DOS_DEDOS],
  caminos: ['Une cada punto con el otro de su color: arrastra el dedo de uno a otro.', 'Los caminos no se pueden cruzar.', 'Lo mejor es que, al terminar, no quede ninguna casilla vacía.', DOS_DEDOS],
  bloques: ['Encaja todas las piezas sin dejar huecos.', 'Arrastra cada pieza a su sitio, o tócala y toca después la casilla donde va su cuadro marcado.', 'Si hay botón «Girar», sirve para darle la vuelta a la pieza elegida. Toca una pieza ya colocada para quitarla.'],
  // Con cuadros e imágenes
  diferencias: ['Las dos imágenes son casi iguales. Toca, en cualquiera de las dos, cada cosa que cambie.', 'Con dos dedos puedes ampliar: las dos imágenes se mueven a la vez, para compararlas de cerca.'],
  colorear: ['Elige un color abajo y toca las zonas que llevan su número.', 'Con dos dedos puedes ampliar el dibujo para llegar a las zonas pequeñas.', 'Al terminar aparece el cuadro original.'],
  deslizante: ['El cuadro está desordenado y le falta una pieza. Toca una que esté junto al hueco para moverla.', 'Sigue hasta recomponerlo.'],
  puzle: ['Toca dos piezas para intercambiarlas, o arrastra una sobre otra.', 'Arriba ves cómo tiene que quedar.'],
  parejas: ['Toca dos cartas para darles la vuelta. Si son iguales, se quedan descubiertas.', 'Recuerda dónde está cada una.'],
  // Música
  eco: ['Escucha las campanas y tócalas en el mismo orden.', 'Cada vez suena una campanada más.', 'Si te equivocas, puedes volver a intentarlo una vez.'],
  escalera: ['Toca una campana para oírla y después toca su sitio en la escalera.', 'La más grave va abajo y la más aguda, arriba.'],
  parejas_son: ['Toca dos cartas para escucharlas. Si suenan igual, son pareja.'],
  melodia: ['Toca en el teclado la melodía que suena, a tu ritmo.', 'En los niveles bajos se ilumina la tecla que toca. En los altos hay que recordar cada trozo; si te equivocas, se ilumina la tecla buena.'],
  palmas: ['Escucha el ritmo y repítelo tocando el recuadro grande.', 'Puedes ir a tu velocidad: lo que cuenta es la forma del ritmo.'],
  distinto: ['Vas a oír varias versiones de lo mismo. Todas son iguales menos una.', 'Toca un número para volver a escuchar esa versión y, cuando lo tengas claro, pulsa «Enviar».'],
  // Retos cortos
  intrusa: ['Todas las palabras son del mismo grupo menos una. Toca la que no encaja.'],
  sinonimos: ['Fíjate en si se pide una palabra que signifique lo mismo o lo contrario, y tócala.'],
  titulos: ['Toca la palabra que falta.'],
  ordenar: ['Toca las palabras en el orden correcto. Para quitar una ya colocada, tócala.'],
  anagrama: ['Con las letras se forma una palabra. Tócalas en orden; para quitar una ya colocada, tócala.', 'La pista de arriba dice de qué se trata. Tienes tres intentos.'],
  analogias: ['Busca qué relación hay entre las dos primeras palabras y elige la que mantiene la misma relación.'],
  fluidez: ['Toca todas las palabras que cumplan lo que se pide y pulsa «Enviar».', 'Debajo de la pregunta pone cuántas hay.'],
  lectura: ['Lee el texto con calma. Cuando sigas adelante se ocultará, y después vienen las preguntas.', 'Todas las respuestas están en el texto.'],
  recordar: ['Primero mira bien unas imágenes. Después tendrás que reconocerlas entre otras.'],
  emparejar: ['Primero fíjate en el nombre de cada imagen.', 'Después toca una imagen y luego el nombre que llevaba.'],
  detalle: ['El recuadro de arriba es un trozo ampliado de una de las imágenes. Toca la imagen a la que pertenece.'],
  donde: ['Recuerda en qué sitio está cada imagen. Después se tapan, y hay que decir dónde estaba cada una.'],
  reconocer: ['Lee los datos de cada ficha. Después se ocultan, y te preguntaremos por ellos.', 'Todo lo que se pregunta está en las fichas.'],
  patron: ['Memoriza qué casillas están iluminadas. Cuando se apaguen, tócalas.'],
  secuencia_img: ['Las imágenes aparecen de una en una. Después, tócalas en el mismo orden.'],
  tocar: ['Toca los números en orden, de menor a mayor. En los niveles altos se alternan con letras: 1, A, 2, B…', 'Lo importante es el orden, no la rapidez.'],
  simon: ['Mira en qué orden se encienden los botones y tócalos en el mismo orden.', 'Si te equivocas, puedes volver a verlo una vez.'],
  series: ['Busca la regla que sigue la serie y elige lo que viene después.'],
  cronologia: ['Toca las fichas en el orden que se pide. Para corregir, vuelve a tocar la última.', 'A partir del nivel 3, los datos se ven antes y hay que recordarlos.'],
  clasificar: ['Van saliendo de una en una. Toca el grupo al que pertenece cada una.'],
  comparar: ['Calcula las dos operaciones y toca la que se pide.'],
  logica: ['Con las pistas se puede deducir el orden. Léelas y toca la respuesta.'],
  diferente: ['Todos los símbolos son iguales menos uno. Tócalo.'],
  stroop: ['Fíjate bien en la pregunta: a veces cuenta el color de las letras y a veces lo que dice la palabra.'],
};

const o = (a, b) => (a === b ? String(a) : `${a} o ${b}`);
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const cuadro = (n, m = n) => `${n} × ${m}`;
const LET = 'ABCDEFGHI';
const NIVEL = {
  escondida: (l) => [`${o(...tier(l, [[5, 5], [5, 5], [5, 5], [5, 6], [5, 6], [6, 6], [6, 7], [6, 7], [7, 7], [7, 7]]))} letras`, l <= 1 ? '7 intentos' : '6 intentos', l <= 2 ? 'pista a la vista' : 'pista si la pides', l <= 2 ? 'palabras más corrientes' : l <= 5 ? 'más términos propios' : 'más términos propios y nombres'],
  tablero: (l) => { const x = levelOf(l); return [`tablero de ${cuadro(x.n)}`, `${x.turns} turnos`, `meta: ${x.goal} puntos`, x.blanks ? pl(x.blanks, 'comodín', 'comodines') : 'sin comodines', x.hints === Infinity ? 'pistas sin límite' : pl(x.hints, 'pista', 'pistas')]; },
  atril: (l) => [`meta: ${tier(l, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10])} palabras`, `de ${l <= 1 ? 3 : 4} letras o más`, `${l <= 2 ? '6 o 7' : '7 u 8'} fichas`],
  vecinas: (l) => [`tablero de ${cuadro(l <= 4 ? 4 : 5)}`, `meta: ${tier(l, [5, 5, 6, 6, 7, 7, 8, 8, 9, 10])} palabras`, `de ${l <= 2 ? 3 : 4} letras o más`],
  crucigrama: (l) => [`${tier(l, [5, 5, 6, 6, 7, 7, 8, 8, 9, 9])} palabras`, l >= 3 ? 'también términos propios' : 'palabras más corrientes'],
  grupos: (l) => [l <= 1 ? 'grupos sencillos' : l <= 4 ? 'grupos algo más difíciles' : 'también grupos difíciles', l <= 2 ? 'muy distintos entre sí' : 'algunos se parecen'],
  sopa: (l) => [`${cuadro(tier(l, [8, 8, 9, 9, 10, 10, 10, 11, 11, 11]))} letras`, `${tier(l, [5, 6, 6, 7, 8, 8, 9, 10, 11, 12])} palabras`, l < 2 ? 'en horizontal y vertical' : l < 5 ? 'también en diagonal' : 'en diagonal y al revés'],
  gemelas: (l) => [`${tier(l, [16, 18, 24, 24, 28, 28, 36, 36, 44, 44])} fichas`],
  hilera: (l) => [`${l <= 3 ? 5 : 6} dibujos distintos`, l <= 1 ? 'reunir 14 iguales' : `reunir ${tier(l, [0, 12, 12, 14, 15, 16, 18, 14, 15, 16])} de cada uno de ${l >= 8 ? 3 : 2}`],
  solitario: (l) => { const [c, d] = tier(l, [[6, 3], [6, 3], [7, 3], [6, 4], [8, 3], [7, 4], [7, 4], [6, 5], [6, 5], [8, 4]]); return [`${c} columnas de ${d} cartas`, l <= 2 ? 'el rey y el as se tocan' : 'el rey y el as no se tocan']; },
  combinar: (l) => [`hay que llegar a la ${LET[tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 9]) - 1]}`],
  sudoku: (l) => [`cuadro de ${l <= 2 ? cuadro(4) : cuadro(6)}`, `unas ${l <= 2 ? tier(l, [9, 8]) : tier(l, [24, 24, 22, 20, 18, 16, 15, 14, 13, 12])} casillas ya puestas`],
  nonograma: (l) => [`mosaico de ${cuadro(tier(l, [6, 6, 7, 7, 8, 8, 9, 9, 10, 10]))}`],
  caminos: (l) => [`tablero de ${cuadro(tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 8]))}`, `${tier(l, [4, 5, 5, 6, 6, 6, 7, 7, 8, 8])} colores`],
  bloques: (l) => [`tablero de ${cuadro(...tier(l, [[4, 4], [5, 4], [5, 4], [5, 5], [5, 5], [6, 5], [6, 5], [6, 6], [6, 6], [7, 6]]))}`, l >= 3 ? 'hay que girar las piezas' : 'sin girar las piezas'],
  diferencias: (l) => [`${tier(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 7])} diferencias`, l <= 3 ? 'grandes' : l <= 6 ? 'medianas' : 'pequeñas'],
  colorear: (l) => [`${tier(l, [6, 6, 7, 7, 8, 8, 9, 9, 10, 10])} colores`, l <= 3 ? 'zonas grandes' : l <= 6 ? 'zonas medianas' : 'zonas pequeñas'],
  deslizante: (l) => [`cuadro de ${cuadro(l >= 6 ? 4 : 3)}`, l <= 1 ? 'piezas numeradas' : null, l <= 3 ? 'poco desordenado' : l <= 7 ? 'bastante desordenado' : 'muy desordenado'],
  puzle: (l) => { const n = tier(l, [3, 3, 3, 3, 4, 4, 4, 4, 5, 5]), f = tier(l, [3, 2, 0, 0, 6, 4, 2, 0, 0, 0]); return [`${n * n} piezas`, f ? `${f} ya colocadas` : 'ninguna colocada']; },
  parejas: (l) => [`${tier(l, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10])} parejas`],
  eco: (l) => [`${tier(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6])} campanas`, `hasta ${tier(l, [3, 4, 4, 5, 5, 6, 7, 7, 8, 9])} campanadas`, l <= 3 ? 'despacio' : l <= 7 ? 'algo más deprisa' : 'deprisa'],
  escalera: (l) => [`${tier(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7])} campanas`, l <= 3 ? 'sonidos muy distintos' : l <= 6 ? 'sonidos más parecidos' : 'sonidos muy parecidos'],
  parejas_son: (l) => [`${tier(l, [3, 4, 4, 5, 5, 6, 6, 7, 8, 8])} parejas`, l <= 4 ? 'instrumentos distintos' : l <= 7 ? 'instrumentos y melodías cortas' : 'melodías parecidas'],
  melodia: (l) => [`hasta ${tier(l, [10, 14, 18, 24, 30, 36, 24, 32, 40, 48])} notas`, l >= 7 ? 'de memoria' : 'con la tecla iluminada'],
  palmas: (l) => [`${tier(l, [2, 2, 3, 3, 3, 3, 3, 4, 4, 4])} ritmos`, l <= 4 ? 'con el dibujo del ritmo a la vista' : l <= 7 ? 'el dibujo se ve solo al escuchar' : 'solo de oído'],
  distinto: (l) => [`${tier(l, [3, 3, 4, 4, 4, 5, 5, 5, 6, 6])} rondas`, `${l >= 7 ? 4 : 3} versiones`, l <= 3 ? 'el cambio se nota mucho' : l <= 6 ? 'el cambio se nota menos' : 'cambios muy pequeños'],
};

export const HOW_IDS = Object.keys(COMO);
export const howTo = (id) => COMO[id] || null;
// theme: temática elegida al entrar. En los juegos de palabras cambia algo, y se dice lo primero
export function levelInfo(id, lv, theme = null) {
  if (!NIVEL[id]) return null;
  return [theme && CON_TEMA[id] && CON_TEMA[id](THEME_WORD[theme]), ...NIVEL[id](lv)].filter(Boolean);
}
