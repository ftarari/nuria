// Datos y reglas del pueblo: catálogo, retícula, dificultad, monedas y paso de pueblos antiguos al formato nuevo.
// No dibuja nada (la pantalla está en pueblo.js y la vista 3D en pueblo3d.js).
import { get, set, del, enPruebas } from './store.js';
import { dayKey } from './util.js';
import { N, CELL, PS, NP, STEP, FLAT, terrain, footing, CUT, heightAt, parcelOf, parcelXY, square, landscape, roads, newSeed, readRel, writeRel, cellX, toCell, shape, frontier, linked, FIELDS, fieldOf } from './pueblo-terreno.js';
import { ERMITA, K_ERMITA, EW, ED, recinto, enErmita, susParcelas, cabeErmita, sitioErmita } from './pueblo-campo.js';

export { ERMITA, K_ERMITA, recinto, enErmita, sitioErmita };
export { N, CELL, PS, NP, STEP, cellX, toCell, parcelOf, parcelXY, terrain, shape, frontier, linked, FIELDS, fieldOf };
const N3 = 48, OFF = (N - N3) / 2; // hasta la v2.12 el terreno era un cuadrado de 48 × 48 casillas: ahora es el centro del mundo

// ---------------- Catálogo ----------------
// w × d: casillas que ocupa (mirando de frente) · cost: plata en dificultad Fácil · pop: vecinos que caben ·
// need: vecinos para desbloquear · crop: cosecha diaria · max: cuántos puede haber · free: no hace falta que dé a una calle ·
// campo: va fuera del terreno del pueblo (js/pueblo-campo.js) · nom: se le puede poner nombre, y ese es el ejemplo que se da
export const CATS = [
  { id: 'casas', name: 'Casas' },
  { id: 'calles', name: 'Calles' },
  { id: 'terreno', name: 'Terreno' },
  { id: 'servicios', name: 'Servicios' },
  { id: 'comercio', name: 'Tiendas y bares' },
  { id: 'ocio', name: 'Plazas y ocio' },
  { id: 'iglesias', name: 'Iglesias' },
  { id: 'campo', name: 'Campo' },
  { id: 'jardin', name: 'Jardines' },
];
export const BUILD = [
  { id: 'casita', cat: 'casas', name: 'Casa estrecha', w: 1, d: 2, cost: 60, pop: 2, need: 0, desc: 'Para rellenar huecos entre dos casas.' },
  { id: 'casa', cat: 'casas', name: 'Casa encalada', w: 2, d: 2, cost: 100, pop: 4, need: 0, desc: 'Paredes blancas, zócalo de color y tejas de barro.' },
  { id: 'casa2', cat: 'casas', name: 'Casa de dos plantas', w: 2, d: 2, cost: 180, pop: 6, need: 8, desc: 'Con balcón de forja y macetas en la fachada.' },
  { id: 'casona', cat: 'casas', name: 'Casa señorial', w: 2, d: 2, cost: 240, pop: 8, need: 16, desc: 'Portada de piedra, balcones y rejas.' },
  { id: 'hilera', cat: 'casas', name: 'Casas en hilera', w: 4, d: 2, cost: 320, pop: 12, need: 24, desc: 'Cuatro casas pegadas, cada una a su altura.' },
  { id: 'cortijo', cat: 'casas', name: 'Cortijo', w: 3, d: 3, cost: 360, pop: 6, need: 28, crop: 40, free: true, desc: 'Casa de campo con patio, pozo y torre palomar.' },
  { id: 'chalet', cat: 'casas', name: 'Casa con alberca', w: 3, d: 3, cost: 360, pop: 6, need: 40, desc: 'Con porche, jardín y una alberca para el verano.' },
  { id: 'patio', cat: 'casas', name: 'Casa de vecinos', w: 4, d: 4, cost: 680, pop: 22, need: 60, desc: 'Viviendas alrededor de un patio con pozo y macetas.' },
  { id: 'pisos', cat: 'casas', name: 'Bloque de pisos', w: 3, d: 3, cost: 720, pop: 28, need: 110, desc: 'Tres plantas con balcones y tiendas en los bajos.' },

  { id: 'camino', cat: 'calles', street: true, name: 'Camino de tierra', w: 1, d: 1, cost: 5, pop: 0, need: 0, desc: 'El más barato: 5 monedas por casilla.' },
  { id: 'calle', cat: 'calles', street: true, name: 'Calle empedrada', w: 1, d: 1, cost: 10, pop: 0, need: 0, desc: '10 monedas por casilla. Las aceras se ponen solas.' },
  { id: 'paseo', cat: 'calles', street: true, name: 'Paseo enlosado', w: 1, d: 1, cost: 20, pop: 0, need: 12, desc: 'Losas claras, para las calles más bonitas.' },
  { id: 'carretera', cat: 'calles', street: true, name: 'Carretera', w: 1, d: 1, cost: 20, pop: 0, need: 24, desc: 'Asfaltada. Si es larga, circulan coches.' },

  { id: 'reciclaje', cat: 'servicios', name: 'Punto limpio', w: 1, d: 1, cost: 60, pop: 0, need: 20, free: true, desc: 'Contenedores para reciclar.' },
  { id: 'escuela', cat: 'servicios', name: 'Escuela', w: 3, d: 3, cost: 320, pop: 3, need: 28, desc: 'Con su reloj y su patio para el recreo.' },
  { id: 'farmacia', cat: 'servicios', name: 'Farmacia', w: 2, d: 2, cost: 440, pop: 0, need: 30, desc: 'Con su cruz verde en la esquina.' },
  { id: 'bus', cat: 'servicios', name: 'Parada de autobús', w: 2, d: 1, cost: 160, pop: 0, need: 36, desc: 'Marquesina con banco.' },
  { id: 'ayuntamiento', cat: 'servicios', name: 'Ayuntamiento', w: 3, d: 3, cost: 700, pop: 5, need: 40, max: 1, desc: 'Soportales, balcón y reloj en lo alto.' },
  { id: 'abastos', cat: 'servicios', name: 'Plaza de abastos', w: 4, d: 3, cost: 560, pop: 0, need: 44, max: 1, desc: 'Carne, pescado, fruta y verdura en un edificio de los de antes, con su reloj.' },
  { id: 'cementerio', cat: 'servicios', name: 'Cementerio', w: 4, d: 4, cost: 480, pop: 0, need: 48, max: 1, free: true, desc: 'Tapias blancas, cipreses y una capilla pequeña. Se puede entrar paseando.' },
  { id: 'correos', cat: 'servicios', name: 'Correos', w: 2, d: 2, cost: 400, pop: 0, need: 50, desc: 'La oficina, con su buzón amarillo.' },
  { id: 'salud', cat: 'servicios', name: 'Centro de salud', w: 4, d: 3, cost: 900, pop: 0, need: 60, desc: 'Consultas, urgencias y ambulancia en la puerta.' },
  { id: 'biblioteca', cat: 'servicios', name: 'Biblioteca', w: 3, d: 2, cost: 640, pop: 0, need: 90, desc: 'Con pórtico de columnas y un libro de piedra.' },
  { id: 'deposito', cat: 'servicios', name: 'Depósito de agua', w: 2, d: 2, cost: 560, pop: 0, need: 100, free: true, desc: 'Agua corriente para todo el pueblo.' },
  { id: 'gasolinera', cat: 'servicios', name: 'Gasolinera', w: 4, d: 3, cost: 760, pop: 0, need: 120, desc: 'Surtidores y una tienda pequeña.' },
  { id: 'cuartel', cat: 'servicios', name: 'Cuartel', w: 3, d: 3, cost: 800, pop: 4, need: 130, desc: 'Casa cuartel, con los coches en la puerta.' },
  { id: 'residencia', cat: 'servicios', name: 'Residencia de mayores', w: 5, d: 3, cost: 1200, pop: 14, need: 150, desc: 'Con porche, jardín y bancos a la sombra.' },
  { id: 'solar', cat: 'servicios', name: 'Placas solares', w: 3, d: 3, cost: 600, pop: 0, need: 150, free: true, desc: 'Electricidad del sol de Andalucía.' },
  { id: 'colegio', cat: 'servicios', name: 'Colegio', w: 5, d: 4, cost: 1200, pop: 0, need: 180, desc: 'Dos plantas y un patio con pista de baloncesto.' },
  { id: 'bomberos', cat: 'servicios', name: 'Parque de bomberos', w: 4, d: 3, cost: 1000, pop: 0, need: 200, desc: 'Con camión rojo y torre de prácticas.' },
  { id: 'estacion', cat: 'servicios', name: 'Estación de tren', w: 7, d: 3, cost: 1800, pop: 0, need: 260, max: 1, desc: 'Andén, marquesina, reloj y un tren esperando.' },

  { id: 'tienda', cat: 'comercio', name: 'Ultramarinos', w: 2, d: 2, cost: 240, pop: 0, need: 8, desc: 'La tienda de siempre, con la fruta en la puerta.' },
  { id: 'bar', cat: 'comercio', name: 'Bar', w: 2, d: 2, cost: 280, pop: 0, need: 12, desc: 'Con sus mesas en la calle.' },
  { id: 'horno', cat: 'comercio', name: 'Horno de pan', w: 2, d: 2, cost: 200, pop: 2, need: 12, crop: 40, desc: 'Horno de leña. Pan recién hecho cada mañana.' },
  { id: 'quiosco', cat: 'comercio', name: 'Quiosco de helados', w: 1, d: 1, cost: 120, pop: 0, need: 16, free: true, desc: 'Pequeño y redondo, para una plaza o un parque.' },
  { id: 'churreria', cat: 'comercio', name: 'Churrería', w: 2, d: 2, cost: 260, pop: 0, need: 20, desc: 'Churros recién hechos y chocolate, con mesas en la calle.' },
  { id: 'ferreteria', cat: 'comercio', name: 'Ferretería', w: 2, d: 2, cost: 300, pop: 0, need: 32, desc: 'Tornillos, cubos, escaleras y consejos.' },
  { id: 'mercado', cat: 'comercio', name: 'Mercado', w: 3, d: 3, cost: 400, pop: 4, need: 36, max: 1, crop: 60, desc: 'Puestos de fruta y verdura bajo los toldos.' },
  { id: 'peluqueria', cat: 'comercio', name: 'Peluquería', w: 2, d: 2, cost: 320, pop: 0, need: 44, desc: 'Para salir de punta en blanco.' },
  { id: 'ropa', cat: 'comercio', name: 'Tienda de ropa', w: 2, d: 2, cost: 340, pop: 0, need: 48, desc: 'Para el diario, para los domingos y para la feria.' },
  { id: 'restaurante', cat: 'comercio', name: 'Restaurante', w: 3, d: 3, cost: 600, pop: 0, need: 56, desc: 'Comedor arriba y terraza con sombrillas.' },
  { id: 'libreria', cat: 'comercio', name: 'Librería', w: 2, d: 2, cost: 360, pop: 0, need: 70, desc: 'Libros y papelería.' },
  { id: 'super', cat: 'comercio', name: 'Supermercado', w: 4, d: 3, cost: 840, pop: 0, need: 80, desc: 'Grande y con aparcamiento.' },
  { id: 'caja', cat: 'comercio', name: 'Caja de ahorros', w: 2, d: 2, cost: 480, pop: 0, need: 90, desc: 'Un edificio serio, con pilares de piedra.' },
  { id: 'hotel', cat: 'comercio', name: 'Hotel', w: 4, d: 3, cost: 1300, pop: 0, need: 170, desc: 'Para quien viene a pasar unos días en la sierra.' },

  { id: 'fuente', cat: 'ocio', name: 'Fuente', w: 2, d: 2, cost: 160, pop: 1, need: 8, free: true, desc: 'Agua fresca de la sierra, con su pilón de piedra.' },
  { id: 'plaza', cat: 'ocio', name: 'Plaza', w: 4, d: 4, cost: 240, pop: 2, need: 12, max: 3, desc: 'El corazón del pueblo: árbol, bancos y farolas.' },
  { id: 'kiosco', cat: 'ocio', name: 'Templete de música', w: 2, d: 2, cost: 240, pop: 0, need: 20, max: 1, free: true, desc: 'Para la banda en las fiestas.' },
  { id: 'infantil', cat: 'ocio', name: 'Parque infantil', w: 3, d: 3, cost: 280, pop: 0, need: 30, free: true, desc: 'Columpios, tobogán y arenero.' },
  { id: 'caseta', cat: 'ocio', name: 'Caseta de feria', w: 2, d: 2, cost: 300, pop: 0, need: 32, free: true, desc: 'Toldo de rayas y farolillos para la feria.' },
  { id: 'torre', cat: 'ocio', name: 'Torre con cigüeñas', w: 2, d: 2, cost: 440, pop: 0, need: 44, max: 1, free: true, desc: 'Una torre antigua de piedra. Las cigüeñas vuelven cada año.' },
  { id: 'parque', cat: 'ocio', name: 'Parque', w: 4, d: 4, cost: 520, pop: 0, need: 54, free: true, desc: 'Paseos, un estanque con patos y buena sombra.' },
  { id: 'cineverano', cat: 'ocio', name: 'Cine de verano', w: 4, d: 4, cost: 800, pop: 0, need: 90, max: 1, desc: 'Pantalla grande y sillas al fresco.' },
  { id: 'noria', cat: 'ocio', name: 'Noria', w: 3, d: 3, cost: 900, pop: 0, need: 100, max: 1, free: true, desc: 'Da vueltas despacio y de noche se ilumina.' },
  { id: 'piscina', cat: 'ocio', name: 'Piscina', w: 5, d: 4, cost: 1000, pop: 0, need: 120, max: 1, desc: 'Con césped, sombrillas y vestuarios.' },
  { id: 'teatro', cat: 'ocio', name: 'Teatro', w: 3, d: 4, cost: 1100, pop: 0, need: 140, max: 1, desc: 'Para la zarzuela, la ópera y los conciertos del coro.' },
  { id: 'futbol', cat: 'ocio', name: 'Campo de fútbol', w: 8, d: 5, cost: 1400, pop: 0, need: 150, max: 1, desc: 'Grada verde y blanca y focos para la noche.' },
  { id: 'museo', cat: 'ocio', name: 'Museo de pintura', w: 4, d: 3, cost: 1100, pop: 0, need: 160, max: 1, desc: 'Un palacio pequeño lleno de cuadros.' },
  { id: 'castillo', cat: 'ocio', name: 'Castillo', w: 6, d: 6, cost: 3000, pop: 0, need: 320, max: 1, free: true, desc: 'Murallas, torre del homenaje y patio de armas.' },
  // caras: de cuántas maneras se hace, para que dos seguidas no salgan iguales (js/pueblo-modelos.js)
  { id: 'ermita', cat: 'iglesias', name: 'Capilla', w: 3, d: 3, cost: 360, pop: 2, need: 16, caras: 3, free: true, desc: 'Pequeña y blanca, con su espadaña y su campana.' },
  { id: ERMITA, cat: 'iglesias', name: 'Ermita', w: EW, d: ED, cost: 520, pop: 0, need: 20, max: 1, free: true, campo: true, desc: 'En medio del campo, con su plazuela y su camino hasta el pueblo. Sin ella no hay romería.' },
  { id: 'iglesia', cat: 'iglesias', name: 'Iglesia', w: 4, d: 5, cost: 600, pop: 4, need: 24, caras: 3, desc: 'Encalada, con su torre de campanas y un nido de cigüeñas.' },
  { id: 'mudejar', cat: 'iglesias', name: 'Iglesia mudéjar', w: 4, d: 5, cost: 760, pop: 4, need: 36, caras: 2, desc: 'De ladrillo, con la torre en la fachada y un pórtico de arcos a un lado.' },
  { id: 'hermandad', cat: 'iglesias', name: 'Casa de hermandad', w: 2, d: 3, cost: 520, pop: 0, need: 50, desc: 'Con el paso asomando por la puerta.' },
  { id: 'convento', cat: 'iglesias', name: 'Convento', w: 5, d: 6, cost: 960, pop: 6, need: 56, caras: 2, desc: 'Con su iglesia, su claustro y su huerto. Paseando se puede pasar al compás, donde está el torno de los dulces.' },
  { id: 'gotica', cat: 'iglesias', name: 'Iglesia de piedra', w: 4, d: 6, cost: 1000, pop: 4, need: 70, caras: 2, desc: 'Antigua, con contrafuertes, un rosetón y una torre almenada.' },
  { id: 'barroca', cat: 'iglesias', name: 'Iglesia barroca', w: 5, d: 5, cost: 1200, pop: 4, need: 100, caras: 2, desc: 'Dos torres y una cúpula de azulejos que se ve desde cualquier calle.' },

  { id: 'huerto', cat: 'campo', name: 'Huerto', w: 2, d: 2, cost: 80, pop: 0, need: 0, crop: 20, free: true, desc: 'Lechugas, tomates y un pozo.' },
  { id: 'olivar', cat: 'campo', name: 'Olivar', w: 2, d: 2, cost: 120, pop: 0, need: 4, crop: 40, free: true, desc: 'Olivos sobre tierra roja, como los de la campiña.' },
  { id: 'vinedo', cat: 'campo', name: 'Viñedo', w: 2, d: 2, cost: 120, pop: 0, need: 8, crop: 40, free: true, desc: 'Cepas en hileras para la vendimia.' },
  { id: 'gallinero', cat: 'campo', name: 'Gallinero', w: 2, d: 1, cost: 100, pop: 0, need: 10, crop: 20, free: true, desc: 'Huevos frescos todos los días.' },
  { id: 'trigal', cat: 'campo', name: 'Trigal', w: 4, d: 3, cost: 200, pop: 0, need: 18, crop: 60, free: true, desc: 'Un campo dorado con su espantapájaros.' },
  { id: 'almazara', cat: 'campo', name: 'Molino', w: 2, d: 2, cost: 280, pop: 3, need: 20, crop: 60, free: true, desc: 'De aceite, con sus piedras y su chimenea.' },
  { id: 'bodega', cat: 'campo', name: 'Bodega', w: 2, d: 2, cost: 280, pop: 2, need: 24, crop: 60, free: true, desc: 'Barricas a la sombra para el vino del pueblo.' },
  { id: 'colmenas', cat: 'campo', name: 'Colmenas', w: 1, d: 1, cost: 100, pop: 0, need: 26, crop: 20, free: true, desc: 'Miel de la sierra.' },
  { id: 'ovejas', cat: 'campo', name: 'Corral de ovejas', w: 3, d: 3, cost: 280, pop: 0, need: 34, crop: 60, free: true, desc: 'Un rebaño pequeño con su cobertizo.' },
  { id: 'olivargrande', cat: 'campo', name: 'Olivar grande', w: 4, d: 4, cost: 440, pop: 0, need: 48, crop: 120, free: true, desc: 'Olivos en hileras y un tractor.' },
  { id: 'dehesa', cat: 'campo', name: 'Dehesa', w: 5, d: 4, cost: 640, pop: 0, need: 64, crop: 160, free: true, desc: 'Encinas y cerdos ibéricos.' },

  { id: 'macetas', cat: 'jardin', name: 'Macetas', w: 1, d: 1, cost: 20, pop: 0, need: 0, free: true, desc: 'Geranios en tiestos.' },
  { id: 'arbol', cat: 'jardin', name: 'Naranjo', w: 1, d: 1, cost: 20, pop: 0, need: 0, free: true, desc: 'Un naranjo con su alcorque, para las aceras.' },
  { id: 'cipres', cat: 'jardin', name: 'Ciprés', w: 1, d: 1, cost: 20, pop: 0, need: 0, free: true, desc: 'Alto y estrecho.' },
  { id: 'banco', cat: 'jardin', name: 'Banco', w: 1, d: 1, cost: 40, pop: 0, need: 0, free: true, desc: 'Para sentarse a la fresca.' },
  { id: 'farolita', cat: 'jardin', name: 'Farola', w: 1, d: 1, cost: 40, pop: 0, need: 0, free: true, desc: 'De noche se enciende.' },
  { id: 'naranjo', cat: 'jardin', name: 'Naranjos y banco', w: 2, d: 2, cost: 40, pop: 0, need: 0, free: true, desc: 'Dos naranjos con su alcorque y un banco.' },
  { id: 'encina', cat: 'jardin', name: 'Encina', w: 2, d: 2, cost: 40, pop: 0, need: 0, free: true, desc: 'Sombra y bellotas, como en la dehesa.' },
  { id: 'flores', cat: 'jardin', name: 'Jardín de flores', w: 2, d: 2, cost: 60, pop: 0, need: 0, free: true, desc: 'Arriates encalados llenos de geranios.' },
  { id: 'farola', cat: 'jardin', name: 'Rincón con farola', w: 2, d: 2, cost: 60, pop: 0, need: 4, free: true, desc: 'Un sitio para sentarse. De noche se enciende.' },
  { id: 'pozo', cat: 'jardin', name: 'Pozo', w: 1, d: 1, cost: 80, pop: 0, need: 4, free: true, desc: 'Con su cubo y su tejadillo.' },
  { id: 'estatua', cat: 'jardin', name: 'Estatua', w: 1, d: 1, cost: 160, pop: 0, need: 20, free: true, desc: 'De bronce, sobre un pedestal.' },
];
// A los que se les puede poner nombre, con el ejemplo que se da al escribirlo
const NOM = {
  ermita: 'San Vicente', iglesia: 'Santa María', mudejar: 'Santa Ana', gotica: 'San Sebastián', barroca: 'La Concepción', convento: 'Espíritu Santo', [ERMITA]: 'San Benito', cementerio: 'San Francisco', hermandad: 'La Soledad', caseta: 'Los de siempre',
  plaza: 'Plaza de la Fuente', parque: 'Parque de los Patos', fuente: 'Fuente del Olmo', estatua: 'La cantaora', torre: 'Torre del Homenaje', castillo: 'Castillo de la Encina',
  abastos: 'La Esperanza', escuela: 'Escuela de la Encina', colegio: 'Colegio de la Sierra', biblioteca: 'Biblioteca de la Sierra', residencia: 'Los Azahares', salud: 'Santa Lucía',
  farmacia: 'Farmacia de la Plaza', estacion: 'Estación de la Sierra', teatro: 'Teatro de la Zarzuela', cineverano: 'Cine Azahar', museo: 'Museo de la Sierra', futbol: 'La Encina', hotel: 'Hotel de la Sierra',
  tienda: 'Casa Lola', bar: 'Bar Antonio', horno: 'Horno de Carmen', quiosco: 'La Fresa', churreria: 'La Rueda', ferreteria: 'El Tornillo', mercado: 'Mercado de la Plaza', peluqueria: 'Rizos',
  ropa: 'La Aguja', restaurante: 'La Cuchara', libreria: 'El Marcapáginas', super: 'La Cesta', caja: 'La Hucha', cortijo: 'Cortijo de la Encina', chalet: 'Villa Rosario', patio: 'Patio de las Macetas',
  huerto: 'El de José', almazara: 'Molino Viejo', bodega: 'Bodega Honda', dehesa: 'La Bellota',
};
for (const b of BUILD) if (NOM[b.id]) b.nom = NOM[b.id];
export const byId = Object.fromEntries(BUILD.map((b) => [b.id, b]));
// Las que valen como «la iglesia» para lo que hace falta una. Los conventos y las capillas, no
export const IGLESIAS = ['iglesia', 'mudejar', 'gotica', 'barroca'];
// De cuál salen las procesiones de Semana Santa: de la que se haya elegido en su ficha (ss) y, si no, de la primera que se construyó
export const iglesiaMayor = (t) => { const l = t.objs.filter((o) => IGLESIAS.includes(o.b)); return l.find((o) => o.ss) || l[0] || null; };
export function ponMayor(t, k) { for (const o of t.objs) delete o.ss; t.objs[k].ss = 1; saveTown(t); }
export const STREETS = BUILD.filter((b) => b.street).map((b) => b.id);
// Edificios que en pueblos antiguos ocupaban un solar de 2 × 2 y ahora son mayores (se pueden ampliar gratis)
export const canGrow = (o) => !!(o && o.m && byId[o.b] && byId[o.b].w > 2);

// ---------------- Dificultad ----------------
// price: multiplica los precios · street: los edificios tienen que dar a una calle ·
// need: escala de vecinos a la que se pide cada servicio (0 = no se piden) · serves: vecinos que atiende cada servicio (0 = sin límite) ·
// crop: [base, vecinos por moneda] tope de la cosecha diaria · work: monedas que hay que ganar jugando ese día para recogerla
// Lo que se gana con cada resultado también depende de la dificultad: está en monedas.js (RESULTS)
export const LEVELS = [
  { id: 'facil', name: 'Fácil', price: 1, street: false, need: 0, serves: 0, crop: [200, 1], work: 10, desc: 'Precios bajos y sin servicios obligatorios. Hasta un reto flojo da algo.' },
  { id: 'normal', name: 'Media', price: 1.5, street: true, need: 1, serves: 0, crop: [100, 2], work: 100, desc: 'Hacen falta calles y servicios. Hay monedas si sale bien al menos la mitad.' },
  { id: 'dificil', name: 'Difícil', price: 2, street: true, need: 0.8, serves: 1, crop: [80, 2.5], work: 150, desc: 'Más caro y con más servicios. Hay monedas si el reto sale bien.' },
  { id: 'experto', name: 'Muy difícil', price: 2.6, street: true, need: 0.7, serves: 0.6, crop: [60, 4], work: 200, desc: 'Precios altos y poca cosecha. Solo da mucho lo casi perfecto.' },
];
const lvById = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
export const level = (t) => lvById[t && t.dif] || lvById.normal;
export const price = (b, t) => (b.street ? b.cost : Math.max(1, Math.round(b.cost * level(t).price)));

// Servicios que pide el pueblo para seguir creciendo. at: vecinos a partir de los que hace falta · per: vecinos que atiende cada uno
export const NEEDS = [
  { at: 30, any: ['fuente', 'pozo'], per: 250, txt: 'una fuente o un pozo' },
  { at: 50, any: ['tienda', 'horno', 'mercado', 'super', 'abastos'], per: 160, txt: 'una tienda de comida' },
  { at: 80, any: ['farmacia'], per: 320, txt: 'una farmacia' },
  { at: 110, any: ['bar', 'restaurante'], per: 180, txt: 'un bar o un restaurante' },
  { at: 150, any: ['salud'], per: 500, txt: 'un centro de salud' },
  { at: 200, any: ['escuela', 'colegio'], per: 350, txt: 'una escuela' },
  { at: 260, any: ['super', 'mercado', 'abastos'], per: 500, txt: 'un supermercado o una plaza de abastos' },
  { at: 330, any: ['deposito'], per: 450, txt: 'un depósito de agua' },
  { at: 420, any: ['cuartel'], per: 900, txt: 'un cuartel' },
  { at: 520, any: ['residencia'], per: 700, txt: 'una residencia de mayores' },
  { at: 640, any: ['bomberos'], per: 1000, txt: 'un parque de bomberos' },
  { at: 780, any: ['biblioteca'], per: 900, txt: 'una biblioteca' },
  { at: 940, any: ['estacion', 'bus'], per: 1500, txt: 'una estación o una parada de autobús' },
];
const countOf = (t) => { const c = {}; for (const o of t.objs) c[o.b] = (c[o.b] || 0) + 1; return c; };
// Hasta cuántos vecinos puede crecer el pueblo con los servicios que tiene, y qué servicio falta
export function growth(t) {
  const L = level(t);
  if (!L.need) return { cap: Infinity, miss: null };
  const c = countOf(t); let cap = Infinity, miss = null;
  for (const n of NEEDS) {
    const have = n.any.reduce((a, id) => a + (c[id] || 0), 0), at = Math.round((n.at * L.need) / 2) * 2;
    const lim = !have ? at : L.serves ? Math.max(at, Math.round((have * n.per * L.serves) / 10) * 10) : Infinity;
    if (lim < cap) { cap = lim; miss = { ...n, more: have > 0 }; }
  }
  return { cap, miss };
}

// ---------------- Guardado ----------------
// Formato 4: { v:4, id, name, n (orden), plata, total, harvest (último día que se recogió), hoy: { d, n } (monedas ganadas jugando ese día), dif, peak, open:[ids desbloqueados], objs:[{ b, x, y, r, v, d, c, m? }], st:{ tipo:[casillas] } }
//   x, y: casilla de arriba a la izquierda · r: giros de 90° · c: lo que costó · m: 1 si conserva el tamaño antiguo · n: el nombre que se le ha puesto
//   ermita: { x, y, r, d, c, n? }, si está hecha: va en el campo y no en objs (js/pueblo-campo.js)
//   y el terreno (land, rel, agua, via, campo), que se explica en pueblo-terreno.js
// El formato 3 (v2.8 a v2.12) era igual, sin terreno y con 48 × 48 casillas. Las claves que no se conocen se conservan.
const OX = (N3 - 20) / 2; // los pueblos de 10 × 10 solares quedan en el centro
// Cómo sale lo que se construye: al azar y, en lo que tiene caras, además la primera que no haya ya en el pueblo (de mil en mil)
export function nuevaV(t, id) { let k = 0; if (byId[id].caras) while (t.objs.some((o) => o.b === id && Math.floor(o.v / 1000) === k)) k++; return k * 1000 + rv(); }
const rv = () => Math.floor(Math.random() * 1000);
export function dims(b, r = 0, mini = false) { const w = mini && b.w > 2 ? 2 : b.w, d = mini && b.w > 2 ? 2 : b.d; return r % 2 ? [d, w] : [w, d]; }
const objDims = (o) => dims(byId[o.b], o.r, !!o.m);
export { objDims };
const popOf = (t) => t.objs.reduce((a, o) => a + (byId[o.b] ? byId[o.b].pop : 0), 0);

// Pueblos de la v2.7 y anteriores: una lista de solares (6 × 8 o 10 × 10). No se pierde nada:
// cada solar pasa a ser 2 × 2 casillas en el mismo sitio, y las calles, cuatro casillas de calle.
// Desde la v2.8 se gana y se paga con cifras 20 veces mayores (para que quepan todos los escalones entre un reto corto
// y flojo y uno largo y perfecto), así que lo ahorrado también se multiplica: vale lo mismo que antes.
const RATE = 20;
function migrate(t) {
  let g = t.grid;
  if (g.length === 48) {
    const h = Array(100).fill(null);
    g.forEach((c, i) => { if (c) h[(Math.floor(i / 6) + 1) * 10 + (i % 6) + 2] = { ...c, v: c.v != null ? c.v : (i * 37) % 1000, r: c.r || 0 }; });
    g = h;
  }
  const objs = [], calle = [];
  g.forEach((c, i) => {
    if (!c || !byId[c.b]) return;
    const x = OX + (i % 10) * 2, y = OX + Math.floor(i / 10) * 2;
    if (c.b === 'calle') { calle.push(y * N3 + x, y * N3 + x + 1, (y + 1) * N3 + x, (y + 1) * N3 + x + 1); return; }
    const b = byId[c.b], o = { b: c.b, x, y, r: c.r || 0, v: c.v || 0, c: b.cost };
    if (c.d) o.d = c.d;
    if (b.w > 2) o.m = 1;
    objs.push(o);
  });
  const nt = { v: 3, plata: num(t.plata) * RATE, total: num(t.total, num(t.plata)) * RATE, harvest: t.harvest || '', dif: 'normal', peak: 0, open: [], objs, st: { calle, camino: entrance([...calle], objs) } };
  nt.st.camino.push(...approach(nt));
  nt.peak = popOf(nt);
  nt.open = BUILD.filter((b) => b.need && b.need <= nt.peak).map((b) => b.id);
  return nt;
}
const num = (x, d = 0) => (typeof x === 'number' && isFinite(x) ? x : d);
// Caminos de entrada de los pueblos antiguos: unen el centro con las dos veredas que llegan desde el campo
const GATE_X = 24, GATE_Y = 21;
function entrance(used, objs, from = OX + 20) {
  const busy = new Set(used), out = [];
  for (const o of objs) { const [w, d] = objDims(o); for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) busy.add((o.y + b) * N3 + o.x + a); }
  for (let y = from; y < N3; y++) if (!busy.has(y * N3 + GATE_X)) out.push(y * N3 + GATE_X);
  for (let x = from; x < N3; x++) if (!busy.has(GATE_Y * N3 + x) && !out.includes(GATE_Y * N3 + x)) out.push(GATE_Y * N3 + x);
  return out;
}
// Alarga la vereda del sur, por el camino más corto, hasta la primera casa o calle del pueblo antiguo
function approach(t) {
  const m = cells(t, N3), dist = new Int16Array(N3 * N3).fill(-1), start = (OX + 20) * N3 + GATE_X, q = [start], D = [-N3, 1, -1, N3];
  const step = (i, d) => ((d === 1 && i % N3 === N3 - 1) || (d === -1 && i % N3 === 0) || i + d < 0 || i + d >= N3 * N3 ? -1 : i + d);
  const gates = new Set(t.st.camino); dist[start] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], near = D.map((d) => step(i, d)).filter((j) => j >= 0);
    if (near.some((j) => m[j] > 0 || (m[j] < 0 && !gates.has(j)))) { // aquí llega: se vuelve atrás lo más recto posible
      const out = []; let j = i, dir = 0;
      while (j !== start) { if (!gates.has(j)) out.push(j); const o = [dir, ...D].filter((d) => d && step(j, d) >= 0 && dist[step(j, d)] === dist[j] - 1); dir = o[0]; j += dir; }
      return out;
    }
    for (const j of near) if (dist[j] < 0 && m[j] <= 0) { dist[j] = dist[i] + 1; q.push(j); }
  }
  return [];
}
// Del formato 3 al 4: todo se queda donde estaba, ahora en el centro de un mundo mayor, y el terreno de siempre es del pueblo.
// Alrededor se hace un paisaje nuevo, con sus cerros y su río, para poder ampliar hacia donde se quiera.
function widen(t) {
  const st = {}, at = (i) => (Math.floor(i / N3) + OFF) * N + (i % N3) + OFF;
  for (const k of STREETS) st[k] = (t.st && Array.isArray(t.st[k]) ? t.st[k] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < N3 * N3).map(at);
  const objs = t.objs.filter((o) => o && num(o.x, -1) >= 0 && num(o.y, -1) >= 0 && o.x < N3 && o.y < N3).map((o) => ({ ...o, x: (o.x | 0) + OFF, y: (o.y | 0) + OFF }));
  // la semilla sale de sus propios datos: si la conversión se repite antes de guardarse, sale el mismo paisaje
  const seed = 1 + ([...String(t.id || t.name || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973), e = OFF + N3;
  const nt = { ...t, v: 4, objs, st, land: square(N3 / PS), rel: FLAT, agua: [], via: roads(OFF + GATE_X, e, e, OFF + GATE_Y, seed) };
  return Object.assign(nt, landscape(nt, FIELDS[0].id, seed));
}
// Un pueblo recién empezado: 24 × 24 casillas, una casa junto al camino y el campo alrededor
export const START = 4; // parcelas por lado
function fresh(kind = FIELDS[0].id) {
  const c = N / 2, a = c - (START * PS) / 2, e = c + (START * PS) / 2, gx = c, gy = c - 3, seed = newSeed();
  const objs = [{ b: 'casa', x: c - 2, y: c - 2, r: 1, v: rv(), c: 100 }, { b: 'encina', x: c + 2, y: c - 1, r: 0, v: rv(), c: 40 }], camino = [];
  for (let y = gy; y < e; y++) camino.push(y * N + gx);
  for (let x = gx + 1; x < e; x++) camino.push(gy * N + x);
  const t = { v: 4, plata: 120, total: 0, harvest: '', dif: 'normal', peak: 4, open: [], objs, st: { camino }, land: square(START), rel: FLAT, agua: [], via: roads(gx, e, e, gy, seed) };
  return Object.assign(t, landscape(t, kind, seed));
}
// Repasa lo leído: fuera tipos desconocidos, fuera de sitio o encima de otra cosa. El terreno que falte se da por propio
function clean(t) {
  const occ = new Uint8Array(N * N), objs = [], ints = (l) => (Array.isArray(l) ? l : []).filter((i) => Number.isInteger(i) && i >= 0 && i < N * N);
  const land = {}, src = t.land && typeof t.land === 'object' && !Array.isArray(t.land) ? t.land : square(START); let more = false;
  for (const p in src) if (/^\d+$/.test(p) && +p < NP * NP) land[p] = num(src[p]);
  const claim = (i) => { const p = parcelOf(i); if (!(p in land)) { land[p] = 0; more = true; } };
  if (typeof t.rel !== 'string' || t.rel.length !== FLAT.length || /[^0-9A-Za-z_-]/.test(t.rel)) t.rel = FLAT;
  for (const o of Array.isArray(t.objs) ? t.objs : []) {
    const b = o && byId[o.b]; if (!b || b.street) continue;
    o.r = ((num(o.r) % 4) + 4) % 4; o.x = num(o.x) | 0; o.y = num(o.y) | 0;
    conNombre(o); const [w, d] = objDims(o); let ok = o.x >= 0 && o.y >= 0 && o.x + w <= N && o.y + d <= N;
    for (let a = 0; ok && a < w; a++) for (let e = 0; e < d; e++) if (occ[(o.y + e) * N + o.x + a]) { ok = false; break; }
    if (!ok) continue;
    for (let a = 0; a < w; a++) for (let e = 0; e < d; e++) { const i = (o.y + e) * N + o.x + a; occ[i] = 1; claim(i); }
    objs.push(o);
  }
  // el agua, siempre en la cota 0 y nunca debajo de un edificio
  const agua = [...new Set(ints(t.agua))].filter((i) => !occ[i]);
  if (agua.length) {
    const H = readRel(t.rel), K = N / 2 + 1; let wrong = false;
    for (const i of agua) { const p = (Math.floor(i / N) >> 1) * K + ((i % N) >> 1); for (const q of [p, p + 1, p + K, p + K + 1]) if (H[q]) { H[q] = 0; wrong = true; } }
    if (wrong) t.rel = writeRel(H);
  }
  const st = {};
  for (const k of STREETS) { st[k] = []; for (const i of ints(t.st && t.st[k])) if (!occ[i]) { occ[i] = 1; st[k].push(i); claim(i); } }
  t.v = 4; t.objs = objs; t.st = st; t.land = land; t.agua = agua; t.via = [...new Set(ints(t.via))].filter((i) => !(parcelOf(i) in land));
  if (!t.campo || typeof t.campo !== 'object') t.campo = { k: FIELDS[0].id, s: 1 };
  t.plata = num(t.plata); t.total = num(t.total, t.plata); t.peak = num(t.peak); t.harvest = t.harvest || '';
  if (!lvById[t.dif]) t.dif = 'normal';
  if (t.hoy && !(typeof t.hoy.d === 'string' && num(t.hoy.n) > 0)) delete t.hoy;
  if (!Array.isArray(t.open)) t.open = [];
  if (t.ermita && !(num(t.ermita.x, -1) >= 0 && num(t.ermita.y, -1) >= 0 && t.ermita.x < N - EW && t.ermita.y < N - EW && [0, 1, 2, 3].includes(t.ermita.r))) delete t.ermita;
  if (t.ermita) conNombre(t.ermita);
  if (enPruebas) { t.pruebas = 1; t.plata = 99999; t.open = BUILD.map((b) => b.id); } // PRUEBAS (js/pruebas.js): monedas de sobra y todo a la vista
  for (const k of ['id', 'name']) if (typeof t[k] !== 'string') delete t[k];
  return t;
}
// Acepta cualquier versión guardada (también la que viene en una copia de seguridad); null si no se entiende
export function normalize(t) {
  if (!t || typeof t !== 'object') return null;
  if (Array.isArray(t.objs)) return clean(t.v >= 4 ? t : widen(t));
  if (Array.isArray(t.grid) && (t.grid.length === 48 || t.grid.length === 100)) return clean(widen(migrate(t)));
  return null;
}
export function town() {
  const raw = get('pueblo', null);
  const t = normalize(raw);
  if (t) {
    if (!raw.objs) set('puebloAntes', raw); // se guarda aparte el pueblo antiguo, por si acaso
    else if (!(raw.v >= 4) && !get('puebloAntes3', null)) set('puebloAntes3', raw);
    const known = raw.objs && raw.id && raw.v >= 4; named(t);
    if (!known) saveTown(t);
    return t;
  }
  const nt = named(clean(fresh()));
  saveTown(nt);
  return nt;
}
export function saveTown(t) {
  t.peak = Math.max(t.peak || 0, population(t));
  for (const b of BUILD) if (b.need && b.need <= t.peak && !t.open.includes(b.id)) t.open.push(b.id);
  set('pueblo', t);
}

// ---------------- Varios pueblos ----------------
// El pueblo abierto está en «pueblo», como siempre, y los demás en «pueblos»: una lista con el mismo formato.
// Cada uno lleva su id, su nombre (name), sus monedas, su dificultad y su cosecha, así que no se mezclan.
export const FIRST_NAME = 'Guadalcanal', NAME_MAX = 24;
const NAMES = ['Fuenteclara', 'Los Azahares', 'Cerro Alto', 'Valdeolivos', 'Peña Blanca', 'La Encina', 'Las Adelfas', 'Villazahar'];
const newId = () => Date.now().toString(36) + rv().toString(36);
const tidy = (s, max = NAME_MAX) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
function named(t) { if (!t.id) t.id = newId(); t.name = tidy(t.name) || FIRST_NAME; return t; }
// Los que no están abiertos. Si se cortó a mitad de un cambio y el abierto también está en la lista, manda el abierto
function others(cur) {
  const l = get('pueblos', []), raw = Array.isArray(l) ? l : [], seen = new Set([cur.id]), old = raw.some((t) => t && !(t.v >= 4));
  if (old && !get('pueblosAntes3', null)) set('pueblosAntes3', raw);
  const list = raw.map((t) => normalize(t)).filter(Boolean).map(named);
  if (old) set('pueblos', list); // convertidos una sola vez
  return list.filter((t) => !seen.has(t.id) && seen.add(t.id));
}
// Todos, por orden de creación (n), con el abierto señalado
export function towns() {
  const cur = town();
  return [cur, ...others(cur)].map((t) => ({ id: t.id, name: t.name, n: t.n || 0, active: t.id === cur.id, pop: population(t), plata: t.plata, dif: level(t).id })).sort((a, b) => a.n - b.n);
}
export function freeName() { const used = new Set(towns().map((t) => t.name)); return NAMES.find((n) => !used.has(n)) || `Pueblo ${used.size + 1}`; }
// Guarda primero el que se deja y luego abre el otro: si algo falla por el camino, no se pierde ninguno
function open(t, rest, cur) {
  if (!set('pueblos', [...rest, cur, t])) return false;
  if (!set('pueblo', t)) { set('pueblos', rest); return false; }
  set('pueblos', [...rest, cur]);
  del('puebloFoto'); // la foto grande del inicio es la del pueblo abierto; se hace otra al entrar
  return true;
}
// Empieza otro pueblo y lo abre. Devuelve false si en el móvil no queda sitio
export function newTown(name, dif, kind) {
  const cur = town(), rest = others(cur), t = clean(fresh(FIELDS.some((f) => f.id === kind) ? kind : undefined));
  t.id = newId(); t.name = tidy(name) || freeName(); t.dif = lvById[dif] ? dif : cur.dif;
  t.n = Math.max(0, cur.n || 0, ...rest.map((x) => x.n || 0)) + 1;
  return open(t, rest, cur);
}
export function openTown(id) {
  const cur = town(), rest = others(cur), t = rest.find((x) => x.id === id);
  return !!t && open(t, rest.filter((x) => x !== t), cur);
}
export function renameTown(id, name) {
  const cur = town(), v = tidy(name); if (!v) return;
  if (cur.id === id) { cur.name = v; saveTown(cur); return; }
  const rest = others(cur), t = rest.find((x) => x.id === id); if (t) { t.name = v; set('pueblos', rest); }
}
// Solo se pueden borrar los que no están abiertos
export function removeTown(id) { set('pueblos', others(town()).filter((t) => t.id !== id)); }
export function setDif(id) { const t = town(); if (!lvById[id] || t.dif === id) return false; t.dif = id; saveTown(t); return true; }

// ---------------- Nombres de los edificios ----------------
// Un edificio con nombre lo lleva en n. Se enseña tal como se escribe
export const SITIO_MAX = 30;
function conNombre(o) { if (o.n === undefined) return; const n = typeof o.n === 'string' ? tidy(o.n, SITIO_MAX) : ''; if (n) o.n = n; else delete o.n; }
export const llamado = (o) => o.n || (byId[o.b] || byId[ERMITA]).name; // la ermita del campo no lleva b
// k: número del edificio, o K_ERMITA. Sin nada escrito, se queda sin nombre
export function ponNombre(t, k, n) { const o = k === K_ERMITA ? t.ermita : t.objs[k]; if (!o) return; o.n = String(n || ''); conNombre(o); saveTown(t); }

// ---------------- Vecinos ----------------
export const capacity = (t) => popOf(t);
// Viven en el pueblo los que caben en las casas, hasta donde llegan los servicios. Nunca se van los que ya estaban.
export function population(raw) {
  const t = raw && raw.objs ? raw : normalize(raw && typeof raw === 'object' ? JSON.parse(JSON.stringify(raw)) : null);
  if (!t) return 0;
  const c = popOf(t);
  return Math.min(c, Math.max(growth(t).cap, t.peak || 0));
}
export const townTitle = (p) => (p < 8 ? 'Cortijo' : p < 20 ? 'Aldea' : p < 40 ? 'Villa' : p < 80 ? 'Pueblo' : p < 200 ? 'Pueblo con encanto' : p < 500 ? 'Pueblo grande' : p < 1000 ? 'Gran villa' : 'Orgullo de la sierra');

// ---------------- Monedas ----------------
export function cropOf(t) {
  const all = t.objs.reduce((a, o) => a + (byId[o.b].crop || 0), 0), k = level(t).crop;
  return { all, get: Math.min(all, k[0] + Math.floor(population(t) / k[1])) };
}
// La cosecha de hoy: lo que se puede recoger (get) y las monedas que faltan por ganar jugando para poder recogerla (left)
export function harvestOf(t) {
  const c = cropOf(t);
  return { ...c, done: t.harvest === dayKey(), left: Math.max(0, level(t).work - earnedToday(t)) };
}
export const paid = (o) => (o.c != null ? o.c : byId[o.b].cost);
const stCost = (st) => STREETS.reduce((a, k) => a + Math.ceil((st[k] ? st[k].length : 0) * byId[k].cost - 1e-9), 0);
// Monedas ganadas jugando (cuántas da cada cosa está en monedas.js)
export const earnedToday = (t) => (t.hoy && t.hoy.d === dayKey() ? t.hoy.n : 0);
export function addPlata(n) { if (!(n > 0)) return; const t = town(); t.hoy = { d: dayKey(), n: earnedToday(t) + n }; t.plata += n; t.total += n; saveTown(t); }

// ---------------- Retícula ----------------
// Mapa de casillas: 0 libre, k > 0 edificio objs[k-1], k < 0 calle STREETS[-k-1]
export function cells(t, n = N) {
  const m = new Int16Array(n * n);
  STREETS.forEach((k, s) => { for (const i of t.st[k] || []) m[i] = -(s + 1); });
  t.objs.forEach((o, k) => { const [w, d] = objDims(o); for (let a = 0; a < w; a++) for (let e = 0; e < d; e++) m[(o.y + e) * n + o.x + a] = k + 1; });
  return m;
}
const isStreet = (t, m, i) => m[i] < 0 || (m[i] > 0 && t.objs[m[i] - 1].b === 'plaza');
// Cuántas casillas de cada lado dan a una calle: [abajo, derecha, arriba, izquierda] = giro 0, 1, 2, 3
export function frontage(t, m, x, y, w, d) {
  const f = [0, 0, 0, 0];
  for (let a = 0; a < w; a++) { if (y + d < N && isStreet(t, m, (y + d) * N + x + a)) f[0]++; if (y > 0 && isStreet(t, m, (y - 1) * N + x + a)) f[2]++; }
  for (let e = 0; e < d; e++) { if (x + w < N && isStreet(t, m, (y + e) * N + x + w)) f[1]++; if (x > 0 && isStreet(t, m, (y + e) * N + x - 1)) f[3]++; }
  return f;
}
// Altura a la que se apoya un edificio y desnivel que salva
export const floorOf = (H, b, x, y, r = 0, mini = false) => { const [w, d] = dims(b, r, mini); return footing(H, x, y, w, d, r, !b.free && b.id !== 'plaza'); };
const REFUSE = {
  out: 'Se sale de tu terreno. Se puede ampliar en Construir, Terreno.', busy: 'No cabe: hay algo debajo.', wet: 'Ahí hay agua.',
  steep: 'Hay demasiada cuesta. Busca un sitio más llano o allánalo en Construir, Terreno.', street: 'Tiene que dar a una calle.',
};
// ¿Cabe aquí? skip: índice de un edificio que se está moviendo (sus casillas cuentan como libres)
export function canPlace(t, m, b, x, y, r, { mini = false, skip = -1, street = level(t).street } = {}) {
  if (b.campo) return cabeErmita(t, x, y, r);
  const [w, d] = dims(b, r, mini), no = (code) => ({ ok: false, code, why: REFUSE[code] });
  if (x < 0 || y < 0 || x + w > N || y + d > N) return no('out');
  const g = terrain(t); let out = false, wet = false;
  for (let e = 0; e < d; e++) for (let a = 0; a < w; a++) {
    const i = (y + e) * N + x + a, c = m[i];
    if (c && c !== skip + 1) return no('busy');
    if (!g.mine(x + a, y + e)) out = true; else if (g.wet[i]) wet = true;
  }
  if (out || wet) return no(out ? 'out' : 'wet');
  if (floorOf(g.H, b, x, y, r, mini).off > CUT) return no('steep');
  if (street && !b.free && b.id !== 'plaza' && !frontage(t, m, x, y, w, d).some(Boolean)) return no('street');
  return { ok: true };
}
// Sitio válido más cercano a la casilla (cx, cy); prefiere que la fachada dé a la calle
export function findSpot(t, m, b, cx, cy, opts = {}) {
  let best = null;
  const rs = opts.r != null ? [opts.r] : [0, 1, 2, 3], max = opts.max || N;
  for (const r of rs) {
    const [w, d] = dims(b, r, opts.mini);
    for (let y = Math.max(0, cy - max - d); y + d <= N && y <= cy + max; y++) for (let x = Math.max(0, cx - max - w); x + w <= N && x <= cx + max; x++) {
      const dist = Math.max(0, x - cx, cx - (x + w - 1)) + Math.max(0, y - cy, cy - (y + d - 1)), mid = Math.hypot(x + (w - 1) / 2 - cx, y + (d - 1) / 2 - cy) * 0.05;
      if (dist > max) continue;
      let s = dist + mid;
      if (best && s >= best.s + 0.4) continue;
      if (!canPlace(t, m, b, x, y, r, opts).ok) continue;
      if (opts.r == null) { const f = frontage(t, m, x, y, w, d); s += f[r] ? 0 - Math.min(0.35, f[r] * 0.1) : f.some(Boolean) ? 0.9 : r * 0.01; }
      if (!best || s < best.s) best = { x, y, r, s };
    }
  }
  return best;
}
// Si cerca no hay hueco, el más próximo de todo el pueblo. Prueba de cerca a lejos y se queda con el primero
export function farSpot(t, m, b, cx, cy) {
  if (b.campo) return sitioErmita(t);
  const { mine } = terrain(t), l = [];
  for (let i = 0; i < N * N; i++) if (!m[i]) { const x = i % N, y = (i - x) / N; if (mine(x, y)) l.push([Math.hypot(x - cx, y - cy), x, y]); }
  l.sort((a, b2) => a[0] - b2[0]);
  for (const [, x, y] of l) for (const r of b.w === b.d ? [0] : [0, 1]) if (canPlace(t, m, b, x, y, r).ok) return findSpot(t, m, b, x, y, { max: 2 }) || { x, y, r };
  return null;
}
// Altura del suelo en cualquier punto, tal como se ve y se pisa: cuestas, explanadas de los edificios y puentes.
// Devuelve { at(x, z), nat(x, z) (terreno sin construir), base: [altura de cada edificio], wet(i), H }
export function groundOf(t, m = cells(t)) {
  const g = terrain(t), base = t.objs.map((o) => floorOf(g.H, byId[o.b], o.x, o.y, o.r, !!o.m).y), nat = (x, z) => heightAt(g.H, x, z);
  return {
    H: g.H, base, nat, wet: (i) => !!g.wet[i],
    at(x, z) {
      const a = toCell(x), b = toCell(z); if (a < 0 || b < 0 || a >= N || b >= N) return nat(x, z);
      const i = b * N + a, c = m[i]; return c > 0 ? base[c - 1] : g.wet[i] && !c ? BED : nat(x, z);
    },
  };
}
const BED = -0.3; // donde se hace pie dentro del río

// ---------------- Ampliar el terreno ----------------
// Cada parcela que se añade cuesta un poco más que la anterior, hasta un tope
const PLOT = [60, 2, 240]; // la primera, lo que sube cada una y el tope (en Fácil)
const bought = (t) => Object.values(t.land).filter((c) => c > 0).length;
export const landPrice = (t, n = 1, k0 = bought(t)) => { let s = 0; for (let k = 0; k < n; k++) s += Math.round((Math.min(PLOT[2], PLOT[0] + PLOT[1] * (k0 + k)) * level(t).price) / 5) * 5; return s; };
export const landLeft = (t) => NP * NP - Object.keys(t.land).length;
// Las que se pueden añadir ahora: las que tocan al pueblo o a las elegidas (sel), menos donde está la ermita
export function ampliables(t, sel = []) { const f = frontier(terrain(t).own, sel); for (const p of susParcelas(t)) f.delete(p); return f; }
export const tieneErmita = (t, p) => susParcelas(t).has(p);
// Añade las parcelas elegidas. Los caminos que pasaban por ellas vienen incluidos
export function buyLand(t, list) {
  const own = terrain(t).own, e = susParcelas(t), l = linked(own, list.filter((p) => !own[p] && !e.has(p))), k0 = bought(t), cost = landPrice(t, l.length, k0);
  if (!l.length || cost > t.plata) return 0;
  const land = { ...t.land }; l.forEach((p, k) => { land[p] = landPrice(t, 1, k0 + k); });
  t.land = land; t.plata -= cost;
  const m = cells(t), come = (t.via || []).filter((i) => parcelOf(i) in land);
  t.via = t.via.filter((i) => !(parcelOf(i) in land)); t.st.camino = [...(t.st.camino || []), ...come.filter((i) => !m[i])];
  saveTown(t); return cost;
}
// ¿Se quedaría algún edificio torcido con estas alturas? Devuelve los que no aguantan
export const tilted = (t, H) => { const old = terrain(t).H; return t.objs.filter((o) => { const b = byId[o.b], f = floorOf(H, b, o.x, o.y, o.r, !!o.m).off; return f > CUT && f > floorOf(old, b, o.x, o.y, o.r, !!o.m).off + 0.01; }); };
// Cambia el campo de alrededor. Lo que ya es del pueblo se queda como está
export function setField(t, kind) {
  Object.assign(t, landscape(t, kind, newSeed()));
  if (t.ermita && !cabeErmita(t, t.ermita.x, t.ermita.y, t.ermita.r).ok) { const s = sitioErmita(t); if (s) t.ermita = { ...t.ermita, ...s }; else { t.plata += t.ermita.c || 0; delete t.ermita; } } // si ahora le cae un cerro o el río encima, va a otro sitio
  saveTown(t);
}

// ---------------- Construir, mover y quitar ----------------
export function statusOf(b, t) {
  const pop = population(t), have = b.street ? 0 : b.campo ? (t.ermita ? 1 : 0) : t.objs.filter((o) => o.b === b.id).length, p = price(b, t);
  if (b.need > pop && !t.open.includes(b.id)) return { ok: false, lock: true, why: `Con ${b.need} vecinos`, long: `Se desbloquea cuando el pueblo tenga ${b.need} vecinos (ahora tiene ${pop}).` };
  if (b.max && have >= b.max) return { ok: false, full: true, why: b.max === 1 ? 'Ya la tienes' : `Ya tienes ${b.max}`, long: b.max === 1 ? 'Solo puede haber uno en el pueblo, y ya está puesto.' : `Solo puede haber ${b.max} en el pueblo.` };
  if (!b.street && t.plata < p) return { ok: false, poor: true, why: String(p), long: `${p - t.plata === 1 ? 'Te falta 1 moneda' : `Te faltan ${p - t.plata} monedas`}. Juega un poco más y vuelve.` };
  return { ok: true };
}
export function addObj(t, b, x, y, r, v, n) {
  const c = price(b, t);
  t.plata -= c;
  if (b.campo) { t.ermita = { x, y, r, d: dayKey(), c, n }; conNombre(t.ermita); saveTown(t); return t.ermita; }
  const o = { b: b.id, x, y, r, v, d: dayKey(), c, n }; conNombre(o);
  t.objs.push(o); saveTown(t);
  return o;
}
export function removeObj(t, k) { let o = t.ermita; if (k === K_ERMITA) delete t.ermita; else [o] = t.objs.splice(k, 1); const c = paid(o); t.plata += c; saveTown(t); return c; }

// Calles: camino en L de una casilla a otra
export function line(a, b) {
  const [x0, y0] = a, [x1, y1] = b, out = [], horiz = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  const sx = Math.sign(x1 - x0) || 1, sy = Math.sign(y1 - y0) || 1;
  if (horiz) { for (let x = x0; x !== x1 + sx; x += sx) out.push(y0 * N + x); for (let y = y0 + sy; (y1 - y0) * sy > 0 && y !== y1 + sy; y += sy) out.push(y * N + x1); }
  else { for (let y = y0; y !== y1 + sy; y += sy) out.push(y * N + x0); for (let x = x0 + sx; (x1 - x0) * sx > 0 && x !== x1 + sx; x += sx) out.push(y1 * N + x); }
  return out;
}
// Prepara un trazo: qué casillas se ponen (o se quitan) y cuánto cuesta. No cambia nada.
export function planStreet(t, m, list, kind, erase = false) {
  const st = Object.fromEntries(STREETS.map((k) => [k, new Set(t.st[k] || [])])), good = [], bad = [];
  const cost = () => STREETS.reduce((a, k) => a + Math.ceil(st[k].size * byId[k].cost - 1e-9), 0);
  const base = cost(), mine = terrain(t).mine; let now = base;
  for (const i of new Set(list)) {
    if (m[i] > 0 || !mine(i % N, Math.floor(i / N))) { if (!erase) bad.push(i); continue; }
    if (erase) { if (m[i] < 0) { for (const k of STREETS) st[k].delete(i); good.push(i); } continue; }
    if (st[kind].has(i)) { continue; }
    const old = STREETS.find((k) => st[k].has(i));
    if (old) st[old].delete(i);
    st[kind].add(i);
    const c = cost();
    if (c - base > t.plata) { st[kind].delete(i); if (old) st[old].add(i); bad.push(i); continue; }
    good.push(i); now = c;
  }
  if (erase) now = cost();
  return { good, bad, cost: now - base, st: Object.fromEntries(STREETS.map((k) => [k, [...st[k]]])) };
}
export function setStreets(t, st) { const d = stCost(st) - stCost(t.st); t.st = st; t.plata -= d; saveTown(t); return d; }
