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
import { NIVELES } from './ex/logica.js';
import { casillas } from './ex/bloques-formas.js';
import { conRazon } from './ex/intrusa.js';
import { NIVELES as NIV_SIN } from './ex/sinonimos.js';
import { NIVELES as NIV_ANA } from './ex/anagrama.js';
import { NIVELES as NIV_AGI } from './ex/analogias.js';
import { RECORDAR, PAREJAS_IMG, NOMBRES } from './ex/mem.js';
import { h, adapta } from './ui.js';

// Qué cambia en cada juego de palabras si se elige una temática (d: «del cine», «de la música»…)
const CON_TEMA = {
  escondida: (d) => `una palabra ${d}`, tablero: (d) => `las palabras ${d} valen el doble`, atril: (d) => `fichas de una palabra ${d}`,
  vecinas: (d) => `con palabras ${d} escondidas`, crucigrama: (d) => `con palabras ${d}`, sopa: (d) => `solo palabras ${d}`,
  gemelas: (d) => `con dibujos ${d}`, hilera: (d) => `con dibujos ${d}`, sudoku: (d) => `con dibujos ${d}`, logica: (d) => `con una situación ${d}`, anagrama: (d) => `palabras ${d}`,
};
// Lo que pone debajo de «Automática» en los juegos en los que la temática solo cuenta si se elige
const AUTO = { gemelas: 'Dibujos de todas', hilera: 'Una en cada partida', sudoku: 'Con números', logica: 'Situaciones de cada día', anagrama: 'Palabras corrientes', parejas_son: 'Ópera, zarzuela y lo tuyo' };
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
  sopa: ['Busca en el cuadro las palabras de la lista.', 'Pasa el dedo de la primera letra a la última, o toca una y después la otra.', 'Si eliges una temática, todas las palabras son de ella.', DOS_DEDOS],
  // Fichas y lógica
  gemelas: ['Retira los azulejos de dos en dos: tienen que ser iguales y estar libres.', 'Un azulejo está libre si no tiene otro encima y le queda libre un lado, el izquierdo o el derecho.', 'Cada partida tiene una forma distinta. Si te quedas sin parejas, «Mezclar» cambia de sitio los que quedan.', DOS_DEDOS],
  hilera: ['Cambia de sitio dos azulejos vecinos para que queden tres o más iguales en línea. Toca uno y después el de al lado, o desliza el dedo.', 'Arriba está el encargo: reunir unos cuantos azulejos, limpiar las casillas con cal haciendo líneas encima, o las dos cosas.', 'Con cuatro en línea sale un azulejo que quita una fila o una columna entera; en forma de L o de T, uno que quita todo lo que lo rodea; con cinco, una estrella que quita todos los de un dibujo.', 'Puedes hacer todos los movimientos que quieras.'],
  solitario: ['Es el solitario clásico. Hay que subir las cuatro familias a los huecos de arriba, en orden: del as al rey.', 'En las columnas, las cartas se ponen de mayor a menor y alternando rojas y negras. Se puede mover una carta o una tira ya ordenada. En una columna vacía solo puede ir un rey.', 'Arrastra las cartas o, más rápido, tócalas: van solas al mejor sitio. Toca el mazo para sacar más; al acabarse, vuelve a empezar.', 'Todas las partidas se pueden resolver.'],
  combinar: ['Desliza el dedo hacia un lado: todas las fichas se mueven a la vez.', 'Cuando chocan dos letras iguales se convierten en la siguiente: dos A forman una B, dos B una C…', 'Arriba ves hasta qué letra hay que llegar.'],
  sudoku: ['Rellena el cuadro de modo que cada número salga una sola vez en cada fila, en cada columna y en cada recuadro.', 'Toca una casilla vacía y después el número. Los que se repiten se marcan en rojo.', 'Con «Notas» puedes apuntar en pequeño los que podrían ir en una casilla.', 'Arriba puedes cambiar los números por dibujos. El juego es el mismo.', DOS_DEDOS],
  nonograma: ['Los números dicen cuántas casillas seguidas se pintan en cada fila y en cada columna. «3 1» son tres seguidas, al menos un hueco y una más.', 'Hay dos lápices: «Se pinta» y «No se pinta». Con un toque marcas «quizá»; con otro toque en la misma casilla, seguro; con el tercero se quita. También puedes pasar el dedo por varias seguidas.',
    'Para usar el otro lápiz sin cambiarlo, deja el dedo quieto en la casilla un momento.', 'El mosaico está resuelto cuando todos los números cuadran, aunque queden casillas en «quizá».', DOS_DEDOS],
  caminos: ['Une cada punto con el otro de su color: arrastra el dedo de uno a otro.', 'Los caminos no se pueden cruzar.', 'Lo mejor es que, al terminar, no quede ninguna casilla vacía.', DOS_DEDOS],
  logica: ['A cada persona le toca una cosa distinta de cada columna. Con las pistas se averigua todo, sin tener que adivinar.', 'Toca una casilla y elige debajo la respuesta. Las letras pequeñas son las iniciales de las que aún pueden ser.',
    'Para descartar una, mantenla pulsada o usa «Tachar».', 'Cuando ya no necesites una pista, tócala: se encoge y deja sitio. Si vuelves a tocarla, se ve entera.'],
  bloques: ['Encaja todas las piezas sin dejar huecos. El tablero puede tener cualquier forma, y también agujeros: esos se quedan vacíos.', 'Arrastra cada pieza a su sitio. Para girarla, tócala: vale abajo y también cuando ya está en el tablero.', 'Mientras la arrastras, también gira si tocas la pantalla con otro dedo.', 'Si una pieza no cabe, se queda levantada hasta que la gires o la muevas. Para quitarla, arrástrala fuera.'],
  // Con cuadros e imágenes
  diferencias: ['Las dos imágenes son casi iguales, pero en una falta algo, sobra algo, o una cosa ha cambiado de color, de forma o de sitio. Toca cada diferencia, en cualquiera de las dos.', 'Con dos dedos puedes ampliar: las dos imágenes se mueven a la vez, para compararlas de cerca.', '«Pista» señala por dónde queda una.'],
  colorear: ['Elige un color abajo y toca las zonas que llevan su número: aparece en ellas la imagen de verdad. Las que tocan ahora salen en amarillo.', 'Con dos dedos puedes ampliar el dibujo para llegar a las zonas pequeñas, y con uno moverlo.', '«Buscar zonas» enseña las que quedan del color elegido. «Ver la imagen», cómo va a quedar.', 'Si lo dejas a medias, la próxima vez que entres en ese nivel sigues por donde ibas.'],
  deslizante: ['El cuadro está desordenado y le falta una pieza. Toca una que esté junto al hueco para moverla.', 'Sigue hasta recomponerlo.', VER],
  puzle: ['Todas las piezas están fuera, abajo. Arrástralas hacia arriba hasta su sitio, o toca una pieza y después el lugar donde va. Hacia los lados, la bandeja se desliza para ver las demás.', 'Cuando una pieza está en su sitio, encaja y se queda fija. Si no, se queda suelta donde la dejes, y puedes volver a cogerla o devolverla abajo.', 'Con dos dedos puedes ampliar el recuadro.', '«Bordes» deja en la bandeja solo las piezas del borde, para empezar por ahí. «Pista» dice dónde va una pieza. «Imagen» enseña cómo tiene que quedar.', 'Si lo dejas a medias, la próxima vez que entres en ese nivel sigues por donde ibas.'],
  parejas: ['Toca dos cartas para darles la vuelta. Si son iguales, se quedan descubiertas.', 'Recuerda dónde está cada una.', 'En algunos niveles hay cartas sueltas, que no tienen pareja. La partida acaba al juntar todas las parejas.', VER],
  // Música
  eco: ['Escucha las campanas y tócalas en el mismo orden. No hace falta llevar el ritmo.', 'Lo que suena es el comienzo de una melodía, cada vez un poco más largo. Al completarlo se oye cómo sigue.', 'Si te equivocas, puedes volver a intentarlo una vez.'],
  escalera: ['Toca una campana para oírla y después toca su sitio en la escalera.', 'La más grave va abajo y la más aguda, arriba.'],
  parejas_son: ['Toca dos cartas para escucharlas. Si suena la misma música, son pareja.', 'Son grabaciones de ópera y zarzuela, y también trozos de las canciones que hayas añadido en «Lo mío». Las de zarzuela y algunas de ópera son de discos de hace un siglo, y se nota. No hace falta conocerlas, ni esperar a que acaben: puedes tocar otra carta en cuanto quieras.', 'Al encontrar una pareja se lee qué es, y al final puedes volver a escucharlas todas.'],
  melodia: ['Toca en el teclado la melodía que suena, a tu ritmo.', 'En los niveles bajos se ilumina la tecla que toca. En los altos hay que recordar cada trozo; si te equivocas, se ilumina la tecla buena.'],
  palmas: ['Escucha el ritmo y repítelo tocando el recuadro grande.', 'Puedes ir a tu velocidad: lo que cuenta es la forma del ritmo.'],
  distinto: ['Vas a oír varias versiones de una melodía. Todas dicen lo mismo menos una, que cambia en un solo punto.', 'El instrumento y el tono pueden variar de una a otra: eso no cuenta. Fíjate en si la melodía sube, baja y dura lo mismo.', 'Toca un número para volver a escuchar esa versión y, cuando lo tengas claro, pulsa «Enviar».', 'Desde el nivel 4, si aciertas hay que decir también en qué nota está el cambio.'],
  // Más de palabras y de memoria
  intrusa: ['Todas las palabras parecen encajar, pero hay una que no comparte algo que tienen las demás. Toca la que sobra. Son cinco rondas.', 'A veces es por lo que significan y a veces por cómo se escriben: míralas de las dos maneras.', 'Desde el nivel 4 hay que decir también qué tienen en común las otras. Vale un tercio de los puntos.'],
  sinonimos: ['Hay dos tableros. En el primero se juntan las palabras que significan lo mismo; en el segundo, las que significan lo contrario.', 'Toca una palabra y después la otra. Si son pareja, se retiran.', 'Desde el nivel 2 sobran algunas, que están para despistar.', 'Los puntos de arriba son los fallos que te quedan. Si se acaban, se pasa al tablero siguiente.'],
  anagrama: ['Cada fila es una palabra con las letras revueltas. Toca las letras de abajo en su orden para formarla. La definición te ayuda.', 'Toca otra fila si quieres empezar por ella. Para quitar una letra ya puesta, tócala.', 'Las letras que caen en los círculos pasan abajo, también revueltas. Con ellas se forma la última palabra.', '«Una letra» pone la siguiente que toca, y resta algo de puntos. En los niveles más altos la definición no se ve hasta que la pides con «Pista».', 'Las tildes no cuentan. Si eliges una temática, las palabras son suyas.'],
  analogias: ['Cada línea compara dos parejas de palabras que se parecen en lo mismo. En «pez es a agua como pájaro es a aire», por dónde se mueve cada uno.', 'Toca un hueco y después la palabra que falta. Para quitarla, toca la línea.', 'Sobran palabras: tienen que ver con el asunto, pero no guardan la misma relación.', 'Cuando estén todas, pulsa «Enviar». Los puntos de arriba son las veces que puedes hacerlo; las que estén bien se quedan puestas.'],
  recordar: ['Primero mira bien unas imágenes. Después tendrás que reconocerlas entre otras: tócalas y pulsa «Enviar».', 'Desde el nivel 6 no se dice cuántas eran, y resta marcar una que no estaba.', VER],
  emparejar: ['Primero fíjate en el nombre de cada imagen. Si son muchas, salen en varias tandas.', 'Después sale cada imagen y hay que elegir su nombre. Entre las respuestas hay también nombres que no has visto.', 'Desde el nivel 4, a veces es al revés: se dice el nombre y se busca la imagen.', VER],
  donde: ['Recuerda en qué sitio está cada imagen. Después se tapan, y hay que decir dónde estaba cada una.', VER],
  secuencia_img: ['Las imágenes aparecen de una en una. Después, tócalas en el mismo orden. Para corregir, pulsa «Borrar».', VER],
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
  crucigrama: (l) => [`cuadro de ${tier(l, ['5 × 5', '6 × 5', '8 × 7', '8 × 8', '9 × 8', '10 × 8', '10 × 9', '10 × 9', '10 × 10', '11 × 10'])}`, `unas ${tier(l, [10, 12, 22, 26, 28, 32, 35, 35, 40, 41])} palabras`, `definiciones ${l <= 2 ? 'directas' : l <= 5 ? 'casi todas directas' : l <= 7 ? 'directas y rebuscadas' : 'casi todas rebuscadas'}`],
  sopa: (l) => [`${cuadro(tier(l, [8, 8, 9, 9, 10, 10, 10, 11, 11, 11]))} letras`, `${tier(l, [5, 6, 6, 7, 8, 8, 9, 10, 11, 12])} palabras`, l < 2 ? 'en horizontal y vertical' : l < 5 ? 'también en diagonal' : 'en diagonal y al revés'],
  gemelas: (l) => [`${gemelasN(l)} azulejos`, l <= 6 ? 'los que no están libres salen más oscuros' : 'sin marcar los que están libres'],
  hilera: (l) => { const e = encargo(l); return [`${e.tipos} dibujos distintos`, `reunir ${e.de}${e.cuantos > 1 ? ` de cada uno de ${e.cuantos}` : ' iguales'}${e.cal ? ' o limpiar la cal' : ''}`]; },
  solitario: (l) => { const n = nivelSol(l); return [n.draw === 1 ? 'el mazo da una carta' : 'el mazo da tres cartas', n.max >= 0.9 ? 'partidas fáciles' : n.max >= 0.5 ? 'partidas normales' : 'partidas difíciles']; },
  combinar: (l) => [`hay que llegar a la ${LET[tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 9]) - 1]}`],
  sudoku: (l) => { const n = nivelSdk(l); return [`cuadro de ${cuadro(n.n)}`, `${n.dados} números ya puestos`, n.tec === 1 ? 'deducciones sencillas' : 'deducciones difíciles']; },
  nonograma: (l) => [`mosaico de ${cuadro(ladoMos(l))}`],
  caminos: (l) => [`tablero de ${cuadro(tier(l, [5, 6, 6, 6, 7, 7, 7, 8, 8, 8]))}`, `${tier(l, [4, 5, 5, 6, 6, 6, 7, 7, 8, 8])} colores`],
  bloques: (l) => { const [a, b] = casillas(l); return [l <= 1 ? 'tablero de 4 × 4' : `tablero de ${a} a ${b} casillas`, l <= 1 ? null : l <= 2 ? 'a veces, con formas' : 'con formas y con agujeros', l >= 2 ? 'hay que girar las piezas' : 'sin girar las piezas']; },
  diferencias: (l) => [`${tier(l, MEZCLA).reduce((a, b) => a + b)} diferencias`, l <= 2 ? 'casi todas se ven bien' : l <= 5 ? 'algunas son sutiles' : l <= 8 ? 'muchas son sutiles' : 'casi todas son muy sutiles'],
  colorear: (l) => [`unas ${tier(l, [45, 55, 70, 95, 120, 155, 185, 230, 265, 325])} zonas`, `${tier(l, FINO)[2]} colores`],
  deslizante: (l) => [`cuadro de ${cuadro(l >= 6 ? 4 : 3)}`, l <= 1 ? 'piezas numeradas' : null, l <= 3 ? 'poco desordenado' : l <= 7 ? 'bastante desordenado' : 'muy desordenado'],
  puzle: (l) => [`unas ${tier(l, PIEZAS)} piezas`, l <= 3 ? 'la imagen y el corte se transparentan en el recuadro' : tier(l, GUIA) ? 'la imagen se transparenta un poco' : 'el recuadro está vacío'],
  parejas: (l) => { const [p, u] = tier(l, PAREJAS_IMG); return [`${p} parejas`, u ? pl(u, 'carta sin pareja', 'cartas sin pareja') : null, l >= 4 ? 'imágenes parecidas entre sí' : null]; },
  eco: (l) => [tier(l, ['3 campanas', '3 o 4 campanas', '4 campanas', '4 o 5 campanas', '4 o 5 campanas', '5 o 6 campanas', '5 o 6 campanas', '6 o 7 campanas', 'de 6 a 8 campanas', '7 u 8 campanas']), l <= 3 ? 'melodías cortas' : l <= 6 ? 'melodías algo más largas' : 'melodías largas', l <= 3 ? 'despacio' : l <= 7 ? 'algo más deprisa' : 'deprisa'],
  escalera: (l) => [`${tier(l, [3, 3, 4, 4, 5, 5, 6, 6, 7, 7])} campanas`, l <= 3 ? 'sonidos muy distintos' : l <= 6 ? 'sonidos más parecidos' : 'sonidos muy parecidos'],
  parejas_son: (l, th) => [`${PAREJAS[l - 1][0]} parejas`, th === 'mio' ? (l >= 9 ? 'dos trozos de una misma canción' : 'trozos de tus canciones') : l <= 2 ? 'músicas muy distintas' : l <= 5 ? 'músicas distintas' : l <= 8 ? 'músicas más parecidas' : 'todas del mismo tipo de voz o de orquesta'],
  melodia: (l) => [`hasta ${tier(l, [10, 14, 18, 24, 30, 36, 24, 32, 40, 48])} notas`, l >= 7 ? 'de memoria' : 'con la tecla iluminada'],
  palmas: (l) => [`${tier(l, [2, 2, 3, 3, 3, 3, 3, 4, 4, 4])} ritmos`, l <= 4 ? 'con el dibujo del ritmo a la vista' : l <= 7 ? 'el dibujo se ve solo al escuchar' : 'solo de oído'],
  intrusa: (l) => ['5 rondas', `${l <= 1 ? 5 : 6} palabras en cada una`, conRazon(l) ? 'hay que decir qué une a las demás' : null, l <= 2 ? 'grupos claros' : l <= 6 ? 'grupos con trampa' : 'grupos con mucha trampa'],
  sinonimos: (l) => { const [n, d, , v] = tier(l, NIV_SIN); return [`dos tableros de ${n} parejas`, d ? (d === 1 ? 'sobra una palabra' : `sobran ${d} palabras`) : 'sin palabras de más', `${v} fallos como mucho`, l <= 2 ? 'palabras corrientes' : l <= 5 ? 'palabras menos corrientes' : 'palabras poco corrientes']; },
  anagrama: (l) => { const [n, [a, b], , d] = tier(l, NIV_ANA); return [`${n} palabras y una última`, `de ${a}${b - a > 1 ? ' a' : ' o'} ${b} letras`, d == null ? 'sin definición, salvo que la pidas' : d === 0 ? 'definiciones directas' : d < 0.6 ? 'algunas definiciones rebuscadas' : 'definiciones rebuscadas']; },
  analogias: (l) => { const [n, d, , v] = tier(l, NIV_AGI); return [`${n} a la vez`, d === 1 ? 'sobra una palabra' : `sobran ${d} palabras`, l <= 2 ? 'relaciones sencillas' : l <= 5 ? 'relaciones normales' : 'relaciones rebuscadas', v === 1 ? 'solo se puede enviar una vez' : `se puede enviar ${v} veces`]; },
  recordar: (l) => { const [k, m] = tier(l, RECORDAR); return [`${k} imágenes`, `después, entre ${k + m}`, l >= 4 ? 'parecidas entre sí' : null, l >= 6 ? 'sin decir cuántas eran' : null]; },
  emparejar: (l) => { const [n, , r] = tier(l, NOMBRES); return [`${n} imágenes con su nombre`, `${r} respuestas`, l >= 4 ? 'parecidas entre sí' : null]; },
  donde: (l) => [`${tier(l, [4, 6, 6, 9, 9, 9, 12, 12, 16, 16])} imágenes`, `${l <= 2 ? 2 : l <= 7 ? 3 : 4} preguntas`],
  secuencia_img: (l) => [`${tier(l, [4, 4, 5, 5, 6, 6, 7, 7, 8, 9])} imágenes`, l <= 1 ? 'pasan despacio' : l <= 4 ? 'pasan a ritmo normal' : 'pasan algo más deprisa'],
  logica: (l) => { const [n, c] = tier(l, NIVELES); return [`${n} personas`, `${c} cosas de cada una`, l <= 2 ? 'con pistas directas' : l <= 4 ? 'con pistas normales' : l <= 7 ? 'con pistas que hay que combinar' : l === 9 ? 'muchas pistas que combinar' : 'casi ninguna pista directa']; },
  distinto: (l) => { const d = DISTINTO[l - 1]; return [`${d.V} versiones de ${d.k} notas`, d.tono ? 'instrumentos y tonos distintos' : d.inst ? 'instrumentos distintos' : 'el mismo instrumento', l <= 2 ? 'el cambio se nota bastante' : l <= 6 ? 'el cambio se nota menos' : 'cambios muy pequeños', d.donde && 'hay que decir qué nota cambia'].filter(Boolean); },
};

export const HOW_IDS = Object.keys(COMO);

// Los botones comunes de cada juego (js/botones.js), explicados al final del «?». k: tecla de borrar del teclado, b: Borrar,
// p: Borrar en las palmas, d: Deshacer, t: Terminar, g: la partida a medias se guarda sola
const BOTONES = {
  escondida: 'kt', crucigrama: 'ktg', atril: 'bt', vecinas: 'bt', tablero: 'bt', sudoku: 'bt', nonograma: 'bt', caminos: 'bt', bloques: 'bt', logica: 'bt', anagrama: 'bt', analogias: 'bt', sinonimos: 't',
  secuencia_img: 'b', escalera: 'b', palmas: 'p', solitario: 'dt', combinar: 'dt', gemelas: 'dt',
  sopa: 't', hilera: 't', diferencias: 't', deslizante: 't', colorear: 'tg', puzle: 'tg',
};
const A_DOS = { escondida: 'k', atril: 'b', vecinas: 'b', tablero: 'b' };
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
