// Etapa 6: leer sola. Los pasos, en clase.js y pasos.js
import { coral, linea } from './comun.js';
import { VALE, todo } from './frases.js';

const MAPA = [['1', 'La clave y la armadura: en qué tono está y qué notas van alteradas'], ['2', 'El compás, y en qué pulso se entra'], ['3', 'La primera nota, y de dónde se saca'], ['4', 'La más aguda y la más grave'], ['5', 'Los saltos y los signos sueltos: lo difícil, antes de empezar']];
const PLAN = [['1', 'El mapa: tono, compás, entrada y sitios difíciles'], ['2', 'El ritmo, hablado o palmeado'], ['3', 'Las notas, despacio y diciendo su nombre'], ['4', 'En la partitura, con «Mi voz destacada»'], ['5', 'Y con «Todas menos la mía», a su velocidad']];
// «Frère Jacques», canon tradicional francés
const FRAY = 'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4:h | E4 F4 G4:h | G4:e A4:e G4:e F4:e E4 C4 | G4:e A4:e G4:e F4:e E4 C4 | C4 G3 C4:h | C4 G3 C4:h', CALLA = 'r:w | r:w';
const dos = (s, c, mas = {}) => ({ voces: [{ n: s, nom: 'S' }, { n: c, nom: 'C' }], mia: 1, compas: [4, 4], ...mas });
const MIO = coral('428');

export default [
  { id: 'mapa', b: 'vista', n: 'Antes de cantar', d: 'Medio minuto que ahorra muchos tropiezos', pasos: [
    { que: 'tabla', t: 'Cinco miradas', x: 'Quien lee a primera vista no empieza cantando. Empieza mirando.', tabla: MAPA },
    { que: 'elige', p: 'Uno: ¿en qué tono está?', par: MIO, ops: ['Sol mayor', 'Re mayor', 'Fa mayor'], ok: 0, bien: 'Un sostenido, fa♯, y acaba en re, la dominante: sol mayor.' },
    { que: 'elige', p: 'Dos: ¿en qué pulso se entra?', par: MIO, ops: ['En el 1', 'En el 3', 'En el 4'], ok: 2, bien: 'Hay una sola negra antes de la raya: en el cuatro.' },
    { que: 'elige', p: 'Tres: empieza en re. ¿Qué lugar ocupa en sol mayor?', par: MIO, ops: ['El primero: la tónica', 'El tercero', 'El quinto: la dominante'], ok: 2, bien: 'Sol, la, si, do, re: el quinto grado. Está dentro del acorde de sol.' },
    { que: 'elige', p: 'Cuatro: ¿entre qué notas se mueve?', par: MIO, ops: ['Del re al la', 'Del re al do agudo', 'Del la grave al sol'], ok: 0, bien: 'Lo más grave es el re, y lo más agudo, el la: cómoda.' },
    { que: 'elige', p: 'Cinco: ¿dónde está lo difícil?', par: MIO, ops: ['En la entrada', 'En la síncopa del segundo compás', 'En la última nota'], ok: 1, bien: 'Corchea, negra, corchea: el la entra entre dos golpes.' },
    { que: 'entona', t: 'Y ahora, cántala', x: 'Ya sabes todo lo que viene.', par: MIO, pulso: 60 },
  ] },
  { id: 'cromatismo', b: 'fino', n: 'De semitono en semitono', d: 'Cuando la voz se desliza', pasos: [
    { que: 'cuenta', t: 'Líneas cromáticas', x: 'Varios semitonos seguidos son un cromatismo. Al bajar, la voz tiende a caer de más; al subir, a quedarse corta. Pasos muy pequeños, y la nota de llegada en la cabeza.', par: linea('G4 F#4 F4 E4 | Eb4 D4 C4:h', { nombres: true }), son: 'fig', pulso: 66 },
    { que: 'cuenta', t: 'Dos nombres, una tecla', x: 'Fa♯ y sol♭ suenan igual en el piano. Se escribe uno u otro según hacia dónde va la música: los sostenidos suelen subir; los bemoles, bajar.', par: linea('F4 F#4 G4:h | G4 Gb4 F4:h', { nombres: true }), son: 'fig', pulso: 66 },
    { que: 'intervalos', oir: 1, cual: ['2m', '2M'], nom: { '2m': 'Semitono', '2M': 'Tono' }, juntas: false, baja: true, n: 6 },
    { que: 'canta', t: 'Con la app', x: 'Despacio, sin arrastrar una nota hasta la otra.', par: linea('C4 C#4 D4:h | E4 Eb4 D4:h | G4 F#4 F4 E4 | D4 B3 C4:h'), pulso: 60 },
    { que: 'entona', t: 'Tú sola', x: 'Comprueba al final si has llegado al do.', par: linea('G4 F#4 F4 E4 | Eb4 D4 C4:h'), pulso: 60 },
  ] },
  { id: 'modula', b: 'fino', n: 'Cuando cambia el tono', d: 'La casa se muda a mitad de camino', pasos: [
    { que: 'cuenta', t: 'Un signo que se repite', x: 'Empieza en do, pero aparece un fa♯ y la frase descansa en sol: ha cambiado de tono. Eso es modular. Cuando un signo suelto se repite, piensa que quizá la tónica ya es otra.', par: linea('C4 E4 G4 E4 | F4 E4 D4:h | G4 F#4 G4 A4 | B4 A4 G4:h', { nombres: true }), son: 'fig', pulso: 84 },
    { que: 'elige', p: 'Empieza en fa mayor. ¿Dónde acaba?', par: linea('F4 A4 G4 F4 | E4 F4 G4:h | C5 B4 A4 B4 | C5 G4 C5:h', { arm: -1 }), son: 'fig', pulso: 92, ops: ['Sigue en fa mayor', 'Se ha ido a do mayor', 'Se ha ido a si♭ mayor'], ok: 1, bien: 'El becuadro quita el bemol del si, que pasa a ser la sensible de do.' },
    { que: 'cuenta', t: 'Una armadura nueva', x: 'Si el cambio va para largo, se pone una raya doble y una armadura nueva. Aquí, un sostenido: desde la raya, todos los fas lo llevan. Merece la pena marcar esos sitios a lápiz.', par: linea('E4 F4 G4:h || A4 F#4 G4:h | B4 A4 F#4:h | G4:w', { armas: { 1: 1 } }), son: 'fig', pulso: 84 },
    { que: 'canta', t: 'Una frase que viaja', x: 'Es de un coral de Bach. Fíjate en los signos sueltos y canta con la app.', banco: 7, vale: todo((f) => !VALE.limpia(f), VALE.mayor), pulso: 56 },
    { que: 'dicta', gen: { arm: [2, -2, 3], de: 'B3', a: 'C5', compases: 2, ritmo: 2, salto: 4 }, n: 1 },
  ] },
  { id: 'choque', b: 'fino', n: 'Aguantar un choque', d: 'Disonancias que se resuelven', pasos: [
    { que: 'oido', tipo: 'choca', n: 6 },
    { que: 'cuenta', t: 'No te muevas', x: 'A veces tu nota choca a propósito con la de al lado. Aquí mantienes el do mientras la soprano baja al re, y rozan. La tensión se deshace en cuanto bajas al si. Tu trabajo es sostener sin huir.', par: dos('E5 E5 D5:h | E5:w', 'G4 C5~ C5 B4 | C5:w'), son: 'fig', pulso: 58 },
    { que: 'canta', t: 'Con la app', x: 'Disfruta del roce y espera a que toque bajar.', par: dos('E5 E5 D5:h | E5:w', 'G4 C5~ C5 B4 | C5:w', { nombres: 1 }), pulso: 56 },
    { que: 'entona', t: 'Ahora sin mí', x: 'Suena solo la soprano. El choque lo pones tú.', par: dos('E5 E5 D5:h | E5:w', 'G4 C5~ C5 B4 | C5:w'), otras: 0.6, pulso: 56 },
    { que: 'entona', banco: [3, 5], voces: [0, 1], vale: (f) => f[7].includes('~'), n: 2, otras: 0.55, pulso: 58 },
  ] },
  { id: 'paralelas', b: 'fino', n: 'De la mano de la soprano', d: 'Terceras y sextas paralelas', pasos: [
    { que: 'cuenta', t: 'Una tercera por debajo', x: 'Muchas segundas voces siguen el dibujo de la melodía, siempre a una tercera. Suben y bajan a la vez.', par: dos('E5 F5 E5 D5 | C5 D5 E5:h', 'C5 D5 C5 B4 | A4 B4 C5:h'), son: 'fig', pulso: 84 },
    { que: 'cuenta', t: 'Una sexta por debajo', x: 'Más separadas, y todavía más dulces.', par: dos('C5 D5 E5 D5 | C5 B4 C5:h', 'E4 F4 G4 F4 | E4 D4 E4:h'), son: 'fig', pulso: 84 },
    { que: 'elige', p: '¿A qué distancia va la contralto?', par: dos('D5 C5 B4 C5 | D5:w', 'F4 E4 D4 E4 | F4:w'), son: 'fig', pulso: 80, ops: ['A una tercera', 'A una quinta', 'A una sexta'], ok: 2, bien: 'De fa a re: fa, sol, la, si, do, re. Seis notas.' },
    { que: 'entona', t: 'Por terceras', x: 'El peligro es acabar cantando la de arriba. Piensa en tu línea, no en la distancia.', par: dos('E5 F5 E5 D5 | C5 D5 E5:h', 'C5 D5 C5 B4 | A4 B4 C5:h'), otras: 0.6, pulso: 76 },
    { que: 'entona', t: 'Por sextas', x: 'Tu primera nota es un mi.', par: dos('C5 D5 E5 D5 | C5 B4 C5:h', 'E4 F4 G4 F4 | E4 D4 E4:h'), otras: 0.6, pulso: 76 },
  ] },
  { id: 'canon', b: 'solo', n: 'En canon', d: 'La misma melodía, con dos compases de retraso', pasos: [
    { que: 'canta', t: 'Primero, todas a la vez', x: '«Frère Jacques» es un canon francés que casi todo el mundo ha cantado de pequeño. El sol grave del final es tuyo.', par: linea(FRAY), pulso: 112 },
    { que: 'cuenta', t: 'Una detrás de otra', x: 'En un canon, la segunda voz canta lo mismo, pero entra más tarde. Aquí, dos compases después.', par: { voces: [{ n: `${FRAY} | ${CALLA}`, nom: '1' }, { n: `${CALLA} | ${FRAY}`, nom: '2' }], mia: 1, compas: [4, 4] }, son: 'fig', pulso: 112 },
    { que: 'entona', t: 'Empiezas tú', x: 'La otra voz te perseguirá. Tú, adelante y sin esperar.', par: { voces: [{ n: `${FRAY} | ${CALLA}`, nom: 'Tú' }, { n: `${CALLA} | ${FRAY}`, nom: '2' }], mia: 0, compas: [4, 4] }, otras: 0.6, pulso: 104 },
    { que: 'entona', t: 'Ahora la sigues', x: 'Cuenta dos compases y entra. No te pases a su línea.', par: { voces: [{ n: `${FRAY} | ${CALLA}`, nom: '1' }, { n: `${CALLA} | ${FRAY}`, nom: 'Tú' }], mia: 1, compas: [4, 4] }, otras: 0.6, pulso: 104 },
  ] },
  { id: 'escribeabajo', b: 'solo', n: 'Escribir la voz de abajo', d: 'Dictado a dos voces', pasos: [
    { que: 'oido', tipo: 'abajo', n: 5 },
    { que: 'cuenta', t: 'Dos voces, y escribes la tuya', x: 'La soprano ya está escrita. Escucha la de abajo: ¿se acerca, se aleja o va a la par? Son frases de Bach.', par: coral('391', 0, [0, 1]), son: 'fig', pulso: 72 },
    { que: 'dicta', banco: [1, 2], voces: [0, 1], vale: VALE.limpia, n: 2, pulso: 69 },
    { que: 'dicta', banco: 3, voces: [0, 1], vale: VALE.limpia, n: 1, pulso: 66 },
  ] },
  { id: 'vista1', b: 'solo', n: 'A primera vista (1)', d: 'Frases que no has oído nunca', pasos: [
    { que: 'cuenta', t: 'Las reglas del juego', x: 'Mira la frase medio minuto. Pide la nota, canta y no te pares aunque falles: lo importante es seguir y llegar al final. Cada vez saldrá una distinta.', html: '<svg viewBox="0 0 64 40" width="150" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 20s9-12 26-12 26 12 26 12-9 12-26 12S6 20 6 20z"/><circle cx="32" cy="20" r="6.5"/><circle cx="32" cy="20" r="2" fill="currentColor"/></svg>' },
    { que: 'entona', banco: 3, vale: VALE.limpia, n: 3, pulso: 60 },
    { que: 'entona', banco: 4, n: 2, pulso: 58 },
  ] },
  { id: 'vista2', b: 'solo', n: 'A primera vista (2)', d: 'Con signos sueltos y en menor', pasos: [
    { que: 'tabla', t: 'El mapa, otra vez', x: 'Antes de cada una, las cinco miradas.', tabla: MAPA },
    { que: 'entona', banco: 5, n: 2, pulso: 58 },
    { que: 'entona', banco: 6, n: 2, pulso: 56 },
    { que: 'para', banco: [5, 6], voces: [0, 1, 2, 3], n: 2, pulso: 69 },
  ] },
  { id: 'vista3', b: 'solo', n: 'A primera vista (3)', d: 'Lo más difícil, con todo el coro', pasos: [
    { que: 'entona', t: 'Sin luces', x: 'Esta vez no se ilumina por dónde vas: lleva tú la cuenta.', banco: 6, n: 2, ciegas: true, pulso: 56 },
    { que: 'entona', banco: 7, n: 2, pulso: 52 },
    { que: 'entona', t: 'Con las otras tres voces', x: 'Como en un ensayo.', banco: [4, 5], voces: [0, 1, 2, 3], otras: 0.55, n: 2, ciegas: true, pulso: 58 },
  ] },
  { id: 'coral', b: 'solo', n: 'Un coral entero', d: 'De la partitura en blanco a tu voz', obra: 'wachet', pasos: [
    { que: 'tabla', t: 'Cómo estudiar una obra', x: 'Este orden sirve para cualquiera, también para las del coro. Por frases, y sin pasar a la siguiente hasta que salga la primera.', tabla: PLAN },
    { que: 'elige', p: 'El mapa: tres bemoles en la clave. ¿En qué tono está?', par: coral('140.7'), ops: ['Si♭ mayor', 'Mi♭ mayor', 'La♭ mayor'], ok: 1, bien: 'El penúltimo bemol es mi♭. Es «Wachet auf», de la Cantata 140 de Bach.' },
    { que: 'ritmo', p: 'El ritmo', fig: 'B4:e B4:e | B4:e B4:e B4:e B4:e B4 B4 | B4 B4 B4:h', pulso: 63 },
    { que: 'lee', n: 1, par: coral('140.7'), p: 'Las notas. ¿Cómo se llama la señalada?' },
    { que: 'entona', t: 'Con su música', x: 'Pide el acorde de mi♭ y tu nota, el sol: la tercera.', par: coral('140.7'), pulso: 60 },
    { que: 'entona', t: 'Con las demás', x: 'Lo mismo, dentro del coro. Al terminar se abre la obra entera, para seguir por ahí.', par: coral('140.7', 0, [0, 1, 2, 3]), otras: 0.55, pulso: 60 },
  ] },
];
