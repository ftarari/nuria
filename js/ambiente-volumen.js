// El volumen del sonido del pueblo. Se elige en los ajustes del pueblo; sin «Sonido» en los de la app, no suena nada.
import { get, set, settings } from './store.js';

export const VOLUMENES = [[0, 'Sin sonido', 0], [1, 'Bajo', 0.4], [2, 'Normal', 1], [3, 'Alto', 2]]; // [id, nombre, por cuánto se multiplica]
export const volumen = () => { const v = get('puebloSonido', 2); return VOLUMENES[v] ? v : 2; };
export const ponVolumen = (v) => set('puebloSonido', v);
export const fuerza = () => (settings().sound === false ? 0 : VOLUMENES[volumen()][2]);
