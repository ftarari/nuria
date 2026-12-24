// Etapa 5: el modo menor y los ritmos difíciles. Los pasos, en clase.js y pasos.js
import { coral, linea, suelto, C34, C24, C68 } from './comun.js';
import { VALE } from './frases.js';

const NOCHE = { n: 'G4:e. A4:s G4:e E4:q. | G4:e. A4:s G4:e E4:q. | D5:q D5:e B4:q. | C5:q C5:e G4:q.', compas: C68 };
const SEMITONOS = [['Segunda menor', '1 semitono'], ['Segunda mayor', '2 semitonos'], ['Tercera menor', '3 semitonos'], ['Tercera mayor', '4 semitonos'], ['Cuarta justa', '5 semitonos'], ['Quinta justa', '7 semitonos'], ['Sexta menor', '8 semitonos'], ['Sexta mayor', '9 semitonos'], ['Séptima menor', '10 semitonos'], ['Séptima mayor', '11 semitonos'], ['Octava', '12 semitonos']];

export default [
  { id: 'lamenor', b: 'menor', n: 'El modo menor', d: 'Las mismas notas, con otra casa', pasos: [
    { que: 'cuenta', t: 'Empezar en la', x: 'Son las notas de do mayor, pero descansando en el la. Los semitonos caen en otro sitio, y todo suena más oscuro. Es la escala de la menor.', par: linea('A3 B3 C4 D4 | E4 F4 G4 A4', { nombres: true }), son: 'fig', pulso: 88 },
    { que: 'cuenta', t: 'Lo que cambia es la tercera', x: 'De la a do hay una tercera más pequeña que de do a mi. Ese semitono de menos es lo que distingue un acorde menor de uno mayor. Escucha: primero, menor; después, mayor.', par: { n: 'A3 C4 E4:h | C4 E4 G4:h', nombres: true }, son: [[['A3'], 0.5], [['C4'], 0.5], [['E4'], 0.5], [['A3', 'C4', 'E4'], 1.8], [['C4'], 0.5], [['E4'], 0.5], [['G4'], 0.5], [['C4', 'E4', 'G4'], 1.8]] },
    { que: 'oido', tipo: 'modo', n: 7 },
    { que: 'canta', t: 'Sube y baja en menor', x: 'La nota de reposo es la de abajo, el la.', par: linea('A3 B3 C4 D4 | E4 D4 C4 B3 | A3:w', { nombres: true }), pulso: 76 },
    { que: 'entona', gen: { modo: 'm', menor: 'natural', arm: [0, -1], de: 'A3', a: 'A4', compases: 2, salto: 3, ritmo: 1 }, n: 2 },
  ] },
  { id: 'sensible', b: 'menor', n: 'La sensible', d: 'El accidente que se repite en menor', pasos: [
    { que: 'cuenta', t: 'Una nota que tira', x: 'En mayor, el séptimo grado está a un semitono de la tónica y pide subir. En menor está a un tono y no tira, así que casi siempre se le añade un sostenido. En la menor es sol♯.', par: linea('C4 B3 A3 G#3 | A3:w', { nombres: true }), son: 'fig', pulso: 72 },
    { que: 'cuenta', t: 'No está en la clave', x: 'Se escribe cada vez, al lado de la nota. Si al subir se alza el séptimo grado, a menudo se alza también el sexto; al bajar, los dos vuelven a su sitio.', par: linea('E4 F#4 G#4 A4 | G4 F4 E4:h', { nombres: true }), son: 'fig', pulso: 76 },
    { que: 'elige', p: 'Re menor, con un bemol en la clave. ¿Cuál es su sensible?', ops: ['do♯', 'do', 'si♭'], ok: 0, bien: 'La nota que está un semitono por debajo del re: do♯.' },
    { que: 'elige', p: 'Y en mi menor, con un sostenido en la clave…', ops: ['fa♯', 're♯', 're'], ok: 1, bien: 'Un semitono por debajo del mi: re♯.' },
    { que: 'canta', t: 'Con la sensible', x: 'Los sostenidos sueltos empujan hacia arriba. Afínalos altos, cerca de la nota a la que van.', par: linea('A3 C4 B3 G#3 | A3 B3 C4 D4 | E4 D4 C4 B3 | A3 G#3 A3:h'), pulso: 72 },
    { que: 'entona', gen: { modo: 'm', arm: [0, -1, 1], de: 'A3', a: 'A4', compases: 2, salto: 3, ritmo: 2 }, n: 2 },
  ] },
  { id: 'relativos', b: 'menor', n: '¿Mayor o menor?', d: 'Dos tonos para cada armadura', pasos: [
    { que: 'cuenta', t: 'Tonos relativos', x: 'Cada armadura sirve para un tono mayor y para otro menor, que está una tercera más abajo. Con un sostenido: sol mayor o mi menor.', par: linea('G4 B4 A4 F#4 | G4:w || E4 G4 F#4 D#4 | E4:w', { arm: 1, nombres: true }), son: 'fig', pulso: 88 },
    { que: 'cuenta', t: 'Cómo saberlo', x: 'Hay dos pistas: la nota en la que termina, sobre todo la del bajo, y si aparece la sensible del menor. Aquí hay do♯ y acaba en re: con un bemol en la clave, es re menor.', par: linea('D4 F4 E4 C#4 | D4:w', { arm: -1, nombres: true }), son: 'fig', pulso: 80 },
    { que: 'tono', de: [0, 1, -1], modos: 'Mm', n: 5 },
    { que: 'tono', de: [0, 1, 2, 3, -1, -2, -3], modos: 'Mm', n: 6 },
  ] },
  { id: 'corpuntillo', b: 'ritmo5', n: 'Corchea con puntillo', d: 'Largo y corto, como en una marcha', pasos: [
    { que: 'cuenta', t: 'Tres partes y una', x: 'La corchea con puntillo ocupa tres cuartos del pulso; la semicorchea, el que falta. La corta cae pegada a la nota siguiente, como en las marchas.', par: linea('A4 A4:e. A4:s A4 A4', { sinclave: true }), son: 'fig', pulso: 66, golpe: 1 },
    { que: 'ritmo', fig: 'B4 B4:e. B4:s B4 B4', pulso: 63 },
    { que: 'ritmo', fig: 'B4:e. B4:s B4 B4:e. B4:s B4', pulso: 63 },
    { que: 'elige', p: '¿En qué se diferencian?', par: linea('A4:e A4:e A4 | A4:e. A4:s A4', { sinclave: true, compas: C24 }), son: 'fig', pulso: 60, ops: ['En el segundo compás, la corta llega más tarde', 'En el segundo compás, la corta llega antes', 'En nada'], ok: 0, bien: 'En el primero van iguales; en el segundo, la semicorchea espera hasta el último momento.' },
    { que: 'dictaritmo', fichas: ['q', 'e e', 'e. s', 's s s s'], compas: C24, compases: 2, n: 2, pulso: 60 },
  ] },
  { id: 'sincopa', b: 'ritmo5', n: 'La síncopa', d: 'Apoyarse donde no toca', pasos: [
    { que: 'cuenta', t: 'Entre dos golpes', x: 'La nota empieza en la parte débil y se alarga por encima de la fuerte. El golpe suena mientras tú ya estás dentro de la nota.', par: linea('A4:e A4:q A4:e A4 A4', { sinclave: true }), son: 'fig', pulso: 66, golpe: 1 },
    { que: 'ritmo', fig: 'B4:e B4:q B4:e B4 B4', pulso: 63 },
    { que: 'ritmo', fig: 'B4 B4:h B4 | B4:h B4:h', pulso: 80 },
    { que: 'cuenta', t: 'Por encima de la raya', x: 'Con una ligadura, la síncopa pasa de un compás a otro. En los corales, la contralto hace esto a menudo.', par: linea('G4 F4 E4 F4~ | F4 E4 D4:h'), son: 'fig', pulso: 72, golpe: 1 },
    { que: 'ritmo', fig: 'B4 B4 B4 B4~ | B4 B4 B4:h', pulso: 76 },
    { que: 'dictaritmo', fichas: ['q', 'e e', 'e q e', 'h'], n: 2, pulso: 69 },
  ] },
  { id: 'seisocho', b: 'ritmo5', n: 'Seis por ocho', d: 'Dos pulsos que se parten en tres', pasos: [
    { que: 'cuenta', t: 'Dos grupos de tres', x: 'Hay seis corcheas, pero no se cuentan seis golpes, sino dos. Cada pulso es una negra con puntillo y se divide en tres, con aire de nana o de barcarola.', par: linea('A4:e A4:e A4:e A4:e A4:e A4:e | A4:q. A4:q.', { sinclave: true, compas: C68 }), son: 'fig', pulso: 54, golpe: 1 },
    { que: 'ritmo', fig: 'B4:e B4:e B4:e B4:q.', compas: C68, pulso: 52 },
    { que: 'ritmo', fig: 'B4:q B4:e B4:q B4:e | B4:q. B4:q.', compas: C68, pulso: 52 },
    { que: 'elige', p: '¿Cuántos pulsos se marcan en cada compás de seis por ocho?', ops: ['Dos', 'Tres', 'Seis'], ok: 0, bien: 'Dos, cada uno de tres corcheas. Solo si va muy lento se marcan las seis.' },
    { que: 'dictaritmo', fichas: ['q.', 'e e e', 'q e'], compas: C68, compases: 2, n: 2, pulso: 52 },
    { que: 'canta', t: 'Noche de paz', x: 'La corchea con puntillo y la semicorchea, dentro del seis por ocho.', par: NOCHE, pulso: 42 },
  ] },
  { id: 'tresillo', b: 'ritmo5', n: 'El tresillo', d: 'Tres notas donde caben dos', pasos: [
    { que: 'cuenta', t: 'Un 3 encima', x: 'Tres corcheas que ocupan lo mismo que dos. Van iguales y algo más deprisa. El pulso no cambia: solo se parte en tres.', par: linea('A4 A4:e A4:e A4:e3 A4:e3 A4:e3 A4', { sinclave: true }), son: 'fig', pulso: 63, golpe: 1 },
    { que: 'ritmo', fig: 'B4 B4:e3 B4:e3 B4:e3 B4 B4', pulso: 60 },
    { que: 'ritmo', fig: 'B4:e B4:e B4:e3 B4:e3 B4:e3 B4:e B4:e B4', pulso: 58 },
    { que: 'dictaritmo', fichas: ['q', 'e e', 'e3 e3 e3', 'h'], n: 2, pulso: 63 },
    { que: 'canta', t: 'Cantando tresillos', x: 'Reparte bien las tres: la última no se acorta.', par: linea('G4 A4:e3 G4:e3 F4:e3 E4 D4 | E4:e3 F4:e3 G4:e3 A4 G4:h'), pulso: 60 },
  ] },
  { id: 'compases5', b: 'ritmo5', n: 'Otros compases', d: 'La C, la C partida, el tres por ocho y el cinco', pasos: [
    { que: 'cuenta', t: 'Una C en lugar de números', x: 'La C equivale a cuatro por cuatro. Si una raya la parte en dos, es dos por dos: las mismas notas, pero contando dos blancas en cada compás.', html: `<div class="sol-par">${suelto('c4')}${suelto('c2')}</div>` },
    { que: 'ritmo', p: 'Dos por dos: un golpe en cada blanca', fig: 'B4:h B4 B4 | B4:h B4:h', compas: [2, 2], pulso: 60 },
    { que: 'cuenta', t: 'Tres por ocho', x: 'Tres corcheas en cada compás. Casi siempre va ligero y se lleva a uno: un golpe por compás.', par: { n: 'G4:e A4:e B4:e | A4:q G4:e | F4:e G4:e A4:e | G4:q.', compas: [3, 8] }, son: 'fig', pulso: 56, golpe: 1 },
    { que: 'cuenta', t: 'Cinco por cuatro', x: 'Es un tres y un dos, o al revés. Aquí, tres y dos: el segundo apoyo cae en la cuarta negra.', par: { n: 'C4 D4 E4 G4 F4 | E4:h. D4:h | C4 D4 E4 D4 B3 | C4:h. C4:h', compas: [5, 4] }, son: 'fig', pulso: 104, golpe: 1 },
    { que: 'elige', p: 'En dos por dos, ¿cuánto dura una negra?', ops: ['Un pulso', 'Medio pulso', 'Dos pulsos'], ok: 1, bien: 'El pulso es la blanca, y la negra es su mitad.' },
    { que: 'elige', p: '¿Qué dice el número de abajo?', ops: ['Cuántos pulsos hay', 'Qué figura se cuenta', 'A qué velocidad va'], ok: 1, bien: 'El 2 es la blanca; el 4, la negra; el 8, la corchea. El de arriba dice cuántas caben.' },
  ] },
  { id: 'sextas', b: 'cantar5', n: 'Sextas, séptimas y octavas', d: 'Los saltos grandes', pasos: [
    { que: 'cuenta', t: 'La octava y la sexta', x: 'La octava es la misma nota más arriba: suena hueca, como una sola. La sexta es amplia y cálida.', par: { n: 'C4:h C5:h | C4:h A4:h', nombres: true }, son: 'fig', pulso: 76 },
    { que: 'intervalos', oir: 1, cual: ['5J', '6M', '8J'], nom: { '5J': 'Quinta', '6M': 'Sexta', '8J': 'Octava' }, n: 6, de: 'A3', a: 'C5' },
    { que: 'intervalos', cual: [5, 6, 7, 8], n: 7, baja: true, de: 'A3', a: 'D5' },
    { que: 'cuenta', t: 'Un truco para la séptima', x: 'Piensa la octava y quítale un paso. De re a do: imagina el re de arriba y baja al do.', par: { n: 'D4:h D5:h | D4:h C5:h', nombres: true }, son: 'fig', pulso: 72 },
    { que: 'entona', t: 'Saltos grandes, tú sola', x: 'No empujes: piensa la nota de llegada antes de moverte.', saltos: ['6M', '6m', '8J'], de: 'A3', a: 'C5', n: 4 },
  ] },
  { id: 'calidades', b: 'cantar5', n: 'Medir intervalos', d: 'Menores, mayores y justos', pasos: [
    { que: 'cuenta', t: 'Dos clases de terceras', x: 'De do a mi hay cuatro semitonos: tercera mayor. De re a fa, solo tres: tercera menor. En el papel parecen iguales; en la voz, no.', par: { n: 'C4:h E4:h | D4:h F4:h', nombres: true }, son: 'fig', pulso: 72 },
    { que: 'intervalos', cual: ['3m', '3M'], n: 6, de: 'C4', a: 'B4' },
    { que: 'intervalos', oir: 1, cual: ['3m', '3M'], n: 6 },
    { que: 'tabla', t: 'La medida de cada uno', x: 'Cuartas, quintas y octavas son justas; las demás, menores o mayores. No hace falta aprendérsela: está aquí para consultarla.', tabla: SEMITONOS },
    { que: 'intervalos', oir: 1, cual: ['2m', '2M', '3m', '3M'], n: 7 },
  ] },
  { id: 'dictado3', b: 'cantar5', n: 'Dictado en menor', d: 'Saltos, puntillos y síncopas', pasos: [
    { que: 'dicta', gen: { modo: 'm', menor: 'natural', arm: [0, -1], de: 'A3', a: 'A4', compases: 2, ritmo: 2, salto: 3 }, n: 2 },
    { que: 'dicta', gen: { modo: 'm', menor: 'natural', arm: [0, 1, -1], de: 'A3', a: 'C5', compases: 2, ritmo: 3, salto: 5 }, n: 2 },
    { que: 'dictaritmo', fichas: ['q', 'e e', 'e. s', 'e q e', 'q. e'], compases: 2, n: 2, pulso: 66 },
    { que: 'caza', banco: [3, 4], vale: VALE.limpia, n: 3, pulso: 69 },
  ] },
  { id: 'frase5', b: 'cantar5', n: 'Una frase en re menor', d: 'Bach, con sensible y ligaduras', pasos: [
    { que: 'elige', p: 'Un bemol en la clave, y un do♯ antes del final. ¿En qué tono está?', par: coral('295', 1), ops: ['Fa mayor', 'Re menor', 'La menor'], ok: 1, bien: 'Do♯ es la sensible de re: re menor.' },
    { que: 'ritmo', p: 'Su ritmo, con dos ligaduras', fig: 'B4 B4 B4 | B4:q. B4:e B4~ | B4:e B4:e B4 B4 | B4:h.', compas: C34, pulso: 66 },
    { que: 'canta', t: 'Con los nombres', x: 'El segundo salto es una cuarta, del la al re: la llamada.', par: coral('295', 1, [1], { nombres: true }), pulso: 63 },
    { que: 'entona', t: 'Tú sola', x: 'Pide el acorde menor. Empiezas en la tónica y acabas en la dominante, más abajo.', par: coral('295', 1), pulso: 63 },
    { que: 'canta', t: 'Con la soprano', x: 'La soprano sí termina en el re. Tú sostienes el la.', par: coral('295', 1, [0, 1]), pulso: 63 },
    { que: 'entona', banco: 5, n: 1, pulso: 60 },
  ] },
];
