// Qué se puede pedir en cada sitio y qué se puede hacer en sus asientos. No cuesta nada ni da nada: es por gusto.
// Cada cosa: t, cómo se pide · que, de genero.js · mas: lo que va con ella en la bandeja · dice: lo que contesta quien atiende · toma: se lo toma allí, y con qué faena (js/gente-faena.js) · da: es ella quien la entrega
const lleva = (t, que, ...dice) => ({ t, que, dice }), CAFE = { id: 'cafe' }, vaso = (que) => ({ id: 'copa', que }), plato = (que, trozo, bebe, moja) => ({ id: 'come', que, trozo, bebe, moja });
const C = {
  cafe: { t: 'Un café', que: 'cafeS', toma: CAFE, dice: ['Aquí tiene, calentito.', 'Con cuidado, que quema.'] },
  cana: { t: 'Una caña con su tapa', que: 'bTapa', mas: 'cana', toma: plato('bTapa', 'tenedor', 'cana'), dice: ['La tapa, de tortilla.', 'Bien fresquita, y su tapa.'] },
  vino: { t: 'Un vino', que: 'vino', toma: vaso('vino'), dice: ['De la tierra, ya verá.', '¡Salud!'] },
  tostada: { t: 'Una tostada con café', que: 'bTostada', mas: 'taza', toma: plato('bTostada', 'trozoPan', 'taza'), dice: ['Con su aceite, como tiene que ser.'] },
  jamon: { t: 'Vino y jamón', que: 'bJamon', mas: 'vino', toma: plato('bJamon', 'tenedor', 'vino'), dice: ['Cortado al momento.'] },
  refresco: { t: 'Un refresco', que: 'refresco', toma: vaso('refresco'), dice: ['Bien frío.'] }, copa: { t: 'Una copa de vino', que: 'vino', toma: vaso('vino'), dice: ['¡Salud!', 'Que lo disfrute.'] },
  rebujito: { t: 'Un rebujito', que: 'rebujito', toma: vaso('rebujito'), dice: ['¡Y a bailar!', '¡Salud, vecina!'] }, picar: { t: 'Un plato de jamón', que: 'bJamon', mas: 'rebujito', toma: plato('bJamon', 'tenedor', 'rebujito'), dice: ['Del bueno, y con su rebujito.'] },
  churros: { t: 'Chocolate con churros', que: 'bChurros', mas: 'taza', toma: plato('bChurros', 'churro', 'taza', 1), dice: ['Cuidado, que el chocolate quema.', 'Recién hechos.'] }, churrosL: lleva('Churros para llevar', 'bolsaChurros', 'Cómaselos antes de que se enfríen.', 'Aquí tiene, recién hechos.'),
  pestinos: { t: 'Un café con pestiños', que: 'bDulce', mas: 'taza', toma: plato('bDulce', 'pestino', 'taza'), dice: ['Los pestiños son de hoy.'] }, dulces: lleva('Una caja de dulces', 'dulces', 'Se la he envuelto con su lazo.', 'Llevan un poco de todo.'),
  hogaza: lleva('Una hogaza', 'hogaza', 'Recién salida del horno.', 'Todavía está caliente.'), molletes: lleva('Unos molletes', 'bolsaPan', 'Tiernos, tiernos.', 'Con aceite están de muerte.'), tortas: lleva('Unas tortas de aceite', 'tortas', 'Con su ajonjolí, como siempre.', 'Para la merienda.'),
  aceite: lleva('Una botella de aceite', 'aceite', 'De la última molienda.', 'Este es del pueblo.'), queso: lleva('Un queso', 'queso', 'De cabra, y bien curado.'), compra: lleva('La compra de la semana', 'bolsaCompra', 'Aquí lo lleva todo.', '¿Podrá con la bolsa?'), naranjas: lleva('Unas naranjas', 'bolsaFruta', 'Dulces como la miel.', 'Para zumo, las mejores.'), verdura: lleva('Verdura fresca', 'bolsaCompra', 'Cogida esta mañana.'),
  puchero: lleva('El avío del puchero', 'paquete', 'Con su hueso y su tocino.'), filetes: lleva('Unos filetes', 'paquete', 'Finitos, como a usted le gustan.'), loncheado: lleva('Un poco de jamón', 'paquete', 'Cortado a mano.'), boquerones: lleva('Unos boquerones', 'paquete', 'Han llegado esta mañana.'), aceitunas: lleva('Un bote de aceitunas', 'tarro', 'Aliñadas en casa.'),
  caramelos: lleva('Caramelos para la garganta', 'farma', 'Y a cantar, que para eso están.'), tiritas: lleva('Unas tiritas', 'farma', 'Que no hagan falta.'), carta: { t: 'Echar una carta', que: 'sobre', da: 1, dice: ['Sale esta misma tarde.', 'Mañana está allí.'] }, postal: lleva('Una postal del pueblo', 'postal', 'Esa vista es la más bonita.'), diario: lleva('El periódico', 'diario', 'Hoy viene el crucigrama grande.'),
  novela: lleva('Una novela', 'novela', 'No va a poder soltarla.', 'A mí me encantó.'), cuaderno: lleva('Un cuaderno', 'cuaderno', 'Y el lápiz va de regalo.'), prestado: lleva('Sacar un libro', 'novela', 'Lo tiene quince días.', 'Buena elección.'), lana: lleva('Unos ovillos de lana', 'bolsaLana', 'Da para una bufanda.'), botones: lleva('Unos botones', 'botones', 'Uno de cada, para elegir.'),
  martillo: lleva('Un martillo', 'martillo', 'Este dura toda la vida.'), clavos: lleva('Una caja de clavos', 'clavos', 'De los que no se doblan.'), vestido: lleva('Un vestido', 'bolsaTienda', 'Le queda que ni pintado.'), panuelo: lleva('Un pañuelo', 'bolsaTienda', 'Ese color le favorece.'), azulejo: lleva('Un azulejo pintado', 'azulejo', 'Pintado a mano, uno por uno.'),
  botella: lleva('Una botella para casa', 'botella', 'Guárdela tumbada.'), pan: { t: 'Pan con aceite', que: 'bTostada', toma: plato('bTostada', 'trozoPan'), dice: ['Pruebe, que es de la última molienda.'] }, monjas: lleva('Una caja de dulces', 'dulces', 'Ave María Purísima. Hoy son de almendra.'), billete: lleva('Un billete de tren', 'billete', 'Andén uno. ¡Buen viaje!'), entrada: lleva('Una entrada', 'billete', 'Que la disfrute.'), palomitas: lleva('Palomitas', 'palomitas', 'Recién hechas.'),
};
const BARRA = ['cafe', 'cana', 'vino', 'tostada'], PONGO = '¿Qué le pongo?', QUERIA = '¿Qué quería?';
// Por sitio y, donde hay varios que atienden, por oficio
const CARTA = {
  bar: BARRA, hotel: { camarera: BARRA }, estacion: { camarera: BARRA, ferroviario: ['billete'] }, casino: ['cafe', 'vino', 'cana'], pena: ['cana', 'cafe', 'vino'], restaurante: { camarero: ['jamon', 'cafe', 'cana'] }, caseta: ['rebujito', 'picar'], pianobar: ['copa', 'refresco', 'cafe'], bodega: ['copa', 'jamon', 'botella'],
  churreria: ['churros', 'cafe', 'churrosL'], confiteria: ['pestinos', 'cafe', 'dulces'], horno: { panadera: ['hogaza', 'molletes', 'tortas'] }, almazara: ['pan', 'aceite'], tienda: ['aceite', 'queso', 'compra'], super: ['compra', 'naranjas', 'aceite'],
  abastos: 'puestos', mercado: 'puestos', farmacia: ['caramelos', 'tiritas'], correos: ['carta', 'postal'], estanco: ['diario', 'postal'], libreria: ['novela', 'cuaderno'], biblioteca: { maestra: ['prestado'] }, merceria: ['lana', 'botones'], ferreteria: ['martillo', 'clavos'], ropa: ['vestido', 'panuelo'], azulejos: ['azulejo'], convento: { monja: ['monjas'] },
  cine: { taquillera: ['entrada'], tendera: ['palomitas', 'refresco'] }, teatro: { taquillera: ['entrada'] },
};
const PUESTOS = { carnicero: ['puchero', 'filetes'], chacinera: ['loncheado', 'queso'], panadera: ['hogaza', 'molletes', 'tortas'], pescadero: ['boquerones'], aceitunera: ['aceitunas', 'aceite'], dulcera: ['dulces', 'tortas'], frutera: ['naranjas', 'verdura'], tendera: ['aceite', 'queso', 'compra'] };
// Lo que ofrece quien atiende (papel: su oficio), o null
export function carta(b, papel) { let l = CARTA[b]; if (l === 'puestos') l = PUESTOS[papel]; else if (l && !Array.isArray(l)) l = l[papel]; return l ? { di: /^(farmacia|correos|estanco|libreria|biblioteca|merceria|ferreteria|ropa|azulejos|estacion|cine|teatro|convento)$/.test(b) && !/^(camarera|tendera)$/.test(papel) ? QUERIA : PONGO, L: l.map((k) => C[k]) } : null; }

// ---------- En los asientos ----------
const REZA = { t: 'Rezar un rato', f: { id: 'reza' } }, LEE = { t: 'Leer un libro', f: { id: 'libro', i: 1 } }, DIARIO = { t: 'Leer el periódico', f: { id: 'periodico', i: 1 } }, PUNTO = { t: 'Hacer punto', f: { id: 'punto', i: 0 } }, ESCRIBE = { t: 'Escribir un rato', f: { id: 'escribe', i: 0 }, mesa: 1 }, PINTA = { t: 'Pintar un azulejo', f: { id: 'azulejo', i: 0 }, mesa: 1 };
const ASIENTO = { biblioteca: [LEE, ESCRIBE], libreria: [LEE], correos: [DIARIO], salud: [DIARIO, LEE], residencia: [PUNTO, LEE], merceria: [PUNTO], azulejos: [PINTA], colegio: [ESCRIBE], escuela: [ESCRIBE], ayuntamiento: [DIARIO], piscina: [LEE] };
for (const b of ['iglesia', 'ermita', 'mudejar', 'gotica', 'barroca', 'convento', 'hermandad', 'cementerio']) ASIENTO[b] = [REZA];
export const BANCO = [LEE, PUNTO, DIARIO]; // en la calle
// Lo que se puede hacer sentada en ese sitio. mesa: la altura de la que tiene delante, o null. Donde sirven de comer, lo de la carta que se toma allí
export function enAsiento(b, mesa) {
  const l = CARTA[b], sirven = b !== 'abastos' && b !== 'cine' && l ? (Array.isArray(l) ? l : Object.values(l).flat()).map((k) => C[k]).filter((q) => q.toma && (mesa != null || q.toma.id === 'cafe')).slice(0, 3).map((q) => ({ t: q.t, f: { ...q.toma, i: 0 }, dice: q.dice })) : [];
  return [...sirven, ...(ASIENTO[b] || []).filter((q) => !q.mesa || mesa != null), ...(b === 'casino' || b === 'hotel' || b === 'estacion' ? [DIARIO] : [])];
}
