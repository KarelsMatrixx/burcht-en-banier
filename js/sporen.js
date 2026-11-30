// Sporen in de sneeuw (level 9): wie loopt laat voetstappen achter, paarden hoefjes en belegeringstuig
// twee wielsporen. Ze sneeuwen langzaam dicht; in de storm gaat dat vier keer zo snel. Na een storm
// zie je dus vooral waar rood daarna nog gelopen heeft.
//
// maakSporen({ kaart, eenheden, storm }) -> { stap(dt), teken(ctx, links, boven, rechts, onder) }

import { SOORT } from './eenheden.js';

const HB = 32;
const HH = 16;
const MAX = 2400;        // zoveel afdrukken tegelijk (een ring: de oudste valt eraf)
const LEVEN = 45;        // seconden tot een spoor dichtgesneeuwd is
const AFSTAND = 0.42;    // om de zoveel tegel een afdruk

const WIEL = new Set(['RAM', 'KATAPULT', 'TOREN', 'TREBUCHET', 'BALLISTA'].map((n) => SOORT[n]).filter((n) => n !== undefined));
const HOEF = new Set(['RUITER', 'PAARD'].map((n) => SOORT[n]).filter((n) => n !== undefined));

export function maakSporen({ kaart, eenheden, storm = null }) {
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const x0 = new Float32Array(MAX);
  const y0 = new Float32Array(MAX);
  const hoek = new Float32Array(MAX);
  const ouder = new Float32Array(MAX).fill(LEVEN);   // leeftijd in seconden
  const soort = new Uint8Array(MAX);                  // 0 voet links, 1 voet rechts, 2 hoef, 3 wiel
  let kop = 0;
  const laatst = new WeakMap();   // eenheid -> { x, y, kant }

  // Alleen in sneeuw: de besneeuwde velden (gras 0 en 1) en dichtgevroren water. Niet op de grijze
  // aarde van paden en erven, niet op zand, akkers of open water.
  const inSneeuw = (x, y) => {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= B || ty >= H) return false;
    const i = ty * B + tx;
    const gr = kaart.grond[i];
    if (gr === 3) return !!(kaart.ijs && kaart.ijs[i]);
    return gr === 0 || gr === 1;
  };

  function stap(dt) {
    const snel = storm && storm.sterkte() > 0.3 ? 4 : 1;
    for (let i = 0; i < MAX; i++) if (ouder[i] < LEVEN) ouder[i] += dt * snel;
    for (const e of eenheden.lijst) {
      if (e.dood || e.opMuur || e.hoogte > 0 || e.verdronken) { laatst.delete(e); continue; }
      const l = laatst.get(e);
      if (!l) { laatst.set(e, { x: e.x, y: e.y, kant: 0 }); continue; }
      const dx = e.x - l.x;
      const dy = e.y - l.y;
      const d = Math.hypot(dx, dy);
      if (d < AFSTAND) continue;
      if (d > 3) { l.x = e.x; l.y = e.y; continue; }   // gesprongen (op een muur, een schip): geen spoor
      l.x = e.x;
      l.y = e.y;
      if (!inSneeuw(e.x, e.y)) continue;
      if (kaart.lift && kaart.lift[Math.floor(e.y) * B + Math.floor(e.x)]) continue;   // op het rotsplateau: kale rots, geen sneeuw
      l.kant ^= 1;
      x0[kop] = e.x;
      y0[kop] = e.y;
      hoek[kop] = Math.atan2(dy, dx);
      soort[kop] = WIEL.has(e.soort) ? 3 : HOEF.has(e.soort) ? 2 : l.kant;
      ouder[kop] = 0;
      kop = (kop + 1) % MAX;
    }
  }

  function teken(ctx, links, boven, rechts, onder) {
    for (let i = 0; i < MAX; i++) {
      const o = ouder[i];
      if (o >= LEVEN) continue;
      const a = 0.7 * Math.min(1, (1 - o / LEVEN) * 1.6);
      const x = x0[i];
      const y = y0[i];
      const wx = (x - y) * HB;
      let wy = (x + y) * HH;
      if (wx < links - 10 || wx > rechts + 10 || wy < boven - 10 || wy > onder + 10) continue;
      const h = hoek[i];
      // Dwars op de looprichting, in wereldpixels
      const nx = -Math.sin(h);
      const ny = Math.cos(h);
      const zx = (nx - ny) * HB;
      const zy = (nx + ny) * HH;
      const s = soort[i];
      ctx.fillStyle = `rgba(70, 84, 106, ${a})`;
      if (s === 3) {
        for (const k of [-0.28, 0.28]) {
          ctx.beginPath();
          ctx.ellipse(wx + zx * k, wy + zy * k, 3.2, 1.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (s === 2) {
        ctx.beginPath();
        ctx.ellipse(wx + zx * 0.08, wy + zy * 0.08, 1.8, 1.1, 0, 0, Math.PI * 2);
        ctx.ellipse(wx - zx * 0.08, wy - zy * 0.08, 1.8, 1.1, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const k = s === 0 ? -0.09 : 0.09;
        ctx.beginPath();
        ctx.ellipse(wx + zx * k, wy + zy * k, 2.8, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const aantal = () => { let n = 0; for (let i = 0; i < MAX; i++) if (ouder[i] < LEVEN) n++; return n; };
  const laatste = () => { const i = (kop + MAX - 1) % MAX; return { x: x0[i], y: y0[i] }; };
  const wis = () => { ouder.fill(LEVEN); };
  const plekken = () => { const r = []; for (let i = 0; i < MAX; i++) if (ouder[i] < LEVEN) r.push({ x: x0[i], y: y0[i] }); return r; };
  return { stap, teken, aantal, laatste, plekken, wis };
}
