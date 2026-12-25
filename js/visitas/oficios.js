// Qué tiene cada uno entre manos dentro de los edificios. Se decide con lo que ya dice cada sitio de su gente (papel, dónde se sienta, qué hace) y vale para el vecino con nombre que ocupe su puesto.
// Las faenas, en js/gente-faena.js. MESA y BARRA: a qué altura están. en: [x, z, giro], si para hacerlo tiene que ponerse en otro sitio
const MESA = 0.77, BARRA = 1.09, HOMBRE = /^(vecino|mayor|mecanico|corto|feriantes|bombero|guardia|oficinista|gala)$/;
const bebe = (g, i, s, que) => { const v = que || (i % 2 ? 'cana' : 'vino'); if (!s) return g.hace === 'barra' ? { id: 'copa', que: v, y: BARRA, z: 0.36, pie: 1 } : null; return { id: 'copa', que: v, y: s.alto ? BARRA : MESA, z: s.alto ? 0.36 : 0.35 }; };
const cafe = (g, i, s) => (s ? { id: 'cafe' } : null), espera = (g, i, s) => (!s ? null : g.papel === 'nino' ? null : HOMBRE.test(g.papel) ? { id: 'periodico' } : { id: 'libro' });
const camarero = (g) => (/^camarer[oa]$/.test(g.papel) && g.hace === 'atiende' ? { id: 'seca' } : null), compra = (g) => (g.hace === 'compra' && /^(vecina|vecino|abuela|mayor)$/.test(g.papel) ? { id: 'cesta' } : null);
const taberna = (g, i, s) => camarero(g) || (g.papel === 'nino' ? null : bebe(g, i, s)), reza = (g, i, s) => (g.papel === 'cura' ? { id: 'misal', tapa: '' } : s ? { id: 'reza' } : null), clase = (g, i, s) => (g.papel === 'nino' && s ? { id: 'escribe', y: 0.7, z: 0.33, hoja: 0.72 } : /^maestr[oa]$/.test(g.papel) && !s ? { id: 'misal' } : null);
const despacho = (g, i, s) => (s && /^(oficina|oficinista|guardia|medica)$/.test(g.papel) ? { id: 'escribe', y: MESA, z: 0.42 } : espera(g, i, s));
const por = (o, otro) => (g, i, s) => (g.sienta in o ? o[g.sienta] : otro ? otro(g, i, s) : null), PUNTO = { id: 'punto' }, DIARIO = { id: 'periodico' }, LIBRO = { id: 'libro' }, CARTAS = { id: 'cartas', y: MESA }, DOMINO = { id: 'juega', que: 'ficha', y: MESA }, JUEGA = { id: 'juega', y: MESA };
const QUE = {
  bar: taberna, pena: taberna, restaurante: taberna, caseta: taberna, bodega: taberna, pianobar: (g, i, s) => (g.solo ? null : taberna(g, i, s)), churreria: cafe, confiteria: cafe,
  hotel: (g, i, s) => camarero(g) || (g.sienta === 9 ? DIARIO : cafe(g, i, s)), estacion: (g, i, s) => camarero(g) || (g.sienta === 7 ? { id: 'cafe' } : espera(g, i, s)),
  tienda: compra, abastos: compra, mercado: compra, super: compra, horno: (g, i, s) => (g.papel === 'panadero' ? { id: 'amasa', y: 0.885, z: 0.52, en: [-0.8, -1.9, Math.PI] } : compra(g, i, s)),
  biblioteca: (g, i, s) => (s ? LIBRO : g.hace === 'mira' ? { id: 'misal' } : null), libreria: (g, i, s) => (s ? LIBRO : g.hace === 'mira' ? { id: 'misal' } : null),
  correos: espera, caja: despacho, ayuntamiento: despacho, salud: despacho, cuartel: despacho, peluqueria: (g, i, s) => (g.papel === 'peluquera' ? { id: 'peina', a: 0 } : g.sienta === 1 ? { id: 'posa' } : s ? LIBRO : null),
  colegio: clase, escuela: clase, residencia: por({ 0: PUNTO, 2: DIARIO, 4: LIBRO, 5: DOMINO, 6: DOMINO, 8: DOMINO, 20: PUNTO, 22: PUNTO, 24: PUNTO }), merceria: (g, i, s) => (s ? PUNTO : null), azulejos: (g, i, s) => (g.sienta === 0 ? { id: 'torno', y: 0.83, z: 0.75 } : s ? { id: 'azulejo', y: MESA, z: 0.36 } : null),
  casino: por({ 0: JUEGA, 2: DOMINO, 3: DOMINO, 4: DOMINO, 10: JUEGA, 18: DIARIO }, (g, i, s) => camarero(g) || (s && !s.alto ? CARTAS : bebe(g, i, s, 'vino'))), musica: (g, i, s) => (g.solo ? { id: 'canta' } : g.sienta === 2 ? { id: 'guitarra' } : null), bomberos: (g, i, s) => (s ? CARTAS : null),
  iglesia: reza, ermita: reza, mudejar: reza, gotica: reza, barroca: reza, convento: reza, hermandad: reza, cementerio: reza,
};
// b: el edificio · g: lo que se dice de esa persona · i: su número · s: su asiento, o null
export function oficio(b, g, i, s) { if (/^(baila|palmas|guitarra)$/.test(g.hace) || g.guia) return null; const f = QUE[b], q = f && f(g, i, s); return q ? { ...q, i } : null; }
