// STIJL (0.234.0): alle plaatjes van het spel als voorgerenderde 3D-modellen (assets/stijl3d/).
// De modellen staan in tools/stijl3d/ en worden getekend met `node tools/stijl3d/bouw.mjs`; js/stijl3d-maten.js
// zegt hoe groot elk plaatje is en hoeveel beelden erin zitten. Zo weten we de maat al voor het plaatje binnen is.
// ?stijl=oud in het adres laat de oude, met code getekende plaatjes zien.
//
// Sleutelkleuren: in de plaatjes staat magenta waar de kleur van het onderdeel komt (leger, steen, blad, dak) en
// groen voor de tweede kleur (de daken en vlaggen van een kasteel). kleurIn() zet daar de echte kleur neer.
import { MATEN } from './stijl3d-maten.js';
import { SLEUTEL, effectOpDoek } from './legereffect.js';

const OUD = (() => { try { return new URLSearchParams(location.search).get('stijl') === 'oud'; } catch (e) { return false; } })();
export const nieuweStijl = () => !OUD;

const BLAUW = '#2f5fc4', ROOD = '#c23a2e';
const rgb = (hex) => { const h = String(hex).replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// ---- laden: een plaatje blijft kort bewaard (blauw en rood gebruiken hetzelfde) en mag daarna weg ----
const bezig = new Map();
let wachtrij = [];
function haalPlaatje(naam) {
  if (!bezig.has(naam)) {
    const i = new Image(); i.src = `assets/stijl3d/${naam}.webp`;
    bezig.set(naam, i.decode().then(() => i));
    bezig.get(naam).catch(() => {}).finally(() => setTimeout(() => bezig.delete(naam), 8000));
  }
  return bezig.get(naam);
}
// Wacht tot alles wat tot nu toe gevraagd is, getekend staat (voor de schaduwen op de kaart).
export async function stijlKlaar() { while (wachtrij.length) { const w = wachtrij; wachtrij = []; await Promise.all(w); } }

// Bladtinten: iets lichter, donkerder, geler of blauwer dan de bladkleur van het landschap.
const TINT = [[1, 1, 1], [1.16, 1.07, 0.9], [0.86, 0.94, 1.04], [1.06, 1.1, 0.94], [0.95, 0.88, 0.9]];
const tint = (k, t) => '#' + rgb(k).map((v, i) => Math.min(255, Math.round(v * t[i])).toString(16).padStart(2, '0')).join('');
const factor = (k) => { const c = rgb(k); return c.map((v) => Math.min(1, v / 255 * 1.2)); };
function kleurIn(ctx, b, h, K, B, blad = false) {
  if (!K && !B) return;
  const beeld = ctx.getImageData(0, 0, b, h), d = beeld.data, k = K && factor(K), g2 = B && factor(B);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let r = d[i], g = d[i + 1], bl = d[i + 2];
    if (k) { const m = Math.min(r, bl) - g; if (m > 0) {
      // blad: in het licht warmer en geler, in de schaduw koeler en blauwer
      const w = blad ? m / 255 - 0.42 : 0; r += m * (k[0] * (1 + w * 0.42) - 1); g += m * k[1] * (1 + w * 0.16); bl += m * (k[2] * (1 - w * 0.5) - 1);
    } }
    if (g2) { const m = d[i + 1] - Math.max(d[i], d[i + 2]); if (m > 0) { r += m * g2[0]; g += m * (g2[1] - 1); bl += m * g2[2]; } }
    d[i] = r; d[i + 1] = g; d[i + 2] = bl;
  }
  ctx.putImageData(beeld, 0, 0);
}

// Eén beeld van een plaatje op een eigen doek. Het doek is er meteen (leeg), de tekening volgt zodra het plaatje binnen is.
// o: K, B (kleuren), spiegel, effect (legendarisch leger), boven (extra ruimte in spelpixels), na(ctx, z)
function doekVan(naam, beeld, o = {}) {
  const m = MATEN[naam], z = m.z, W = m.b * z, H = m.h * z, extra = (o.boven || 0) * z;
  const doek = document.createElement('canvas'); doek.width = W; doek.height = H + extra; doek.leeg = true;
  const f = beeld % m.n, sx = (f % m.kol) * W, sy = Math.floor(f / m.kol) * H;
  doek.klaar = haalPlaatje(naam).then((img) => {
    const ctx = doek.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, sx, sy, W, H, 0, extra, W, H);
    // Een legendarisch leger houdt de sleutelkleur: het patroon komt er straks overheen.
    kleurIn(ctx, W, H + extra, o.effect ? null : o.K, m.B ? o.B : null, o.blad);
    if (o.na) o.na(ctx, z);
    if (o.effect) { const k = document.createElement('canvas'); k.width = W; k.height = H + extra; k.getContext('2d').drawImage(doek, 0, 0); const e = effectOpDoek(k, o.effect, beeld); ctx.clearRect(0, 0, W, H + extra); ctx.drawImage(e, 0, 0); }
    if (o.spiegel) { const c = document.createElement('canvas'); c.width = W; c.height = H + extra; c.getContext('2d').drawImage(doek, 0, 0); ctx.clearRect(0, 0, W, H + extra); ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); }
    delete doek.leeg;
  }).catch((e) => { console.warn('stijl3d mist', naam, e); });
  wachtrij.push(doek.klaar); return doek;
}

// ---- welk plaatje hoort bij welk onderdeel ----
const KONING_NAAM = /^eenheid\.(.+?)(_blauw|_rood|_bond)?$/;
const FIGUUR = { viking: 'rutger' };
function eenheidSleutel(naam, def) {
  const kort = (naam.match(KONING_NAAM) || [])[1] || '';
  if (def.vorm === 'werker') return MATEN['w_' + kort] ? 'w_' + kort : 'w_houthakker';
  if (def.vorm === 'koning') {
    const f = def.figuur || 'koning';
    if (f === 'koning') return def.uitrusting && MATEN['h_koning_' + def.uitrusting] ? 'h_koning_' + def.uitrusting : naam.endsWith('_rood') ? 'h_karelrood' : 'h_koning';
    if (f === 'hoofdpersoon') return def.stok ? 'h_bartholt' : 'h_wessel';
    if (f === 'burger') return MATEN['h_' + kort] ? 'h_' + kort : 'h_dorp1';
    const s = 'h_' + (FIGUUR[f] || f); return MATEN[s] ? s : null;
  }
  return MATEN['m_' + def.vorm] ? 'm_' + def.vorm : MATEN['e_' + def.vorm] ? 'e_' + def.vorm : null;
}
const GEBOUW = { pakhuis: 'voorraadkamer', belegeringswerkplaats: 'belegering' };
function gebouwSleutel(naam, def) {
  if (def.vorm === 'huis') return naam === 'dorp.hut' ? 'g_hut' : naam === 'werk.loods' ? 'g_loods' : 'g_huis';
  if (def.vorm === 'wonder') return 'g_' + (def.stijl || naam.split('.')[1]);
  if (def.vorm === 'kopermijn' && /smederij|ijzerpoort/.test(naam)) return 'g_' + naam.split('.')[1];
  if (def.vorm === 'kazerne' && /heldenzaal/.test(naam)) return 'g_heldenzaal';
  if (def.vorm === 'cel') return def.open ? 'g_cel_open' : 'g_cel';
  if (def.vorm === 'graf') return 'n_graf';
  const v = GEBOUW[def.vorm] || def.vorm;
  return MATEN['g_' + v] ? 'g_' + v : MATEN['v_' + v] ? 'v_' + v : null;
}
const teamKleur = (naam, def) => (def.banier && def.banier[0] === '#' ? def.banier : /^rood\.|_rood$/.test(naam) ? ROOD : BLAUW);

// Een plaatje op een tegel: het anker is de onderste punt van de tegelruit, 16 pixels onder het midden.
function tegel(sprite, beeld, o = {}) {
  const m = MATEN[sprite], v = { beeld: doekVan(sprite, beeld, o), b: m.b, h: m.h + (o.boven || 0), ax: m.ax, ay: m.ay + 16 + (o.boven || 0) };
  if (m.rook) v.rook = m.rook; return v;
}
const reeks = (n, f) => Array.from({ length: n }, (_, i) => f(i));

function eenheid(naam, def) {
  const s = eenheidSleutel(naam, def); if (!s) return null;
  const m = MATEN[s], o = { K: def.kleur || BLAUW, B: teamKleur(naam, def), effect: def.legerEffect };
  const set = (van, n) => ({ rechts: reeks(n, (i) => doekVan(s, van + i, o)), links: reeks(n, (i) => doekVan(s, van + i, { ...o, spiegel: true })) });
  const uit = { ...set(0, 4), b: m.b, h: m.h, ax: m.ax, ay: m.ay, kop: m.kop, houdingen: {} };
  const rij = Object.entries(m.hd || {}); rij.forEach(([h, van], i) => { uit.houdingen[h] = set(van, (rij[i + 1] ? rij[i + 1][1] : m.n) - van); });
  // Wie van dichtbij en van ver vecht, mag in beide houdingen gevraagd worden.
  if (s[0] !== 'w' && !uit.houdingen.sla && uit.houdingen.schiet) uit.houdingen.sla = uit.houdingen.schiet;
  if (def.figuur && def.schiet && !uit.houdingen.schiet) uit.houdingen.schiet = uit.houdingen.sla;
  return uit;
}

// De vlag of de eigen banier van de speler boven op de burcht.
function banier(naam, def) {
  const s = def.stijl ? 'k_banier_a' : 'k_banier', m = MATEN[s], B = teamKleur(naam, def), eigen = def.eigenBanier;
  const boven = 60, voet = m.ay + boven - m.top;   // hoogte in het doek waar de mast begint
  return tegel(s, 0, { K: def.kleur, B, effect: def.legerEffect, boven, na: (ctx, z) => {
    ctx.save(); ctx.scale(z, z); const x = m.ax, h = eigen ? 52 : 40;
    ctx.fillStyle = '#4a321e'; ctx.fillRect(x - 1.2, voet - h, 2.4, h + 3); ctx.fillStyle = '#7a5634'; ctx.fillRect(x - 1.2, voet - h, 0.9, h + 3);
    if (eigen) { const bh = 40, bb = Math.round(bh * 100 / 140); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 3 * z; ctx.shadowOffsetY = 1.5 * z; ctx.drawImage(eigen, x - bb / 2, voet - h - 1, bb, bh); }
    else {
      const y = voet - h + 1, [r, g, b] = rgb(B), vlak = (f, p) => { ctx.fillStyle = `rgb(${[r, g, b].map((v) => Math.min(255, Math.round(v * f)))})`; ctx.beginPath(); p.forEach(([a, c], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a, y + c)); ctx.fill(); };
      vlak(1.12, [[1, 0], [12, 3], [12, 18], [1, 16]]); vlak(0.88, [[12, 3], [24, 1], [19, 9], [24, 17], [12, 18]]); ctx.fillStyle = 'rgba(255,246,214,0.9)'; ctx.beginPath(); [[1, 6], [12, 9], [21.5, 7], [20, 10.5], [12, 12.5], [1, 10.5]].forEach(([a, c], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a, y + c)); ctx.fill();
    }
    ctx.shadowColor = 'transparent'; ctx.fillStyle = '#e6bb48'; ctx.beginPath(); ctx.arc(x, voet - h - 1, 2.1, 0, 7); ctx.fill(); ctx.restore();
  } });
}

// De dijk: de sleutel zegt welke buren ook dijk zijn, of hij van hout is en of er een poort staat (kaart.js dijkSleutel).
const DIJK_BUREN = [1, 2, 4, 8, 16, 32, 64, 128], DIJK_ACHT = [0, 4, 1, 5, 2, 6, 3, 7];   // windrichting 1..8 -> nummer van het stuk
const TEKENVOLGORDE = [7, 0, 3, 4, 6, 1, 2, 5];   // van achter naar voren
function dijk() {
  const klaar = new Map();
  return { kies: 'dijk', maak(sleutel) {
    if (klaar.has(sleutel)) return klaar.get(sleutel);
    const hout = sleutel & 4096, s = hout ? 'd_hout' : 'd_wit', p = hout ? 'd_poorthout' : 'd_poortwit', m = MATEN[s], q = MATEN[p], z = m.z;
    const l = Math.max(m.ax, q.ax), t = Math.max(m.ay, q.ay), r = Math.max(m.b - m.ax, q.b - q.ax), o = Math.max(m.h - m.ay, q.h - q.ay), doek = document.createElement('canvas');
    doek.width = (l + r) * z; doek.height = (t + o) * z; doek.leeg = true;
    const stukken = [...TEKENVOLGORDE.filter((i) => i !== 5 && i !== 2 && i !== 1 && i !== 6), 8, 6, 1, 2, 5].filter((i) => i === 8 || sleutel & DIJK_BUREN[i]).map((i) => [m, doekVan(s, i, { B: ROOD })]);
    if (sleutel & 8192) { const hi = (sleutel >> 14) & 15, wi = (sleutel >> 8) & 15; stukken.push([q, doekVan(p, DIJK_ACHT[(hi || wi || 4) - 1], { B: ROOD })]); }
    doek.klaar = Promise.all(stukken.map(([, d]) => d.klaar)).then(() => { const ctx = doek.getContext('2d'); for (const [v, d] of stukken) { ctx.drawImage(d, (l - v.ax) * z, (t - v.ay) * z); d.width = 0; } delete doek.leeg; });
    wachtrij.push(doek.klaar);
    const v = { beeld: doek, b: l + r, h: t + o, ax: l, ay: t + 16, geenSchaduw: true }; klaar.set(sleutel, v); return v;
  } };
}

// De vorm van de schaduw: r = straal van de kroon, onder = waar de kroon begint, h = tot hoe hoog, punt = spits.
function boomSchaduw(soort, m) {
  const h = m.ay - 8, r = m.b / 2 - 4;
  if (/^struik/.test(soort)) return { r: 13, h: 12 };
  if (/den$|spar/.test(soort)) return { r, onder: 8, h, punt: true };
  if (/dor|kaal|dood/.test(soort)) return { r: 5, onder: 0, h: h * 0.75 };
  return { r: r * 0.86, onder: h * 0.5, h: h * 0.86 };
}

// Geeft het onderdeel in de nieuwe stijl, of null als er geen model van is (dan tekent kunst.js het, zoals de grond).
export function stijlAsset(naam, def) {
  if (OUD || def.vorm === 'grond') return null;
  const v = def.vorm, o = { K: def.kleur, B: teamKleur(naam, def), effect: def.legerEffect };
  if (['muur', 'toren', 'wachttoren', 'moordgatentoren', 'poort'].includes(v)) {
    const s = 'k_' + v + (def.uitvoering ? '_' + def.uitvoering : def.hoogteFactor > 1 ? '_hoog' : ''); if (!MATEN[s]) return null;
    if (v === 'muur') return { kies: 'masker', varianten: reeks(16, (i) => tegel(s, i, o)) };
    if (v === 'poort') return { kies: 'poort', varianten: [0, 9].map((van) => { const hek = reeks(9, (i) => tegel(s, van + i, o)); hek[0].hek = hek; return hek[0]; }) };
    return tegel(s, 0, o);
  }
  if (v === 'burcht') { if (def.banier) return banier(naam, def); const s = def.stijl ? 'k_burcht_a' : 'k_burcht'; return { kies: 'masker', varianten: reeks(16, (i) => tegel(s, i, o)) }; }
  if (v === 'kampvloer' || v === 'erf') return { ...tegel(v === 'erf' ? 'g_erf' : 'k_kampvloer', 0, o), geenSchaduw: true };
  if (v === 'kampburcht') return tegel('k_kampburcht', 0, o);
  if (v === 'dijk') return dijk();
  if (v === 'boom') {
    const lijst = Array.isArray(def.stijl) && def.stijl.length ? def.stijl : ['loof', 'loof', 'loof', 'den', 'den', 'loof', 'struik'], teller = {};
    // Elke boom uit de lijst komt twee keer voor: gewoon en gespiegeld, met net een andere vorm en tint. Zo wordt een bos geen stempel.
    return { kies: 'toeval', varianten: [...lijst, ...lijst].map((soort, q) => {
      const s = MATEN['n_' + soort] ? 'n_' + soort : 'n_loof', i = teller[s] = (teller[s] ?? -1) + 1, om = q >= lijst.length;
      const v = tegel(s, i % MATEN[s].n, { K: tint(def.kleur || '#3f7a36', TINT[(i * 3 + (om ? 1 : 0)) % TINT.length]), blad: true, spiegel: om }); v.schaduw = boomSchaduw(soort, MATEN[s]); if (om) v.ax = v.b - v.ax; return v;
    }) };
  }
  if (v === 'rots') return naam === 'object.ijzer' || def.accent ? { ...tegel('n_ijzer', 0, o), schaduw: { r: 16, h: 24, punt: true } } : { kies: 'toeval', varianten: reeks(3, (i) => ({ ...tegel(def.sneeuw ? 'n_steen_sneeuw' : 'n_steen', i, o), schaduw: { r: 16, h: 24, punt: true } })) };
  if (v === 'schip' || v === 'visboot') {
    const s = v === 'visboot' ? 's_visboot' : def.draak ? 's_viking' : 's_schip', m = MATEN[s], K = def.zeil || def.kleur;
    return { varianten: reeks(m.n * 2, (i) => ({ beeld: doekVan(s, i >> 1, { K, spiegel: i % 2 === 1 }), b: m.b, h: m.h, ax: m.ax, ay: m.ay })) };
  }
  if (naam.startsWith('eenheid.')) return eenheid(naam, def);
  const s = gebouwSleutel(naam, def); if (!s) return null;
  const m = MATEN[s], kleur = (i) => { const k = def[m.kv || 'kleur']; return Array.isArray(k) ? k[i % k.length] : k || (v === 'steenhouwer' ? '#7a5c40' : BLAUW); }, B = v === 'haven' ? def.dak : o.B;
  const a = m.n > 1 ? { kies: 'toeval', varianten: reeks(m.n, (i) => tegel(s, i, { K: kleur(i), B })) } : tegel(s, 0, { K: kleur(0), B });
  if (v === 'kuil' || v === 'kraaienpoot') a.geenSchaduw = true;
  return a;
}

// Voor de Store: één los plaatje van een onderdeel. beeld telt binnen de houding ('lopen', 'sla', 'schiet', ...).
export function stijlBeeld(naam, def, { houding = 'lopen', beeld = 0, links = false } = {}) {
  if (OUD) return null;
  const o = { K: def.kleur, B: teamKleur(naam, def), effect: def.legerEffect || (def.kleur === SLEUTEL ? def.effect : null), spiegel: links };
  if (naam.startsWith('eenheid.')) { const s = eenheidSleutel(naam, def); if (!s) return null; const m = MATEN[s], van = houding === 'lopen' ? 0 : (m.hd || {})[houding] ?? (m.hd || {}).schiet ?? 0; return doekVan(s, van + beeld, o); }
  const a = stijlAsset(naam, { ...def, legerEffect: o.effect }); return a && (a.beeld || a.varianten[beeld].beeld);
}

export const aantalLos = (s) => (OUD || !MATEN[s] ? 0 : MATEN[s].n);
// Eén plaatje uit de map met zijn maat en voetpunt, voor wat geen onderdeel in assets.json is (js/ijs.js). null in de oude stijl.
export function stijlLos(s, beeld, links = false, K = null) { const m = MATEN[s]; return OUD || !m ? null : { beeld: doekVan(s, beeld, { spiegel: links, K }), b: m.b, h: m.h, ax: links ? m.b - m.ax : m.ax, ay: m.ay }; }

// Een losse kopie voor een kaart of menu, strak bijgesneden. Is het plaatje nog onderweg, dan vult de kopie zich later.
// max: hooguit zo hoog in doekpixels. naBeeld(kopie) wordt aangeroepen als de tekening erop staat.
export function losDoek(bron, { max = 0, naBeeld = null } = {}) {
  const c = document.createElement('canvas'); c.width = 1; c.height = 1;
  const zet = () => {
    const w = bron.width || bron.naturalWidth, h = bron.height || bron.naturalHeight; if (!w || !h) return;
    const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(bron, 0, 0);
    const d = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 12) { const px = p % w, py = (p / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    if (x1 < x0) return;
    const b = x1 - x0 + 1, hh = y1 - y0 + 1, f = max && hh > max ? max / hh : 1;
    c.width = Math.max(1, Math.round(b * f)); c.height = Math.max(1, Math.round(hh * f)); const cx = c.getContext('2d'); cx.imageSmoothingQuality = 'high'; cx.drawImage(t, x0, y0, b, hh, 0, 0, c.width, c.height);
    if (naBeeld) naBeeld(c);
  };
  if (bron.leeg && bron.klaar) bron.klaar.then(zet); else zet();
  return c;
}
