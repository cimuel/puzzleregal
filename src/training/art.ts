// Pixel-Art: alles wird aus einfachen Formen gezeichnet, Umriss und Schatten entstehen automatisch.
import type { Look, Slot } from './logic'

type G = CanvasRenderingContext2D
type F = (x: number, y: number) => boolean
type Pt = [number, number]
type Pat = (x: number, y: number, k: string) => string | number | undefined
type Draw = (g: G, x: number, y: number, t: number) => void
export type Figure = Partial<Look>
export interface SceneOpts { me: Figure; you?: Figure | null; pr: number; solo?: boolean; wave?: boolean }

export const W = 216, H = 150;
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number): string => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c: string, t = .3) => mix(c, '#2a1433', t), lt = (c: string, t = .35) => mix(c, '#fff6d0', t);
// Formen
const el = (cx: number, cy: number, rx: number, ry = rx): F => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const rc = (x0: number, y0: number, w: number, h: number): F => (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
const pg = (...p: Pt[]): F => (x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const or = (...f: F[]): F => (x, y) => f.some(g => g(x, y)), no = (f: F, g: F): F => (x, y) => f(x, y) && !g(x, y);
const R = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
function blob(g: G, ox: number, oy: number, w: number, h: number, f: F, c: string, o: { out?: string; pat?: Pat } = {}) {
  ox = Math.round(ox); oy = Math.round(oy);
  const d = o.out || dk(c, .62), s = dk(c, .22), l = lt(c, .4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y)) {
    const e = !f(x - 1, y) || !f(x + 1, y) || !f(x, y - 1) || !f(x, y + 1);
    let k = e ? d : (!f(x + 2, y) || !f(x, y + 2) || !f(x + 3, y + 3)) ? s : (!f(x - 2, y) || !f(x, y - 2)) ? l : c;
    if (!e && o.pat) k = (o.pat(x, y, k) as string) || k;
    R(g, ox + x, oy + y, 1, 1, k);
  }
}
const sky = (g: G, a: string, b: string, y0: number, y1: number) => { const n = 7, h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const c = mix(a, b, i / (n - 1)), c2 = mix(a, b, Math.min(1, (i + 1) / (n - 1))); R(g, 0, y0 + i * h, W, h + 1, c); g.fillStyle = c2; const yy = Math.round(y0 + (i + 1) * h) - 3; for (let x = 0; x < W; x += 2) { g.fillRect(x, yy, 1, 1); g.fillRect(x + 1, yy + 1, 1, 1); g.fillRect(x, yy + 2, 2, 1); } } };
const rnd = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const stars = (g: G, n: number, y: number, s = 7, c = '#fff3c4') => { const r = rnd(s); for (let i = 0; i < n; i++) { const x = r() * W | 0, yy = r() * y | 0; R(g, x, yy, 1, 1, c); if (i % 7 == 0) { R(g, x - 1, yy, 3, 1, c); R(g, x, yy - 1, 1, 3, c); } } };
const cloud = (g: G, x: number, y: number, c = '#ffffff') => blob(g, x, y, 36, 16, or(el(10, 10, 9, 5), el(18, 7, 8, 6), el(26, 10, 9, 5)), c, { out: mix(c, '#7db3e0', .35) });
const grass = (g: G, y: number, c: string, s = 3) => { R(g, 0, y, W, H - y, c); R(g, 0, y, W, 1, lt(c)); const r = rnd(s); for (let i = 0; i < 90; i++) { const x = r() * W | 0, yy = y + 4 + r() * (H - y - 6) | 0; R(g, x, yy, 1, 2, dk(c, .22)); R(g, x + 1, yy + 1, 1, 1, lt(c, .25)); } };
const hills = (g: G, y: number, a: number, f: number, c: string) => { for (let x = 0; x < W; x++) { const t = y - Math.round(Math.sin(x / f) * a + Math.sin(x / f * 2.3 + 1) * a * .4); R(g, x, t, 1, H - t, c); R(g, x, t, 1, 2, lt(c, .22)); } };
const alps = (g: G, y: number, c: string) => [[20, 46], [64, 62], [112, 50], [158, 70], [204, 44]].forEach(([x, h]) => { blob(g, x - 50, y - h, 101, h + 20, pg([50, 0], [101, h + 20], [0, h + 20]), c, { out: dk(c, .15), pat: (a, b) => b < h * .34 + ((a * 7) % 5) ? (a > 50 ? '#cfe0f2' : '#ffffff') : a > 50 ? dk(c, .15) : c }); });
const pine = (g: G, x: number, y: number, s: number, c: string) => { R(g, x + 9 * s, y + 30 * s, 3, 8 * s, '#5b3420'); blob(g, x, y, 21 * s | 0, 32 * s | 0, or(pg([10 * s, 0], [17 * s, 13 * s], [3 * s, 13 * s]), pg([10 * s, 6 * s], [19 * s, 22 * s], [1 * s, 22 * s]), pg([10 * s, 14 * s], [21 * s, 31 * s], [0, 31 * s])), c); };

const BG: Record<string, (g: G) => void> = {
  stube(g) {
    for (let y = 0; y < 104; y += 13) { R(g, 0, y, W, 13, y / 13 & 1 ? '#b9753f' : '#c27d45'); R(g, 0, y + 12, W, 1, '#8d5228'); for (let x = (y * 7) % 40; x < W; x += 54) R(g, x, y, 1, 12, '#8d5228'); }
    R(g, 0, 98, W, 6, '#7a4220'); R(g, 0, 98, W, 1, '#a8693a');
    R(g, 0, 104, W, 46, '#9a5a30'); for (let y = 104; y < H; y += 9) { R(g, 0, y, W, 1, '#7c4421'); for (let x = (y * 5) % 36; x < W; x += 47) R(g, x, y, 1, 9, '#7c4421'); }
    blob(g, 30, 112, 156, 36, el(78, 18, 77, 17), '#a8394a', { pat: (x, y) => el(78, 18, 66, 12)(x, y) && !el(78, 18, 61, 10)(x, y) ? '#f2c14e' : 0 });
    R(g, 78, 14, 60, 50, '#5a2f17'); R(g, 81, 17, 54, 44, '#8fd0f0'); R(g, 81, 17, 54, 20, '#b9e4f7');
    g.save(); g.beginPath(); g.rect(81, 17, 54, 44); g.clip(); g.translate(58, 7); alps2(g); g.restore();
    R(g, 107, 17, 2, 44, '#5a2f17'); R(g, 81, 37, 54, 2, '#5a2f17'); R(g, 74, 63, 68, 4, '#6d3a1c');
    R(g, 72, 12, 9, 50, '#d9574f'); R(g, 74, 12, 2, 50, '#ef7d6c'); R(g, 135, 12, 9, 50, '#d9574f'); R(g, 137, 12, 2, 50, '#ef7d6c'); R(g, 68, 9, 80, 4, '#6d3a1c');
    R(g, 8, 24, 46, 4, '#6d3a1c'); ([['#4f86c6', 12], ['#e0a030', 20], ['#6aa84f', 28], ['#b04a7a', 37]] as const).forEach(([c, x], i) => blob(g, x, 24 - 12 - i % 2 * 3, 8, 12 + i % 2 * 3, rc(0, 0, 8, 15), c));
    R(g, 162, 24, 44, 34, '#5a2f17'); R(g, 165, 27, 38, 28, '#f2c14e'); R(g, 165, 41, 38, 14, '#5d9b4a'); blob(g, 176, 31, 16, 16, el(8, 8, 6), '#e8684a');
  },
  hof(g) {
    sky(g, '#5fb4ee', '#d5f0f5', 0, 84); cloud(g, 18, 14); cloud(g, 134, 8); cloud(g, 88, 28); alps(g, 84, '#8fa6cf'); hills(g, 82, 5, 22, '#7cbf5a'); hills(g, 92, 3, 15, '#5fa848');
    blob(g, 158, 42, 46, 50, rc(4, 20, 38, 30), '#c9493b', { pat: (x) => x % 6 == 0 ? '#9e3430' : 0 }); blob(g, 154, 38, 54, 24, pg([27, 0], [54, 22], [0, 22]), '#7b4a35'); blob(g, 172, 70, 18, 22, rc(0, 0, 18, 22), '#f3e2bd', { pat: (x, y) => x - y * .8 < 2 && x - y * .8 > -1 ? '#c9493b' : 0 });
    grass(g, 98, '#6dbb4c'); for (let x = 0; x < 140; x += 14) { R(g, x, 86, 4, 15, '#a86a3a'); R(g, x, 86, 1, 15, '#d19a5c'); } R(g, 0, 90, 140, 2, '#a86a3a'); R(g, 0, 96, 140, 2, '#8a5230');
    for (let i = 0; i < 6; i++) { const x = 4 + i * 9; R(g, x + 2, 132, 1, 8, '#3c7a33'); R(g, x, 134, 5, 1, '#3c7a33'); blob(g, x, 127, 6, 6, el(2.5, 2.5, 2.6), i % 2 ? '#f2c14e' : '#ea6a8a'); }
  },
  burg(g) {
    sky(g, '#3d2c6b', '#f79a6a', 0, 100); stars(g, 26, 40); blob(g, 20, 12, 24, 24, el(12, 12, 10), '#fff0c0', { out: '#ffe29a' }); hills(g, 92, 7, 26, '#5a3f78');
    const st = '#8d86a8', br: Pat = (x, y) => (y % 7 == 0 || (x + (y / 7 | 0) * 5) % 11 == 0) ? dk(st, .22) : 0;
    const tw = (x: number, y: number, w: number, h: number) => { blob(g, x, y, w, h, no(rc(0, 0, w, h), (a, b) => b < 5 && a % 8 > 4), st, { pat: br }); R(g, x + w / 2 - 2, y + 14, 4, 8, '#ffd56b'); };
    blob(g, 58, 56, 100, 50, no(rc(0, 0, 100, 50), (x, y) => y < 5 && x % 10 > 5), st, { pat: br }); tw(44, 36, 26, 70); tw(146, 36, 26, 70); tw(94, 22, 28, 84);
    [[44, 36, 26], [146, 36, 26], [94, 22, 28]].forEach(([x, y, w], i) => { blob(g, x - 3, y - 22, w + 7, 24, pg([w / 2 + 3, 0], [w + 6, 23], [0, 23]), i == 2 ? '#c8435a' : '#4b64b8'); R(g, x + w / 2, y - 30, 1, 9, '#3a2345'); R(g, x + w / 2 + 1, y - 30, 8, 5, '#f2c14e'); });
    blob(g, 96, 72, 24, 34, or(el(12, 12, 11), rc(1, 12, 23, 24)), '#5a3320', { pat: x => x % 5 == 0 ? '#3e2114' : 0 }); grass(g, 103, '#4d7f52', 5);
    for (let y = 104; y < H; y += 5) R(g, 96 - (y - 104) * .5, y, 24 + (y - 104), 4, y % 2 ? '#a58f86' : '#b8a295');
  },
  weltall(g) {
    sky(g, '#120a30', '#4a1f6e', 0, 112); stars(g, 110, 104, 11); stars(g, 24, 100, 5, '#8fe3ff');
    const r = rnd(4); for (let i = 0; i < 420; i++) { const x = r() * W, y = 66 - x * .22 + (r() + r() - 1) * 15; R(g, x, y, 1, 1, i % 3 ? '#9a5cc0' : '#e59ad8'); }
    blob(g, 144, 8, 46, 46, el(23, 23, 19), '#f0955a', { pat: (_x, y, k) => [14, 15, 22, 23, 24, 31].includes(y) ? dk(k, .15) : 0 }); for (let a = 0; a < 6.28; a += .012) { const x = 167 + Math.cos(a) * 33, y = 31 + Math.sin(a) * 8 - Math.cos(a) * 5; if (!(Math.sin(a) < 0 && Math.abs(x - 167) < 19)) R(g, x, y, 1, 2, '#ffe2a0'); }
    blob(g, 16, 14, 22, 22, el(11, 11, 9), '#5fc0d8', { pat: (x, y) => el(8, 8, 4, 3)(x, y) || el(15, 14, 4, 3)(x, y) ? '#66c06a' : 0 });
    blob(g, 66, 22, 12, 24, or(el(6, 9, 4, 9), pg([0, 22], [3, 12], [9, 12], [12, 22])), '#f4f0e8'); R(g, 70, 28, 4, 4, '#4f86c6'); R(g, 69, 44, 6, 4, '#ff9a3c'); R(g, 71, 48, 2, 3, '#ffe27a');
    R(g, 0, 106, W, 44, '#a9a3c4'); R(g, 0, 106, W, 2, '#d6d1ea'); [[20, 124, 16, 5], [180, 134, 20, 6], [110, 142, 24, 5], [196, 114, 9, 3], [66, 114, 10, 3]].forEach(([x, y, a, b]) => blob(g, x - a, y - b, a * 2 + 1, b * 2 + 1, el(a, b, a, b), '#8c86aa', { out: '#c9c4de' }));
  },
  wald(g) {
    sky(g, '#1d3a5c', '#e7a86a', 0, 98); stars(g, 18, 30); blob(g, 150, 20, 26, 26, el(13, 13, 11), '#ffd98a', { out: '#ffc76a' });
    for (let i = 0; i < 12; i++) pine(g, i * 19 - 8, 46 + i % 3 * 6, 1.25, '#3b6a6a'); for (let i = 0; i < 7; i++) pine(g, i * 36 - 14, 40 + i % 2 * 9, 1.7, '#2f6b48'); grass(g, 100, '#4b8a46', 9);
    [[10, 126], [198, 122], [30, 140]].forEach(([x, y]) => { R(g, x + 3, y + 5, 4, 6, '#f6e7c6'); blob(g, x, y, 11, 7, el(5, 6, 5.4, 6), '#d8453f', { pat: (a, b) => (a * 3 + b * 5) % 11 == 0 ? '#ffffff' : 0 }); });
  },
  see(g) {
    sky(g, '#38c6d9', '#124a86', 0, H); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(20 + i * 42, 0); g.lineTo(34 + i * 42, 0); g.lineTo(10 + i * 42, 106); g.lineTo(-16 + i * 42, 106); g.fill(); }
    ([[30, 24, '#ffb13d'], [160, 18, '#ff7a90'], [186, 50, '#ffe066'], [84, 40, '#ff8f4a'], [122, 14, '#b58cff']] as const).forEach(([x, y, c], _i) => { blob(g, x, y, 20, 12, or(el(8, 6, 7, 4.6), pg([13, 6], [20, 1], [20, 11])), c, { pat: a => a == 9 || a == 10 ? '#ffffff' : 0 }); R(g, x + 4, y + 5, 2, 2, '#2a1433'); });
    R(g, 0, 106, W, 44, '#e8cf94'); for (let x = 0; x < W; x += 9) R(g, x, 108 + (x * 7) % 38, 5, 1, '#cbae70');
    for (let i = 0; i < 9; i++) { const x = [4, 14, 24, 176, 188, 200, 208, 60, 150][i], h = 30 + i * 7 % 26; for (let y = 0; y < h; y++) R(g, x + Math.sin(y / 5 + i) * 2.5, 112 - y, 4, 1, y % 5 ? '#2f9a5f' : '#4fc07a'); }
    blob(g, 30, 84, 26, 26, or(rc(11, 6, 5, 20), rc(3, 8, 4, 10), rc(3, 15, 10, 4), rc(20, 3, 4, 10), rc(14, 10, 10, 4)), '#ff6f7d');
  },
  bruecke(g) {
    sky(g, '#4aa3e2', '#ffe3c0', 0, 84); cloud(g, 26, 10); cloud(g, 150, 18); alps(g, 82, '#7f93c4'); hills(g, 80, 4, 18, '#6fb25a'); R(g, 0, 88, W, 30, '#3f8fd0'); for (let i = 0; i < 50; i++) R(g, (i * 47) % W, 90 + (i * 13) % 26, 7, 1, i % 2 ? '#8fd0f2' : '#2f74b4');
    const a = [30, 82, 134, 186]; blob(g, 0, 60, W, 42, no(rc(-3, 0, W + 6, 42), or(...a.map(x => or(el(x, 30, 19, 17), rc(x - 19, 30, 39, 12))))), '#b9a48c', { pat: (x, y) => y % 6 == 0 || (x + (y / 6 | 0) * 5) % 12 == 0 ? '#9a846d' : 0 }); R(g, 0, 56, W, 5, '#d0bda4'); for (let x = 2; x < W; x += 12) R(g, x, 51, 6, 6, '#b9a48c');
    [56, 108, 160].forEach(x => { R(g, x, 36, 2, 20, '#3c3350'); blob(g, x - 3, 30, 8, 8, el(3.5, 3.5, 3.5), '#ffdf80'); }); grass(g, 112, '#74b850', 8);
  }
};
const alps2 = (g: G) => { [[46, 30], [70, 38], [34, 22]].forEach(([x, h]) => blob(g, x - 30, 50 - h, 61, h + 6, pg([30, 0], [61, h + 6], [0, h + 6]), '#7f93c4', { pat: (_a, b) => b < h * .36 ? '#ffffff' : 0 })); R(g, 20, 46, 64, 12, '#6fb25a'); };
const cache: Record<string, HTMLCanvasElement> = {};
const bg = (name: string) => { const id = name in BG ? name : 'stube'; return cache[id] || (cache[id] = (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; BG[id](c.getContext('2d')!); return c; })()); };

// Hüte: Mitte x=17, Kopfkante y=9 relativ zur Figur
const wizard = (c: string, band: string, star: string): Draw => (g, x, y) => { blob(g, x + 2, y - 18, 30, 29, pg([22, 0], [26, 5], [22, 9], [25, 25], [5, 25], [13, 7]), c, { pat: (_a, b) => b > 20 ? band : 0 }); blob(g, x - 3, y + 4, 41, 9, el(20, 4, 20, 4), c); [[13, -4], [20, 1], [19, -11]].forEach(([a, b]) => { R(g, x + a - 1, y + b, 3, 1, star); R(g, x + a, y + b - 1, 1, 3, star); }); };
const HAT: Record<string, Draw> = {
  none() { },
  zauber: wizard('#5a49c8', '#f2c14e', '#ffe27a'),
  goldzauber: wizard('#ffc93c', '#b0455a', '#fffdf0'),
  stroh(g, x, y) { const p: Pat = (a, b) => (a + b) % 3 == 0 ? '#d49a3c' : 0; blob(g, x + 5, y - 5, 25, 15, or(el(12, 9, 11, 9), rc(1, 9, 23, 6)), '#f0c05a', { pat: (a, b) => b > 9 && b < 13 ? '#d0473f' : p(a, b, '') }); blob(g, x - 4, y + 4, 43, 9, el(21, 4, 21, 4), '#f0c05a', { pat: p }); },
  muetze(g, x, y) { blob(g, x + 3, y - 4, 29, 16, or(el(14, 11, 13, 11)), '#d0473f', { pat: a => a % 5 == 0 ? '#a8323a' : 0 }); blob(g, x + 2, y + 5, 31, 7, rc(0, 0, 31, 7), '#f6efe0'); blob(g, x + 12, y - 10, 11, 10, el(5, 4.5, 4.6), '#f6efe0'); },
  blume(g, x, y) { ([['#ff8fab', 3, 4], ['#ffd45e', 10, 1], ['#ffffff', 17, 0], ['#b58cff', 24, 2], ['#ff8f4a', 29, 6]] as const).forEach(([c, a, b]) => { R(g, x + a - 2, y + b + 5, 9, 2, '#4f9a45'); blob(g, x + a - 2, y + b, 9, 9, or(el(4, 2, 2), el(2, 5, 2), el(6, 5, 2), el(4, 7, 2), el(4, 4, 2.4)), c); R(g, x + a + 1, y + b + 3, 2, 2, '#e08a2c'); }); },
  koch(g, x, y) { blob(g, x + 2, y - 13, 31, 19, or(el(8, 9, 7.5), el(22, 9, 7.5), el(15, 7, 7.5), rc(6, 10, 19, 9)), '#fffaf0'); blob(g, x + 6, y + 3, 23, 8, rc(0, 0, 23, 8), '#f0e6d8'); },
  detektiv(g, x, y) { const p: Pat = (a, b) => a % 5 == 0 || b % 5 == 0 ? '#7d5a38' : 0; blob(g, x + 3, y - 4, 29, 15, or(el(14, 11, 13, 11)), '#a87c4e', { pat: p }); blob(g, x - 3, y + 6, 13, 7, el(6, 3, 6, 3), '#8a6440'); blob(g, x + 25, y + 6, 13, 7, el(6, 3, 6, 3), '#8a6440'); R(g, x + 15, y - 6, 5, 3, '#5a3a24'); },
  astro(g, x, y) { g.globalAlpha = .28; blob(g, x - 2, y - 6, 42, 44, el(20, 21, 20), '#a8e4ff'); g.globalAlpha = 1; for (let a = 0; a < 6.28; a += .03) R(g, x + 18 + Math.cos(a) * 20, y + 15 + Math.sin(a) * 21, 1, 1, '#f4f6ff'); R(g, x + 4, y + 1, 3, 7, '#ffffff'); R(g, x + 7, y - 1, 3, 3, '#ffffff'); },
  krone(g, x, y) { blob(g, x + 4, y - 7, 27, 18, pg([0, 2], [6, 9], [13, 0], [20, 9], [27, 2], [25, 18], [2, 18]), '#ffc93c'); R(g, x + 9, y + 5, 3, 3, '#e5484d'); R(g, x + 16, y + 4, 3, 4, '#3f9ae0'); R(g, x + 23, y + 5, 3, 3, '#e5484d'); }
};
const EX: Record<string, Draw> = {
  none() { },
  brille(g, x, y) { for (const a of [8, 18]) { for (const [u, v, w, h] of [[0, 0, 9, 1], [0, 8, 9, 1], [0, 0, 1, 9], [8, 0, 1, 9]]) R(g, x + a + u, y + 15 + v, w, h, '#2a1433'); R(g, x + a + 2, y + 17, 2, 2, '#ffffff'); } R(g, x + 16, y + 18, 3, 1, '#2a1433'); },
  schal(g, x, y) { blob(g, x + 3, y + 29, 29, 7, rc(0, 0, 29, 7), '#e5584d', { pat: a => a % 8 < 3 ? '#fff0d0' : 0 }); blob(g, x + 21, y + 32, 8, 13, rc(0, 0, 8, 13), '#e5584d', { pat: (_a, b) => b % 6 < 2 ? '#fff0d0' : 0 }); },
  umhang(g, x, y, t) { const s = Math.round(Math.sin(t * 2)); blob(g, x - 4 + s, y + 10, 42, 34, pg([6, 0], [36, 0], [42, 33], [0, 33]), '#b8324a'); },
  fliege(g, x, y) { blob(g, x + 9, y + 30, 17, 9, or(pg([0, 0], [8, 4], [0, 8]), pg([17, 0], [8, 4], [17, 8]), rc(6, 2, 5, 5)), '#3f78d0'); }
};
const bodyF = no(or(rc(4, 9, 26, 26), el(17, 5.5, 4.6, 4.6), rc(15, 8, 5, 4), el(32.5, 21, 4.4, 4.4)), el(5, 21, 3.6, 3.6));
function avatar(g: G, x: number, y: number, k: Figure, t = 0, o: { still?: boolean; wave?: boolean; ph?: number } = {}) {
  const b = o.still ? 0 : Math.round(Math.sin(t * 3 + (o.ph || 0)) * .8), c = k.color || '#4fa3e0', d = dk(c, .62);
  R(g, x + 5, y + 46, 26, 2, 'rgba(30,10,40,.28)');
  if (k.extra == 'umhang') EX.umhang(g, x, y + b, t);
  for (const a of [9, 20]) { blob(g, x + a, y + 33, 7, 11, rc(0, 0, 7, 11), dk(c, .15), { out: d }); blob(g, x + a - 1, y + 42, 9, 5, rc(0, 0, 9, 5), '#7a4220'); }
  y += b;
  const up = o.wave ? Math.round(Math.sin(t * 7) * 2) - 8 : 0;
  blob(g, x - 2, y + 24, 9, 11, el(4, 5, 3.4, 5), c, { out: d });
  blob(g, x, y, 38, 36, bodyF, c);
  blob(g, x + 27, y + 24 + up, 9, 11, el(4, 5, 3.4, 5), c, { out: d });
  const bl = !o.still && (t * 1.0 + (o.ph || 0)) % 4 < .18;
  for (const a of [11, 21]) { if (bl) R(g, x + a, y + 20, 4, 1, '#2a1433'); else { R(g, x + a, y + 17, 4, 5, '#2a1433'); R(g, x + a, y + 17, 2, 2, '#ffffff'); } }
  R(g, x + 7, y + 23, 4, 2, mix(c, '#ff5d7a', .55)); R(g, x + 25, y + 23, 4, 2, mix(c, '#ff5d7a', .55));
  R(g, x + 15, y + 24, 1, 1, '#2a1433'); R(g, x + 20, y + 24, 1, 1, '#2a1433'); R(g, x + 16, y + 25, 4, 1, '#2a1433');
  if (k.extra != 'umhang') (EX[k.extra || 'none'] ?? EX.none)(g, x, y, t); else { R(g, x + 15, y + 32, 5, 3, '#ffd45e'); }
  (HAT[k.hat || 'none'] ?? HAT.none)(g, x, y, t);
}
const mini = (g: G, x: number, y: number, c: string) => { R(g, x, y + 2, 7, 6, dk(c, .6)); R(g, x + 1, y + 3, 5, 4, c); R(g, x + 2, y, 3, 3, dk(c, .6)); R(g, x + 3, y + 1, 1, 3, c); R(g, x + 1, y + 3, 4, 1, lt(c)); };
// Haustiere: 34 x 28, Blick nach rechts
type Part = (g: G, x: number, y: number, w: number) => void
const quad = (c: string, belly: string, ear: Part, tail: Part, snout: number): Draw => (g, x, y, t) => {
  const w = Math.round(Math.sin(t * 5)), b = Math.round(Math.sin(t * 3) * .6); tail(g, x, y, w);
  for (const a of [7, 17]) blob(g, x + a, y + 19, 5, 8, rc(0, 0, 5, 8), dk(c, .12));
  blob(g, x + 3, y + 10 + b, 22, 14, el(11, 7, 10.4, 6.6), c, { pat: (_a, d) => belly && d > 9 ? belly : 0 }); ear(g, x, y + b, w);
  blob(g, x + 15, y + 3 + b, 17, 15, el(8, 7.5, 7.6, 7), c, { pat: (a, d) => belly && d > 8 && a > 4 ? belly : 0 }); if (snout) blob(g, x + 26, y + 10 + b, 8, 6, el(3.5, 3, 3.5, 2.8), belly || c);
  R(g, x + 21, y + 8 + b, 2, 3, '#2a1433'); R(g, x + 27, y + 8 + b, 2, 3, '#2a1433'); R(g, x + 21, y + 8 + b, 1, 1, '#fff'); R(g, x + 27, y + 8 + b, 1, 1, '#fff'); R(g, x + (snout ? 31 : 24), y + 11 + b, 2, 2, '#4a2030');
};
const tri = (c: string, h = 8): Part => (g, x, y) => { blob(g, x + 16, y - h + 8, 7, h + 2, pg([0, h + 2], [2, 0], [7, h]), c); blob(g, x + 25, y - h + 8, 7, h + 2, pg([0, h], [5, 0], [7, h + 2]), c); };
const dragon = (c: string, wing: string): Draw => (g, x, y, t) => { const w = Math.round(Math.sin(t * 6) * 3); blob(g, x - 4, y + 14, 14, 10, pg([0, 2], [14, 0], [13, 9]), c); blob(g, x - 2, y - 2 + w, 16, 16, pg([0, 2], [16, 10], [12, 16], [8, 11], [3, 13]), wing); quad(c, '#fff0a8', tri('#f2e2b0', 6), () => { }, 1)(g, x, y, t); [6, 10, 14].forEach(a => R(g, x + a, y + 9, 2, 2, wing)); if (t % 5 < .6) { R(g, x + 35, y + 11, 5, 3, '#ff8a3c'); R(g, x + 37, y + 10, 5, 2, '#ffd45e'); } };
const PET: Record<string, Draw> = {
  none() { },
  katze: quad('#f0a04a', '#fff0d8', tri('#f0a04a'), (g, x, y, w) => blob(g, x - 3 + w, y + 2, 9, 16, or(rc(2, 3, 4, 13), el(3, 3, 3)), '#f0a04a'), 0),
  hund: quad('#a86a42', '#f0d8b8', (g, x, y) => { blob(g, x + 12, y + 5, 7, 13, el(3, 6, 3, 6), '#7a4528'); }, (g, x, y, w) => blob(g, x - 1, y + 5 + w, 7, 10, pg([0, 0], [4, 0], [7, 10], [3, 10]), '#a86a42'), 1),
  fuchs: quad('#e8703a', '#fff4e4', tri('#e8703a', 9), (g, x, y, w) => blob(g, x - 8, y + 6 + w, 17, 13, el(8, 6, 8, 5), '#e8703a', { pat: a => a < 5 ? '#fff4e4' : 0 }), 1),
  murmel: quad('#9a7a58', '#e6c894', (g, x, y) => { blob(g, x + 15, y + 2, 6, 6, el(2.5, 2.5, 2.6), '#7a5c40'); blob(g, x + 26, y + 2, 6, 6, el(2.5, 2.5, 2.6), '#7a5c40'); }, (g, x, y, w) => blob(g, x - 3, y + 14 + w, 10, 7, el(5, 3, 5, 3), '#6e5038'), 0),
  eule(g, x, y, t) { const b = Math.round(Math.sin(t * 2.4)); blob(g, x + 5, y + 1 + b, 24, 26, or(el(11.5, 14, 11, 11.5), pg([1, 0], [8, 5], [2, 10]), pg([22, 0], [15, 5], [21, 10])), '#8a6a9c', { pat: (a, d) => d > 14 && a > 5 && a < 18 ? ((a + d * 2) % 5 == 0 ? '#8a6a9c' : '#f0dfc8') : 0 }); for (const a of [8, 17]) { blob(g, x + a, y + 7 + b, 9, 9, el(4, 4, 4.3), '#fff6e0'); if ((t + 1) % 5 > .2) R(g, x + a + 3, y + 10 + b, 3, 3, '#2a1433'); } R(g, x + 15, y + 15 + b, 4, 3, '#f2a93c'); R(g, x + 11, y + 26, 4, 2, '#f2a93c'); R(g, x + 19, y + 26, 4, 2, '#f2a93c'); },
  goldkatze: quad('#ffc93c', '#fff6cc', tri('#ffc93c'), (g, x, y, w) => blob(g, x - 3 + w, y + 2, 9, 16, or(rc(2, 3, 4, 13), el(3, 3, 3)), '#ffc93c'), 0),
  drache: dragon('#4fbf7a', '#f2a93c'),
  golddrache: dragon('#ffc93c', '#e0524f'),
};
const TAB: Record<string, [string, string, ((g: G, x: number, y: number, f: F, t: number) => void)?]> = {
  holz: ['#c98648', '#7a4220'], stein: ['#a9a9b8', '#6b6a80', (g, x, y) => [[6, 4], [90, 9], [40, 18], [70, 3]].forEach(([a, b]) => R(g, x + a, y + b, 5, 1, '#83839a'))],
  picknick: ['#e5584d', '#8a5230', (g, x, y, f) => { for (let j = 0; j < 22; j++) for (let i = 0; i < 104; i++) if (f(i, j) && f(i - 1, j) && f(i + 1, j) && ((i >> 3) + (j >> 2)) % 2) R(g, x + i, y + j, 1, 1, '#fff4e0'); }],
  eis: ['#a8e2f5', '#5fa8d0', (g, x, y) => [[12, 4], [20, 7], [86, 5], [92, 14], [8, 15]].forEach(([a, b]) => { R(g, x + a, y + b, 6, 1, '#fff'); R(g, x + a + 2, y + b + 1, 5, 1, '#fff'); })],
  zauber: ['#7a4fc0', '#40246e', (g, x, y, _f, t) => [[8, 15], [92, 15], [14, 4], [86, 4]].forEach(([a, b], i) => { const c = Math.sin(t * 3 + i) > 0 ? '#9ff5ff' : '#5fc0e0'; R(g, x + a, y + b, 5, 1, c); R(g, x + a + 2, y + b - 2, 1, 5, c); })],
  gold: ['#ffcb45', '#b87a1c', (g, x, y, f, t) => { const s = (t * 30 | 0) % 200; for (let j = 1; j < 21; j++) if (f(s - j, j)) R(g, x + s - j, y + j, 3, 1, '#fff6cc'); }]
};
function table(g: G, x: number, y: number, id: string | undefined, pr: number, t: number) {
  const [c, l, dec] = TAB[id ?? 'holz'] || TAB.holz, f = pg([10, 0], [94, 0], [104, 22], [0, 22]);
  R(g, x + 4, y + 50, 96, 3, 'rgba(30,10,40,.3)');
  for (const a of [6, 90]) blob(g, x + a, y + 24, 8, 28, rc(0, 0, 8, 28), l);
  blob(g, x, y, 104, 22, f, c); if (dec) dec(g, x, y, f, t); blob(g, x, y + 21, 104, 7, rc(0, 0, 104, 7), dk(c, .2));
  // Wochenpuzzle: 12 x 5 Teile, kleine Berglandschaft
  const n = Math.round(Math.min(1, pr) * 60), cx = x + 28, cy = y + 3; R(g, cx - 1, cy - 1, 50, 17, 'rgba(50,20,40,.35)');
  for (let i = 0; i < 60; i++) { const a = i % 12, b = i / 12 | 0, o = (i * 37) % 60; if (o >= n) continue; const col = b == 0 ? '#ffd98a' : b == 1 ? (a % 5 == 2 ? '#ffffff' : '#8fd0f0') : b == 2 ? (a % 5 == 0 ? '#8fd0f0' : '#7f93c4') : b == 3 ? '#5fa848' : (a % 3 ? '#4b8a46' : '#ea6a8a'); R(g, cx + a * 4, cy + b * 3, 4, 3, col); R(g, cx + a * 4 + 3, cy + b * 3, 1, 3, dk(col, .2)); R(g, cx + a * 4 + (a + b) % 3, cy + b * 3 + 2, 1, 1, dk(col, .2)); }
  ([[14, 6, '#8fd0f0'], [12, 13, '#ea6a8a'], [84, 5, '#5fa848'], [87, 12, '#ffd98a']] as const).forEach(([a, b, k]) => mini(g, x + a, y + b, k));
}
function fx(g: G, id: string | undefined, t: number) {
  if (id == 'wald') for (let i = 0; i < 9; i++) { if (Math.sin(t * 2 + i * 2) > 0) R(g, 20 + (i * 53) % 180 + Math.sin(t + i) * 6, 60 + (i * 17) % 40 + Math.cos(t * .8 + i) * 5, 2, 2, '#fff27a'); }
  if (id == 'see') for (let i = 0; i < 8; i++) { const y = 110 - (t * 12 + i * 31) % 115; R(g, 12 + (i * 47) % 200, y, 2, 2, '#d8f8ff'); }
  if (id == 'weltall') { const s = (t * 60) % 700; if (s < 90) for (let i = 0; i < 10; i++) R(g, 60 + s - i * 2, 6 + s * .4 - i * .8, 2, 1, '#ffffff'); }
}
export function scene(g: G, o: SceneOpts, t: number) {
  const me = o.me; g.drawImage(bg(me.bg || 'stube'), 0, 0); fx(g, me.bg, t);
  if (o.solo) {
    table(g, 104, 92, me.table, o.pr, t); avatar(g, 56, 90, me, t, { wave: o.wave }); (PET[me.pet || 'none'] ?? PET.none)(g, 12, 112, t); if (me.pet && me.pet != 'none') mini(g, 46, 118 + Math.sin(t * 3), '#ffd45e'); return;
  }
  avatar(g, 34, 62, me, t, { wave: o.wave });
  if (o.you) avatar(g, 146, 62, o.you, t, { ph: 2 }); else { g.globalAlpha = .45; avatar(g, 146, 62, { color: '#d9cbe6' }, 0, { still: true }); g.globalAlpha = 1; }
  table(g, 56, 94, me.table, o.pr, t);
  const q = [me, o.you ?? {}]; PET[q[0].pet || 'none'](g, 12, 119, t); if (q[0].pet && q[0].pet != 'none') mini(g, 45, 126 + Math.sin(t * 3), '#ffd45e');
  if (q[1].pet && q[1].pet != 'none') { g.save(); g.translate(208, 0); g.scale(-1, 1); PET[q[1].pet](g, 2, 119, t + 1); g.restore(); }
}
// Vorschaubilder 44 x 44
export function thumb(g: G, cat: Slot, id: string, col: string) {
  g.clearRect(0, 0, 48, 48);
  if (cat == 'bg') { g.drawImage(bg(id), 42, 12, 120, 120, 0, 0, 48, 48); return; }
  if (cat == 'table') { g.save(); g.translate(1, 12); g.scale(.44, .6); table(g, 0, 0, id, 1, 1); g.restore(); return; }
  if (cat == 'pet') { (PET[id] ?? PET.none)(g, 8, 14, 1); return; }
  if (cat == 'color') { avatar(g, 5, 0, { color: id }, 1, { still: true }); return; }
  avatar(g, 5, cat == 'hat' ? 20 : 0, { color: col, [cat]: id }, 1, { still: true });
}
const IC: Record<string, (g: G) => void> = {
  coin: g => { blob(g, 0, 0, 16, 16, no(or(rc(1, 4, 11, 11), el(6.5, 3.2, 2.9), el(12.5, 9, 2.9)), el(1, 9, 1.8)), '#4fa3e0'); },
  home: g => { blob(g, 2, 7, 12, 9, rc(0, 0, 12, 9), '#f6dca6'); blob(g, 0, 0, 16, 9, pg([8, 0], [16, 8], [0, 8]), '#d0473f'); R(g, 7, 10, 3, 5, '#7a4220'); },
  list: g => { blob(g, 1, 1, 14, 14, rc(0, 0, 14, 14), '#f6efe0'); [3, 7, 11].forEach(y => { R(g, 4, y, 2, 2, '#2f9d4a'); R(g, 7, y, 5, 1, '#7a4220'); }); },
  train: g => { blob(g, 1, 1, 14, 14, el(7, 7, 6.9), '#f6efe0'); R(g, 7, 4, 2, 5, '#2a1433'); R(g, 8, 8, 4, 2, '#d0473f'); R(g, 6, 0, 4, 2, '#7a4220'); },
  gold: g => { blob(g, 0, 0, 16, 16, no(or(rc(1, 4, 11, 11), el(6.5, 3.2, 2.9), el(12.5, 9, 2.9)), el(1, 9, 1.8)), '#ffb400', { out: '#7a3b00' }); R(g, 5, 6, 1, 5, '#ffffff'); R(g, 3, 8, 5, 1, '#ffffff'); R(g, 9, 11, 2, 2, '#fff6cc'); },
  book: g => { blob(g, 1, 1, 14, 14, rc(0, 0, 14, 14), '#4b64b8'); R(g, 4, 4, 8, 2, '#ffe27a'); R(g, 4, 8, 6, 1, '#cfd8ff'); R(g, 4, 10, 7, 1, '#cfd8ff'); }
};
export function icon(g: G, k: string) { g.clearRect(0, 0, 16, 16); if (k === 'shop') { g.save(); g.scale(.42, .5); g.translate(2, 19); HAT.zauber(g, 0, 0, 0); g.restore() } else IC[k]?.(g) }
