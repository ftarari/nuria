// Melodías de dominio público para los juegos de música.
// Formato: «NOTA:duración» con la duración en negras (1 = negra, 0.5 = corchea, 1.5 = negra con puntillo).
// «r:duración» es un silencio y «|» separa las frases. Las notas van en notación anglosajona (C4 = do central).
// Solo melodías tradicionales o de autores que murieron hace más de 80 años.
// d: dificultad orientativa (1 fácil, 2 media, 3 difícil) para tocarla con el teclado.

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
    info: 'Mozart la terminó en Viena en agosto de 1787, mientras componía la ópera «Don Giovanni», que transcurre en Sevilla.',
    n: 'G4:1 r:0.5 D4:0.5 G4:1 r:0.5 D4:0.5 | G4:0.5 D4:0.5 G4:0.5 B4:0.5 D5:1 r:1 | C5:1 r:0.5 A4:0.5 C5:1 r:0.5 A4:0.5 | C5:0.5 A4:0.5 F#4:0.5 A4:0.5 D4:1 r:1',
  },
  {
    id: 'quinta', t: 'Quinta sinfonía', a: 'Ludwig van Beethoven', y: 1808, d: 1, bpm: 108, inst: 'piano',
    info: 'Las cuatro notas del comienzo de la Quinta sinfonía son de las más conocidas de la música. Se estrenó en Viena en diciembre de 1808.',
    n: 'r:0.5 G4:0.5 G4:0.5 G4:0.5 Eb4:2 | r:0.5 F4:0.5 F4:0.5 F4:0.5 D4:2',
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
  return `«${mel.t}»` + (mel.from ? `, de la ${mel.from} de ${mel.a}` : `, de ${mel.a}`) + (mel.y ? ` (${mel.y})` : '');
}
