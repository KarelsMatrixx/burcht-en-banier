// IJS (level 9, de Rouwpoort): het bevroren meer rond het Valkennest van Falconer.
// Soldaten lopen gewoon over het ijs. Zwaar belegeringstuig (ram, katapult, belegeringstoren,
// trebuchet, ballista) is te zwaar: het ijs kraakt eerst (scheuren die groeien), breekt dan,
// en het tuig zakt langzaam scheef weg in het wak. Wie er vlakbij staat, gaat mee het water in.
// Het wak blijft open: daar kan niemand meer overheen.
//
// Tijden en straal zijn een schatting van Claude, af te stemmen in het spel.
import { SOORT } from './eenheden.js';
import { geluid } from './geluid.js';
import { HALVE_BREEDTE as HB, HALVE_HOOGTE as HH } from './iso.js';

const ZWAAR = new Set([SOORT.RAM, SOORT.KATAPULT, SOORT.TOREN, SOORT.TREBUCHET, SOORT.BALLISTA]);
const GROOT = new Set([SOORT.TOREN, SOORT.TREBUCHET]);
const KRAAK = 1.6;          // seconden op het ijs voordat het breekt
const ZINK_ZWAAR = 6.5;     // seconden dat zwaar tuig erover doet om te verdwijnen
const ZINK_MAN = 2.6;       // een soldaat die meegaat

// Een vast toeval per getal: scheuren en ijsschotsen zien er elke keer hetzelfde uit.
function rnd(zaad) {
  let s = (zaad * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Van tegelruimte naar wereldpixels (zelfde als de eenheden in tekenaar.js).
const wx = (x, y) => (x - y) * HB;
const wy = (x, y) => (x + y) * HH;

export function maakIjs({ kaart, eenheden, opKaart }) {
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const ijsBegin = kaart.ijs ? kaart.ijs.slice() : null;   // voor Start over: het meer weer heel
  const kraken = [];    // { e, x, y, van, zaad }: tuig dat nu op het ijs staat
  const wakken = [];    // { x, y, straal, van, zaad, schotsen }
  const zinkers = [];   // { soort, team, kijkt, x, y, van, duur, kant }
  let teller = 1;

  const nu = () => performance.now();

  // Het ijsmeer bij jouw haven (kaart.ijsMeren, level 9): open water met drijvende schotsen en
  // aangevroren ijs langs de oever. Alleen beeld: schepen varen er gewoon door.
  const nat = (x, y) => x >= 0 && y >= 0 && x < B && y < H && kaart.grond[y * B + x] === 3;   // GROND.WATER
  const meerSchotsen = [];   // { x, y, maat, draai, fase, punten }
  const meerTegels = [];     // { x, y, zaad }: het open water van het meer (donkerder geverfd, met golfjes)
  const oeverIjs = [];       // { x, y, dx, dy, zaad }: water naast land, met de richting van het land
  for (const [m, meer] of (kaart.ijsMeren || []).entries()) {
    const g = rnd(4100 + m * 13);
    const gezien = new Set();
    const meerVak = new Set(meer.vakken || []);
    const bereik = meerVak.size ? Math.max(B, H) : meer.straal + 8;
    for (let y = Math.max(0, Math.floor(meer.y - bereik)); y <= Math.min(H - 1, Math.ceil(meer.y + bereik)); y++) {
      for (let x = Math.max(0, Math.floor(meer.x - bereik)); x <= Math.min(B - 1, Math.ceil(meer.x + bereik)); x++) {
        if (!nat(x, y) || gezien.has(y * B + x)) continue;
        // Alleen het bekken en de geul: dichtbij het midden, of op de lijn van de geul.
        const rx = x + 0.5 - meer.x;
        const ry = y + 0.5 - meer.y;
        const langs = rx * meer.nx + ry * meer.ny;
        const dwars = Math.abs(rx * meer.ny - ry * meer.nx) / Math.hypot(meer.nx, meer.ny);
        if (!meerVak.has(y * B + x) && Math.hypot(rx, ry) > meer.straal + 0.8 && !(langs > 0 && dwars < 2.2)) continue;
        gezien.add(y * B + x);
        meerTegels.push({ x, y, zaad: (x * 73 + y * 151) >>> 0 });
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!nat(x + dx, y + dy) && x + dx >= 0 && y + dy >= 0 && x + dx < B && y + dy < H) oeverIjs.push({ x, y, dx, dy, zaad: (x * 31 + y * 17 + dx * 5 + dy * 3) >>> 0 });
        }
        if (g() < (meerVak.size ? 0.33 : 0.55)) {
          const punten = [];
          const n = 5 + Math.floor(g() * 3);
          for (let k = 0; k < n; k++) punten.push(0.65 + g() * 0.45);
          meerSchotsen.push({ x: x + 0.2 + g() * 0.6, y: y + 0.2 + g() * 0.6, maat: 0.16 + g() * 0.26, draai: g() * Math.PI * 2, fase: g() * 1000, punten });
        }
      }
    }
  }

  // Zeehonden op de grootste schotsen van het meer bij je haven.
  const zeehonden = meerSchotsen.slice().sort((a, b) => b.maat - a.maat).slice(0, 5).filter((s) => s.maat > 0.3);
  for (const s of zeehonden) s.zeehond = { kijk: s.fase % 2 > 1 ? 1 : -1, fase: s.fase };

  // IJsvissers op het bevroren meer rond het nest: een wak, een man op een krukje met een hengel en een
  // paar vissen op het ijs. Komt er een soldaat te dichtbij, dan pakken ze hun spullen en zijn weg.
  const vissers = [];
  if (kaart.ijs) {
    const g = rnd(5300);
    const kandidaat = [];
    for (let i = 0; i < kaart.ijs.length; i++) {
      if (!kaart.ijs[i]) continue;
      const x = i % B;
      const y = (i - x) / B;
      let rand = true;   // niet vlak naast land of een brug, maar ook niet ver van de oever
      for (let dy = -1; dy <= 1 && rand; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (y + dy) * B + x + dx; if (j < 0 || j >= kaart.ijs.length || !kaart.ijs[j]) { rand = false; break; } }
      if (rand) kandidaat.push(i);
    }
    for (let poging = 0; poging < 400 && vissers.length < 5 && kandidaat.length; poging++) {
      const i = kandidaat[Math.floor(g() * kandidaat.length)];
      const x = (i % B) + 0.5;
      const y = Math.floor(i / B) + 0.5;
      if (vissers.some((v) => Math.hypot(v.x - x, v.y - y) < 9)) continue;
      vissers.push({ x, y, vak: i, kijk: g() < 0.5 ? -1 : 1, fase: g() * 10, weg: 0, vissen: 1 + Math.floor(g() * 3) });
    }
  }
  function vissersStap(dt) {
    for (const v of vissers) {
      if (v.weg >= 1) continue;
      const dichtbij = !kaart.ijs[v.vak] || eenheden.lijst.some((e) => !e.dood && Math.abs(e.x - v.x) < 3.5 && Math.abs(e.y - v.y) < 3.5);
      if (dichtbij || v.weg > 0) v.weg = Math.min(1, v.weg + dt * 0.8);
    }
  }
  function tekenVissers(ctx, links, boven, rechts, onder, t) {
    for (const v of vissers) {
      if (v.weg >= 1) continue;
      const sx = wx(v.x, v.y);
      const sy = wy(v.x, v.y);
      if (sx < links - 40 || sx > rechts + 40 || sy < boven - 40 || sy > onder + 40) continue;
      ctx.save();
      ctx.globalAlpha = 1 - v.weg;
      // Het wak
      ctx.fillStyle = '#25485e';
      ctx.beginPath();
      ctx.ellipse(sx + v.kijk * 9, sy + 2, 5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(240, 248, 252, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Vissen op het ijs
      for (let k = 0; k < v.vissen; k++) {
        ctx.fillStyle = '#9fb0bd';
        ctx.beginPath();
        ctx.ellipse(sx - v.kijk * (6 + k * 3), sy + 4 + (k % 2) * 2, 2.4, 0.9, 0.3 * v.kijk, 0, Math.PI * 2);
        ctx.fill();
      }
      // Krukje en de visser: bontmuts, bruine mantel, gebogen rug
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(sx - 2, sy - 3, 4, 3);
      ctx.fillStyle = '#6b4a2e';
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy - 2);
      ctx.quadraticCurveTo(sx - 4 - v.kijk, sy - 12, sx + v.kijk * 1.5, sy - 13);
      ctx.lineTo(sx + 4, sy - 2);
      ctx.fill();
      ctx.fillStyle = '#e2b99a';
      ctx.beginPath();
      ctx.arc(sx + v.kijk * 2, sy - 15, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9d2c4';
      ctx.fillRect(sx + v.kijk * 2 - 2.6, sy - 18.4, 5.2, 2.4);
      // De hengel, met een tikje beweging
      const tik = Math.sin(t / 700 + v.fase) * 1.2;
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx + v.kijk * 3, sy - 9);
      ctx.lineTo(sx + v.kijk * 10, sy - 15 + tik);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230, 230, 230, 0.7)';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.moveTo(sx + v.kijk * 10, sy - 15 + tik);
      ctx.lineTo(sx + v.kijk * 9.5, sy + 1);
      ctx.stroke();
      ctx.restore();
    }
  }

  function tekenZeehond(ctx, ox, oy, z, t) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(1.6, 1.6);
    const sx = 0;
    const sy = 0;
    const k = z.kijk;
    const kop = Math.sin(t / 1300 + z.fase) * 1.5;
    ctx.fillStyle = '#6f747a';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 2, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c6167';
    ctx.beginPath();   // staartvinnen
    ctx.moveTo(sx - k * 5, sy - 2);
    ctx.lineTo(sx - k * 9, sy - 4);
    ctx.lineTo(sx - k * 9, sy);
    ctx.fill();
    ctx.fillStyle = '#7b8087';
    ctx.beginPath();   // kop
    ctx.arc(sx + k * 5.5, sy - 4 - kop, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1f22';
    ctx.fillRect(sx + k * 6.4 - 0.4, sy - 4.8 - kop, 0.9, 0.9);
    ctx.restore();
  }

  // Open water moet je meteen herkennen naast het ijs: een diepe, koude blauwe laag over de tegels,
  // en lichte golfjes die langzaam bewegen.
  function tekenWater(ctx, links, boven, rechts, onder, t) {
    ctx.fillStyle = 'rgba(22, 74, 112, 0.62)';
    ctx.beginPath();
    for (const w of meerTegels) {
      const cx = wx(w.x + 0.5, w.y + 0.5);
      const cy = wy(w.x + 0.5, w.y + 0.5);
      if (cx < links - 40 || cx > rechts + 40 || cy < boven - 20 || cy > onder + 20) continue;
      ctx.moveTo(cx, cy - 16.5);
      ctx.lineTo(cx + 33, cy);
      ctx.lineTo(cx, cy + 16.5);
      ctx.lineTo(cx - 33, cy);
      ctx.closePath();
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 228, 245, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const w of meerTegels) {
      if (w.zaad % 3 === 0) continue;
      const cx = wx(w.x + 0.5, w.y + 0.5);
      const cy = wy(w.x + 0.5, w.y + 0.5);
      if (cx < links - 40 || cx > rechts + 40 || cy < boven - 20 || cy > onder + 20) continue;
      const f = (t / 2600 + (w.zaad % 97) / 97) % 1;   // golfje schuift op en vervaagt niet: kort streepje
      const ox = ((w.zaad % 13) - 6) * 2 + f * 10;
      const oy = ((w.zaad % 7) - 3) * 1.6 + f * 2;
      ctx.moveTo(cx + ox - 6, cy + oy);
      ctx.quadraticCurveTo(cx + ox, cy + oy - 2, cx + ox + 6, cy + oy);
    }
    ctx.stroke();
  }

  // Zwemmende zeehonden: kop en rug boven water met een spoortje erachter. Soms klimmen ze op de oever
  // en gaan daar een tijdje liggen, dan glijden ze weer het water in.
  const zwemmers = [];
  if (meerTegels.length > 20) {
    const g = rnd(6100);
    const aantal = Math.min(4, Math.floor(meerTegels.length / 120) + 2);
    for (let k = 0; k < aantal; k++) {
      const w = meerTegels[Math.floor(g() * meerTegels.length)];
      zwemmers.push({ x: w.x + 0.5, y: w.y + 0.5, bx: w.x + 0.5, by: w.y + 0.5, doel: null, staat: 'zwem', tijd: 0, rust: 8 + g() * 20, kijk: 1, fase: g() * 10, g });
    }
  }
  function nieuwDoel(z) {
    const g = z.g;
    // Een op de drie keer naar de kant om te liggen, anders een eind verderop zwemmen
    if (oeverIjs.length && g() < 0.35) {
      const o = oeverIjs[Math.floor(g() * oeverIjs.length)];
      z.doel = { x: o.x + 0.5, y: o.y + 0.5, kant: o };
    } else {
      let w = null;
      for (let p = 0; p < 12; p++) {
        const q = meerTegels[Math.floor(g() * meerTegels.length)];
        if (Math.hypot(q.x - z.x, q.y - z.y) < 9) { w = q; break; }
      }
      w = w || meerTegels[Math.floor(g() * meerTegels.length)];
      z.doel = { x: w.x + 0.2 + g() * 0.6, y: w.y + 0.2 + g() * 0.6 };
    }
  }
  function zwemmersStap(dt) {
    for (const z of zwemmers) {
      z.tijd += dt;
      if (z.staat === 'lig') {
        if (z.tijd > z.rust) { z.staat = 'zwem'; z.tijd = 0; z.doel = null; z.x = z.water.x; z.y = z.water.y; }
        continue;
      }
      if (!z.doel) nieuwDoel(z);
      const dx = z.doel.x - z.x;
      const dy = z.doel.y - z.y;
      const d = Math.hypot(dx, dy);
      const v = 0.55 * dt;
      if (Math.abs(dx - dy) > 0.02) z.kijk = dx - dy > 0 ? 1 : -1;
      if (d <= v) {
        if (z.doel.kant) {
          // Op de oever: op de rand van het land, in de richting van het land
          const o = z.doel.kant;
          z.water = { x: z.doel.x, y: z.doel.y };
          z.x = o.x + 0.5 + o.dx * 0.75;
          z.y = o.y + 0.5 + o.dy * 0.75;
          z.staat = 'lig';
          z.tijd = 0;
          z.rust = 12 + z.g() * 25;
        }
        z.doel = null;
      } else {
        z.x += (dx / d) * v;
        z.y += (dy / d) * v;
      }
    }
  }
  function tekenZwemmers(ctx, links, boven, rechts, onder, t) {
    for (const z of zwemmers) {
      const sx = wx(z.x, z.y);
      const sy = wy(z.x, z.y);
      if (sx < links - 30 || sx > rechts + 30 || sy < boven - 20 || sy > onder + 20) continue;
      if (z.staat === 'lig') { tekenZeehond(ctx, sx, sy, { kijk: z.kijk, fase: z.fase }, t); continue; }
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1.9, 1.9);
      tekenZwemmer(ctx, z, t);
      ctx.restore();
    }
  }
  function tekenZwemmer(ctx, z, t) {
    {
      const sx = 0;
      const sy = 0;
      const k = z.kijk;
      // Spoortje in het water
      ctx.strokeStyle = 'rgba(215, 235, 248, 0.55)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx - k * 3, sy - 1.5);
      ctx.lineTo(sx - k * 13, sy - 4);
      ctx.moveTo(sx - k * 3, sy + 1.5);
      ctx.lineTo(sx - k * 13, sy + 4);
      ctx.stroke();
      // Rug en kop: duikt af en toe even onder
      const duik = Math.max(0, Math.sin(t / 1700 + z.fase));
      ctx.fillStyle = '#5d646c';
      ctx.beginPath();
      ctx.ellipse(sx - k * 1.5, sy + duik, 5, 1.8 * (1 - duik * 0.7), 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#868d95';
      ctx.beginPath();
      ctx.arc(sx + k * 4, sy - 1.6 + duik * 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d1f22';
      ctx.fillRect(sx + k * 5 - 0.4, sy - 2.4 + duik * 2, 0.9, 0.9);
    }
  }

  function tekenMeer(ctx, links, boven, rechts, onder, t) {
    tekenWater(ctx, links, boven, rechts, onder, t);
    // Aangevroren ijs langs de oever: een witte, grillige zoom aan de landkant van het water.
    for (const o of oeverIjs) {
      const cx = wx(o.x + 0.5, o.y + 0.5);
      const cy = wy(o.x + 0.5, o.y + 0.5);
      if (cx < links - 40 || cx > rechts + 40 || cy < boven - 30 || cy > onder + 30) continue;
      const g = rnd(o.zaad);
      const diep = 0.22 + g() * 0.18;
      // De rand van de tegel aan de landkant, en een stukje het water in
      const ax = o.x + 0.5 + o.dx * 0.5;
      const ay = o.y + 0.5 + o.dy * 0.5;
      const zx = o.dy !== 0 ? 1 : 0;   // langs de rand
      const zy = o.dx !== 0 ? 1 : 0;
      ctx.fillStyle = 'rgba(226, 238, 246, 0.92)';
      ctx.beginPath();
      ctx.moveTo(wx(ax - zx * 0.55, ay - zy * 0.55), wy(ax - zx * 0.55, ay - zy * 0.55));
      const n = 4;
      for (let k = 0; k <= n; k++) {
        const l = -0.5 + k / n;
        const d = diep * (0.6 + g() * 0.8);
        const px = ax + zx * l - o.dx * d;
        const py = ay + zy * l - o.dy * d;
        ctx.lineTo(wx(px, py), wy(px, py));
      }
      ctx.lineTo(wx(ax + zx * 0.55, ay + zy * 0.55), wy(ax + zx * 0.55, ay + zy * 0.55));
      ctx.closePath();
      ctx.fill();
    }
    // Drijvende schotsen die langzaam rondtollen en deinen
    for (const s of meerSchotsen) {
      const px = s.x + Math.sin((t + s.fase * 7) / 5200) * 0.18;
      const py = s.y + Math.cos((t + s.fase * 5) / 6100) * 0.18;
      const sx = wx(px, py);
      const sy = wy(px, py) + Math.sin(t / 800 + s.fase) * 0.5;
      if (sx < links - 30 || sx > rechts + 30 || sy < boven - 20 || sy > onder + 20) continue;
      const draai = s.draai + Math.sin((t + s.fase * 3) / 9000) * 0.4;
      const pad = (dy) => {
        ctx.beginPath();
        s.punten.forEach((r, k) => {
          const h = draai + (k / s.punten.length) * Math.PI * 2;
          const m = s.maat * r;
          const qx = wx(px + Math.cos(h) * m, py + Math.sin(h) * m);
          const qy = wy(px + Math.cos(h) * m, py + Math.sin(h) * m) + dy + Math.sin(t / 800 + s.fase) * 0.5;
          if (k === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
        });
        ctx.closePath();
      };
      ctx.fillStyle = 'rgba(70, 110, 135, 0.55)';   // de kant onder water
      pad(1.6);
      ctx.fill();
      ctx.fillStyle = '#e9f2f8';
      pad(0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160, 195, 215, 0.8)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      if (s.zeehond) tekenZeehond(ctx, sx, sy + Math.sin(t / 800 + s.fase) * 0.5, s.zeehond, t);
    }
  }

  function stap(dt) {
    if (vissers.length) vissersStap(dt);
    if (zwemmers.length) zwemmersStap(dt);
    const lijst = eenheden.lijst;
    for (let i = 0; i < lijst.length; i++) {
      const e = lijst[i];
      if (e.dood || e.verdronken || !ZWAAR.has(e.soort)) continue;
      const vak = Math.floor(e.y) * B + Math.floor(e.x);
      if (!kaart.ijs || !kaart.ijs[vak]) {
        if (e._ijs) { e._ijs = 0; const k = kraken.findIndex((q) => q.e === e); if (k >= 0) kraken.splice(k, 1); }
        continue;
      }
      if (!e._ijs) {
        e._ijs = 0;
        kraken.push({ e, van: nu(), zaad: teller++ });
        geluid.speel('building_hit', { x: e.x, y: e.y, volume: 0.6 });
      }
      e._ijs += dt;
      if (e._ijs >= KRAAK) breek(e);
    }
  }

  // Het ijs onder dit tuig breekt.
  function breek(e) {
    const k = kraken.findIndex((q) => q.e === e);
    const zaad = k >= 0 ? kraken[k].zaad : teller++;
    if (k >= 0) kraken.splice(k, 1);
    const straal = GROOT.has(e.soort) ? 1.7 : 1.25;
    const vakken = new Set();
    const r = Math.ceil(straal);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const x = Math.floor(e.x) + dx;
        const y = Math.floor(e.y) + dy;
        if (x < 0 || y < 0 || x >= B || y >= H) continue;
        const i = y * B + x;
        if (!kaart.ijs[i] || Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y) > straal + 0.2) continue;
        kaart.ijs[i] = 0;
        vakken.add(i);
      }
    }
    // Het tuig zelf, en wie op het gebroken stuk staat
    for (const a of eenheden.lijst) {
      if (a.dood || a.verdronken) continue;
      if (a !== e && !vakken.has(Math.floor(a.y) * B + Math.floor(a.x))) continue;
      verdrink(a);
    }
    const g = rnd(zaad);
    const schotsen = [];
    for (let n = 0; n < 6; n++) schotsen.push({ hoek: g() * Math.PI * 2, af: 0.3 + g() * 0.7, maat: 0.18 + g() * 0.22, draai: g() * Math.PI });
    wakken.push({ x: e.x, y: e.y, straal, van: nu(), zaad, schotsen });
    geluid.speel('wall_collapse', { x: e.x, y: e.y, volume: 0.7 });
    if (vakken.size) opKaart(vakken);
  }

  function verdrink(a) {
    const zwaar = ZWAAR.has(a.soort);
    zinkers.push({ soort: a.soort, team: a.team, kijkt: a.kijkt, x: a.x, y: a.y, van: nu(), duur: (zwaar ? ZINK_ZWAAR : ZINK_MAN) * 1000, kant: (teller++ % 2 ? 1 : -1) * (zwaar ? 1 : 0.6), zwaar });
    a.verdronken = true;
    a.leven = 0;
    a.dood = true;
    a.pad = null;
    if (!zwaar) geluid.speel('death_soldier', { x: a.x, y: a.y, volume: 0.6 });
  }

  // --- Tekenen -----------------------------------------------------------------------------------
  // Een grillige rand rond (x, y) in tegelruimte, als pad in wereldpixels.
  function grilligPad(ctx, x, y, straal, zaad, punten = 28) {
    const g = rnd(zaad);
    ctx.beginPath();
    for (let n = 0; n < punten; n++) {
      const h = (n / punten) * Math.PI * 2;
      const r = straal * (0.84 + g() * 0.2 + (n % 2 ? 0.05 : -0.03));
      const px = x + Math.cos(h) * r;
      const py = y + Math.sin(h) * r;
      if (n === 0) ctx.moveTo(wx(px, py), wy(px, py));
      else ctx.lineTo(wx(px, py), wy(px, py));
    }
    ctx.closePath();
  }

  // Scheuren vanuit (x, y): deel 0..1 = hoe ver ze al zijn.
  function scheuren(ctx, x, y, deel, zaad, lengte) {
    const g = rnd(zaad + 77);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let n = 0; n < 9; n++) {
      let h = (n / 9) * Math.PI * 2 + g() * 0.6;
      const stukken = 7;
      const pad = [[x, y]];
      let px = x;
      let py = y;
      const L = lengte * (0.6 + g() * 0.6) * deel;
      for (let s = 0; s < stukken; s++) {
        h += (g() - 0.5) * 1.3;
        px += Math.cos(h) * (L / stukken);
        py += Math.sin(h) * (L / stukken);
        pad.push([px, py]);
      }
      for (const [kleur, dik] of [['rgba(30, 55, 75, 0.45)', 1.3], ['rgba(245, 250, 255, 0.75)', 0.6]]) {
        ctx.strokeStyle = kleur;
        ctx.lineWidth = dik;
        ctx.beginPath();
        pad.forEach(([a, b], k) => (k ? ctx.lineTo(wx(a, b), wy(a, b)) : ctx.moveTo(wx(a, b), wy(a, b))));
        ctx.stroke();
      }
    }
  }

  // Plat op het ijs: de wakken en de scheuren. Onder alles wat rechtop staat.
  function tekenVlak(ctx, links, boven, rechts, onder) {
    const t = nu();
    if (meerSchotsen.length || oeverIjs.length) tekenMeer(ctx, links, boven, rechts, onder, t);
    if (vissers.length) tekenVissers(ctx, links, boven, rechts, onder, t);
    if (zwemmers.length) tekenZwemmers(ctx, links, boven, rechts, onder, t);
    for (const w of wakken) {
      const cx = wx(w.x, w.y);
      const cy = wy(w.x, w.y);
      if (cx < links - 80 || cx > rechts + 80 || cy < boven - 60 || cy > onder + 60) continue;
      const open = Math.min(1, (t - w.van) / 450);   // het gat springt open
      const r = w.straal * (0.55 + 0.45 * open);
      // De scheuren rond het wak blijven staan
      scheuren(ctx, w.x, w.y, 1, w.zaad, w.straal * 1.35);
      // Een witte rand van opgestuwd ijs
      ctx.fillStyle = 'rgba(236, 244, 250, 0.95)';
      grilligPad(ctx, w.x, w.y, r * 1.12, w.zaad);
      ctx.fill();
      // Het donkere water
      const verloop = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * HB * 1.1);
      verloop.addColorStop(0, '#0e2433');
      verloop.addColorStop(0.7, '#17394d');
      verloop.addColorStop(1, '#2d5a72');
      ctx.fillStyle = verloop;
      grilligPad(ctx, w.x, w.y, r, w.zaad);
      ctx.fill();
      // Een kring die langzaam uitdijt (het water beweegt nog)
      const golf = ((t - w.van) / 2400) % 1;
      ctx.strokeStyle = `rgba(170, 205, 225, ${0.35 * (1 - golf)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * HB * 0.9 * golf + 2, r * HH * 0.9 * golf + 1, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Drijvende ijsschotsen die zachtjes deinen
      for (const s of w.schotsen) {
        const af = r * s.af * 0.75;
        const deining = Math.sin(t / 900 + s.draai * 3) * 0.06;
        const px = w.x + Math.cos(s.hoek + deining) * af;
        const py = w.y + Math.sin(s.hoek + deining) * af;
        const sx = wx(px, py);
        const sy = wy(px, py) + Math.sin(t / 700 + s.hoek) * 0.6;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(1, 0.5);
        ctx.rotate(s.draai + deining);
        const m = s.maat * HB;
        ctx.fillStyle = 'rgba(120, 160, 185, 0.9)';
        ctx.fillRect(-m, -m * 0.6 + 2, m * 2, m * 1.2);
        ctx.fillStyle = '#e8f1f7';
        ctx.fillRect(-m, -m * 0.6, m * 2, m * 1.2);
        ctx.restore();
      }
    }
    // Ijs dat nu kraakt onder tuig
    for (const k of kraken) {
      const deel = Math.min(1, (t - k.van) / (KRAAK * 1000));
      scheuren(ctx, k.e.x, k.e.y, 0.25 + 0.75 * deel, k.zaad, GROOT.has(k.e.soort) ? 2.6 : 2);
    }
  }

  // De zinkers, op diepte tussen de rest door. beeldVan(soort, team, kijkt) = { beeld, b, h, ax, ay }.
  // Een zinker staat op diepte x + y (net als een eenheid).
  let volgorde = [];
  function begin() {
    const t = nu();
    for (let i = zinkers.length - 1; i >= 0; i--) if (t - zinkers[i].van > zinkers[i].duur) zinkers.splice(i, 1);
    volgorde = zinkers.slice().sort((a, b) => a.x + a.y - (b.x + b.y));
    return volgorde.length;
  }
  let volgende = 0;
  function tekenZinkersTot(ctx, grens, beeldVan) {
    if (grens === -Infinity) { volgende = 0; return; }
    const t = nu();
    while (volgende < volgorde.length && volgorde[volgende].x + volgorde[volgende].y < grens) {
      const z = volgorde[volgende++];
      const s = beeldVan(z.soort, z.team, z.kijkt);
      if (!s) continue;
      const p = Math.min(1, (t - z.van) / z.duur);
      // Eerst helt hij over (het ijs zakt aan een kant weg), dan gaat hij langzaam onder.
      const hel = z.kant * 0.32 * Math.min(1, p * 2.5) * (z.zwaar ? 1 : 0.5);
      const zak = Math.pow(p, 1.35) * s.h * 0.98;
      const deining = Math.sin(t / 380) * 1.2 * (1 - p);
      const vx = wx(z.x, z.y);
      const vy = wy(z.x, z.y);
      const breed = Math.min(s.b * 0.5, 26) * (1 - p * 0.4);
      // Het donkere water direct om de romp
      ctx.fillStyle = 'rgba(14, 36, 51, 0.8)';
      ctx.beginPath();
      ctx.ellipse(vx, vy, breed, breed * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      // Alleen wat boven de waterlijn uitsteekt is te zien
      ctx.beginPath();
      ctx.rect(vx - 200, vy - 400, 400, 400 + 1);
      ctx.clip();
      ctx.translate(vx, vy + zak + deining);
      ctx.rotate(hel);
      if (p > 0.8) ctx.globalAlpha = 1 - (p - 0.8) / 0.2;
      ctx.drawImage(s.beeld, -s.ax, -s.ay, s.b, s.h);
      ctx.restore();
      // Waterlijn: schuim en opborrelende belletjes
      ctx.save();
      ctx.strokeStyle = `rgba(235, 245, 250, ${0.8 * (1 - p * 0.5)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(vx, vy, breed * (0.9 + 0.1 * Math.sin(t / 200)), breed * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      const g = rnd(Math.floor(t / 120) + z.soort * 31);
      ctx.fillStyle = 'rgba(225, 240, 248, 0.85)';
      for (let n = 0; n < 5; n++) {
        const bx = vx + (g() - 0.5) * breed * 1.6;
        const by = vy + (g() - 0.5) * breed * 0.6 - g() * 3;
        ctx.beginPath();
        ctx.arc(bx, by, 0.8 + g() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return {
    vissers, zeehonden, zwemmers,
    stap,
    breek,
    tekenVlak,
    begin,
    tekenZinkersTot,
    bezig: () => kraken.length + zinkers.length > 0,
    // Start over: de wakken vriezen weer dicht en de ijsvissers zitten er weer.
    wis() {
      kraken.length = 0;
      wakken.length = 0;
      zinkers.length = 0;
      for (const v of vissers) v.weg = 0;
      for (const z of zwemmers) { z.x = z.bx; z.y = z.by; z.doel = null; z.staat = 'zwem'; z.tijd = 0; }
      if (!ijsBegin) return;
      const vakken = new Set();
      for (let i = 0; i < ijsBegin.length; i++) if (ijsBegin[i] && !kaart.ijs[i]) { kaart.ijs[i] = 1; vakken.add(i); }
      if (vakken.size) opKaart(vakken);
    },
  };
}
