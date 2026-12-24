// El curso de solfeo, desde cero y para una contralto: qué enseña cada lección. Quien lo hace andar es clase.js.
// Cada lección: { id, n: título, d: de qué va, b: bloque, pasos }. El id no se cambia: con él se recuerda cuáles están hechas.
// Pasos:
//   { que: 'cuenta', t, x, fig, son }      algo que se explica. fig: lo que recibe pauta(); son: 'fig' (suena la figura) o una lista de notas
//   { que: 'nombre', de: [notas], n }      ¿qué nota es? Sale una y se elige su nombre
//   { que: 'pon', de: [notas], n }         llevar una nota a su sitio
//   { que: 'mueve', n, ver, de }           dos notas: ¿sube, baja o se repite? Con ver se leen; sin él, se oyen
//   { que: 'elige', p, ops, ok, fig, son, bien }   una pregunta suelta
//   { que: 'dibujo', n }                   se oye una melodía corta y se busca su dibujo
//   { que: 'ritmo', fig, pulso }           palmear un ritmo
//   { que: 'canta', t, x, par, coro }      cantar con la app
// En lugar de fig se puede dar par: una frase entera, de una o varias voces, como las pide partitura() en grabado.js ({ n, arm, compas }
// o { voces: [{ n, nom, clave }], mia }). Los de abajo sacan la música de musica(), en genera.js: de par, de banco (nivel o niveles de las
// frases de Bach, con vale para pedir condiciones), de gen (una melodía inventada: tono, notas, ritmo y saltos) o de saltos (dos notas).
// Son, en pasos.js: lee (nombrar seguidas), intervalos, oido, altera, tono, dicta y dictaritmo (dictados), entona y afina (cantar sin la
// app, con micrófono si se quiere), para (dónde se ha parado), caza (qué nota no suena como está escrita), senala, quiz y tabla.
import E2 from './etapa2.js';
import E3 from './etapa3.js';
import E4 from './etapa4.js';
import E5 from './etapa5.js';
import E6 from './etapa6.js';

const N = (s) => s.split(' ').map((x) => { if (x === '|') return { barra: 1 }; const [p, f = 'q'] = x.split(':'); return p === 'r' ? { r: f } : { p, f }; });

// Principio de la contralto en «Brich an, o schönes Morgenlicht», del Oratorio de Navidad de J. S. Bach (BWV 248, n.º 12). Dominio público
const FRASE = 'D4 | E4 F#4 D4:e E4:e F#4 | E4:e F#4:e G4 F#4';
const SOPRANO = 'G4 | G4 A4 B4:e C#5:e D5 | D5 C#5 D5';

// Las etapas, con sus apartados. Las lecciones de cada una, en su archivo; las de la primera, aquí
export const ETAPAS = [
  { n: 'Empezar a leer', d: 'Las notas, el ritmo y una primera frase', bloques: [['notas', 'Las notas'], ['ritmo', 'El ritmo'], ['leer', 'Leer mi línea']] },
  { n: 'Leer con soltura', d: 'De corrido, por pasos y con dictados', bloques: [['ritmo2', 'El ritmo'], ['leer2', 'Leer'], ['cantar2', 'Cantar y escuchar']] },
  { n: 'El tono', d: 'Lo que manda la clave, acordes y saltos', bloques: [['clave3', 'Sostenidos y bemoles'], ['ritmo3', 'El ritmo'], ['cantar3', 'Cantar y escuchar']] },
  { n: 'La partitura de coro', d: 'Encontrar tu línea y no perderla', bloques: [['papel', 'Moverse por el papel'], ['signos', 'Lo que piden los signos'], ['coro4', 'Con las demás voces']] },
  { n: 'El modo menor y los ritmos difíciles', d: 'Síncopas, tresillos y saltos grandes', bloques: [['menor', 'El modo menor'], ['ritmo5', 'El ritmo'], ['cantar5', 'Cantar y escuchar']] },
  { n: 'Leer sola', d: 'A primera vista, hasta un coral entero', bloques: [['vista', 'Preparar la lectura'], ['fino', 'Afinar con otras voces'], ['solo', 'Tú sola']] },
];
const PRIMERAS = [
  { id: 'pentagrama', b: 'notas', n: 'El pentagrama', d: 'Cinco líneas para ver lo que sube y lo que baja', pasos: [
    { que: 'cuenta', t: 'Cinco líneas', x: 'La música se escribe en cinco líneas: el pentagrama. Cada nota se pone sobre una línea o en el hueco que queda entre dos.', fig: { notas: N('G4:w A4:w'), clave: false, ancho: 170 } },
    { que: 'cuenta', t: 'Más arriba, más agudo', x: 'De una línea al hueco siguiente, la voz sube un poco. Escúchalo y ve mirando las notas.', fig: { notas: N('E4 F4 G4 A4 B4'), clave: false, ancho: 220 }, son: 'fig' },
    { que: 'mueve', n: 4, de: ['D4', 'E4', 'F4', 'G4', 'A4', 'B4'] },
    { que: 'mueve', n: 4, ver: 1, de: ['D4', 'E4', 'F4', 'G4', 'A4', 'B4'] },
  ] },
  { id: 'clave', b: 'notas', n: 'La clave de sol', d: 'Una nota fija para no perderse: el sol', pasos: [
    { que: 'cuenta', t: 'La clave señala el sol', x: 'Las contraltos leen en clave de sol. Su espiral se enrosca en la segunda línea, contando desde abajo: ahí vive el sol.', fig: { notas: N('G4:w'), linea: 2, ancho: 190, nombres: true }, son: 'fig' },
    { que: 'cuenta', t: 'Las notas van en orden', x: 'Do, re, mi, fa, sol, la, si… y vuelta a empezar. Si el sol está en su línea, en el hueco de encima está el la, y en el de debajo, el fa.', fig: { notas: N('F4 G4 A4'), nombres: true, ancho: 210 }, son: 'fig' },
    { que: 'nombre', de: ['F4', 'G4', 'A4'], n: 7 },
    { que: 'pon', de: ['G4', 'A4', 'F4'], n: 3 },
  ] },
  { id: 'misi', b: 'notas', n: 'De mi a si', d: 'Las cinco notas del centro', pasos: [
    { que: 'cuenta', t: 'Dos notas más', x: 'El mi está en la primera línea, la de abajo del todo. El si, en la tercera, justo en el centro.', fig: { notas: N('E4 F4 G4 A4 B4'), nombres: true, ancho: 230 }, son: 'fig' },
    { que: 'nombre', de: ['E4', 'F4', 'G4', 'A4', 'B4'], n: 10 },
    { que: 'pon', de: ['E4', 'B4', 'A4', 'F4'], n: 3 },
  ] },
  { id: 'docentral', b: 'notas', n: 'El re y el do central', d: 'Por debajo del pentagrama', pasos: [
    { que: 'cuenta', t: 'Debajo de las líneas', x: 'El re queda colgando de la primera línea. El do necesita una rayita para él solo, que se llama línea adicional. Es el do del centro del piano.', fig: { notas: N('C4 D4 E4'), nombres: true, ancho: 210 }, son: 'fig' },
    { que: 'nombre', de: ['C4', 'D4', 'E4', 'F4', 'G4'], n: 8 },
    { que: 'nombre', de: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'], n: 8 },
    { que: 'canta', t: 'Cántalas', x: 'De do a sol y vuelta, sin prisa. Di el nombre de cada nota al cantarla.', fig: { notas: N('C4 D4 E4 F4 | G4 F4 E4 D4 | C4:w'), nombres: true, compas: [4, 4] }, pulso: 72 },
  ] },
  { id: 'graves', b: 'notas', n: 'Tus notas graves', d: 'Si, la y sol, con sus rayitas', pasos: [
    { que: 'cuenta', t: 'Más abajo, más rayitas', x: 'Por aquí se mueven las contraltos y casi nunca las sopranos. El si cuelga de la rayita del do. El la lleva dos rayitas, y el sol cuelga de la segunda.', fig: { notas: N('C4 B3 A3 G3'), nombres: true, ancho: 230 }, son: 'fig' },
    { que: 'nombre', de: ['G3', 'A3', 'B3', 'C4', 'D4'], n: 10 },
    { que: 'pon', de: ['B3', 'A3', 'G3'], n: 3 },
  ] },
  { id: 'agudas', b: 'notas', n: 'Tus notas agudas', d: 'Do, re y mi de arriba', pasos: [
    { que: 'cuenta', t: 'Por encima del si', x: 'El do agudo está en el tercer hueco; el re, en la cuarta línea; el mi, en el hueco de más arriba.', fig: { notas: N('B4 C5 D5 E5'), nombres: true, ancho: 230 }, son: 'fig' },
    { que: 'cuenta', t: 'Los dos dos', x: 'El do de abajo y el de arriba se llaman igual porque suenan a lo mismo, uno más grave y otro más agudo. A esa distancia se le llama octava.', fig: { notas: N('C4:h C5:h'), nombres: true, ancho: 210 }, son: 'fig' },
    { que: 'nombre', de: ['A4', 'B4', 'C5', 'D5', 'E5'], n: 8 },
    { que: 'nombre', de: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5'], n: 10 },
  ] },
  { id: 'figuras', b: 'ritmo', n: 'Cuánto dura una nota', d: 'Negras, blancas y redondas', pasos: [
    { que: 'cuenta', t: 'La forma dice cuánto dura', x: 'La negra dura un pulso, como un paso al andar. La blanca, dos. La redonda, cuatro.', fig: { notas: [{ p: 'A4', f: 'q', e: '1' }, { p: 'A4', f: 'h', e: '2' }, { p: 'A4', f: 'w', e: '4' }], clave: false, ancho: 230 }, son: 'fig', pulso: 72, golpe: 1 },
    { que: 'elige', p: '¿Cuántos pulsos dura esta nota?', fig: { notas: N('G4:h'), ancho: 170 }, ops: ['1', '2', '4'], ok: 1, bien: 'Es una blanca: hueca y con palito, dos pulsos.' },
    { que: 'elige', p: '¿Y esta?', fig: { notas: N('A4:w'), ancho: 170 }, ops: ['1', '2', '4'], ok: 2, bien: 'Es una redonda: hueca y sin palito, cuatro pulsos.' },
    { que: 'elige', p: '¿Cuántos pulsos suman las tres?', fig: { notas: N('F4 F4 A4:h'), ancho: 200 }, ops: ['3', '4', '5'], ok: 1, bien: 'Uno, otro y dos: cuatro.' },
    { que: 'ritmo', fig: 'B4 B4 B4 B4', pulso: 72 },
    { que: 'ritmo', fig: 'B4:h B4 B4', pulso: 72 },
    { que: 'ritmo', fig: 'B4 B4 B4:h | B4:h B4:h', pulso: 72 },
  ] },
  { id: 'corcheas', b: 'ritmo', n: 'Corcheas y silencios', d: 'Lo que va más deprisa y lo que se calla', pasos: [
    { que: 'cuenta', t: 'Dos corcheas en un pulso', x: 'La corchea dura la mitad que la negra. Suelen ir de dos en dos, unidas por una barra.', fig: { notas: N('A4 A4:e A4:e A4 A4:e A4:e'), clave: false, ancho: 250 }, son: 'fig', pulso: 66, golpe: 1 },
    { que: 'ritmo', fig: 'B4:e B4:e B4 B4 B4', pulso: 66 },
    { que: 'ritmo', fig: 'B4 B4:e B4:e B4 B4:e B4:e', pulso: 66 },
    { que: 'cuenta', t: 'El silencio también se cuenta', x: 'Cada figura tiene su silencio. Mientras dura no se canta, pero el pulso sigue por dentro. Aquí están el de negra, el de blanca y el de redonda.', fig: { notas: [{ r: 'q', e: '1' }, { r: 'h', e: '2' }, { r: 'w', e: '4' }], clave: false, ancho: 240 } },
    { que: 'elige', p: '¿Cuántos pulsos hay que callar?', fig: { notas: N('G4 G4 r:h'), ancho: 200 }, ops: ['1', '2', '4'], ok: 1, bien: 'Es el silencio de blanca: se apoya encima de la línea y dura dos pulsos.' },
    { que: 'ritmo', fig: 'B4 r B4 r', pulso: 66 },
    { que: 'ritmo', fig: 'B4 B4:e B4:e B4 r | B4:h r B4', pulso: 66 },
  ] },
  { id: 'compas', b: 'ritmo', n: 'El compás', d: 'Contar de cuatro en cuatro o de tres en tres', pasos: [
    { que: 'cuenta', t: 'Las rayas separan los compases', x: 'El número de arriba dice cuántos pulsos hay en cada uno. Aquí se cuenta «uno, dos, tres, cuatro» y vuelta a empezar.', fig: { notas: N('G4 A4 B4 A4 | G4:h G4:h'), compas: [4, 4], fin: true }, son: 'fig', pulso: 76, golpe: 4 },
    { que: 'cuenta', t: 'El primero pesa más', x: 'En cada compás, el primer pulso es el que más se nota. En el de tres, sale un aire de vals.', fig: { notas: N('G4 B4 B4 | F4 A4 A4 | G4:h.'), compas: [3, 4], fin: true }, son: 'fig', pulso: 92, golpe: 3 },
    { que: 'elige', p: 'Escucha: ¿va de tres en tres o de cuatro en cuatro?', golpes: 3, pulso: 96, ops: ['De tres', 'De cuatro'], ok: 0, bien: 'Un golpe fuerte y dos flojos: de tres.' },
    { que: 'elige', p: '¿Y ahora?', golpes: 4, pulso: 96, ops: ['De tres', 'De cuatro'], ok: 1, bien: 'Un golpe fuerte y tres flojos: de cuatro.' },
    { que: 'elige', p: '¿Qué falta para completar el segundo compás?', fig: { notas: N('G4 G4 G4:h | A4:h A4'), compas: [4, 4] }, ops: ['Una negra', 'Una blanca', 'Nada'], ok: 0, bien: 'Una blanca y una negra suman tres. Falta un pulso: una negra.' },
    { que: 'ritmo', fig: 'B4:h B4 | B4 B4 B4 | B4:h.', pulso: 84, compas: [3, 4] },
  ] },
  { id: 'pasos', b: 'leer', n: 'Pasos y saltos', d: 'Leer el dibujo de la melodía', pasos: [
    { que: 'cuenta', t: 'Al puesto de al lado, un paso', x: 'De una línea al hueco vecino, la voz da un paso. Si se salta algún puesto, es un salto: cuanto más lejos, más grande.', fig: { notas: N('E4 F4 | E4 G4 | E4 B4'), ancho: 260 }, son: 'fig', pulso: 66 },
    { que: 'elige', p: '¿Paso, salto o repetida?', fig: { notas: N('G4 A4'), ancho: 190 }, son: 'fig', ops: ['Paso', 'Salto', 'Repetida'], ok: 0, bien: 'De la línea al hueco de encima: un paso.' },
    { que: 'elige', p: '¿Paso, salto o repetida?', fig: { notas: N('D4 G4'), ancho: 190 }, son: 'fig', ops: ['Paso', 'Salto', 'Repetida'], ok: 1, bien: 'Entre el re y el sol se han quedado dos notas: es un salto.' },
    { que: 'elige', p: '¿Paso, salto o repetida?', fig: { notas: N('F4 F4'), ancho: 190 }, son: 'fig', ops: ['Paso', 'Salto', 'Repetida'], ok: 2, bien: 'Es la misma nota. A las contraltos les pasa mucho.' },
    { que: 'dibujo', n: 5 },
  ] },
  { id: 'alteraciones', b: 'leer', n: 'Sostenidos y bemoles', d: 'Medio paso arriba o abajo', pasos: [
    { que: 'cuenta', t: 'Medio paso más', x: 'El sostenido ♯ sube la nota medio paso. El bemol ♭ la baja medio paso. Escucha la diferencia.', fig: { notas: N('F4 F#4 | B4 Bb4'), nombres: true, ancho: 260 }, son: 'fig', pulso: 60 },
    { que: 'cuenta', t: 'Los que van junto a la clave', x: 'Si el sostenido está al principio, en la línea del fa, todos los fas se cantan sostenidos, aunque ya no lo pongan al lado de la nota.', fig: { notas: [{ p: 'G4', f: 'q' }, { p: 'F#4', f: 'q', sin: 1 }, { p: 'E4', f: 'q' }, { p: 'F#4', f: 'q', sin: 1 }], arm: 1, nombres: true, ancho: 260 }, son: 'fig', pulso: 72 },
    { que: 'elige', p: '¿Qué se canta aquí?', fig: { notas: [{ p: 'F#4', f: 'h', sin: 1 }], arm: 1, ancho: 190 }, ops: ['fa', 'fa♯', 'sol'], ok: 1, bien: 'Hay un sostenido junto a la clave, en la línea del fa: es fa sostenido.' },
    { que: 'elige', p: '¿Y aquí?', fig: { notas: N('G4:h'), arm: 1, ancho: 190 }, ops: ['sol♯', 'fa♯', 'sol'], ok: 2, bien: 'El sostenido de la clave es para los fas. El sol se queda como estaba.' },
    { que: 'elige', p: 'Un bemol delante de un si…', fig: { notas: N('Bb4:h'), ancho: 190 }, ops: ['Lo sube medio paso', 'Lo baja medio paso'], ok: 1, son: 'fig', bien: 'El bemol siempre baja: es un si bemol.' },
  ] },
  { id: 'frase', b: 'leer', n: 'Tu primera frase', d: 'Una línea de contralto de verdad', obra: 'navidad', pasos: [
    { que: 'cuenta', t: 'Esto es de Bach', x: 'Así empieza la contralto en un coral del Oratorio de Navidad. Casi todo son pasos, y hay un sostenido junto a la clave para los fas. Escúchala mirando las notas.', par: { n: FRASE, arm: 1, nombres: true, compas: [4, 4] }, son: 'fig', pulso: 60 },
    { que: 'canta', t: 'Con los nombres', x: 'Primero escúchala y después cántala con la app, diciendo las notas.', par: { n: FRASE, arm: 1, nombres: true, compas: [4, 4] }, pulso: 56 },
    { que: 'canta', t: 'Sin ayuda', x: 'La misma, ya sin los nombres debajo. Si te pierdes, busca el sol en su línea.', par: { n: FRASE, arm: 1, compas: [4, 4] }, pulso: 60 },
    { que: 'canta', t: 'Con la soprano al lado', x: 'Ahora suena también la soprano, más bajita. Quédate en tu línea, la que lleva la C: ese es el oficio de la contralto.', par: { voces: [{ n: SOPRANO, nom: 'S' }, { n: FRASE, nom: 'C' }], mia: 1, arm: 1, compas: [4, 4] }, pulso: 60 },
  ] },
];
export const LECCIONES = [...PRIMERAS, ...E2, ...E3, ...E4, ...E5, ...E6];
export const deEtapa = (i) => LECCIONES.filter((l) => ETAPAS[i].bloques.some(([b]) => b === l.b));
export const leccion = (id) => LECCIONES.find((l) => l.id === id);
// Las notas que ya se han visto en las lecciones hechas, para el repaso
export const vistas = (hechas) => { const s = new Set(); for (const l of LECCIONES) if (hechas[l.id]) for (const p of l.pasos) if (p.que === 'nombre' && !p.clave) p.de.forEach((x) => s.add(x)); return [...s]; };
