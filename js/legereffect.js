// 0.167.0: legendarische legers uit de Store (tab Army), voor diamanten.
// Werkwijze: de eenheden worden getekend met een sleutelkleur (fel magenta) in plaats van blauw.
// Daarna vervangen we elke magenta pixel door een patroon (sterrenhemel, ijs, vuur ...), met
// dezelfde licht en schaduw. Er komt een gloed rond de figuur en per beeld wat deeltjes.
// Alles gebeurt één keer bij het laden van een soort; in het spel kost het niets extra.

export const SLEUTEL = '#ff00ff';

const hash = (x, y, z = 0) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// zachte ruis voor vlammen en ranken
const ruis = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Per ontwerp: stof(x, y, beeld) -> [r,g,b] (x, y in doekpixels), gloed, tint over het harnas,
// doorzichtig en deeltjes(ctx, w, h, beeld, s).
export const EFFECTEN = {
  sterren: {
    stof: (x, y, f) => {
      const basis = mix([26, 16, 70], [70, 30, 120], Math.min(1, y / 110));
      const h = hash(x >> 1, y >> 1, 7);
      if (h < 0.045) { const fl = 0.55 + 0.45 * Math.sin((h * 900 + f * 1.7)); return mix(basis, [255, 250, 220], fl); }
      if (h < 0.07) return mix(basis, [150, 170, 255], 0.5);
      return basis;
    },
    gloed: 'rgba(150,120,255,0.9)',
    deeltjes: (ctx, w, h, f, s) => {
      for (let i = 0; i < 6; i++) {
        const x = (0.25 + hash(i, 1) * 0.5) * w, y = (0.1 + hash(i, 2) * 0.75) * h;
        const r = (0.6 + 0.8 * Math.abs(Math.sin(i * 2.1 + f * 1.4))) * s;
        ster(ctx, x, y, r * 1.6, i % 2 ? '#fff6cf' : '#c9d4ff');
      }
    },
  },
  vorst: {
    stof: (x, y) => {
      const v = hash(Math.floor((x + y * 0.5) / 5), Math.floor((y - x * 0.4) / 5), 3);
      const c = mix([120, 200, 255], [235, 250, 255], v * 0.8);
      return hash(x, y, 4) < 0.03 ? [255, 255, 255] : c;
    },
    tint: 'rgba(160,215,255,0.28)',
    gloed: 'rgba(170,230,255,0.9)',
    deeltjes: (ctx, w, h, f, s) => {
      for (let i = 0; i < 8; i++) {
        const x = (0.15 + hash(i, 5) * 0.7) * w, y = ((hash(i, 6) + f * 0.09) % 1) * h * 0.9;
        vlok(ctx, x, y, (0.8 + hash(i, 7) * 0.7) * s);
      }
    },
  },
  zielvuur: {
    stof: (x, y, f) => {
      const n = ruis(x / 6, (y + f * 5) / 5) * 0.65 + ruis(x / 3, (y + f * 9) / 3) * 0.35;
      const t = Math.max(0, (n - 0.45) / 0.55);
      return mix([12, 18, 30], t > 0.6 ? [190, 255, 255] : [30, 200, 255], Math.min(1, t * 1.6));
    },
    tint: 'rgba(20,30,50,0.35)',
    gloed: 'rgba(40,220,255,1)',
    deeltjes: (ctx, w, h, f, s) => {
      for (let i = 0; i < 9; i++) {
        const x = (0.3 + hash(i, 8) * 0.4) * w + Math.sin(f + i) * 2 * s;
        const y = h * (0.85 - ((hash(i, 9) + f * 0.12) % 1) * 0.8);
        ctx.fillStyle = i % 3 ? 'rgba(80,230,255,0.9)' : 'rgba(220,255,255,0.95)';
        ctx.beginPath(); ctx.arc(x, y, (0.5 + hash(i, 10) * 0.6) * s, 0, Math.PI * 2); ctx.fill();
      }
    },
  },
  schim: {
    stof: (x, y) => mix([150, 255, 200], [230, 255, 240], hash(x >> 2, y >> 2, 11) * 0.5),
    tint: 'rgba(120,255,190,0.35)',
    doorzichtig: 0.68,
    gloed: 'rgba(90,255,170,1)',
    deeltjes: (ctx, w, h, f, s) => {
      ctx.strokeStyle = 'rgba(150,255,200,0.55)'; ctx.lineWidth = 0.8 * s; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const x = (0.35 + hash(i, 12) * 0.3) * w, y = h * (0.55 - ((hash(i, 13) + f * 0.1) % 1) * 0.45);
        ctx.beginPath(); ctx.moveTo(x, y + 6 * s);
        ctx.quadraticCurveTo(x + Math.sin(f + i) * 4 * s, y + 3 * s, x + Math.cos(f * 0.7 + i) * 2 * s, y - 2 * s); ctx.stroke();
      }
    },
  },
  zon: {
    stof: (x, y, f) => {
      const g = mix([150, 95, 10], [255, 215, 90], Math.max(0, Math.min(1, 1 - y / 120 + 0.3)));
      const band = ((x + y - f * 22) % 70 + 70) % 70;
      return band < 7 ? mix(g, [255, 255, 235], 1 - Math.abs(band - 3.5) / 3.5) : g;
    },
    tint: 'rgba(255,215,110,0.22)',
    gloed: 'rgba(255,220,110,1)',
    deeltjes: (ctx, w, h, f, s) => {
      for (let i = 0; i < 5; i++) {
        const x = (0.2 + hash(i, 14) * 0.6) * w, y = (0.1 + hash(i, 15) * 0.7) * h;
        const r = Math.max(0, Math.sin(i * 1.9 + f * 1.6)) * 2.2 * s;
        if (r > 0.3) ster(ctx, x, y, r, '#fffbe0');
      }
    },
  },
  doornen: {
    stof: (x, y, f) => {
      const n = ruis(x / 5, y / 7);
      const rank = Math.abs(Math.sin(x * 0.35 + y * 0.12 + n * 4)) < 0.16;
      const blad = hash(x >> 2, y >> 2, 17) < 0.12;
      if (blad) return [150, 230, 70];
      return rank ? [70, 45, 25] : mix([20, 90, 40], [60, 150, 55], n);
    },
    gloed: 'rgba(140,255,90,0.85)',
    deeltjes: (ctx, w, h, f, s) => {
      for (let i = 0; i < 6; i++) {
        const x = (0.15 + hash(i, 18) * 0.7) * w + Math.sin(f * 1.3 + i) * 2 * s, y = ((hash(i, 19) + f * 0.07) % 1) * h * 0.85;
        ctx.save(); ctx.translate(x, y); ctx.rotate(f * 0.8 + i);
        ctx.fillStyle = i % 2 ? '#7ccf3e' : '#b6e85a';
        ctx.beginPath(); ctx.ellipse(0, 0, 1.6 * s, 0.7 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    },
  },
};

function ster(ctx, x, y, r, kleur) {
  ctx.fillStyle = kleur;
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.25, y - r * 0.25); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.25, y + r * 0.25);
  ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.25, y + r * 0.25); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.25, y - r * 0.25);
  ctx.closePath(); ctx.fill();
}
function vlok(ctx, x, y, r) {
  ctx.strokeStyle = 'rgba(240,250,255,0.95)'; ctx.lineWidth = r * 0.45;
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
}

// Is deze pixel (een tint van) de sleutelkleur? Geeft [licht, wit] of null.
function sleutelPixel(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  if (max < 18 || max - min < 0.22 * max) return null;
  if (g !== min) return null;                       // magenta: groen is het laagst
  if (Math.abs(r - b) > 0.32 * (max - min) + 6) return null;
  return [max / 255, min / 255];
}

// Eén doek omzetten. Geeft een nieuw doek; het oude wordt vrijgegeven.
const klaar = new WeakMap();   // hetzelfde doek op twee plekken in een pakket: één keer omzetten
export function effectOpDoek(doek, naam, beeld = 0) {
  if (doek && klaar.has(doek)) return klaar.get(doek);
  const e = EFFECTEN[naam];
  if (!e || !doek || !doek.width) return doek;
  const w = doek.width, h = doek.height, s = w / 52;
  const fig = document.createElement('canvas'); fig.width = w; fig.height = h;
  const fc = fig.getContext('2d', { willReadFrequently: true });
  fc.drawImage(doek, 0, 0);
  const data = fc.getImageData(0, 0, w, h); const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 10) continue;
    const p = sleutelPixel(d[i], d[i + 1], d[i + 2]);
    if (!p) continue;
    const x = (i >> 2) % w, y = (i >> 2) / w | 0;
    const c = e.stof(x, y, beeld);
    const [licht, wit] = p;
    const k = 0.35 + licht * 0.75;
    d[i] = Math.min(255, c[0] * k + (255 - c[0] * k) * wit * 0.8);
    d[i + 1] = Math.min(255, c[1] * k + (255 - c[1] * k) * wit * 0.8);
    d[i + 2] = Math.min(255, c[2] * k + (255 - c[2] * k) * wit * 0.8);
  }
  fc.putImageData(data, 0, 0);
  if (e.tint) { fc.globalCompositeOperation = 'source-atop'; fc.fillStyle = e.tint; fc.fillRect(0, 0, w, h); fc.globalCompositeOperation = 'source-over'; }
  const uit = document.createElement('canvas'); uit.width = w; uit.height = h;
  const u = uit.getContext('2d');
  if (e.gloed) { u.save(); u.shadowColor = e.gloed; u.shadowBlur = 4 * s; u.globalAlpha = 0.85; u.drawImage(fig, 0, 0); u.restore(); }
  u.globalAlpha = e.doorzichtig || 1;
  u.drawImage(fig, 0, 0);
  u.globalAlpha = 1;
  if (e.deeltjes) e.deeltjes(u, w, h, beeld, s);
  fig.width = fig.height = 0;
  klaar.set(doek, uit);
  if (doek.width) doek.width = doek.height = 0;
  return uit;
}

// Een heel beeldenpakket (soldaat, werker, held, machine) omzetten: alle doeken die erin zitten.
export function effectOpPakket(pakket, naam, diep = 0) {
  if (!pakket || diep > 5 || !EFFECTEN[naam]) return pakket;
  if (Array.isArray(pakket)) {
    pakket.forEach((x, i) => { pakket[i] = x instanceof HTMLCanvasElement ? effectOpDoek(x, naam, i) : effectOpPakket(x, naam, diep + 1); });
    return pakket;
  }
  if (typeof pakket === 'object' && !(pakket instanceof HTMLCanvasElement) && Object.getPrototypeOf(pakket) === Object.prototype) {
    for (const [k, x] of Object.entries(pakket)) {
      if (x instanceof HTMLCanvasElement) pakket[k] = effectOpDoek(x, naam, 0);
      else if (x && typeof x === 'object') effectOpPakket(x, naam, diep + 1);
    }
  }
  return pakket;
}
