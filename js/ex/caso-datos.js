// ¿Quién ha sido?: los sitios, los muebles, la gente y lo que ha pasado. Todo es inventado y nada hay que saberlo: solo ambienta.
// Los dibujos están en icons/caso.webp (muebles), icons/caso-caras.webp (gente) e icons/caso-suelos.webp, y los hace tools/caso.mjs con las piezas
// en tres dimensiones del pueblo. Cada mueble y cada suelo tiene su sitio en ellos por el orden en que está aquí: los nuevos, al final. Las caras se hacen todas
// de una vez: si cambia el elenco, hay que volver a hacer su lámina.

// Muebles: [f o m (fp y mp si van en plural), nombre, cómo se está encima]. Sin lo último, no se puede poner nadie en su casilla
export const MUEBLES = {
  silla: ['f', 'silla', 'sentad'], silla_v: ['f', 'silla', 'sentad'], sillon: ['m', 'sillón', 'sentad'], sofa: ['m', 'sofá', 'sentad'], banco: ['m', 'banco', 'sentad'], banco_i: ['m', 'banco', 'sentad'], banco_p: ['m', 'banco', 'sentad'], banco_a: ['m', 'banco de azulejos', 'sentad'],
  taburete: ['m', 'taburete', 'sentad'], butaca: ['f', 'butaca', 'sentad'], mecedora: ['f', 'mecedora', 'sentad'], cama: ['f', 'cama', 'echad'], camilla: ['f', 'camilla', 'echad'], hamaca: ['f', 'hamaca', 'echad'], banqueta: ['f', 'banqueta', 'sentad'], alfombra: ['f', 'alfombra', 'de pie'],
  mesa: ['f', 'mesa', 0], mesa_c: ['f', 'mesa camilla', 0], velador: ['m', 'velador', 0], escritorio: ['m', 'escritorio', 0], planta: ['f', 'planta', 0], palmera: ['f', 'palmera', 0], geranios: ['mp', 'geranios', 0], limonero: ['m', 'limonero', 0], estanteria: ['f', 'estantería', 0], armario: ['m', 'armario', 0],
  aparador: ['m', 'aparador', 0], baul: ['m', 'baúl', 0], tinaja: ['f', 'tinaja', 0], barril: ['m', 'barril', 0], fogon: ['m', 'fogón', 0], nevera: ['f', 'nevera', 0], chimenea: ['f', 'chimenea', 0], piano: ['m', 'piano', 0], piano_c: ['m', 'piano de cola', 0], reloj: ['m', 'reloj de pared', 0],
  lampara: ['f', 'lámpara', 0], espejo: ['m', 'espejo', 0], pozo: ['m', 'pozo', 0], fuente: ['f', 'fuente', 0], perro: ['m', 'perro', 0], gramofono: ['m', 'gramófono', 0], televisor: ['m', 'televisor', 0], coser: ['f', 'máquina de coser', 0], puesto: ['m', 'puesto de fruta', 0], flores: ['fp', 'flores', 0],
  mostrador: ['m', 'mostrador', 0], vitrina_d: ['f', 'vitrina de dulces', 0], saco: ['m', 'saco de harina', 0], horno: ['m', 'horno', 0], buzon: ['m', 'buzón', 0], altar: ['m', 'altar', 0], pila: ['f', 'pila de agua', 0], confesionario: ['m', 'confesionario', 0], velas: ['fp', 'velas', 0], columna: ['f', 'columna', 0],
  organo: ['m', 'órgano', 0], tunicas: ['fp', 'túnicas', 0], vitrina: ['f', 'vitrina', 0], candelabro: ['m', 'candelabro', 0], palio: ['m', 'paso de palio', 0], atril: ['m', 'atril', 0], taquillas: ['fp', 'taquillas', 0], copas: ['f', 'vitrina de copas', 0], futbolin: ['m', 'futbolín', 0], porteria: ['f', 'portería', 0],
  maniqui: ['m', 'maniquí', 0], tragaperras: ['f', 'máquina tragaperras', 0], cuadro: ['m', 'cuadro', 0], armadura: ['f', 'armadura', 0], escultura: ['f', 'escultura', 0], maqueta: ['f', 'maqueta', 0], caballete: ['m', 'caballete', 0], globo: ['m', 'globo terráqueo', 0], camara: ['f', 'cámara de cine', 0], foco: ['m', 'foco', 0],
  perchero: ['m', 'perchero de ropa', 0], tocador: ['m', 'tocador', 0], maletas: ['fp', 'maletas', 0], biombo: ['m', 'biombo', 0], escalera: ['f', 'escalera de mano', 0], billar: ['m', 'billar', 0], bombo: ['m', 'bombo', 0], contrabajo: ['m', 'contrabajo', 0], microfono: ['m', 'micrófono', 0], gramola: ['f', 'gramola', 0], tambor: ['m', 'tambor', 0],
  botellero: ['m', 'botellero', 0], costurero: ['m', 'costurero', 0], archivador: ['m', 'archivador', 0],
};
// Los que no se repiten en un mismo plano
export const UNICOS = new Set('perro pozo palio fuente altar horno chimenea buzon organo pila maqueta piano piano_c billar futbolin camara reloj televisor porteria puesto vitrina_d copas coser gramola tocador fogon nevera'.split(' '));
// Lo que ha desaparecido, o se ha roto: su dibujo va detrás de los muebles
export const OBJETOS = ['pestinos', 'gato', 'botijo', 'naranjas', 'guitarra', 'pan', 'torrijas', 'incensario', 'vela', 'estandarte', 'trompeta', 'tambor2', 'balon', 'trofeo', 'camiseta', 'mando', 'banderin', 'tarta', 'lienzo', 'retrato', 'jarron', 'frutero', 'paleta', 'claqueta', 'escribir', 'telefono', 'caja_fuerte', 'metronomo', 'violonchelo', 'partitura'];
export const SUELOS = ['madera', 'barro', 'damero', 'marmol', 'cesped', 'albero', 'empedrado', 'hidraulico', 'moqueta_r', 'moqueta_v', 'moqueta_a', 'espiga', 'losa', 'terrazo'];
// Quién es quién en cada temática: doce tipos de los de siempre, seis hombres y seis mujeres, inventados y cada uno con su inicial. Su cara va vestida de lo que
// es (tools/caso-caras.mjs), así que el papel va siempre con la misma persona. Uno puede ser también lo que ha pasado: entonces no está entre los sospechosos
export const ELENCO = {
  guadalcanal: [['Aurelio', 'el pastor'], ['Bernarda', 'la abuela'], ['Casimiro', 'el panadero'], ['Dionisio', 'el del molino'], ['Flora', 'la hortelana'], ['Inés', 'la cartera'], ['Jacinto', 'el barbero'], ['Leandro', 'el tabernero'], ['Macarena', 'la romera'], ['Ramiro', 'el romero'], ['Teresa', 'la maestra'], ['Violeta', 'la boticaria']],
  semanasanta: [['Adela', 'la camarera de la Virgen'], ['Bruno', 'el costalero'], ['Cayetano', 'el capataz'], ['Elisa', 'la bordadora'], ['Hilario', 'el hermano mayor'], ['Jimena', 'la florista'], ['Lidia', 'la monaguilla'], ['Nicolás', 'el nazareno'], ['Olivia', 'la corneta de la banda'], ['Soledad', 'la saetera'], ['Teodoro', 'el párroco'], ['Víctor', 'el armao']],
  betis: [['Berta', 'la guardameta'], ['Carlota', 'la del bombo'], ['Daniela', 'la médica del equipo'], ['Ernesto', 'el entrenador'], ['Gonzalo', 'el capitán'], ['Herminia', 'la presidenta de la peña'], ['Isidro', 'el socio más antiguo'], ['Marcial', 'el recogepelotas'], ['Óscar', 'el locutor de radio'], ['Simón', 'el forofo'], ['Úrsula', 'la árbitra'], ['Zaida', 'la delantera']],
  pintura: [['Anselmo', 'el pintor'], ['Brígida', 'la marquesa'], ['Cosme', 'el coleccionista'], ['Delia', 'la restauradora'], ['Eloy', 'el vigilante'], ['Fabián', 'el guía de época'], ['Greta', 'la crítica de arte'], ['Irene', 'la escultora'], ['Lisardo', 'el poeta'], ['Mencía', 'la menina'], ['Noelia', 'la modelo'], ['Raimundo', 'el marchante']],
  cine: [['Amanda', 'la diva'], ['Cleofé', 'la reina del Nilo'], ['Emilia', 'la aviadora'], ['Fausto', 'el director'], ['Jeremías', 'el vaquero'], ['Lorena', 'la bailarina'], ['Ofelia', 'la técnica de sonido'], ['Pánfilo', 'el cómico'], ['Rodrigo', 'el galán'], ['Tadeo', 'el detective'], ['Vladimiro', 'el vampiro'], ['Zoraida', 'la maquilladora']],
  musica: [['Azucena', 'la cantaora'], ['Brunilda', 'la valquiria'], ['Casilda', 'la chulapa'], ['Evaristo', 'el tenor'], ['Gerardo', 'el guitarrista'], ['Julieta', 'la pianista'], ['Máximo', 'el director de orquesta'], ['Narciso', 'el violinista'], ['Palmira', 'la soprano'], ['Rebeca', 'la contralto'], ['Serafín', 'el chulapo'], ['Tiburcio', 'el bufón']],
};
export const CARAS = Object.values(ELENCO).flat().map(([n]) => n); // el orden en que están en su lámina

// Un sitio: { tema, en: dónde pasa, zonas: [rótulo, artículo (o el nombre entero, si es más largo que el rótulo), suelo, muebles], casos }
// Un caso: { id, t: el título, de: lo que ha pasado, cosa: [dibujo o alguien del elenco, artículo, nombre, nombre corto], fin: cómo acaba ({q}: quién ha sido; {o}: o/a) }
export const SITIOS = [
  { tema: 'guadalcanal', en: 'En una casa del pueblo, una tarde de visitas', zonas: [
    ['Cocina', 'la', 'barro', 'fogon mesa silla nevera tinaja'], ['Salón', 'el', 'hidraulico', 'chimenea mecedora sillon mesa_c reloj'], ['Dormitorio', 'el', 'madera', 'cama armario lampara silla espejo'], ['Patio', 'el', 'empedrado', 'pozo geranios banco_a limonero planta'],
    ['Despensa', 'la', 'losa', 'tinaja barril saco estanteria taburete'], ['Zaguán', 'el', 'damero', 'baul banco planta espejo'], ['Costura', 'el cuarto de costura', 'espiga', 'coser silla armario costurero'], ['Corral', 'el', 'albero', 'perro barril limonero taburete saco']],
  casos: [
    { id: 'pestinos', t: '¿Quién se ha comido los pestiños?', de: 'Había una fuente de pestiños recién hechos y ya solo quedan las migas.', cosa: ['pestinos', 'los', 'pestiños'], fin: '{q} se ha comido los pestiños. Dice que solo iba a probar uno.' },
    { id: 'gato', t: '¿Quién ha despertado al gato?', de: 'El gato dormía la siesta tan a gusto y alguien lo ha despertado.', cosa: ['gato', 'el', 'gato'], fin: '{q} ha despertado al gato. Quería hacerle una foto.' },
    { id: 'botijo', t: '¿Quién ha roto el botijo?', de: 'El botijo del abuelo tiene el pitorro roto y nadie dice nada.', cosa: ['botijo', 'el', 'botijo'], fin: '{q} ha roto el botijo. Ha prometido traer otro de la feria.' }] },
  { tema: 'guadalcanal', en: 'En la plaza, un día de mercado', zonas: [
    ['Plaza', 'la', 'empedrado', 'fuente banco_p buzon perro planta'], ['Frutería', 'la', 'losa', 'puesto taburete saco mostrador'], ['Panadería', 'la', 'damero', 'horno mostrador saco silla'], ['Taberna', 'la', 'barro', 'barril velador taburete mostrador botellero'],
    ['Floristería', 'la', 'hidraulico', 'flores palmera geranios silla mostrador'], ['Confitería', 'la', 'marmol', 'vitrina_d velador silla mostrador'], ['Mercería', 'la', 'espiga', 'coser maniqui silla costurero estanteria'], ['Huerto', 'el', 'albero', 'limonero pozo banco_a tinaja']],
  casos: [
    { id: 'naranjas', t: '¿Quién ha volcado las naranjas?', de: 'Hay naranjas rodando por todas partes y la caja está vacía.', cosa: ['naranjas', 'la', 'caja de naranjas', 'naranjas'], fin: '{q} ha volcado las naranjas. Iba mirando el móvil.' },
    { id: 'guitarra', t: '¿Quién ha escondido la guitarra?', de: 'Esta noche hay cante y la guitarra no aparece.', cosa: ['guitarra', 'la', 'guitarra'], fin: '{q} ha escondido la guitarra. Quería una noche tranquila.' },
    { id: 'pan', t: '¿Quién se ha llevado el pan?', de: 'Estaba el pan recién sacado del horno y ha volado.', cosa: ['pan', 'la', 'cesta del pan', 'pan'], fin: '{q} se ha llevado el pan. Olía demasiado bien.' },
    { id: 'panadero', t: '¿Quién ha asustado al panadero?', de: 'El panadero ha salido corriendo, blanco como la harina, y jura que ha visto un fantasma.', cosa: ['Casimiro', 'el', 'panadero'], fin: '{q} ha asustado al panadero. Venía de tender una sábana.' }] },
  { tema: 'semanasanta', en: 'En la casa de hermandad', zonas: [
    ['Almacén', 'el', 'terrazo', 'tunicas maletas escalera taburete'], ['Secretaría', 'la', 'madera', 'escritorio silla archivador lampara'], ['Capilla', 'la', 'marmol', 'altar banco_i velas flores'], ['Cocina', 'la', 'barro', 'fogon mesa silla nevera'],
    ['Patio', 'el', 'empedrado', 'fuente banco_a geranios limonero'], ['Enseres', 'la sala de enseres', 'moqueta_r', 'vitrina candelabro palio sillon'], ['Costura', 'el taller de costura', 'espiga', 'coser maniqui silla costurero'], ['Entrada', 'la', 'damero', 'banco planta espejo columna']],
  casos: [
    { id: 'torrijas', t: '¿Quién se ha comido las torrijas?', de: 'Eran las torrijas para después del ensayo. Eran.', cosa: ['torrijas', 'las', 'torrijas'], fin: '{q} se ha comido las torrijas. Todavía tiene miel en los dedos.' },
    { id: 'incensario', t: '¿Quién ha cambiado de sitio el incensario?', de: 'El incensario no está donde siempre y mañana hace falta.', cosa: ['incensario', 'el', 'incensario'], fin: '{q} ha cambiado de sitio el incensario. Solo quería limpiarlo.' },
    { id: 'vela', t: '¿Quién ha dejado la vela encendida?', de: 'Todo el mundo iba a irse ya y queda una vela encendida.', cosa: ['vela', 'la', 'vela'], fin: '{q} ha dejado la vela encendida. Menos mal que alguien se ha dado cuenta.' },
    { id: 'hermanomayor', t: '¿Quién ha dejado encerrado al hermano mayor?', de: 'El hermano mayor fue a por unos papeles, alguien echó la llave y lleva un buen rato dando golpes en la puerta.', cosa: ['Hilario', 'el', 'hermano mayor', 'hno. mayor'], fin: '{q} ha dejado encerrado al hermano mayor. Fue sin querer y ya le ha invitado a un café.' }] },
  { tema: 'semanasanta', en: 'En la iglesia, la víspera de la salida', zonas: [
    ['Nave', 'la', 'marmol', 'banco_i columna palio velas'], ['Sacristía', 'la', 'madera', 'armario silla aparador espejo'], ['Capilla', 'la', 'damero', 'altar banco_i flores candelabro'], ['Coro', 'el', 'espiga', 'organo atril banqueta silla'],
    ['Baptisterio', 'el', 'hidraulico', 'pila columna banco velas'], ['Atrio', 'el', 'empedrado', 'limonero banco_a planta fuente'], ['Archivo', 'el', 'terrazo', 'estanteria escritorio silla archivador'], ['Torre', 'la', 'losa', 'escalera baul taburete']],
  casos: [
    { id: 'estandarte', t: '¿Quién se ha llevado el estandarte?', de: 'Falta una hora para la salida y el estandarte no está en su sitio.', cosa: ['estandarte', 'el', 'estandarte'], fin: '{q} se ha llevado el estandarte. Le estaba cosiendo un fleco.' },
    { id: 'trompeta', t: '¿Quién ha escondido la trompeta?', de: 'La banda está lista, pero falta una trompeta.', cosa: ['trompeta', 'la', 'trompeta'], fin: '{q} ha escondido la trompeta. No aguantaba un ensayo más.' },
    { id: 'tambor', t: '¿Quién ha tocado el tambor antes de tiempo?', de: 'En mitad del silencio ha sonado un redoble.', cosa: ['tambor2', 'el', 'tambor'], fin: '{q} ha tocado el tambor antes de tiempo. No se ha podido resistir.' }] },
  { tema: 'betis', en: 'En el estadio, antes del partido', zonas: [
    ['Césped', 'el', 'cesped', 'porteria banco_p microfono'], ['Vestuario', 'el', 'terrazo', 'taquillas banco espejo'], ['Enfermería', 'la', 'marmol', 'camilla armario silla lampara'], ['Despacho', 'el', 'madera', 'escritorio sillon archivador planta'],
    ['Cafetería', 'la', 'damero', 'mostrador taburete velador nevera'], ['Trofeos', 'la sala de trofeos', 'moqueta_v', 'copas sillon vitrina planta'], ['Prensa', 'la sala de prensa', 'moqueta_a', 'microfono silla_v televisor mesa'], ['Grada', 'la', 'losa', 'silla_v escalera']],
  casos: [
    { id: 'balon', t: '¿Quién ha escondido el balón?', de: 'Va a empezar el partido y no hay balón.', cosa: ['balon', 'el', 'balón'], fin: '{q} ha escondido el balón. Quería que se lo firmaran todos.' },
    { id: 'trofeo', t: '¿Quién ha cogido la copa?', de: 'En la vitrina hay un hueco: falta la copa más grande.', cosa: ['trofeo', 'la', 'copa'], fin: '{q} ha cogido la copa. Estaba ensayando cómo levantarla.' },
    { id: 'camiseta', t: '¿Quién ha manchado la camiseta?', de: 'La camiseta verdiblanca del capitán tiene una mancha de tomate.', cosa: ['camiseta', 'la', 'camiseta'], fin: '{q} ha manchado la camiseta. El bocadillo tenía mucho tomate.' },
    { id: 'capitan', t: '¿Quién le ha atado los cordones al capitán?', de: 'El capitán ha querido dar un paso y se ha ido al suelo: tiene una bota atada a la otra.', cosa: ['Gonzalo', 'el', 'capitán'], fin: '{q} le ha atado los cordones al capitán. Se la debía desde la última broma.' }] },
  { tema: 'betis', en: 'En la peña bética, el día que viene el equipo', zonas: [
    ['Bar', 'el', 'barro', 'mostrador taburete barril nevera'], ['Salón', 'el', 'moqueta_v', 'televisor sofa silla_v mesa'], ['Terraza', 'la', 'empedrado', 'velador silla_v palmera geranios'], ['Cocina', 'la', 'losa', 'fogon mesa saco taburete'],
    ['Juegos', 'la sala de juegos', 'espiga', 'futbolin tragaperras silla_v billar'], ['Trofeos', 'la sala de trofeos', 'madera', 'copas vitrina sillon'], ['Oficina', 'la', 'terrazo', 'escritorio silla_v archivador planta'], ['Entrada', 'la', 'damero', 'banco espejo planta buzon']],
  casos: [
    { id: 'mando', t: '¿Quién ha escondido el mando de la tele?', de: 'Van a poner los goles de la temporada y no aparece el mando.', cosa: ['mando', 'el', 'mando'], fin: '{q} ha escondido el mando de la tele. Echaban su serie a la misma hora.' },
    { id: 'banderin', t: '¿Quién se ha llevado el banderín?', de: 'El banderín firmado ya no cuelga de la pared.', cosa: ['banderin', 'el', 'banderín'], fin: '{q} se ha llevado el banderín. Lo quería enmarcar por sorpresa.' },
    { id: 'tarta', t: '¿Quién ha probado la tarta?', de: 'La tarta era para darle la bienvenida al equipo y ya le falta un trozo.', cosa: ['tarta', 'la', 'tarta'], fin: '{q} ha probado la tarta. Alguien tenía que comprobar que estaba buena.' }] },
  { tema: 'pintura', en: 'En el museo, el día de la inauguración', zonas: [
    ['Retratos', 'la sala de retratos', 'espiga', 'cuadro butaca columna'], ['Paisajes', 'la sala de paisajes', 'moqueta_v', 'cuadro banco planta'], ['Esculturas', 'la sala de esculturas', 'marmol', 'escultura columna banco armadura'], ['Taller', 'el', 'terrazo', 'caballete taburete mesa lampara'],
    ['Tienda', 'la', 'madera', 'mostrador estanteria globo silla'], ['Patio', 'el', 'empedrado', 'fuente banco_p limonero palmera'], ['Almacén', 'el', 'losa', 'cuadro escalera baul taburete'], ['Entrada', 'la', 'damero', 'maqueta sillon planta reloj']],
  casos: [
    { id: 'lienzo', t: '¿Quién se ha llevado el cuadro?', de: 'En la pared solo queda el clavo.', cosa: ['lienzo', 'el', 'cuadro robado', 'cuadro'], fin: '{q} se ha llevado el cuadro. Le venía muy bien para el recibidor.' },
    { id: 'retrato', t: '¿Quién le ha pintado un bigote al retrato?', de: 'El retrato más serio del museo ha amanecido con bigote.', cosa: ['retrato', 'el', 'retrato'], fin: '{q} le ha pintado un bigote al retrato. Sostiene que ahora está mejor.' },
    { id: 'jarron', t: '¿Quién ha roto el jarrón?', de: 'Se ha oído un golpe y el jarrón está en el suelo.', cosa: ['jarron', 'el', 'jarrón'], fin: '{q} ha roto el jarrón. Dio un paso atrás para ver mejor un cuadro.' }] },
  { tema: 'pintura', en: 'En la casa del pintor', zonas: [
    ['Estudio', 'el', 'madera', 'caballete taburete cuadro mesa lampara'], ['Jardín', 'el', 'cesped', 'fuente banco_p palmera flores'], ['Cocina', 'la', 'barro', 'fogon mesa silla tinaja'], ['Biblioteca', 'la', 'espiga', 'estanteria sillon globo escritorio'],
    ['Dormitorio', 'el', 'hidraulico', 'cama armario espejo silla'], ['Salón', 'el', 'moqueta_r', 'sofa piano chimenea alfombra'], ['Galería', 'la', 'marmol', 'escultura cuadro banco planta'], ['Trastero', 'el', 'losa', 'baul escalera biombo taburete']],
  casos: [
    { id: 'bodegon', t: '¿Quién se ha comido el bodegón?', de: 'El pintor iba por la mitad del cuadro y le faltan dos manzanas.', cosa: ['frutero', 'el', 'frutero'], fin: '{q} se ha comido el bodegón. Pensaba que era la merienda.' },
    { id: 'paleta', t: '¿Quién ha escondido la paleta?', de: 'Los colores estaban recién mezclados y la paleta no aparece.', cosa: ['paleta', 'la', 'paleta'], fin: '{q} ha escondido la paleta. Quería salir más favorecid{o} en el cuadro.' },
    { id: 'jarronflores', t: '¿Quién ha movido el jarrón?', de: 'El jarrón estaba en su sitio justo y alguien lo ha movido.', cosa: ['jarron', 'el', 'jarrón'], fin: '{q} ha movido el jarrón. Le tapaba la vista.' },
    { id: 'pintor', t: '¿Quién le ha pintado la nariz de azul al pintor?', de: 'El pintor se ha quedado dormido un momento y se ha despertado con la nariz azul.', cosa: ['Anselmo', 'el', 'pintor'], fin: '{q} le ha pintado la nariz al pintor. El azul era el único color que quedaba.' }] },
  { tema: 'cine', en: 'En los estudios de cine', zonas: [
    ['Plató', 'el', 'terrazo', 'camara foco silla microfono'], ['Decorado', 'el', 'damero', 'sofa lampara chimenea alfombra foco'], ['Camerino', 'el', 'moqueta_r', 'tocador butaca biombo espejo'], ['Vestuario', 'el', 'madera', 'perchero maniqui silla coser'],
    ['Atrezo', 'el almacén de atrezo', 'losa', 'armadura maletas baul globo taburete'], ['Montaje', 'la sala de montaje', 'moqueta_a', 'escritorio silla televisor estanteria'], ['Cafetería', 'la', 'barro', 'mostrador taburete velador gramola'], ['Jardín', 'el', 'cesped', 'fuente banco_p palmera camara']],
  casos: [
    { id: 'claqueta', t: '¿Quién ha escondido la claqueta?', de: 'Todo listo para rodar, pero nadie encuentra la claqueta.', cosa: ['claqueta', 'la', 'claqueta'], fin: '{q} ha escondido la claqueta. Aún no se sabía el papel.' },
    { id: 'escribir', t: '¿Quién ha cambiado el final del guion?', de: 'Alguien ha usado la máquina de escribir y ahora la película acaba en boda.', cosa: ['escribir', 'la', 'máquina de escribir', 'máquina'], fin: '{q} ha cambiado el final del guion. Le gustan los finales felices.' },
    { id: 'telefono', t: '¿Quién ha dejado el teléfono descolgado?', de: 'El productor lleva una hora llamando y siempre comunica.', cosa: ['telefono', 'el', 'teléfono'], fin: '{q} ha dejado el teléfono descolgado. No quería más llamadas del productor.' }] },
  { tema: 'cine', en: 'En el rodaje de una película de misterio', zonas: [
    ['Biblioteca', 'la', 'espiga', 'estanteria sillon globo foco'], ['Comedor', 'el', 'madera', 'mesa silla candelabro foco'], ['Salón', 'el', 'moqueta_r', 'chimenea sofa piano camara alfombra'], ['Dormitorio', 'el', 'moqueta_a', 'cama tocador foco lampara'],
    ['Invernadero', 'el', 'hidraulico', 'palmera planta banco_p fuente'], ['Bodega', 'la', 'losa', 'barril botellero taburete'], ['Vestíbulo', 'el', 'damero', 'armadura espejo silla camara'], ['Billar', 'la sala de billar', 'moqueta_v', 'billar butaca gramofono foco']],
  casos: [
    { id: 'galan', t: '¿Quién ha acabado con el galán?', de: 'Es la escena principal de la película: se apaga la luz, suena un grito y el galán cae al suelo.', cosa: ['Rodrigo', 'el', 'galán'], fin: 'En la película, fue {q}. Se oye «¡corten!» y el galán se levanta a merendar.' },
    { id: 'diva', t: '¿Quién ha envenenado a la diva?', de: 'En la película, la diva se toma el té y se desploma con mucho arte.', cosa: ['Amanda', 'la', 'diva'], fin: 'En la película, fue {q}. El té era manzanilla y la diva está perfectamente.' },
    { id: 'caja_fuerte', t: '¿Quién ha abierto la caja fuerte?', de: 'En la película, la caja fuerte aparece abierta y sin las joyas.', cosa: ['caja_fuerte', 'la', 'caja fuerte'], fin: 'En la película, fue {q}. Las joyas eran de cristal.' }] },
  { tema: 'musica', en: 'En el teatro, la noche del estreno', zonas: [
    ['Escenario', 'el', 'madera', 'piano_c banqueta biombo foco'], ['Foso', 'el', 'terrazo', 'contrabajo atril silla tambor'], ['Platea', 'la', 'moqueta_r', 'butaca columna alfombra'], ['Palco', 'el', 'moqueta_a', 'butaca lampara espejo'],
    ['Camerino', 'el', 'espiga', 'tocador sofa flores biombo'], ['Vestuario', 'el', 'damero', 'perchero maniqui silla coser'], ['Vestíbulo', 'el', 'marmol', 'columna sillon planta reloj'], ['Taller', 'el', 'losa', 'escalera baul taburete armadura']],
  casos: [
    { id: 'violonchelo', t: '¿Quién ha escondido el violonchelo?', de: 'La orquesta está afinando y falta el violonchelo, que no es pequeño.', cosa: ['violonchelo', 'el', 'violonchelo'], fin: '{q} ha escondido el violonchelo. Nadie sabe cómo.' },
    { id: 'tenor', t: '¿Quién ha matado al tenor?', de: 'Es el último acto de la ópera y el tenor muere cantando, como es natural.', cosa: ['Evaristo', 'el', 'tenor'], fin: 'En la ópera, fue {q}. El tenor saluda y recoge las flores.' },
    { id: 'metronomo', t: '¿Quién ha parado el metrónomo?', de: 'De repente nadie va a compás: alguien ha parado el metrónomo.', cosa: ['metronomo', 'el', 'metrónomo'], fin: '{q} ha parado el metrónomo. Decía que iba demasiado deprisa.' }] },
  { tema: 'musica', en: 'En la escuela de música, antes del concierto', zonas: [
    ['Ensayo', 'la sala de ensayo', 'madera', 'atril silla bombo tambor'], ['Aula', 'el', 'espiga', 'piano banqueta estanteria silla'], ['Biblioteca', 'la', 'moqueta_v', 'estanteria sillon escritorio lampara'], ['Patio', 'el', 'empedrado', 'fuente banco_a limonero geranios'],
    ['Cafetería', 'la', 'damero', 'mostrador taburete velador gramola'], ['Secretaría', 'la', 'terrazo', 'escritorio silla archivador planta'], ['Grabación', 'la sala de grabación', 'moqueta_a', 'microfono banqueta contrabajo gramofono'], ['Entrada', 'la', 'hidraulico', 'banco espejo planta reloj']],
  casos: [
    { id: 'partitura', t: '¿Quién se ha llevado la partitura?', de: 'El coro está colocado, pero en el atril no hay nada.', cosa: ['partitura', 'la', 'partitura'], fin: '{q} se ha llevado la partitura. Quería estudiarse su parte en casa.' },
    { id: 'guitarram', t: '¿Quién ha desafinado la guitarra?', de: 'La guitarra estaba perfecta y ahora suena a gato.', cosa: ['guitarra', 'la', 'guitarra'], fin: '{q} ha desafinado la guitarra. Solo giró una clavija para ver qué pasaba.' },
    { id: 'trompetam', t: '¿Quién ha metido un calcetín en la trompeta?', de: 'La trompeta suena rara, como si estuviera resfriada.', cosa: ['trompeta', 'la', 'trompeta'], fin: '{q} ha metido el calcetín en la trompeta. Los ensayos empiezan muy temprano.' },
    { id: 'soprano', t: '¿Quién ha dejado sin voz a la soprano?', de: 'La soprano se ha quedado afónica de tanto reírse y el concierto es esta noche.', cosa: ['Palmira', 'la', 'soprano'], fin: '{q} ha dejado sin voz a la soprano. Lleva toda la tarde contándole chistes.' }] },
];
