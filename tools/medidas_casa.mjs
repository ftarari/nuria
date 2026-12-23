// Mide los modelos de la casa y escribe js/casa-medidas.js. Hay que repetirlo si cambia algún modelo:
//   node tools/medidas_casa.mjs
import fs from 'fs';
import { MUEBLES } from '../js/casa-muebles2.js'; import { Taller } from '../js/casa-taller.js';
const r = (v) => Math.round(v * 1000) / 1000, L = [];
for (const [id, f] of Object.entries(MUEBLES)) { const t = new Taller(); f(t); if (!t.P.length) continue; const b = t.build().boundingBox; L.push(`  ${id}: [${[b.min.x, b.max.x, b.min.z, b.max.z, b.min.y, b.max.y].map(r)}],`); }
fs.writeFileSync(new URL('../js/casa-medidas.js', import.meta.url), `// Generado con tools/medidas_casa.mjs: [x0, x1, z0, z1, y0, y1] de cada mueble, en metros\nexport const MEDIDAS = {\n${L.join('\n')}\n};\n`);
