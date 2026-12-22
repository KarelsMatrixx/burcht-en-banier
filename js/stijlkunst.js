// STIJLKUNST (proef 0.234.0): vijf onderdelen opnieuw getekend in twee grafische richtingen.
//   'a' = geschilderd (penseelachtig, warm licht, ruwe steen)
//   'b' = zacht 3D (strakke vormen, verzadigde kleur, glans, dikke rand)
// Alleen voor vergelijken: ?stijl=olie of ?stijl=zacht. Eén houding, één kijkrichting per onderdeel.

const TB = 64, HB = 32, HH = 16;

export const STIJL = {
  a: { id: 'a', rij: 7.5, breed: 13, jit: 0.07, rond: 1.3, bevel: 0.7, korrel: 1, mos: true,
    warm: 'rgba(255,190,120,0.14)', koel: 'rgba(70,50,110,0.24)', rand: [44, 30, 20], randA: 0.6, randPx: 0.7, verz: 1.1, glans: 0 },
  b: { id: 'b', rij: 9, breed: 17, jit: 0.035, rond: 2.2, bevel: 1.1, korrel: 0, mos: false,
    warm: 'rgba(255,236,180,0.10)', koel: 'rgba(50,60,150,0.2)', rand: [22, 32, 70], randA: 0.92, randPx: 1.3, verz: 1.32, glans: 1 },
};

// ---------- kleur ----------
function rgb(h) { if (h.startsWith('rgb')) return h.match(/[\d.]+/g).slice(0, 3).map(Number); const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h, s, l];
}
function uitHsl([h, s, l]) {
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
}
// kl: lichter/donkerder (dl), verzadiging (ds, factor), tint (dh)
export function kl(hex, dl = 0, ds = 1, dh = 0) {
  const [h, s, l] = hsl(rgb(hex));
  const [r, g, b] = uitHsl([(h + dh + 1) % 1, Math.min(1, s * ds), Math.min(1, Math.max(0, l + dl))]);
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}
function toeval(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
const kleurLijn = (hex) => hex;
function verloop(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) g.addColorStop(t, c); return g; }
function rondRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function poly(ctx, pts, vul, lijn, lw = 1) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
  if (vul) { ctx.fillStyle = vul; ctx.fill(); }
  if (lijn) { ctx.strokeStyle = lijn; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function ovaal(ctx, x, y, rx, ry, vul) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = vul; ctx.fill(); }

// Een doek voorbereiden: wissen en op spelmaat zetten.
function doek(c, b) { const s = c.width / b; const ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.setTransform(s, 0, 0, s, 0, 0); return ctx; }

// Rand om de vorm (pixelpas): gebruikt voor losse poppetjes en bomen, niet voor muurtegels.
function rondom(c, P, schaal) {
  const ctx = c.getContext('2d'); const w = c.width, h = c.height;
  const bm = ctx.getImageData(0, 0, w, h); const d = bm.data;
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  const uit = new Uint8ClampedArray(d.length);
  const rr = Math.max(1, Math.round(P.randPx * schaal));
  const offs = []; for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) if (dx * dx + dy * dy <= rr * rr + 0.5 && (dx || dy)) offs.push([dx, dy]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 20) continue;
    let m = 0; for (const [dx, dy] of offs) { const a = A(x + dx, y + dy); if (a > m) m = a; if (m > 200) break; }
    if (m > 60) { uit[i] = P.rand[0]; uit[i + 1] = P.rand[1]; uit[i + 2] = P.rand[2]; uit[i + 3] = Math.round(255 * P.randA * Math.min(1, m / 255)); }
  }
  for (let i = 0; i < d.length; i += 4) if (uit[i + 3]) { d[i] = uit[i]; d[i + 1] = uit[i + 1]; d[i + 2] = uit[i + 2]; d[i + 3] = uit[i + 3]; }
  ctx.putImageData(bm, 0, 0);
}

// ---------- muurvlak met steen ----------
// Lokale coördinaten: x langs de onderrand (px), y omhoog (px). helling: schermhelling van de onderrand.
function inVlak(ctx, ox, oy, helling, W, H, teken) {
  ctx.save(); ctx.transform(1, helling, 0, -1, ox, oy);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); teken(); ctx.restore();
}

function steenVlak(ctx, W, H, licht, kleur, P, rnd) {
  const basis = licht ? kl(kleur, -0.02, P.verz) : kl(kleur, -0.12, P.verz, -0.01);
  ctx.fillStyle = kl(kleur, -0.3, 1); ctx.fillRect(0, 0, W, H);
  const rij = P.rij;
  for (let r = 0, v = 0; v < H + rij; r++, v += rij) {
    let x = -((r * 0.37 + rnd() * 0.6) * P.breed) % P.breed;
    while (x < W) {
      const w = P.breed * (0.75 + rnd() * 0.5);
      const j = (rnd() - 0.5) * 2 * P.jit;
      ctx.fillStyle = kl(basis, j, 1, (rnd() - 0.5) * 0.01);
      rondRect(ctx, x + 0.5, v + 0.5, w - 1, rij - 1, P.rond); ctx.fill();
      // licht op de bovenrand, schaduw onder de onderrand van elke steen
      ctx.fillStyle = `rgba(255,248,225,${0.16 * P.bevel})`; ctx.fillRect(x + 1.2, v + rij - 1.6, w - 2.4, 0.9);
      ctx.fillStyle = `rgba(20,14,8,${0.2 * P.bevel})`; ctx.fillRect(x + 1, v + 0.5, w - 2, 0.9);
      x += w;
    }
  }
  // schaduw onderin (aarde), lichte rand boven, strepen en mos
  ctx.fillStyle = verloop(ctx, 0, 0, 0, 14, [[0, 'rgba(25,18,10,0.42)'], [1, 'rgba(25,18,10,0)']]); ctx.fillRect(0, 0, W, 14);
  ctx.fillStyle = verloop(ctx, 0, H - 9, 0, H, [[0, 'rgba(255,245,220,0)'], [1, 'rgba(255,245,220,0.12)']]); ctx.fillRect(0, H - 9, W, 9);
  if (P.korrel) {
    for (let i = 0; i < 5; i++) { const x = rnd() * W; ctx.fillStyle = 'rgba(30,22,14,0.07)'; ctx.fillRect(x, rnd() * H * 0.3, 1.1, H * (0.3 + rnd() * 0.5)); }
    if (P.mos) for (let i = 0; i < 5; i++) { ovaal(ctx, rnd() * W, 1 + rnd() * 5, 2 + rnd() * 4, 1.4 + rnd() * 1.6, `rgba(${70 + rnd() * 25},${98 + rnd() * 30},44,0.5)`); }
  }
  ctx.fillStyle = licht ? P.warm : P.koel; ctx.fillRect(0, 0, W, H);
}

// Een kubus met drie vlakken. hw/hh: halve breedte/hoogte van de ruit, H: hoogte. fijn: zonder steentextuur (kantelen).
function kubus(ctx, cx, cy, hw, hh, H, kleur, P, rnd, fijn = false) {
  const L = [cx - hw, cy], B = [cx, cy + hh], R = [cx + hw, cy], T = [cx, cy - hh];
  const op = ([x, y]) => [x, y - H];
  const hel = hh / hw;
  if (fijn) {
    poly(ctx, [L, B, op(B), op(L)], verloop(ctx, 0, cy - H, 0, cy + hh, [[0, kl(kleur, 0.08, P.verz)], [1, kl(kleur, -0.12, P.verz)]]));
    poly(ctx, [B, R, op(R), op(B)], verloop(ctx, 0, cy - H, 0, cy + hh, [[0, kl(kleur, -0.1, P.verz)], [1, kl(kleur, -0.3, P.verz)]]));
  } else {
    inVlak(ctx, L[0], L[1], hel, hw, H, () => steenVlak(ctx, hw, H, true, kleur, P, rnd));
    inVlak(ctx, B[0], B[1], -hel, hw, H, () => steenVlak(ctx, hw, H, false, kleur, P, rnd));
  }
  poly(ctx, [op(L), op(B), op(R), op(T)], verloop(ctx, cx - hw, cy - H, cx + hw, cy - H + hh, [[0, kl(kleur, 0.08, P.verz)], [1, kl(kleur, -0.04, P.verz)]]));
  // plaatnaden op het dak van de muur (geschilderd) of een lichte rand (3D)
  ctx.strokeStyle = `rgba(${P.rand[0]},${P.rand[1]},${P.rand[2]},${P.id === 'a' ? 0.18 : 0.12})`; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(cx - hw / 2, cy - H - hh / 2 + 0); ctx.lineTo(cx + hw / 2, cy - H + hh / 2); ctx.moveTo(cx + hw / 2, cy - H - hh / 2); ctx.lineTo(cx - hw / 2, cy - H + hh / 2); ctx.stroke();
  // lichtrand bovenop
  ctx.strokeStyle = 'rgba(255,250,230,0.38)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(...op(L)); ctx.lineTo(...op(B)); ctx.stroke();
  ctx.strokeStyle = `rgba(${P.rand[0]},${P.rand[1]},${P.rand[2]},${P.randA * 0.7})`; ctx.lineWidth = P.id === 'a' ? 0.8 : 1.1;
  ctx.beginPath(); ctx.moveTo(...B); ctx.lineTo(...op(B)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(...op(R)); ctx.lineTo(...op(B)); ctx.stroke();
  return { L, B, R, T, op };
}

function boogGat(ctx, x, v, w, h, P, gloed, kader) {
  const pad = 1.3;
  const pad2 = (ww, hh, dx = 0) => {
    ctx.beginPath(); ctx.moveTo(x - ww / 2, v); ctx.lineTo(x - ww / 2, v + hh * 0.62); ctx.quadraticCurveTo(x - ww / 2, v + hh, x, v + hh); ctx.quadraticCurveTo(x + ww / 2, v + hh, x + ww / 2, v + hh * 0.62); ctx.lineTo(x + ww / 2, v); ctx.closePath();
  };
  pad2(w + pad * 2, h + pad); ctx.fillStyle = kader; ctx.fill();
  pad2(w, h); ctx.fillStyle = verloop(ctx, 0, v, 0, v + h, [[0, gloed ? (P.id === 'a' ? '#8a4a18' : '#b2741c') : '#1a1410'], [0.5, gloed ? (P.id === 'a' ? '#e89a3c' : '#ffc94a') : '#241b14'], [1, gloed ? '#3a2410' : '#120d09']]); ctx.fill();
  if (gloed) { ctx.fillStyle = 'rgba(30,18,10,0.7)'; ctx.fillRect(x - 0.35, v + 0.5, 0.7, h * 0.85); ctx.fillRect(x - w / 2, v + h * 0.42, w, 0.7); }
  ctx.fillStyle = 'rgba(255,248,225,0.4)'; ctx.fillRect(x - w / 2 - pad, v - 0.3, w + pad * 2, 1);
}

// ---------- BURCHT (muurtegel met vier randen) ----------
export function burchtTegel(c, b, def, masker, P, naam) {
  const ctx = doek(c, b);
  const h = c.height / (c.width / b);
  const cx = b / 2, cy = h - 1 - HH;
  const H = def.hoogte;
  const top = cy - H;
  const rnd = toeval(naam + masker + P.id);
  const steen = def.kleur;
  const k = kubus(ctx, cx, cy, HB + 1, HH + 0.5, H, steen, P, rnd);
  const hel = (HH + 0.5) / (HB + 1);
  const rechtsVrij = !(masker & 2), linksVrij = !(masker & 4);
  // vensters (boogvormig, warm licht) en een kraag van stenen onder de rand
  const kader = kl(steen, 0.16, 0.9);
  for (const deel of [0.3, 0.6]) {
    if (linksVrij) inVlak(ctx, k.L[0], k.L[1], hel, HB + 1, H, () => boogGat(ctx, 16, 8 + H * deel, 5.2, 11, P, true, kader));
    if (rechtsVrij) inVlak(ctx, k.B[0], k.B[1], -hel, HB + 1, H, () => boogGat(ctx, 16, 8 + H * deel, 5.2, 11, P, true, kader));
  }
  if (masker === 13) {
    inVlak(ctx, k.B[0], k.B[1], -hel, HB + 1, H, () => {
      const x = 16.5, w = 14;
      ctx.beginPath(); ctx.moveTo(x - w / 2 - 1.4, 0); ctx.lineTo(x - w / 2 - 1.4, 17); ctx.quadraticCurveTo(x - w / 2 - 1.4, 31, x, 31); ctx.quadraticCurveTo(x + w / 2 + 1.4, 31, x + w / 2 + 1.4, 17); ctx.lineTo(x + w / 2 + 1.4, 0); ctx.closePath(); ctx.fillStyle = kl(steen, 0.2, 0.9); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - w / 2, 0); ctx.lineTo(x - w / 2, 16); ctx.quadraticCurveTo(x - w / 2, 28, x, 28); ctx.quadraticCurveTo(x + w / 2, 28, x + w / 2, 16); ctx.lineTo(x + w / 2, 0); ctx.closePath();
      ctx.fillStyle = verloop(ctx, x - w / 2, 0, x + w / 2, 0, [[0, '#6b4524'], [1, '#4a2e17']]); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(20,12,6,0.55)'; ctx.lineWidth = 0.6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 5, 0); ctx.lineTo(x - w / 2 + i * w / 5, 30); ctx.stroke(); }
      ctx.fillStyle = '#2a2420'; for (const v of [7, 15, 23]) ctx.fillRect(x - w / 2, v, w, 1.5);
      ctx.fillStyle = '#c8b27a'; for (const v of [7, 15, 23]) ctx.fillRect(x + 4, v + 0.2, 1.3, 1.1);
      ctx.restore();
    });
  }
  // kantelen langs vrije randen, eerst de achterste
  const randen = [[1, k.T, k.R], [8, k.L, k.T], [2, k.R, k.B], [4, k.B, k.L]];
  const merlon = (x, y) => kubus(ctx, x, y - H, 4.6, 2.5, 8, steen, P, rnd, true);
  for (const [bit, Pp, Q] of randen) {
    if (masker & bit) continue;
    for (const deel of [0.25, 0.75]) { const x = Pp[0] + (Q[0] - Pp[0]) * deel, y = Pp[1] + (Q[1] - Pp[1]) * deel; merlon(cx + (x - cx) * 0.83, cy + (y - cy) * 0.83); }
  }
  for (const [bits, hk] of [[9, k.T], [3, k.R], [6, k.B], [12, k.L]]) { if (masker & bits) continue; merlon(cx + (hk[0] - cx) * 0.8, cy + (hk[1] - cy) * 0.8); }
  // opbouw met vlag, alleen op de bannier-tegel
  if (def.banier) {
    const hoog = 34, top2 = cy - H;
    kubus(ctx, cx, top2, 21, 10.5, hoog, steen, P, rnd);
    const dak = top2 - hoog;
    inVlak(ctx, cx - 21, top2, 10.5 / 21, 21, hoog, () => { boogGat(ctx, 10.5, 9, 4.6, 10, P, true, kader); });
    inVlak(ctx, cx, top2 + 10.5, -10.5 / 21, 21, hoog, () => { boogGat(ctx, 10.5, 9, 4.6, 10, P, true, kader); });
    for (const [bit, Pp, Q] of [[0, [0, -10.5], [21, 0]], [0, [-21, 0], [0, -10.5]], [0, [21, 0], [0, 10.5]], [0, [0, 10.5], [-21, 0]]]) for (const deel of [0.5]) { const x = Pp[0] + (Q[0] - Pp[0]) * deel, y = Pp[1] + (Q[1] - Pp[1]) * deel; kubus(ctx, cx + x * 0.82, dak + y * 0.82, 3.6, 1.9, 6, steen, P, rnd, true); }
    vlag(ctx, cx, dak - 2, def.banier, P);
  }
}

function vlag(ctx, x, y, kleur, P) {
  const hoogte = 38;
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(x - 0.9, y - hoogte, 1.8, hoogte);
  const dk = (c) => kl(c, -0.16, 1.05);
  const doekPad = [[x + 0.9, y - hoogte + 2], [x + 12, y - hoogte + 0.5], [x + 22, y - hoogte + 3], [x + 18, y - hoogte + 8], [x + 23, y - hoogte + 13], [x + 12, y - hoogte + 14.2], [x + 0.9, y - hoogte + 15]];
  poly(ctx, doekPad, verloop(ctx, x, y - hoogte, x + 22, y - hoogte + 14, [[0, kl(kleur, 0.1, P.verz)], [1, dk(kleur)]]), `rgba(${P.rand[0]},${P.rand[1]},${P.rand[2]},0.6)`, 0.6);
  ctx.strokeStyle = 'rgba(255,240,200,0.5)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x + 2, y - hoogte + 6); ctx.quadraticCurveTo(x + 11, y - hoogte + 4.5, x + 19, y - hoogte + 8); ctx.stroke();
  ovaal(ctx, x, y - hoogte - 0.5, 1.9, 1.9, '#e0bb52');
}

export const BURCHT_TEGEL = burchtTegel;
export { doek, rondom, toeval, poly, ovaal, verloop, rondRect, vlag, inVlak, boogGat };

// ---------- HUIS ----------
export function huis(c, b, def, variant, P, naam) {
  const ctx = doek(c, b);
  const h = c.height / (c.width / b);
  const rnd = toeval(naam + variant + P.id);
  const hb = 25, hh = 12.5, wand = 15, nok = 16;
  const cx = b / 2, cy = h - 1 - HH;
  const L = [cx - hb, cy], R = [cx + hb, cy], B = [cx, cy + hh], T = [cx, cy - hh];
  const op = ([x, y], v) => [x, y - v];
  const Lt = op(L, wand), Rt = op(R, wand), Bt = op(B, wand), Tt = op(T, wand);
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const nokL = op(mid(Lt, Bt), nok), nokR = op(mid(Rt, Tt), nok);
  const pleister = def.wand || '#dccfb2';
  const dak = (def.daken && def.daken[variant % def.daken.length]) || (def.pannen ? '#6d7f9a' : '#c9a456');
  const hout = P.id === 'a' ? '#4a3220' : '#5a3a1f';
  const hel = hh / hb;
  // linkervlak (puntgevel): pleister met houten raamwerk
  const gevel = (ox, oy, helling, W, lit, metDak) => inVlak(ctx, ox, oy, helling, W, wand + (metDak ? nok : 0), () => {
    ctx.fillStyle = verloop(ctx, 0, 0, 0, wand, [[0, kl(pleister, lit ? -0.06 : -0.18, P.verz)], [1, kl(pleister, lit ? 0.02 : -0.1, P.verz)]]); ctx.fillRect(0, 0, W, wand + nok);
    if (P.korrel) for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(90,70,45,${0.05 + rnd() * 0.06})`; ctx.fillRect(rnd() * W, rnd() * wand, 1 + rnd() * 3, 0.9); }
    ctx.fillStyle = hout; ctx.fillRect(0, 0, W, 1.8); ctx.fillRect(0, wand - 1.4, W, 1.6); ctx.fillRect(0, 0, 1.6, wand); ctx.fillRect(W - 1.6, 0, 1.6, wand); ctx.fillRect(W / 2 - 0.8, 0, 1.6, wand);
    ctx.strokeStyle = hout; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(1.6, 1.8); ctx.lineTo(W / 2 - 0.8, wand - 1.4); ctx.moveTo(W - 1.6, 1.8); ctx.lineTo(W / 2 + 0.8, wand - 1.4); ctx.stroke();
    ctx.fillStyle = lit ? P.warm : P.koel; ctx.fillRect(0, 0, W, wand + nok);
  });
  gevel(L[0], L[1], hel, hb, true, false);
  // gevelpunt boven het linkervlak
  poly(ctx, [Lt, Bt, nokL], verloop(ctx, 0, nokL[1], 0, Lt[1], [[0, kl(pleister, -0.05, P.verz)], [1, kl(pleister, -0.12, P.verz)]]), null);
  ctx.strokeStyle = hout; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...Lt); ctx.lineTo(...nokL); ctx.lineTo(...Bt); ctx.stroke();
  ctx.fillStyle = P.warm; poly(ctx, [Lt, Bt, nokL], P.warm);
  // raampje in de gevelpunt
  ctx.save(); ctx.transform(1, hel, 0, -1, L[0], L[1]);
  ctx.fillStyle = '#2a1d12'; ctx.fillRect(hb / 2 - 2.4, wand + 3, 4.8, 5); ctx.fillStyle = P.id === 'a' ? '#e2a14a' : '#ffd05a'; ctx.fillRect(hb / 2 - 1.7, wand + 3.7, 3.4, 3.6); ctx.restore();
  // rechtervlak: wand met deur en twee ramen
  const vensterW = (x, v) => { ctx.fillStyle = kl(hout, 0.02); ctx.fillRect(x - 3.6, v - 0.6, 7.2, 7.2); const g = verloop(ctx, 0, v, 0, v + 6, [[0, P.id === 'a' ? '#8e5a24' : '#c4871f'], [1, P.id === 'a' ? '#e9a647' : '#ffd25a']]); ctx.fillStyle = g; ctx.fillRect(x - 2.7, v + 0.3, 5.4, 5.4); ctx.fillStyle = hout; ctx.fillRect(x - 0.3, v + 0.3, 0.6, 5.4); ctx.fillRect(x - 2.7, v + 2.7, 5.4, 0.6); ctx.fillStyle = kl('#6e8a4a', -0.05); ctx.fillRect(x - 3.8, v - 1.4, 7.6, 1.6); };
  inVlak(ctx, B[0], B[1], -hel, hb, wand, () => {
    ctx.fillStyle = verloop(ctx, 0, 0, 0, wand, [[0, kl(pleister, -0.2, P.verz)], [1, kl(pleister, -0.12, P.verz)]]); ctx.fillRect(0, 0, hb, wand);
    if (P.korrel) for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(70,55,40,${0.05 + rnd() * 0.07})`; ctx.fillRect(rnd() * hb, rnd() * wand, 1 + rnd() * 3, 0.9); }
    ctx.fillStyle = hout; ctx.fillRect(0, 0, hb, 1.8); ctx.fillRect(0, wand - 1.4, hb, 1.6); for (const x of [0, hb / 2, hb - 1.6]) ctx.fillRect(x, 0, 1.6, wand);
    // deur
    ctx.fillStyle = '#51341c'; rondRect(ctx, 14.4, 1.2, 6, 9.5, 1.6); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(17.2, 1.4, 0.4, 9); ctx.fillStyle = '#d6b56a'; ctx.fillRect(19, 5, 0.9, 0.9);
    vensterW(6.8, 5); vensterW(hb - 3.6 - 0.6, 5);
    ctx.fillStyle = P.koel; ctx.fillRect(0, 0, hb, wand);
    ctx.fillStyle = verloop(ctx, 0, 0, 0, 7, [[0, 'rgba(20,14,8,0.35)'], [1, 'rgba(20,14,8,0)']]); ctx.fillRect(0, 0, hb, 7);
  });
  // dakvlak rechtsvoor met panlatten en pannen, in lokale coördinaten
  const U = [Rt[0] - Bt[0], Rt[1] - Bt[1]], V = [nokL[0] - Bt[0], nokL[1] - Bt[1]];
  const Lu = Math.hypot(...U), Lv = Math.hypot(...V);
  ctx.save();
  ctx.transform(U[0] / Lu, U[1] / Lu, V[0] / Lv, V[1] / Lv, Bt[0], Bt[1]);
  // dakoverstek iets uitsteken
  ctx.beginPath(); ctx.rect(-1.5, -2.5, Lu + 3, Lv + 2.5); ctx.clip();
  ctx.fillStyle = verloop(ctx, 0, -2.5, 0, Lv, [[0, kl(dak, -0.2, P.verz)], [1, kl(dak, -0.02, P.verz)]]); ctx.fillRect(-1.5, -2.5, Lu + 3, Lv + 3);
  const pr = P.id === 'a' ? 3.4 : 3.8;
  for (let r = 0, v = -2.5; v < Lv; r++, v += pr) {
    const lijnV = v;
    let x = -1.5 - (r % 2) * 2.4;
    while (x < Lu + 2) {
      const w = P.id === 'a' ? 4.8 + rnd() * 0.8 : 5;
      const f = (rnd() - 0.5) * 2 * (P.id === 'a' ? 0.07 : 0.03);
      ctx.fillStyle = kl(dak, -0.1 + f + (v / Lv) * 0.12, P.verz);
      rondRect(ctx, x + 0.25, lijnV + 0.2, w - 0.5, pr + 1.2, P.id === 'a' ? 1.1 : 2); ctx.fill();
      ctx.fillStyle = 'rgba(20,14,10,0.26)'; ctx.fillRect(x + 0.25, lijnV + 0.1, w - 0.5, 0.8);
      ctx.fillStyle = 'rgba(255,245,220,0.16)'; ctx.fillRect(x + 0.7, lijnV + pr - 0.4, w - 1.4, 0.7);
      x += w;
    }
  }
  ctx.fillStyle = verloop(ctx, 0, Lv - 7, 0, Lv, [[0, 'rgba(255,240,200,0)'], [1, 'rgba(255,240,200,0.22)']]); ctx.fillRect(-1.5, Lv - 7, Lu + 3, 7);
  ctx.fillStyle = P.koel; ctx.fillRect(-1.5, -2.5, Lu + 3, Lv + 3);
  ctx.fillStyle = 'rgba(25,16,10,0.55)'; ctx.fillRect(-1.5, -2.5, Lu + 3, 1.6);   // schaduwrand onder de dakrand
  ctx.restore();
  // nok, schoorsteen
  ctx.strokeStyle = kl(dak, -0.28, 1); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...nokL); ctx.lineTo(...nokR); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.3)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(nokL[0], nokL[1] - 0.8); ctx.lineTo(nokR[0], nokR[1] - 0.8); ctx.stroke();
  ctx.strokeStyle = `rgba(${P.rand[0]},${P.rand[1]},${P.rand[2]},${P.randA * 0.85})`; ctx.lineWidth = P.id === 'a' ? 0.8 : 1.2; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(...Lt); ctx.lineTo(...nokL); ctx.lineTo(...nokR); ctx.lineTo(Rt[0] + 1, Rt[1] + 1.5); ctx.lineTo(Bt[0], Bt[1] + 1.5); ctx.lineTo(...Lt); ctx.stroke();
  if (def.schoorsteen) { const q = [cx + 8, (nokL[1] + nokR[1]) / 2 - 6]; kubus(ctx, q[0], q[1] + 4, 3.2, 1.7, 10, '#8f8678', P, rnd, true); }
  return { rook: [12.0, -50] };
}

// ---------- BOMEN ----------
function stam(ctx, x, y, hoog, dik, kleur, P) {
  const g = verloop(ctx, x - dik, 0, x + dik, 0, [[0, kl(kleur, 0.12, P.verz)], [0.5, kl(kleur, 0, P.verz)], [1, kl(kleur, -0.22, P.verz)]]);
  ctx.beginPath(); ctx.moveTo(x - dik, y); ctx.quadraticCurveTo(x - dik * 0.7, y - hoog * 0.5, x - dik * 0.45, y - hoog); ctx.lineTo(x + dik * 0.45, y - hoog); ctx.quadraticCurveTo(x + dik * 0.7, y - hoog * 0.5, x + dik, y); ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
}
function blad(ctx, x, y, r, kleur, P, rnd) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, kl(kleur, 0.2, P.verz)); g.addColorStop(0.55, kl(kleur, 0, P.verz)); g.addColorStop(1, kl(kleur, -0.2, P.verz * 1.05, 0.02));
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  if (P.id === 'a') for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * r * 0.8; ovaal(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 - 1, 1.3 + rnd() * 1.4, 0.9 + rnd(), kl(kleur, (rnd() - 0.4) * 0.3, P.verz)); }
  else { ovaal(ctx, x - r * 0.35, y - r * 0.4, r * 0.32, r * 0.2, 'rgba(255,255,235,0.28)'); }
}
function tak(ctx, x, y, hoek, len, dik, kleur, P, diep, rnd) {
  const x2 = x + Math.cos(hoek) * len, y2 = y + Math.sin(hoek) * len;
  ctx.strokeStyle = kleur; ctx.lineWidth = dik; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  if (diep > 0) { tak(ctx, x2, y2, hoek - 0.5 - rnd() * 0.3, len * 0.68, dik * 0.7, kleur, P, diep - 1, rnd); tak(ctx, x2, y2, hoek + 0.5 + rnd() * 0.3, len * 0.66, dik * 0.7, kleur, P, diep - 1, rnd); }
}
export function boom(c, b, soort, def, i, P, naam) {
  const ctx = doek(c, b);
  const h = c.height / (c.width / b);
  const rnd = toeval(naam + soort + i + P.id);
  const cx = b / 2, voet = h - 1;
  const kleur = def.kleur || '#3f7a36';
  if (soort === 'struik' || soort === 'struikdor' || soort === 'struiksneeuw') {
    const dor = soort !== 'struik';
    const k = dor ? '#8e8248' : kleur;
    for (const [dx, dy, r] of [[-9, 0, 8], [9, -1, 7], [0, -4, 10], [-3, -9, 7], [5, -7, 6]]) blad(ctx, cx + dx, voet - 10 + dy, r, k, P, rnd);
    return rondom(c, P, c.width / b);
  }
  if (soort === 'dor' || soort === 'kaal') {
    const bruin = P.id === 'a' ? '#5d4630' : '#6b4a2e';
    const th = h * 0.42;
    stam(ctx, cx, voet, th, 3.4, bruin, P);
    for (let s = 0; s < 3; s++) tak(ctx, cx + (s - 1) * 1.2, voet - th + 3, -Math.PI / 2 + (s - 1) * 0.75 + (rnd() - 0.5) * 0.3, 15 + rnd() * 5, 2.2 - s * 0.2, bruin, P, 3, rnd);
    return rondom(c, P, c.width / b);
  }
  if (soort === 'den') {
    stam(ctx, cx, voet, h * 0.22, 2.8, '#5a3d24', P);
    const donker = kleur;
    for (let t = 0; t < 4; t++) { const y = voet - h * 0.16 - t * (h * 0.2), w = 26 - t * 5.5; const g = verloop(ctx, cx - w, 0, cx + w, 0, [[0, kl('#2f6a3c', 0.1, P.verz)], [1, kl('#244f2e', -0.12, P.verz)]]); poly(ctx, [[cx, y - h * 0.28], [cx + w, y], [cx + w * 0.4, y + 3], [cx - w * 0.4, y + 3], [cx - w, y]], g); if (P.id === 'a') for (let k = 0; k < 6; k++) ovaal(ctx, cx + (rnd() - 0.5) * w, y - rnd() * 8, 2, 1, 'rgba(110,160,90,0.4)'); }
    return rondom(c, P, c.width / b);
  }
  if (soort === 'berk') {
    const wit = P.id === 'a' ? '#d9d4c4' : '#ece8d8';
    const th = h * 0.5;
    stam(ctx, cx + 1, voet, th, 3, wit, P);
    ctx.fillStyle = '#2b2620'; for (let k = 0; k < 7; k++) ctx.fillRect(cx - 1.4 + (rnd() - 0.5) * 2, voet - 4 - k * (th / 7.5), 1.5 + rnd() * 1.4, 0.9);
    const top = voet - th;
    for (let k = 0; k < 15; k++) { const t = k / 14; const a = rnd() * 6.28; const rr = 5 + rnd() * 4.5; blad(ctx, cx + Math.cos(a) * (15 - t * 6) * (0.4 + rnd() * 0.8), top - 4 + (1 - t) * 16 - t * 14 + Math.sin(a) * 4, rr, kl(kleur, 0.04 + (rnd() - 0.5) * 0.12, 1, (rnd() - 0.5) * 0.04), P, rnd); }
    return rondom(c, P, c.width / b);
  }
  // gewone loofboom
  stam(ctx, cx, voet, h * 0.4, 4.2, '#654529', P);
  const top = voet - h * 0.4;
  for (let k = 0; k < 22; k++) { const t = k / 21; const a = rnd() * 6.28; const rr = 6 + rnd() * 6; blad(ctx, cx + Math.cos(a) * (16 - t * 7) * (0.3 + rnd() * 0.8), top - 6 + (1 - t) * 22 - t * 22 + Math.sin(a) * 6, rr, kl(kleur, (rnd() - 0.5) * 0.14, 1, (rnd() - 0.5) * 0.04), P, rnd); }
  return rondom(c, P, c.width / b);
}

// ---------- RIDDER (te voet) en RUITER ----------
// Eén figuur met de voeten op (0,0), omhoog is negatief y. benen: onderkant weglaten voor een zittende ruiter.
function staal(ctx, x0, x1, P, lit = 0) { return verloop(ctx, x0, 0, x1, 0, [[0, kl('#b9c2cf', 0.1 + lit, P.id === 'a' ? 0.8 : 1.1)], [0.5, kl('#8e99a8', 0 + lit, P.id === 'a' ? 0.8 : 1.15)], [1, kl('#515c6d', -0.05 + lit, 1)]]); }

function figuur(ctx, P, kleur, o = {}) {
  const A = P.id === 'a';
  const dik = A ? 1 : 1.13;
  const rk = A ? 5 : 6.2;
  const teamL = kl(kleur, 0.12, P.verz), teamD = kl(kleur, -0.14, P.verz);
  if (o.benen !== false) {
    for (const x of [-4.2, 0.9]) {
      ctx.fillStyle = staal(ctx, x, x + 3.6, P); rondRect(ctx, x, -11, 3.6 * dik, 11, 1.2); ctx.fill();
      ctx.fillStyle = A ? '#4a3220' : '#5a3a22'; rondRect(ctx, x - 0.3, -3.6, 4.2 * dik, 3.6, 1.1); ctx.fill();
      ovaal(ctx, x + 1.8, -6.4, 2, 1.7, 'rgba(255,255,255,0.28)');
    }
  }
  // schild (achter het lichaam, kant van de kijker)
  const schild = () => {
    const x = -11.5, y = -22;
    const pad = [[x, y], [x + 9, y], [x + 9, y + 8], [x + 4.5, y + 15.5], [x, y + 8]];
    poly(ctx, pad, verloop(ctx, x, y, x + 9, y + 15, [[0, teamL], [1, teamD]]), kl('#d8b24a', -0.1, 1), A ? 0.9 : 1.2);
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x + 4.5, y + 2); ctx.lineTo(x + 4.5, y + 11.5); ctx.moveTo(x + 1.8, y + 5.2); ctx.lineTo(x + 7.2, y + 5.2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 1, y + 0.7, 3.2, 6);
  };
  // romp: tabberd in teamkleur
  const rok = [[-6.8 * dik, -9], [-5.2 * dik, -23], [5.2 * dik, -23], [6.8 * dik, -9]];
  poly(ctx, rok, verloop(ctx, -6, 0, 7, 0, [[0, teamL], [1, teamD]]));
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(2.5, -23, 3.4, 14);
  ctx.fillStyle = A ? '#3a2616' : '#46301c'; ctx.fillRect(-6 * dik, -15.5, 12 * dik, 2.2);
  ovaal(ctx, 0.4, -14.4, 1.4, 1.2, '#e2c25c');
  ctx.fillStyle = kl('#e8dca8', 0, 1); ctx.fillRect(-0.8, -22, 1.6, 6);   // lijn op de borst
  ctx.fillStyle = teamD; ctx.fillRect(-6.8 * dik, -10, 13.6 * dik, 1.4);
  // schouderstukken
  for (const x of [-5.8, 5.8]) { ctx.fillStyle = staal(ctx, x - 3, x + 3, P, 0.04); ctx.beginPath(); ctx.ellipse(x, -22.8, 3 * dik, 2.5, 0, 0, Math.PI * 2); ctx.fill(); ovaal(ctx, x - 1, -23.8, 1.1, 0.7, 'rgba(255,255,255,0.45)'); }
  schild();
  // zwaardarm met zwaard
  const hx = 11.5, hy = -17;
  ctx.strokeStyle = kl('#8e99a8', -0.02, 0.9); ctx.lineWidth = 2.8 * dik; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(5.8, -22.5); ctx.lineTo(9.5, -19); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(6.3, -23); ctx.lineTo(9.7, -19.8); ctx.stroke();
  if (o.lans) {
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx - 7, hy + 6); ctx.lineTo(hx + 20, hy - 14); ctx.stroke();
    poly(ctx, [[hx + 20, hy - 14], [hx + 24.5, hy - 18], [hx + 21.5, hy - 12.5]], '#dfe5ec', null);
    poly(ctx, [[hx + 17.5, hy - 12.2], [hx + 28, hy - 8.5], [hx + 24.5, hy - 13.2], [hx + 28.5, hy - 16.5], [hx + 16.5, hy - 14]], kl(kleur, 0, P.verz), A ? 'rgba(40,28,20,0.5)' : null, 0.5);
  } else {
    const g = verloop(ctx, hx - 1.2, 0, hx + 1.2, 0, [[0, '#f2f5f9'], [0.5, '#c4ccd8'], [1, '#7f8a9a']]);
    poly(ctx, [[hx - 1.1, hy - 2], [hx + 0.9, hy - 2], [hx + 1.4, hy - 19], [hx - 0.1, hy - 21.5], [hx - 1.6, hy - 19]], g, null);
    ctx.fillStyle = '#d8b24a'; ctx.fillRect(hx - 3.4, hy - 2.6, 6.8, 1.5); ctx.fillStyle = '#5a3d22'; ctx.fillRect(hx - 0.7, hy - 1.1, 1.4, 3.8); ovaal(ctx, hx, hy + 3.2, 1, 1, '#d8b24a');
  }
  ovaal(ctx, hx, hy, 1.9, 1.7, kl('#8e99a8', 0, 0.9));
  // hoofd: stalen helm met vizier en pluim
  const hxx = 1.2, hyy = -27.4;
  ctx.fillStyle = kl('#7e8898', -0.1); ctx.fillRect(-1.6, -25.6, 4, 3);
  const pluim = [[-1.5, -hyy * 0 - 32 + (A ? 0 : -1)], [-7, -28 + (A ? 0 : -1)], [-9.5, -23], [-5, -25.5]];
  const gh = ctx.createRadialGradient(hxx - rk * 0.4, hyy - rk * 0.45, 0.4, hxx, hyy, rk * 1.15);
  gh.addColorStop(0, kl('#e4eaf2', 0, 1)); gh.addColorStop(0.45, kl('#a4afbf', 0, A ? 0.8 : 1.1)); gh.addColorStop(1, kl('#4e586a', 0, 1));
  ctx.beginPath(); ctx.arc(hxx, hyy, rk, 0, Math.PI * 2); ctx.fillStyle = gh; ctx.fill();
  poly(ctx, [[hxx - 2.5, hyy - rk + 0.6], [hxx - rk - 5, hyy - rk + 3.6], [hxx - rk - 6.5, hyy - rk + 9.5], [hxx - rk - 1.5, hyy - rk + 7.2]], teamL, null);
  ctx.fillStyle = '#16191f'; rondRect(ctx, hxx + 0.6, hyy - 1.3, rk - 0.2, 2.1, 0.9); ctx.fill();
  ctx.fillStyle = '#16191f'; ctx.fillRect(hxx + 2.6, hyy + 1.8, 0.8, 2.4); ctx.fillRect(hxx + 4.2, hyy + 1.8, 0.8, 2.4);
  ctx.strokeStyle = kl('#d8b24a', 0, 1); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(hxx, hyy, rk - 0.3, -2.3, -0.7); ctx.stroke();
  ovaal(ctx, hxx - rk * 0.4, hyy - rk * 0.45, rk * 0.28, rk * 0.2, 'rgba(255,255,255,0.55)');
}

function spiegel(ctx, b) { ctx.translate(b, 0); ctx.scale(-1, 1); }

export function ridder(asset, def, P, naam) {
  const kleur = def.kleur || '#2f5fc4';
  const alle = [];
  for (const r of ['rechts', 'links']) {
    const rij = asset[r] || [];
    rij.forEach((c, f) => alle.push([c, r, f]));
    for (const hd of Object.values(asset.houdingen || {})) (hd[r] || []).forEach((c, f) => alle.push([c, r, f + 10]));
  }
  for (const [c, r, f] of alle) {
    const ctx = doek(c, asset.b);
    if (r === 'links') spiegel(ctx, asset.b);
    ctx.save(); ctx.translate(asset.ax, asset.ay + (f % 2 ? 0.5 : 0)); ctx.scale(0.8, 0.8); figuur(ctx, P, kleur); ctx.restore();
    rondom(c, P, c.width / asset.b);
  }
}

function paard(ctx, P, kleur, vrij) {
  const A = P.id === 'a';
  const huid = A ? '#8a5230' : '#a8662d', donker = kl(huid, -0.2, 1), licht = kl(huid, 0.1, 1);
  const been = (x, y0, y1, achter, f = 0) => {
    ctx.fillStyle = achter ? donker : huid;
    poly(ctx, [[x - 1.9, y0], [x + 1.9, y0], [x + 1.3 + f, y1 - 2], [x - 1.1 + f, y1 - 2]], achter ? donker : verloop(ctx, x - 2, 0, x + 2, 0, [[0, licht], [1, kl(huid, -0.12, 1)]]));
    ctx.fillStyle = '#2a1f18'; ctx.fillRect(x - 1.5 + f, y1 - 2.6, 3, 2.8);
  };
  // achterbenen eerst, daarna het lijf, dan de voorbenen
  been(16.5, 25, 36, true, -1); been(30, 25, 36, true, 1);
  ctx.save();
  // staart
  ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(11.5, 19); ctx.quadraticCurveTo(5, 21, 6.5, 31); ctx.stroke();
  // lijf
  const g = ctx.createRadialGradient(20, 17, 2, 23, 23, 14);
  g.addColorStop(0, licht); g.addColorStop(0.6, huid); g.addColorStop(1, donker);
  ctx.beginPath(); ctx.ellipse(23, 23.5, 13.2, 6.8, -0.04, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  // hals en kop
  poly(ctx, [[31, 22], [33.5, 11.5], [38.5, 9.5], [38.5, 15.5], [34.5, 22.5]], verloop(ctx, 31, 12, 38, 22, [[0, licht], [1, huid]]));
  ctx.beginPath(); ctx.ellipse(40.5, 13.5, 4.2, 2.6, 0.75, 0, Math.PI * 2); ctx.fillStyle = huid; ctx.fill();
  ovaal(ctx, 43.2, 15.6, 1.3, 1.1, '#2a1f18'); ovaal(ctx, 39.8, 11.9, 0.8, 0.8, '#1c140e');
  poly(ctx, [[35.5, 10.2], [34.8, 7.2], [36.8, 9.3]], donker, null);
  ctx.strokeStyle = '#2a1d14'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(34.2, 10.4); ctx.quadraticCurveTo(31.7, 15, 31.2, 21.5); ctx.stroke();
  ctx.restore();
  been(20, 26, 36, false, 0.8); been(33.5, 26, 36, false, -0.6);
  // zadeldek in teamkleur
  poly(ctx, [[16.5, 17.5], [27.5, 17.5], [28.5, 27], [17.5, 27.5]], verloop(ctx, 16, 17, 28, 27, [[0, kl(kleur, 0.1, P.verz)], [1, kl(kleur, -0.14, P.verz)]]), '#d8b24a', 0.7);
  ctx.fillStyle = '#4a2e18'; rondRect(ctx, 18, 15.3, 8.5, 3, 1.3); ctx.fill();
}

export function ruiter(asset, def, P, naam) {
  const kleur = def.kleur || '#2f5fc4';
  const alle = [];
  for (const r of ['rechts', 'links']) {
    (asset[r] || []).forEach((c, f) => alle.push([c, r, f]));
    for (const hd of Object.values(asset.houdingen || {})) (hd[r] || []).forEach((c, f) => alle.push([c, r, f + 10]));
  }
  for (const [c, r, f] of alle) {
    const ctx = doek(c, asset.b);
    if (r === 'links') spiegel(ctx, asset.b);
    ctx.save(); ctx.translate(0, f % 2 ? 0.5 : 0); ctx.translate(26, 36); ctx.scale(0.86, 0.86); ctx.translate(-26, -36); paard(ctx, P, kleur);
    ctx.save(); ctx.translate(22.5, 19.5); ctx.scale(0.55, 0.55); figuur(ctx, P, kleur, { benen: false, lans: true }); ctx.restore();
    ctx.restore();
    rondom(c, P, c.width / asset.b);
  }
}
