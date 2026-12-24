// Recorre una visita guiada entera en un navegador simulado y dice qué paradas de js/visita-datos.js se han quedado sin nada que
// iluminar, se salen de la pantalla o no salen. Necesita Playwright. Con una carpeta al final, guarda ahí una captura de cada una.
//   node tools/visita_paradas.mjs general|pueblo [ancho alto] [carpeta]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { chromium } = createRequire(process.env.PLAYWRIGHT || '/opt/node22/lib/node_modules/')('playwright');
const [cual = 'general', W = 390, H = 780, fotos] = process.argv.slice(2), raiz = path.resolve(import.meta.dirname, '..');
const L = (await import('data:text/javascript;base64,' + fs.readFileSync(raiz + '/js/visita-datos.js').toString('base64'))).VISITAS[cual].partes.flatMap((p) => p.paradas.map((x) => ({ ...x, parte: p.n })));
const T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const s = http.createServer((q, r) => { let f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
await new Promise((ok) => s.listen(0, ok)); const url = `http://localhost:${s.address().port}/`, tactil = +W < 1000;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: tactil, isMobile: tactil, serviceWorkers: 'block' }); await c.route((u) => !['localhost', ''].includes(u.hostname), (r) => r.abort());
await c.addInitScript(() => localStorage.setItem('nuria.instalar', '{"no":true}'));
const p = await c.newPage(), errores = []; p.on('pageerror', (e) => { if (!/addEventListener/.test(e.message)) errores.push(e.message); }); // sin service worker, js/actualizar.js se queja
const titulo = () => p.evaluate(() => { const t = document.querySelector('.vs-carta h2'); return t && t.textContent; });
const cambia = (de) => p.waitForFunction((a) => { const t = document.querySelector('.vs-carta h2'); return t && t.textContent !== a; }, de, { timeout: 15000 });
await p.goto(url + (cual === 'pueblo' ? '#pueblo' : '#inicio')); await p.waitForSelector('.vs-portada', { timeout: 20000 }); let antes = await titulo(), mal = 0; const vistas = new Set();
await p.click('.vs-carta .btn');
for (let n = 1; n <= L.length + 1; n++) {
  await cambia(antes); const t = antes = await titulo(), q = L.find((x) => x.t === t); if (!q) break; vistas.add(t);
  if (q.foco) await p.waitForFunction(() => !document.querySelector('.vs-foco').classList.contains('no'), null, { timeout: 25000 }).catch(() => {});
  await p.waitForTimeout(700); const r = await p.evaluate(() => { const c = document.querySelector('.vs-carta'), a = c.getBoundingClientRect(); return { no: document.querySelector('.vs-foco').classList.contains('no'), fuera: a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight || c.scrollHeight > c.clientHeight + 1 }; });
  const av = [q.foco && r.no ? 'no encuentra ' + JSON.stringify(q.foco) : '', r.fuera ? 'la tarjeta no cabe' : ''].filter(Boolean); if (av.length) mal++; console.log(`${String(n).padStart(2)} ${q.parte} · ${t}${av.length ? '   MAL: ' + av.join(', ') : ''}`);
  if (fotos) await p.screenshot({ path: path.join(fotos, `${cual}-${String(n).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 80 }); await p.click('.vs-pie .btn:last-child');
}
for (const x of L) if (!vistas.has(x.t)) { console.log(`no ha salido: ${x.t}${x.opcional ? ' (solo sale si está en la pantalla)' : '   MAL'}`); if (!x.opcional) mal++; }
if (errores.length) console.log('errores:', [...new Set(errores)]); console.log(mal || errores.length ? `${mal} mal` : 'todo bien'); await b.close(); s.close();
