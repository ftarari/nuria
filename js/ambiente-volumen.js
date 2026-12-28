// El volumen del sonido del pueblo. Se elige en los ajustes del pueblo; sin «Sonido» en los de la app, no suena nada.
import { get, set, settings } from './store.js';

export const VOLUMENES = [[0, 'Sin sonido', 0], [1, 'Bajo', 0.4], [2, 'Normal', 1], [3, 'Alto', 2]]; // [id, nombre, por cuánto se multiplica]
export const volumen = () => { const v = get('puebloSonido', 2); return VOLUMENES[v] ? v : 2; };
export const ponVolumen = (v) => { set('puebloSonido', v); avisaVolumen(); };
export const fuerza = () => (settings().sound === false ? 0 : VOLUMENES[volumen()][2]);

// Mientras se ve una película o una función (js/temas/), el pueblo se oye más bajo. deja: de 0, nada, a 1, como siempre
let deja = 1; const avisos = new Set();
export const avisaVolumen = () => { for (const f of avisos) f(); }; // ha cambiado un ajuste: que se note ya
export const dejaOir = (v) => { if (Math.abs(v - deja) < 0.02 && v !== 1) return; if (v === deja) return; deja = v; for (const f of avisos) f(); };
export const seOye = () => deja;
export const alDejar = (f) => { avisos.add(f); return () => avisos.delete(f); };
export const fondo = () => fuerza() * deja;
