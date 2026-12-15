// Mi pueblo: un pueblo de la sierra, inspirado en Guadalcanal, que crece con las partidas.
// Se gana plata con cada reto; nunca se pierde nada y no hay que «cuidarlo» a diario.
import { h, tap, toast, $ } from './ui.js';
import { get, set } from './store.js';
import { dayKey } from './util.js';

const W = 6, H = 8;
const roof = '#B5562E', wall = '#FBFAF6', wallSh = '#E9E3D6', stone = '#D8C7A4', green = '#4F6B3A', leaf = '#6E8B4E', olive = '#8C9A6B', water = '#6FA3B5';
const base = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="88" rx="40" ry="7" fill="rgba(60,50,30,.16)"/>${inner}</svg>`;
const tree = (x, y, s, c = leaf) => `<rect x="${x - 2 * s}" y="${y}" width="${4 * s}" height="${12 * s}" fill="#7A5A3A"/><circle cx="${x}" cy="${y - 2 * s}" r="${11 * s}" fill="${c}"/>`;
const ART = {
  casa: base(`<path d="M22 50h56v36H22z" fill="${wall}"/><path d="M22 50h56v4H22z" fill="${wallSh}"/><path d="M16 52L50 28l34 24z" fill="${roof}"/><rect x="44" y="64" width="12" height="22" rx="1" fill="#5A3E2B"/><rect x="28" y="60" width="10" height="10" fill="#2F4F3A"/><rect x="62" y="60" width="10" height="10" fill="#2F4F3A"/>`),
  casona: base(`<path d="M10 46h80v40H10z" fill="${wall}"/><path d="M6 48L22 32h56l16 16z" fill="${roof}"/><rect x="45" y="62" width="10" height="24" fill="#5A3E2B"/><g fill="#2F4F3A"><rect x="18" y="56" width="10" height="12"/><rect x="72" y="56" width="10" height="12"/><rect x="31" y="56" width="9" height="12"/><rect x="60" y="56" width="9" height="12"/></g><path d="M40 55h20" stroke="#3A3A3A" stroke-width="2"/><path d="M41 55v-4M47 55v-4M53 55v-4M59 55v-4" stroke="#3A3A3A" stroke-width="1.4"/>`),
  iglesia: base(`<path d="M14 52h46v34H14z" fill="${wall}"/><path d="M10 54L37 38l27 16z" fill="${roof}"/><path d="M62 22h22v64H62z" fill="${stone}"/><path d="M60 22l13-12 13 12z" fill="${roof}"/><rect x="68" y="30" width="10" height="12" rx="5" fill="#5A4A32"/><circle cx="73" cy="38" r="3" fill="#C9A227"/><path d="M30 86V70a7 7 0 0 1 14 0v16z" fill="#5A3E2B"/><circle cx="37" cy="61" r="4" fill="#C9D6DC"/>`),
  ermita: base(`<path d="M24 54h52v32H24z" fill="${wall}"/><path d="M20 56L50 38l30 18z" fill="${roof}"/><path d="M43 38V22h14v16" fill="${wall}"/><path d="M43 22l7-6 7 6z" fill="${wall}"/><rect x="47" y="25" width="6" height="8" rx="3" fill="#5A4A32"/><path d="M44 86V72a6 6 0 0 1 12 0v14z" fill="#5A3E2B"/>`),
  plaza: base(`<circle cx="50" cy="62" r="34" fill="#E6D8B8"/><circle cx="50" cy="62" r="34" fill="none" stroke="${stone}" stroke-width="3"/><path d="M50 30v64M16 62h68" stroke="#D6C59E" stroke-width="2"/>${tree(50, 56, 1.05, green)}<rect x="22" y="76" width="14" height="4" rx="1" fill="#7A5A3A"/><rect x="64" y="76" width="14" height="4" rx="1" fill="#7A5A3A"/>`),
  fuente: base(`<ellipse cx="50" cy="72" rx="32" ry="12" fill="${stone}"/><ellipse cx="50" cy="70" rx="26" ry="8" fill="${water}"/><rect x="46" y="44" width="8" height="26" fill="${stone}"/><ellipse cx="50" cy="44" rx="12" ry="4" fill="${stone}"/><path d="M50 38c-6 4-8 8-10 14M50 38c6 4 8 8 10 14" stroke="${water}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  olivar: base(`<rect x="8" y="58" width="84" height="28" rx="4" fill="#CDB98C"/><path d="M8 68h84M8 78h84" stroke="#BFA878" stroke-width="2"/>${tree(28, 54, 0.9, olive)}${tree(72, 54, 0.9, olive)}${tree(50, 66, 0.9, olive)}`),
  vinedo: base(`<rect x="8" y="52" width="84" height="34" rx="4" fill="#CDB98C"/>${[60, 70, 80].map((y) => `<path d="M14 ${y}h72" stroke="#7A5A3A" stroke-width="1.5"/>${[18, 30, 42, 54, 66, 78].map((x) => `<circle cx="${x}" cy="${y - 3}" r="4" fill="${leaf}"/><circle cx="${x + 2}" cy="${y}" r="1.8" fill="#6B3A63"/>`).join('')}`).join('')}`),
  huerto: base(`<rect x="10" y="54" width="80" height="32" rx="3" fill="#B89B6A"/>${[62, 72, 82].map((y) => [20, 34, 48, 62, 76].map((x) => `<path d="M${x} ${y}c-4-6 0-9 0-9s4 3 0 9z" fill="#5F8A3A"/>`).join('')).join('')}<path d="M10 54h80" stroke="#7A5A3A" stroke-width="2"/><path d="M14 54v-6M30 54v-6M46 54v-6M62 54v-6M78 54v-6" stroke="#7A5A3A" stroke-width="2"/>`),
  encina: base(`${tree(50, 58, 1.6, green)}`),
  horno: base(`<path d="M20 52h60v34H20z" fill="${wall}"/><path d="M16 54L50 34l34 20z" fill="${roof}"/><rect x="62" y="28" width="9" height="18" fill="${stone}"/><path d="M66 24c-4-4 4-6 0-10" stroke="#BDB6A8" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 86V70a14 14 0 0 1 28 0v16z" fill="#3B2B20"/><path d="M42 80h16" stroke="#C8641B" stroke-width="4" stroke-linecap="round"/>`),
  almazara: base(`<path d="M12 50h52v36H12z" fill="${wall}"/><path d="M8 52L38 34l30 18z" fill="${roof}"/><rect x="30" y="64" width="12" height="22" fill="#5A3E2B"/><circle cx="76" cy="70" r="16" fill="${stone}"/><circle cx="76" cy="70" r="5" fill="#9C8B66"/><path d="M76 54v32M60 70h32" stroke="#9C8B66" stroke-width="2"/>`),
  escuela: base(`<path d="M14 50h72v36H14z" fill="${wall}"/><path d="M10 52L50 30l40 22z" fill="${roof}"/><circle cx="50" cy="44" r="6" fill="#fff" stroke="#3A3A3A" stroke-width="1.5"/><path d="M50 41v3l2 2" stroke="#3A3A3A" stroke-width="1.2" fill="none"/><g fill="#2F4F3A"><rect x="22" y="58" width="10" height="12"/><rect x="68" y="58" width="10" height="12"/></g><rect x="44" y="62" width="12" height="24" fill="#5A3E2B"/>`),
  mercado: base(`<path d="M12 56h76v30H12z" fill="${wall}"/><path d="M8 56h84l-6-14H14z" fill="#0B5D3B"/><path d="M22 42l-4 14M36 42l-2 14M50 42v14M64 42l2 14M78 42l4 14" stroke="#fff" stroke-width="4"/><g fill="#C8641B"><circle cx="26" cy="68" r="4"/><circle cx="36" cy="68" r="4"/></g><g fill="#7A9A3A"><circle cx="62" cy="68" r="4"/><circle cx="72" cy="68" r="4"/></g><path d="M16 74h68" stroke="#7A5A3A" stroke-width="3"/>`),
  torre: base(`<path d="M38 26h24v60H38z" fill="${stone}"/><path d="M36 26h28v6H36z" fill="#C9B48A"/><rect x="45" y="40" width="10" height="14" rx="5" fill="#5A4A32"/><ellipse cx="50" cy="22" rx="14" ry="5" fill="#8A6A44"/><path d="M44 20c2-8 10-10 14-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M57 14l6-2" stroke="#C8641B" stroke-width="2"/><circle cx="56" cy="14" r="2.4" fill="#fff"/>`),
  caseta: base(`<path d="M14 54h72v32H14z" fill="${wall}"/>${[14, 26, 38, 50, 62, 74].map((x, i) => `<path d="M${x} 54l6-18h12l-6 18z" fill="${i % 2 ? '#0B5D3B' : '#fff'}"/>`).join('')}<path d="M10 36h80" stroke="#0B5D3B" stroke-width="3"/><circle cx="32" cy="66" r="5" fill="#C9A227"/><circle cx="68" cy="66" r="5" fill="#A8443A"/>`),
};
// Catálogo: coste en plata, vecinos que aporta, vecinos necesarios para desbloquear, cosecha diaria, máximo
export const BUILD = [
  { id: 'casa', name: 'Casa encalada', cost: 5, pop: 4, need: 0, desc: 'Paredes blancas y tejas de barro. Cada casa trae cuatro vecinos.' },
  { id: 'encina', name: 'Encina', cost: 2, pop: 0, need: 0, desc: 'Sombra y bellotas, como en la dehesa.' },
  { id: 'huerto', name: 'Huerto', cost: 4, pop: 0, need: 0, crop: 1, desc: 'Da una pequeña cosecha cada día.' },
  { id: 'olivar', name: 'Olivar', cost: 6, pop: 0, need: 4, crop: 2, desc: 'Olivos en hileras. Cosecha diaria.' },
  { id: 'fuente', name: 'Fuente', cost: 8, pop: 1, need: 8, desc: 'Agua fresca de la sierra.' },
  { id: 'vinedo', name: 'Viñedo', cost: 6, pop: 0, need: 8, crop: 2, desc: 'Cepas para la vendimia. Cosecha diaria.' },
  { id: 'horno', name: 'Horno de pan', cost: 10, pop: 2, need: 12, crop: 2, desc: 'Pan recién hecho cada mañana.' },
  { id: 'plaza', name: 'Plaza', cost: 12, pop: 2, need: 12, max: 1, desc: 'El corazón del pueblo, con su árbol y sus bancos.' },
  { id: 'casona', name: 'Casa señorial', cost: 12, pop: 8, need: 16, desc: 'Casona con balcón de forja. Ocho vecinos.' },
  { id: 'ermita', name: 'Ermita', cost: 18, pop: 2, need: 16, max: 1, desc: 'Pequeña y blanca, en las afueras.' },
  { id: 'almazara', name: 'Almazara', cost: 14, pop: 3, need: 20, crop: 3, desc: 'Molino de aceite. Cosecha diaria.' },
  { id: 'iglesia', name: 'Iglesia', cost: 30, pop: 4, need: 24, max: 1, desc: 'Con su torre de campanas.' },
  { id: 'escuela', name: 'Escuela', cost: 16, pop: 3, need: 28, max: 1, desc: 'Para los niños del pueblo.' },
  { id: 'caseta', name: 'Caseta de feria', cost: 15, pop: 0, need: 32, desc: 'Para la feria de verano.' },
  { id: 'mercado', name: 'Mercado', cost: 20, pop: 4, need: 36, max: 1, crop: 3, desc: 'Puestos de fruta y verdura.' },
  { id: 'torre', name: 'Torre con cigüeñas', cost: 22, pop: 0, need: 44, max: 1, desc: 'Las cigüeñas vuelven cada primavera.' },
];
const byId = Object.fromEntries(BUILD.map((b) => [b.id, b]));
export const COIN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#C9CDD2"/><circle cx="12" cy="12" r="7" fill="none" stroke="#9AA1A8" stroke-width="1.6"/><path d="M9 12h6M12 9v6" stroke="#8A9096" stroke-width="1.6" stroke-linecap="round"/></svg>';

export function town() {
  const t = get('pueblo', null);
  if (t && Array.isArray(t.grid) && t.grid.length === W * H) { t.grid = t.grid.map((c) => (c && byId[c.b] ? c : null)); return t; }
  const g = Array(W * H).fill(null);
  g[2 * W + 2] = { b: 'casa' }; g[5 * W + 4] = { b: 'encina' };
  const nt = { plata: 6, total: 0, grid: g, harvest: '' };
  set('pueblo', nt);
  return nt;
}
const saveTown = (t) => set('pueblo', t);
export const population = (t) => t.grid.reduce((a, c) => a + (c ? byId[c.b].pop : 0), 0);
export const townTitle = (p) => (p < 8 ? 'Cortijo' : p < 20 ? 'Aldea' : p < 40 ? 'Villa' : p < 80 ? 'Pueblo' : 'Pueblo con encanto');
const cropOf = (t) => t.grid.reduce((a, c) => a + (c ? byId[c.b].crop || 0 : 0), 0);

// Plata ganada con un reto (siempre se gana algo)
export function reward(score, bonus = 0) {
  const t = town();
  const n = (score >= 0.85 ? 3 : score >= 0.6 ? 2 : 1) + bonus;
  t.plata += n; t.total += n;
  saveTown(t);
  return n;
}
export function addPlata(n) { const t = town(); t.plata += n; t.total += n; saveTown(t); }

export function townCard(go) {
  const t = town(); const p = population(t);
  const b = h('button', { class: 'card towncard', type: 'button' },
    h('div', { class: 'tc-art', html: SIERRA + ['iglesia', 'casa', 'casa', 'olivar'].map((k) => `<span>${ART[k]}</span>`).join('') }),
    h('div', { class: 'tc-txt' }, h('h2', {}, 'Tu pueblo'), h('div', { class: 'sub' }, `${townTitle(p)} · ${p} vecinos`), h('div', { class: 'coins', html: `${COIN}<b>${t.plata}</b> monedas de plata` })));
  tap(b, () => go('pueblo'));
  return b;
}
const SIERRA = '<svg class="sierra" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V38l30-14 22 10 30-24 26 16 24-12 30 20 26-14 34 18 28-12 30 14 20-6v46z" fill="#C9D3C0"/><path d="M0 60V46l40-10 30 8 36-16 30 12 28-8 36 14 30-10 40 12 30-6v18z" fill="#A9B99B"/></svg>';

export function townScreen(app, back) {
  const t = town();
  const p = population(t);
  const today = dayKey();
  app.append(h('div', { class: 'top' }, back));
  const coins = h('div', { class: 'coins big', html: `${COIN}<b>${t.plata}</b>` });
  app.append(h('div', { class: 'townhead' }, h('div', {}, h('h1', { class: 'pagetitle' }, 'Tu pueblo'), h('div', { class: 'muted' }, `${townTitle(p)} · ${p} vecinos`)), coins));
  const map = h('div', { class: 'townmap' });
  map.insertAdjacentHTML('afterbegin', SIERRA);
  const grid = h('div', { class: 'tgrid', style: { gridTemplateColumns: `repeat(${W},1fr)` } });
  t.grid.forEach((c, i) => {
    const cell = h('button', { class: 'tcell' + (c ? ' built' : ''), type: 'button', 'aria-label': c ? byId[c.b].name : 'Solar libre' });
    if (c) cell.innerHTML = ART[c.b];
    tap(cell, () => (c ? info(i) : catalog(i)), 150);
    grid.append(cell);
  });
  map.append(grid);
  app.append(map);
  const crop = cropOf(t);
  if (crop && t.harvest !== today) {
    const hb = h('button', { class: 'btn', type: 'button' }, `Recoger la cosecha de hoy (+${crop})`);
    tap(hb, () => { const x = town(); x.plata += crop; x.total += crop; x.harvest = today; saveTown(x); toast(`+${crop} monedas de plata`); rerender(); });
    app.append(hb);
  } else if (crop) app.append(h('p', { class: 'note center' }, 'La cosecha de hoy ya está recogida. Mañana habrá más.'));
  app.append(h('p', { class: 'note' }, 'Ganas monedas de plata con cada reto: 3 si sale muy bien, 2 si sale bien y 1 siempre. Toca un solar libre para construir. Aquí nada se estropea ni se pierde.'));
  const rerender = () => { app.innerHTML = ''; townScreen(app, back); };
  const sheet = (box) => { const sh = $('#sheet'); sh.innerHTML = ''; sh.append(box); sh.hidden = false; };
  const close = () => { const sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; };
  function catalog(i) {
    const x = town(); const pop = population(x);
    const list = h('div', { class: 'blist' });
    for (const b of BUILD) {
      const have = x.grid.filter((c) => c && c.b === b.id).length;
      const locked = pop < b.need, full = b.max && have >= b.max, poor = x.plata < b.cost;
      const row = h('button', { class: 'brow' + (locked || full || poor ? ' off' : ''), type: 'button' },
        h('span', { class: 'bart', html: ART[b.id] }),
        h('span', { class: 'btxt' }, h('b', {}, b.name), h('small', {}, locked ? `Se desbloquea con ${b.need} vecinos` : full ? 'Ya tienes una' : b.desc)),
        h('span', { class: 'bcost', html: `${COIN}${b.cost}` }));
      tap(row, () => {
        if (locked) { toast(`Necesitas ${b.need} vecinos.`); return; }
        if (full) { toast('Solo puede haber una.'); return; }
        if (poor) { toast(`Te faltan ${b.cost - x.plata} monedas. Juega un poco más y vuelve.`); return; }
        x.plata -= b.cost; x.grid[i] = { b: b.id, d: dayKey() }; saveTown(x); close(); rerender();
        toast(`${b.name}: ¡construida!`);
      });
      list.append(row);
    }
    const cancel = h('button', { class: 'btn ghost mt', type: 'button' }, 'Cerrar'); tap(cancel, close);
    sheet(h('div', { class: 'in town-sheet' }, h('h3', {}, '¿Qué quieres construir?'), h('p', { class: 'note', html: `Tienes ${COIN} <b>${x.plata}</b> monedas.` }), list, cancel));
  }
  function info(i) {
    const x = town(); const c = x.grid[i]; const b = byId[c.b];
    const rm = h('button', { class: 'btn ghost', type: 'button' }, `Quitar (te devuelvo ${b.cost} monedas)`);
    tap(rm, () => { const y = town(); y.grid[i] = null; y.plata += b.cost; saveTown(y); close(); rerender(); });
    const ok = h('button', { class: 'btn mt', type: 'button' }, 'Cerrar'); tap(ok, close);
    sheet(h('div', { class: 'in town-sheet' }, h('div', { class: 'binfo', html: ART[b.id] }), h('h3', {}, b.name), h('p', { class: 'ex' }, b.desc + (b.pop ? ` Aporta ${b.pop} vecinos.` : '') + (b.crop ? ` Cosecha: ${b.crop} al día.` : '')), rm, ok));
  }
}
