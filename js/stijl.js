// STIJL (proef, 0.234.0): legt een andere grafische look over de getekende plaatjes.
// Alleen voor het vergelijken van richtingen: start het spel met ?stijl=olie of ?stijl=zacht.
// Zonder parameter gebeurt er niets. Dit is een filter op de bestaande plaatjes, geen nieuwe tekeningen.

const STIJLEN = {
  // Geschilderd: zachte penseelrand, warm licht van linksboven, donkere bruine rand, lichte korrel.
  olie: { zacht: 0.55, verzadig: 1.14, warm: [1.05, 1.0, 0.9], boven: 1.13, onder: 0.8, links: 1.07, rechts: 0.9, korrel: 0.055, rand: [38, 26, 18, 0.6], glans: 0 },
  // Zacht 3D: vollere kleuren, gladde vlakken, ambient occlusion onderin, glans op de randen linksboven, blauwe rand.
  zacht: { zacht: 0.85, verzadig: 1.32, warm: [1.0, 1.0, 1.0], boven: 1.12, onder: 0.74, links: 1.1, rechts: 0.88, korrel: 0.0, rand: [26, 38, 74, 0.85], glans: 38 },
};

const klaar = new WeakSet();

export function gekozenStijl() {
  try { const n = new URLSearchParams(location.search).get('stijl'); return STIJLEN[n] ? n : null; } catch (e) { return null; }
}

function pas(doek, S) {
  if (klaar.has(doek)) return;
  klaar.add(doek);
  const w = doek.width, h = doek.height;
  if (w < 4 || h < 4) return;
  const ctx = doek.getContext('2d');
  const beeld = ctx.getImageData(0, 0, w, h);
  const d = beeld.data;
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];

  // Hoogte van het opake deel, voor de verloop van boven naar onder
  let top = h, bodem = 0, links = w, rechts = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (y < top) top = y; if (y > bodem) bodem = y; if (x < links) links = x; if (x > rechts) rechts = x; }
  if (bodem <= top) return;
  const hh = bodem - top || 1, bw = rechts - links || 1;

  const bron = new Uint8ClampedArray(d);
  const uit = new Uint8ClampedArray(d.length);
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const a = bron[i + 3];
    if (a < 8) continue;
    // 1. Zachter maken: gewogen gemiddelde van de buren die ook gevuld zijn
    let r = 0, g = 0, b = 0, t = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = (yy * w + xx) * 4;
      const wa = bron[j + 3] / 255 * (dx === 0 && dy === 0 ? 2 : 1);
      r += bron[j] * wa; g += bron[j + 1] * wa; b += bron[j + 2] * wa; t += wa;
    }
    r = bron[i] * (1 - S.zacht) + (r / t) * S.zacht; g = bron[i + 1] * (1 - S.zacht) + (g / t) * S.zacht; b = bron[i + 2] * (1 - S.zacht) + (b / t) * S.zacht;
    // 2. Verloop: lichter boven en links, donkerder onder en rechts
    const vy = (y - top) / hh, vx = (x - links) / bw;
    const lees = (S.boven + (S.onder - S.boven) * Math.min(1, Math.max(0, vy))) * (S.links + (S.rechts - S.links) * Math.min(1, Math.max(0, vx))) / ((S.links + S.rechts) / 2);
    r *= lees; g *= lees; b *= lees;
    // 3. Kleur: verzadiging en warmte
    const grijs = 0.3 * r + 0.59 * g + 0.11 * b;
    r = grijs + (r - grijs) * S.verzadig; g = grijs + (g - grijs) * S.verzadig; b = grijs + (b - grijs) * S.verzadig;
    r *= S.warm[0]; g *= S.warm[1]; b *= S.warm[2];
    // 4. Korrel
    if (S.korrel) { const k = 1 + (rnd() - 0.5) * 2 * S.korrel; r *= k; g *= k; b *= k; }
    // 5. Glans op randen die naar linksboven kijken
    if (S.glans && (A(x - 2, y - 2) < 40 || A(x - 2, y) < 40 || A(x, y - 2) < 40)) { r += S.glans; g += S.glans; b += S.glans * 0.9; }
    uit[i] = r; uit[i + 1] = g; uit[i + 2] = b; uit[i + 3] = a;
  }
  // 6. Rand om het plaatje: 2 pixels (1 spelpixel) donker
  const [rr, rg, rb, ra] = S.rand;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (uit[i + 3] > 8) continue;
    let buur = 0;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) buur = Math.max(buur, A(x + dx, y + dy));
    if (buur > 100) { uit[i] = rr; uit[i + 1] = rg; uit[i + 2] = rb; uit[i + 3] = Math.round(255 * ra * Math.min(1, buur / 255)); }
  }
  d.set(uit);
  ctx.putImageData(beeld, 0, 0);
}

function loop(obj, S, diep = 0) {
  if (!obj || diep > 4) return;
  if (typeof HTMLCanvasElement !== 'undefined' && obj instanceof HTMLCanvasElement) { pas(obj, S); return; }
  if (Array.isArray(obj)) { for (const x of obj) loop(x, S, diep + 1); return; }
  if (typeof obj === 'object') for (const k of Object.keys(obj)) { const v = obj[k]; if (v && typeof v === 'object') loop(v, S, diep + 1); }
}

// Naam: de assetnaam. Grond blijft zoals het is (tegels moeten op elkaar aansluiten).
export function stijlPas(naam, asset) {
  const n = gekozenStijl();
  if (!n || naam.startsWith('grond')) return asset;
  try { loop(asset, STIJLEN[n]); } catch (e) { console.warn('stijl', naam, e); }
  return asset;
}
