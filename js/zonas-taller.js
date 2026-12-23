// Prepara el dibujo de colorear en segundo plano, para que la pantalla no se quede parada mientras tanto
import { dibujo } from './zonas.js';
onmessage = (e) => { const { d, w, h, o } = e.data; try { postMessage({ ok: dibujo(d, w, h, o) }); } catch (x) { postMessage({ mal: String(x) }); } };
