// Cómo se juega a cada cosa (hoja del botón «?») y qué cambia con el nivel en cada juego.
// Al cambiar un generador hay que repasar aquí su línea de NIVEL.
import { peldano } from './niveles.js';
import { levelOf } from './ex/mesa.js';
import LECTURA from './ex/lectura.js';
import CAMPANAS from './ex/campanas.js';
import PAREJAS from './ex/parejas.js';
import { THEME_WORD } from './ex/vocab.js';
import { BI } from './botones.js';
import { NIV_ESCONDIDA, NIV_SOPA } from './ex/palabras.js';
import { NIVELES as NIV_CRUCI } from './ex/crucigrama.js';
import { metaDe } from './ex/tablero.js';
import { NIVELES as NIV_CAMINOS } from './ex/caminos.js';
import { NIVELES as NIV_BLOQUES } from './ex/bloques-formas.js';
import { NIV_DESLIZANTE } from './ex/imagen.js';
import { NIVELES as NIV_DIF } from './ex/diferencias.js';
import { fino } from './ex/colorear.js';
import { piezas, guia } from './ex/puzle.js';
import { NIVELES as NIV_GEMELAS } from './ex/gemelas.js';
import { encargo } from './ex/hilera.js';
import { NIVELES as NIV_SOL } from './ex/solitario.js';
import { nivelSdk } from './ex/sudoku.js';
import { NIVELES as NIV_MOS, dificultad } from './ex/mosaico-galeria.js';
import { NIVELES as NIV_LOG } from './ex/logica.js';
import { NIVELES as NIV_CASO } from './ex/caso.js';
import { NIVELES as NIV_INT } from './ex/intrusa.js';
import { NIVELES as NIV_SIN } from './ex/sinonimos.js';
import { NIVELES as NIV_ANA } from './ex/anagrama.js';
import { NIVELES as NIV_AGI } from './ex/analogias.js';
import { MEMORIA } from './ex/mem.js';
import { NIVELES as NIV_FORMAR } from './ex/letras.js';
import { h, adapta } from './ui.js';

// Los juegos de música y las parejas llevan sus propias explicaciones (como, nivel); los sonidos de «Parejas», las suyas
const PROPIOS = [...LECTURA, ...CAMPANAS, ...PAREJAS], [PJ] = PAREJAS;

// Qué cambia en cada juego de palabras si se elige una temática (d: «del cine», «de la música»…)
const CON_TEMA = {
  escondida: (d) => `una palabra ${d}`, tablero: (d) => `las palabras ${d} valen el doble`, formar: (d) => `con letras de palabras ${d}`,
  crucigrama: (d) => `con palabras ${d}`, sopa: (d) => `solo palabras ${d}`,
  gemelas: (d) => `con dibujos ${d}`, hilera: (d) => `con dibujos ${d}`, sudoku: (d) => `con dibujos ${d}`, anagrama: (d) => `palabras ${d}`,
};
// Lo que pone debajo de «Automática» en los juegos en los que la temática solo cuenta si se elige
const AUTO = { gemelas: 'Dibujos de todas', hilera: 'Una en cada partida', sudoku: 'Con números', anagrama: 'Palabras corrientes', 'parejas:sonidos': 'Ópera, zarzuela y lo tuyo', parejas_son: 'Ópera, zarzuela y lo tuyo' };
export const autoTheme = (id, elegida) => (elegida ? AUTO[id] || 'Todas las palabras' : 'Va cambiando sola');
const DOS_DEDOS = 'Si las casillas te quedan pequeñas, amplía el tablero con dos dedos.';

const VER = 'Para ver mejor las imágenes, amplíalas con dos dedos.';

const COMO = {
  // Palabras
  escondida: ['Hay que adivinar una palabra. Escribe una con el mismo número de letras y pulsa «Enviar».',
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
  formar: ['Va por rondas. En cada una hay que formar las palabras que se piden, que son una meta: se pueden formar muchas más.', 'Unas veces son fichas sueltas: tócalas en el orden que quieras. En cada palabra, cada ficha se usa una vez.', 'Otras es un cuadro, y hay que unir letras que se toquen, también en diagonal. Ve tocándolas o pasa el dedo de una a otra. Suele haber una palabra escondida, con su pista: es un extra.', 'Cuando tengas la palabra, pulsa «Enviar». En muchos niveles, alguna tiene que ser larga.', 'Al llegar a la meta puedes seguir: cada palabra más da monedas extra.'],
  crucigrama: ['Escribe cada palabra a partir de su definición. Cada letra sirve para dos palabras: una horizontal y otra vertical.',
    'Toca una casilla y escribe. Si la tocas otra vez, cambias entre la horizontal y la vertical.',
    'La definición sale junto al cuadro. Tócala para verlas todas, o pasa a otra con las flechas.',
    '«Una letra» te da la de esa casilla y «Ver fallos» marca en rojo las que no encajan. Las dos bajan un poco la puntuación.',
    'Si eliges una temática, una parte de las palabras es de ella.', DOS_DEDOS],
  sopa: ['Busca en el cuadro las palabras de la lista.', 'Pasa el dedo de la primera letra a la última, o toca una y después la otra.', 'Si eliges una temática, todas las palabras son de ella.', DOS_DEDOS],
  // Fichas y lógica
  gemelas: ['Retira los azulejos de dos en dos: tienen que ser iguales y estar libres.', 'Un azulejo está libre si no tiene otro encima y le queda libre un lado, el izquierdo o el derecho.', 'Cada partida tiene una forma distinta. Si te quedas sin parejas, «Mezclar» cambia de sitio los que quedan.', DOS_DEDOS],
  hilera: ['Cambia de sitio dos azulejos vecinos para que queden tres o más iguales en línea. Toca uno y después el de al lado, o desliza el dedo.', 'Arriba está el encargo: reunir unos cuantos azulejos, limpiar las casillas con cal haciendo líneas encima, o las dos cosas.', 'Con cuatro en línea sale un azulejo que quita una fila o una columna entera; en forma de L o de T, uno que quita todo lo que lo rodea; con cinco, una estrella que quita todos los de un dibujo.', 'Puedes hacer todos los movimientos que quieras.'],
  solitario: ['Es el solitario clásico. Hay que subir las cuatro familias a los huecos de arriba, en orden: del as al rey.', 'En las columnas, las cartas se ponen de mayor a menor y alternando rojas y negras. Se puede mover una carta o una tira ya ordenada. En una columna vacía solo puede ir un rey.', 'Arrastra las cartas o, más rápido, tócalas: van solas al mejor sitio. Toca el mazo para sacar más; al acabarse, vuelve a empezar.', 'Todas las partidas se pueden resolver.'],
  combinar: ['Desliza el dedo hacia un lado: todas las fichas se mueven a la vez.', 'Cuando chocan dos letras iguales se convierten en la siguiente: dos A forman una B, dos B una C…', 'Arriba ves hasta qué letra hay que llegar.'],
  sudoku: ['Rellena el cuadro de modo que cada número salga una sola vez en cada fila, en cada columna y en cada recuadro.', 'Toca una casilla vacía y después el número, o arrastra el número hasta su casilla. Los que se repiten se marcan en rojo.', 'Con «Notas» apuntas en pequeño los que podrían ir en una casilla. Con «Quizá», lo que pones queda como dudoso; luego puedes darlo todo por bueno o quitarlo de una vez.', 'Hasta el nivel 25, las filas, columnas y recuadros que ya están completos y bien se ven más tenues.', 'Arriba puedes cambiar los números por dibujos. El juego es el mismo.', DOS_DEDOS],
  nonograma: ['Los números dicen cuántas casillas seguidas se pintan en cada fila y en cada columna. «3 1» son tres seguidas, al menos un hueco y una más. Al resolverlo se ve qué dibujo era.',
    'Con «Pintar», un toque pinta la casilla, otro la cambia por una cruz (ahí no va nada) y otro la vacía. Arrastra el dedo para marcar varias: se ve cuántas llevas. Si dejas el dedo quieto en una casilla, sale la cruz.',
    '«Punto» es para tus apuntes. Tócalo otra vez para cambiarlo por una letra o una flecha. Con «Quizá», lo que pones queda como dudoso; luego puedes darlo todo por bueno o quitarlo de una vez.',
    'Los números se tachan solos según aparecen sus grupos. Si una línea sale en rojo, es que algo de ella no puede ser. Hasta el nivel 25, las que están completas se ven más tenues.',
    '«Pista» elige una línea y rellena todo lo que ya se sabe de ella. Tienes 15 en cada dibujo, y cada una baja un poco la puntuación. En «Ayudas» hay más, y se elige cómo se tachan los números.', DOS_DEDOS],
  caminos: ['Une cada pareja de azulejos del mismo color y dibujo: arrastra el dedo de uno a otro.', 'Los caminos no se pueden cruzar.', 'Lo mejor es que, al terminar, no quede ninguna casilla vacía.', DOS_DEDOS],
  logica: ['A cada persona le toca una cosa distinta de cada columna. Con las pistas se averigua todo, sin tener que adivinar.', 'Toca una casilla y elige debajo la respuesta, o arrástrala hasta la casilla. Las letras pequeñas son las iniciales de las que aún pueden ser.',
    'Para descartar una, mantenla pulsada o usa «Tachar». Con «Quizá», lo que pones queda como dudoso; luego puedes darlo todo por bueno o quitarlo de una vez.', 'Hasta el nivel 25, las filas y columnas que ya están completas y bien se ven más tenues.', 'Cuando ya no necesites una pista, tócala: se encoge y deja sitio. Si vuelves a tocarla, se ve entera.'],
  caso: ['Hay que averiguar dónde estaba cada cual. En cada fila y en cada columna del plano hay una sola ficha, y lo que ha desaparecido es una más.', 'Lee las pistas y arrastra cada ficha hasta su casilla. También puedes tocar la ficha y después la casilla.',
    'Se puede estar en las casillas vacías y encima de sillas, camas o alfombras, pero no de los demás muebles. «Junto a» es justo al lado, sin pared por medio: arriba, abajo, a la izquierda o a la derecha.', 'Donde estaba lo que ha desaparecido había una sola persona: esa ha sido.',
    'Con «Quizá» apuntas en pequeño dónde podría estar alguien, y con «Aquí no» tachas las casillas donde no puede estar.', 'Si dos quedan en la misma fila o en la misma columna, se marcan en rojo. Hasta el nivel 25, además, se oscurecen las filas y columnas que ya tienen a alguien y se ven más tenues las pistas que ya se cumplen.', DOS_DEDOS],
  bloques: ['Encaja todas las piezas sin dejar huecos. El tablero puede tener cualquier forma, y también agujeros: esos se quedan vacíos.', 'Arrastra cada pieza a su sitio. Para girarla, tócala: vale abajo y también cuando ya está en el tablero.', 'Mientras la arrastras, también gira si tocas la pantalla con otro dedo.', 'Si una pieza no cabe, se queda levantada hasta que la gires o la muevas. Para quitarla, arrástrala fuera.'],
  // Con cuadros e imágenes
  diferencias: ['Las dos imágenes son casi iguales, pero en una falta algo, sobra algo, o una cosa ha cambiado de color, de forma o de sitio. Toca cada diferencia, en cualquiera de las dos.', 'Con dos dedos puedes ampliar: las dos imágenes se mueven a la vez, para compararlas de cerca.', '«Pista» señala por dónde queda una.'],
  colorear: ['Elige un color abajo y toca las zonas que llevan su número: aparece en ellas la imagen de verdad. Las que tocan ahora salen en amarillo.', 'Con dos dedos puedes ampliar el dibujo para llegar a las zonas pequeñas, y con uno moverlo.', '«Buscar zonas» enseña las que quedan del color elegido. «Ver la imagen», cómo va a quedar.', 'Si lo dejas a medias, la próxima vez sigues por donde ibas.'],
  deslizante: ['El cuadro está desordenado y le falta una pieza. Toca una que esté junto al hueco para moverla.', 'Sigue hasta recomponerlo.', VER],
  puzle: ['Todas las piezas están fuera, abajo. Arrástralas hacia arriba hasta su sitio, o toca una pieza y después el lugar donde va. Hacia los lados, la bandeja se desliza para ver las demás.', 'Cuando una pieza está en su sitio, encaja y se queda fija. Si no, se queda suelta donde la dejes, y puedes volver a cogerla o devolverla abajo.', 'Con dos dedos puedes ampliar el recuadro.', '«Bordes» deja en la bandeja solo las piezas del borde, para empezar por ahí. «Pista» dice dónde va una pieza. «Imagen» enseña cómo tiene que quedar.', 'Si lo dejas a medias, la próxima vez sigues por donde ibas.'],
  // Más de palabras y de memoria
  intrusa: ['Todas las palabras parecen encajar, pero alguna no comparte algo que tienen las demás. Toca la que sobra. Son cinco rondas.', 'En los niveles altos sobran dos o tres: señálalas todas y toca «Enviar».', 'A veces es por lo que significan y a veces por cómo se escriben: míralas de las dos maneras.', 'En algunas rondas hay que decir también qué tienen en común las otras. Vale un tercio de los puntos.'],
  sinonimos: ['Hay dos tableros. En el primero se juntan las palabras que significan lo mismo; en el segundo, las que significan lo contrario.', 'Toca una palabra y después la otra. Si son pareja, se retiran.', 'Casi siempre sobran algunas, que están para despistar.', 'Los puntos de arriba son los fallos que te quedan. Si se acaban, se pasa al tablero siguiente.'],
  anagrama: ['Cada fila es una palabra con las letras revueltas. Toca las letras de abajo en su orden para formarla, o arrastra cada una a su casilla. La definición te ayuda.', 'Toca otra fila si quieres empezar por ella. Para quitar una letra ya puesta, tócala.', 'Las letras que caen en los círculos pasan abajo, también revueltas. Con ellas se forma la última palabra.', '«Una letra» pone la siguiente que toca, y resta algo de puntos. En los niveles más altos la definición no se ve hasta que la pides con «Pista».', 'Las tildes no cuentan. Si eliges una temática, las palabras son suyas.'],
  analogias: ['Cada línea compara dos parejas de palabras que se parecen en lo mismo. En «pez es a agua como pájaro es a aire», por dónde se mueve cada uno.', 'Toca un hueco y después la palabra que falta, o arrastra la palabra hasta su línea. Para quitarla, toca la línea.', 'Sobran palabras: tienen que ver con el asunto, pero no guardan la misma relación.', 'Cuando estén todas, pulsa «Enviar». Los puntos de arriba son las veces que puedes hacerlo; las que estén bien se quedan puestas.'],
  memoria: ['Las imágenes salen de una en una, con su nombre, y cada una se queda en un sitio. Fíjate en todo.', 'Después se pregunta, sin que sepas antes por qué: cuáles eran, dónde estaban, en qué orden han salido o cómo se llamaban. Para decir dónde estaba una, toca su casilla o arrastra la imagen hasta ella.', 'Con «Siguiente» pasan más deprisa. Al acabar puedes tocar cualquiera para verla otra vez, o pulsar «Verlas salir» si no recuerdas el orden.', 'En los niveles altos hay dos preguntas en cada ronda y no se dice cuántas imágenes eran.', VER],
  // Música y parejas
  ...Object.fromEntries(PROPIOS.map((e) => [e.id, e.como])), 'parejas:sonidos': PJ.comoSonidos,
};

const NUM = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// Un número con decimales es que unas partidas traen uno más que otras: «2 o 3»
const ent = (x) => (Number.isInteger(x) ? String(x) : `${Math.floor(x)} ${[8, 11].includes(Math.ceil(x)) ? 'u' : 'o'} ${Math.ceil(x)}`);
const cuadro = (n, m = n) => `${n} × ${m}`;
const LET = 'ABCDEFGHIJ';
// Lo primero de la lista cuyo límite no se pasa: de([0.2, 'pocos'], [0.6, 'bastantes'], 'muchos')
const de = (x, ...l) => { for (const y of l) if (!Array.isArray(y)) return y; else if (x <= y[0]) return y[1]; };
// Qué tiene cada nivel, con los números con los que se hace. De comparar el de un nivel y el del siguiente sale «Lo nuevo» (js/porque.js), así que
// lo que cambie en una escalera tiene que verse aquí
const NIVEL = {
  escondida: (l) => { const { l: n, i, h: f, r } = peldano(l, NIV_ESCONDIDA), a = Math.floor(n); return [n === a ? `${n} letras` : `${a} letras, y ${Math.round((n - a) * 100)} de cada 100 veces, ${a + 1}`, `${i} intentos`, f > 8 ? 'pista solo si la pides' : f ? `la pista sale sola después de ${pl(f, 'fallo', 'fallos')}` : 'la pista, a la vista', de(r, [0.35, 'palabras corrientes'], [0.85, 'algunos términos propios'], [1.5, 'más términos propios'], 'más términos propios y nombres')]; },
  tablero: (l) => { const x = levelOf(l); return [`tablero de ${cuadro(x.n)}`, `${x.turns} turnos`, `meta: ${x.goal} puntos`, x.blanks ? pl(x.blanks, 'comodín', 'comodines') : 'sin comodines', x.hints === Infinity ? 'pistas sin límite' : x.hints ? pl(x.hints, 'pista', 'pistas') : 'sin pistas']; },
  formar: (l) => { const { r, p, m, q, g, k, f, c, a } = peldano(l, NIV_FORMAR); return [`${p} palabras en ${r} rondas`, `de ${m} letras o más${q ? ` (en ${q === 1 ? 'una ronda' : `${NUM[q]} rondas`}, de ${m + 1})` : ''}`, g ? `${NUM[g]}, de ${k} letras o más` : null, `${ent(f + 0.5)} fichas, o un cuadro de ${cuadro(c)}`, `letras que dan para ${de(a, [1.7, 'algunas'], [2.3, 'bastantes'], [3, 'muchas'], 'muchísimas')} palabras`]; },
  crucigrama: (l) => { const { t, d, p } = peldano(l, NIV_CRUCI); return [`cuadro de unas ${t} letras`, p ? `${p === 1 ? 'una ya puesta' : `${p} ya puestas`} al empezar` : null, d ? (d < 100 ? `${d} de cada 100 definiciones, rebuscadas` : 'todas las definiciones, rebuscadas') : 'definiciones directas']; },
  sopa: (l) => { const { n, p, x, r, f, c } = peldano(l, NIV_SOPA); return [`cuadro de ${cuadro(n)} letras`, `${p} palabras`, x ? `${x} en diagonal` : 'en horizontal y en vertical', r ? `${r} del revés` : null, c ? `${c} muy ${c === 1 ? 'corta' : 'cortas'}` : null, f ? `${f} ${f === 1 ? 'principio' : 'principios'} de palabra para despistar` : null]; },
  gemelas: (l) => { const { n, d, o } = peldano(l, NIV_GEMELAS); return [`${n} azulejos`, `${d} dibujos distintos`, o ? 'los que no están libres salen más oscuros' : 'sin marcar los que están libres']; },
  hilera: (l) => { const e = encargo(l); return [`tablero ${{ chicas: 'pequeño', medias: 'mediano', grandes: 'grande' }[e.tam]}, con ${e.tipos} dibujos`, `reunir ${e.de}${e.cuantos > 1 ? ` azulejos de cada uno de ${e.cuantos} dibujos` : ' azulejos iguales'}`, e.cal ? `o limpiar ${e.cal} casillas de cal${e.doble ? `, ${de(e.doble, [0.1, 'alguna'], [0.2, 'varias'], 'bastantes')} con dos capas` : ''}` : null]; },
  solitario: (l) => { const { r, s } = peldano(l, NIV_SOL); return [r === 1 ? 'el mazo da una carta' : 'el mazo da tres cartas', `reparto ${de(s, [12, 'muy difícil'], [30, 'difícil'], [50, 'normal'], [70, 'fácil'], 'muy fácil')}: jugando sin pensar mucho, sale ${s} de cada 100 veces`]; },
  combinar: (l) => { const { goal, dadas } = metaDe(l); return [`hay que llegar a la ${LET[goal - 1]}`, dadas.length ? `con ${dadas.map((b) => LET[b - 1]).join(', ')} ya en el tablero` : 'con el tablero casi vacío']; },
  sudoku: (l) => { const n = nivelSdk(l); return [`cuadro de ${cuadro(n.n)}`, `${ent(n.dados)} números ya puestos`, ['', 'deducciones sencillas', 'algunas deducciones difíciles', 'deducciones difíciles'][n.tec]]; },
  nonograma: (l) => { const { n, q } = peldano(l, NIV_MOS); return [`mosaico de ${cuadro(n)}`, dificultad(l), `dibujo ${de(q, [15, 'de los más fáciles'], [40, 'más bien fácil'], [60, 'de los de en medio'], [85, 'más bien difícil'], 'de los más difíciles')} de su tamaño`]; },
  caminos: (l) => { const { n, k, r } = peldano(l, NIV_CAMINOS); return [`tablero de ${cuadro(n)}`, `${k} colores`, de(r, [10, 'caminos casi derechos'], [35, 'caminos con alguna vuelta'], [60, 'caminos con vueltas'], [85, 'caminos con muchas vueltas'], 'caminos muy enredados')]; },
  bloques: (l) => { const { c, g, h: f, x } = peldano(l, NIV_BLOQUES); return [`tablero de ${c} casillas`, ['sin agujeros', 'a veces con agujeros', 'con agujeros'][f], g > 8 ? 'hay que girar las piezas' : g ? `${g === 1 ? 'una pieza viene girada' : `${NUM[g]} piezas vienen giradas`}` : 'sin girar las piezas', `piezas de hasta ${x} casillas`]; },
  diferencias: (l) => { const { f, m, s } = peldano(l, NIV_DIF), T = f + m + s, pc = (x) => Math.round((x / T) * 100); return [`${ent(Math.round(T * 10) / 10)} diferencias`, `de cada 100, ${[[f, 'se ven bien'], [m, 'cuestan algo más'], [s, 'son muy sutiles']].filter((x) => x[0]).map(([x, t]) => `${pc(x)} ${t}`).join(', ')}`]; },
  colorear: (l) => { const [, z, c] = fino(l); return [`unas ${z} zonas`, `${c} colores`]; },
  deslizante: (l) => { const { n, m, u } = peldano(l, NIV_DESLIZANTE), todas = n * n - 1; return [`cuadro de ${cuadro(n)}`, `desordenado con ${m} movimientos`, u >= todas ? 'todas las piezas llevan su número' : u ? `${u} piezas llevan su número` : 'piezas sin número']; },
  puzle: (l) => { const g = guia(l); return [`unas ${piezas(l)} piezas`, de(-g, [-0.16, 'la imagen se transparenta en el recuadro'], [-0.08, 'la imagen se transparenta algo'], [-0.001, 'la imagen se transparenta muy poco'], 'el recuadro está vacío')]; },
  intrusa: (l) => { const { p, s, m, d, r, z } = peldano(l, NIV_INT); return [`5 rondas, con ${p} palabras en total`, s === 5 ? 'sobra una en cada ronda' : `sobran ${s} entre todas`, d ? `${d} con mucha trampa${m ? ` y ${m} con algo de trampa` : ''}` : m ? `${m} con trampa` : 'grupos claros', r ? `en ${r === 5 ? 'todas' : r} hay que decir qué une a las demás${z ? `, y ${z === 5 ? 'siempre' : `en ${z}`} se parecen más las respuestas` : ''}` : null]; },
  sinonimos: (l) => { const { p, s, m, d, f } = peldano(l, NIV_SIN); return [`${p} parejas entre los dos tableros`, s ? (s === 1 ? 'sobra una palabra' : `sobran ${s} palabras`) : 'sin palabras de más', `${f} fallos como mucho`, m || d ? [m ? `${m} ${m === 1 ? 'pareja menos corriente' : 'parejas menos corrientes'}` : '', d ? `${d} ${d === 1 ? 'rara' : 'raras'}` : ''].filter(Boolean).join(' y ') : 'palabras corrientes']; },
  anagrama: (l) => { const { n, l: k, f, d, t } = peldano(l, NIV_ANA); return [`${n} palabras, con ${k} letras entre todas`, `y una última de ${f}`, d ? pl(d, 'definición rebuscada', 'definiciones rebuscadas') : 'definiciones directas', t ? `${t} sin definición, salvo que la pidas` : null]; },
  analogias: (l) => { const { n, s, m, d, g, v } = peldano(l, NIV_AGI); return [`${ent(n)} comparaciones a la vez`, s === 1 ? 'sobra una palabra' : `sobran ${ent(s)} palabras`, m || d ? [m ? `${ent(m)} menos ${m <= 1 ? 'corriente' : 'corrientes'}` : '', d ? `${ent(d)} ${d <= 1 ? 'rebuscada' : 'rebuscadas'}` : ''].filter(Boolean).join(' y ') : 'relaciones sencillas', g ? `${ent(g)} ${g <= 1 ? 'puede' : 'pueden'} venir dadas la vuelta` : null, v === 1 ? 'solo se puede enviar una vez' : `se puede enviar ${v} veces`]; },
  memoria: (l) => { const { n, r, q, t, p, i, c, m, s, o, b, a } = peldano(l, MEMORIA); return [`${NUM[r]} rondas de ${n} imágenes`, `cada una se ve ${String(t / 10).replace('.', ',')} segundos`, `${q} preguntas entre todas`, p ? (p < 1 ? 'a veces, imágenes parecidas' : 'imágenes parecidas') : null, c ? 'sin decir cuántas eran' : null, `al reconocerlas, ${m === 1 ? 'una nueva' : `${NUM[m]} nuevas`} para despistar`, `${NUM[s]} sitios, ${NUM[o]} en orden o ${b === 1 ? 'un nombre' : `${NUM[b]} nombres`}`, `${a} respuestas en cada nombre${i ? ', o al revés: del nombre a la imagen' : ''}`]; },
  caso: (l) => { const { n, v } = peldano(l, NIV_CASO); return [`plano de ${cuadro(n)}`, `${n - 1} sospechosos`, `hay que dar unas ${ent(Math.round((v[0] + v[1])) / 2)} vueltas a las pistas`]; },
  logica: (l) => { const { f, n, c, d, v } = peldano(l, NIV_LOG); return [`${n} personas, con ${c} cosas de cada una`, `pistas ${de(f, [2, 'directas'], [4, 'normales'], [7, 'que hay que combinar'], 'muy indirectas')}`, d ? `${d === 1 ? 'una da' : `${d} dan`} la respuesta hecha` : 'ninguna da la respuesta hecha', `hay que darles ${v === 1 ? 'una o dos vueltas' : `${v} o ${v + 1} vueltas`}`]; },
  ...Object.fromEntries(PROPIOS.map((e) => [e.id, (l) => e.nivel(l)])), 'parejas:sonidos': (l, th) => PJ.nivelSonidos(l, th),
};

export const HOW_IDS = Object.keys(COMO);

// Los botones comunes de cada juego (js/botones.js), explicados al final del «?». k: tecla de borrar del teclado, b: Borrar,
// p: Borrar en las palmas, d: Deshacer, t: Terminar, g: la partida a medias se guarda sola
const BOTONES = {
  escondida: 'kt', crucigrama: 'ktg', formar: 'bt', tablero: 'bt', sudoku: 'bt', nonograma: 'bt', caminos: 'bt', bloques: 'bt', logica: 'bt', caso: 'bt', anagrama: 'bt', analogias: 'bt', sinonimos: 't',
  escalera: 'b', palmas: 'p', revuelta: 'b', solitario: 'dt', combinar: 'dt', gemelas: 'dt',
  sopa: 't', hilera: 't', diferencias: 't', deslizante: 't', colorear: 'tg', puzle: 'tg',
};
const A_DOS = { escondida: 'k', formar: 'b', tablero: 'b' };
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
