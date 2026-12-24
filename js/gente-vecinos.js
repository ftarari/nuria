// Quién vive en el pueblo: unos cuantos vecinos con nombre y, si hacen falta más, otros que salen siempre iguales de un número.
const F = 0, H = 1;
const v = (nombre, hombre, edad, resto, anda = 'normal', quieta = 'neutra') => ({ nombre, f: { hombre, edad, ...resto }, anda, quieta });

export const FIJOS = [
  v('Carmen', F, 1.9, { peso: 0.6, tono: 'trigo', ojos: 0, pelo: ['permanente', 'gris'], labios: 0.4, cara: { sonrisa: 0.6, mejillas: 0.5 }, ropa: [['blusa_f', 0xE9E1D2, 0x6B3A63, 'flores'], ['falda_midi', 0x33384A], ['rebeca', 0x7A2F3E], ['mocasin', 0x2A2220], ['perlas', 0xF3EEE2, 0, 0, 0.7]] }, 'mayor', 'cruzados'),
  v('Paco', H, 1.95, { peso: 0.35, tono: 'trigo', ojos: 1, pelo: ['corona', 'gris'], cejas: 1, cara: { sonrisa: 0.4, nariz: 0.6, orejas: 0.6 }, ropa: [['camisa_m', 0xC9D6E2, 0x7C93AE, 'milrayas'], ['chaleco', 0x5B5347], ['traje_pant', 0x5A5348], ['zapato', 0x4A3426], ['gorra', 0x6A6258, 0x4A4038, 'lana']] }, 'atras', 'atras'),
  v('Lola', F, 1, { peso: -0.2, tono: 'clara', ojos: 0, pelo: ['rayalado', 'castano'], labios: 0.4, cara: { sonrisa: 0.5 }, ropa: [['camiseta_f', 0xB8433A], ['vaquero_f', 0x3E5C86], ['zapatilla', 0xE6E2DA], ['aros', 0xD9B45A, 0, 0, 0.8]] }),
  v('Rafa', H, 1.35, { tono: 'morena', ojos: 0, pelo: ['corto', 'negro'], barba: 0.8, cejas: 1, cara: { sonrisa: 0.3 }, ropa: [['chaqueta_m', 0x55604E], ['camiseta_m', 0xEDE8DC], ['vaquero_m', 0x2F4466], ['zapato', 0x6B4326]] }, 'bolsillos', 'bolsillos'),
  v('Pepa', F, 1.95, { peso: 0.35, alto: -0.4, tono: 'clara', ojos: 1, pelo: ['mono', 'gris'], labios: 0.2, cara: { sonrisa: 0.7 }, ropa: [['blusa_corta', 0x3A4A6B, 0xE8E4DA, 'lunares'], ['falda_midi', 0x3A4A6B, 0xE8E4DA, 'lunares'], ['delantal', 0xF0EDE4], ['mocasin', 0x2A2220]] }, 'mayor', 'mayor'),
  v('Lucía', F, 0.1, { tono: 'trigo', ojos: 0, pelo: ['trenzas', 'castano'], cara: { sonrisa: 0.7 }, ropa: [['blusa_corta', 0xD9788A, 0xFFFFFF, 'vichy'], ['falda_corta', 0xD9788A, 0xFFFFFF, 'vichy'], ['calcetines', 0xF1EEE6], ['hebilla', 0x7A2430]] }, 'ligera'),
  v('Don Manuel', H, 1.7, { tono: 'clara', ojos: 4, pelo: ['raya', 'blanco'], cejas: 1, cara: { sonrisa: 0.2 }, ropa: [['traje_chaq', 0x2B3448, 0x7A2430], ['traje_pant', 0x2B3448], ['mocasin', 0x1C1816, 0, 0, 0.4]] }),
  v('Julia', F, 1.1, { peso: -0.4, tono: 'clara', ojos: 2, pelo: ['alta', 'rubio'], labios: 0.3, cara: { sonrisa: 0.6 }, ropa: [['camiseta_f', 0xF1EEE6, 0x2F5E46, 'marinera'], ['vaquero_f', 0x26282E], ['zapatilla', 0xB8433A]] }, 'suelta', 'orgullosa'),
  v('Antonio', H, 1.6, { peso: 0.7, tono: 'trigo', ojos: 0, pelo: ['entradas', 'negro'], cejas: 1, cara: { sonrisa: 0.5, papada: 0.6 }, ropa: [['camisa_m', 0xEDE6D6, 0xB05A3C, 'lana'], ['vaquero_m', 0x4A4438], ['zapato', 0x3A2A20]] }, 'corpulento', 'corpulento'),
  v('Rocío', F, 1.2, { tono: 'morena', ojos: 0, pelo: ['ondas', 'negro'], labios: 0.6, cara: { sonrisa: 0.6, ojos: 0.4 }, ropa: [['vestido_playa', 0xC8503C, 0xF4E6D0, 'florones'], ['sandalias', 0x7A4A2C], ['aros_grandes', 0xD9B45A, 0, 0, 0.8]] }, 'garbosa', 'garbosa'),
  v('Martín', H, 0, { tono: 'clara', ojos: 0, pelo: ['corto', 'castano'], cara: { sonrisa: 0.7 }, ropa: [['camiseta_m', 0x2E7A4E, 0xF4F2EA, 'rayas'], ['vaquero_m', 0x3E5C86], ['zapatilla', 0xDDDDDD]] }, 'ligera'),
  v('Mercedes', F, 1.75, { peso: 0.2, tono: 'clara', ojos: 3, pelo: ['bobondas', 'claro'], labios: 0.5, cara: { sonrisa: 0.4 }, ropa: [['blusa_f', 0xF0EDE4], ['traje_pant', 0x6E5A46], ['americana_f', 0x4F6B5C, 0x4F6B5C], ['bailarinas', 0x4A3426, 0x2A2220], ['perlas', 0xF3EEE2, 0, 0, 0.7]] }, 'coqueta', 'jarras'),
  v('Curro', H, 1.1, { musculo: 0.3, tono: 'morena', ojos: 1, pelo: ['cepillo', 'negro'], barba: 0.4, cejas: 1, cara: { sonrisa: 0.6 }, ropa: [['peto', 0x3F5878], ['camiseta_m', 0xD9C08A], ['zapato', 0x5A3A22]] }, 'suelta', 'jarras'),
  v('Encarna', F, 1.98, { peso: 0.2, alto: -0.5, tono: 'trigo', ojos: 0, pelo: ['monobajo', 'blanco'], labios: 0.3, cara: { sonrisa: 0.5, arrugas: 0.6 }, ropa: [['blusa_f', 0x2B2B33], ['falda_midi', 0x2B2B33], ['rebeca', 0x3A3A44], ['mocasin', 0x1E1A18]] }, 'mayor', 'mayor'),
  v('José', H, 1.85, { peso: -0.2, tono: 'tostada', ojos: 0, pelo: ['corto', 'blanco'], barba: 0.3, cejas: 1, cara: { sonrisa: 0.3 }, ropa: [['camisa_m', 0x7A8C6A, 0xE8E2D0, 'lana'], ['jersey_m', 0x6B4A38], ['traje_pant', 0x3E3A36], ['zapato', 0x2E2018], ['boina', 0x24242A]] }, 'atras', 'atras'),
  v('Matías', H, 1.5, { peso: 0.3, alto: 0.3, tono: 'clara', ojos: 1, pelo: ['raya', 'castano'], cejas: 1, cara: { sonrisa: 0.5, nariz: 0.3 }, ropa: [['camisa_m', 0xF1EEE6, 0x7C93AE, 'milrayas'], ['chaleco', 0x2F5E46], ['traje_pant', 0x4A4438], ['zapato', 0x3A2A20], ['gafas', 0x2A2220, 0, 0, 0.55]] }, 'normal', 'cruzados'),
];

// Con qué voz habla cada uno de los fijos, en su orden (js/ambiente.js). ma, hb, h2, m2 y n2 sesean; las demás distinguen s y z
export const VOZ = ['ma', 'hb', 'm1', 'h2', 'mb', 'n2', 'ha', 'm3', 'h1', 'm2', 'n1', 'm3', 'h3', 'mb', 'ha', 'h1'];

const NOMBRES = [['Rosario', 'Isabel', 'Concha', 'Dolores', 'Ana', 'Manuela', 'Pilar', 'Reyes', 'Macarena', 'Inés', 'Teresa', 'Esperanza', 'Elena', 'Remedios'], ['Manolo', 'Juan', 'Joaquín', 'Andrés', 'Miguel', 'Luis', 'Fernando', 'Diego', 'Sebastián', 'Ángel', 'Pedro', 'Emilio', 'Vicente', 'Ramón']], NINOS = [['Alba', 'Triana', 'Marta', 'Sara', 'Paula'], ['Pablo', 'Hugo', 'Álvaro', 'Mario', 'Javi']];
const SUAVES = [0xB8433A, 0x2F5E46, 0x3A4A6B, 0xC9A05A, 0x6B3A63, 0x5E7A99, 0xE7E1D4, 0xD98C6A, 0x4F6B5C, 0x8A3B3B, 0xEDE6D6, 0x7C93AE], OSCUROS = [0x33384A, 0x3E3A36, 0x4A4438, 0x2B3448, 0x5A5348, 0x4A4A52], VAQUERO = [0x3E5C86, 0x2F4466, 0x26282E, 0x5B7492], PIEL = ['clara', 'clara', 'trigo', 'trigo', 'trigo', 'morena', 'palida', 'tostada', 'oscura'], CUERO = [0x2A2220, 0x4A3426, 0x6B4326, 0x1E1A18];
const azar = (n) => { let s = (n * 48271 + 12345) % 2147483647 || 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; r(); r(); r(); return r; };

// Peinados y ropa menos vistos, para que no vayan todos iguales. Con su propia cuenta de azar: así cada uno conserva el nombre, la cara y los andares
const ORO = 0xD9B45A, PERLA = 0xF3EEE2;
function estrena(n, f, nino, mayor) {
  const r = azar((n * 7919 + 13) % 99991), de = (l) => l[Math.floor(r() * l.length)], si = (p) => r() < p, c = de(SUAVES), claro = de([0xF1EEE6, 0xEDE6D6, 0xC9D6E2, 0xE7E1D4]), liso = (x) => [x, 0xF1EEE6, null], dib = (l) => [c === 0xE7E1D4 || c === 0xEDE6D6 ? 0x3A4A6B : c, 0xF1EEE6, de(l)], bajo = () => liso(de(OSCUROS));
  if (f.hombre) {
    if (nino) { if (si(0.3)) f.ropa.push(['mochila', de([0x3A4A6B, 0xB8433A, 0x2F5E46]), 0x2A2220]); return; }
    if (si(0.3) && f.ropa[0][0] === 'camiseta_m') f.ropa[0] = ['manga_larga', c, 0xF1EEE6, si(0.4) ? 'rayas' : null]; if (si(0.15)) f.ropa[2] = ['alpargatas', de([0x2B3448, 0x26282E, 0xC9A05A])]; if (si(mayor ? 0.35 : 0.12)) f.ropa.push(['gafas', de(CUERO), 0, 0, 0.55]); return;
  }
  if (si(0.65)) f.pelo[0] = nino ? de(['coletas', 'trenzas', 'semi', 'garcon', 'rayamedio']) : mayor ? de(['bobondas', 'monobajo', 'bobrecto', 'rizos', 'bobondas']) : de(['rayamedio', 'rayalado', 'ondas', 'flequillolargo', 'alta', 'trenzalado', 'coronatrenza', 'monobajo', 'monoalto', 'semi', 'bobondas', 'bobrecto', 'garcon', 'rizos']);
  if (nino) {
    if (si(0.55)) f.ropa = [...de([[['pichi', de([0x3F5878, 0x7A2430, 0x2F5E46]), claro]], [['vestido_vuelo', ...dib(['lunares', 'vichy', 'flores'])]], [['manga_larga', c, 0xF1EEE6, 'rayas'], ['falda_vuelo', ...liso(de(VAQUERO))]]]), ['calcetines', 0xF1EEE6], [de(['hebilla', 'zapatilla']), de([0x7A2430, 0x2B3448, 0xE6E2DA])]];
    if (si(0.3)) f.ropa.push(['mochila', de([0xD9788A, 0x6B3A63, 0x3F8C8C]), 0x2A2220]); else if (si(0.3)) f.ropa.push(['diadema', de(SUAVES), 0, 0, 0.3]); return;
  }
  const plano = () => [de(['bailarinas', 'alpargatas', 'hebilla', 'mocasin']), de([0x2B3448, 0x4A3426, 0x7A2430, 0x2A2220]), 0x2A2220], fresco = () => [de(['sandalias', 'alpargatas', 'bailarinas']), de([0x8A5A34, 0xC9A05A, 0x7A2430]), 0x2A2220], bota = () => ['botines', de(CUERO)];
  if (si(0.6)) f.ropa = mayor ? de([
    () => [['vestido_manga', ...dib(['flores', 'lunares', 'milrayas'])], plano()], () => [['vestido_camisero', ...dib(['milrayas', 'flores', 'lunares'])], plano()], () => [['blusa_f', claro, c, 'flores'], ['falda_lapiz', ...bajo()], plano()],
    () => [['cuello_alto', ...liso(c)], ['traje_pant', ...bajo()], plano()], () => [['jersey_f', ...liso(c)], ['falda_midi', ...bajo()], plano()], () => [['blusa_f', claro], ['traje_pant', ...bajo()], ['punto_largo', c], plano()],
  ])() : de([
    () => [['vestido_vuelo', ...dib(['lunares', 'flores', 'topos'])], fresco()], () => [['vestido_tirantes', ...dib(['flores', 'florones', 'lunares'])], fresco()], () => [['vestido_playa', ...dib(['florones', 'flores'])], fresco()], () => [['vestido_punto', ...liso(c)], bota()],
    () => [['vestido_camisero', ...dib(['milrayas', 'vichy'])], plano()], () => [['cuerpo_ancho', claro, c, si(0.5) ? 'rayas' : null], ['ancho', ...bajo()], fresco()], () => [['manga_larga', c, 0xF1EEE6, 'marinera'], ['acampanado', de(VAQUERO)], plano()], () => [['blusa_f', claro], ['vaquero_f', de(VAQUERO)], ['americana_f', ...bajo().slice(0, 1), 0x1A1A1E], plano()],
    () => [['cuello_alto', ...liso(c)], ['falda_plisada', ...bajo()], bota()], () => [['mono_ancho', ...liso(c)], plano()], () => [['tirantes', claro], ['bermudas', de(VAQUERO)], fresco()], () => [['camiseta_f', claro], ['falda_vuelo', ...dib(['lunares', 'flores', 'vichy'])], plano()],
  ])();
  if (si(0.5)) f.ropa.push(de([['aros', ORO, 0, 0, 0.8], ['perlas', PERLA, 0, 0, 0.7], ['pen_largos', ORO, 0, 0, 0.7], ['aros', ORO, 0, 0, 0.8]])); if (si(0.25)) f.ropa.push(de([['collar', PERLA, 0, 0, 0.7], ['cadena', ORO, 0, 0, 0.8]]));
  if (si(0.28)) f.ropa.push(mayor ? de([['bolso_mano', de(CUERO)], ['cesta_mimbre', 0xC2A56C]]) : de([['bolso_bandolera', de(CUERO)], ['bolso_bandolera', 0x7A2430], ['mochila', 0x2B3448, 0x2A2220], ['cesta_mimbre', 0xC2A56C]])); if (si(0.12)) f.ropa.push(['gafas_redondas', de(CUERO), 0, 0, 0.55]);
}

export function vecino(n) {
  if (n < FIJOS.length) return FIJOS[n]; const r = azar(n), de = (l) => l[Math.floor(r() * l.length)], h = r() < 0.5 ? H : F, x = r(), edad = x < 0.13 ? r() * 0.25 : x < 0.6 ? 1 + r() * 0.5 : 1.55 + r() * 0.45, nino = edad < 0.5, mayor = edad > 1.6, tono = de(PIEL), claro = /palida|clara/.test(tono), cana = edad > 1.75 ? de(['gris', 'blanco', 'gris']) : edad > 1.55 && r() < 0.5 ? 'gris' : claro && r() < 0.07 ? 'pelirrojo' : claro || r() < 0.25 ? de(['castano', 'claro', h ? 'castano' : 'rubio', 'negro', 'castano']) : de(['negro', 'negro', 'castano']);
  const f = { hombre: h, edad, peso: r() * 1.2 - (nino ? 0.6 : 0.4), musculo: r() * 0.6 - 0.3, alto: r() * 1.4 - 0.7, ovalo: Math.floor(r() * 6), tono, ojos: claro ? Math.floor(r() * 5) : r() < 0.8 ? 0 : 1, cejas: h ? 1 : Math.floor(r() * 2), cara: { sonrisa: 0.3 + r() * 0.5, nariz: r() * 1.4 - 0.7, menton: r() - 0.5, boca: r() - 0.5, pomulos: r() * 0.5, separacion: r() * 0.8 - 0.4, orejas: r() * 0.5 } }, dib = (a) => (r() < 0.45 ? [de(a), null] : [null, null])[0];
  if (h) {
    f.pelo = [nino ? de(['corto', 'raya']) : mayor ? de(['corona', 'entradas', 'corto', 'raya', 'calvo']) : de(['corto', 'cepillo', 'raya', 'entradas', 'rapado']), cana]; if (!nino) f.barba = r() < 0.35 ? 0.4 + r() * 0.5 : 0.12;
    f.ropa = nino || (!mayor && r() < 0.5) ? [['camiseta_m', de(SUAVES), 0xF1EEE6, dib(['rayas'])], ['vaquero_m', de(VAQUERO)], ['zapatilla', de([0xE6E2DA, 0xB8433A, 0x3A4A6B])]] : [['camisa_m', de([0xEDE6D6, 0xC9D6E2, 0xE8EDE6, 0x9FB4C8]), de(SUAVES), dib(['milrayas', 'lana', 'vichy'])], [r() < 0.5 ? 'traje_pant' : 'vaquero_m', de(OSCUROS)], ['zapato', de(CUERO)]];
    if (!nino && r() < 0.4) f.ropa.push(mayor ? ['chaleco', de(OSCUROS)] : ['jersey_m', de(SUAVES)]); if (mayor && r() < 0.45) f.ropa.push([de(['gorra', 'boina']), de(OSCUROS), 0x4A4038, 'lana']);
  } else {
    f.labios = nino ? 0 : 0.2 + r() * 0.5; f.pelo = [nino ? de(['larga', 'coleta', 'trenza']) : mayor ? de(['permanente', 'mono', 'pixie', 'melena', 'permanente']) : de(['larga', 'melena', 'recta', 'coleta', 'pixie', 'trenza']), cana]; const c = de(SUAVES), d = dib(['flores', 'lunares', 'vichy']);
    if (r() < (mayor ? 0.75 : nino ? 0.5 : 0.35)) { f.ropa = [[mayor && r() < 0.5 ? 'blusa_f' : 'blusa_corta', c, 0xF1EEE6, d], [nino ? 'falda_corta' : de(['falda_midi', 'falda_midi', 'falda_larga']), r() < 0.5 && d ? c : de(OSCUROS), 0xF1EEE6, null], [nino ? 'zapatilla' : 'mocasin', de(CUERO)]]; if (r() < 0.5 && d) f.ropa[1] = [f.ropa[1][0], c, 0xF1EEE6, d]; } else f.ropa = [['camiseta_f', c, 0xF1EEE6, dib(['marinera', 'marinera'])], ['vaquero_f', de(VAQUERO)], ['zapatilla', de([0xE6E2DA, 0xB8433A, 0xF1EEE6])]];
    if (!nino && r() < 0.4) f.ropa.push(['rebeca', de(SUAVES)]); if (mayor && r() < 0.25) f.ropa.push(['delantal', 0xF0EDE4]);
  }
  estrena(n, f, nino, mayor);
  return { nombre: de((nino ? NINOS : NOMBRES)[h]), f, anda: nino ? 'ligera' : mayor ? de(h ? ['atras', 'mayor', 'normal'] : ['mayor', 'normal', 'mayor']) : de(h ? ['normal', 'bolsillos', 'suelta', 'zancadas', 'normal'] : ['normal', 'suelta', 'garbosa', 'coqueta', 'normal']), quieta: mayor ? de(h ? ['atras', 'cruzados', 'corpulento'] : ['mayor', 'cruzados', 'neutra']) : de(['neutra', 'jarras', 'cruzados', 'bolsillos', 'orgullosa']) };
}
