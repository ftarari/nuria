// Etapa 2: leer con soltura. Los pasos, en clase.js y pasos.js
import { coral, linea, teclas, C34 } from './comun.js';
import { VALE, todo } from './frases.js';

// Final de la Novena sinfonía de Beethoven, en do. Dominio público
const HIMNO = 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:q. D4:e D4:h', HIMNO2 = 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:q. C4:e C4:h';

export default [
  { id: 'puntillo', b: 'ritmo2', n: 'El puntillo', d: 'Un punto que alarga la nota', pasos: [
    { que: 'cuenta', t: 'El puntillo suma la mitad', x: 'Un punto a la derecha de la nota la alarga la mitad de lo que dura. La blanca vale dos pulsos; con puntillo, tres.', par: linea('G4:h. A4 | B4:h. A4 | G4:w'), son: 'fig', pulso: 80, golpe: 1 },
    { que: 'elige', p: '¿Cuántos pulsos dura esta nota?', fig: { notas: [{ p: 'A4', f: 'h.' }], ancho: 170 }, ops: ['2', '3', '4'], ok: 1, bien: 'Dos de la blanca y uno del puntillo: tres.' },
    { que: 'ritmo', fig: 'B4:h. B4 | B4 B4:h.', pulso: 76 },
    { que: 'cuenta', t: 'La negra con puntillo', x: 'Dura un pulso y medio. La corchea que viene detrás entra tarde, justo en la mitad del segundo pulso: «un-dos-y».', par: linea('G4:q. A4:e B4 A4 | G4:q. F4:e E4:h'), son: 'fig', pulso: 66, golpe: 1 },
    { que: 'ritmo', fig: 'B4:q. B4:e B4 B4 | B4:q. B4:e B4:h', pulso: 66 },
    { que: 'dictaritmo', fichas: ['q', 'h', 'e e', 'q. e'], n: 2, pulso: 72 },
    { que: 'canta', t: 'El Himno a la alegría', x: 'Fíjate en el último compás: ahí está la negra con puntillo. Es de Beethoven, y casi seguro que ya te la sabes.', par: linea(HIMNO, { nombres: true }), pulso: 84 },
  ] },
  { id: 'ligaduras', b: 'ritmo2', n: 'Dos arcos distintos', d: 'La ligadura que suma y la que une', pasos: [
    { que: 'cuenta', t: 'Entre dos notas iguales, suma', x: 'Un arco entre dos notas iguales las convierte en una sola. Se canta la primera y se aguanta lo que duren las dos, aunque haya una raya por medio.', par: linea('G4:h A4 B4~ | B4:h A4 G4 | G4:w'), son: 'fig', pulso: 80, golpe: 1 },
    { que: 'elige', p: '¿Cuánto hay que aguantar?', par: { n: 'A4:h~ A4', ancho: 200 }, ops: ['2 pulsos', '3 pulsos', '4 pulsos'], ok: 1, bien: 'Una blanca y una negra unidas: tres pulsos, sin volver a atacar.' },
    { que: 'ritmo', fig: 'B4:h B4 B4~ | B4 B4 B4:h', pulso: 72 },
    { que: 'cuenta', t: 'Entre notas distintas, une', x: 'Si el arco abraza notas distintas, pide cantarlas seguidas, sin cortar el sonido. Muchas veces van todas en la misma sílaba.', par: linea('(E4 F4 G4) E4 | (F4 E4 D4:h)'), son: 'fig', pulso: 72 },
    { que: 'elige', p: '¿Qué pide este arco?', par: { n: '(D4:h F4:h)', ancho: 200 }, ops: ['Cantar una sola nota larga', 'Cantar las dos sin cortar'], ok: 1, bien: 'Son dos notas distintas, un re y un fa: se cantan las dos, bien unidas.' },
    { que: 'elige', p: '¿Y este?', par: { n: 'F4:h~ F4:h', ancho: 200 }, ops: ['Cantar una sola nota larga', 'Cantar las dos sin cortar'], ok: 0, bien: 'Es la misma nota: una sola, de cuatro pulsos.' },
    { que: 'canta', t: 'Con los dos arcos', x: 'El primero une dos notas distintas. El segundo alarga el fa hasta el otro compás.', par: linea('(C4 E4) G4 F4~ | F4 E4 D4:h | (E4 D4) C4:h'), pulso: 72 },
  ] },
  { id: 'anacrusa', b: 'ritmo2', n: 'Empezar antes del uno', d: 'Las notas sueltas del principio', pasos: [
    { que: 'cuenta', t: 'La anacrusa', x: 'Muchas melodías no empiezan en el primer pulso, sino con una o dos notas antes. Ese compás incompleto se llama anacrusa. El primer golpe fuerte llega después de la raya.', par: { n: 'D4 | G4 G4 A4 | B4:h A4 | G4 F#4 E4 | D4:h', compas: C34, arm: 1 }, son: 'fig', pulso: 92, golpe: 1 },
    { que: 'elige', p: 'Se cuenta de cuatro en cuatro. ¿En qué pulso entras?', par: linea('G4 | C5 B4 A4 B4 | C5:h.'), ops: ['En el 1', 'En el 3', 'En el 4'], ok: 2, bien: 'Solo hay una negra antes de la raya: se cuenta «uno, dos, tres» y se entra en el cuatro.' },
    { que: 'elige', p: 'Y de tres en tres, ¿en cuál entras?', par: { n: 'G4:e A4:e | B4 B4 A4 | G4:h', compas: C34 }, ops: ['En el 1', 'En el 2', 'En el 3'], ok: 2, bien: 'Dos corcheas suman un pulso, el que falta: se entra en el tres.' },
    { que: 'ritmo', fig: 'B4 | B4 B4 B4:h | B4 B4 B4', pulso: 76 },
    { que: 'ritmo', fig: 'B4 | B4:h B4 | B4 B4 B4 | B4:h', compas: C34, pulso: 88 },
    { que: 'canta', t: 'Un principio de Bach', x: 'Los corales de Bach empiezan casi siempre así. Oirás la cuenta y entrarás antes del uno.', banco: 1, vale: VALE.entrada, pulso: 66 },
  ] },
  { id: 'corrido', b: 'leer2', n: 'Leer de corrido', d: 'Tres notas de referencia y sus vecinas', pasos: [
    { que: 'cuenta', t: 'Tres faros', x: 'Nadie cuenta las líneas una a una. Se aprenden unas pocas notas de un vistazo y las demás salen por vecindad: el do de la rayita, el sol de la segunda línea y el do del tercer hueco.', fig: { notas: [{ p: 'C4', f: 'h' }, { p: 'G4', f: 'h' }, { p: 'C5', f: 'h' }], nombres: true, ancho: 230 }, son: 'fig' },
    { que: 'nombre', de: ['C4', 'G4', 'C5', 'B3', 'D4', 'F4', 'A4', 'B4', 'D5'], n: 10 },
    { que: 'lee', n: 2, gen: { de: 'C4', a: 'A4', salto: 2 }, p: '¿Cómo se llama la señalada?' },
    { que: 'cuenta', t: 'Mira la siguiente', x: 'El truco de quien lee bien es ir con los ojos una nota por delante de la voz. No hace falta nombrarlas todas: basta con ver si la siguiente sube, baja y cuánto.', par: linea('C4 D4 E4 G4 | F4 E4 D4 B3 | C4:w', { nombres: true }), son: 'fig', pulso: 80 },
    { que: 'lee', n: 2, gen: { de: 'G3', a: 'G4', salto: 3 } },
    { que: 'lee', n: 2, gen: { de: 'D4', a: 'D5', salto: 4 } },
  ] },
  { id: 'tonos', b: 'leer2', n: 'Tonos y semitonos', d: 'No todos los pasos miden lo mismo', pasos: [
    { que: 'cuenta', t: 'El paso más pequeño', x: 'En un piano, de una tecla a la siguiente, sea blanca o negra, hay un semitono: el medio paso de los sostenidos y los bemoles. Dos semitonos hacen un tono.', html: teclas({ de: 'C4', a: 'G4', marca: ['C4', 'C#4', 'D4'], pasos: true }), son: [[['C4'], 0.8], [['C#4'], 0.8], [['D4'], 1.2]] },
    { que: 'cuenta', t: 'Dos parejas muy juntas', x: 'Entre mi y fa no hay tecla negra, y entre si y do, tampoco. Están a un semitono. Las demás vecinas están a un tono.', html: teclas({ marca: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], pasos: true }), son: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'].map((p) => [[p], 0.6]) },
    { que: 'elige', p: '¿Qué dos notas están a un semitono?', ops: ['re y mi', 'mi y fa', 'sol y la'], ok: 1, bien: 'Entre mi y fa no hay tecla negra.' },
    { que: 'elige', p: '¿Y de estas?', ops: ['fa y sol', 'la y si', 'si y do'], ok: 2, bien: 'Si y do son la otra pareja sin tecla negra en medio.' },
    { que: 'intervalos', oir: 1, cual: ['2m', '2M'], nom: { '2m': 'Semitono', '2M': 'Tono' }, juntas: false, n: 6, de: 'C4', a: 'B4' },
    { que: 'entona', t: 'Cántalos tú', x: 'Primero un semitono y después un tono. En el semitono la voz apenas se mueve.', par: linea('E4 F4 E4:h | C4 D4 C4:h'), pulso: 66 },
  ] },
  { id: 'escala', b: 'leer2', n: 'La escala y sus grados', d: 'La nota que hace de casa', pasos: [
    { que: 'cuenta', t: 'La escala mayor', x: 'De do a do, por pasos: tono, tono, semitono, tono, tono, tono y semitono. Ese orden es lo que la hace sonar a escala mayor, se empiece por la nota que se empiece.', par: linea('C4 D4 E4 F4 | G4 A4 B4 C5', { nombres: true }), son: 'fig', pulso: 92 },
    { que: 'cuenta', t: 'Cada nota lleva su número', x: 'Son los grados. El primero se llama tónica: ahí la música descansa. El quinto, la dominante, es su contrapeso. El séptimo, la sensible, tira hacia la tónica.', fig: { notas: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'].map((p, i) => ({ p, f: 'q', e: ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º', '7.º', '1.º'][i] })), ancho: 290 }, son: 'fig' },
    { que: 'oido', tipo: 'final', n: 5 },
    { que: 'oido', tipo: 'grado', n: 5 },
    { que: 'canta', t: 'La escala con la app', x: 'Sube y baja diciendo los nombres. Al llegar al si, nota cómo pide el do.', par: linea('C4 D4 E4 F4 | G4 A4 B4 C5 | B4 A4 G4 F4 | E4 D4 C4:h', { nombres: true }), pulso: 80 },
  ] },
  { id: 'intervalos', b: 'cantar2', n: 'Contar intervalos', d: 'Ponerle nombre a cada salto', pasos: [
    { que: 'cuenta', t: 'Se cuentan las dos puntas', x: 'De do a mi: do, re, mi. Son tres notas: una tercera. De do a sol, cinco: una quinta. La distancia entre dos notas se llama intervalo.', par: { n: 'C4:h E4:h | C4:h G4:h', nombres: true }, son: 'fig' },
    { que: 'intervalos', cual: [2, 3, 4, 5], n: 6, de: 'C4', a: 'C5' },
    { que: 'cuenta', t: 'De un vistazo', x: 'Si las dos notas están en línea, o las dos en hueco, el intervalo es impar: tercera, quinta o séptima. Si una está en línea y la otra en hueco, es par: segunda, cuarta, sexta u octava.', par: { n: 'E4:h G4:h | F4:h A4:h | E4:h A4:h' }, son: 'fig' },
    { que: 'intervalos', cual: [2, 3, 4, 5, 6, 8], n: 8, baja: true, de: 'A3', a: 'C5' },
  ] },
  { id: 'terceras', b: 'cantar2', n: 'Terceras', d: 'El salto que más se canta', pasos: [
    { que: 'cuenta', t: 'Saltarse una nota', x: 'Una tercera va de línea a línea o de hueco a hueco. Para afinarla, piensa la nota de en medio sin cantarla: do, (re), mi.', par: linea('C4 D4 E4:h | C4:h E4:h'), son: 'fig', pulso: 76 },
    { que: 'intervalos', oir: 1, cual: [2, 3], n: 6, de: 'C4', a: 'B4' },
    { que: 'canta', t: 'Una escalera de terceras', x: 'Sube de tercera en tercera y vuelve. Diciendo los nombres sale mejor.', par: linea('C4 E4 D4 F4 | E4 G4 F4:h | E4 C4 D4 B3 | C4:w', { nombres: true }), pulso: 76 },
    { que: 'entona', t: 'Ahora, sin que yo la cante', x: 'Pide la primera nota, piénsala bien y canta las dos. Después escúchala para comparar.', saltos: [3], de: 'C4', a: 'A4', n: 3 },
  ] },
  { id: 'diapason', b: 'cantar2', n: 'El la del diapasón', d: 'De dónde sale la primera nota', pasos: [
    { que: 'cuenta', t: 'Una nota para todos', x: 'El coro se afina con este la. El diapasón vibra 440 veces por segundo, y de esa nota saca cada voz la suya.', fig: { notas: [{ p: 'A4', f: 'w' }], ancho: 180, nombres: true }, son: 'fig' },
    { que: 'afina', t: 'Sostén el la', x: 'Escúchalo y mantenlo con «ah», sin prisa. Después vendrán un sol y un mi.', de: ['A4', 'G4', 'E4'], orden: 1, n: 3 },
    { que: 'cuenta', t: 'Del la a tu nota', x: 'Si tu voz empieza en mi, baja desde el la por la escala, por dentro y sin cantar: la, sol, fa, mi. La última es la tuya.', par: linea('A4 G4 F4 E4', { nombres: true }), son: 'fig', pulso: 66 },
    { que: 'entona', t: 'Pruébalo', x: 'La primera vez, por la escala. La segunda, directa del la al mi.', par: linea('A4 G4 F4 E4 | A4:h E4:h'), pulso: 66 },
    { que: 'elige', p: 'Te dan el la y tu primera nota es un do agudo. ¿Qué haces?', ops: ['Subir tres notas: la, si, do', 'Bajar hasta el do grave'], ok: 0, bien: 'El do agudo está justo encima: la, si, do. Una tercera.' },
  ] },
  { id: 'solapasos', b: 'cantar2', n: 'Cantar por pasos', d: 'La app calla y cantas tú', pasos: [
    { que: 'canta', t: 'Para calentar', x: 'El Himno a la alegría avanza todo él por pasos y notas repetidas. Cántalo con la app.', par: linea(`${HIMNO} | ${HIMNO2}`), pulso: 92 },
    { que: 'entona', t: 'Ahora cantas tú', x: 'Al pedir la nota oirás el acorde, para situarte, y luego la primera. Después, el compás de entrada. Mira siempre la nota que viene.', gen: { de: 'C4', a: 'G4', compases: 2, salto: 2, ritmo: 1 }, nombres: true, n: 2 },
    { que: 'entona', gen: { de: 'B3', a: 'A4', compases: 2, salto: 2, ritmo: 2 }, n: 2 },
  ] },
  { id: 'dictado1', b: 'cantar2', n: 'Escribir lo que se oye', d: 'Tu primer dictado', pasos: [
    { que: 'cuenta', t: 'Un dictado', x: 'Suena una melodía corta y hay que escribirla. El ritmo y la primera nota ya están puestos: tú llevas las demás a su altura. Se puede oír las veces que haga falta.', html: '<svg viewBox="0 0 64 40" width="150" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25v-5a13 13 0 0 1 26 0v5M10 24h4v9h-4zM32 24h4v9h-4z"/><path d="M46 30l9-17 4 2-9 17-5 3z"/></svg>' },
    { que: 'dicta', gen: { de: 'C4', a: 'G4', compases: 1, ritmo: 1, salto: 2 }, n: 2 },
    { que: 'dicta', gen: { de: 'C4', a: 'A4', compases: 2, ritmo: 1, salto: 2 }, n: 2 },
    { que: 'dictaritmo', fichas: ['q', 'h', 'e e', 'r:q'], n: 2, pulso: 76 },
  ] },
  { id: 'frase2', b: 'cantar2', n: 'Frase en tres por cuatro', d: 'Bach, de principio a fin', pasos: [
    { que: 'ritmo', p: 'Primero, solo el ritmo', fig: 'B4:h B4 | B4:h B4 | B4:h B4 | B4:h.', compas: C34, pulso: 84 },
    { que: 'canta', t: 'Con los nombres', x: 'Es la contralto de un coral de la Cantata 70. Dos fas llevan sostenido por la clave.', par: coral('70.7', 0, [1], { nombres: true }), pulso: 72 },
    { que: 'entona', t: 'Tú sola', x: 'La misma, sin nombres y sin ayuda.', par: coral('70.7'), pulso: 72 },
    { que: 'canta', t: 'Con la soprano encima', x: 'Arriba, la melodía. Tú quédate en tu pentagrama, el que lleva la C.', par: coral('70.7', 0, [0, 1]), pulso: 72 },
    { que: 'para', banco: 1, vale: todo(VALE.tres), n: 3, pulso: 84 },
  ] },
];
