// Junta la muestra de «Ferrocarriles del Sur» en un solo HTML: node tools/vias/muestra.mjs salida.html [carpeta con esbuild instalado]
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const raiz = path.resolve(import.meta.dirname, '../..'), [sal, es = raiz] = process.argv.slice(2), esbuild = createRequire(path.resolve(es) + '/')('esbuild');
const lee = (f) => fs.readFileSync(path.join(raiz, f), 'utf8'), datos = (f, t) => `data:${t};base64,${fs.readFileSync(path.join(raiz, f)).toString('base64')}`;
// Sin monedas: lo que el núcleo pide a js/monedas.js no hace nada
const SIN = 'export const duelWorth = () => 0, lengthFor = () => ({ name: "" }), earnDuel = () => ({ n: 0, base: 0 }), rewardBox = () => "", rain = () => 0, coinsTxt = () => "", plusTxt = () => "";';
const sinMonedas = { name: 'sin-monedas', setup(b) { b.onResolve({ filter: /\/monedas\.js$/ }, () => ({ path: 'monedas', namespace: 'sin' })); b.onLoad({ filter: /.*/, namespace: 'sin' }, () => ({ contents: SIN })); } };
let js = (await esbuild.build({ entryPoints: [path.join(raiz, 'tools/vias/muestra.js')], bundle: true, format: 'iife', target: 'es2022', write: false, charset: 'utf8', plugins: [sinMonedas] })).outputFiles[0].text;
js = js.replace(/"vias\/relieve\.webp"|vias\/relieve\.webp/g, () => datos('vias/relieve.webp', 'image/webp')).replace(/<\/script/gi, '<\\/script');
let css = ['temas', 'app', 'progreso', 'encargos', 'duelo', 'juegos', 'ancho', 'clasicos', 'vias'].map((f) => lee(`css/${f}.css`)).join('\n');
css = css.replace(/@font-face\s*\{[^}]*\}/g, (m) => (/figtree-latin\.|fraunces-latin\./.test(m) ? m : '')).replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (m, f) => `url(${datos(f, 'font/woff2')})`).replace(/url\(\.\.\/(icons\/[^)]+\.webp)\)/g, (m, f) => `url(${datos(f, 'image/webp')})`);
css += '\n.mu-cab .bt{padding-left:4px}\n';
fs.writeFileSync(sal, `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<title>Ferrocarriles del Sur</title>
<meta name="claude:search" content="Juego de mesa de trenes de vapor sobre un mapa de Andalucía y Extremadura. Se cogen cartas de vagones, se tienden vías entre estaciones y se cumplen encargos secretos, contra uno a tres rivales automáticos o con otras personas en el mismo aparato.">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<style>${css}</style></head><body>
<div id="app" aria-live="polite"></div><div id="sheet" class="sheet" hidden></div><div id="toast" class="toast" hidden></div>
<script>${js}</script></body></html>
`);
console.log(sal, Math.round(fs.statSync(sal).size / 1024) + ' KB');
