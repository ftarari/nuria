// Los dulces de la confitería según la época del año. Aquí solo están la cuenta y los nombres: los de la puerta los dibuja
// js/pueblo-modelos5.js, y lo que se venda dentro debe salir de aquí también, para que coincidan.
import { elegida } from './fiestas.js';
import { pascua } from './semana-santa.js';

// pizarra: lo que anuncia en la calle, en dos líneas · dulces: los de las tres bandejas y alguno más
export const DULCES = {
  diario: { pizarra: ['HOY', 'MERENGUES'], dulces: ['Merengues', 'Palmeras', 'Tarta de fresas', 'Milhojas'] },
  semana: { pizarra: ['HAY', 'TORRIJAS'], dulces: ['Torrijas', 'Pestiños', 'Leche frita', 'Rosquillas'] },
  santos: { pizarra: ['HAY', 'BUÑUELOS'], dulces: ['Buñuelos', 'Huesos de santo', 'Gachas', 'Batatas asadas'] },
  navidad: { pizarra: ['HAY', 'ROSCÓN'], dulces: ['Roscón de Reyes', 'Polvorones', 'Mantecados', 'Pestiños'] },
};
// Si se ha elegido una fiesta a mano, manda ella; con las fiestas en «auto», el calendario. Las torrijas valen toda la Cuaresma
export function epoca(d = new Date()) {
  const e = elegida(); if (e !== 'auto') return e === 'semana' ? 'semana' : e === 'navidad' || e === 'reyes' ? 'navidad' : 'diario';
  const a = d.getFullYear(), k = (d.getMonth() + 1) * 100 + d.getDate(), p = pascua(a), desde = new Date(p.getFullYear(), p.getMonth(), p.getDate() - 46), hasta = new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1);
  return k >= 1208 || k <= 107 ? 'navidad' : d >= desde && d < hasta ? 'semana' : k >= 1025 && k <= 1105 ? 'santos' : 'diario';
}
