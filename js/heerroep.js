// HEERROEP (0.142.0): de rode heer roept in elk level, in een tekstwolkje boven zijn hoofd,
// zoals Rutger op zijn dijk in White Dike (zeeleven.js).
// - roep(tekst): een zin uit campagne.json (berichten met "bubbel": true, via verhaal.js).
// - af en toe een losse kreet uit missie.kreten, als er even niets gezegd is.
// Staat de heer niet op de kaart (of is hij dood), dan valt het wolkje weg.
import { HALVE_BREEDTE as HB, HALVE_HOOGTE as HH } from './iso.js';

const DUUR = 6;          // seconden dat een wolkje blijft staan
const BREED = 230;       // breedste regel in pixels (wereld)

export function maakHeerRoep({ koning = () => null, kreten = [], toeval = Math.random } = {}) {
  let t = 0;
  let wolk = null;                       // { tekst, tot }
  let kreetKlok = 70 + toeval() * 30;    // eerste losse kreet pas na ruim een minuut
  const rij = [];                        // zinnen die wachten tot het vorige wolkje weg is

  const levend = () => { const k = koning(); return k && !k.dood && k.leven > 0 ? k : null; };

  function roep(tekst) {
    if (!tekst) return;
    if (wolk) rij.push(tekst); else wolk = { tekst, tot: t + DUUR };
    kreetKlok = Math.max(kreetKlok, 35);
  }

  function stap(dt) {
    t += dt;
    if (wolk && t > wolk.tot) { wolk = null; if (rij.length) wolk = { tekst: rij.shift(), tot: t + DUUR }; }
    if (!levend()) { wolk = null; rij.length = 0; return; }
    kreetKlok -= dt;
    if (kreetKlok <= 0) {
      kreetKlok = 40 + toeval() * 30;
      if (!wolk && kreten.length) wolk = { tekst: kreten[Math.floor(toeval() * kreten.length)], tot: t + DUUR };
    }
  }

  // Tekst in regels knippen die passen.
  function regels(ctx, tekst) {
    const uit = [];
    let r = '';
    for (const w of tekst.split(' ')) {
      const probeer = r ? r + ' ' + w : w;
      if (r && ctx.measureText(probeer).width > BREED) { uit.push(r); r = w; } else r = probeer;
    }
    if (r) uit.push(r);
    return uit;
  }

  // Tekenen in wereldcoördinaten (de camera staat al goed), boven alles uit.
  function tekenBoven(ctx) {
    const k = levend();
    if (!wolk || !k) return;
    const x = (k.x - k.y) * HB;
    const y = (k.x + k.y) * HH - (k.hoogte || 0) - 62;
    ctx.save();
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const rs = regels(ctx, wolk.tekst);
    const breed = Math.max(...rs.map((r) => ctx.measureText(r).width)) + 18;
    const hoog = rs.length * 15 + 10;
    const over = (wolk.tot - t) / DUUR;
    ctx.globalAlpha = Math.max(0, Math.min(1, over * 5, (1 - over) * 8 + 0.2));
    const l = x - breed / 2;
    const b = y - hoog;
    ctx.fillStyle = 'rgba(255, 252, 240, 0.96)';
    ctx.strokeStyle = '#6a1a14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(l, b, breed, hoog, 8); else ctx.rect(l, b, breed, hoog);
    ctx.fill();
    ctx.stroke();
    // het puntje naar de heer
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 0.5);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 6, y - 0.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 6, y);
    ctx.stroke();
    ctx.fillStyle = '#3a1210';
    rs.forEach((r, i) => ctx.fillText(r, x, b + 17 + i * 15));
    ctx.restore();
  }

  return { roep, kan: () => !!levend(), stap, tekenBoven, wolk: () => wolk, wacht: () => rij.length };
}
