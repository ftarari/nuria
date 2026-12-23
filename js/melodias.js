// Melodías de dominio público para los juegos de música.
// Formato: «NOTA:duración» con la duración en negras (1 = negra, 0.5 = corchea, 1.5 = negra con puntillo).
// «r:duración» es un silencio y «|» separa las frases. Las notas van en notación anglosajona (C4 = do central).
// Solo melodías tradicionales o de autores que murieron hace más de 80 años.
// d: dificultad orientativa (1 fácil, 2 media, 3 difícil) para tocarla con el teclado.
// from: obra a la que pertenece («Novena sinfonía»); op: ópera a la que pertenece («Carmen»).
//
// Las de ópera no están copiadas de memoria: salen de partituras libres, transportadas a un tono cómodo
// para el teclado y, si acaso, sin las notas de adorno más rápidas.
//  - Mutopia Project (CC0 o dominio público, salvo lo indicado): La traviata, La flauta mágica, «Notte e giorno»;
//    preludio y canción del torero de Carmen (CC BY-SA).
//  - PDMX, colección de partituras de dominio público (CC BY 4.0): Habanera, Casta diva, Una furtiva lagrima,
//    Barcarola, Va, pensiero, Coro de los gitanos, Marcha triunfal, Là ci darem, Voi che sapete, Non più andrai,
//    Che farò, Ombra mai fu, Lamento de Dido, Coro nupcial y el final de la canción del torero.
//  - Corpus de music21: La donna è mobile y Lascia ch’io pianga.
// Las de campanas: Westminster, de la partitura que da Wikipedia (Westminster Quarters); las campanillas de Papageno, el Largo
//  de Dvořák, La campanella y las campanas de Parsifal, de PDMX (las tres últimas cotejadas en varias transcripciones o repeticiones).
// eco: true = solo para «Eco de campanas» (no da para tocarla entera en el teclado).

export const MELODIAS = [
  {
    id: 'estrellita', t: 'Estrellita, ¿dónde estás?', a: 'Melodía popular francesa', y: 1761, d: 1, bpm: 108, inst: 'piano',
    info: 'Es la melodía francesa «Ah! vous dirai-je, maman», publicada en 1761. Mozart escribió doce variaciones sobre ella.',
    n: 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2 | G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 | G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 | C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 | F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2',
  },
  {
    id: 'martinillo', t: 'Martinillo', a: 'Canción popular francesa', y: null, d: 1, bpm: 112, inst: 'piano',
    info: 'Es la canción francesa «Frère Jacques», del siglo XVIII. Se canta en canon: cada voz entra un poco después que la anterior.',
    n: 'C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 | E4:1 F4:1 G4:2 E4:1 F4:1 G4:2 | G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:1 C4:1 | C4:1 G3:1 C4:2 C4:1 G3:1 C4:2',
  },
  {
    id: 'cumple', t: 'Cumpleaños feliz', a: 'Mildred J. Hill', y: 1893, d: 1, bpm: 100, inst: 'piano',
    info: 'La melodía la compuso la maestra estadounidense Mildred J. Hill para una canción infantil de buenos días, «Good Morning to All», publicada en 1893.',
    n: 'G4:0.75 G4:0.25 A4:1 G4:1 C5:1 B4:2 | G4:0.75 G4:0.25 A4:1 G4:1 D5:1 C5:2 | G4:0.75 G4:0.25 G5:1 E5:1 C5:1 B4:1 A4:2 | F5:0.75 F5:0.25 E5:1 C5:1 D5:1 C5:2',
  },
  {
    id: 'alegria', t: 'Himno de la alegría', a: 'Ludwig van Beethoven', y: 1824, d: 1, bpm: 104, inst: 'piano', from: 'Novena sinfonía',
    info: 'Es el último movimiento de la Novena sinfonía de Beethoven, que se estrenó en Viena en 1824. La letra es un poema de Friedrich Schiller.',
    n: 'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:0.5 D4:2 | E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2 | D4:1 D4:1 E4:1 C4:1 D4:1 E4:0.5 F4:0.5 E4:1 C4:1 | D4:1 E4:0.5 F4:0.5 E4:1 D4:1 C4:1 D4:1 G3:2 | E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 | C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:0.5 C4:2',
  },
  {
    id: 'nochepaz', t: 'Noche de paz', a: 'Franz Xaver Gruber', y: 1818, d: 2, bpm: 96, inst: 'piano',
    info: 'Se cantó por primera vez en la Nochebuena de 1818, en una iglesia de Oberndorf, cerca de Salzburgo. La letra es del sacerdote Joseph Mohr.',
    n: 'G4:1.5 A4:0.5 G4:1 E4:3 | G4:1.5 A4:0.5 G4:1 E4:3 | D5:2 D5:1 B4:3 | C5:2 C5:1 G4:3 | A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 | A4:2 A4:1 C5:1.5 B4:0.5 A4:1 G4:1.5 A4:0.5 G4:1 E4:3 | D5:2 D5:1 F5:1.5 D5:0.5 B4:1 C5:3 E5:3 | C5:1 G4:1 E4:1 G4:1.5 F4:0.5 D4:1 C4:3',
  },
  {
    id: 'cascabeles', t: 'Navidad, Navidad (Jingle Bells)', a: 'James Lord Pierpont', y: 1857, d: 1, bpm: 120, inst: 'piano',
    info: 'El estadounidense James Lord Pierpont la publicó en 1857 como una canción de paseos en trineo. En España se canta como «Navidad, Navidad, dulce Navidad».',
    n: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:0.5 E4:4 | F4:1 F4:1 F4:1.5 F4:0.5 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 | E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 | E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 | E4:1 G4:1 C4:1.5 D4:0.5 E4:4 | F4:1 F4:1 F4:1 F4:1 F4:1 E4:1 E4:1 E4:0.5 E4:0.5 | G4:1 G4:1 F4:1 D4:1 C4:4',
  },
  {
    id: 'elisa', t: 'Para Elisa', a: 'Ludwig van Beethoven', y: 1810, d: 2, bpm: 76, inst: 'piano',
    info: 'Beethoven la escribió hacia 1810, pero no se publicó hasta 1867, cuarenta años después de su muerte. Nadie sabe con certeza quién era Elisa.',
    n: 'E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25 A4:0.5 | r:0.25 C4:0.25 E4:0.25 A4:0.25 B4:0.5 r:0.25 E4:0.25 G#4:0.25 B4:0.25 C5:0.5 | r:0.25 E4:0.25 E5:0.25 D#5:0.25 E5:0.25 D#5:0.25 E5:0.25 B4:0.25 D5:0.25 C5:0.25 A4:0.5 | r:0.25 C4:0.25 E4:0.25 A4:0.25 B4:0.5 r:0.25 E4:0.25 C5:0.25 B4:0.25 A4:1',
  },
  {
    id: 'granvals', t: 'Gran vals', a: 'Francisco Tárrega', y: 1902, d: 2, bpm: 150, inst: 'guitarra',
    info: 'Francisco Tárrega, nacido en Villarreal en 1852, fue uno de los grandes guitarristas españoles. Un fragmento de su «Gran vals» se hizo famoso como melodía de los teléfonos Nokia.',
    n: 'E5:0.5 D5:0.5 F#4:1 G#4:1 | C#5:0.5 B4:0.5 D4:1 E4:1 | B4:0.5 A4:0.5 C#4:1 E4:1 A4:3',
  },
  {
    id: 'minueto', t: 'Minueto en sol', a: 'Christian Petzold', y: 1725, d: 2, bpm: 112, inst: 'piano',
    info: 'Durante mucho tiempo se creyó que era de Bach, porque aparece en el cuaderno de música que Bach preparó para su esposa, Anna Magdalena, en 1725. Hoy se atribuye al organista Christian Petzold.',
    n: 'D5:1 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:1 G4:1 G4:1 | E5:1 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5:1 G4:1 G4:1 | C5:1 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5 | F#4:1 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3 | D5:1 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5:1 G4:1 G4:1 | E5:1 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5:1 G4:1 G4:1 | C5:1 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4:1 C5:0.5 B4:0.5 A4:0.5 G4:0.5 | A4:1 B4:0.5 A4:0.5 G4:0.5 F#4:0.5 G4:3',
  },
  {
    id: 'turca', t: 'Marcha turca', a: 'Wolfgang Amadeus Mozart', y: 1783, d: 3, bpm: 104, inst: 'piano', from: 'Sonata para piano n.º 11',
    info: 'Es el último movimiento de una sonata para piano que Mozart compuso hacia 1783. Imita el sonido de las bandas militares otomanas, que entonces estaban de moda en Viena.',
    n: 'B4:0.25 A4:0.25 G#4:0.25 A4:0.25 C5:1 | D5:0.25 C5:0.25 B4:0.25 C5:0.25 E5:1 | F5:0.25 E5:0.25 D#5:0.25 E5:0.25 B5:0.25 A5:0.25 G#5:0.25 A5:0.25 B5:0.25 A5:0.25 G#5:0.25 A5:0.25 C6:1',
  },
  {
    id: 'serenata', t: 'Pequeña serenata nocturna', a: 'Wolfgang Amadeus Mozart', y: 1787, d: 2, bpm: 120, inst: 'violin',
    info: 'Mozart la terminó en Viena en agosto de 1787, mientras componía la ópera «Don Giovanni», la historia de don Juan.',
    n: 'G4:1 r:0.5 D4:0.5 G4:1 r:0.5 D4:0.5 | G4:0.5 D4:0.5 G4:0.5 B4:0.5 D5:1 r:1 | C5:1 r:0.5 A4:0.5 C5:1 r:0.5 A4:0.5 | C5:0.5 A4:0.5 F#4:0.5 A4:0.5 D4:1 r:1',
  },
  {
    id: 'quinta', t: 'Quinta sinfonía', a: 'Ludwig van Beethoven', y: 1808, d: 1, bpm: 108, inst: 'piano',
    info: 'Las cuatro notas del comienzo de la Quinta sinfonía son de las más conocidas de la música. Se estrenó en Viena en diciembre de 1808.',
    n: 'r:0.5 G4:0.5 G4:0.5 G4:0.5 Eb4:2 | r:0.5 F4:0.5 F4:0.5 F4:0.5 D4:2',
  },
  // ---------- Ópera ----------
  {
    id: 'habanera', t: 'Habanera', a: 'Georges Bizet', y: 1875, d: 3, bpm: 66, inst: 'violin', op: 'Carmen',
    info: 'Carmen la canta en una plaza de Sevilla, junto a la Fábrica de Tabacos. Bizet se inspiró en «El arreglito», una canción del español Sebastián Iradier.',
    n: 'D5:0.5 C#5:0.5 C5:0.3333 C5:0.3333 C5:0.3333 B4:0.5 Bb4:0.5 A4:0.5 | A4:0.25 A4:0.25 G#4:0.5 G4:0.5 F4:0.1667 G4:0.1667 F4:0.1667 E4:0.25 F4:0.25 G4:0.5 F4:0.5 E4:0.5 r:0.5 | D5:0.5 C#5:0.5 C5:0.3333 C5:0.3333 C5:0.3333 B4:0.5 Bb4:0.5 A4:0.5 | A4:0.25 A4:0.25 G4:0.5 F4:0.5 E4:0.1667 F4:0.1667 E4:0.1667 D4:0.25 E4:0.25 F4:0.5 E4:0.5 D4:0.75 | A4:0.25 D4:0.5 E4:0.5 F#4:0.75 A4:0.25 F#4:0.5 E4:0.5 D4:0.75 | E4:0.25 F#4:0.5 G4:0.5 A4:0.25 A4:0.25 A4:0.25 A4:0.25 B4:0.5 A4:0.5 G4:0.5 r:0.25 | B4:0.25 E4:0.5 F#4:0.5 G4:0.75 B4:0.25 G4:0.5 F#4:0.5 E4:0.75 | F#4:0.25 G4:0.5 A4:0.5 B4:0.25 B4:0.25 B4:0.25 B4:0.25 C#5:0.5 B4:0.5 A4:0.5',
  },
  {
    id: 'toreador', t: 'Canción del torero', a: 'Georges Bizet', y: 1875, d: 2, bpm: 104, inst: 'trompeta', op: 'Carmen',
    info: 'La canta el torero Escamillo cuando entra en la taberna de Lillas Pastia, en el segundo acto. Su estribillo ya se ha oído en el preludio.',
    n: 'G4:1 A4:0.75 G4:0.25 E4:1 E4:1 E4:0.75 D4:0.25 E4:0.75 F4:0.25 E4:1.5 r:0.5 | F4:1 D4:0.75 G4:0.25 E4:1.5 r:0.5 C4:1 A3:0.75 D4:0.25 G3:1.5 r:0.5 | D4:2 D4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 E4:0.5 F4:0.5 E4:1.5 r:0.5 | B3:1 E4:1 E4:1 D#4:0.75 F#4:0.25 B4:4.5 | A4:0.1667 B4:0.1667 A4:0.1667 G4:0.5 A4:0.5 D4:0.5 E4:0.5 F4:1.5 | E4:0.1667 F4:0.1667 E4:0.1667 C4:0.5 A4:0.5 G4:1.5 r:1 | C4:0.5 G3:0.5 F4:0.5 E4:1 D4:1 C4:2',
  },
  {
    id: 'preludiocarmen', t: 'Preludio', a: 'Georges Bizet', y: 1875, d: 2, bpm: 100, inst: 'piano', op: 'Carmen',
    info: 'Es lo primero que toca la orquesta. La misma música vuelve en el último acto, en Sevilla, cuando los toreros entran en la plaza.',
    n: 'C5:0.5 C5:0.25 C5:0.25 C5:0.25 G4:0.25 F4:0.25 G4:0.25 | C5:0.5 C5:0.25 C5:0.25 C5:0.25 D5:0.25 E5:0.25 D5:0.25 | C5:0.5 C5:0.25 C5:0.25 D5:0.25 C5:0.25 B4:0.25 C5:0.25 D5:2 | F5:0.5 F5:0.25 F5:0.25 F5:0.25 C5:0.25 Bb4:0.25 C5:0.25 | F5:0.5 F5:0.25 F5:0.25 F5:0.25 G5:0.25 A5:0.25 G5:0.25 | F5:0.5 F5:0.25 E5:0.25 D5:0.5 D5:0.25 C5:0.25 B4:2',
  },
  {
    id: 'donna', t: 'La donna è mobile', a: 'Giuseppe Verdi', y: 1851, d: 1, bpm: 72, inst: 'clarinete', op: 'Rigoletto',
    info: 'La canta el duque de Mantua en el tercer acto. Verdi la mantuvo en secreto hasta el estreno, en Venecia, y al día siguiente ya se cantaba por las calles.',
    n: 'E5:0.5 E5:0.5 E5:0.5 G5:0.375 F5:0.125 D5:1 | D5:0.5 D5:0.5 D5:0.5 F5:0.375 E5:0.125 C5:1 | E5:0.5 D5:0.5 C5:0.5 C5:0.375 B4:0.125 B4:1 | D5:0.5 C5:0.5 A4:0.5 A4:0.375 G4:0.125 G4:1 | E5:0.5 E5:0.5 E5:0.5 G5:0.375 F5:0.125 D5:1 | D5:0.5 D5:0.5 D5:0.5 F5:0.375 E5:0.125 C5:1 | E5:0.5 D5:0.5 C5:0.5 C5:0.375 B4:0.125 B4:1 | D5:0.5 C5:0.5 A4:0.5 A4:0.375 G4:0.125 G4:1 | D5:0.375 E5:0.125 D5:0.5 D5:0.5 G5:0.25 r:0.25 D5:1 | E5:0.375 F5:0.125 E5:0.5 E5:0.5 A5:0.25 r:0.25 E5:1 | G5:0.375 A5:0.125 G5:0.5 G5:0.5 A5:1 G5:0.5 | F5:0.1667 G5:0.1667 F5:0.1667 E5:0.25 r:0.25 D5:0.25 r:0.25 C5:1',
  },
  {
    id: 'libiamo', t: 'Libiamo (brindis)', a: 'Giuseppe Verdi', y: 1853, d: 2, bpm: 100, inst: 'violin', op: 'La traviata',
    info: 'Es el brindis del primer acto. Lo cantan Alfredo, Violeta y el coro en una fiesta en casa de Violeta.',
    n: 'G4:1 E5:2 G4:0.5 E5:0.5 E5:0.5 G4:0.5 E5:0.5 | E5:0.5 D#5:0.5 E5:0.5 G5:2 F5:0.5 E5:0.5 | D5:0.5 D5:0.25 C#5:0.25 D5:0.25 E5:0.25 | D5:0.5 D5:0.25 C#5:0.25 D5:0.25 E5:0.25 D5:1 C5:0.5 G4:0.5 r:0.5 | G4:0.5 E5:2 G4:0.5 E5:0.5 E5:0.5 G4:0.5 E5:0.5 | E5:0.5 D#5:0.5 E5:0.5 G5:2 F5:0.5 E5:0.5 | D5:0.5 D5:0.25 C#5:0.25 D5:0.25 E5:0.25 | D5:0.5 D5:0.25 C#5:0.25 D5:0.25 E5:0.25 C5:1',
  },
  {
    id: 'semprelibera', t: 'Sempre libera', a: 'Giuseppe Verdi', y: 1853, d: 2, bpm: 120, inst: 'flauta', op: 'La traviata',
    info: 'Violeta la canta al final del primer acto, cuando decide que quiere seguir siendo siempre libre.',
    n: 'E5:0.5 F5:0.5 A5:1 G5:0.5 F5:0.25 E5:0.25 D5:0.5 C5:0.5 | B4:1 A4:0.5 B4:1 A4:0.5 | A4:1 G4:0.5 B4:0.5 C5:0.5 D5:0.5 F5:1.5 E5:0.5 | E5:0.5 F5:0.5 A5:1 G5:0.5 F5:0.25 E5:0.25 D5:0.5 C5:0.5 | B4:1 A4:0.5 B4:1 A4:0.5 | A4:1 G4:0.5 F5:0.1667 G5:0.1667 F5:0.1667 E5:0.5 D5:0.5 C5:1',
  },
  {
    id: 'provenza', t: 'Di Provenza il mar, il suol', a: 'Giuseppe Verdi', y: 1853, d: 1, bpm: 66, inst: 'piano', op: 'La traviata',
    info: 'El padre de Alfredo le recuerda a su hijo el mar y la tierra de Provenza, para que vuelva a casa con la familia.',
    n: 'G4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:0.5 A4:0.5 A4:1 | A4:0.5 B4:0.5 B4:0.5 A4:0.5 A4:0.5 G4:0.5 G4:1 | E4:0.5 A4:0.5 A4:0.5 G4:0.5 G4:0.5 F4:0.5 F4:1 | D4:0.5 F4:0.5 F4:0.5 E5:0.5 E5:0.5 E5:0.5 C5:0.5 r:0.5 | G4:0.5 C5:0.5 C5:0.5 B4:0.5 B4:0.5 A4:0.5 A4:1 | A4:0.5 B4:0.5 B4:0.5 A4:0.5 A4:0.5 G4:0.5 G4:1 | E4:0.5 A4:0.5 A4:0.5 G4:0.5 G4:0.5 F4:0.5 F4:1 | D4:0.5 F4:0.5 F4:0.5 E5:0.5 E5:0.5 E5:0.5 C5:0.5',
  },
  {
    id: 'addio', t: 'Addio, del passato', a: 'Giuseppe Verdi', y: 1853, d: 3, bpm: 84, inst: 'clarinete', op: 'La traviata',
    info: 'Violeta la canta sola en su habitación, en el último acto, después de leer una carta. En ella se despide del pasado.',
    n: 'E4:0.5 C5:0.5 C5:1.5 A4:0.25 B4:0.25 C5:0.25 A4:0.25 | C5:0.5 C5:1.5 A4:0.25 B4:0.25 C5:0.25 A4:0.25 | B4:0.5 B4:1.5 G#4:0.25 A4:0.25 B4:0.25 G#4:0.25 A4:2 r:0.5 | E4:0.5 C5:0.5 C5:1.5 A4:0.25 B4:0.25 C5:0.25 A4:0.25 | C5:0.5 C5:1.5 A4:0.25 B4:0.25 C5:0.25 A4:0.25 | B4:0.5 B4:1.5 G#4:0.25 A4:0.25 B4:0.25 G#4:0.25 A4:2 | B4:0.5 C5:0.5 G5:1.5 A5:1 A5:0.5 | G5:1.5 F5:0.5 G5:0.5 A5:0.5 | G5:1.5 F5:0.5 G5:0.5 A5:0.5 G5:1.5 E5:0.5 r:0.5 | G4:0.5 G5:1.5 A5:1 A5:0.5 | G5:1.5 F5:0.5 G5:0.5 A5:0.5 | G5:1.5 F5:0.5 A5:0.5 G5:0.5 E5:0.5 E5:1.5 D5:1.5 C5:1.5',
  },
  {
    id: 'vapensiero', t: 'Va, pensiero', a: 'Giuseppe Verdi', y: 1842, d: 1, bpm: 60, inst: 'organo', op: 'Nabucco',
    info: 'Es el coro de los esclavos hebreos, que recuerdan su tierra. La ópera se estrenó en La Scala de Milán en 1842.',
    n: 'E5:0.75 D5:0.25 C5:1 G4:0.5 r:0.25 | G5:0.25 G5:1 E5:0.75 C5:0.25 C5:0.3333 B4:0.3333 D5:0.3333 F5:1 r:1 | G4:0.75 G4:0.25 G4:1 C5:0.75 E5:0.25 | E5:0.75 D5:0.25 E5:0.75 D5:0.25 C5:1 B4:1 r:1 | E5:0.75 D5:0.25 C5:1 G4:0.75 | G5:0.25 G5:1 E5:0.75 C5:0.25 C5:0.3333 B4:0.3333 D5:0.3333 F5:1 r:1 | G4:0.75 G4:0.25 G4:0.3333 C5:0.3333 E5:0.3333 G5:0.3333 F5:0.3333 D5:0.3333 C5:1 | B4:0.3333 E5:0.3333 D5:0.3333 C5:2',
  },
  {
    id: 'gitanos', t: 'Coro de los gitanos', a: 'Giuseppe Verdi', y: 1853, d: 1, bpm: 126, inst: 'trompeta', op: 'Il trovatore',
    info: 'También se llama «Coro de los yunques», porque los gitanos golpean el hierro mientras cantan. La ópera se basa en «El trovador», del español Antonio García Gutiérrez.',
    n: 'E5:2 E5:1.5 E5:0.5 E5:1.5 D5:0.5 C5:1.5 A4:0.5 | G4:1.5 B4:0.5 D5:1.5 F5:0.5 E5:2 C5:1 r:1 | E5:2 E5:1.5 E5:0.5 E5:1.5 D5:0.5 C5:1.5 A4:0.5 | G4:1.5 B4:0.5 D5:1.5 F5:0.5 E5:1 C5:1 | E5:1 r:1 C5:1 r:1 D5:1 r:1 B4:0.5 r:0.5 C5:0.5 r:0.5 A4:0.5 r:0.5 B4:0.5 r:0.5 E4:1',
  },
  {
    id: 'marchaaida', t: 'Marcha triunfal', a: 'Giuseppe Verdi', y: 1871, d: 1, bpm: 100, inst: 'trompeta', op: 'Aida',
    info: 'Suena en el segundo acto, cuando las tropas vuelven victoriosas a Tebas. La ópera se estrenó en El Cairo en la Nochebuena de 1871.',
    n: 'G4:1 C5:3 D5:0.3333 G4:0.3333 D5:0.3333 E5:1 E5:1 E5:1 | E5:0.3333 F5:0.3333 C5:0.3333 E5:1.5 D5:0.5 C5:1 r:1 | D5:0.5 E5:0.5 E5:0.75 D5:0.25 C5:0.5 r:0.5 | D5:0.75 E5:0.25 E5:1 D5:0.75 E5:0.25 E5:1 C5:0.75 D5:0.25 D5:3 | G4:1 C5:3 D5:0.3333 G4:0.3333 D5:0.3333 E5:1 E5:1 E5:1 | E5:0.3333 F5:0.3333 C5:0.3333 E5:1.5 D5:0.5 C5:1 r:1 | D5:0.5 E5:0.5 E5:0.75 D5:0.25 C5:0.5 r:0.5 | D5:0.75 E5:0.25 E5:1 D5:0.75 E5:0.25 E5:1 D5:0.3333 E5:0.3333 D5:0.3333 C5:1',
  },
  {
    id: 'castadiva', t: 'Casta diva', a: 'Vincenzo Bellini', y: 1831, d: 3, bpm: 63, inst: 'flauta', op: 'Norma',
    info: 'Es una oración a la luna que canta la sacerdotisa Norma. A Giuditta Pasta, que la estrenó, al principio le parecía que no iba bien para su voz.',
    n: 'E5:3.75 F5:0.125 E5:0.125 D5:0.25 E5:0.25 G5:0.75 F5:0.25 E5:0.25 D5:0.25 | D5:2.25 C5:0.25 E5:0.25 D5:0.25 C5:0.5 r:1 | C5:1.25 D5:0.25 E5:1 r:0.5 C5:1.25 D5:0.25 F5:0.125 E5:0.125 D5:0.125 E5:1.125 | A5:1 G5:0.5 A5:1.25 G5:0.25 G5:0.5 F5:0.5 E5:0.5 F5:1.5 r:1.5 | F5:3.75 G5:0.125 F5:0.125 E5:0.25 F5:0.25 A5:0.75 G5:0.25 F5:0.25 E5:0.25 | E5:2.25 G5:0.25 F5:0.25 C#5:0.25 D5:0.5 r:1 | D5:1.25 E5:0.25 F5:1 D5:0.5 A5:1 G5:0.5 A5:0.5 | G5:0.5 F5:0.5 F5:0.5 E5:0.5 D#5:0.5 D#5:1.5 E5:0.5',
  },
  {
    id: 'furtiva', t: 'Una furtiva lagrima', a: 'Gaetano Donizetti', y: 1832, d: 3, bpm: 66, inst: 'violin', op: 'El elixir de amor',
    info: 'Nemorino la canta cuando ve una lágrima en los ojos de Adina y cree que ella lo quiere. El elixir de amor que había comprado era solo vino de Burdeos.',
    n: 'E5:0.5 A4:0.5 A4:0.5 A4:1 A4:0.5 A4:0.375 G#4:0.125 B4:1.5 r:1 | F5:0.5 B4:0.5 B4:0.5 D5:0.5 C5:0.5 B4:0.5 A4:1 r:2 | E5:0.5 D#5:0.5 E5:0.5 G5:1 F5:0.5 D#5:0.875 E5:0.125 E5:0.5 r:0.5 | E5:1 D5:0.5 E5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 E4:1 r:2 | E5:0.5 B4:0.5 B4:0.5 C5:0.5 B4:0.5 A4:0.5 B4:1 r:2 | E5:0.5 F5:0.5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 E5:3 | E5:1.5 C5:0.5 r:0.5 E5:0.5 G5:0.5 F5:0.5 E5:0.5 D5:0.5 E5:0.5 F5:0.5 | C5:1 G4:0.375 G4:0.125 E5:1 D5:0.5 C5:1',
  },
  {
    id: 'barcarola', t: 'Barcarola', a: 'Jacques Offenbach', y: 1881, d: 1, bpm: 84, inst: 'flauta', op: 'Los cuentos de Hoffmann',
    info: 'Es un dúo que abre el acto de Venecia. Offenbach murió unos meses antes del estreno, así que no llegó a ver la ópera en escena.',
    n: 'E5:1 F5:0.5 F5:1 E5:0.5 E5:0.5 D5:0.5 F5:0.5 F5:1 E5:0.5 | E5:0.5 D5:0.5 F5:0.5 F5:1 E5:0.5 E5:1.5 E5:0.5 r:1 | E5:1 F5:0.5 F5:1 E5:0.5 E5:0.5 D5:0.5 F5:0.5 F5:1 E5:0.5 | E5:0.5 D5:0.5 F5:0.5 F5:1 E5:0.5 E5:3 | G5:1 A5:0.5 A5:1 B5:0.5 B5:1 C6:0.5 C6:1 B5:0.5 | B5:1 A5:0.5 A5:1 G5:0.5 G5:3 | G5:1 A5:0.5 A5:1 B5:0.5 B5:1 C6:0.5 C6:1 B5:0.5 | B5:1 A5:0.5 A5:1 G5:0.5 G5:1.5',
  },
  {
    id: 'nonpiu', t: 'Non più andrai', a: 'Wolfgang Amadeus Mozart', y: 1786, d: 1, bpm: 120, inst: 'trompeta', op: 'Las bodas de Fígaro',
    info: 'Fígaro se burla del joven Cherubino, que tiene que irse al ejército. Mozart volvió a usar esta melodía, en broma, en la cena de «Don Giovanni».',
    n: 'G4:0.75 G4:0.25 E4:1 G4:0.75 G4:0.25 E4:1 | G4:0.75 G4:0.25 G4:0.25 F4:0.25 E4:0.25 F4:0.25 D4:1 D4:1 | F4:0.75 F4:0.25 D4:1 F4:0.75 F4:0.25 D4:1 | F4:0.75 F4:0.25 F4:0.25 E4:0.25 D4:0.25 E4:0.25 C4:1 C4:1 | C4:0.75 E4:0.25 G4:1 E4:0.75 G4:0.25 C5:1 | G4:0.75 C5:0.25 E5:1 C5:0.75 C5:0.25 C5:1 | G4:0.75 C5:0.25 G4:1 E4:0.75 G4:0.25 F4:1 | D4:0.75 F4:0.25 E4:1 C4:0.75 C4:0.25 C4:1',
  },
  {
    id: 'voiche', t: 'Voi che sapete', a: 'Wolfgang Amadeus Mozart', y: 1786, d: 2, bpm: 69, inst: 'clarinete', op: 'Las bodas de Fígaro',
    info: 'El joven Cherubino le canta a la condesa una canción que ha escrito él mismo. El papel lo suele hacer una mujer vestida de muchacho.',
    n: 'C5:1 G4:0.5 G4:0.5 D5:1 G4:1 | E5:1 C5:0.375 D5:0.125 E5:0.375 F5:0.125 D5:1 r:1 | E5:1 F5:0.5 F#5:0.5 G5:0.75 E5:0.25 C5:0.5 r:0.5 | D5:1 D#5:0.5 E5:0.5 F5:1 r:1 | G5:0.5 E5:0.5 G5:0.5 E5:0.5 D5:0.5 F5:0.5 D5:0.5 F5:0.5 | C5:1 B4:0.375 C5:0.125 D5:0.375 E5:0.125 C5:1 r:1 | D5:1 D5:0.5 D5:0.5 E5:0.25 F#5:0.25 G5:0.25 E5:0.25 D5:1 | A4:0.75 B4:0.25 C5:0.5 D5:0.5 C5:0.5 B4:0.5',
  },
  {
    id: 'laci', t: 'Là ci darem la mano', a: 'Wolfgang Amadeus Mozart', y: 1787, d: 1, bpm: 60, inst: 'piano', op: 'Don Giovanni',
    info: 'Es el dúo en el que don Juan intenta conquistar a la campesina Zerlina. Beethoven y Chopin escribieron variaciones sobre esta melodía.',
    n: 'C5:0.5 C5:0.25 D5:0.25 E5:0.5 C5:0.5 A4:0.5 D5:1.5 | B4:0.5 B4:0.25 B4:0.25 C5:0.5 D5:0.5 G4:1 r:1 | C5:0.5 C5:0.25 D5:0.25 E5:0.5 C5:0.5 A4:0.5 D5:1 C5:0.5 | C5:0.25 B4:0.25 A4:0.25 G4:0.25 G4:0.5 A4:0.25 B4:0.25 C5:1 | G4:0.5 C5:0.75 D5:0.25 E5:0.5 C5:0.5 A4:0.5 D5:1 C5:0.5 | B4:0.75 B4:0.25 C5:0.5 D5:0.5 D5:0.5 G4:0.5 r:0.75 | G4:0.25 C5:0.75 D5:0.25 E5:0.5 C5:0.5 A4:0.5 D5:1 C5:0.5 | C5:0.25 B4:0.25 A4:0.25 G4:0.25 G4:0.5 A4:0.25 B4:0.25 C5:0.25 E5:0.25 G5:1 | D5:0.5 F5:0.25 E5:0.25 D5:0.25 C5:0.25 C5:0.5 E5:0.25 D5:0.25 C5:1',
  },
  {
    id: 'notte', t: 'Notte e giorno faticar', a: 'Wolfgang Amadeus Mozart', y: 1787, d: 1, bpm: 152, inst: 'clarinete', op: 'Don Giovanni',
    info: 'Suena en la primera escena. Leporello, el criado de don Juan, se queja de que trabaja noche y día.',
    n: 'C5:1 G4:1 C5:1 G4:1 C5:1 G4:1 C5:1 r:1 | D5:1 G4:1 D5:1 G4:1 D5:1 G4:1 D5:1 r:1 | E5:1 C5:1 E5:1 C5:1 E5:1 C5:1 E5:1 r:1 | F5:1 D5:1 F5:1 D5:1 F5:1 D5:1 F5:4 r:2 | E5:3 F5:1 G5:1 F5:1 E5:1 D5:1 C5:1 C5:1 r:2 | E5:3 F5:1 G5:1 F5:1 E5:1 D5:1 C5:1',
  },
  {
    id: 'pamina', t: 'Bei Männern, welche Liebe fühlen', a: 'Wolfgang Amadeus Mozart', y: 1791, d: 1, bpm: 63, inst: 'piano', op: 'La flauta mágica',
    info: 'Es un dúo sobre el amor que cantan la princesa Pamina y Papageno, el cazador de pájaros.',
    n: 'G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 | B3:0.5 D4:0.5 F4:0.5 F4:0.5 E4:0.5 | G4:0.5 G4:0.5 C5:0.5 B4:0.5 B4:0.5 A4:0.5 G4:0.5 | G4:0.5 F4:0.5 E4:0.5 D4:0.5 r:1 | G4:0.5 G4:0.5 E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 | B3:0.5 D4:0.5 F4:0.5 F4:0.5 E4:0.5 | G4:0.5 C5:0.5 r:0.5 B4:0.5 A4:0.75 B4:0.25 G4:0.5 G4:0.75 A4:0.25 F#4:0.5 G4:0.5',
  },
  {
    id: 'reinanoche', t: 'Aria de la Reina de la Noche', a: 'Wolfgang Amadeus Mozart', y: 1791, d: 3, bpm: 126, inst: 'flauta', op: 'La flauta mágica',
    info: 'Es famosa por sus notas agudísimas. La estrenó en Viena Josepha Hofer, que era cuñada de Mozart.',
    n: 'C5:0.25 B4:0.25 C5:0.25 D5:0.25 E5:0.5 E5:0.5 E5:0.5 E5:0.5 E5:0.5 E5:0.5 E5:0.5 E5:0.5 A4:2 r:1 | A4:0.25 G4:0.25 A4:0.25 B4:0.25 C5:0.5 C5:0.5 C5:0.5 G4:0.5 D5:0.5 D5:0.5 D5:0.5 G4:0.5 | E5:0.5 C5:0.5 E5:0.5 G5:0.5 C6:0.5 G5:0.5 A5:0.5 F5:0.5 | E5:0.5 C5:0.5 E5:0.5 G5:0.5 C6:0.5 G5:0.5 A5:0.5 F5:0.5 G5:1',
  },
  {
    id: 'orfeo', t: 'Che farò senza Euridice', a: 'Christoph Willibald Gluck', y: 1762, d: 1, bpm: 84, inst: 'violin', op: 'Orfeo y Eurídice',
    info: 'Orfeo la canta cuando pierde a Eurídice por segunda vez, porque se ha vuelto a mirarla. Se estrenó en Viena en 1762.',
    n: 'E4:0.5 F4:0.5 G4:1.5 G4:0.5 G4:1.5 C5:0.5 C5:0.5 B4:0.5 B4:2 | C5:0.5 G4:0.5 A4:1.5 A4:0.5 G4:1 F4:1 F4:1 E4:1 r:1 | G4:0.5 E5:0.5 E5:0.5 C#5:0.5 D5:0.5 F5:0.5 F5:0.5 A4:0.5 D5:0.5 C5:0.5 B4:3',
  },
  {
    id: 'lascia', t: 'Lascia ch’io pianga', a: 'Georg Friedrich Händel', y: 1711, d: 1, bpm: 66, inst: 'violin', op: 'Rinaldo',
    info: 'La canta Almirena en el segundo acto. Händel ya había usado esta melodía antes en otras dos obras suyas.',
    n: 'E4:1 E4:1 r:0.5 E4:0.5 F4:1 F4:1 r:1 | D4:1 G4:1.5 F4:0.5 F4:1 E4:1 r:1 | A4:1 A4:1 B4:0.3333 C5:0.3333 D5:0.3333 G4:1 G4:1 r:0.5 | C5:0.5 E4:0.75 D4:0.25 E4:1 D4:0.75 C4:0.25 C4:3 | E4:1 C5:1.5 A4:0.5 F#4:1 F#4:1 r:1 | A4:1 D5:1.5 B4:0.5 G4:0.5 F#4:0.5 G4:1 r:0.5 | C5:0.5 B4:0.75 A4:0.25 B4:1 A4:0.75 G4:0.25 G4:3',
  },
  {
    id: 'ombra', t: 'Ombra mai fu', a: 'Georg Friedrich Händel', y: 1738, d: 2, bpm: 76, inst: 'organo', op: 'Serse',
    info: 'El rey Jerjes la canta a la sombra de un árbol, un plátano. También se conoce como el «Largo» de Händel.',
    n: 'C5:2 C5:3 C5:1 A4:1 G4:0.75 F4:0.25 F4:3 | D4:1 E4:1 F4:0.25 G4:0.25 A4:0.5 G4:1.5 F4:0.5 G4:1 | D5:1 D5:1 E5:1 F5:1.5 C5:0.5 C5:1 r:0.5 | D5:0.5 Bb4:1.5 A4:0.5 A4:2 F4:1 F4:1 E4:1 D4:0.75 C4:0.25 C4:3',
  },
  {
    id: 'dido', t: 'Lamento de Dido', a: 'Henry Purcell', y: null, d: 2, bpm: 96, inst: 'violin', op: 'Dido y Eneas',
    info: 'Dido, reina de Cartago, la canta cuando Eneas la deja para irse a Italia. Purcell fue un compositor inglés del siglo XVII.',
    n: 'A4:2 B4:2 C5:2 C5:2 B4:2 C#5:2 | D5:1.5 C5:0.5 B4:1.5 A4:0.5 G#4:1.5 A4:0.5 G#4:4 | E5:1.5 F5:0.5 E5:1.5 D5:0.5 C5:3.5 B4:0.5 C5:4 | F5:2 F5:1 B4:1 B4:2 E5:2 E5:0.5 | A4:0.5 A4:1 B4:2 A4:1.5 G#4:0.5 B4:4',
  },
  {
    id: 'cornupcial', t: 'Coro nupcial', a: 'Richard Wagner', y: 1850, d: 1, bpm: 69, inst: 'organo', op: 'Lohengrin',
    info: 'Las mujeres del cortejo acompañan a Elsa a su habitación después de la boda. Hoy se toca en muchas bodas cuando entra la novia.',
    n: 'G4:1 C5:0.75 C5:0.25 C5:1.5 r:0.5 G4:1 D5:0.75 B4:0.25 C5:1.5 r:0.5 | G4:1 C5:0.75 F5:0.25 F5:1 E5:0.75 D5:0.25 C5:1 B4:0.75 C5:0.25 D5:1.5 r:0.5 | G4:1 C5:0.75 C5:0.25 C5:1.5 r:0.5 G4:1 D5:0.75 B4:0.25 C5:1.5 r:0.5 | G4:1 C5:0.75 E5:0.25 G5:1 E5:0.75 C5:0.25 A4:1 D5:0.75 E5:0.25 C5:1.5 r:0.5 | F5:1 E5:0.5 D5:0.5 A4:1 A4:1 B4:1 C5:0.75 D5:0.25 D5:1.5',
  },
  {
    id: 'westminster', t: 'Las campanas de Westminster', a: 'Melodía inglesa', y: 1793, d: 1, bpm: 92, inst: 'campanilla',
    info: 'Se escribió en 1793 para el reloj de la iglesia de la Universidad de Cambridge. En el siglo XIX la adoptó el reloj del Parlamento de Londres, el del Big Ben.',
    n: 'C4:1 E4:1 D4:1 G3:2 r:1 | C4:1 D4:1 E4:1 C4:2 r:1 | E4:1 C4:1 D4:1 G3:2 r:1 | G3:1 D4:1 E4:1 C4:2',
  },
  {
    id: 'largo', t: 'Largo', a: 'Antonín Dvořák', y: 1893, d: 1, bpm: 60, inst: 'clarinete', from: 'Sinfonía del Nuevo Mundo',
    info: 'Es el segundo movimiento de su Novena sinfonía, que se estrenó en Nueva York en 1893. La melodía la toca el corno inglés.',
    n: 'E4:0.75 G4:0.25 G4:1 E4:0.75 D4:0.25 C4:1 | D4:0.75 E4:0.25 G4:0.75 E4:0.25 D4:2 | E4:0.75 G4:0.25 G4:1 E4:0.75 D4:0.25 C4:1 | D4:0.5 E4:0.5 D4:0.75 C4:0.25 C4:2',
  },
  {
    id: 'klinget', t: 'Das klinget so herrlich', a: 'Wolfgang Amadeus Mozart', y: 1791, d: 1, bpm: 108, inst: 'campanilla', op: 'La flauta mágica',
    info: 'Papageno toca sus campanillas mágicas, y Monostatos y los esclavos que venían a prenderlo se marchan bailando.',
    n: 'G4:0.5 F4:0.5 E4:1 E4:1 r:1 E4:1 F4:1 F4:1 r:1 | F4:0.5 E4:0.5 D4:1 D4:1 r:1 D4:1 E4:2 r:1 | E4:0.5 F4:0.5 G4:2 G4:1 G4:1 A4:1.5 B4:0.5 C5:1 F4:1 | E4:2 D4:1 D4:1 C4:2',
  },
  {
    id: 'parsifal', t: 'Las campanas del Grial', a: 'Richard Wagner', y: 1882, d: 1, bpm: 72, inst: 'campana', op: 'Parsifal', eco: true,
    info: 'Con estas cuatro notas, muy graves, las campanas llaman a los caballeros a la ceremonia del Grial, en el primer acto y en el tercero.',
    n: 'C5:1 G4:1 A4:1 E4:1 | C5:1 G4:1 A4:1 E4:1 | C5:1 G4:1 A4:1 E4:2',
  },
  {
    id: 'campanella', t: 'La campanella', a: 'Niccolò Paganini', y: 1826, d: 3, bpm: 76, inst: 'campanilla', eco: true,
    info: 'Es el final de su segundo concierto para violín, en el que una campanilla responde a la melodía. Franz Liszt la convirtió en un estudio para piano.',
    n: 'E4:0.5 | E5:0.5 E5:0.5 D5:0.5 C5:0.5 C5:0.5 B4:0.5 A4:0.5 G#4:0.5 A4:0.5 B4:0.5 E4:1 | F4:0.5 E4:0.5 D4:0.5 C4:0.5 C4:0.5 B3:0.5 A3:0.5 G#3:0.5 A3:0.5 B3:0.5 E3:1',
  },
];

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midiOf(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error('Nota no válida: ' + name);
  return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
// Convierte el texto en notas: [{ m, d, t, ph }] (m = null para silencios; t = inicio en negras; ph = frase)
export function parse(mel) {
  const out = [];
  let t = 0, ph = 0;
  for (const tok of mel.n.trim().split(/\s+/)) {
    if (tok === '|') { ph++; continue; }
    const [p, ds] = tok.split(':');
    const d = ds ? +ds : 1;
    out.push({ m: p === 'r' ? null : midiOf(p), d, t, ph });
    t += d;
  }
  return out;
}
export const notesOnly = (arr) => arr.filter((x) => x.m != null);
export function phrases(mel) {
  const all = parse(mel), res = [];
  for (const n of all) (res[n.ph] ||= []).push(n);
  return res.filter(Boolean);
}
export function credit(mel) {
  const pop = /^(Melodía|Canción)/.test(mel.a);
  if (pop) return `«${mel.t}» (${mel.a.toLowerCase()}${mel.y ? `, ${mel.y}` : ''})`;
  if (mel.op) return `«${mel.t}», de la ópera «${mel.op}», de ${mel.a}` + (mel.y ? ` (${mel.y})` : '');
  return `«${mel.t}»` + (mel.from ? `, de la ${mel.from} de ${mel.a}` : `, de ${mel.a}`) + (mel.y ? ` (${mel.y})` : '');
}
