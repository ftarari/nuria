// Las piezas de la música de fondo. Lo escribe tools/musica/piezas.py: no se toca a mano.
export const TROZO = 12, MARGEN = 0.15; // segundos de cada trozo y de sobra a cada lado
// id (musica/<id>.bin), título, compositor, segundos, quién la toca, licencia y página de la grabación original
export const PIEZAS = [
  ['nocturno', 'Nocturno op. 9 n.º 2', 'Chopin', 273.32, 'Aya Higuchi / Musopen', 'CC0', 'https://archive.org/details/musopen-chopin'],
  ['adios', 'Vals del adiós', 'Chopin', 247.57, 'Musopen', 'CC0', 'https://archive.org/details/musopen-chopin'],
  ['vals70', 'Vals op. 70 n.º 2', 'Chopin', 185.06, 'Musopen', 'CC0', 'https://archive.org/details/musopen-chopin'],
  ['vals19', 'Vals en la menor', 'Chopin', 128.92, 'Aya Higuchi / Musopen', 'CC0', 'https://archive.org/details/musopen-chopin'],
  ['gimnopedia', 'Gimnopedia n.º 1', 'Satie', 239.41, 'Gregor Horvath', 'CC BY-SA 4.0', 'https://archive.org/details/satie_gymnopedieI_20251213'],
  ['aria', 'Aria de las Variaciones Goldberg', 'Bach', 168.75, 'Kimiko Ishizaka', 'CC0', 'https://archive.org/details/OpenGoldbergVariations'],
  ['andante', 'Andante de la Sonata D. 664', 'Schubert', 288.81, 'Paul Pitman / Musopen', 'dominio público', 'https://archive.org/details/MusopenCollectionAsFlac'],
  ['alondra', 'Adagio del Cuarteto «La alondra»', 'Haydn', 291.07, 'Musopen String Quartet / Musopen', 'dominio público', 'https://archive.org/details/MusopenCollectionAsFlac'],
  ['tema', 'Variaciones sobre un tema de Mozart', 'Sor', 276.44, 'Johannes Henkel', 'CC BY-SA 3.0', 'https://archive.org/details/FernandoSorVariationsOnAThemeByMozartOp.9'],
];
