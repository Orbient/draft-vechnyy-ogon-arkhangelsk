// Рисунок памятника для конструктора. Чистые функции: строка SVG из выбранных параметров.
// Одна и та же функция рисует камень на сервере (вид без скрипта) и в браузере.

export type Kind = 'single' | 'family';
export type Shape = 'rock' | 'straight' | 'arch' | 'wave' | 'slant';
export type Stone = 'black' | 'grey' | 'red';
export type Photo = 'bw' | 'color' | 'none';
export type State = {
  kind: Kind; shape: Shape; stone: Stone; height: '80' | '100' | '120';
  photo: Photo; font: 'sans' | 'serif'; color: 'silver' | 'gold';
  symbol: 'none' | 'cross' | 'branch' | 'candle';
  tile: boolean; bed: boolean; vase: boolean; lamp: boolean; fence: boolean; install: boolean;
  fio: string; from: string; to: string; fio2: string; from2: string; to2: string; epi: string;
};

export const defaults: State = {
  kind: 'single', shape: 'rock', stone: 'black', height: '100', photo: 'bw', font: 'sans', color: 'silver', symbol: 'none',
  tile: true, bed: true, vase: true, lamp: false, fence: false, install: true,
  fio: '', from: '', to: '', fio2: '', from2: '', to2: '', epi: '',
};

export const shapes: { id: Shape; name: string }[] = [
  { id: 'rock', name: 'Колотая' }, { id: 'straight', name: 'Прямая' }, { id: 'arch', name: 'Арка' },
  { id: 'wave', name: 'Волна' }, { id: 'slant', name: 'Скос' },
];
export const stones: { id: Stone; name: string; side: string }[] = [
  { id: 'black', name: 'Чёрный', side: '#090909' },
  { id: 'grey', name: 'Серый', side: '#34332f' },
  { id: 'red', name: 'Красный', side: '#241310' },
];

const f = (n: number) => +n.toFixed(1);
const ROCK_TOP = [0.09, 0.02, 0.07, 0.11, 0.04, 0, 0.08, 0.03, 0.1, 0.05, 0.12, 0.02, 0.07, 0.04, 0.1];
const ROCK_SIDE = [0.03, -0.015, 0.04, 0.005, -0.02, 0.035, -0.01, 0.025, 0, 0.03, -0.012];

// Контур стелы по краям x0..x1, верху t и низу b. Изгибы считаются от узкой стелы, чтобы широкая не теряла высоту.
export function shapePath(s: Shape, x0: number, x1: number, t: number, b: number) {
  const w = x1 - x0, c = Math.min(w, 190);
  switch (s) {
    case 'rock': {
      const n = ROCK_SIDE.length + 1;
      let p = `M${x0} ${b}`;
      ROCK_SIDE.forEach((j, i) => { p += `L${f(x0 + j * c)} ${f(b - ((b - t) * (i + 1)) / n)}`; });
      ROCK_TOP.forEach((j, i) => { p += `L${f(x0 + (w * i) / (ROCK_TOP.length - 1))} ${f(t + j * c)}`; });
      [...ROCK_SIDE].reverse().forEach((j, i) => { p += `L${f(x1 - j * c)} ${f(t + ((b - t) * (i + 1)) / n)}`; });
      return `${p}L${x1} ${b}Z`;
    }
    case 'arch': return `M${x0} ${b}V${f(t + 0.3 * c)}C${x0} ${f(t - 0.1 * c)} ${x1} ${f(t - 0.1 * c)} ${x1} ${f(t + 0.3 * c)}V${b}Z`;
    case 'wave': return `M${x0} ${b}V${f(t + 0.05 * c)}C${f(x0 + 0.35 * w)} ${f(t - 0.08 * c)} ${f(x0 + 0.6 * w)} ${f(t + 0.2 * c)} ${x1} ${f(t + 0.02 * c)}V${b}Z`;
    case 'slant': return `M${x0} ${b}V${f(t + 0.16 * c)}L${x1} ${t}V${b}Z`;
    default: return `M${x0} ${b}V${t}H${x1}V${b}Z`;
  }
}

const B = 416, CX = 200;
const GEO = { single: { x0: 112, x1: 292 }, family: { x0: 72, x1: 328 } } as const;
const HEIGHT = { '80': 236, '100': 276, '120': 316 } as const;
const TOP_OFF: Record<Shape, number> = { rock: 0.1, straight: 0.06, arch: 0.12, wave: 0.14, slant: 0.2 };
const INK = { silver: '#dedbd4', gold: '#d2b06a' };
const FONT = { serif: "Georgia, 'Times New Roman', serif", sans: 'JostV, Futura, system-ui, sans-serif' };

// Мраморная крошка: россыпь камешков разного тона, одна и та же при каждой отрисовке
const CHIPS = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const tones = ['#e6e2da', '#cfcac0', '#b3ada2', '#f2efe9', '#9c968b'];
  return Array.from({ length: 70 }, () => `<ellipse cx="${(rnd() * 48).toFixed(1)}" cy="${(rnd() * 30).toFixed(1)}" rx="${(0.9 + rnd() * 1.3).toFixed(1)}" ry="${(0.7 + rnd() * 0.9).toFixed(1)}" fill="${tones[Math.floor(rnd() * tones.length)]}"/>`).join('');
})();

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Где что стоит на камне. Места под строки зарезервированы, поэтому при наборе ничего не прыгает.
export function layout(s: State) {
  const { x0, x1 } = GEO[s.kind], W = x1 - x0, fam = s.kind === 'family';
  const h = HEIGHT[s.height], t = B - h;
  const top = t + TOP_OFF[s.shape] * Math.min(W, 190) + 14;
  const sym = s.symbol !== 'none' ? 30 : 0;
  let ry = s.photo === 'none' ? 0 : (fam ? { '80': 30, '100': 36, '120': 42 } : { '80': 38, '100': 46, '120': 54 })[s.height];
  const text = fam ? 50 + 22 : 22 + 18 + 18 + 15;
  const avail = B - 16 - top;
  let total = sym + (ry ? ry * 2 + 12 : 0) + text;
  if (total > avail && ry) { ry = Math.max(24, ry - (total - avail) / 2); total = sym + ry * 2 + 12 + text; }
  let y = top + Math.max(0, avail - total) * 0.38;
  const symY = y + 11; y += sym;
  const cy = y + ry; if (ry) y += ry * 2 + 12;
  const cols = fam ? [CX - W * 0.25, CX + W * 0.25] : [CX];
  return fam
    ? { x0, x1, W, t, symY, cy, ry, rx: ry * 0.8, cols, fio1: y + 15, fio2: y + 31, years: y + 47, epi: y + 69 }
    : { x0, x1, W, t, symY, cy, ry, rx: ry * 0.8, cols, fio1: y + 16, fio2: y + 36, years: y + 55, epi: y + 71 };
}

// Ширина строки на глаз: этого хватает, чтобы ужать длинную фамилию до края камня
function fit(text: string, size: number, k: number, max: number, min: number) {
  const est = text.length * size * k;
  if (est <= max) return { size, extra: '' };
  const s = Math.max(min, (size * max) / est);
  return { size: +s.toFixed(1), extra: text.length * s * k > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '' };
}

// Ограда за камнем: прутья с пиками и две боковые секции в перспективе
function fenceSvg() {
  const bars = Array.from({ length: 23 }, (_, i) => 24 + i * 16);
  const pick = (x: number) => `<path d="M${x - 1.1} 404V352h2.2V404Z"/><path d="M${x} 343l3 6.5-3 2.5-3-2.5Z"/>`;
  return `<g class="mn-fence" fill="#2b2a27" stroke="none">
    ${bars.map(pick).join('')}
    <rect x="20" y="358" width="360" height="3" /><rect x="20" y="396" width="360" height="3"/>
    <path d="M20 358L2 380v3l18-22ZM20 396L2 430v3l18-34ZM380 358l18 22v3l-18-22ZM380 396l18 34v3l-18-34Z"/>
    <path d="M10 370v62h2.2v-63ZM390 370v62h-2.2v-63Z"/>
    <rect x="20" y="358" width="360" height="1" fill="#6d6a63" opacity=".6"/>
  </g>`;
}

// Плитка на участке: пол в перспективе, швы сходятся к камню, к краям темнеет
function tilesSvg() {
  const y0 = 426, y1 = 520, l0 = 18, r0 = 382, l1 = -90, r1 = 490, n = 12;
  const at = (t: number) => [y0 + (y1 - y0) * t, l0 + (l1 - l0) * t, r0 + (r1 - r0) * t];
  let d = '';
  for (let i = 0; i <= n; i++) d += `M${f(l0 + ((r0 - l0) * i) / n)} ${y0}L${f(l1 + ((r1 - l1) * i) / n)} ${y1}`;
  [0.1, 0.23, 0.39, 0.58, 0.8].forEach((t) => { const [y, l, r] = at(t); d += `M${f(l)} ${f(y)}H${f(r)}`; });
  const poly = `${l0},${y0} ${r0},${y0} ${r1},${y1} ${l1},${y1}`;
  return `<g class="mn-tiles"><polygon points="${poly}" fill="url(#mn-tile)"/><path d="${d}" stroke="#141412" stroke-width="1.3" fill="none"/>
    <polygon points="${poly}" fill="url(#mn-tilefade)"/></g>`;
}

export function sceneSvg(s: State, base = '/') {
  const L = layout(s), t = L.t, d = shapePath(s.shape, L.x0, L.x1, t, B);
  const st = stones.find((x) => x.id === s.stone)!;
  const ext = Array.from({ length: 12 }, (_, i) => `<use href="#mn-shape" x="${i + 1}" y="${(-(i + 1) * 7) / 12}"/>`).join('');
  const fam = s.kind === 'family';
  // Цоколь шире стелы, у семейного — и сам шире
  const p0 = L.x0 - 42, p1 = L.x1 + 38;
  const plinth = `<polygon points="${p0 + 12},413 ${p1 + 12},413 ${p1 + 12},445 ${p1},452 ${p0},452 ${p0},420" fill="url(#mn-tex)"/>
  <polygon points="${p0},420 ${p1},420 ${p1 + 12},413 ${p0 + 12},413" fill="#fff" opacity=".1"/>
  <polygon points="${p1},420 ${p1 + 12},413 ${p1 + 12},445 ${p1},452" fill="#000" opacity=".45"/>
  <rect x="${p0}" y="420" width="${p1 - p0}" height="32" fill="url(#mn-gloss)"/>`;
  const b0 = fam ? 22 : 50, b1 = 400 - b0;
  const bed = s.bed
    ? `<polygon points="${b0},452 ${b1},452 ${b1 + 30},506 ${b0 - 30},506" fill="url(#mn-tex)"/><polygon points="${b0},452 ${b1},452 ${b1 + 30},506 ${b0 - 30},506" fill="url(#mn-gloss)" opacity=".7"/>
       <polygon points="${b0 + 13},458 ${b1 - 13},458 ${b1 + 12},499 ${b0 - 12},499" fill="url(#mn-chips)"/><polygon points="${b0 + 13},458 ${b1 - 13},458 ${b1 + 12},499 ${b0 - 12},499" fill="url(#mn-soilshade)"/>`
    : '';
  const vase = s.vase
    ? `<g transform="translate(${L.x0 - 20} 418)"><path d="M-9 0L-8-4C-12-12-12-23-6-31L-7-37H7L6-31C12-23 12-12 8-4L9 0Z" fill="url(#mn-tex)"/><path d="M-9 0L-8-4C-12-12-12-23-6-31L-7-37H7L6-31C12-23 12-12 8-4L9 0Z" fill="url(#mn-gloss)"/></g>`
    : '';
  const lamp = s.lamp
    ? `<g transform="translate(${L.x1 + 22} 418)"><rect x="-8" y="-6" width="16" height="6" fill="url(#mn-tex)"/><rect x="-6.5" y="-26" width="13" height="20" fill="#f1c77a" opacity=".22"/><circle cx="0" cy="-14" r="9" fill="url(#mn-flame)"/><path d="M0-18c2 2.5 2 5 0 6-2-1-2-3.5 0-6Z" fill="#ffd98f"/><rect x="-6.5" y="-26" width="13" height="20" fill="none" stroke="#1c1b19" stroke-width="2"/><path d="M-9-26L0-33 9-26Z" fill="url(#mn-tex)"/></g>`
    : '';
  // Размер: у одиночного справа, у семейного слева, где свободно
  const dx = fam ? 24 : 372, tx = fam ? 10 : 388;
  return `<defs>
    <pattern id="mn-tex" patternUnits="userSpaceOnUse" width="400" height="520"><image href="${base}tex/${s.stone}.jpg" width="400" height="520" preserveAspectRatio="xMidYMid slice"/></pattern>
    <linearGradient id="mn-gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".34" stop-color="#fff" stop-opacity=".05"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".64" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="mn-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
    <radialGradient id="mn-spot" gradientUnits="userSpaceOnUse" cx="200" cy="190" r="250"><stop offset="0" stop-color="#262624"/><stop offset=".45" stop-color="#141413"/><stop offset=".8" stop-color="#090909"/><stop offset="1" stop-color="#060606"/></radialGradient>
    <radialGradient id="mn-flame"><stop offset="0" stop-color="#ffd78a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <pattern id="mn-chips" patternUnits="userSpaceOnUse" width="48" height="30"><rect width="48" height="30" fill="#6f6b63"/>${CHIPS}</pattern>
    <linearGradient id="mn-soilshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity=".15"/></linearGradient>
    <linearGradient id="mn-tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2926"/><stop offset="1" stop-color="#5b5852"/></linearGradient>
    <radialGradient id="mn-tilefade" gradientUnits="userSpaceOnUse" cx="200" cy="480" r="260"><stop offset=".45" stop-color="#060606" stop-opacity="0"/><stop offset="1" stop-color="#060606" stop-opacity=".95"/></radialGradient>
    <filter id="mn-blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
    <path id="mn-shape" d="${d}"/>
  </defs>
  <rect y="40" width="400" height="480" fill="url(#mn-spot)"/>
  ${s.tile ? tilesSvg() : ''}
  ${s.fence ? fenceSvg() : ''}
  <ellipse cx="205" cy="${s.bed ? 500 : 454}" rx="${s.bed ? 196 : 180}" ry="14" fill="#000" opacity=".75" filter="url(#mn-blur)"/>
  ${plinth}
  ${bed}
  <g fill="${st.side}">${ext}</g>
  <use href="#mn-shape" x="12" y="-7" fill="url(#mn-side)"/>
  <use href="#mn-shape" fill="url(#mn-tex)"/>
  <use href="#mn-shape" fill="url(#mn-gloss)"/>
  ${vase}${lamp}
  <g stroke="#8f8b85" stroke-width=".8" fill="none"><path d="M${dx - 6} ${t}h12M${dx - 6} ${B}h12M${dx} ${t}V${B}"/></g>
  <text x="${tx}" y="${(t + B) / 2}" fill="#8f8b85" font-size="11" font-family="${FONT.sans}" text-anchor="middle" transform="rotate(-90 ${tx} ${(t + B) / 2})" letter-spacing="1">${s.height} см</text>`;
}

// Портреты: гравировка (ч/б с мягким краем) или цветная печать. У семейного — два.
export function photoSvg(s: State, urls: string[] = []) {
  if (s.photo === 'none') return '';
  const L = layout(s), { cy, rx, ry } = L;
  const defs = `<defs><filter id="mn-bw"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.35" intercept="-.1"/><feFuncG type="linear" slope="1.35" intercept="-.1"/><feFuncB type="linear" slope="1.35" intercept="-.1"/></feComponentTransfer></filter>
    <radialGradient id="mn-glow"><stop offset="0" stop-color="#ece8e0" stop-opacity=".16"/><stop offset="1" stop-color="#ece8e0" stop-opacity="0"/></radialGradient>
    <radialGradient id="mn-fade"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="mn-soft" maskContentUnits="objectBoundingBox"><ellipse cx=".5" cy=".5" rx=".5" ry=".5" fill="url(#mn-fade)"/></mask>
    ${L.cols.map((cx, i) => `<clipPath id="mn-oval${i}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>`).join('')}</defs>`;
  const one = (cx: number, i: number) => {
    const url = urls[i] || '', x = cx - rx, y = cy - ry;
    const ghost = `<circle cx="${cx}" cy="${cy - ry * 0.16}" r="${rx * 0.44}"/><ellipse cx="${cx}" cy="${cy + ry * 0.76}" rx="${rx * 0.88}" ry="${ry * 0.56}"/>`;
    if (url) return `<image href="${url}" x="${x}" y="${y}" width="${rx * 2}" height="${ry * 2}" preserveAspectRatio="xMidYMid slice" mask="url(#mn-soft)"${s.photo === 'bw' ? ' filter="url(#mn-bw)"' : ''}/>`;
    return s.photo === 'bw'
      ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#mn-glow)"/><g fill="#ece8e0" opacity=".34" clip-path="url(#mn-oval${i})" mask="url(#mn-soft)">${ghost}</g>`
      : `<g mask="url(#mn-soft)"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#b9a68a"/><g fill="#6f5d49" clip-path="url(#mn-oval${i})">${ghost}</g></g>`;
  };
  return defs + L.cols.map(one).join('');
}

const SYMBOLS = {
  cross: '<path d="M0-12V12M-3.5-7.5H3.5M-7.5-3H7.5M-4.5 6.5L4.5 3" fill="none" stroke-width="1.4"/>',
  branch: '<path d="M-9 11C-4 4 2-3 9-11" fill="none" stroke-width="1.1"/><path d="M-5 5q-6-1-7-6q5 0 7 6ZM-1 1q-1-6 3-9q2 5-3 9ZM2-2q5 0 7 4q-5 1-7-4ZM5-6q-1-5 3-8q1 5-3 8Z" stroke="none"/>',
  candle: '<path d="M-2.6-1H2.6V12H-2.6Z" fill="none" stroke-width="1.2"/><path d="M0-12C3-8 2.6-4.6 0-4C-2.6-4.6-3-8 0-12Z" stroke="none"/>',
};

// Надпись и символ: тонкая тень сверху даёт эффект выбитых букв
export function textSvg(s: State) {
  const L = layout(s), ink = INK[s.color], fam = FONT[s.font], serif = s.font === 'serif', family = s.kind === 'family';
  const people = family
    ? [{ fio: s.fio, from: s.from, to: s.to, ph: ['Фамилия', 'Имя Отчество', '1948 – 2024'] }, { fio: s.fio2, from: s.from2, to: s.to2, ph: ['Фамилия', 'Имя Отчество', '1951 – 2025'] }]
    : [{ fio: s.fio, from: s.from, to: s.to, ph: ['Фамилия', 'Имя Отчество', '1950 – 2025'] }];
  const typed = people.some((p) => p.fio.trim());
  const k1 = serif ? 0.74 : 0.8, k2 = serif ? 0.5 : 0.56;
  const sz = family ? { l1: 14.5, l2: 11.5, y: 11, max: L.W / 2 - 18 } : { l1: 19, l2: 14, y: 13, max: 156 };
  const ls = serif ? 1.2 : 1.8;
  const line = (x: number, y: number, txt: string, f: { size: number; extra: string }, more = '') =>
    txt ? `<text x="${x}" y="${y}" font-size="${f.size}"${f.extra}${more}>${esc(txt)}</text>` : '';
  const cols = people.map((p, i) => {
    const words = p.fio.trim().split(/\s+/).filter(Boolean), x = L.cols[i];
    const l1 = (words[0] || (typed ? '' : p.ph[0])).toUpperCase();
    const l2 = words.length > 1 ? words.slice(1).join(' ') : (typed ? '' : p.ph[1]);
    const years = p.from || p.to ? `${p.from || '…'} – ${p.to || '…'}` : typed ? '' : p.ph[2];
    return line(x, L.fio1, l1, fit(l1, sz.l1, k1, sz.max, 8), ` letter-spacing="${ls}"`)
      + line(x, L.fio2, l2, fit(l2, sz.l2, k2, sz.max + 4, 7.5), ` letter-spacing="${serif ? 0.3 : 0.8}"`)
      + line(x, L.years, years, fit(years, sz.y, 0.56, sz.max, 8), ' letter-spacing="1"');
  }).join('');
  const epi = s.epi.trim() || (typed ? '' : family ? 'Вместе навсегда' : 'Помним, любим, скорбим');
  const e = fit(epi, 11.5, serif ? 0.46 : 0.52, Math.min(L.W - 24, 200), 8);
  const sym = s.symbol !== 'none' ? `<g transform="translate(${CX} ${L.symY})" stroke="${ink}" fill="${ink}">${SYMBOLS[s.symbol]}</g>` : '';
  return `<defs><filter id="mn-cut" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-.7" stdDeviation=".25" flood-color="#000" flood-opacity=".9"/></filter></defs>
  <g filter="url(#mn-cut)">${sym}<g fill="${ink}" font-family="${fam}" text-anchor="middle" font-weight="${serif ? 400 : 420}">
    ${cols}${line(CX, L.epi, epi, e, serif ? ' font-style="italic"' : '')}
  </g></g>`;
}

const PHOTO = { bw: 'чёрно-белый портрет', color: 'цветной портрет', none: 'без портрета' };
const PHOTO2 = { bw: 'два чёрно-белых портрета', color: 'два цветных портрета', none: 'без портретов' };
// Гранит и работы в прайсе «Вечный огонь» без цен: вместо суммы — что войдёт в расчёт.
export function estimate(s: State) {
  const fam = s.kind === 'family';
  const items = [
    fam ? 'Семейный памятник по макету' : 'Памятник по макету',
    s.photo !== 'none' && (fam ? 'Два портрета и надпись' : 'Портрет и надпись'),
    s.tile && 'Плитка на участке',
    s.bed && 'Цветник с мраморной крошкой',
    s.vase && 'Ваза',
    s.lamp && 'Лампада',
    s.fence && 'Ограда',
    s.install && 'Установка на кладбище',
  ].filter(Boolean) as string[];
  return { items };
}

const SHAPE_ADJ: Record<Shape, string> = { rock: 'колотая', straight: 'прямая', arch: 'арочная', wave: 'волнистая', slant: 'скошенная' };
const SYM = { none: '', cross: 'крест', branch: 'ветвь', candle: 'свеча' };

// Короткое описание проекта: подпись под камнем и текст для заявки
export function summary(s: State) {
  const shape = SHAPE_ADJ[s.shape];
  const stone = stones.find((x) => x.id === s.stone)!.name.toLowerCase();
  const fam = s.kind === 'family';
  const extra = [s.tile && 'плитка на участке', s.bed && 'цветник с мраморной крошкой', s.vase && 'ваза', s.lamp && 'лампада', s.fence && 'ограда'].filter(Boolean).join(', ');
  return [
    `${fam ? 'Семейный' : 'Одиночный'} памятник, ${shape} стела, ${stone} гранит, ${s.height} см`,
    [(fam ? PHOTO2 : PHOTO)[s.photo], SYM[s.symbol]].filter(Boolean).join(', '),
    `буквы ${s.color === 'gold' ? 'золотом' : 'серебром'}, ${s.font === 'serif' ? 'с засечками' : 'строгий шрифт'}`,
    extra,
    s.install && 'установка на месте',
  ].filter(Boolean).map((x) => (x as string)[0].toUpperCase() + (x as string).slice(1)).join('. ') + '.';
}
