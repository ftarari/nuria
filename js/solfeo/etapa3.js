// Etapa 3: el tono. Los pasos, en clase.js y pasos.js
import { coral, linea, C34, C24 } from './comun.js';
import { VALE, todo } from './frases.js';

export default [
  { id: 'sosclave', b: 'clave3', n: 'Sostenidos en la clave', d: 'Uno, dos, tres… y siempre en el mismo orden', pasos: [
    { que: 'cuenta', t: 'Primero fa, luego do', x: 'Los sostenidos de la clave llegan siempre en este orden: fa, do, sol, re, la, mi, si. Si hay uno, es para los fas. Si hay dos, para los fas y los dos, estén a la altura que estén.', par: linea('D4 E4 F#4 G4 | A4 B4 C#5 D5', { arm: 2, nombres: true }), son: 'fig', pulso: 84 },
    { que: 'altera', de: [1, 2], n: 6 },
    { que: 'cuenta', t: 'Tres y cuatro', x: 'Con tres se añade el sol; con cuatro, el re. No hay que buscarlos uno a uno: se cuentan cuántos son y ya se sabe cuáles.', par: linea('A3 B3 C#4 D4 | E4 F#4 G#4 A4', { arm: 3, nombres: true }), son: 'fig', pulso: 84 },
    { que: 'altera', de: [2, 3, 4], n: 6 },
    { que: 'elige', p: 'Hay tres sostenidos en la clave. ¿Qué notas llevan?', ops: ['fa, do y sol', 'fa, sol y la', 'do, re y mi'], ok: 0, bien: 'Los tres primeros de la lista: fa, do, sol.' },
    { que: 'canta', t: 'Con sostenidos en la clave', x: 'Antes de empezar, busca los fas y los dos. La app la canta contigo.', banco: 3, vale: (f) => f[3] === 2, pulso: 62 },
  ] },
  { id: 'bemclave', b: 'clave3', n: 'Bemoles en la clave', d: 'El orden, justo al revés', pasos: [
    { que: 'cuenta', t: 'Primero si, luego mi', x: 'Los bemoles van en el orden contrario: si, mi, la, re, sol, do, fa. Con uno, bajan los sis. Con dos, los sis y los mis.', par: linea('Bb3 C4 D4 Eb4 | F4 G4 A4 Bb4', { arm: -2, nombres: true }), son: 'fig', pulso: 84 },
    { que: 'altera', de: [-1, -2], n: 6 },
    { que: 'altera', de: [-2, -3, -4], n: 5 },
    { que: 'altera', de: [-3, -2, -1, 1, 2, 3], n: 7 },
    { que: 'canta', t: 'Con bemoles en la clave', x: 'Mira la clave, busca qué notas bajan y canta.', banco: 3, vale: VALE.bem, pulso: 62 },
  ] },
  { id: 'quetono', b: 'clave3', n: '¿En qué tono está?', d: 'La clave dice cuál es la nota de reposo', pasos: [
    { que: 'cuenta', t: 'Con sostenidos', x: 'La tónica está un semitono por encima del último sostenido. Aquí el último es do♯, así que la tónica es re: la obra está en re mayor.', par: linea('D4 F#4 A4 F#4 | D4:w', { arm: 2, nombres: true }), son: 'fig', pulso: 88 },
    { que: 'cuenta', t: 'Con bemoles', x: 'La tónica es el penúltimo bemol. Aquí son si y mi: la obra está en si♭ mayor. Con un solo bemol no hay penúltimo, y hay que saberse que es fa. Sin nada en la clave, do.', par: linea('Bb3 D4 F4 D4 | Bb3:w', { arm: -2, nombres: true }), son: 'fig', pulso: 88 },
    { que: 'tono', de: [0, 1, 2, -1, -2], n: 6 },
    { que: 'tono', de: [-4, -3, -2, -1, 0, 1, 2, 3, 4], n: 6 },
    { que: 'cuenta', t: 'Para qué sirve', x: 'Saber la tónica es saber dónde está la casa. Aunque te pierdas, si la recuerdas vuelves a encontrar tu nota. Escucha cómo descansa la última.', par: linea('G4 F#4 E4 D4 | E4 F#4 G4:h', { arm: 1 }), son: 'fig', pulso: 80 },
    { que: 'oido', tipo: 'final', n: 4 },
  ] },
  { id: 'becuadro', b: 'clave3', n: 'El becuadro', d: 'Los signos que salen por el camino', pasos: [
    { que: 'cuenta', t: 'Quitar lo que había', x: 'El becuadro ♮ deja la nota sin sostenido ni bemol. Aquí la clave pone fa♯, y el becuadro lo devuelve a fa.', par: linea('G4 F#4 F4 E4 | D4:h r:h', { arm: 1, nombres: true }), son: 'fig', pulso: 72 },
    { que: 'cuenta', t: 'Valen hasta la raya', x: 'Un signo que aparece en medio de la música vale para esa misma nota hasta el final del compás. En el siguiente manda otra vez la clave.', par: linea('E4 F#4 G4 F#4 | F4 E4 D4:h', { nombres: true }), son: 'fig', pulso: 80 },
    { que: 'elige', p: '¿Qué es la última nota?', par: linea('G4 F#4 A4 F#4'), ops: ['fa', 'fa♯', 'sol'], ok: 1, bien: 'El sostenido de la segunda nota sigue valiendo: todavía es el mismo compás.' },
    { que: 'elige', p: '¿Y la última de aquí?', par: linea('G4 F#4 G4:h | A4 G4 F4:h'), ops: ['fa', 'fa♯', 'sol'], ok: 0, bien: 'Ya ha pasado la raya, y en la clave no hay nada: es fa.' },
    { que: 'elige', p: 'Aquí la clave lleva un sostenido. ¿Qué es la última?', par: linea('G4 F4 E4:h | A4 G4 F#4:h', { arm: 1 }), ops: ['fa', 'fa♯', 'sol'], ok: 1, bien: 'El becuadro solo valía para el primer compás. Después vuelve a mandar la clave: fa♯.' },
    { que: 'canta', t: 'Con un signo suelto', x: 'El fa♯ del primer compás empuja hacia el sol. En el segundo ya es fa.', par: linea('D4 E4 F#4 G4 | G4 F4 E4 D4 | C4:w', { nombres: true }), pulso: 72 },
  ] },
  { id: 'semicorcheas', b: 'ritmo3', n: 'Semicorcheas', d: 'Cuatro notas en un pulso', pasos: [
    { que: 'cuenta', t: 'Dos barras', x: 'La semicorchea dura la mitad que la corchea: caben cuatro en un pulso. Ayuda decir «cho-co-la-te», una sílaba en cada una.', par: linea('A4 A4:s A4:s A4:s A4:s A4 A4', { sinclave: true }), son: 'fig', pulso: 60, golpe: 1 },
    { que: 'ritmo', fig: 'B4 B4:s B4:s B4:s B4:s B4 B4', pulso: 58 },
    { que: 'cuenta', t: 'Mezcladas con corcheas', x: 'Una corchea y dos semicorcheas suenan «ti-tiri». Al revés, dos semicorcheas y una corchea: «tiri-ti».', par: linea('A4:e A4:s A4:s A4 A4:s A4:s A4:e A4', { sinclave: true }), son: 'fig', pulso: 60, golpe: 1 },
    { que: 'ritmo', fig: 'B4:e B4:s B4:s B4 B4:e B4:s B4:s B4', pulso: 58 },
    { que: 'ritmo', fig: 'B4:s B4:s B4:e B4 B4:e B4:e B4', pulso: 58 },
    { que: 'dictaritmo', fichas: ['q', 'e e', 's s s s', 'e s s'], compas: C24, compases: 2, n: 2, pulso: 60 },
  ] },
  { id: 'contratiempo', b: 'ritmo3', n: 'A contratiempo', d: 'Entrar después del golpe', pasos: [
    { que: 'cuenta', t: 'Callar en el golpe', x: 'Si el pulso empieza con un silencio de corchea, la nota entra en la segunda mitad. Se siente el golpe por dentro y se canta justo después: «(un)-y».', par: linea('A4 r:e A4:e A4 r:e A4:e', { sinclave: true }), son: 'fig', pulso: 63, golpe: 1 },
    { que: 'ritmo', fig: 'B4 r:e B4:e B4 B4', pulso: 60 },
    { que: 'ritmo', fig: 'r:e B4:e B4 r:e B4:e B4', pulso: 60 },
    { que: 'ritmo', fig: 'B4 r:e B4:e r:e B4:e B4 | B4:h r:e B4:e B4', pulso: 60 },
    { que: 'dictaritmo', fichas: ['q', 'e e', 'r:e e', 'h'], n: 2, pulso: 66 },
  ] },
  { id: 'cuartas', b: 'cantar3', n: 'Cuartas y quintas', d: 'Los saltos que suenan firmes', pasos: [
    { que: 'cuenta', t: 'La quinta', x: 'De do a sol. Es el salto con el que empieza «Estrellita, ¿dónde estás?»: do, do, sol, sol.', par: linea('C4 C4 G4 G4 | A4 A4 G4:h', { nombres: true }), son: 'fig', pulso: 92 },
    { que: 'cuenta', t: 'La cuarta', x: 'De sol a do, hacia arriba. Suena a llamada: así arranca «La Marsellesa». Muchas melodías entran por ahí, de la dominante a la tónica.', par: { n: 'G3 | C4:h C4 D4 | E4:h', compas: [4, 4], nombres: true }, son: 'fig', pulso: 92 },
    { que: 'intervalos', oir: 1, cual: ['4J', '5J'], nom: { '4J': 'Cuarta', '5J': 'Quinta' }, n: 6, de: 'A3', a: 'C5' },
    { que: 'intervalos', cual: [3, 4, 5, 6], n: 6, baja: true },
    { que: 'canta', t: 'Con saltos firmes', x: 'Antes de cada salto, piensa la nota de llegada.', par: linea('C4 G4 E4 C4 | D4 G4 D4:h | E4 A4 G4 F4 | E4 D4 C4:h'), pulso: 76 },
    { que: 'entona', t: 'Los dos, tú sola', x: 'Pide la primera y canta las dos. Si es una cuarta, piensa en la llamada; si es una quinta, en la estrellita.', saltos: ['4J', '5J'], de: 'A3', a: 'B4', n: 4 },
  ] },
  { id: 'acorde', b: 'cantar3', n: 'El acorde', d: 'Tres notas que forman una sola cosa', pasos: [
    { que: 'cuenta', t: 'De tercera en tercera', x: 'Una nota, su tercera y su quinta suenan juntas como una sola cosa: es un acorde. La de abajo le da el nombre. Este es el de do.', par: linea('C4 E4 G4:h', { nombres: true }), son: [[['C4'], 0.6], [['E4'], 0.6], [['G4'], 0.6], [['C4', 'E4', 'G4'], 2.2]] },
    { que: 'cuenta', t: 'Así se reparte en un coro', x: 'En cada momento, las cuatro voces cantan las notas de un acorde. Aquí la contralto lleva el sol, y la soprano repite el do del bajo dos octavas más arriba.', par: { voces: [{ n: 'C5:w', nom: 'S' }, { n: 'G4:w', nom: 'C' }, { n: 'E4:w', nom: 'T', clave: 'sol8' }, { n: 'C3:w', nom: 'B', clave: 'fa' }], mia: 1, compas: [4, 4] }, son: 'fig', pulso: 66 },
    { que: 'oido', tipo: 'miembro', n: 6 },
    { que: 'entona', t: 'Recórrelo', x: 'Pide el acorde y canta sus tres notas, de abajo arriba y de vuelta.', par: linea('C4 E4 G4 E4 | C4:w'), pulso: 72 },
    { que: 'entona', gen: { arm: [1, -1, 2], de: 'B3', a: 'C5', salto: 5, acorde: true, compases: 2, quiero: [3, 4] }, n: 2 },
  ] },
  { id: 'dictado2', b: 'cantar3', n: 'Dictado con saltos', d: 'Terceras, cuartas y algo en la clave', pasos: [
    { que: 'dicta', gen: { de: 'C4', a: 'C5', compases: 2, ritmo: 1, salto: 3, quiero: 3 }, n: 2 },
    { que: 'dicta', gen: { arm: [1, -1], de: 'C4', a: 'C5', compases: 2, ritmo: 2, salto: 3 }, n: 2 },
    { que: 'dictaritmo', fichas: ['q', 'h', 'e e', 'q. e', 'r:q'], compases: 2, n: 2, pulso: 76 },
    { que: 'caza', gen: { arm: 1, de: 'B3', a: 'B4', compases: 2, ritmo: 2, salto: 3 }, n: 3 },
  ] },
  { id: 'frase3', b: 'cantar3', n: 'Frase con dos sostenidos', d: 'Bach, en re mayor', pasos: [
    { que: 'elige', p: '¿En qué tono está?', par: coral('377'), ops: ['Re mayor', 'Sol mayor', 'La mayor'], ok: 0, bien: 'El último sostenido es do♯, y un semitono más arriba está el re.' },
    { que: 'ritmo', p: 'Su ritmo. Empieza antes del uno', fig: 'B4 | B4 B4 B4 B4:e B4:e | B4:e B4:e B4 B4', pulso: 62 },
    { que: 'canta', t: 'Con los nombres', x: 'Entra en un la grave, con dos rayitas. Los dos llevan sostenido.', par: coral('377', 0, [1], { nombres: true }), pulso: 58 },
    { que: 'entona', t: 'Tú sola', x: 'Pide el acorde de re y tu primera nota: es su quinta, por debajo.', par: coral('377'), pulso: 58 },
    { que: 'canta', t: 'Con la soprano encima', x: 'Es un coral de Bach, «Mach’s mit mir, Gott». Quédate en el pentagrama de la C.', par: coral('377', 0, [0, 1]), pulso: 60 },
    { que: 'para', banco: 3, vale: todo(VALE.mayor), n: 3, pulso: 76 },
  ] },
];
