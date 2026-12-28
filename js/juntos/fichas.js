// Lo que este dispositivo recuerda de las partidas a distancia, en «juntos»: la lista de partidas (l), el nombre con el que se ha
// jugado la última vez (yo), el buzón (bz) y la gente con la que ya se ha jugado (gente). Los dos últimos los lleva buzon.js.
// Ficha de una partida: { codigo, juego, nombre, el, sv, puestos, mios, t, d, hora } y además
//   visto    jugadas ya vistas aquí · cola: las que no se han podido mandar · cobrada: carretes ya dados
//   inv      { i, de, b, rev, vieja }: es una invitación sin contestar. i: el sitio que le guardan; de: quién invita; b: su buzón;
//            rev: es una revancha; vieja: el código de la partida que se acabó. Mientras tanto, mios está vacío
//   falta    sitios de quienes no han entrado todavía · no: los que han dicho que no · sale: los que la han dejado
//   avis     sitios de quienes han recibido la invitación en su buzón (los demás necesitan el código)
//   rv       en una terminada, el código de la revancha de la que ya se le ha avisado aquí
import { get, set } from '../store.js';
import { marca } from './red.js';

export const datos = () => ({ yo: '', l: [], ...get('juntos', {}) });
export const cambia = (f) => { const d = datos(); f(d); set('juntos', d); return d; };
// La marca de este aparato va aparte, fuera de la copia de seguridad: al recuperarla en otro, cada uno sigue teniendo la suya
export const aparato = () => { const a = get('aparato', ''); if (a) marca(a); else set('aparato', marca()); return marca(); };
export const fichas = () => datos().l.slice().sort((a, b) => b.hora - a.hora);
export const ficha = (codigo) => datos().l.find((x) => x.codigo === codigo) || null;
export const guarda = (f) => cambia((d) => { d.l = [f, ...d.l.filter((x) => x.codigo !== f.codigo)]; });
export const olvida = (...codigos) => cambia((d) => { d.l = d.l.filter((x) => !codigos.includes(x.codigo)); });
export const apunta = (f, x) => { Object.assign(f, x, { hora: Date.now() }); const g = ficha(f.codigo); if (g) guarda({ ...g, ...x, hora: f.hora }); };
export const miNombre = () => datos().yo;
export const gente = (puestos) => puestos.flatMap((x, i) => (x && x.tipo === 'persona' ? [i] : []));
// Los códigos de las partidas que se están viendo ahora mismo: de esas no hace falta avisar por encima (avisos.js)
export const mirando = new Set();
