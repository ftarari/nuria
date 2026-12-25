// Fabrica icons/vecinos.webp: los retratos de los treinta y dos vecinos fijos (js/gente-vecinos.js), para los encargos y el despacho.
// Hace falta Playwright y Python con Pillow, y servir la carpeta de la app: node tools/retratos.mjs http://localhost:8000/ [2:1200 6:900]
// Los «vecino:milisegundos» son por si alguno sale parpadeando: se le hace la foto en otro momento.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { createRequire } from 'module';
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright'), [url, ...otros] = process.argv.slice(2), espera = Object.fromEntries(otros.map((x) => x.split(':').map(Number))), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'retratos-'));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// En varias páginas a la vez. Se hace pasar por una gráfica de verdad para que use la piel y la luz buenas
await Promise.all([0, 1, 2].map(async (k) => {
  const p = await b.newPage({ viewport: { width: 420, height: 420 } });
  await p.addInitScript(() => { const g = WebGL2RenderingContext.prototype, o = g.getParameter; g.getParameter = function (q) { return q === 0x9246 ? 'ANGLE (retratos)' : o.call(this, q); }; });
  await p.goto(url); await p.evaluate(async () => {
    const { crearEscena } = await import('./js/personajes3d.js'), { deVecino } = await import('./js/personajes-datos.js'), { FIJOS } = await import('./js/gente-vecinos.js'), caja = document.createElement('div'); caja.style.cssText = 'position:fixed;inset:0;z-index:99;background:#fff'; document.body.append(caja);
    const e = await crearEscena(caja); e.margen(0, 0, 0); window.foto = async (i, ms) => { const q = deVecino(FIJOS[i]), n = (t) => new Promise((r) => setTimeout(r, t)); q.id = 'r' + i; q.f.cara = { ...q.f.cara, sonrisa: Math.min(1, (q.f.cara.sonrisa || 0) + 0.45) }; await e.viste(q); e.enfoca('cabeza', true); await n(ms); e.orb.th = 0.26; e.orb.ph = 0.05; await n(350); return e.foto().toDataURL('image/png'); };
  });
  await p.evaluate((n) => window.foto(n, 1500), k); // la primera, solo para que la cámara llegue a su sitio
  for (let i = k; i < 32; i += 3) fs.writeFileSync(path.join(dir, `${i}.png`), Buffer.from((await p.evaluate(([n, ms]) => window.foto(n, ms), [i, espera[i] || 1500])).split(',')[1], 'base64'));
})); await b.close();
execFileSync('python3', ['-c', `
from PIL import Image
L=144; S=Image.new('RGBA',(4*L,8*L),(0,0,0,0))
for i in range(32):
    im=Image.open(r'${dir}/%d.png'%i).convert('RGBA'); a=im.getchannel('A'); w,h=im.size
    # la cabeza: lo que hay por encima de la mitad de la figura
    x0,y0,x1,y1=a.crop((0,0,w,int(h*.6))).getbbox(); lado=300; cx=(a.crop((0,0,w,int(h*.42))).getbbox()[0]+a.crop((0,0,w,int(h*.42))).getbbox()[2])//2
    q=im.crop((cx-lado//2,max(0,y0-18),cx+lado//2,max(0,y0-18)+lado)).resize((L,L),Image.LANCZOS); S.paste(q,((i%4)*L,(i//4)*L))
S.save('icons/vecinos.webp',quality=84,alpha_quality=80,method=6)
`], { cwd: path.join(path.dirname(new URL(import.meta.url).pathname), '..'), stdio: 'inherit' });
fs.rmSync(dir, { recursive: true }); console.log('icons/vecinos.webp', fs.statSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../icons/vecinos.webp')).size);
