// SOLDATEN EN WERKERS in dezelfde stijl als de heren (heren.js): een zachte
// schaduw, een donkere omlijning rond de hele figuur, licht van rechts en
// duidelijke vormen per soort. Zelfde beeldcontract als in kunst.js:
// { rechts:[4], links:[4], b, h, ax, ay, houdingen:{...} }.
// Teamkleur (blauw of rood) zit in tabbard, kap, sjerp of band en altijd
// ruim zichtbaar. Alles wordt eenmalig voorgetekend (geen kosten per beeld).
//
// Ruimte per figuur: 26 bij 38, voeten op y = 34, midden x = 13 (zoals voorheen).

import { blok, lijn, vlak, ovaal, tint, lichtBlok, hand, benen } from './heren.js';

const SCHERPTE = 3;
const B = 52;          // canvas, logische pixels
const H = 40;
const AX = 26;         // midden van de figuur in het canvas
const AY = 36;         // voeten (figuur y = 34)
const DX = AX - 13;    // verschuiving van de figuurruimte naar het canvas
const DY = AY - 34;
const OMLIJN = '#1b130d';
const HUID = '#e2bd97';
const STAAL = '#c6cbd3';
const HOUT = '#6b4a2a';
const LEER = '#5a4126';

const LOOP = [0, 1.7, 0, -1.7];

function schaduw(ctx, mx, rx = 7.2) {
  const g = ctx.createRadialGradient(mx, 34, 0.5, mx, 34, rx);
  g.addColorStop(0, 'rgba(0,0,0,0.40)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(mx, 34, rx, rx * 0.38, 0, 0, Math.PI * 2); ctx.fill();
}

// Klein gezicht (past bij een hoofd van ongeveer 7 pixels): twee ogen, neus, optioneel baard.
function gezichtje(ctx, x, y, o = {}) {
  const huid = o.huid || HUID;
  const rx = o.rx || 3.1, ry = o.ry || 3.4;
  ovaal(ctx, x, y, rx, ry, huid);
  ovaal(ctx, x - rx * 0.4, y + 0.3, rx * 0.55, ry * 0.85, 'rgba(0,0,0,0.14)');
  ovaal(ctx, x + rx * 0.5, y - 0.2, rx * 0.4, ry * 0.7, 'rgba(255,255,255,0.12)');
  ovaal(ctx, x - 1.1, y - 0.1, 0.55, 0.5, '#2a1b12');
  ovaal(ctx, x + 1.3, y - 0.1, 0.55, 0.5, '#2a1b12');
  if (o.brauw !== false) {
    lijn(ctx, x - 2, y - 1, x - 0.5, y - 1.2, o.haar || '#3a2a1c', 0.5);
    lijn(ctx, x + 2.2, y - 1, x + 0.7, y - 1.2, o.haar || '#3a2a1c', 0.5);
  }
  lijn(ctx, x + 0.1, y + 0.3, x + 0.4, y + 1.3, 'rgba(90,50,30,0.5)', 0.5);
  if (o.baard) {
    vlak(ctx, [[x - rx, y + 0.8], [x + rx, y + 0.8], [x + rx * 0.7, y + ry + 1.6], [x, y + ry + 2.3], [x - rx * 0.7, y + ry + 1.6]], o.baard);
    ovaal(ctx, x + 0.2, y + 1.9, 1, 0.4, 'rgba(120,50,40,0.55)');
  } else {
    lijn(ctx, x - 0.7, y + 2.1, x + 1, y + 2.1, '#7a3a30', 0.45);
  }
}

// Torso als een rechthoek met licht van rechts en een riem.
function romp(ctx, mx, wip, b, top, hoogte, kleur, riem = '#3a2a1a') {
  lichtBlok(ctx, mx - b / 2, top + wip, b, hoogte, kleur, 0.22);
  blok(ctx, mx - b / 2, top + hoogte * 0.62 + wip, b, 1.1, riem);
  blok(ctx, mx - 0.6, top + hoogte * 0.62 + wip, 1.2, 1.1, '#d8b24a');
}

// Bouwt een plaatje met schaduw, omlijning en figuur.
function maak(teken, houding, beeld, spiegel) {
  const w = B * SCHERPTE, h = H * SCHERPTE;
  const inRuimte = (ctx) => { ctx.scale(SCHERPTE, SCHERPTE); ctx.translate(DX, DY); };
  const fig = document.createElement('canvas'); fig.width = w; fig.height = h;
  const fc = fig.getContext('2d'); fc.save(); inRuimte(fc); teken(fc, houding, beeld); fc.restore();
  const sil = document.createElement('canvas'); sil.width = w; sil.height = h;
  const sc = sil.getContext('2d');
  sc.drawImage(fig, 0, 0);
  sc.globalCompositeOperation = 'source-in';
  sc.fillStyle = OMLIJN; sc.fillRect(0, 0, w, h);
  const uit = document.createElement('canvas'); uit.width = w; uit.height = h;
  const u = uit.getContext('2d');
  if (spiegel) { u.translate(w, 0); u.scale(-1, 1); }
  u.save(); inRuimte(u); schaduw(u, 13); u.restore();
  const r = 1.3;
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; u.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r); }
  u.drawImage(fig, 0, 0);
  fig.width = fig.height = 0; sil.width = sil.height = 0;   // tijdelijke doeken meteen vrijgeven (iPhone)
  return uit;
}

// Bouwt het hele beeldenpakket. lijst = [[houding, beeld], ...]
function pakket(teken, extra = {}) {
  const set = (lijst) => ({
    rechts: lijst.map(([hd, bd]) => maak(teken, hd, bd, false)),
    links: lijst.map(([hd, bd]) => maak(teken, hd, bd, true)),
    b: B, h: H, ax: AX, ay: AY,
  });
  const uit = set([['lopen', 0], ['lopen', 1], ['lopen', 2], ['lopen', 3]]);
  const hd = {};
  for (const [naam, lijst] of Object.entries(extra)) hd[naam] = set(lijst);
  if (Object.keys(hd).length) uit.houdingen = hd;
  return uit;
}
const TWEE = (naam) => [[naam, 0], [naam, 1]];
const VIER = (naam) => [[naam, 0], [naam, 1], [naam, 2], [naam, 3]];

// ---------------------------------------------------------------- ridder
// Speerdrager met helm, wapenrok in teamkleur, vlieger schild en pennant aan de speer.
function ridder(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const steek = houding === 'slag' ? 1 : 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.9 : LOOP[beeld];
    const mx = vecht ? 12 + steek : 13;
    if (!vecht) {
      lijn(ctx, 19.5, 33, 19.5, 5 + wip, HOUT, 1.3);
      vlak(ctx, [[19.5, 1 + wip], [21.1, 5.6 + wip], [17.9, 5.6 + wip]], '#e8ecf1');
      vlak(ctx, [[19.5, 6.2 + wip], [24, 7.6 + wip], [19.5, 9.2 + wip]], K);
    }
    benen(ctx, mx, wip, pas, { top: 27, b: 3.2, sp: 2.2, been: ['#4a4a54', '#3a3a44'], laars: '#2b2b32', laarsH: 3 });
    // maliënrok onder de wapenrok
    blok(ctx, mx - 4.8, 26 + wip, 9.6, 2.4, '#8a909a');
    for (let i = 0; i < 6; i++) blok(ctx, mx - 4.6 + i * 1.6, 27.2 + wip, 0.7, 0.6, 'rgba(0,0,0,0.35)');
    // wapenrok
    romp(ctx, mx, wip, 9.6, 17, 10.2, K);
    blok(ctx, mx - 0.5, 17 + wip, 1, 10.2, '#efe6c8');
    // schouders en rechterarm
    ovaal(ctx, mx - 4.6, 18.2 + wip, 2.4, 2.2, tint(STAAL, -0.25));
    ovaal(ctx, mx + 4.6, 18.2 + wip, 2.5, 2.3, STAAL);
    lijn(ctx, mx + 4.8, 19 + wip, mx + 6, 23.4 + wip, tint(STAAL, -0.1), 2.3);
    // schild
    const s = [[mx - 9.2, 18.4 + wip], [mx - 1.6, 18.4 + wip], [mx - 1.6, 24.4 + wip], [mx - 5.4, 29 + wip], [mx - 9.2, 24.4 + wip]];
    vlak(ctx, s, tint(K, -0.2));
    vlak(ctx, [[mx - 5.4, 18.4 + wip], [mx - 1.6, 18.4 + wip], [mx - 1.6, 24.4 + wip], [mx - 5.4, 29 + wip]], K);
    ctx.strokeStyle = '#efe6c8'; ctx.lineWidth = 0.7;
    ctx.beginPath(); s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
    blok(ctx, mx - 5.9, 19.4 + wip, 1, 8, '#efe6c8');
    blok(ctx, mx - 8.6, 22 + wip, 6.2, 1, '#efe6c8');
    // helm met neusbeugel en pluim
    ovaal(ctx, mx + 0.4, 12.4 + wip, 2.9, 3.1, HUID);
    ovaal(ctx, mx + 0.1, 10.6 + wip, 4.6, 4, STAAL);
    blok(ctx, mx - 4.6, 10.6 + wip, 9.2, 2.2, STAAL);
    blok(ctx, mx - 4.6, 10.6 + wip, 3, 2.2, 'rgba(0,0,0,0.22)');
    blok(ctx, mx - 1.4, 11.4 + wip, 4.2, 1, '#23232a');   // ooggleuf
    blok(ctx, mx + 0.5, 11.4 + wip, 0.9, 4.2, STAAL);      // neusbeugel
    ovaal(ctx, mx + 1.8, 8.6 + wip, 1.4, 1, 'rgba(255,255,255,0.55)');
    vlak(ctx, [[mx - 2.4, 7 + wip], [mx + 2.2, 6.4 + wip], [mx + 3.5, 3.6 + wip], [mx, 4.4 + wip]], K);
    ovaal(ctx, mx + 0.8, 5.1 + wip, 2.4, 1, tint(K, 0.28));
    if (vecht) {
      const punt = steek ? 26.4 : 22.6;
      lijn(ctx, punt - 17, 24, punt - 3, 21.8, HOUT, 1.4);
      vlak(ctx, [[punt, 21.3], [punt - 4, 20], [punt - 3.5, 23.6]], '#e8ecf1');
      vlak(ctx, [[punt - 6, 22.3], [punt - 10.5, 21.6], [punt - 8.5, 24.6]], K);
      hand(ctx, mx + 6.2, 23, STAAL, 1.5);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------- bijlridder
// Zwaar, breed, open helm met baard, grote tweehandige bijl, sjerp in teamkleur.
function bijlridder(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.6 : LOOP[beeld];
    const mx = 13;
    const bijl = (x1, y1, x2, y2) => {
      lijn(ctx, x1, y1, x2, y2, HOUT, 1.5);
      const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy, ny = ux;
      vlak(ctx, [[x2 - ux * 1, y2 - uy * 1], [x2 + nx * 5.4 + ux * 1.4, y2 + ny * 5.4 + uy * 1.4], [x2 + nx * 5.6 - ux * 3.2, y2 + ny * 5.6 - uy * 3.2], [x2 - ux * 3.6, y2 - uy * 3.6]], '#dfe3e8');
      vlak(ctx, [[x2 - ux * 1, y2 - uy * 1], [x2 + nx * 2.6 + ux * 0.4, y2 + ny * 2.6 + uy * 0.4], [x2 - ux * 3.6, y2 - uy * 3.6]], '#8f96a0');
      vlak(ctx, [[x2 + ux * 1.6, y2 + uy * 1.6], [x2 - nx * 1.4, y2 - ny * 1.4], [x2 - ux * 0.5, y2 - uy * 0.5]], '#c9ced6');
    };
    if (!vecht) bijl(mx - 6.5, 24 + wip, mx - 9.5, 6 + wip);
    benen(ctx, mx, wip, pas, { top: 27, b: 3.6, sp: 2.5, been: ['#4a3c2c', '#3a2e22'], laars: '#2a2018', laarsH: 3.2 });
    // brede wapenrok van leer en maliën, sjerp in teamkleur
    romp(ctx, mx, wip, 11, 16.5, 11.6, '#6e6a62', '#2a1f16');
    for (let y = 18; y < 27; y += 2) blok(ctx, mx - 5.5, y + wip, 11, 0.4, 'rgba(0,0,0,0.22)');
    vlak(ctx, [[mx - 5.5, 16.8 + wip], [mx - 2.8, 16.8 + wip], [mx + 5.5, 27 + wip], [mx + 2.6, 27 + wip]], K);
    vlak(ctx, [[mx - 3.6, 17 + wip], [mx - 2.8, 16.8 + wip], [mx + 5.5, 27 + wip], [mx + 4.6, 27 + wip]], tint(K, 0.2));
    // schouderstukken
    ovaal(ctx, mx - 5.8, 17.8 + wip, 3, 2.5, tint(STAAL, -0.3));
    ovaal(ctx, mx + 5.8, 17.8 + wip, 3, 2.5, tint(STAAL, -0.05));
    ovaal(ctx, mx + 6.4, 17.2 + wip, 1.2, 0.8, 'rgba(255,255,255,0.5)');
    // hoofd met open helm, baard en kam
    gezichtje(ctx, mx + 0.4, 12 + wip, { baard: '#7a4a28', haar: '#4a2c18' });
    ovaal(ctx, mx, 9.6 + wip, 4.8, 3.8, tint(STAAL, -0.12));
    blok(ctx, mx - 4.8, 9.6 + wip, 9.6, 1.8, tint(STAAL, -0.12));
    blok(ctx, mx - 4.8, 9.6 + wip, 3.2, 1.8, 'rgba(0,0,0,0.25)');
    blok(ctx, mx - 4.9, 9.6 + wip, 1.1, 5, tint(STAAL, -0.3));
    blok(ctx, mx + 3.8, 9.6 + wip, 1.1, 5, STAAL);
    ovaal(ctx, mx + 1.8, 7.6 + wip, 1.5, 1, 'rgba(255,255,255,0.5)');
    vlak(ctx, [[mx - 0.8, 6.4 + wip], [mx + 0.8, 6.4 + wip], [mx + 0.4, 3.6 + wip], [mx - 0.4, 3.6 + wip]], tint(K, -0.1));
    if (vecht) {
      if (hoog) { bijl(mx + 2, 24, mx + 11, 3); hand(ctx, mx + 3.5, 21, STAAL, 1.6); hand(ctx, mx + 6, 15, STAAL, 1.6); }
      else { bijl(mx + 1.5, 15, mx + 13.5, 28.5); hand(ctx, mx + 3.5, 17, STAAL, 1.6); hand(ctx, mx + 7.6, 22, STAAL, 1.6); }
    } else {
      hand(ctx, mx - 6.8, 21 + wip, STAAL, 1.6);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------- berserker
// Onbloot bovenlijf, rode baard, een band in teamkleur om het hoofd en twee
// strijdhamers. Rent en springt; weinig harnas.
function berserker(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.8 : LOOP[beeld] * 1.2;
    const mx = 13;
    // strijdhamer: korte steel met een zwaar stalen blok
    const hamer = (x1, y1, x2, y2) => {
      lijn(ctx, x1, y1, x2, y2, HOUT, 1.5);
      const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy, ny = ux;
      vlak(ctx, [[x2 + nx * 3 + ux * 1.6, y2 + ny * 3 + uy * 1.6], [x2 - nx * 3 + ux * 1.6, y2 - ny * 3 + uy * 1.6], [x2 - nx * 3 - ux * 2.4, y2 - ny * 3 - uy * 2.4], [x2 + nx * 3 - ux * 2.4, y2 + ny * 3 - uy * 2.4]], '#9aa0a8');
      vlak(ctx, [[x2 + nx * 3 + ux * 1.6, y2 + ny * 3 + uy * 1.6], [x2 + nx * 3 - ux * 2.4, y2 + ny * 3 - uy * 2.4], [x2 + nx * 1.4 - ux * 2.4, y2 + ny * 1.4 - uy * 2.4], [x2 + nx * 1.4 + ux * 1.6, y2 + ny * 1.4 + uy * 1.6]], '#dfe3e8');
    };
    // lage hamers langs het lijf als hij loopt
    if (!vecht) { hamer(mx - 6.6, 25 + wip, mx - 9.4, 12 + wip); hamer(mx + 6.6, 25 + wip, mx + 9.6, 12 + wip); }
    benen(ctx, mx, wip, pas, { top: 27, b: 3.6, sp: 2.7, been: ['#5a4630', '#473623'], laars: '#2a2018', laarsH: 3.2 });
    // bovenlijf: bloot, met spieren en een leren riem met lendendoek in teamkleur
    lichtBlok(ctx, mx - 5.6, 16.5 + wip, 11.2, 11, HUID, 0.3);
    ovaal(ctx, mx - 2.2, 20 + wip, 2.4, 2.1, 'rgba(150,80,50,0.28)');
    ovaal(ctx, mx + 2.4, 20 + wip, 2.4, 2.1, 'rgba(150,80,50,0.28)');
    lijn(ctx, mx, 18.4 + wip, mx, 25 + wip, 'rgba(120,60,40,0.35)', 0.5);
    for (let i = 0; i < 3; i++) blok(ctx, mx - 2.2, 22.2 + i * 1.6 + wip, 4.4, 0.4, 'rgba(120,60,40,0.3)');
    blok(ctx, mx - 5.8, 25.4 + wip, 11.6, 1.8, LEER);
    vlak(ctx, [[mx - 5.4, 27 + wip], [mx + 5.4, 27 + wip], [mx + 4, 31 + wip], [mx - 4, 31 + wip]], K);
    ovaal(ctx, mx + 0.4, 26.3 + wip, 1.1, 0.8, '#c9a64a');
    // schouders en armen blijven bloot
    ovaal(ctx, mx - 5.8, 18 + wip, 2.4, 2.2, tint(HUID, -0.1));
    ovaal(ctx, mx + 5.8, 18 + wip, 2.4, 2.2, tint(HUID, 0.05));
    // hoofd: wilde baard, lang haar en een band in teamkleur
    ovaal(ctx, mx - 0.4, 9.4 + wip, 5.2, 4.4, '#8a4a22');
    gezichtje(ctx, mx + 0.4, 12 + wip, { baard: '#9a5426', haar: '#5a2c12' });
    ovaal(ctx, mx + 0.2, 8.4 + wip, 4.2, 2.4, '#8a4a22');
    blok(ctx, mx - 3.6, 8.6 + wip, 7.8, 1.5, K);
    blok(ctx, mx + 1.2, 8.6 + wip, 3, 1.5, tint(K, 0.2));
    if (vecht) {
      if (hoog) { hamer(mx - 2, 20, mx - 10, 3); hamer(mx + 3, 21, mx + 12, 4); hand(ctx, mx - 4, 19, HUID, 1.6); hand(ctx, mx + 5, 19, HUID, 1.6); }
      else { hamer(mx - 3, 18, mx - 8, 31); hamer(mx + 3, 17, mx + 13, 29); hand(ctx, mx - 4.4, 19, HUID, 1.6); hand(ctx, mx + 5.6, 19, HUID, 1.6); }
    } else {
      hand(ctx, mx - 6.6, 24 + wip, HUID, 1.6);
      hand(ctx, mx + 6.6, 24 + wip, HUID, 1.6);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ----------------------------------------------------------- boogschutter
// Kap in teamkleur, lange boog, pijlkoker op de rug, leren borstkleed.
function boogschutter(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const geschoten = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = 13;
    // pijlkoker
    lichtBlok(ctx, mx - 7.2, 15 + wip, 2.8, 9, '#5b4228', 0.25);
    for (const [dx, k] of [[0.4, '#e8e2d0'], [1.5, K], [2.4, '#e8e2d0']]) vlak(ctx, [[mx - 7.2 + dx, 15 + wip], [mx - 6.4 + dx, 15 + wip], [mx - 6.8 + dx, 12.2 + wip]], k);
    benen(ctx, mx, wip, pas, { top: 27, b: 2.9, sp: 2.1, been: ['#58452e', '#463725'], laars: '#2f2418', laarsH: 3.4 });
    // tuniek: leer met teamkleur
    romp(ctx, mx, wip, 8.8, 17, 10.4, '#8a6a40', '#2e2216');
    blok(ctx, mx - 4.4, 17 + wip, 8.8, 3.2, tint(K, -0.05));
    blok(ctx, mx + 1.8, 17 + wip, 2.6, 3.2, 'rgba(255,255,255,0.14)');
    blok(ctx, mx - 4.4, 26.4 + wip, 8.8, 1.6, tint('#8a6a40', -0.2));
    // kap in teamkleur met punt, gezicht
    gezichtje(ctx, mx + 0.6, 12 + wip, { rx: 2.7, ry: 3.1 });
    vlak(ctx, [[mx - 4.4, 13.2 + wip], [mx - 4.6, 8.2 + wip], [mx - 1, 5 + wip], [mx + 3.2, 6.6 + wip], [mx + 4, 9.8 + wip], [mx + 2.2, 10 + wip], [mx + 1.6, 9.2 + wip], [mx - 2.4, 9.6 + wip], [mx - 2.8, 13.2 + wip]], K);
    vlak(ctx, [[mx + 1.2, 5.8 + wip], [mx + 3.2, 6.6 + wip], [mx + 4, 9.8 + wip], [mx + 2.2, 10 + wip]], tint(K, 0.22));
    vlak(ctx, [[mx - 4.6, 8.2 + wip], [mx - 3.2, 6.6 + wip], [mx - 3, 13.2 + wip], [mx - 4.4, 13.2 + wip]], tint(K, -0.3));
    // boog
    const boog = (bx, by, trek) => {
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 11); ctx.quadraticCurveTo(bx + 7, by, bx + 1.5, by + 11); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 10.8); ctx.quadraticCurveTo(bx + 6.4, by, bx + 1.5, by + 10.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,235,220,0.85)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 11); ctx.lineTo(bx - trek, by); ctx.lineTo(bx + 1.5, by + 11); ctx.stroke();
    };
    if (!vecht) {
      boog(mx + 5.5, 21 + wip, 0);
      lijn(ctx, mx + 3, 19 + wip, mx + 6.8, 21 + wip, tint(K, -0.1), 2.2);
      hand(ctx, mx + 7, 21 + wip, HUID, 1.4);
    } else if (!geschoten) {
      boog(mx + 7.5, 19, 4.6);
      lijn(ctx, mx + 5, 18.4, mx + 17, 19, '#d8c9a4', 0.6);
      vlak(ctx, [[mx + 18.6, 19], [mx + 16.6, 18.1], [mx + 16.6, 19.9]], '#cfd4da');
      lijn(ctx, mx + 3, 18.6, mx + 8.6, 19, tint(K, -0.1), 2.2);
      hand(ctx, mx + 8.9, 19, HUID, 1.4);
      lijn(ctx, mx - 1, 19, mx + 3, 18.6, tint(K, -0.2), 2);
    } else {
      boog(mx + 7.5, 19, 0);
      lijn(ctx, mx + 3, 18.6, mx + 8.6, 19, tint(K, -0.1), 2.2);
      hand(ctx, mx + 8.9, 19, HUID, 1.4);
      lijn(ctx, mx + 12, 19, mx + 22, 18.6, 'rgba(235,230,215,0.8)', 0.5);
      hand(ctx, mx - 1.4, 19, HUID, 1.3);
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// -------------------------------------------------------- kruisboogschutter
// Ketelhoed, brigandine in teamkleur, zware kruisboog; schiet vooruit.
function kruisboogschutter(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = vecht ? 12 : 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 3, sp: 2.2, been: ['#46505e', '#38414d'], laars: '#2a2a2e', laarsH: 3 });
    // brigandine: stof in teamkleur met klinknagels
    romp(ctx, mx, wip, 9.4, 17, 10.6, K);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ovaal(ctx, mx - 3.4 + c * 2.3, 19 + r * 2.7 + wip, 0.45, 0.45, 'rgba(235,225,190,0.8)');
    blok(ctx, mx - 4.7, 26.8 + wip, 9.4, 1.6, tint(K, -0.28));
    // koker met bouten op de heup
    blok(ctx, mx + 3.6, 22 + wip, 2, 4.6, '#4a3624');
    for (const dx of [0.2, 1.1]) blok(ctx, mx + 3.8 + dx, 20.8 + wip, 0.5, 1.4, '#d8cfb4');
    ovaal(ctx, mx - 4.6, 18.4 + wip, 2.2, 2, tint(STAAL, -0.3));
    ovaal(ctx, mx + 4.6, 18.4 + wip, 2.2, 2, STAAL);
    // ketelhoed
    gezichtje(ctx, mx + 0.6, 12.4 + wip, { rx: 2.7, ry: 3 });
    ovaal(ctx, mx, 9.8 + wip, 4.4, 3.2, STAAL);
    ovaal(ctx, mx, 9.4 + wip, 8.2, 1.9, tint(STAAL, -0.12));
    ovaal(ctx, mx + 2.4, 8.4 + wip, 1.6, 0.9, 'rgba(255,255,255,0.5)');
    blok(ctx, mx - 8, 9.6 + wip, 5.2, 1.5, 'rgba(0,0,0,0.18)');
    blok(ctx, mx - 1.2, 6.2 + wip, 2.4, 1, tint(K, 0.1));
    // kruisboog
    const kb = (x, y, schaal = 1) => {
      lijn(ctx, x - 8 * schaal, y, x + 3, y, '#7a5530', 1.8);                    // schacht
      lijn(ctx, x + 3, y - 5, x + 3, y + 5, '#3b3b44', 1.5);                      // boog
      ctx.strokeStyle = '#3b3b44'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x + 3, y - 5); ctx.quadraticCurveTo(x + 0.2, y - 5.4, x - 0.6, y - 5.2); ctx.moveTo(x + 3, y + 5); ctx.quadraticCurveTo(x + 0.2, y + 5.4, x - 0.6, y + 5.2); ctx.stroke();
    };
    if (!vecht) {
      lijn(ctx, mx + 2, 18.6 + wip, mx + 6.6, 22.6 + wip, tint(K, -0.15), 2.2);
      hand(ctx, mx + 6.8, 22.8 + wip, HUID, 1.4);
      ctx.save(); ctx.translate(mx + 4.4, 20.4 + wip); ctx.rotate(-0.7);
      lijn(ctx, -6, 0, 5, 0, '#7a5530', 1.7);
      lijn(ctx, 4, -4.6, 4, 4.6, '#3b3b44', 1.4);
      ctx.restore();
    } else {
      lijn(ctx, mx + 2, 18.6, mx + 9, 20, tint(K, -0.15), 2.2);
      kb(mx + 14.4, 20.2);
      hand(ctx, mx + 8.6, 20.2, HUID, 1.4);
      if (!los) { lijn(ctx, mx + 17.4, 15.2, mx + 14.6, 20.2, '#d8cfb4', 0.45); lijn(ctx, mx + 17.4, 25.2, mx + 14.6, 20.2, '#d8cfb4', 0.45); lijn(ctx, mx + 8, 20.2, mx + 19, 20, '#cfd4da', 0.7); }
      else { lijn(ctx, mx + 17.4, 15.2, mx + 17.4, 25.2, '#d8cfb4', 0.45); lijn(ctx, mx + 18.5, 20.2, mx + 25, 20.2, 'rgba(235,235,235,0.7)', 0.5); }
      lijn(ctx, mx - 1, 19, mx + 4, 19.8, tint(K, -0.25), 2);
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// ----------------------------------------------------------- sluipmoordenaar
// Donkere kap en mantel, gezicht half verborgen, twee dolken, teamkleur als sjaal.
function sluipmoordenaar(def) {
  const K = def.kleur;
  const MANTEL = '#2b2b36', MANTEL2 = '#1f1f28';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const steek = houding === 'slag';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 2 : LOOP[beeld];
    const mx = vecht ? 12.4 : 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 2.8, sp: 2.2, been: ['#2a2a32', '#202028'], laars: '#17171c', laarsH: 4 });
    // wapperende mantel
    const wap = vecht ? 1.2 : [0, 1, 0, -1][beeld];
    vlak(ctx, [[mx - 4.4, 16.6 + wip], [mx + 4.6, 16.6 + wip], [mx + 5.2 - wap, 30.6], [mx - 6.4 - wap * 1.4, 31.4], [mx - 4.8 - wap, 29]], MANTEL);
    vlak(ctx, [[mx + 0.6, 16.8 + wip], [mx + 4.6, 16.6 + wip], [mx + 5.2 - wap, 30.6], [mx + 1.6 - wap, 30.8]], 'rgba(255,255,255,0.09)');
    vlak(ctx, [[mx - 4.4, 16.6 + wip], [mx - 1.2, 16.8 + wip], [mx - 3.2 - wap, 30.8], [mx - 6.4 - wap * 1.4, 31.4]], MANTEL2);
    // koord en riem
    lijn(ctx, mx - 4, 24 + wip, mx + 4.4, 24.6 + wip, '#6a4a30', 1);
    // kap met masker en sjaal in teamkleur
    ovaal(ctx, mx + 0.4, 11.4 + wip, 3.4, 3.6, MANTEL2);
    ovaal(ctx, mx + 1, 12 + wip, 2.2, 2, HUID);
    blok(ctx, mx - 1.3, 13 + wip, 5.2, 2, '#1c1c24');
    ovaal(ctx, mx + 0.4, 11.8 + wip, 0.55, 0.45, '#f3efe4'); ovaal(ctx, mx + 2.2, 11.8 + wip, 0.55, 0.45, '#f3efe4');
    vlak(ctx, [[mx - 4.4, 11 + wip], [mx - 2.8, 6 + wip], [mx + 2, 5.2 + wip], [mx + 4.4, 9.6 + wip], [mx + 3.8, 8.6 + wip], [mx + 0.4, 7.6 + wip], [mx - 2.8, 9.4 + wip], [mx - 3, 14 + wip], [mx - 4.4, 14.4 + wip]], MANTEL);
    vlak(ctx, [[mx - 4.6, 15.8 + wip], [mx + 4.6, 15.8 + wip], [mx + 4, 17.8 + wip], [mx - 4, 17.8 + wip]], K);
    vlak(ctx, [[mx + 2.4, 17.6 + wip], [mx + 4.2, 17.6 + wip], [mx + 5.4, 22.6 + wip], [mx + 3.4, 21 + wip]], tint(K, -0.15));
    const dolk = (x, y, hoek, l = 5.4) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(hoek);
      lijn(ctx, 0, 0, 0, -1.4, '#3a2a1c', 1);
      blok(ctx, -1.2, -1.8, 2.4, 0.6, '#7b7f88');
      vlak(ctx, [[-0.7, -2], [0.7, -2], [0, -2 - l]], '#e3e7ec');
      vlak(ctx, [[0.2, -2], [0.7, -2], [0, -2 - l]], '#aeb4bd');
      ctx.restore();
    };
    if (!vecht) {
      lijn(ctx, mx + 3, 18 + wip, mx + 5.4, 23 + wip, MANTEL, 2.2);
      hand(ctx, mx + 5.6, 23.4 + wip, HUID, 1.3);
      dolk(mx + 5.8, 24 + wip, 2.6);
      lijn(ctx, mx - 3, 18 + wip, mx - 5, 23 + wip, MANTEL2, 2.2);
      dolk(mx - 5.2, 23.4 + wip, -2.7);
    } else if (!steek) {
      lijn(ctx, mx + 3, 18, mx + 8, 14, MANTEL, 2.2); dolk(mx + 8.4, 13.4, 0.5, 5.4); hand(ctx, mx + 8.2, 14, HUID, 1.3);
      lijn(ctx, mx - 3, 18, mx - 6.6, 15, MANTEL2, 2.2); dolk(mx - 7, 14.6, -0.5, 5);
    } else {
      lijn(ctx, mx + 3, 19, mx + 9, 21, MANTEL, 2.2); dolk(mx + 10.4, 21.6, 1.55, 6); hand(ctx, mx + 9, 21, HUID, 1.3);
      lijn(ctx, mx - 3, 19, mx - 5, 22, MANTEL2, 2.2);
      lijn(ctx, mx + 13, 19.6, mx + 18, 18, 'rgba(255,255,255,0.8)', 0.6); lijn(ctx, mx + 13, 22.6, mx + 18, 24.4, 'rgba(255,255,255,0.8)', 0.6);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------ vlammenwever
// Lange gloeiend oranje mantel, puntmuts en sjerp in teamkleur, staf met vuurbol.
function vlammenwever(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const worp = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const zwier = vecht ? 0.6 : [0, 1, 0, -1][beeld];
    const mx = 13;
    const bol = (x, y, r) => {
      const g = ctx.createRadialGradient(x, y, 0.3, x, y, r * 2);
      g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(0.35, 'rgba(255,170,60,0.7)'); g.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, Math.PI * 2); ctx.fill();
      ovaal(ctx, x, y, r, r, '#ffb347'); ovaal(ctx, x - r * 0.2, y - r * 0.3, r * 0.5, r * 0.5, '#fff2c0');
    };
    if (!vecht) {
      lijn(ctx, mx - 6.6, 33, mx - 6.6, 7 + wip, '#4a3020', 1.4);
      vlak(ctx, [[mx - 8.4, 6.6 + wip], [mx - 4.8, 6.6 + wip], [mx - 5.4, 8.6 + wip], [mx - 7.8, 8.6 + wip]], '#2a2a30');
      bol(mx - 6.6, 4.6 + wip, 2.2);
    }
    // mantel
    vlak(ctx, [[mx - 5, 17.4 + wip], [mx + 5, 17.4 + wip], [mx + 7 + zwier, 33.6], [mx - 6.4 + zwier, 33.6]], '#b83a22');
    vlak(ctx, [[mx - 5, 17.4 + wip], [mx - 1.5, 17.6 + wip], [mx - 2.6 + zwier, 33.6], [mx - 6.4 + zwier, 33.6]], '#8e2a18');
    vlak(ctx, [[mx + 0.4, 17.6 + wip], [mx + 5, 17.4 + wip], [mx + 7 + zwier, 33.6], [mx + 2 + zwier, 33.6]], '#e0702a');
    for (let i = 0; i < 4; i++) vlak(ctx, [[mx - 6 + i * 3.4 + zwier, 33.6], [mx - 4.8 + i * 3.4 + zwier, 30], [mx - 3.6 + i * 3.4 + zwier, 33.6]], '#f2a53a');
    // sjerp in teamkleur
    vlak(ctx, [[mx - 5, 18 + wip], [mx - 2.6, 17.4 + wip], [mx + 5, 25 + wip], [mx + 3, 26.4 + wip]], K);
    blok(ctx, mx - 5, 24 + wip, 10, 1.2, '#4a2a18');
    // kap en gezicht
    gezichtje(ctx, mx + 0.6, 12.6 + wip, { baard: '#e8e2d4', haar: '#bdb7a8', rx: 2.8, ry: 3 });
    vlak(ctx, [[mx - 4.4, 11.2 + wip], [mx + 4.8, 11 + wip], [mx + 2.4, 5 + wip], [mx + 2, 0.8 + wip], [mx - 0.2, 4.6 + wip], [mx - 3.6, 6.4 + wip]], K);
    vlak(ctx, [[mx + 1, 5.4 + wip], [mx + 2.4, 5 + wip], [mx + 4.8, 11 + wip], [mx + 2.6, 11 + wip]], tint(K, 0.22));
    vlak(ctx, [[mx - 4.4, 11.2 + wip], [mx - 3.6, 6.4 + wip], [mx - 2.4, 11.2 + wip]], tint(K, -0.3));
    blok(ctx, mx - 4.6, 10.6 + wip, 9.6, 1.1, '#e8c04a');
    if (!vecht) {
      lijn(ctx, mx - 3, 19 + wip, mx - 6.4, 21.4 + wip, '#8e2a18', 2.4);
      hand(ctx, mx - 6.6, 21.6 + wip, HUID, 1.3);
      lijn(ctx, mx + 3, 19 + wip, mx + 5, 24 + wip, '#b83a22', 2.4);
      hand(ctx, mx + 5, 24.4 + wip, HUID, 1.3);
    } else if (!worp) {
      lijn(ctx, mx - 3, 19, mx - 7, 12, '#8e2a18', 2.4); hand(ctx, mx - 7.2, 11.6, HUID, 1.3);
      lijn(ctx, mx - 8, 33, mx - 8, 9, '#4a3020', 1.4);
      bol(mx - 8, 7, 2.6);
      lijn(ctx, mx + 3, 19, mx + 7, 22, '#b83a22', 2.4);
      bol(mx + 8.6, 22.6, 1.4);
    } else {
      lijn(ctx, mx - 3, 19, mx - 6, 22, '#8e2a18', 2.4);
      lijn(ctx, mx - 7, 33, mx - 7, 11, '#4a3020', 1.4); bol(mx - 7, 9.4, 1.8);
      lijn(ctx, mx + 3, 19, mx + 10, 18, '#b83a22', 2.4); hand(ctx, mx + 10.4, 18, HUID, 1.4);
      bol(mx + 15, 17.6, 3.2);
      ovaal(ctx, mx + 12.2, 18, 2, 1.1, 'rgba(255,150,40,0.7)');
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// ------------------------------------------------------------ ladderdrager
// Lichte soldaat met leren kap en gewatteerde jas in teamkleur; draagt een ladder.
function ladderdrager(def) {
  const K = def.kleur;
  const HOUTL = '#9a7444';
  const ladder = (ctx, x1, y1, x2, y2) => {
    const l = Math.hypot(x2 - x1, y2 - y1);
    const nx = -(y2 - y1) / l * 1.7, ny = (x2 - x1) / l * 1.7;
    const n = Math.floor(l / 3.2);
    for (let i = 1; i < n; i++) { const d = i / n, px = x1 + (x2 - x1) * d, py = y1 + (y2 - y1) * d; lijn(ctx, px + nx, py + ny, px - nx, py - ny, tint(HOUTL, -0.18), 0.8); }
    lijn(ctx, x1 + nx, y1 + ny, x2 + nx, y2 + ny, HOUTL, 1.1);
    lijn(ctx, x1 - nx, y1 - ny, x2 - nx, y2 - ny, tint(HOUTL, -0.3), 1.1);
  };
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const zet = houding === 'hoog' ? 0 : 1;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.2 : LOOP[beeld];
    const mx = 12;
    if (vecht) ladder(ctx, zet === 0 ? 17 : 18, 34, zet === 0 ? 19 : 25, zet === 0 ? 1 : 3);
    benen(ctx, mx, wip, pas, { top: 27, b: 2.9, sp: 2.1, been: ['#5a4a3a', '#483a2c'], laars: '#2c2218', laarsH: 3 });
    romp(ctx, mx, wip, 9, 17, 10.6, K);
    for (const y of [20, 23, 26]) blok(ctx, mx - 4.5, y + wip, 9, 0.5, 'rgba(0,0,0,0.22)');
    blok(ctx, mx - 4.5, 17 + wip, 9, 1.2, tint(K, 0.15));
    gezichtje(ctx, mx + 0.6, 12.4 + wip, { rx: 2.8, ry: 3.1 });
    ovaal(ctx, mx, 10.2 + wip, 4.3, 3.1, '#6b5034');
    blok(ctx, mx - 4.3, 10.2 + wip, 1.4, 4.2, '#5a4128');
    blok(ctx, mx + 2.8, 10.2 + wip, 1.4, 3.4, '#7c5e3c');
    ovaal(ctx, mx + 1.4, 8.6 + wip, 1.3, 0.8, 'rgba(255,255,255,0.25)');
    if (!vecht) {
      lijn(ctx, mx + 3, 17.6 + wip, mx + 4.6, 14 + wip, tint(K, -0.15), 2.2);
      hand(ctx, mx + 4.6, 13.6 + wip, HUID, 1.3);
      ladder(ctx, -2, 15 + wip, 27, 11.5 + wip);
    } else {
      lijn(ctx, mx + 2.6, 18.4, 18.5, 14 - zet * 4, tint(K, -0.15), 2.2);
      hand(ctx, 18.6, 14 - zet * 4, HUID, 1.3);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------------ werkers
// Elk beroep heeft een eigen hoofddeksel, gereedschap en lading, zodat je ze
// op de kaart uit elkaar houdt. Teamkleur: muts of hoedband plus halsdoek.
const STEEL = '#5a4126';
const RIET = '#a47a45';
const STRO = '#d9bb6a';

// Gereedschap met de steel van (ax,ay) naar (bx,by); kop aan het einde.
function gereedschap(ctx, soort, ax, ay, bx, by) {
  lijn(ctx, ax, ay, bx, by, STEEL, 1.4);
  const l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, nx = -uy, ny = ux;
  if (soort === 'bijl') {
    vlak(ctx, [[bx - ux * 3.2, by - uy * 3.2], [bx + ux * 0.8, by + uy * 0.8], [bx + ux * 1.2 + nx * 4.2, by + uy * 1.2 + ny * 4.2], [bx - ux * 4 + nx * 3.6, by - uy * 4 + ny * 3.6]], '#dfe3e8');
    vlak(ctx, [[bx - ux * 3.2, by - uy * 3.2], [bx + ux * 0.8, by + uy * 0.8], [bx + nx * 1.4, by + ny * 1.4]], '#8f96a0');
  } else if (soort === 'houweel') {
    lijn(ctx, bx - nx * 4.8 - ux * 1.4, by - ny * 4.8 - uy * 1.4, bx + nx * 4.8 - ux * 1.4, by + ny * 4.8 - uy * 1.4, '#cfd4da', 1.7);
    lijn(ctx, bx - nx * 4.8 - ux * 1.4, by - ny * 4.8 - uy * 1.4, bx - nx * 5.6 - ux * 0.4, by - ny * 5.6 - uy * 0.4, '#8f96a0', 1.2);
  } else if (soort === 'zaag') {
    vlak(ctx, [[bx - nx * 0.4, by - ny * 0.4], [bx - nx * 0.4 + ux * 7.6, by - ny * 0.4 + uy * 7.6], [bx + nx * 2.4 + ux * 7.6, by + ny * 2.4 + uy * 7.6], [bx + nx * 2.4, by + ny * 2.4]], '#c9ced6');
    for (let i = 0; i < 6; i++) vlak(ctx, [[bx + nx * 2.4 + ux * (i + 1) * 1.2, by + ny * 2.4 + uy * (i + 1) * 1.2], [bx + nx * 3.2 + ux * (i + 0.5) * 1.2, by + ny * 3.2 + uy * (i + 0.5) * 1.2], [bx + nx * 2.4 + ux * i * 1.2, by + ny * 2.4 + uy * i * 1.2]], '#8f96a0');
  } else if (soort === 'sikkel') {
    ctx.strokeStyle = '#cfd4da'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + ux * 4.4 + nx * 0.8, by + uy * 4.4 + ny * 0.8, bx + ux * 4 + nx * 4.6, by + uy * 4 + ny * 4.6); ctx.stroke(); ctx.lineCap = 'butt';
  }
}

// Hoofddeksel per beroep, hoofd op (x, y).
function hoofddeksel(ctx, beroep, K, x, y) {
  if (beroep === 'tarweboer' || beroep === 'fruitteler' || beroep === 'boer') {
    ovaal(ctx, x, y - 2.2, 3.6, 2.2, STRO);
    ovaal(ctx, x, y - 1.6, 6.6, 1.5, tint(STRO, -0.08));
    ovaal(ctx, x + 2.6, y - 2, 3, 0.6, 'rgba(255,255,255,0.22)');
    blok(ctx, x - 3.6, y - 2.4, 7.2, 1.1, K);
  } else if (beroep === 'bakker') {
    blok(ctx, x - 3, y - 2.6, 6, 2, '#f4efe2');
    ovaal(ctx, x, y - 5.2, 3.8, 3.4, '#f4efe2');
    ovaal(ctx, x + 1.4, y - 6, 1.4, 1.1, 'rgba(255,255,255,0.6)');
    blok(ctx, x - 3, y - 3, 6, 0.9, K);
  } else if (beroep === 'mijnwerker') {
    ovaal(ctx, x, y - 1.8, 4.1, 3, K);
    blok(ctx, x - 4.4, y - 1.6, 8.8, 1.4, tint(K, -0.2));
    ovaal(ctx, x + 1.4, y - 3, 1.5, 0.8, 'rgba(255,255,255,0.35)');
    ovaal(ctx, x + 3.2, y - 1.8, 1.1, 1.1, '#ffd25a'); ovaal(ctx, x + 3.2, y - 1.8, 2.3, 2.3, 'rgba(255,210,90,0.25)');
  } else if (beroep === 'zager') {
    ovaal(ctx, x, y - 1.8, 3.9, 2.6, K);
    blok(ctx, x - 3.9, y - 1.6, 7.8, 1.2, tint(K, -0.18));
    ovaal(ctx, x + 2, y - 2.8, 1.4, 0.7, tint(K, 0.3));
  } else if (beroep === 'steenhouwer') {
    ovaal(ctx, x, y - 1.6, 3.9, 2.8, K);
    blok(ctx, x - 3.9, y - 1.4, 7.8, 1.5, tint(K, -0.22));
    vlak(ctx, [[x - 3.9, y - 0.4], [x - 5.6, y + 1.8], [x - 3.2, y + 0.9]], tint(K, -0.2));
  } else {
    // houthakker: wollen muts met omslag
    ovaal(ctx, x - 0.2, y - 2.4, 3.8, 3, K);
    blok(ctx, x - 4, y - 1.8, 8, 1.7, tint(K, -0.2));
    ovaal(ctx, x + 1.6, y - 3.4, 1.4, 0.8, tint(K, 0.3));
    ovaal(ctx, x - 0.2, y - 5.2, 1, 1, tint(K, 0.2));
  }
}

function werkerFiguur(def) {
  const K = def.kleur;
  const kiel = def.kiel || '#b39a6b';
  const naam = (def.sleutel || '');
  const beroep = def.beroep;
  const gereedsoort = { hout: 'bijl', planken: 'zaag', tarwe: 'sikkel', hop: 'sikkel', steen: 'houweel', koper: 'houweel' }[def.vracht] || null;
  const mand = def.gereedschap === 'mand';
  const geen = def.gereedschap === 'geen';
  const teken = (ctx, houding, beeld) => {
    const werkt = houding === 'hak';
    const wip = !werkt && beeld % 2 ? -1 : 0;
    const pas = werkt ? 0 : LOOP[beeld];
    const neer = werkt && beeld >= 2;
    const mx = 13;
    // gereedschap achter het lijf langs bij het lopen
    if (houding === 'lopen' && gereedsoort) gereedschap(ctx, gereedsoort, mx + 2.5, 23 + wip, mx - 6.8, 9.5 + wip);
    if (houding === 'lopen' && beroep === 'boer') { lijn(ctx, mx + 6, 33, mx + 6, 8 + wip, STEEL, 1.3); for (const dx of [-1.6, 0, 1.6]) lijn(ctx, mx + 6 + dx, 8 + wip, mx + 6 + dx, 4.6 + wip, '#cfd4da', 0.6); lijn(ctx, mx + 4.4, 8 + wip, mx + 7.6, 8 + wip, '#cfd4da', 0.6); }
    const broek = beroep === 'bakker' ? '#cfc8b4' : beroep === 'mijnwerker' ? '#3c342c' : '#5b4a34';
    benen(ctx, mx, wip, pas, { top: 27, b: 2.9, sp: 2, been: [broek, tint(broek, -0.15)], laars: '#33261a', laarsH: 2.6 });
    // tuniek met riem en mouw
    romp(ctx, mx, wip, 8.8, 17, 10.4, kiel);
    if (beroep === 'steenhouwer' || beroep === 'zager' || beroep === 'bakker') blok(ctx, mx - 3, 19.4 + wip, 6, 8.6, beroep === 'bakker' ? 'rgba(250,247,238,0.92)' : 'rgba(70,48,24,0.6)');
    if (beroep === 'houthakker') for (const dx of [-2.4, 2.4]) blok(ctx, mx + dx - 0.4, 17 + wip, 0.9, 7, '#6a4a2a');
    // halsdoek in teamkleur
    vlak(ctx, [[mx - 3.4, 16.6 + wip], [mx + 3.4, 16.6 + wip], [mx + 1.8, 19.4 + wip], [mx - 1.8, 19.4 + wip]], K);
    // hoofd en deksel
    gezichtje(ctx, mx + 0.6, 12 + wip, { rx: 2.8, ry: 3.1, baard: beroep === 'houthakker' || beroep === 'mijnwerker' ? '#6a4a2c' : null });
    hoofddeksel(ctx, beroep, K, mx + 0.4, 10.4 + wip);
    // armen en lading
    const arm = (x1, y1, x2, y2) => { lijn(ctx, x1, y1, x2, y2, kiel, 2.3); hand(ctx, x2, y2, HUID, 1.3); };
    const last = houding === 'last';
    if (mand && last) {
      vlak(ctx, [[mx - 0.2, 18.4 + wip], [mx + 8, 18.4 + wip], [mx + 7, 23.6 + wip], [mx + 0.8, 23.6 + wip]], RIET);
      blok(ctx, mx - 0.5, 18.1 + wip, 8.8, 1.1, tint(RIET, -0.22));
      for (const [ax, ay] of [[1.6, 17.3], [3.8, 16.4], [6, 17.2], [4.9, 18], [2.8, 18.1]]) ovaal(ctx, mx + ax, ay + wip, 1.3, 1.3, '#c8402f');
      arm(mx + 3, 19 + wip, mx + 7, 22 + wip);
    } else if (mand && werkt) {
      vlak(ctx, [[mx + 5.4, 29.8], [mx + 12, 29.8], [mx + 11.2, 34], [mx + 6.2, 34]], RIET);
      blok(ctx, mx + 5.2, 29.5, 7, 1, tint(RIET, -0.22));
      ovaal(ctx, mx + 7.4, 29.2, 1.2, 1.1, '#c8402f'); ovaal(ctx, mx + 9.8, 29.1, 1.2, 1.1, '#c8402f');
      if (!neer) { arm(mx + 3, 18, mx + 4.6, 10.4); ovaal(ctx, mx + 5.8, 8.8, 1.4, 1.4, '#c8402f'); }
      else { arm(mx + 3, 19, mx + 5, 25.2); ovaal(ctx, mx + 6.2, 26.4, 1.3, 1.3, '#c8402f'); }
    } else if (mand) {
      arm(mx + 3, 18.4 + wip, mx + 3.6, 23 + wip);
      vlak(ctx, [[mx + 1.4, 24.2 + wip], [mx + 7.4, 24.2 + wip], [mx + 6.6, 28.2 + wip], [mx + 2.2, 28.2 + wip]], RIET);
      blok(ctx, mx + 1.2, 23.9 + wip, 6.4, 0.9, tint(RIET, -0.22));
    } else if (last && def.vracht === 'steen') {
      vlak(ctx, [[mx - 0.5, 17.4 + wip], [mx + 8, 17.4 + wip], [mx + 9.4, 15.8 + wip], [mx + 0.9, 15.8 + wip]], '#d6d3ca');
      lichtBlok(ctx, mx - 0.5, 17.4 + wip, 8.5, 5.6, '#a8a59c', 0.2);
      vlak(ctx, [[mx + 8, 17.4 + wip], [mx + 9.4, 15.8 + wip], [mx + 9.4, 21.4 + wip], [mx + 8, 23 + wip]], '#8b887f');
      arm(mx + 3, 19.6 + wip, mx + 7, 21.4 + wip);
    } else if (last && def.vracht === 'koper') {
      vlak(ctx, [[mx - 3.6, 12.5 + wip], [mx + 5, 12.5 + wip], [mx + 4, 19.5 + wip], [mx - 2.6, 19.5 + wip]], '#8a6a3c');
      for (let j = 0; j < 3; j++) lijn(ctx, mx - 2.6 + j * 0.3, 14.5 + j * 1.8 + wip, mx + 4.6 - j * 0.3, 14.5 + j * 1.8 + wip, 'rgba(60,40,20,0.45)', 0.5);
      for (const [dx, dy, kl] of [[-1, 12, '#d07a3a'], [1.6, 11.4, '#e09050'], [3.6, 12.2, '#c26a2e'], [0.4, 10.6, '#4fa88a']]) ovaal(ctx, mx + dx, dy + wip, 1.5, 1.2, kl);
      arm(mx + 3, 19 + wip, mx + 5, 21 + wip);
    } else if (last && def.vracht === 'tarwe') {
      vlak(ctx, [[mx - 1, 14 + wip], [mx + 8, 13 + wip], [mx + 9, 22 + wip], [mx + 1, 23 + wip]], '#d9b44a');
      for (let j = 0; j < 4; j++) lijn(ctx, mx + 0.5 + j * 2, 13.5 + wip, mx + 1 + j * 2, 22.5 + wip, 'rgba(120,90,30,0.45)', 0.5);
      blok(ctx, mx, 18 + wip, 8.5, 1.2, '#8a6a2a');
      arm(mx + 3, 18 + wip, mx + 4, 21 + wip);
    } else if (last && def.vracht === 'hop') {
      // een mand vol groene hopbellen op de heup (de hopboer)
      vlak(ctx, [[mx - 0.2, 18.4 + wip], [mx + 8, 18.4 + wip], [mx + 7, 23.6 + wip], [mx + 0.8, 23.6 + wip]], RIET);
      for (const [ax, ay] of [[1.6, 17.3], [3.8, 16.4], [6, 17.2], [4.9, 18], [2.8, 18.1]]) ovaal(ctx, mx + ax, ay + wip, 1.3, 1.6, '#b8d878');
      arm(mx + 3, 19 + wip, mx + 7, 22 + wip);
    } else if (last && def.vracht === 'vis') {
      // de visser met een net over de schouder en een vis in de hand
      vlak(ctx, [[mx - 4, 14 + wip], [mx + 2, 13 + wip], [mx + 4, 22 + wip], [mx - 3, 23 + wip]], 'rgba(150,130,90,0.75)');
      for (let j = 0; j < 4; j++) lijn(ctx, mx - 3.6 + j * 1.8, 13.6 + wip, mx - 2.6 + j * 1.8, 22.6 + wip, 'rgba(70,50,30,0.6)', 0.4);
      for (let j = 0; j < 4; j++) lijn(ctx, mx - 3.8, 15 + j * 2.2 + wip, mx + 3, 14.2 + j * 2.2 + wip, 'rgba(70,50,30,0.6)', 0.4);
      arm(mx + 3, 18.6 + wip, mx + 6, 21.4 + wip);
      ovaal(ctx, mx + 6.6, 24 + wip, 1.3, 3, '#a9bcc8');
      vlak(ctx, [[mx + 6.6, 26.6 + wip], [mx + 5.2, 28.4 + wip], [mx + 8, 28.4 + wip]], '#8fa4b2');
    } else if (last && def.vracht === 'kroes') {
      // de waard met een volle bierkroes in de hand en een witte schort
      blok(ctx, mx - 3, 19.4 + wip, 6, 8.6, 'rgba(250,247,238,0.92)');
      arm(mx + 3, 18.6 + wip, mx + 6, 19.6 + wip);
      blok(ctx, mx + 5.4, 15.8 + wip, 3, 4, '#c9a24a');
      ovaal(ctx, mx + 6.9, 15.8 + wip, 1.6, 0.8, '#f4efe0');
      lijn(ctx, mx + 8.4, 16.6 + wip, mx + 9.4, 18.4 + wip, '#a8842a', 0.7);
    } else if (last && def.vracht === 'brood') {
      blok(ctx, mx - 1, 18.8 + wip, 10, 1.4, '#9c7446');
      for (const bx of [0.8, 3.8, 6.8]) { ovaal(ctx, mx + bx, 17.6 + wip, 1.7, 1.3, '#b9773a'); ovaal(ctx, mx + bx + 0.5, 17.2 + wip, 0.7, 0.4, '#d9a05a'); }
      arm(mx + 3, 19.8 + wip, mx + 7, 20.8 + wip);
    } else if (last && def.vracht === 'planken') {
      for (const [hoog, kleur] of [[0, '#c9a36a'], [1.6, '#dbb97f'], [3.2, '#c9a36a']]) { blok(ctx, mx - 9, 15.4 - hoog + wip, 17, 1.5, kleur); blok(ctx, mx - 9, 16.5 - hoog + wip, 17, 0.4, 'rgba(0,0,0,0.25)'); }
      arm(mx + 3, 18 + wip, mx + 4, 16.6 + wip);
    } else if (last && def.vracht === 'hooi') {
      // een bos hooi tegen de borst (de paardenboer)
      ovaal(ctx, mx + 5.6, 18.6 + wip, 5.4, 3.6, '#d6b85a');
      ovaal(ctx, mx + 5.6, 17.4 + wip, 4.6, 1.7, '#ecd27e');
      for (let j = 0; j < 5; j++) lijn(ctx, mx + 2 + j * 1.8, 15.8 + wip, mx + 2.6 + j * 1.8, 21 + wip, 'rgba(150,110,30,0.55)', 0.5);
      lijn(ctx, mx + 2, 18.8 + wip, mx + 9.4, 18.8 + wip, '#8a6a2a', 0.7);
      arm(mx + 3, 18.6 + wip, mx + 5, 19.8 + wip);
    } else if (last) {
      for (const [hoog, kleur] of [[0, '#7a5632'], [2.7, '#8e6a42']]) { blok(ctx, mx - 8.5, 14.6 - hoog + wip, 15.5, 2.7, kleur); blok(ctx, mx - 8.5, 16.5 - hoog + wip, 15.5, 0.8, 'rgba(0,0,0,0.25)'); ovaal(ctx, mx + 7, 15.9 - hoog + wip, 1.2, 1.4, '#d9bb88'); ovaal(ctx, mx + 7, 15.9 - hoog + wip, 0.6, 0.7, '#a07a48'); }
      arm(mx + 3, 18 + wip, mx + 4, 16.6 + wip);
    } else if (werkt && gereedsoort && !neer) {
      gereedschap(ctx, gereedsoort, mx + 4.2, 20, mx + 8.6, 6.5);
      arm(mx + 3, 18.4, mx + 4.4, 15);
    } else if (werkt && gereedsoort) {
      gereedschap(ctx, gereedsoort, mx + 4, 20.6, mx + 11.6, 22.8);
      arm(mx + 3, 18.6, mx + 7, 20.8);
    } else {
      arm(mx + 3, 18.4 + wip, mx + 3.6, 23.2 + wip);
      if (geen && houding === 'lopen' && beroep === 'bakker') { ovaal(ctx, mx + 5.6, 23.4 + wip, 1.6, 1.2, '#b9773a'); }
    }
  };
  return teken;
}

const BEROEP = { houthakker: 'houthakker', steenhouwer: 'steenhouwer', fruitteler: 'fruitteler', zager: 'zager', tarweboer: 'tarweboer', bakker: 'bakker', mijnwerker: 'mijnwerker', boer: 'boer', paardenboer: 'boer', hopboer: 'tarweboer', waard: 'bakker', visser: 'fruitteler' };
function werker(def, sleutel) {
  const beroep = BEROEP[(sleutel || '').replace('eenheid.', '').replace(/_(blauw|rood)$/, '')] || 'houthakker';
  const teken = werkerFiguur({ ...def, beroep });
  return pakket(teken, { last: VIER('last'), hak: VIER('hak') });
}


// ---------------------------------------------------------- zwaardvechter
// Stevig, rond houten schild in teamkleur, kort zwaard, helm met lage kam.
function zwaardvechter(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.8 : LOOP[beeld];
    const mx = 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 3.4, sp: 2.3, been: ['#4a4a54', '#3a3a44'], laars: '#2b2b32', laarsH: 3 });
    blok(ctx, mx - 5, 26 + wip, 10, 2.4, '#8a909a');
    for (let i = 0; i < 6; i++) blok(ctx, mx - 4.8 + i * 1.65, 27.2 + wip, 0.7, 0.6, 'rgba(0,0,0,0.35)');
    // wapenrok: grijs met een teamkleurige band
    romp(ctx, mx, wip, 10.2, 17, 10, '#7d828c');
    blok(ctx, mx - 5.1, 20 + wip, 10.2, 2, K);
    ovaal(ctx, mx - 4.8, 18.2 + wip, 2.5, 2.3, tint(STAAL, -0.25));
    ovaal(ctx, mx + 4.8, 18.2 + wip, 2.6, 2.4, STAAL);
    // helm met lage kam
    ovaal(ctx, mx + 0.4, 12.4 + wip, 2.9, 3.1, HUID);
    ovaal(ctx, mx, 10.4 + wip, 4.7, 4.1, STAAL);
    blok(ctx, mx - 4.7, 10.4 + wip, 9.4, 2.4, STAAL);
    blok(ctx, mx - 4.7, 10.4 + wip, 3, 2.4, 'rgba(0,0,0,0.22)');
    blok(ctx, mx - 1.2, 11.4 + wip, 4, 1, '#23232a');
    vlak(ctx, [[mx - 3.6, 7 + wip], [mx + 3.4, 7 + wip], [mx + 2.8, 5.4 + wip], [mx - 3, 5.4 + wip]], tint(K, -0.1));
    ovaal(ctx, mx + 1.8, 8.4 + wip, 1.3, 0.9, 'rgba(255,255,255,0.5)');
    // rond schild met rand en knop
    const sx = mx - 5.6, sy = 22.5 + wip;
    ovaal(ctx, sx, sy, 5, 5.4, '#7a5530');
    ovaal(ctx, sx, sy, 4.1, 4.5, K);
    ovaal(ctx, sx + 1.2, sy - 1.2, 2.2, 2.4, tint(K, 0.2));
    ovaal(ctx, sx, sy, 1.2, 1.3, '#d8c27a');
    // zwaard
    if (!vecht) {
      lijn(ctx, mx + 6, 23 + wip, mx + 7.4, 31 + wip, '#e2e6ec', 1.3);
      blok(ctx, mx + 4.6, 22.2 + wip, 3, 0.9, '#c9a24a');
      hand(ctx, mx + 5.8, 22.4 + wip, STAAL, 1.5);
    } else if (hoog) {
      lijn(ctx, mx + 5, 17, mx + 9.5, 7.5, '#e2e6ec', 1.4);
      blok(ctx, mx + 3.6, 16.8, 3, 0.9, '#c9a24a');
      hand(ctx, mx + 5, 17.4, STAAL, 1.5);
    } else {
      lijn(ctx, mx + 6, 21, mx + 16, 23.5, '#e2e6ec', 1.4);
      blok(ctx, mx + 5.4, 19.8, 0.9, 3, '#c9a24a');
      hand(ctx, mx + 5.6, 21, STAAL, 1.5);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ----------------------------------------------------------- banierdrager
// De langste klassieke figuur: tabbaard, lange stok met een groot vaandel in
// teamkleur dat wappert.
function banierdrager(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const pas = houding === 'lopen' ? LOOP[beeld] : 0;
    const golf = [0, 1, 0, -1][beeld % 4];
    const mx = 12.5;
    // stok en vaandel achter de figuur
    lijn(ctx, mx + 6.5, 32, mx + 6.5, -3 + wip, HOUT, 1.3);
    ovaal(ctx, mx + 6.5, -3.4 + wip, 1, 1, '#d8b24a');
    const v = [[mx + 7, -1.5 + wip], [mx + 17, 0.5 + wip + golf], [mx + 16, 6 + wip], [mx + 18, 11.5 + wip - golf], [mx + 7, 10 + wip]];
    vlak(ctx, v, K);
    vlak(ctx, [[mx + 7, 4 + wip], [mx + 16.5, 5.2 + wip], [mx + 16, 6 + wip], [mx + 7, 5.6 + wip]], tint(K, -0.25));
    vlak(ctx, [[mx + 7, -1.5 + wip], [mx + 17, 0.5 + wip + golf], [mx + 16.6, 2 + wip + golf], [mx + 7, 0.2 + wip]], tint(K, 0.25));
    ovaal(ctx, mx + 11.5, 4.6 + wip, 1.8, 1.8, '#efe6c8');
    benen(ctx, mx, wip, pas, { top: 27, b: 3, sp: 2.1, been: ['#5a4a38', '#4a3c2c'], laars: '#2b2218', laarsH: 3 });
    // lange tabbaard in teamkleur over een maliënhemd
    romp(ctx, mx, wip, 9.2, 16, 12, '#8a909a');
    vlak(ctx, [[mx - 3.6, 16.2 + wip], [mx + 3.6, 16.2 + wip], [mx + 4, 29 + wip], [mx - 4, 29 + wip]], K);
    blok(ctx, mx - 0.4, 16.2 + wip, 0.8, 12.8, '#efe6c8');
    blok(ctx, mx - 3, 21 + wip, 6, 0.8, '#efe6c8');
    ovaal(ctx, mx - 4.4, 17.4 + wip, 2.3, 2.1, tint(STAAL, -0.25));
    ovaal(ctx, mx + 4.4, 17.4 + wip, 2.4, 2.2, STAAL);
    // hoofd met kapje
    gezichtje(ctx, mx + 0.4, 11.4 + wip, { haar: '#5a3a20' });
    vlak(ctx, [[mx - 3.6, 10.6 + wip], [mx - 3.2, 7.4 + wip], [mx, 6.2 + wip], [mx + 3.2, 7.4 + wip], [mx + 3.6, 9.6 + wip], [mx - 1, 9.4 + wip]], '#6b6f78');
    // handen aan de stok
    hand(ctx, mx + 6.5, 17 + wip, HUID, 1.4);
    hand(ctx, mx + 6.5, 22 + wip, HUID, 1.4);
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 2]] });
}

// ------------------------------------------------------------------ heler
// Witte en crème pij met capuchon, een staf met een lantaarn, een gouden
// gloed rond de voeten. Mystiek: blauwe accenten; teamkleur in de sjerp.
function heler(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const pas = houding === 'lopen' ? LOOP[beeld] * 0.6 : 0;
    const mx = 12.5;
    const g = ctx.createRadialGradient(mx, 33, 0.5, mx, 33, 9);
    g.addColorStop(0, 'rgba(255,220,120,0.45)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(mx, 33, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    // staf met lantaarn
    lijn(ctx, mx + 6.8, 32, mx + 6.8, 7 + wip, HOUT, 1.2);
    lijn(ctx, mx + 6.8, 7 + wip, mx + 9, 8 + wip, HOUT, 0.9);
    blok(ctx, mx + 8.2, 8.4 + wip, 2.4, 3, '#3a2a1c');
    blok(ctx, mx + 8.6, 8.8 + wip, 1.6, 2.2, '#ffd56a');
    ovaal(ctx, mx + 9.4, 9.9 + wip, 3, 3, 'rgba(255,214,106,0.25)');
    // pij tot op de grond
    vlak(ctx, [[mx - 4.4, 16 + wip], [mx + 4.4, 16 + wip], [mx + 5.6 + pas * 0.3, 33], [mx - 5.6 - pas * 0.3, 33]], '#ebe4d2');
    vlak(ctx, [[mx - 4.4, 16 + wip], [mx - 1.6, 16 + wip], [mx - 2.4, 33], [mx - 5.6 - pas * 0.3, 33]], 'rgba(0,0,0,0.12)');
    vlak(ctx, [[mx + 2.6, 16 + wip], [mx + 4.4, 16 + wip], [mx + 5.6, 33], [mx + 3.8, 33]], 'rgba(255,255,255,0.35)');
    blok(ctx, mx - 0.5, 18 + wip, 1, 14, '#5b7bc4');
    // sjerp in teamkleur
    vlak(ctx, [[mx - 4.4, 22 + wip], [mx + 4.6, 22 + wip], [mx + 4.6, 23.6 + wip], [mx - 4.4, 23.6 + wip]], K);
    // capuchon met gezicht in de schaduw
    vlak(ctx, [[mx - 4.6, 17 + wip], [mx - 4.4, 9 + wip], [mx, 5.6 + wip], [mx + 4.4, 9 + wip], [mx + 4.6, 17 + wip]], '#ddd5c0');
    ovaal(ctx, mx + 0.4, 12 + wip, 2.8, 3.2, tint(HUID, -0.15));
    ovaal(ctx, mx - 0.7, 11.9 + wip, 0.5, 0.45, '#2a1b12');
    ovaal(ctx, mx + 1.5, 11.9 + wip, 0.5, 0.45, '#2a1b12');
    vlak(ctx, [[mx - 4.4, 9 + wip], [mx, 5.6 + wip], [mx - 1, 8 + wip], [mx - 3, 13 + wip]], 'rgba(0,0,0,0.12)');
    hand(ctx, mx + 6.8, 19 + wip, HUID, 1.4);
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 2]] });
}

// ------------------------------------------------------------------ steenwachter
// Een reus van levende steen: grove grijze blokken, mos op de schouders,
// blauw gloeiende ogen en runen op de borst. Teamkleur in doek en riem.
function steenwachter(def) {
  const K = def.kleur;
  const SK = '#8d9096', SL = '#a9acb2', SD = '#5f6268';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const slag = houding === 'slag' ? 1 : 0;
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.6 : LOOP[beeld] * 0.8;
    const mx = 12.5 + slag;
    // zware benen
    blok(ctx, mx - 5.2 - pas * 0.4, 25 + wip, 4.6, 9, SD);
    blok(ctx, mx + 0.6 + pas * 0.4, 25 + wip, 4.6, 9, SK);
    blok(ctx, mx - 5.6 - pas * 0.4, 32.2, 5.4, 2, '#4a4c52');
    blok(ctx, mx + 0.4 + pas * 0.4, 32.2, 5.4, 2, '#4a4c52');
    // romp van blokken
    lichtBlok(ctx, mx - 6.6, 11 + wip, 13.2, 15, SK, 0.25);
    blok(ctx, mx - 6.6, 17 + wip, 13.2, 0.8, SD);
    blok(ctx, mx - 0.4, 11 + wip, 0.8, 6, SD);
    // doek en riem in teamkleur
    blok(ctx, mx - 6.6, 23.4 + wip, 13.2, 2.2, K);
    blok(ctx, mx - 1, 23.4 + wip, 2, 4.6, K);
    // runen op de borst
    lijn(ctx, mx - 2.6, 13.4 + wip, mx - 2.6, 16 + wip, '#7fc4ff', 0.6);
    lijn(ctx, mx - 3.6, 14.2 + wip, mx - 1.6, 14.2 + wip, '#7fc4ff', 0.6);
    lijn(ctx, mx + 2, 13.2 + wip, mx + 3.2, 16 + wip, '#7fc4ff', 0.6);
    // armen
    const arm = vecht ? (slag ? 4 : -1) : pas * 0.5;
    lichtBlok(ctx, mx - 10.4, 11.6 + wip, 4, 11, SD, 0.2);
    lichtBlok(ctx, mx + 6.4 + slag * 2, 11.6 + wip + arm, 4.4, 12, SL, 0.2);
    blok(ctx, mx - 10.8, 21.6 + wip, 4.8, 3.4, SK);
    blok(ctx, mx + 6.2 + slag * 2, 22.6 + wip + arm, 5, 3.6, SL);
    // schouders met mos
    ovaal(ctx, mx - 7, 11.4 + wip, 3.6, 2.6, SL);
    ovaal(ctx, mx + 7, 11.4 + wip, 3.6, 2.6, SL);
    ovaal(ctx, mx - 7.4, 10.2 + wip, 2.6, 1.2, '#5f8a3a');
    ovaal(ctx, mx + 6.6, 10.2 + wip, 2.8, 1.3, '#6f9a45');
    // hoofd
    lichtBlok(ctx, mx - 3.4, 4.6 + wip, 6.8, 6.4, SL, 0.25);
    blok(ctx, mx - 3.4, 4.6 + wip, 6.8, 1, SD);
    ovaal(ctx, mx - 1.3, 8 + wip, 0.9, 0.7, '#8fd6ff');
    ovaal(ctx, mx + 1.6, 8 + wip, 0.9, 0.7, '#8fd6ff');
    ovaal(ctx, mx - 1.3, 8 + wip, 1.8, 1.4, 'rgba(120,200,255,0.25)');
    ovaal(ctx, mx + 1.6, 8 + wip, 1.8, 1.4, 'rgba(120,200,255,0.25)');
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------------ ruiter
// Een ridder in staal op een bruin strijdpaard. Teamkleur in het dek van het paard,
// de tabbaard, de pluim en het schild. Groter dan een gewone ridder: het canvas laat
// ruimte voor het paard (tot x = 31 rechts en x = -1 links van het midden).
function ruiter(def, zonder = false) {
  return pakket(ruiterTeken(def.kleur, { zonder }), { sla: [['hoog', 0], ['slag', 0]] });
}
// 0.156.0: dezelfde tekening voor held Dirk Stormhoof (Store): appelgrauw paard, blootshoofds met koperrood haar, lans.
export function tekenRuiterHeld(ctx, houding, beeld, kleur) { ruiterTeken(kleur, { held: true })(ctx, houding, beeld); }
function ruiterTeken(K, { zonder = false, held = false, boog = false, lans = false, verken = false, schaduw = false } = {}) {
  const VACHT = held ? '#9aa0a6' : lans ? '#4a3a2e' : verken ? '#b08a56' : schaduw ? '#262a38' : '#7a4e2c', VD = held ? '#6f747a' : lans ? '#2e2218' : verken ? '#8a6a3c' : schaduw ? '#14161f' : '#4e3018', MAAN = held ? '#d8dade' : lans ? '#1a120c' : verken ? '#e8d8b0' : schaduw ? '#7c88c8' : '#2a1a10', HOEF = '#1c130b';
  return (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const slag = houding === 'slag';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht || zonder ? 0 : LOOP[beeld];
    const duik = zonder ? 4.2 : slag ? 1.2 : 0;   // een paard op het erf eet met zijn kop omlaag
    const mx = 12.5;
    // staart
    vlak(ctx, [[mx - 8.8, 21 + wip], [mx - 13.4, 23.6 + wip + pas * 0.4], [mx - 12.4, 30 + wip], [mx - 9.4, 25.4 + wip]], MAAN);
    // verre benen (donkerder), dan het lijf
    const been = (x0, x1, kleur) => { lijn(ctx, x0, 27 + wip, x1, 33.2, kleur, 2.1); ovaal(ctx, x1, 33.6, 1.5, 0.8, HOEF); };
    been(mx + 6.4, mx + 6.4 + pas * 2.2, VD);
    been(mx - 5.8, mx - 5.8 - pas * 2.2, VD);
    ovaal(ctx, mx + 1, 24.6 + wip, 10.6, 5.5, VACHT);
    ovaal(ctx, mx + 1.4, 22.2 + wip, 8.6, 2.2, tint(VACHT, 0.2));
    ovaal(ctx, mx + 1, 28 + wip, 8.6, 1.5, tint(VACHT, -0.22));
    if (held) for (const [dx, dy] of [[-5, 23], [-2, 26], [1.4, 23.4], [4.6, 26.2], [6.8, 23], [-6.6, 26]]) ovaal(ctx, mx + dx, dy + wip, 1.1, 0.7, 'rgba(70,74,80,0.45)');
    // nabije benen
    been(mx + 9, mx + 9 - pas * 2.2, VACHT);
    been(mx - 3.6, mx - 3.6 + pas * 2.2, VACHT);
    // hals met manen, hoofd
    vlak(ctx, [[mx + 7.6, 20.6 + wip], [mx + 12.4, 11.6 + wip + duik], [mx + 15.8, 13.4 + wip + duik], [mx + 11.6, 24.4 + wip]], VACHT);
    vlak(ctx, [[mx + 7.4, 20 + wip], [mx + 12.2, 11 + wip + duik], [mx + 10.8, 11.2 + wip + duik], [mx + 6.4, 19.6 + wip]], MAAN);
    ovaal(ctx, mx + 16.4, 15.8 + wip + duik, 4.4, 2.3, VACHT);
    ovaal(ctx, mx + 19.8, 17.4 + wip + duik, 1.9, 1.6, tint(VACHT, 0.22));
    vlak(ctx, [[mx + 13.4, 13.6 + wip + duik], [mx + 13.9, 10.4 + wip + duik], [mx + 15.2, 13.2 + wip + duik]], VD);
    ovaal(ctx, mx + 17, 14.9 + wip + duik, 0.5, 0.5, '#150e08');
    lijn(ctx, mx + 13.2, 16.4 + wip + duik, mx + 17.6, 17.6 + wip + duik, K, 0.8);
    // dek (teamkleur) met witte rand, zadel
    vlak(ctx, [[mx - 5.8, 20.6 + wip], [mx + 5.8, 20.6 + wip], [mx + 5.2, 28.6 + wip], [mx - 5.4, 28.6 + wip]], K);
    blok(ctx, mx - 5.4, 27.8 + wip, 10.6, 0.9, '#f1ead6');
    ovaal(ctx, mx, 19.8 + wip, 4.4, 1.7, '#5a3a20');
    if (zonder) return;
    // ruiter: been, romp met tabbaard, schild, hoofd met helm en pluim
    if (held) {
      // Dirk: been in de stijgbeugel, donker harnas met grijze cape, koperrood haar en baard, lans
      const STAALD = '#5d636c';
      vlak(ctx, [[mx - 3.8, 11 + wip], [mx + 2, 11 + wip], [mx - 2 - pas * 0.3, 22 + wip], [mx - 7.4 - pas * 0.3, 21 + wip]], '#5f666c');
      lijn(ctx, mx - 0.6, 19 + wip, mx + 2.4, 26 + wip, STAALD, 2.3);
      ovaal(ctx, mx + 2.8, 26.6 + wip, 1.5, 0.9, '#3a2a1c');
      lichtBlok(ctx, mx - 3.6, 10.4 + wip, 7.2, 9.8, STAALD, 0.25);
      blok(ctx, mx - 3.6, 17.4 + wip, 7.2, 1.2, K);
      vlak(ctx, [[mx - 1.2, 12.6 + wip], [mx + 0.6, 12.6 + wip], [mx - 0.4, 14.6 + wip], [mx + 1, 14.6 + wip], [mx - 1, 16.8 + wip], [mx - 0.2, 14.9 + wip], [mx - 1.4, 14.9 + wip]], '#e6e9ee');
      ovaal(ctx, mx - 3.4, 11.4 + wip, 2.2, 1.6, '#6f747a');
      ovaal(ctx, mx + 3.4, 11.4 + wip, 2.2, 1.6, '#8a9098');
      // hoofd
      const hx = mx + 0.2, hy = 6.8 + wip;
      ovaal(ctx, hx, hy, 3.2, 3.5, '#e2b896');
      ovaal(ctx, hx - 1.4, hy + 0.3, 1.6, 3, 'rgba(0,0,0,0.12)');
      ovaal(ctx, hx + 1.4, hy - 0.2, 0.45, 0.45, '#2a1b12');
      ovaal(ctx, hx - 0.8, hy - 0.2, 0.45, 0.45, '#2a1b12');
      ovaal(ctx, hx + 0.2, hy + 2.4, 2.8, 1.6, '#b4552a');
      ctx.strokeStyle = '#f4ead8'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.arc(hx + 0.4, hy + 1.6, 1, 0.2, Math.PI - 0.3); ctx.stroke();
      ovaal(ctx, hx - 0.4, hy - 2.6, 3.6, 1.9, '#c0622e');
      for (const [dx, dy] of [[-3.4, -1.2], [-2, -3.6], [1.2, -3.8], [3, -2.2]]) ovaal(ctx, hx + dx, hy + dy, 1.2, 0.9, '#d0743a');
      // lans
      let lx, ly, px, py;
      if (!vecht) { lx = mx + 4.6; ly = 13.4 + wip; px = mx + 7.4; py = -5 + wip; }
      else if (slag) { lx = mx + 5; ly = 15.4; px = mx + 27; py = 17; }
      else { lx = mx + 4.4; ly = 12.6; px = mx + 14; py = -4; }
      const d = Math.hypot(px - lx, py - ly), ux = (px - lx) / d, uy = (py - ly) / d;
      lijn(ctx, lx - ux * 6, ly - uy * 6, px, py, '#7a5532', 1.2);
      vlak(ctx, [[px, py], [px - ux * 3.2 - uy * 1, py - uy * 3.2 + ux * 1], [px - ux * 3.2 + uy * 1, py - uy * 3.2 - ux * 1]], '#dfe3e8');
      vlak(ctx, [[lx + ux * 7, ly + uy * 7], [lx + ux * 10, ly + uy * 10], [lx + ux * 8.5 - uy * 2.6, ly + uy * 8.5 + ux * 2.6]], '#8a9098');
      lijn(ctx, mx + 2.6, 12.6 + wip, lx, ly, STAALD, 2);
      hand(ctx, lx, ly, '#8a9098', 1.3);
      return;
    }
    if (lans) {
      // 0.220.0 Heavy Lancer: volledig harnas, kruisvormige helm met pluim, brede lans voor zich uit, paard met pantserdek.
      const PLAAT = '#8d949c';
      blok(ctx, mx - 6.4, 22 + wip, 13.6, 5.4, tint(PLAAT, -0.25));
      blok(ctx, mx - 6.4, 22 + wip, 13.6, 1, K);
      lijn(ctx, mx - 0.6, 19 + wip, mx + 2.4, 26 + wip, PLAAT, 2.6);
      ovaal(ctx, mx + 2.8, 26.6 + wip, 1.6, 0.9, '#3a3a3a');
      lichtBlok(ctx, mx - 4, 10 + wip, 8, 10.4, PLAAT, 0.3);
      blok(ctx, mx - 4, 17.6 + wip, 8, 1.2, K);
      ovaal(ctx, mx - 3.8, 11 + wip, 2.4, 1.8, '#a4abb3');
      ovaal(ctx, mx + 3.8, 11 + wip, 2.4, 1.8, '#b4bbc3');
      const hx = mx + 0.2, hy = 6.4 + wip;
      ovaal(ctx, hx, hy, 3.6, 4, PLAAT);
      blok(ctx, hx - 0.5, hy - 3.6, 1, 7.4, '#4a4f56');
      blok(ctx, hx - 0.4, hy - 0.6, 4, 0.9, '#23262b');
      vlak(ctx, [[hx - 1.4, hy - 3.8], [hx + 0.6, hy - 7.6], [hx + 2.6, hy - 3.8]], K);
      let lx, ly, px, py;
      if (!vecht) { lx = mx + 4; ly = 14.6 + wip; px = mx + 9; py = -6 + wip; }
      else if (slag) { lx = mx + 4.6; ly = 15.6; px = mx + 31; py = 17.6; }
      else { lx = mx + 4.4; ly = 13.6; px = mx + 17; py = 2; }
      const d = Math.hypot(px - lx, py - ly), ux = (px - lx) / d, uy = (py - ly) / d;
      lijn(ctx, lx - ux * 7, ly - uy * 7, px, py, '#6a4a2a', 1.8);
      vlak(ctx, [[px + ux * 3.4, py + uy * 3.4], [px - uy * 1.3, py + ux * 1.3], [px + uy * 1.3, py - ux * 1.3]], '#e3e7ec');
      vlak(ctx, [[lx + ux * 9, ly + uy * 9], [lx + ux * 14, ly + uy * 14], [lx + ux * 11.5 - uy * 3.4, ly + uy * 11.5 + ux * 3.4]], K);
      lijn(ctx, mx + 2.6, 12.6 + wip, lx, ly, PLAAT, 2.2);
      hand(ctx, lx, ly, '#6e757d', 1.5);
      return;
    }
    if (verken) {
      // 0.220.0 Scout Rider: lichte ruiter in leer, kap in teamkleur, wimpel aan een korte lans, kijker in de hand.
      const LEERJ = '#6e5a3a';
      lijn(ctx, mx - 0.6, 19 + wip, mx + 2.4, 26 + wip, '#4a3c28', 2);
      ovaal(ctx, mx + 2.8, 26.6 + wip, 1.4, 0.8, '#3a2a1a');
      lichtBlok(ctx, mx - 3.2, 11.6 + wip, 6.4, 8.6, LEERJ, 0.25);
      blok(ctx, mx - 3.2, 17.8 + wip, 6.4, 1, '#3a2a1a');
      const hx = mx + 0.6, hy = 8 + wip;
      ovaal(ctx, hx, hy, 2.8, 3.1, HUID);
      ovaal(ctx, hx + 1.2, hy - 0.2, 0.45, 0.45, '#2a1b12');
      vlak(ctx, [[hx - 3.2, hy + 1.8], [hx - 3.4, hy - 2.4], [hx, hy - 4.4], [hx + 3, hy - 3], [hx + 3.2, hy - 1], [hx - 1.6, hy - 1.2], [hx - 1.9, hy + 2.4]], K);
      vlak(ctx, [[hx - 3.4, hy - 2.4], [hx - 8, hy - 3.4 + pas * 0.3], [hx - 3.2, hy - 0.2]], tint(K, -0.15));
      // korte speer met wimpel
      const sx = mx + 3.4, sy = 21 + wip;
      lijn(ctx, sx, sy, sx + (vecht ? 12 : 3), vecht ? 12 : -4 + wip, '#7a5532', 1);
      const wx = sx + (vecht ? 12 : 3), wy = vecht ? 12 : -4 + wip;
      vlak(ctx, [[wx, wy], [wx - 6, wy + 1 + pas * 0.4], [wx - 5.4, wy + 3], [wx, wy + 2]], K);
      // kijker
      if (houding === 'hoog' || houding === 'lopen' && beeld === 1) lijn(ctx, mx + 2.4, 12.8 + wip, mx + 5, 9.4 + wip, '#c9a24a', 1.5);
      lijn(ctx, mx + 2.2, 13.2 + wip, mx + 4.4, 17 + wip, LEERJ, 1.8);
      hand(ctx, mx + 4.4, 17 + wip, HUID, 1.2);
      return;
    }
    if (schaduw) {
      // 0.220.0 Shadow Rider: donker paard met bleke manen en gloeiende ogen, ruiter in zwarte mantel met kap, kromzwaard.
      ovaal(ctx, mx + 17, 14.9 + wip, 0.9, 0.9, 'rgba(160,220,255,0.9)');
      ctx.globalAlpha = (ctx.globalAlpha || 1) * 0.94;
      const MANT = '#1a1c28';
      vlak(ctx, [[mx - 5, 13 + wip], [mx + 4.4, 13 + wip], [mx + 5.6, 24 + wip], [mx - 10, 27 + wip + pas * 0.5], [mx - 7, 19 + wip]], MANT);
      vlak(ctx, [[mx - 5, 13 + wip], [mx - 1, 13.6 + wip], [mx - 3, 25 + wip], [mx - 10, 27 + wip + pas * 0.5]], '#262a3c');
      blok(ctx, mx - 3.6, 17.8 + wip, 7.2, 1, K);
      const hx = mx + 0.2, hy = 7.4 + wip;
      vlak(ctx, [[hx - 4, hy + 4], [hx - 3.8, hy - 2.6], [hx, hy - 5.4], [hx + 3.8, hy - 2.4], [hx + 3.6, hy + 4]], MANT);
      ovaal(ctx, hx + 0.8, hy + 0.6, 2.1, 2.4, '#0c0d14');
      ovaal(ctx, hx + 1.6, hy + 0.2, 0.55, 0.45, 'rgba(160,220,255,0.95)');
      ovaal(ctx, hx - 0.2, hy + 0.2, 0.55, 0.45, 'rgba(160,220,255,0.95)');
      lijn(ctx, hx - 3.6, hy - 2.4, hx - 3.4, hy + 3.6, K, 0.9);
      let hxs, hys, txs, tys;
      if (!vecht) { hxs = mx + 5; hys = 12.6 + wip; txs = mx + 7; tys = 3 + wip; }
      else if (slag) { hxs = mx + 8.6; hys = 14.6; txs = mx + 18.4; tys = 21.4; }
      else { hxs = mx + 5.6; hys = 7; txs = mx + 8; tys = -1.5; }
      lijn(ctx, mx + 2.6, 12.6 + wip, hxs, hys, MANT, 2.2);
      lijn(ctx, hxs, hys, txs, tys, '#c9d6ea', 1.5);
      lijn(ctx, txs, tys, txs + (txs - hxs) * 0.15 + 1.6, tys + (tys - hys) * 0.15, '#c9d6ea', 1.1);
      hand(ctx, hxs, hys, '#2a2e40', 1.3);
      return;
    }
    if (boog) {
      // 0.182.0 Horse Archer: leren jak, kap in teamkleur, korte gebogen boog.
      const LEERJ = '#7a5a36';
      lijn(ctx, mx - 0.6, 19 + wip, mx + 2.4, 26 + wip, '#5a4630', 2.3);
      ovaal(ctx, mx + 2.8, 26.6 + wip, 1.5, 0.9, '#3a2a1a');
      lichtBlok(ctx, mx - 3.4, 10.6 + wip, 6.8, 9.6, LEERJ, 0.25);
      blok(ctx, mx - 3.4, 17.6 + wip, 6.8, 1.2, '#3a2a1a');
      lichtBlok(ctx, mx - 6.4, 11 + wip, 2.4, 8, '#5b4228', 0.25);
      for (const dx of [0.3, 1.2]) vlak(ctx, [[mx - 6.4 + dx, 11 + wip], [mx - 5.6 + dx, 11 + wip], [mx - 6 + dx, 8.4 + wip]], '#ecead8');
      const hx = mx + 0.4, hy = 7 + wip;
      ovaal(ctx, hx, hy, 2.9, 3.2, HUID);
      ovaal(ctx, hx + 1.2, hy - 0.2, 0.45, 0.45, '#2a1b12');
      vlak(ctx, [[hx - 3.4, hy + 2], [hx - 3.6, hy - 2.6], [hx, hy - 4.8], [hx + 3.2, hy - 3.2], [hx + 3.4, hy - 1], [hx - 1.6, hy - 1.4], [hx - 2, hy + 2.6]], K);
      vlak(ctx, [[hx - 3.6, hy - 2.6], [hx - 7, hy - 1], [hx - 3.4, hy]], tint(K, -0.2));
      const bx = mx + (vecht ? 8.6 : 6), by = vecht ? 11 : 12 + wip, trek = houding === 'aan' ? 4 : 0;
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.quadraticCurveTo(bx + 4.4, by - 3, bx + 2, by); ctx.quadraticCurveTo(bx + 4.4, by + 3, bx, by + 7); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(240,235,220,0.85)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(bx, by - 7); ctx.lineTo(bx - trek, by); ctx.lineTo(bx, by + 7); ctx.stroke();
      if (houding === 'aan') { lijn(ctx, bx - trek, by, bx + 9, by - 0.4, '#d8c9a4', 0.5); vlak(ctx, [[bx + 10.4, by - 0.4], [bx + 8.6, by - 1.2], [bx + 8.6, by + 0.4]], '#cfd4da'); }
      if (houding === 'los') lijn(ctx, bx + 6, by - 0.6, bx + 16, by - 1.2, 'rgba(235,230,215,0.8)', 0.5);
      lijn(ctx, mx + 2.4, 12.6 + wip, bx + 1.2, by, LEERJ, 2);
      hand(ctx, bx + 1.2, by, HUID, 1.2);
      return;
    }
    lijn(ctx, mx - 0.6, 19 + wip, mx + 2.4, 26 + wip, STAAL, 2.3);
    ovaal(ctx, mx + 2.8, 26.6 + wip, 1.5, 0.9, '#5a4126');
    lichtBlok(ctx, mx - 3.6, 10.4 + wip, 7.2, 9.8, STAAL, 0.25);
    blok(ctx, mx - 3.6, 13.6 + wip, 7.2, 6.4, K);
    blok(ctx, mx - 0.4, 13.6 + wip, 0.9, 6.4, '#f1ead6');
    blok(ctx, mx - 3.6, 18.6 + wip, 7.2, 0.9, '#d8b24a');
    ovaal(ctx, mx + 4.6, 15.4 + wip, 2.7, 3.6, '#2a2a2a');
    ovaal(ctx, mx + 4.6, 15.4 + wip, 2.1, 3, K);
    blok(ctx, mx + 4.2, 13.2 + wip, 0.9, 4.4, '#f1ead6');
    ovaal(ctx, mx - 0.2, 7.6 + wip, 3.7, 3.7, STAAL);
    blok(ctx, mx - 0.4, 7.2 + wip, 4, 1, '#2a2a2a');
    vlak(ctx, [[mx - 1.2, 4.4 + wip], [mx - 5, 2.6 + wip], [mx - 6.6, 6.4 + wip], [mx - 2.6, 5.8 + wip]], K);
    // zwaardarm en zwaard
    let hx, hy, tx, ty;
    if (!vecht) { hx = mx + 5; hy = 12.6 + wip; tx = mx + 6.4; ty = 3 + wip; }
    else if (slag) { hx = mx + 8.6; hy = 14.6; tx = mx + 17.6; ty = 20.4; }
    else { hx = mx + 5.6; hy = 7; tx = mx + 7.6; ty = -0.5; }
    lijn(ctx, mx + 2.6, 12.6 + wip, hx, hy, STAAL, 2);
    lijn(ctx, hx, hy, tx, ty, '#dfe3e8', 1.5);
    lijn(ctx, hx - 1.6 * (ty - hy) / 12, hy + 1.6 * (tx - hx) / 12, hx + 1.6 * (ty - hy) / 12, hy - 1.6 * (tx - hx) / 12, '#d8b24a', 1.2);
    hand(ctx, hx, hy, HUID, 1.3);
  };
}

// ------------------------------------------------------------------ windzanger
// Een zangeres van Zevenwind (level 7): lange grijsgroene mantel met windvlaag,
// kap in teamkleur, een gebogen hoorn aan de lippen; bij het blazen waait een krul uit de hoorn.
function windzanger(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const blaas = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const zwier = vecht ? -1.2 : [0, 1, 0, -1][beeld];
    const mx = 13;
    // mantel die naar achteren waait
    vlak(ctx, [[mx - 4.6, 17.4 + wip], [mx + 4.6, 17.4 + wip], [mx + 6 + zwier, 33.6], [mx - 8 + zwier, 33.6], [mx - 9.5 + zwier, 30]], '#5f7466');
    vlak(ctx, [[mx - 4.6, 17.4 + wip], [mx - 1.4, 17.6 + wip], [mx - 3 + zwier, 33.6], [mx - 8 + zwier, 33.6], [mx - 9.5 + zwier, 30]], '#47584d');
    vlak(ctx, [[mx + 0.6, 17.6 + wip], [mx + 4.6, 17.4 + wip], [mx + 6 + zwier, 33.6], [mx + 2 + zwier, 33.6]], '#7e937f');
    // windvlaag op de mantel
    ctx.strokeStyle = '#d8e4dc'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(mx - 3, 27 + wip); ctx.quadraticCurveTo(mx + 1, 24.5 + wip, mx + 3.6, 27.2 + wip); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 2, 29.6 + wip); ctx.quadraticCurveTo(mx + 1.4, 27.6 + wip, mx + 4.4, 30 + wip); ctx.stroke();
    // riem en sjerp in teamkleur
    vlak(ctx, [[mx - 4.6, 18 + wip], [mx - 2.4, 17.4 + wip], [mx + 4.6, 24.6 + wip], [mx + 2.6, 26 + wip]], K);
    blok(ctx, mx - 4.6, 23.6 + wip, 9.2, 1.1, '#3a2a1a');
    // gezicht, lange grijze vlecht, kap in teamkleur
    gezichtje(ctx, mx + 0.6, 12.6 + wip, { haar: '#9a9a90', rx: 2.8, ry: 3.1 });
    lijn(ctx, mx - 3, 13 + wip, mx - 5 + zwier * 0.5, 22 + wip, '#a8a89e', 1.6);
    vlak(ctx, [[mx - 4.2, 13 + wip], [mx + 4.4, 11 + wip], [mx + 3.6, 7 + wip], [mx + 0.4, 6.2 + wip], [mx - 3.6, 7.6 + wip]], K);
    vlak(ctx, [[mx + 0.8, 6.4 + wip], [mx + 3.6, 7 + wip], [mx + 4.4, 11 + wip], [mx + 2.4, 10.6 + wip]], tint(K, 0.22));
    vlak(ctx, [[mx - 4.2, 13 + wip], [mx - 3.6, 7.6 + wip], [mx - 2.2, 11.6 + wip]], tint(K, -0.3));
    if (!vecht) {
      lijn(ctx, mx - 3, 19 + wip, mx - 5.6, 24 + wip, '#47584d', 2.3);
      hand(ctx, mx - 5.8, 24.4 + wip, HUID, 1.3);
      // hoorn aan de riem
      vlak(ctx, [[mx + 3, 22 + wip], [mx + 7, 24 + wip], [mx + 8.4, 21.6 + wip], [mx + 7.4, 25.8 + wip], [mx + 3, 23.4 + wip]], '#d9c9a0');
      lijn(ctx, mx + 3, 19 + wip, mx + 4.6, 24 + wip, '#5f7466', 2.3);
    } else {
      // de hoorn aan de mond, met twee handen
      lijn(ctx, mx - 2.6, 19, mx + 3, 15, '#47584d', 2.3);
      lijn(ctx, mx + 3, 19, mx + 6, 16, '#5f7466', 2.3);
      vlak(ctx, [[mx + 3.2, 13.4], [mx + 9, 12], [mx + 11.6, 9], [mx + 12.4, 13.6], [mx + 9.4, 14.6], [mx + 3.4, 14.8]], '#e2d3aa');
      ovaal(ctx, mx + 12, 11.3, 1.1, 2.3, '#9a8456');
      hand(ctx, mx + 3.4, 14.8, HUID, 1.2); hand(ctx, mx + 6.6, 15.6, HUID, 1.2);
      if (blaas) {
        ctx.strokeStyle = 'rgba(245,252,255,0.95)'; ctx.lineWidth = 1;
        for (const [r, dx] of [[2, 15], [3, 19], [3.8, 23.5]]) { ctx.beginPath(); ctx.arc(mx + dx, 11.2, r, -1.2, 1.6); ctx.stroke(); }
      }
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// ------------------------------------------------------------------ saboteur
// Een man van het Stille Volk (level 8): donkere kap en mantel met een band in teamkleur,
// een kruitvaatje op de rug en een smeulende lont in de hand. Hij sluipt en blaast bouwwerken op.
function saboteur(def) {
  const K = def.kleur;
  const MANTEL = '#3b3a34';
  const MANTEL2 = '#2a2925';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const slag = houding === 'slag';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = 13;
    // benen
    lijn(ctx, mx - 1.6, 26 + wip, mx - 1.6 - pas, 33.6, '#2c2a26', 2.4);
    lijn(ctx, mx + 1.6, 26 + wip, mx + 1.6 + pas, 33.6, '#2c2a26', 2.4);
    // vaatje op de rug
    ovaal(ctx, mx - 5.4, 19 + wip, 3.6, 4.6, '#7a5634');
    lijn(ctx, mx - 8.6, 17 + wip, mx - 2.2, 17 + wip, '#3a3a3a', 0.8);
    lijn(ctx, mx - 8.8, 21 + wip, mx - 2, 21 + wip, '#3a3a3a', 0.8);
    // gebogen romp in mantel
    vlak(ctx, [[mx - 4, 15.6 + wip], [mx + 4.4, 16 + wip], [mx + 5, 27 + wip], [mx - 4.4, 27 + wip]], MANTEL);
    vlak(ctx, [[mx - 4, 15.6 + wip], [mx - 0.6, 15.8 + wip], [mx - 1, 27 + wip], [mx - 4.4, 27 + wip]], MANTEL2);
    vlak(ctx, [[mx - 4, 17 + wip], [mx - 2, 16.4 + wip], [mx + 4.6, 22.6 + wip], [mx + 3, 24 + wip]], K);
    blok(ctx, mx - 4.4, 23.4 + wip, 9.4, 1.1, '#1e1a14');
    // kap met gezicht in de schaduw
    gezichtje(ctx, mx + 1, 11.6 + wip, { rx: 2.6, ry: 2.9 });
    vlak(ctx, [[mx - 3.8, 13.4 + wip], [mx - 3.2, 7.6 + wip], [mx + 1, 6.2 + wip], [mx + 4.4, 8.4 + wip], [mx + 4.6, 10 + wip], [mx + 1.6, 9.4 + wip], [mx - 1, 14 + wip]], MANTEL2);
    lijn(ctx, mx - 1, 10.6 + wip, mx + 3.6, 10.6 + wip, 'rgba(0,0,0,0.35)', 1.2);
    // armen en lont
    const lont = (x, y) => {
      lijn(ctx, x, y, x + 2.6, y - 2.8, '#6b4a2a', 0.9);
      ovaal(ctx, x + 2.8, y - 3, 1.3, 1.3, 'rgba(255,170,60,0.9)');
      ovaal(ctx, x + 2.8, y - 3, 0.6, 0.6, '#fff0b0');
    };
    if (!vecht) {
      lijn(ctx, mx + 3, 18 + wip, mx + 5.6, 23 + wip, MANTEL, 2.2); hand(ctx, mx + 5.8, 23.4 + wip, HUID, 1.2); lont(mx + 5.8, 23.4 + wip);
    } else if (!slag) {
      lijn(ctx, mx + 3, 18, mx + 7.6, 16, MANTEL, 2.2); hand(ctx, mx + 7.8, 16, HUID, 1.2); lont(mx + 7.8, 16);
    } else {
      // gooit het lont naar voren; een vonkenregen
      lijn(ctx, mx + 3, 18, mx + 9, 20, MANTEL, 2.2); hand(ctx, mx + 9.2, 20.2, HUID, 1.2);
      for (const [dx, dy] of [[12, 18], [14, 21], [11, 23], [15, 17]]) ovaal(ctx, mx + dx, dy, 0.8, 0.8, '#ffc04a');
    }
    lijn(ctx, mx - 3, 18 + wip, mx - 5, 23 + wip, MANTEL2, 2.2);
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------------ ziener
// Een ziener van het Stille Volk (level 9): lange witgrijze pij, kap in teamkleur met een
// geschilderd oog, een staf met een lantaarn waarin een blauw licht brandt.
function ziener(def) {
  const K = def.kleur;
  const PIJ = '#c9c4b4';
  const PIJ2 = '#a39e8e';
  const teken = (ctx, houding, beeld) => {
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const zwier = houding === 'lopen' ? [0, 1, 0, -1][beeld] : 0;
    const mx = 13;
    // staf met lantaarn
    lijn(ctx, mx + 6.4, 33.4, mx + 6.4, 8 + wip, '#5a4126', 1.3);
    lijn(ctx, mx + 6.4, 8 + wip, mx + 9, 7 + wip, '#5a4126', 1.1);
    const g = ctx.createRadialGradient(mx + 9, 10.6 + wip, 0.3, mx + 9, 10.6 + wip, 5);
    g.addColorStop(0, 'rgba(200,235,255,0.95)'); g.addColorStop(0.4, 'rgba(120,190,255,0.5)'); g.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx + 9, 10.6 + wip, 5, 0, Math.PI * 2); ctx.fill();
    blok(ctx, mx + 7.6, 8.4 + wip, 2.8, 4.2, 'rgba(60,50,40,0.9)');
    blok(ctx, mx + 8.1, 9 + wip, 1.8, 3, '#bfe4ff');
    // pij
    vlak(ctx, [[mx - 4.6, 16.6 + wip], [mx + 4.6, 16.6 + wip], [mx + 6 + zwier, 33.6], [mx - 6 + zwier, 33.6]], PIJ);
    vlak(ctx, [[mx - 4.6, 16.6 + wip], [mx - 1.2, 16.8 + wip], [mx - 2.4 + zwier, 33.6], [mx - 6 + zwier, 33.6]], PIJ2);
    blok(ctx, mx - 4.4, 23.4 + wip, 8.8, 1.1, K);
    // kap in teamkleur met oog
    gezichtje(ctx, mx + 0.6, 12.6 + wip, { rx: 2.7, ry: 3, baard: '#dcd8cc', haar: '#cfcabd' });
    lijn(ctx, mx - 2.2, 12.2 + wip, mx + 3.4, 12.2 + wip, '#2a2a2a', 1.2);   // blinddoek
    vlak(ctx, [[mx - 4.4, 14.6 + wip], [mx - 4, 8.2 + wip], [mx + 0.6, 5.8 + wip], [mx + 4.6, 8 + wip], [mx + 4.8, 11 + wip], [mx + 2.6, 9.6 + wip], [mx - 1.6, 10 + wip], [mx - 2.4, 15 + wip]], K);
    ovaal(ctx, mx + 0.4, 7.8 + wip, 1.4, 0.8, '#f2e7b8');
    ovaal(ctx, mx + 0.4, 7.8 + wip, 0.5, 0.5, '#2a2a2a');
    // armen
    lijn(ctx, mx + 3, 18 + wip, mx + 6.2, 20 + wip, PIJ2, 2.2); hand(ctx, mx + 6.4, 20 + wip, HUID, 1.2);
    lijn(ctx, mx - 3, 18 + wip, mx - 4.6, 23 + wip, PIJ2, 2.2); hand(ctx, mx - 4.6, 23.4 + wip, HUID, 1.2);
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 0]] });
}

// ---------------------------------------------------------- ingenieur
// Bouwmeester van de belegering: leren schort, werkmanshoed in teamkleur, grote houten hamer.
// Lopen = hamer op de schouder, sla = hamer omhoog en dan neer.
function ingenieur(def) {
  const K = def.kleur;
  const ARM = '#a8906a';
  const teken = (ctx, houding, beeld) => {
    const slaat = houding === 'hoog' || houding === 'slag';
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const pas = houding === 'lopen' ? LOOP[beeld] : 1.2;
    const mx = 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 3.2, sp: 2.2, been: ['#5a4a3a', '#473a2c'], laars: '#2f2218', laarsH: 3 });
    romp(ctx, mx, wip, 9.6, 17, 10, '#b7a07a');
    // leren schort met teamkleurige band
    vlak(ctx, [[mx - 3.6, 19 + wip], [mx + 3.6, 19 + wip], [mx + 4, 29 + wip], [mx - 4, 29 + wip]], LEER);
    blok(ctx, mx - 3.8, 19.6 + wip, 7.6, 1.6, K);
    ovaal(ctx, mx, 25.4 + wip, 1.2, 0.9, '#2a1d10');   // zakje met spijkers
    gezichtje(ctx, mx + 0.6, 12.6 + wip, { rx: 2.7, ry: 3, baard: '#6a4a2a', haar: '#5a3a1a' });
    // werkmanshoed: brede rand, teamkleurige kroon
    ovaal(ctx, mx + 0.4, 9.2 + wip, 5.6, 1.5, tint(K, -0.2));
    vlak(ctx, [[mx - 3.2, 9 + wip], [mx - 2.6, 5.4 + wip], [mx + 3.4, 5.4 + wip], [mx + 4, 9 + wip]], K);
    blok(ctx, mx - 3, 8 + wip, 6.8, 0.8, 'rgba(0,0,0,0.25)');
    // armen en hamer
    lijn(ctx, mx - 3, 18 + wip, mx - 4.6, 23 + wip, ARM, 2.2); hand(ctx, mx - 4.6, 23.4 + wip, HUID, 1.2);
    if (slaat) {
      const op = houding === 'hoog';
      const hx = mx + (op ? 5.6 : 8.4), hy = op ? 6 : 24;
      lijn(ctx, mx + 3, 18 + wip, hx - 0.6, op ? 11 : 20.4, ARM, 2.2); hand(ctx, hx - 0.6, op ? 11 : 20.4, HUID, 1.2);
      lijn(ctx, hx - 0.6, op ? 11 : 20.4, hx, hy, HOUT, 1.4);
      lichtBlok(ctx, hx - 3, hy - (op ? 4 : 0.8), 6.4, 3.6, tint(HOUT, 0.1), 0.2);
      blok(ctx, hx - 3, hy - (op ? 4 : 0.8), 6.4, 0.7, 'rgba(255,255,255,0.22)');
    } else {
      lijn(ctx, mx + 3, 18 + wip, mx + 5.6, 15 + wip, ARM, 2.2); hand(ctx, mx + 5.8, 14.6 + wip, HUID, 1.2);
      lijn(ctx, mx + 5.8, 14.6 + wip, mx + 8.4, 22 + wip, HOUT, 1.4);   // steel over de schouder
      lichtBlok(ctx, mx + 6.4, 8.8 + wip, 6.2, 3.6, tint(HOUT, 0.1), 0.2);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ---------------------------------------------------------- grachtgraver (0.205.0, Store)
// Moat Digger: grondwerker met opgestroopte mouwen, een muts in teamkleur en een grote schop.
// Lopen = schop over de schouder, sla = de schop de grond in en een kluit omhoog.
function grachtgraver(def) {
  const K = def.kleur;
  const ARM = '#c9a27a';
  const IJZER = '#9aa3ad';
  const teken = (ctx, houding, beeld) => {
    const graaft = houding === 'hoog' || houding === 'slag';
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const pas = houding === 'lopen' ? LOOP[beeld] : 1.4;
    const mx = 13;
    const buk = houding === 'slag' ? 1.5 : 0;
    benen(ctx, mx, wip, pas, { top: 27, b: 3.2, sp: 2.4, been: ['#5f4e36', '#4c3e2a'], laars: '#3a2a18', laarsH: 3.6 });
    romp(ctx, mx, wip + buk, 9.8, 17, 10, '#8a7a5a');
    // bretels en riem in teamkleur
    lijn(ctx, mx - 2.4, 17.4 + wip + buk, mx - 2, 26.4 + wip + buk, tint(K, -0.15), 1.1);
    lijn(ctx, mx + 2.4, 17.4 + wip + buk, mx + 2, 26.4 + wip + buk, tint(K, -0.15), 1.1);
    blok(ctx, mx - 4.6, 25.6 + wip + buk, 9.2, 1.4, '#3a2a18');
    gezichtje(ctx, mx + 0.6, 12.6 + wip + buk, { rx: 2.7, ry: 3, baard: '#7a5a3a', haar: '#4a3420' });
    // gebreide muts in teamkleur
    vlak(ctx, [[mx - 3.2, 10.2 + wip + buk], [mx - 2.2, 6.4 + wip + buk], [mx + 1, 5.2 + wip + buk], [mx + 3.6, 7 + wip + buk], [mx + 3.8, 10.2 + wip + buk]], K);
    blok(ctx, mx - 3.4, 9.2 + wip + buk, 7.4, 1.4, tint(K, -0.25));
    lijn(ctx, mx - 3, 18 + wip + buk, mx - 4.6, 23 + wip + buk, ARM, 2.2); hand(ctx, mx - 4.6, 23.4 + wip + buk, HUID, 1.2);
    if (graaft) {
      const diep = houding === 'slag';
      // steel schuin naar beneden, blad in de grond (slag) of met een kluit omhoog (hoog)
      const hx = mx + 4.5, hy = 18 + wip + buk;
      const bx = diep ? mx + 9.5 : mx + 10.5, by = diep ? 31 : 22;
      lijn(ctx, mx + 3, 18 + wip + buk, hx, hy + 2, ARM, 2.2); hand(ctx, hx, hy + 2, HUID, 1.2);
      lijn(ctx, hx - 1.5, hy - 1.5, bx, by, HOUT, 1.4);
      vlak(ctx, [[bx - 1.8, by - 0.6], [bx + 1.8, by - 1.2], [bx + 2.2, by + 2.4], [bx - 1.4, by + 3]], IJZER);
      if (!diep) ovaal(ctx, bx + 0.4, by - 1.4, 2.4, 1.6, '#5a4028');   // kluit aarde
      else ovaal(ctx, bx, by + 2.8, 3.4, 1.2, 'rgba(70,50,30,0.6)');
    } else {
      lijn(ctx, mx + 3, 18 + wip, mx + 5.6, 15 + wip, ARM, 2.2); hand(ctx, mx + 5.8, 14.6 + wip, HUID, 1.2);
      lijn(ctx, mx + 2.6, 22 + wip, mx + 8.6, 6 + wip, HOUT, 1.4);   // steel over de schouder
      vlak(ctx, [[mx + 7.2, 6.4 + wip], [mx + 9.6, 2.6 + wip], [mx + 11.6, 4 + wip], [mx + 9.6, 7.8 + wip]], IJZER);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ---------------------------------------------------------- hellebaardier
// Zwaar harnas, gesloten helm met vizier, lange hellebaard; sjerp in teamkleur.
function hellebaardier(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.6 : LOOP[beeld];
    const mx = 13;
    // hellebaard: lange steel met speerpunt, bijlblad en haak
    const bijl = (x1, y1, x2, y2) => {
      lijn(ctx, x1, y1, x2, y2, HOUT, 1.4);
      const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy, ny = ux;
      vlak(ctx, [[x2, y2], [x2 - nx * 1 - ux * 3.6, y2 - ny * 1 - uy * 3.6], [x2 + nx * 1 - ux * 3.6, y2 + ny * 1 - uy * 3.6]], '#dfe3e8');
      vlak(ctx, [[x2 - ux * 2.4, y2 - uy * 2.4], [x2 + nx * 5.2 - ux * 1.6, y2 + ny * 5.2 - uy * 1.6], [x2 + nx * 5 - ux * 5.4, y2 + ny * 5 - uy * 5.4], [x2 - ux * 5.4, y2 - uy * 5.4]], '#cfd4da');
      vlak(ctx, [[x2 - ux * 3, y2 - uy * 3], [x2 - nx * 3.4 - ux * 4.4, y2 - ny * 3.4 - uy * 4.4], [x2 - ux * 5, y2 - uy * 5]], '#8f96a0');
    };
    if (!vecht) bijl(mx - 6.5, 24 + wip, mx - 9.5, 6 + wip);
    benen(ctx, mx, wip, pas, { top: 27, b: 3.6, sp: 2.5, been: ['#4a3c2c', '#3a2e22'], laars: '#2a2018', laarsH: 3.2 });
    // zwaar harnas: borstplaat en maliën, sjerp in teamkleur
    romp(ctx, mx, wip, 11, 16.5, 11.6, '#9aa0a8', '#2a2c30');
    blok(ctx, mx - 3.4, 18 + wip, 6.8, 6, tint(STAAL, 0.1));
    for (let y = 18; y < 27; y += 2) blok(ctx, mx - 5.5, y + wip, 11, 0.4, 'rgba(0,0,0,0.22)');
    vlak(ctx, [[mx - 5.5, 16.8 + wip], [mx - 2.8, 16.8 + wip], [mx + 5.5, 27 + wip], [mx + 2.6, 27 + wip]], K);
    vlak(ctx, [[mx - 3.6, 17 + wip], [mx - 2.8, 16.8 + wip], [mx + 5.5, 27 + wip], [mx + 4.6, 27 + wip]], tint(K, 0.2));
    // schouderstukken
    ovaal(ctx, mx - 5.8, 17.8 + wip, 3, 2.5, tint(STAAL, -0.3));
    ovaal(ctx, mx + 5.8, 17.8 + wip, 3, 2.5, tint(STAAL, -0.05));
    ovaal(ctx, mx + 6.4, 17.2 + wip, 1.2, 0.8, 'rgba(255,255,255,0.5)');
    // hoofd met open helm, baard en kam
    blok(ctx, mx - 4, 8 + wip, 8, 6, tint(STAAL, -0.15));
    blok(ctx, mx - 3, 10.6 + wip, 6.4, 1.1, '#14161a');
    ovaal(ctx, mx, 9.6 + wip, 4.8, 3.8, tint(STAAL, -0.12));
    blok(ctx, mx - 4.8, 9.6 + wip, 9.6, 1.8, tint(STAAL, -0.12));
    blok(ctx, mx - 4.8, 9.6 + wip, 3.2, 1.8, 'rgba(0,0,0,0.25)');
    blok(ctx, mx - 4.9, 9.6 + wip, 1.1, 5, tint(STAAL, -0.3));
    blok(ctx, mx + 3.8, 9.6 + wip, 1.1, 5, STAAL);
    ovaal(ctx, mx + 1.8, 7.6 + wip, 1.5, 1, 'rgba(255,255,255,0.5)');
    vlak(ctx, [[mx - 0.8, 6.4 + wip], [mx + 0.8, 6.4 + wip], [mx + 0.4, 3.6 + wip], [mx - 0.4, 3.6 + wip]], tint(K, -0.1));
    if (vecht) {
      if (hoog) { bijl(mx + 2, 24, mx + 11, 3); hand(ctx, mx + 3.5, 21, STAAL, 1.6); hand(ctx, mx + 6, 15, STAAL, 1.6); }
      else { bijl(mx + 1.5, 15, mx + 13.5, 28.5); hand(ctx, mx + 3.5, 17, STAAL, 1.6); hand(ctx, mx + 7.6, 22, STAAL, 1.6); }
    } else {
      hand(ctx, mx - 6.8, 21 + wip, STAAL, 1.6);
    }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------- vuurboogschutter
// Een boogschutter met oranje kap en een vuurpot: zijn pijlen branden.
function vuurboogschutter(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const geschoten = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = 13;
    // pijlkoker
    lichtBlok(ctx, mx - 7.2, 15 + wip, 2.8, 9, '#5b4228', 0.25);
    for (const [dx, k] of [[0.4, '#e8e2d0'], [1.5, K], [2.4, '#e8e2d0']]) vlak(ctx, [[mx - 7.2 + dx, 15 + wip], [mx - 6.4 + dx, 15 + wip], [mx - 6.8 + dx, 12.2 + wip]], k);
    benen(ctx, mx, wip, pas, { top: 27, b: 2.9, sp: 2.1, been: ['#58452e', '#463725'], laars: '#2f2418', laarsH: 3.4 });
    // tuniek: leer met teamkleur
    romp(ctx, mx, wip, 8.8, 17, 10.4, '#8a6a40', '#2e2216');
    blok(ctx, mx - 4.4, 17 + wip, 8.8, 3.2, tint('#c46a2a', -0.05));
    blok(ctx, mx + 1.8, 17 + wip, 2.6, 3.2, 'rgba(255,255,255,0.14)');
    blok(ctx, mx - 4.4, 26.4 + wip, 8.8, 1.6, tint('#8a6a40', -0.2));
    ovaal(ctx, mx - 5.4, 23 + wip, 2, 2.4, '#3a3028');
    vlak(ctx, [[mx - 6.6, 21.4 + wip], [mx - 5.4, 18.6 + wip], [mx - 4.2, 21.4 + wip]], '#ff9a2a');
    // kap in teamkleur met punt, gezicht
    gezichtje(ctx, mx + 0.6, 12 + wip, { rx: 2.7, ry: 3.1 });
    vlak(ctx, [[mx - 4.4, 13.2 + wip], [mx - 4.6, 8.2 + wip], [mx - 1, 5 + wip], [mx + 3.2, 6.6 + wip], [mx + 4, 9.8 + wip], [mx + 2.2, 10 + wip], [mx + 1.6, 9.2 + wip], [mx - 2.4, 9.6 + wip], [mx - 2.8, 13.2 + wip]], K);
    vlak(ctx, [[mx + 1.2, 5.8 + wip], [mx + 3.2, 6.6 + wip], [mx + 4, 9.8 + wip], [mx + 2.2, 10 + wip]], tint(K, 0.22));
    vlak(ctx, [[mx - 4.6, 8.2 + wip], [mx - 3.2, 6.6 + wip], [mx - 3, 13.2 + wip], [mx - 4.4, 13.2 + wip]], tint(K, -0.3));
    // boog
    const boog = (bx, by, trek) => {
      ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 11); ctx.quadraticCurveTo(bx + 7, by, bx + 1.5, by + 11); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 10.8); ctx.quadraticCurveTo(bx + 6.4, by, bx + 1.5, by + 10.8); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,235,220,0.85)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(bx + 1.5, by - 11); ctx.lineTo(bx - trek, by); ctx.lineTo(bx + 1.5, by + 11); ctx.stroke();
    };
    if (!vecht) {
      boog(mx + 5.5, 21 + wip, 0);
      lijn(ctx, mx + 3, 19 + wip, mx + 6.8, 21 + wip, tint(K, -0.1), 2.2);
      hand(ctx, mx + 7, 21 + wip, HUID, 1.4);
    } else if (!geschoten) {
      boog(mx + 7.5, 19, 4.6);
      lijn(ctx, mx + 5, 18.4, mx + 17, 19, '#d8c9a4', 0.6);
      vlak(ctx, [[mx + 18.6, 19], [mx + 16.6, 18.1], [mx + 16.6, 19.9]], '#cfd4da');
      vlak(ctx, [[mx + 20.8, 19], [mx + 18.4, 16.6], [mx + 17.2, 19], [mx + 18.4, 21.4]], '#ff9a2a');
      vlak(ctx, [[mx + 19.4, 19], [mx + 18.2, 17.8], [mx + 17.8, 19], [mx + 18.2, 20.2]], '#ffe27a');
      lijn(ctx, mx + 3, 18.6, mx + 8.6, 19, tint(K, -0.1), 2.2);
      hand(ctx, mx + 8.9, 19, HUID, 1.4);
      lijn(ctx, mx - 1, 19, mx + 3, 18.6, tint(K, -0.2), 2);
    } else {
      boog(mx + 7.5, 19, 0);
      lijn(ctx, mx + 3, 18.6, mx + 8.6, 19, tint(K, -0.1), 2.2);
      hand(ctx, mx + 8.9, 19, HUID, 1.4);
      lijn(ctx, mx + 12, 19, mx + 22, 18.6, 'rgba(255,170,60,0.9)', 0.9);
      vlak(ctx, [[mx + 24, 18.6], [mx + 21.4, 16.2], [mx + 20.4, 18.6], [mx + 21.4, 21]], '#ff9a2a');
      hand(ctx, mx - 1.4, 19, HUID, 1.3);
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}


// ------------------------------------------------------------- beul (level 10)
// De Beul van Zwartenmark: ontbloot, breed bovenlijf, een zwarte kap met twee ooggaten,
// zwarte broek, leren schort met een sjerp in teamkleur en een grote tweehandige bijl.
// Ook gebruikt voor de grote Beul (eindbaas, js/heren.js) via tekenBeul.
export function tekenBeul(ctx, houding, beeld, K) {
  const vecht = houding !== 'lopen';
  const hoog = houding === 'hoog';
  const wip = !vecht && beeld % 2 ? -1 : 0;
  const pas = vecht ? 1.8 : LOOP[beeld];
  const mx = 13;
  const huid = '#d4ab8c';
  const kap = '#141216';
  const bijl = (x1, y1, x2, y2) => {
    lijn(ctx, x1, y1, x2, y2, '#3b2a1c', 1.8);
    const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy, ny = ux;
    // breed maanvormig blad, donker staal met een lichte snede
    vlak(ctx, [[x2 + ux * 1.2, y2 + uy * 1.2], [x2 + nx * 7.4 + ux * 3.4, y2 + ny * 7.4 + uy * 3.4], [x2 + nx * 8.4 - ux * 1.2, y2 + ny * 8.4 - uy * 1.2], [x2 + nx * 7.2 - ux * 5.4, y2 + ny * 7.2 - uy * 5.4], [x2 - ux * 4.2, y2 - uy * 4.2]], '#4a4e56');
    vlak(ctx, [[x2 + nx * 7.4 + ux * 3.4, y2 + ny * 7.4 + uy * 3.4], [x2 + nx * 8.4 - ux * 1.2, y2 + ny * 8.4 - uy * 1.2], [x2 + nx * 7.2 - ux * 5.4, y2 + ny * 7.2 - uy * 5.4], [x2 + nx * 6.4 - ux * 4.4, y2 + ny * 6.4 - uy * 4.4], [x2 + nx * 7.2 - ux * 1, y2 + ny * 7.2 - uy * 1], [x2 + nx * 6.4 + ux * 2.6, y2 + ny * 6.4 + uy * 2.6]], '#d6dbe2');
    vlak(ctx, [[x2 - ux * 1.4, y2 - uy * 1.4], [x2 - nx * 2.4 - ux * 0.4, y2 - ny * 2.4 - uy * 0.4], [x2 - nx * 2 - ux * 3, y2 - ny * 2 - uy * 3], [x2 - ux * 3.6, y2 - uy * 3.6]], '#2c2f35');
    ovaal(ctx, x2 + nx * 4 - ux * 0.6, y2 + ny * 4 - uy * 0.6, 0.9, 0.9, 'rgba(120,20,20,0.7)');   // een vlek
  };
  if (!vecht) bijl(mx + 7, 30 + wip, mx + 8.5, 7 + wip);
  benen(ctx, mx, wip, pas, { top: 26.6, b: 4, sp: 2.7, been: ['#1e1c20', '#2a272c'], laars: '#120f0e', laarsH: 3.6 });
  // breed bloot bovenlijf
  lichtBlok(ctx, mx - 6.4, 16.4 + wip, 12.8, 10.4, huid, 0.32);
  ovaal(ctx, mx - 2.4, 19.6 + wip, 2.6, 2, 'rgba(120,70,50,0.3)');
  ovaal(ctx, mx + 2.6, 19.6 + wip, 2.6, 2, 'rgba(120,70,50,0.3)');
  ovaal(ctx, mx + 0.2, 24.2 + wip, 4.6, 2.6, tint(huid, -0.08));   // buik
  lijn(ctx, mx, 18 + wip, mx, 23 + wip, 'rgba(110,60,40,0.35)', 0.5);
  // leren schort met sjerp in teamkleur en een ijzeren gesp
  vlak(ctx, [[mx - 5.6, 25.4 + wip], [mx + 5.6, 25.4 + wip], [mx + 4.6, 31.4 + wip], [mx - 4.6, 31.4 + wip]], '#3a2a1e');
  blok(ctx, mx - 6.2, 25 + wip, 12.4, 1.8, '#1a1412');
  vlak(ctx, [[mx - 6.2, 17 + wip], [mx - 4, 16.6 + wip], [mx + 6.2, 25 + wip], [mx + 4, 25.6 + wip]], K);
  vlak(ctx, [[mx - 4.8, 17.2 + wip], [mx - 4, 16.6 + wip], [mx + 6.2, 25 + wip], [mx + 5.2, 25.4 + wip]], tint(K, 0.2));
  ovaal(ctx, mx + 0.4, 25.9 + wip, 1.2, 0.9, '#8a8f98');
  // schouders en armen bloot
  ovaal(ctx, mx - 6.4, 17.6 + wip, 2.8, 2.4, tint(huid, -0.14));
  ovaal(ctx, mx + 6.4, 17.6 + wip, 2.8, 2.4, tint(huid, 0.04));
  // zwarte kap: puntig, valt over de schouders, met twee ooggaten
  vlak(ctx, [[mx - 5.6, 17.6 + wip], [mx - 4.4, 9 + wip], [mx - 1.6, 4 + wip], [mx + 0.6, 3.2 + wip], [mx + 3.6, 5.4 + wip], [mx + 4.8, 10 + wip], [mx + 5.8, 17.6 + wip], [mx + 2, 16.4 + wip], [mx - 2, 16.4 + wip]], kap);
  vlak(ctx, [[mx + 0.6, 3.2 + wip], [mx + 3.6, 5.4 + wip], [mx + 4.8, 10 + wip], [mx + 5.8, 17.6 + wip], [mx + 3.6, 16.8 + wip], [mx + 2.6, 9.6 + wip]], '#2a272d');
  blok(ctx, mx - 3.4, 9.2 + wip, 2.2, 1.3, '#0a0808');
  blok(ctx, mx + 0.6, 9.2 + wip, 2.2, 1.3, '#0a0808');
  ovaal(ctx, mx - 2.2, 9.9 + wip, 0.5, 0.45, '#e9d8c4');
  ovaal(ctx, mx + 1.8, 9.9 + wip, 0.5, 0.45, '#e9d8c4');
  lijn(ctx, mx - 1.6, 13.4 + wip, mx + 1.4, 13.4 + wip, '#050404', 0.6);   // mondspleet
  if (vecht) {
    if (hoog) { bijl(mx - 1, 24, mx - 5, 1); hand(ctx, mx - 2, 21, huid, 1.8); hand(ctx, mx - 3.4, 15, huid, 1.8); }
    else { bijl(mx - 2, 13, mx + 13, 27); hand(ctx, mx + 2, 15, huid, 1.8); hand(ctx, mx + 6.6, 19, huid, 1.8); }
  } else {
    hand(ctx, mx + 7, 23 + wip, huid, 1.8);
    hand(ctx, mx - 6.8, 22 + wip, huid, 1.7);
  }
}
function beul(def) {
  const teken = (ctx, houding, beeld) => tekenBeul(ctx, houding, beeld, def.kleur);
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------- ravenmagiër (level 10)
// Een tovenaar van Zwartenmark: lange zwartpaarse pij met een zoom in teamkleur, puntige kap
// waaronder twee violette ogen gloeien, ravenveren op de schouders en een staf met een violette bol.
// Schiet kettingbliksem (strijd.js: def.keten).
export function tekenRavenmagier(ctx, houding, beeld, K) {
  ravenmagierTeken(K)(ctx, houding, beeld);
}
function ravenmagierTeken(K) {
  return (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const zwier = vecht ? 0.6 : [0, 1, 0, -1][beeld];
    const mx = 13;
    const pij = '#2a1a36', pijD = '#1a1022', pijL = '#46305a';
    const bol = (x, y, r, fel) => {
      const g = ctx.createRadialGradient(x, y, 0.3, x, y, r * (fel ? 3.2 : 2.2));
      g.addColorStop(0, 'rgba(240,220,255,0.95)'); g.addColorStop(0.35, 'rgba(170,110,255,0.75)'); g.addColorStop(1, 'rgba(110,40,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * (fel ? 3.2 : 2.2), 0, Math.PI * 2); ctx.fill();
      ovaal(ctx, x, y, r, r, '#b88cff'); ovaal(ctx, x - r * 0.25, y - r * 0.3, r * 0.45, r * 0.45, '#f4ecff');
    };
    const staf = (x1, y1, x2, y2, fel) => {
      lijn(ctx, x1, y1, x2, y2, '#231a14', 1.4);
      // ravenkop als knop: zwart met een snavel
      vlak(ctx, [[x2 - 1.6, y2 + 0.4], [x2 + 1.6, y2 + 0.4], [x2 + 2.6, y2 - 1.4], [x2, y2 - 2.6], [x2 - 2, y2 - 1.6]], '#101014');
      vlak(ctx, [[x2 + 1.6, y2 - 1.6], [x2 + 4, y2 - 1.2], [x2 + 1.8, y2 - 0.6]], '#3a3440');
      bol(x2 + 0.2, y2 - 3.8, 1.5, fel);
    };
    if (!vecht) staf(mx - 7, 33, mx - 7, 6 + wip, false);
    // pij tot de grond, met zoom in teamkleur
    vlak(ctx, [[mx - 5.2, 17 + wip], [mx + 5.2, 17 + wip], [mx + 7.2 + zwier, 33.6], [mx - 6.6 + zwier, 33.6]], pij);
    vlak(ctx, [[mx - 5.2, 17 + wip], [mx - 1.6, 17.2 + wip], [mx - 2.6 + zwier, 33.6], [mx - 6.6 + zwier, 33.6]], pijD);
    vlak(ctx, [[mx + 1, 17.2 + wip], [mx + 5.2, 17 + wip], [mx + 7.2 + zwier, 33.6], [mx + 2.6 + zwier, 33.6]], pijL);
    vlak(ctx, [[mx - 6.6 + zwier, 32], [mx + 7.2 + zwier, 32], [mx + 7.2 + zwier, 33.6], [mx - 6.6 + zwier, 33.6]], K);
    lijn(ctx, mx, 19 + wip, mx + 0.6 + zwier * 0.5, 32 + wip, 'rgba(190,150,255,0.35)', 0.6);   // violet stiksel
    blok(ctx, mx - 5, 23.6 + wip, 10, 1.2, '#120c16');
    ovaal(ctx, mx + 0.2, 24.2 + wip, 1, 0.8, '#9a6ad8');   // amulet
    // ravenveren op de schouders
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) vlak(ctx, [[mx + s * (3 + i * 1.3), 16.6 + wip], [mx + s * (6 + i * 1.2), 17.4 + wip + i * 0.6], [mx + s * (4.2 + i * 1.3), 20.4 + wip + i * 0.5]], i === 1 ? '#22222a' : '#0e0e12');
    }
    // puntige kap, het gezicht in de schaduw, gloeiende ogen
    vlak(ctx, [[mx - 4.8, 17 + wip], [mx - 4.2, 9.6 + wip], [mx - 1.4, 4.2 + wip], [mx + 1.6, 0.6 + wip], [mx + 3.4, 5.2 + wip], [mx + 4.8, 10 + wip], [mx + 5, 17 + wip]], pij);
    vlak(ctx, [[mx + 1.6, 0.6 + wip], [mx + 3.4, 5.2 + wip], [mx + 4.8, 10 + wip], [mx + 5, 17 + wip], [mx + 3.2, 16.2 + wip], [mx + 2.4, 8 + wip]], pijL);
    ovaal(ctx, mx + 0.4, 12 + wip, 2.8, 3.2, '#0b0810');
    ovaal(ctx, mx - 0.6, 11.4 + wip, 0.7, 0.5, '#d6a8ff');
    ovaal(ctx, mx + 1.6, 11.4 + wip, 0.7, 0.5, '#d6a8ff');
    ovaal(ctx, mx + 0.5, 11.4 + wip, 3.2, 1.6, 'rgba(180,120,255,0.18)');
    if (!vecht) {
      lijn(ctx, mx - 3, 19 + wip, mx - 6.6, 21 + wip, pijD, 2.4);
      hand(ctx, mx - 6.8, 21.2 + wip, '#c8b0b8', 1.3);
      lijn(ctx, mx + 3, 19 + wip, mx + 5, 24 + wip, pijL, 2.4);
      hand(ctx, mx + 5, 24.4 + wip, '#c8b0b8', 1.3);
    } else {
      // staf omhoog naar de lucht; bij 'los' springt de bliksem eruit
      staf(mx - 4, 31, mx + 6, 2, los);
      lijn(ctx, mx - 3, 19, mx + 3.4, 14, pijD, 2.4); hand(ctx, mx + 3.6, 13.6, '#c8b0b8', 1.3);
      lijn(ctx, mx + 3, 19, mx + 1.6, 24, pijL, 2.4); hand(ctx, mx + 1.4, 24.4, '#c8b0b8', 1.3);
      if (los) {
        ctx.strokeStyle = 'rgba(230,210,255,0.95)'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mx + 6.2, -2); ctx.lineTo(mx + 9, -4); ctx.lineTo(mx + 8, -6); ctx.lineTo(mx + 11.4, -9); ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
  };
}
function ravenmagier(def) {
  return pakket(ravenmagierTeken(def.kleur), { schiet: [['aan', 0], ['los', 0]] });
}


// ================================================================ STORE-TROEPEN (0.182.0)
// Vijf klassieke soldaten uit de Store (ronde 1): eigen ontwerp, zelfde stijl en schaal als de rest.

// ---------------------------------------------------------------- pavese
// Een man achter een groot staand schild (pavese) in teamkleur, ketelhoed, kort zwaard.
function pavese(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.6 : LOOP[beeld] * 0.8;
    const mx = 13;
    // zwaard achter het schild
    if (vecht) {
      if (hoog) { lijn(ctx, mx + 4, 16, mx + 8.5, 7, '#e2e6ec', 1.3); hand(ctx, mx + 4, 16.4, HUID, 1.4); }
      else { lijn(ctx, mx + 5, 20, mx + 13, 22, '#e2e6ec', 1.3); hand(ctx, mx + 5, 20, HUID, 1.4); }
    }
    benen(ctx, mx, wip, pas, { top: 27, b: 3.2, sp: 2.2, been: ['#55504a', '#45403a'], laars: '#2b2620', laarsH: 3 });
    romp(ctx, mx, wip, 9.6, 17, 10.4, '#7a6a52');
    blok(ctx, mx - 4.8, 17 + wip, 9.6, 2.2, tint(K, -0.15));
    ovaal(ctx, mx + 4.6, 18.4 + wip, 2.3, 2.1, tint(STAAL, -0.1));
    // ketelhoed met brede rand
    gezichtje(ctx, mx + 0.8, 12.4 + wip, { rx: 2.8, ry: 3.1, baard: '#5a3a22' });
    ovaal(ctx, mx + 0.3, 9.4 + wip, 3.8, 2.9, STAAL);
    ovaal(ctx, mx + 0.3, 10.6 + wip, 6, 1.3, tint(STAAL, -0.15));
    ovaal(ctx, mx + 1.4, 8.4 + wip, 1.2, 0.8, 'rgba(255,255,255,0.5)');
    // de pavese: hoog, bovenaan afgerond, teamkleur met een witte streep en houten rand
    const px = mx - 9.5, py = 11 + wip, pb = 9, ph = 22;
    vlak(ctx, [[px, py + 2], [px + pb / 2, py - 1], [px + pb, py + 2], [px + pb, py + ph], [px, py + ph]], '#6b4a2a');
    vlak(ctx, [[px + 0.9, py + 2.4], [px + pb / 2, py + 0.1], [px + pb - 0.9, py + 2.4], [px + pb - 0.9, py + ph - 0.9], [px + 0.9, py + ph - 0.9]], K);
    blok(ctx, px + pb / 2 - 0.9, py + 0.6, 1.8, ph - 1.6, '#efe6c8');
    blok(ctx, px + 0.9, py + 2.4, 2, ph - 3.3, 'rgba(0,0,0,0.2)');
    blok(ctx, px + pb - 2.6, py + 2.4, 1.7, ph - 3.3, 'rgba(255,255,255,0.15)');
    ovaal(ctx, px + pb / 2, py + 9, 1.6, 1.6, '#d8b24a');
    // stut onderaan (het schild kan staan)
    lijn(ctx, px + pb, py + ph - 1, px + pb + 2, py + ph + 1.2, HOUT, 0.9);
    if (!vecht) hand(ctx, px + pb + 0.6, 21 + wip, HUID, 1.4);
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// -------------------------------------------------------------- langboog
// Lang en mager, groene kap met een veer en teamkleurige band, een boog zo groot als hijzelf.
function langboog(def) {
  const K = def.kleur;
  const GROEN = '#3e5a32';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const geschoten = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = 12.5;
    // koker op de rug, lange veren
    lichtBlok(ctx, mx - 7, 13 + wip, 2.6, 11, '#5b4228', 0.25);
    for (const dx of [0.3, 1.3, 2.2]) vlak(ctx, [[mx - 7 + dx, 13 + wip], [mx - 6.2 + dx, 13 + wip], [mx - 6.6 + dx, 9.6 + wip]], '#ecead8');
    benen(ctx, mx, wip, pas, { top: 26, b: 2.7, sp: 2, been: ['#4c5a3a', '#3c4a2c'], laars: '#2f2418', laarsH: 4 });
    romp(ctx, mx, wip, 8.2, 16, 10.4, GROEN, '#2e2216');
    blok(ctx, mx - 4.1, 21.5 + wip, 8.2, 1.6, K);
    blok(ctx, mx - 4.1, 25.6 + wip, 8.2, 1.4, tint(GROEN, -0.2));
    gezichtje(ctx, mx + 0.6, 11 + wip, { rx: 2.6, ry: 3.1 });
    // kap met lange punt naar achteren, band in teamkleur, veer
    vlak(ctx, [[mx - 4, 12.4 + wip], [mx - 4.2, 7.4 + wip], [mx - 0.6, 4.4 + wip], [mx + 3.2, 5.8 + wip], [mx + 3.8, 9 + wip], [mx + 1.8, 8.8 + wip], [mx - 2.2, 8.8 + wip], [mx - 2.6, 12.4 + wip]], GROEN);
    vlak(ctx, [[mx - 0.6, 4.4 + wip], [mx - 6.4, 6.4 + wip], [mx - 4.2, 7.4 + wip]], tint(GROEN, -0.2));
    blok(ctx, mx - 4.2, 7.6 + wip, 8, 1.1, K);
    lijn(ctx, mx + 2.4, 6.2 + wip, mx + 5.6, 1.6 + wip, '#e8e0c4', 0.9);
    // de lange boog
    const boog = (bx, by, trek) => {
      ctx.strokeStyle = '#8a6438'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx + 1, by - 15); ctx.quadraticCurveTo(bx + 7.5, by, bx + 1, by + 15); ctx.stroke(); ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(240,235,220,0.85)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(bx + 1, by - 15); ctx.lineTo(bx - trek, by); ctx.lineTo(bx + 1, by + 15); ctx.stroke();
    };
    if (!vecht) {
      boog(mx + 5.5, 18 + wip, 0);
      hand(ctx, mx + 6.8, 19 + wip, HUID, 1.4);
    } else if (!geschoten) {
      boog(mx + 7.5, 17, 6);
      lijn(ctx, mx + 1.4, 17, mx + 18, 17, '#d8c9a4', 0.6);
      vlak(ctx, [[mx + 19.6, 17], [mx + 17.6, 16.1], [mx + 17.6, 17.9]], '#cfd4da');
      lijn(ctx, mx + 3, 17.2, mx + 8.6, 17, GROEN, 2.1);
      hand(ctx, mx + 8.9, 17, HUID, 1.4);
      hand(ctx, mx + 1.4, 17, HUID, 1.3);
    } else {
      boog(mx + 7.5, 17, 0);
      lijn(ctx, mx + 3, 17.2, mx + 8.6, 17, GROEN, 2.1);
      hand(ctx, mx + 8.9, 17, HUID, 1.4);
      lijn(ctx, mx + 12, 17, mx + 23, 16.6, 'rgba(235,230,215,0.8)', 0.5);
      hand(ctx, mx - 1.6, 17.4, HUID, 1.3);
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// ------------------------------------------------------------- trommelaar
// Jonge man in een tabbaard in teamkleur, met een trom op de heup en twee stokken die op en neer gaan.
function trommelaar(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = houding === 'lopen' && beeld % 2 ? -1 : 0;
    const pas = houding === 'lopen' ? LOOP[beeld] : 0;
    const slag = beeld % 2;   // de stokken wisselen
    const mx = 12.5;
    benen(ctx, mx, wip, pas, { top: 27, b: 3, sp: 2.1, been: ['#e8e0cc', '#d4ccb6'], laars: '#2b2218', laarsH: 3 });
    romp(ctx, mx, wip, 9, 16.5, 11, K);
    vlak(ctx, [[mx - 4.5, 16.5 + wip], [mx + 4.5, 16.5 + wip], [mx + 0.6, 23 + wip], [mx - 0.6, 23 + wip]], tint(K, 0.18));
    lijn(ctx, mx - 4, 16.6 + wip, mx + 4.6, 26 + wip, '#efe6c8', 1);   // draagband van de trom
    gezichtje(ctx, mx + 0.4, 11.6 + wip, { haar: '#8a5a2a' });
    // baret met veer
    ovaal(ctx, mx - 0.2, 8.4 + wip, 4.6, 1.9, tint(K, -0.25));
    ovaal(ctx, mx + 0.8, 7.6 + wip, 3.2, 1.5, tint(K, -0.1));
    lijn(ctx, mx - 2.5, 7.6 + wip, mx - 6, 4 + wip, '#f2f0e8', 1);
    // de trom
    const tx = mx + 4.6, ty = 25 + wip;
    lichtBlok(ctx, tx - 4.4, ty - 3, 8.8, 6, '#b5452e', 0.25);
    for (let i = 0; i < 4; i++) lijn(ctx, tx - 4 + i * 2.6, ty - 3, tx - 2.7 + i * 2.6, ty + 3, '#efe6c8', 0.5);
    ovaal(ctx, tx, ty - 3, 4.4, 1.5, '#efe3c4');
    ovaal(ctx, tx, ty - 3, 4.4, 1.5, 'rgba(0,0,0,0.08)');
    blok(ctx, tx - 4.4, ty + 2.4, 8.8, 0.8, '#7a5530');
    // de stokken
    const st = (hx, hy, top) => { lijn(ctx, hx, hy, hx + 1.4, top, '#d8c09a', 0.9); ovaal(ctx, hx + 1.4, top, 0.8, 0.8, '#f0e6d0'); hand(ctx, hx, hy, HUID, 1.3); };
    st(mx + 1, 21 + wip - (slag ? 2 : 0), 20.2 + wip - (slag ? 6 : 0));
    st(mx + 6.4, 21 + wip - (slag ? 0 : 2), 20.4 + wip - (slag ? 0 : 6));
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 1]] });
}

// --------------------------------------------------------------- huurling
// Een ruwe huurling: geen harnas, leren wambuis, hoofddoek in teamkleur, baard, kromzwaard.
function huurling(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 2 : LOOP[beeld];
    const mx = 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 3.1, sp: 2.2, been: ['#4a3a2c', '#3a2c20'], laars: '#22180f', laarsH: 3.4 });
    romp(ctx, mx, wip, 9.6, 17, 10.4, '#6a4c30', '#22160c');
    for (let i = 0; i < 3; i++) lijn(ctx, mx - 3.6, 18.6 + i * 2.4 + wip, mx + 3.6, 18.6 + i * 2.4 + wip, 'rgba(0,0,0,0.25)', 0.5);
    lijn(ctx, mx - 4.6, 17.6 + wip, mx + 4.6, 24.4 + wip, '#3a2a1a', 1.2);   // schuine riem
    ovaal(ctx, mx - 4.6, 18.6 + wip, 2.1, 2, HUID);
    ovaal(ctx, mx + 4.6, 18.6 + wip, 2.1, 2, tint(HUID, -0.05));
    gezichtje(ctx, mx + 0.5, 12.2 + wip, { baard: '#2e2016', haar: '#2e2016' });
    lijn(ctx, mx + 1.6, 10.6 + wip, mx + 2.6, 12.8 + wip, '#a0503e', 0.5);   // litteken
    // hoofddoek in teamkleur met losse punten
    vlak(ctx, [[mx - 3.4, 10.6 + wip], [mx - 3, 7.4 + wip], [mx + 0.4, 6.4 + wip], [mx + 3.6, 7.6 + wip], [mx + 3.6, 9.6 + wip]], K);
    vlak(ctx, [[mx - 3.2, 9 + wip], [mx - 6.6, 10.6 + wip - (beeld % 2)], [mx - 6, 12.2 + wip], [mx - 3.2, 10.4 + wip]], tint(K, -0.2));
    // kromzwaard
    const kromzwaard = (x1, y1, x2, y2) => {
      ctx.strokeStyle = '#dfe3e8'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + 2, (y1 + y2) / 2 - 2, x2, y2); ctx.stroke(); ctx.lineCap = 'butt';
    };
    if (!vecht) { kromzwaard(mx + 6, 22 + wip, mx + 8.4, 31 + wip); hand(ctx, mx + 5.8, 21.6 + wip, HUID, 1.5); }
    else if (hoog) { kromzwaard(mx + 5, 16.6, mx + 10, 6); hand(ctx, mx + 5, 17, HUID, 1.5); }
    else { kromzwaard(mx + 6, 20.4, mx + 16.4, 24); hand(ctx, mx + 5.6, 20.6, HUID, 1.5); }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ---------------------------------------------------------------- slinger
// Een boerenjongen met een slinger: grove kiel, sjerp in teamkleur, buidel met stenen.
function slinger(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.4 : LOOP[beeld];
    const mx = 12.5;
    benen(ctx, mx, wip, pas, { top: 27, b: 2.9, sp: 2.1, been: ['#7a6a52', '#6a5a44'], laars: '#3a2a1a', laarsH: 2.4 });
    romp(ctx, mx, wip, 8.6, 17, 10.4, '#a89a78', '#4a3a26');
    lijn(ctx, mx + 4, 17.4 + wip, mx - 4, 25 + wip, K, 1.8);   // sjerp
    ovaal(ctx, mx - 4.4, 26 + wip, 2, 1.8, '#6b4a2a');   // buidel met stenen
    ovaal(ctx, mx - 4.6, 24.6 + wip, 0.7, 0.6, '#9a958c');
    gezichtje(ctx, mx + 0.5, 12 + wip, { haar: '#6a4020' });
    vlak(ctx, [[mx - 3.4, 11 + wip], [mx - 3, 7.6 + wip], [mx + 0.6, 6.6 + wip], [mx + 3.4, 8 + wip], [mx + 3.2, 9.6 + wip], [mx - 1.6, 9 + wip], [mx - 2.2, 11 + wip]], '#6a4020');
    if (!vecht) {
      lijn(ctx, mx + 5.2, 21 + wip, mx + 6, 27 + wip, '#8a6a44', 0.6);
      ovaal(ctx, mx + 6, 27.4 + wip, 1, 0.8, '#6b4a2a');
      hand(ctx, mx + 5.2, 21 + wip, HUID, 1.3);
    } else if (!los) {
      // de slinger draait boven zijn hoofd
      ctx.strokeStyle = 'rgba(200,190,160,0.5)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.ellipse(mx + 5, 5, 6, 2, 0, 0, Math.PI * 2); ctx.stroke();
      lijn(ctx, mx + 4.2, 13, mx + 5, 5, '#8a6a44', 0.6);
      lijn(ctx, mx + 5, 5, mx + 10.6, 5.4, '#8a6a44', 0.6);
      ovaal(ctx, mx + 10.8, 5.4, 1.1, 0.9, '#6b4a2a');
      lijn(ctx, mx + 2.6, 17.4, mx + 4.2, 13, '#a89a78', 2);
      hand(ctx, mx + 4.2, 13, HUID, 1.3);
    } else {
      lijn(ctx, mx + 3, 18, mx + 10, 16, '#a89a78', 2);
      hand(ctx, mx + 10.2, 16, HUID, 1.3);
      lijn(ctx, mx + 10.2, 16, mx + 13, 21, '#8a6a44', 0.6);
      ovaal(ctx, mx + 18, 14, 1, 1, '#9a958c');
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}


// ----------------------------------------------------------- boogruiter (0.182.0, Store)
// Een lichte ruiter in leer met een kap in teamkleur en een korte boog, op hetzelfde paard als de ruiter.
function boogruiter(def) {
  return pakket(ruiterTeken(def.kleur, { boog: true }), { schiet: [['aan', 0], ['los', 0]] });
}

// ------------------------------------------------- zware lansier, verkenner, schaduwruiter (0.220.0, Store)
function zwarelansier(def) { return pakket(ruiterTeken(def.kleur, { lans: true }), { sla: [['hoog', 0], ['slag', 0]] }); }
function verkenner(def) { return pakket(ruiterTeken(def.kleur, { verken: true }), { sla: [['hoog', 0], ['slag', 0]] }); }
function schaduwruiter(def) { return pakket(ruiterTeken(def.kleur, { schaduw: true }), { sla: [['hoog', 0], ['slag', 0]] }); }

// ---------------------------------------------------------- speerwerper (0.182.0, Store)
// Lichte krijger met ronde lederen helm, een bundel speren op de rug en een speer in de hand.
function speerwerper(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const gooi = houding === 'aan' || houding === 'los';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.8 : LOOP[beeld];
    const mx = 12.5;
    // speren op de rug
    for (const dx of [-0.8, 0.4, 1.6]) { lijn(ctx, mx - 6 + dx, 27 + wip, mx - 3 + dx, 6 + wip, HOUT, 0.8); vlak(ctx, [[mx - 3 + dx, 5 + wip], [mx - 2.3 + dx, 7.4 + wip], [mx - 3.6 + dx, 7.2 + wip]], '#dfe3e8'); }
    benen(ctx, mx, wip, pas, { top: 27, b: 3, sp: 2.2, been: ['#6a5034', '#5a4228'], laars: '#2f2418', laarsH: 3.6 });
    romp(ctx, mx, wip, 9, 17, 10.4, '#8a6a40', '#2e2216');
    vlak(ctx, [[mx - 4.5, 17 + wip], [mx + 4.5, 17 + wip], [mx + 4.5, 21 + wip], [mx, 23.4 + wip], [mx - 4.5, 21 + wip]], K);
    ovaal(ctx, mx - 4.6, 18.4 + wip, 2.1, 2, HUID);
    gezichtje(ctx, mx + 0.6, 12.2 + wip, { haar: '#4a2e18' });
    ovaal(ctx, mx + 0.2, 9.4 + wip, 4, 2.8, '#6b4a2a');
    blok(ctx, mx - 3.8, 9.6 + wip, 7.6, 1, tint(K, -0.1));
    const speer = (x1, y1, x2, y2) => {
      const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      lijn(ctx, x1, y1, x2, y2, HOUT, 1);
      vlak(ctx, [[x2 + ux * 2.6, y2 + uy * 2.6], [x2 - uy * 0.9, y2 + ux * 0.9], [x2 + uy * 0.9, y2 - ux * 0.9]], '#dfe3e8');
    };
    if (!vecht) { speer(mx + 6, 30 + wip, mx + 7.4, 6 + wip); hand(ctx, mx + 6.4, 20 + wip, HUID, 1.4); }
    else if (gooi && !los) { speer(mx - 4, 10, mx + 10, 6); lijn(ctx, mx + 3, 18, mx + 1, 9.6, '#8a6a40', 2); hand(ctx, mx + 1, 9.4, HUID, 1.4); }
    else if (los) { lijn(ctx, mx + 3, 18, mx + 9, 14, '#8a6a40', 2); hand(ctx, mx + 9.2, 14, HUID, 1.4); speer(mx + 14, 10, mx + 22, 8); }
    else if (houding === 'hoog') { speer(mx + 2, 22, mx + 8, 4); hand(ctx, mx + 4.6, 15, HUID, 1.4); }
    else { speer(mx - 2, 21, mx + 15, 21); hand(ctx, mx + 5.6, 21, HUID, 1.4); }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]], sla: [['hoog', 0], ['slag', 0]] });
}

// -------------------------------------------------------- hondenmeester (0.182.0, Store)
// Stevige man in een bontvest met een zweep en een hoorn; halsband-teamkleur op zijn mouw.
function hondenmeester(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const hoog = houding === 'hoog';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 1.8 : LOOP[beeld];
    const mx = 13;
    benen(ctx, mx, wip, pas, { top: 27, b: 3.3, sp: 2.3, been: ['#4c4034', '#3c3226'], laars: '#2b2218', laarsH: 3.6 });
    romp(ctx, mx, wip, 10, 17, 10.4, '#5f4a34', '#22160c');
    // bontvest
    vlak(ctx, [[mx - 5.2, 16.6 + wip], [mx - 1.4, 16.6 + wip], [mx - 2, 27 + wip], [mx - 5.4, 27 + wip]], '#9a7a56');
    vlak(ctx, [[mx + 5.2, 16.6 + wip], [mx + 1.4, 16.6 + wip], [mx + 2, 27 + wip], [mx + 5.4, 27 + wip]], '#8a6a46');
    ovaal(ctx, mx, 17 + wip, 5.6, 1.6, '#b8996e');
    blok(ctx, mx - 1.4, 17.6 + wip, 2.8, 9.4, K);
    gezichtje(ctx, mx + 0.5, 12.2 + wip, { baard: '#6a4424', haar: '#6a4424' });
    ovaal(ctx, mx + 0.2, 9.2 + wip, 3.6, 2.2, '#6a4424');
    // hoorn aan de riem
    vlak(ctx, [[mx - 5, 24 + wip], [mx - 8.6, 22.6 + wip], [mx - 8.4, 25.4 + wip]], '#e6dcc0');
    // zweep / knuppel
    if (!vecht) { lijn(ctx, mx + 6, 21 + wip, mx + 7, 29 + wip, '#3a2a1a', 1.4); hand(ctx, mx + 5.8, 21 + wip, HUID, 1.5); }
    else if (hoog) { lijn(ctx, mx + 5, 17, mx + 9, 8, '#3a2a1a', 1.6); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(mx + 9, 8); ctx.quadraticCurveTo(mx + 14, 4, mx + 16, 10); ctx.stroke(); hand(ctx, mx + 5, 17.2, HUID, 1.5); }
    else { lijn(ctx, mx + 6, 20, mx + 14, 22, '#3a2a1a', 1.6); ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(mx + 14, 22); ctx.quadraticCurveTo(mx + 19, 22, mx + 20, 27); ctx.stroke(); hand(ctx, mx + 6, 20, HUID, 1.5); }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------------ hond (0.182.0, Store)
// Een grote grijsbruine jachthond met een halsband in teamkleur. Kleiner dan een man, op vier poten.
function hond(def) {
  const K = def.kleur;
  const VACHT = '#7a6650', DONKER = '#5a4836';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const bijt = houding === 'slag';
    const pas = vecht ? 0 : LOOP[beeld];
    const wip = !vecht && beeld % 2 ? -0.8 : 0;
    const mx = 12;
    const poot = (x0, x1, kleur) => { lijn(ctx, x0, 27.6 + wip, x1, 33.4, kleur, 1.6); ovaal(ctx, x1 + 0.4, 33.6, 1, 0.5, '#2a1f16'); };
    // staart
    ctx.strokeStyle = VACHT; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx - 6.4, 25 + wip); ctx.quadraticCurveTo(mx - 10, 22 - pas * 0.6, mx - 9.6, 19 + wip); ctx.stroke(); ctx.lineCap = 'butt';
    poot(mx + 4, mx + 4 + pas * 1.4, DONKER);
    poot(mx - 4.6, mx - 4.6 - pas * 1.4, DONKER);
    ovaal(ctx, mx, 25.8 + wip, 7, 3.4, VACHT);
    ovaal(ctx, mx + 0.4, 24.2 + wip, 5.6, 1.3, tint(VACHT, 0.18));
    poot(mx + 5.6, mx + 5.6 - pas * 1.4, VACHT);
    poot(mx - 3, mx - 3 + pas * 1.4, VACHT);
    // nek en kop
    const kx = mx + 8 + (bijt ? 2 : 0), ky = 20.6 + wip + (bijt ? 2 : 0);
    vlak(ctx, [[mx + 4, 23 + wip], [kx - 1, ky - 1.6], [kx + 1.4, ky + 1.6], [mx + 5.4, 27 + wip]], VACHT);
    ovaal(ctx, kx, ky, 2.8, 2.3, VACHT);
    vlak(ctx, [[kx + 1.4, ky - 0.6], [kx + 5, ky + 0.6], [kx + 4.6, ky + 2], [kx + 1.2, ky + 1.8]], tint(VACHT, 0.1));
    ovaal(ctx, kx + 5, ky + 0.8, 0.7, 0.6, '#1a120c');
    vlak(ctx, [[kx - 1.6, ky - 1.4], [kx - 0.6, ky - 4.2], [kx + 0.4, ky - 1.6]], DONKER);
    ovaal(ctx, kx + 0.8, ky - 0.4, 0.45, 0.45, '#1a120c');
    if (bijt) { vlak(ctx, [[kx + 1.4, ky + 1.8], [kx + 4.6, ky + 2], [kx + 4, ky + 3.6], [kx + 1.6, ky + 2.8]], '#8a2a22'); blok(ctx, kx + 2.6, ky + 1.8, 0.5, 0.6, '#f4f0e6'); }
    // halsband in teamkleur
    lijn(ctx, kx - 2.2, ky + 0.6, kx - 0.2, ky + 2.8, K, 1.4);
    ovaal(ctx, kx - 0.4, ky + 3, 0.6, 0.6, '#d8b24a');
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ------------------------------------------------------------- ijsmaagd (0.182.0, Store)
// Jonge vrouw in een lange ijsblauwe mantel met witte bontrand, kap in teamkleur, een staf met een ijskristal.
function ijsmaagd(def) {
  const K = def.kleur;
  const IJS = '#bfe4f6';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 0 : LOOP[beeld] * 0.5;
    const mx = 12.5;
    // koude gloed
    const g = ctx.createRadialGradient(mx, 33, 0.5, mx, 33, 9);
    g.addColorStop(0, 'rgba(170,220,255,0.45)'); g.addColorStop(1, 'rgba(170,220,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(mx, 33, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    // mantel tot de grond
    vlak(ctx, [[mx - 4, 16 + wip], [mx + 4, 16 + wip], [mx + 6 + pas, 33], [mx - 6 - pas, 33]], '#7fb6d8');
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 1, 16 + wip], [mx - 2, 33], [mx - 6 - pas, 33]], 'rgba(0,0,0,0.12)');
    blok(ctx, mx - 6 - pas, 31.6, 12 + pas * 2, 1.6, '#f2f6fa');
    vlak(ctx, [[mx - 0.8, 16 + wip], [mx + 0.8, 16 + wip], [mx + 1.4, 33], [mx - 1.4, 33]], '#f2f6fa');
    ovaal(ctx, mx, 16.6 + wip, 4.8, 1.6, '#f2f6fa');
    gezichtje(ctx, mx + 0.5, 12 + wip, { huid: '#ead4c4', haar: '#e8eef4' });
    // haar en kap in teamkleur
    vlak(ctx, [[mx - 3.6, 15 + wip], [mx - 3.8, 9 + wip], [mx + 0.4, 6.4 + wip], [mx + 3.8, 8.6 + wip], [mx + 3.6, 11 + wip], [mx + 1.8, 9.2 + wip], [mx - 1.8, 10 + wip], [mx - 2.4, 15.6 + wip]], K);
    lijn(ctx, mx - 2.8, 11 + wip, mx - 3.4, 17 + wip, '#e8eef4', 1.1);
    // staf met kristal
    const sx = mx + 6, top = vecht ? 4 : 6 + wip;
    lijn(ctx, sx, 32, sx + (vecht ? 1.6 : 0), top + 3, '#d0dce6', 1.1);
    vlak(ctx, [[sx + (vecht ? 1.6 : 0), top - 2], [sx + 1.8 + (vecht ? 1.6 : 0), top + 1.4], [sx + (vecht ? 1.6 : 0), top + 4], [sx - 1.8 + (vecht ? 1.6 : 0), top + 1.4]], IJS);
    vlak(ctx, [[sx + (vecht ? 1.6 : 0), top - 2], [sx + 1.8 + (vecht ? 1.6 : 0), top + 1.4], [sx + (vecht ? 1.6 : 0), top + 1.4]], '#ffffff');
    hand(ctx, sx + (vecht ? 1 : 0), 20 + wip, '#ead4c4', 1.3);
    if (los) {
      ovaal(ctx, sx + 1.6, top + 1, 4, 4, 'rgba(200,240,255,0.45)');
      for (let i = 0; i < 4; i++) { const h = (i / 4) * Math.PI * 2; lijn(ctx, sx + 1.6, top + 1, sx + 1.6 + Math.cos(h) * 4.4, top + 1 + Math.sin(h) * 4.4, '#ffffff', 0.5); }
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// -------------------------------------------------------------- duelist (0.182.0, Store)
// Slank, zonder harnas: wambuis in teamkleur met pofmouwen, brede hoed met veer, een lange smalle degen.
function duelist(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const uitval = houding === 'slag';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? (uitval ? 3 : 1.4) : LOOP[beeld];
    const mx = 12.5 + (uitval ? 1 : 0);
    benen(ctx, mx, wip, pas, { top: 26, b: 2.6, sp: 2, been: ['#2a2a34', '#22222a'], laars: '#1e1610', laarsH: 5 });
    romp(ctx, mx, wip, 8, 16.5, 10, K);
    for (let i = 0; i < 3; i++) blok(ctx, mx - 2.6 + i * 2.2, 17 + wip, 0.7, 8.6, tint(K, -0.28));
    ovaal(ctx, mx - 4.6, 18 + wip, 2.4, 2.4, tint(K, 0.15));
    ovaal(ctx, mx + 4.6, 18 + wip, 2.4, 2.4, tint(K, 0.05));
    ovaal(ctx, mx, 16.6 + wip, 3.6, 1.1, '#f2ecdc');   // kraag
    gezichtje(ctx, mx + 0.6, 12.2 + wip, { haar: '#2a1a10' });
    lijn(ctx, mx - 0.4, 14.4 + wip, mx + 1.8, 14.4 + wip, '#2a1a10', 0.5);   // snor
    // brede hoed met veer
    ovaal(ctx, mx + 0.4, 9.2 + wip, 6.4, 1.4, '#2a2228');
    ovaal(ctx, mx + 0.4, 7.8 + wip, 3.6, 2.2, '#2a2228');
    ctx.strokeStyle = '#f2f0e8'; ctx.lineWidth = 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx - 2, 7.4 + wip); ctx.quadraticCurveTo(mx - 7, 4 + wip, mx - 8, 8 + wip); ctx.stroke(); ctx.lineCap = 'butt';
    // degen
    if (!vecht) { lijn(ctx, mx + 5, 22 + wip, mx + 9, 32 + wip, '#e8ecf0', 0.7); ovaal(ctx, mx + 5, 21.8 + wip, 1.3, 1.1, '#d8b24a'); hand(ctx, mx + 5, 21.6 + wip, HUID, 1.3); }
    else if (uitval) { lijn(ctx, mx + 6, 18, mx + 22, 18.6, '#e8ecf0', 0.7); ovaal(ctx, mx + 6.4, 18, 1.3, 1.2, '#d8b24a'); hand(ctx, mx + 6, 18, HUID, 1.3); hand(ctx, mx - 6, 15, HUID, 1.2); }
    else { lijn(ctx, mx + 5, 17, mx + 12, 6, '#e8ecf0', 0.7); ovaal(ctx, mx + 5.2, 17, 1.3, 1.2, '#d8b24a'); hand(ctx, mx + 5, 17, HUID, 1.3); }
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// -------------------------------------------------------------- gifpop (0.182.0, Store)
// Een levend lappenpoppetje, half zo groot als een man: knoopogen, stiksels, een groen druipende dolk.
function gifpop(def) {
  const K = def.kleur;
  const LAP = '#c9b08a', GIF = '#7ad04a';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const steek = houding === 'slag';
    const wip = !vecht && beeld % 2 ? -0.8 : 0;
    const pas = vecht ? 0.8 : LOOP[beeld] * 0.6;
    const mx = 12.5;
    // groene walm
    const g = ctx.createRadialGradient(mx, 33, 0.4, mx, 33, 6);
    g.addColorStop(0, 'rgba(120,210,80,0.4)'); g.addColorStop(1, 'rgba(120,210,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(mx, 33, 6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    // stompe beentjes
    lijn(ctx, mx - 1.6, 28 + wip, mx - 1.8 - pas, 33, LAP, 2.2);
    lijn(ctx, mx + 1.6, 28 + wip, mx + 1.8 + pas, 33, tint(LAP, -0.12), 2.2);
    // lijfje: jurkje in teamkleur met lappen
    vlak(ctx, [[mx - 3, 21 + wip], [mx + 3, 21 + wip], [mx + 4, 29 + wip], [mx - 4, 29 + wip]], K);
    blok(ctx, mx - 2.6, 25 + wip, 2.2, 2.2, tint(K, -0.3));
    for (let i = 0; i < 4; i++) lijn(ctx, mx - 3.2 + i * 2, 28.6 + wip, mx - 2.6 + i * 2, 29.6 + wip, '#2a1a10', 0.4);
    // grote kop met knoopogen
    ovaal(ctx, mx, 18 + wip, 3.8, 3.6, LAP);
    lijn(ctx, mx - 3.4, 18 + wip, mx - 1.6, 18 + wip, '#5a4430', 0.3);
    ovaal(ctx, mx - 1.2, 17.6 + wip, 0.9, 0.9, '#1a120c'); ovaal(ctx, mx + 1.6, 17.6 + wip, 0.9, 0.9, '#1a120c');
    ovaal(ctx, mx - 1.2, 17.6 + wip, 0.3, 0.3, '#8ae060'); ovaal(ctx, mx + 1.6, 17.6 + wip, 0.3, 0.3, '#8ae060');
    for (let i = 0; i < 4; i++) lijn(ctx, mx - 1 + i * 0.9, 20 + wip, mx - 1 + i * 0.9, 20.8 + wip, '#3a2618', 0.35);
    // haar van touw
    for (let i = 0; i < 5; i++) lijn(ctx, mx - 3 + i * 1.5, 15 + wip, mx - 3.6 + i * 1.7, 13.2 + wip, '#8a3a22', 0.8);
    // dolk met gif
    const hx = steek ? mx + 6.4 : vecht ? mx + 4 : mx + 4.4, hy = steek ? 23 : vecht ? 19 : 24 + wip;
    const px = steek ? hx + 6 : vecht ? hx + 1.6 : hx + 0.8, py = steek ? hy + 0.4 : vecht ? hy - 5 : hy + 4;
    lijn(ctx, hx, hy, px, py, '#d8dee4', 1);
    lijn(ctx, hx, hy, px * 0.4 + hx * 0.6, py * 0.4 + hy * 0.6, GIF, 1);
    ovaal(ctx, px, py + 1.2, 0.5, 0.8, GIF);
    hand(ctx, hx, hy, LAP, 1.3);
  };
  return pakket(teken, { sla: [['hoog', 0], ['slag', 0]] });
}

// ---------------------------------------------------------- illusionist (0.182.0, Store)
// Een lange gestalte in een nachtblauwe mantel vol sterretjes, kraag in teamkleur, een spiegel in de hand.
function illusionist(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = beeld % 2 ? -1 : 0;
    const pas = LOOP[beeld] * 0.5;
    const mx = 12.5;
    vlak(ctx, [[mx - 4, 16 + wip], [mx + 4, 16 + wip], [mx + 6 + pas, 33], [mx - 6 - pas, 33]], '#2a2e5a');
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 1, 16 + wip], [mx - 2, 33], [mx - 6 - pas, 33]], 'rgba(0,0,0,0.18)');
    const sterren = [[-3, 21], [2, 24], [-1, 28], [3.4, 30], [-4.2, 31], [1, 19]];
    for (const [sx, sy] of sterren) { ovaal(ctx, mx + sx, sy + wip, 0.5, 0.5, '#f4e8a0'); }
    // hoge kraag in teamkleur
    vlak(ctx, [[mx - 4.6, 17 + wip], [mx - 5, 11.4 + wip], [mx - 2, 15.6 + wip]], K);
    vlak(ctx, [[mx + 4.6, 17 + wip], [mx + 5, 11.4 + wip], [mx + 2, 15.6 + wip]], tint(K, -0.2));
    gezichtje(ctx, mx + 0.5, 12.2 + wip, { huid: '#e2cdb8', haar: '#1a1a24' });
    // half masker
    vlak(ctx, [[mx + 0.6, 10.6 + wip], [mx + 3.4, 10.8 + wip], [mx + 3.2, 13.4 + wip], [mx + 0.6, 13 + wip]], '#f2f0ea');
    // puntmuts
    vlak(ctx, [[mx - 3.6, 9.6 + wip], [mx + 3.8, 9.6 + wip], [mx - 1.6, 1.6 + wip]], '#2a2e5a');
    ovaal(ctx, mx - 1.6, 1.8 + wip, 0.7, 0.7, '#f4e8a0');
    // spiegel
    const hx = mx + 6, hy = 20 + wip;
    lijn(ctx, hx, hy, hx + 0.6, hy - 3, '#b89a50', 0.9);
    ovaal(ctx, hx + 0.8, hy - 5.2, 2, 2.6, '#d8b24a');
    ovaal(ctx, hx + 0.8, hy - 5.2, 1.4, 2, '#cfe6f4');
    if (beeld % 2) ovaal(ctx, hx + 0.4, hy - 6, 0.5, 0.7, '#ffffff');
    hand(ctx, hx, hy, '#e2cdb8', 1.3);
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 1]] });
}

// ------------------------------------------------------------ doornheks (0.182.0, Store)
// Oude heks in een mosgroene vodden-mantel, kap in teamkleur, een kromme takkenstaf met doorns en blaadjes.
function doornheks(def) {
  const K = def.kleur;
  const TAK = '#5a4028';
  const teken = (ctx, houding, beeld) => {
    const vecht = houding !== 'lopen';
    const los = houding === 'los';
    const wip = !vecht && beeld % 2 ? -1 : 0;
    const pas = vecht ? 0 : LOOP[beeld] * 0.5;
    const mx = 12;
    // rafelige mantel
    vlak(ctx, [[mx - 4, 16 + wip], [mx + 4, 16 + wip], [mx + 6 + pas, 31], [mx + 4, 33], [mx + 2, 31.4], [mx, 33], [mx - 2, 31.4], [mx - 4, 33], [mx - 6 - pas, 31]], '#4a5a2e');
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 1, 16 + wip], [mx - 2, 32], [mx - 6 - pas, 31]], 'rgba(0,0,0,0.15)');
    for (let i = 0; i < 3; i++) ovaal(ctx, mx - 3 + i * 3, 22 + i * 3 + wip, 0.9, 0.6, '#7aa04a');
    // krom en gebogen: kop iets naar voren
    gezichtje(ctx, mx + 1.4, 12.8 + wip, { huid: '#c8b89a', haar: '#9a9a8a' });
    ovaal(ctx, mx + 3.6, 13.6 + wip, 0.8, 0.6, '#b8a888');   // haakneus
    // kap in teamkleur
    vlak(ctx, [[mx - 3.8, 16.4 + wip], [mx - 3.6, 10 + wip], [mx + 0.6, 7.2 + wip], [mx + 4.2, 9.6 + wip], [mx + 3, 11 + wip], [mx - 1, 11 + wip], [mx - 1.6, 16.4 + wip]], K);
    // takkenstaf
    const sx = mx + 6, top = vecht ? 5 : 7 + wip, kx = sx + (vecht ? 2 : 0);
    ctx.strokeStyle = TAK; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, 32); ctx.quadraticCurveTo(sx - 1.4, 20, kx, top); ctx.stroke();
    ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(kx, top + 1); ctx.lineTo(kx - 2.4, top - 1.6); ctx.moveTo(kx, top + 2); ctx.lineTo(kx + 2.4, top - 0.6); ctx.stroke(); ctx.lineCap = 'butt';
    for (let i = 0; i < 4; i++) vlak(ctx, [[sx - 0.6, 26 - i * 4], [sx - 2, 25 - i * 4], [sx - 0.6, 25.4 - i * 4]], '#3a2a18');
    ovaal(ctx, kx - 2.4, top - 1.8, 0.9, 0.6, '#7aa04a'); ovaal(ctx, kx + 2.4, top - 0.8, 0.9, 0.6, '#6a9040');
    hand(ctx, sx - 0.6, 20 + wip, '#c8b89a', 1.3);
    if (los) {
      for (let i = 0; i < 5; i++) { const h = -0.9 + i * 0.45; lijn(ctx, kx, top, kx + Math.cos(h) * 5.6, top + Math.sin(h) * 5.6, '#7aa04a', 0.7); }
      ovaal(ctx, kx, top, 2.4, 2.4, 'rgba(140,200,90,0.45)');
    }
  };
  return pakket(teken, { schiet: [['aan', 0], ['los', 0]] });
}

// -------------------------------------------------------- schildweefster (0.182.0, Store)
// Vrouw in een wit-blauw gewaad met sjerp in teamkleur; weeft met beide handen een draaiende ring van licht.
function schildweefster(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = beeld % 2 ? -1 : 0;
    const pas = LOOP[beeld] * 0.5;
    const mx = 12.5;
    vlak(ctx, [[mx - 4, 16 + wip], [mx + 4, 16 + wip], [mx + 5.6 + pas, 33], [mx - 5.6 - pas, 33]], '#e8eef6');
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 1, 16 + wip], [mx - 2, 33], [mx - 5.6 - pas, 33]], 'rgba(60,90,140,0.15)');
    blok(ctx, mx - 5.4 - pas, 31.6, 11 + pas * 2, 1.4, '#7aa6d8');
    lijn(ctx, mx - 4, 17 + wip, mx + 4.4, 25 + wip, K, 2);   // sjerp
    gezichtje(ctx, mx + 0.5, 12 + wip, { huid: '#ecd6c2', haar: '#c89a50' });
    ovaal(ctx, mx - 0.4, 9.4 + wip, 3.8, 2.2, '#c89a50');
    lijn(ctx, mx - 3, 10 + wip, mx - 3.6, 17 + wip, '#c89a50', 1.4);
    blok(ctx, mx - 3, 8.6 + wip, 6.4, 0.8, '#d8b24a');   // diadeem
    // lichtring tussen de handen
    const rx = mx + 1, ry = 21 + wip;
    ctx.strokeStyle = 'rgba(150,210,255,0.85)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(rx, ry, 5.6, 2.4, (beeld % 4) * 0.25, 0, Math.PI * 2); ctx.stroke();
    ovaal(ctx, rx, ry, 2.2, 1.6, 'rgba(190,230,255,0.45)');
    hand(ctx, mx - 4.4, ry, '#ecd6c2', 1.3);
    hand(ctx, mx + 6.2, ry, '#ecd6c2', 1.3);
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 1]] });
}

// --------------------------------------------------------- geestroeper (0.182.0, Store)
// Grijze oude man in een asgrauwe pij met teamkleurige stola, een staf met een lantaarn vol blauw dodenlicht.
function geestroeper(def) {
  const K = def.kleur;
  const teken = (ctx, houding, beeld) => {
    const wip = beeld % 2 ? -1 : 0;
    const pas = LOOP[beeld] * 0.5;
    const mx = 12;
    vlak(ctx, [[mx - 4, 16 + wip], [mx + 4, 16 + wip], [mx + 5.6 + pas, 33], [mx - 5.6 - pas, 33]], '#5a5a60');
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 1, 16 + wip], [mx - 2, 33], [mx - 5.6 - pas, 33]], 'rgba(0,0,0,0.18)');
    lijn(ctx, mx - 2, 16.6 + wip, mx - 2.6, 31, K, 1.6);
    lijn(ctx, mx + 2, 16.6 + wip, mx + 2.6, 31, K, 1.6);
    gezichtje(ctx, mx + 0.6, 12.4 + wip, { huid: '#cfc4b6', baard: '#d8d8d8', haar: '#bcbcbc' });
    vlak(ctx, [[mx - 4, 16 + wip], [mx - 3.8, 10 + wip], [mx + 0.4, 7.2 + wip], [mx + 4, 9.6 + wip], [mx + 3, 10.6 + wip], [mx - 1.4, 10.8 + wip], [mx - 1.8, 16 + wip]], '#4a4a50');
    // staf met lantaarn
    const sx = mx + 6;
    lijn(ctx, sx, 32, sx + 0.4, 6 + wip, '#3a2e24', 1.2);
    lijn(ctx, sx + 0.4, 6 + wip, sx + 3.4, 6.6 + wip, '#3a2e24', 1);
    const lx = sx + 3.4, ly = 10 + wip;
    const g = ctx.createRadialGradient(lx, ly, 0.3, lx, ly, 6);
    g.addColorStop(0, 'rgba(140,220,255,0.65)'); g.addColorStop(1, 'rgba(140,220,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 6, 0, Math.PI * 2); ctx.fill();
    lijn(ctx, lx, 6.6 + wip, lx, 8 + wip, '#2a2a2a', 0.5);
    blok(ctx, lx - 1.4, 8 + wip, 2.8, 4, '#2a2a30');
    blok(ctx, lx - 1, 8.6 + wip, 2, 2.8, beeld % 2 ? '#bff0ff' : '#8ad8f4');
    hand(ctx, sx + 0.2, 19 + wip, '#cfc4b6', 1.3);
    // een klein geestje dat meedrijft
    ovaal(ctx, mx - 7, 17 + wip * 2, 1.6, 2, 'rgba(180,230,255,0.45)');
    vlak(ctx, [[mx - 8.6, 17 + wip * 2], [mx - 5.4, 17 + wip * 2], [mx - 7, 21 + wip * 2]], 'rgba(180,230,255,0.35)');
  };
  return pakket(teken, { sla: [['lopen', 0], ['lopen', 1]] });
}

// ------------------------------------------------------------------ export
export const SOLDATEN = {
  ridder, bijlridder, berserker, beul, ravenmagier, boogschutter, kruisboogschutter, sluipmoordenaar, vlammenwever, ladderdrager,
  hellebaardier, vuurboogschutter, zwaardvechter, banierdrager, heler, steenwachter, ingenieur, windzanger, saboteur, ziener, ruiter, paard: (def) => ruiter(def, true),
  pavese, langboog, trommelaar, huurling, slinger, boogruiter, speerwerper, hondenmeester, hond, ijsmaagd, duelist,
  gifpop, illusionist, doornheks, schildweefster, geestroeper, grachtgraver,
  zwarelansier, verkenner, schaduwruiter,
};

export const heeftSoldaat = (vorm) => vorm === 'werker' || Object.prototype.hasOwnProperty.call(SOLDATEN, vorm);
export function teken(vorm, def, sleutel) { return vorm === 'werker' ? werker(def, sleutel) : SOLDATEN[vorm](def); }
