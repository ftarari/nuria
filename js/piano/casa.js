// La música de la casa: las doce piezas que el piano bar trae puestas. Los archivos (pianobar/*.mp3) los hace tools/make_pianobar.py y
// no van con la app: cada uno se descarga la primera vez que suena y se queda guardado (sw.js).
const raiz = new URL('../../', import.meta.url).href, IA = 'https://archive.org/details/', KM = [' CC BY 4.0', IA + 'KevinMacLeod_2019-04_Discography'];
// id, título, de quién es, segundos, quién la toca, licencia y página de la grabación original
export const CASA = [
  ['backbay', 'Backbay Lounge', 'Kevin MacLeod', 263, '', ...KM],
  ['dreamer', 'Dreamer', 'Kevin MacLeod', 203, '', ...KM],
  ['nocturno', 'Nocturno op. 9 n.º 2', 'Chopin', 269, 'Musopen', 'CC0', IA + 'musopen-chopin'],
  ['samba', 'Samba Isobel', 'Kevin MacLeod', 248, '', ...KM],
  ['figleaf', 'Fig Leaf Rag', 'Kevin MacLeod', 207, '', ...KM],
  ['atardecer', 'Pequeña improvisación de la tarde', 'Wolf D. Schreiber', 236, '', 'CC0', IA + 'KleineAbendimprovisationen2010'],
  ['crinoline', 'Crinoline Dreams', 'Kevin MacLeod', 245, '', ...KM],
  ['gnossienne', 'Gnossienne n.º 1', 'Satie', 265, 'Gregory Tait', 'CC BY 4.0', IA + 'satie-gnossienne-gymnopedie'],
  ['osanpo', 'Osanpo Rag', 'Yubatake', 197, '', 'CC BY 4.0', IA + 'osanpo-rag'],
  ['deuces', 'Deuces', 'Kevin MacLeod', 188, '', ...KM],
  ['vals', 'Vals op. 64 n.º 2', 'Chopin', 228, 'Musopen', 'CC0', IA + 'musopen-chopin'],
  ['noel', 'Nouvelle Noël', 'Kevin MacLeod', 187, '', ...KM],
].map(([id, titulo, autor, dur, toca, lic, web]) => ({ id: 'casa-' + id, titulo, autor, dur, toca, lic: lic.trim(), web, vol: 1, casa: true, url: `${raiz}pianobar/${id}.mp3` }));
const POR = new Map(CASA.map((p) => [p.id, p]));
export const deCasa = (id) => POR.get(id);
