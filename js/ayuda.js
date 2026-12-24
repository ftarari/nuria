// Cómo se juega a cada cosa (hoja del botón «?») y qué cambia con el nivel en cada juego.
// Al cambiar un generador hay que repasar aquí su línea de NIVEL.
import { tier } from './util.js';
import { levelOf } from './ex/mesa.js';
import { DISTINTO, PAREJAS } from './ex/musica.js';
import { THEME_WORD } from './ex/vocab.js';
import { MEZCLA } from './ex/diferencias.js';
import { FINO } from './ex/colorear.js';
import { PIEZAS, GUIA } from './ex/puzle.js';
import { BI } from './botones.js';
import { gemelasN } from './ex/gemelas.js';
import { encargo } from './ex/hilera.js';
import { nivelSol } from './ex/solitario.js';
import { nivelSdk } from './ex/sudoku.js';
import { ladoMos } from './ex/nonograma.js';
import { nivelBlq } from './ex/bloques.js';
import { h, adapta } from './ui.js';

// Qué cambia en cada juego de palabras si se elige una temática (d: «del cine», «de la música»…)
const CON_TEMA = {
  escondida: (d) => `una palabra ${d}`, tablero: (d) => `las palabras ${d} valen el doble`, atril: (d) => `fichas de una palabra ${d}`,
  vecinas: (d) => `con palabras ${d} escondidas`, crucigrama: (d) => `con palabras ${d}`, sopa: (d) => `solo palabras ${d}`,
  gemelas: (d) => `con dibujos ${d}`, hilera: (d) => `con dibujos ${d}`, sudoku: (d) => `con dibujos ${d}`,
};
// Lo que pone debajo de «Automática» en los juegos en los que la temática solo cuenta si se elige
const AUTO = { gemelas: 'Dibujos de todas', hilera: 'Una en cada partida', sudoku: 'Con números', parejas_son: 'Ópera, zarzuela y lo tuyo' };
export const autoTheme = (id, elegida) => (elegida ? AUTO[id] || 'Todas las palabras' : 'Va cambiando sola');
const META = 'Las palabras que se piden son la meta, no el máximo: arriba pone cuántas se pueden formar. Al conseguirla puedes pulsar «Terminar» o seguir: cada palabra más da monedas extra.';
const DOS_DEDOS = 'Si las casillas te quedan pequeñas, amplía el tablero con dos dedos.';

const VER = 'Para ver mejor las imágenes, amplíalas con dos dedos.';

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
  atril: ['Forma palabras con las fichas. En cada palabra, cada ficha se usa una vez.', 'Toca una ficha para usarla y vuelve a tocarla para devolverla. «Borrar» quita la última y, si lo mantienes pulsado, todas. Cuando tengas la palabra, pulsa «Enviar».', META, 'Vale cualquier palabra del diccionario o de las temáticas que tenga las letras que se piden. Si eliges una temática, las fichas salen de una palabra suya.'],
  vecinas: ['Forma palabras uniendo letras que se toquen, también en diagonal.', 'Ve tocando las letras o pasa el dedo de una a otra. Una línea une las que llevas. «Borrar» quita la última y, si lo mantienes pulsado, todas. Cuando tengas la palabra, pulsa «Enviar».', META,
    'Aparte de la meta hay un extra: una palabra escondida, con su pista. No hace falta encontrarla, pero cuenta como una más y también da monedas.',
    'Vale cualquier palabra del diccionario o de las temáticas que tenga las letras que se piden. Si eliges una temática, en el cuadro hay escondidas palabras suyas.'],
  crucigrama: ['Toca una casilla y escribe la palabra que responde a la definición de abajo.', 'Toca otra vez la misma casilla para cambiar entre horizontal y vertical. Todas las letras sirven para dos palabras.', 'Con las flechas pasas a otra definición. Si tocas la definición, sale la lista entera.', '«Una letra» pone la de la casilla elegida, y «Ver fallos» marca en rojo las que no van.', 'Las tildes no cuentan. Si eliges una temática, muchas de las palabras y de las definiciones son suyas.', DOS_DEDOS],
  grupos: ['Hay dieciséis palabras, y van de cuatro en cuatro. Busca cuatro que tengan algo en común y pulsa «Enviar».', 'Hay trampas: muchas palabras parecen de dos o tres grupos. Piensa en sus otros significados y en frases hechas, y empieza por el grupo que solo pueda ser de una manera.', 'Solo hay una forma de repartirlas todas. «Pista» dice qué tienen en común cuatro de ellas.'],
  sopa: ['Busca en el cuadro las palabras de la lista.', 'Pasa el dedo de la primera letra a la última, o toca una y después la otra.', 'Si eliges una temática, todas las palabras son de ella.', DOS_DEDOS],
  // Fichas y lógica
  gemelas: ['Retira los azulejos de dos en dos: tienen que ser iguales y estar libres.', 'Un azulejo está libre si no tiene otro encima y le queda libre un lado, el izquierdo o el derecho.', 'Cada partida tiene una forma distinta. Si te quedas sin parejas, «Mezclar» cambia de sitio los que quedan.', DOS_DEDOS],
  hilera: ['Cambia de sitio dos azulejos vecinos para que queden tres o más iguales en línea. Toca uno y después el de al lado, o desliza el dedo.', 'Arriba está el encargo: reunir unos cuantos azulejos, limpiar las casillas con cal haciendo líneas encima, o las dos cosas.', 'Con cuatro en línea sale un azulejo que quita una fila o una columna entera; en forma de L o de T, uno que quita todo lo que lo rodea; con cinco, una estrella que quita todos los de un dibujo.', 'Puedes hacer todos los movimientos que quieras.'],
  solitario: ['Es el solitario clásico. Hay que subir las cuatro familias a los huecos de arriba, en orden: del as al rey.', 'En las columnas, las cartas se ponen de mayor a menor y alternando rojas y negras. Se puede mover una carta o una tira ya ordenada. En una columna vacía solo puede ir un rey.', 'Arrastra las cartas o, más rápido, tócalas: van solas al mejor sitio. Toca el mazo para sacar más; al acabarse, vuelve a empezar.', 'Todas las partidas se pueden resolver.'],
  combinar: ['Desliza el dedo hacia un lado: todas las fichas se mueven a la vez.', 'Cuando chocan dos letras iguales se convierten en la siguiente: dos A forman una B, dos B una C…', 'Arriba ves hasta qué letra hay que llegar.'],
  sudoku: ['Rellena el cuadro de modo que cada número salga una sola vez en cada fila, en cada columna y en cada recuadro.', 'Toca una casilla vacía y después el número. Los que se repiten se marcan en rojo.', 'Con «Notas» puedes apuntar en pequeño los que podrían ir en una casilla.', 'Arriba puedes cambiar los números por dibujos. El juego es el mismo.', DOS_DEDOS],
  nonograma: ['Los números dicen cuántas casillas seguidas se pintan en cada fila y en cada columna. «3 1» son tres seguidas, al menos un hueco y una más.', 'Elige abajo la marca y toca las casillas, o pasa el dedo por varias. Si repites la misma marca, se quita.', '«Sí» pinta la casilla y «No» la descarta. «Quizá sí» y «Quizá no» son para lo que aún no tienes claro: no cuentan hasta que las cambies por «Sí».', DOS_DEDOS],
  caminos: ['Une cada punto con el otro de su color: arrastra el dedo de uno a otro.', 'Los caminos no se pueden cruzar.', 'Lo mejor es que, al terminar, no quede ninguna casilla vacía.', DOS_DEDOS],
  bloques: ['Encaja todas las piezas sin dejar huecos.', 'Arrastra cada pieza a su sitio. Para girarla, tócala: vale abajo y también cuando ya está en el tablero.', 'Mientras la arrastras, también gira si tocas la pantalla con otro dedo.', 'Si una pieza no cabe, se queda levantada hasta que la gires o la muevas. Para quitarla, arrástrala fuera.'],
  // Con cuadros e imágenes
  diferencias: ['Las dos imágenes son casi iguales, pero en una falta algo, sobra algo, o una cosa ha cambiado de color, de forma o de sitio. Toca cada diferencia, en cualquiera de las dos.', 'Con dos dedos puedes ampliar: las dos imágenes se mueven a la vez, para compararlas de cerca.', '«Pista» señala por dónde queda una.'],
  colorear: ['Elige un color abajo y toca las zonas que llevan su número: aparece en ellas la imagen de verdad. Las que tocan ahora salen en amarillo.', 'Con dos dedos puedes ampliar el dibujo para llegar a las zonas pequeñas, y con uno moverlo.', '«Buscar zonas» enseña las que quedan del color elegido. «Ver la imagen», cómo va a quedar.', 'Si lo dejas a medias, la próxima vez que entres en ese nivel sigues por donde ibas.'],
  deslizante: ['El cuadro está desordenado y le falta una pieza. Toca una que esté junto al hueco para moverla.', 'Sigue hasta recomponerlo.', VER],
  puzle: ['Todas las piezas están fuera, abajo. Arrástralas hacia arriba hasta su sitio, o toca una pieza y después el lugar donde va. Hacia los lados, la bandeja se desliza para ver las demás.', 'Cuando una pieza está en su sitio, encaja y se queda fija. Si no, se queda suelta donde la dejes, y puedes volver a cogerla o devolverla abajo.', 'Con dos dedos puedes ampliar el recuadro.', '«Bordes» deja en la bandeja solo las piezas del borde, para empezar por ahí. «Pista» dice dónde va una pieza. «Imagen» enseña cómo tiene que quedar.', 'Si lo dejas a medias, la próxima vez que entres en ese nivel sigues por donde ibas.'],
  parejas: ['Toca dos cartas para darles la vuelta. Si son iguales, se quedan descubiertas.', 'Recuerda dónde está cada una.', VER],
  // Música
  eco: ['Escucha las campanas y tócalas en el mismo orden. No hace falta llevar el ritmo.', 'Lo que suena es el comienzo de una melodía, cada vez un poco más largo. Al completarlo se oye cómo sigue.', 'Si te equivocas, puedes volver a intentarlo una vez.'],
  escalera: ['Toca una campana para oírla y después toca su sitio en la escalera.', 'La más grave va abajo y la más aguda, arriba.'],
  parejas_son: ['Toca dos cartas para escucharlas. Si suena la misma música, son pareja.', 'Son grabaciones de ópera y zarzuela, y también trozos de las canciones que hayas añadido en «Lo mío». Las de zarzuela y algunas de ópera son de discos de hace un siglo, y se nota. No hace falta conocerlas, ni esperar a que acaben: puedes tocar otra carta en cuanto quieras.', 'Al encontrar una pareja se lee qué es, y al final puedes volver a escucharlas todas.'],
  melodia: ['Toca en el teclado la melodía que suena, a tu ritmo.', 'En los niveles bajos se ilumina la tecla que toca. En los altos hay que recordar cada trozo; si te equivocas, se ilumina la tecla buena.'],
  palmas: ['Escucha el ritmo y repítelo tocando el recuadro grande.', 'Puedes ir a tu velocidad: lo que cuenta es la forma del ritmo.'],
  distinto: ['Vas a oír varias versiones de una melodía. Todas dicen lo mismo menos una, que cambia en un solo punto.', 'El instrumento y el tono pueden variar de una a otra: eso no cuenta. Fíjate en si la melodía sube, baja y dura lo mismo.', 'Toca un número para volver a escuchar esa versión y, cuando lo tengas claro, pulsa «Enviar».', 'Desde el nivel 4, si aciertas hay que decir también en qué nota está el cambio.'],
  // Más cortos
  intrusa: ['Todas las palabras son del mismo grupo menos una. Toca la que no encaja.'],
  sinonimos: ['Fíjate en si se pide una palabra que signifique lo mismo o lo contrario, y tócala.'],
  titulos: ['Toca la palabra que falta.'],
  ordenar: ['Toca las palabras en el orden correcto. Para quitar una ya colocada, tócala.'],
  anagrama: ['Con las letras se forma una palabra. Tócalas en orden; para quitar una ya colocada, tócala.', 'La pista de arriba dice de qué se trata. Tienes tres intentos.'],
  analogias: ['Busca qué relación hay entre las dos primeras palabras y elige la que mantiene la misma relación.'],
  fluidez: ['Toca todas las palabras que cumplan lo que se pide y pulsa «Enviar».', 'Debajo de la pregunta pone cuántas hay.'],
  lectura: ['Lee el texto con calma. Cuando sigas adelante se ocultará, y después vienen las preguntas.', 'Todas las respuestas están en el texto.'],
  recordar: ['Primero mira bien unas imágenes. Después tendrás que reconocerlas entre otras.', VER],
  emparejar: ['Primero fíjate en el nombre de cada imagen.', 'Después toca una imagen y luego el nombre que llevaba.', VER],
  detalle: ['El recuadro de arriba es un trozo ampliado de una de las imágenes. Toca la imagen a la que pertenece.', VER],
  donde: ['Recuerda en qué sitio está cada imagen. Después se tapan, y hay que decir dónde estaba cada una.', VER],
  reconocer: ['Lee los datos de cada ficha. Después se ocultan, y te preguntaremos por ellos.', 'Todo lo que se pregunta está en las fichas.', VER],
  patron: ['Memoriza qué casillas están iluminadas. Cuando se apaguen, tócalas.'],
  secuencia_img: ['Las imágenes aparecen de una en una. Después, tócalas en el mismo orden. Para corregir, pulsa «Borrar».', VER],
  tocar: ['Toca los números en orden, de menor a mayor. En los niveles altos se alternan con letras: 1, A, 2, B…', 'Lo importante es el orden, no la rapidez.'],
  simon: ['Mira en qué orden se encienden los botones y tócalos en el mismo orden.', 'Si te equivocas, puedes volver a verlo una vez.'],
  series: ['Busca la regla que sigue la serie y elige lo que viene después.'],
  cronologia: ['Toca las fichas en el orden que se pide. Para corregir, pulsa «Borrar».', 'A partir del nivel 3, los datos se ven antes y hay que recordarlos.', VER],
  clasificar: ['Van saliendo de una en una. Toca el grupo al que pertenece cada una.'],
  comparar: ['Calcula las dos operaciones y toca la que se pide.'],
  logica: ['Con las pistas se puede deducir el orden. Léelas y toca la respuesta.'],
  diferente: ['Todos los símbolos son iguales menos uno. Tócalo.', DOS_DEDOS],
  stroop: ['Fíjate bien en la pregunta: a veces cuenta el color de las letras y a veces lo que dice la palabra.'],
};

const o = (a, b) => (a === b ? String(a) : `${a} o ${b}`);
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const cuadro = (n, m = n) => `${n} × ${m}`;
const LET = 'ABCDEFGHI';
const PALABRA = (l) => (l <= 1 ? 'palabras sencillas' : l <= 4 ? 'palabras corrientes' : 'también palabras poco corrientes');
const NIVEL = {
  escondida: (l) => [`${o(...tier(l, [[5, 5], [5, 5], [5, 5], [5, 6], [5, 6], [6, 6], [6, 7], [6, 7], [7, 7], [7, 7]]))} letras`, l <= 1 ? '7 intentos' : '6 intentos', l <= 2 ? 'pista a la vista' : 'pista si la pides', l <= 2 ? 'palabras más corrientes' : l <= 5 ? 'más términos propios' : 'más términos propios y nombres'],
  tablero: (l) => { const x = levelOf(l); return [`tablero de ${cuadro(x.n)}`, `${x.turns} turnos`, `meta: ${x.goal} puntos`, x.blanks ? pl(x.blanks, 'comodín', 'comodines') : 'sin comodines', x.hints === Infinity ? 'pistas sin límite' : pl(x.hints, 'pista', 'pistas')]; },
  atril: (l) => [`meta: ${tier(l, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10])} palabras`, `de ${l <= 1 ? 3 : 4} letras o más`, `${l <= 2 ? '6 o 7' : '7 u 8'} fichas`],
  vecinas: (l) => [`tablero de ${cuadro(l <= 4 ? 4 : 5)}`, `meta: ${tier(l, [5, 5, 6, 6, 7, 7, 8, 8, 9, 10])} palabras`, `de ${l <= 2 ? 3 : 4} letras o más`],
  crucigrama: (l) => [`cuadro de ${tier(l, ['5 × 5', '6 × 5', '8 × 7', '8 × 8', '9 × 8', '10 × 8', '10 × 9', '10 × 9', '10 × 10', '11 × 10'])}`, `unas ${tier(l, [10, 12, 22, 26, 28, 32, 35, 35, 40, 41])} palabras`, `definiciones ${l <= 2 ? 'directas' : l <= 5 ? 'casi todas directas' : l <= 7 ? 'directas y rebuscadas' : 'casi todas rebuscadas'}`],
  grupos: (l) => [l <= 1 ? 'grupos muy distintos' : l <= 4 ? 'algunas palabras engañan' : l <= 7 ? 'muchas palabras engañan' : 'casi todas las palabras engañan', l <= 1 ? 'cosas de la misma clase' : l <= 3 ? 'también otros significados' : 'también frases hechas y juegos de letras'],
  sopa: (l) => [`${cuadro(tier(l, [8, 8, 9, 9, 10, 10, 10, 11, 11, 11]))} letras`, `${tier(l, [5, 6, 6, 7, 8, 8, 9, 10, 11, 12])} palabras`, l < 2 ? 'en horizontal y vertical' : l < 5 ? 'también en diagonal' : 'en diagonal y al revés'],
  gemelas: (l) => [`${gemelasN(l)} azulejos`, l <= 6 ? 'los que no están libres salen más oscuros' : 'sin marcar los que están libres'],
  hilera: (l) => { const e = encargo(l); return [`${e.tipos} dibujos distintos`, `reunir ${e.de}${e.cuantos > 1 ? ` de cada uno de ${e.cuantos}` : ' iguales'}${e.cal ? ' o limpiar la cal' : ''}`]; },
  solitario: (l) => { const n = nivelSol(l); return [n.draw === 1 ? 'el mazo da una carta' : 'el mazo da tres cartas', n.max >= 0.9 ? 'partidas fáciles' : n.max >= 0.5 ? 'partidas normales' : 'partidas difíciles']; },
  combinar: (l) => [`hay que llegar a la ${LET[tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 9]) - 1]}`],
  sudoku: (l) => { const n = nivelSdk(l); return [`cuadro de ${cuadro(n.n)}`, `${n.dados} números ya puestos`, n.tec === 1 ? 'deducciones sencillas' : 'deducciones difíciles']; },
  nonograma: (l) => [`mosaico de ${cuadro(ladoMos(l))}`],
  caminos: (l) => [`tablero de ${cuadro(tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 8]))}`, `${tier(l, [4, 5, 5, 6, 6, 6, 7, 7, 8, 8])} colores`],
  bloques: (l) => [`tablero de ${cuadro(...nivelBlq(l))}`, l >= 2 ? 'hay que girar las piezas' : 'sin girar las piezas'],
  diferencias: (l) => [`${tier(l, MEZCLA).reduce((a, b) => a + b)} diferencias`, l <= 2 ? 'casi todas se ven bien' : l <= 5 ? 'algunas son sutiles' : l <= 8 ? 'muchas son sutiles' : 'casi todas son muy sutiles'],
  colorear: (l) => [`unas ${tier(l, [45, 55, 70, 95, 120, 155, 185, 230, 265, 325])} zonas`, `${tier(l, FINO)[2]} colores`],
  deslizante: (l) => [`cuadro de ${cuadro(l >= 6 ? 4 : 3)}`, l <= 1 ? 'piezas numeradas' : null, l <= 3 ? 'poco desordenado' : l <= 7 ? 'bastante desordenado' : 'muy desordenado'],
  puzle: (l) => [`unas ${tier(l, PIEZAS)} piezas`, l <= 3 ? 'la imagen y el corte se transparentan en el recuadro' : tier(l, GUIA) ? 'la imagen se transparenta un poco' : 'el recuadro está vacío'],
  parejas: (l) => [`${tier(l, [4, 5, 5, 6, 6, 7, 8, 8, 9, 10])} parejas`],
  eco: (l) => [tier(l, ['3 campanas', '3 o 4 campanas', '4 campanas', '4 o 5 campanas', '4 o 5 campanas', '5 o 6 campanas', '5 o 6 campanas', '6 o 7 campanas', 'de 6 a 8 campanas', '7 u 8 campanas']), l <= 3 ? 'melodías cortas' : l <= 6 ? 'melodías algo más largas' : 'melodías largas', l <= 3 ? 'despacio' : l <= 7 ? 'algo más deprisa' : 'deprisa'],
  escalera: (l) => [`${tier(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7])} campanas`, l <= 3 ? 'sonidos muy distintos' : l <= 6 ? 'sonidos más parecidos' : 'sonidos muy parecidos'],
  parejas_son: (l, th) => [`${PAREJAS[l - 1][0]} parejas`, th === 'mio' ? (l >= 9 ? 'dos trozos de una misma canción' : 'trozos de tus canciones') : l <= 2 ? 'músicas muy distintas' : l <= 5 ? 'músicas distintas' : l <= 8 ? 'músicas más parecidas' : 'todas del mismo tipo de voz o de orquesta'],
  melodia: (l) => [`hasta ${tier(l, [10, 14, 18, 24, 30, 36, 24, 32, 40, 48])} notas`, l >= 7 ? 'de memoria' : 'con la tecla iluminada'],
  palmas: (l) => [`${tier(l, [2, 2, 3, 3, 3, 3, 3, 4, 4, 4])} ritmos`, l <= 4 ? 'con el dibujo del ritmo a la vista' : l <= 7 ? 'el dibujo se ve solo al escuchar' : 'solo de oído'],
  intrusa: (l) => [`${tier(l, [4, 5, 5, 5, 6, 6, 6, 6, 6, 6])} palabras`, l <= 2 ? 'la intrusa es de algo muy distinto' : 'la intrusa es de algo parecido', PALABRA(l)],
  sinonimos: (l) => [`${l <= 4 ? 4 : 5} respuestas`, PALABRA(l), l >= 4 ? 'con alguna trampa' : null],
  titulos: (l) => [`${tier(l, [4, 4, 4, 5, 5, 5, 5, 6, 6, 6])} respuestas`, l <= 3 ? 'muy distintas entre sí' : 'parecidas entre sí'],
  ordenar: (l) => [`frases de unas ${tier(l, [5, 5, 6, 6, 7, 8, 8, 9, 10, 11])} palabras`],
  anagrama: (l) => [`palabras de ${o(...tier(l, [[5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [7, 9], [8, 10], [8, 11], [9, 12], [10, 13]])).replace(/(\d+) o (\d+)/, (t, a, b) => (b - a > 1 ? `${a} a ${b}` : t))} letras`, l <= 1 ? 'la primera ya está puesta' : null],
  analogias: (l) => [`${l <= 4 ? 4 : 5} respuestas`, l <= 1 ? 'relaciones sencillas' : l <= 4 ? 'relaciones normales' : 'relaciones más rebuscadas'],
  fluidez: (l) => [`buscar ${tier(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 7])} entre ${tier(l, [8, 9, 9, 10, 12, 12, 12, 14, 14, 14])} palabras`, l <= 3 ? 'las demás son muy distintas' : 'las demás se parecen'],
  lectura: (l) => [l <= 3 ? 'el texto se queda a la vista' : 'el texto se oculta antes de preguntar', `${l <= 1 ? 2 : 3} preguntas`],
  recordar: (l) => { const k = tier(l, [3, 4, 4, 5, 5, 6, 6, 7, 8, 9]); return [`${k} imágenes`, `después, entre ${k + tier(l, [2, 3, 3, 4, 4, 5, 5, 6, 6, 7])}`, l >= 4 ? 'parecidas entre sí' : null]; },
  emparejar: (l) => [`${tier(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6])} imágenes con su nombre`],
  detalle: (l) => [`${tier(l, [3, 4, 4, 4, 4, 6, 6, 6, 6, 6])} imágenes`, l <= 3 ? 'el trozo es grande' : l <= 6 ? 'el trozo es pequeño' : 'el trozo es muy pequeño', l >= 4 ? 'imágenes parecidas entre sí' : null],
  donde: (l) => [`${tier(l, [4, 6, 6, 9, 9, 9, 12, 12, 16, 16])} imágenes`, `${l <= 2 ? 2 : l <= 7 ? 3 : 4} preguntas`],
  secuencia_img: (l) => [`${tier(l, [4, 4, 5, 5, 6, 6, 7, 7, 8, 9])} imágenes`, l <= 1 ? 'pasan despacio' : l <= 4 ? 'pasan a ritmo normal' : 'pasan algo más deprisa'],
  reconocer: (l) => [pl(l <= 1 ? 1 : l <= 4 ? 2 : 3, 'ficha', 'fichas'), `${l <= 1 ? 2 : l <= 6 ? 3 : 4} preguntas`],
  patron: (l) => [`cuadro de ${cuadro(tier(l, [3, 4, 4, 4, 4, 5, 5, 5, 6, 6]))}`, `${tier(l, [4, 5, 5, 6, 7, 8, 8, 9, 11, 13])} casillas iluminadas`],
  simon: (l) => [`${tier(l, [4, 4, 5, 5, 6, 6, 7, 8, 9, 10])} pasos`, `${l >= 5 ? 6 : 4} botones`, l <= 1 ? 'despacio' : l <= 4 ? 'a ritmo normal' : l <= 8 ? 'algo más deprisa' : 'deprisa'],
  series: (l) => [l <= 1 ? 'sumar, restar o doblar' : l <= 3 ? 'reglas que alternan o van creciendo' : l <= 5 ? 'también dos series mezcladas' : 'series mezcladas y reglas dobles', 'alguna vez, con letras'],
  logica: (l) => { const n = tier(l, [3, 4, 4, 4, 5, 5, 5, 6, 6, 6]); return [`${n} personas`, `${n - 1} pistas`, l <= 1 ? 'todas dichas igual' : 'algunas dichas al revés']; },
  comparar: (l) => ['4 parejas de cuentas', l <= 2 ? 'sumas y restas' : l <= 4 ? 'restas y multiplicaciones' : l <= 6 ? 'multiplicar y restar' : 'multiplicar y sumar'],
  clasificar: (l) => [`unas ${tier(l, [5, 6, 6, 7, 8, 8, 9, 9, 10, 10])} fichas`, `${l >= 4 ? 3 : 2} grupos`],
  cronologia: (l) => [`${tier(l, [4, 4, 4, 5, 5, 5, 6, 6, 6, 6])} fichas`, l <= 2 ? 'con la fecha a la vista' : 'la fecha se oculta antes de ordenar', l <= 2 ? 'fechas separadas' : l <= 6 ? 'fechas más cercanas' : 'fechas muy cercanas'],
  diferente: (l) => [`${l >= 7 ? 4 : 3} cuadros de ${cuadro(tier(l, [4, 4, 5, 5, 5, 6, 6, 6, 7, 7]))}`, l <= 2 ? 'dibujos parecidos' : l <= 5 ? 'letras parecidas' : 'letras muy parecidas'],
  stroop: (l) => [`${tier(l, [7, 8, 8, 9, 9, 10, 10, 11, 12, 12])} palabras`, `${l <= 1 ? 3 : l <= 6 ? 4 : 5} colores`, l <= 3 ? 'siempre se pregunta por el color' : 'a veces se pregunta por la palabra'],
  tocar: (l) => [`${tier(l, [7, 8, 9, 10, 10, 12, 12, 14, 15, 16])} fichas`, l <= 4 ? 'solo números' : 'a veces, números y letras alternados'],
  distinto: (l) => { const d = DISTINTO[l - 1]; return [`${d.V} versiones de ${d.k} notas`, d.tono ? 'instrumentos y tonos distintos' : d.inst ? 'instrumentos distintos' : 'el mismo instrumento', l <= 2 ? 'el cambio se nota bastante' : l <= 6 ? 'el cambio se nota menos' : 'cambios muy pequeños', d.donde && 'hay que decir qué nota cambia'].filter(Boolean); },
};

export const HOW_IDS = Object.keys(COMO);

// Los botones comunes de cada juego (js/botones.js), explicados al final del «?». k: tecla de borrar del teclado, b: Borrar,
// p: Borrar en las palmas, d: Deshacer, t: Terminar, g: la partida a medias se guarda sola
const BOTONES = {
  escondida: 'kt', crucigrama: 'ktg', atril: 'bt', vecinas: 'bt', grupos: 'bt', tablero: 'bt', sudoku: 'bt', nonograma: 'bt', caminos: 'bt', bloques: 'bt', anagrama: 'bt',
  ordenar: 'b', cronologia: 'b', secuencia_img: 'b', escalera: 'b', palmas: 'p', solitario: 'dt', combinar: 'dt', gemelas: 'dt',
  sopa: 't', hilera: 't', diferencias: 't', deslizante: 't', colorear: 'tg', puzle: 'tg',
};
const A_DOS = { escondida: 'k', atril: 'b', vecinas: 'b', grupos: 'b', tablero: 'b' };
const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const QUE = {
  k: [BI.borrar, 'La tecla de borrar', 'quita la última letra. Si la mantienes pulsada, la palabra entera.'],
  b: [BI.borrar, 'Borrar', 'quita lo último que has puesto. Si lo mantienes pulsado, lo quita todo.'],
  p: [BI.borrar, 'Borrar', 'quita las palmadas que llevas, para repetir el ritmo desde el principio.'],
  d: [BI.deshacer, 'Deshacer', 'vuelve atrás la última jugada.'],
  t: [BI.terminar, 'Terminar', 'acaba la partida y enseña el resultado.'],
  x: [X, 'La ✕ de arriba', 'sale del juego. La partida se queda a medias y no puntúa.'],
  g: [X, 'La ✕ de arriba', 'sale y guarda lo que llevas, para seguirlo otro día.'],
  X: [X, 'La ✕ de arriba', 'sale y guarda la partida para otro día. Ahí también se puede terminar antes de tiempo.'],
};
export function buttonsHelp(id, duo = false) {
  const l = duo ? (A_DOS[id] || '') + 'X' : BOTONES[id] ? BOTONES[id] + (BOTONES[id].endsWith('g') ? '' : 'x') : '';
  return l ? h('div', { class: 'howbtn' }, ...[...l].map((k) => h('div', {}, h('i', { html: QUE[k][0] }), h('span', {}, h('b', {}, QUE[k][1]), ' ' + QUE[k][2])))) : null;
}

export const howTo = (id) => (COMO[id] ? COMO[id].map(adapta).filter(Boolean) : null);
// theme: temática elegida al entrar. En los de palabras y en algunos de fichas cambia algo, y se dice lo primero
export function levelInfo(id, lv, theme = null) {
  if (!NIVEL[id]) return null;
  return [theme && CON_TEMA[id] && CON_TEMA[id](THEME_WORD[theme]), ...NIVEL[id](lv, theme)].filter(Boolean);
}
