// Lo que cambia en las fotos, la música y las partituras de Nuria, para que pase a sus otros dispositivos (cosas.js). Los almacenes de
// cada cosa (mio.js, piano/almacen.js, karaoke/letra.js, solfeo/almacen.js) avisan aquí; si no hay nada unido, no se apunta nada.
//
// En nuria.quitadas: { id: cuándo }, lo que ha quitado ella y todavía no se ha quitado en los demás. Solo cuenta lo que se apunta aquí:
// si algo falta sin haberlo quitado (el navegador ha hecho sitio, por ejemplo), no se quita en ninguna parte y se vuelve a traer.
// En nuria.cosas: { no: 1 si este dispositivo no quiere recibirlas ni darlas, mes, bajado: lo que ha recibido este mes }
import { get, set } from '../store.js';

// ¿Pasan de uno a otro? Para que las pantallas no digan que algo se queda aquí cuando no es verdad
export const pasan = () => !!get('union', null) && !get('cosas', {}).no;
let oye = null;
export const alTocar = (f) => { oye = f; };
export const toca = () => { if (oye) oye(); };
export function apuntaQuitadas(ids) {
  if (pasan()) { const l = get('quitadas', {}), t = Date.now(); for (const id of ids) l[id] = t; set('quitadas', l); }
  toca();
}
