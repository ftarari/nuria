// Etapa 4: la partitura de coro. Los pasos, en clase.js y pasos.js
import { coral, linea, conNom, espera, C68 } from './comun.js';
import { VALE, todo } from './frases.js';

// Dos voces: la soprano canta desde el principio; la contralto espera
const SOLA = 'E5 D5 C5 D5 | E5 E5 D5:h | C5 D5 E5 C5 | D5 B4 C5:h';
export const dos = (s, c, mas = {}) => ({ voces: [{ n: s, nom: 'S' }, { n: c, nom: 'C' }], mia: 1, compas: [4, 4], ...mas });
export const TEMPOS = [['Largo', 'Muy lento y amplio'], ['Adagio', 'Lento'], ['Andante', 'Tranquilo, al paso'], ['Moderato', 'Ni lento ni rápido'], ['Allegro', 'Rápido'], ['Presto', 'Muy rápido']];
export const CAMBIOS = [['rit.', 'Ir frenando'], ['accel.', 'Ir cada vez más deprisa'], ['a tempo', 'Volver a la velocidad de antes'], ['cresc.', 'Ir cada vez más fuerte'], ['dim.', 'Ir cada vez más suave'], ['legato', 'Unido, sin cortes']];
export const FUERZAS = [['!pp G4:w', 'Muy suave'], ['!p G4:w', 'Suave'], ['!mp G4:w', 'Medio suave'], ['!mf G4:w', 'Medio fuerte'], ['!f G4:w', 'Fuerte'], ['!ff G4:w', 'Muy fuerte']];

export default [
  { id: 'milinea', b: 'papel', n: 'Encontrar mi línea', d: 'Cuatro pentagramas, y uno es el tuyo', pasos: [
    { que: 'cuenta', t: 'De la más aguda a la más grave', x: 'Soprano, contralto, tenor y bajo, una debajo de otra. En muchas partituras la contralto lleva una A, de «alto». La línea gruesa de la izquierda las une: lo que está en vertical suena a la vez.', par: conNom(coral('367', 0, [0, 1, 2, 3]), 'SATB'), son: 'fig', pulso: 76 },
    { que: 'senala', p: 'Toca tu pentagrama', x: 'El de la contralto.', par: conNom(coral('389', 0, [0, 1, 2, 3], { mia: null }), 'SATB'), ok: 1, bien: 'El segundo empezando por arriba, el de la A.' },
    { que: 'cuenta', t: 'Dos voces en cada pentagrama', x: 'Para ahorrar papel, a veces la soprano y la contralto comparten el de arriba. Las notas de la soprano llevan el palito hacia arriba; las tuyas, hacia abajo.', par: { voces: [{ n: 'G4 A4 B4 C5 | D5 B4 C5:h', nom: 'S' }, { n: 'E4 F4 G4 G4 | F4 D4 E4:h', nom: 'A', junto: 1 }, { n: 'C4 C4 D4 E4 | A3 G3 G3:h', nom: 'T', clave: 'fa' }, { n: 'C3 F3 G3 C3 | D3 G3 C3:h', nom: 'B', clave: 'fa', junto: 1 }], mia: 1, compas: [4, 4] }, son: 'fig', pulso: 76 },
    { que: 'elige', p: 'En una partitura así, ¿cómo se reconoce tu voz?', ops: ['Pentagrama de arriba, palitos hacia abajo', 'Pentagrama de arriba, palitos hacia arriba', 'Pentagrama de abajo, palitos hacia arriba'], ok: 0, bien: 'Arriba, y con los palitos hacia abajo. Hacia arriba, la soprano.' },
    { que: 'senala', p: '¿Y aquí, con piano?', x: 'Un coro de voces iguales: sopranos y contraltos. Los dos pentagramas de abajo son del piano.', par: { voces: [{ n: 'C5 B4 A4 B4 | C5:w', nom: 'S' }, { n: 'E4 D4 C4 D4 | E4:w', nom: 'A' }, { n: 'G4:h F4:h | G4:w' }, { n: 'C3 G3 F3 G3 | C3:w', clave: 'fa' }], compas: [4, 4] }, ok: 1, bien: 'Debajo de la soprano, el de la A.' },
    { que: 'para', p: 'Cantan los cuatro. Sigue solo tu línea', banco: 2, voces: [0, 1, 2, 3], n: 3, pulso: 72 },
  ] },
  { id: 'claves', b: 'papel', n: 'Las otras claves', d: 'Para entender a los de abajo', pasos: [
    { que: 'cuenta', t: 'La clave de fa', x: 'La usan los bajos y la mano izquierda del piano. Sus dos puntos abrazan la cuarta línea: ahí vive el fa.', par: { n: 'F3:w', clave: 'fa', nombres: true, ancho: 190, cierre: '' }, son: 'fig' },
    { que: 'nombre', clave: 'fa', de: ['F3', 'G3', 'E3', 'A3', 'D3'], n: 6 },
    { que: 'nombre', clave: 'fa', de: ['C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'B2', 'G2'], n: 8 },
    { que: 'cuenta', t: 'La clave del tenor', x: 'Es la de sol con un ocho debajo: se lee igual que la tuya, pero suena una octava más grave. Este do es el mismo do central que tú escribes con la rayita.', par: { voces: [{ n: 'C4:w', nom: 'C' }, { n: 'C4:w', nom: 'T', clave: 'sol8' }], ancho: 200, cierre: '' }, son: 'fig' },
    { que: 'elige', p: '¿Quién lee en esta clave?', par: { n: 'C3:h F3:h', clave: 'fa', ancho: 200 }, ops: ['La soprano', 'La contralto', 'El bajo'], ok: 2, bien: 'La clave de fa es la de los bajos.' },
  ] },
  { id: 'espera', b: 'papel', n: 'Compases de espera', d: 'Contar callada y entrar a tiempo', pasos: [
    { que: 'cuenta', t: 'Un compás entero en silencio', x: 'El silencio que cuelga de la cuarta línea vale para todo el compás, tenga los pulsos que tenga.', par: linea('G4 A4 G4:h | r:w | G4 F4 E4:h'), son: 'fig', pulso: 88, golpe: 1 },
    { que: 'cuenta', t: 'Muchos compases', x: 'Si hay varios seguidos, se escribe una barra gruesa con el número encima. Se cuentan diciendo el compás en el primer pulso: «uno, dos, tres, cuatro; dos, dos, tres, cuatro; tres, dos, tres, cuatro»…', html: espera(8) },
    { que: 'elige', p: '¿Cuándo entras aquí?', par: linea('r:w | r:h G4 F4 | E4:w'), ops: ['En el tercer pulso del segundo compás', 'En el primero del segundo compás', 'En el tercero del primer compás'], ok: 0, bien: 'Un compás entero, medio más, y entras en el tres.' },
    { que: 'ritmo', p: 'Espera dos compases y palmea el tuyo', par: dos(SOLA, 'r:w | r:w | E4 F4 G4 E4 | F4 D4 E4:h'), pulso: 88 },
    { que: 'ritmo', p: 'Ahora se entra antes', par: dos(SOLA, 'r:w | r:h G4 F4 | E4 F4 G4 E4 | F4 D4 E4:h'), pulso: 88 },
    { que: 'canta', t: 'Cuenta, entra y canta', x: 'Los dos primeros compases son de la soprano. Cuéntalos y entra.', par: dos(SOLA, 'r:w | r:w | E4 F4 G4 E4 | F4 D4 E4:h', { nombres: 1 }), pulso: 80 },
  ] },
  { id: 'repeticiones', b: 'papel', n: 'Repeticiones y casillas', d: 'Cuando hay que volver atrás', pasos: [
    { que: 'cuenta', t: 'Los dos puntos', x: 'Una raya doble con dos puntos manda repetir. Se vuelve hasta los otros dos puntos, los que miran hacia ella; si no los hay, hasta el principio.', par: linea('|: C4 D4 E4 C4 | E4 F4 G4:h :| G4 F4 E4 D4 | C4:w |]', { numeros: 1 }), orden: [0, 1, 0, 1, 2, 3], son: 'fig', pulso: 108 },
    { que: 'cuenta', t: 'Las casillas', x: 'La primera vez se canta la casilla 1. Al repetir, se salta y se va derecha a la 2.', par: linea('|: C4 D4 E4 F4 | [1 G4:h E4:h :| [2 G4 B3 C4:h |]', { numeros: 1 }), orden: [0, 1, 0, 2], son: 'fig', pulso: 100 },
    { que: 'elige', p: '¿En qué orden se cantan los compases?', par: linea('C4 E4 G4:h | |: A4 G4 F4 E4 | D4 E4 F4:h :| E4 D4 C4:h |]', { numeros: 1 }), orden: [0, 1, 2, 1, 2, 3], son: 'fig', pulso: 116, ops: ['1 2 3 2 3 4', '1 2 3 1 2 3 4', '1 2 3 4'], ok: 0, bien: 'Se vuelve a los puntos que miran a la derecha: al compás 2.' },
    { que: 'elige', p: '¿Y aquí?', par: linea('|: C4 E4 G4 E4 | [1 D4:h G4:h :| [2 D4:h B3:h | C4:w |]', { numeros: 1 }), orden: [0, 1, 0, 2, 3], son: 'fig', pulso: 116, ops: ['1 2 3 4', '1 2 1 2 3 4', '1 2 1 3 4'], ok: 2, bien: 'Al repetir se salta la casilla 1: del compás 1 al 3.' },
  ] },
  { id: 'dacapo', b: 'papel', n: 'Da capo, segno y coda', d: 'Los saltos largos de una partitura', pasos: [
    { que: 'cuenta', t: 'Volver al principio', x: '«D. C.» es «da capo»: vuelve al principio. «Al Fine» quiere decir hasta donde ponga Fine, que es donde se acaba.', par: linea('C4 D4 E4 F4 | G4 F4 E4:h !Fine || A4 G4 F4 E4 | D4:h G4:h !D._C._al_Fine |]', { numeros: 1 }), orden: [0, 1, 2, 3, 0, 1], son: 'fig', pulso: 112 },
    { que: 'cuenta', t: 'Volver al signo', x: '«D. S.», «dal segno», manda volver a la ese atravesada con dos puntos, que se llama segno, y no al principio.', par: linea('C4 E4 D4:h | !segno E4 F4 G4:h | A4 G4 E4:h !Fine || F4 E4 D4:h !D._S._al_Fine |]', { numeros: 1 }), orden: [0, 1, 2, 3, 1, 2], son: 'fig', pulso: 112 },
    { que: 'cuenta', t: 'Saltar a la coda', x: 'La coda es el final aparte. Al repetir, cuando llegas al primer círculo con la cruz, saltas al otro.', par: linea('C4 D4 E4 C4 | E4 F4 G4:h !coda | A4 G4 F4 D4 !D._C._al_Coda || !coda E4 D4 C4:h |]', { numeros: 1 }), orden: [0, 1, 2, 0, 1, 3], son: 'fig', pulso: 112 },
    { que: 'elige', p: '¿En qué orden se canta?', par: linea('E4 F4 G4:h !Fine || A4 A4 G4:h | F4 E4 D4:h !D._C._al_Fine |]', { numeros: 1 }), orden: [0, 1, 2, 0], son: 'fig', pulso: 116, ops: ['1 2 3 1', '1 2 3 1 2 3', '1 2 3 2'], ok: 0, bien: 'Vuelta al principio, y se acaba en el Fine del compás 1.' },
    { que: 'elige', p: '¿Y esta?', par: linea('C4 E4 G4:h | !segno A4 G4 F4:h | E4 F4 G4:h !Fine || F4 E4 D4:h !D._S._al_Fine |]', { numeros: 1 }), orden: [0, 1, 2, 3, 1, 2], son: 'fig', pulso: 116, ops: ['1 2 3 4 1 2 3', '1 2 3 4 2 3', '1 2 3 4 3'], ok: 1, bien: 'El segno está en el compás 2: desde ahí hasta el Fine.' },
  ] },
  { id: 'matices', b: 'signos', n: 'Fuerte y suave', d: 'Los matices', pasos: [
    { que: 'tabla', t: 'De menos a más', x: 'Las letras son palabras italianas: piano, suave; forte, fuerte; mezzo, medio.', tabla: FUERZAS },
    { que: 'quiz', tabla: FUERZAS, n: 6 },
    { que: 'cuenta', t: 'Crecer y menguar', x: 'La horquilla que se abre pide crecer poco a poco; la que se cierra, ir a menos. También se escribe «cresc.» y «dim.».', par: linea('!p !< C4 D4 E4 F4 | !. !f G4:h !> A4 G4 | F4 E4 !. !p D4:h | C4:w'), son: 'fig', pulso: 84 },
    { que: 'oido', tipo: 'crece', n: 5 },
    { que: 'canta', t: 'Con sus matices', x: 'Empieza muy suave y guarda aire: lo más fuerte está en el tercer compás.', par: linea('!pp !< E4 F4 G4:h | A4 G4 F4:h | !. !f A4:h G4 F4 | !> E4 D4 !. !p C4:h'), pulso: 76 },
  ] },
  { id: 'tempo', b: 'signos', n: 'Las palabras italianas', d: 'La velocidad y el carácter', pasos: [
    { que: 'tabla', t: 'A qué velocidad', x: 'Van al principio, encima del pentagrama. Algunas partituras añaden el número exacto de pulsos por minuto.', tabla: TEMPOS },
    { que: 'quiz', tabla: TEMPOS },
    { que: 'tabla', t: 'Lo que cambia por el camino', x: 'Suelen ir abreviadas. «Rit.» es «ritardando»; «accel.», «accelerando»; «cresc.», «crescendo»; «dim.», «diminuendo».', tabla: CAMBIOS },
    { que: 'quiz', tabla: CAMBIOS },
    { que: 'cuenta', t: 'El calderón', x: 'Este ojo encima de una nota detiene el tiempo: se sostiene hasta que el director corta. En los corales de Bach marca el final de cada verso.', par: linea('G4 A4 B4 A4 | G4 F#4 G4:h^', { arm: 1 }), son: 'fig', pulso: 72 },
  ] },
  { id: 'letra', b: 'signos', n: 'La letra', d: 'Sílabas, melismas y dónde respirar', pasos: [
    { que: 'cuenta', t: 'Cada sílaba, bajo su nota', x: 'El guion une las sílabas de una misma palabra. Cuando dos vocales se juntan, como en «de amor», van en una sola nota.', par: { n: 'G4:e. A4:s G4:e E4:q. | G4:e. A4:s G4:e E4:q.', compas: C68, letra: ['No-', 'che', 'de', 'paz,', 'no-', 'che', 'de a-', 'mor,'] }, son: 'fig', pulso: 44 },
    { que: 'cuenta', t: 'Una sílaba, muchas notas', x: 'Eso es un melisma. La vocal se mantiene mientras la voz se mueve, y la sílaba siguiente espera a su nota.', par: linea('(C4 D4 E4 F4 | G4:h) E4:h', { letra: ['A-', '_', '_', '_', '_', 'mén'] }), son: 'fig', pulso: 80 },
    { que: 'elige', p: '¿En cuántas notas se canta la sílaba «glo»?', par: linea('(G4 A4 B4) A4 | G4:w', { letra: ['Glo-', '_', '_', 'ri-', 'a'] }), ops: ['1', '3', '5'], ok: 1, son: 'fig', bien: 'El arco abraza tres notas: las tres son de «glo».' },
    { que: 'cuenta', t: 'Dónde respirar', x: 'Una coma por encima del pentagrama dice dónde tomar aire. Se le quita un poco a la nota de antes, nunca a la de después.', par: linea('G4 A4 G4 E4, | F4 G4 F4:h, | E4 D4 C4:h'), son: 'fig', pulso: 80 },
    { que: 'canta', t: 'Con su letra', x: 'Es el principio de «Noche de paz», de Franz Gruber. Fíjate en que «de a-» va en una sola nota.', par: { n: 'G4:e. A4:s G4:e E4:q. | G4:e. A4:s G4:e E4:q.', compas: C68, letra: ['No-', 'che', 'de', 'paz,', 'no-', 'che', 'de a-', 'mor,'] }, pulso: 42 },
  ] },
  { id: 'sacarnota', b: 'coro4', n: 'Sacar mi nota de otra voz', d: 'Nadie te la va a dar cada vez', pasos: [
    { que: 'cuenta', t: 'Mira quién canta antes', x: 'Al entrar, tu nota suele estar muy cerca de otra que acaba de sonar. Aquí la soprano termina en un do, y tú entras en ese mismo do.', par: dos('E5 D5 C5:h | r:w', 'r:w | C5 B4 A4:h'), son: 'fig', pulso: 80 },
    { que: 'elige', p: 'La soprano acaba en sol y tú entras en mi. ¿Qué haces?', par: dos('C5 A4 G4:h | r:w', 'r:w | E4 F4 G4:h'), ops: ['Bajar una tercera desde su sol', 'Subir una tercera desde su sol', 'Cantar su misma nota'], ok: 0, son: 'fig', bien: 'Del sol, bajando: sol, (fa), mi. Una tercera.' },
    { que: 'intervalos', cual: [2, 3, 4, 5], n: 6, baja: 2, de: 'A3', a: 'D5', p: '¿Cuánto hay que bajar?' },
    { que: 'entona', t: 'Por debajo de la soprano', x: 'Pide la primera, que es la de la soprano. La tuya es la segunda, más abajo.', saltos: ['3m', '3M', '4J'], baja: 2, de: 'B3', a: 'C5', n: 4 },
    { que: 'entona', t: 'Con la entrada de verdad', x: 'Escucha dónde acaba la soprano y entra tú sola.', par: dos('G4 C5 B4 C5 | D5 D5 E5:h | r:w | r:w', 'r:w | r:w | C5 B4 A4 G4 | F4 G4 E4:h'), otras: 0.7, pulso: 80 },
  ] },
  { id: 'dosvoces', b: 'coro4', n: 'A dos voces', d: 'Que no te arrastre la melodía', pasos: [
    { que: 'oido', tipo: 'abajo', n: 6 },
    { que: 'canta', t: 'Con la tuya destacada', x: 'La soprano va por arriba, más bajita. Escúchala de reojo, sin seguirla.', par: coral('367', 0, [0, 1]), pulso: 66 },
    { que: 'canta', t: 'Ahora mandan ellas', x: 'La misma, con la soprano más fuerte que tú.', par: coral('367', 0, [0, 1]), vols: [0.9, 0.5], pulso: 66 },
    { que: 'entona', t: 'Y ahora la tuya la pones tú', x: 'Pide la nota y canta tu línea mientras suena la soprano.', par: coral('367', 0, [0, 1]), otras: 0.6, pulso: 66 },
    { que: 'entona', banco: 2, voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 66 },
  ] },
  { id: 'cuatro', b: 'coro4', n: 'Con las cuatro voces', d: 'Tu sitio en medio del coro', pasos: [
    { que: 'canta', t: 'En medio del acorde', x: 'Por encima, la soprano; por debajo, tenores y bajos. Tu línea se mueve poco, y es la que da color al acorde.', par: coral('389', 0, [0, 1, 2, 3]), pulso: 66 },
    { que: 'para', banco: [2, 3], voces: [0, 1, 2, 3], n: 3, pulso: 72 },
    { que: 'entona', t: 'Te falta solo tu voz', x: 'Suenan las otras tres. El hueco del medio es tuyo.', par: coral('389', 0, [0, 1, 2, 3]), otras: 0.55, pulso: 66 },
    { que: 'entona', banco: 2, voces: [0, 1, 2, 3], vale: VALE.limpia, n: 1, otras: 0.55, pulso: 66 },
  ] },
  { id: 'frase4', b: 'coro4', n: 'Coral en tres por cuatro', d: 'Dos frases, y después la obra entera', obra: 'corazon', pasos: [
    { que: 'cuenta', t: 'Aus meines Herzens Grunde', x: 'Un coral de Bach a cuatro voces, en sol mayor. Esta es la primera frase de la contralto: entra antes del uno, en la tónica.', par: coral('269', 0, [1], { nombres: true }), son: 'fig', pulso: 88 },
    { que: 'entona', t: 'La primera frase', x: 'Pide el acorde de sol. Tu primera nota es la que le da nombre.', par: coral('269'), pulso: 84 },
    { que: 'canta', t: 'La segunda', x: 'Más movida: hay corcheas, y un sol que sigue sonando al pasar la raya.', par: coral('269', 1, [1], { nombres: true }), pulso: 76 },
    { que: 'entona', par: coral('269', 1), pulso: 76 },
    { que: 'entona', t: 'Con el coro', x: 'La primera frase otra vez, con las otras tres voces.', par: coral('269', 0, [0, 1, 2, 3]), otras: 0.55, pulso: 84 },
    { que: 'para', p: 'La partitura entera, sin perderte', banco: [2, 3], voces: [0, 1, 2, 3], vale: todo(VALE.tres), n: 2, pulso: 88 },
  ] },
];
