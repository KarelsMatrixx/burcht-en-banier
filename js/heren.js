// HEREN: de tien tegenstanders (heren van level 1 tot en met 10) als rode koning in het spel.
// Elke heer heeft een eigen lichaamsbouw, kleding, hoofddeksel en wapen, naar zijn portret.
// Zie WIJZIGINGEN.md 0.35.0.
//
// Wat deze figuren anders doet dan de oude koning (tekenKoning in kunst.js):
//   - geen kroon: een heer herken je aan zijn silhouet en aan een dunne gouden ring op de grond
//   - groot wapen in de hand met een duidelijke vorm
//   - donkere contour rond de hele figuur, ook rond het wapen
//   - gezicht met wenkbrauw, oog, neus en mond
//   - licht van rechts, zoals in de rest van het spel
//   - team = rood: elke heer draagt rood (mantel of voering, sjerp, doek, koord)
//
// Gebruik: tekenHeer(naam, def) met def.figuur = de sleutel van de heer (zie HEREN).
// Alles wordt eenmalig voortekend; er komt geen tekenwerk per beeld bij.

// PROEFONTWERP: nieuwe heren (Reinout, Lambrecht, Ottger).
// Staat los van het spel. Als Karel het goedkeurt, gaat dit naar js/kunst.js.
//
// Wat anders is dan de huidige koning (tekenKoning):
//   - eigen lichaamsbouw, kleding en hoofddeksel per heer (geen kroon)
//   - groot wapen in de hand, met een duidelijke vorm
//   - donkere contour rond de hele figuur (komt uit de pixels, dus ook om het wapen)
//   - gezicht met wenkbrauw, oog, neus en mond
//   - zachte schaduw met gouden ring: zo herken je een heer zonder kroon
//   - licht van rechts, zoals in de rest van het spel

import { tekenBeul, tekenRavenmagier, tekenRuiterHeld } from './soldaten.js';

const SCHERPTE = 2;
const B = 76;
const H = 64;
const AY = 56;   // ankerpunt van de voeten, vanaf de bovenkant
const OMLIJN = '#1b130d';

// --- gereedschap (kopie van kunst.js, zodat dit bestand los werkt) ----------
export function blok(ctx, x, y, b, h, kleur) { ctx.fillStyle = kleur; ctx.fillRect(x, y, b, h); }
export function lijn(ctx, x1, y1, x2, y2, kleur, dikte) {
  ctx.strokeStyle = kleur; ctx.lineWidth = dikte; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.lineCap = 'butt';
}
export function vlak(ctx, punten, kleur) {
  ctx.beginPath();
  punten.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fillStyle = kleur; ctx.fill();
}
export function ovaal(ctx, x, y, rx, ry, kleur, hoek = 0) {
  ctx.fillStyle = kleur; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, hoek, 0, Math.PI * 2); ctx.fill();
}
export function tint(kleur, sterkte) {
  let d;
  if (kleur[0] === '#') { const g = parseInt(kleur.slice(1), 16); d = [(g >> 16) & 255, (g >> 8) & 255, g & 255]; }
  else d = kleur.match(/\d+/g).map(Number);
  const doel = sterkte < 0 ? 0 : 255;
  const deel = Math.min(1, Math.abs(sterkte));
  return `rgb(${d.map((k) => Math.round(k + (doel - k) * deel)).join(',')})`;
}

// Een vlak met licht van rechts: basiskleur, donkere linkerrand, lichte rechterrand.
export function lichtBlok(ctx, x, y, b, h, kleur, sterkte = 0.2) {
  blok(ctx, x, y, b, h, kleur);
  blok(ctx, x, y, b * 0.28, h, `rgba(0,0,0,${sterkte})`);
  blok(ctx, x + b * 0.78, y, b * 0.22, h, `rgba(255,255,255,${sterkte * 0.7})`);
}

// Zachte schaduw met een dunne gouden ring: de heer van het level.
function grond(ctx, mx, breedte) {
  const g = ctx.createRadialGradient(mx, 34, 1, mx, 34, breedte);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.26)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(mx, 34, breedte, breedte * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(232,196,74,0.9)';
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(mx, 34, breedte * 0.86, breedte * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
}

// Hand: huidkleur, met een kleine duimknobbel.
export function hand(ctx, x, y, huid, r = 1.7) {
  ovaal(ctx, x, y, r, r * 0.95, huid);
  ovaal(ctx, x + r * 0.5, y - r * 0.5, r * 0.5, r * 0.45, tint(huid, 0.18));
}

// Gezicht van voren. v = { huid, brauw: 'bezorgd'|'zwaar'|'moe'|'recht', mond: 'twijfel'|'streng'|'neer'|'lach',
// holte, kringen, ooglid (halfdichte ogen), bril, litteken, stoppels }
function gezicht(ctx, x, y, v, rx = 3.7, ry = 4.1) {
  const huid = v.huid;
  ovaal(ctx, x, y, rx, ry, huid);
  ovaal(ctx, x - rx * 0.45, y + 0.4, rx * 0.5, ry * 0.85, 'rgba(0,0,0,0.13)');
  ovaal(ctx, x + rx * 0.55, y - 0.3, rx * 0.4, ry * 0.7, 'rgba(255,255,255,0.10)');
  if (v.holte) {
    ovaal(ctx, x - rx * 0.62, y + 1.7, 0.9, 1.5, 'rgba(60,30,20,0.30)');
    ovaal(ctx, x + rx * 0.62, y + 1.7, 0.9, 1.5, 'rgba(60,30,20,0.22)');
  }
  const oogY = y - 0.2;
  if (v.kringen) {
    ovaal(ctx, x - 1.5, oogY + 1, 1.05, 0.55, 'rgba(70,40,50,0.55)');
    ovaal(ctx, x + 1.5, oogY + 1, 1.05, 0.55, 'rgba(70,40,50,0.55)');
  }
  ovaal(ctx, x - 1.5, oogY, 0.95, 0.65, '#f1e8da');
  ovaal(ctx, x + 1.5, oogY, 0.95, 0.65, '#f1e8da');
  ovaal(ctx, x - 1.4, oogY, 0.5, 0.5, '#2a1b12');
  ovaal(ctx, x + 1.6, oogY, 0.5, 0.5, '#2a1b12');
  if (v.ooglid) {
    lijn(ctx, x - 2.5, oogY - 0.35, x - 0.5, oogY - 0.35, huid, 0.9);
    lijn(ctx, x + 0.5, oogY - 0.35, x + 2.5, oogY - 0.35, huid, 0.9);
    lijn(ctx, x - 2.5, oogY - 0.35, x - 0.5, oogY - 0.35, 'rgba(60,35,25,0.6)', 0.35);
    lijn(ctx, x + 0.5, oogY - 0.35, x + 2.5, oogY - 0.35, 'rgba(60,35,25,0.6)', 0.35);
  }
  const br = v.brauwKleur || '#3a2a1c';
  if (v.brauw === 'bezorgd') {
    lijn(ctx, x - 2.6, oogY - 1.5, x - 0.8, oogY - 2.2, br, 0.6);
    lijn(ctx, x + 2.6, oogY - 1.5, x + 0.8, oogY - 2.2, br, 0.6);
  } else if (v.brauw === 'zwaar') {
    lijn(ctx, x - 2.8, oogY - 1.6, x - 0.5, oogY - 1.4, br, 1.1);
    lijn(ctx, x + 2.8, oogY - 1.6, x + 0.5, oogY - 1.4, br, 1.1);
  } else if (v.brauw === 'recht') {
    lijn(ctx, x - 2.8, oogY - 1.7, x - 0.5, oogY - 1.7, br, 0.7);
    lijn(ctx, x + 2.8, oogY - 1.7, x + 0.5, oogY - 1.7, br, 0.7);
  } else {
    lijn(ctx, x - 2.8, oogY - 1.2, x - 0.8, oogY - 2, br, 0.7);
    lijn(ctx, x + 2.8, oogY - 1.2, x + 0.8, oogY - 2, br, 0.7);
  }
  if (v.bril) {
    ctx.strokeStyle = '#26262c'; ctx.lineWidth = 0.5;
    for (const dx of [-1.5, 1.5]) { ctx.beginPath(); ctx.ellipse(x + dx, oogY, 1.35, 1.25, 0, 0, Math.PI * 2); ctx.stroke(); }
    lijn(ctx, x - 0.2, oogY - 0.1, x + 0.2, oogY - 0.1, '#26262c', 0.4);
  }
  lijn(ctx, x + 0.2, oogY + 0.4, x + 0.5, oogY + 2.1, 'rgba(90,50,30,0.55)', 0.7);
  ovaal(ctx, x + 0.6, oogY + 2.2, 0.8, 0.5, tint(huid, -0.12));
  if (v.litteken) lijn(ctx, x + 2.5, y - 0.4, x + 1.6, y + 2.8, '#b4685a', 0.55);
  if (v.stoppels) for (const [dx, dy] of [[-1.6, 2.7], [-0.3, 3.3], [1.1, 3.2], [2, 2.5], [-2.2, 1.8]]) ovaal(ctx, x + dx, y + dy, 0.3, 0.3, 'rgba(45,35,28,0.6)');
  if (v.mond === 'twijfel') lijn(ctx, x - 1, y + 2.9, x + 1.2, y + 2.6, '#7a3a30', 0.55);
  else if (v.mond === 'neer') lijn(ctx, x - 1.1, y + 3.1, x + 1.1, y + 3.1, '#6a3a34', 0.55);
  else if (v.mond === 'streng') lijn(ctx, x - 1.2, y + 3, x + 1.2, y + 3, '#6a3a34', 0.6);
  else if (v.mond === 'lach') { ctx.strokeStyle = '#7a3a30'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(x + 0.2, y + 2.3, 1.2, 0.15, Math.PI - 0.35); ctx.stroke(); }
}

// Een gewone zachte schaduw, zonder ring.
function schaduw(ctx, mx, breedte) {
  const g = ctx.createRadialGradient(mx, 34, 1, mx, 34, breedte);
  g.addColorStop(0, 'rgba(0,0,0,0.38)');
  g.addColorStop(0.7, 'rgba(0,0,0,0.2)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(mx, 34, breedte, breedte * 0.36, 0, 0, Math.PI * 2); ctx.fill();
}

// De teamkleur van een heer: rood, tenzij hij als held voor jou vecht (def.accent, 0.125.0).
let ROOD = '#c23a2e';
const arm = (ctx, ax, ay, bx, by, kleur, d = 2.6) => lijn(ctx, ax, ay, bx, by, kleur, d);
function hals(ctx, x, y, huid) { lichtBlok(ctx, x - 1.4, y + 3.2, 2.8, 2.4, tint(huid, -0.1), 0.15); }
export function benen(ctx, mx, wip, pas, o) {
  const { top = 27, b = 3.2, sp = 2.3, been, laars, laarsH = 2.6 } = o;
  [[-sp + pas * 0.5, been[0], pas], [sp - pas * 0.5, been[1], -pas]].forEach(([dx, k, f]) => {
    const x = mx + dx;
    lichtBlok(ctx, x - b / 2, top + wip, b, 34 - top - wip, k, 0.2);
    vlak(ctx, [[x - b / 2 - 0.4, 34 - laarsH], [x + b / 2 + 0.4, 34 - laarsH], [x + b / 2 + 0.9 + f * 0.1, 34], [x - b / 2 - 0.9 + f * 0.1, 34]], laars);
  });
}
// Korte rode mantel achter de schouders: het team
function roodMantel(ctx, mx, wip, wapper, o = {}) {
  const top = o.top ?? 17.5, b = o.b ?? 4.6, len = o.len ?? 29;
  vlak(ctx, [[mx - b, top + wip], [mx + b, top + wip], [mx + b - 1 - wapper, len], [mx - b - 2 - wapper, len - 0.5]], tint(ROOD, -0.22));
  vlak(ctx, [[mx + b * 0.25, top + 0.4 + wip], [mx + b, top + wip], [mx + b - 1 - wapper, len], [mx + b * 0.2 - wapper, len]], 'rgba(255,255,255,0.10)');
}

// --- de drie heren ----------------------------------------------------------
// houding: 'lopen' (beeld 0..3), 'hoog' (wapen opgeheven), 'slag'
// Alles in een ruimte van 26 bij 38, voeten op y = 34, midden x = 13.

// ---------- Reinout: mager, bezorgd, bruin en dor; speer en rond houten schild
function reinout(ctx, houding, beeld) {
  const huid = '#e3c4a2';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.8 : 0;
  const pas = vecht ? 1.6 : [0, 1.5, 0, -1.5][beeld];
  const wapper = vecht ? 0 : [0, 1.2, 0, -1.2][beeld];
  const mx = 13;
  const lees = houding === 'slag' ? 1.5 : 0;   // leunt naar voren bij de steek
  const tuniek = '#8f6f48';
  const leer = '#5a3d22';

  // Korte rode mantel achter de schouders (het team)
  vlak(ctx, [[mx - 4, 17 + wip], [mx + 4, 17 + wip], [mx + 3 - wapper, 29], [mx - 6 - wapper, 28.5]], tint(ROOD, -0.22));
  vlak(ctx, [[mx + 1, 17.5 + wip], [mx + 4, 17 + wip], [mx + 3 - wapper, 29], [mx + 0.5 - wapper, 28.8]], 'rgba(255,255,255,0.10)');

  // Benen: dunne bruine kousen, versleten laarzen, iets x-benig
  const links = mx - 2.2 + pas * 0.5;
  const rechts = mx + 2.2 - pas * 0.5;
  lichtBlok(ctx, links - 1.4, 26.5 + wip, 2.8, 5.5 - wip, '#6b5236', 0.2);
  lichtBlok(ctx, rechts - 1.4, 26.5 + wip, 2.8, 5.5 - wip, '#7a5d3d', 0.2);
  vlak(ctx, [[links - 1.8, 31.5], [links + 1.6, 31.5], [links + 2.3 + pas * 0.2, 34], [links - 2.2, 34]], '#3b2a1a');
  vlak(ctx, [[rechts - 1.6, 31.5], [rechts + 1.8, 31.5], [rechts + 2.6 - pas * 0.2, 34], [rechts - 2, 34]], '#47321f');

  // Rok van de tuniek en torso
  vlak(ctx, [[mx - 4.6, 26 + wip], [mx + 4.6, 26 + wip], [mx + 5.2, 29.5 + wip], [mx - 5.2, 29.5 + wip]], tint(tuniek, -0.12));
  lichtBlok(ctx, mx - 4.2 + lees * 0.3, 17.5 + wip, 8.4, 9.5, tuniek, 0.22);
  // Lederen vest met veters
  vlak(ctx, [[mx - 4.2, 17.5 + wip], [mx - 0.8, 17.5 + wip], [mx - 1.4, 26.5 + wip], [mx - 4.2, 26.5 + wip]], '#6a4c2b');
  vlak(ctx, [[mx + 0.8, 17.5 + wip], [mx + 4.2, 17.5 + wip], [mx + 4.2, 26.5 + wip], [mx + 1.4, 26.5 + wip]], '#76562f');
  for (let i = 0; i < 3; i++) lijn(ctx, mx - 0.8, 19.5 + i * 2.4 + wip, mx + 0.8, 20.5 + i * 2.4 + wip, '#d8c690', 0.45);
  // Riem
  blok(ctx, mx - 4.4, 24.6 + wip, 8.8, 1.1, leer);
  blok(ctx, mx - 0.6, 24.5 + wip, 1.2, 1.3, '#b9a25a');
  // Dor takje als embleem op de borst (rechts)
  lijn(ctx, mx + 2.8, 22.8 + wip, mx + 3.6, 19.6 + wip, '#3d2a16', 0.5);
  lijn(ctx, mx + 3.2, 21.4 + wip, mx + 4.1, 20.9 + wip, '#3d2a16', 0.4);
  lijn(ctx, mx + 3.1, 21.9 + wip, mx + 2.3, 20.8 + wip, '#3d2a16', 0.4);
  // Rode sjaal om de nek
  vlak(ctx, [[mx - 3.2, 16.6 + wip], [mx + 3.2, 16.6 + wip], [mx + 2.6, 18.8 + wip], [mx - 2.6, 18.8 + wip]], ROOD);
  vlak(ctx, [[mx + 1.2, 18 + wip], [mx + 3.2, 18.2 + wip], [mx + 2.8, 21.2 + wip + wapper * 0.2], [mx + 1.4, 20.6 + wip]], tint(ROOD, -0.18));

  // Smalle schouders
  ovaal(ctx, mx - 4.5, 18.4 + wip, 1.9, 1.7, tint(tuniek, -0.2));
  ovaal(ctx, mx + 4.5, 18.4 + wip, 1.9, 1.7, tint(tuniek, 0.05));

  // Hoofd met dun bruin haar
  const hx = mx + 0.2 + lees * 0.6;
  const hy = 12 + wip;
  lichtBlok(ctx, hx - 1.3, hy + 3.2, 2.6, 2.2, tint(huid, -0.1), 0.15);      // hals
  gezicht(ctx, hx, hy, { huid, brauw: 'bezorgd', mond: 'twijfel', holte: true });
  // haar: dun, pluizig, valt in plukken over het voorhoofd
  ovaal(ctx, hx - 0.2, hy - 3.2, 4.1, 2.2, '#6b4a2b');
  ovaal(ctx, hx - 3.4, hy - 0.8, 1.2, 2.4, '#5b3e22');
  ovaal(ctx, hx + 3.5, hy - 1, 1, 2, '#7a5632');
  for (const [dx, dy] of [[-1.5, -1.1], [0.2, -1.6], [1.8, -1.1]]) lijn(ctx, hx + dx, hy - 3.4, hx + dx * 1.2, hy + dy, '#6b4a2b', 0.9);
  // kleine oorbel
  ovaal(ctx, hx - 3.8, hy + 0.5, 0.7, 1, tint(huid, -0.08));

  // --- Schild links: rond, hout met ijzeren rand en nop
  const schild = (sx, sy, r) => {
    ovaal(ctx, sx, sy, r + 0.6, r + 0.6, '#3a3a40');
    ovaal(ctx, sx, sy, r, r, '#8a6238');
    // planken
    ctx.save();
    ctx.beginPath(); ctx.ellipse(sx, sy, r, r, 0, 0, Math.PI * 2); ctx.clip();
    for (let i = -2; i <= 2; i++) lijn(ctx, sx + i * r * 0.4, sy - r, sx + i * r * 0.4, sy + r, 'rgba(40,22,8,0.45)', 0.4);
    blok(ctx, sx + r * 0.3, sy - r, r, r * 2, 'rgba(255,255,255,0.10)');
    blok(ctx, sx - r, sy - r, r * 0.6, r * 2, 'rgba(0,0,0,0.18)');
    ctx.restore();
    ovaal(ctx, sx, sy, r * 0.32, r * 0.32, '#c9ccd2');
    ovaal(ctx, sx - 0.25, sy - 0.25, r * 0.12, r * 0.12, '#fff');
  };

  if (houding === 'lopen') {
    schild(mx - 6.2, 23.6 + wip, 4.6);
    hand(ctx, mx - 4.4, 24.4 + wip, huid, 1.5);
    // speer rechtop in de rechterhand, punt boven het hoofd
    lijn(ctx, mx + 6.2, 34, mx + 6.2, 2 + wip, '#6b4a2b', 1.2);
    lijn(ctx, mx + 6.5, 33, mx + 6.5, 3 + wip, 'rgba(255,255,255,0.18)', 0.4);
    vlak(ctx, [[mx + 6.2, -3 + wip], [mx + 7.7, 3.4 + wip], [mx + 6.2, 2.4 + wip], [mx + 4.7, 3.4 + wip]], '#e1e5ea');
    lijn(ctx, mx + 6.2, -2.5 + wip, mx + 6.2, 2.4 + wip, 'rgba(120,130,140,0.7)', 0.4);
    blok(ctx, mx + 5.2, 3 + wip, 2, 0.9, '#a07a3a');
    ovaal(ctx, mx + 5.6, 22 + wip, 1.5, 1.7, huid);       // hand
    blok(ctx, mx + 3.8, 19 + wip, 2.2, 4.5, tint(tuniek, -0.05));   // arm
    ovaal(ctx, mx + 5.8, 22.6 + wip, 1.6, 1.6, huid);
  } else if (houding === 'hoog') {
    // speer schuin achter, klaar om te steken; schild naar voren
    schild(mx - 6.8, 22, 4.8);
    hand(ctx, mx - 4.8, 22.6, huid, 1.5);
    blok(ctx, mx + 3.6, 18.8, 2, 4.2, tint(tuniek, -0.05));
    lijn(ctx, mx + 12, 14, mx + 1.5, 28, '#6b4a2b', 1.2);
    vlak(ctx, [[mx + 13.8, 11.4], [mx + 13.6, 14.6], [mx + 11, 13.4], [mx + 12.2, 11]], '#e1e5ea');
    hand(ctx, mx + 5.8, 21.4, huid, 1.6);
  } else {
    // de steek: speer recht naar rechts
    schild(mx - 5.6, 22.4, 4.8);
    hand(ctx, mx - 3.8, 23.2, huid, 1.5);
    blok(ctx, mx + 3.8, 20, 4.4, 2.2, tint(tuniek, -0.05));
    lijn(ctx, mx - 2, 24.4, mx + 21.5, 20.4, '#6b4a2b', 1.2);
    vlak(ctx, [[mx + 25.6, 19.7], [mx + 21.4, 21.9], [mx + 21.8, 18.8]], '#e1e5ea');
    lijn(ctx, mx + 21.5, 20.4, mx + 25, 19.8, 'rgba(120,130,140,0.7)', 0.4);
    blok(ctx, mx + 20, 19.2, 0.9, 2.6, '#a07a3a');
    hand(ctx, mx + 8.4, 21.8, huid, 1.7);
    // beweging
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(mx + 9, 18.6); ctx.lineTo(mx + 15, 17.6); ctx.moveTo(mx + 9, 24.6); ctx.lineTo(mx + 15, 23.4); ctx.stroke();
  }
}

// ---------- Lambrecht: breed, ronde schouders, leren schort, rode hamers (handen), grote moker
function lambrecht(ctx, houding, beeld) {
  const huid = '#d9a68a';
  const rood = '#c9634a';     // rode handen en onderarmen van het werk
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.9 : 0;
  const pas = vecht ? 2 : [0, 1.9, 0, -1.9][beeld];
  const wapper = vecht ? 0 : [0, 1.2, 0, -1.2][beeld];
  const mx = 13;
  const trui = '#7d7650';
  const schort = '#5e3d22';

  // Korte rode mantel (team), als werkkleed over de schouders
  vlak(ctx, [[mx - 6, 17.5 + wip], [mx + 6, 17.5 + wip], [mx + 5 - wapper, 28], [mx - 8 - wapper, 28]], tint(ROOD, -0.25));
  vlak(ctx, [[mx + 2, 18 + wip], [mx + 6, 17.5 + wip], [mx + 5 - wapper, 28], [mx + 1.5 - wapper, 28]], 'rgba(255,255,255,0.10)');

  // Benen, zware laarzen
  lichtBlok(ctx, mx - 4.6 + pas * 0.5, 27 + wip, 3.8, 5 - wip, '#4a3a2a', 0.22);
  lichtBlok(ctx, mx + 0.8 - pas * 0.5, 27 + wip, 3.8, 5 - wip, '#55432f', 0.22);
  vlak(ctx, [[mx - 5.2 + pas * 0.5, 31.6], [mx - 0.6 + pas * 0.5, 31.6], [mx - 0.1 + pas * 0.5, 34], [mx - 5.7 + pas * 0.5, 34]], '#2d2219');
  vlak(ctx, [[mx + 0.4 - pas * 0.5, 31.6], [mx + 5 - pas * 0.5, 31.6], [mx + 5.6 - pas * 0.5, 34], [mx - 0.1 - pas * 0.5, 34]], '#34271c');

  // Torso: breed met ronde schouders en een buik
  vlak(ctx, [[mx - 5.6, 18.4 + wip], [mx + 5.6, 18.4 + wip], [mx + 6.4, 25 + wip], [mx + 5.4, 28.4 + wip], [mx - 5.4, 28.4 + wip], [mx - 6.4, 25 + wip]], trui);
  blok(ctx, mx - 6, 19 + wip, 3, 9, 'rgba(0,0,0,0.20)');
  blok(ctx, mx + 4.2, 19 + wip, 2, 9, 'rgba(255,255,255,0.10)');
  // breisteken op de trui
  for (let i = 0; i < 4; i++) lijn(ctx, mx - 5 + i * 0.3, 20.4 + i * 2, mx - 3.4, 20.4 + i * 2, 'rgba(0,0,0,0.16)', 0.5);
  ovaal(ctx, mx - 5.4, 19.4 + wip, 2.6, 2.4, tint(trui, -0.18));
  ovaal(ctx, mx + 5.4, 19.4 + wip, 2.6, 2.4, tint(trui, 0.03));
  // Leren schort met borststuk en gereedschapsriem
  vlak(ctx, [[mx - 3.2, 19 + wip], [mx + 3.2, 19 + wip], [mx + 4.8, 28.6 + wip], [mx - 4.8, 28.6 + wip]], schort);
  vlak(ctx, [[mx + 0.4, 19 + wip], [mx + 3.2, 19 + wip], [mx + 4.8, 28.6 + wip], [mx + 0.9, 28.6 + wip]], 'rgba(255,255,255,0.09)');
  blok(ctx, mx - 4.6, 24 + wip, 9.2, 1.3, '#2d1e10');
  blok(ctx, mx - 0.5, 23.9 + wip, 1.1, 1.5, '#b9a25a');
  // Tangen en beitel in de riem
  lijn(ctx, mx - 3.3, 25 + wip, mx - 3.6, 28 + wip, '#8c9199', 0.9);
  lijn(ctx, mx + 3.1, 25 + wip, mx + 3.5, 27.6 + wip, '#8c9199', 0.9);
  blok(ctx, mx + 2.7, 27 + wip, 1.3, 1.7, '#6b4a2b');
  // Rode doek om het hoofd en de nek: team
  vlak(ctx, [[mx - 4.4, 17.2 + wip], [mx + 4.4, 17.2 + wip], [mx + 3, 19.4 + wip], [mx - 3, 19.4 + wip]], tint(trui, -0.1));

  // Hoofd
  const hx = mx + 0.3;
  const hy = 12 + wip;
  lichtBlok(ctx, hx - 1.6, hy + 3, 3.2, 2.4, tint(huid, -0.1), 0.15);
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'neer', brauwKleur: '#5a4a3a' }, 3.9, 4.2);
  // grijs bruin haar en baard, rode hoofddoek
  ovaal(ctx, hx - 0.1, hy - 3.2, 4.3, 1.8, '#7b7468');
  ovaal(ctx, hx - 3.8, hy - 1, 1.1, 2.1, '#7b7468');
  ovaal(ctx, hx + 3.9, hy - 1, 1, 2, '#8c8576');
  vlak(ctx, [[hx - 4.4, hy - 3.2], [hx + 4.4, hy - 3.2], [hx + 4.1, hy - 1.7], [hx - 4.1, hy - 1.7]], ROOD);
  vlak(ctx, [[hx + 1.5, hy - 3.2], [hx + 4.4, hy - 3.2], [hx + 4.1, hy - 1.7], [hx + 1.5, hy - 1.7]], 'rgba(255,255,255,0.15)');
  vlak(ctx, [[hx - 4.2, hy - 3], [hx - 6.2, hy - 0.6 + wapper * 0.3], [hx - 5.2, hy - 0.4 + wapper * 0.3], [hx - 3.8, hy - 1.7]], tint(ROOD, -0.2));   // knoop met flap
  // baard: vol en grijs
  vlak(ctx, [[hx - 3.6, hy + 1.2], [hx + 3.8, hy + 1.2], [hx + 3.2, hy + 4.6], [hx + 0.2, hy + 6.4], [hx - 2.9, hy + 4.6]], '#8d8d88');
  vlak(ctx, [[hx + 0.6, hy + 1.4], [hx + 3.8, hy + 1.2], [hx + 3.2, hy + 4.6], [hx + 0.2, hy + 6.4]], 'rgba(255,255,255,0.18)');
  lijn(ctx, hx - 1, hy + 3.1, hx + 1, hy + 3.1, '#5a2a24', 0.6);   // de mond onder de snor
  ovaal(ctx, hx - 1.4, hy + 2, 1.6, 0.7, '#9a9a94');
  ovaal(ctx, hx + 1.6, hy + 2, 1.6, 0.7, '#a8a8a2');

  // De moker: houten steel, groot blokvormig hoofd met ijzeren banden
  const moker = (x1, y1, x2, y2, kop = 1) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek);
    const nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 4, y1 - dy * 4, x2, y2, '#6b4a2b', 1.6);
    lijn(ctx, x1 - dx * 4 + nx * 0.4, y1 - dy * 4 + ny * 0.4, x2 + nx * 0.4, y2 + ny * 0.4, 'rgba(255,255,255,0.15)', 0.5);
    // kop: rechthoek haaks op de steel
    const l = 5.4 * kop, d = 3.4 * kop;
    const c = [x2 + dx * 1.2, y2 + dy * 1.2];
    const p = [
      [c[0] + nx * l - dx * d, c[1] + ny * l - dy * d],
      [c[0] + nx * l + dx * d, c[1] + ny * l + dy * d],
      [c[0] - nx * l + dx * d, c[1] - ny * l + dy * d],
      [c[0] - nx * l - dx * d, c[1] - ny * l - dy * d],
    ];
    vlak(ctx, p, '#9a6e3c');
    vlak(ctx, [p[0], p[1], [p[1][0] - nx * l * 0.6, p[1][1] - ny * l * 0.6], [p[0][0] - nx * l * 0.6, p[0][1] - ny * l * 0.6]], 'rgba(255,255,255,0.12)');
    vlak(ctx, [p[2], p[3], [p[3][0] + nx * l * 0.5, p[3][1] + ny * l * 0.5], [p[2][0] + nx * l * 0.5, p[2][1] + ny * l * 0.5]], 'rgba(0,0,0,0.22)');
    for (const f of [-0.62, 0.62]) {
      lijn(ctx, c[0] + nx * l * f - dx * d, c[1] + ny * l * f - dy * d, c[0] + nx * l * f + dx * d, c[1] + ny * l * f + dy * d, '#4b4e56', 1.1);
    }
    // houtnerf
    lijn(ctx, c[0] - dx * d * 0.4 + nx * l * 0.2, c[1] - dy * d * 0.4 + ny * l * 0.2, c[0] + dx * d * 0.5 + nx * l * 0.3, c[1] + dy * d * 0.5 + ny * l * 0.3, 'rgba(60,30,10,0.4)', 0.4);
  };

  const arm = (ax, ay, bx, by) => {   // rode onderarm
    lijn(ctx, ax, ay, bx, by, trui, 3.2);
    lijn(ctx, ax + (bx - ax) * 0.45, ay + (by - ay) * 0.45, bx, by, rood, 2.6);
  };

  if (houding === 'lopen') {
    // moker op de rechterschouder, kop achter het hoofd omhoog
    moker(mx + 4.4, 26.4 + wip, mx + 11.4, 2.2 + wip, 1);
    arm(mx + 5.8, 20.4 + wip, mx + 6.4, 24.6 + wip);
    hand(ctx, mx + 6.6, 25.4 + wip, rood, 1.9);
    arm(mx - 5.8, 20.4 + wip, mx - 5.6, 25.6 + wip);
    hand(ctx, mx - 5.6, 26.6 + wip, rood, 1.8);
  } else if (houding === 'hoog') {
    // beide handen aan de steel vlak voor de borst, de moker hoog boven het hoofd
    moker(mx + 3, 25, mx + 8, -2, 1.1);
    arm(mx - 5.8, 20.4, mx + 3.2, 22.8);
    hand(ctx, mx + 3.4, 22.8, rood, 1.9);
    arm(mx + 5.8, 20.4, mx + 4.6, 17.4);
    hand(ctx, mx + 4.6, 17.2, rood, 1.9);
  } else {
    // de slag: de steel schuin over het lijf, de kop zwaait naar voren en omlaag
    moker(mx - 2, 23, mx + 16.4, 25.4, 1.1);
    arm(mx - 5.8, 20.4, mx - 2.2, 23.2);
    hand(ctx, mx - 2, 23.2, rood, 1.9);
    arm(mx + 5.8, 20.4, mx + 6.2, 23.6);
    hand(ctx, mx + 6.2, 24, rood, 1.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 4, 18, 16, -0.9, 0.9); ctx.stroke();
  }
}

// ---------- Ottger: oud, gebogen, zwarte mantel met zilveren rand, rouwscepter
function ottger(ctx, houding, beeld) {
  const huid = '#e7d3c0';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.5 : 0;     // langzaam
  const wapper = vecht ? 0 : [0, 1, 0, -1][beeld];
  const mx = 13;
  const zwart = '#1a1a20';
  const zilver = '#b9bfc8';
  const hang = houding === 'lopen' ? 2.2 : 1;       // gebogen stand
  const hx = mx - 1.6 + (houding === 'slag' ? 2.4 : 0);   // hoofd voor het lijf uit
  const hy = 13.6 + wip;

  // Lange mantel tot de grond, met rode voering
  vlak(ctx, [[mx - 6.5, 18 + wip], [mx + 5.5, 18 + wip], [mx + 7.6 - wapper, 33.6], [mx - 9 - wapper * 1.4, 33.8]], zwart);
  vlak(ctx, [[mx - 6.5, 18 + wip], [mx - 3.6, 18 + wip], [mx - 5.2 - wapper * 1.4, 33.8], [mx - 9 - wapper * 1.4, 33.8]], ROOD);   // voering, team
  vlak(ctx, [[mx - 3.9, 18 + wip], [mx - 3.1, 18 + wip], [mx - 4.6 - wapper * 1.4, 33.8], [mx - 5.4 - wapper * 1.4, 33.8]], 'rgba(0,0,0,0.35)');
  vlak(ctx, [[mx + 2, 18 + wip], [mx + 5.5, 18 + wip], [mx + 7.6 - wapper, 33.6], [mx + 3.4, 33.6]], 'rgba(255,255,255,0.10)');
  // plooien
  for (const f of [0.15, 0.4, 0.62]) lijn(ctx, mx - 5 + f * 11, 22 + wip, mx - 6 + f * 13 - wapper * f, 33.2, 'rgba(255,255,255,0.08)', 0.5);
  // zilveren rand langs de voorkant en de zoom
  lijn(ctx, mx - 3.2, 18.4 + wip, mx - 4.6 - wapper * 1.2, 33.4, zilver, 0.9);
  lijn(ctx, mx + 3.2, 18.4 + wip, mx + 5 - wapper * 0.6, 33.4, zilver, 0.9);
  lijn(ctx, mx - 8.6 - wapper * 1.4, 33.4, mx + 7.2 - wapper * 0.6, 33.2, zilver, 0.8);
  // laarspunten
  blok(ctx, mx - 3.4, 32.6, 2.2, 1.5, '#0c0c10');
  blok(ctx, mx + 1.2, 32.6, 2.2, 1.5, '#0c0c10');

  // Kraag en schoudermantel met zilver
  vlak(ctx, [[mx - 7, 19.8 + wip], [mx - 4, 16.6 + wip], [mx + 4, 16.6 + wip], [mx + 7, 19.8 + wip], [mx + 5, 21.4 + wip], [mx - 5, 21.4 + wip]], '#26262e');
  lijn(ctx, mx - 6.6, 20.2 + wip, mx - 3.8, 17 + wip, zilver, 0.8);
  lijn(ctx, mx + 6.6, 20.2 + wip, mx + 3.8, 17 + wip, zilver, 0.8);
  lijn(ctx, mx - 5, 21.2 + wip, mx + 5, 21.2 + wip, zilver, 0.7);
  // rood koord aan de hals
  lijn(ctx, mx - 1.2, 18.4 + wip, mx - 1.2, 22.6 + wip, ROOD, 0.7);
  ovaal(ctx, mx - 1.2, 22.8 + wip, 0.7, 0.7, ROOD);
  // Smalle gebogen schouders
  ovaal(ctx, mx + 5.2, 19.8 + wip, 2, 1.7, '#2a2a33');

  // Lang wit haar en baard, hoofd ver naar voren
  vlak(ctx, [[hx - 4.6, hy - 2], [hx - 5.4, hy + 6.5], [hx - 3.2, hy + 7.5], [hx - 3, hy + 0.5]], '#d8d8d6');
  vlak(ctx, [[hx + 4.4, hy - 2], [hx + 5.2, hy + 6.8], [hx + 3, hy + 7.4], [hx + 3, hy + 0.5]], '#e8e8e6');
  gezicht(ctx, hx, hy, { huid, brauw: 'moe', mond: 'neer', holte: true, kringen: true, brauwKleur: '#9a9a98' });
  // haren boven
  ovaal(ctx, hx, hy - 3.1, 4.3, 2.0, '#e2e2e0');
  ovaal(ctx, hx + 1.6, hy - 3.4, 2.2, 1.2, '#f2f2f0');
  ovaal(ctx, hx - 3.9, hy - 1, 1.1, 2.3, '#cfcfcd');
  // lange baard: smal, tot de borst
  vlak(ctx, [[hx - 3.5, hy + 1.4], [hx + 3.6, hy + 1.4], [hx + 2.8, hy + 5], [hx + 1.6, hy + 9.8], [hx - 0.2, hy + 11], [hx - 1.9, hy + 9.6], [hx - 3, hy + 5]], '#ecebe8');
  vlak(ctx, [[hx - 3.5, hy + 1.4], [hx - 0.6, hy + 1.4], [hx - 0.8, hy + 9.8], [hx - 1.9, hy + 9.6], [hx - 3, hy + 5]], 'rgba(0,0,0,0.12)');
  for (const dx of [-1.4, 0, 1.4]) lijn(ctx, hx + dx, hy + 3.6, hx + dx * 0.7, hy + 9.4, 'rgba(120,120,120,0.35)', 0.4);
  ovaal(ctx, hx - 1, hy + 2.1, 1.6, 0.6, '#f3f3f1');
  ovaal(ctx, hx + 1.4, hy + 2.1, 1.6, 0.6, '#f6f6f4');
  lijn(ctx, hx - 0.8, hy + 3.2, hx + 1, hy + 3.2, '#6a4a48', 0.5);

  // Scepter: donker hout, zilveren hals, zwarte ijzeren lelie bovenop
  const staf = (x1, y1, x2, y2, getrokken) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek);
    const nx = -dy, ny = dx;
    lijn(ctx, x1, y1, x2, y2, '#2b1e14', 1.6);
    lijn(ctx, x1 + nx * 0.4, y1 + ny * 0.4, x2 + nx * 0.4, y2 + ny * 0.4, 'rgba(255,255,255,0.14)', 0.4);
    // zilveren hals
    lijn(ctx, x2 - dx * 3, y2 - dy * 3, x2 - dx * 1.2, y2 - dy * 1.2, zilver, 1.8);
    // zwarte lelie
    const tx = x2 + dx * 1.4, ty = y2 + dy * 1.4;
    ovaal(ctx, tx, ty, 1.5, 1.5, '#101014');
    vlak(ctx, [[tx + dx * 2.8, ty + dy * 2.8], [tx + nx * 1.6, ty + ny * 1.6], [tx - nx * 1.6, ty - ny * 1.6]], '#101014');
    vlak(ctx, [[tx + nx * 2.4 + dx * 0.4, ty + ny * 2.4 + dy * 0.4], [tx + nx * 0.6, ty + ny * 0.6 - 0.4], [tx + nx * 0.4 - dx * 1.4, ty + ny * 0.4 - dy * 1.4]], '#101014');
    vlak(ctx, [[tx - nx * 2.4 + dx * 0.4, ty - ny * 2.4 + dy * 0.4], [tx - nx * 0.6, ty - ny * 0.6 - 0.4], [tx - nx * 0.4 - dx * 1.4, ty - ny * 0.4 - dy * 1.4]], '#101014');
    ovaal(ctx, tx - 0.4, ty - 0.4, 0.4, 0.4, 'rgba(255,255,255,0.5)');
    if (getrokken) {
      // de verborgen degen komt uit de onderkant van de stok
      return { dx, dy };
    }
  };

  if (houding === 'lopen') {
    // leunt op de scepter, grond aan de rechterkant
    staf(mx + 7.4, 34, mx + 6.8, 8 + wip, false);
    blok(ctx, mx + 4.6, 20 + wip, 2.6, 4.8, '#26262e');
    hand(ctx, mx + 6.9, 24 + wip, huid, 1.7);
    hand(ctx, mx - 3.4, 24.2 + wip, huid, 1.4);        // andere hand tegen de buik
  } else if (houding === 'hoog') {
    // scepter opgetild, de hand sluit om de hals en trekt het zilveren blad
    staf(mx + 9, 25, mx + 2.4, 2, true);
    lijn(ctx, mx + 9.2, 26, mx + 11.2, 31.6, '#c9ced6', 1.1);       // het blad komt uit het onderstuk
    lijn(ctx, mx + 9.2, 26, mx + 11.2, 31.6, 'rgba(255,255,255,0.7)', 0.4);
    blok(ctx, mx + 4, 19.6, 2.8, 4.6, '#26262e');
    hand(ctx, mx + 7.2, 24.6, huid, 1.7);
    hand(ctx, mx + 4.6, 17.8, huid, 1.5);
  } else {
    // de slag: smal zilveren zwaard, de zwarte schede in de andere hand
    lijn(ctx, mx + 4, 24, mx + 22, 18, '#2b1e14', 1.4);             // schede
    lijn(ctx, mx + 5, 22.4, mx + 23.5, 24.6, '#e6e9ee', 1.4);       // blad
    lijn(ctx, mx + 5, 22.4, mx + 23.5, 24.6, 'rgba(255,255,255,0.7)', 0.4);
    lijn(ctx, mx + 4.4, 20.4, mx + 4.4, 24.8, zilver, 1.3);         // kruis
    ovaal(ctx, mx + 4.2, 22.4, 1.2, 1.2, '#101014');
    blok(ctx, mx + 3.4, 20.4, 3, 4.4, '#26262e');
    hand(ctx, mx + 5.6, 22.6, huid, 1.7);
    hand(ctx, mx - 0.4, 24.8, huid, 1.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 4, 20, 17, -0.4, 0.7); ctx.stroke();
  }
}


// ---------- Mechteld: lang, trots, grijze vlecht, groene mantel, lange boog
function mechteld(ctx, houding, beeld) {
  const huid = '#e6cbb0';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.8 : 0;
  const pas = vecht ? 1.3 : [0, 1.4, 0, -1.4][beeld];
  const wapper = vecht ? 0 : [0, 1.2, 0, -1.2][beeld];
  const mx = 13;
  const groen = '#3f6b3a';
  roodMantel(ctx, mx, wip, wapper, { top: 16.8, b: 4.4, len: 31 });
  benen(ctx, mx, wip, pas, { top: 28, b: 2.8, sp: 2, been: ['#3a2f22', '#44372a'], laars: '#2b2018', laarsH: 6 });
  // lange groene mantel tot de knie
  vlak(ctx, [[mx - 4.6, 17 + wip], [mx + 4.6, 17 + wip], [mx + 5.8, 30.6 + wip], [mx - 6, 30.6 + wip]], groen);
  blok(ctx, mx - 5.8, 18 + wip, 3, 12.4, 'rgba(0,0,0,0.22)');
  vlak(ctx, [[mx + 2, 17.4 + wip], [mx + 4.6, 17 + wip], [mx + 5.8, 30.6 + wip], [mx + 2.8, 30.6 + wip]], 'rgba(255,255,255,0.10)');
  lijn(ctx, mx - 6, 30.4 + wip, mx + 5.8, 30.4 + wip, '#2c4d29', 0.9);
  blok(ctx, mx - 4.4, 24.2 + wip, 8.8, 1, '#3a2a1a');
  // windkrul op de schouder
  ctx.strokeStyle = '#cfe3b6'; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.arc(mx - 3, 21.4 + wip, 1.5, 0.3, Math.PI * 1.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx - 3, 21.4 + wip, 0.7, 0.3, Math.PI * 1.8); ctx.stroke();
  // capuchon op de schouders, rood koord
  vlak(ctx, [[mx - 5.4, 18.8 + wip], [mx - 3, 15.4 + wip], [mx + 3, 15.4 + wip], [mx + 5.4, 18.8 + wip], [mx + 3.6, 20 + wip], [mx - 3.6, 20 + wip]], tint(groen, -0.14));
  lijn(ctx, mx - 2.4, 18.6 + wip, mx + 2.4, 18.6 + wip, ROOD, 0.7);
  ovaal(ctx, mx, 19.3 + wip, 0.7, 0.7, ROOD);
  ovaal(ctx, mx - 5, 18.8 + wip, 1.8, 1.7, tint(groen, -0.2));
  ovaal(ctx, mx + 5, 18.8 + wip, 1.8, 1.7, tint(groen, 0.04));
  // hoofd: grijs haar met wind, vlecht over de rechterschouder
  const hx = mx + 0.2, hy = 11.2 + wip;
  hals(ctx, hx, hy, huid);
  ovaal(ctx, hx - 0.4, hy - 0.4, 4.6, 4.9, '#8c8c8f');
  for (const [dy, l] of [[-2, 3], [0, 4], [2, 3.4]]) lijn(ctx, hx - 4, hy + dy, hx - 4 - l, hy + dy - 0.6 + wapper * 0.2, '#a4a4a6', 0.7);
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'streng', holte: true, brauwKleur: '#7a7a7c' }, 3.5, 4.1);
  ovaal(ctx, hx, hy - 3.3, 4.0, 1.9, '#a2a2a4');
  ovaal(ctx, hx + 1.6, hy - 3.6, 1.8, 1, '#bcbcbe');
  for (let i = 0; i < 7; i++) ovaal(ctx, hx + 4 + Math.sin(i * 0.8) * 0.5, hy + 2 + i * 2.1, 1.2, 1.3, i % 2 ? '#8a8a8c' : '#a9a9ab');
  ovaal(ctx, hx + 4, hy + 16.4, 1.1, 0.9, ROOD);
  // de lange boog
  const boog = (cx, top, bodem, bul, trek) => {
    const mid = (top + bodem) / 2;
    ctx.strokeStyle = '#7a5532'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, top); ctx.quadraticCurveTo(cx + bul * 2, mid, cx, bodem); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(cx + 0.3, top); ctx.quadraticCurveTo(cx + bul * 2 + 0.3, mid, cx + 0.3, bodem); ctx.stroke();
    ctx.lineCap = 'butt';
    lijn(ctx, cx, top, cx - trek, mid, '#efe8d4', 0.45);
    lijn(ctx, cx - trek, mid, cx, bodem, '#efe8d4', 0.45);
    return [cx + bul, mid];
  };
  if (houding === 'lopen') {
    const [gx, gy] = boog(mx + 7.4, 3 + wip, 31 + wip, 2.6, 0);
    arm(ctx, mx + 5, 19 + wip, gx - 0.2, gy, tint(groen, -0.05));
    hand(ctx, gx, gy, huid, 1.5);
    hand(ctx, mx - 3.6, 24.8 + wip, huid, 1.4);
  } else if (houding === 'hoog') {
    // pees naar het oog getrokken, pijl klaar
    lijn(ctx, mx + 1.2, 19, mx + 19, 19, '#d9c9a0', 0.8);
    vlak(ctx, [[mx + 20.6, 19], [mx + 18.4, 17.9], [mx + 18.4, 20.1]], '#dfe3e8');
    vlak(ctx, [[mx + 1.2, 19], [mx + 3, 17.8], [mx + 3, 20.2]], '#b22a22');
    const [gx, gy] = boog(mx + 11.5, 7, 31, 2.6, 10.3);
    arm(ctx, mx + 5, 18.8, gx - 0.4, gy + 0.2, tint(groen, -0.05));
    hand(ctx, gx, gy, huid, 1.5);
    arm(ctx, mx - 5, 18.8, mx + 0.6, 19.6, tint(groen, -0.2));
    hand(ctx, mx + 1.2, 19.4, huid, 1.4);
  } else {
    // losgelaten: de pees recht, de hand springt terug
    const [gx, gy] = boog(mx + 11.5, 7, 31, 2.6, 0);
    arm(ctx, mx + 5, 18.8, gx - 0.4, gy + 0.2, tint(groen, -0.05));
    hand(ctx, gx, gy, huid, 1.5);
    arm(ctx, mx - 5, 18.8, mx - 1.4, 20.4, tint(groen, -0.2));
    hand(ctx, mx - 1.2, 20.4, huid, 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(mx + 17, 17.6); ctx.lineTo(mx + 22, 17.6); ctx.moveTo(mx + 17, 20.4); ctx.lineTo(mx + 23, 20.4); ctx.stroke();
  }
}

// ---------- Hademar: breed, grijs harnas, leren smidsschort, zware strijdhamer
function hademar(ctx, houding, beeld) {
  const huid = '#d8a688';
  const staal = '#8f959e', staalD = '#6b7078', leer = '#3a281a', handschoen = '#9aa0aa';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.9 : 0;
  const pas = vecht ? 1.8 : [0, 1.7, 0, -1.7][beeld];
  const wapper = vecht ? 0 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  roodMantel(ctx, mx, wip, wapper, { top: 17.5, b: 6, len: 28.6 });
  benen(ctx, mx, wip, pas, { top: 26.4, b: 3.8, sp: 2.9, been: [staalD, staal], laars: '#44474d', laarsH: 4 });
  vlak(ctx, [[mx - 6.2, 18 + wip], [mx + 6.2, 18 + wip], [mx + 6.8, 25 + wip], [mx + 5.6, 28.2 + wip], [mx - 5.6, 28.2 + wip], [mx - 6.8, 25 + wip]], staal);
  blok(ctx, mx - 6.6, 18.6 + wip, 3.2, 9.4, 'rgba(0,0,0,0.22)');
  blok(ctx, mx + 4.4, 18.6 + wip, 2, 9.4, 'rgba(255,255,255,0.14)');
  lijn(ctx, mx, 18.4 + wip, mx, 23 + wip, 'rgba(0,0,0,0.25)', 0.5);
  vlak(ctx, [[mx - 4, 22.4 + wip], [mx + 4, 22.4 + wip], [mx + 5.4, 28.8 + wip], [mx - 5.4, 28.8 + wip]], leer);
  vlak(ctx, [[mx + 0.6, 22.4 + wip], [mx + 4, 22.4 + wip], [mx + 5.4, 28.8 + wip], [mx + 1, 28.8 + wip]], 'rgba(255,255,255,0.08)');
  blok(ctx, mx - 4.2, 22.2 + wip, 8.4, 1.1, '#241810');
  blok(ctx, mx + 0.6, 24.6 + wip, 2.8, 2.8, ROOD);
  lijn(ctx, mx + 0.6, 26 + wip, mx + 3.4, 26 + wip, 'rgba(0,0,0,0.35)', 0.4);
  lijn(ctx, mx + 2, 24.6 + wip, mx + 2, 27.4 + wip, 'rgba(0,0,0,0.35)', 0.4);
  for (const [dx, dy] of [[-3, 19.8], [3, 19.8], [-3, 21.2], [3, 21.2]]) ovaal(ctx, mx + dx, dy + wip, 0.35, 0.35, 'rgba(255,255,255,0.55)');
  for (const s of [-1, 1]) {
    ovaal(ctx, mx + s * 6.2, 19.4 + wip, 3.4, 2.9, s < 0 ? staalD : staal);
    lijn(ctx, mx + s * 6.2 - 2.4, 20.8 + wip, mx + s * 6.2 + 2.4, 20.8 + wip, 'rgba(0,0,0,0.3)', 0.5);
    ovaal(ctx, mx + s * 6.2 + 0.8, 18.6 + wip, 1.4, 0.8, 'rgba(255,255,255,0.3)');
  }
  const hx = mx + 0.3, hy = 11.8 + wip;
  lichtBlok(ctx, hx - 2, hy + 3, 4, 2.6, tint(huid, -0.12), 0.15);
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'lach', ooglid: true, brauwKleur: '#6a6a6a' }, 4.0, 4.2);
  ovaal(ctx, hx - 0.1, hy - 3.2, 4.3, 1.7, '#8a8a8a');
  ovaal(ctx, hx + 1.6, hy - 3.4, 2, 0.9, '#a6a6a6');
  ovaal(ctx, hx - 3.8, hy + 0.9, 1.3, 2.6, '#8c8c8c');
  ovaal(ctx, hx + 3.9, hy + 0.9, 1.3, 2.6, '#a0a0a0');
  ovaal(ctx, hx + 0.1, hy + 3.6, 3.4, 1.4, '#9a9a9a');
  lijn(ctx, hx - 0.8, hy + 2.9, hx + 1, hy + 2.7, '#7a3a30', 0.5);
  const hamer = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 3, y1 - dy * 3, x2, y2, '#6b4a2b', 1.3);
    const c = [x2 + dx * 0.8, y2 + dy * 0.8];
    const P = (a, b) => [c[0] + nx * a + dx * b, c[1] + ny * a + dy * b];
    vlak(ctx, [P(4.2, -2.2), P(4.2, 2.2), P(-1.2, 2.2), P(-1.2, -2.2)], staal);
    vlak(ctx, [P(4.2, -2.2), P(4.2, 2.2), P(3, 2.2), P(3, -2.2)], 'rgba(255,255,255,0.2)');
    vlak(ctx, [P(-1.2, 2), P(-1.2, -2), P(-5.6, 0)], staalD);
    lijn(ctx, P(1, -2.2)[0], P(1, -2.2)[1], P(1, 2.2)[0], P(1, 2.2)[1], 'rgba(0,0,0,0.3)', 0.5);
  };
  if (houding === 'lopen') {
    hamer(mx - 7.4, 30, mx - 7.8, 3 + wip);
    arm(ctx, mx - 6.4, 20 + wip, mx - 7.4, 21.6 + wip, staal, 3);
    hand(ctx, mx - 7.4, 22 + wip, handschoen, 2);
    hand(ctx, mx + 5.8, 25.2 + wip, handschoen, 1.9);
  } else if (houding === 'hoog') {
    hamer(mx - 0.5, 25, mx - 10, 2);
    arm(ctx, mx + 6.4, 20, mx - 0.6, 23.2, staal, 3);
    hand(ctx, mx - 0.8, 23.4, handschoen, 2);
    arm(ctx, mx - 6.4, 20, mx - 4.2, 16.2, staal, 3);
    hand(ctx, mx - 4.2, 16, handschoen, 2);
  } else {
    hamer(mx - 1, 20, mx + 14.4, 27.4);
    arm(ctx, mx - 6.4, 20, mx - 1, 21.2, staal, 3);
    hand(ctx, mx - 0.6, 21.2, handschoen, 2);
    arm(ctx, mx + 6.4, 20, mx + 5.4, 22.8, staal, 3);
    hand(ctx, mx + 5.4, 23, handschoen, 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 2, 17, 15, -0.9, 0.9); ctx.stroke();
  }
}

// ---------- Brandt: pezig, groene kap met rode veer, vachtmantel, jachtspies
function brandt(ctx, houding, beeld) {
  const huid = '#c79f7d';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.8 : 0;
  const pas = vecht ? 1.8 : [0, 1.8, 0, -1.8][beeld];
  const wapper = vecht ? 0 : [0, 1.3, 0, -1.3][beeld];
  const mx = 13;
  const kap = '#2f4a2a', vacht = '#5a493a', vachtD = '#3b2f25';
  const lees = houding === 'slag' ? 1.6 : 1;
  roodMantel(ctx, mx, wip, wapper, { top: 17.5, b: 5, len: 29.5 });
  benen(ctx, mx, wip, pas, { top: 26, b: 2.6, sp: 2.2, been: ['#3a3926', '#46442e'], laars: '#2a2218', laarsH: 5 });
  // wambuis en vachtmantel
  lichtBlok(ctx, mx - 3.8 + lees * 0.3, 17.8 + wip, 7.6, 9, kap, 0.22);
  blok(ctx, mx - 3.9, 24.2 + wip, 7.8, 1, '#2a1a0e');
  vlak(ctx, [[mx - 6.8, 17.6 + wip], [mx + 6.8, 17.6 + wip], [mx + 7.4, 25 + wip], [mx - 7.4, 25 + wip]], vachtD);
  for (let i = 0; i < 9; i++) ovaal(ctx, mx - 6.8 + i * 1.7, 18.6 + wip + (i % 2) * 0.8, 1.7, 2.3, i % 3 ? vacht : vachtD);
  for (let i = 0; i < 8; i++) vlak(ctx, [[mx - 7 + i * 1.8, 24.6 + wip], [mx - 6 + i * 1.8, 27.4 + wip + (i % 2) * 0.9], [mx - 5 + i * 1.8, 24.6 + wip]], i % 2 ? vacht : vachtD);
  blok(ctx, mx - 7.4, 19 + wip, 3, 6, 'rgba(0,0,0,0.2)');
  blok(ctx, mx + 4.6, 19 + wip, 2.4, 6, 'rgba(255,255,255,0.08)');
  // kap, gezicht, rode veer
  const hx = mx + 0.6 + lees * 0.5, hy = 12 + wip;
  ovaal(ctx, hx, hy - 0.4, 5.1, 5.3, kap);
  vlak(ctx, [[hx - 4, hy - 3], [hx - 1, hy - 8.4], [hx + 3, hy - 3.6]], kap);
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'streng', holte: true, litteken: true, stoppels: true, brauwKleur: '#2a2018' }, 3.3, 4.1);
  ovaal(ctx, hx, hy - 3.3, 4.2, 1.8, kap);
  ovaal(ctx, hx - 4, hy + 0.6, 1.5, 3.7, tint(kap, -0.15));
  ovaal(ctx, hx + 4, hy + 0.6, 1.4, 3.7, tint(kap, 0.04));
  vlak(ctx, [[hx + 1.2, hy - 4.6], [hx + 5.4, hy - 9.4 + wapper * 0.2], [hx + 4.6, hy - 5.4], [hx + 2.6, hy - 3.8]], ROOD);
  lijn(ctx, hx + 1.4, hy - 4.4, hx + 5, hy - 9, 'rgba(0,0,0,0.3)', 0.4);
  const spies = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 3, y1 - dy * 3, x2, y2, '#6b4a2b', 1.2);
    const P = (a, b) => [x2 + nx * a + dx * b, y2 + ny * a + dy * b];
    vlak(ctx, [P(0, 5.4), P(1.7, 1.6), P(0, -0.4), P(-1.7, 1.6)], '#e1e5ea');
    lijn(ctx, P(0, 5.2)[0], P(0, 5.2)[1], P(0, 0)[0], P(0, 0)[1], 'rgba(120,130,140,0.7)', 0.4);
    lijn(ctx, P(-2.8, -0.4)[0], P(-2.8, -0.4)[1], P(2.8, -0.4)[0], P(2.8, -0.4)[1], '#7a5532', 1);   // dwarsstuk
  };
  if (houding === 'lopen') {
    spies(mx + 4.8, 30, mx + 8.2, 1.6 + wip);
    arm(ctx, mx + 5.2, 19.4 + wip, mx + 5.6, 23 + wip, kap, 2.4);
    hand(ctx, mx + 5.6, 23.4 + wip, huid, 1.5);
    hand(ctx, mx - 4.4, 25.2 + wip, huid, 1.4);
  } else if (houding === 'hoog') {
    spies(mx - 1, 25, mx + 10.4, 8);
    arm(ctx, mx + 5.2, 19.6, mx + 3.6, 22.6, kap, 2.4);
    hand(ctx, mx + 3.4, 22.8, huid, 1.5);
    arm(ctx, mx - 4.6, 19.6, mx - 1.6, 23.8, kap, 2.4);
    hand(ctx, mx - 1.6, 24, huid, 1.4);
  } else {
    spies(mx - 4, 22.4, mx + 19.4, 20.4);
    arm(ctx, mx + 5, 19.6, mx + 5.6, 22.6, kap, 2.4);
    hand(ctx, mx + 5.8, 22.4, huid, 1.5);
    arm(ctx, mx - 4.6, 19.6, mx - 1.2, 22.8, kap, 2.4);
    hand(ctx, mx - 1, 22.8, huid, 1.4);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(mx + 8, 18); ctx.lineTo(mx + 14, 17.2); ctx.moveTo(mx + 8, 24); ctx.lineTo(mx + 14, 23); ctx.stroke();
  }
}

// ---------- Aleid: rechtop, helm met hoge kuif, wit tabbaard met rood, torenschild en slagzwaard
function aleid(ctx, houding, beeld) {
  const huid = '#e1c0a0';
  const staal = '#c3c8d0', staalD = '#9aa0aa', wit = '#ece8de';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.7 : 0;
  const pas = vecht ? 1.6 : [0, 1.6, 0, -1.6][beeld];
  const wapper = vecht ? 0 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  roodMantel(ctx, mx, wip, wapper, { top: 16.8, b: 4.6, len: 30 });
  benen(ctx, mx, wip, pas, { top: 28, b: 3, sp: 2.2, been: [staalD, staal], laars: '#4a4d54', laarsH: 5 });
  // wit tabbaard met rode rand en een rode Y
  vlak(ctx, [[mx - 4.8, 17 + wip], [mx + 4.8, 17 + wip], [mx + 5.2, 30 + wip], [mx - 5.2, 30 + wip]], wit);
  blok(ctx, mx - 5, 18 + wip, 2.6, 12, 'rgba(0,0,0,0.14)');
  blok(ctx, mx + 3.4, 18 + wip, 1.8, 12, 'rgba(255,255,255,0.25)');
  lijn(ctx, mx - 4.8, 17.4 + wip, mx - 5.2, 30 + wip, ROOD, 0.9);
  lijn(ctx, mx + 4.8, 17.4 + wip, mx + 5.2, 30 + wip, ROOD, 0.9);
  lijn(ctx, mx - 5.2, 29.8 + wip, mx + 5.2, 29.8 + wip, ROOD, 1);
  lijn(ctx, mx, 22 + wip, mx, 29.6 + wip, ROOD, 1.5);
  lijn(ctx, mx, 22 + wip, mx - 3.4, 18 + wip, ROOD, 1.2);
  lijn(ctx, mx, 22 + wip, mx + 3.4, 18 + wip, ROOD, 1.2);
  blok(ctx, mx - 4.8, 24.4 + wip, 9.6, 0.9, '#4a3a28');
  // staal om de nek en schouders
  vlak(ctx, [[mx - 4.4, 17.4 + wip], [mx + 4.4, 17.4 + wip], [mx + 3.2, 19.2 + wip], [mx - 3.2, 19.2 + wip]], staal);
  for (const s of [-1, 1]) {
    ovaal(ctx, mx + s * 5.4, 18.9 + wip, 2.8, 2.4, s < 0 ? staalD : staal);
    ovaal(ctx, mx + s * 5.4 + 0.6, 18.2 + wip, 1.1, 0.6, 'rgba(255,255,255,0.45)');
    lijn(ctx, mx + s * 5.4 - 2, 20 + wip, mx + s * 5.4 + 2, 20 + wip, 'rgba(0,0,0,0.25)', 0.5);
  }
  const hx = mx + 0.3, hy = 11 + wip;
  lichtBlok(ctx, hx - 1.4, hy + 3.2, 2.8, 2.2, tint(huid, -0.1), 0.15);
  gezicht(ctx, hx, hy, { huid, brauw: 'recht', mond: 'streng', brauwKleur: '#3a2e24' }, 3.5, 4);
  // helm met hoge kuif
  ovaal(ctx, hx, hy - 2.2, 4.6, 3.1, staal);
  blok(ctx, hx - 4.6, hy - 2.6, 9.2, 0.9, staalD);
  blok(ctx, hx - 4.6, hy - 2.6, 3, 1.1, 'rgba(0,0,0,0.2)');
  lijn(ctx, hx + 0.2, hy - 2.6, hx + 0.2, hy + 1.4, staalD, 0.7);    // neusbeschermer
  vlak(ctx, [[hx - 3.8, hy - 4.2], [hx - 1.6, hy - 9.8], [hx + 1.4, hy - 10.6], [hx + 3.2, hy - 4.6]], staal);
  vlak(ctx, [[hx + 0.4, hy - 10.2], [hx + 1.4, hy - 10.6], [hx + 3.2, hy - 4.6], [hx + 1.2, hy - 4.8]], 'rgba(255,255,255,0.3)');
  vlak(ctx, [[hx - 3.8, hy - 4.2], [hx - 1.6, hy - 9.8], [hx - 0.4, hy - 9.8], [hx - 1.4, hy - 4.4]], 'rgba(0,0,0,0.22)');
  // torenschild links
  const schild = (sx, sy, dy) => {
    const P = [[sx - 3.8, sy - 6.2], [sx + 3.8, sy - 6.2], [sx + 3.8, sy + 3.4], [sx, sy + 6.6 + dy], [sx - 3.8, sy + 3.4]];
    vlak(ctx, P, '#3a3a40');
    vlak(ctx, [[sx - 3.2, sy - 5.6], [sx + 3.2, sy - 5.6], [sx + 3.2, sy + 3.1], [sx, sy + 5.8 + dy], [sx - 3.2, sy + 3.1]], wit);
    vlak(ctx, [[sx - 3.2, sy - 5.6], [sx - 1.4, sy - 5.6], [sx - 1.4, sy + 4.4], [sx - 3.2, sy + 3.1]], 'rgba(0,0,0,0.12)');
    lijn(ctx, sx - 3.2, sy - 5.6, sx + 3.2, sy - 5.6, ROOD, 0.9);
    lijn(ctx, sx, sy - 5.6, sx, sy + 5, ROOD, 1.4);
    lijn(ctx, sx - 3, sy - 1.2, sx + 3, sy - 1.2, ROOD, 1.1);
    ovaal(ctx, sx, sy - 1.2, 1, 1, staal);
  };
  const zwaard = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1, y1, x2, y2, '#e6e9ee', 1.6);
    lijn(ctx, x1, y1, x2, y2, 'rgba(255,255,255,0.7)', 0.5);
    lijn(ctx, x1 - nx * 2.5, y1 - ny * 2.5, x1 + nx * 2.5, y1 + ny * 2.5, '#e3c04a', 1.2);
    lijn(ctx, x1, y1, x1 - dx * 3, y1 - dy * 3, '#5a3d22', 1.4);
    ovaal(ctx, x1 - dx * 3.4, y1 - dy * 3.4, 0.8, 0.8, '#e3c04a');
  };
  if (houding === 'lopen') {
    schild(mx - 6.8, 23.2 + wip, 0);
    hand(ctx, mx - 4.6, 24 + wip, staalD, 1.6);
    zwaard(mx + 6, 22 + wip, mx + 9.6, 5 + wip);
    arm(ctx, mx + 5.4, 19.6 + wip, mx + 6, 22 + wip, staal, 2.6);
    hand(ctx, mx + 6, 22.4 + wip, staalD, 1.7);
  } else if (houding === 'hoog') {
    schild(mx - 5.6, 21.6, 0);
    hand(ctx, mx - 4, 22.4, staalD, 1.6);
    zwaard(mx + 5, 15.4, mx + 7.4, -3);
    arm(ctx, mx + 5.4, 19.6, mx + 5, 15.8, staal, 2.6);
    hand(ctx, mx + 5, 15.6, staalD, 1.7);
  } else {
    schild(mx - 4.4, 22, 0);
    hand(ctx, mx - 3.2, 22.6, staalD, 1.6);
    zwaard(mx + 5, 20, mx + 22.6, 25.6);
    arm(ctx, mx + 5.4, 19.6, mx + 5.2, 20.4, staal, 2.6);
    hand(ctx, mx + 5.4, 20.4, staalD, 1.7);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 4, 17, 15, -1.2, 0.4); ctx.stroke();
  }
}

// ---------- Winkelhelden (0.156.0, Store): Odila, Dirk en Morwen. Naar de Gemini-beelden van Karel.
// Zuster Odila: lang crèmekleurig habijt, witte kap, leren tas, een koperen lantaarn die gloeit.
function odila(ctx, houding, beeld) {
  const huid = '#ecc9b0';
  const room = '#e6d8bc', roomD = '#c9b893', roomL = '#f4ead4', kap = '#f6f0e2';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.6 : 0;
  const pas = vecht ? 0.8 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  // sluier op de rug
  vlak(ctx, [[mx - 4.4, 10 + wip], [mx + 3, 10 + wip], [mx + 1.4, 26 + wip], [mx - 6.4, 25 + wip]], roomD);
  // schoenen onder het habijt
  ovaal(ctx, mx - 2 - pas * 0.6, 33.4, 1.8, 0.9, '#6b5038');
  ovaal(ctx, mx + 2 + pas * 0.6, 33.4, 1.8, 0.9, '#7a5c40');
  // habijt tot de voeten, breed onderaan
  vlak(ctx, [[mx - 4.6, 16.6 + wip], [mx + 4.6, 16.6 + wip], [mx + 6.6, 33], [mx - 6.8, 33]], room);
  vlak(ctx, [[mx - 4.6, 16.6 + wip], [mx - 2.2, 16.6 + wip], [mx - 3.6, 33], [mx - 6.8, 33]], 'rgba(0,0,0,0.13)');
  vlak(ctx, [[mx + 2.6, 16.8 + wip], [mx + 4.6, 16.6 + wip], [mx + 6.6, 33], [mx + 4, 33]], 'rgba(255,255,255,0.18)');
  for (const dx of [-2.6, 0.4, 3]) lijn(ctx, mx + dx * 0.7, 25 + wip, mx + dx, 32.6, 'rgba(120,96,60,0.35)', 0.4);
  // koord om het middel in teamkleur
  lijn(ctx, mx - 4.9, 24 + wip, mx + 5.1, 24 + wip, ROOD, 0.9);
  lijn(ctx, mx - 1.4, 24 + wip, mx - 2, 28.4 + wip, ROOD, 0.6);
  // leren tas met verband, riem schuin over de borst
  lijn(ctx, mx + 4.2, 17.4 + wip, mx - 3.4, 24.6 + wip, '#6b4528', 0.9);
  vlak(ctx, [[mx - 6, 23.4 + wip], [mx - 1.6, 23.4 + wip], [mx - 1.8, 27.6 + wip], [mx - 5.8, 27.6 + wip]], '#7a4e2c');
  blok(ctx, mx - 6, 23.4 + wip, 4.4, 1.3, '#5c3a20');
  blok(ctx, mx - 5.4, 25.6 + wip, 3.2, 0.8, '#efe6d2');
  // brede witte kraag (scapulier) over de schouders
  vlak(ctx, [[mx - 5.6, 18.2 + wip], [mx - 3, 15.2 + wip], [mx + 3, 15.2 + wip], [mx + 5.6, 18.2 + wip], [mx + 2.6, 20.6 + wip], [mx - 2.6, 20.6 + wip]], kap);
  vlak(ctx, [[mx - 5.6, 18.2 + wip], [mx - 3, 15.2 + wip], [mx - 1.4, 15.2 + wip], [mx - 2.6, 20.6 + wip]], 'rgba(0,0,0,0.08)');
  // klein lantaarntje als speld
  blok(ctx, mx - 0.5, 18.2 + wip, 1, 1.4, '#d8b24a');
  // hoofd met witte kap
  const hx = mx + 0.2, hy = 11.4 + wip;
  hals(ctx, hx, hy, huid);
  ovaal(ctx, hx, hy - 0.2, 4.9, 5.3, kap);
  ovaal(ctx, hx - 1.8, hy + 0.4, 2.6, 4.6, 'rgba(0,0,0,0.08)');
  gezicht(ctx, hx + 0.2, hy + 0.4, { huid, brauw: 'bezorgd', mond: 'lach', brauwKleur: '#8a7a6a' }, 3.1, 3.5);
  ovaal(ctx, hx - 1.7, hy + 1.6, 0.8, 0.6, 'rgba(220,110,100,0.35)');
  ovaal(ctx, hx + 2.1, hy + 1.6, 0.8, 0.6, 'rgba(220,110,100,0.35)');
  blok(ctx, hx - 3.4, hy - 3.6, 7, 1.3, roomL);
  lijn(ctx, hx - 3.3, hy - 2.2, hx - 3.9, hy, '#a6a6a6', 0.5);
  // de lantaarn
  const lantaarn = (x, y, groot) => {
    const r = groot ? 1.3 : 1;
    const g = ctx.createRadialGradient(x, y + 2.4, 0.3, x, y + 2.4, 7 * r);
    g.addColorStop(0, 'rgba(255,226,140,0.75)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y + 2.4, 7 * r, 0, Math.PI * 2); ctx.fill();
    lijn(ctx, x, y - 1, x, y + 0.4, '#8a6a2a', 0.6);
    vlak(ctx, [[x - 1.6 * r, y + 0.6], [x + 1.6 * r, y + 0.6], [x + 1.9 * r, y + 4.6 * r], [x - 1.9 * r, y + 4.6 * r]], '#a87d2c');
    blok(ctx, x - 1.2 * r, y + 1.2, 2.4 * r, 3 * r, '#ffe7a0');
    blok(ctx, x - 0.2, y + 1.2, 0.4, 3 * r, 'rgba(120,80,20,0.5)');
    blok(ctx, x - 2 * r, y + 4.4 * r, 4 * r, 0.8, '#7a5a1e');
  };
  if (houding === 'lopen') {
    arm(ctx, mx + 4.6, 18.6 + wip, mx + 6.8, 22.6 + wip, room, 2.6);
    hand(ctx, mx + 6.9, 22.8 + wip, huid, 1.3);
    lantaarn(mx + 6.9, 22.4 + wip, false);
    arm(ctx, mx - 4.6, 18.6 + wip, mx - 5.4, 23 + wip, roomD, 2.6);
  } else if (houding === 'hoog') {
    arm(ctx, mx + 4.4, 18.4, mx + 6.6, 9.6, room, 2.6);
    hand(ctx, mx + 6.6, 9.4, huid, 1.3);
    lantaarn(mx + 6.6, 9, true);
    arm(ctx, mx - 4.6, 18.6, mx - 5.6, 22.4, roomD, 2.6);
  } else {
    arm(ctx, mx + 4.4, 18.4, mx + 9, 17.6, room, 2.6);
    hand(ctx, mx + 9.2, 17.6, huid, 1.3);
    lantaarn(mx + 9.4, 17.2, true);
    arm(ctx, mx - 4.6, 18.6, mx - 5.6, 22.4, roomD, 2.6);
  }
}

// Morwen Silverwake: lange nachtblauwe jurk met wijde mouwen en zilveren maantjes,
// lang zilverwit haar, een zilveren diadeem en een bleke staf met een gloeiende maansteen.
function morwen(ctx, houding, beeld) {
  const huid = '#e8d6cc';
  const blauw = '#1f2a4a', blauwD = '#151d36', blauwL = '#33426e', zilver = '#d9dde6', haar = '#e6e6ea';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.6 : 0;
  const zwier = vecht ? 0 : [0, 0.9, 0, -0.9][beeld];
  const mx = 13;
  // lang haar op de rug
  vlak(ctx, [[mx - 4.2, 9 + wip], [mx + 2.2, 9 + wip], [mx + 1, 25 + wip], [mx - 5.6 - zwier * 0.4, 24.6 + wip]], haar);
  vlak(ctx, [[mx - 4.2, 9 + wip], [mx - 2, 9 + wip], [mx - 3.4, 24.8 + wip], [mx - 5.6 - zwier * 0.4, 24.6 + wip]], 'rgba(120,120,140,0.35)');
  // jurk tot de grond
  vlak(ctx, [[mx - 4, 16.6 + wip], [mx + 4, 16.6 + wip], [mx + 6 + zwier * 0.5, 33.4], [mx - 6.6 + zwier * 0.5, 33.4]], blauw);
  vlak(ctx, [[mx - 4, 16.6 + wip], [mx - 1.8, 16.6 + wip], [mx - 3.4 + zwier * 0.5, 33.4], [mx - 6.6 + zwier * 0.5, 33.4]], blauwD);
  vlak(ctx, [[mx + 2.2, 16.8 + wip], [mx + 4, 16.6 + wip], [mx + 6 + zwier * 0.5, 33.4], [mx + 3.4 + zwier * 0.5, 33.4]], blauwL);
  // zilveren maantjes op de jurk
  ctx.strokeStyle = zilver; ctx.lineWidth = 0.45;
  for (const [dx, dy] of [[-3.4, 28], [0.6, 30.6], [3.6, 27], [-1.4, 24.4], [2.4, 22.4]]) { ctx.beginPath(); ctx.arc(mx + dx, dy + wip, 0.8, 0.6, Math.PI + 0.9); ctx.stroke(); }
  // sjerp in teamkleur
  lijn(ctx, mx - 4.2, 22.6 + wip, mx + 4.2, 22.6 + wip, ROOD, 0.9);
  // V-hals en schouders
  vlak(ctx, [[mx - 2, 16.8 + wip], [mx + 2, 16.8 + wip], [mx, 19.4 + wip]], tint(huid, -0.05));
  // hoofd: bleek, smal, zilveren diadeem met maansikkel
  const hx = mx + 0.2, hy = 11.2 + wip;
  hals(ctx, hx, hy, huid);
  ovaal(ctx, hx - 0.4, hy - 0.6, 4.3, 4.8, haar);
  gezicht(ctx, hx, hy + 0.2, { huid, brauw: 'recht', mond: 'streng', ooglid: true, holte: true, brauwKleur: '#9a9aa6' }, 3, 3.7);
  ovaal(ctx, hx, hy - 3.4, 3.8, 1.6, haar);
  lijn(ctx, hx - 3.4, hy - 2.6, hx + 3.4, hy - 2.6, zilver, 0.6);
  ctx.strokeStyle = '#f4f6fb'; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(hx, hy - 3.4, 0.9, 0.5, Math.PI + 0.5); ctx.stroke();
  // wijde mouwen
  const mouw = (ax, ay, bx, by, kleur) => {
    lijn(ctx, ax, ay, bx, by, kleur, 3);
    vlak(ctx, [[bx - 1.8, by - 0.6], [bx + 1.8, by - 0.6], [bx + 2.4, by + 3.4], [bx - 2.2, by + 3.6]], kleur);
    ovaal(ctx, bx + 0.6, by + 2.4, 0.5, 0.5, zilver);
  };
  // de staf met maansteen
  const staf = (x1, y1, x2, y2, gloed) => {
    lijn(ctx, x1, y1, x2, y2, '#d9c8a8', 1);
    lijn(ctx, x1, y1, x2, y2, 'rgba(255,255,255,0.35)', 0.35);
    const g = ctx.createRadialGradient(x2, y2, 0.2, x2, y2, gloed);
    g.addColorStop(0, 'rgba(235,242,255,0.95)'); g.addColorStop(0.4, 'rgba(190,210,255,0.5)'); g.addColorStop(1, 'rgba(170,190,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x2, y2, gloed, 0, Math.PI * 2); ctx.fill();
    ovaal(ctx, x2, y2, 1.1, 1.1, '#f4f7ff');
  };
  if (houding === 'lopen') {
    staf(mx + 6.4, 33, mx + 7.6, 6 + wip, 3);
    mouw(mx + 4, 18.4 + wip, mx + 6.8, 20.6 + wip, blauwL);
    hand(ctx, mx + 7, 20 + wip, huid, 1.2);
    mouw(mx - 4, 18.4 + wip, mx - 5.6, 22.4 + wip, blauwD);
  } else if (houding === 'hoog') {
    staf(mx + 4.6, 30, mx + 8.6, 1.6, 5);
    mouw(mx + 4, 18.4, mx + 7, 12.6, blauwL);
    hand(ctx, mx + 7.2, 12.2, huid, 1.2);
    mouw(mx - 4, 18.4, mx - 5.6, 22.4, blauwD);
  } else {
    staf(mx + 2, 26, mx + 15, 12.4, 5.5);
    mouw(mx + 4, 18.4, mx + 8.6, 17, blauwL);
    hand(ctx, mx + 8.8, 16.8, huid, 1.2);
    mouw(mx - 4, 18.4, mx - 5.6, 22.4, blauwD);
    ctx.strokeStyle = 'rgba(225,235,255,0.6)'; ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.arc(mx + 15, 12.4, 4, 0, Math.PI * 2); ctx.stroke();
  }
}

// Lysbet the Grey (0.159.0): slank, asblond haar strak naar achteren, houtskoolgrijs leer,
// een rood soldatenhemd half over één schouder, een dunne gebogen dolk.
function lysbet(ctx, houding, beeld) {
  const huid = '#e6cdb8';
  const grijs = '#45474c', grijsD = '#303236', grijsL = '#5c5f66', rood = '#9c2a22';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.7 : 0;
  const pas = vecht ? 1.8 : [0, 1.8, 0, -1.8][beeld];
  const mx = 13;
  benen(ctx, mx, wip, pas, { top: 26.4, b: 2.6, sp: 1.9, been: [grijsD, grijs], laars: '#5a4636', laarsH: 6 });
  // jas tot de heup
  vlak(ctx, [[mx - 4, 16.8 + wip], [mx + 4, 16.8 + wip], [mx + 4.6, 27.4 + wip], [mx - 4.6, 27.4 + wip]], grijs);
  blok(ctx, mx - 4.4, 17.6 + wip, 2.4, 9.6, 'rgba(0,0,0,0.2)');
  blok(ctx, mx + 2.8, 17.6 + wip, 1.4, 9.6, 'rgba(255,255,255,0.12)');
  lijn(ctx, mx, 17.2 + wip, mx, 27.2 + wip, grijsD, 0.6);
  // rood hemd schuin over de linkerschouder (de vermomming die ze bij zich draagt)
  vlak(ctx, [[mx - 4, 16.8 + wip], [mx - 0.6, 16.8 + wip], [mx + 4.4, 27.4 + wip], [mx + 0.4, 27.4 + wip], [mx - 4.4, 22 + wip]], rood);
  vlak(ctx, [[mx - 4, 16.8 + wip], [mx - 2.6, 16.8 + wip], [mx - 1.2, 22 + wip], [mx - 4.4, 22 + wip]], 'rgba(0,0,0,0.22)');
  blok(ctx, mx - 4.6, 24.6 + wip, 9.2, 0.9, '#2a2018');
  // teamkleur: een dun koord om de pols van de jas
  lijn(ctx, mx + 2, 24.6 + wip, mx + 4.6, 24.6 + wip, ROOD, 0.9);
  // hoge kraag, hoofd
  const hx = mx + 0.2, hy = 11.4 + wip;
  hals(ctx, hx, hy, huid);
  blok(ctx, hx - 2, hy + 3.4, 4, 2.2, grijsL);
  gezicht(ctx, hx, hy, { huid, brauw: 'recht', mond: 'lach', ooglid: true, brauwKleur: '#8a8478' }, 3.1, 3.8);
  ovaal(ctx, hx - 0.4, hy - 3, 3.8, 1.9, '#b9b3a4');
  ovaal(ctx, hx - 3.6, hy - 0.4, 1.8, 1.8, '#a8a294');
  lijn(ctx, hx - 3.4, hy - 2.6, hx + 3, hy - 3.4, 'rgba(255,255,255,0.25)', 0.5);
  // de dolk
  const dolk = (x1, y1, x2, y2) => {
    lijn(ctx, x1, y1, x2, y2, '#d9dde4', 1.1);
    lijn(ctx, x1, y1, x2, y2, 'rgba(255,255,255,0.6)', 0.35);
    const h = Math.atan2(y2 - y1, x2 - x1);
    lijn(ctx, x1 - Math.sin(h) * 1.4, y1 + Math.cos(h) * 1.4, x1 + Math.sin(h) * 1.4, y1 - Math.cos(h) * 1.4, '#7a5a30', 0.9);
  };
  if (houding === 'lopen') {
    arm(ctx, mx + 4, 18.6 + wip, mx + 5.4, 23.4 + wip, grijsL, 2.3);
    hand(ctx, mx + 5.6, 23.6 + wip, huid, 1.2);
    dolk(mx + 5.6, 23.6 + wip, mx + 7.4, 28.6 + wip);
    arm(ctx, mx - 4, 18.6 + wip, mx - 4.8, 23.4 + wip, grijsD, 2.3);
  } else if (houding === 'hoog') {
    arm(ctx, mx + 4, 18.4, mx + 5.6, 14.4, grijsL, 2.3);
    hand(ctx, mx + 5.8, 14.2, huid, 1.2);
    dolk(mx + 5.8, 14.2, mx + 4.6, 8.6);
    arm(ctx, mx - 4, 18.6, mx - 2, 21.6, grijsD, 2.3);
  } else {
    arm(ctx, mx + 4, 18.4, mx + 9.4, 20.4, grijsL, 2.3);
    hand(ctx, mx + 9.6, 20.4, huid, 1.2);
    dolk(mx + 9.6, 20.4, mx + 15.4, 21.8);
    arm(ctx, mx - 4, 18.6, mx - 2, 21.6, grijsD, 2.3);
  }
}

// Meester Hugo Delver (0.159.0): kort en heel breed, grote gevlochten bruine baard,
// gedeukte ijzeren kap met een kaarsstompje, leren buis, dikke handschoenen, houweel.
function hugo(ctx, houding, beeld) {
  const huid = '#d9a688';
  const leer = '#7a5634', leerD = '#5a3e24', broek = '#6e665a', baard = '#6b4426';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.8 : 0;
  const pas = vecht ? 1.6 : [0, 1.5, 0, -1.5][beeld];
  const mx = 13;
  benen(ctx, mx, wip, pas, { top: 27.4, b: 3.6, sp: 2.6, been: [tint(broek, -0.15), broek], laars: '#3e2c1c', laarsH: 4.4 });
  // brede romp
  vlak(ctx, [[mx - 6.4, 17.6 + wip], [mx + 6.4, 17.6 + wip], [mx + 6.8, 28 + wip], [mx - 6.8, 28 + wip]], leer);
  blok(ctx, mx - 6.6, 18.4 + wip, 3.2, 9.4, 'rgba(0,0,0,0.22)');
  blok(ctx, mx + 4.4, 18.4 + wip, 2, 9.4, 'rgba(255,255,255,0.12)');
  for (const [dx, dy] of [[-3, 21], [2, 25], [4, 20.4], [-1, 26]]) ovaal(ctx, mx + dx, dy + wip, 1.2, 0.8, 'rgba(60,40,20,0.35)');
  // riem met touw en stutten
  blok(ctx, mx - 6.8, 25.4 + wip, 13.6, 1.4, '#2e2016');
  blok(ctx, mx - 0.6, 25.3 + wip, 1.6, 1.6, '#b8b0a0');
  ctx.strokeStyle = '#c9a874'; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.ellipse(mx + 5.4, 27.6 + wip, 1.8, 1.4, 0, 0, Math.PI * 2); ctx.stroke();
  blok(ctx, mx - 6, 25.8 + wip, 1, 3.6, '#8a6a40');
  blok(ctx, mx - 4.6, 25.8 + wip, 1, 3.4, '#8a6a40');
  // teamkleur: sjaal om de nek
  vlak(ctx, [[mx - 4.2, 16.6 + wip], [mx + 4.2, 16.6 + wip], [mx + 3.4, 18.6 + wip], [mx - 3.4, 18.6 + wip]], ROOD);
  // hoofd met baard en kap
  const hx = mx + 0.2, hy = 11.4 + wip;
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'streng', ooglid: true, brauwKleur: '#5a3a20' }, 3.8, 4);
  ovaal(ctx, hx + 0.6, hy + 1.6, 1.3, 1.1, tint(huid, -0.1));
  vlak(ctx, [[hx - 3.8, hy + 1], [hx + 3.8, hy + 1], [hx + 3.4, hy + 5.6], [hx + 1, hy + 7.4], [hx - 1, hy + 7.4], [hx - 3.4, hy + 5.6]], baard);
  for (let i = 0; i < 4; i++) ovaal(ctx, hx, hy + 8.2 + i * 1.6, 1 - i * 0.12, 0.9, i % 2 ? tint(baard, -0.15) : baard);
  lijn(ctx, hx - 1, hy + 3.6, hx + 1.4, hy + 3.6, '#5a2e20', 0.5);
  ovaal(ctx, hx, hy - 2.6, 4.6, 2.6, '#4e4a46');
  blok(ctx, hx - 5, hy - 2.4, 10, 1.1, '#3a3632');
  ovaal(ctx, hx + 1.4, hy - 3.6, 1.2, 0.6, 'rgba(255,255,255,0.25)');
  blok(ctx, hx - 0.6, hy - 6.6, 1.2, 2.2, '#efe4c4');
  ovaal(ctx, hx, hy - 7.4, 0.6, 1, '#ffd36a');
  // het houweel
  const houweel = (x1, y1, x2, y2) => {
    lijn(ctx, x1, y1, x2, y2, '#7a5532', 1.4);
    const h = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(h), ny = Math.cos(h);
    ctx.strokeStyle = '#6a6e74'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x2 + nx * 4.4 - Math.cos(h) * 1.4, y2 + ny * 4.4 - Math.sin(h) * 1.4);
    ctx.quadraticCurveTo(x2 + Math.cos(h) * 0.8, y2 + Math.sin(h) * 0.8, x2 - nx * 4.4 - Math.cos(h) * 1.4, y2 - ny * 4.4 - Math.sin(h) * 1.4);
    ctx.stroke(); ctx.lineCap = 'butt';
  };
  if (houding === 'lopen') {
    houweel(mx + 5.6, 25 + wip, mx + 11, 9.6 + wip);
    arm(ctx, mx + 6, 18.8 + wip, mx + 6.4, 22.6 + wip, leerD, 2.8);
    hand(ctx, mx + 6.4, 22.8 + wip, '#8a6a48', 1.8);
    arm(ctx, mx - 6, 18.8 + wip, mx - 6.6, 23.4 + wip, leerD, 2.8);
    hand(ctx, mx - 6.6, 23.6 + wip, '#8a6a48', 1.8);
  } else if (houding === 'hoog') {
    houweel(mx + 2, 17, mx - 3, 2);
    arm(ctx, mx + 6, 18.6, mx + 2.6, 15.6, leerD, 2.8);
    hand(ctx, mx + 2.4, 15.4, '#8a6a48', 1.8);
    arm(ctx, mx - 6, 18.6, mx - 1, 15.8, leerD, 2.8);
  } else {
    houweel(mx + 5, 18, mx + 15, 26);
    arm(ctx, mx + 6, 18.6, mx + 6.4, 18.8, leerD, 2.8);
    hand(ctx, mx + 6.4, 18.6, '#8a6a48', 1.8);
    arm(ctx, mx - 6, 18.6, mx + 2, 19.6, leerD, 2.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 6, 14, 13, -0.9, 0.7); ctx.stroke();
  }
}

// Amara of the Golden Mane (0.159.0): lang en sterk, donkere huid, lange vlechten met gouden ringen,
// licht leren harnas in oker en donkergroen, een cape met leeuwenmanen, gouden armbanden, korte speer.
function amara(ctx, houding, beeld) {
  const huid = '#6e4530';
  const oker = '#b98a3a', okerD = '#8e6526', groen = '#3c5a34', goud = '#e3c04a', haar = '#20140e';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.7 : 0;
  const pas = vecht ? 1.6 : [0, 1.7, 0, -1.7][beeld];
  const wapper = vecht ? 0 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  // cape met manen
  vlak(ctx, [[mx - 5, 16.6 + wip], [mx + 4.6, 16.6 + wip], [mx + 3.6 - wapper, 30], [mx - 7 - wapper, 29.4]], '#c08a2a');
  vlak(ctx, [[mx - 5, 16.6 + wip], [mx - 3, 16.6 + wip], [mx - 4.6 - wapper, 29.6], [mx - 7 - wapper, 29.4]], '#9a6a1e');
  benen(ctx, mx, wip, pas, { top: 27.4, b: 2.8, sp: 2.1, been: ['#4a3424', '#5a3e2a'], laars: '#5a3a20', laarsH: 6 });
  // harnas
  vlak(ctx, [[mx - 4.2, 17 + wip], [mx + 4.2, 17 + wip], [mx + 4.8, 28 + wip], [mx - 4.8, 28 + wip]], groen);
  vlak(ctx, [[mx - 3.8, 17.2 + wip], [mx + 3.8, 17.2 + wip], [mx + 3.4, 23 + wip], [mx - 3.4, 23 + wip]], oker);
  blok(ctx, mx - 3.8, 17.6 + wip, 2, 5.2, 'rgba(0,0,0,0.18)');
  lijn(ctx, mx - 3.4, 20 + wip, mx + 3.4, 20 + wip, okerD, 0.6);
  blok(ctx, mx - 4.8, 23.2 + wip, 9.6, 1.1, goud);
  vlak(ctx, [[mx - 4.4, 24.2 + wip], [mx + 4.4, 24.2 + wip], [mx + 5, 28.4 + wip], [mx - 5, 28.4 + wip]], okerD);
  for (const dx of [-2.6, 0, 2.6]) lijn(ctx, mx + dx, 24.4 + wip, mx + dx * 1.1, 28.2 + wip, 'rgba(0,0,0,0.25)', 0.5);
  // teamkleur: koord om de taille
  lijn(ctx, mx - 4.8, 24.4 + wip, mx + 4.8, 24.4 + wip, ROOD, 0.7);
  // bontkraag van manen
  for (let i = -3; i <= 3; i++) ovaal(ctx, mx + i * 1.7, 17 + wip - (3 - Math.abs(i)) * 0.25, 1.7, 1.5, i % 2 ? '#d29a36' : '#e0ae48');
  // hoofd met vlechten
  const hx = mx + 0.2, hy = 11.2 + wip;
  for (const [dx, l] of [[-3.4, 12], [-2, 13], [2.6, 12.4]]) {
    for (let j = 0; j < l / 2; j++) ovaal(ctx, hx + dx + Math.sin(j) * 0.2, hy + 1 + j * 2, 0.8, 1.1, haar);
    ovaal(ctx, hx + dx, hy + 4 + 0.4 * dx, 0.9, 0.5, goud);
  }
  hals(ctx, hx, hy, huid);
  gezicht(ctx, hx, hy, { huid, brauw: 'recht', mond: 'streng', brauwKleur: '#1a0f0a' }, 3.3, 4);
  ovaal(ctx, hx, hy - 3.2, 3.8, 1.9, haar);
  ovaal(ctx, hx - 1.6, hy - 3.4, 0.6, 0.4, goud);
  ovaal(ctx, hx + 1.8, hy - 3.2, 0.6, 0.4, goud);
  // speer
  const speer = (x1, y1, x2, y2) => {
    lijn(ctx, x1, y1, x2, y2, '#6b4a2a', 1.1);
    const h = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(h), sn = Math.sin(h);
    vlak(ctx, [[x2 + c * 3.4, y2 + sn * 3.4], [x2 - sn * 1.2, y2 + c * 1.2], [x2 + sn * 1.2, y2 - c * 1.2]], '#dfe3e8');
  };
  if (houding === 'lopen') {
    speer(mx + 6.4, 31 + wip, mx + 7.6, 5 + wip);
    arm(ctx, mx + 4.4, 18.6 + wip, mx + 6.8, 21.8 + wip, huid, 2.3);
    blok(ctx, mx + 5.4, 20.2 + wip, 2.2, 1, goud);
    hand(ctx, mx + 7, 22 + wip, huid, 1.3);
    arm(ctx, mx - 4.4, 18.6 + wip, mx - 5.2, 23.4 + wip, huid, 2.3);
    blok(ctx, mx - 6.2, 21.6 + wip, 2.2, 1, goud);
  } else if (houding === 'hoog') {
    speer(mx - 2, 16, mx + 12, 7);
    arm(ctx, mx + 4.4, 18.4, mx + 3, 14.4, huid, 2.3);
    hand(ctx, mx + 3, 14.2, huid, 1.3);
    arm(ctx, mx - 4.4, 18.6, mx - 5, 22.6, huid, 2.3);
  } else {
    speer(mx - 1, 21, mx + 17, 20);
    arm(ctx, mx + 4.4, 18.4, mx + 8.6, 20.2, huid, 2.3);
    blok(ctx, mx + 6.6, 19, 2.2, 1, goud);
    hand(ctx, mx + 8.8, 20.2, huid, 1.3);
    arm(ctx, mx - 4.4, 18.6, mx - 1, 21, huid, 2.3);
  }
}

// De leeuw van Amara (0.159.0): goudbruin lijf, dikke donkere manen, kwast aan de staart.
// Kijkt naar rechts; bij 'hoog' brult hij met de kop omhoog, bij 'slag' springt hij uit naar voren.
function leeuw(ctx, houding, beeld) {
  const vacht = '#c99446', vachtD = '#a5732e', vachtL = '#e0b066', manen = '#8a4e1e', manenL = '#b06a28';
  const vecht = houding !== 'lopen';
  const slag = houding === 'slag';
  const brul = houding === 'hoog';
  const wip = !vecht && beeld % 2 ? -0.6 : 0;
  const pas = vecht ? 0 : [0, 1.6, 0, -1.6][beeld];
  const mx = 12;
  const sprong = slag ? 2.4 : 0;
  // staart
  ctx.strokeStyle = vachtD; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx - 7, 24 + wip); ctx.quadraticCurveTo(mx - 11.4, 22 + wip + pas * 0.3, mx - 11, 17.6 + wip); ctx.stroke();
  ctx.lineCap = 'butt';
  ovaal(ctx, mx - 11, 17.2 + wip, 1, 1.3, manen);
  // verre poten
  const poot = (x0, x1, kleur) => { lijn(ctx, x0, 26 + wip, x1, 33.2, kleur, 2.1); ovaal(ctx, x1 + 0.6, 33.6, 1.3, 0.7, kleur); };
  poot(mx + 4.6 + sprong, mx + 4.6 + sprong + pas * 1.8, vachtD);
  poot(mx - 5.2, mx - 5.2 - pas * 1.8, vachtD);
  // lijf
  ovaal(ctx, mx + sprong * 0.5, 24.4 + wip - sprong * 0.4, 8.6, 4.4, vacht);
  ovaal(ctx, mx + sprong * 0.5, 22.4 + wip - sprong * 0.4, 7.4, 1.8, vachtL);
  ovaal(ctx, mx + sprong * 0.5, 27.6 + wip, 7, 1.2, vachtD);
  // nabije poten
  poot(mx + 6.8 + sprong, mx + 6.8 + sprong - pas * 1.8 + sprong, vacht);
  poot(mx - 3, mx - 3 + pas * 1.8, vacht);
  // manen en kop
  const kx = mx + 9 + sprong, ky = (brul ? 15.6 : 18.4) + wip - sprong * 0.6;
  ovaal(ctx, kx - 0.6, ky + 1.4, 5.6, 6, manen);
  ovaal(ctx, kx + 0.4, ky + 0.6, 4.4, 4.8, manenL);
  ovaal(ctx, kx + 1.4, ky + 1.2, 3, 3.1, vacht);
  ovaal(ctx, kx + 3.4, ky + 2.6, 1.9, 1.5, vachtL);
  ovaal(ctx, kx + 4.6, ky + 2, 0.7, 0.5, '#3a2416');
  ovaal(ctx, kx + 2.2, ky - 0.2, 0.6, 0.5, '#2a1a10');
  ovaal(ctx, kx - 1, ky - 2.6, 1, 1, vachtD);
  if (brul || slag) {
    vlak(ctx, [[kx + 2.6, ky + 3.4], [kx + 5.2, ky + 3], [kx + 4.6, ky + 5.4]], '#5a1e18');
    lijn(ctx, kx + 2.8, ky + 3.4, kx + 5, ky + 3.1, '#f2eee0', 0.5);
  }
  if (brul) {
    ctx.strokeStyle = 'rgba(255,240,200,0.7)'; ctx.lineWidth = 0.7;
    for (const r of [3, 5]) { ctx.beginPath(); ctx.arc(kx + 6, ky + 3, r, -0.8, 0.8); ctx.stroke(); }
  }
  // teamkleur: een halsband
  lijn(ctx, kx - 3.6, ky + 5.2, kx + 1, ky + 6.4, ROOD, 1);
}

// ---------- Everhard: schraal, stijf, grijze wollen mantel, ronde brilletjes, zegels, hellebaard
function everhard(ctx, houding, beeld) {
  const huid = '#d8bda6';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.5 : 0;
  const pas = vecht ? 1.3 : [0, 1.3, 0, -1.3][beeld];
  const wapper = vecht ? 0 : [0, 1, 0, -1][beeld];
  const mx = 13;
  const wol = '#7a7a78', wolD = '#5c5c5b';
  roodMantel(ctx, mx, wip, wapper, { top: 17.5, b: 7.0, len: 31.4 });
  benen(ctx, mx, wip, pas, { top: 29, b: 2.8, sp: 2.2, been: ['#4a4a4c', '#555558'], laars: '#2a2a2e', laarsH: 4 });
  // wijde mantel met kap-kraag
  vlak(ctx, [[mx - 5.0, 17.4 + wip], [mx + 5.0, 17.4 + wip], [mx + 6.8, 30.6 + wip], [mx - 6.8, 30.6 + wip]], wol);
  blok(ctx, mx - 6.6, 19 + wip, 3.2, 11.6, 'rgba(0,0,0,0.2)');
  vlak(ctx, [[mx + 2.4, 18 + wip], [mx + 5.0, 17.4 + wip], [mx + 6.8, 30.6 + wip], [mx + 3.2, 30.6 + wip]], 'rgba(255,255,255,0.10)');
  for (const f of [-0.5, 0, 0.5]) lijn(ctx, mx + f * 5, 21 + wip, mx + f * 7.4, 30.2 + wip, 'rgba(0,0,0,0.18)', 0.5);
  lijn(ctx, mx - 6.8, 30.4 + wip, mx + 6.8, 30.4 + wip, wolD, 0.9);
  lijn(ctx, mx - 6.8, 30.9 + wip, mx + 6.8, 30.9 + wip, tint(ROOD, -0.15), 0.8);   // rode zoom: rode partij
  ovaal(ctx, mx, 18.4 + wip, 6.2, 2.9, '#8d918b');
  ovaal(ctx, mx, 18.9 + wip, 5.2, 1.9, tint(ROOD, -0.25));
  ovaal(ctx, mx, 18.2 + wip, 4.6, 1.5, '#9fa39c');
  lijn(ctx, mx - 3.6, 17.6 + wip, mx - 4.6, 19.8 + wip, 'rgba(0,0,0,0.25)', 0.5);
  lijn(ctx, mx + 3.4, 17.6 + wip, mx + 4.4, 19.8 + wip, 'rgba(0,0,0,0.2)', 0.5);
  // rood zegel op de mantel
  ovaal(ctx, mx + 2.2, 21.8 + wip, 1.9, 1.9, tint(ROOD, -0.3));
  ovaal(ctx, mx + 2.2, 21.8 + wip, 1.5, 1.5, ROOD);
  ovaal(ctx, mx + 1.7, 21.3 + wip, 0.55, 0.55, 'rgba(255,255,255,0.55)');
  // riem met ring van zegels
  blok(ctx, mx - 5.4, 25.4 + wip, 10.8, 0.9, '#2a2a2e');
  ctx.strokeStyle = '#a8a8ac'; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.arc(mx - 3.4, 27 + wip, 1.1, 0, Math.PI * 2); ctx.stroke();
  [['#c23a2e', -4.4], ['#d4b24a', -3.2], ['#4f7a4a', -2.4]].forEach(([k, dx]) => ovaal(ctx, mx + dx, 28.6 + wip + (dx === -3.2 ? 0.8 : 0), 0.7, 0.9, k));
  const hx = mx + 0.2, hy = 12.2 + wip;
  hals(ctx, hx, hy, huid);
  gezicht(ctx, hx, hy, { huid, brauw: 'recht', mond: 'streng', brauwKleur: '#8a8a90' }, 2.9, 4.4);
  // ronde brilletjes, duidelijk zichtbaar
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 0.45;
  for (const dx of [-1.4, 1.4]) { ctx.beginPath(); ctx.ellipse(hx + dx, hy - 0.2, 1.3, 1.25, 0, 0, Math.PI * 2); ctx.stroke(); }
  lijn(ctx, hx - 0.1, hy - 0.2, hx + 0.1, hy - 0.2, '#2a2a30', 0.4);
  ovaal(ctx, hx, hy - 3.4, 3.4, 1.5, '#b4b4ba');
  ovaal(ctx, hx - 3.4, hy - 1.2, 1, 2, '#8c8c92');
  ovaal(ctx, hx + 3.2, hy - 1.2, 0.9, 1.8, '#a8a8ae');
  const hellebaard = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 3, y1 - dy * 3, x2, y2, '#5a3d22', 1.3);
    const P = (a, b) => [x2 + nx * a + dx * b, y2 + ny * a + dy * b];
    vlak(ctx, [P(0, 4.6), P(1.1, 1.2), P(-1.1, 1.2)], '#dfe3e8');                          // punt
    vlak(ctx, [P(0, 1.4), P(4.6, 2.2), P(4.4, -2.8), P(0, -1.4)], '#d3d7dd');              // bijlblad
    vlak(ctx, [P(0, 1.4), P(4.6, 2.2), P(3.8, 0.4), P(0, 0.2)], 'rgba(255,255,255,0.3)');
    vlak(ctx, [P(0, -0.4), P(-3.4, -0.2), P(0, 0.9)], '#aeb3ba');                            // haak
    lijn(ctx, P(0, 1.6)[0], P(0, 1.6)[1], P(0, -1.4)[0], P(0, -1.4)[1], '#8b9099', 0.8);
  };
  if (houding === 'lopen') {
    hellebaard(mx + 7, 34, mx + 6.6, 3.8 + wip);
    arm(ctx, mx + 5, 19.6 + wip, mx + 6.6, 23 + wip, wol, 2.6);
    hand(ctx, mx + 6.8, 23.4 + wip, huid, 1.5);
    hand(ctx, mx - 3.6, 26 + wip, huid, 1.4);
  } else if (houding === 'hoog') {
    hellebaard(mx + 2, 24, mx + 9.6, 0.4);
    arm(ctx, mx + 5, 19.8, mx + 3.2, 22.6, wol, 2.6);
    hand(ctx, mx + 3, 22.8, huid, 1.5);
    arm(ctx, mx - 5, 19.8, mx + 1, 17.6, wol, 2.6);
    hand(ctx, mx + 1.4, 17.4, huid, 1.5);
  } else {
    hellebaard(mx + 2, 17, mx + 18, 28.6);
    arm(ctx, mx - 5, 19.8, mx + 1, 20.2, wol, 2.6);
    hand(ctx, mx + 1.4, 20.2, huid, 1.5);
    arm(ctx, mx + 5, 19.8, mx + 5.4, 22.8, wol, 2.6);
    hand(ctx, mx + 5.4, 23, huid, 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 3, 15, 16, -0.6, 0.9); ctx.stroke();
  }
}

// ---------- Rutger: zwaar, rond gezicht, geteerde mantel met hoge kraag, lange boothaak
function rutger(ctx, houding, beeld) {
  const huid = '#d2a68c';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.9 : 0;
  const pas = vecht ? 1.8 : [0, 1.7, 0, -1.7][beeld];
  const wapper = vecht ? 0 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  const teer = '#2f2b29', blauw = '#4f6272';
  roodMantel(ctx, mx, wip, wapper, { top: 17.5, b: 7.4, len: 30.4 });
  benen(ctx, mx, wip, pas, { top: 27, b: 4, sp: 2.7, been: [tint(blauw, -0.25), tint(blauw, -0.1)], laars: '#26221f', laarsH: 7.4 });
  // blauwgrijze tuniek onder de geteerde mantel
  vlak(ctx, [[mx - 5.6, 24 + wip], [mx + 5.6, 24 + wip], [mx + 6, 29.4 + wip], [mx - 6, 29.4 + wip]], blauw);
  vlak(ctx, [[mx - 6.2, 18.4 + wip], [mx + 6.2, 18.4 + wip], [mx + 7, 25 + wip], [mx + 6.2, 27.2 + wip], [mx - 6.2, 27.2 + wip], [mx - 7, 25 + wip]], teer);
  blok(ctx, mx - 6.8, 19 + wip, 3.2, 8, 'rgba(0,0,0,0.3)');
  blok(ctx, mx + 4.4, 19 + wip, 2.4, 8, 'rgba(255,255,255,0.1)');
  lijn(ctx, mx, 19.8 + wip, mx, 27 + wip, 'rgba(255,255,255,0.12)', 0.5);
  for (const dy of [21.6, 24]) ovaal(ctx, mx, dy + wip, 0.5, 0.5, '#8a8a8e');
  lijn(ctx, mx - 6.6, 26.6 + wip, mx + 6.6, 26.6 + wip, '#8f9cab', 0.8);        // lichte zoom
  // hoge kraag
  vlak(ctx, [[mx - 5.8, 18.6 + wip], [mx - 4.6, 14.2 + wip], [mx - 2, 17 + wip], [mx + 2, 17 + wip], [mx + 4.6, 14.2 + wip], [mx + 5.8, 18.6 + wip], [mx + 3, 20 + wip], [mx - 3, 20 + wip]], tint(teer, 0.06));
  lijn(ctx, mx - 4.6, 14.4 + wip, mx - 2, 17 + wip, 'rgba(255,255,255,0.15)', 0.5);
  const hx = mx + 0.2, hy = 12.4 + wip;
  ovaal(ctx, hx, hy + 3, 2.6, 1.6, tint(huid, -0.15));
  gezicht(ctx, hx, hy, { huid, brauw: 'moe', mond: 'neer', brauwKleur: '#8a8a8a' }, 4.3, 4.4);
  ovaal(ctx, hx - 0.2, hy - 3.2, 4.5, 1.8, '#787878');
  ovaal(ctx, hx - 4, hy - 0.8, 1.2, 2.2, '#6c6c6c');
  ovaal(ctx, hx + 4, hy - 0.8, 1.1, 2.1, '#8c8c8c');
  ovaal(ctx, hx - 3.6, hy + 2.2, 1.3, 2.4, '#9a9a9a');
  ovaal(ctx, hx + 3.7, hy + 2.2, 1.2, 2.3, '#b0b0b0');
  ovaal(ctx, hx + 0.1, hy + 4.2, 2.6, 1, '#a4a4a4');
  lijn(ctx, hx - 0.9, hy + 3.2, hx + 1, hy + 3.2, '#6a3a34', 0.5);
  const haak = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 3, y1 - dy * 3, x2, y2, '#6b4a2b', 1.4);
    // ijzeren haak: boog die omkeert
    ctx.strokeStyle = '#9aa0a8'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 + dx * 1.6, y2 + dy * 1.6);
    ctx.quadraticCurveTo(x2 + dx * 3.6 + nx * 4, y2 + dy * 3.6 + ny * 4, x2 + dx * 1 + nx * 3.4, y2 + dy * 1 + ny * 3.4);
    ctx.stroke(); ctx.lineCap = 'butt';
    lijn(ctx, x2 + dx * 1.2 + nx * 3.4, y2 + dy * 1.2 + ny * 3.4, x2 + dx * 2.2 + nx * 3.8, y2 + dy * 2.2 + ny * 3.8, '#c9ced4', 0.7);
    // rood koord
    for (let i = 0; i < 3; i++) lijn(ctx, x2 - dx * (2 + i * 1.2) - nx * 0.9, y2 - dy * (2 + i * 1.2) - ny * 0.9, x2 - dx * (2.6 + i * 1.2) + nx * 0.9, y2 - dy * (2.6 + i * 1.2) + ny * 0.9, ROOD, 0.7);
  };
  if (houding === 'lopen') {
    haak(mx + 7.6, 34, mx + 4, 3 + wip);
    arm(ctx, mx + 5.6, 19.8 + wip, mx + 6.6, 24 + wip, teer, 3);
    hand(ctx, mx + 6.6, 24.4 + wip, huid, 1.8);
    hand(ctx, mx - 5, 26 + wip, huid, 1.7);
  } else if (houding === 'hoog') {
    haak(mx + 1.6, 25, mx + 10, 5);
    arm(ctx, mx + 5.6, 19.8, mx + 3.4, 22.6, teer, 3);
    hand(ctx, mx + 3.2, 22.8, huid, 1.8);
    arm(ctx, mx - 5.6, 19.8, mx - 0.6, 23.8, teer, 3);
    hand(ctx, mx - 0.4, 24, huid, 1.8);
  } else {
    haak(mx - 2, 20, mx + 17, 24.4);
    arm(ctx, mx - 5.6, 19.8, mx - 1.4, 20.8, teer, 3);
    hand(ctx, mx - 1.2, 20.8, huid, 1.8);
    arm(ctx, mx + 5.6, 19.8, mx + 5.6, 22.6, teer, 3);
    hand(ctx, mx + 5.6, 22.8, huid, 1.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 3, 15, 16, -0.5, 1); ctx.stroke();
  }
}

// ---------- Rutger de Gekke (White Dike, 0.109.0): wilde Viking. Hoornhelm, wilde grijsrode vlechtbaard,
// berenvel over blote, beschilderde armen, een zware baardbijl. Mantelkleur = de kant waarvoor hij vecht (def.kleur).
function viking(ctx, houding, beeld, def = {}) {
  const huid = '#d9a888';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -1 : 0;
  const pas = vecht ? 2 : [0, 1.9, 0, -1.9][beeld];
  const wapper = vecht ? 0 : [0, 1.3, 0, -1.3][beeld];
  const mx = 13;
  const kant = def.kleur || ROOD;
  const bont = '#6b4a30', bontL = '#8a6440', leer = '#3e2c20', verf = '#2f5fae';
  // mantel in de kleur van zijn kant, gerafeld
  vlak(ctx, [[mx - 5.2, 17.5 + wip], [mx + 5.2, 17.5 + wip], [mx + 4.4 - wapper, 30.6], [mx + 1 - wapper, 29.4], [mx - 2 - wapper, 30.8], [mx - 6.8 - wapper, 30]], tint(kant, -0.25));
  benen(ctx, mx, wip, pas, { top: 26.6, b: 4.2, sp: 2.8, been: ['#5a4632', '#6a543c'], laars: '#2a1f18', laarsH: 6 });
  // windsels om de benen
  for (const sx of [-2.8 + pas * 0.5, 2.8 - pas * 0.5]) for (const dy of [28.6, 30.2]) lijn(ctx, mx + sx - 1.4, dy + wip, mx + sx + 1.4, dy + 0.8 + wip, '#b8a27c', 0.6);
  // leren tuniek met riem en een grote gesp
  vlak(ctx, [[mx - 5.4, 18.4 + wip], [mx + 5.4, 18.4 + wip], [mx + 6, 27.4 + wip], [mx - 6, 27.4 + wip]], leer);
  blok(ctx, mx - 6, 24.2 + wip, 12, 1.6, '#1f1712');
  ovaal(ctx, mx, 25 + wip, 1.3, 1, '#c9a24a');
  // berenvel over de schouders
  vlak(ctx, [[mx - 7.6, 19.8 + wip], [mx - 5, 16.2 + wip], [mx, 17.4 + wip], [mx + 5, 16.2 + wip], [mx + 7.6, 19.8 + wip], [mx + 5, 21.4 + wip], [mx, 20.4 + wip], [mx - 5, 21.4 + wip]], bont);
  for (let i = -6; i <= 6; i += 2) lijn(ctx, mx + i, 17.6 + wip, mx + i * 1.1, 20.8 + wip, bontL, 0.7);
  // hoofd: wilde baard in vlechten, grijs met rood
  const hx = mx + 0.2, hy = 12.2 + wip;
  gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'lach', brauwKleur: '#9a6a4a' }, 4.2, 4.4);
  // oorlogsverf over de ogen
  lijn(ctx, hx - 3.4, hy - 0.4, hx + 3.4, hy - 0.4, 'rgba(47,95,174,0.55)', 1.1);
  for (const [bx, k] of [[-2.6, '#a8642e'], [0, '#9a9a9a'], [2.6, '#b8743a']]) {
    vlak(ctx, [[hx + bx - 1.3, hy + 2.4], [hx + bx + 1.3, hy + 2.4], [hx + bx + 0.5, hy + 8.4], [hx + bx - 0.5, hy + 8.4]], k);
    ovaal(ctx, hx + bx, hy + 8.6, 0.7, 0.6, '#c9a24a');   // kraal aan de vlecht
  }
  ovaal(ctx, hx, hy + 2.6, 3.9, 1.6, '#a06036');
  ovaal(ctx, hx - 3.8, hy + 1, 1.2, 2.6, '#8a5a36');
  ovaal(ctx, hx + 3.8, hy + 1, 1.2, 2.6, '#9a9a9a');
  // ijzeren helm met hoorns
  vlak(ctx, [[hx - 4.6, hy - 2], [hx - 4, hy - 5.2], [hx, hy - 7], [hx + 4, hy - 5.2], [hx + 4.6, hy - 2]], '#8e949c');
  lijn(ctx, hx - 4.6, hy - 2, hx + 4.6, hy - 2, '#5e646c', 1.1);
  lijn(ctx, hx, hy - 7, hx, hy - 2, '#b9bfc8', 0.8);
  for (const z of [-1, 1]) {
    ctx.fillStyle = '#ece2c8';
    ctx.beginPath();
    ctx.moveTo(hx + z * 3.8, hy - 4.6);
    ctx.quadraticCurveTo(hx + z * 8.6, hy - 6, hx + z * 8.4, hy - 11.6);
    ctx.quadraticCurveTo(hx + z * 6.6, hy - 7.4, hx + z * 4.2, hy - 3);
    ctx.closePath();
    ctx.fill();
    lijn(ctx, hx + z * 8.4, hy - 11.6, hx + z * 7.6, hy - 9.6, '#b9ac8a', 0.5);
  }
  // de bijl: lange steel, brede baardbijl, rood koord
  const bijl = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1 - dx * 2, y1 - dy * 2, x2, y2, '#5a3d22', 1.6);
    const kx = x2 - dx * 1.5, ky = y2 - dy * 1.5;
    vlak(ctx, [[kx - dx * 1.6, ky - dy * 1.6], [kx + nx * 5.6 - dx * 2.6, ky + ny * 5.6 - dy * 2.6], [kx + nx * 6.4 + dx * 1.8, ky + ny * 6.4 + dy * 1.8], [kx + nx * 1.4 + dx * 1.6, ky + ny * 1.4 + dy * 1.6]], '#aeb4bc');
    lijn(ctx, kx + nx * 5.6 - dx * 2.6, ky + ny * 5.6 - dy * 2.6, kx + nx * 6.4 + dx * 1.8, ky + ny * 6.4 + dy * 1.8, '#e6e9ee', 0.8);
    for (let i = 0; i < 3; i++) lijn(ctx, x2 - dx * (4 + i * 1.2) - nx * 0.9, y2 - dy * (4 + i * 1.2) - ny * 0.9, x2 - dx * (4.6 + i * 1.2) + nx * 0.9, y2 - dy * (4.6 + i * 1.2) + ny * 0.9, ROOD, 0.7);
  };
  // blote armen met blauwe verf
  const blootArm = (x1, y1, x2, y2) => { arm(ctx, x1, y1, x2, y2, huid, 3); lijn(ctx, (x1 + x2) / 2 - 1, (y1 + y2) / 2, (x1 + x2) / 2 + 1, (y1 + y2) / 2 + 0.6, verf, 0.8); };
  if (houding === 'lopen') {
    bijl(mx + 7.4, 31, mx + 5, 5 + wip);
    blootArm(mx + 5.6, 19.6 + wip, mx + 6.4, 23.6 + wip);
    hand(ctx, mx + 6.4, 24 + wip, huid, 1.9);
    blootArm(mx - 5.6, 19.6 + wip, mx - 6.2, 24.4 + wip);
    hand(ctx, mx - 6.2, 24.8 + wip, huid, 1.8);
  } else if (houding === 'hoog') {
    bijl(mx + 2, 23, mx + 9, 2);
    blootArm(mx + 5.6, 19.6, mx + 3.6, 22.4);
    hand(ctx, mx + 3.4, 22.6, huid, 1.9);
    blootArm(mx - 5.6, 19.6, mx - 0.6, 23.4);
    hand(ctx, mx - 0.4, 23.6, huid, 1.9);
  } else {
    bijl(mx - 2, 19, mx + 18, 25);
    blootArm(mx - 5.6, 19.6, mx - 1.4, 20.6);
    hand(ctx, mx - 1.2, 20.6, huid, 1.9);
    blootArm(mx + 5.6, 19.6, mx + 5.6, 22.4);
    hand(ctx, mx + 5.6, 22.6, huid, 1.9);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(mx + 3, 15, 17, -0.6, 1.1); ctx.stroke();
  }
}

// ---------- Valkenier: elegant, zwart en zilver, valk op de borst, rode sjerp, zwaard en parerdolk
function valkenier(ctx, houding, beeld) {
  const huid = '#e0c3a8';
  const zwart = '#1f1f25', zilver = '#b9bfc8';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.7 : 0;
  const pas = vecht ? 1.7 : [0, 1.7, 0, -1.7][beeld];
  const wapper = vecht ? 0 : [0, 1.2, 0, -1.2][beeld];
  const mx = 13;
  roodMantel(ctx, mx, wip, wapper, { top: 17, b: 4.4, len: 30 });
  benen(ctx, mx, wip, pas, { top: 26.6, b: 3, sp: 2.2, been: ['#26262c', '#303037'], laars: '#17171b', laarsH: 5 });
  for (const [dx, k] of [[-2.2 + pas * 0.5, 0], [2.2 - pas * 0.5, 1]]) ovaal(ctx, mx + dx, 28.4 + wip, 1.1, 0.8, zilver);
  // zwart harnas met zilveren rand
  vlak(ctx, [[mx - 5, 17.6 + wip], [mx + 5, 17.6 + wip], [mx + 5.2, 25 + wip], [mx + 4.6, 28.6 + wip], [mx - 4.6, 28.6 + wip], [mx - 5.2, 25 + wip]], zwart);
  blok(ctx, mx - 5.2, 18.4 + wip, 2.6, 10, 'rgba(0,0,0,0.3)');
  blok(ctx, mx + 3.4, 18.4 + wip, 1.8, 10, 'rgba(255,255,255,0.12)');
  lijn(ctx, mx - 4.6, 28.4 + wip, mx + 4.6, 28.4 + wip, zilver, 0.8);
  lijn(ctx, mx - 5, 18 + wip, mx + 5, 18 + wip, zilver, 0.7);
  blok(ctx, mx - 4.8, 24.2 + wip, 9.6, 1, '#4a4a54');
  // valk op de borst: zilveren vleugels
  vlak(ctx, [[mx, 21.6 + wip], [mx - 3.2, 19.6 + wip], [mx - 1.6, 22 + wip], [mx, 23.6 + wip], [mx + 1.6, 22 + wip], [mx + 3.2, 19.6 + wip]], zilver);
  ovaal(ctx, mx, 20.6 + wip, 0.7, 0.8, zilver);
  // schouders
  for (const s of [-1, 1]) {
    ovaal(ctx, mx + s * 5.4, 19 + wip, 2.8, 2.4, zwart);
    ctx.strokeStyle = zilver; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.ellipse(mx + s * 5.4, 19 + wip, 2.8, 2.4, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    ovaal(ctx, mx + s * 5.4 + 0.5, 18.2 + wip, 1.1, 0.6, 'rgba(255,255,255,0.22)');
  }
  // rode sjerp schuin over de borst
  vlak(ctx, [[mx + 2.4, 17.6 + wip], [mx + 5, 17.6 + wip], [mx - 3, 27.4 + wip], [mx - 5.4, 27 + wip]], ROOD);
  vlak(ctx, [[mx + 3.8, 17.6 + wip], [mx + 5, 17.6 + wip], [mx - 3, 27.4 + wip], [mx - 4, 27.2 + wip]], 'rgba(255,255,255,0.14)');
  vlak(ctx, [[mx - 5.4, 27 + wip], [mx - 3, 27.4 + wip], [mx - 3.4 - wapper * 0.3, 30.6 + wip], [mx - 5.6 - wapper * 0.3, 30.2 + wip]], tint(ROOD, -0.18));
  const hx = mx + 0.3, hy = 11.4 + wip;
  hals(ctx, hx, hy, huid);
  gezicht(ctx, hx, hy, { huid, brauw: 'recht', mond: 'streng', brauwKleur: '#6a6a72' }, 3.4, 4.1);
  ovaal(ctx, hx - 0.2, hy - 3.3, 4.0, 1.8, '#8f8f98');
  ovaal(ctx, hx + 1.5, hy - 3.6, 2, 1, '#c4c4cc');
  ovaal(ctx, hx - 3.5, hy - 1.2, 1, 1.8, '#7a7a84');
  ovaal(ctx, hx + 3.3, hy - 1.2, 0.9, 1.7, '#a6a6b0');
  const zwaard = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    lijn(ctx, x1, y1, x2, y2, '#e6e9ee', 1.5);
    lijn(ctx, x1, y1, x2, y2, 'rgba(255,255,255,0.7)', 0.45);
    lijn(ctx, x1 - nx * 2.8, y1 - ny * 2.8, x1 + nx * 2.8, y1 + ny * 2.8, zilver, 1.2);
    lijn(ctx, x1, y1, x1 - dx * 3.2, y1 - dy * 3.2, '#2a2a30', 1.4);
    ovaal(ctx, x1 - dx * 3.6, y1 - dy * 3.6, 0.8, 0.8, zilver);
  };
  const dolk = (x, y, hoek) => {
    const dx = Math.cos(hoek), dy = Math.sin(hoek);
    lijn(ctx, x, y, x + dx * 5, y + dy * 5, '#dfe3e8', 1);
    lijn(ctx, x - dy * 1.3, y + dx * 1.3, x + dy * 1.3, y - dx * 1.3, zilver, 0.9);
    lijn(ctx, x, y, x - dx * 2, y - dy * 2, '#2a2a30', 1.1);
  };
  if (houding === 'lopen') {
    zwaard(mx + 6.4, 23 + wip, mx + 8.6, 3 + wip);
    arm(ctx, mx + 5.4, 19.8 + wip, mx + 6.4, 23 + wip, zwart, 2.6);
    hand(ctx, mx + 6.4, 23.4 + wip, '#3a3a44', 1.7);
    lijn(ctx, mx - 5, 25.2 + wip, mx - 6.6, 29 + wip, '#2a2a30', 1.2);      // de parerdolk aan de riem
    lijn(ctx, mx - 6.2, 25.6 + wip, mx - 4.2, 24.6 + wip, zilver, 0.9);
    hand(ctx, mx - 5, 24.6 + wip, '#3a3a44', 1.4);
  } else if (houding === 'hoog') {
    zwaard(mx + 5, 17, mx + 12.4, 0.4);
    arm(ctx, mx + 5.4, 19.6, mx + 5.2, 17.4, zwart, 2.6);
    hand(ctx, mx + 5, 17.2, '#3a3a44', 1.7);
    arm(ctx, mx - 5.4, 19.6, mx - 6.4, 23, zwart, 2.6);
    dolk(mx - 6.4, 23.2, -Math.PI / 2 - 0.3);
    hand(ctx, mx - 6.4, 23.2, '#3a3a44', 1.5);
  } else {
    zwaard(mx + 5, 21, mx + 23.4, 21.6);
    arm(ctx, mx + 5.4, 19.8, mx + 5.2, 21.2, zwart, 2.6);
    hand(ctx, mx + 5.2, 21.2, '#3a3a44', 1.7);
    arm(ctx, mx - 5.4, 19.8, mx - 1.6, 23.2, zwart, 2.6);
    dolk(mx - 1.4, 23.2, -0.3);
    hand(ctx, mx - 1.4, 23.4, '#3a3a44', 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.arc(mx + 3, 18, 18, -0.55, 0.45); ctx.stroke();
  }
}

// ---------- De koning (jouw blauwe koning, en de rode in vrij spel): geen kroon, wel een
// bontkraag, een gouden speld, bruin haar en baard, en een dik tweehandig zwaard (geen schild).
// 0.164.0: uitrustingen uit de Store (tab King) voor jouw koning. zetKoningUitrusting() zet de gekozen
// uitrusting voordat de sprites gemaakt worden; alleen de blauwe koning (jij) draagt hem.
export const KONING_UITRUSTING = {
  // Black Iron: zwart plaatharnas, gehoornde grote helm met rood gloeiend vizier, stekelschouders,
  // een zwarte kling met een rode rand en gloeiende sintels om hem heen.
  zwartijzer: {
    staal: '#3a3c42', staalD: '#25262b', mantel: '#121216', kraag: '#2a2a30', spikkel: '#121216', goud: '#7a1e1a', been: ['#1e1e24', '#28282e'],
    tabard: '#1c1c22', cape: { breed: true, kleur: '#121216', rand: '#7a1e1a', embleem: 'schedel' },
    helm: 'horens', schouders: 'stekels', kling: '#2a2c32', gloed: 'rgba(255,70,40,0.9)', deeltjes: 'sintels',
  },
  // Gilded Guard: gouden harnas, gevleugelde helm, grote witte cape met een gouden zon, gouden kling met wit licht.
  verguld: {
    staal: '#e8c75a', staalD: '#b8902e', mantel: '#f4f1e8', kraag: '#ffffff', spikkel: '#e3c04a', goud: '#fff0a0',
    tabard: '#f4f1e8', cape: { breed: true, kleur: '#f4f1e8', rand: '#e3b23c', embleem: 'zon' },
    helm: 'vleugels', schouders: 'groot', kling: '#fff3c4', gloed: 'rgba(255,240,170,0.9)', deeltjes: 'vonken',
  },
  // Winter Fur: een wolvenvacht met de wolvenkop als kap, bont op de schouders, een ijsblauwe kling en sneeuw.
  winterbont: {
    staal: '#9aa2ac', staalD: '#727a84', mantel: '#5e5a56', kraag: '#ece8e0', spikkel: '#8a8580', goud: '#cfe6f4', been: ['#4a3a2c', '#5a4636'],
    tabard: '#6a5038', cape: { breed: true, kleur: '#6e6a66', rand: '#ece8e0', embleem: null, bont: true },
    helm: 'wolfskop', schouders: 'bont', kling: '#d8f0ff', gloed: 'rgba(170,225,255,0.8)', deeltjes: 'sneeuw',
  },
  // Stormcrown: donker staal met blauwe randen, een zwevende kroon, gloeiende ogen, een stormcape en bliksem.
  stormkroon: {
    staal: '#3a4354', staalD: '#262d3a', mantel: '#141a2c', kraag: '#22304a', spikkel: '#7ec8ff', goud: '#9fd8ff', been: ['#1e2533', '#273040'],
    tabard: '#18203a', cape: { breed: true, kleur: '#141a2c', rand: '#7ec8ff', embleem: 'bliksem' },
    helm: 'kroon', schouders: 'storm', kling: '#cdeeff', gloed: 'rgba(120,200,255,0.95)', deeltjes: 'bliksem',
  },
  // 0.165.0: vijf legendarische uitrustingen voor diamanten.
  // Dragonscale: schubben van een rode draak, een helm als drakenschedel, een cape als drakenvleugel, een vlammende kling.
  drakenschub: {
    staal: '#8a2a22', staalD: '#5e1a16', mantel: '#3a1210', kraag: '#c8a050', spikkel: '#5e1a16', goud: '#e8b040', been: ['#3a1a14', '#4a221a'],
    tabard: '#6a1e18', cape: { breed: true, kleur: '#4a1612', rand: '#e8b040', vleugel: true }, schubben: '#b84a30',
    helm: 'draak', schouders: 'stekels', kling: '#ffd0a0', gloed: 'rgba(255,130,30,0.95)', deeltjes: 'vuur',
  },
  // Wraith King: een kap zonder gezicht met groene ogen, een gerafelde cape, half doorzichtig, een spookkling en flarden.
  schimkoning: {
    staal: '#4a5a58', staalD: '#2e3a38', mantel: '#141c1c', kraag: '#2a3634', spikkel: '#7affc8', goud: '#7affc8', been: ['#1a2222', '#222c2c'],
    tabard: '#1c2626', cape: { breed: true, kleur: '#101818', rand: '#7affc8', rafels: true }, doorzichtig: 0.82,
    helm: 'kap', schouders: 'storm', randKleur: '#7affc8', kling: '#c8fff0', gloed: 'rgba(110,255,200,0.9)', deeltjes: 'schim',
  },
  // Sun Emperor: wit en goud, een zonneschijf met stralen achter zijn hoofd, een stralende kling.
  zonnekeizer: {
    staal: '#f4ecd4', staalD: '#d4c49a', mantel: '#fff8e6', kraag: '#ffe48a', spikkel: '#e8a830', goud: '#ffcc40',
    tabard: '#fffaf0', cape: { breed: true, kleur: '#ffe9a8', rand: '#e8a830', embleem: 'zon' },
    helm: 'zon', schouders: 'groot', kling: '#fffbe0', gloed: 'rgba(255,220,90,0.95)', deeltjes: 'stralen',
  },
  // Molten King: zwart lavagesteente met gloeiende barsten, een rotshelm, een gesmolten kling, rook en sintels.
  lavaheer: {
    staal: '#2a2624', staalD: '#1a1716', mantel: '#141110', kraag: '#3a3230', spikkel: '#ff7a20', goud: '#ff8a2a', been: ['#1c1816', '#262120'],
    tabard: '#221e1c', cape: { breed: true, kleur: '#1a1614', rand: '#ff6a10', lava: true }, barsten: '#ff7a20',
    helm: 'lava', schouders: 'stekels', kling: '#ffb060', gloed: 'rgba(255,90,10,0.95)', deeltjes: 'rook',
  },
  // Starforged: een cape als de sterrenhemel, een harnas met sterrenbeelden, een kroon van sterren, een kling van sterlicht.
  sterrenhemel: {
    staal: '#2c2a5a', staalD: '#1c1a40', mantel: '#0e0c2a', kraag: '#3a3870', spikkel: '#ffffff', goud: '#d8d0ff', been: ['#16143a', '#1e1c48'],
    tabard: '#141238', cape: { breed: true, kleur: '#0e0c2a', rand: '#b8a8ff', sterren: true }, sterrenbeeld: true,
    helm: 'sterrenkroon', schouders: 'storm', randKleur: '#b8a8ff', kling: '#f0ecff', gloed: 'rgba(190,170,255,0.95)', deeltjes: 'sterren',
  },
};
let koningUitrusting = null;
export function zetKoningUitrusting(naam) { koningUitrusting = KONING_UITRUSTING[naam] ? naam : null; }

function koning(ctx, houding, beeld, def = {}) {
  const K = def.kleur || '#2f5fc4';
  const blauw = def.wapen !== '#1d1d22';
  const U = (def.uitrusting ? KONING_UITRUSTING[def.uitrusting] : blauw && koningUitrusting ? KONING_UITRUSTING[koningUitrusting] : null) || {};
  const goud = U.goud || (def.wapen && def.wapen !== '#1d1d22' ? def.wapen : '#e3c04a');
  const huid = '#e1c0a0';
  const staal = U.staal || '#c3c8d0', staalD = U.staalD || '#9aa0aa';
  const haar = '#4a2f1c';
  const vecht = houding !== 'lopen';
  const wip = !vecht && beeld % 2 ? -0.7 : 0;
  const pas = vecht ? 1.6 : [0, 1.6, 0, -1.6][beeld];
  const wapper = vecht ? 0 : [0, 1.1, 0, -1.1][beeld];
  const mx = 13;
  const donker = U.mantel || tint(K, -0.3);
  const cape = U.cape;
  if (U.doorzichtig) ctx.globalAlpha = U.doorzichtig;
  // de zonneschijf hangt achter de koning
  if (U.helm === 'zon') {
    const zx = mx + 0.3, zy = 9 + wip;
    const g = ctx.createRadialGradient(zx, zy, 1, zx, zy, 9);
    g.addColorStop(0, 'rgba(255,236,150,0.9)'); g.addColorStop(0.55, 'rgba(255,200,80,0.45)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(zx, zy, 9, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + (beeld % 2) * 0.13; lijn(ctx, zx + Math.cos(a) * 6, zy + Math.sin(a) * 6, zx + Math.cos(a) * 9.6, zy + Math.sin(a) * 9.6, '#ffd860', 0.9); }
    ctx.strokeStyle = '#ffcc40'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(zx, zy, 6, 0, Math.PI * 2); ctx.stroke();
  }
  // lange mantel achter de schouders; een uitrusting heeft een grote, brede cape
  if (cape) {
    if (cape.vleugel) {
      // drakenvleugel: puntige randen en vingerbotten
      vlak(ctx, [[mx - 6.6, 16.4 + wip], [mx + 6.6, 16.4 + wip], [mx + 9.6 - wapper, 26], [mx + 7.6 - wapper, 31], [mx + 4 - wapper, 29], [mx + 1 - wapper, 33], [mx - 3 - wapper, 29.4], [mx - 6.6 - wapper, 33], [mx - 9 - wapper, 28], [mx - 12 - wapper, 22]], cape.kleur);
      for (const [x2, y2] of [[mx + 9.6, 26], [mx + 4, 29], [mx - 3, 29.4], [mx - 9, 28], [mx - 12, 22]]) lijn(ctx, mx, 16.8 + wip, x2 - wapper, y2, '#7a2a20', 0.6);
    } else if (cape.rafels) {
      vlak(ctx, [[mx - 6.6, 16.4 + wip], [mx + 6.6, 16.4 + wip], [mx + 8.4 - wapper, 30], [mx + 6.4 - wapper, 33.6], [mx + 4.6 - wapper, 30.6], [mx + 2 - wapper, 34], [mx - 1 - wapper, 30.4], [mx - 4 - wapper, 34.2], [mx - 6.4 - wapper, 30.8], [mx - 9 - wapper, 33.8], [mx - 10 - wapper, 29]], cape.kleur);
    } else vlak(ctx, [[mx - 6.6, 16.4 + wip], [mx + 6.6, 16.4 + wip], [mx + 8.4 - wapper, 32.6], [mx - 10 - wapper, 33]], cape.kleur);
    vlak(ctx, [[mx + 1.4, 16.6 + wip], [mx + 6.6, 16.4 + wip], [mx + 8.4 - wapper, 32.6], [mx + 2.6 - wapper, 32.8]], 'rgba(255,255,255,0.10)');
    vlak(ctx, [[mx - 6.6, 16.4 + wip], [mx - 3.6, 16.6 + wip], [mx - 6.4 - wapper, 32.9], [mx - 10 - wapper, 33]], 'rgba(0,0,0,0.2)');
    if (!cape.vleugel && !cape.rafels) lijn(ctx, mx - 10 - wapper, 32.8, mx + 8.4 - wapper, 32.4, cape.rand, cape.bont ? 2.4 : 1.2);
    if (cape.sterren) for (const [dx, dy, r] of [[-7, 20, 0.5], [-4, 25, 0.4], [-8, 29, 0.55], [3, 22, 0.4], [5, 28, 0.5], [-2, 31, 0.4], [6, 18.6, 0.35]]) { ovaal(ctx, mx + dx - wapper * 0.5, dy, r, r, '#ffffff'); if (r > 0.45) lijn(ctx, mx + dx - 1 - wapper * 0.5, dy, mx + dx + 1 - wapper * 0.5, dy, 'rgba(255,255,255,0.6)', 0.25); }
    if (cape.lava) for (const [x1, y1, x2, y2] of [[-8, 22, -6, 27], [-6, 27, -8.4, 31], [3, 20, 5, 25], [5, 25, 4, 30], [-2, 24, -1, 29]]) lijn(ctx, mx + x1 - wapper * 0.5, y1, mx + x2 - wapper * 0.5, y2, cape.rand, 0.6);
    if (cape.rafels) lijn(ctx, mx - 9, 20, mx - 9.6 - wapper, 30, 'rgba(122,255,200,0.4)', 0.5);
    const ex = mx - 7 - wapper * 0.6, ey = 27.6;
    if (cape.embleem === 'zon') {
      ovaal(ctx, ex, ey, 1.8, 1.8, cape.rand);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; lijn(ctx, ex + Math.cos(a) * 2.2, ey + Math.sin(a) * 2.2, ex + Math.cos(a) * 3.2, ey + Math.sin(a) * 3.2, cape.rand, 0.6); }
    } else if (cape.embleem === 'schedel') {
      ovaal(ctx, ex, ey - 0.4, 1.7, 1.6, '#b8b0a4');
      blok(ctx, ex - 1, ey + 0.8, 2, 1, '#b8b0a4');
      ovaal(ctx, ex - 0.6, ey - 0.4, 0.45, 0.5, '#121216'); ovaal(ctx, ex + 0.6, ey - 0.4, 0.45, 0.5, '#121216');
    } else if (cape.embleem === 'bliksem') {
      vlak(ctx, [[ex + 0.6, ey - 3], [ex - 1.4, ey + 0.2], [ex, ey + 0.2], [ex - 0.8, ey + 3], [ex + 1.6, ey - 0.6], [ex + 0.2, ey - 0.6]], cape.rand);
    }
  } else {
    vlak(ctx, [[mx - 5, 16.8 + wip], [mx + 5, 16.8 + wip], [mx + 5.4 - wapper, 31.4], [mx - 7.4 - wapper, 31.8]], donker);
    vlak(ctx, [[mx + 1, 17 + wip], [mx + 5, 16.8 + wip], [mx + 5.4 - wapper, 31.4], [mx + 1.4 - wapper, 31.6]], 'rgba(255,255,255,0.10)');
    lijn(ctx, mx - 7.4 - wapper, 31.6, mx + 5.4 - wapper, 31.2, goud, 0.8);
  }
  benen(ctx, mx, wip, pas, { top: 28, b: 3, sp: 2.2, been: U.been || ['#3a3a44', '#4a4a56'], laars: U.helm === 'wolfskop' ? '#6a5a48' : '#2a2220', laarsH: 5 });
  if (U.helm === 'wolfskop') for (const sg of [-1, 1]) ovaal(ctx, mx + sg * 2.3 + (sg < 0 ? -pas : pas) * 0.5, 31 + wip, 1.9, 1, '#ece8e0');
  // rok (tabbaard) met zoom en riem; bij een uitrusting een smalle baan in de teamkleur
  const rok = U.tabard || K;
  vlak(ctx, [[mx - 4.8, 17 + wip], [mx + 4.8, 17 + wip], [mx + 5.2, 30 + wip], [mx - 5.2, 30 + wip]], rok);
  blok(ctx, mx - 5, 18 + wip, 2.6, 12, 'rgba(0,0,0,0.2)');
  blok(ctx, mx + 3.4, 18 + wip, 1.8, 12, 'rgba(255,255,255,0.18)');
  if (U.tabard) blok(ctx, mx - 1.1, 17.4 + wip, 2.2, 12.4, K);
  lijn(ctx, mx - 5.2, 29.7 + wip, mx + 5.2, 29.7 + wip, goud, 1.1);
  lijn(ctx, mx - 4.8, 17.4 + wip, mx - 5.2, 30 + wip, goud, 0.7);
  lijn(ctx, mx + 4.8, 17.4 + wip, mx + 5.2, 30 + wip, goud, 0.7);
  if (U.schubben) for (let ry = 0; ry < 4; ry++) for (let rx = 0; rx < 4; rx++) { const sx = mx - 3.6 + rx * 2.4 + (ry % 2) * 1.2, sy = 18.6 + ry * 2.8 + wip; if (Math.abs(sx - mx) > 1.2) { ctx.strokeStyle = U.schubben; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.arc(sx, sy, 1.1, 0, Math.PI); ctx.stroke(); } }
  if (U.barsten) for (const [x1, y1, x2, y2] of [[-4, 19, -2.4, 22], [-2.4, 22, -3.6, 26], [2.4, 18.6, 3.6, 21.4], [3.6, 21.4, 2.8, 27]]) { lijn(ctx, mx + x1, y1 + wip, mx + x2, y2 + wip, 'rgba(255,120,20,0.45)', 1.2); lijn(ctx, mx + x1, y1 + wip, mx + x2, y2 + wip, U.barsten, 0.45); }
  if (U.sterrenbeeld) { const pts = [[-3.4, 19.4], [-2.4, 22.6], [-3.8, 26.4]]; for (let i = 0; i < pts.length; i++) { ovaal(ctx, mx + pts[i][0], pts[i][1] + wip, 0.45, 0.45, '#ffffff'); if (i) lijn(ctx, mx + pts[i - 1][0], pts[i - 1][1] + wip, mx + pts[i][0], pts[i][1] + wip, 'rgba(220,210,255,0.6)', 0.25); } ovaal(ctx, mx + 3.4, 21 + wip, 0.4, 0.4, '#ffffff'); ovaal(ctx, mx + 3, 26 + wip, 0.4, 0.4, '#ffffff'); }
  blok(ctx, mx - 4.8, 24.2 + wip, 9.6, 1.3, '#3a2a1a');
  blok(ctx, mx - 1, 24 + wip, 2, 1.7, goud);
  // kraag
  ovaal(ctx, mx, 17.8 + wip, 5.6, 2.4, U.kraag || '#efece4');
  for (const dx of [-3.6, -1.6, 0.6, 2.6, 4]) ovaal(ctx, mx + dx, 18.2 + wip, 0.5, 0.8, U.spikkel || '#2a2a30');
  ovaal(ctx, mx + 2.6, 17.2 + wip, 2.4, 0.8, 'rgba(255,255,255,0.5)');
  ovaal(ctx, mx, 18.6 + wip, 1, 1, goud);
  // schouders
  for (const sg of [-1, 1]) {
    const sx = mx + sg * 5.6, sy = 19.2 + wip;
    const kl = sg < 0 ? staalD : staal;
    if (U.schouders === 'stekels') {
      ovaal(ctx, sx, sy, 3.4, 2.8, kl);
      for (const [dx, dy] of [[-1.6, -2.2], [0.4, -2.8], [2.2, -2]]) vlak(ctx, [[sx + dx - 0.7, sy + dy + 1], [sx + dx + 0.7, sy + dy + 1], [sx + dx + sg * 0.6, sy + dy - 2.2]], '#5a5c62');
      lijn(ctx, sx - 2.6, sy + 1.6, sx + 2.6, sy + 1.6, goud, 0.6);
    } else if (U.schouders === 'groot') {
      ovaal(ctx, sx, sy - 0.2, 3.6, 2.9, kl);
      ovaal(ctx, sx, sy + 1.2, 3.4, 1.2, tint(kl, -0.15));
      ovaal(ctx, sx + 0.4, sy - 1.2, 1.4, 0.8, 'rgba(255,255,255,0.6)');
    } else if (U.schouders === 'bont') {
      ovaal(ctx, sx, sy - 0.4, 3.6, 3, '#ece8e0');
      for (const dx of [-1.6, 0, 1.6]) ovaal(ctx, sx + dx, sy + 1.6, 0.8, 1.2, '#d6d0c6');
    } else if (U.schouders === 'storm') {
      ovaal(ctx, sx, sy, 3.2, 2.6, kl);
      ctx.strokeStyle = U.randKleur || '#7ec8ff'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(sx, sy, 3.2, 2.6, 0, Math.PI, Math.PI * 2); ctx.stroke();
    } else {
      ovaal(ctx, sx, sy, 2.7, 2.3, kl);
      ovaal(ctx, sx + 0.6, sy - 0.7, 1, 0.6, 'rgba(255,255,255,0.45)');
    }
  }
  // rouwband om de linkerarm
  if (def.rouwband) blok(ctx, mx - 7.9, 21.4 + wip, 2.8, 1.5, '#1d1d22');
  // hoofd: bruin haar, baard (bij de gehoornde helm zie je het gezicht niet)
  const hx = mx + 0.3, hy = 11 + wip;
  if (U.helm === 'kap') {
    // een diepe kap zonder gezicht, alleen twee groene ogen
    vlak(ctx, [[hx - 5, hy + 5.6], [hx - 4.8, hy - 2], [hx - 1.6, hy - 6.6], [hx + 0.6, hy - 7.4], [hx + 4.4, hy - 3], [hx + 5, hy + 5.6]], '#1a2424');
    ovaal(ctx, hx, hy + 0.8, 3.4, 4.2, '#050808');
    for (const dx of [-1.3, 1.3]) { ovaal(ctx, hx + dx, hy + 0.2, 0.95, 0.6, 'rgba(122,255,200,0.5)'); ovaal(ctx, hx + dx, hy + 0.2, 0.5, 0.35, '#d8fff0'); }
    lijn(ctx, hx - 4.6, hy - 1, hx - 1.6, hy - 6.4, 'rgba(122,255,200,0.35)', 0.4);
  } else if (U.helm === 'draak') {
    // een helm als drakenschedel: donker vizier met gele ogen, tanden, gebogen horens, stekels op de kruin
    ovaal(ctx, hx, hy + 0.2, 4.6, 5.4, staal);
    ovaal(ctx, hx - 1.6, hy + 0.6, 2, 4.4, 'rgba(0,0,0,0.25)');
    vlak(ctx, [[hx - 2.4, hy - 1.4], [hx + 2.4, hy - 1.4], [hx + 3.6, hy + 1.8], [hx - 3.6, hy + 1.8]], '#0a0606');
    for (const dx of [-1.2, 1.2]) ovaal(ctx, hx + dx, hy + 0.2, 0.6, 0.45, '#ffb030');
    for (let i = -2; i <= 2; i++) vlak(ctx, [[hx + i * 1.3 - 0.4, hy + 1.8], [hx + i * 1.3 + 0.4, hy + 1.8], [hx + i * 1.3, hy + 3]], '#f2e8d0');
    for (const sg of [-1, 1]) {
      ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx + sg * 3, hy - 3.4); ctx.quadraticCurveTo(hx + sg * 5.4, hy - 8, hx + sg * 8.4, hy - 7.4); ctx.stroke();
      ctx.lineCap = 'butt';
    }
    for (const dx of [-2, 0, 2]) vlak(ctx, [[hx + dx - 0.6, hy - 4.6], [hx + dx + 0.6, hy - 4.6], [hx + dx, hy - 6.6]], U.schubben || '#b84a30');
  } else if (U.helm === 'lava') {
    // een helm van zwart gesteente met gloeiende barsten
    vlak(ctx, [[hx - 4.6, hy + 4.4], [hx - 4.8, hy - 2.4], [hx - 2.6, hy - 5.8], [hx + 0.8, hy - 6.4], [hx + 4.2, hy - 4.6], [hx + 4.8, hy + 4.4]], staal);
    blok(ctx, hx - 3.6, hy - 0.4, 7.2, 1.3, '#ff7a20');
    blok(ctx, hx - 3.2, hy - 0.1, 6.4, 0.6, '#ffe0a0');
    for (const [x1, y1, x2, y2] of [[-3, -5, -1.4, -2], [2, -5.6, 2.8, -2.4], [-4, 2, -2, 4]]) { lijn(ctx, hx + x1, hy + y1, hx + x2, hy + y2, 'rgba(255,120,20,0.5)', 1.1); lijn(ctx, hx + x1, hy + y1, hx + x2, hy + y2, '#ffb050', 0.4); }
    for (const sg of [-1, 1]) vlak(ctx, [[hx + sg * 2.4, hy - 4.8], [hx + sg * 4.4, hy - 3.6], [hx + sg * 4.6, hy - 8]], staalD);
  } else if (U.helm === 'horens') {
    ovaal(ctx, hx, hy + 0.4, 4.6, 5.6, staal);
    ovaal(ctx, hx - 1.6, hy + 0.8, 2.2, 4.6, 'rgba(0,0,0,0.25)');
    ovaal(ctx, hx + 1.4, hy - 2.6, 1.6, 1.4, 'rgba(255,255,255,0.18)');
    blok(ctx, hx - 3.4, hy - 0.4, 6.8, 1.2, '#0a0a0c');
    blok(ctx, hx - 3, hy - 0.2, 6, 0.7, 'rgba(255,60,40,0.95)');
    for (const dy of [2.2, 3.6]) blok(ctx, hx - 0.3, hy + dy, 0.6, 0.9, '#0a0a0c');
    for (const sg of [-1, 1]) {
      ctx.strokeStyle = '#d8ccb4'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx + sg * 3.8, hy - 2.4); ctx.quadraticCurveTo(hx + sg * 7.6, hy - 4, hx + sg * 6.6, hy - 8.4); ctx.stroke();
      ctx.strokeStyle = '#3a3026'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(hx + sg * 6.9, hy - 6.8); ctx.lineTo(hx + sg * 6.6, hy - 8.4); ctx.stroke();
      ctx.lineCap = 'butt';
    }
  } else {
    lichtBlok(ctx, hx - 1.4, hy + 3.2, 2.8, 2.2, tint(huid, -0.1), 0.15);
    vlak(ctx, [[hx - 3.8, hy + 0.6], [hx + 3.8, hy + 0.6], [hx + 3, hy + 5.4], [hx, hy + 7.4], [hx - 3, hy + 5.4]], haar);
    gezicht(ctx, hx, hy, { huid, brauw: 'zwaar', mond: 'streng', brauwKleur: '#2a1a10' }, 3.5, 4);
    vlak(ctx, [[hx - 2.6, hy + 2.4], [hx + 2.6, hy + 2.4], [hx + 1.8, hy + 5.4], [hx, hy + 6.6], [hx - 1.8, hy + 5.4]], haar);
    lijn(ctx, hx - 1, hy + 3.1, hx + 1.2, hy + 3.1, '#7a3a30', 0.55);
    ovaal(ctx, hx, hy - 2.6, 4.5, 3.2, haar);
    vlak(ctx, [[hx - 4.4, hy - 1.6], [hx - 3.2, hy + 3.6], [hx - 2.6, hy - 0.6]], haar);
    ovaal(ctx, hx + 1.8, hy - 4.4, 1.6, 0.8, 'rgba(255,255,255,0.18)');
  }
  if (U.helm === 'vleugels') {
    // gouden helm over het haar, met witte vleugels
    vlak(ctx, [[hx - 4.4, hy - 0.8], [hx - 4, hy - 4.2], [hx, hy - 6.2], [hx + 4, hy - 4.2], [hx + 4.4, hy - 0.8]], staal);
    blok(ctx, hx - 4.6, hy - 1.4, 9.2, 1.2, staalD);
    lijn(ctx, hx, hy - 6, hx, hy - 0.6, '#fff0a0', 0.8);
    blok(ctx, hx - 0.5, hy - 1.4, 1, 3.4, staalD);
    for (const sg of [-1, 1]) {
      for (let i = 0; i < 3; i++) vlak(ctx, [[hx + sg * 4, hy - 2.6 - i * 0.6], [hx + sg * (8.4 - i * 0.8), hy - 6.6 - i * 1.6], [hx + sg * (7 - i * 0.8), hy - 3.6 - i * 1.2]], i % 2 ? '#e8e6e0' : '#ffffff');
    }
  } else if (U.helm === 'wolfskop') {
    // de kop van een grijze wolf als kap, de vacht valt op de rug
    ovaal(ctx, hx, hy - 3.4, 5, 3.6, '#7a7672');
    ovaal(ctx, hx - 1.4, hy - 4.2, 2, 1.4, '#9a9590');
    for (const sg of [-1, 1]) vlak(ctx, [[hx + sg * 1.6, hy - 5.6], [hx + sg * 4.2, hy - 6], [hx + sg * 3.6, hy - 9.2]], '#6a6662');
    for (const sg of [-1, 1]) vlak(ctx, [[hx + sg * 2.4, hy - 6], [hx + sg * 3.6, hy - 6.2], [hx + sg * 3.3, hy - 8.2]], '#c8a8a0');
    vlak(ctx, [[hx - 2.6, hy - 2], [hx + 2.6, hy - 2], [hx + 1.6, hy + 0.2], [hx - 1.6, hy + 0.2]], '#8a8580');
    ovaal(ctx, hx, hy - 0.2, 0.9, 0.6, '#1a1a1a');
    ovaal(ctx, hx - 1.8, hy - 3, 0.5, 0.4, '#e8c040'); ovaal(ctx, hx + 1.8, hy - 3, 0.5, 0.4, '#e8c040');
    for (const sg of [-1, 1]) ovaal(ctx, hx + sg * 4.6, hy + 2, 1.4, 3.4, '#7a7672');
  } else if (U.helm === 'zon') {
    // gouden diadeem met een zonnesteen
    blok(ctx, hx - 4.2, hy - 3.4, 8.4, 1.1, '#ffcc40');
    ovaal(ctx, hx, hy - 3.6, 1.1, 1.1, '#fff4b0');
    for (const sg of [-1, 1]) vlak(ctx, [[hx + sg * 1.4, hy - 3.6], [hx + sg * 3.4, hy - 3.6], [hx + sg * 2.2, hy - 6]], '#ffcc40');
    vlak(ctx, [[hx - 0.8, hy - 4.2], [hx + 0.8, hy - 4.2], [hx, hy - 7.4]], '#ffcc40');
  } else if (U.helm === 'sterrenkroon') {
    // een kroon van zwevende sterren en zilverwitte ogen
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i / 4) * Math.PI;
      const sx = hx + Math.cos(a) * 4.8, sy = hy - 6 + Math.sin(a) * 2 + ((beeld + i) % 2 ? -0.3 : 0.3);
      ovaal(ctx, sx, sy, 1.2, 1.2, 'rgba(200,190,255,0.35)');
      vlak(ctx, [[sx, sy - 1.3], [sx + 0.35, sy - 0.35], [sx + 1.3, sy], [sx + 0.35, sy + 0.35], [sx, sy + 1.3], [sx - 0.35, sy + 0.35], [sx - 1.3, sy], [sx - 0.35, sy - 0.35]], '#ffffff');
    }
    for (const dx of [-1.25, 1.35]) ovaal(ctx, hx + dx, hy - 0.3, 0.55, 0.4, '#e8e0ff');
  } else if (U.helm === 'kroon') {
    // zwevende kroon met blauw licht, gloeiende ogen
    const ky = hy - 9.6 + (beeld % 2 ? -0.4 : 0);
    const g = ctx.createRadialGradient(hx, ky, 0.4, hx, ky, 5.2);
    g.addColorStop(0, 'rgba(140,210,255,0.7)'); g.addColorStop(1, 'rgba(140,210,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, ky, 5.2, 0, Math.PI * 2); ctx.fill();
    vlak(ctx, [[hx - 3.6, ky + 1.6], [hx - 3.9, ky - 1.6], [hx - 1.9, ky], [hx, ky - 2.8], [hx + 1.9, ky], [hx + 3.9, ky - 1.6], [hx + 3.6, ky + 1.6]], '#b8c2d2');
    blok(ctx, hx - 3.7, ky + 0.9, 7.4, 0.9, '#e4ecf6');
    ovaal(ctx, hx, ky + 0.2, 0.6, 0.6, '#9fe0ff');
    for (const dx of [-1.25, 1.35]) { ovaal(ctx, hx + dx, hy - 0.3, 0.9, 0.6, 'rgba(140,220,255,0.6)'); ovaal(ctx, hx + dx, hy - 0.3, 0.45, 0.35, '#e8f8ff'); }
  }
  // tweehandig zwaard: een brede, dikke kling met bloedgeul, brede pareerstang en een lange greep
  const zwaard = (x1, y1, x2, y2) => {
    const hoek = Math.atan2(y2 - y1, x2 - x1);
    const dx = Math.cos(hoek), dy = Math.sin(hoek), nx = -dy, ny = dx;
    const br = 1.9;   // halve breedte van de kling bij de pareerstang
    if (U.gloed) {
      ctx.strokeStyle = U.gloed; ctx.lineWidth = 4.6; ctx.lineCap = 'round'; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(x1 + dx * 1.5, y1 + dy * 1.5); ctx.lineTo(x2 + dx * 1.5, y2 + dy * 1.5); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    vlak(ctx, [[x1 + nx * br, y1 + ny * br], [x2 + nx * 0.5 + dx * 0.4, y2 + ny * 0.5 + dy * 0.4], [x2 + dx * 1.8, y2 + dy * 1.8], [x2 - nx * 0.5 + dx * 0.4, y2 - ny * 0.5 + dy * 0.4], [x1 - nx * br, y1 - ny * br]], U.kling || '#dfe3e9');
    vlak(ctx, [[x1 - nx * br, y1 - ny * br], [x2 - nx * 0.5 + dx * 0.4, y2 - ny * 0.5 + dy * 0.4], [x2 + dx * 1.8, y2 + dy * 1.8], [x2, y2], [x1, y1]], 'rgba(60,70,90,0.28)');
    lijn(ctx, x1 + dx * 2.5, y1 + dy * 2.5, x1 + (x2 - x1) * 0.85, y1 + (y2 - y1) * 0.85, U.gloed || 'rgba(110,120,140,0.55)', 0.7);   // bloedgeul
    lijn(ctx, x1 + nx * br * 0.8, y1 + ny * br * 0.8, x2 + nx * 0.4, y2 + ny * 0.4, 'rgba(255,255,255,0.75)', 0.5);
    lijn(ctx, x1 - nx * 4, y1 - ny * 4, x1 + nx * 4, y1 + ny * 4, goud, 1.7);   // brede pareerstang
    ovaal(ctx, x1 - nx * 4, y1 - ny * 4, 0.9, 0.9, goud);
    ovaal(ctx, x1 + nx * 4, y1 + ny * 4, 0.9, 0.9, goud);
    lijn(ctx, x1, y1, x1 - dx * 5, y1 - dy * 5, '#5a3d22', 1.7);   // lange greep voor twee handen
    lijn(ctx, x1 - dx * 1.2, y1 - dy * 1.2, x1 - dx * 4.6, y1 - dy * 4.6, 'rgba(0,0,0,0.3)', 0.6);
    ovaal(ctx, x1 - dx * 5.6, y1 - dy * 5.6, 1.2, 1.2, goud);
  };
  const arm = (ax, ay, bx, by) => lijn(ctx, ax, ay, bx, by, staal, 2.6);
  let kling;
  if (houding === 'lopen') {
    // zwaard schuin voor je uit, met beide handen op de greep
    arm(mx - 5.4, 19.8 + wip, mx + 5.3, 24.8 + wip);
    zwaard(mx + 6, 22 + wip, mx + 9.6, 5 + wip);
    kling = [mx + 6, 22 + wip, mx + 9.6, 5 + wip];
    arm(mx + 5.4, 19.6 + wip, mx + 6, 22 + wip);
    hand(ctx, mx + 5.4, 24.8 + wip, staalD, 1.7);
    hand(ctx, mx + 6, 22.4 + wip, staalD, 1.7);
  } else if (houding === 'hoog') {
    arm(mx - 5.4, 19.8, mx + 4.6, 19.8);
    zwaard(mx + 5, 15.4, mx + 7.4, -3);
    kling = [mx + 5, 15.4, mx + 7.4, -3];
    arm(mx + 5.4, 19.6, mx + 5, 17.2);
    hand(ctx, mx + 4.6, 19.8, staalD, 1.7);
    hand(ctx, mx + 5, 17.2, staalD, 1.7);
  } else {
    arm(mx - 5.4, 19.8, mx + 2.4, 19.6);
    zwaard(mx + 5, 20, mx + 22.6, 25.6);
    kling = [mx + 5, 20, mx + 22.6, 25.6];
    arm(mx + 5.4, 19.6, mx + 5.2, 20.4);
    hand(ctx, mx + 2.4, 19.6, staalD, 1.7);
    hand(ctx, mx + 5.4, 20.4, staalD, 1.7);
    ctx.strokeStyle = U.gloed || 'rgba(255,255,255,0.4)'; ctx.lineWidth = U.gloed ? 1.1 : 0.7;
    ctx.beginPath(); ctx.arc(mx + 4, 17, 15, -1.2, 0.4); ctx.stroke();
  }
  // deeltjes om de koning heen (per beeld anders, zodat het beweegt)
  const d = U.deeltjes;
  if (d === 'bliksem') {
    const [bx, by, ex, ey] = kling;
    ctx.strokeStyle = '#bfe8ff'; ctx.lineWidth = 0.8; ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const t = i / 6; const z = (i + beeld) % 2 ? 1.6 : -1.6; const x = bx + (ex - bx) * t + z; const y = by + (ey - by) * t - z * 0.6; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.lineWidth = 0.6; ctx.beginPath();
    const z0 = beeld % 2 ? 1 : -1;
    ctx.moveTo(mx - 8, 14 + z0); ctx.lineTo(mx - 6.4, 17); ctx.lineTo(mx - 8.4, 19 - z0); ctx.lineTo(mx - 6.6, 22);
    ctx.stroke();
  } else if (d === 'vuur') {
    // vlammen langs de kling
    const [bx, by, ex, ey] = kling;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5, x = bx + (ex - bx) * t, y = by + (ey - by) * t, h = 1.6 + ((beeld + i) % 3) * 0.6;
      vlak(ctx, [[x - 1, y], [x + 1, y], [x + 0.2, y - h * 1.6]], 'rgba(255,140,30,0.85)');
      vlak(ctx, [[x - 0.5, y], [x + 0.5, y], [x + 0.1, y - h]], 'rgba(255,230,120,0.95)');
    }
    for (const [dx, dy] of [[-8, 12], [8, 16], [-6, 4]]) ovaal(ctx, mx + dx, dy - (beeld % 4) * 1.2, 0.6, 0.6, '#ffb040');
  } else if (d === 'schim') {
    // groene flarden die opstijgen
    for (const [dx, dy, i] of [[-8, 18, 0], [8, 14, 1], [-6, 6, 2], [6, 26, 3]]) {
      const y = dy - ((beeld + i) % 4) * 1.4;
      ctx.strokeStyle = 'rgba(122,255,200,0.55)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(mx + dx, y + 2); ctx.quadraticCurveTo(mx + dx + 1.4, y, mx + dx, y - 2); ctx.stroke();
    }
  } else if (d === 'stralen') {
    for (const [dx, dy, i] of [[-8, 10, 0], [8, 8, 1], [-9, 22, 2], [9, 20, 3]]) {
      const l = 1 + ((beeld + i) % 2) * 0.8;
      lijn(ctx, mx + dx - l, dy, mx + dx + l, dy, '#fff0a0', 0.5); lijn(ctx, mx + dx, dy - l, mx + dx, dy + l, '#fff0a0', 0.5);
    }
  } else if (d === 'rook') {
    for (const [dx, dy, i] of [[-7, 12, 0], [7, 8, 1], [-5, 2, 2]]) ovaal(ctx, mx + dx, dy - ((beeld + i) % 4) * 1.2, 1.6, 1.2, 'rgba(60,54,50,0.55)');
    for (const [dx, dy, i] of [[-8, 20, 0], [8, 16, 1], [5, 3, 2]]) ovaal(ctx, mx + dx, dy - ((beeld + i) % 4) * 1.4, 0.55, 0.55, '#ff8a2a');
  } else if (d === 'sterren') {
    for (const [dx, dy, i] of [[-9, 8, 0], [9, 12, 1], [-8, 24, 2], [8, 26, 3], [-3, 0, 4]]) {
      if ((beeld + i) % 3 === 0) continue;
      const r0 = (beeld + i) % 2 ? 1.1 : 0.7;
      vlak(ctx, [[mx + dx, dy - r0], [mx + dx + 0.3, dy - 0.3], [mx + dx + r0, dy], [mx + dx + 0.3, dy + 0.3], [mx + dx, dy + r0], [mx + dx - 0.3, dy + 0.3], [mx + dx - r0, dy], [mx + dx - 0.3, dy - 0.3]], '#ffffff');
    }
  } else if (d === 'sintels' || d === 'vonken' || d === 'sneeuw') {
    const kleur = d === 'sintels' ? '#ff6a3a' : d === 'vonken' ? '#fff0a0' : '#ffffff';
    const plek = [[-7, 9], [8, 12], [-9, 20], [9, 24], [-5, 4], [4, 2]];
    plek.forEach(([dx, dy], i) => {
      const y = dy + ((beeld + i) % 4) * (d === 'sneeuw' ? 1.2 : -1.2);
      if (d === 'sneeuw') { ovaal(ctx, mx + dx, y, 0.7, 0.7, kleur); }
      else if (d === 'vonken') { lijn(ctx, mx + dx - 0.9, y, mx + dx + 0.9, y, kleur, 0.5); lijn(ctx, mx + dx, y - 0.9, mx + dx, y + 0.9, kleur, 0.5); }
      else ovaal(ctx, mx + dx, y, 0.55, 0.55, kleur);
    });
  }
  ctx.globalAlpha = 1;
}


// ---------- Dorpelingen en de hoofdpersonen van de proloog (geen strijder, geen gouden ring bij dorpelingen)
// def: kleur (tuniek of jurk), rok (true = jurk), haar, huid, muts ('geen', 'muts', 'hoed', 'doek', 'kap', 'cirkel'),
//      baard (kleur of leeg), stok (true), schaal (kind = kleiner), schort (kleur), band (gordel)
function burger(ctx, houding, beeld, def = {}) {
  const huid = def.huid || '#e0bd9a';
  const tuniek = def.kleur || '#8a6a44';
  const haar = def.haar || '#5a3d22';
  const sc = def.schaal || 1;
  const wip = houding === 'lopen' && beeld % 2 ? -0.7 : 0;
  const pas = houding === 'lopen' ? [0, 1.5, 0, -1.5][beeld] : 0;
  const wapper = houding === 'lopen' ? [0, 1, 0, -1][beeld] : 0;
  const mx = 13;
  ctx.save();
  ctx.translate(mx, 34);
  ctx.scale(sc, sc);
  ctx.translate(-mx, -34);
  const lang = !!def.rok;
  // benen of onderkant van de jurk
  if (lang) {
    vlak(ctx, [[mx - 4.4, 24 + wip], [mx + 4.4, 24 + wip], [mx + 6 - wapper * 0.4, 33.4], [mx - 6 - wapper * 0.4, 33.4]], tint(tuniek, -0.1));
    blok(ctx, mx - 6, 32.4, 12, 1.1, tint(tuniek, -0.35));
    lijn(ctx, mx + 1.6, 25 + wip, mx + 2.6 - wapper * 0.3, 33, 'rgba(255,255,255,0.14)', 0.8);
    vlak(ctx, [[mx - 2.8 + pas * 0.3, 33.2], [mx - 0.4 + pas * 0.3, 33.2], [mx - 0.2 + pas * 0.3, 34.2], [mx - 3 + pas * 0.3, 34.2]], '#3b2a1a');
    vlak(ctx, [[mx + 0.6 - pas * 0.3, 33.2], [mx + 3 - pas * 0.3, 33.2], [mx + 3.2 - pas * 0.3, 34.2], [mx + 0.4 - pas * 0.3, 34.2]], '#3b2a1a');
  } else {
    benen(ctx, mx, wip, pas, { top: 27, b: 2.8, sp: 2, been: [def.broek || '#6b5236', tint(def.broek || '#6b5236', 0.1)], laars: '#3b2a1a', laarsH: 2.6 });
    vlak(ctx, [[mx - 4.4, 25.4 + wip], [mx + 4.4, 25.4 + wip], [mx + 5, 29.4 + wip], [mx - 5, 29.4 + wip]], tint(tuniek, -0.14));
  }
  // romp
  lichtBlok(ctx, mx - 4, 17.4 + wip, 8, lang ? 9.4 : 8.4, tuniek, 0.22);
  if (def.schort) {
    vlak(ctx, [[mx - 3, 21 + wip], [mx + 3, 21 + wip], [mx + 3.6, 30 + wip], [mx - 3.6, 30 + wip]], def.schort);
    lijn(ctx, mx - 3, 21 + wip, mx + 3, 21 + wip, tint(def.schort, -0.25), 0.5);
  }
  if (def.band !== false) blok(ctx, mx - 4, 24.4 + wip, 8, 1, def.band || '#4a3220');
  if (def.kraag) vlak(ctx, [[mx - 3, 17 + wip], [mx + 3, 17 + wip], [mx + 1.6, 19.6 + wip], [mx - 1.6, 19.6 + wip]], def.kraag);
  // armen
  const handKleur = huid;
  arm(ctx, mx - 4.2, 18.6 + wip, mx - 5.2 + wapper * 0.5, 25 + wip, tint(tuniek, -0.12), 2.2);
  arm(ctx, mx + 4.2, 18.6 + wip, mx + 5.4 - wapper * 0.5, 25 + wip, tint(tuniek, 0.05), 2.2);
  ovaal(ctx, mx - 5.2 + wapper * 0.5, 25.6 + wip, 1.3, 1.3, handKleur);
  ovaal(ctx, mx + 5.4 - wapper * 0.5, 25.6 + wip, 1.3, 1.3, handKleur);
  if (def.stok) {
    lijn(ctx, mx + 6.4, 34, mx + 6.4, 8 + wip, '#6b4a2b', 1.1);
    ovaal(ctx, mx + 6.4, 7.6 + wip, 1.4, 1.4, '#d8b94a');
    ovaal(ctx, mx + 5.4, 25.6 + wip, 1.4, 1.4, handKleur);
  }
  if (def.korf) {
    ovaal(ctx, mx - 6.6, 26 + wip, 3, 2.2, '#9a7a3a');
    ovaal(ctx, mx - 6.6, 24.8 + wip, 3, 0.9, '#d0a64a');
  }
  // hoofd
  const hx = mx + 0.2;
  const hy = 12 + wip;
  hals(ctx, hx, hy, huid);
  gezicht(ctx, hx, hy, { huid, brauw: def.brauw || 'recht', mond: def.mond || 'lach', brauwKleur: tint(haar, -0.2) }, 3.5, 3.9);
  if (def.baard) {
    vlak(ctx, [[hx - 3.2, hy + 1.4], [hx + 3.2, hy + 1.4], [hx + 2.4, hy + 6.6], [hx, hy + 7.6], [hx - 2.4, hy + 6.6]], def.baard);
    ovaal(ctx, hx, hy + 2.8, 1.5, 0.5, tint(def.baard, 0.18));
  }
  const muts = def.muts || 'geen';
  if (muts === 'geen') {
    ovaal(ctx, hx - 0.1, hy - 3, 3.9, 2.1, haar);
    ovaal(ctx, hx - 3.2, hy - 0.4, 1.1, 2.2, tint(haar, -0.15));
    ovaal(ctx, hx + 3.3, hy - 0.6, 1, 2, tint(haar, 0.1));
    if (def.vlecht) { lijn(ctx, hx - 3.4, hy + 0.6, hx - 4.2, hy + 7 + wapper * 0.2, haar, 1.5); ovaal(ctx, hx - 4.3, hy + 7.4, 0.8, 0.8, '#c23a2e'); }
  } else if (muts === 'muts') {
    ovaal(ctx, hx, hy - 3, 4.1, 2.8, def.mutsKleur || '#8a5a3a');
    blok(ctx, hx - 4, hy - 1.6, 8, 1.1, tint(def.mutsKleur || '#8a5a3a', -0.25));
  } else if (muts === 'hoed') {
    ovaal(ctx, hx, hy - 2, 6.4, 1.5, def.mutsKleur || '#c9a85a');
    ovaal(ctx, hx, hy - 3.6, 3.2, 2.2, def.mutsKleur || '#c9a85a');
    ovaal(ctx, hx - 0.8, hy - 4.2, 1.2, 0.6, 'rgba(255,255,255,0.3)');
  } else if (muts === 'doek') {
    ovaal(ctx, hx, hy - 2.4, 4.2, 2.6, def.mutsKleur || '#f0ece0');
    vlak(ctx, [[hx - 4, hy - 1], [hx + 4, hy - 1], [hx + 4.4, hy + 2.8], [hx - 4.4, hy + 2.8]], 'rgba(0,0,0,0)');
    ovaal(ctx, hx - 3.8, hy + 0.6, 1, 2.6, def.mutsKleur || '#f0ece0');
    ovaal(ctx, hx + 3.8, hy + 0.6, 1, 2.6, def.mutsKleur || '#f0ece0');
  } else if (muts === 'kap') {
    vlak(ctx, [[hx - 4.4, hy + 1], [hx - 3, hy - 3.6], [hx, hy - 4.8], [hx + 3, hy - 3.6], [hx + 4.4, hy + 1], [hx + 3.8, hy + 4], [hx - 3.8, hy + 4]], def.mutsKleur || '#4a3a2a');
    ovaal(ctx, hx, hy + 0.4, 2.9, 3.2, huid);
    ovaal(ctx, hx - 1.4, hy - 0.2, 0.5, 0.5, '#2a1b12');
    ovaal(ctx, hx + 1.4, hy - 0.2, 0.5, 0.5, '#2a1b12');
    lijn(ctx, hx - 1, hy + 2.2, hx + 1, hy + 2.2, '#7a3a30', 0.5);
  } else if (muts === 'cirkel') {
    ovaal(ctx, hx - 0.1, hy - 3, 3.9, 2.1, haar);
    ctx.strokeStyle = '#e3c04a'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(hx, hy - 3.2, 3.6, 1.1, 0, 0, Math.PI * 2); ctx.stroke();
    ovaal(ctx, hx, hy - 4.3, 0.7, 0.7, '#e3c04a');
  }
  ctx.restore();
}

export const HEREN = {
  // De grote Beul van Zwartenmark, eindbaas van level 10 (dezelfde tekening als de gewone beul, op 130%).
  beul: { teken: (ctx, houding, beeld, def) => tekenBeul(ctx, houding, beeld, (def && def.kleur) || ROOD), brede: 16, schaal: 1.6 },
  // De Ravenmagiër, Ottgers tovenaar (level 10, later jouw held): de tekening van soldaten.js op 145%.
  ravenmagier: { teken: (ctx, houding, beeld, def) => tekenRavenmagier(ctx, houding, beeld, (def && def.kleur) || ROOD), brede: 12, schaal: 1.45, schiet: true },
  reinout: { teken: reinout, brede: 11 },
  mechteld: { teken: mechteld, brede: 9.6 },
  hademar: { teken: hademar, brede: 12 },
  brandt: { teken: brandt, brede: 10.4 },
  aleid: { teken: aleid, brede: 10.6 },
  // Winkelhelden (0.156.0)
  odila: { teken: odila, brede: 10.4 },
  morwen: { teken: morwen, brede: 10 },
  lysbet: { teken: lysbet, brede: 9.6 },
  hugo: { teken: hugo, brede: 11.6 },
  amara: { teken: amara, brede: 10.4 },
  leeuw: { teken: leeuw, brede: 13, zonderRing: true },
  dirk: { teken: (ctx, houding, beeld, def) => tekenRuiterHeld(ctx, houding, beeld, (def && def.accent) || ROOD), brede: 18, schaal: 1.25 },
  lambrecht: { teken: lambrecht, brede: 11.5 },
  everhard: { teken: everhard, brede: 11.2 },
  rutger: { teken: rutger, brede: 12 },
  viking: { teken: viking, brede: 13 },
  valkenier: { teken: valkenier, brede: 10.2 },
  ottger: { teken: ottger, brede: 10.5 },
  koning: { teken: koning, brede: 11 },
  // Wie rondloopt in het dorp (proloog). Alleen de hoofdpersonen krijgen de gouden ring.
  burger: { teken: burger, brede: 8, zonderRing: true },
  hoofdpersoon: { teken: burger, brede: 9 },
};

// iPhone (0.138.2): een weggegooid doek houdt zijn geheugen vast tot de opruimer langskomt.
// Breedte en hoogte op 0 geeft het meteen terug.
const vrijgeven = (c) => { c.width = 0; c.height = 0; };

export const heeftFiguur = (sleutel) => !!sleutel && Object.prototype.hasOwnProperty.call(HEREN, sleutel);

// Bouwt een plaatje: schaduw met ring, contour, figuur. Tekent in een ruimte van 26 bij 38
// (voeten op y = 34, midden x = 13), vergroot naar 130% zoals de oude koning.
export function maakHeer(sleutel, houding, beeld, spiegel = false, def = {}) {
  const heer = HEREN[sleutel];
  const w = Math.ceil(B * SCHERPTE);
  const h = Math.ceil(H * SCHERPTE);
  const nieuw = () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.scale(SCHERPTE, SCHERPTE);
    ctx.translate(B / 2, AY);
    ctx.scale(heer.schaal || 1.3, heer.schaal || 1.3);   // de grote Beul (level 10) is groter dan een heer
    ctx.translate(-13, -34);
    return [c, ctx];
  };
  const [fig, fctx] = nieuw();
  const oudeKleur = ROOD;
  if (def.accent) ROOD = def.accent;
  try { heer.teken(fctx, houding, beeld, def); } finally { ROOD = oudeKleur; }
  const sil = document.createElement('canvas');
  sil.width = w; sil.height = h;
  const sctx = sil.getContext('2d');
  sctx.drawImage(fig, 0, 0);
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = OMLIJN;
  sctx.fillRect(0, 0, w, h);
  const uit = document.createElement('canvas');
  uit.width = w; uit.height = h;
  const u = uit.getContext('2d');
  if (spiegel) { u.translate(w, 0); u.scale(-1, 1); }
  u.save();
  u.scale(SCHERPTE, SCHERPTE);
  u.translate(B / 2, AY);
  u.scale(1.3, 1.3);
  u.translate(-13, -34);
  if (heer.zonderRing) schaduw(u, 13, heer.brede);
  else grond(u, 13, heer.brede);
  u.restore();
  const r = 1.15;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    u.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r);
  }
  u.drawImage(fig, 0, 0);
  vrijgeven(fig); vrijgeven(sil);
  return { doek: uit, b: B, h: H, ax: B / 2, ay: AY };
}

// Zelfde vorm als tekenKoning in kunst.js: rechts en links met vier loopbeelden,
// en houdingen.sla met twee beelden (wapen hoog, de slag).
export function tekenHeer(naam, def) {
  const sleutel = def.figuur;
  const set = (lijst) => ({
    rechts: lijst.map(([hd, bd]) => maakHeer(sleutel, hd, bd, false, def).doek),
    links: lijst.map(([hd, bd]) => maakHeer(sleutel, hd, bd, true, def).doek),
    b: B, h: H, ax: B / 2, ay: AY,
  });
  const beelden = set([['lopen', 0], ['lopen', 1], ['lopen', 2], ['lopen', 3]]);
  beelden.houdingen = { sla: set([['hoog', 0], ['slag', 0]]) };
  if (HEREN[sleutel] && HEREN[sleutel].schiet) beelden.houdingen.schiet = set([['aan', 0], ['los', 0]]);   // de Ravenmagiër schiet bliksem
  return beelden;
}

// Silhouet voor de zwarte silhouettoets
export function maakSilhouet(beeld) {
  const c = document.createElement('canvas');
  c.width = beeld.width; c.height = beeld.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(beeld, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}
