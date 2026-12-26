// Buscar a los vecinos y la misión de hoy del pueblo: dónde está cada uno, qué se cuenta de él antes de conocerlo y en qué orden llegan las
// tiendas y los servicios. Aquí solo hay textos y listas; las reglas están en mision.js y lo que se ve, en encargos-pantalla.js.
// No se importa nada: lo usan los datos del pueblo (pueblo-datos.js), que es de donde parten los demás.

// ---------------- Dónde está cada vecino ----------------
// En el mismo orden que VECINOS (js/encargos-datos.js). en: los edificios en los que se le puede encontrar; el primero es el suyo ·
// al: está al aire libre, al lado, y no hay que entrar · va: está ahí de visita, no detrás del mostrador · u: quién es, antes de saber cómo se llama · f: 1 si es ella ·
// pista: lo que se cuenta por ahí de él, antes de que su tienda exista · hola: lo que dice al encontrarlo
// Sitios sin interior: quien está ahí, está al lado, en la calle
export const SIN_PUERTA = ['bus', 'cineverano'];
export const SITIO = [
  { en: ['horno'], f: 1, u: 'Una panadera', pista: 'De madrugada huele a masa en una cocina, y ahí no cabe ni una barra más.', hola: '¡Pasa, pasa, que está recién hecho! Soy Carmen, y desde hoy este horno es también tu casa.' },
  { en: ['encina', 'dehesa', 'ovejas'], al: 1, u: 'Un pastor jubilado', pista: 'A la sombra de la encina hay un hombre que lleva media mañana mirando el pueblo.', hola: 'Buenas. Soy Paco. Cuarenta años con el ganado por estas veredas, y ahora lo que me gusta es ver cómo crece esto.' },
  { en: ['escuela', 'colegio'], f: 1, u: 'Una maestra', pista: 'Una mujer da clase debajo de un árbol. Cuando llueve, no hay clase.', hola: '¡Silencio, que ha venido la alcaldesa! Soy Lola. Lo de «silencio» no va por ti.' },
  { en: ['ferreteria'], va: 1, u: 'Un carpintero', pista: 'Alguien anda buscando un tornillo de una medida que no tiene nadie.', hola: 'Rafa. Carpintero. Vengo aquí por un tornillo y me paso la tarde.' },
  { en: ['restaurante'], f: 1, u: 'Una cocinera', pista: 'Dicen que hay una mujer que cocina para seis y siempre se le sientan quince.', hola: '¿Has comido? Da igual, siéntate. Soy Pepa, y de aquí no se va nadie con hambre.' },
  { en: ['quiosco'], al: 1, f: 1, u: 'Una niña', pista: 'Una niña está haciendo una encuesta puerta por puerta. La única pregunta es sobre helados.', hola: 'Hola, soy Lucía. ¿Tú eres la alcaldesa? ¿Y mandas mucho? ¿Y por qué?' },
  { en: ['casino'], va: 1, u: 'Un médico jubilado', pista: 'Hay una partida de dominó que ya no cabe en la cocina de nadie.', hola: 'Manuel, para servirte. Todos me llaman Don Manuel y a mi edad ya no los voy a corregir.' },
  { en: ['biblioteca'], f: 1, u: 'Una bibliotecaria', pista: 'En una casa del pueblo hay libros hasta debajo de la cama. Y no son todos de su dueña.', hola: 'Pasa, y no hace falta que hables tan bajo. Soy Julia. ¿Buscas algo o miras?' },
  { en: ['bar'], u: 'El dueño del bar', pista: 'Hay quien se sabe de memoria el café de cada uno, y todavía no tiene dónde ponerlo.', hola: '¡Alcaldesa! Antonio, encantado. Tu café, con leche y largo. ¿A que sí?' },
  { en: ['musica'], f: 1, u: 'Una cantante', pista: 'Los jueves, de un garaje sale una canción a cuatro voces.', hola: 'Llegas justo en un silencio, que es lo más difícil de afinar. Soy Rocío, la solista del coro.' },
  { en: ['futbol'], al: 1, u: 'Un niño', pista: 'Han aparecido cuatro cristales rotos, y en todos los casos había una pelota cerca.', hola: 'Yo no he sido. Ah, que no vienes por lo de los cristales. Soy Martín, portero y detective.' },
  { en: ['azulejos'], f: 1, u: 'Una pintora', pista: 'Una cena de esta semana sabía a esmalte. Alguien está cociendo azulejos en el horno de su casa.', hola: 'Cuidado, que ahí acabo de pintar. Soy Mercedes. Llevo un lápiz en la oreja y otro que ya no encuentro.' },
  { en: ['parque'], al: 1, u: 'Un jardinero', pista: 'Alguien riega por las noches los tiestos que no son suyos.', hola: 'Curro, albañil y jardinero. Lo que no arreglo con una paleta lo arreglo con una manguera.' },
  { en: ['merceria', 'ropa'], f: 1, u: 'Una costurera', pista: 'Una mujer lleva desde la primavera buscando un botón para su abrigo.', hola: 'Pasa, hija, que te vea. Soy Encarna. Ese bajo te lo cojo yo en un momento.' },
  { en: ['abastos', 'mercado'], u: 'Un hortelano', pista: 'Hay unos tomates estupendos dando vueltas en un carro, sin sitio donde venderse.', hola: 'José. Los tomates son míos y las lechugas también. Toca, toca, que no se rompen.' },
  { en: ['tienda', 'super'], u: 'Un tendero', pista: 'Para comprar un limón hay que salir del pueblo, y hay quien estaría encantado de venderlo.', hola: '¡Buenas! Matías. Si no lo tengo, lo pido, y si no llega, te lo invento.' },
  { en: ['farmacia'], f: 1, u: 'Una farmacéutica', pista: 'Alguien reparte tiritas por la calle, y todas las lleva en el mismo bolso.', hola: 'Soy Gloria, la farmacéutica. Vienes con buena cara, así que no te vendo nada.' },
  { en: ['pianobar'], u: 'Un pianista', pista: 'Hay noches en que se oye un piano, muy bajito, y nadie sabe de qué ventana sale.', hola: 'Siéntate donde quieras, que esta la toco para ti. Me llamo Valentín.' },
  { en: ['correos'], u: 'Un cartero', pista: 'Un hombre en bicicleta reparte cartas que ha recogido en el pueblo de al lado.', hola: 'Fermín, cartero. Hoy no hay nada para ti, pero vuelve mañana, que nunca se sabe.' },
  { en: ['churreria'], f: 1, u: 'Una churrera', pista: 'El domingo olió a churros en toda la calle, y nadie encontró dónde los hacían.', hola: '¡Que se enfrían! Soy Amparo. Coge uno, y otro para el camino.' },
  { en: ['confiteria'], f: 1, u: 'Una confitera', pista: 'En las fiestas siempre aparece una bandeja de dulces, y nadie dice quién la ha traído.', hola: 'Soy Nieves. Prueba este. Y este. Ahora dime cuál, y no vale decir los dos.' },
  { en: ['peluqueria'], f: 1, u: 'Una peluquera', pista: 'Media calle lleva el mismo peinado. Alguien está peinando en su cocina.', hola: '¡Siéntate, reina! Soy Paloma. No te voy a hacer nada. Bueno, las puntas.' },
  { en: ['iglesia', 'mudejar', 'gotica', 'barroca'], u: 'Un campanero', pista: 'Un hombre mira el reloj a las doce en punto y hace «tolón» con la boca.', hola: 'Eusebio, el campanero. Oigo regular, pero las horas las doy todas.' },
  { en: ['estanco'], f: 1, u: 'Una estanquera', pista: 'Hay postales escritas en varios cajones. Lo que no hay es quien venda sellos.', hola: 'Soy Consuelo. Aquí se vende poco y se habla mucho, así que ponte cómoda.' },
  { en: ['libreria'], u: 'Un librero', pista: 'Alguien deja libros en los bancos, con una nota que pone «léeme».', hola: 'Tomás, librero. No te recomiendo ninguno hasta que me digas qué te hizo reír la última vez.' },
  { en: ['salud'], f: 1, u: 'Una médica', pista: 'Una mujer con bata mira gargantas en el banco de la plaza.', hola: 'Soy Candela, la médica. Di «treinta y tres». Perfecto, ya puedes pasar.' },
  { en: ['cine', 'cineverano'], u: 'Un proyeccionista', pista: 'En una azotea, por la noche, alguien proyecta películas en una sábana.', hola: 'Shhh. No, si puedes hablar, todavía no ha empezado. Félix, el de la cabina.' },
  { en: ['teatro'], f: 1, u: 'Una actriz', pista: 'Una voz ensaya un papel muy triste en el lavadero, y las vecinas ya se lo saben.', hola: '¡Ah, la alcaldesa! ¿He entrado bien? Puedo repetirlo. Estrella, actriz, para lo que haga falta.' },
  { en: ['estacion', 'bus'], u: 'Un jefe de estación', pista: 'Un señor con gorra anuncia trenes que, de momento, no pasan.', hola: 'Gaspar, jefe de estación. El de las doce viene con retraso. Llevaba veinte años de retraso.' },
  { en: ['pena'], u: 'Un bético', pista: 'Cada domingo se oye un «¡gol!» en verde y blanco, y siempre desde una ventana distinta.', hola: '¡Alcaldesa! Damián, presidente, portero y camarero de la peña. ¡Manque pierda!' },
  { en: ['ayuntamiento'], u: 'Un secretario', pista: 'Alguien va por la calle con una carpeta, buscando a quien le firme.', hola: 'Benito, secretario del ayuntamiento. Tengo un papel que firmar. Bueno, cuarenta. Sin prisa.' },
  { en: ['museo'], f: 1, u: 'Una guía de museo', pista: 'Una joven explica en voz alta un cuadro. Lo raro es que delante no hay ningún cuadro.', hola: 'Bienvenida. Soy Marina, y te enseño el museo. Empezamos por el cuadro que más me gusta: todos.' },
  { en: ['cuartel'], f: 1, u: 'Una guardia civil', pista: 'Ha desaparecido una tarta de una ventana. Alguien tiene ya seis sospechosos, y ningún sitio donde hacerles preguntas.', hola: 'Buenas. Soy Elvira, la cabo. Aquí nunca pasa nada, y aun así no doy abasto.' },
];

// ---------------- En qué orden llegan ----------------
// Las tiendas y los servicios que se abren con la misión del pueblo, uno al día. Los que no están aquí (casas, calles,
// campo, jardines y lo pequeño: la fuente, los columpios…) siguen llegando como siempre, con los vecinos que tenga el pueblo.
// La primera semana, todos traen vecino y juego. Desde ahí se alternan con los que solo estrenan edificio, para que los vecinos duren unos dos meses.
// Una tienda que es la segunda de un vecino (ropa, mercado, super, bus…) va siempre detrás de la primera. Cada línea: una semana, un mes y el resto
export const ORDEN = [
  'horno', 'tienda', 'bar', 'escuela', 'pianobar', 'merceria', 'pena',
  'ropa', 'farmacia', 'iglesia', 'hermandad', 'confiteria', 'guaditoca', 'salud', 'cementerio', 'correos', 'ermita', 'biblioteca', 'deposito', 'abastos', 'convento', 'ferreteria', 'mercado', 'restaurante', 'hotel', 'musica', 'cuartel', 'ayuntamiento', 'caja', 'parque',
  'colegio', 'cine', 'cineverano', 'azulejos', 'residencia', 'peluqueria', 'noria', 'churreria', 'bomberos', 'casino', 'mudejar', 'futbol', 'super', 'quiosco', 'piscina', 'estacion', 'bus', 'estanco', 'gasolinera', 'libreria', 'gotica', 'teatro', 'barroca', 'museo', 'castillo',
];
const LIC = new Set(ORDEN);
export const conLicencia = (id) => LIC.has(id);
// De quién es cada edificio: el vecino que lo tiene como primero de los suyos, o -1
export const deQuien = (id) => SITIO.findIndex((s) => s.en[0] === id);

// Lo que se cuenta de los que no son de ningún vecino, antes de abrirlos
export const RUMOR = {
  guaditoca: 'A la romería se va andando y cantando, pero hay que tener adónde llegar. Falta una ermita en medio del campo.', ropa: 'En la última boda había tres vestidos iguales. Hace falta dónde elegir.',
  ermita: 'En los pueblos de alrededor hay una capilla pequeña y blanca. Aquí todavía no.', hotel: 'Los que vienen a comer preguntan dónde se puede dormir. Hoy han preguntado cuatro.', hermandad: 'Hay un paso guardado en una cochera, tapado con sábanas. Merece una casa.',
  residencia: 'Hay vecinos que ya no se apañan solos y no quieren irse lejos.', convento: 'Han escrito unas monjas. Preguntan si hay sitio para ellas, para su huerto y para su horno.', cineverano: 'Una pantalla, unas sillas y la noche. Falta muy poco para tener un cine de verano.',
  piscina: 'Los niños se bañan en un barreño y ya no caben.', bus: 'El autobús pasa de largo, porque no hay dónde parar.', mercado: 'Hay gente a la que le gusta tocar los tomates antes de comprarlos.', colegio: 'La escuela se ha quedado pequeña: hay dos niños por pupitre.',
  deposito: 'En las casas de arriba el agua sale a suspiros.', bomberos: 'Ayer se quemó una tortilla, y el susto llegó hasta la plaza.', cementerio: 'Para llevarles flores a los suyos, la gente tiene que irse muy lejos.', mudejar: 'Hay un maestro de obras que sabe hacer arcos de ladrillo como los de antes.',
  noria: 'Dicen que desde lo alto de una noria se vería hasta la última casa.', caja: 'Más de uno guarda los ahorros en una lata de galletas.', super: 'Hay quien hace la compra del mes de una vez, y no le cabe en la cesta.',
  gasolinera: 'Un coche se ha quedado sin gasolina a la entrada del pueblo. Es el tercero.', gotica: 'En la sierra hay una cantera de buena piedra. Daría para una iglesia de las antiguas.', barroca: 'Hay quien sueña con una cúpula de azulejos que se vea desde todas las calles.', castillo: 'En lo alto, dicen los más viejos, siempre hizo falta un castillo.',
};

// Cómo se llama cada uno en mitad de una frase
export const EL = {
  horno: 'el horno', tienda: 'el ultramarinos', bar: 'el bar', escuela: 'la escuela', pianobar: 'el piano bar', merceria: 'la mercería', pena: 'la peña bética', confiteria: 'la confitería', farmacia: 'la farmacia', iglesia: 'la iglesia',
  churreria: 'la churrería', correos: 'la oficina de correos', ferreteria: 'la ferretería', quiosco: 'el quiosco de helados', restaurante: 'el restaurante', biblioteca: 'la biblioteca', peluqueria: 'la peluquería', parque: 'el parque', musica: 'la casa de la música',
  abastos: 'la plaza de abastos', estanco: 'el estanco', cine: 'el cine', ayuntamiento: 'el ayuntamiento', azulejos: 'el taller de azulejos', libreria: 'la librería', casino: 'el casino', teatro: 'el teatro', salud: 'el centro de salud', museo: 'el museo',
  futbol: 'el campo de fútbol', estacion: 'la estación de tren', guaditoca: 'la ermita', ropa: 'la tienda de ropa', ermita: 'la capilla', hotel: 'el hotel', hermandad: 'la casa de hermandad', residencia: 'la residencia de mayores', convento: 'el convento',
  cineverano: 'el cine de verano', piscina: 'la piscina', bus: 'la parada de autobús', mercado: 'el mercado', colegio: 'el colegio', deposito: 'el depósito de agua', bomberos: 'el parque de bomberos', cementerio: 'el cementerio', mudejar: 'la iglesia mudéjar',
  noria: 'la noria', caja: 'la caja de ahorros', cuartel: 'el cuartel', super: 'el supermercado', gasolinera: 'la gasolinera', gotica: 'la iglesia de piedra', barroca: 'la iglesia barroca', castillo: 'el castillo',
  encina: 'la encina', dehesa: 'la dehesa', ovejas: 'el corral de ovejas',
};
