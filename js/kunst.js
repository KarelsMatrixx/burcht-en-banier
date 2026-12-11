// KUNST: tekent alle plaatjes met code, in de eigen stijl van het spel.
// Dit zijn de plaatjes die het spel gebruikt zolang er geen sprite is.
//
// Vaste afspraken voor de stijl:
//   - Het licht komt van rechts: rechter vlakken zijn licht, linker donker.
//   - Warme kalksteen voor het kasteel, steen voor steen getekend, met
//     verwering en mos onderaan.
//   - Gedempt groen land dat zacht overloopt in zand, aarde en water.
//   - Teamkleur zit in wapenrok, schild, pluim en banier.
//
// Elke functie geeft een plaatje terug met zijn maat (b, h) en ankerpunt
// (ax, ay). Sommige geven meerdere varianten terug, zodat het land er
// niet uitziet als een herhaald stempel.

import { CONFIG } from './config.js';
import { tekenHeer, heeftFiguur } from './heren.js';

const TB = CONFIG.tegel.breedte;
const TH = CONFIG.tegel.hoogte;
const HB = TB / 2;
const HH = TH / 2;
const SCHERPTE = 2;   // 2x zo groot tekenen, dan blijft het scherp bij inzoomen

// --- Gereedschap -----------------------------------------------------------

function nieuwDoek(breedte, hoogte) {
  const doek = document.createElement('canvas');
  doek.width = Math.ceil(breedte * SCHERPTE);
  doek.height = Math.ceil(hoogte * SCHERPTE);
  const ctx = doek.getContext('2d');
  ctx.scale(SCHERPTE, SCHERPTE);
  return { doek, ctx };
}

// Vaste toevalsgetallen per naam: een plaatje ziet er elke keer hetzelfde uit.
function toevalVoor(tekst) {
  let h = 2166136261;
  for (let i = 0; i < tekst.length; i++) h = Math.imul(h ^ tekst.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// Maakt een kleur lichter (sterkte boven 0) of donkerder (onder 0).
// De kleur mag "#rrggbb" zijn of een eerdere uitkomst "rgb(r,g,b)".
function tint(kleur, sterkte) {
  let delen;
  if (kleur[0] === '#') {
    const getal = parseInt(kleur.slice(1), 16);
    delen = [(getal >> 16) & 255, (getal >> 8) & 255, getal & 255];
  } else {
    delen = kleur.match(/\d+/g).map(Number);
  }
  const doel = sterkte < 0 ? 0 : 255;
  const deel = Math.min(1, Math.abs(sterkte));
  const meng = (kanaal) => Math.round(kanaal + (doel - kanaal) * deel);
  return `rgb(${meng(delen[0])},${meng(delen[1])},${meng(delen[2])})`;
}

function omtrek(ctx, punten) {
  ctx.beginPath();
  punten.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function vlak(ctx, punten, kleur) {
  omtrek(ctx, punten);
  ctx.fillStyle = kleur;
  ctx.fill();
}

function ovaal(ctx, x, y, rx, ry, kleur) {
  ctx.fillStyle = kleur;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blok(ctx, x, y, b, h, kleur) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x, y, b, h);
}

function lijn(ctx, x1, y1, x2, y2, kleur, dikte) {
  ctx.strokeStyle = kleur;
  ctx.lineWidth = dikte;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

const tussen = (P, Q, deel) => [P[0] + (Q[0] - P[0]) * deel, P[1] + (Q[1] - P[1]) * deel];

// --- Land ------------------------------------------------------------------

const AANTAL_GROND = 8;

function grondTegel(naam, def, variant) {
  // Eén pixel groter dan de tegel, zodat er geen kiertjes tussen tegels komen.
  const b = TB + 2;
  const h = TH + 2;
  const { doek, ctx } = nieuwDoek(b, h);
  const T = [b / 2, 0];
  const R = [b, h / 2];
  const B = [b / 2, h];
  const L = [0, h / 2];
  const toeval = toevalVoor(naam + variant);
  const ergens = () => [toeval() * b, toeval() * h];
  vlak(ctx, [T, R, B, L], def.kleur);

  ctx.save();
  omtrek(ctx, [T, R, B, L]);
  ctx.clip();
  const vlekken = (aantal, licht, donker) => {
    for (let i = 0; i < aantal; i++) {
      const [x, y] = ergens();
      ovaal(ctx, x, y, 5 + toeval() * 10, 2.5 + toeval() * 4.5, toeval() < 0.5 ? licht : donker);
    }
  };

  if (def.patroon === 'water') {
    vlekken(4, 'rgba(120,190,210,0.07)', 'rgba(0,20,50,0.12)');
    for (let i = 0; i < 6; i++) {
      const [x, y] = ergens();
      const lang = 4 + toeval() * 9;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lang / 2, y - 1.6, x + lang, y);
      ctx.stroke();
    }
  } else if (def.patroon === 'akker') {
    // Voren in de lengte van de akker, met halmen ertussen.
    for (let i = 0; i < 8; i++) {
      const a = tussen(T, L, (i + 0.5) / 8);
      const z = tussen(R, B, (i + 0.5) / 8);
      lijn(ctx, a[0], a[1], z[0], z[1], i % 2 ? 'rgba(95,65,15,0.30)' : 'rgba(255,235,150,0.22)', 1.5);
    }
    for (let i = 0; i < 46; i++) {
      const [x, y] = ergens();
      blok(ctx, x, y, 0.8, 2.4, toeval() < 0.6 ? 'rgba(250,225,130,0.55)' : 'rgba(120,85,20,0.35)');
    }
  } else if (def.patroon === 'aarde') {
    vlekken(6, 'rgba(210,190,150,0.10)', 'rgba(40,25,10,0.14)');
    for (let i = 0; i < 12; i++) {
      const [x, y] = ergens();
      ovaal(ctx, x, y, 0.8 + toeval() * 1.2, 0.6 + toeval() * 0.6, toeval() < 0.5 ? 'rgba(200,195,180,0.5)' : 'rgba(50,35,20,0.35)');
    }
    for (let i = 0; i < 10; i++) {
      const [x, y] = ergens();
      blok(ctx, x, y, 2.4, 0.7, 'rgba(215,190,120,0.28)');
    }
  } else if (def.patroon === 'zand') {
    vlekken(5, 'rgba(255,245,210,0.10)', 'rgba(80,60,20,0.09)');
    for (let i = 0; i < 26; i++) {
      const [x, y] = ergens();
      blok(ctx, x, y, 1.5, 0.8, toeval() < 0.5 ? 'rgba(255,250,220,0.22)' : 'rgba(90,65,25,0.18)');
    }
    if (variant % 4 === 3) {
      for (let i = 0; i < 3; i++) {
        const [x, y] = ergens();
        ovaal(ctx, x, y, 1.6, 1.1, 'rgba(150,145,135,0.8)');
      }
    }
  } else {
    // Gras: vlekken, sprietjes en hier en daar bloemen, steentjes of dor gras.
    vlekken(6, 'rgba(255,250,190,0.07)', 'rgba(10,35,0,0.10)');
    if (variant === 7) {
      const [x, y] = ergens();
      ovaal(ctx, x, y, 11, 5, 'rgba(190,170,90,0.22)');
    }
    for (let i = 0; i < 44; i++) {
      const [x, y] = ergens();
      blok(ctx, x, y, 0.8, 1.4 + toeval() * 1.6, toeval() < 0.5 ? 'rgba(235,245,170,0.20)' : 'rgba(0,30,0,0.20)');
    }
    if (variant === 5) {
      for (let i = 0; i < 5; i++) {
        const [x, y] = ergens();
        ovaal(ctx, x, y, 0.9, 0.9, toeval() < 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(250,220,90,0.9)');
      }
    }
    if (variant === 6) {
      for (let i = 0; i < 3; i++) {
        const [x, y] = ergens();
        ovaal(ctx, x, y + 0.6, 2, 1.2, 'rgba(0,0,0,0.2)');
        ovaal(ctx, x, y, 1.8, 1.2, 'rgba(160,158,150,0.9)');
      }
    }
  }
  ctx.restore();
  return { beeld: doek, b, h, ax: b / 2, ay: h - 1 };
}

// Een zachte rand van deze grondsoort, die over de buurtegel heen valt.
// rand: 0 = rechtsboven, 1 = rechtsonder, 2 = linksonder, 3 = linksboven
// (gezien vanaf de tegel waar de rand OP komt te liggen).
function grondRand(naam, def, rand, variant) {
  const b = TB + 2;
  const h = TH + 2;
  const { doek, ctx } = nieuwDoek(b, h);
  const hoeken = [[b / 2, 0], [b, h / 2], [b / 2, h], [0, h / 2]];
  const P = hoeken[rand];
  const Q = hoeken[(rand + 1) % 4];
  const toeval = toevalVoor(`${naam}rand${rand}${variant}`);

  ctx.save();
  omtrek(ctx, hoeken);
  ctx.clip();
  const bollen = [];
  const aantal = 9;
  for (let i = 0; i < aantal; i++) {
    const [x, y] = tussen(P, Q, (i + 0.15 + toeval() * 0.7) / aantal);
    bollen.push([x, y, 2.6 + toeval() * 5.2]);
  }
  const zoom = def.patroon === 'zand' ? 'rgba(255,255,255,0.40)' : 'rgba(15,10,0,0.22)';
  for (const [x, y, r] of bollen) ovaal(ctx, x, y + 0.9, r + 1.4, (r + 1.4) * 0.6, zoom);
  for (const [x, y, r] of bollen) ovaal(ctx, x, y, r, r * 0.6, def.kleur);
  ctx.restore();
  return { beeld: doek, b, h, ax: b / 2, ay: h - 1 };
}

export function tekenGrond(naam, def) {
  return {
    kies: 'toeval',
    varianten: Array.from({ length: AANTAL_GROND }, (_, v) => grondTegel(naam, def, v)),
    randen: [0, 1, 2, 3].map((rand) => [0, 1].map((v) => grondRand(naam, def, rand, v))),
    rang: def.rang || 0,
    soort: def.soort || naam,
  };
}

function loofboom(naam, def, variant) {
  const b = 76;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;   // het midden van de tegel
  const groot = [1, 1.14, 0.9][variant % 3];
  const kruin = voet - 29 * groot;
  const kleur = variant === 2 ? tint(def.kleur, -0.1) : def.kleur;

  ovaal(ctx, mx + 3, voet + 1, 18 * groot, 7.5 * groot, 'rgba(0,0,0,0.24)');
  blok(ctx, mx - 2.6, voet - 16 * groot, 5.2, 16 * groot, '#5d4127');
  blok(ctx, mx - 2.6, voet - 16 * groot, 2, 16 * groot, 'rgba(0,0,0,0.25)');

  const bol = ([x, y, r], k) => ovaal(ctx, mx + x * groot, kruin + y * groot, r * groot, r * groot * 0.92, k);
  [[-11, 5, 11], [10, 6, 11], [0, -1, 15], [-7, -11, 10], [8, -10, 10]].forEach((p) => bol(p, tint(kleur, -0.32)));
  [[3, -3, 13], [-6, 2, 8.5], [10, 2, 8.5], [2, -13, 8.5]].forEach((p) => bol(p, kleur));
  [[7, -9, 6], [12, -1, 4.5], [0, -15, 4.5], [-4, -4, 4]].forEach((p) => bol(p, tint(kleur, 0.16)));
  // Lichtvlekjes in het blad
  const toeval = toevalVoor(naam + 'blad' + variant);
  for (let i = 0; i < 16; i++) {
    const hoek = toeval() * Math.PI * 2;
    const ver = toeval() * 13 * groot;
    ovaal(ctx, mx + 3 + Math.cos(hoek) * ver, kruin - 4 + Math.sin(hoek) * ver * 0.9, 1.3, 1, toeval() < 0.6 ? 'rgba(255,255,200,0.16)' : 'rgba(0,20,0,0.16)');
  }
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

function den(naam, def, variant) {
  const b = 64;
  const h = 100;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const groot = variant === 4 ? 1.12 : 1;
  const kleur = tint(def.kleur, -0.2);

  ovaal(ctx, mx + 3, voet + 1, 14 * groot, 6 * groot, 'rgba(0,0,0,0.24)');
  blok(ctx, mx - 2.2, voet - 14, 4.4, 14, '#553b24');

  // Vier lagen takken: [onderkant, halve breedte, hoogte]
  const lagen = [[-8, 15, 22], [-22, 12.5, 20], [-35, 10, 18], [-47, 7, 16]];
  for (const [onder, half, hoog] of lagen) {
    const y = voet + onder * groot;
    const w = half * groot;
    const top = y - hoog * groot;
    vlak(ctx, [[mx - w, y], [mx, top], [mx + w, y], [mx + w * 0.45, y - 2.5], [mx, y + 1.5], [mx - w * 0.45, y - 2.5]], kleur);
    vlak(ctx, [[mx - w, y], [mx, top], [mx, y + 1.5], [mx - w * 0.45, y - 2.5]], 'rgba(0,0,0,0.24)');
    vlak(ctx, [[mx + w * 0.3, y - hoog * groot * 0.45], [mx + w, y], [mx + w * 0.45, y - 2.5]], 'rgba(255,255,220,0.12)');
  }
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

function struik(naam, def) {
  const b = TB;
  const h = 44;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const kleur = tint(def.kleur, -0.06);
  ovaal(ctx, mx + 2, voet + 2, 13, 5.5, 'rgba(0,0,0,0.22)');
  [[-6, -3, 7], [6, -3, 7], [0, -7, 8]].forEach(([x, y, r]) => ovaal(ctx, mx + x, voet + y, r, r * 0.85, tint(kleur, -0.3)));
  [[2, -6, 6.5], [-5, -3, 5], [7, -3, 4.5]].forEach(([x, y, r]) => ovaal(ctx, mx + x, voet + y, r, r * 0.85, kleur));
  [[4, -8, 3], [8, -4, 2.2]].forEach(([x, y, r]) => ovaal(ctx, mx + x, voet + y, r, r * 0.85, tint(kleur, 0.18)));
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// --- Boomsoorten per landschap (versie 0.71.0) ---------------------------------
// Elk level kan een eigen mix van bomen hebben (data/landschappen.json, bomen).
// Alle bomen hebben dezelfde maat en hetzelfde ankerpunt als de loofboom,
// zodat omhakken en wind ze hetzelfde behandelen.

function stam(ctx, mx, voet, hoog, breed, kleur) {
  blok(ctx, mx - breed / 2, voet - hoog, breed, hoog, kleur);
  blok(ctx, mx - breed / 2, voet - hoog, breed * 0.4, hoog, 'rgba(0,0,0,0.25)');
}

// Een kale tak die zich vertakt (voor dorre en dode bomen).
function tak(ctx, x, y, hoek, lang, dikte, kleur, diepte, toeval) {
  const x2 = x + Math.cos(hoek) * lang;
  const y2 = y + Math.sin(hoek) * lang;
  ctx.strokeStyle = kleur;
  ctx.lineWidth = dikte;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + Math.cos(hoek + 0.3) * lang * 0.5, y + Math.sin(hoek + 0.3) * lang * 0.5, x2, y2);
  ctx.stroke();
  if (diepte <= 0) return;
  const n = 2 + (toeval() < 0.35 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const nh = hoek + (i - (n - 1) / 2) * (0.5 + toeval() * 0.35);
    tak(ctx, x2, y2, nh, lang * (0.58 + toeval() * 0.18), dikte * 0.62, kleur, diepte - 1, toeval);
  }
}

function berk(naam, def, variant) {
  const b = 76;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const groot = variant ? 1.1 : 0.95;
  ovaal(ctx, mx + 3, voet + 1, 13 * groot, 5.5 * groot, 'rgba(0,0,0,0.22)');
  // Witte stam met zwarte streepjes
  blok(ctx, mx - 2, voet - 34 * groot, 4, 34 * groot, '#e8e4d8');
  blok(ctx, mx, voet - 34 * groot, 2, 34 * groot, 'rgba(0,0,0,0.12)');
  for (let i = 0; i < 6; i++) blok(ctx, mx - 2 + (i % 2), voet - 6 - i * 5 * groot, 2.4, 1.1, '#2b2620');
  // Ijle kruin van kleine blaadjesbollen
  const toeval = toevalVoor(naam + 'berk' + variant);
  const kruin = voet - 40 * groot;
  for (let i = 0; i < 26; i++) {
    const x = mx + (toeval() - 0.5) * 22 * groot;
    const y = kruin + (toeval() - 0.5) * 26 * groot + i * 0.3;
    const r = 2.6 + toeval() * 3;
    ovaal(ctx, x, y, r, r * 0.85, tint(def.kleur, (toeval() - 0.55) * 0.5));
  }
  for (let i = 0; i < 8; i++) ovaal(ctx, mx + 3 + (toeval() - 0.5) * 16, kruin - 6 + (toeval() - 0.5) * 14, 1.8, 1.4, 'rgba(255,250,190,0.22)');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Dorre boom: kale takken met hier en daar wat bruin blad.
function dor(naam, def, variant, zwart) {
  const b = 76;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const toeval = toevalVoor(naam + (zwart ? 'dood' : 'dor') + variant);
  const kleur = zwart ? '#26211e' : '#5a4430';
  ovaal(ctx, mx + 3, voet + 1, 13, 5, 'rgba(0,0,0,0.22)');
  // Stam met een knik
  ctx.fillStyle = kleur;
  ctx.beginPath();
  ctx.moveTo(mx - 3.4, voet);
  ctx.lineTo(mx - 1.6, voet - 22);
  ctx.lineTo(mx + (zwart ? 2 : -1), voet - 30);
  ctx.lineTo(mx + 2.2, voet - 22);
  ctx.lineTo(mx + 3.4, voet);
  ctx.closePath();
  ctx.fill();
  blok(ctx, mx - 3.4, voet - 22, 2, 22, 'rgba(0,0,0,0.25)');
  const top = zwart ? -1.75 : -1.6;
  tak(ctx, mx, voet - 22, top - 0.55, 14, 2.6, kleur, 2, toeval);
  tak(ctx, mx + 1, voet - 26, top + 0.5, 13, 2.4, kleur, 2, toeval);
  tak(ctx, mx, voet - 29, top, 12, 2.2, kleur, 2 + (variant % 2), toeval);
  if (zwart) {
    // Een gebroken tak die omlaag hangt
    tak(ctx, mx - 1, voet - 16, 2.6, 10, 1.6, kleur, 0, toeval);
  } else {
    // Wat dor blad
    for (let i = 0; i < 12; i++) {
      const x = mx + (toeval() - 0.5) * 30;
      const y = voet - 44 + (toeval() - 0.5) * 22;
      ovaal(ctx, x, y, 2 + toeval() * 1.6, 1.6, tint(def.kleur, -0.1 - toeval() * 0.3));
    }
  }
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Boom met lagen naalden; scheef van de wind of met sneeuw op de takken.
function naaldboom(naam, def, variant, soort) {
  const b = 64;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const spar = soort === 'spar';
  const groot = (variant % 2 ? 1.1 : 1) * (spar ? 1.08 : 1);
  const kleur = tint(def.kleur, spar ? -0.1 : -0.05);
  ovaal(ctx, mx + 3, voet + 1, (spar ? 11 : 14) * groot, 5.5 * groot, 'rgba(0,0,0,0.24)');
  blok(ctx, mx - 2.2, voet - 14, 4.4, 14, '#4c3522');
  const schuin = soort === 'wind' ? 1 : 0;
  const lagen = spar
    ? [[-8, 10, 18], [-19, 9, 17], [-30, 8, 16], [-41, 6.5, 15], [-52, 5, 13], [-61, 3.5, 11]]
    : [[-8, 15, 22], [-22, 12.5, 20], [-35, 10, 18], [-47, 7, 16]];
  lagen.forEach(([onder, half, hoog], n) => {
    const y = voet + onder * groot;
    const w = half * groot;
    const top = y - hoog * groot;
    const sx = schuin * (n + 1) * 2.2;   // de top waait naar rechts
    const tx = mx + sx + schuin * 3;
    vlak(ctx, [[mx - w + sx * 0.6, y], [tx, top], [mx + w + sx * 1.6, y], [mx + w * 0.45 + sx, y - 2.5], [mx + sx, y + 1.5], [mx - w * 0.45 + sx, y - 2.5]], kleur);
    vlak(ctx, [[mx - w + sx * 0.6, y], [tx, top], [mx + sx, y + 1.5], [mx - w * 0.45 + sx, y - 2.5]], 'rgba(0,0,0,0.24)');
    if (soort === 'sneeuw') {
      // Sneeuw op de bovenkant van elke laag
      vlak(ctx, [[mx - w * 0.75 + sx * 0.6, y - 3], [tx, top], [mx + w * 0.8 + sx * 1.5, y - 3], [mx + w * 0.3 + sx, y - hoog * groot * 0.45], [mx + sx, y - hoog * groot * 0.38], [mx - w * 0.3 + sx, y - hoog * groot * 0.45]], 'rgba(246,250,255,0.95)');
      vlak(ctx, [[mx - w * 0.75 + sx * 0.6, y - 3], [tx, top], [mx + sx, y - hoog * groot * 0.38], [mx - w * 0.3 + sx, y - hoog * groot * 0.45]], 'rgba(150,170,200,0.35)');
    } else {
      vlak(ctx, [[mx + w * 0.3 + sx, y - hoog * groot * 0.45], [mx + w + sx * 1.6, y], [mx + w * 0.45 + sx, y - 2.5]], 'rgba(255,255,220,0.12)');
    }
  });
  if (soort === 'sneeuw') ovaal(ctx, mx, voet - 1, 12, 3.5, 'rgba(255,255,255,0.75)');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Treurwilg: brede kruin met hangende slierten tot bijna op de grond.
function wilg(naam, def, variant) {
  const b = 80;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const toeval = toevalVoor(naam + 'wilg' + variant);
  ovaal(ctx, mx + 3, voet + 1, 20, 8, 'rgba(0,0,0,0.24)');
  stam(ctx, mx, voet, 22, 5, '#4f3a26');
  const kruin = voet - 34;
  ovaal(ctx, mx, kruin, 20, 12, tint(def.kleur, -0.3));
  ovaal(ctx, mx + 2, kruin - 3, 16, 9, def.kleur);
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = mx + (toeval() - 0.5) * 40;
    const y = kruin - 4 + toeval() * 8;
    const lang = 14 + toeval() * 16;
    ctx.strokeStyle = tint(def.kleur, (toeval() - 0.5) * 0.5);
    ctx.lineWidth = 2 + toeval() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (x - mx) * 0.15, y + lang * 0.5, x + (x - mx) * 0.1 + 1, y + lang);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) ovaal(ctx, mx + 4 + (toeval() - 0.5) * 26, kruin - 5 + (toeval() - 0.5) * 8, 2, 1.3, 'rgba(255,255,200,0.2)');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Knotwilg: dikke korte stam met een bos rechte twijgen erop (polder).
function knotwilg(naam, def, variant) {
  const b = 64;
  const h = 84;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const toeval = toevalVoor(naam + 'knot' + variant);
  ovaal(ctx, mx + 3, voet + 1, 14, 6, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(mx - 5, voet);
  ctx.lineTo(mx - 6, voet - 18);
  ctx.quadraticCurveTo(mx, voet - 23, mx + 6, voet - 18);
  ctx.lineTo(mx + 5, voet);
  ctx.closePath();
  ctx.fill();
  blok(ctx, mx - 5, voet - 18, 3, 18, 'rgba(0,0,0,0.25)');
  ovaal(ctx, mx - 1, voet - 10, 1.6, 2.4, 'rgba(0,0,0,0.35)');
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const hoek = -Math.PI / 2 + (toeval() - 0.5) * 1.9;
    const lang = 16 + toeval() * 16;
    const x = mx + (toeval() - 0.5) * 8;
    ctx.strokeStyle = toeval() < 0.3 ? '#7a5a3a' : tint(def.kleur, (toeval() - 0.4) * 0.5);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, voet - 20);
    ctx.lineTo(x + Math.cos(hoek) * lang, voet - 20 + Math.sin(hoek) * lang);
    ctx.stroke();
    ovaal(ctx, x + Math.cos(hoek) * lang, voet - 20 + Math.sin(hoek) * lang, 2.4, 1.8, tint(def.kleur, (toeval() - 0.5) * 0.4));
  }
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Loofboom in een andere vorm: els (smal en rond) of eik (breed en laag).
function vormboom(naam, def, variant, soort) {
  const b = 84;
  const h = 104;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const eik = soort === 'eik';
  const toeval = toevalVoor(naam + soort + variant);
  const sx = eik ? 1.35 : 0.78;
  const sy = eik ? 0.85 : 1.15;
  ovaal(ctx, mx + 3, voet + 1, 20 * sx, 7.5, 'rgba(0,0,0,0.24)');
  stam(ctx, mx, voet, eik ? 18 : 20, eik ? 7 : 4.5, eik ? '#4a3523' : '#5d4127');
  if (eik) {
    lijn(ctx, mx, voet - 16, mx - 9, voet - 24, '#4a3523', 3);
    lijn(ctx, mx, voet - 16, mx + 10, voet - 25, '#4a3523', 3);
  }
  const kruin = voet - (eik ? 32 : 36);
  const bollen = [[-11, 5, 11], [10, 6, 11], [0, -1, 15], [-7, -11, 10], [8, -10, 10]];
  bollen.forEach(([x, y, r]) => ovaal(ctx, mx + x * sx, kruin + y * sy, r * sx, r * sy * 0.92, tint(def.kleur, -0.32)));
  [[3, -3, 13], [-6, 2, 8.5], [10, 2, 8.5], [2, -13, 8.5]].forEach(([x, y, r]) => ovaal(ctx, mx + x * sx, kruin + y * sy, r * sx, r * sy * 0.92, def.kleur));
  [[7, -9, 6], [12, -1, 4.5], [0, -15, 4.5]].forEach(([x, y, r]) => ovaal(ctx, mx + x * sx, kruin + y * sy, r * sx, r * sy * 0.92, tint(def.kleur, 0.16)));
  for (let i = 0; i < 14; i++) ovaal(ctx, mx + 3 + (toeval() - 0.5) * 26 * sx, kruin - 4 + (toeval() - 0.5) * 22 * sy, 1.3, 1, toeval() < 0.6 ? 'rgba(255,255,200,0.16)' : 'rgba(0,20,0,0.16)');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

function struikVar(naam, def, soort) {
  const asset = struik(naam, def);
  if (soort === 'struik') return asset;
  const ctx = asset.beeld.getContext('2d');
  const mx = asset.b / 2;
  const voet = asset.h - HH;
  if (soort === 'struikdor') {
    // Dorre struik: bruiner blad en een paar kale twijgen
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(120,80,40,0.45)';
    ctx.fillRect(0, 0, asset.b, asset.h);
    ctx.globalCompositeOperation = 'source-over';
    lijn(ctx, mx - 3, voet - 6, mx - 9, voet - 15, '#4e3a28', 1);
    lijn(ctx, mx + 2, voet - 8, mx + 7, voet - 16, '#4e3a28', 1);
  } else if (soort === 'struiksneeuw') {
    [[0, -9, 7], [-5, -6, 4.5], [6, -6, 4]].forEach(([x, y, r]) => ovaal(ctx, mx + x, voet + y, r, r * 0.55, 'rgba(248,251,255,0.95)'));
  }
  return asset;
}

const BOOMSOORTEN = {
  loof: (n, d, v) => loofboom(n, d, v % 3),
  den: (n, d, v) => den(n, d, 3 + (v % 2)),
  struik: (n, d) => struikVar(n, d, 'struik'),
  struikdor: (n, d) => struikVar(n, d, 'struikdor'),
  struiksneeuw: (n, d) => struikVar(n, d, 'struiksneeuw'),
  berk: (n, d, v) => berk(n, d, v % 2),
  dor: (n, d, v) => dor(n, d, v, false),
  kaal: (n, d, v) => dor(n, d, v + 7, false),
  dood: (n, d, v) => dor(n, d, v, true),
  windden: (n, d, v) => naaldboom(n, d, v, 'wind'),
  spar: (n, d, v) => naaldboom(n, d, v, 'spar'),
  sneeuwden: (n, d, v) => naaldboom(n, d, v, 'sneeuw'),
  wilg: (n, d, v) => wilg(n, d, v),
  knotwilg: (n, d, v) => knotwilg(n, d, v),
  els: (n, d, v) => vormboom(n, d, v, 'els'),
  eik: (n, d, v) => vormboom(n, d, v, 'eik'),
};

export function tekenBoom(naam, def) {
  if (Array.isArray(def.stijl) && def.stijl.length) {
    const tel = {};
    return {
      kies: 'toeval',
      varianten: def.stijl.map((soort) => {
        const maak = BOOMSOORTEN[soort] || BOOMSOORTEN.loof;
        tel[soort] = (tel[soort] || 0) + 1;
        return maak(naam, def, tel[soort] - 1);
      }),
    };
  }
  return {
    kies: 'toeval',
    varianten: [
      loofboom(naam, def, 0), loofboom(naam, def, 1), loofboom(naam, def, 2),
      den(naam, def, 3), den(naam, def, 4), loofboom(naam, def, 0), struik(naam, def),
    ],
  };
}

export function tekenRots(naam, def) {
  const b = TB;
  const h = 58;
  const { doek, ctx } = nieuwDoek(b, h);
  const mx = b / 2;
  const voet = h - HH;
  const p = (punten) => punten.map(([x, y]) => [mx + x, voet + y]);

  ovaal(ctx, mx + 2, voet + 3, 21, 8, 'rgba(0,0,0,0.26)');
  vlak(ctx, p([[-17, 1], [-13, -13], [-3, -21], [9, -16], [15, -4], [9, 5], [-8, 6]]), def.kleur);
  vlak(ctx, p([[-13, -13], [-3, -21], [9, -16], [3, -9], [-6, -8]]), 'rgba(255,255,240,0.26)');
  vlak(ctx, p([[-17, 1], [-13, -13], [-6, -8], [-8, 6]]), 'rgba(0,0,0,0.24)');
  vlak(ctx, p([[3, -9], [9, -16], [15, -4], [9, 5]]), 'rgba(255,255,240,0.08)');
  vlak(ctx, p([[6, 5], [9, -6], [17, -9], [22, 0], [17, 7]]), tint(def.kleur, -0.08));
  vlak(ctx, p([[9, -6], [17, -9], [22, 0], [15, -2]]), 'rgba(255,255,240,0.20)');
  vlak(ctx, p([[6, 5], [9, -6], [13, -1], [12, 6]]), 'rgba(0,0,0,0.24)');
  // Barsten en wat mos
  lijn(ctx, mx - 6, voet - 8, mx - 3, voet + 3, 'rgba(0,0,0,0.25)', 0.7);
  lijn(ctx, mx + 3, voet - 9, mx + 6, voet - 1, 'rgba(0,0,0,0.2)', 0.7);
  ovaal(ctx, mx - 9, voet + 3, 5, 1.8, 'rgba(78,104,46,0.5)');

  if (def.sneeuw) {
    // Sneeuwkap (bergen, level 9)
    vlak(ctx, p([[-13, -13], [-3, -21], [9, -16], [6, -11], [0, -14], [-6, -10]]), 'rgba(248,251,255,0.95)');
    vlak(ctx, p([[9, -6], [17, -9], [20, -4], [14, -5]]), 'rgba(248,251,255,0.9)');
  }
  if (def.accent) {
    // Kopererts: oranje aders met groene vlekjes (patina).
    for (const [x, y, lang] of [[-9, -12, 5], [-2, -5, 6], [4, -12, 5], [11, -3, 5], [-5, -17, 4], [15, -5, 4]]) {
      lijn(ctx, mx + x, voet + y, mx + x + lang, voet + y + 2, def.accent, 2);
      ovaal(ctx, mx + x + lang * 0.5, voet + y + 1, 0.9, 0.9, tint(def.accent, 0.35));
    }
    if (def.patina) for (const [x, y] of [[-6, -9], [7, -14], [12, 0], [-11, -3], [1, -17]]) ovaal(ctx, mx + x, voet + y, 1.6, 1.1, def.patina);
  }
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// --- Soldaten --------------------------------------------------------------
// Een soldaat heeft vier beelden van een loopbeweging, naar rechts en
// gespiegeld naar links. Het ankerpunt is de plek van de voeten.
// Vechten heeft twee eigen beelden (houdingen.sla of houdingen.schiet):
// beeld 0 is klaarstaan, beeld 1 is de klap of het schot.

function loopbeelden(tekenBeeld, lijst = [0, 1, 2, 3], b = 26, h = 38, ay = 34) {
  const maak = (beeld, spiegel) => {
    const { doek, ctx } = nieuwDoek(b, h);
    if (spiegel) {
      ctx.translate(b, 0);
      ctx.scale(-1, 1);
    }
    tekenBeeld(ctx, beeld);
    return doek;
  };
  return {
    rechts: lijst.map((f) => maak(f, false)),
    links: lijst.map((f) => maak(f, true)),
    b,
    h,
    ax: b / 2,
    ay,
  };
}

export function tekenRidder(naam, def) {
  const staal = '#c6cbd3';
  // steek: -1 = lopen, 0 = de speer geveld, 1 = de steek.
  const teken = (ctx, beeld, steek) => {
    const vecht = steek >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;       // op en neer tijdens het lopen
    const pas = vecht ? 1.9 : [0, 1.7, 0, -1.7][beeld];   // benen naar voren en achteren
    const mx = vecht ? 12 + steek : 13;             // bij de steek leunt hij naar voren

    ovaal(ctx, 13, 34, 7.5, 3, 'rgba(0,0,0,0.32)');
    if (!vecht) {
      // Speer met punt
      lijn(ctx, 19.5, 33, 19.5, 5 + wip, '#4e3a22', 1.3);
      vlak(ctx, [[19.5, 1 + wip], [21.2, 5.6 + wip], [17.8, 5.6 + wip]], '#e3e7ec');
    }
    // Benen met scheenplaten
    blok(ctx, mx - 3.6 + pas, 27 + wip, 2.9, 7 - wip, '#43434c');
    blok(ctx, mx + 0.7 - pas, 27 + wip, 2.9, 7 - wip, '#36363e');
    blok(ctx, mx - 3.6 + pas, 29.5 + wip, 2.9, 2.2, 'rgba(200,205,214,0.55)');
    blok(ctx, mx + 0.7 - pas, 29.5 + wip, 2.9, 2.2, 'rgba(200,205,214,0.4)');
    // Wapenrok in teamkleur
    ovaal(ctx, mx, 17 + wip, 4.7, 2.6, def.kleur);
    blok(ctx, mx - 4.7, 17 + wip, 9.4, 11, def.kleur);
    blok(ctx, mx - 4.7, 17 + wip, 3, 11, 'rgba(0,0,0,0.24)');
    blok(ctx, mx + 2.6, 17 + wip, 2.1, 11, 'rgba(255,255,255,0.14)');
    blok(ctx, mx - 4.7, 23.2 + wip, 9.4, 1.2, 'rgba(0,0,0,0.5)');
    ovaal(ctx, mx + 0.6, 23.8 + wip, 0.9, 0.9, '#d8b24a');
    // Schouders en arm in staal
    ovaal(ctx, mx - 4.2, 18 + wip, 2.3, 2.3, tint(staal, -0.2));
    ovaal(ctx, mx + 4.2, 18 + wip, 2.3, 2.3, staal);
    blok(ctx, mx + 4.6, 18.5 + wip, 2.6, 5.5, staal);
    // Schild
    const s = [[mx - 8.6, 19 + wip], [mx - 1.4, 19 + wip], [mx - 1.4, 24.2 + wip], [mx - 5, 28.4 + wip], [mx - 8.6, 24.2 + wip]];
    vlak(ctx, s, tint(def.kleur, -0.18));
    omtrek(ctx, s);
    ctx.strokeStyle = '#efe6c8';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    blok(ctx, mx - 5.6, 19.9 + wip, 1.2, 6.6, '#efe6c8');
    // Helm met vizier en pluim
    ovaal(ctx, mx, 11.4 + wip, 4.7, 4.7, staal);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(mx, 11.4 + wip, 4.7, 4.7, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.fill();
    ovaal(ctx, mx + 1.6, 9.4 + wip, 1.3, 1, 'rgba(255,255,255,0.55)');
    blok(ctx, mx - 0.6, 10.8 + wip, 4.6, 1.3, '#26262e');
    ovaal(ctx, mx - 0.8, 6 + wip, 2.7, 2, tint(def.kleur, 0.12));
    if (vecht) {
      // De speer geveld, en bij de steek een stuk naar voren.
      const punt = steek ? 25.6 : 22.2;
      lijn(ctx, punt - 16, 23.6, punt - 3, 21.6, '#4e3a22', 1.3);
      vlak(ctx, [[punt, 21.1], [punt - 3.8, 19.9], [punt - 3.3, 23.2]], '#e3e7ec');
      ovaal(ctx, mx + 5.6, 22.6, 1.5, 1.5, staal);
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { sla: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

export function tekenBoogschutter(naam, def) {
  // schot: -1 = lopen, 0 = de boog gespannen, 1 = net geschoten.
  const teken = (ctx, beeld, schot) => {
    const vecht = schot >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.2 : [0, 1.7, 0, -1.7][beeld];
    const mx = 13;

    ovaal(ctx, mx, 34, 7, 2.8, 'rgba(0,0,0,0.32)');
    // Pijlkoker op de rug
    blok(ctx, mx - 6.8, 15 + wip, 2.4, 8, '#4e3a22');
    blok(ctx, mx - 6.6, 13.4 + wip, 0.7, 2, '#e8e2d0');
    blok(ctx, mx - 5.4, 13.8 + wip, 0.7, 1.6, '#e8e2d0');
    // Benen
    blok(ctx, mx - 3.4 + pas, 27 + wip, 2.8, 7 - wip, '#5a4630');
    blok(ctx, mx + 0.6 - pas, 27 + wip, 2.8, 7 - wip, '#4a3926');
    // Leren jas met riem
    blok(ctx, mx - 4.3, 17.5 + wip, 8.6, 10.5, '#8c6c45');
    blok(ctx, mx - 4.3, 17.5 + wip, 2.8, 10.5, 'rgba(0,0,0,0.24)');
    blok(ctx, mx - 4.3, 23.4 + wip, 8.6, 1.1, 'rgba(0,0,0,0.45)');
    // Schoudermantel en kap in teamkleur
    ovaal(ctx, mx, 17.6 + wip, 5.2, 3, def.kleur);
    ovaal(ctx, mx - 0.5, 10.8 + wip, 4.7, 4.7, def.kleur);
    ovaal(ctx, mx - 1.6, 10.8 + wip, 3.4, 4.4, 'rgba(0,0,0,0.18)');
    ovaal(ctx, mx + 1.2, 11.8 + wip, 2.9, 3, '#e2bd97');
    // Boog met pees
    ctx.strokeStyle = '#3d2c18';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mx - 1, 20 + wip, 10, -1.0, 1.0);
    ctx.stroke();
    const px = mx - 1 + 10 * Math.cos(1.0);
    const py = 10 * Math.sin(1.0);
    if (schot === 0) {
      // Gespannen: de pees naar achteren en een pijl op de boog.
      lijn(ctx, px, 20 - py, mx - 0.5, 20, 'rgba(240,240,230,0.9)', 0.5);
      lijn(ctx, mx - 0.5, 20, px, 20 + py, 'rgba(240,240,230,0.9)', 0.5);
      lijn(ctx, mx - 0.5, 20, mx + 11.5, 20, '#3d2c18', 0.9);
      vlak(ctx, [[mx + 12.8, 20], [mx + 10.6, 18.9], [mx + 10.6, 21.1]], '#e3e7ec');
      ovaal(ctx, mx - 0.2, 20, 1.3, 1.3, '#e2bd97');
    } else {
      lijn(ctx, px, 20 + wip - py, px, 20 + wip + py, 'rgba(240,240,230,0.9)', 0.5);
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { schiet: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// De bijlridder: breder en lager dan de ridder, met bontkraag, een open
// helm en een grote bijl met halvemaanvormige kop. Teamkleur op de rok.
// zwaai: -1 = lopen (bijl over de schouder), 0 = bijl boven het hoofd, 1 = de slag.
export function tekenBijlridder(naam, def) {
  const staal = '#b9bec6';
  const teken = (ctx, beeld, zwaai) => {
    const vecht = zwaai >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 2 : [0, 1.6, 0, -1.6][beeld];
    const mx = vecht ? 12.5 + zwaai : 13;
    ovaal(ctx, 13, 34, 8.2, 3.1, 'rgba(0,0,0,0.32)');
    const kop = (x, y, hoek) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(hoek);
      vlak(ctx, [[0, -1], [3.2, -4.4], [5.4, -2.4], [5.8, 0], [5.4, 2.4], [3.2, 4.4], [0, 1]], '#d7dbe1');
      lijn(ctx, 5.4, -2.4, 5.4, 2.4, 'rgba(255,255,255,0.7)', 0.6);
      ctx.restore();
    };
    if (!vecht) {
      lijn(ctx, mx + 6.5, 27 + wip, mx - 2, 6 + wip, '#5a3d22', 1.5);   // steel over de schouder
      kop(mx - 2.2, 7 + wip, -2.0);
    }
    // Benen, breed
    blok(ctx, mx - 4.2 + pas, 27.5 + wip, 3.3, 6.5 - wip, '#3d3a36');
    blok(ctx, mx + 0.9 - pas, 27.5 + wip, 3.3, 6.5 - wip, '#2f2c29');
    // Rok in teamkleur, lijf in maliën
    blok(ctx, mx - 5.6, 18 + wip, 11.2, 10.5, '#7d8088');
    blok(ctx, mx - 5.6, 23 + wip, 11.2, 5.5, def.kleur);
    blok(ctx, mx - 5.6, 18 + wip, 3.2, 10.5, 'rgba(0,0,0,0.25)');
    for (let r = 0; r < 3; r++) lijn(ctx, mx - 5.4, 19.4 + r * 1.3 + wip, mx + 5.4, 19.4 + r * 1.3 + wip, 'rgba(255,255,255,0.12)', 0.5);
    blok(ctx, mx - 5.6, 22.4 + wip, 11.2, 1.3, '#3a2a1a');
    ovaal(ctx, mx + 0.5, 23 + wip, 1, 0.9, '#c9a24a');
    // Bontkraag
    ovaal(ctx, mx, 17.8 + wip, 6.4, 2.8, '#8b6a46');
    for (const dx of [-4.5, -2, 0.6, 3.2]) ovaal(ctx, mx + dx, 17.2 + wip, 1.4, 1.2, '#a5835c');
    // Armen
    ovaal(ctx, mx - 5.6, 19.5 + wip, 2.2, 2.4, tint(staal, -0.25));
    ovaal(ctx, mx + 5.6, 19.5 + wip, 2.2, 2.4, staal);
    // Hoofd met open helm en baard
    ovaal(ctx, mx + 0.6, 12.6 + wip, 3.4, 3.6, '#d9ae88');
    ovaal(ctx, mx + 0.8, 14.8 + wip, 3, 1.8, '#6a4a2c');
    ctx.fillStyle = staal;
    ctx.beginPath();
    ctx.ellipse(mx, 11.2 + wip, 4.4, 4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    blok(ctx, mx - 4.4, 11 + wip, 8.8, 1.2, tint(staal, -0.2));
    blok(ctx, mx - 0.4, 7.4 + wip, 0.9, 3.8, tint(staal, 0.1));     // neusstuk en kam
    ovaal(ctx, mx + 1.6, 8.8 + wip, 1.1, 0.8, 'rgba(255,255,255,0.5)');
    ovaal(ctx, mx + 2, 12.4 + wip, 0.5, 0.5, '#2a1d14');
    if (vecht) {
      if (zwaai === 0) {
        // Bijl hoog boven het hoofd
        lijn(ctx, mx + 4.5, 20, mx - 3, 3, '#5a3d22', 1.6);
        kop(mx - 3.2, 3.6, -2.2);
        ovaal(ctx, mx + 3.8, 18.5, 1.5, 1.5, staal);
      } else {
        // De slag: bijl naar voren omlaag
        lijn(ctx, mx + 3, 19.5, mx + 12, 26, '#5a3d22', 1.6);
        kop(mx + 11.4, 25.6, 0.6);
        ovaal(ctx, mx + 4.2, 19.8, 1.5, 1.5, staal);
        lijn(ctx, mx + 6, 10, mx + 14, 20, 'rgba(255,255,255,0.35)', 0.8);   // zwaaispoor
      }
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { sla: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// De kruisboogschutter: kleiner, leren kap, een kruisboog op borsthoogte en
// een koker bolts op de heup. Bruin en donkergroen; teamkleur op de mantel.
// schot: -1 = lopen, 0 = gespannen en gericht, 1 = net geschoten (opspannen).
export function tekenKruisboogschutter(naam, def) {
  const teken = (ctx, beeld, schot) => {
    const vecht = schot >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.1 : [0, 1.5, 0, -1.5][beeld];
    const mx = 13;
    ovaal(ctx, mx, 34, 6.6, 2.7, 'rgba(0,0,0,0.32)');
    // Koker met bolts op de heup
    blok(ctx, mx + 3.6, 21 + wip, 2.2, 6.4, '#4e3a22');
    for (const dx of [0.3, 1.2]) blok(ctx, mx + 3.6 + dx, 19.6 + wip, 0.6, 1.6, '#9a8a6a');
    // Benen
    blok(ctx, mx - 3.2 + pas, 27.5 + wip, 2.7, 6.5 - wip, '#4a3a28');
    blok(ctx, mx + 0.5 - pas, 27.5 + wip, 2.7, 6.5 - wip, '#3c2f20');
    // Jas donkergroen met leren riem
    blok(ctx, mx - 4, 18.5 + wip, 8, 9.5, '#3f5a3a');
    blok(ctx, mx - 4, 18.5 + wip, 2.6, 9.5, 'rgba(0,0,0,0.25)');
    blok(ctx, mx - 4, 23.6 + wip, 8, 1.1, '#5a3d22');
    // Korte mantel in teamkleur over de schouders
    ovaal(ctx, mx - 0.5, 18.6 + wip, 5, 2.6, def.kleur);
    blok(ctx, mx - 5, 18.6 + wip, 2.4, 5, tint(def.kleur, -0.2));
    // Leren kap en gezicht
    ovaal(ctx, mx - 0.4, 12.6 + wip, 4.2, 4.4, '#7a5636');
    ovaal(ctx, mx - 1.6, 12.4 + wip, 3, 4, 'rgba(0,0,0,0.2)');
    ovaal(ctx, mx + 1.2, 13.4 + wip, 2.5, 2.7, '#e0b892');
    vlak(ctx, [[mx - 3.5, 10 + wip], [mx - 6, 15 + wip], [mx - 3, 14 + wip]], '#6a4a2c');
    // De kruisboog
    const kb = (x, y, gespannen) => {
      blok(ctx, x - 1, y - 0.7, 9, 1.4, '#5a3d22');            // de lade
      lijn(ctx, x + 6.5, y - 4.5, x + 6.5, y + 4.5, '#3d2c18', 1.3);   // de boog
      lijn(ctx, x + 6.5, y - 4.5, gespannen ? x + 1.5 : x + 6, y, 'rgba(240,240,230,0.9)', 0.5);
      lijn(ctx, x + 6.5, y + 4.5, gespannen ? x + 1.5 : x + 6, y, 'rgba(240,240,230,0.9)', 0.5);
      if (gespannen) {
        lijn(ctx, x + 1.5, y - 0.9, x + 9, y - 0.9, '#2b2118', 0.8);
        vlak(ctx, [[x + 10.2, y - 0.9], [x + 8.6, y - 1.8], [x + 8.6, y]], '#d7dbe1');
      }
    };
    if (!vecht) kb(mx - 3, 21 + wip, false);
    else if (schot === 0) kb(mx - 1, 20, true);
    else {
      kb(mx - 2.5, 22.5, false);
      ovaal(ctx, mx + 6, 18.5, 1.2, 1, 'rgba(255,255,255,0.4)');
    }
    ovaal(ctx, mx + 1, 20.6 + (vecht ? 0 : wip), 1.3, 1.3, '#e0b892');
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { schiet: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// De sluipmoordenaar: slank, licht gebogen, donkere kap met sjaal voor het
// gezicht, twee korte dolken. Donkergrijs met paars accent; de teamkleur
// zit op de sjaal. slag: -1 = lopen, 0 = dolken klaar, 1 = de kruisbeweging.
export function tekenSluipmoordenaar(naam, def) {
  const paars = '#7a4fb8';
  const teken = (ctx, beeld, slag) => {
    const vecht = slag >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 2.2 : [0, 2, 0, -2][beeld];
    const mx = vecht ? 12.5 + slag : 13.5;   // licht voorovergebogen
    ovaal(ctx, 13, 34, 6, 2.5, 'rgba(0,0,0,0.3)');
    blok(ctx, mx - 3 + pas, 27.5 + wip, 2.4, 6.5 - wip, '#2a2a30');
    blok(ctx, mx + 0.6 - pas, 27.5 + wip, 2.4, 6.5 - wip, '#202026');
    // Slank lijf in donkere stof, schuin naar voren
    vlak(ctx, [[mx - 3.6, 28 + wip], [mx + 3.6, 28 + wip], [mx + 4.4, 18 + wip], [mx - 2, 17.5 + wip]], '#3a3a44');
    vlak(ctx, [[mx - 3.6, 28 + wip], [mx - 1.4, 28 + wip], [mx - 0.2, 17.6 + wip], [mx - 2, 17.5 + wip]], 'rgba(0,0,0,0.3)');
    blok(ctx, mx - 3.4, 23.2 + wip, 7.4, 1, paars);
    // Kap en sjaal (teamkleur)
    ovaal(ctx, mx + 1, 13.2 + wip, 4, 4.3, '#2c2c34');
    ovaal(ctx, mx + 2.2, 13.6 + wip, 2.2, 2.3, '#1a1a1f');
    blok(ctx, mx + 1.4, 12.6 + wip, 2.6, 0.9, '#d9c0a0');            // ogen in de spleet
    ovaal(ctx, mx + 2.6, 13 + wip, 0.4, 0.4, '#b48cff');
    vlak(ctx, [[mx - 2.4, 15.6 + wip], [mx + 4.8, 15.4 + wip], [mx + 4, 18.2 + wip], [mx - 2.2, 18.4 + wip]], def.kleur);
    vlak(ctx, [[mx - 2.4, 16 + wip], [mx - 5.6, 21 + wip], [mx - 3.4, 21.4 + wip], [mx - 1.2, 17.8 + wip]], tint(def.kleur, -0.2));   // wapperend eind
    const dolk = (x, y, hoek) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(hoek);
      blok(ctx, -0.6, -0.4, 1.6, 0.8, '#4a3020');
      vlak(ctx, [[1, -0.7], [5.2, 0], [1, 0.7]], '#d7dbe1');
      ctx.restore();
    };
    if (!vecht) {
      dolk(mx + 3.6, 22 + wip, 0.5);
      dolk(mx - 3, 22.5 + wip, 2.6);
    } else if (slag === 0) {
      dolk(mx + 4, 19, -0.6);
      dolk(mx + 3, 22, 0.6);
      ovaal(ctx, mx + 3.8, 19.6, 1, 1, '#d9c0a0');
    } else {
      dolk(mx + 5, 21, 0.9);
      dolk(mx + 5, 20, -0.9);
      lijn(ctx, mx + 6, 16, mx + 11, 25, 'rgba(180,140,255,0.5)', 0.7);
      lijn(ctx, mx + 6, 25, mx + 11, 16, 'rgba(180,140,255,0.5)', 0.7);
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { sla: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// De vlammenwever: lange rode en oranje mantel met opstaande kraag, een
// staf met een gloeiende bol, vonken rond de handen. Teamkleur op de sjerp.
// worp: -1 = lopen, 0 = bol klaar in de hand, 1 = de bol gegooid.
export function tekenVlammenwever(naam, def) {
  const teken = (ctx, beeld, worp) => {
    const vecht = worp >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const zwier = vecht ? 0 : [0, 1, 0, -1][beeld];
    const mx = 13;
    ovaal(ctx, mx, 34, 7, 2.8, 'rgba(0,0,0,0.3)');
    // Staf met gloeiende bol
    lijn(ctx, mx - 6, 33, mx - 6, 6 + wip, '#4a3020', 1.3);
    ovaal(ctx, mx - 6, 5 + wip, 3.4, 3.4, 'rgba(255,170,60,0.35)');
    ovaal(ctx, mx - 6, 5 + wip, 2, 2, '#ffb347');
    ovaal(ctx, mx - 6.5, 4.4 + wip, 0.8, 0.8, '#fff2c0');
    // Lange mantel tot de grond
    vlak(ctx, [[mx - 5, 18 + wip], [mx + 5, 18 + wip], [mx + 6.5 + zwier, 33], [mx - 5.5 + zwier, 33]], '#b83a22');
    vlak(ctx, [[mx - 1, 19 + wip], [mx + 5, 18 + wip], [mx + 6.5 + zwier, 33], [mx + 1 + zwier, 33]], '#e0702a');
    vlak(ctx, [[mx - 5, 18 + wip], [mx - 2.4, 18 + wip], [mx - 3 + zwier, 33], [mx - 5.5 + zwier, 33]], 'rgba(0,0,0,0.25)');
    blok(ctx, mx - 4.6, 23.5 + wip, 9.6, 1.6, def.kleur);           // sjerp in teamkleur
    // Opstaande kraag en hoofd
    vlak(ctx, [[mx - 5, 18 + wip], [mx - 4, 12 + wip], [mx - 1.5, 16.5 + wip]], '#8a2a18');
    vlak(ctx, [[mx + 5, 18 + wip], [mx + 4, 12 + wip], [mx + 1.5, 16.5 + wip]], '#c84a26');
    ovaal(ctx, mx + 0.4, 13 + wip, 3.2, 3.4, '#e2b896');
    ovaal(ctx, mx + 0.2, 10.4 + wip, 3.6, 2.2, '#3a2418');           // haar
    ovaal(ctx, mx + 1.6, 13 + wip, 0.5, 0.5, '#2a1d14');
    // Hand met vuur
    if (!vecht) {
      ovaal(ctx, mx + 5, 22 + wip, 1.3, 1.3, '#e2b896');
      ovaal(ctx, mx + 5.6, 20.6 + wip, 1, 1, 'rgba(255,200,80,0.8)');
    } else if (worp === 0) {
      ovaal(ctx, mx + 6, 15, 1.4, 1.4, '#e2b896');
      ovaal(ctx, mx + 6.6, 12.8, 3.4, 3.4, 'rgba(255,150,40,0.45)');
      ovaal(ctx, mx + 6.6, 12.8, 2.2, 2.2, '#ffcc55');
      for (const [dx, dy] of [[9, 10], [4, 10.5], [8.5, 15]]) ovaal(ctx, mx + dx, dy, 0.6, 0.6, '#ffe28a');
    } else {
      ovaal(ctx, mx + 8, 19, 1.4, 1.4, '#e2b896');
      lijn(ctx, mx + 9, 18.6, mx + 13, 17.6, 'rgba(255,170,60,0.6)', 1.2);
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { schiet: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// De koning: 130% van een ridder. Staalgrijs harnas, tabbaard met een
// wapen, lange wapperende mantel in teamkleur, smalle gouden kroonband en een
// tweehandig zwaard met gouden pareerstang. Bij de koning van jou een
// zwarte rouwband om de linkerarm.
// slag: -1 = lopen (wapen op de schouder), 0 = wapen hoog, 1 = de brede zwaai.
//
// Stap 31: de rode koning is de heer van het level. Uit campagne.json komen
//   tabbaard   de kleur van zijn kleding (de mantel blijft rood: dat is het team)
//   wapen      de kleur van het embleem op de tabbaard
//   wapenSoort zwaard, speer, hellebaard, haak, hamer, moker, boog, scepter
//   schild     true: een torenschild aan de linkerarm
//   figuur     sleutel van een heer in js/heren.js (eigen tekening, zonder kroon); zonder
//              figuur blijft dit de oude koning (zo ziet jouw blauwe koning er nog uit)
//   haar, baard  kleuren (baard 'geen' = zonder baard); vlecht: true
export function tekenKoning(naam, def) {
  // Stap 35: de heren van de campagne hebben een eigen figuur (js/heren.js).
  if (heeftFiguur(def.figuur)) return tekenHeer(naam, def);
  const staal = '#c3c8d0';
  const goud = '#e3c04a';
  const hout = '#6b4a2b';
  const tabbaard = def.tabbaard || def.kleur;
  const soort = def.wapenSoort || 'zwaard';
  const haar = def.haar || '#2e241c';
  const baard = def.baard || '#3a2e24';   // 'geen' = geen baard
  const teken = (ctx, beeld, slag) => {
    const vecht = slag >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 2 : [0, 1.7, 0, -1.7][beeld];
    const wapper = vecht ? 0 : [0, 1.5, 0, -1.5][beeld];
    const mx = 13;
    ovaal(ctx, 13, 34, 8.5, 3.2, 'rgba(0,0,0,0.34)');
    const zwaard = (x1, y1, x2, y2) => {
      lijn(ctx, x1, y1, x2, y2, '#e6e9ee', 1.6);
      lijn(ctx, x1, y1, x2, y2, 'rgba(255,255,255,0.6)', 0.5);
      const hoek = Math.atan2(y2 - y1, x2 - x1);
      const px = Math.cos(hoek + Math.PI / 2) * 2.4;
      const py = Math.sin(hoek + Math.PI / 2) * 2.4;
      lijn(ctx, x1 - px, y1 - py, x1 + px, y1 + py, goud, 1.2);   // pareerstang
      lijn(ctx, x1, y1, x1 - Math.cos(hoek) * 3, y1 - Math.sin(hoek) * 3, '#5a3d22', 1.4);
      ovaal(ctx, x1 - Math.cos(hoek) * 3.4, y1 - Math.sin(hoek) * 3.4, 0.8, 0.8, goud);
    };
    // Een stokwapen van de hand (x1, y1) naar de punt (x2, y2), iets verlengd
    // naar achteren, met een eigen kop.
    const wapen = (x1, y1, x2, y2) => {
      if (soort === 'zwaard') { zwaard(x1, y1, x2, y2); return; }
      const hoek = Math.atan2(y2 - y1, x2 - x1);
      const dx = Math.cos(hoek);
      const dy = Math.sin(hoek);
      const nx = -dy;   // haaks op de steel
      const ny = dx;
      const lang = soort === 'hamer' || soort === 'moker' ? 0.85 : soort === 'scepter' ? 0.75 : 1.1;
      const px = x1 + (x2 - x1) * lang;   // de kop
      const py = y1 + (y2 - y1) * lang;
      const achterX = x1 - dx * 4;
      const achterY = y1 - dy * 4;
      if (soort === 'boog') {
        // Een lange boog, de pees recht ertussen.
        ctx.strokeStyle = '#7a5532';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(achterX, achterY);
        ctx.quadraticCurveTo((achterX + px) / 2 + nx * 5, (achterY + py) / 2 + ny * 5, px, py);
        ctx.stroke();
        lijn(ctx, achterX, achterY, px, py, 'rgba(240,235,220,0.8)', 0.4);
        return;
      }
      lijn(ctx, achterX, achterY, px, py, soort === 'scepter' ? '#1d1d22' : hout, soort === 'moker' ? 1.6 : 1.1);
      if (soort === 'speer') {
        vlak(ctx, [[px + nx * 1.3, py + ny * 1.3], [px + dx * 4, py + dy * 4], [px - nx * 1.3, py - ny * 1.3]], '#dfe3e8');
      } else if (soort === 'hellebaard') {
        vlak(ctx, [[px - dx * 3, py - dy * 3], [px - dx * 3 + nx * 3.4, py - dy * 3 + ny * 3.4], [px + dx * 1 + nx * 3, py + dy * 1 + ny * 3], [px, py]], '#d3d7dd');
        lijn(ctx, px, py, px + dx * 3.5, py + dy * 3.5, '#dfe3e8', 1);
      } else if (soort === 'haak') {
        lijn(ctx, px, py, px + dx * 2.5, py + dy * 2.5, '#9aa0a8', 1);
        ctx.strokeStyle = '#9aa0a8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px + nx * 1.6, py + ny * 1.6, 1.8, hoek + Math.PI, hoek + Math.PI * 2);
        ctx.stroke();
      } else if (soort === 'hamer') {
        vlak(ctx, [[px + nx * 3 - dx, py + ny * 3 - dy], [px + nx * 3 + dx * 1.6, py + ny * 3 + dy * 1.6], [px - nx * 2.4 + dx * 1.6, py - ny * 2.4 + dy * 1.6], [px - nx * 2.4 - dx, py - ny * 2.4 - dy]], '#5b5f66');
        lijn(ctx, px - nx * 2.4, py - ny * 2.4, px - nx * 4, py - ny * 4, '#5b5f66', 1);
      } else if (soort === 'moker') {
        vlak(ctx, [[px + nx * 3 - dx * 1.5, py + ny * 3 - dy * 1.5], [px + nx * 3 + dx * 2.2, py + ny * 3 + dy * 2.2], [px - nx * 3 + dx * 2.2, py - ny * 3 + dy * 2.2], [px - nx * 3 - dx * 1.5, py - ny * 3 - dy * 1.5]], '#8a6238');
      } else if (soort === 'scepter') {
        ovaal(ctx, px, py, 1.6, 1.6, '#c8ccd2');
        ovaal(ctx, px - 0.4, py - 0.4, 0.6, 0.6, '#ffffff');
      }
    };
    // Mantel achter het lijf, wapperend
    vlak(ctx, [[mx - 5, 17 + wip], [mx + 5, 17 + wip], [mx + 4 - wapper, 32], [mx - 8 - wapper * 1.5, 31.5]], tint(def.kleur, -0.28));
    if (!vecht) wapen(mx + 4, 21 + wip, mx - 6, 1 + wip);   // op de schouder
    // Benen
    blok(ctx, mx - 3.8 + pas, 27 + wip, 3, 7 - wip, '#4a4a54');
    blok(ctx, mx + 0.8 - pas, 27 + wip, 3, 7 - wip, '#3a3a42');
    blok(ctx, mx - 3.8 + pas, 29.5 + wip, 3, 2, 'rgba(210,215,222,0.5)');
    // Tabbaard in teamkleur met wapen
    blok(ctx, mx - 5, 17 + wip, 10, 11.5, tabbaard);
    blok(ctx, mx - 5, 17 + wip, 3, 11.5, 'rgba(0,0,0,0.22)');
    if (tabbaard !== def.kleur) blok(ctx, mx - 5, 27.6 + wip, 10, 0.9, def.kleur);   // rode zoom: het team
    blok(ctx, mx - 5, 23.4 + wip, 10, 1.2, '#3a2a1a');
    ovaal(ctx, mx + 0.4, 20.6 + wip, 1.8, 2.2, def.wapen || goud);   // het wapen (blad)
    lijn(ctx, mx + 0.4, 18.8 + wip, mx + 0.4, 22.6 + wip, 'rgba(0,0,0,0.35)', 0.4);
    // Schouders en armen in staal
    ovaal(ctx, mx - 4.8, 18 + wip, 2.6, 2.4, tint(staal, -0.2));
    ovaal(ctx, mx + 4.8, 18 + wip, 2.6, 2.4, staal);
    blok(ctx, mx - 6.6, 18.8 + wip, 2.4, 5.2, tint(staal, -0.2));
    if (def.rouwband) blok(ctx, mx - 6.7, 20.6 + wip, 2.6, 1.3, '#141418');
    if (def.schild) {
      // Een hoog torenschild aan de linkerarm, wit met een rode rand.
      blok(ctx, mx - 9.5, 17 + wip, 4.6, 10, def.kleur);
      blok(ctx, mx - 9, 17.6 + wip, 3.6, 8.8, tabbaard);
      lijn(ctx, mx - 7.2, 18.4 + wip, mx - 7.2, 25.6 + wip, def.kleur, 0.8);
    }
    // Hoofd: kort donker haar, korte baard met grijs, smalle gouden kroonband
    ovaal(ctx, mx + 0.4, 12.4 + wip, 3.8, 4.1, '#ddb48e');
    ovaal(ctx, mx + 0.2, 9.6 + wip, 3.9, 2.4, haar);
    if (def.vlecht) {
      // Een lange vlecht over de schouder.
      for (let i = 0; i < 4; i++) ovaal(ctx, mx - 3 - i * 0.3, 13 + i * 2 + wip, 1.2, 1.3, tint(haar, i % 2 ? -0.15 : 0));
    }
    if (baard !== 'geen') {
      ovaal(ctx, mx + 0.8, 15 + wip, 3.1, 1.9, baard);
      if (!def.baard) ovaal(ctx, mx + 2, 15.3 + wip, 0.9, 0.6, '#8a8a8a');
    }
    blok(ctx, mx - 3.6, 9.2 + wip, 7.6, 1.3, goud);
    for (const dx of [-2.6, 0.2, 3]) vlak(ctx, [[mx + dx - 0.9, 9.3 + wip], [mx + dx, 7.4 + wip], [mx + dx + 0.9, 9.3 + wip]], goud);
    ovaal(ctx, mx + 1.8, 12.2 + wip, 0.5, 0.5, '#2a1d14');
    if (vecht) {
      if (slag === 0) {
        wapen(mx + 3.5, 16, mx - 2, -3);   // hoog geheven
        ovaal(ctx, mx + 3.5, 17, 1.6, 1.6, staal);
      } else {
        wapen(mx + 4, 21, mx + 22, 25);    // brede zwaai opzij
        ovaal(ctx, mx + 4.4, 21, 1.6, 1.6, staal);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(mx + 4, 18, 15, -1.3, 0.35);
        ctx.stroke();
      }
    }
  };
  const groot = (ctx, beeld, slag) => {
    // 130% van de ridder, met de voeten op dezelfde plek
    ctx.translate(17, 44);
    ctx.scale(1.3, 1.3);
    ctx.translate(-13, -34);
    teken(ctx, beeld, slag);
  };
  const beelden = loopbeelden((ctx, beeld) => groot(ctx, beeld, -1), [0, 1, 2, 3], 34, 48, 44);
  beelden.houdingen = { sla: loopbeelden((ctx, beeld) => groot(ctx, 0, beeld), [0, 1], 34, 48, 44) };
  if (soort === 'boog') beelden.houdingen.schiet = beelden.houdingen.sla;   // een heer met een boog schiet
  return beelden;
}

// Een stormram: een houten afdak op wielen met een zware balk eronder. Het
// dak is bekleed met huiden in teamkleur. Lopen = de wielen draaien,
// houdingen.sla: beeld 0 = de balk naar achteren, beeld 1 = de stoot.
function rambeelden(tekenBeeld, lijst) {
  const b = 50;
  const h = 40;
  const maak = (beeld, spiegel) => {
    const { doek, ctx } = nieuwDoek(b, h);
    if (spiegel) {
      ctx.translate(b, 0);
      ctx.scale(-1, 1);
    }
    tekenBeeld(ctx, beeld);
    return doek;
  };
  return { rechts: lijst.map((f) => maak(f, false)), links: lijst.map((f) => maak(f, true)), b, h, ax: b / 2, ay: 35 };
}

export function tekenRam(naam, def) {
  const hout = '#7a5532';
  const donker = '#4e351e';
  // stoot: -1 = rijden, 0 = balk achter, 1 = balk vooruit. beeld = stand van de wielen.
  const teken = (ctx, beeld, stoot) => {
    const balk = stoot === 1 ? 6 : stoot === 0 ? -3 : 0;
    ovaal(ctx, 25, 35, 20, 4, 'rgba(0,0,0,0.32)');
    // De balk met ijzeren kop, hangend aan kettingen
    lijn(ctx, 18, 14, 18 + balk * 0.3, 22, '#3a3a40', 0.8);
    lijn(ctx, 32, 14, 32 + balk * 0.3, 22, '#3a3a40', 0.8);
    blok(ctx, 6 + balk, 21, 36, 4.4, hout);
    blok(ctx, 6 + balk, 21, 36, 1.4, 'rgba(255,255,255,0.12)');
    blok(ctx, 6 + balk, 24, 36, 1.4, 'rgba(0,0,0,0.25)');
    vlak(ctx, [[42 + balk, 19.6], [48 + balk, 21], [48 + balk, 25.4], [42 + balk, 26.8]], '#6d7078');
    blok(ctx, 41 + balk, 20, 1.6, 6.4, '#4b4d54');
    // Het onderstel
    blok(ctx, 5, 26, 40, 3, donker);
    blok(ctx, 7, 13, 2.6, 14, hout);
    blok(ctx, 40, 13, 2.6, 14, hout);
    // Het dak met huiden in teamkleur
    const dak = [[3, 15], [25, 4], [47, 15], [44, 17], [6, 17]];
    vlak(ctx, dak, def.kleur);
    vlak(ctx, [[3, 15], [25, 4], [25, 6.5], [6, 17]], 'rgba(255,255,255,0.12)');
    vlak(ctx, [[25, 4], [47, 15], [44, 17], [25, 6.5]], 'rgba(0,0,0,0.22)');
    for (let i = 0; i < 4; i++) lijn(ctx, 9 + i * 9, 13.5 - (i < 2 ? i * 3 : (3 - i) * 3), 11 + i * 9, 16.6, 'rgba(0,0,0,0.3)', 0.7);
    omtrek(ctx, dak);
    ctx.strokeStyle = 'rgba(30,20,10,0.6)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    blok(ctx, 23.6, 2.5, 2.8, 2.6, hout);
    // De wielen, met spaken die draaien
    for (const wx of [12, 38]) {
      ovaal(ctx, wx, 30, 4.6, 4.6, donker);
      ovaal(ctx, wx, 30, 3.4, 3.4, hout);
      const hoek = (beeld * Math.PI) / 4;
      for (let sp = 0; sp < 2; sp++) {
        const a = hoek + (sp * Math.PI) / 2;
        lijn(ctx, wx - Math.cos(a) * 3.4, 30 - Math.sin(a) * 3.4, wx + Math.cos(a) * 3.4, 30 + Math.sin(a) * 3.4, donker, 0.9);
      }
      ovaal(ctx, wx, 30, 1.1, 1.1, '#3a3a40');
    }
  };
  const beelden = rambeelden((ctx, beeld) => teken(ctx, beeld, -1), [0, 1, 2, 3]);
  beelden.houdingen = { sla: rambeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}


// Een wagen met een eigen maat, voor de belegeringswerktuigen.
function wagenbeelden(b, h, ay, tekenBeeld, lijst) {
  const maak = (beeld, spiegel) => {
    const { doek, ctx } = nieuwDoek(b, h);
    if (spiegel) {
      ctx.translate(b, 0);
      ctx.scale(-1, 1);
    }
    tekenBeeld(ctx, beeld);
    return doek;
  };
  return { rechts: lijst.map((f) => maak(f, false)), links: lijst.map((f) => maak(f, true)), b, h, ax: b / 2, ay };
}

// Een katapult: een laag onderstel op wielen met een werparm. Lopen = de
// wielen draaien; houdingen.schiet: beeld 0 = de arm gespannen naar achteren,
// beeld 1 = de arm vooruit na de worp.
export function tekenKatapult(naam, def) {
  const hout = '#7a5532';
  const donker = '#4e351e';
  const teken = (ctx, wiel, arm) => {
    ovaal(ctx, 25, 35, 20, 4, 'rgba(0,0,0,0.32)');
    blok(ctx, 5, 24, 40, 4, donker);
    blok(ctx, 5, 24, 40, 1.3, 'rgba(255,255,255,0.12)');
    // twee schragen
    vlak(ctx, [[14, 24], [20, 10], [24, 10], [20, 24]], hout);
    vlak(ctx, [[28, 24], [32, 10], [36, 10], [34, 24]], hout);
    blok(ctx, 18, 9, 20, 3, donker);
    // de werparm: gespannen (arm 0) of vooruit (arm 1)
    const pivot = [28, 10];
    const hoek = arm === 0 ? 2.5 : 0.7;
    const lang = 20;
    const kort = 7;
    const ex = pivot[0] - Math.cos(hoek) * lang;
    const ey = pivot[1] - Math.sin(hoek) * lang * 0.9;
    lijn(ctx, pivot[0] + Math.cos(hoek) * kort, pivot[1] + Math.sin(hoek) * kort * 0.9, ex, ey, hout, 2.6);
    lijn(ctx, pivot[0] + Math.cos(hoek) * kort, pivot[1] + Math.sin(hoek) * kort * 0.9, pivot[0] + Math.cos(hoek) * (kort + 3), pivot[1] + Math.sin(hoek) * (kort + 3) * 0.9, '#6d7078', 4);
    // de lepel met een steen erin (alleen als de arm gespannen is)
    ovaal(ctx, ex, ey, 3.6, 2.2, donker);
    if (arm === 0) ovaal(ctx, ex, ey - 1.6, 2.6, 2.6, '#9a9a94');
    // een vlag in teamkleur
    vlak(ctx, [[10, 22], [10, 15], [17, 18.5]], def.kleur);
    lijn(ctx, 10, 23, 10, 14, '#3a2a18', 1);
    // wielen
    for (const wx of [11, 39]) {
      ovaal(ctx, wx, 30, 4.8, 4.8, donker);
      ovaal(ctx, wx, 30, 3.5, 3.5, hout);
      const w = (wiel * Math.PI) / 4;
      for (let sp = 0; sp < 2; sp++) {
        const a = w + (sp * Math.PI) / 2;
        lijn(ctx, wx - Math.cos(a) * 3.5, 30 - Math.sin(a) * 3.5, wx + Math.cos(a) * 3.5, 30 + Math.sin(a) * 3.5, donker, 0.9);
      }
      ovaal(ctx, wx, 30, 1.1, 1.1, '#3a3a40');
    }
  };
  const beelden = wagenbeelden(50, 40, 35, (ctx, beeld) => teken(ctx, beeld, 1), [0, 1, 2, 3]);
  beelden.houdingen = { schiet: wagenbeelden(50, 40, 35, (ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// Een belegeringstoren: een hoge houten toren op wielen, bekleed met huiden
// in teamkleur, met een luik bovenaan. houdingen.sla: beeld 0 = het luik
// dicht, beeld 1 = het luik neer tegen de muur.
export function tekenBelegeringstoren(naam, def) {
  const hout = '#7a5532';
  const donker = '#4e351e';
  const teken = (ctx, wiel, luik) => {
    ovaal(ctx, 25, 55, 18, 4, 'rgba(0,0,0,0.32)');
    blok(ctx, 8, 44, 34, 4, donker);
    const romp = [[10, 44], [14, 8], [36, 8], [40, 44]];
    vlak(ctx, romp, def.kleur);
    vlak(ctx, [[10, 44], [14, 8], [22, 8], [19, 44]], 'rgba(255,255,255,0.12)');
    vlak(ctx, [[30, 44], [32, 8], [36, 8], [40, 44]], 'rgba(0,0,0,0.25)');
    for (let i = 0; i < 4; i++) lijn(ctx, 11 + i * 0.6, 14 + i * 9, 39 - i * 0.6, 14 + i * 9, donker, 1.2);
    omtrek(ctx, romp);
    ctx.strokeStyle = 'rgba(30,20,10,0.6)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // kantelen en het luik
    for (let k = 0; k < 4; k++) blok(ctx, 13 + k * 6, 4, 3.5, 4.5, hout);
    if (luik === 1) vlak(ctx, [[36, 9], [50, 14], [50, 18], [36, 13]], hout);
    else blok(ctx, 34, 12, 2.2, 14, hout);
    blok(ctx, 22, 20, 6, 8, '#1c150e');   // schietgleuf
    for (const wx of [14, 36]) {
      ovaal(ctx, wx, 50, 5, 5, donker);
      ovaal(ctx, wx, 50, 3.7, 3.7, hout);
      const w = (wiel * Math.PI) / 4;
      for (let sp = 0; sp < 2; sp++) {
        const a = w + (sp * Math.PI) / 2;
        lijn(ctx, wx - Math.cos(a) * 3.7, 50 - Math.sin(a) * 3.7, wx + Math.cos(a) * 3.7, 50 + Math.sin(a) * 3.7, donker, 0.9);
      }
    }
  };
  const beelden = wagenbeelden(52, 60, 55, (ctx, beeld) => teken(ctx, beeld, 0), [0, 1, 2, 3]);
  beelden.houdingen = { sla: wagenbeelden(52, 60, 55, (ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// Een ladderdrager: een lichte soldaat met een lange ladder op zijn
// schouder. houdingen.sla: hij zet de ladder overeind (beeld 0) en tegen
// de muur (beeld 1).
export function tekenLadderdrager(naam, def) {
  const hout = '#9a7444';
  const ladder = (ctx, x1, y1, x2, y2) => {
    // twee bomen en sporten ertussen
    const lengte = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / lengte * 1.6;
    const ny = (x2 - x1) / lengte * 1.6;
    lijn(ctx, x1 + nx, y1 + ny, x2 + nx, y2 + ny, hout, 1);
    lijn(ctx, x1 - nx, y1 - ny, x2 - nx, y2 - ny, tint(hout, -0.25), 1);
    const sporten = Math.floor(lengte / 3.2);
    for (let i = 1; i < sporten; i++) {
      const d = i / sporten;
      const px = x1 + (x2 - x1) * d;
      const py = y1 + (y2 - y1) * d;
      lijn(ctx, px + nx, py + ny, px - nx, py - ny, tint(hout, -0.15), 0.7);
    }
  };
  // zet: -1 = lopen, 0 = overeind, 1 = tegen de muur.
  const teken = (ctx, beeld, zet) => {
    const vecht = zet >= 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.2 : [0, 1.7, 0, -1.7][beeld];
    const mx = 12;
    ovaal(ctx, mx, 34, 7, 2.8, 'rgba(0,0,0,0.32)');
    if (zet === 0) ladder(ctx, 17, 34, 19, 1);
    if (zet === 1) ladder(ctx, 18, 34, 25, 3);
    // Benen
    blok(ctx, mx - 3.4 + pas, 27 + wip, 2.8, 7 - wip, '#5a4a3a');
    blok(ctx, mx + 0.6 - pas, 27 + wip, 2.8, 7 - wip, '#4a3c2e');
    // Gewatteerde jas in teamkleur
    blok(ctx, mx - 4.3, 17.5 + wip, 8.6, 10.5, def.kleur);
    blok(ctx, mx - 4.3, 17.5 + wip, 2.8, 10.5, 'rgba(0,0,0,0.24)');
    for (const y of [20, 23, 26]) blok(ctx, mx - 4.3, y + wip, 8.6, 0.6, 'rgba(0,0,0,0.2)');
    // Hoofd met leren kap
    ovaal(ctx, mx + 0.6, 12 + wip, 3.4, 3.6, '#e2bd97');
    ovaal(ctx, mx, 10.4 + wip, 4, 2.8, '#6b5034');
    // Armen omhoog naar de ladder
    if (zet < 0) {
      blok(ctx, mx + 2.6, 13.5 + wip, 2, 5, '#e2bd97');
      ladder(ctx, -1, 14.5 + wip, 27, 11.5 + wip);
    } else {
      lijn(ctx, mx + 2, 18, 18.5, 14 - zet * 4, '#e2bd97', 1.8);
    }
  };
  const beelden = loopbeelden((ctx, beeld) => teken(ctx, beeld, -1));
  beelden.houdingen = { sla: loopbeelden((ctx, beeld) => teken(ctx, 0, beeld), [0, 1]) };
  return beelden;
}

// Een ladder tegen een muur, voor de tekenlaag: wordt op het scherm
// getekend tussen voet (op de grond) en top (boven op de muur).
export function tekenLadderOp(ctx, voetX, voetY, topX, topY, kleur = '#9a7444', breed = 3) {
  const lengte = Math.hypot(topX - voetX, topY - voetY) || 1;
  const nx = (-(topY - voetY) / lengte) * breed;
  const ny = ((topX - voetX) / lengte) * breed;
  ctx.lineCap = 'round';
  lijn(ctx, voetX + nx, voetY + ny, topX + nx, topY + ny, kleur, 1.6);
  lijn(ctx, voetX - nx, voetY - ny, topX - nx, topY - ny, tint(kleur, -0.3), 1.6);
  const sporten = Math.max(3, Math.floor(lengte / 6));
  for (let i = 1; i < sporten; i++) {
    const d = i / sporten;
    const px = voetX + (topX - voetX) * d;
    const py = voetY + (topY - voetY) * d;
    lijn(ctx, px + nx, py + ny, px - nx, py - ny, tint(kleur, -0.15), 1.1);
  }
  ctx.lineCap = 'butt';
}

// Een werker: een boer met een muts in teamkleur. Hij heeft drie
// houdingen: lopen met zijn gereedschap over de schouder, werken (hakken),
// en lopen met zijn vracht. gereedschap is "bijl", "houweel" of "mand" (een
// fruitteler: die plukt in plaats van hakt), vracht is
// "hout" of "steen".
export function tekenWerker(naam, def) {
  const kiel = def.kiel || '#b39a6b';
  const huid = '#e2bd97';
  const steel = '#5a4126';
  const staal = '#c9ced6';
  const stam = '#7a5632';
  const houweel = def.gereedschap === 'houweel';
  const mand = def.gereedschap === 'mand';
  const geen = def.gereedschap === 'geen';   // een boer zonder werk
  const riet = '#a47a45';
  const appel = '#c8402f';

  // Het ijzer aan het eind van de steel. Van (ax, ay) naar (bx, by) loopt de steel.
  const kop = (ctx, ax, ay, bx, by) => {
    const lengte = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / lengte;
    const uy = (by - ay) / lengte;
    if (houweel) {
      // Een smalle punt dwars op de steel, aan beide kanten.
      lijn(ctx, bx - uy * 4.6 - ux * 1.2, by + ux * 4.6 - uy * 1.2, bx, by, staal, 1.7);
      lijn(ctx, bx, by, bx + uy * 4.6 - ux * 1.2, by - ux * 4.6 - uy * 1.2, staal, 1.7);
    } else {
      // Een bijlblad aan één kant.
      vlak(ctx, [
        [bx - ux * 3, by - uy * 3], [bx + ux * 0.6, by + uy * 0.6],
        [bx + ux * 0.9 + uy * 3.8, by + uy * 0.9 - ux * 3.8], [bx - ux * 3.6 + uy * 3.4, by - uy * 3.6 - ux * 3.4],
      ], staal);
    }
  };

  const figuur = (houding) => loopbeelden((ctx, beeld) => {
    const werkt = houding === 'hak';
    const wip = !werkt && beeld % 2 ? -1 : 0;
    const pas = werkt ? 0 : [0, 1.7, 0, -1.7][beeld];
    const neer = werkt && beeld >= 2;               // het gereedschap is neergekomen
    const mx = 13;

    ovaal(ctx, mx, 34, 6.5, 2.6, 'rgba(0,0,0,0.3)');
    if (houding === 'loop' && !mand && !geen) {
      // Gereedschap over de schouder, achter het lijf langs
      lijn(ctx, mx + 2.5, 23 + wip, mx - 6.5, 9.5 + wip, steel, 1.3);
      kop(ctx, mx + 2.5, 23 + wip, mx - 6.5, 9.5 + wip);
    }
    // Benen
    blok(ctx, mx - 3.2 + pas, 27 + wip, 2.7, 7 - wip, '#5b4a34');
    blok(ctx, mx + 0.5 - pas, 27 + wip, 2.7, 7 - wip, '#4b3c2a');
    // Kiel met riem
    ovaal(ctx, mx, 17.8 + wip, 4.6, 2.5, kiel);
    blok(ctx, mx - 4.2, 17.5 + wip, 8.4, 10.5, kiel);
    blok(ctx, mx - 4.2, 17.5 + wip, 2.7, 10.5, 'rgba(0,0,0,0.22)');
    blok(ctx, mx + 2.4, 17.5 + wip, 1.8, 10.5, 'rgba(255,255,255,0.12)');
    blok(ctx, mx - 4.2, 23.4 + wip, 8.4, 1.1, 'rgba(0,0,0,0.45)');
    if (houweel) blok(ctx, mx - 2.6, 19.5 + wip, 5.6, 8.5, 'rgba(70,48,24,0.55)');   // leren schort
    // Gezicht en muts in teamkleur
    ovaal(ctx, mx + 0.8, 11.8 + wip, 3.5, 3.7, huid);
    ctx.fillStyle = def.kleur;
    ctx.beginPath();
    ctx.ellipse(mx + 0.2, 10.6 + wip, 4.3, 3.9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    blok(ctx, mx - 4.1, 10.2 + wip, 2.6, 3.4, def.kleur);
    blok(ctx, mx - 4.1, 10.2 + wip, 1.3, 3.4, 'rgba(0,0,0,0.2)');

    if (mand && houding === 'last') {
      // Een volle mand appels voor de borst
      for (const [ax, ay] of [[1.6, 17.3], [3.8, 16.5], [6, 17.2], [4.9, 18], [2.8, 18.1]]) ovaal(ctx, mx + ax, ay + wip, 1.3, 1.3, appel);
      vlak(ctx, [[mx - 0.2, 18.4 + wip], [mx + 8, 18.4 + wip], [mx + 7, 23.6 + wip], [mx + 0.8, 23.6 + wip]], riet);
      blok(ctx, mx - 0.5, 18.1 + wip, 8.8, 1.1, tint(riet, -0.22));
      blok(ctx, mx + 0.6, 20.7 + wip, 6.6, 0.6, 'rgba(0,0,0,0.2)');
      blok(ctx, mx + 0.4, 21.8 + wip, 5.4, 1.6, kiel);
      ovaal(ctx, mx + 6.3, 22.6 + wip, 1.2, 1.2, huid);
    } else if (mand && werkt) {
      // Plukken: de mand staat op de grond. Een hand reikt omhoog naar een
      // appel, of legt hem in de mand.
      vlak(ctx, [[mx + 5.4, 29.8], [mx + 12, 29.8], [mx + 11.2, 34], [mx + 6.2, 34]], riet);
      blok(ctx, mx + 5.2, 29.5, 7, 1, tint(riet, -0.22));
      ovaal(ctx, mx + 7.4, 29.2, 1.2, 1.1, appel);
      ovaal(ctx, mx + 9.8, 29.1, 1.2, 1.1, appel);
      if (!neer) {
        blok(ctx, mx + 3, 11.6, 2.2, 8.8, kiel);
        ovaal(ctx, mx + 4.3, 10.6, 1.3, 1.3, huid);
        ovaal(ctx, mx + 5.5, 9, 1.4, 1.4, appel);
      } else {
        blok(ctx, mx + 2.8, 18.4, 2.2, 6.2, kiel);
        ovaal(ctx, mx + 4.5, 25.2, 1.3, 1.3, huid);
        ovaal(ctx, mx + 5.9, 26.4, 1.3, 1.3, appel);
      }
    } else if (mand) {
      // Lege mand aan de arm
      blok(ctx, mx + 2.6, 18.2 + wip, 2.2, 5, kiel);
      ovaal(ctx, mx + 3.6, 23 + wip, 1.3, 1.3, huid);
      vlak(ctx, [[mx + 1.4, 24.2 + wip], [mx + 7.4, 24.2 + wip], [mx + 6.6, 28.2 + wip], [mx + 2.2, 28.2 + wip]], riet);
      blok(ctx, mx + 1.2, 23.9 + wip, 6.4, 0.9, tint(riet, -0.22));
    } else if (houding === 'last' && def.vracht === 'steen') {
      // Een blok steen voor de borst, met twee armen eromheen
      vlak(ctx, [[mx - 0.5, 17.4 + wip], [mx + 8, 17.4 + wip], [mx + 9.4, 15.8 + wip], [mx + 0.9, 15.8 + wip]], '#cfccc3');
      blok(ctx, mx - 0.5, 17.4 + wip, 8.5, 5.6, '#a8a59c');
      vlak(ctx, [[mx + 8, 17.4 + wip], [mx + 9.4, 15.8 + wip], [mx + 9.4, 21.4 + wip], [mx + 8, 23 + wip]], '#8b887f');
      blok(ctx, mx + 0.6, 20.6 + wip, 6, 1.7, kiel);
      ovaal(ctx, mx + 6.9, 21.4 + wip, 1.2, 1.2, huid);
    } else if (houding === 'last' && def.vracht === 'koper') {
      // Een mand met koperbrokken op de rug
      vlak(ctx, [[mx - 3, 12.5 + wip], [mx + 5, 12.5 + wip], [mx + 4, 19 + wip], [mx - 2, 19 + wip]], '#8a6a3c');
      for (let j = 0; j < 3; j++) lijn(ctx, mx - 2.6 + j * 0.3, 14.5 + j * 1.8 + wip, mx + 4.6 - j * 0.3, 14.5 + j * 1.8 + wip, 'rgba(60,40,20,0.45)', 0.5);
      for (const [dx, dy, kl] of [[-1, 12, '#d07a3a'], [1.6, 11.4, '#e09050'], [3.6, 12.2, '#c26a2e'], [0.4, 10.6, '#4fa88a']]) ovaal(ctx, mx + dx, dy + wip, 1.5, 1.2, kl);
    } else if (houding === 'last' && def.vracht === 'tarwe') {
      // Een schoof tarwe onder de arm
      vlak(ctx, [[mx - 1, 14 + wip], [mx + 8, 13 + wip], [mx + 9, 22 + wip], [mx + 1, 23 + wip]], '#d9b44a');
      for (let j = 0; j < 4; j++) lijn(ctx, mx + 0.5 + j * 2, 13.5 + wip, mx + 1 + j * 2, 22.5 + wip, 'rgba(120,90,30,0.45)', 0.5);
      blok(ctx, mx, 18 + wip, 8.5, 1.2, '#8a6a2a');
      blok(ctx, mx + 2.7, 17.6 + wip, 2.3, 3.4, kiel);
      ovaal(ctx, mx + 3.9, 20.6 + wip, 1.3, 1.3, huid);
    } else if (houding === 'last' && def.vracht === 'brood') {
      // Een plank met broden voor de borst
      blok(ctx, mx - 1, 18.8 + wip, 10, 1.4, '#9c7446');
      for (const bx of [0.8, 3.8, 6.8]) ovaal(ctx, mx + bx, 17.6 + wip, 1.6, 1.3, '#b9773a');
      blok(ctx, mx + 0.6, 20.4 + wip, 6, 1.7, kiel);
      ovaal(ctx, mx + 6.9, 21 + wip, 1.2, 1.2, huid);
    } else if (houding === 'last' && def.vracht === 'planken') {
      // Een stapel lichte planken op de schouder
      for (const [hoog, kleur] of [[0, '#c9a36a'], [1.6, '#dbb97f'], [3.2, '#c9a36a']]) {
        blok(ctx, mx - 9, 15.4 - hoog + wip, 17, 1.5, kleur);
        blok(ctx, mx - 9, 16.5 - hoog + wip, 17, 0.4, 'rgba(0,0,0,0.25)');
      }
      blok(ctx, mx + 2.7, 16.8 + wip, 2.3, 3.4, kiel);
      ovaal(ctx, mx + 3.9, 16.6 + wip, 1.3, 1.3, huid);
    } else if (houding === 'last') {
      // Twee stammetjes op de schouder, met een arm eromheen
      for (const [hoog, kleur] of [[0, stam], [2.7, tint(stam, 0.14)]]) {
        blok(ctx, mx - 8.5, 14.6 - hoog + wip, 15.5, 2.7, kleur);
        blok(ctx, mx - 8.5, 16.5 - hoog + wip, 15.5, 0.8, 'rgba(0,0,0,0.25)');
        ovaal(ctx, mx + 7, 15.9 - hoog + wip, 1.2, 1.4, '#d9bb88');
      }
      blok(ctx, mx + 2.7, 16.8 + wip, 2.3, 3.4, kiel);
      ovaal(ctx, mx + 3.9, 16.6 + wip, 1.3, 1.3, huid);
    } else if (werkt && !neer) {
      // Gereedschap geheven
      lijn(ctx, mx + 4.2, 20, mx + 8.6, 6.5, steel, 1.4);
      kop(ctx, mx + 4.2, 20, mx + 8.6, 6.5);
      blok(ctx, mx + 3, 15.6, 2.3, 5, kiel);
      ovaal(ctx, mx + 4.6, 15.2, 1.3, 1.3, huid);
    } else if (werkt) {
      // Gereedschap neergekomen
      lijn(ctx, mx + 4, 20.6, mx + 11.6, 22.8, steel, 1.4);
      kop(ctx, mx + 4, 20.6, mx + 11.6, 22.8);
      blok(ctx, mx + 2.8, 18.6, 4.6, 2.3, kiel);
      ovaal(ctx, mx + 7.2, 20.8, 1.3, 1.3, huid);
    } else {
      // Arm met de hand om de steel
      blok(ctx, mx + 2.6, 18.2 + wip, 2.2, 5, kiel);
      ovaal(ctx, mx + 3.4, 23.2 + wip, 1.3, 1.3, huid);
    }
  });

  const beelden = figuur('loop');
  beelden.houdingen = { last: figuur('last'), hak: figuur('hak') };
  return beelden;
}

// --- Kasteel ---------------------------------------------------------------

// Een schuin zijvlak van losse stenen. P en Q zijn de bovenhoeken, H is de
// hoogte, licht is hoe licht dit vlak is (onder 0 = in de schaduw).
function stenenVlak(ctx, P, Q, H, kleur, licht, toeval) {
  const laag = 7;
  const rijen = Math.ceil(H / laag);
  const lengte = Math.abs(Q[0] - P[0]);
  const op = (deel, zak) => [P[0] + (Q[0] - P[0]) * deel, P[1] + (Q[1] - P[1]) * deel + zak];
  const vorm = [P, Q, [Q[0], Q[1] + H], [P[0], P[1] + H]];

  vlak(ctx, vorm, tint(kleur, licht - 0.24));   // de voegen
  ctx.save();
  omtrek(ctx, vorm);
  ctx.clip();
  for (let rij = 0; rij < rijen; rij++) {
    let x = -toeval() * 9;
    while (x < lengte) {
      const breed = 6.5 + toeval() * 8.5;
      const van = Math.max(0, x + 0.35) / lengte;
      const tot = Math.min(lengte, x + breed - 0.35) / lengte;
      if (tot > van) {
        const toon = licht + (toeval() - 0.5) * 0.15;
        vlak(ctx, [
          op(van, rij * laag + 0.35), op(tot, rij * laag + 0.35),
          op(tot, (rij + 1) * laag - 0.35), op(van, (rij + 1) * laag - 0.35),
        ], tint(kleur, toon));
        // Een smal lichtrandje bovenaan elke steen
        const a = op(van, rij * laag + 0.7);
        const z = op(tot, rij * laag + 0.7);
        lijn(ctx, a[0], a[1], z[0], z[1], 'rgba(255,250,235,0.10)', 0.5);
      }
      x += breed;
    }
  }
  // Verwering: naar beneden toe donkerder, met mos tegen de grond.
  const boven = Math.min(P[1], Q[1]);
  const onder = Math.max(P[1], Q[1]) + H;
  const verloop = ctx.createLinearGradient(0, boven, 0, onder);
  verloop.addColorStop(0, 'rgba(60,45,25,0)');
  verloop.addColorStop(0.5, 'rgba(60,45,25,0.06)');
  verloop.addColorStop(1, 'rgba(45,35,15,0.34)');
  ctx.fillStyle = verloop;
  ctx.fillRect(Math.min(P[0], Q[0]), boven, lengte, onder - boven);
  for (let i = 0; i < 4; i++) {
    const [x, y] = op(toeval(), H - toeval() * 4);
    ovaal(ctx, x, y, 3 + toeval() * 5, 1.4 + toeval() * 2.2, 'rgba(78,104,46,0.42)');
  }
  // Een enkele regenstreep van boven naar beneden
  for (let i = 0; i < 2; i++) {
    const deel = toeval();
    const a = op(deel, 2);
    lijn(ctx, a[0], a[1], a[0], a[1] + H * (0.3 + toeval() * 0.4), 'rgba(40,30,15,0.10)', 1.6);
  }
  ctx.restore();
}

// Een stenen blok. (cx, cy) is het midden van de voet, hb en hh zijn de
// halve breedte en halve hoogte van de voetruit, H is de hoogte.
// Zonder toeval wordt het een glad blok (voor kantelen).
function steenBlok(ctx, cx, cy, hb, hh, H, kleur, toeval) {
  const L = [cx - hb, cy];
  const R = [cx + hb, cy];
  const B = [cx, cy + hh];
  const T = [cx, cy - hh];
  const op = ([x, y]) => [x, y - H];

  if (toeval) {
    stenenVlak(ctx, op(L), op(B), H, kleur, -0.3, toeval);    // links, in de schaduw
    stenenVlak(ctx, op(B), op(R), H, kleur, -0.04, toeval);   // rechts, in het licht
    // De hoek tussen beide vlakken: een rij hoekstenen
    lijn(ctx, B[0], B[1] - H, B[0], B[1], 'rgba(255,250,235,0.16)', 1);
  } else {
    vlak(ctx, [op(L), op(B), B, L], tint(kleur, -0.3));
    vlak(ctx, [op(B), op(R), R, B], tint(kleur, -0.05));
  }

  const boven = [op(T), op(R), op(B), op(L)];
  vlak(ctx, boven, tint(kleur, 0.15));
  if (toeval) {
    // Plaveisel op het bovenvlak
    ctx.save();
    omtrek(ctx, boven);
    ctx.clip();
    for (const deel of [0.25, 0.5, 0.75]) {
      const a = tussen(op(T), op(R), deel);
      const z = tussen(op(L), op(B), deel);
      lijn(ctx, a[0], a[1], z[0], z[1], 'rgba(60,45,25,0.13)', 0.6);
      const c = tussen(op(T), op(L), deel);
      const d = tussen(op(R), op(B), deel);
      lijn(ctx, c[0], c[1], d[0], d[1], 'rgba(60,45,25,0.13)', 0.6);
    }
    for (let i = 0; i < 5; i++) {
      ovaal(ctx, cx + (toeval() - 0.5) * hb * 1.4, cy - H + (toeval() - 0.5) * hh * 1.2, 3 + toeval() * 4, 1.5 + toeval() * 2, 'rgba(60,45,25,0.07)');
    }
    ctx.restore();
  }
  // Een lichte rand langs de voorkant van het bovenvlak
  ctx.strokeStyle = 'rgba(255,250,235,0.4)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(L[0], L[1] - H);
  ctx.lineTo(B[0], B[1] - H);
  ctx.lineTo(R[0], R[1] - H);
  ctx.stroke();
}

// Kantelen langs de randen van een bovenvlak met midden (tx, ty).
// masker zegt aan welke kanten een buur aansluit; daar komen geen kantelen.
//   1 = buur rechtsboven, 2 = rechtsonder, 4 = linksonder, 8 = linksboven
// schaal maakt het vlak (en de kantelen) kleiner, voor een torentje.
function kantelen(ctx, tx, ty, masker, kleur, schaal = 1) {
  const T = [0, -HH * schaal];
  const R = [HB * schaal, 0];
  const B = [0, HH * schaal];
  const L = [-HB * schaal, 0];
  // Eerst de achterste randen, dan de voorste.
  const randen = [[1, T, R], [8, L, T], [2, R, B], [4, B, L]];
  const delen = schaal < 0.8 ? [0.5] : [0.25, 0.75];
  for (const [bit, P, Q] of randen) {
    if (masker & bit) continue;
    for (const deel of delen) {
      const [x, y] = tussen(P, Q, deel);
      steenBlok(ctx, tx + x * 0.83, ty + y * 0.83, 4.6, 2.3, 8, kleur, null);
    }
  }
  // Hoekkantelen op hoeken waar twee vrije randen samenkomen
  const hoeken = [[1 | 8, T], [1 | 2, R], [2 | 4, B], [4 | 8, L]];
  for (const [bits, H] of hoeken) {
    if (masker & bits) continue;
    steenBlok(ctx, tx + H[0] * 0.8, ty + H[1] * 0.8, 4.6, 2.3, 8, kleur, null);
  }
}

// Een rij donkere gaten vlak onder de rand, zoals bij een weergang.
function kraag(ctx, P, Q, zak) {
  for (let deel = 0.1; deel < 0.95; deel += 0.16) {
    const [x, y] = tussen(P, Q, deel);
    blok(ctx, x - 1.1, y + zak, 2.2, 3.4, 'rgba(30,22,12,0.5)');
  }
}

function schietgat(ctx, x, y) {
  blok(ctx, x - 1.1, y, 2.2, 9, '#1f1810');
  blok(ctx, x - 2.6, y + 3.2, 5.2, 1.6, '#1f1810');
}

// 0.209.0 Walls & Gates (Store): def.uitvoering maakt van een gewone muur, toren of poort een andere soort.
// Ijzeren banden om een romp (op de twee voorste vlakken), met klinknagels.
function ijzerBanden(ctx, cx, cy, H, hoogtes, kleur = '#3b3a3c') {
  for (const z of hoogtes) {
    lijn(ctx, cx - HB - 1, cy - z, cx, cy + HH + 0.5 - z, kleur, 2.2);
    lijn(ctx, cx, cy + HH + 0.5 - z, cx + HB + 1, cy - z, kleur, 2.2);
    for (const d of [0.25, 0.75]) {
      ovaal(ctx, cx - HB + d * HB, cy - z + d * HH, 0.9, 0.7, '#9a9a9a');
      ovaal(ctx, cx + d * HB, cy + HH - z - d * HH, 0.9, 0.7, '#9a9a9a');
    }
  }
}
// Een spits van ijzer of hout, punt omhoog.
function spits(ctx, x, y, hoogte, breedte, kleur) {
  vlak(ctx, [[x - breedte / 2, y], [x + breedte / 2, y], [x, y - hoogte]], kleur);
  lijn(ctx, x, y, x, y - hoogte, 'rgba(255,255,255,0.25)', 0.6);
}
// Op elke vrije rand van een bovenvlak een rij spitsen (zelfde plekken als kantelen).
function spitsenRand(ctx, tx, ty, masker, hoogte, kleur, delen = [0.2, 0.5, 0.8]) {
  const T = [0, -HH], R = [HB, 0], B = [0, HH], L = [-HB, 0];
  for (const [bit, P, Q] of [[1, T, R], [8, L, T], [2, R, B], [4, B, L]]) {
    if (masker & bit) continue;
    for (const deel of delen) { const [x, y] = tussen(P, Q, deel); spits(ctx, tx + x * 0.9, ty + y * 0.9, hoogte, 3.4, kleur); }
  }
}

function muurTegel(naam, def, masker) {
  const H = def.hoogte;
  const b = TB + 2;
  const h = TH + H + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  steenBlok(ctx, cx, cy, HB + 1, HH + 0.5, H, def.kleur, toevalVoor(naam + masker));
  if (def.uitvoering === 'palissade') {
    // Houten palen naast elkaar, boven spits.
    for (let k = 1; k < 6; k++) {
      lijn(ctx, cx - HB + (k * HB) / 6, cy + (k * HH) / 6, cx - HB + (k * HB) / 6, cy + (k * HH) / 6 - H, 'rgba(40,25,10,0.45)', 0.8);
      lijn(ctx, cx + (k * HB) / 6, cy + HH - (k * HH) / 6, cx + (k * HB) / 6, cy + HH - (k * HH) / 6 - H, 'rgba(40,25,10,0.45)', 0.8);
    }
    lijn(ctx, cx - HB, cy - H * 0.35, cx, cy + HH - H * 0.35, '#5a3f1f', 1.6);
    lijn(ctx, cx, cy + HH - H * 0.35, cx + HB, cy - H * 0.35, '#5a3f1f', 1.6);
    spitsenRand(ctx, cx, cy - H, masker, 9, tint(def.kleur, 0.1), [0.15, 0.4, 0.65, 0.9]);
    return { beeld: doek, b, h, ax: cx, ay: h - 1 };
  }
  if (def.uitvoering === 'versterkt') ijzerBanden(ctx, cx, cy, H, [H * 0.3, H * 0.7]);
  kantelen(ctx, cx, cy - H, masker, def.kleur);
  if (def.uitvoering === 'spijkers') spitsenRand(ctx, cx, cy - H - 7, masker, 8, '#8d8d92', [0.35, 0.65]);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Zestien varianten: voor elke combinatie van aansluitende buren één.
export function tekenMuur(naam, def) {
  return { kies: 'masker', varianten: Array.from({ length: 16 }, (_, masker) => muurTegel(naam, def, masker)) };
}

// Een vierkante wachttoren die boven de muur uitsteekt.
export function tekenWachttoren(naam, def) {
  const H = def.hoogte;
  const b = TB + 2;
  const h = TH + H + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  steenBlok(ctx, cx, cy, HB + 1, HH + 0.5, H, def.kleur, toevalVoor(naam));
  kraag(ctx, [cx - HB, top], [cx, top + HH], 3);
  kraag(ctx, [cx, top + HH], [cx + HB, top], 3);
  schietgat(ctx, cx + 16, top + 8 + 16);
  schietgat(ctx, cx - 16, top + 8 + 16);
  schietgat(ctx, cx + 16, top + 8 + 36);
  if (def.uitvoering === 'hout') {
    // Houten toren: planken en dwarsbalken, een dak van platte planken.
    for (let k = 1; k < 5; k++) {
      lijn(ctx, cx - HB + (k * HB) / 5, cy + (k * HH) / 5, cx - HB + (k * HB) / 5, cy + (k * HH) / 5 - H, 'rgba(40,25,10,0.4)', 0.8);
      lijn(ctx, cx + (k * HB) / 5, cy + HH - (k * HH) / 5, cx + (k * HB) / 5, cy + HH - (k * HH) / 5 - H, 'rgba(40,25,10,0.4)', 0.8);
    }
    ijzerBanden(ctx, cx, cy, H, [H * 0.25, H * 0.6], '#4a331a');
    kantelen(ctx, cx, top, 0, def.kleur);
    return { beeld: doek, b, h, ax: cx, ay: h - 1 };
  }
  if (def.uitvoering === 'bastion') ijzerBanden(ctx, cx, cy, H, [H * 0.2, H * 0.5, H * 0.8]);
  kantelen(ctx, cx, top, 0, def.kleur);
  if (def.uitvoering === 'uitkijk') {
    // Hoge uitkijk: een puntdak op vier palen boven de kantelen, met een wimpel.
    for (const dx of [-HB * 0.7, HB * 0.7]) blok(ctx, cx + dx - 1, top - 20, 2, 20, '#4a331a');
    dakPiramide(ctx, cx, top - 20, HB + 4, HH + 2, 18, DAK_ROOD);
    vlaggetje(ctx, cx, top - 38, '#e3c04a');
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// De Moordgatentoren (level 7): een brede, zware toren met een overhangende bovenrand, zwarte moordgaten
// onder de kantelen, een deur en druppels olie. Hoogte iets boven de wachttoren.
export function tekenMoordgatentoren(naam, def) {
  const H = def.hoogte;
  const b = TB + 10;
  const h = TH + H + 18;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  steenBlok(ctx, cx, cy, HB + 1, HH + 0.5, H, def.kleur, toevalVoor(naam));
  // De overhangende rand: een donkere strook met moordgaten, iets breder dan de romp.
  const rand = 9;
  ctx.fillStyle = '#4c463c';
  ctx.beginPath();
  ctx.moveTo(cx - HB - 5, top + 4);
  ctx.lineTo(cx, top + HH + 4 + 4);
  ctx.lineTo(cx + HB + 5, top + 4);
  ctx.lineTo(cx + HB + 5, top + 4 + rand);
  ctx.lineTo(cx, top + HH + 4 + 4 + rand);
  ctx.lineTo(cx - HB - 5, top + 4 + rand);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14110d';
  for (let k = -2; k <= 2; k++) {
    if (k === 0) continue;
    ctx.fillRect(cx + k * 13 - 3, top + 7 + Math.abs(k) * 0 + (k > 0 ? 3 + k * 1.5 : 3 - k * 1.5) + 4, 6, 5);
  }
  schietgat(ctx, cx + 16, top + 8 + 30);
  schietgat(ctx, cx - 16, top + 8 + 30);
  // Een druppel olie langs de muur.
  ctx.fillStyle = '#2a2217';
  ctx.fillRect(cx + 13, top + 22, 2, 8);
  ctx.fillRect(cx - 17, top + 24, 2, 6);
  kantelen(ctx, cx, top, 0, def.kleur);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenToren(naam, def) {
  const H = def.hoogte;
  const rx = 26;     // voet van de toren
  const ry = 13;
  const kx = 30;     // de bredere krans bovenaan
  const ky = 15;
  const b = 80;
  const h = TH + H + 28;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  const toeval = toevalVoor(naam);

  // Hoe licht de ronde wand is op een bepaalde hoek (0 = rechts, pi = links).
  const lichtOp = (hoek) => {
    const zijde = (Math.cos(hoek) + 1) / 2;
    return -0.36 + 0.46 * zijde - 0.16 * Math.max(0, zijde - 0.86) / 0.14;
  };
  const romp = (straalX, straalY, boven, onder) => {
    ctx.beginPath();
    ctx.moveTo(cx - straalX, boven);
    ctx.lineTo(cx - straalX, onder);
    ctx.ellipse(cx, onder, straalX, straalY, 0, Math.PI, 0, true);
    ctx.lineTo(cx + straalX, boven);
    ctx.closePath();
  };
  // Stenen in ringen rond een ronde wand.
  const stenen = (straalX, straalY, boven, onder, laag) => {
    romp(straalX, straalY, boven, onder);
    ctx.fillStyle = tint(def.kleur, -0.5);
    ctx.fill();
    ctx.save();
    romp(straalX, straalY, boven, onder);
    ctx.clip();
    for (let rij = 0; boven + rij * laag < onder + straalY; rij++) {
      const y = boven + rij * laag;
      let hoek = -toeval() * 0.3;
      while (hoek < Math.PI) {
        const breed = 0.26 + toeval() * 0.22;
        const a = Math.max(0, hoek + 0.02);
        const z = Math.min(Math.PI, hoek + breed - 0.02);
        if (z > a) {
          const toon = lichtOp((a + z) / 2) + (toeval() - 0.5) * 0.12;
          const punt = (hk, zak) => [cx + straalX * Math.cos(hk), y + straalY * Math.sin(hk) + zak];
          vlak(ctx, [punt(a, 0.35), punt(z, 0.35), punt(z, laag - 0.35), punt(a, laag - 0.35)], tint(def.kleur, toon));
        }
        hoek += breed;
      }
    }
    ctx.restore();
  };

  // Romp met verwering en mos
  stenen(rx, ry, top, cy, 7);
  ctx.save();
  romp(rx, ry, top, cy);
  ctx.clip();
  const verloop = ctx.createLinearGradient(0, top, 0, cy + ry);
  verloop.addColorStop(0, 'rgba(60,45,25,0)');
  verloop.addColorStop(0.55, 'rgba(60,45,25,0.06)');
  verloop.addColorStop(1, 'rgba(45,35,15,0.36)');
  ctx.fillStyle = verloop;
  ctx.fillRect(cx - rx, top, rx * 2, H + ry);
  for (let i = 0; i < 6; i++) {
    const hoek = 0.2 + toeval() * (Math.PI - 0.4);
    ovaal(ctx, cx + rx * Math.cos(hoek), cy + ry * Math.sin(hoek) - toeval() * 4, 4 + toeval() * 4, 1.6 + toeval() * 2, 'rgba(78,104,46,0.42)');
  }
  ctx.restore();
  schietgat(ctx, cx + 9, top + 34);
  schietgat(ctx, cx - 13, top + 52);

  // Krans: iets breder dan de romp, met gaten eronder
  stenen(kx, ky, top - 2, top + 11, 6.5);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, top + 11, kx, ky, 0, 0, Math.PI);
  ctx.stroke();
  for (let hoek = 0.25; hoek < Math.PI - 0.2; hoek += 0.3) {
    blok(ctx, cx + kx * Math.cos(hoek) - 1, top + 6.5 + ky * Math.sin(hoek), 2, 3.2, 'rgba(30,22,12,0.5)');
  }

  // Bovenvlak met vloer en kantelen rondom
  ovaal(ctx, cx, top - 2, kx, ky, tint(def.kleur, 0.15));
  ovaal(ctx, cx, top - 2, kx - 6, ky - 3, tint(def.kleur, -0.2));
  ovaal(ctx, cx + 3, top - 1, kx - 11, ky - 6, tint(def.kleur, -0.12));
  const aantal = 10;
  const hoeken = Array.from({ length: aantal }, (_, k) => ((k + 0.5) * Math.PI * 2) / aantal);
  hoeken.sort((a, z) => Math.sin(a) - Math.sin(z));   // achterste eerst
  for (const hoek of hoeken) {
    const x = cx + (kx - 3) * Math.cos(hoek);
    const y = top - 2 + (ky - 1.5) * Math.sin(hoek);
    blok(ctx, x - 4, y - 9, 8, 9, tint(def.kleur, lichtOp(hoek) + 0.04));
    blok(ctx, x - 4, y - 9, 2.4, 9, 'rgba(0,0,0,0.14)');
    ovaal(ctx, x, y - 9, 4, 1.8, tint(def.kleur, 0.2));
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// De poort bestaat in twee richtingen: met de doorgang in het rechter
// zijvlak (de muur loopt van linksonder naar rechtsboven) of in het
// linker zijvlak (de muur loopt van linksboven naar rechtsonder).
// Elke richting heeft ook beelden met het valhek half en helemaal omhoog
// (hek[0] = dicht, hek[HEK_STANDEN - 1] = open): zo kan het hek langzaam omhoog.
const HEK_STANDEN = 9;
export function tekenPoort(naam, def) {
  const richting = (links) => {
    const v = poortTegel(naam, def, links, 0);
    v.hek = [v];
    for (let k = 1; k < HEK_STANDEN; k++) v.hek.push(poortTegel(naam, def, links, k / (HEK_STANDEN - 1)));
    return v;
  };
  return { kies: 'poort', varianten: [richting(false), richting(true)] };
}

function poortTegel(naam, def, links, op_ = 0) {
  const H = def.hoogte;
  const b = TB + 2;
  const h = TH + H + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  steenBlok(ctx, cx, cy, HB + 1, HH + 0.5, H, def.kleur, toevalVoor(naam));
  kraag(ctx, [cx - HB, top], [cx, top + HH], 3);
  kraag(ctx, [cx, top + HH], [cx + HB, top], 3);

  // Poortboog met valhek in een van de twee zijvlakken. B en R zijn de
  // onderhoeken van dat vlak.
  const B = links ? [cx - HB, cy] : [cx, cy + HH];
  const R = links ? [cx, cy + HH] : [cx + HB, cy];
  const op = (deel, hoog) => [B[0] + (R[0] - B[0]) * deel, B[1] + (R[1] - B[1]) * deel - hoog];
  const boog = (smal) => {
    ctx.beginPath();
    ctx.moveTo(...op(0.2 + smal, 0));
    ctx.lineTo(...op(0.2 + smal, 24));
    ctx.quadraticCurveTo(...op(0.5, 42 - smal * 20), ...op(0.8 - smal, 24));
    ctx.lineTo(...op(0.8 - smal, 0));
    ctx.closePath();
  };
  // Boogstenen eromheen
  boog(-0.05);
  ctx.fillStyle = tint(def.kleur, links ? -0.14 : 0.12);
  ctx.fill();
  boog(0);
  ctx.fillStyle = '#1a140d';
  ctx.fill();
  ctx.save();
  boog(0);
  ctx.clip();
  // Hoe verder het valhek omhoog is, hoe meer je door de doorgang ziet: een lichte vloer en wat licht.
  const hekOp = op_ * 30;
  if (op_ > 0) {
    ctx.beginPath();
    ctx.moveTo(...op(0.2, 0)); ctx.lineTo(...op(0.8, 0)); ctx.lineTo(...op(0.8, hekOp * 0.5)); ctx.lineTo(...op(0.2, hekOp * 0.5)); ctx.closePath();
    ctx.fillStyle = `rgba(150, 125, 90, ${0.55 * op_})`;
    ctx.fill();
  }
  // Het valhek: ijzeren tralies met punten onderaan, opgetrokken met hekOp
  for (const deel of [0.3, 0.4, 0.5, 0.6, 0.7]) {
    lijn(ctx, ...op(deel, hekOp), ...op(deel, 42 + hekOp), '#8a7350', 0.9);
    const [px, py] = op(deel, hekOp);
    ctx.fillStyle = '#6a5838';
    ctx.beginPath(); ctx.moveTo(px - 1, py - 1.5); ctx.lineTo(px + 1, py - 1.5); ctx.lineTo(px, py + 1); ctx.closePath(); ctx.fill();
  }
  for (const hoog of [7, 15, 23, 31]) {
    if (hoog + hekOp > 40) continue;
    lijn(ctx, ...op(0.2, hoog + hekOp), ...op(0.8, hoog + hekOp), '#8a7350', 0.9);
  }
  ctx.restore();
  schietgat(ctx, links ? cx + 16 : cx - 16, top + 8 + 14);
  if (def.uitvoering === 'versterkt') ijzerBanden(ctx, cx, cy, H, [H * 0.82]);
  kantelen(ctx, cx, top, 0, def.kleur);
  if (def.uitvoering === 'poortgebouw') {
    // Poortgebouw: ijzerbeslag, twee wimpels en spitsen op de bovenrand.
    ijzerBanden(ctx, cx, cy, H, [H * 0.82, H * 0.12]);
    spitsenRand(ctx, cx, top - 7, 0, 7, '#8d8d92', [0.5]);
    vlaggetje(ctx, cx - HB * 0.55, top + 2, '#c23a2e');
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// --- Burchtstijlen voor een rood hoofdkasteel (Greyford, 0.91.0) ------------------------------------------------
// def.stijl: 'a' hoge donjon, 'b' rotsburcht (terrassen), 'c' tolpoort-kasteel, 'd' scheve burcht. Alles is decor boven op de gewone
// tegels; de hoogte voor soldaten en het gedrag blijven gelijk. Hoeken van de 3 x 3: masker 9 voor, 3 links, 12 rechts, 6 achter.
const DAK_ROOD = ['#7a3329', '#a2493b'];
const DAK_LEI = ['#434a54', '#59616d'];
const WARM = '#f0b550';
function dakPiramide(ctx, cx, cy, a, b, h, kleuren) {
  vlak(ctx, [[cx - a, cy], [cx, cy + b], [cx, cy - h]], kleuren[0]);
  vlak(ctx, [[cx, cy + b], [cx + a, cy], [cx, cy - h]], kleuren[1]);
  lijn(ctx, cx, cy + b, cx, cy - h, 'rgba(255,240,220,0.22)', 0.8);
}
function warmVenster(ctx, x, y, h = 9) {
  blok(ctx, x - 1.8, y, 3.6, h, '#2a1d12');
  blok(ctx, x - 1.2, y + 0.8, 2.4, h - 1.6, WARM);
  ovaal(ctx, x, y + 0.8, 1.2, 1.2, WARM);
}
function vlaggetje(ctx, x, y, kleur) {
  blok(ctx, x - 0.8, y - 26, 1.6, 26, '#3a2a1c');
  vlak(ctx, [[x + 0.8, y - 26], [x + 17, y - 22], [x + 0.8, y - 17]], kleur || '#c23a2e');
}
function ronde(ctx, cx, cy, r, H, kleur) {
  blok(ctx, cx - r, cy - H, 2 * r, H, tint(kleur, -0.12));
  blok(ctx, cx - r, cy - H, r * 0.75, H, tint(kleur, -0.3));
  ovaal(ctx, cx, cy, r, r / 2, tint(kleur, -0.12));
  ovaal(ctx, cx, cy - H, r, r / 2, tint(kleur, 0.12));
}
function kegel(ctx, cx, cy, r, h, kleuren) {
  vlak(ctx, [[cx - r - 2, cy], [cx, cy + r / 2 + 1], [cx, cy - h]], kleuren[0]);
  vlak(ctx, [[cx, cy + r / 2 + 1], [cx + r + 2, cy], [cx, cy - h]], kleuren[1]);
}
const MEER = 118;   // zoveel hoger mag een stijl boven de gewone tegel uitsteken
function burchtStijl(ctx, stijl, o) {
  const { cx, top, masker, def, naam } = o;
  const buren = (masker & 1 ? 1 : 0) + (masker & 2 ? 1 : 0) + (masker & 4 ? 1 : 0) + (masker & 8 ? 1 : 0);
  const midden = o.metBanier;
  const hoek = buren === 2;
  const steen = def.kleur;
  if (stijl === 'a' || stijl === 'c') {
    if (midden) {
      const hd = stijl === 'a' ? 74 : 56;
      steenBlok(ctx, cx, top, 24, 12, hd, steen, toevalVoor(naam + 'donjon'));
      for (const [dx, f] of [[-14, 0.25], [-6, 0.6], [6, 0.6], [14, 0.25]]) warmVenster(ctx, cx + dx, top - hd + 6 + (1 - f) * hd * 0.55 + Math.abs(dx) * 0.0);
      dakPiramide(ctx, cx, top - hd, 28, 14, stijl === 'a' ? 54 : 40, DAK_ROOD);
      vlaggetje(ctx, cx, top - hd - (stijl === 'a' ? 54 : 40), def.banier);
    } else if (hoek) {
      const ht = stijl === 'a' ? 34 : 52;
      steenBlok(ctx, cx, top, 12, 6, ht, steen, toevalVoor(naam + 'torentje' + masker));
      warmVenster(ctx, cx + 5, top - ht + 8, 7);
      kegel(ctx, cx, top - ht, 12, 24, DAK_ROOD);
    }
    if (stijl === 'c' && masker === 13) {
      // Het poortgebouw: een brede donkere doorgang met een valhek, over de gewone deur heen.
      const B = [cx, o.cy + HH];
      const R = [cx + HB, o.cy];
      const op = (deel, hoog) => [B[0] + (R[0] - B[0]) * deel, B[1] + (R[1] - B[1]) * deel - hoog];
      ctx.beginPath();
      ctx.moveTo(...op(0.12, 0)); ctx.lineTo(...op(0.12, 30)); ctx.quadraticCurveTo(...op(0.5, 50), ...op(0.88, 30)); ctx.lineTo(...op(0.88, 0)); ctx.closePath();
      ctx.fillStyle = '#241d18'; ctx.fill();
      ctx.strokeStyle = tint(steen, 0.25); ctx.lineWidth = 1.4; ctx.stroke();
      for (const d of [0.25, 0.38, 0.5, 0.62, 0.75]) lijn(ctx, ...op(d, 0), ...op(d, 34), '#8a7350', 0.9);
      for (const hg of [8, 17, 26]) lijn(ctx, ...op(0.15, hg), ...op(0.85, hg), '#8a7350', 0.9);
    }
  } else if (stijl === 'b') {
    // Terrassen: wat achter ligt staat hoger, op een voet van ruwe rots; bovenop de keep.
    const diep = (masker & 2 ? 1 : 0) + (masker & 4 ? 1 : 0);
    const extra = midden ? 30 : diep * 15;
    const rots = '#6f6d66';
    if (extra) {
      steenBlok(ctx, cx, top, HB - 1, HH - 0.5, extra, rots, toevalVoor(naam + 'rots' + masker));
      kantelen(ctx, cx, top - extra, masker, steen);
    }
    if (midden) {
      const hd = 50;
      steenBlok(ctx, cx, top - extra, 20, 10, hd, steen, toevalVoor(naam + 'keep'));
      warmVenster(ctx, cx - 9, top - extra - hd + 12, 8);
      warmVenster(ctx, cx + 9, top - extra - hd + 12, 8);
      dakPiramide(ctx, cx, top - extra - hd, 24, 12, 36, DAK_LEI);
      vlaggetje(ctx, cx, top - extra - hd - 36, def.banier);
    } else if (masker === 6) {
      steenBlok(ctx, cx, top - extra, 10, 5, 26, steen, toevalVoor(naam + 'wacht'));
      kegel(ctx, cx, top - extra - 26, 10, 18, DAK_LEI);
    }
  } else if (stijl === 'd') {
    if (midden) {
      const hd = 48;
      steenBlok(ctx, cx - 4, top, 22, 11, hd, steen, toevalVoor(naam + 'dkeep'));
      warmVenster(ctx, cx - 10, top - hd + 10, 8);
      warmVenster(ctx, cx + 4, top - hd + 12, 8);
      dakPiramide(ctx, cx - 4, top - hd, 26, 13, 40, DAK_LEI);
      vlaggetje(ctx, cx - 4, top - hd - 40, def.banier);
    } else if (masker === 3) {
      steenBlok(ctx, cx, top, 13, 6.5, 58, steen, toevalVoor(naam + 'west'));
      warmVenster(ctx, cx - 5, top - 58 + 10, 8);
      dakPiramide(ctx, cx, top - 58, 16, 8, 36, DAK_ROOD);
    } else if (masker === 12) {
      ronde(ctx, cx, top, 13, 74, steen);
      warmVenster(ctx, cx + 3, top - 74 + 12, 8);
      kegel(ctx, cx, top - 74, 13, 40, DAK_LEI);
      vlaggetje(ctx, cx, top - 74 - 40, def.banier);
    } else if (masker === 9) {
      steenBlok(ctx, cx, top, 9, 4.5, 20, steen, toevalVoor(naam + 'erker'));
      kegel(ctx, cx, top - 20, 9, 14, DAK_ROOD);
    } else if (masker === 6) {
      steenBlok(ctx, cx + 4, top, 10, 5, 34, steen, toevalVoor(naam + 'noord'));
      dakPiramide(ctx, cx + 4, top - 34, 12, 6, 22, DAK_ROOD);
    }
  }
}

function burchtTegel(naam, def, masker) {
  const H = def.hoogte;
  const metBanier = !!def.banier;
  const b = TB + 2;
  const stijl = def.stijl || null;
  const h = TH + H + 14 + (metBanier ? 84 : 0) + (stijl ? MEER : 0);
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  steenBlok(ctx, cx, cy, HB + 1, HH + 0.5, H, def.kleur, toevalVoor(naam + masker));

  // Vensters in de zijvlakken die aan de buitenkant liggen, en een deur
  // in het midden van de rechterkant.
  const venster = (x, y) => {
    blok(ctx, x - 1.5, y, 3, 8.5, '#1f1810');
    ovaal(ctx, x, y, 1.5, 1.7, '#1f1810');
    blok(ctx, x - 2.4, y + 8.5, 4.8, 1, 'rgba(255,250,235,0.25)');
  };
  const rechtsVrij = !(masker & 2);
  const linksVrij = !(masker & 4);
  if (rechtsVrij) kraag(ctx, [cx, top + HH], [cx + HB, top], 3);
  if (linksVrij) kraag(ctx, [cx - HB, top], [cx, top + HH], 3);
  for (const deel of [0.26, 0.56]) {
    if (rechtsVrij) venster(cx + 16, top + 8 + H * deel);
    if (linksVrij) venster(cx - 16, top + 8 + H * deel);
  }
  if (masker === 13) {
    // Houten deur met boog
    const B = [cx, cy + HH];
    const R = [cx + HB, cy];
    const op = (deel, hoog) => [B[0] + (R[0] - B[0]) * deel, B[1] + (R[1] - B[1]) * deel - hoog];
    ctx.beginPath();
    ctx.moveTo(...op(0.3, 0));
    ctx.lineTo(...op(0.3, 15));
    ctx.quadraticCurveTo(...op(0.5, 26), ...op(0.7, 15));
    ctx.lineTo(...op(0.7, 0));
    ctx.closePath();
    ctx.fillStyle = '#5a3d22';
    ctx.fill();
    ctx.strokeStyle = tint(def.kleur, 0.2);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    lijn(ctx, ...op(0.5, 0), ...op(0.5, 20), 'rgba(0,0,0,0.4)', 0.8);
    lijn(ctx, ...op(0.3, 6), ...op(0.7, 6), 'rgba(20,15,10,0.6)', 1);
    lijn(ctx, ...op(0.3, 12), ...op(0.7, 12), 'rgba(20,15,10,0.6)', 1);
  }
  kantelen(ctx, cx, top, masker, def.kleur);

  if (stijl) burchtStijl(ctx, stijl, { cx, cy, top, masker, def, naam, metBanier });

  if (metBanier && !stijl) {
    // Een tweede verdieping met eigen kantelen, daarop de banier.
    const hoog = 34;
    steenBlok(ctx, cx, top, 21, 10.5, hoog, def.kleur, toevalVoor(naam + 'opbouw'));
    const dak = top - hoog;
    venster(cx + 10, dak + 5 + 12);
    venster(cx - 10, dak + 5 + 12);
    kantelen(ctx, cx, dak, 0, def.kleur, 0.66);
    if (def.eigenBanier) {
      // 0.169.0: de banier van de speler (profiel): een hoge paal met zijn eigen banier aan een dwarsbalk.
      const bh = 40, bb = Math.round(bh * 100 / 140);
      blok(ctx, cx - 1, dak - bh - 14, 2, bh + 14, '#3a2a1c');
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 1.5;
      ctx.drawImage(def.eigenBanier, cx - bb / 2, dak - bh - 16, bb, bh);
      ctx.restore();
      ovaal(ctx, cx, dak - bh - 15, 1.8, 1.8, '#d8b24a');
    } else {
    blok(ctx, cx - 1, dak - 36, 2, 36, '#3a2a1c');
    const vlag = [[cx + 1, dak - 36], [cx + 23, dak - 33], [cx + 17, dak - 28.5], [cx + 23, dak - 24], [cx + 1, dak - 21]];
    vlak(ctx, vlag, def.banier);
    vlak(ctx, [[cx + 1, dak - 31], [cx + 19.4, dak - 29.7], [cx + 18.4, dak - 27.3], [cx + 1, dak - 26.4]], '#efe6c8');
    vlak(ctx, [[cx + 1, dak - 36], [cx + 23, dak - 33], [cx + 21, dak - 31.6], [cx + 1, dak - 33.6]], 'rgba(255,255,255,0.18)');
    ovaal(ctx, cx, dak - 36.5, 1.8, 1.8, '#d8b24a');
    }
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenBurcht(naam, def) {
  return { kies: 'masker', varianten: Array.from({ length: 16 }, (_, masker) => burchtTegel(naam, def, masker)) };
}

// --- Dorp ------------------------------------------------------------------

function huisVariant(naam, def, variant) {
  const hb = 25;
  const hh = 12.5;
  const wand = 15;
  const nok = 16;
  const b = TB + 6;
  const h = TH + wand + nok + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam + variant);
  const dakKleur = def.daken[variant % def.daken.length];

  const L = [cx - hb, cy];
  const R = [cx + hb, cy];
  const B = [cx, cy + hh];
  const T = [cx, cy - hh];
  const op = ([x, y], hoog) => [x, y - hoog];
  const Lt = op(L, wand);
  const Rt = op(R, wand);
  const Bt = op(B, wand);
  const Tt = op(T, wand);
  const nokL = op(tussen(Lt, Bt, 0.5), nok);
  const nokR = op(tussen(Rt, Tt, 0.5), nok);

  // Wanden: links in de schaduw, rechts in het licht, en de puntgevel.
  vlak(ctx, [Lt, Bt, B, L], tint(def.wand, -0.3));
  vlak(ctx, [Lt, Bt, nokL], tint(def.wand, -0.3));
  vlak(ctx, [Bt, Rt, R, B], def.wand);

  const balk = '#4a3624';
  const bijLinks = (deel, hoog) => op(tussen(L, B, deel), hoog);
  const bijRechts = (deel, hoog) => op(tussen(B, R, deel), hoog);
  if (def.vakwerk) {
    // Vakwerk: donkere balken over het pleisterwerk.
    for (const deel of [0.03, 0.5, 0.97]) lijn(ctx, ...bijLinks(deel, 0), ...bijLinks(deel, wand), balk, 1.2);
    lijn(ctx, ...bijLinks(0, wand), ...bijLinks(1, wand), balk, 1.2);
    lijn(ctx, ...bijLinks(0.03, 0), ...bijLinks(0.5, wand), balk, 1);
    lijn(ctx, ...bijLinks(0.97, 0), ...bijLinks(0.5, wand), balk, 1);
    lijn(ctx, ...bijLinks(0.5, wand), nokL[0], nokL[1], balk, 1);
    for (const deel of [0.03, 0.36, 0.66, 0.97]) lijn(ctx, ...bijRechts(deel, 0), ...bijRechts(deel, wand), balk, 1.2);
    lijn(ctx, ...bijRechts(0, wand), ...bijRechts(1, wand), balk, 1.2);
    lijn(ctx, ...bijRechts(0.36, wand * 0.55), ...bijRechts(0.97, wand * 0.55), balk, 1);
  } else {
    // Vlechtwerk met leem: rommelige strepen.
    for (let i = 0; i < 14; i++) {
      const deel = toeval();
      const hoog = toeval() * wand;
      const p = toeval() < 0.5 ? bijLinks(deel, hoog) : bijRechts(deel, hoog);
      blok(ctx, p[0], p[1], 3, 0.8, 'rgba(60,40,15,0.25)');
    }
  }
  // Deur en raam in de lichte wand
  vlak(ctx, [bijRechts(0.1, 0), bijRechts(0.28, 0), bijRechts(0.28, 10.5), bijRechts(0.1, 10.5)], '#5a3d22');
  vlak(ctx, [bijRechts(0.5, 5), bijRechts(0.8, 5), bijRechts(0.8, 10.5), bijRechts(0.5, 10.5)], '#2c2318');
  lijn(ctx, ...bijRechts(0.65, 5), ...bijRechts(0.65, 10.5), tint(def.wand, 0.1), 0.7);
  // Een klein raam in de puntgevel
  ovaal(ctx, nokL[0], nokL[1] + nok * 0.62, 1.6, 2, '#2c2318');

  // Dak: het vlak aan onze kant, met overstek en rijen pannen of riet.
  const richting = [(Rt[0] - Bt[0]) / 28, (Rt[1] - Bt[1]) / 28];
  const schuif = ([x, y], ver, zak) => [x + richting[0] * ver, y + richting[1] * ver + zak];
  const dak = [schuif(Bt, -3, 3.2), schuif(Rt, 3, 3.2), schuif(nokR, 3, 0), schuif(nokL, -3, 0)];
  vlak(ctx, dak, dakKleur);
  ctx.save();
  omtrek(ctx, dak);
  ctx.clip();
  for (let rij = 1; rij < 6; rij++) {
    const a = tussen(dak[0], dak[3], rij / 6);
    const z = tussen(dak[1], dak[2], rij / 6);
    lijn(ctx, a[0], a[1], z[0], z[1], 'rgba(0,0,0,0.22)', 0.8);
    if (def.pannen) {
      for (let k = (rij % 2) * 0.04; k < 1; k += 0.08) {
        const p = tussen(a, z, k);
        lijn(ctx, p[0], p[1], p[0] - 0.9, p[1] + 3, 'rgba(0,0,0,0.16)', 0.6);
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const p = tussen(tussen(dak[0], dak[3], toeval()), tussen(dak[1], dak[2], toeval()), toeval());
    blok(ctx, p[0], p[1], 3.5, 1, toeval() < 0.5 ? 'rgba(255,245,210,0.13)' : 'rgba(0,0,0,0.12)');
  }
  ctx.restore();
  // Nok en dakrand
  lijn(ctx, dak[3][0], dak[3][1], dak[2][0], dak[2][1], tint(dakKleur, 0.25), 1.3);
  lijn(ctx, dak[0][0], dak[0][1], dak[3][0], dak[3][1], tint(dakKleur, -0.4), 1.6);
  lijn(ctx, dak[0][0], dak[0][1], dak[1][0], dak[1][1], tint(dakKleur, -0.35), 1.1);

  let rook = null;   // waar de rook uit de schoorsteen komt (sfeer.js), t.o.v. het ankerpunt
  if (def.schoorsteen) {
    const voet = tussen(tussen(dak[0], dak[3], 0.62), tussen(dak[1], dak[2], 0.62), 0.74);
    steenBlok(ctx, voet[0], voet[1], 3.2, 1.6, 8, '#9d9484', null);
    rook = [voet[0] - cx, voet[1] - 9 - (h - 1)];
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1, rook };
}

export function tekenHuis(naam, def) {
  return { kies: 'toeval', varianten: [0, 1, 2].map((v) => huisVariant(naam, def, v)) };
}

// De hut van de houthakker: een houten huisje met een stapel hout tegen
// de wand en een hakblok met bijl voor de deur.
export function tekenHouthakker(naam, def) {
  const hut = huisVariant(naam, def, 0);
  const ctx = hut.beeld.getContext('2d');
  const cx = hut.ax;
  const cy = hut.ay - HH;
  const L = [cx - 25, cy];
  const B = [cx, cy + 12.5];
  const R = [cx + 25, cy];
  const wand = 15;

  // Planken: naden in beide wanden, niet over deur en raam heen.
  for (const deel of [0.14, 0.28, 0.42, 0.58, 0.72, 0.86]) {
    const p = tussen(L, B, deel);
    lijn(ctx, p[0], p[1], p[0], p[1] - wand, 'rgba(30,18,6,0.3)', 0.7);
  }
  for (const deel of [0.36, 0.43, 0.87, 0.94]) {
    const p = tussen(B, R, deel);
    lijn(ctx, p[0], p[1], p[0], p[1] - wand, 'rgba(30,18,6,0.28)', 0.7);
  }
  // Houtstapel tegen de schaduwwand: drie rijen kopse kanten.
  const rijen = [[0.14, 0.74, 6, 1.2], [0.2, 0.68, 5, 4.9], [0.27, 0.6, 4, 8.5]];
  for (const [van, tot, aantal, hoog] of rijen) {
    for (let k = 0; k < aantal; k++) {
      const p = tussen(L, B, van + ((tot - van) * k) / (aantal - 1));
      ovaal(ctx, p[0] - 0.6, p[1] - hoog, 2.3, 2.1, '#4f381f');
      ovaal(ctx, p[0] - 0.6, p[1] - hoog, 1.7, 1.5, '#cfae78');
      ovaal(ctx, p[0] - 0.6, p[1] - hoog, 0.6, 0.5, '#a9844f');
    }
  }
  // Hakblok met een bijl erin, rechts voor de hut.
  const blokX = cx + 22.5;
  const blokY = cy + 3.4;
  ovaal(ctx, blokX, blokY + 0.6, 4, 1.8, 'rgba(0,0,0,0.28)');
  blok(ctx, blokX - 2.6, blokY - 3.6, 5.2, 3.8, '#6b4a2b');
  ovaal(ctx, blokX, blokY + 0.2, 2.6, 1.2, '#6b4a2b');
  ovaal(ctx, blokX, blokY - 3.6, 2.6, 1.2, '#d2b07a');
  lijn(ctx, blokX + 0.4, blokY - 4, blokX + 4.6, blokY - 11, '#5a4126', 1.2);
  vlak(ctx, [[blokX - 1.6, blokY - 5.6], [blokX + 1.2, blokY - 6.2], [blokX + 1.4, blokY - 3.4], [blokX - 1.2, blokY - 3.2]], '#c9ced6');
  return hut;
}

// De steengroeve: uitgehakte blokken steen en een houten driepoot om ze
// op te takelen.
export function tekenSteengroeve(naam, def) {
  const b = TB + 6;
  const h = TH + 48;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  const hout = '#6b4a2b';

  // Gruis op de grond
  ovaal(ctx, cx, cy + 1, 27, 12.5, 'rgba(134,128,116,0.6)');
  for (let i = 0; i < 16; i++) {
    const hoek = toeval() * Math.PI * 2;
    const ver = toeval();
    blok(ctx, cx + Math.cos(hoek) * 24 * ver, cy + 1 + Math.sin(hoek) * 11 * ver, 1.6, 1, toeval() < 0.5 ? 'rgba(210,206,196,0.75)' : 'rgba(80,76,68,0.5)');
  }
  // Het grote ruwe blok achteraan, met een kleiner blok erop
  steenBlok(ctx, cx - 10, cy - 3, 13, 6.5, 13, def.kleur, toeval);
  steenBlok(ctx, cx - 13, cy - 16.5, 6.5, 3.2, 6.5, tint(def.kleur, 0.06), null);

  // De driepoot: twee poten achter, het touw met een blok eraan, dan de voorste poot
  const top = [cx + 12, cy - 40];
  lijn(ctx, cx + 3, cy - 6, top[0], top[1], tint(hout, -0.2), 1.8);
  lijn(ctx, cx + 24, cy - 5, top[0], top[1], hout, 1.8);
  lijn(ctx, top[0], top[1] + 2, top[0], cy - 17, '#d8cfb4', 0.8);
  steenBlok(ctx, cx + 12, cy - 9.5, 5, 2.5, 5.5, tint(def.kleur, 0.1), null);
  lijn(ctx, cx + 7.5, cy - 13, cx + 16.5, cy - 13, '#d8cfb4', 0.7);
  lijn(ctx, cx + 13, cy + 3.5, top[0], top[1], tint(hout, 0.15), 2);
  ovaal(ctx, top[0], top[1] + 1, 2, 2, '#3d2c18');

  // Twee afgewerkte blokken vooraan, klaar om weg te dragen
  steenBlok(ctx, cx - 15, cy + 6, 5, 2.5, 4.5, tint(def.kleur, 0.08), null);
  steenBlok(ctx, cx + 1, cy + 9, 5.5, 2.7, 4.5, tint(def.kleur, 0.04), null);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// De kazerne: een stenen gebouw met een banier in jouw kleur, een schild
// aan de wand en een rek met speren.
// De magiertoren (mystieke kazerne): een ronde stenen toren met een spits
// paars dak, een gloeiend raam, lila rook en een banier met een ster.
export function tekenMagiertoren(naam, def) {
  // De mystieke kazerne: een ronde sjamaanhut van huid met gewei, tekens en een vuurplaats.
  const b = 84;
  const h = TH + 70;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const r = 20;
  const hh = 22;
  const top = cy - hh;
  const gloed = (x, y, rr) => {
    ovaal(ctx, x, y, rr * 1.9, rr * 1.9, 'rgba(255,170,70,0.14)');
    ovaal(ctx, x, y, rr * 1.25, rr * 1.25, 'rgba(255,170,70,0.26)');
  };
  ovaal(ctx, cx + 1, cy + 2, 34, 15, 'rgba(0,0,0,0.3)'); ovaal(ctx, cx, cy, 30, 13, '#6a5a3a');
  blok(ctx, cx - r, top, r * 2, hh, '#a88a62'); ovaal(ctx, cx, cy, r, r / 2, '#a88a62');
  const gr = ctx.createLinearGradient(cx - r, 0, cx + r, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.12)'); ctx.fillStyle = gr; ctx.fillRect(cx - r, top, r * 2, hh); ctx.beginPath(); ctx.ellipse(cx, cy, r, r / 2, 0, 0, Math.PI); ctx.fill();
  for (let k = -3; k <= 3; k++) lijn(ctx, cx + k * 5.6, top + 0.5, cx + k * 5.6, cy + Math.sqrt(1 - (k * 5.6 / r) ** 2) * r / 2 - 0.5, 'rgba(50,30,10,0.35)', 0.6);
  // geschilderde tekens
  ctx.strokeStyle = '#b8401a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 15, cy - 4); for (let k = 1; k < 6; k++) ctx.lineTo(cx - 15 + k * 2.4, cy - 4 + (k % 2 ? -3.5 : 0)); ctx.stroke();
  ctx.strokeStyle = '#e8e0cc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx - 9, cy - 12, 3.2, 3.2, 0, 0, Math.PI * 2); ctx.stroke(); lijn(ctx, cx - 9, cy - 15.2, cx - 9, cy - 8.8, '#e8e0cc', 0.8);
  // deurflap
  vlak(ctx, [[cx + 3, cy + 9], [cx + 12, cy + 5.5], [cx + 10, cy - 14], [cx + 6, cy - 12.5]], '#1e130a'); vlak(ctx, [[cx + 12, cy + 5.5], [cx + 15.5, cy + 3.5], [cx + 13, cy - 14], [cx + 10, cy - 14]], '#8a6a48'); gloed(cx + 7, cy - 2, 3.4);
  // kegeldak
  vlak(ctx, [[cx - r - 2, top + 1], [cx, top - 15], [cx + r + 2, top + 1]], '#8a6a48'); vlak(ctx, [[cx, top - 15], [cx + r + 2, top + 1], [cx + 5, top + 4]], '#a68460'); ovaal(ctx, cx, top + 1.5, r + 2, 4.4, '#6a4e32');
  for (let k = 1; k < 6; k++) lijn(ctx, cx, top - 15, cx - r - 2 + k * 7, top + 2.4, 'rgba(40,24,8,0.3)', 0.6);
  // rookgat en rook
  for (const [dx, dy, rr] of [[9, -20, 2.2], [11, -26, 2.8], [9, -33, 3.4]]) ovaal(ctx, cx + dx, top + dy, rr, rr * 0.85, 'rgba(150,150,150,0.4)');
  // gewei met veren en botten op de top
  const tp = [cx, top - 15]; lijn(ctx, ...tp, tp[0], tp[1] - 10, '#3a2614', 1.6);
  for (const s of [-1, 1]) { lijn(ctx, tp[0], tp[1] - 8, tp[0] + s * 7, tp[1] - 14, '#d8d0b8', 1.3); lijn(ctx, tp[0] + s * 4, tp[1] - 11, tp[0] + s * 6, tp[1] - 17, '#d8d0b8', 1); lijn(ctx, tp[0] + s * 7, tp[1] - 14, tp[0] + s * 10, tp[1] - 16, '#d8d0b8', 0.9); }
  for (const [x, l, kl] of [[-3, 7, '#b8401a'], [3, 5, '#3f8a52']]) { lijn(ctx, tp[0] + x, tp[1] - 5, tp[0] + x, tp[1] - 5 + l, '#c8b48a', 0.6); vlak(ctx, [[tp[0] + x - 1, tp[1] - 5 + l], [tp[0] + x + 1, tp[1] - 5 + l], [tp[0] + x, tp[1] - 5 + l + 4]], kl); }
  lijn(ctx, tp[0] + 1, tp[1] - 17, tp[0] + 1, tp[1] - 25, '#1f1912', 1.1);
  vlak(ctx, [[tp[0] + 1, tp[1] - 25], [tp[0] + 12, tp[1] - 22.6], [tp[0] + 7, tp[1] - 21.4], [tp[0] + 11, tp[1] - 20], [tp[0] + 4, tp[1] - 18.6], [tp[0] + 1, tp[1] - 19]], '#2f5fc4');
  ovaal(ctx, tp[0] + 1, tp[1] - 25.6, 0.9, 0.9, '#c8c8cc');
  // vuurplaats met stenen en totem
  const f = [cx - 22, cy + 9]; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ovaal(ctx, f[0] + Math.cos(a) * 5, f[1] + Math.sin(a) * 2.4, 1.2, 0.8, '#7a746c'); }
  gloed(f[0], f[1] - 3, 4); vlak(ctx, [[f[0] - 2.4, f[1]], [f[0] - 1.4, f[1] - 5], [f[0], f[1] - 3], [f[0] + 0.4, f[1] - 7], [f[0] + 1.6, f[1] - 3.4], [f[0] + 2.6, f[1]]], '#e8841a'); vlak(ctx, [[f[0] - 1, f[1]], [f[0], f[1] - 3.4], [f[0] + 1.2, f[1]]], '#ffcb5a');
  const tt = [cx + 24, cy + 6]; lijn(ctx, tt[0], tt[1], tt[0], tt[1] - 24, '#4a3322', 3); for (const [y, kl] of [[-6, '#b8401a'], [-12, '#e8e0cc'], [-18, '#3f8a52']]) blok(ctx, tt[0] - 2.4, tt[1] + y, 4.8, 4, kl); ovaal(ctx, tt[0], tt[1] - 25, 2.4, 2.4, '#d8d0b8');
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenKazerne(naam, def) {
  const huis = huisVariant(naam, def, 0);
  const ctx = huis.beeld.getContext('2d');
  const cx = huis.ax;
  const cy = huis.ay - HH;
  const L = [cx - 25, cy];
  const B = [cx, cy + 12.5];
  const R = [cx + 25, cy];
  const wand = 15;

  // Voegen in de stenen wanden
  for (const hoog of [5, 10]) {
    lijn(ctx, L[0], L[1] - hoog, B[0], B[1] - hoog, 'rgba(40,36,28,0.25)', 0.6);
    lijn(ctx, B[0], B[1] - hoog, R[0], R[1] - hoog, 'rgba(40,36,28,0.2)', 0.6);
  }
  // Rek met drie speren tegen de schaduwwand
  const rekA = tussen(L, B, 0.2);
  const rekB = tussen(L, B, 0.7);
  lijn(ctx, rekA[0], rekA[1] - 6, rekB[0], rekB[1] - 6, '#5a4126', 1.2);
  for (const deel of [0.28, 0.45, 0.62]) {
    const p = tussen(L, B, deel);
    lijn(ctx, p[0] - 1, p[1] + 0.5, p[0] + 1.5, p[1] - wand - 5, '#6b4a2b', 1);
    vlak(ctx, [[p[0] + 0.6, p[1] - wand - 4], [p[0] + 1.9, p[1] - wand - 8.5], [p[0] + 2.8, p[1] - wand - 4.2]], '#cfd4db');
  }
  // Schild in jouw kleur naast de deur
  const schild = tussen(B, R, 0.39);
  ovaal(ctx, schild[0], schild[1] - 8.5, 3.1, 3.6, '#2a2a2a');
  ovaal(ctx, schild[0], schild[1] - 8.5, 2.5, 3, def.kleur);
  blok(ctx, schild[0] - 0.4, schild[1] - 11.2, 0.9, 5.4, '#f1ead6');
  blok(ctx, schild[0] - 2.2, schild[1] - 9, 4.4, 0.9, '#f1ead6');
  // Banier op het dak
  const voet = [cx + 13, cy - wand - 9];
  lijn(ctx, voet[0], voet[1], voet[0], voet[1] - 21, '#3a2c1a', 1.3);
  vlak(ctx, [[voet[0] + 0.6, voet[1] - 21], [voet[0] + 12, voet[1] - 18.4], [voet[0] + 0.6, voet[1] - 12.5]], def.kleur);
  vlak(ctx, [[voet[0] + 0.6, voet[1] - 17.6], [voet[0] + 6.8, voet[1] - 16.6], [voet[0] + 0.6, voet[1] - 15.6]], '#f1ead6');
  ovaal(ctx, voet[0], voet[1] - 21.6, 1.2, 1.2, '#d9b64a');
  return huis;
}

// Een stal: een laag houten huis met een brede donkere stalopening, een paard dat
// naar buiten kijkt, een hooibaal en een hoefijzer boven de opening. Teamkleur in het schild.
export function tekenStal(naam, def) {
  const huis = huisVariant(naam, def, 0);
  const ctx = huis.beeld.getContext('2d');
  const cx = huis.ax;
  const cy = huis.ay - HH;
  const L = [cx - 25, cy];
  const B = [cx, cy + 12.5];
  const R = [cx + 25, cy];
  const wand = 15;
  const bijRechts = (deel, hoog) => [tussen(B, R, deel)[0], tussen(B, R, deel)[1] - hoog];
  const bijLinks = (deel, hoog) => [tussen(L, B, deel)[0], tussen(L, B, deel)[1] - hoog];
  // Planken: staande naden over de linkerwand
  for (const deel of [0.12, 0.26, 0.4, 0.54, 0.68, 0.82]) lijn(ctx, ...bijLinks(deel, 0), ...bijLinks(deel, wand), 'rgba(30,20,10,0.35)', 0.7);
  // De brede stalopening in de lichte wand, met een bovenbalk
  vlak(ctx, [bijRechts(0.06, 0), bijRechts(0.74, 0), bijRechts(0.74, 11.5), bijRechts(0.06, 11.5)], '#2a1c12');
  lijn(ctx, ...bijRechts(0.06, 11.5), ...bijRechts(0.74, 11.5), '#4a3220', 1.6);
  lijn(ctx, ...bijRechts(0.4, 0), ...bijRechts(0.4, 11.5), '#4a3220', 1.3);
  // Het onderdeur: laag hek voor de opening
  lijn(ctx, ...bijRechts(0.06, 4.2), ...bijRechts(0.74, 4.2), '#8a6a42', 1.4);
  // Een paard dat naar buiten kijkt (in de linkerhelft van de opening)
  const hk = bijRechts(0.22, 7.2);
  ovaal(ctx, hk[0], hk[1] + 1, 2.6, 3.4, '#7a4e2c');
  ovaal(ctx, hk[0] + 1.2, hk[1] + 3.2, 1.7, 1.5, '#9a6a3c');
  vlak(ctx, [[hk[0] - 1.4, hk[1] - 2], [hk[0] - 0.4, hk[1] - 4.8], [hk[0] + 0.5, hk[1] - 2]], '#7a4e2c');
  ovaal(ctx, hk[0] + 0.5, hk[1] - 0.4, 0.45, 0.45, '#150e08');
  lijn(ctx, hk[0] - 1.8, hk[1] - 2, hk[0] - 2.6, hk[1] + 3, '#2a1a10', 1.2);
  // Schild in jouw kleur naast de opening
  const sch = bijRechts(0.88, 8.2);
  ovaal(ctx, sch[0], sch[1], 2.8, 3.4, '#2a2a2a');
  ovaal(ctx, sch[0], sch[1], 2.2, 2.8, def.kleur);
  blok(ctx, sch[0] - 0.4, sch[1] - 2.4, 0.9, 4.8, '#f1ead6');
  // Hoefijzer boven de opening
  const hf = bijRechts(0.5, 13.2);
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(hf[0], hf[1], 1.7, 0.15 * Math.PI, 0.85 * Math.PI, true);
  ctx.stroke();
  // Hooibaal voor de stal
  const hb = [cx + 20, cy + 10];
  blok(ctx, hb[0] - 5, hb[1] - 4.6, 10, 5, '#d6b85a');
  blok(ctx, hb[0] - 5, hb[1] - 4.6, 10, 1.2, '#ecd27e');
  for (const dx of [-3, 0, 3]) lijn(ctx, hb[0] + dx, hb[1] - 4.4, hb[0] + dx, hb[1] + 0.2, 'rgba(120,85,25,0.5)', 0.6);
  lijn(ctx, hb[0] - 5, hb[1] - 2.2, hb[0] + 5, hb[1] - 2.2, '#8a6a2a', 0.8);
  return huis;
}

// De belegeringswerkplaats (de aparte kazerne voor ram, katapult en belegeringstoren). Anders dan de
// stenen kazerne en de open zagerij: een erf met donkere balken en ijzer, een half afgebouwd
// belegeringstoren-skelet dat boven alles uitsteekt, een ram aan kettingen onder een afdak,
// een stapel balken, een los wiel en een ketel pek. Teamkleur zit in de wimpel boven op de toren.
export function tekenBelegeringswerkplaats(naam, def) {
  const b = TB + 8;
  const h = TH + 76;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const L = [cx - 25, cy];
  const R = [cx + 25, cy];
  const B = [cx, cy + 12.5];
  const T = [cx, cy - 12.5];
  const op = ([x, y], hoog) => [x, y - hoog];
  const toeval = toevalVoor(naam);
  const donker = '#2f2013';
  const eik = def.wand || '#5b4128';
  const dakKleur = def.dak || '#7a3b2a';
  const ijzer = '#5d6068';
  const teamKleur = def.kleur || '#2f5fc4';

  ovaal(ctx, cx + 1, cy + 2, 31, 14, 'rgba(0,0,0,0.28)');

  // Erf: aangestampte aarde met sporen van wielen en houtkrullen
  vlak(ctx, [L, B, R, T], '#76603f');
  vlak(ctx, [L, B, R, T], 'rgba(40,25,10,0.12)');
  for (const t of [0.3, 0.55, 0.8]) lijn(ctx, ...tussen(L, T, t * 0.9), ...tussen(B, R, t * 0.9), 'rgba(40,26,12,0.28)', 0.9);
  for (let i = 0; i < 14; i++) {
    const x = cx - 20 + toeval() * 40;
    const y = cy - 6 + toeval() * 16;
    if (Math.abs(x - cx) / 25 + Math.abs(y - cy) / 12.5 > 0.92) continue;
    blok(ctx, x, y, 1.6 + toeval() * 1.4, 0.7, toeval() < 0.5 ? 'rgba(232,200,140,0.75)' : 'rgba(120,84,44,0.7)');
  }

  // Lage stenen voet met donkere planken erboven, langs de twee achterkanten
  const wand = 11;
  vlak(ctx, [L, T, op(T, wand), op(L, wand)], tint(eik, -0.3));
  vlak(ctx, [T, R, op(R, wand), op(T, wand)], tint(eik, -0.02));
  for (let k = 1; k < 9; k++) {
    const a = tussen(L, T, k / 9);
    const c = tussen(T, R, k / 9);
    lijn(ctx, a[0], a[1], a[0], a[1] - wand, 'rgba(20,10,2,0.38)', 0.6);
    lijn(ctx, c[0], c[1], c[0], c[1] - wand, 'rgba(20,10,2,0.3)', 0.6);
  }
  vlak(ctx, [L, T, op(T, 3), op(L, 3)], '#6c6a64');
  vlak(ctx, [T, R, op(R, 3), op(T, 3)], '#8a877d');
  for (const [P, Q] of [[L, T], [T, R]]) {
    lijn(ctx, ...op(P, 7), ...op(Q, 7), ijzer, 1.1);   // ijzeren band over de planken
    lijn(ctx, ...op(P, 3), ...op(Q, 3), donker, 0.8);
  }
  lijn(ctx, ...op(L, wand), ...op(T, wand), donker, 1.3);
  lijn(ctx, ...op(T, wand), ...op(R, wand), donker, 1.3);

  // Het skelet van een belegeringstoren, achter in het midden: vier palen, drie verdiepingen
  const cT = [cx - 5, cy - 3];
  const bw = 9.5;           // halve breedte van het grondvlak
  const hoogte = 56;
  const Lb = [cT[0] - bw, cT[1]];
  const Rb = [cT[0] + bw, cT[1]];
  const Bb = [cT[0], cT[1] + bw / 2];
  const Tb = [cT[0], cT[1] - bw / 2];
  const verd = [0, 17, 34, hoogte];
  // Donkere binnenkant achter de open verdiepingen
  vlak(ctx, [op(Lb, 17), op(Tb, 17), op(Tb, hoogte), op(Lb, hoogte)], 'rgba(22,12,4,0.78)');
  vlak(ctx, [op(Tb, 17), op(Rb, 17), op(Rb, hoogte), op(Tb, hoogte)], 'rgba(22,12,4,0.62)');
  // Een ladder in het skelet, tegen de achterwand
  for (const dx of [-2, 2]) lijn(ctx, ...op([Tb[0] + dx - 3, Tb[1] + 2 - dx / 2], 17), ...op([Tb[0] + dx - 3, Tb[1] + 2 - dx / 2], 34), '#a07a48', 0.9);
  for (let r = 0; r < 6; r++) {
    const y = 18 + r * 2.8;
    lijn(ctx, ...op([Tb[0] - 5, Tb[1] + 3], y), ...op([Tb[0] - 1, Tb[1] + 1], y), '#a07a48', 0.7);
  }
  // Vloeren tussen de verdiepingen (platen van planken, zichtbaar als rand)
  for (const v of [17, 34]) {
    vlak(ctx, [op(Lb, v), op(Bb, v), op(Rb, v), op(Tb, v)], tint(eik, -0.1));
    lijn(ctx, ...op(Lb, v), ...op(Bb, v), tint(eik, 0.18), 1);
    lijn(ctx, ...op(Bb, v), ...op(Rb, v), tint(eik, 0.3), 1);
  }
  // Onderste verdieping: dichtgetimmerd met planken
  vlak(ctx, [Lb, Bb, op(Bb, 17), op(Lb, 17)], tint(eik, -0.28));
  vlak(ctx, [Bb, Rb, op(Rb, 17), op(Bb, 17)], tint(eik, 0.02));
  for (let k = 1; k < 9; k++) {
    const a = tussen(Lb, Bb, k / 9);
    const c = tussen(Bb, Rb, k / 9);
    lijn(ctx, a[0], a[1], a[0], a[1] - 17, 'rgba(20,10,2,0.4)', 0.6);
    lijn(ctx, c[0], c[1], c[0], c[1] - 17, 'rgba(20,10,2,0.3)', 0.6);
  }
  lijn(ctx, ...op(tussen(Lb, Bb, 0.5), 8), ...op(tussen(Lb, Bb, 1), 8), ijzer, 1);
  lijn(ctx, ...op(tussen(Bb, Rb, 0), 8), ...op(tussen(Bb, Rb, 0.5), 8), ijzer, 1);
  // Midden: kruisen op de rechterkant, bovenste verdieping nog helemaal open
  lijn(ctx, ...op(Bb, 17), ...op(Rb, 34), '#8a6a40', 1.3);
  lijn(ctx, ...op(Rb, 17), ...op(Bb, 34), '#8a6a40', 1.3);
  lijn(ctx, ...op(Lb, 17), ...op(Bb, 34), tint('#8a6a40', -0.3), 1.3);
  lijn(ctx, ...op(Bb, 17), ...op(Lb, 34), tint('#8a6a40', -0.3), 1.3);
  // Een neergelaten valbrug, half opgehaald, aan kettingen op de bovenste verdieping
  vlak(ctx, [op(tussen(Bb, Rb, 0.12), 36), op(tussen(Bb, Rb, 0.88), 36), op(tussen(Bb, Rb, 0.88), 51), op(tussen(Bb, Rb, 0.12), 51)], tint(eik, 0.12));
  for (let k = 1; k < 5; k++) {
    const a = tussen(Bb, Rb, 0.12 + 0.19 * k);
    lijn(ctx, a[0], a[1] - 36, a[0], a[1] - 51, 'rgba(20,10,2,0.35)', 0.6);
  }
  lijn(ctx, ...op(tussen(Bb, Rb, 0.12), 51), ...op(tussen(Bb, Rb, 0.88), 51), ijzer, 1);
  // Palen en balken
  const paal = (P, kleur) => lijn(ctx, P[0], P[1], P[0], P[1] - hoogte, kleur, 2.4);
  paal(Tb, tint(eik, -0.45));
  paal(Lb, tint(eik, -0.2));
  paal(Rb, tint(eik, 0.2));
  paal(Bb, tint(eik, 0.05));
  lijn(ctx, Bb[0] + 0.7, Bb[1], Bb[0] + 0.7, Bb[1] - hoogte, 'rgba(255,235,190,0.22)', 0.7);
  for (const v of verd) {
    lijn(ctx, ...op(Lb, v), ...op(Bb, v), tint(eik, -0.12), 1.8);
    lijn(ctx, ...op(Bb, v), ...op(Rb, v), tint(eik, 0.22), 1.8);
    if (v > 0) { ijzer && ctx; }
  }
  // Kantelen op de bovenste rand
  for (const [P, Q, k] of [[Lb, Bb, -0.1], [Bb, Rb, 0.25]]) {
    for (let i = 0; i < 4; i++) {
      const m = tussen(P, Q, (i + 0.35) / 4);
      blok(ctx, m[0] - 1.3, m[1] - hoogte - 3.4, 2.6, 3.4, tint(eik, k));
    }
  }
  // Wimpel in teamkleur op de hoogste paal
  const top = op(Bb, hoogte + 3);
  lijn(ctx, top[0], top[1], top[0], top[1] - 12, '#2b2118', 1.1);
  vlak(ctx, [[top[0], top[1] - 12], [top[0] + 11, top[1] - 9.6], [top[0] + 4, top[1] - 8.2], [top[0] + 11, top[1] - 5.6], [top[0], top[1] - 6]], teamKleur);
  vlak(ctx, [[top[0], top[1] - 12], [top[0] + 11, top[1] - 9.6], [top[0], top[1] - 9.4]], 'rgba(255,255,255,0.2)');
  ovaal(ctx, top[0], top[1] - 12.6, 0.9, 0.9, '#d8b24a');
  // Wielen onderaan
  const wiel = (x, y, rx, ry) => {
    ovaal(ctx, x, y, rx + 0.7, ry + 0.7, '#241a10');
    ovaal(ctx, x, y, rx, ry, '#7d5a34');
    ovaal(ctx, x, y, rx * 0.35, ry * 0.35, ijzer);
    lijn(ctx, x, y - ry, x, y + ry, 'rgba(30,18,6,0.5)', 0.6);
  };
  wiel(...tussen(Lb, Bb, 0.5).map((v, i) => (i ? v - 1.4 : v)), 1.7, 3.2);
  wiel(...tussen(Bb, Rb, 0.5).map((v, i) => (i ? v - 1.4 : v)), 1.7, 3.2);

  // Rechtsvoor: een ram aan kettingen onder een afdak
  const rc = [cx + 12, cy + 3];
  const dakB = 9.5;
  // staanders van het afdak
  for (const [dx, dy] of [[-dakB, 0], [dakB, 0], [0, dakB / 2]]) {
    lijn(ctx, rc[0] + dx, rc[1] + dy, rc[0] + dx, rc[1] + dy - 22, tint(eik, dx < 0 ? -0.25 : dx > 0 ? 0.1 : -0.05), 1.7);
  }
  // de ram: een zware stam met ijzeren kop, hangend aan twee kettingen
  const ramA = [rc[0] - 9, rc[1] - 6.5];
  const ramB = [rc[0] + 5.5, rc[1] + 1.6];
  for (const t of [0.28, 0.72]) {
    const m = tussen(ramA, ramB, t);
    for (let k = 0; k < 5; k++) ovaal(ctx, m[0], m[1] - 14 + k * 2.4, 0.7, 1.2, k % 2 ? '#8e929c' : '#3a3b42');
  }
  lijn(ctx, ramA[0], ramA[1], ramB[0], ramB[1], '#3a2614', 5.2);
  lijn(ctx, ramA[0], ramA[1] - 1.5, ramB[0], ramB[1] - 1.5, '#8a6338', 2.2);
  lijn(ctx, ramA[0], ramA[1] - 2.4, ramB[0], ramB[1] - 2.4, 'rgba(255,230,180,0.3)', 0.8);
  for (const t of [0.12, 0.5, 0.88]) {
    const m = tussen(ramA, ramB, t);
    lijn(ctx, m[0], m[1] - 3, m[0], m[1] + 2.8, ijzer, 1.2);
  }
  vlak(ctx, [[ramB[0], ramB[1] - 3.1], [ramB[0] + 5.6, ramB[1] + 0.9], [ramB[0], ramB[1] + 3.1]], '#9aa0aa');
  vlak(ctx, [[ramB[0], ramB[1] - 3.1], [ramB[0] + 5.6, ramB[1] + 0.9], [ramB[0] + 1, ramB[1] - 0.4]], 'rgba(255,255,255,0.35)');
  // het afdak zelf: een schuin dak van donkerrode planken, met een dakrand
  const d1 = op([rc[0] - dakB, rc[1]], 22);
  const d2 = op([rc[0], rc[1] - dakB / 2], 26);
  const d3 = op([rc[0] + dakB, rc[1]], 22);
  const d4 = op([rc[0], rc[1] + dakB / 2], 18);
  vlak(ctx, [d1, d2, d3, d4], dakKleur);
  vlak(ctx, [d1, d4, d3, op([rc[0] + dakB, rc[1]], 20.5), op([rc[0], rc[1] + dakB / 2], 16.5), op([rc[0] - dakB, rc[1]], 20.5)], 'rgba(0,0,0,0.3)');
  vlak(ctx, [d4, d3, d2, op([rc[0], rc[1] - dakB / 2], 24.6), op([rc[0] + dakB, rc[1]], 20.6)], 'rgba(255,230,190,0.14)');
  for (let k = 1; k < 5; k++) {
    lijn(ctx, ...tussen(d1, d4, k / 5), ...tussen(d2, d3, k / 5), 'rgba(30,10,4,0.4)', 0.7);
  }
  lijn(ctx, ...d1, ...d4, donker, 1.2);
  lijn(ctx, ...d4, ...d3, donker, 1.2);

  // Linksvoor: een stapel balken met een los wiel en een ketel pek
  const sb = [cx - 15, cy + 4];
  for (let i = 0; i < 5; i++) {
    const y = sb[1] - i * 2.2;
    const lang = 14 - (i > 2 ? 3 : 0);
    lijn(ctx, sb[0] - lang / 2, y + 2.2, sb[0] + lang / 2, y - 0.2, '#3a2614', 2.4);
    lijn(ctx, sb[0] - lang / 2, y + 1.7, sb[0] + lang / 2, y - 0.7, i % 2 ? '#a07a4a' : '#8f6a3c', 1.5);
    ovaal(ctx, sb[0] + lang / 2, y - 0.2, 1.3, 1.2, '#d6b078');
  }
  wiel(cx - 5, cy + 7, 3.4, 4.6);
  ovaal(ctx, cx + 1.5, cy + 9.5, 4.6, 1.8, 'rgba(0,0,0,0.3)');
  ovaal(ctx, cx + 1.5, cy + 8, 3.6, 3.2, '#2a2a30');
  ovaal(ctx, cx + 1.5, cy + 6.6, 3.1, 1.3, '#0e0d10');
  lijn(ctx, cx - 1.6, cy + 7.5, cx + 4.6, cy + 7.5, ijzer, 0.8);

  // Voorrand van het erf
  lijn(ctx, L[0], L[1], B[0], B[1], donker, 1.6);
  lijn(ctx, B[0], B[1], R[0], R[1], donker, 1.6);
  lijn(ctx, L[0], L[1] + 1.2, B[0], B[1] + 1.2, 'rgba(0,0,0,0.3)', 1);
  lijn(ctx, B[0], B[1] + 1.2, R[0], R[1] + 1.2, 'rgba(0,0,0,0.3)', 1);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een tarweveld: omgeploegde aarde met rijen gouden aren en een laag hek.
export function tekenTarweveld(naam, def) {
  const b = TB + 4;
  const h = TH + 18;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  vlak(ctx, [[cx, cy - 15], [cx + 30, cy], [cx, cy + 15], [cx - 30, cy]], '#8a6a3e');
  // Voren en aren, van achter naar voren
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const P = [cx - 30 + 30 * t, cy - 15 * t];          // linkerrand naar achterhoek
    const Q = [P[0] + 30, P[1] + 15];                    // evenwijdig naar voren rechts
    lijn(ctx, P[0], P[1], Q[0], Q[1], 'rgba(60,40,20,0.35)', 0.8);
    for (let j = 1; j < 9; j++) {
      const s = j / 9;
      const x = P[0] + (Q[0] - P[0]) * s;
      const y = P[1] + (Q[1] - P[1]) * s;
      const hoog = 5 + toeval() * 2.5;
      lijn(ctx, x, y, x + 0.4, y - hoog, tint(def.aar, -0.25), 0.7);
      ovaal(ctx, x + 0.5, y - hoog, 0.9, 1.8, toeval() < 0.5 ? def.aar : tint(def.aar, 0.15));
    }
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een bakkerij: een huis van rode baksteen met een grote bolle broodoven
// aan de zijkant (met gloed in de opening), rook uit de schoorsteen, een
// uithangbord met een krakeling en een bank met broden voor de deur.
export function tekenBakkerij(naam, def) {
  const huis = huisVariant(naam, def, 0);
  const ctx = huis.beeld.getContext('2d');
  const cx = huis.ax;
  const cy = huis.ay - HH;
  const L = [cx - 25, cy];
  const B = [cx, cy + 12.5];
  const R = [cx + 25, cy];
  const wand = 15;
  const steen = '#a24a32';

  // Voegen: baksteen in rijen over beide wanden
  for (let hoog = 2.5; hoog < wand; hoog += 2.5) {
    lijn(ctx, L[0], L[1] - hoog, B[0], B[1] - hoog, 'rgba(255,230,200,0.18)', 0.5);
    lijn(ctx, B[0], B[1] - hoog, R[0], R[1] - hoog, 'rgba(255,230,200,0.22)', 0.5);
  }

  // De broodoven: een bolle koepel van baksteen tegen de linkerwand
  const o = tussen(L, B, 0.42);
  const ox = o[0] - 3;
  const oy = o[1] + 4;
  ovaal(ctx, ox + 1.5, oy + 1, 11, 4.4, 'rgba(0,0,0,0.25)');
  blok(ctx, ox - 10, oy - 3, 20, 3.2, tint(steen, -0.25));        // voet
  ctx.fillStyle = steen;
  ctx.beginPath();
  ctx.ellipse(ox, oy - 3, 10, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = tint(steen, 0.18);
  ctx.beginPath();
  ctx.ellipse(ox + 2.5, oy - 5, 5, 6.5, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.fill();
  for (const [dx, dy] of [[-6, -5], [-2, -9], [3, -8], [6, -4], [-4, -10.5], [1, -12]]) blok(ctx, ox + dx, oy + dy, 2.6, 0.6, 'rgba(60,20,10,0.35)');
  // Opening met vuur
  ctx.fillStyle = '#2a140c';
  ctx.beginPath();
  ctx.ellipse(ox - 1, oy - 3, 3.6, 4.2, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  blok(ctx, ox - 4.6, oy - 3, 7.2, 1.2, '#2a140c');
  ovaal(ctx, ox - 1, oy - 3.3, 2.4, 1.5, '#f08a2a');
  ovaal(ctx, ox - 1, oy - 3.6, 1.2, 0.8, '#ffd36a');
  // Ovenpijpje met rook
  blok(ctx, ox + 3, oy - 16, 2.6, 4.5, tint(steen, -0.1));
  for (const [dx, dy, r] of [[4.5, -19, 2], [6, -22.5, 2.6], [5, -26.5, 3.1]]) ovaal(ctx, ox + dx, oy + dy, r, r * 0.85, 'rgba(225,225,225,0.55)');

  // Uithangbord met een krakeling aan de lichte wand
  const hang = tussen(B, R, 0.86);
  const hx = hang[0];
  const hy = hang[1] - wand + 2;
  lijn(ctx, hx, hy, hx + 7, hy - 1, '#2b2118', 1.1);
  lijn(ctx, hx + 6.5, hy - 1, hx + 6.5, hy + 1.6, '#2b2118', 0.6);
  ctx.strokeStyle = '#b8762f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(hx + 5.2, hy + 4.6, 2.1, 2.1, 0, 0, Math.PI * 2);
  ctx.ellipse(hx + 7.8, hy + 4.6, 2.1, 2.1, 0, 0, Math.PI * 2);
  ctx.stroke();
  lijn(ctx, hx + 4.2, hy + 7, hx + 8.8, hy + 7, '#b8762f', 1.4);

  // Een bank met broden voor de deur en twee meelzakken
  const bank = tussen(B, R, 0.45);
  const bx = bank[0];
  const by = bank[1] + 4;
  blok(ctx, bx - 5, by - 4, 11, 1.6, '#7a5632');
  blok(ctx, bx - 4.5, by - 2.4, 1.2, 3.4, '#5a3d22');
  blok(ctx, bx + 4.2, by - 2.4, 1.2, 3.4, '#5a3d22');
  for (const dx of [-3, 0.4, 3.8]) ovaal(ctx, bx + dx, by - 5, 1.7, 1.2, '#c27e3c');
  for (const dx of [-3, 0.4, 3.8]) lijn(ctx, bx + dx - 0.8, by - 5.4, bx + dx + 0.6, by - 5.6, 'rgba(255,235,190,0.6)', 0.5);
  const zak = tussen(L, B, 0.86);
  for (const [dx, dy] of [[-1, 4], [2.4, 5.6]]) {
    ovaal(ctx, zak[0] + dx, zak[1] + dy, 2.4, 3, '#e9e1cc');
    blok(ctx, zak[0] + dx - 1.2, zak[1] + dy - 3.2, 2.4, 0.8, '#b8a888');
  }
  return huis;
}

// Het pakhuis (storehouse): stenen onderbouw, houten bovenbouw en een steil dak met de nok
// van links naar rechts. Aan de lange kant een open deur met zakken erin; buiten staan de
// drie dingen die je erin opslaat: stammen (links), een hoop steen (rechts) en een mandje
// appels (voor de deur).
export function tekenPakhuis(naam, def) {
  const wand = 16;
  const steen = 6;
  const nok = 12;
  const b = TB + 6;
  const h = TH + wand + nok + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const L = [cx - 19.5, cy];
  const R = [cx + 19.5, cy];
  const B = [cx, cy + 9.75];
  const T = [cx, cy - 9.75];
  const op = ([x, y], hoog) => [x, y - hoog];
  const donker = '#3e2a18';
  const hout = def.wand || '#b08a5a';
  const rots = '#9a9a92';
  const dakKleur = (def.daken && def.daken[0]) || '#8a5a3c';

  ovaal(ctx, cx, cy + 2, 30, 13, 'rgba(0,0,0,0.26)');

  // Linkerwand (de kopse kant): steen onder, planken boven
  vlak(ctx, [L, B, op(B, steen), op(L, steen)], tint(rots, 0.1));
  vlak(ctx, [op(L, steen), op(B, steen), op(B, wand), op(L, wand)], tint(hout, 0.1));
  // Rechterwand (de lange kant): wat donkerder
  vlak(ctx, [B, R, op(R, steen), op(B, steen)], tint(rots, -0.1));
  vlak(ctx, [op(B, steen), op(R, steen), op(R, wand), op(B, wand)], tint(hout, -0.1));
  // Planken en voegen
  for (const d of [0.2, 0.4, 0.6, 0.8]) {
    const p = tussen(L, B, d);
    lijn(ctx, p[0], p[1] - steen, p[0], p[1] - wand, 'rgba(30,18,6,0.3)', 0.6);
    lijn(ctx, p[0], p[1], p[0], p[1] - steen, 'rgba(50,50,45,0.35)', 0.6);
  }
  for (const d of [0.1, 0.9]) {
    const p = tussen(B, R, d);
    lijn(ctx, p[0], p[1] - steen, p[0], p[1] - wand, 'rgba(30,18,6,0.28)', 0.6);
  }
  for (const d of [0.15, 0.9]) {
    const p = tussen(B, R, d);
    lijn(ctx, p[0], p[1], p[0], p[1] - steen, 'rgba(50,50,45,0.35)', 0.6);
  }
  const mid1 = tussen(L, B, 0);
  lijn(ctx, ...op(tussen(L, B, 0), steen / 2), ...op(tussen(L, B, 1), steen / 2), 'rgba(50,50,45,0.3)', 0.6);
  lijn(ctx, ...op(tussen(B, R, 0), steen / 2), ...op(tussen(B, R, 1), steen / 2), 'rgba(50,50,45,0.3)', 0.6);
  lijn(ctx, ...op(L, steen), ...op(B, steen), 'rgba(40,40,36,0.45)', 0.9);
  lijn(ctx, ...op(B, steen), ...op(R, steen), 'rgba(40,40,36,0.45)', 0.9);
  void mid1;

  // De open deur in de lange wand, met zakken en een kist erin
  const d1 = tussen(B, R, 0.3);
  const d2 = tussen(B, R, 0.72);
  vlak(ctx, [d1, d2, op(d2, 13), op(d1, 13)], '#2e2014');
  const zakken = [[0.4, 0, 2.5, 3.0], [0.58, 0, 2.5, 3.0], [0.49, 4.6, 2.3, 2.6]];
  for (const [t, hoog, rx, ry] of zakken) {
    const p = tussen(B, R, t);
    ovaal(ctx, p[0], p[1] - hoog - 3, rx + 0.7, ry + 0.7, '#6e5a38');
    ovaal(ctx, p[0], p[1] - hoog - 3, rx, ry, '#dccb9c');
    ovaal(ctx, p[0] - 0.6, p[1] - hoog - 3.6, rx * 0.5, ry * 0.5, '#efe3bc');
    blok(ctx, p[0] - rx * 0.5, p[1] - hoog - 3 - ry - 0.2, rx, 0.9, '#a8946a');
  }
  lijn(ctx, ...d1, ...op(d1, 13), donker, 1.3);
  lijn(ctx, ...d2, ...op(d2, 13), donker, 1.3);
  lijn(ctx, ...op(d1, 13), ...op(d2, 13), donker, 1.5);
  // Gaten van de gevel boven de deur: een klein luik
  const lk = tussen(B, R, 0.51);
  vlak(ctx, [op(lk, wand - 3.4), op(tussen(B, R, 0.6), wand - 3.4), op(tussen(B, R, 0.6), wand - 1), op(lk, wand - 1)], '#3a2a1c');

  // Kopse kant: een luikje onder de nok
  const l1 = tussen(L, B, 0.38);
  const l2 = tussen(L, B, 0.62);
  vlak(ctx, [op(l1, 8.4), op(l2, 8.4), op(l2, 12.6), op(l1, 12.6)], '#4a3624');
  lijn(ctx, ...op(l1, 8.4), ...op(l2, 8.4), 'rgba(255,230,190,0.35)', 0.6);

  // Dak: kopse driehoek en de voorste dakhelft
  const nokL = op(tussen(op(L, wand), op(B, wand), 0.5), nok);
  const nokR = op(tussen(op(T, wand), op(R, wand), 0.5), nok);
  vlak(ctx, [op(L, wand), op(B, wand), nokL], tint(hout, 0.14));
  lijn(ctx, ...op(L, wand), ...nokL, donker, 1.1);
  lijn(ctx, ...op(B, wand), ...nokL, donker, 1.1);
  const dak = [op(B, wand), op(R, wand), nokR, nokL];
  vlak(ctx, dak, dakKleur);
  ctx.save();
  omtrek(ctx, dak);
  ctx.clip();
  for (let rij = 1; rij < 5; rij++) {
    const f = rij / 5;
    const a = tussen(op(B, wand), nokL, f);
    const c = tussen(op(R, wand), nokR, f);
    lijn(ctx, a[0], a[1], c[0], c[1], 'rgba(0,0,0,0.26)', 0.8);
    for (let k = (rij % 2) * 0.5; k < 6; k += 1) {
      const p = tussen(a, c, k / 6);
      lijn(ctx, p[0], p[1], p[0], p[1] + 3.2, 'rgba(0,0,0,0.16)', 0.6);
    }
  }
  vlak(ctx, [nokL, nokR, tussen(nokR, op(R, wand), 0.3), tussen(nokL, op(B, wand), 0.3)], 'rgba(255,240,200,0.14)');
  ctx.restore();
  lijn(ctx, ...nokL, ...nokR, tint(dakKleur, -0.5), 2.2);
  lijn(ctx, op(B, wand)[0], op(B, wand)[1], op(R, wand)[0], op(R, wand)[1], tint(dakKleur, -0.5), 2);

  // Buiten: links de stapel stammen (kopse kanten naar ons toe)
  const stam = (x, y) => {
    ovaal(ctx, x, y, 2.6, 2.7, '#5e3f24');
    ovaal(ctx, x, y, 1.8, 1.9, '#d8b27a');
    ovaal(ctx, x, y, 0.8, 0.9, '#b98c52');
  };
  for (const dx of [-20.5, -15.5, -10.5]) stam(cx + dx, cy + 9);
  for (const dx of [-18, -13]) stam(cx + dx, cy + 5.2);
  stam(cx - 15.5, cy + 1.4);

  // Rechts: een hoop gehouwen steen
  const klip = (x, y, w, hh, kleur) => {
    vlak(ctx, [[x, y], [x + w * 0.5, y - hh * 0.35], [x + w, y - hh * 0.1], [x + w * 0.9, y + hh * 0.5], [x + w * 0.2, y + hh * 0.6]], kleur);
    lijn(ctx, x + w * 0.2, y + hh * 0.6, x + w * 0.9, y + hh * 0.5, 'rgba(0,0,0,0.3)', 0.6);
  };
  klip(cx + 17, cy + 10, 9, 4.6, '#a6a69e');
  klip(cx + 19.5, cy + 6, 7.5, 4, '#bdbdb4');
  klip(cx + 21, cy + 9.4, 6, 3.4, '#cfcfc6');
  klip(cx + 12.5, cy + 11, 6, 3.2, '#92928a');

  // Voor de deur: een mandje appels
  ovaal(ctx, cx + 7.5, cy + 10.8, 5.2, 2, 'rgba(0,0,0,0.25)');
  ovaal(ctx, cx + 7.5, cy + 9.8, 4.8, 2.4, '#8a5a3c');
  ovaal(ctx, cx + 7.5, cy + 9.2, 4, 1.7, '#5a3520');
  for (const [dx, dy] of [[-2.6, -1.9], [0.2, -2.6], [2.8, -1.8], [-0.9, -0.6], [1.6, -0.4]]) {
    ovaal(ctx, cx + 7.5 + dx, cy + 9.6 + dy, 1.9, 1.8, '#a82e22');
    ovaal(ctx, cx + 7.5 + dx, cy + 9.6 + dy, 1.7, 1.6, dx > 0 ? '#d2452f' : '#e2553b');
    ovaal(ctx, cx + 7.5 + dx - 0.5, cy + 9.6 + dy - 0.6, 0.5, 0.4, 'rgba(255,230,210,0.7)');
  }
  lijn(ctx, cx + 3, cy + 9.4, cx + 12, cy + 9.4, '#5a3520', 0.8);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// De zagerij: een open houten schuur met een dak over de achterste helft.
// Links een stapel stammen, in het midden een stam op schragen met een zaagraam,
// rechts de stapel planken, zaagsel op de vloer en een rondzaagblad voor de schuur.
export function tekenZagerij(naam, def) {
  const wand = 20;
  const b = TB + 6;
  const h = TH + wand + 24;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const L = [cx - 25, cy];
  const R = [cx + 25, cy];
  const B = [cx, cy + 12.5];
  const T = [cx, cy - 12.5];
  const op = ([x, y], hoog) => [x, y - hoog];
  const donker = '#4a3624';
  const hout = def.wand || '#b58c5a';
  const dakKleur = (def.daken && def.daken[0]) || '#7a5a3a';

  ovaal(ctx, cx, cy + 1, 30, 13.5, 'rgba(0,0,0,0.26)');

  // Vloer van planken
  vlak(ctx, [L, B, R, T], tint(hout, -0.18));
  for (let k = 1; k < 6; k++) lijn(ctx, ...tussen(L, B, k / 6), ...tussen(T, R, k / 6), 'rgba(40,25,10,0.3)', 0.6);

  // Achterwanden van staande planken
  vlak(ctx, [L, T, op(T, wand), op(L, wand)], tint(hout, -0.34));
  vlak(ctx, [T, R, op(R, wand), op(T, wand)], tint(hout, -0.08));
  for (let k = 1; k < 8; k++) {
    const a = tussen(L, T, k / 8);
    const c = tussen(T, R, k / 8);
    lijn(ctx, a[0], a[1], a[0], a[1] - wand, 'rgba(30,18,6,0.32)', 0.6);
    lijn(ctx, c[0], c[1], c[0], c[1] - wand, 'rgba(30,18,6,0.28)', 0.6);
  }
  lijn(ctx, ...op(L, 1), ...op(T, 1), donker, 1.2);
  lijn(ctx, ...op(T, 1), ...op(R, 1), donker, 1.2);

  // Links: een stapel stammen met de zaagsneden naar ons toe
  const q = tussen(L, T, 0.5);
  const qx = q[0] + 3;
  const qy = q[1] + 5;
  const stam = (x, y) => {
    ovaal(ctx, x, y, 2.6, 2.8, '#5e3f24');
    ovaal(ctx, x, y, 1.8, 2, '#d8b27a');
    ovaal(ctx, x, y, 0.9, 1, '#b98c52');
  };
  for (const dx of [-5, 0, 5]) stam(qx + dx, qy);
  for (const dx of [-2.5, 2.5]) stam(qx + dx, qy - 4);
  stam(qx, qy - 8);

  // Rechts: de stapel planken tegen de wand
  const s = tussen(T, R, 0.5);
  const sx = s[0] + 1;
  const sy = s[1] + 6;
  for (let i = 0; i < 6; i++) {
    blok(ctx, sx - 7, sy - i * 1.9, 14, 1.7, i % 2 ? '#e2c58f' : '#d2b27a');
    blok(ctx, sx - 7, sy - i * 1.9 + 1.2, 14, 0.5, 'rgba(60,35,10,0.35)');
  }
  blok(ctx, sx - 6, sy - 6 * 1.9 + 1.7, 1.6, 6 * 1.9, 'rgba(70,45,20,0.45)');
  blok(ctx, sx + 4.4, sy - 6 * 1.9 + 1.7, 1.6, 6 * 1.9, 'rgba(70,45,20,0.45)');
  blok(ctx, sx - 7, sy - 6 * 1.9, 14, 0.8, 'rgba(255,245,215,0.4)');

  // Zaagsel op de vloer
  ovaal(ctx, cx + 2, cy + 4, 9, 3, 'rgba(245,222,170,0.65)');
  for (const [dx, dy] of [[-6, 3], [1, 6], [8, 3], [4, 1]]) blok(ctx, cx + dx, cy + dy, 1.2, 0.8, 'rgba(255,240,200,0.8)');

  // De stam op twee schragen, met een zaagraam erdoor
  const p1 = [cx - 11, cy - 4];
  const p2 = [cx + 9, cy + 6];
  for (const t of [0.22, 0.8]) {
    const m = tussen(p1, p2, t);
    lijn(ctx, m[0] - 3.2, m[1] + 8, m[0], m[1] + 1, donker, 1.4);
    lijn(ctx, m[0] + 3.2, m[1] + 8, m[0], m[1] + 1, donker, 1.4);
    lijn(ctx, m[0] - 1.6, m[1] + 5, m[0] + 1.6, m[1] + 5, donker, 0.9);
  }
  lijn(ctx, p1[0], p1[1], p2[0], p2[1], '#5e3f24', 5);
  lijn(ctx, p1[0], p1[1] - 1.4, p2[0], p2[1] - 1.4, '#8c6338', 1.5);
  ovaal(ctx, p2[0], p2[1], 2.6, 2.9, '#5e3f24');
  ovaal(ctx, p2[0], p2[1], 1.9, 2.1, '#d8b27a');
  ovaal(ctx, p2[0], p2[1], 0.9, 1, '#b98c52');
  const z = tussen(p1, p2, 0.5);
  lijn(ctx, z[0] - 3, z[1] - 15, z[0] - 3, z[1] + 1, '#5a3d22', 1.3);      // zaagraam: twee stijlen,
  lijn(ctx, z[0] + 3, z[1] - 14, z[0] + 3, z[1] + 2, '#5a3d22', 1.3);
  lijn(ctx, z[0] - 3, z[1] - 15, z[0] + 3, z[1] - 14, '#5a3d22', 1.5);     // een dwarsbalk
  lijn(ctx, z[0] - 0.2, z[1] - 14, z[0] + 0.1, z[1] + 1.5, '#d5d9de', 1);  // en het blad
  // Een gezaagde plank die naar beneden glijdt
  lijn(ctx, p2[0] + 1, p2[1] + 3.5, p2[0] + 9, p2[1] + 7.5, '#e8cf9c', 1.8);

  // Voorrand van de vloer
  lijn(ctx, L[0], L[1], B[0], B[1], donker, 1.6);
  lijn(ctx, B[0], B[1], R[0], R[1], donker, 1.6);
  lijn(ctx, L[0], L[1] + 1.2, B[0], B[1] + 1.2, 'rgba(0,0,0,0.3)', 1);
  lijn(ctx, B[0], B[1] + 1.2, R[0], R[1] + 1.2, 'rgba(0,0,0,0.3)', 1);

  // Een rondzaagblad dat buiten tegen de linkerhoek leunt
  const bx = cx - 21;
  const by = cy + 8;
  ctx.fillStyle = '#b8bdc4';
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const hoek = (i / 28) * Math.PI * 2;
    const r = i % 2 ? 4.6 : 6.4;
    const x = bx + Math.cos(hoek) * r * 0.92;
    const y = by + Math.sin(hoek) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ovaal(ctx, bx - 1, by - 1.2, 3.4, 3.8, 'rgba(255,255,255,0.28)');
  ovaal(ctx, bx, by, 1.5, 1.7, '#5f656e');
  ovaal(ctx, bx, by, 0.6, 0.7, '#2a2d33');

  // De palen en het dak over de achterste helft
  const dakL = [cx - 28, cy - wand + 2];
  const dakR = [cx + 28, cy - wand + 2];
  const dak = [dakL, dakR, [cx + 26, cy - wand - 7], [cx, cy - 12.5 - wand - 10], [cx - 26, cy - wand - 7]];
  lijn(ctx, L[0], L[1], L[0], L[1] - wand + 2, donker, 2.4);
  lijn(ctx, R[0], R[1], R[0], R[1] - wand + 2, donker, 2.4);
  lijn(ctx, L[0] + 1, L[1], L[0] + 1, L[1] - wand + 2, 'rgba(255,230,190,0.2)', 0.7);
  // Schuine schoren onder de rand
  lijn(ctx, L[0], L[1] - wand + 9, L[0] + 6, L[1] - wand + 2, donker, 1.2);
  lijn(ctx, R[0], R[1] - wand + 9, R[0] - 6, R[1] - wand + 2, donker, 1.2);
  vlak(ctx, dak, dakKleur);
  ctx.save();
  omtrek(ctx, dak);
  ctx.clip();
  for (let rij = 1; rij < 7; rij++) {
    const y = dakL[1] - rij * 3.1;
    lijn(ctx, cx - 30, y, cx + 30, y, 'rgba(0,0,0,0.24)', 0.8);
    for (let k = (rij % 2) * 3; k < 60; k += 6) lijn(ctx, cx - 30 + k, y, cx - 30 + k, y + 3.1, 'rgba(0,0,0,0.16)', 0.6);
  }
  vlak(ctx, [[cx, cy - 12.5 - wand - 10], [cx + 26, cy - wand - 7], [cx + 28, cy - wand + 2], [cx + 4, cy - wand - 10]], 'rgba(255,240,200,0.12)');
  ctx.restore();
  lijn(ctx, dakL[0], dakL[1], dakR[0], dakR[1], tint(dakKleur, -0.45), 2.2);
  lijn(ctx, dakL[0], dakL[1] - 1.1, dakR[0], dakR[1] - 1.1, tint(dakKleur, 0.18), 0.8);
  lijn(ctx, dak[4][0], dak[4][1], dak[3][0], dak[3][1], tint(dakKleur, -0.3), 1.1);
  lijn(ctx, dak[3][0], dak[3][1], dak[2][0], dak[2][1], tint(dakKleur, 0.1), 1.1);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een kopermijn: een heuvel van rots met een stollenmond van balken,
// rails met een karretje vol oranje erts en een lantaarn.
export function tekenKopermijn(naam, def) {
  const b = TB + 6;
  const h = TH + 40;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  const balk = '#5a3d22';
  ovaal(ctx, cx, cy + 1, 28, 12.5, 'rgba(110,96,80,0.55)');
  // De heuvel
  vlak(ctx, [[cx - 27, cy + 1], [cx - 20, cy - 16], [cx - 6, cy - 27], [cx + 9, cy - 24], [cx + 22, cy - 12], [cx + 27, cy + 1], [cx, cy + 10]], def.kleur);
  vlak(ctx, [[cx - 20, cy - 16], [cx - 6, cy - 27], [cx + 9, cy - 24], [cx, cy - 15], [cx - 11, cy - 13]], 'rgba(255,250,235,0.2)');
  vlak(ctx, [[cx - 27, cy + 1], [cx - 20, cy - 16], [cx - 11, cy - 13], [cx - 12, cy + 6]], 'rgba(0,0,0,0.2)');
  for (let i = 0; i < 7; i++) {
    const x = cx - 18 + toeval() * 36;
    const y = cy - 20 + toeval() * 16;
    lijn(ctx, x, y, x + 4, y + 1.5, '#d07a3a', 1.6);
  }
  for (let i = 0; i < 4; i++) ovaal(ctx, cx - 16 + toeval() * 30, cy - 20 + toeval() * 14, 1.4, 1, '#4fa88a');
  // Stollenmond: donker gat met twee stijlen en een bovenbalk
  const mx = cx + 4;
  const my = cy - 2;
  vlak(ctx, [[mx - 7, my], [mx - 7, my - 11], [mx - 4, my - 14], [mx + 4, my - 14], [mx + 7, my - 11], [mx + 7, my]], '#1c1712');
  blok(ctx, mx - 8.5, my - 13, 2.4, 13, balk);
  blok(ctx, mx + 6.1, my - 13, 2.4, 13, balk);
  blok(ctx, mx - 10, my - 15.5, 20, 2.8, tint(balk, 0.15));
  lijn(ctx, mx - 10, my - 12.8, mx + 10, my - 12.8, 'rgba(0,0,0,0.35)', 0.6);
  // Rails naar voren
  lijn(ctx, mx - 3, my, mx - 9, my + 9, '#4a4038', 0.9);
  lijn(ctx, mx + 3, my, mx + 0, my + 10.5, '#4a4038', 0.9);
  for (let i = 1; i < 5; i++) lijn(ctx, mx - 3 - i * 1.5 - 1.2, my + i * 2.3, mx + 3 - i * 0.75 + 1.2, my + i * 2.6, balk, 0.8);
  // Karretje met erts
  const kx = mx - 6;
  const ky = my + 7;
  vlak(ctx, [[kx - 5, ky - 4], [kx + 5, ky - 4], [kx + 4, ky + 1], [kx - 4, ky + 1]], '#6b5a48');
  blok(ctx, kx - 5, ky - 4.4, 10, 1, '#3e342a');
  for (const [dx, kl] of [[-3, '#d07a3a'], [-0.5, '#e39258'], [2.2, '#c26a2e'], [0.8, '#4fa88a']]) ovaal(ctx, kx + dx, ky - 5, 1.7, 1.3, kl);
  ovaal(ctx, kx - 3, ky + 1.6, 1.3, 1.3, '#2a241e');
  ovaal(ctx, kx + 3, ky + 1.6, 1.3, 1.3, '#2a241e');
  // Lantaarn aan de stijl
  lijn(ctx, mx + 8.6, my - 10, mx + 11, my - 10, '#2b2118', 0.7);
  blok(ctx, mx + 10.2, my - 10, 2, 3, '#2b2118');
  ovaal(ctx, mx + 11.2, my - 8.5, 0.8, 1, '#ffd36a');
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een mijningang van IJzerbroek (level 3): een donkere heuvel van kolen en rots, een stollenmond
// met zwarte balken en een gloeiende lantaarn, rails met een volle kar, en een hoge
// luchtschacht van steen waar zware rook uit komt (sfeer.js tekent de rook).
export function tekenMijngang(naam, def) {
  const b = TB + 6;
  const h = TH + 62;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  const balk = '#2e2a26';
  ovaal(ctx, cx, cy + 1, 28, 12.5, 'rgba(20,18,16,0.55)');
  // De heuvel: donkere rots met kolenglans en roestige aderen
  vlak(ctx, [[cx - 27, cy + 1], [cx - 20, cy - 16], [cx - 6, cy - 26], [cx + 9, cy - 23], [cx + 22, cy - 12], [cx + 27, cy + 1], [cx, cy + 10]], def.kleur);
  vlak(ctx, [[cx - 20, cy - 16], [cx - 6, cy - 26], [cx + 9, cy - 23], [cx, cy - 15], [cx - 11, cy - 13]], 'rgba(210,215,230,0.14)');
  vlak(ctx, [[cx - 27, cy + 1], [cx - 20, cy - 16], [cx - 11, cy - 13], [cx - 12, cy + 6]], 'rgba(0,0,0,0.3)');
  for (let i = 0; i < 6; i++) {
    const x = cx - 18 + toeval() * 36;
    const y = cy - 20 + toeval() * 16;
    lijn(ctx, x, y, x + 4, y + 1.5, '#7a4a2a', 1.4);
  }
  // Stollenmond
  const mx = cx + 5;
  const my = cy - 1;
  vlak(ctx, [[mx - 7, my], [mx - 7, my - 11], [mx - 4, my - 14], [mx + 4, my - 14], [mx + 7, my - 11], [mx + 7, my]], '#0c0a09');
  blok(ctx, mx - 8.5, my - 13, 2.4, 13, balk);
  blok(ctx, mx + 6.1, my - 13, 2.4, 13, balk);
  blok(ctx, mx - 10, my - 15.5, 20, 2.8, tint(balk, 0.2));
  // Gloed diep in de gang
  ovaal(ctx, mx, my - 4, 3.2, 4, 'rgba(240,130,40,0.35)');
  ovaal(ctx, mx, my - 3, 1.6, 2.2, 'rgba(255,200,110,0.6)');
  // Rails en een kar met kolen
  lijn(ctx, mx - 3, my, mx - 9, my + 9, '#3a3430', 0.9);
  lijn(ctx, mx + 3, my, mx + 0, my + 10.5, '#3a3430', 0.9);
  for (let i = 1; i < 5; i++) lijn(ctx, mx - 3 - i * 1.5 - 1.2, my + i * 2.3, mx + 3 - i * 0.75 + 1.2, my + i * 2.6, balk, 0.8);
  const kx = mx - 6;
  const ky = my + 7;
  vlak(ctx, [[kx - 5, ky - 4], [kx + 5, ky - 4], [kx + 4, ky + 1], [kx - 4, ky + 1]], '#4a423a');
  blok(ctx, kx - 5, ky - 4.4, 10, 1, '#1c1814');
  for (const dx of [-3, -0.5, 2.2]) ovaal(ctx, kx + dx, ky - 5, 1.8, 1.4, '#17151a');
  ovaal(ctx, kx - 3, ky + 1.6, 1.3, 1.3, '#16130f');
  ovaal(ctx, kx + 3, ky + 1.6, 1.3, 1.3, '#16130f');
  // Lantaarn aan de stijl met warme gloed
  lijn(ctx, mx + 8.6, my - 10, mx + 11, my - 10, '#16110d', 0.7);
  blok(ctx, mx + 10.2, my - 10, 2, 3, '#16110d');
  ovaal(ctx, mx + 11.2, my - 8.5, 2.6, 2.6, 'rgba(255,170,70,0.25)');
  ovaal(ctx, mx + 11.2, my - 8.5, 0.8, 1, '#ffd36a');
  // De luchtschacht: een gemetselde schoorsteen op de heuvel, rook komt eruit
  const sx = cx - 10;
  const sy = cy - 16;
  blok(ctx, sx - 3.2, sy - 24, 6.4, 24, '#4a4a52');
  blok(ctx, sx - 3.2, sy - 24, 2.2, 24, 'rgba(255,255,255,0.1)');
  blok(ctx, sx - 4.2, sy - 26.5, 8.4, 3, '#33333a');
  for (let i = 1; i < 6; i++) lijn(ctx, sx - 3.2, sy - 4 * i, sx + 3.2, sy - 4 * i, 'rgba(0,0,0,0.25)', 0.5);
  ovaal(ctx, sx, sy - 26.5, 3.2, 1.3, '#0c0a09');
  return { beeld: doek, b, h, ax: cx, ay: h - 1, rook: [sx - cx, sy - 27 - (h - 1)] };
}

// Een steenhouwer aan een blok steen (IJzerbroek). De hamer zelf wordt in de tekenlaag
// getekend en beweegt (sfeer.tekenHamer); hier staan de man, het blok en de brokken.
export function tekenSteenhouwer(naam, def) {
  const b = 44;
  const h = 46;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  ovaal(ctx, cx + 1, cy + 3, 14, 6, 'rgba(0,0,0,0.3)');
  // Een half bewerkt blok en brokken eromheen
  blok(ctx, cx + 3, cy - 6, 11, 8, '#8d939b');
  blok(ctx, cx + 3, cy - 8, 11, 2.4, '#b3b8be');
  blok(ctx, cx + 11, cy - 6, 3, 8, 'rgba(0,0,0,0.22)');
  for (let i = 0; i < 6; i++) ovaal(ctx, cx - 10 + toeval() * 22, cy + 1 + toeval() * 5, 1.2 + toeval(), 0.8, '#a2a7ad');
  // De man: schoenen, broek, leren schort, tuniek, hoofd met muts
  blok(ctx, cx - 5, cy + 1, 2.6, 3, '#2a2018');
  blok(ctx, cx - 1.6, cy + 1, 2.6, 3, '#2a2018');
  blok(ctx, cx - 5, cy - 5, 2.6, 6.4, '#5a4a3a');
  blok(ctx, cx - 1.6, cy - 5, 2.6, 6.4, '#4a3c2e');
  blok(ctx, cx - 6, cy - 14, 8.4, 9.6, '#8a7a62');
  blok(ctx, cx - 5, cy - 13, 6.4, 8.6, '#5b3d26');
  ovaal(ctx, cx - 1.8, cy - 17.2, 2.9, 3, '#d9b08c');
  blok(ctx, cx - 4.8, cy - 21, 6, 2.2, '#4d4d55');
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenBoomgaard(naam, def) {
  const b = TB + 4;
  const h = TH + 30;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  const hout = '#6b4a2b';

  // Omgespitte grond onder de bomen
  vlak(ctx, [[cx, cy - 13], [cx + 26, cy], [cx, cy + 13], [cx - 26, cy]], 'rgba(92,72,40,0.32)');

  // Het hek langs de twee achterste randen komt eerst, de bomen staan ervoor.
  const hek = (P, Q) => {
    lijn(ctx, P[0], P[1] - 4, Q[0], Q[1] - 4, hout, 0.9);
    lijn(ctx, P[0], P[1] - 1.8, Q[0], Q[1] - 1.8, tint(hout, -0.1), 0.9);
    for (const deel of [0, 0.25, 0.5, 0.75, 1]) {
      const p = tussen(P, Q, deel);
      blok(ctx, p[0] - 0.7, p[1] - 5.6, 1.4, 5.8, tint(hout, 0.1));
    }
  };
  hek([cx - 28, cy], [cx, cy - 14]);
  hek([cx, cy - 14], [cx + 28, cy]);

  const boom = (x, y, maat) => {
    ovaal(ctx, x + 2, y + 1, 8 * maat, 3 * maat, 'rgba(0,0,0,0.22)');
    blok(ctx, x - 1.1, y - 9 * maat, 2.2, 9 * maat, '#5e4326');
    ovaal(ctx, x, y - 13 * maat, 8.5 * maat, 7.5 * maat, tint(def.blad, -0.2));
    ovaal(ctx, x + 1.4 * maat, y - 14.6 * maat, 6.6 * maat, 5.6 * maat, def.blad);
    ovaal(ctx, x + 2.8 * maat, y - 16.4 * maat, 3.6 * maat, 2.8 * maat, tint(def.blad, 0.16));
    for (let i = 0; i < 6; i++) {
      const hoek = toeval() * Math.PI * 2;
      const ver = 0.35 + toeval() * 0.5;
      ovaal(ctx, x + Math.cos(hoek) * 7 * maat * ver, y - 13 * maat + Math.sin(hoek) * 6 * maat * ver, 1.3, 1.3, def.appel);
    }
  };
  // Van achter naar voren, zodat de voorste boom over de achterste valt.
  boom(cx + 1, cy - 4, 0.92);
  boom(cx - 14, cy + 3, 1);
  boom(cx + 14, cy + 4, 1);

  // Het hek langs de twee voorste randen, en een mand appels bij de ingang.
  hek([cx - 28, cy], [cx - 9, cy + 9.5]);
  hek([cx + 9, cy + 9.5], [cx + 28, cy]);
  vlak(ctx, [[cx - 4.6, cy + 8.4], [cx + 3.6, cy + 8.4], [cx + 2.6, cy + 13], [cx - 3.6, cy + 13]], '#a47a45');
  blok(ctx, cx - 4.9, cy + 8, 8.8, 1.1, '#80603a');
  for (const [ax, ay] of [[-2.6, 7.4], [-0.4, 6.8], [1.8, 7.4], [-1.4, 8], [0.8, 8]]) ovaal(ctx, cx + ax, cy + ay, 1.3, 1.2, def.appel);

  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenTent(naam, def) {
  const b = TB;
  const h = 58;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  const top = [cx, voet - 31];
  ovaal(ctx, cx + 2, voet + 3, 20, 8, 'rgba(0,0,0,0.24)');
  vlak(ctx, [top, [cx - 18, voet + 1], [cx, voet + 10]], tint(def.kleur, -0.28));
  vlak(ctx, [top, [cx, voet + 10], [cx + 18, voet + 1]], def.kleur);
  // Banen in het doek
  for (const deel of [0.33, 0.66]) {
    const p = tussen([cx, voet + 10], [cx + 18, voet + 1], deel);
    lijn(ctx, top[0], top[1], p[0], p[1], 'rgba(0,0,0,0.12)', 0.7);
    const q = tussen([cx - 18, voet + 1], [cx, voet + 10], deel);
    lijn(ctx, top[0], top[1], q[0], q[1], 'rgba(0,0,0,0.14)', 0.7);
  }
  // Ingang en gekleurde punt
  vlak(ctx, [[cx + 5.5, voet + 7.2], [cx + 11, voet + 4.4], [cx + 7, voet - 10]], '#2a2118');
  vlak(ctx, [top, [cx - 5.2, voet - 22], [cx, voet - 19], [cx + 5.2, voet - 22]], def.accent);
  blok(ctx, cx - 0.6, top[1] - 8, 1.2, 8, '#3a2a1c');
  vlak(ctx, [[cx + 0.6, top[1] - 8], [cx + 8, top[1] - 6.4], [cx + 0.6, top[1] - 4.2]], def.accent);
  return { beeld: doek, b, h, ax: cx, ay: h };
}

export function tekenHooiberg(naam, def) {
  const b = TB;
  const h = 52;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  const toeval = toevalVoor(naam);
  ovaal(ctx, cx + 2, voet + 3, 18, 7.5, 'rgba(0,0,0,0.24)');
  const vorm = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 15, voet);
    ctx.quadraticCurveTo(cx - 15, voet - 28, cx, voet - 29);
    ctx.quadraticCurveTo(cx + 15, voet - 28, cx + 15, voet);
    ctx.ellipse(cx, voet, 15, 7, 0, 0, Math.PI);
    ctx.closePath();
  };
  vorm();
  ctx.fillStyle = def.kleur;
  ctx.fill();
  ctx.save();
  vorm();
  ctx.clip();
  blok(ctx, cx - 16, voet - 30, 12, 40, 'rgba(0,0,0,0.2)');
  for (let i = 0; i < 46; i++) {
    const x = cx - 15 + toeval() * 30;
    const y = voet - 28 + toeval() * 34;
    lijn(ctx, x, y, x + (toeval() - 0.5) * 3, y + 3 + toeval() * 3, toeval() < 0.5 ? 'rgba(255,240,170,0.4)' : 'rgba(90,60,10,0.3)', 0.7);
  }
  ctx.restore();
  return { beeld: doek, b, h, ax: cx, ay: h };
}

export function tekenPut(naam, def) {
  const b = TB;
  const h = 56;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx + 2, voet + 3, 15, 6.5, 'rgba(0,0,0,0.24)');
  // Stenen ring
  ctx.fillStyle = tint(def.kleur, -0.2);
  ctx.beginPath();
  ctx.moveTo(cx - 11, voet - 8);
  ctx.lineTo(cx - 11, voet);
  ctx.ellipse(cx, voet, 11, 5.5, 0, Math.PI, 0, true);
  ctx.lineTo(cx + 11, voet - 8);
  ctx.closePath();
  ctx.fill();
  blok(ctx, cx + 2, voet - 8, 9, 12, 'rgba(255,250,235,0.14)');
  for (const y of [voet - 4, voet]) {
    ctx.strokeStyle = 'rgba(40,30,15,0.35)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, y, 11, 5.5, 0, 0, Math.PI);
    ctx.stroke();
  }
  ovaal(ctx, cx, voet - 8, 11, 5.5, tint(def.kleur, 0.12));
  ovaal(ctx, cx, voet - 8, 7.5, 3.6, '#22313a');
  // Houten stellage met dakje en emmer
  blok(ctx, cx - 10.5, voet - 27, 1.8, 20, '#5a4028');
  blok(ctx, cx + 8.7, voet - 27, 1.8, 20, '#4a3420');
  blok(ctx, cx - 10, voet - 21, 20, 1.6, '#3a2a1c');
  lijn(ctx, cx, voet - 20, cx, voet - 12, '#c9b98f', 0.6);
  blok(ctx, cx - 1.8, voet - 12.5, 3.6, 3.4, '#6b4a2b');
  vlak(ctx, [[cx - 14, voet - 26], [cx, voet - 35], [cx + 14, voet - 26], [cx, voet - 23]], def.dak);
  vlak(ctx, [[cx - 14, voet - 26], [cx, voet - 35], [cx, voet - 23]], 'rgba(0,0,0,0.25)');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

export function tekenVaten(naam, def) {
  const b = TB;
  const h = 44;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx + 2, voet + 3, 16, 6.5, 'rgba(0,0,0,0.24)');
  const vat = (x, y) => {
    ctx.fillStyle = def.kleur;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 11);
    ctx.quadraticCurveTo(x - 6.4, y - 5, x - 5, y);
    ctx.ellipse(x, y, 5, 2.4, 0, Math.PI, 0, true);
    ctx.quadraticCurveTo(x + 6.4, y - 5, x + 5, y - 11);
    ctx.closePath();
    ctx.fill();
    blok(ctx, x - 5.6, y - 11, 3, 12, 'rgba(0,0,0,0.22)');
    for (const band of [-8.5, -2.5]) {
      ctx.strokeStyle = '#2f2a26';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y + band, 5.5, 2.4, 0, 0, Math.PI);
      ctx.stroke();
    }
    ovaal(ctx, x, y - 11, 5, 2.4, tint(def.kleur, 0.2));
    ovaal(ctx, x, y - 11, 3.6, 1.6, tint(def.kleur, -0.1));
  };
  vat(cx - 7, voet - 1);
  vat(cx + 3, voet - 4);
  // Een kist ervoor
  steenBlok(ctx, cx + 9, voet + 3, 6.5, 3.2, 7, '#9a7446', null);
  lijn(ctx, cx + 9, voet + 6.2, cx + 9, voet - 0.8, 'rgba(0,0,0,0.3)', 0.7);
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Feestvlaggen (proloog): twee palen met een slinger van gekleurde vlaggetjes
// ertussen, en een wimpel op de hoogste paal.
export function tekenVlaggen(naam, def) {
  const b = TB;
  const h = 64;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  const kleuren = def.kleuren || ['#2f5fa8', '#e2b53c', '#c23a2e', '#f1ead8', '#3f7a3a'];
  const links = [cx - 16, voet + 2];
  const rechts = [cx + 16, voet - 2];
  ovaal(ctx, links[0] + 1, links[1] + 1.5, 4, 1.8, 'rgba(0,0,0,0.25)');
  ovaal(ctx, rechts[0] + 1, rechts[1] + 1.5, 4, 1.8, 'rgba(0,0,0,0.25)');
  // De palen
  blok(ctx, links[0] - 1, links[1] - 34, 2, 34, '#6b4a2b');
  blok(ctx, rechts[0] - 1, rechts[1] - 44, 2, 44, '#6b4a2b');
  blok(ctx, links[0] - 1, links[1] - 34, 1, 34, '#8a6440');
  // De slinger: een doorhangend touw van paal tot paal
  const a = [links[0], links[1] - 31];
  const z = [rechts[0], rechts[1] - 38];
  const zak = 9;
  const op = (t) => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t + Math.sin(Math.PI * t) * zak];
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i <= 20; i++) { const p = op(i / 20); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
  ctx.stroke();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const p1 = op((i + 0.15) / n);
    const p2 = op((i + 0.85) / n);
    const m = op((i + 0.5) / n);
    vlak(ctx, [p1, p2, [m[0], m[1] + 6.5]], kleuren[i % kleuren.length]);
    vlak(ctx, [p1, [m[0], m[1] + 0.5], [m[0], m[1] + 6.5]], 'rgba(0,0,0,0.12)');
  }
  // Wimpel bovenop de hoge paal: blauw met een gouden rand (Aldervale)
  const t = [rechts[0] + 1, rechts[1] - 44];
  vlak(ctx, [t, [t[0] + 12, t[1] + 2.5], [t[0], t[1] + 6]], '#2f5fa8');
  lijn(ctx, t[0], t[1] + 6, t[0] + 12, t[1] + 2.5, '#e2b53c', 0.8);
  ovaal(ctx, rechts[0], rechts[1] - 45, 1.6, 1.6, '#e2b53c');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een gevangenencel (level 5, Broeder Ludolf): een klein stenen hok met een raam met ijzeren
// tralies. Achter de tralies zie je een monnik in een bruine pij met een kaal kruintje en twee
// handen om de tralies. Ernaast stro, een emmer en een ketting aan de muur. def.open = de cel
// na de bevrijding: tralies weg, deur open, stro en ketting blijven liggen.
export function tekenCel(naam, def) {
  const b = TB + 2;
  const h = TH + 34;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const hw = 19;
  const hh = 9.5;
  const wh = 24;                       // hoogte van de muren
  const steen = '#9b968a';
  const ijzer = '#2a2a30';
  const L = [cx - hw, cy];
  const F = [cx, cy + hh];
  const R = [cx + hw, cy];
  const K = [cx, cy - hh];
  const op = (p, v) => [p[0], p[1] - v];
  ovaal(ctx, cx + 2, cy + 3, hw + 9, hh + 4, 'rgba(0,0,0,0.25)');
  // Stro voor de cel
  ovaal(ctx, cx + hw * 0.62, cy + hh * 0.55 + 3, 8, 3, '#c9a94e');
  for (let i = 0; i < 6; i++) lijn(ctx, cx + hw * 0.5 + i * 2.2, cy + hh * 0.5 + 4, cx + hw * 0.5 + i * 2.2 + 2, cy + hh * 0.5 + 1.5 + (i % 2), '#e0c670', 0.7);
  // Muren: links in de schaduw, rechts in het licht
  vlak(ctx, [L, F, op(F, wh), op(L, wh)], tint(steen, -0.14));
  vlak(ctx, [F, R, op(R, wh), op(F, wh)], steen);
  // Stenen in de muur
  for (let rij = 1; rij < 4; rij++) {
    const v = rij * 6;
    lijn(ctx, F[0], F[1] - v, R[0], R[1] - v, 'rgba(0,0,0,0.18)', 0.5);
    lijn(ctx, L[0], L[1] - v, F[0], F[1] - v, 'rgba(0,0,0,0.22)', 0.5);
  }
  // Plat dak met een lage rand
  vlak(ctx, [op(L, wh), op(F, wh), op(R, wh), op(K, wh)], tint(steen, 0.1));
  vlak(ctx, [op(L, wh + 2), op(F, wh + 2), op(F, wh), op(L, wh)], tint(steen, -0.05));
  vlak(ctx, [op(F, wh + 2), op(R, wh + 2), op(R, wh), op(F, wh)], tint(steen, 0.06));
  // Het raam op de rechterkant: u loopt van de voorhoek (0) naar de rechterhoek (1)
  const P = (u, v) => [cx + hw * u, cy + hh - hh * u - v];
  const raam = [P(0.2, 7), P(0.8, 7), P(0.8, 21), P(0.2, 21)];
  vlak(ctx, raam, '#33281d');
  if (!def.open) {
    // De monnik: pij, hoofd met kaal kruintje en een krans haar, handen om de tralies
    const mx = P(0.5, 0)[0];
    const my = P(0.5, 0)[1] + 4;
    ctx.save();
    ctx.beginPath();
    raam.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    vlak(ctx, raam, '#4a3a2a');   // het lichte stuk muur achter hem
    vlak(ctx, [[mx - 7, my - 9], [mx + 7, my - 9], [mx + 6, my - 13.5], [mx + 2, my - 15.5], [mx - 2, my - 15.5], [mx - 6, my - 13.5]], '#6b4a2e');
    vlak(ctx, [[mx - 1.8, my - 15.5], [mx + 1.8, my - 15.5], [mx + 0, my - 12.8]], '#cdb594');   // de kap om de hals
    ovaal(ctx, mx, my - 18.4, 3.4, 3.7, '#e3bf98');
    ovaal(ctx, mx - 2.9, my - 18, 1, 2.2, '#6a4a2a');   // haarkrans links
    ovaal(ctx, mx + 2.9, my - 18, 1, 2.2, '#6a4a2a');   // en rechts
    ovaal(ctx, mx, my - 20.4, 2.3, 1, '#6a4a2a');       // achter het kruintje
    blok(ctx, mx - 1.6, my - 18.8, 0.9, 0.9, '#2a1d14');   // ogen
    blok(ctx, mx + 0.8, my - 18.8, 0.9, 0.9, '#2a1d14');
    lijn(ctx, mx - 1.2, my - 16.6, mx + 1.2, my - 16.3, '#8a5a44', 0.6);   // een stille mond
    ovaal(ctx, mx - 4.6, my - 11.6, 1.5, 1.3, '#e3bf98');
    ovaal(ctx, mx + 4.6, my - 11.6, 1.5, 1.3, '#e3bf98');
    ctx.restore();
    // Tralies er voorbij
    for (const u of [0.29, 0.395, 0.5, 0.605, 0.71]) lijn(ctx, P(u, 7)[0], P(u, 7)[1], P(u, 21)[0], P(u, 21)[1], ijzer, 0.9);
    lijn(ctx, P(0.2, 16)[0], P(0.2, 16)[1], P(0.8, 16)[0], P(0.8, 16)[1], ijzer, 0.8);
  }
  // Raamkozijn
  for (let i = 0; i < 4; i++) lijn(ctx, raam[i][0], raam[i][1], raam[(i + 1) % 4][0], raam[(i + 1) % 4][1], tint(steen, -0.3), 1.1);
  // Een deur op de linkerkant, met ijzeren banden en een slot (open na de bevrijding)
  const D = (u, v) => [cx - hw + hw * u, cy + hh * u - v];
  const deur = [D(0.3, 0), D(0.68, 0), D(0.68, 15), D(0.3, 15)];
  if (def.open) {
    vlak(ctx, deur, '#120e0a');
    vlak(ctx, [D(0.3, 0), D(0.12, -1.5), D(0.12, 13.5), D(0.3, 15)], '#5a3d22');   // de openstaande deur
  } else {
    vlak(ctx, deur, '#4f3520');
    lijn(ctx, D(0.3, 4)[0], D(0.3, 4)[1], D(0.68, 4)[0], D(0.68, 4)[1], ijzer, 0.9);
    lijn(ctx, D(0.3, 11)[0], D(0.3, 11)[1], D(0.68, 11)[0], D(0.68, 11)[1], ijzer, 0.9);
    ovaal(ctx, D(0.6, 7.5)[0], D(0.6, 7.5)[1], 1.2, 1.4, '#d0b25a');   // het slot
  }
  // Een ketting aan de muur en een emmer
  const kt = D(0.85, 14);
  for (let i = 0; i < 4; i++) ovaal(ctx, kt[0], kt[1] + i * 2.2, 0.8, 1.1, '#6a6a72');
  blok(ctx, cx + 4, cy + hh + 0.5, 4, 3.2, '#6f5a3e');
  blok(ctx, cx + 4, cy + hh + 0.2, 4, 0.8, '#3a2a1c');
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een dorpskerk (proloog): een stenen schip met een leien dak, een klokkentoren met een
// spits en een kruis, een boogdeur en een gebrandschilderd raam. Zo hoog als een toren,
// zodat je hem van ver ziet staan.
export function tekenKerk(naam, def) {
  const b = TB + 14;
  const h = TH + 74;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const hw = 26;
  const hh = 13;
  const wh = 24;
  const steen = '#b7b0a2';
  const dak = '#6a4a40';
  const L = [cx - hw, cy];
  const F = [cx, cy + hh];
  const R = [cx + hw, cy];
  const K = [cx, cy - hh];
  const op = (p, v) => [p[0], p[1] - v];
  ovaal(ctx, cx + 2, cy + 4, hw + 10, hh + 5, 'rgba(0,0,0,0.25)');
  // Schip: links in de schaduw, rechts in het licht
  vlak(ctx, [L, F, op(F, wh), op(L, wh)], tint(steen, -0.16));
  vlak(ctx, [F, R, op(R, wh), op(F, wh)], steen);
  for (let rij = 1; rij < 4; rij++) {
    const v = rij * 6;
    lijn(ctx, F[0], F[1] - v, R[0], R[1] - v, 'rgba(0,0,0,0.16)', 0.5);
    lijn(ctx, L[0], L[1] - v, F[0], F[1] - v, 'rgba(0,0,0,0.2)', 0.5);
  }
  // Leien dak met een nok (twee schuine vlakken)
  const nok = 12;
  const Lm = [(L[0] + K[0]) / 2, (L[1] + K[1]) / 2];
  const Fm = [(F[0] + R[0]) / 2, (F[1] + R[1]) / 2];
  vlak(ctx, [op(L, wh), op(F, wh), op(Fm, wh + nok), op(Lm, wh + nok)], tint(dak, -0.18));
  vlak(ctx, [op(F, wh), op(R, wh), op(Fm, wh + nok), op(F, wh)], dak);
  vlak(ctx, [op(F, wh), op(R, wh), op(K, wh), op(Lm, wh + nok), op(Fm, wh + nok)], dak);
  lijn(ctx, op(Lm, wh + nok)[0], op(Lm, wh + nok)[1], op(Fm, wh + nok)[0], op(Fm, wh + nok)[1], tint(dak, 0.3), 1.2);
  // Klokkentoren op de rechterhoek
  const tw = 8;
  const th = 52;
  const Tc = [cx + hw * 0.36, cy - hh * 0.1];
  const tl = [Tc[0] - tw, Tc[1]];
  const tf = [Tc[0], Tc[1] + tw * 0.5];
  const tr = [Tc[0] + tw, Tc[1]];
  const tk = [Tc[0], Tc[1] - tw * 0.5];
  vlak(ctx, [tl, tf, op(tf, th), op(tl, th)], tint(steen, -0.12));
  vlak(ctx, [tf, tr, op(tr, th), op(tf, th)], tint(steen, 0.06));
  for (let rij = 1; rij < 8; rij++) lijn(ctx, tf[0], tf[1] - rij * 6.2, tr[0], tr[1] - rij * 6.2, 'rgba(0,0,0,0.14)', 0.45);
  // Galmgat met de klok
  vlak(ctx, [[tf[0] + 1.6, tf[1] - th + 11], [tr[0] - 1.6, tr[1] - th + 11 + 0.4], [tr[0] - 1.6, tr[1] - th + 2.6], [tf[0] + 1.6, tf[1] - th + 2.2]], '#2a2118');
  ovaal(ctx, tf[0] + 4.4, tf[1] - th + 8.2, 1.6, 2, '#d0a64a');
  // Spits
  vlak(ctx, [op(tl, th), op(tf, th), [Tc[0], tf[1] - th - 24]], tint(dak, -0.1));
  vlak(ctx, [op(tf, th), op(tr, th), [Tc[0], tf[1] - th - 24]], tint(dak, 0.12));
  lijn(ctx, Tc[0], tf[1] - th - 24, Tc[0], tf[1] - th - 32, '#e3c04a', 1.1);
  lijn(ctx, Tc[0] - 2.4, tf[1] - th - 28, Tc[0] + 2.4, tf[1] - th - 28, '#e3c04a', 1.1);
  // Boogdeur en raam op de rechtervoorkant van het schip
  const P = (u, v) => [cx + hw * u, cy + hh - hh * u - v];
  const deur = [P(0.12, 0), P(0.3, 0), P(0.3, 11), P(0.12, 11)];
  vlak(ctx, deur, '#4f3520');
  ovaal(ctx, (P(0.12, 11)[0] + P(0.3, 11)[0]) / 2, (P(0.12, 11)[1] + P(0.3, 11)[1]) / 2, 4.7, 2.2, '#4f3520');
  lijn(ctx, P(0.21, 0)[0], P(0.21, 0)[1], P(0.21, 12.6)[0], P(0.21, 12.6)[1], '#2a1b0f', 0.7);
  for (const u of [0.5, 0.74]) {
    vlak(ctx, [P(u, 8), P(u + 0.1, 8), P(u + 0.1, 17), P(u, 17)], '#3d6fa8');
    ovaal(ctx, (P(u, 17)[0] + P(u + 0.1, 17)[0]) / 2, (P(u, 17)[1] + P(u + 0.1, 17)[1]) / 2, 2.6, 1.4, '#3d6fa8');
    vlak(ctx, [P(u + 0.03, 12), P(u + 0.07, 12), P(u + 0.07, 15), P(u + 0.03, 15)], '#e3c04a');
    lijn(ctx, P(u + 0.05, 8)[0], P(u + 0.05, 8)[1], P(u + 0.05, 18)[0], P(u + 0.05, 18)[1], '#2a2a30', 0.5);
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// --- Tentenkamp van Brandt (level 4, The Fen) -----------------------------------

// Een jagerstent: olijfgroen doek met een bruine huid over de punt, gekruiste palen,
// een gewei boven de ingang en een gevilde huid die te drogen hangt.
export function tekenJagerstent(naam, def) {
  const b = TB;
  const h = 62;
  const { doek, ctx } = nieuwDoek(b, h);
  const toeval = toevalVoor(naam);
  const cx = b / 2;
  const voet = h - HH;
  const top = [cx, voet - 33];
  const doekKleur = def.kleur || '#6f7a4a';
  const huid = def.accent || '#7a5636';
  ovaal(ctx, cx + 2, voet + 3, 21, 8.5, 'rgba(0,0,0,0.26)');
  // Twee vlakken doek: links in de schaduw, rechts in het licht
  vlak(ctx, [top, [cx - 19, voet + 1], [cx, voet + 10.5]], tint(doekKleur, -0.3));
  vlak(ctx, [top, [cx, voet + 10.5], [cx + 19, voet + 1]], doekKleur);
  // Naden en vlekken in het doek
  for (const deel of [0.25, 0.5, 0.75]) {
    const p = tussen([cx, voet + 10.5], [cx + 19, voet + 1], deel);
    lijn(ctx, top[0], top[1], p[0], p[1], 'rgba(20,25,10,0.18)', 0.7);
    const q = tussen([cx - 19, voet + 1], [cx, voet + 10.5], deel);
    lijn(ctx, top[0], top[1], q[0], q[1], 'rgba(20,25,10,0.22)', 0.7);
  }
  for (let i = 0; i < 7; i++) {
    const p = tussen(tussen([cx, voet + 10.5], [cx + 19, voet + 1], toeval()), top, toeval() * 0.8);
    ovaal(ctx, p[0], p[1], 2 + toeval() * 3, 1.2 + toeval() * 1.4, toeval() < 0.5 ? 'rgba(40,30,10,0.14)' : 'rgba(255,250,210,0.1)');
  }
  // Een bruine huid over de bovenkant
  vlak(ctx, [top, [cx - 6.5, voet - 20], [cx - 2, voet - 15], [cx + 3, voet - 17], [cx + 7.5, voet - 21]], huid);
  vlak(ctx, [top, [cx + 7.5, voet - 21], [cx + 3, voet - 17], [cx + 1, voet - 24]], tint(huid, 0.18));
  // Ingang met een opgerolde flap
  vlak(ctx, [[cx + 4.5, voet + 7.6], [cx + 11.5, voet + 4.2], [cx + 7.6, voet - 11]], '#1c1710');
  vlak(ctx, [[cx + 4.5, voet + 7.6], [cx + 6, voet + 6.9], [cx + 7.6, voet - 11], [cx + 6.6, voet - 9]], tint(doekKleur, 0.1));
  // De uiteinden van twee palen steken als een V boven de punt uit
  lijn(ctx, cx, top[1] + 2, cx - 3.2, top[1] - 7, '#4a3624', 1.5);
  lijn(ctx, cx, top[1] + 2, cx + 3.2, top[1] - 7, '#4a3624', 1.5);
  // Gewei boven de ingang, aan een paaltje
  const gx = cx + 17;
  const gy = voet + 2;
  lijn(ctx, gx, gy, gx, gy - 17, '#4a3624', 1.3);
  ctx.strokeStyle = '#d9cfb5';
  ctx.lineWidth = 1.1;
  for (const z of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(gx, gy - 15);
    ctx.quadraticCurveTo(gx + z * 5, gy - 17, gx + z * 5.5, gy - 23);
    ctx.moveTo(gx + z * 3.2, gy - 17.2);
    ctx.lineTo(gx + z * 3, gy - 21.5);
    ctx.stroke();
  }
  ovaal(ctx, gx, gy - 14.5, 2, 2.4, '#8a6a4a');
  // Een rek met een gedroogde huid links van de tent
  const rx = cx - 20;
  const ry = voet + 4;
  lijn(ctx, rx - 5, ry, rx - 5, ry - 13, '#4a3624', 1.2);
  lijn(ctx, rx + 5, ry + 1, rx + 5, ry - 12, '#4a3624', 1.2);
  lijn(ctx, rx - 6, ry - 12.5, rx + 6, ry - 11.5, '#4a3624', 1.3);
  vlak(ctx, [[rx - 4, ry - 12], [rx + 4, ry - 11.2], [rx + 3, ry - 3], [rx, ry - 4.6], [rx - 3.4, ry - 3.4]], '#a07a50');
  vlak(ctx, [[rx + 1, ry - 11.6], [rx + 4, ry - 11.2], [rx + 3, ry - 3], [rx + 1.5, ry - 3.8]], 'rgba(255,240,200,0.18)');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een kampvuur: een kring stenen, kruislings gelegde stammen en vlammen. Boven de driepoot
// met een ketel stijgt rook op (de tekenlaag leest `rook`).
export function tekenKampvuur(naam, def) {
  const b = TB;
  const h = 56;
  const { doek, ctx } = nieuwDoek(b, h);
  const toeval = toevalVoor(naam);
  const cx = b / 2;
  const cy = h - HH - 2;
  // Zwartgeblakerde aarde met een lichte gloed
  ovaal(ctx, cx, cy + 1, 17, 8, 'rgba(25,18,10,0.55)');
  ovaal(ctx, cx, cy, 10, 5, 'rgba(255,150,50,0.22)');
  // Kring van stenen
  for (let i = 0; i < 11; i++) {
    const hoek = (i / 11) * Math.PI * 2;
    const x = cx + Math.cos(hoek) * 11.5;
    const y = cy + 1 + Math.sin(hoek) * 5.6;
    ovaal(ctx, x, y, 2.6, 1.8, i % 2 ? '#8e8a82' : '#a7a298');
    ovaal(ctx, x, y - 0.7, 1.8, 0.9, 'rgba(255,255,255,0.18)');
  }
  // Stammen
  lijn(ctx, cx - 8, cy + 3, cx + 7, cy - 2.5, '#4a3320', 3);
  lijn(ctx, cx + 8, cy + 2.5, cx - 6, cy - 3, '#5a4028', 3);
  lijn(ctx, cx - 8, cy + 3, cx + 7, cy - 2.5, 'rgba(255,170,70,0.25)', 1);
  // Driepoot met ketel
  lijn(ctx, cx - 9, cy + 4, cx, cy - 19, '#3a2a1c', 1.3);
  lijn(ctx, cx + 9, cy + 4, cx, cy - 19, '#3a2a1c', 1.3);
  lijn(ctx, cx + 0.5, cy - 2, cx, cy - 19, '#3a2a1c', 1.3);
  lijn(ctx, cx, cy - 18, cx, cy - 11, '#2a221c', 0.9);
  vlak(ctx, [[cx - 4.5, cy - 11], [cx + 4.5, cy - 11], [cx + 3.4, cy - 5.5], [cx - 3.4, cy - 5.5]], '#34312f');
  ovaal(ctx, cx, cy - 11, 4.5, 1.5, '#1d1b1a');
  ovaal(ctx, cx, cy - 11, 3.4, 0.9, '#6b8a4a');
  // Vlammen: drie tongen, van donkerrood naar geel
  const vlam = (x, y, br, ho, kleur) => {
    ctx.fillStyle = kleur;
    ctx.beginPath();
    ctx.moveTo(x - br, y);
    ctx.quadraticCurveTo(x - br * 0.8, y - ho * 0.55, x + (toeval() - 0.5) * 2, y - ho);
    ctx.quadraticCurveTo(x + br * 0.9, y - ho * 0.5, x + br, y);
    ctx.closePath();
    ctx.fill();
  };
  vlam(cx - 2.5, cy + 0.5, 3.4, 9, '#c8421c');
  vlam(cx + 2.5, cy + 0.5, 3.2, 8, '#d9561e');
  vlam(cx, cy + 0.5, 3.2, 12, '#f08a28');
  vlam(cx, cy + 0.5, 1.9, 7.5, '#ffd24a');
  vlam(cx, cy + 0.5, 0.9, 4, '#fff3b0');
  return { beeld: doek, b, h, ax: cx, ay: h - 2, rook: [0, cy - 19 - (h - 2)] };
}

// --- Werkplaatsdecor van level 6 (De Reuzenrug): houtkraan, werkbank, houtstapel, ramgeraamte ---
const HOUT_LICHT = '#a07a4c';
const HOUT_MID = '#7f6040';
const HOUT_DONKER = '#4a3624';

// Een houten balk als smalle doos tussen twee punten (met een lichte bovenrand).
function balk(ctx, x1, y1, x2, y2, dikte, kleur = HOUT_MID) {
  lijn(ctx, x1, y1, x2, y2, HOUT_DONKER, dikte + 1.2);
  lijn(ctx, x1, y1, x2, y2, kleur, dikte);
  lijn(ctx, x1, y1 - dikte * 0.25, x2, y2 - dikte * 0.25, 'rgba(255,235,190,0.22)', Math.max(0.5, dikte * 0.3));
}

// Een houtkraan: een voetplank, twee masten, een giek met touw en een balk die omhoog hangt.
export function tekenKraan(naam, def) {
  const b = TB;
  const h = 118;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 2, 20, 9, 'rgba(0,0,0,0.26)');
  // Plankenvloer
  vlak(ctx, [[cx, voet - 9], [cx + 18, voet], [cx, voet + 9], [cx - 18, voet]], HOUT_MID);
  lijn(ctx, cx - 9, voet - 4.5, cx + 9, voet + 4.5, 'rgba(0,0,0,0.25)', 0.7);
  lijn(ctx, cx - 9, voet + 4.5, cx + 9, voet - 4.5, 'rgba(0,0,0,0.25)', 0.7);
  // Tegengewicht: een kist met stenen links
  vlak(ctx, [[cx - 17, voet - 6], [cx - 8, voet - 1], [cx - 8, voet - 11], [cx - 17, voet - 16]], '#6d5436');
  vlak(ctx, [[cx - 8, voet - 1], [cx - 1, voet - 5], [cx - 1, voet - 15], [cx - 8, voet - 11]], '#58422a');
  ovaal(ctx, cx - 10, voet - 17, 2.6, 1.6, '#8e8a82');
  ovaal(ctx, cx - 14, voet - 18, 2.2, 1.4, '#a7a298');
  // Twee masten die naar elkaar toe lopen, met dwarsbalken
  balk(ctx, cx - 4, voet - 2, cx + 1, voet - 82, 3.2);
  balk(ctx, cx + 6, voet + 1, cx + 3, voet - 82, 3.2);
  balk(ctx, cx - 3, voet - 26, cx + 6, voet - 22, 1.8);
  balk(ctx, cx - 1, voet - 52, cx + 5, voet - 48, 1.8);
  // Giek naar rechts-boven met een steunbalk
  balk(ctx, cx + 1, voet - 80, cx + 32, voet - 58, 3);
  balk(ctx, cx + 2, voet - 40, cx + 25, voet - 63, 1.8);
  balk(ctx, cx + 1, voet - 80, cx - 14, voet - 70, 2.2);
  // Katrol op de top en een winde met een wiel
  ovaal(ctx, cx + 31, voet - 58, 2.8, 2.8, '#2f2a26');
  ovaal(ctx, cx + 31, voet - 58, 1.2, 1.2, '#8e8a82');
  ovaal(ctx, cx + 7, voet - 16, 4.2, 4.2, HOUT_DONKER);
  ovaal(ctx, cx + 7, voet - 16, 3, 3, HOUT_LICHT);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    lijn(ctx, cx + 7 - Math.cos(a) * 3.6, voet - 16 - Math.sin(a) * 3.6, cx + 7 + Math.cos(a) * 3.6, voet - 16 + Math.sin(a) * 3.6, HOUT_DONKER, 0.8);
  }
  // Touw van de winde langs de mast, over de katrol en omlaag naar de balk
  lijn(ctx, cx + 7, voet - 19, cx + 4, voet - 80, '#c9b98a', 0.9);
  lijn(ctx, cx + 4, voet - 80, cx + 31, voet - 61, '#c9b98a', 0.9);
  lijn(ctx, cx + 31, voet - 56, cx + 31, voet - 34, '#c9b98a', 0.9);
  // Haak en een half omhooggetrokken stam
  lijn(ctx, cx + 31, voet - 34, cx + 31, voet - 31, '#2f2a26', 1.4);
  balk(ctx, cx + 20, voet - 28, cx + 42, voet - 40, 4.2, '#8a6a44');
  ovaal(ctx, cx + 42.5, voet - 40.5, 2.1, 2.6, '#c9a56a');
  lijn(ctx, cx + 24, voet - 30, cx + 31, voet - 34, '#c9b98a', 0.8);
  lijn(ctx, cx + 38, voet - 37, cx + 31, voet - 34, '#c9b98a', 0.8);
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// De hamervlag van Lambrecht: een hoge paal met een rood banier waar een gouden hamer op staat.
export function tekenHamervlag(naam, def) {
  const b = TB;
  const h = 92;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 1, 9, 4, 'rgba(0,0,0,0.26)');
  // steenhoop als voet
  ovaal(ctx, cx - 3, voet - 1, 4, 2.6, '#8e8a82');
  ovaal(ctx, cx + 3, voet, 4, 2.4, '#a7a298');
  ovaal(ctx, cx, voet - 3, 3.6, 2.2, '#b3aea3');
  // paal
  balk(ctx, cx, voet - 3, cx, voet - 78, 2.4, '#6b4a2b');
  ovaal(ctx, cx, voet - 79, 2, 2, '#e2b53c');
  // banier: hangt aan een dwarsbalk, met puntige onderkant
  lijn(ctx, cx - 12, voet - 70, cx + 12, voet - 70, '#4a3624', 1.6);
  vlak(ctx, [[cx - 11, voet - 69], [cx + 11, voet - 69], [cx + 11, voet - 36], [cx, voet - 28], [cx - 11, voet - 36]], '#a8332a');
  vlak(ctx, [[cx, voet - 69], [cx + 11, voet - 69], [cx + 11, voet - 36], [cx, voet - 28]], 'rgba(0,0,0,0.16)');
  lijn(ctx, cx - 10, voet - 68, cx - 10, voet - 37, '#e2b53c', 0.9);
  lijn(ctx, cx + 10, voet - 68, cx + 10, voet - 37, '#e2b53c', 0.9);
  // gouden hamer
  balk(ctx, cx, voet - 44, cx, voet - 62, 2.4, '#e2b53c');
  vlak(ctx, [[cx - 7, voet - 66], [cx + 7, voet - 66], [cx + 7, voet - 58], [cx - 7, voet - 58]], '#f0cb62');
  vlak(ctx, [[cx - 7, voet - 66], [cx + 7, voet - 66], [cx + 7, voet - 63], [cx - 7, voet - 63]], 'rgba(255,255,255,0.3)');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een steiger tegen een muur: twee verdiepingen planken op palen, met een ladder, een emmer en een bundel planken.
export function tekenSteiger(naam, def) {
  const b = TB;
  const h = 96;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 2, 20, 8, 'rgba(0,0,0,0.26)');
  const L = [cx - 17, voet], F = [cx, voet + 8], R = [cx + 17, voet], K = [cx, voet - 8];
  const hoog = 58;
  // achterpalen
  balk(ctx, K[0], K[1], K[0], K[1] - hoog, 2.2, HOUT_DONKER);
  // planken per verdieping
  for (const z of [26, 50]) {
    vlak(ctx, [[L[0], L[1] - z], [F[0], F[1] - z], [R[0], R[1] - z], [K[0], K[1] - z]], HOUT_LICHT);
    lijn(ctx, L[0], L[1] - z, F[0], F[1] - z, HOUT_DONKER, 0.8);
    lijn(ctx, F[0], F[1] - z, R[0], R[1] - z, HOUT_DONKER, 0.8);
    for (let t = 0.25; t < 1; t += 0.25) lijn(ctx, L[0] + (K[0] - L[0]) * t, L[1] - z + (K[1] - L[1]) * t, F[0] + (R[0] - F[0]) * t, F[1] - z + (R[1] - F[1]) * t, 'rgba(0,0,0,0.25)', 0.6);
  }
  // voorpalen en kruisverbindingen
  balk(ctx, L[0], L[1], L[0], L[1] - hoog, 2.6);
  balk(ctx, F[0], F[1], F[0], F[1] - hoog, 2.8);
  balk(ctx, R[0], R[1], R[0], R[1] - hoog, 2.6);
  balk(ctx, L[0], L[1] - 2, F[0], F[1] - 26, 1.6, HOUT_DONKER);
  balk(ctx, F[0], F[1] - 2, R[0], R[1] - 26, 1.6, HOUT_DONKER);
  balk(ctx, L[0], L[1] - 28, F[0], F[1] - 50, 1.6, HOUT_DONKER);
  balk(ctx, F[0], F[1] - 28, R[0], R[1] - 50, 1.6, HOUT_DONKER);
  // ladder langs de voorpaal
  const lx = F[0] + 4;
  balk(ctx, lx - 2, F[1] - 2, lx + 1, F[1] - 52, 1.2, HOUT_DONKER);
  balk(ctx, lx + 3, F[1] - 3, lx + 6, F[1] - 53, 1.2, HOUT_DONKER);
  for (let i = 1; i < 8; i++) lijn(ctx, lx - 1.6 + i * 0.4, F[1] - i * 6.4, lx + 3.6 + i * 0.4, F[1] - i * 6.4 - 0.5, HOUT_MID, 0.9);
  // emmer en bundel planken
  vlak(ctx, [[cx - 12, voet - 20], [cx - 6, voet - 18], [cx - 7, voet - 12], [cx - 12, voet - 13]], '#5d4a35');
  lijn(ctx, cx - 12, voet - 20, cx - 6, voet - 18, '#2f2a26', 0.8);
  vlak(ctx, [[cx + 4, voet - 48], [cx + 14, voet - 44], [cx + 14, voet - 41], [cx + 4, voet - 45]], '#b58c58');
  vlak(ctx, [[cx + 4, voet - 45], [cx + 14, voet - 41], [cx + 14, voet - 39], [cx + 4, voet - 43]], '#8a6a44');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een werkbank met een stam die wordt gezaagd, een zaag, een hamer en een berg zaagsel.
export function tekenWerkbank(naam, def) {
  const b = TB;
  const h = 50;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 2, 19, 8, 'rgba(0,0,0,0.24)');
  // Zaagsel op de grond
  ovaal(ctx, cx + 10, voet + 4, 7, 2.6, '#c9b07a');
  ovaal(ctx, cx + 12, voet + 3, 3.5, 1.4, '#ddc592');
  // Poten
  for (const [px, py] of [[-12, -1], [0, 6], [12, -1], [0, -8]]) balk(ctx, cx + px, voet + py, cx + px, voet + py - 11, 2.4, HOUT_DONKER);
  // Blad van de bank
  vlak(ctx, [[cx, voet - 20], [cx + 17, voet - 11], [cx, voet - 2], [cx - 17, voet - 11]], '#b08a58');
  vlak(ctx, [[cx - 17, voet - 11], [cx, voet - 2], [cx, voet + 0.5], [cx - 17, voet - 8.5]], '#7a5a38');
  vlak(ctx, [[cx, voet - 2], [cx + 17, voet - 11], [cx + 17, voet - 8.5], [cx, voet + 0.5]], '#664a2e');
  lijn(ctx, cx - 8, voet - 15.5, cx + 8, voet - 6.5, 'rgba(0,0,0,0.18)', 0.6);
  // Een stam op de bank, half doorgezaagd
  balk(ctx, cx - 10, voet - 9, cx + 9, voet - 19, 4.6, '#8a6a44');
  ovaal(ctx, cx + 9.4, voet - 19.4, 2.2, 2.7, '#c9a56a');
  lijn(ctx, cx - 1, voet - 14.5, cx - 1, voet - 11.5, 'rgba(30,20,10,0.55)', 1.2);
  // Een zaag die in de sleuf staat
  lijn(ctx, cx - 3, voet - 22, cx + 5, voet - 14.5, '#b9bcc2', 1.6);
  lijn(ctx, cx - 4, voet - 24, cx - 6, voet - 20, HOUT_DONKER, 1.6);
  // Hamer en planken
  lijn(ctx, cx + 11, voet - 9.5, cx + 15, voet - 12, HOUT_DONKER, 1.2);
  vlak(ctx, [[cx + 13, voet - 14], [cx + 17, voet - 12], [cx + 16, voet - 10.5], [cx + 12, voet - 12.5]], '#5a5e66');
  balk(ctx, cx - 14, voet - 3, cx - 22, voet - 24, 2, '#c4a06a');
  balk(ctx, cx - 11, voet - 1, cx - 19, voet - 22, 2, '#b08a58');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een stapel gezaagde stammen met daarnaast een stapeltje planken.
export function tekenHoutstapel(naam, def) {
  const b = TB;
  const h = 46;
  const { doek, ctx } = nieuwDoek(b, h);
  const toeval = toevalVoor(naam);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 3, 21, 8.5, 'rgba(0,0,0,0.24)');
  // Stammen in een driehoek (kopse kant naar rechtsonder): rij van onder naar boven
  const stam = (x, y, kleur) => {
    vlak(ctx, [[x - 11, y - 5.5], [x, y], [x, y - 5], [x - 11, y - 10.5]], kleur);
    ovaal(ctx, x, y - 2.6, 2.7, 3.2, '#d2ae72');
    ovaal(ctx, x, y - 2.6, 1.6, 2, '#b78f54');
    ovaal(ctx, x, y - 2.6, 0.6, 0.8, '#8d6a3c');
  };
  const kleuren = ['#7a5a38', '#8a6a44', '#6f5030'];
  let n = 0;
  for (let rij = 0; rij < 3; rij++) {
    for (let i = 0; i < 4 - rij; i++) stam(cx - 2 + i * 6.2 + rij * 3.1 - 8, voet + 3 - rij * 5.4 - i * 3, kleuren[(n++ + Math.floor(toeval() * 3)) % 3]);
  }
  // Planken, netjes gestapeld rechts
  for (let i = 0; i < 4; i++) {
    vlak(ctx, [[cx + 8, voet + 1 - i * 2.2], [cx + 21, voet - 5.5 - i * 2.2], [cx + 21, voet - 4 - i * 2.2], [cx + 8, voet + 2.5 - i * 2.2]], i % 2 ? '#c9a56a' : '#b68f5a');
  }
  vlak(ctx, [[cx + 8, voet + 2.5 - 8.8], [cx + 21, voet - 4 - 8.8], [cx + 15, voet - 8.2 - 8.8 + 4], [cx + 2, voet - 1.7 - 8.8 + 2.4]], '#d6b47a');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Een half gebouwde stormram op schragen: alleen de ribben van het dak, een stam eronder, planken ernaast.
export function tekenRamgeraamte(naam, def) {
  const b = TB;
  const h = 70;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx, voet + 3, 21, 8.5, 'rgba(0,0,0,0.26)');
  // Twee wielen
  for (const wx of [-13, 11]) {
    ovaal(ctx, cx + wx, voet + 3 - (wx > 0 ? 6 : -1), 5, 5.6, '#2f2a26');
    ovaal(ctx, cx + wx, voet + 3 - (wx > 0 ? 6 : -1), 3.4, 4, '#6f5030');
    ovaal(ctx, cx + wx, voet + 3 - (wx > 0 ? 6 : -1), 1.1, 1.3, '#2f2a26');
  }
  // Onderstel
  balk(ctx, cx - 14, voet - 1, cx + 10, voet - 12, 3);
  balk(ctx, cx - 8, voet + 3, cx + 16, voet - 8, 3);
  // De ramstam, hangend aan ketens
  balk(ctx, cx - 17, voet - 12, cx + 15, voet - 26, 5.4, '#7a5a38');
  vlak(ctx, [[cx + 15, voet - 28.5], [cx + 19, voet - 26.5], [cx + 19, voet - 22.5], [cx + 15, voet - 24]], '#5a5e66');
  // Ribben van het dak (nog zonder planken)
  for (const dx of [-12, -4, 4, 12]) {
    const x = cx + dx;
    const y = voet - 8 - (dx + 12) * 0.28;
    balk(ctx, x - 7, y - 5, x, y - 30, 1.8);
    balk(ctx, x, y - 30, x + 7, y - 6.5, 1.8);
    lijn(ctx, x - 5.5, y - 5.5, x - 5.5, y - 17, '#c9b98a', 0.6);
    lijn(ctx, x + 5.5, y - 7, x + 5.5, y - 18, '#c9b98a', 0.6);
  }
  // Nokbalk en een paar planken die al zijn vastgespijkerd
  balk(ctx, cx - 12, voet - 38, cx + 12, voet - 42, 2.2);
  vlak(ctx, [[cx - 12, voet - 38], [cx - 5, voet - 17.5], [cx - 4, voet - 20], [cx - 11, voet - 40]], '#b68f5a');
  vlak(ctx, [[cx - 4, voet - 36.5], [cx + 2, voet - 17], [cx + 3, voet - 19.5], [cx - 3, voet - 38.5]], '#c9a56a');
  // Planken naast het onderstel
  balk(ctx, cx + 14, voet + 3, cx + 24, voet - 4, 2, '#c4a06a');
  balk(ctx, cx + 12, voet + 5, cx + 22, voet - 2, 2, '#b08a58');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Eén tegel van de commandotent van Brandt: een hoge paviljoentent op houten palen.
// Zelfde maten en vensters als de burcht, zodat soldaten er net zo op klimmen; het dak is
// strak gespannen doek met een franje van wimpels in plaats van kantelen.
function kampBurchtTegel(naam, def, masker) {
  const H = def.hoogte;
  const metBanier = !!def.banier;
  const b = TB + 2;
  const h = TH + H + 14 + (metBanier ? 84 : 0);
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const top = cy - H;
  const toeval = toevalVoor(naam + masker);
  const doekKleur = def.kleur;
  const band = def.accent || '#3f5a35';
  const hb = HB + 1;
  const hh = HH + 0.5;
  const L = [cx - hb, cy];
  const R = [cx + hb, cy];
  const B = [cx, cy + hh];
  const T = [cx, cy - hh];
  const op = ([x, y], hoog = H) => [x, y - hoog];
  const palen = '#4a3624';

  // Twee vlakken doek met naden en een donkere band onder de rand
  const wand = (P, Q, kleur, licht) => {
    vlak(ctx, [op(P), op(Q), Q, P], kleur);
    ctx.save();
    omtrek(ctx, [op(P), op(Q), Q, P]);
    ctx.clip();
    // Om en om een donkerder paneel: gestreept paviljoendoek
    for (let k = 0; k < 8; k += 2) {
      const a = tussen(P, Q, k / 8);
      const z = tussen(P, Q, (k + 1) / 8);
      vlak(ctx, [op(a), op(z), z, a], licht ? 'rgba(90,75,30,0.2)' : 'rgba(40,30,10,0.2)');
    }
    for (let deel = 0.125; deel < 1; deel += 0.125) {
      const a = tussen(P, Q, deel);
      lijn(ctx, a[0], a[1] - H, a[0], a[1], 'rgba(40,30,10,0.22)', 0.8);
    }
    for (let i = 0; i < 9; i++) {
      const a = tussen(tussen(P, Q, toeval()), op(tussen(P, Q, toeval())), toeval());
      ovaal(ctx, a[0], a[1], 3 + toeval() * 5, 1.4 + toeval() * 2, toeval() < 0.5 ? 'rgba(60,40,10,0.1)' : 'rgba(255,250,215,0.1)');
    }
    // Een brede band in de kleur van het kamp, onder de franje
    const o1 = tussen(op(P), P, 0.1);
    const o2 = tussen(op(Q), Q, 0.1);
    const o3 = tussen(op(P), P, 0.24);
    const o4 = tussen(op(Q), Q, 0.24);
    vlak(ctx, [o1, o2, o4, o3], licht ? band : tint(band, -0.3));
    // Touwen schuin over het doek
    for (const deel of [0.2, 0.5, 0.8]) {
      const a = tussen(P, Q, deel);
      lijn(ctx, a[0], a[1] - H * 0.76, a[0] + (Q[0] - P[0]) * 0.06, a[1] - H * 0.02, 'rgba(70,50,25,0.4)', 0.6);
    }
    ctx.restore();
  };
  wand(L, B, tint(doekKleur, -0.3), false);
  wand(B, R, tint(doekKleur, -0.02), true);
  // Houten palen op de hoeken en in het midden van de voorkant
  const paal = (P, bijna) => blok(ctx, P[0] - 1.4, P[1] - H - 1, 2.8, H + (bijna ? 1.5 : 2), palen);
  paal(B, true);
  if (!(masker & 4)) paal(L, false);
  if (!(masker & 2)) paal(R, false);
  lijn(ctx, B[0] - 0.5, B[1] - H, B[0] - 0.5, B[1], 'rgba(255,230,180,0.25)', 0.7);

  // Het dak: strak gespannen doek, met naden naar het midden
  const boven = [op(T), op(R), op(B), op(L)];
  vlak(ctx, boven, tint(doekKleur, 0.14));
  ctx.save();
  omtrek(ctx, boven);
  ctx.clip();
  for (const deel of [0.2, 0.4, 0.6, 0.8]) {
    const a = tussen(op(T), op(R), deel);
    const z = tussen(op(L), op(B), deel);
    lijn(ctx, a[0], a[1], z[0], z[1], 'rgba(60,45,20,0.14)', 0.6);
  }
  for (let i = 0; i < 6; i++) ovaal(ctx, cx + (toeval() - 0.5) * hb * 1.4, top + (toeval() - 0.5) * hh * 1.2, 3 + toeval() * 4, 1.4 + toeval() * 2, 'rgba(60,45,20,0.08)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,250,225,0.4)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(L[0], L[1] - H);
  ctx.lineTo(B[0], B[1] - H);
  ctx.lineTo(R[0], R[1] - H);
  ctx.stroke();

  // Franje van driehoekige wimpels langs de vrije randen van het dak
  const franje = (P, Q, licht) => {
    const n = 4;
    for (let k = 0; k < n; k++) {
      const a = tussen(op(P), op(Q), k / n);
      const z = tussen(op(P), op(Q), (k + 1) / n);
      const m = tussen(a, z, 0.5);
      vlak(ctx, [a, z, [m[0], m[1] + 6]], (k % 2 ? tint(band, licht ? 0 : -0.3) : tint('#c9bd94', licht ? 0.05 : -0.28)));
    }
  };
  if (!(masker & 4)) franje(L, B, false);
  if (!(masker & 2)) franje(B, R, true);

  // De deur: een opgerolde tentflap met een donkere opening
  if (masker === 13) {
    const dh = Math.min(1, H / 56);   // een lager paviljoen krijgt een lagere deur
    const op2 = (deel, hoog) => [B[0] + (R[0] - B[0]) * deel, B[1] + (R[1] - B[1]) * deel - hoog * dh];
    ctx.beginPath();
    ctx.moveTo(...op2(0.28, 0));
    ctx.lineTo(...op2(0.36, 22));
    ctx.lineTo(...op2(0.5, 30));
    ctx.lineTo(...op2(0.64, 22));
    ctx.lineTo(...op2(0.72, 0));
    ctx.closePath();
    ctx.fillStyle = '#1c1710';
    ctx.fill();
    // Twee flappen, opzij opgebonden
    vlak(ctx, [op2(0.24, 0), op2(0.34, 0), op2(0.4, 24), op2(0.3, 30), op2(0.27, 20)], tint(doekKleur, -0.12));
    vlak(ctx, [op2(0.66, 0), op2(0.76, 0), op2(0.73, 20), op2(0.7, 30), op2(0.6, 24)], tint(doekKleur, 0.04));
    lijn(ctx, ...op2(0.5, 30), ...op2(0.5, 5), 'rgba(255,170,70,0.18)', 3);
    ovaal(ctx, ...op2(0.5, 3), 3, 1.3, 'rgba(255,170,70,0.28)');
    lijn(ctx, ...op2(0.27, 18), ...op2(0.33, 16), '#6a4a28', 1);
    lijn(ctx, ...op2(0.73, 18), ...op2(0.67, 16), '#6a4a28', 1);
  }

  if (metBanier) {
    // Het paviljoen: een tweede laag met een puntdak van doek, daarop de banier.
    const hoog = Math.round(H * 0.3);
    const kop = [cx, top];
    const bT = [cx, top - 10.5];
    const bR = [cx + 21, top];
    const bB = [cx, top + 10.5];
    const bL = [cx - 21, top];
    const o = ([x, y]) => [x, y - hoog];
    vlak(ctx, [o(bL), o(bB), bB, bL], tint(doekKleur, -0.28));
    vlak(ctx, [o(bB), o(bR), bR, bB], tint(doekKleur, 0.0));
    vlak(ctx, [tussen(o(bL), bL, 0.7), tussen(o(bB), bB, 0.7), tussen(o(bB), bB, 0.4), tussen(o(bL), bL, 0.4)], tint(band, -0.3));
    vlak(ctx, [tussen(o(bB), bB, 0.7), tussen(o(bR), bR, 0.7), tussen(o(bR), bR, 0.4), tussen(o(bB), bB, 0.4)], band);
    blok(ctx, bB[0] - 1.1, bB[1] - hoog, 2.2, hoog + 1, palen);
    // Puntdak
    const punt = [cx, top - hoog - Math.round(H * 0.32)];
    vlak(ctx, [o(bL), o(bB), punt], tint(doekKleur, -0.26));
    vlak(ctx, [o(bB), o(bR), punt], tint(doekKleur, 0.08));
    for (const deel of [0.33, 0.66]) {
      lijn(ctx, ...punt, ...tussen(o(bB), o(bR), deel), 'rgba(60,45,20,0.2)', 0.7);
      lijn(ctx, ...punt, ...tussen(o(bL), o(bB), deel), 'rgba(40,30,10,0.26)', 0.7);
    }
    // Wimpels langs de dakrand
    for (const [P, Q, licht] of [[o(bL), o(bB), false], [o(bB), o(bR), true]]) {
      for (let k = 0; k < 4; k++) {
        const a = tussen(P, Q, k / 4);
        const z = tussen(P, Q, (k + 1) / 4);
        const m = tussen(a, z, 0.5);
        vlak(ctx, [a, z, [m[0], m[1] + 5]], k % 2 ? tint(band, licht ? 0 : -0.3) : tint('#c9bd94', licht ? 0.05 : -0.28));
      }
    }
    // Vlaggenstok met de banier van rood
    const dak = punt[1];
    blok(ctx, cx - 1, dak - 26, 2, 27, palen);
    const vlag = [[cx + 1, dak - 30], [cx + 23, dak - 27], [cx + 17, dak - 22.5], [cx + 23, dak - 18], [cx + 1, dak - 15]];
    vlak(ctx, vlag, def.banier);
    vlak(ctx, [[cx + 1, dak - 25], [cx + 19.4, dak - 23.7], [cx + 18.4, dak - 21.3], [cx + 1, dak - 20.4]], '#efe6c8');
    vlak(ctx, [[cx + 1, dak - 30], [cx + 23, dak - 27], [cx + 21, dak - 25.6], [cx + 1, dak - 27.6]], 'rgba(255,255,255,0.18)');
    ovaal(ctx, cx, dak - 30.5, 1.8, 1.8, '#d8b24a');
    void kop;
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenKampBurcht(naam, def) {
  return { kies: 'masker', varianten: Array.from({ length: 16 }, (_, masker) => kampBurchtTegel(naam, def, masker)) };
}

// Eén tegel van het houten podium van Brandts commandotent: een laag plankenvloer van 3 bij 3 tegels,
// waar soldaten op kunnen klimmen. De tent zelf staat op de middelste tegel (kampBurchtTegel).
function kampVloerTegel(naam, def, masker) {
  const H = def.hoogte;
  const b = TB + 2;
  const h = TH + H + 14;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam + masker);
  const hout = def.vloer || '#8f6d47';
  const hb = HB + 1;
  const hh = HH + 0.5;
  const L = [cx - hb, cy];
  const R = [cx + hb, cy];
  const B = [cx, cy + hh];
  const T = [cx, cy - hh];
  const op = ([x, y]) => [x, y - H];
  vlak(ctx, [op(L), op(B), B, L], tint(hout, -0.32));
  vlak(ctx, [op(B), op(R), R, B], tint(hout, -0.08));
  const boven = [op(T), op(R), op(B), op(L)];
  vlak(ctx, boven, tint(hout, 0.1));
  ctx.save();
  omtrek(ctx, boven);
  ctx.clip();
  for (let deel = 0.125; deel < 1; deel += 0.125) {
    const a = tussen(op(T), op(R), deel);
    const z = tussen(op(L), op(B), deel);
    lijn(ctx, a[0], a[1], z[0], z[1], 'rgba(40,25,10,0.28)', 0.6);
  }
  for (let i = 0; i < 5; i++) ovaal(ctx, cx + (toeval() - 0.5) * hb * 1.4, cy - H + (toeval() - 0.5) * hh * 1.2, 3 + toeval() * 4, 1.4 + toeval() * 2, 'rgba(255,240,200,0.08)');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(L[0], L[1] - H);
  ctx.lineTo(B[0], B[1] - H);
  ctx.lineTo(R[0], R[1] - H);
  ctx.stroke();
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

export function tekenKampVloer(naam, def) {
  return { kies: 'masker', varianten: Array.from({ length: 16 }, (_, masker) => kampVloerTegel(naam, def, masker)) };
}

// Een stukje begraafplaats (level 10, bij de kerk): op elke tegel twee of drie graven,
// grafstenen met een ronde top, houten en stenen kruisen, een verzakte grafheuvel en
// hier en daar een kaarsje of verdorde bloemen. Vier varianten, zodat een veld graven
// niet op een herhaald patroon lijkt.
export function tekenGraf(naam, def) {
  const ROOSTER = [
    [['steen', -12, -2], ['kruis', 6, -6], ['heuvel', 4, 5]],
    [['kruis', -10, -4], ['steen', 9, -1], ['hout', -2, 6]],
    [['steen', -6, -6], ['steen', 10, 2], ['heuvel', -10, 5]],
    [['hout', 8, -5], ['kruis', -9, 1], ['steen', 2, 6]],
  ];
  return {
    kies: 'toeval',
    varianten: ROOSTER.map((graven, v) => {
      const b = TB;
      const h = 48;
      const { doek, ctx } = nieuwDoek(b, h);
      const toeval = toevalVoor(naam + 'graf' + v);
      const cx = b / 2;
      const cy = h - HH;
      const steen = def.kleur || '#8d8a86';
      // Van achter naar voren tekenen
      for (const [soort, dx, dy] of [...graven].sort((a, c) => a[2] - c[2])) {
        const x = cx + dx;
        const y = cy + dy;
        // Het graf zelf: een rechthoek van aarde in isometrische stand
        vlak(ctx, [[x - 5, y + 1], [x + 1, y - 2], [x + 8, y + 1.5], [x + 2, y + 4.5]], 'rgba(70,58,48,0.55)');
        if (soort === 'heuvel') {
          ovaal(ctx, x + 1.5, y + 1, 6.5, 2.8, '#5e5044');
          ovaal(ctx, x + 1, y + 0.3, 5, 1.8, '#6e6052');
          lijn(ctx, x - 3, y - 4, x - 3, y + 1, '#4a3a2a', 1.2);
          lijn(ctx, x - 4.6, y - 2.6, x - 1.4, y - 2.6, '#4a3a2a', 1.2);
          continue;
        }
        ovaal(ctx, x + 1.5, y + 1, 4.5, 1.6, 'rgba(0,0,0,0.25)');
        if (soort === 'steen') {
          const hoog = 7 + toeval() * 3;
          const scheef = (toeval() - 0.5) * 0.18;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(scheef);
          ctx.fillStyle = tint(steen, -0.25);
          ctx.beginPath();
          ctx.moveTo(-3.2, 0);
          ctx.lineTo(-3.2, -hoog + 3);
          ctx.arc(0, -hoog + 3, 3.2, Math.PI, 0);
          ctx.lineTo(3.2, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = steen;
          ctx.beginPath();
          ctx.moveTo(-2.2, 0);
          ctx.lineTo(-2.2, -hoog + 3);
          ctx.arc(0.2, -hoog + 3, 2.4, Math.PI, 0);
          ctx.lineTo(2.6, 0);
          ctx.closePath();
          ctx.fill();
          lijn(ctx, -1, -hoog + 3.5, 1.6, -hoog + 3.5, 'rgba(0,0,0,0.35)', 0.6);
          lijn(ctx, -1, -hoog + 5, 1.6, -hoog + 5, 'rgba(0,0,0,0.3)', 0.6);
          ovaal(ctx, -1.6, -1, 1.6, 0.9, 'rgba(70,96,50,0.6)');   // mos aan de voet
          ctx.restore();
        } else {
          const houten = soort === 'hout';
          const k = houten ? '#5d4430' : tint(steen, -0.1);
          const hoog = houten ? 9 : 11;
          blok(ctx, x - 0.9, y - hoog, 1.8, hoog, k);
          blok(ctx, x - 3.6, y - hoog + 2.6, 7.2, 1.7, k);
          blok(ctx, x - 0.9, y - hoog, 0.8, hoog, 'rgba(0,0,0,0.25)');
          if (!houten) blok(ctx, x - 2.5, y - 1, 5, 1.6, tint(steen, -0.3));   // voetstuk
        }
        // Soms een kaarsje of verdorde bloemen voor het graf
        const r = toeval();
        if (r < 0.3) {
          blok(ctx, x + 3, y + 1, 1.1, 2.4, '#e9e0c8');
          ovaal(ctx, x + 3.55, y + 0.4, 0.9, 1.4, 'rgba(255,190,80,0.95)');
        } else if (r < 0.55) {
          ovaal(ctx, x + 3, y + 2, 1.4, 0.8, '#6a4a5a');
          ovaal(ctx, x + 4.2, y + 1.6, 1.1, 0.7, '#8a3a3a');
        }
      }
      return { beeld: doek, b, h, ax: b / 2, ay: h };
    }),
  };
}

// De sluis van de Witte Dijk (level 8): een stenen sluishoofd met twee zware houten
// deuren, een windas met een rad erop, een smal stroompje water dat eronderdoor loopt
// en een rood wimpeltje van Rutger. Eén tegel, hoger dan een huis.
export function tekenSluis(naam, def) {
  const b = TB + 24;
  const h = TH + 46;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const steen = def.kleur || '#9a968c';
  const hout = '#5d4430';
  // Een gemetseld kanaal schuin over de tegel, met water erin
  vlak(ctx, [[cx - 34, cy - 6], [cx - 20, cy - 13], [cx + 34, cy + 14], [cx + 20, cy + 21]], tint(steen, -0.3));
  vlak(ctx, [[cx - 28, cy - 6], [cx - 20, cy - 10], [cx + 28, cy + 13], [cx + 20, cy + 17]], '#3f6d86');
  vlak(ctx, [[cx - 24, cy - 6], [cx - 20, cy - 8], [cx + 24, cy + 13], [cx + 20, cy + 15]], '#5a8ea8');
  for (const t of [0.15, 0.4, 0.65, 0.88]) lijn(ctx, cx - 24 + t * 46, cy - 7 + t * 21, cx - 20 + t * 46, cy - 5 + t * 21, 'rgba(255,255,255,0.45)', 0.8);
  // Twee lage stenen sluishoofden
  const kolom = (x, y) => {
    const w = 12;
    const hoog = 16;
    vlak(ctx, [[x - w, y], [x, y + w / 2], [x, y + w / 2 - hoog], [x - w, y - hoog]], tint(steen, -0.22));
    vlak(ctx, [[x, y + w / 2], [x + w, y], [x + w, y - hoog], [x, y + w / 2 - hoog]], steen);
    vlak(ctx, [[x - w, y - hoog], [x, y + w / 2 - hoog], [x + w, y - hoog], [x, y - w / 2 - hoog]], tint(steen, 0.18));
    for (let r = 1; r < 3; r++) {
      lijn(ctx, x - w, y - r * 5.5, x, y + w / 2 - r * 5.5, 'rgba(0,0,0,0.18)', 0.6);
      lijn(ctx, x, y + w / 2 - r * 5.5, x + w, y - r * 5.5, 'rgba(0,0,0,0.14)', 0.6);
    }
  };
  kolom(cx - 13, cy - 8);
  // De twee houten deuren in het kanaal, met ijzeren banden
  vlak(ctx, [[cx - 4, cy - 2], [cx + 6, cy + 3], [cx + 6, cy - 11], [cx - 4, cy - 16]], hout);
  vlak(ctx, [[cx - 4, cy - 2], [cx + 1, cy + 0.5], [cx + 1, cy - 13.5], [cx - 4, cy - 16]], tint(hout, -0.2));
  for (const y of [-5, -10]) lijn(ctx, cx - 4, cy + y, cx + 6, cy + y + 5, '#2c2a28', 1);
  kolom(cx + 15, cy + 6);
  // Loopbrug over de deuren, tussen de hoofden
  vlak(ctx, [[cx - 13, cy - 26], [cx + 15, cy - 12], [cx + 15, cy - 9], [cx - 13, cy - 23]], '#7a5a3c');
  lijn(ctx, cx - 13, cy - 31, cx + 15, cy - 17, '#4a3624', 1);
  for (let i = 0; i <= 4; i++) lijn(ctx, cx - 13 + i * 7, cy - 26 + i * 3.5, cx - 13 + i * 7, cy - 31 + i * 3.5, '#4a3624', 0.9);
  // Het rad van het windas op de brug
  ctx.strokeStyle = '#3e2c1c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy - 26, 4, 5.5, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4;
    lijn(ctx, cx + 1 - Math.cos(a) * 3.6, cy - 26 - Math.sin(a) * 5, cx + 1 + Math.cos(a) * 3.6, cy - 26 + Math.sin(a) * 5, '#3e2c1c', 0.8);
  }
  // Wimpel van Rutger op het linker hoofd
  lijn(ctx, cx - 21, cy - 22, cx - 21, cy - 44, '#3a2a1a', 1.2);
  vlak(ctx, [[cx - 21, cy - 44], [cx - 9, cy - 41], [cx - 21, cy - 37]], def.accent || '#c23a2e');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// De Raaftoren van Mournkeep (level 10): een slanke, hoge ronde toren van donkere steen
// met een spits leien dak, een zwarte rouwbanier, raven op de kantelen en hoog één
// verlicht raam: daar zit Wessel. Onderaan een zware deur met ijzeren banden.
// De archieftoren van Greyford (level 7): een smalle, hoge toren van grijze steen waar de tolbrieven liggen. Verlichte ramen met
// stapels papier, een houten hijsbalk met een mand brieven en bovenop een leistenen dak met een wimpel met een rood lakzegel.
export function tekenArchieftoren(naam, def) {
  const b = TB + 40;
  const h = TH + 200;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  const steen = def.kleur || '#6f7377';
  ovaal(ctx, cx + 3, voet + 2, HB - 2, HH + 1, 'rgba(0,0,0,0.28)');
  steenBlok(ctx, cx, voet, HB - 6, HH - 3, 74, steen, toevalVoor(naam + 'onder'));
  steenBlok(ctx, cx, voet - 74, HB - 12, HH - 6, 44, tint(steen, -0.04), toevalVoor(naam + 'boven'));
  // Verlichte ramen met stapels papier: links en rechts, drie hoog onderin, twee bovenin.
  const raam = (x, y) => {
    blok(ctx, x - 2.4, y, 4.8, 11, '#2a1d12');
    blok(ctx, x - 1.7, y + 0.9, 3.4, 9.2, WARM);
    blok(ctx, x - 1.7, y + 6.6, 3.4, 3.5, '#efe6c8');
    lijn(ctx, x - 1.7, y + 5, x + 1.7, y + 5, '#8a6a38', 0.6);
  };
  for (const hg of [10, 30, 50]) { raam(cx - 14, voet - 74 + hg + 2 + 0); raam(cx + 14, voet - 74 + hg + 2 - 0); }
  for (const hg of [8, 26]) { raam(cx - 8, voet - 118 + hg + 2); raam(cx + 8, voet - 118 + hg + 2); }
  // Een hijsbalk met een mand brieven aan een touw
  blok(ctx, cx + 4, voet - 104, 30, 2.4, '#4a3320');
  lijn(ctx, cx + 4, voet - 101, cx + 14, voet - 94, '#4a3320', 1.4);
  lijn(ctx, cx + 31, voet - 102, cx + 31, voet - 76, '#6a5638', 0.9);
  blok(ctx, cx + 25, voet - 76, 12, 8, '#7a5a34');
  blok(ctx, cx + 26.5, voet - 79, 9, 3.4, '#efe6c8');
  lijn(ctx, cx + 25, voet - 72, cx + 37, voet - 72, '#4a3320', 0.8);
  // Het dak en een wimpel met een rood lakzegel
  dakPiramide(ctx, cx, voet - 118, HB - 10, HH - 5, 38, DAK_LEI);
  lijn(ctx, cx, voet - 156, cx, voet - 176, '#3a2a1c', 1.4);
  vlak(ctx, [[cx, voet - 176], [cx + 16, voet - 171], [cx, voet - 165]], '#d8d2bc');
  ovaal(ctx, cx + 6, voet - 170.5, 3.2, 3.2, '#a8281f');
  ovaal(ctx, cx + 5.4, voet - 171.2, 1.1, 1.1, '#d6574a');
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

export function tekenRaaftoren(naam, def) {
  const b = TB + 8;
  const h = TH + 214;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  const steen = def.kleur || '#4a4850';
  const r = 17;
  const hoog = 176;   // 0.178.0: een hoge toren, met de cel van Wessel bovenin
  ovaal(ctx, cx + 4, voet + 2, r + 8, 9, 'rgba(0,0,0,0.3)');
  // De ronde schacht: links donker, rechts licht
  ctx.fillStyle = steen;
  ctx.fillRect(cx - r, voet - hoog, r * 2, hoog);
  ovaal(ctx, cx, voet, r, r * 0.5, steen);
  const g = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, voet - hoog, r * 2, hoog + r * 0.5);
  // Voegen
  for (let y = 8; y < hoog; y += 7) {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(cx, voet - y, r, r * 0.5, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // Kantelen bovenaan
  ovaal(ctx, cx, voet - hoog, r + 2, (r + 2) * 0.5, tint(steen, 0.12));
  for (let i = 0; i < 7; i++) {
    const x = cx - r + 1 + i * ((r * 2 - 2) / 6);
    blok(ctx, x - 2, voet - hoog - 6 + Math.abs(i - 3) * 0.7, 4, 6, i < 3 ? tint(steen, -0.15) : tint(steen, 0.1));
  }
  // Spits leien dak
  vlak(ctx, [[cx - r + 1, voet - hoog - 4], [cx, voet - hoog - 44], [cx + r - 1, voet - hoog - 4]], '#2b2b33');
  vlak(ctx, [[cx, voet - hoog - 44], [cx + r - 1, voet - hoog - 4], [cx + 3, voet - hoog - 2]], '#3b3b45');
  // Rouwbanier op de punt
  lijn(ctx, cx, voet - hoog - 44, cx, voet - hoog - 60, '#222', 1.2);
  vlak(ctx, [[cx, voet - hoog - 60], [cx + 13, voet - hoog - 57], [cx + 10, voet - hoog - 54], [cx + 13, voet - hoog - 51], [cx, voet - hoog - 50]], '#141418');
  // De cel van Wessel, hoog in de toren (0.178.0): een stenen balkon met een gloeiend raam met tralies, en daarachter
  // een klein jongetje in het blauw dat zich aan de tralies vasthoudt. Een lantaarn hangt ernaast.
  const cy = voet - hoog + 34;   // midden van het raam
  const gl = ctx.createRadialGradient(cx + 3, cy, 1, cx + 3, cy, 22);
  gl.addColorStop(0, 'rgba(255,214,120,0.6)'); gl.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(cx + 3, cy, 22, 0, Math.PI * 2); ctx.fill();
  // het balkon (draagstenen en een vloer), een lage borstwering
  blok(ctx, cx - 7, cy + 11, 20, 4, tint(steen, 0.1));
  for (const x of [cx - 5, cx + 1, cx + 7]) vlak(ctx, [[x, cy + 15], [x + 4, cy + 15], [x + 2, cy + 21]], tint(steen, -0.2));
  lijn(ctx, cx - 7, cy + 8, cx + 13, cy + 8, '#2a2a30', 1.4);
  for (const x of [cx - 6, cx + 1, cx + 8, cx + 12]) lijn(ctx, x, cy + 8, x, cy + 11, '#2a2a30', 1.4);
  // het raam: gewelfd, warm verlicht
  vlak(ctx, [[cx - 3, cy + 11], [cx - 3, cy - 7], [cx, cy - 12], [cx + 6, cy - 12], [cx + 9, cy - 7], [cx + 9, cy + 11]], '#ffd27a');
  // Wessel: blond haar, een gezichtje, een blauwe tuniek, twee handjes aan de tralies
  vlak(ctx, [[cx - 0.5, cy + 11], [cx - 0.5, cy + 1.5], [cx + 2, cy - 0.5], [cx + 4, cy - 0.5], [cx + 6.5, cy + 1.5], [cx + 6.5, cy + 11]], '#4a86e0');
  ovaal(ctx, cx + 3, cy - 3.5, 2.8, 3.1, '#f1c9a0');
  vlak(ctx, [[cx + 0.2, cy - 4], [cx + 1, cy - 7], [cx + 3, cy - 7.8], [cx + 5, cy - 7], [cx + 5.9, cy - 4], [cx + 4.6, cy - 5.4], [cx + 1.6, cy - 5.4]], '#e0b04a');
  ovaal(ctx, cx + 1.1, cy + 1, 1, 0.9, '#f1c9a0');
  ovaal(ctx, cx + 5, cy + 1, 1, 0.9, '#f1c9a0');
  // de tralies, ijzer, over het raam
  for (const x of [cx - 0.5, cx + 2.5, cx + 5.5]) lijn(ctx, x, cy - 11, x, cy + 11, 'rgba(27,27,32,0.8)', 0.8);
  lijn(ctx, cx - 3, cy - 8, cx + 9, cy - 8, 'rgba(27,27,32,0.8)', 0.8);
  // de omlijsting van het raam
  lijn(ctx, cx - 3, cy + 11, cx - 3, cy - 7, tint(steen, -0.3), 1.2);
  lijn(ctx, cx - 3, cy - 7, cx, cy - 12, tint(steen, -0.3), 1.2);
  lijn(ctx, cx, cy - 12, cx + 6, cy - 12, tint(steen, -0.3), 1.2);
  lijn(ctx, cx + 6, cy - 12, cx + 9, cy - 7, tint(steen, -0.3), 1.2);
  lijn(ctx, cx + 9, cy - 7, cx + 9, cy + 11, tint(steen, -0.3), 1.2);
  // een lantaarn aan een haak naast het raam
  lijn(ctx, cx - 11, cy - 6, cx - 11, cy - 2, '#222', 0.9);
  vlak(ctx, [[cx - 13, cy - 2], [cx - 9, cy - 2], [cx - 9, cy + 3], [cx - 13, cy + 3]], '#ffcc66');
  lijn(ctx, cx - 13, cy - 2, cx - 9, cy - 2, '#222', 1);
  lijn(ctx, cx - 13, cy + 3, cx - 9, cy + 3, '#222', 1);
  // ijzeren banden om de schacht, op drie hoogtes, en schietgaten
  for (const y of [hoog - 62, hoog - 100, hoog - 140]) lijn(ctx, cx - r, voet - y, cx + r, voet - y, 'rgba(20,20,24,0.55)', 1.6);
  for (const y of [100, 140]) vlak(ctx, [[cx - 6, voet - y + 5], [cx - 6, voet - y - 3], [cx - 5, voet - y - 5], [cx - 4, voet - y - 3], [cx - 4, voet - y + 5]], '#101013');
  // Een donker raam lager
  vlak(ctx, [[cx - 7, voet - 70], [cx - 7, voet - 76], [cx - 5, voet - 78], [cx - 3, voet - 76], [cx - 3, voet - 70]], '#151518');
  // Zware deur met ijzeren banden
  vlak(ctx, [[cx - 1, voet + 7], [cx - 1, voet - 10], [cx + 4, voet - 14], [cx + 9, voet - 10], [cx + 9, voet + 5]], '#3e2c1c');
  for (const y of [-6, -1, 3]) lijn(ctx, cx - 1, voet + y, cx + 9, voet + y - 1.6, '#1c1c1e', 1);
  // Raven op de kantelen
  const raaf = (x, y, s) => {
    ovaal(ctx, x, y, 2.2 * s, 1.4 * s, '#0e0c0e');
    ovaal(ctx, x + 2 * s, y - 1 * s, 1.1 * s, 1 * s, '#0e0c0e');
    vlak(ctx, [[x + 2.8 * s, y - 1.2 * s], [x + 4.2 * s, y - 0.8 * s], [x + 2.8 * s, y - 0.4 * s]], '#3a3a3a');
    vlak(ctx, [[x - 2 * s, y], [x - 4 * s, y + 0.8 * s], [x - 1.5 * s, y + 0.8 * s]], '#0e0c0e');
  };
  raaf(cx - 11, voet - hoog - 7, 1);
  raaf(cx + 9, voet - hoog - 8, 0.9);
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// --- Valkennest (level 9) ------------------------------------------------------------

// Een zilveren valk met gespreide of gevouwen vleugels (s = schaal), kijkend naar links.
function valk(ctx, x, y, s, open, kleur = '#c9ced6') {
  const donker = tint(kleur, -0.35);
  if (open) {
    vlak(ctx, [[x, y], [x - 11 * s, y - 7 * s], [x - 9 * s, y - 2 * s], [x - 13 * s, y - 1 * s], [x - 2 * s, y + 2 * s]], donker);
    vlak(ctx, [[x, y], [x + 11 * s, y - 8 * s], [x + 9 * s, y - 3 * s], [x + 13 * s, y - 2 * s], [x + 2 * s, y + 2 * s]], kleur);
  }
  ovaal(ctx, x, y + 1 * s, 2.4 * s, 4 * s, kleur);
  ovaal(ctx, x - 0.8 * s, y - 3.6 * s, 1.8 * s, 1.7 * s, kleur);
  vlak(ctx, [[x - 2.4 * s, y - 3.8 * s], [x - 4 * s, y - 3 * s], [x - 2.2 * s, y - 2.6 * s]], '#d8b040');
  if (!open) vlak(ctx, [[x + 1.5 * s, y - 1 * s], [x + 3 * s, y + 5 * s], [x - 0.5 * s, y + 4 * s]], donker);
  vlak(ctx, [[x - 1.2 * s, y + 4.6 * s], [x + 1.2 * s, y + 4.6 * s], [x + 0.6 * s, y + 8 * s], [x - 0.6 * s, y + 8 * s]], donker);
}

// De valkentoren van Falconer: een hoge zwarte toren met zilveren banden, een open valkenkamer
// bovenin met rekken, en een grote zilveren valk op de spits.
export function tekenValkentoren(naam, def) {
  const b = TB + 12;
  const h = TH + 210;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  const steen = def.kleur || '#34353d';
  const zilver = '#c9ced6';
  const r = 18;
  const hoog = 150;
  ovaal(ctx, cx + 4, voet + 2, r + 9, 9, 'rgba(0,0,0,0.32)');
  // Brede voet, iets wijder dan de schacht
  ctx.fillStyle = tint(steen, -0.05);
  ctx.fillRect(cx - r - 3, voet - 18, (r + 3) * 2, 18);
  ovaal(ctx, cx, voet, r + 3, (r + 3) * 0.5, tint(steen, -0.05));
  ovaal(ctx, cx, voet - 18, r + 3, (r + 3) * 0.5, tint(steen, 0.06));
  // Schacht
  ctx.fillStyle = steen;
  ctx.fillRect(cx - r, voet - hoog, r * 2, hoog - 18);
  const g = ctx.createLinearGradient(cx - r - 3, 0, cx + r + 3, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,255,255,0.14)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r - 3, voet - hoog, (r + 3) * 2, hoog + r * 0.5);
  for (let y = 24; y < hoog - 30; y += 7) {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(cx, voet - y, r, r * 0.5, 0, 0.15, Math.PI - 0.15); ctx.stroke();
  }
  // Zilveren banden
  for (const y of [40, 96]) {
    ctx.strokeStyle = zilver; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, voet - y, r + 0.5, (r + 0.5) * 0.5, 0, 0.05, Math.PI - 0.05); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.ellipse(cx, voet - y - 0.8, r + 0.5, (r + 0.5) * 0.5, 0, 0.6, 1.6); ctx.stroke();
  }
  // Smalle ramen
  for (const [x, y] of [[-6, 62], [5, 74], [-2, 116]]) vlak(ctx, [[cx + x - 1.6, voet - y], [cx + x - 1.6, voet - y - 8], [cx + x, voet - y - 10], [cx + x + 1.6, voet - y - 8], [cx + x + 1.6, voet - y]], '#111116');
  // Rouwlaken met zilveren valk over de schacht
  vlak(ctx, [[cx - 7, voet - 132], [cx + 7, voet - 132], [cx + 7, voet - 104], [cx, voet - 98], [cx - 7, voet - 104]], '#141418');
  lijn(ctx, cx - 8, voet - 132, cx + 8, voet - 132, zilver, 1.4);
  valk(ctx, cx, voet - 118, 0.75, true);
  // Open valkenkamer bovenaan: zuiltjes met donker erachter
  const kamer = voet - hoog;
  ovaal(ctx, cx, kamer, r + 3, (r + 3) * 0.5, tint(steen, 0.1));
  ctx.fillStyle = '#0d0d11';
  ctx.fillRect(cx - r + 2, kamer - 22, (r - 2) * 2, 22);
  for (let i = 0; i < 6; i++) {
    const x = cx - r + 2 + i * ((r * 2 - 4) / 5);
    blok(ctx, x - 1.6, kamer - 22, 3.2, 22, i < 3 ? tint(steen, -0.1) : tint(steen, 0.15));
  }
  // Valken op een stok in de kamer
  lijn(ctx, cx - 10, kamer - 8, cx + 10, kamer - 8, '#5a4630', 1.2);
  valk(ctx, cx - 5, kamer - 13, 0.55, false);
  valk(ctx, cx + 5, kamer - 13, 0.55, false, '#8a8070');
  // Dakrand en spits
  ovaal(ctx, cx, kamer - 22, r + 4, (r + 4) * 0.5, tint(steen, 0.12));
  vlak(ctx, [[cx - r - 2, kamer - 23], [cx, kamer - 62], [cx + r + 2, kamer - 23]], '#24252c');
  vlak(ctx, [[cx, kamer - 62], [cx + r + 2, kamer - 23], [cx + 4, kamer - 21]], '#34353e');
  // Sneeuw op het dak
  vlak(ctx, [[cx - r + 2, kamer - 28], [cx - 4, kamer - 46], [cx - 2, kamer - 40], [cx - r + 6, kamer - 26]], 'rgba(236,241,247,0.85)');
  // De grote zilveren valk op de spits, vleugels gespreid
  lijn(ctx, cx, kamer - 62, cx, kamer - 68, zilver, 1.4);
  valk(ctx, cx, kamer - 74, 1.25, true);
  // Deur
  vlak(ctx, [[cx - 2, voet + 8], [cx - 2, voet - 10], [cx + 3, voet - 14], [cx + 8, voet - 10], [cx + 8, voet + 6]], '#2a2018');
  for (const y of [-6, -1, 3]) lijn(ctx, cx - 2, voet + y, cx + 8, voet + y - 1.6, zilver, 0.8);
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// Een zilveren valkbeeld op een zwarte sokkel (langs de wegen van het valkennest).
export function tekenValkbeeld(naam, def) {
  const b = TB;
  const h = TH + 46;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  ovaal(ctx, cx + 3, voet + 1, 12, 5, 'rgba(0,0,0,0.3)');
  // Sokkel
  vlak(ctx, [[cx - 8, voet], [cx, voet + 4], [cx, voet - 14], [cx - 8, voet - 18]], '#2c2d34');
  vlak(ctx, [[cx, voet + 4], [cx + 8, voet], [cx + 8, voet - 18], [cx, voet - 14]], '#3e3f48');
  vlak(ctx, [[cx - 8, voet - 18], [cx, voet - 22], [cx + 8, voet - 18], [cx, voet - 14]], '#55565f');
  lijn(ctx, cx - 8, voet - 6, cx, voet - 2, '#c9ced6', 0.8);
  lijn(ctx, cx, voet - 2, cx + 8, voet - 6, '#c9ced6', 0.8);
  // Sneeuw op de sokkel
  vlak(ctx, [[cx - 6, voet - 18.5], [cx, voet - 21], [cx + 5, voet - 18.5], [cx, voet - 16]], 'rgba(238,242,247,0.9)');
  valk(ctx, cx, voet - 30, 1.15, true);
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// --- Haven, hop en kroeg (0.106.0, level 8) ----------------------------------------

// Een haven: een houten steiger op palen aan het water, met een klein pakhuis van planken,
// een hijsbalk, kisten, vaten en een lantaarn. Het schip ligt er los naast (js/haven.js).
export function tekenHaven(naam, def) {
  const b = TB + 10;
  const h = TH + 62;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  const plank = def.hout || '#9a7448';
  ovaal(ctx, cx + 2, voet + 2, HB - 2, HH, 'rgba(0,0,0,0.22)');
  // Palen in het water rondom
  for (const [x, y] of [[-28, 0], [0, 14], [28, 0], [-14, 7], [14, 7]]) blok(ctx, cx + x - 1.4, voet + y - 6, 2.8, 9, HOUT_DONKER);
  // De plankenvloer van de kade
  vlak(ctx, [[cx, voet - 15], [cx + 30, voet], [cx, voet + 15], [cx - 30, voet]], plank);
  vlak(ctx, [[cx - 30, voet], [cx, voet + 15], [cx, voet + 18], [cx - 30, voet + 3]], tint(plank, -0.35));
  vlak(ctx, [[cx, voet + 15], [cx + 30, voet], [cx + 30, voet + 3], [cx, voet + 18]], tint(plank, -0.2));
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    lijn(ctx, cx - 30 + 30 * t, voet - 15 * t, cx + 30 * t, voet + 15 - 15 * t, 'rgba(50,30,15,0.35)', 0.6);
  }
  // Een klein pakhuis achteraan links, met een rood pannendak
  const px = cx - 9;
  const py = voet - 3;
  const w = 13;
  const wand = 15;
  vlak(ctx, [[px - w, py], [px, py + w / 2], [px, py + w / 2 - wand], [px - w, py - wand]], tint(plank, -0.28));
  vlak(ctx, [[px, py + w / 2], [px + w, py], [px + w, py - wand], [px, py + w / 2 - wand]], tint(plank, -0.05));
  for (let r = 1; r < 4; r++) lijn(ctx, px, py + w / 2 - r * 4, px + w, py - r * 4, 'rgba(0,0,0,0.18)', 0.5);
  blok(ctx, px + 3, py - 9, 5, 9, '#3a2816');
  vlak(ctx, [[px - w - 2, py - wand], [px, py + w / 2 - wand + 1], [px, py - wand - 11], [px - w / 2, py - wand - 14]], def.dak || '#9a4a32');
  vlak(ctx, [[px, py + w / 2 - wand + 1], [px + w + 2, py - wand], [px + w / 2, py - wand - 14], [px, py - wand - 11]], tint(def.dak || '#9a4a32', 0.15));
  // Een hijsbalk met touw en een net met goederen boven het water
  balk(ctx, cx + 12, voet + 2, cx + 12, voet - 36, 2.4);
  balk(ctx, cx + 12, voet - 34, cx + 30, voet - 26, 1.8);
  lijn(ctx, cx + 29, voet - 26, cx + 29, voet - 12, '#c9b98a', 0.8);
  vlak(ctx, [[cx + 25, voet - 12], [cx + 33, voet - 12], [cx + 32, voet - 6], [cx + 26, voet - 6]], '#b89a64');
  for (let i = 0; i < 3; i++) lijn(ctx, cx + 26 + i * 2.5, voet - 12, cx + 26.5 + i * 2.5, voet - 6, 'rgba(60,40,20,0.5)', 0.5);
  // Kisten en een vat op de kade
  const kist = (x, y, s) => {
    vlak(ctx, [[x - s, y], [x, y + s / 2], [x, y + s / 2 - s], [x - s, y - s]], '#7b5a34');
    vlak(ctx, [[x, y + s / 2], [x + s, y], [x + s, y - s], [x, y + s / 2 - s]], '#9a7444');
    vlak(ctx, [[x - s, y - s], [x, y + s / 2 - s], [x + s, y - s], [x, y - s / 2 - s]], '#b38c58');
    lijn(ctx, x, y + s / 2, x, y + s / 2 - s, 'rgba(0,0,0,0.3)', 0.6);
  };
  kist(cx + 4, voet + 8, 5);
  kist(cx + 13, voet + 4, 4.5);
  kist(cx + 8, voet + 1, 4);
  ovaal(ctx, cx - 12, voet + 9, 3.6, 1.8, '#5d4430');
  blok(ctx, cx - 15.6, voet + 1, 7.2, 8, '#6d4f32');
  ovaal(ctx, cx - 12, voet + 1, 3.6, 1.8, '#8a6a44');
  lijn(ctx, cx - 15.6, voet + 4, cx - 8.4, voet + 4, '#2f2a26', 0.8);
  // Lantaarn op een paaltje vooraan
  balk(ctx, cx - 22, voet + 3, cx - 22, voet - 16, 1.4);
  blok(ctx, cx - 24, voet - 21, 4, 5, '#2f2a26');
  blok(ctx, cx - 23.2, voet - 20.2, 2.4, 3.4, WARM);
  // Een blauw wimpeltje (of rood bij rood) op het pakhuis
  lijn(ctx, px, py - wand - 12, px, py - wand - 26, '#3a2a1a', 1);
  vlak(ctx, [[px, py - wand - 26], [px + 9, py - wand - 23.5], [px, py - wand - 21]], def.vlag || '#2f5fc4');
  return { beeld: doek, b, h, ax: b / 2, ay: h - 1 };
}

// Een schip (kogge): bolle romp van planken, één mast met een vierkant zeil in teamkleur,
// een kajuit achterop. Twee kanten: richting 1 vaart naar rechts, -1 naar links.
export function tekenSchip(naam, def) {
  const maak = (richting) => {
    const b = 92;
    const h = 96;
    const { doek, ctx } = nieuwDoek(b, h);
    if (richting < 0) { ctx.translate(b, 0); ctx.scale(-1, 1); }
    const cx = b / 2;
    const wl = h - 14;   // waterlijn
    const romp = def.romp || '#6b4a2c';
    // Kielwater en schaduw op het water
    ovaal(ctx, cx, wl + 4, 34, 7, 'rgba(10,30,50,0.28)');
    ovaal(ctx, cx - 30, wl + 3, 8, 2.2, 'rgba(255,255,255,0.35)');
    // De romp: een bolle vorm, achter hoog, voor iets lager
    ctx.fillStyle = romp;
    ctx.beginPath();
    ctx.moveTo(cx - 34, wl - 18);
    ctx.lineTo(cx + 32, wl - 15);
    ctx.quadraticCurveTo(cx + 30, wl + 2, cx + 12, wl + 4);
    ctx.lineTo(cx - 20, wl + 4);
    ctx.quadraticCurveTo(cx - 34, wl + 2, cx - 34, wl - 18);
    ctx.closePath();
    ctx.fill();
    for (let i = 1; i < 4; i++) lijn(ctx, cx - 33 + i * 0.6, wl - 18 + i * 5, cx + 31 - i * 1.5, wl - 15 + i * 5, 'rgba(0,0,0,0.25)', 0.8);
    vlak(ctx, [[cx - 34, wl - 18], [cx + 32, wl - 15], [cx + 32, wl - 13], [cx - 34, wl - 16]], tint(romp, 0.25));
    // Dek (lichter) en de kajuit achterop
    vlak(ctx, [[cx - 32, wl - 18], [cx + 30, wl - 15.5], [cx + 26, wl - 19], [cx - 28, wl - 22]], tint(romp, 0.35));
    vlak(ctx, [[cx - 34, wl - 18], [cx - 16, wl - 17], [cx - 16, wl - 28], [cx - 34, wl - 30]], tint(romp, -0.1));
    vlak(ctx, [[cx - 34, wl - 30], [cx - 16, wl - 28], [cx - 18, wl - 31], [cx - 32, wl - 33]], tint(romp, 0.3));
    blok(ctx, cx - 28, wl - 26, 3, 3, WARM);
    blok(ctx, cx - 22, wl - 25.5, 3, 3, WARM);
    // Lading: kisten en een vat op het dek
    blok(ctx, cx + 8, wl - 24, 7, 6, '#9a7444');
    blok(ctx, cx + 15, wl - 23, 6, 5, '#7b5a34');
    ovaal(ctx, cx - 6, wl - 21, 3, 1.5, '#5d4430');
    blok(ctx, cx - 9, wl - 27, 6, 6, '#6d4f32');
    // Mast, ra en een bol zeil in teamkleur met een witte baan
    balk(ctx, cx + 2, wl - 18, cx + 2, wl - 88, 2.6, HOUT_DONKER);
    balk(ctx, cx - 18, wl - 78, cx + 22, wl - 76, 2, HOUT_DONKER);
    const zeil = def.zeil || '#2f5fc4';
    if (def.draak) {
      // Een drakenschip: drakenkop voorop, krul achterop, een rij schilden langs de boord.
      ctx.strokeStyle = romp; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 30, wl - 15); ctx.quadraticCurveTo(cx + 40, wl - 24, cx + 36, wl - 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 33, wl - 18); ctx.quadraticCurveTo(cx - 42, wl - 26, cx - 36, wl - 32); ctx.stroke();
      ctx.lineCap = 'butt';
      ovaal(ctx, cx + 38, wl - 35, 3.6, 2.4, tint(romp, -0.2));
      ovaal(ctx, cx + 39.4, wl - 35.6, 0.8, 0.8, '#e8c25a');
      vlak(ctx, [[cx + 40, wl - 36], [cx + 44, wl - 34], [cx + 40, wl - 33.4]], tint(romp, -0.2));
      const kl = ['#c23a2e', '#e8e0cc', '#c9a24a', '#2f2a26'];
      for (let i = 0; i < 7; i++) {
        const x = cx - 24 + i * 8;
        const y = wl - 16.6 + i * 0.4;
        ovaal(ctx, x, y, 3.4, 3, '#3a2a1a');
        ovaal(ctx, x, y, 2.7, 2.4, kl[i % kl.length]);
        ovaal(ctx, x, y, 0.8, 0.8, '#9aa0a8');
      }
    }
    ctx.fillStyle = zeil;
    ctx.beginPath();
    ctx.moveTo(cx - 17, wl - 77);
    ctx.lineTo(cx + 21, wl - 75);
    ctx.quadraticCurveTo(cx + 28, wl - 55, cx + 20, wl - 36);
    ctx.lineTo(cx - 15, wl - 38);
    ctx.quadraticCurveTo(cx - 10, wl - 58, cx - 17, wl - 77);
    ctx.closePath();
    ctx.fill();
    if (def.draak) for (const d of [-11, 3, 15]) vlak(ctx, [[cx + d, wl - 76.4], [cx + d + 6, wl - 76], [cx + d + 6 + (d > 0 ? 3 : 2), wl - 37], [cx + d + (d > 0 ? 3 : 3), wl - 37.4]], 'rgba(255,255,255,0.8)');
    else vlak(ctx, [[cx - 1, wl - 76], [cx + 5, wl - 75.8], [cx + 6, wl - 37], [cx, wl - 37.4]], 'rgba(255,255,255,0.75)');
    lijn(ctx, cx - 15, wl - 38, cx + 20, wl - 36, tint(zeil, -0.35), 1);
    // Touwen naar voor en achter, en een wimpel bovenin
    lijn(ctx, cx + 2, wl - 86, cx + 31, wl - 16, 'rgba(60,40,20,0.7)', 0.6);
    lijn(ctx, cx + 2, wl - 86, cx - 30, wl - 31, 'rgba(60,40,20,0.7)', 0.6);
    vlak(ctx, [[cx + 2, wl - 88], [cx + 14, wl - 86], [cx + 2, wl - 84]], zeil);
    return { beeld: doek, b, h, ax: cx, ay: wl };
  };
  return { varianten: [maak(1), maak(-1)] };
}

// Een hopboerderij: rijen hoge palen met draden waar groene hopranken langs omhoog groeien,
// met lichtgroene bellen, op omgeploegde grond, en een mand met geplukte hop.
export function tekenHopveld(naam, def) {
  const b = TB + 4;
  const h = TH + 50;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  vlak(ctx, [[cx, cy - 15], [cx + 30, cy], [cx, cy + 15], [cx - 30, cy]], '#7d6038');
  const rank = def.rank || '#4f8a3a';
  const bel = def.bel || '#b8d878';
  // Drie rijen palen van achter naar voren
  for (let r = 0; r < 3; r++) {
    const t = (r + 0.5) / 3;
    const P = [cx - 30 + 30 * t, cy - 15 * t];
    const Q = [P[0] + 30, P[1] + 15];
    lijn(ctx, P[0], P[1], Q[0], Q[1], 'rgba(60,40,20,0.35)', 0.8);
    const palen = [0.15, 0.5, 0.85].map((s) => [P[0] + (Q[0] - P[0]) * s, P[1] + (Q[1] - P[1]) * s]);
    // Draad tussen de toppen
    for (let k = 0; k < palen.length - 1; k++) lijn(ctx, palen[k][0], palen[k][1] - 40, palen[k + 1][0], palen[k + 1][1] - 40, 'rgba(70,60,50,0.6)', 0.5);
    for (const [x, y] of palen) {
      lijn(ctx, x, y, x, y - 42, '#6a4a2a', 1.3);
      // De rank: een groene slinger om de paal met bladeren en bellen
      for (let j = 0; j < 9; j++) {
        const hg = 2 + j * 4.3;
        const zij = j % 2 ? 1 : -1;
        ovaal(ctx, x + zij * 2.2, y - hg, 2.4, 1.6, tint(rank, (toeval() - 0.5) * 0.25));
        if (j > 1 && toeval() < 0.75) ovaal(ctx, x - zij * 1.6, y - hg - 1.5, 1.2, 1.6, tint(bel, (toeval() - 0.5) * 0.2));
      }
    }
  }
  // Een mand met geplukte hop vooraan
  vlak(ctx, [[cx - 6, cy + 6], [cx + 4, cy + 6], [cx + 3, cy + 11], [cx - 5, cy + 11]], '#a6824e');
  for (const [dx, dy] of [[-4, 5], [-1.5, 4.4], [1.2, 5], [-2.6, 3.6], [0, 3.4]]) ovaal(ctx, cx + dx, cy + dy, 1.3, 1.6, bel);
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// Een kroeg: een vakwerkhuis met een uithangbord met een bierkroes, een lantaarn,
// vaten tegen de muur en een bank met kroezen voor de deur.
export function tekenKroeg(naam, def) {
  const huis = huisVariant(naam, def, 0);
  const ctx = huis.beeld.getContext('2d');
  const cx = huis.ax;
  const cy = huis.ay - HH;
  // Vakwerk op de lichte wand
  for (const t of [0.2, 0.5, 0.8]) lijn(ctx, cx + 25 * t, cy + 12.5 - 12.5 * t, cx + 25 * t, cy + 12.5 - 12.5 * t - 15, '#3a2816', 1.2);
  lijn(ctx, cx, cy + 12.5 - 7.5, cx + 25, cy - 7.5, '#3a2816', 1.1);
  // Een warm verlicht raam en de deur
  blok(ctx, cx + 13, cy - 1, 4, 4, WARM);
  vlak(ctx, [[cx + 3, cy + 11], [cx + 8, cy + 8.5], [cx + 8, cy - 1], [cx + 3, cy + 1.5]], '#3a2816');
  // Uithangbord met een gouden kroes aan een arm
  balk(ctx, cx + 25, cy - 12, cx + 34, cy - 16.5, 1.4, HOUT_DONKER);
  lijn(ctx, cx + 30, cy - 14.5, cx + 30, cy - 12, '#2f2a26', 0.6);
  lijn(ctx, cx + 34, cy - 16.5, cx + 34, cy - 14, '#2f2a26', 0.6);
  vlak(ctx, [[cx + 29, cy - 12], [cx + 35, cy - 15], [cx + 35, cy - 7], [cx + 29, cy - 4]], '#6b4a2c');
  blok(ctx, cx + 30.6, cy - 11.2, 2.6, 4, '#e0b040');
  ovaal(ctx, cx + 31.9, cy - 11.4, 1.6, 0.8, '#f4efe0');
  lijn(ctx, cx + 33.2, cy - 10.6, cx + 34, cy - 9, '#e0b040', 0.7);
  // Vaten tegen de linker wand
  for (const [x, y] of [[-20, 4], [-14, 7.5]]) {
    ovaal(ctx, cx + x, cy + y, 3.2, 1.6, '#5d4430');
    blok(ctx, cx + x - 3.2, cy + y - 7, 6.4, 7, '#7a5634');
    ovaal(ctx, cx + x, cy + y - 7, 3.2, 1.6, '#9a7444');
    lijn(ctx, cx + x - 3.2, cy + y - 3.5, cx + x + 3.2, cy + y - 3.5, '#2f2a26', 0.7);
  }
  // Een bank met twee kroezen voor de deur
  blok(ctx, cx + 10, cy + 10, 10, 1.6, '#7f6040');
  blok(ctx, cx + 11, cy + 11.6, 1, 2.4, '#4a3624');
  blok(ctx, cx + 18, cy + 11.6, 1, 2.4, '#4a3624');
  for (const x of [12.5, 16]) { blok(ctx, cx + x, cy + 7.6, 1.8, 2.4, '#c9a24a'); ovaal(ctx, cx + x + 0.9, cy + 7.6, 1, 0.5, '#f4efe0'); }
  return huis;
}

// --- Het Vikingdorp van Rutger (White Dike, 0.109.0) ------------------------------------

// Een langhuis in iso: een lang huis langs de as van L naar R, wanden van donkere planken,
// een steil rieten dak met een gebogen nok en gekruiste drakenkoppen op beide gevels.
// lengte en breedte in halve tegels; hoog = wandhoogte.
function langhuisVorm(ctx, cx, cy, { lengte = 1.3, breedte = 0.7, wand = 12, dak = 26, hout = '#4e3a28', riet = '#8f7a4a', schilden = true, toeval }) {
  const hb = HB * lengte;
  const hh = HH * lengte;
  const bx = HB * breedte;
  const by = HH * breedte;
  // grondvlak: van achter-links (A) naar voor-rechts (C)
  const A = [cx - hb + bx, cy - hh - by];
  const Bv = [cx + hb + bx, cy + hh - by];
  const C = [cx + hb - bx, cy + hh + by];
  const D = [cx - hb - bx, cy - hh + by];
  const op = ([x, y], k) => [x, y - k];
  ovaal(ctx, cx, cy + 3, hb + 6, hh + 6, 'rgba(0,0,0,0.25)');
  // voorwand (D-C) en gevel (C-Bv)
  vlak(ctx, [D, C, op(C, wand), op(D, wand)], tint(hout, -0.12));
  vlak(ctx, [C, Bv, op(Bv, wand), op(C, wand)], tint(hout, 0.08));
  for (let i = 1; i < 10; i++) { const p = tussen(D, C, i / 10); lijn(ctx, p[0], p[1], p[0], p[1] - wand, 'rgba(0,0,0,0.28)', 0.7); }
  for (let i = 1; i < 4; i++) { const p = tussen(C, Bv, i / 4); lijn(ctx, p[0], p[1], p[0], p[1] - wand, 'rgba(0,0,0,0.22)', 0.6); }
  // deur met warm licht in het midden van de voorwand
  const m = tussen(D, C, 0.5);
  vlak(ctx, [[m[0] - 4, m[1] + 2], [m[0] + 4, m[1] - 2], [m[0] + 4, m[1] - 11], [m[0] - 4, m[1] - 7]], '#2a1c12');
  vlak(ctx, [[m[0] - 2.6, m[1] + 0.6], [m[0] + 2.6, m[1] - 2], [m[0] + 2.6, m[1] - 9], [m[0] - 2.6, m[1] - 6.4]], 'rgba(240,181,80,0.55)');
  // schilden langs de voorwand
  if (schilden) {
    const kleuren = ['#c23a2e', '#e8e0cc', '#2f5f8a', '#c9a24a', '#c23a2e'];
    for (let i = 0; i < 5; i++) {
      const t = 0.12 + i * 0.19;
      if (Math.abs(t - 0.5) < 0.08) continue;
      const p = tussen(D, C, t);
      ovaal(ctx, p[0], p[1] - wand * 0.55, 3, 3.2, '#3a2a1a');
      ovaal(ctx, p[0], p[1] - wand * 0.55, 2.4, 2.6, kleuren[i]);
      ovaal(ctx, p[0], p[1] - wand * 0.55, 0.8, 0.8, '#9aa0a8');
    }
  }
  // het dak: twee vlakken naar een gebogen nok
  const nokA = op(tussen(A, D, 0.5), wand + dak);
  const nokB = op(tussen(Bv, C, 0.5), wand + dak);
  const zak = 5;   // de nok zakt in het midden: een scheepsromp op zijn kop
  const nokM = [(nokA[0] + nokB[0]) / 2, (nokA[1] + nokB[1]) / 2 + zak];
  // achterste dakvlak (alleen de rand zichtbaar boven de nok), donker
  vlak(ctx, [op(A, wand), op(Bv, wand), nokB, nokA], tint(riet, -0.35));
  const voorDak = () => { ctx.beginPath(); ctx.moveTo(...op(D, wand)); ctx.lineTo(...op(C, wand)); ctx.lineTo(...nokB); ctx.quadraticCurveTo(nokM[0], nokM[1] + zak, ...nokA); ctx.closePath(); };
  ctx.fillStyle = riet; voorDak(); ctx.fill();
  ctx.save(); voorDak(); ctx.clip();
  for (let i = 0; i < 26; i++) { const p = tussen(op(D, wand), op(C, wand), i / 26); lijn(ctx, p[0], p[1], p[0] + 4, p[1] - dak - 6, 'rgba(60,45,20,0.25)', 0.6); }
  for (let i = 0; i < 4; i++) { const p = tussen(op(D, wand), op(C, wand), 0.2 + toeval() * 0.6); ovaal(ctx, p[0] + 3, p[1] - dak * (0.3 + toeval() * 0.4), 4, 2, 'rgba(70,100,40,0.35)'); }   // mos
  ctx.restore();
  // nokbalk en de onderrand van het dak
  ctx.strokeStyle = '#3a2816'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(...nokA); ctx.quadraticCurveTo(nokM[0], nokM[1] + zak, ...nokB); ctx.stroke();
  lijn(ctx, ...op(D, wand), ...op(C, wand), 'rgba(40,25,10,0.6)', 1.2);
  // gevel rechts: planken met een kruisbalk
  vlak(ctx, [op(C, wand), op(Bv, wand), nokB], tint(hout, 0.15));
  lijn(ctx, ...op(C, wand), ...nokB, '#3a2816', 1);
  lijn(ctx, ...op(Bv, wand), ...nokB, '#3a2816', 1);
  // gekruiste drakenkoppen op de gevels
  const draak = ([x, y], z) => {
    lijn(ctx, x, y, x + 5 * z, y - 9, '#3a2816', 1.8);
    lijn(ctx, x, y, x - 5 * z, y - 9, '#3a2816', 1.8);
    ovaal(ctx, x + 5.8 * z, y - 10, 2, 1.4, '#3a2816');
    ovaal(ctx, x + 6.6 * z, y - 10.4, 0.5, 0.5, '#e8c25a');
    ovaal(ctx, x - 5.8 * z, y - 10, 2, 1.4, '#3a2816');
  };
  draak(nokA, -1);
  draak(nokB, 1);
  // rook uit een gat in het dak
  ovaal(ctx, nokM[0] + 2, nokM[1] - 6, 3.4, 2.4, 'rgba(210,210,210,0.35)');
  ovaal(ctx, nokM[0] + 5, nokM[1] - 12, 4.4, 3, 'rgba(210,210,210,0.22)');
}

// De zaal van Rutger: een groot langhuis midden op het houten erf (middelste tegel van het kamp).
export function tekenJarlshal(naam, def) {
  const b = TB * 2.6;
  const h = 120;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - HH - 6;
  langhuisVorm(ctx, cx, cy, { lengte: 2.1, breedte: 0.95, wand: 20, dak: 32, hout: def.hout || '#6e4c30', riet: def.riet || '#9c8650', toeval: toevalVoor(naam) });
  // een rode banier met een witte golf (de dijk) op een paal voor de deur
  lijn(ctx, cx + 22, cy + 8, cx + 22, cy - 46, '#3a2a1a', 1.4);
  vlak(ctx, [[cx + 22, cy - 46], [cx + 36, cy - 44], [cx + 34, cy - 30], [cx + 22, cy - 32]], '#c23a2e');
  ctx.strokeStyle = '#f2eee4'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx + 23, cy - 38); ctx.quadraticCurveTo(cx + 27, cy - 42, cx + 29, cy - 38); ctx.quadraticCurveTo(cx + 31, cy - 34, cx + 34, cy - 38); ctx.stroke();
  return { beeld: doek, b, h, ax: b / 2, ay: cy + HH };
}

// Een klein langhuis als decor in het dorp (een tegel).
export function tekenLanghuis(naam, def) {
  const b = TB + 26;
  const h = 84;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - HH - 2;
  const toeval = toevalVoor(naam);
  langhuisVorm(ctx, cx, cy, { lengte: 0.95, breedte: 0.5, wand: 13, dak: 20, hout: def.hout || '#74503a', riet: def.riet || '#a89050', schilden: true, toeval });
  return { beeld: doek, b, h, ax: b / 2, ay: cy + HH };
}

// Een runensteen: grijze staande steen met een rode slang van runen.
export function tekenRunensteen(naam, def) {
  const b = TB;
  const h = 64;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx + 2, voet + 2, 11, 4.5, 'rgba(0,0,0,0.25)');
  vlak(ctx, [[cx - 8, voet + 2], [cx + 7, voet + 3], [cx + 8, voet - 26], [cx + 3, voet - 38], [cx - 5, voet - 37], [cx - 9, voet - 24]], '#8c8a84');
  vlak(ctx, [[cx + 1, voet + 3], [cx + 7, voet + 3], [cx + 8, voet - 26], [cx + 3, voet - 38], [cx + 1, voet - 37]], '#a7a49c');
  ctx.strokeStyle = '#b8402e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx - 5, voet - 2); ctx.bezierCurveTo(cx - 9, voet - 18, cx + 6, voet - 20, cx + 3, voet - 33); ctx.bezierCurveTo(cx, voet - 36, cx - 4, voet - 32, cx - 3, voet - 28); ctx.stroke();
  for (let i = 0; i < 6; i++) lijn(ctx, cx - 3 + (i % 2) * 3, voet - 8 - i * 4, cx - 1 + (i % 2) * 3, voet - 10 - i * 4, '#4a3a2e', 0.7);
  return { beeld: doek, b, h, ax: b / 2, ay: h };
}

// De witte dijk (White Dike). Vanaf het land loopt een grashelling zacht omhoog naar een witte kruin; aan de
// waterkant valt een muur van witte steen in het water. Bij de havens staat er een houten palissade op, en waar
// de dijk voor een haven ophoudt staat een witte poortpijler met een open houten deur: de poort naar de haven.
// Elke tegel kiest zijn plaatje op een sleutel (kaart.js dijkSleutel): welke buren ook dijk zijn (8 bits), aan welke
// kant het water ligt, palissade ja of nee, poort ja of nee en de richting van de haven. Plaatjes worden pas
// getekend als een tegel ze nodig heeft.
const DIJK_BUREN = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0], [16, 1, -1], [32, 1, 1], [64, -1, 1], [128, -1, -1]];
export const DIJK_ACHT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

function dijkPaal(ctx, x, y, hoog, breed = 4) {
  const l = x - breed / 2;
  const r = x + breed / 2;
  vlak(ctx, [[l, y], [l, y - hoog + 3], [x, y - hoog], [x, y]], '#5e4026');
  vlak(ctx, [[x, y], [x, y - hoog], [r, y - hoog + 3], [r, y]], '#8a6238');
}

function dijkTegel(naam, def, sleutel) {
  const b = 116;
  const h = 116;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = 70;
  const toeval = toevalVoor(naam + sleutel);
  const D = def.hoogte || 9;                       // hoogte van de kruin
  const scherm = (gx, gy, f) => [(gx - gy) * HB * f, (gx + gy) * HH * f];
  const naarEenheid = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const punten = [];
  for (const [bit, dx, dy] of DIJK_BUREN) if (sleutel & bit) punten.push(scherm(dx, dy, 0.52));
  const wi = (sleutel >> 8) & 15;
  const water = naarEenheid(wi ? DIJK_ACHT[wi - 1] : [1, 1]);
  const hout = !!(sleutel & 4096);                 // dicht bij het dorp: een houten muur in plaats van de witte dijk
  const poort = !!(sleutel & 8192);
  const hi = (sleutel >> 14) & 15;
  const haven = naarEenheid(hi ? DIJK_ACHT[hi - 1] : water);
  const voor = water[0] + water[1] > 0.2;          // het water ligt aan de kant van de kijker: de stenen muur is te zien

  // Een band langs de dijklijn, opgeschoven naar het water (f > 0) of naar het land (f < 0), op hoogte dy.
  const band = (breedte, kleur, f, dy, alfa = 1) => {
    const [ox, oy] = scherm(water[0], water[1], f);
    ctx.globalAlpha = alfa;
    ctx.strokeStyle = kleur;
    ctx.fillStyle = kleur;
    ctx.lineWidth = breedte;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (const [px, py] of punten) { ctx.moveTo(cx + ox, cy + oy + dy); ctx.lineTo(cx + px + ox, cy + py + oy + dy); }
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy + dy, breedte / 2, breedte / 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  const helling = () => {
    // gras dat vanaf het land omhoog loopt: brede, doorzichtige randen, naar boven steeds voller en lichter
    band(36, '#6c904e', -0.2, -0.5, 0.55);
    band(30, '#719552', -0.14, -2.5, 0.9);
    band(24, '#789b56', -0.09, -4.8, 1);
    band(19, '#8aa766', -0.04, -6.8, 1);
    band(16, '#c9d3ad', 0, -D + 1, 1);              // de overgang van gras naar wit
  };
  const muur = () => {
    // de muur van witte steen aan de waterkant, van de waterlijn tot de kruin
    band(19, '#8f8b7c', 0.17, 3);
    for (let dy = 2; dy >= -D; dy--) band(18, dy > 0 ? '#bdb8a7' : '#dcd8cb', 0.16, dy);
  };
  // De houten muur: een lage aarden wal met een palissade van puntige stammen erop, met twee regels ertussen.
  const houtMuur = () => {
    band(4, 'rgba(255,255,255,0.4)', 0.36, 4);       // schuim op de waterlijn
    band(20, '#6c5236', 0.12, 2);                    // natte aarde aan het water
    band(18, '#7d6040', 0.06, 0);
    band(14, '#6f8f4a', -0.04, -1.2);                // gras op de wal
    if (!punten.length) return;
    const [ox, oy] = scherm(water[0], water[1], 0.04);
    const palen = [];
    for (const [px, py] of punten) {
      const lang = Math.hypot(px, py);
      for (let d = 0; d < lang + 1; d += 4.6) palen.push({ x: cx + ox + px * d / lang, y: cy + oy - 1 + py * d / lang, hoog: 22 + toeval() * 4 });
    }
    palen.sort((a, c) => a.y - c.y);
    for (const pl of palen) dijkPaal(ctx, pl.x, pl.y, pl.hoog, 4.4);
    for (const p of punten) for (const v of [7, 16]) lijn(ctx, cx + ox, cy + oy - 1 - v, cx + ox + p[0], cy + oy - 1 + p[1] - v, '#3e2a16', 1.5);
  };
  if (hout) houtMuur();
  else {
    band(4, 'rgba(255,255,255,0.45)', 0.36, 4);       // schuim op de waterlijn
    if (voor) { helling(); muur(); } else { muur(); helling(); }
    // de kruin: wit kalkpad
    band(14, '#e4e0d4', 0.07, -D - 0.5);
    band(10, '#f3f1ea', 0.07, -D - 1.5);

    // voegen in de muur, alleen als je de muur ziet
    if (voor && punten.length) {
      const [ox, oy] = scherm(water[0], water[1], 0.16);
      for (const [px, py] of punten) {
        for (let t = 0.12; t < 1; t += 0.22) {
          for (const rij of [-2, -5.5]) {
            const x = cx + px * t + ox + (toeval() - 0.5) * 2;
            const y = cy + py * t + oy + 7 + rij;
            blok(ctx, x - 1.8, y, 3.6, 0.8, 'rgba(120,112,92,0.28)');
          }
        }
      }
    }

  }

  // poort: een witte pijler met een kap, een rode banier en een open houten deur naar de haven
  if (poort) {
    const [ox, oy] = scherm(water[0], water[1], 0.04);
    const px = cx + ox;
    const py = cy + oy - D - 1;
    const [hx, hy] = scherm(haven[0], haven[1], 0.42);
    const deurY = hout ? py + D + 1 : py;
    const deur = () => {
      const A = [px + hx * 0.3, deurY + hy * 0.3];
      const B = [px + hx, deurY + hy];
      const H = 17;
      vlak(ctx, [A, B, [B[0], B[1] - H], [A[0], A[1] - H]], '#7a5530');
      for (let k = 1; k < 5; k++) { const P = tussen(A, B, k / 5); lijn(ctx, P[0], P[1], P[0], P[1] - H, 'rgba(40,24,10,0.55)', 0.8); }
      for (const v of [4, 12]) lijn(ctx, A[0], A[1] - v, B[0], B[1] - v, '#2e2a26', 1.4);
    };
    if (hy < 0) deur();
    if (hout) {
      // een dikke houten poortpaal met een kap en een rode wimpel
      dijkPaal(ctx, px, py + D + 1, 34, 8);
      vlak(ctx, [[px - 7, py + D - 31], [px, py + D - 37], [px + 7, py + D - 31], [px, py + D - 27]], '#6b4a2c');
      dijkPaal(ctx, px, py + D - 35, 9, 1.6);
      vlak(ctx, [[px + 0.8, py + D - 43], [px + 11, py + D - 40], [px + 0.8, py + D - 37]], '#c23a2e');
    } else {
      steenBlok(ctx, px, py, 9, 4.5, 24, '#e8e4d8', toeval);
      vlak(ctx, [[px - 10, py - 24], [px, py - 29], [px + 10, py - 24], [px, py - 19]], '#b8322a');
      vlak(ctx, [[px - 10, py - 24], [px, py - 19], [px, py - 33]], '#8e2a22');
      vlak(ctx, [[px, py - 19], [px + 10, py - 24], [px, py - 33]], '#c23a2e');
      dijkPaal(ctx, px, py - 31, 10, 1.6);
      vlak(ctx, [[px + 0.8, py - 40], [px + 11, py - 37], [px + 0.8, py - 34]], '#c23a2e');
    }
    if (hy >= 0) deur();
  }
  return { beeld: doek, b, h, ax: cx, ay: cy + HH, geenSchaduw: true };
}

export function tekenDijk(naam, def) {
  const klaar = new Map();
  return {
    kies: 'dijk',
    maak(sleutel) {
      if (!klaar.has(sleutel)) klaar.set(sleutel, dijkTegel(naam, def, sleutel));
      return klaar.get(sleutel);
    },
  };
}

// Het erf rond de zaal van Rutger: platte, vertrapte aarde (niets dat over de zaal heen valt).
export function tekenErf(naam, def) {
  const b = TB;
  const h = TH + 2;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  for (let i = 0; i < 6; i++) ovaal(ctx, cx + (toeval() - 0.5) * 36, cy + (toeval() - 0.5) * 14, 4 + toeval() * 5, 1.6 + toeval() * 2, 'rgba(80,55,30,0.18)');
  return { beeld: doek, b, h, ax: b / 2, ay: h - 1 };
}

// --- Vissershut en vissersbootje (0.120.0, vanaf level 8) ---------------------------

// Een vissershut: een lage houten hut op korte palen aan de oever, met een rieten dak,
// een droogrek met vissen, een net tussen twee palen, een mand en een vat. Het bootje
// ligt er los naast (js/visserij.js).
export function tekenVissershut(naam, def) {
  const b = TB + 8;
  const h = TH + 52;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - 1 - HH;
  const hout = def.hout || '#8a6a44';
  const riet = def.riet || '#b89a5a';
  ovaal(ctx, cx + 2, voet + 2, HB - 4, HH - 2, 'rgba(0,0,0,0.2)');
  // een plankier aan de waterkant (voor)
  vlak(ctx, [[cx + 4, voet + 2], [cx + 26, voet + 13], [cx + 20, voet + 16], [cx - 2, voet + 5]], tint(hout, 0.12));
  for (let i = 1; i < 5; i++) lijn(ctx, cx + 4 - i * 1.2, voet + 2 + i * 0.6, cx + 26 - i * 1.2, voet + 13 + i * 0.6, 'rgba(50,30,15,0.35)', 0.5);
  for (const [x, y] of [[cx + 24, voet + 14], [cx + 19, voet + 17]]) blok(ctx, x - 1, y - 1, 2, 6, HOUT_DONKER);
  // de hut: twee wanden van planken op korte palen
  const px = cx - 6;
  const py = voet - 2;
  const w = 14;
  const wand = 13;
  for (const dx of [-w + 1, 0, w - 1]) blok(ctx, px + dx - 1, py + (dx === 0 ? w / 2 : 0) - 1, 2, 4, HOUT_DONKER);
  vlak(ctx, [[px - w, py - 2], [px, py + w / 2 - 2], [px, py + w / 2 - 2 - wand], [px - w, py - 2 - wand]], tint(hout, -0.3));
  vlak(ctx, [[px, py + w / 2 - 2], [px + w, py - 2], [px + w, py - 2 - wand], [px, py + w / 2 - 2 - wand]], tint(hout, -0.05));
  for (let r = 1; r < 4; r++) {
    lijn(ctx, px, py + w / 2 - 2 - r * 3.4, px + w, py - 2 - r * 3.4, 'rgba(0,0,0,0.18)', 0.5);
    lijn(ctx, px - w, py - 2 - r * 3.4, px, py + w / 2 - 2 - r * 3.4, 'rgba(0,0,0,0.18)', 0.5);
  }
  blok(ctx, px + 4, py - 9, 4.5, 8, '#3a2816');   // deur
  // een rieten dak, ruig aan de randen
  const top = py - 2 - wand;
  vlak(ctx, [[px - w - 3, top + 1], [px, top + w / 2 + 2], [px, top - 9], [px - w / 2 - 1, top - 13]], tint(riet, -0.18));
  vlak(ctx, [[px, top + w / 2 + 2], [px + w + 3, top + 1], [px + w / 2 + 1, top - 13], [px, top - 9]], riet);
  for (let i = 0; i < 9; i++) {
    const u = i / 8;
    lijn(ctx, px + (w + 3) * u, top + w / 2 + 2 - (w / 2 + 1) * u, px + (w + 3) * u - 0.6, top + w / 2 + 4.4 - (w / 2 + 1) * u, tint(riet, -0.3), 0.6);
  }
  lijn(ctx, px - w / 2 - 1, top - 13, px + w / 2 + 1, top - 13, tint(riet, -0.35), 1.2);
  // rook uit een pijpje
  blok(ctx, px + 5, top - 11, 2.4, 4, '#5a4a3a');
  // een droogrek met vissen (rechts)
  balk(ctx, cx + 12, voet - 1, cx + 12, voet - 20, 1.4);
  balk(ctx, cx + 26, voet + 6, cx + 26, voet - 13, 1.4);
  lijn(ctx, cx + 12, voet - 19, cx + 26, voet - 12, '#5a4028', 0.9);
  for (let i = 0; i < 4; i++) {
    const x = cx + 14.5 + i * 3.2;
    const y = voet - 17.6 + i * 1.6;
    lijn(ctx, x, y, x, y + 1.6, '#5a4028', 0.5);
    ovaal(ctx, x, y + 4.4, 1.1, 2.8, i % 2 ? '#aebfca' : '#c4ccd0');
    vlak(ctx, [[x, y + 7], [x - 1.4, y + 8.6], [x + 1.4, y + 8.6]], '#8fa4b2');
  }
  // een net tussen twee palen (links)
  balk(ctx, cx - 26, voet + 2, cx - 26, voet - 16, 1.3);
  balk(ctx, cx - 17, voet + 7, cx - 17, voet - 11, 1.3);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 26, voet - 15); ctx.lineTo(cx - 17, voet - 10); ctx.lineTo(cx - 17.5, voet + 2); ctx.quadraticCurveTo(cx - 22, voet + 3, cx - 25.6, voet - 2); ctx.closePath();
  ctx.fillStyle = 'rgba(150,130,90,0.35)';
  ctx.fill();
  ctx.clip();
  for (let i = -6; i < 8; i++) {
    lijn(ctx, cx - 28 + i * 2.2, voet - 18, cx - 22 + i * 2.2, voet + 6, 'rgba(70,50,30,0.55)', 0.4);
    lijn(ctx, cx - 28, voet - 18 + i * 2.4, cx - 15, voet - 12 + i * 2.4, 'rgba(70,50,30,0.55)', 0.4);
  }
  ctx.restore();
  for (let i = 0; i < 4; i++) ovaal(ctx, cx - 25 + i * 2.6, voet - 14.4 + i * 1.4, 0.9, 0.7, '#c96a3a');
  // een mand met vis en een vat
  vlak(ctx, [[cx - 6, voet + 6], [cx + 1, voet + 6], [cx, voet + 10], [cx - 5, voet + 10]], '#a8884a');
  for (const dx of [-4.4, -2.4, -0.6]) ovaal(ctx, cx + dx, voet + 5.6, 1, 0.8, '#b8c8d2');
  ovaal(ctx, cx + 8, voet + 9, 2.8, 1.4, '#5d4430');
  blok(ctx, cx + 5.2, voet + 3, 5.6, 6, '#6d4f32');
  ovaal(ctx, cx + 8, voet + 3, 2.8, 1.4, '#8a6a44');
  // een blauw wimpeltje op het dak
  lijn(ctx, px, top - 12, px, top - 24, '#3a2a1a', 0.9);
  vlak(ctx, [[px, top - 24], [px + 8, top - 22], [px, top - 20]], def.vlag || '#2f5fc4');
  return { beeld: doek, b, h, ax: b / 2, ay: h - 1 };
}

// Het vissersbootje: een open roeiboot met een visser met een blauwe muts, twee riemen en een
// klein bruin zeiltje. Varianten: 0/1 varen (rechts/links), 2/3 vissen (net uit, riemen binnen),
// 4/5 terug met een volle mand.
export function tekenVisboot(naam, def) {
  const maak = (richting, stand) => {
    const b = 56;
    const h = 52;
    const { doek, ctx } = nieuwDoek(b, h);
    if (richting < 0) { ctx.translate(b, 0); ctx.scale(-1, 1); }
    const cx = b / 2;
    const wl = h - 10;
    const romp = def.romp || '#7a5634';
    const kleur = def.kleur || '#2f5fc4';
    ovaal(ctx, cx, wl + 3, 18, 4, 'rgba(10,30,50,0.26)');
    if (stand !== 'vist') ovaal(ctx, cx - 18, wl + 2, 5, 1.5, 'rgba(255,255,255,0.35)');
    // romp
    ctx.fillStyle = romp;
    ctx.beginPath();
    ctx.moveTo(cx - 17, wl - 8);
    ctx.lineTo(cx + 18, wl - 9);
    ctx.quadraticCurveTo(cx + 15, wl + 2, cx + 6, wl + 2);
    ctx.lineTo(cx - 10, wl + 2);
    ctx.quadraticCurveTo(cx - 17, wl + 1, cx - 17, wl - 8);
    ctx.closePath();
    ctx.fill();
    lijn(ctx, cx - 16, wl - 4, cx + 16, wl - 5, 'rgba(0,0,0,0.25)', 0.7);
    vlak(ctx, [[cx - 17, wl - 8], [cx + 18, wl - 9], [cx + 18, wl - 7.6], [cx - 17, wl - 6.6]], tint(romp, 0.3));
    vlak(ctx, [[cx - 15, wl - 8], [cx + 16, wl - 9], [cx + 13, wl - 11], [cx - 12, wl - 10.4]], tint(romp, -0.25));   // binnenkant
    // een mand vis achterin
    if (stand !== 'vaar') {
      vlak(ctx, [[cx - 13, wl - 13], [cx - 6, wl - 13], [cx - 7, wl - 9], [cx - 12, wl - 9]], '#a8884a');
      if (stand === 'vol') for (const dx of [-11.4, -9.6, -7.8, -10.4]) ovaal(ctx, cx + dx, wl - 13.6 - (dx === -10.4 ? 1.2 : 0), 1, 0.8, '#b8c8d2');
    }
    // mastje met een klein bruin zeil (gereefd bij het vissen)
    balk(ctx, cx + 6, wl - 9, cx + 6, wl - 40, 1.5, HOUT_DONKER);
    if (stand === 'vist') {
      blok(ctx, cx - 2, wl - 36, 15, 2.6, '#8a6a4a');
    } else {
      ctx.fillStyle = '#9a7454';
      ctx.beginPath();
      ctx.moveTo(cx + 6.5, wl - 39); ctx.quadraticCurveTo(cx + 18, wl - 28, cx + 7, wl - 14); ctx.lineTo(cx + 6.5, wl - 14); ctx.closePath();
      ctx.fill();
      lijn(ctx, cx + 7, wl - 28, cx + 14, wl - 27, kleur, 1.4);   // een baan in teamkleur
    }
    vlak(ctx, [[cx + 6, wl - 40], [cx + 12, wl - 39], [cx + 6, wl - 38]], kleur);
    // de visser: lijf, hoofd met muts
    const vx = cx - 2;
    blok(ctx, vx - 3, wl - 19, 6, 9, '#5f7a8a');
    ovaal(ctx, vx, wl - 22, 2.6, 2.8, '#e0b48a');
    vlak(ctx, [[vx - 3, wl - 23], [vx + 3, wl - 23], [vx + 1, wl - 27.5]], kleur);
    if (stand === 'vist') {
      // armen vooruit, een lijn en het net naar het water
      lijn(ctx, vx + 2, wl - 17, vx + 9, wl - 20, '#5f7a8a', 2);
      lijn(ctx, vx + 9, wl - 20, cx + 22, wl - 4, 'rgba(70,50,30,0.7)', 0.6);
      lijn(ctx, vx + 9, wl - 20, cx + 25, wl - 1, 'rgba(70,50,30,0.6)', 0.5);
      ovaal(ctx, cx + 23.5, wl - 1.5, 3, 1.2, 'rgba(150,130,90,0.45)');
    } else {
      // roeien: twee riemen schuin het water in
      lijn(ctx, vx + 1, wl - 16, vx - 12, wl + 4, '#6b4a2c', 1.3);
      lijn(ctx, vx + 2, wl - 16, vx + 12, wl + 3, tint('#6b4a2c', 0.2), 1.3);
      ovaal(ctx, vx - 12.5, wl + 4, 2.4, 0.9, 'rgba(255,255,255,0.4)');
    }
    return { beeld: doek, b, h, ax: cx, ay: wl };
  };
  return { varianten: [maak(1, 'vaar'), maak(-1, 'vaar'), maak(1, 'vist'), maak(-1, 'vist'), maak(1, 'vol'), maak(-1, 'vol')] };
}

// --- Het Architectengilde en zijn tien wonderen (beloning level 10) ---------
// Elk wonder heeft een eigen silhouet en een gouden plaat op de sokkel, zodat ze
// tussen gewone gebouwen opvallen. Zelf getekend; een eigen plaatje kan later via "sprite".
export function tekenWonder(naam, def) {
  const b = 84;
  const h = 150;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const cy = h - 1 - HH;
  const toeval = toevalVoor(naam);
  const acc = def.kleur || '#d4a83a';
  const sokkel = () => {
    ovaal(ctx, cx + 1, cy + 2, 34, 15, 'rgba(0,0,0,0.3)');
    steenBlok(ctx, cx, cy, 25, 12.5, 4, '#8f897c', toeval);
  };
  const L = [cx - 25, cy], B = [cx, cy + 12.5], R = [cx + 25, cy];
  const voor = (t, hoog) => { const p = tussen(B, R, t); return [p[0], p[1] - hoog]; };   // plek op de lichte voorwand
  const links = (t, hoog) => { const p = tussen(L, B, t); return [p[0], p[1] - hoog]; };  // plek op de donkere wand
  const plaat = () => {   // gouden plaat op de sokkel
    const p = tussen(B, R, 0.5);
    blok(ctx, p[0] - 5, p[1] - 3.2, 10, 2.8, '#2a1d12');
    blok(ctx, p[0] - 4.4, p[1] - 2.9, 8.8, 2.1, acc);
  };
  const glans = (x, y, r, kleur) => { ovaal(ctx, x, y, r * 1.9, r * 1.9, kleur.replace('A', '0.12')); ovaal(ctx, x, y, r * 1.2, r * 1.2, kleur.replace('A', '0.24')); };
  const venster = (p, hoog = 9) => warmVenster(ctx, p[0], p[1] - hoog, hoog);
  const stijl = def.stijl;

  if (stijl === 'gilde') {
    // Architectengilde: een gemetselde hal met een groot tekenraam, een koperen koepel en passer en winkelhaak.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 22, 11, 24, def.wand || '#d9cfb6', toeval);
    dakPiramide(ctx, cx, cy - 28, 24, 12, 16, ['#2f5a63', '#3f7a85']);
    for (const t of [0.25, 0.75]) venster(voor(t, 8), 9);
    const ap = voor(0.5, 6); vlak(ctx, [[ap[0] - 4, ap[1]], [ap[0] - 4, ap[1] - 12], [ap[0], ap[1] - 16], [ap[0] + 4, ap[1] - 12], [ap[0] + 4, ap[1]]], '#2a1d12');
    vlak(ctx, [[ap[0] - 3, ap[1]], [ap[0] - 3, ap[1] - 11.5], [ap[0], ap[1] - 14.6], [ap[0] + 3, ap[1] - 11.5], [ap[0] + 3, ap[1]]], '#7a4a2a');
    // winkelhaak en passer op de gevel
    const e = links(0.5, 18); lijn(ctx, e[0] - 5, e[1] - 6, e[0] - 5, e[1] + 5, acc, 1.6); lijn(ctx, e[0] - 5, e[1] + 5, e[0] + 5, e[1] + 7, acc, 1.6);
    lijn(ctx, e[0] + 3, e[1] - 6, e[0] + 1, e[1] + 6, '#e8e0cc', 1.2); lijn(ctx, e[0] + 3, e[1] - 6, e[0] + 6, e[1] + 6, '#e8e0cc', 1.2);
    ovaal(ctx, cx, cy - 46, 3, 3, acc); lijn(ctx, cx, cy - 47, cx, cy - 56, '#3a2a1c', 1.4); vlaggetje(ctx, cx, cy - 46, def.banier || '#2f5fc4');
    plaat();
  } else if (stijl === 'haardhal') {
    // Haardhal: een lange, warme houten hal met een enorme schoorsteen en een gloeiende haard in de deur.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 22, 11, 16, '#a2754a', toeval);
    dakPiramide(ctx, cx, cy - 20, 24, 12, 18, ['#7a2f26', '#9a3d30']);
    steenBlok(ctx, cx + 11, cy - 24, 5, 2.5, 34, '#9d9484', toeval);
    for (const [dy, r] of [[-62, 3], [-70, 4], [-79, 5]]) ovaal(ctx, cx + 12, cy + dy, r, r * 0.85, 'rgba(210,205,200,0.45)');
    const d = voor(0.4, 4); blok(ctx, d[0] - 5, d[1] - 13, 10, 13, '#1e130a'); glans(d[0], d[1] - 6, 9, 'rgba(255,150,50,A)');
    vlak(ctx, [[d[0] - 3, d[1]], [d[0] - 2, d[1] - 6], [d[0], d[1] - 3], [d[0] + 1, d[1] - 8], [d[0] + 3, d[1]]], '#f08a1a');
    venster(voor(0.78, 4), 8); venster(links(0.5, 3), 8);
    plaat();
  } else if (stijl === 'houtkathedraal') {
    // Houtkathedraal: een hoge houten kerk met een spitse gevel, twee torentjes en een boom op het raam.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 20, 10, 30, '#b88a58', toeval);
    dakPiramide(ctx, cx, cy - 34, 22, 11, 30, ['#4f6a3a', '#6b8c4a']);
    for (const s of [-1, 1]) { steenBlok(ctx, cx + s * 17, cy - 3 + (s > 0 ? 3 : -3), 5, 2.5, 38, '#a2754a', toeval); dakPiramide(ctx, cx + s * 17, cy - 41 + (s > 0 ? 3 : -3), 6, 3, 18, ['#4f6a3a', '#6b8c4a']); }
    const r = voor(0.5, 14); vlak(ctx, [[r[0] - 5, r[1] + 12], [r[0] - 5, r[1] + 1], [r[0], r[1] - 8], [r[0] + 5, r[1] + 1], [r[0] + 5, r[1] + 12]], '#2a1d12');
    vlak(ctx, [[r[0] - 3.6, r[1] + 11], [r[0] - 3.6, r[1] + 1.6], [r[0], r[1] - 5.6], [r[0] + 3.6, r[1] + 1.6], [r[0] + 3.6, r[1] + 11]], '#f0b550');
    lijn(ctx, r[0], r[1] + 11, r[0], r[1] - 1, '#3d6a2a', 1.4); ovaal(ctx, r[0], r[1] - 1, 3.2, 2.6, '#4f8a3a');
    ovaal(ctx, cx, cy - 66, 2.2, 2.2, acc); lijn(ctx, cx, cy - 66, cx, cy - 74, acc, 1.4); lijn(ctx, cx - 3, cy - 70, cx + 3, cy - 70, acc, 1.4);
    plaat();
  } else if (stijl === 'steencolossus') {
    // Steencolossus: een trapsgewijs blok van graniet met kopererts, een pikhouweel en een hamer als wapenschild.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 24, 12, 18, '#7d7a78', toeval);
    steenBlok(ctx, cx, cy - 22, 17, 8.5, 22, '#8e8a86', toeval);
    steenBlok(ctx, cx, cy - 44, 10, 5, 22, '#a09b96', toeval);
    for (const [px, py, kl] of [[-18, -10, '#b87333'], [-8, -14, '#d98a3a'], [15, -8, '#b87333'], [20, -13, '#d98a3a']]) ovaal(ctx, cx + px, cy + py + 6, 2.6, 1.6, kl);
    const k = voor(0.5, 22); lijn(ctx, k[0] - 6, k[1] + 3, k[0] + 6, k[1] - 5, '#5a3a1c', 1.8); vlak(ctx, [[k[0] + 3, k[1] - 7], [k[0] + 10, k[1] - 6], [k[0] + 8, k[1] - 2]], '#cfd4db');
    lijn(ctx, k[0] + 5, k[1] + 3, k[0] - 5, k[1] - 5, '#5a3a1c', 1.8); blok(ctx, k[0] - 8, k[1] - 8, 6, 3.4, '#9aa0a8');
    blok(ctx, cx - 2, cy - 72, 4, 6, '#b87333'); glans(cx, cy - 72, 7, 'rgba(255,170,70,A)');
    plaat();
  } else if (stijl === 'korenschuur') {
    // Gouden graanschuur: een ronde silo met strodak, korenschoven en zakken tegen de wand.
    sokkel();
    ronde(ctx, cx, cy - 3, 19, 36, '#e2b64a');
    for (let k = -3; k <= 3; k++) lijn(ctx, cx + k * 5.4, cy - 38, cx + k * 5.4, cy - 3 + Math.sqrt(1 - (k * 5.4 / 19) ** 2) * 9, 'rgba(110,70,10,0.28)', 0.7);
    for (const y of [-12, -24]) { ctx.strokeStyle = 'rgba(110,70,10,0.45)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(cx, cy - 3 - y, 19, 9.5, 0, 0.04 * Math.PI, 0.96 * Math.PI); ctx.stroke(); }
    kegel(ctx, cx, cy - 40, 19, 30, ['#a6783a', '#c8964a']);
    for (let k = 1; k < 6; k++) lijn(ctx, cx, cy - 70, cx - 21 + k * 7, cy - 40, 'rgba(60,35,10,0.35)', 0.6);
    const d = voor(0.45, 3); blok(ctx, d[0] - 4, d[1] - 12, 8, 12, '#3a2614');
    for (const [dx, dy] of [[-10, 2], [-6, 5], [11, 4]]) { ovaal(ctx, d[0] + dx + 6, d[1] + dy + 1, 3.4, 2.4, '#d8c79a'); ovaal(ctx, d[0] + dx + 6, d[1] + dy - 1, 2.6, 2, '#e8dcb4'); }
    ovaal(ctx, cx, cy - 71, 2.4, 2.4, acc); lijn(ctx, cx, cy - 71, cx, cy - 80, '#3a2a1c', 1.2);
    for (const a of [-0.6, 0, 0.6]) lijn(ctx, cx, cy - 80, cx + Math.sin(a) * 5, cy - 80 - Math.cos(a) * 6, '#e8c050', 1.2);
    plaat();
  } else if (stijl === 'beurs') {
    // Handelsbeurs: wit marmer met vier zuilen, een driehoekig fronton en een gouden munt op het dak.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 22, 11, 22, '#e6e1d4', toeval);
    for (const t of [0.14, 0.38, 0.62, 0.86]) { const p = voor(t, 4); blok(ctx, p[0] - 2.2, p[1] - 22, 4.4, 22, '#f4efe2'); blok(ctx, p[0] - 2.2, p[1] - 22, 1.6, 22, '#cfc9ba'); blok(ctx, p[0] - 3, p[1] - 24, 6, 2, '#f4efe2'); }
    const f1 = voor(0.04, 26), f2 = voor(0.96, 26), f3 = voor(0.5, 40);
    vlak(ctx, [[f1[0] - 3, f1[1]], f3, [f2[0] + 3, f2[1]]], '#d9d3c3'); vlak(ctx, [[f1[0] - 3, f1[1]], [f3[0], f3[1]], [f3[0], f3[1] + 4], [f1[0] - 3, f1[1] + 4]], '#cbc4b2');
    ovaal(ctx, f3[0], f3[1] - 3, 6.4, 6.4, '#8a6a10'); ovaal(ctx, f3[0], f3[1] - 3, 5.4, 5.4, '#e9c24a'); lijn(ctx, f3[0], f3[1] - 6.5, f3[0], f3[1] + 0.5, '#8a6a10', 1.4);
    dakPiramide(ctx, cx - 2, cy - 27, 20, 10, 12, ['#a89f8a', '#c2baa4']);
    plaat();
  } else if (stijl === 'valkenspits') {
    // Valkenspits: een slanke steile toren met pijlsleuven, een blauwe leien spits en een zilveren valk.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 13, 6.5, 70, '#9a9fae', toeval);
    for (const hoog of [20, 38, 56]) { const p = voor(0.5, hoog + 4); lijn(ctx, p[0] + 4, p[1], p[0] + 4, p[1] - 8, '#1d1a14', 2); }
    steenBlok(ctx, cx, cy - 74, 16, 8, 4, '#b3b8c6', toeval);
    dakPiramide(ctx, cx, cy - 78, 14, 7, 26, ['#2f4f8a', '#3f6cb4']);
    lijn(ctx, cx, cy - 104, cx, cy - 112, '#3a2a1c', 1.2);
    vlak(ctx, [[cx - 8, cy - 112], [cx - 2, cy - 116], [cx, cy - 113], [cx + 2, cy - 116], [cx + 8, cy - 112], [cx + 2, cy - 112], [cx, cy - 108], [cx - 2, cy - 112]], '#d7dbe2');
    ovaal(ctx, cx + 1, cy - 115, 1.4, 1.4, '#d7dbe2');
    plaat();
  } else if (stijl === 'heldenbanier') {
    // Heldenbanier: een houten pyloon met drie enorme banieren en gekruiste zwaarden bovenop.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 14, 7, 14, '#8a6a46', toeval);
    for (const [dx, kl] of [[-14, def.banier || '#2f5fc4'], [0, '#c23a2e'], [14, def.banier || '#2f5fc4']]) {
      const top = cy - (dx === 0 ? 96 : 80);
      lijn(ctx, cx + dx, cy - 6, cx + dx, top, '#3a2a1c', 2.4);
      vlak(ctx, [[cx + dx + 1, top + 3], [cx + dx + 15, top + 6], [cx + dx + 15, top + 36], [cx + dx + 8, top + 31], [cx + dx + 1, top + 36]], kl);
      vlak(ctx, [[cx + dx + 1, top + 3], [cx + dx + 4, top + 4], [cx + dx + 4, top + 33], [cx + dx + 1, top + 36]], 'rgba(0,0,0,0.25)');
      ovaal(ctx, cx + dx + 8, top + 15, 3, 3, acc); lijn(ctx, cx + dx + 8, top + 18, cx + dx + 8, top + 28, '#f1ead6', 1.2);
      ovaal(ctx, cx + dx, top - 1, 2, 2, acc);
    }
    lijn(ctx, cx - 7, cy - 108, cx + 7, cy - 96, '#cfd4db', 1.6); lijn(ctx, cx + 7, cy - 108, cx - 7, cy - 96, '#cfd4db', 1.6);
    plaat();
  } else if (stijl === 'schildobelisk') {
    // Schildobelisk: een zwarte obelisk met een groot schild en blauwe, gloeiende runen.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 18, 9, 8, '#5d5a63', toeval);
    vlak(ctx, [[cx - 11, cy - 11], [cx, cy - 5.5], [cx, cy - 104], [cx - 3, cy - 102]], '#2f2d38');
    vlak(ctx, [[cx, cy - 5.5], [cx + 11, cy - 11], [cx + 3, cy - 102], [cx, cy - 104]], '#403d4c');
    vlak(ctx, [[cx - 3, cy - 102], [cx, cy - 104], [cx + 3, cy - 102], [cx, cy - 112]], '#5a5668');
    const s = [cx + 5.5, cy - 60]; glans(s[0], s[1], 12, 'rgba(90,170,255,A)');
    vlak(ctx, [[s[0] - 7, s[1] - 9], [s[0] + 7, s[1] - 9], [s[0] + 7, s[1] + 3], [s[0], s[1] + 12], [s[0] - 7, s[1] + 3]], '#1f2a44');
    vlak(ctx, [[s[0] - 5.4, s[1] - 7.5], [s[0] + 5.4, s[1] - 7.5], [s[0] + 5.4, s[1] + 2.4], [s[0], s[1] + 9.5], [s[0] - 5.4, s[1] + 2.4]], '#4a8fe0');
    lijn(ctx, s[0], s[1] - 7, s[0], s[1] + 8, '#d7e8ff', 1.2); lijn(ctx, s[0] - 5, s[1] - 1, s[0] + 5, s[1] - 1, '#d7e8ff', 1.2);
    for (const y of [-30, -42, -80, -90]) { lijn(ctx, cx + 4, cy + y, cx + 4 + 3, cy + y - 2, '#6fb3ff', 1.1); lijn(ctx, cx + 7, cy + y - 2, cx + 7, cy + y + 3, '#6fb3ff', 1.1); }
    plaat();
  } else if (stijl === 'genezingstempel') {
    // Tempel der genade: een rond marmeren paviljoen met zuilen, een lichte koepel en een zachte gloed.
    sokkel();
    glans(cx, cy - 24, 16, 'rgba(150,255,200,A)');
    ovaal(ctx, cx, cy - 4, 22, 11, '#d9d6cc');
    for (const a of [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92]) { const ang = a * Math.PI; const px = cx + Math.cos(ang + Math.PI) * 19, py = cy - 3 + Math.sin(ang) * 9; if (Math.sin(ang) > 0.05) { blok(ctx, px - 1.8, py - 26, 3.6, 26, '#f4efe2'); blok(ctx, px - 1.8, py - 26, 1.3, 26, '#cfc9ba'); } }
    ovaal(ctx, cx, cy - 28, 22, 11, '#e9e5d8');
    vlak(ctx, [[cx - 22, cy - 28], [cx - 16, cy - 50], [cx, cy - 60], [cx + 16, cy - 50], [cx + 22, cy - 28], [cx, cy - 17]], '#7fc9b4');
    vlak(ctx, [[cx, cy - 17], [cx + 22, cy - 28], [cx + 16, cy - 50], [cx, cy - 60]], '#9ae0cb');
    lijn(ctx, cx, cy - 60, cx, cy - 70, acc, 1.6); lijn(ctx, cx - 4, cy - 66, cx + 4, cy - 66, acc, 1.6);
    ovaal(ctx, cx, cy - 20, 5, 4, 'rgba(255,255,255,0.7)'); lijn(ctx, cx, cy - 25, cx, cy - 15, '#3d9a6a', 1.6); lijn(ctx, cx - 4.5, cy - 20, cx + 4.5, cy - 20, '#3d9a6a', 1.6);
    plaat();
  } else if (stijl === 'verzamelhal') {
    // Verzamelhal: een vestingzaal met twee kantelentorens, een grote deur en een oorlogstrom.
    sokkel();
    steenBlok(ctx, cx, cy - 4, 20, 10, 22, '#9b958a', toeval);
    for (const s of [-1, 1]) { const tx = cx + s * 20, ty = cy - 2 + (s > 0 ? 4 : -4); ronde(ctx, tx, ty, 8, 40, '#8a847a'); ovaal(ctx, tx, ty - 40, 8.6, 4.5, '#a8a296'); kegel(ctx, tx, ty - 41, 8, 20, [def.banier ? '#1f3f86' : '#4a5a8a', def.banier || '#2f5fc4']); vlaggetje(ctx, tx, ty - 59, def.banier || '#2f5fc4'); }
    const d = voor(0.5, 4); vlak(ctx, [[d[0] - 6, d[1]], [d[0] - 6, d[1] - 12], [d[0], d[1] - 18], [d[0] + 6, d[1] - 12], [d[0] + 6, d[1]]], '#2a1d12');
    vlak(ctx, [[d[0] - 4.6, d[1]], [d[0] - 4.6, d[1] - 11.5], [d[0], d[1] - 16], [d[0] + 4.6, d[1] - 11.5], [d[0] + 4.6, d[1]]], '#6a4a2a');
    ovaal(ctx, d[0], d[1] - 4, 3.6, 3.6, '#7a2f26'); ovaal(ctx, d[0], d[1] - 4, 3, 3, '#c8b48a');
    lijn(ctx, cx - 10, cy - 38, cx - 4, cy - 28, '#cfd4db', 1.4); lijn(ctx, cx - 4, cy - 38, cx - 10, cy - 28, '#cfd4db', 1.4);
    plaat();
  } else {
    throw new Error(`assets.json: onbekende wonderstijl "${stijl}" bij ${naam}`);
  }
  return { beeld: doek, b, h, ax: cx, ay: h - 1 };
}

// ---------------------------------------------------------------- Fortifications (0.205.0, Store)
// Spike Pit: een kuil met puntige palen, half onder takken. Ligt plat op de grond (laag kaart.val).
export function tekenKuil(naam, def) {
  const b = TB;
  const h = TH + 10;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  // het gat
  ovaal(ctx, cx, voet, 17, 8, tint(def.kleur, -0.45));
  ovaal(ctx, cx, voet + 1, 14, 6.2, '#1e150c');
  // puntige palen
  for (const [dx, dy] of [[-8, 1], [-3, -2], [3, 2], [8, -1], [0, 3], [-5, 3], [6, 3]]) {
    lijn(ctx, cx + dx, voet + dy + 2, cx + dx * 0.9, voet + dy - 6, '#8a6a42', 1.4);
    lijn(ctx, cx + dx * 0.9, voet + dy - 6, cx + dx * 0.88, voet + dy - 8, '#d8c9a8', 1);
  }
  // takken en bladeren eroverheen (de camouflage)
  ctx.globalAlpha = 0.85;
  for (const [x1, y1, x2, y2] of [[-15, -1, 9, 4], [-11, 5, 14, -2], [-4, -5, 6, 6]]) lijn(ctx, cx + x1, voet + y1, cx + x2, voet + y2, '#6b5232', 1.2);
  for (const [dx, dy, k] of [[-10, 1, '#5f7a34'], [7, -2, '#6d8a3a'], [2, 4, '#57702f'], [-3, -3, '#728f40'], [12, 2, '#5f7a34']]) ovaal(ctx, cx + dx, voet + dy, 2.6, 1.3, k);
  ctx.globalAlpha = 1;
  return { beeld: doek, b, h, ax: cx, ay: h, geenSchaduw: true };
}

// Caltrops: ijzeren kraaienpoten verspreid over de tegel.
export function tekenKraaienpoot(naam, def) {
  const b = TB;
  const h = TH + 4;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  const punten = [[-14, 0], [-8, -4], [-6, 4], [0, -6], [1, 1], [6, 5], [8, -3], [14, 1], [-2, 7], [-11, 3], [11, -6], [4, -9]];
  for (const [dx, dy] of punten) {
    const x = cx + dx, y = voet + dy * 0.9;
    ovaal(ctx, x + 0.6, y + 0.6, 2.2, 1, 'rgba(0,0,0,0.25)');
    lijn(ctx, x - 1.8, y + 0.8, x + 1.8, y - 0.8, tint(def.kleur, -0.2), 1);
    lijn(ctx, x - 1.2, y - 1.1, x + 1.2, y + 1.1, def.kleur, 1);
    lijn(ctx, x, y, x, y - 2.4, tint(def.kleur, 0.3), 0.9);
  }
  return { beeld: doek, b, h, ax: cx, ay: h, geenSchaduw: true };
}

// Cistern: een vierkante stenen bak vol water onder een houten afdak met een gieter.
export function tekenRegenbak(naam, def) {
  const b = TB;
  const h = 58;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx + 2, voet + 3, 18, 7, 'rgba(0,0,0,0.24)');
  // stenen bak (ruitvorm)
  const L = 14, D = 7, Z = 9;
  vlak(ctx, [[cx - L, voet - Z], [cx, voet - Z + D], [cx, voet + D], [cx - L, voet]], tint(def.kleur, -0.25));
  vlak(ctx, [[cx, voet - Z + D], [cx + L, voet - Z], [cx + L, voet], [cx, voet + D]], tint(def.kleur, -0.05));
  vlak(ctx, [[cx - L, voet - Z], [cx, voet - Z - D], [cx + L, voet - Z], [cx, voet - Z + D]], tint(def.kleur, 0.15));
  vlak(ctx, [[cx - L + 3, voet - Z], [cx, voet - Z - D + 1.5], [cx + L - 3, voet - Z], [cx, voet - Z + D - 1.5]], '#3f7fa8');
  lijn(ctx, cx - 6, voet - Z - 1, cx + 2, voet - Z - 3, 'rgba(255,255,255,0.55)', 0.8);
  for (const y of [voet - 5, voet - 1]) { lijn(ctx, cx - L, y - 4, cx, y + D - 4, 'rgba(40,30,15,0.3)', 0.6); lijn(ctx, cx, y + D - 4, cx + L, y - 4, 'rgba(40,30,15,0.3)', 0.6); }
  // afdak op twee palen met een goot
  blok(ctx, cx - L + 1, voet - Z - 22, 1.8, 20, '#5a4028');
  blok(ctx, cx + L - 3, voet - Z - 22, 1.8, 20, '#4a3420');
  vlak(ctx, [[cx - L - 3, voet - Z - 20], [cx, voet - Z - 32], [cx + L + 3, voet - Z - 20], [cx, voet - Z - 15]], def.dak);
  vlak(ctx, [[cx - L - 3, voet - Z - 20], [cx, voet - Z - 32], [cx, voet - Z - 15]], 'rgba(0,0,0,0.22)');
  lijn(ctx, cx + L + 1, voet - Z - 19, cx + L - 2, voet - Z - 4, '#4a6b7a', 1.6);   // goot
  // emmer
  blok(ctx, cx + L - 1, voet - 4, 4, 4.5, '#6b4a2b');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Alarm Bell: een bronzen klok in een houten galg met een dakje en een touw.
export function tekenAlarmklok(naam, def) {
  const b = TB;
  const h = 74;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2;
  const voet = h - HH;
  ovaal(ctx, cx + 2, voet + 3, 13, 5.5, 'rgba(0,0,0,0.24)');
  ovaal(ctx, cx, voet, 10, 4.5, '#8f8778');   // stenen voet
  // twee staanders en een balk
  blok(ctx, cx - 9, voet - 44, 2.6, 44, def.hout);
  blok(ctx, cx + 6.4, voet - 44, 2.6, 44, tint(def.hout, -0.15));
  lijn(ctx, cx - 9, voet - 6, cx - 3, voet - 18, def.hout, 1.4);
  lijn(ctx, cx + 9, voet - 6, cx + 3, voet - 18, def.hout, 1.4);
  blok(ctx, cx - 11, voet - 45, 22, 3, tint(def.hout, 0.1));
  // dakje
  vlak(ctx, [[cx - 14, voet - 44], [cx, voet - 56], [cx + 14, voet - 44]], '#7a3b2a');
  vlak(ctx, [[cx - 14, voet - 44], [cx, voet - 56], [cx, voet - 44]], 'rgba(0,0,0,0.22)');
  // de klok
  ctx.fillStyle = def.kleur;
  ctx.beginPath();
  ctx.moveTo(cx - 3.5, voet - 41);
  ctx.quadraticCurveTo(cx - 5, voet - 33, cx - 8, voet - 28);
  ctx.lineTo(cx + 8, voet - 28);
  ctx.quadraticCurveTo(cx + 5, voet - 33, cx + 3.5, voet - 41);
  ctx.closePath();
  ctx.fill();
  vlak(ctx, [[cx - 3.5, voet - 41], [cx - 8, voet - 28], [cx - 3, voet - 28], [cx - 1, voet - 41]], 'rgba(0,0,0,0.18)');
  lijn(ctx, cx + 2, voet - 39, cx + 4.5, voet - 30, 'rgba(255,240,190,0.6)', 1);
  ovaal(ctx, cx, voet - 28, 8, 1.8, tint(def.kleur, -0.35));
  ovaal(ctx, cx, voet - 26.5, 1.6, 1.6, '#3a2a14');   // klepel
  lijn(ctx, cx + 1, voet - 27, cx + 5, voet - 8, '#c9b98f', 0.8);   // touw
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// ---------------------------------------------------------------- Fortifications, ronde 2 (0.209.0)
// Deze vijf zitten op een muur, poort of toren (laag kaart.opbouw): het plaatje staat boven de voet van de tegel
// en wordt vlak na dat bouwwerk getekend.
const OPH = 96;

// Hoarding: een houten dak op palen boven de kantelen van de muur.
export function tekenDak(naam, def) {
  const b = TB, h = OPH;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2, voet = h - HH, z = 40;
  for (const dx of [-14, -4, 6, 14]) blok(ctx, cx + dx - 1, voet - z - 12, 2.2, 13, '#5a4028');
  vlak(ctx, [[cx - 20, voet - z - 11], [cx, voet - z - 22], [cx + 20, voet - z - 11], [cx, voet - z]], def.kleur);
  vlak(ctx, [[cx - 20, voet - z - 11], [cx, voet - z - 22], [cx, voet - z]], 'rgba(0,0,0,0.2)');
  for (let k = -3; k <= 3; k++) lijn(ctx, cx + k * 5, voet - z - 11 - (12 - Math.abs(k) * 1.6), cx + k * 5, voet - z - 1 + (k < 0 ? 0 : 0), 'rgba(40,24,10,0.35)', 0.7);
  lijn(ctx, cx - 20, voet - z - 11, cx, voet - z, '#3d2a14', 1);
  lijn(ctx, cx + 20, voet - z - 11, cx, voet - z, '#3d2a14', 1);
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Drawbridge: houten brugdek dat neerligt voor de poort, met twee kettingen omhoog.
export function tekenOphaalbrug(naam, def) {
  const b = TB, h = OPH;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2, voet = h - HH;
  vlak(ctx, [[cx - 14, voet + 4], [cx, voet - 3], [cx + 14, voet + 4], [cx, voet + 11]], def.kleur);
  vlak(ctx, [[cx - 14, voet + 4], [cx, voet + 11], [cx, voet + 14], [cx - 14, voet + 7]], tint(def.kleur, -0.3));
  vlak(ctx, [[cx, voet + 11], [cx + 14, voet + 4], [cx + 14, voet + 7], [cx, voet + 14]], tint(def.kleur, -0.15));
  for (let k = -2; k <= 2; k++) lijn(ctx, cx + k * 4.5 - 4, voet + 5 + k * 0.5 + 4, cx + k * 4.5 + 4, voet + 5 + k * 0.5 - 4, 'rgba(30,18,6,0.4)', 0.7);
  for (const dx of [-12, 12]) lijn(ctx, cx + dx, voet + 4, cx + dx * 0.55, voet - 52, '#8d939b', 1.2);
  ovaal(ctx, cx - 6.6, voet - 52, 1.8, 1.8, '#5b6068');
  ovaal(ctx, cx + 6.6, voet - 52, 1.8, 1.8, '#5b6068');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Iron Portcullis: een ijzeren rooster voor de poort.
export function tekenValhek(naam, def) {
  const b = TB, h = OPH;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2, voet = h - HH;
  for (let k = -3; k <= 3; k++) { lijn(ctx, cx + k * 3.2, voet - 3, cx + k * 3.2, voet - 40, def.kleur, 1.4); lijn(ctx, cx + k * 3.2, voet - 3, cx + k * 3.2, voet + 1, tint(def.kleur, 0.4), 1); }
  for (const z of [10, 20, 30]) lijn(ctx, cx - 10, voet - z, cx + 10, voet - z, tint(def.kleur, -0.15), 1.2);
  lijn(ctx, cx - 10, voet - 40, cx + 10, voet - 40, tint(def.kleur, -0.3), 2);
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Sally Port: een klein houten deurtje met ijzerbeslag in de muur.
export function tekenUitval(naam, def) {
  const b = TB, h = OPH;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2, voet = h - HH;
  ctx.fillStyle = def.kleur;
  ctx.beginPath(); ctx.moveTo(cx - 6, voet - 1); ctx.lineTo(cx - 6, voet - 18); ctx.quadraticCurveTo(cx, voet - 27, cx + 6, voet - 18); ctx.lineTo(cx + 6, voet - 1); ctx.closePath(); ctx.fill();
  lijn(ctx, cx, voet - 24, cx, voet - 1, 'rgba(30,18,6,0.5)', 0.8);
  for (const z of [7, 15]) lijn(ctx, cx - 6, voet - z, cx + 6, voet - z, '#4a4f56', 1.4);
  ovaal(ctx, cx + 3, voet - 10, 1.2, 1.2, '#c9a75a');
  return { beeld: doek, b, h, ax: cx, ay: h };
}

// Beacon Fire: een ijzeren vuurmand met vlammen bovenop de toren.
export function tekenBaken(naam, def) {
  const b = TB, h = 130;
  const { doek, ctx } = nieuwDoek(b, h);
  const cx = b / 2, voet = h - HH, z = 78;
  ovaal(ctx, cx, voet - z, 8, 3.6, '#3a3d42');
  blok(ctx, cx - 6, voet - z - 6, 12, 6, '#4a4f56');
  ovaal(ctx, cx, voet - z - 6, 7, 3, '#2a2c30');
  vlak(ctx, [[cx - 6, voet - z - 6], [cx - 3, voet - z - 20], [cx, voet - z - 11], [cx + 3, voet - z - 24], [cx + 6, voet - z - 6]], def.kleur);
  vlak(ctx, [[cx - 3, voet - z - 6], [cx, voet - z - 16], [cx + 3, voet - z - 6]], '#f5d04a');
  return { beeld: doek, b, h, ax: cx, ay: h };
}
