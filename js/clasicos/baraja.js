// La baraja española de cuarenta cartas, con dibujos propios. Una carta es un número de 0 a 39: palo × 10 + el orden dentro del palo
// (0 a 6, del as al siete; 7, sota; 8, caballo; 9, rey).
export const PALOS = ['oros', 'copas', 'espadas', 'bastos'], COLOR = ['#C98A12', '#C4362C', '#2A62AC', '#3C7F3A'];
export const palo = (c) => (c / 10) | 0, orden = (c) => c % 10, numero = (c) => (c % 10 < 7 ? c % 10 + 1 : c % 10 + 3);
const NOMBRE = ['as', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'sota', 'caballo', 'rey'];
export const nombre = (c) => `${NOMBRE[c % 10]} de ${PALOS[palo(c)]}`;
export const conEl = (c) => `${c % 10 === 7 ? 'la' : 'el'} ${nombre(c)}`; // «la sota de copas», «el tres de oros»

// ---------- Los palos, centrados en 0,0 y de unos 60 de alto ----------
const RAYOS = Array.from({ length: 8 }, (_, k) => `<path d="M0-4.500 3.600-12 0-17.500-3.600-12Z" transform="rotate(${k * 45})"/>`).join('');
const S = [
  `<circle r="29" fill="#9C6207"/><circle r="27" fill="#F4BC35"/><circle r="22.500" fill="none" stroke="#B9780F" stroke-width="1.800"/><circle r="19.500" fill="#FFDD80"/><g fill="#C4362C">${RAYOS}</g><circle r="5" fill="#2F7D4F" stroke="#FFF3CE" stroke-width="1.500"/><path d="M-21-13A25 25 0 0 1-4-24.600" fill="none" stroke="#FFF4CF" stroke-width="3" stroke-linecap="round"/>`,
  '<path d="M-5 8H5V20C7 24 15 25 18 30H-18C-15 25-7 24-5 20Z" fill="#E9A91E" stroke="#8F5A06" stroke-width="1.600" stroke-linejoin="round"/><path d="M-23-25H23C23-4 14 10 0 11-14 10-23-4-23-25Z" fill="#D23B31" stroke="#7E170F" stroke-width="1.800" stroke-linejoin="round"/><path d="M-25-31H25V-22H-25Z" fill="#F4BC35" stroke="#8F5A06" stroke-width="1.600" stroke-linejoin="round"/><path d="M-14-16C-13-6-9 1-4 4" fill="none" stroke="#FF9A8A" stroke-width="3.600" stroke-linecap="round"/><path d="M0-13 4-6 0 1-4-6Z" fill="#F4BC35"/>',
  '<path d="M0-38 6.500-28V11H-6.500V-28Z" fill="#D7E6F6" stroke="#1F4A86" stroke-width="1.800" stroke-linejoin="round"/><path d="M0-34V10" stroke="#7FA6D3" stroke-width="2.200"/><path d="M-17 10H17Q20 14 17 17H-17Q-20 14-17 10Z" fill="#F4BC35" stroke="#8F5A06" stroke-width="1.600"/><path d="M-4 17H4V29H-4Z" fill="#2A62AC" stroke="#143A70" stroke-width="1.600"/><path d="M-4 21H4M-4 25H4" stroke="#8FB6E6" stroke-width="1.400"/><circle cy="33" r="5" fill="#F4BC35" stroke="#8F5A06" stroke-width="1.600"/>',
  '<path d="M10-6C17-9 21-16 20-25 12-24 7-18 6-10Z" fill="#5FA548" stroke="#265A22" stroke-width="1.500" stroke-linejoin="round"/><path d="M8-9 16-20" stroke="#265A22" stroke-width="1.300" stroke-linecap="round"/><path d="M-10 10C-17 9-22 4-23-5-15-5-9 1-7 7Z" fill="#5FA548" stroke="#265A22" stroke-width="1.500" stroke-linejoin="round"/><path d="M-9 6-18-1" stroke="#265A22" stroke-width="1.300" stroke-linecap="round"/><path d="M-4.500 34C-5.500 20-8 8-11-3-15-17-14-28-6-33-1-36 6-36 10-32 16-26 14-14 11-3 8 9 5.500 20 4.500 34Q0 36-4.500 34Z" fill="#B0763B" stroke="#5A3413" stroke-width="1.900" stroke-linejoin="round"/><path d="M-8-24C-9-12-5 6-2 22M5-29C9-18 5-4 3 8" fill="none" stroke="#DDAA68" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="0" cy="-16" rx="4.600" ry="5.400" fill="#F0D0A0" stroke="#5A3413" stroke-width="1.500"/><path d="M-1.800-16a1.800 2.200 0 1 0 3.600 0a1.800 2.200 0 1 0-3.600 0" fill="none" stroke="#5A3413" stroke-width="1"/><ellipse cx="2" cy="6" rx="2.800" ry="3.400" fill="#F0D0A0" stroke="#5A3413" stroke-width="1.300"/>',
];
const signo = (p, x, y, z = 1, giro = 0) => `<g transform="translate(${x} ${y})${giro ? ` rotate(${giro})` : ''} scale(${z})">${S[p]}</g>`;

// ---------- Las figuras ----------
const TELA = [['#D8532F', '#F4BC35', '#8C2C12'], ['#B52B3A', '#F0C75A', '#6E121D'], ['#2F63AE', '#E7C55C', '#163A70'], ['#3E8544', '#E9B93E', '#1F4F26']]; // paño, adorno y sombra de cada palo
const PELO = ['#7A3B17', '#2B1C14', '#C98B2E', '#8A5A2B'], PIEL = '#F6CFA6', SOM = '#DFA675';
const cara = (x, y, z, pelo, { barba, melena } = {}) => `<g transform="translate(${x} ${y}) scale(${z})">
${melena ? `<path d="M-33-8C-40 26-36 44-26 52L26 52C36 44 40 26 33-8 30-34-30-34-33-8Z" fill="${pelo}"/>` : ''}<path d="M-11 24H11V70H-11Z" fill="${SOM}"/>
<path d="M-27-10C-29 18-17 36 0 38 17 36 29 18 27-10 25-34-25-34-27-10Z" fill="${PIEL}"/>
${barba ? `<path d="M-28-2C-31 28-18 58 0 62 18 58 31 28 28-2 24 8 18 13 10 13 4 9-4 9-10 13-18 13-24 8-28-2Z" fill="${barba}"/><path d="M-12 30C-8 42-3 50 0 54 3 50 8 42 12 30" fill="none" stroke="rgb(0 0 0 / .16)" stroke-width="2.200"/><path d="M-10 14Q0 7 10 14 6 21 0 19-6 21-10 14Z" fill="${barba}"/><path d="M-6 20Q0 25 6 20Z" fill="#A8362B"/>` : '<path d="M-8 22Q0 29 8 22" fill="none" stroke="#A8362B" stroke-width="3" stroke-linecap="round"/><circle cx="-17" cy="14" r="5" fill="#F0A184" opacity=".7"/><circle cx="17" cy="14" r="5" fill="#F0A184" opacity=".7"/>'}
<ellipse cx="-11" cy="-2" rx="3.200" ry="4" fill="#2A1A12"/><ellipse cx="11" cy="-2" rx="3.200" ry="4" fill="#2A1A12"/><path d="M-18-11Q-11-15-5-11M5-11Q11-15 18-11" fill="none" stroke="${barba ? '#8d8172' : pelo}" stroke-width="2.800" stroke-linecap="round"/><path d="M0 0 3 11H-2" fill="none" stroke="${SOM}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const mano = (x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})"><path d="M-13-7Q-14-12-8-12H8Q14-12 13-6V6Q12 12 5 12H-6Q-13 12-13 5Z" fill="${PIEL}" stroke="${SOM}" stroke-width="2"/><path d="M-12-3H4M-12 3H4" stroke="${SOM}" stroke-width="1.800"/></g>`;
const ARMAS = [[146, 196, 1.15, 0, 146, 232], [148, 190, 1.2, 0, 148, 224], [150, 166, 1.75, 0, 150, 214], [150, 176, 1.7, 8, 146, 222]]; // dónde lleva cada uno lo suyo, y la mano
function rey(p) {
  const [a, b, c] = TELA[p], [x, y, z, g, mx, my] = ARMAS[p];
  return `<path d="M22 292C22 226 44 192 82 184H118C156 192 178 226 178 292Z" fill="${a}"/><path d="M80 186 66 292H134L120 186Z" fill="${c}"/><path d="M92 190V292M108 190V292" stroke="${b}" stroke-width="4"/><path d="M100 206l7 9-7 9-7-9zM100 238l7 9-7 9-7-9zM100 270l7 9-7 9-7-9z" fill="${b}"/>
<path d="M50 206C66 176 82 170 100 170S134 176 150 206L128 220C120 204 112 198 100 198S80 204 72 220Z" fill="#FFFDF6" stroke="#D9CFB8" stroke-width="2"/>${[[66, 198], [80, 186], [100, 183], [120, 186], [134, 198], [72, 211], [128, 211]].map(([q, r]) => `<path d="M${q} ${r - 4}l2.600 8h-5.200z" fill="#3A3128"/>`).join('')}
${cara(100, 118, 1, '#8d8172', { barba: ['#B9B2A4', '#7A3B17', '#EDE8DC', '#A66A30'][p], melena: false })}
<path d="M66 96C60 118 62 132 66 140L73 108ZM134 96C140 118 138 132 134 140L127 108Z" fill="${['#B9B2A4', '#7A3B17', '#EDE8DC', '#A66A30'][p]}"/>
<path d="M66 98 62 56 81 75 100 42 119 75 138 56 134 98Q100 88 66 98Z" fill="#F4BC35" stroke="#94600A" stroke-width="2.600" stroke-linejoin="round"/><path d="M66 98Q100 88 134 98L133 87Q100 77 67 87Z" fill="${a}" stroke="#94600A" stroke-width="2"/><circle cx="62" cy="54" r="5.200" fill="#FFE8A3" stroke="#94600A" stroke-width="2"/><circle cx="100" cy="40" r="6" fill="#FFE8A3" stroke="#94600A" stroke-width="2"/><circle cx="138" cy="54" r="5.200" fill="#FFE8A3" stroke="#94600A" stroke-width="2"/><path d="M100 60l6 8-6 8-6-8z" fill="#2F7D4F"/>
${signo(p, x, y, z, g)}<path d="M176 262C176 236 168 226 ${mx + 8} ${my - 6}L${mx - 12} ${my + 12}C152 246 154 262 154 284Z" fill="${a}" stroke="${c}" stroke-width="2"/>${mano(mx, my)}`;
}
function sota(p) {
  const [a, b, c] = TELA[p], [x, y, z, g, mx, my] = ARMAS[p], h = PELO[p];
  return `${cara(94, 124, 1.02, h, { melena: true })}
<path d="M30 292C30 232 48 200 78 190Q94 200 110 190C142 200 160 232 160 292Z" fill="${a}"/><path d="M78 190Q94 202 110 190L104 292H84Z" fill="#FFF7E4"/><path d="M84 212 104 224M104 212 84 224M84 236 104 248M104 236 84 248M84 260 104 272M104 260 84 272" stroke="${c}" stroke-width="2.600" stroke-linecap="round"/><path d="M74 189Q94 206 114 189L118 198Q94 218 70 198Z" fill="${b}" stroke="${c}" stroke-width="1.800"/>
<path d="M36 262C34 232 44 208 60 206 72 208 74 226 68 246 62 262 46 270 36 262Z" fill="${b}" stroke="${c}" stroke-width="2"/><path d="M46 216Q42 236 46 260M58 211Q56 234 58 258" stroke="${c}" stroke-width="2.200" fill="none"/>
<path d="M58 98C48 74 66 54 98 54 132 54 148 74 138 96 116 84 82 84 58 98Z" fill="${a}" stroke="${c}" stroke-width="2.400" stroke-linejoin="round"/><path d="M58 99Q96 80 138 97L136 107Q96 91 61 108Z" fill="${b}" stroke="${c}" stroke-width="1.800"/><path d="M128 76C140 46 162 40 172 46 168 66 152 80 130 86Z" fill="#FFF7E4" stroke="${c}" stroke-width="1.800"/><path d="M132 80C144 64 156 54 168 49" stroke="${c}" stroke-width="1.600" fill="none"/>
${signo(p, x, y, z, g)}<path d="M170 274C172 244 164 232 ${mx + 8} ${my - 6}L${mx - 12} ${my + 11}C146 246 148 264 146 288Z" fill="${a}" stroke="${c}" stroke-width="2"/>${mano(mx, my)}`;
}
function caballo(p) {
  const [a, b, c] = TELA[p], P = [['#F3EDE0', '#CFC4AE', '#A8977A'], ['#6B4028', '#4A2817', '#2B150A'], ['#E9E4DA', '#C3BAAA', '#7C7366'], ['#A86A36', '#7F4A20', '#43230C']][p], h = PELO[(p + 1) % 4];
  return `${cara(128, 96, .74, h, { melena: true })}<path d="M88 292C84 214 98 160 116 146H142C166 156 176 210 176 292Z" fill="${a}"/><path d="M114 147Q128 160 143 147L148 156Q128 174 109 156Z" fill="${b}" stroke="${c}" stroke-width="1.600"/><path d="M128 172V230" stroke="${b}" stroke-width="5"/><circle cx="128" cy="180" r="4" fill="${c}"/><circle cx="128" cy="198" r="4" fill="${c}"/><circle cx="128" cy="216" r="4" fill="${c}"/>
<path d="M102 78C98 54 112 42 130 42 150 42 160 56 155 78 138 70 118 70 102 78Z" fill="${a}" stroke="${c}" stroke-width="2.200"/><path d="M98 80Q128 64 160 80L158 88Q128 74 101 88Z" fill="${b}" stroke="${c}" stroke-width="1.600"/><path d="M106 62C92 44 78 44 72 50 78 66 90 72 104 72Z" fill="#FFF7E4" stroke="${c}" stroke-width="1.600"/>
<path d="M112 292C122 250 116 212 92 188 84 172 74 162 66 158L68 138 56 154C44 160 40 172 38 184L24 226C20 240 30 252 44 250L60 240C66 246 66 262 58 292Z" fill="${P[0]}" stroke="${P[2]}" stroke-width="2.600" stroke-linejoin="round"/><path d="M68 140C94 152 122 190 124 232 126 256 122 278 118 292H104C114 252 108 214 88 190 78 174 70 164 62 158Z" fill="${P[2]}"/><path d="M74 158C94 172 110 200 112 236" fill="none" stroke="${P[1]}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="62" cy="177" rx="5.200" ry="4.600" fill="#1D120B"/><circle cx="60.500" cy="175.400" r="1.600" fill="#fff"/><ellipse cx="31" cy="236" rx="3" ry="4" fill="${P[2]}" transform="rotate(20 31 236)"/><path d="M27 246Q36 246 42 242" fill="none" stroke="${P[2]}" stroke-width="2.200" stroke-linecap="round"/><path d="M37 186 66 197M31 214 54 226M66 194 52 228M54 226C72 252 92 258 112 250" fill="none" stroke="${b}" stroke-width="5" stroke-linecap="round"/><circle cx="53" cy="226" r="5" fill="${c}" stroke="${b}" stroke-width="2"/><circle cx="67" cy="197" r="5" fill="${c}" stroke="${b}" stroke-width="2"/>
${signo(p, 153, p > 1 ? 172 : 182, [1.05, 1.05, 1.5, 1.45][p], p === 3 ? 6 : 0)}<path d="M172 272C176 242 168 224 158 212L140 226C150 238 152 252 146 272Z" fill="${a}" stroke="${c}" stroke-width="2"/>${mano(151, 218, .9)}`;
}

// ---------- La carta ----------
const A = 200, L = 310, X0 = 69, X1 = 131, fila = (y) => [[X0, y], [X1, y]];
const SITIOS = { 1: [[100, 155]], 2: [[100, 88], [100, 222]], 3: [[100, 72], [100, 155], [100, 238]], 4: [...fila(98), ...fila(212)], 5: [...fila(90), [100, 155], ...fila(220)], 6: [...fila(86), ...fila(155), ...fila(224)], 7: [...fila(84), [100, 120], ...fila(156), ...fila(228)] };
const TAM = { 1: 2.5, 2: 1.5, 3: 1.18, 4: 1.16, 5: 1.02, 6: .98, 7: .9 }, LARGO = { 1: 2.9, 2: 1.55, 3: 1.05, 4: 1.25, 5: .95, 6: .92, 7: .86 };
// La pinta: el marco se corta una vez en copas, dos en espadas y tres en bastos, para saber el palo viendo solo el borde
function marcoDe(p) {
  const x0 = 13, x1 = A - 13, y0 = 13, y1 = L - 13, r = 9, c = COLOR[p], cortes = { 0: [], 1: [100], 2: [82, 118], 3: [70, 100, 130] }[p], h = (y, d) => { let s = '', x = x0 + r; for (const k of cortes) { s += `M${x} ${y}H${k - 6}`; x = k + 6; } return s + `M${x} ${y}H${x1 - r}`; };
  return `<path d="${h(y0)}${h(y1)}M${x0} ${y0 + r}V${y1 - r}M${x1} ${y0 + r}V${y1 - r}M${x0} ${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}M${x1 - r} ${y0}Q${x1} ${y0} ${x1} ${y0 + r}M${x0} ${y1 - r}Q${x0} ${y1} ${x0 + r} ${y1}M${x1 - r} ${y1}Q${x1} ${y1} ${x1} ${y1 - r}" fill="none" stroke="${c}" stroke-width="2.600"/>`;
}
const indice = (c) => { const n = numero(c), t = `<text x="${n > 9 ? 35 : 32}" y="52" text-anchor="middle" class="ba-n" fill="${COLOR[palo(c)]}"${n > 9 ? ' textLength="34" lengthAdjust="spacingAndGlyphs"' : ''}>${n}</text>`; return `<rect x="8" y="8" width="48" height="50" rx="8" fill="#FFFCF3"/>${t}<g transform="rotate(180 100 155)"><rect x="8" y="8" width="48" height="50" rx="8" fill="#FFFCF3"/>${t}</g>`; };
const HECHAS = {};
export function carta(c) {
  if (HECHAS[c]) return HECHAS[c]; const p = palo(c), n = numero(c);
  const dentro = n > 9 ? `<svg x="16" y="16" width="168" height="278" viewBox="16 16 168 278">${[sota, caballo, rey][n - 10](p)}</svg>` : SITIOS[n].map(([x, y]) => signo(p, x, y, (p > 1 ? LARGO : TAM)[n])).join('');
  return (HECHAS[c] = `<svg class="ba-c" viewBox="0 0 ${A} ${L}" aria-hidden="true"><rect x="1" y="1" width="${A - 2}" height="${L - 2}" rx="17" fill="#FFFCF3" stroke="#CDBF9F" stroke-width="2"/>${dentro}${marcoDe(p)}${indice(c)}</svg>`);
}
// La misma, para verla muy pequeña: el número y el palo, bien grandes
export function mini(c) { const p = palo(c), n = numero(c); return `<svg class="ba-c" viewBox="0 0 100 142" aria-hidden="true"><rect x="1" y="1" width="98" height="140" rx="11" fill="#FFFCF3" stroke="#CDBF9F" stroke-width="2"/><text x="50" y="58" text-anchor="middle" class="ba-m" fill="${COLOR[p]}"${n > 9 ? ' textLength="66" lengthAdjust="spacingAndGlyphs"' : ''}>${n}</text>${signo(p, 50, 98, p > 1 ? .95 : 1.1)}</svg>`; }
// Solo el dibujo de un palo
export const simbolo = (p) => `<svg class="ba-s" viewBox="0 0 100 100" aria-hidden="true">${signo(p, 50, 50, p > 1 ? 1.05 : 1.45)}</svg>`;
// El revés: azulejo verde con estrellas
const estrella = (x, y, z) => `<g transform="translate(${x} ${y}) scale(${z})"><rect x="-10" y="-10" width="20" height="20" fill="#F0C75A"/><rect x="-10" y="-10" width="20" height="20" transform="rotate(45)" fill="#F0C75A"/><circle r="6.500" fill="#0E5A3C"/><circle r="2.600" fill="#FFFCF3"/></g>`;
export const DORSO = `<svg class="ba-c" viewBox="0 0 ${A} ${L}" aria-hidden="true"><rect x="1" y="1" width="${A - 2}" height="${L - 2}" rx="17" fill="#FFFCF3" stroke="#CDBF9F" stroke-width="2"/><rect x="11" y="11" width="${A - 22}" height="${L - 22}" rx="11" fill="#0E5A3C"/><rect x="17" y="17" width="${A - 34}" height="${L - 34}" rx="7" fill="none" stroke="#F0C75A" stroke-width="2"/>${Array.from({ length: 15 }, (_, k) => { const x = 50 + (k % 3) * 50, y = 51 + ((k / 3) | 0) * 52; return estrella(x, y, .92) + (k % 3 < 2 && k < 12 ? `<path d="M${x + 25} ${y + 14}l9 12-9 12-9-12z" fill="#7FC7A0"/>` : ''); }).join('')}</svg>`;
