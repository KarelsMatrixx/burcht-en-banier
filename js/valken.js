// De valken van Falconer (level 9). Ze cirkelen hoog boven de valkentoren. Om de zoveel tijd vliegt er
// een naar een groep van jou, cirkelt laag boven ze en duikt: dan weet Falconer waar je bent en gaat het
// garnizoen in de buurt erop af (strijd.valkZiet). Valt de toren, dan vliegen ze weg en komen niet terug.
//
// maakValken({ kaart, strijd, leger, opMelding }) -> { stap(dt), teken(ctx, t), stand(), herstel(s) }

const HB = 32;   // halve tegelbreedte in wereldpixels
const HH = 16;

export function maakValken({ kaart, strijd, leger, opMelding = () => {} }) {
  const toren = strijd.valkToren();
  if (toren < 0) return null;
  const B = kaart.breedte;
  const tx = (toren % B) + 0.5;
  const ty = Math.floor(toren / B) + 0.5;
  const AANTAL = 4;
  const valken = [];
  for (let i = 0; i < AANTAL; i++) {
    valken.push({ x: tx, y: ty, h: 75, hoek: (i / AANTAL) * Math.PI * 2, straal: 3 + i * 0.9, snel: 0.45 + i * 0.07, staat: 'cirkel', doel: null, tijd: 0, fase: i * 1.7, weg: false });
  }
  let volgende = 25;     // seconden tot de eerste verkenning
  let gemeld = false;
  let wegGemeld = false;

  const levend = () => leger.lijst.filter((a) => !a.dood);
  function kiesDoel() {
    // Liefst een groep: de man met de meeste kameraden om zich heen, binnen 40 tegels van de toren.
    const mijn = levend().filter((a) => Math.hypot(a.x - tx, a.y - ty) < 40);
    if (!mijn.length) return null;
    let beste = null;
    let score = -1;
    for (let k = 0; k < Math.min(mijn.length, 30); k++) {
      const a = mijn[Math.floor(Math.random() * mijn.length)];
      const n = mijn.filter((b) => Math.abs(b.x - a.x) < 4 && Math.abs(b.y - a.y) < 4).length;
      if (n > score) { score = n; beste = a; }
    }
    return beste;
  }

  function stap(dt) {
    const weg = strijd.valkenWeg();
    if (weg && !wegGemeld) {
      wegGemeld = true;
      for (const v of valken) { v.staat = 'vlucht'; v.hoek = Math.random() * Math.PI * 2; }
    }
    if (!weg) {
      volgende -= dt;
      if (volgende <= 0) {
        volgende = 22 + Math.random() * 14;
        const v = valken.find((q) => q.staat === 'cirkel');
        const doel = v && kiesDoel();
        if (v && doel) { v.staat = 'heen'; v.doel = doel; v.tijd = 0; }
      }
    }
    for (const v of valken) {
      v.fase += dt;
      if (v.staat === 'cirkel') {
        v.hoek += v.snel * dt;
        const zx = tx + Math.cos(v.hoek) * v.straal;
        const zy = ty + Math.sin(v.hoek) * v.straal;
        v.x += (zx - v.x) * Math.min(1, dt * 2);
        v.y += (zy - v.y) * Math.min(1, dt * 2);
        v.h += (75 + Math.sin(v.fase * 0.4) * 10 - v.h) * Math.min(1, dt);
      } else if (v.staat === 'heen' || v.staat === 'terug') {
        const doel = v.staat === 'heen' ? v.doel : { x: tx, y: ty };
        if (v.staat === 'heen' && (!doel || doel.dood)) { v.staat = 'terug'; continue; }
        const dx = doel.x - v.x;
        const dy = doel.y - v.y;
        const d = Math.hypot(dx, dy);
        const snel = 7 * dt;
        if (d <= snel + 0.5) {
          if (v.staat === 'heen') { v.staat = 'boven'; v.tijd = 0; } else v.staat = 'cirkel';
        } else {
          v.x += (dx / d) * snel;
          v.y += (dy / d) * snel;
          v.hoek = Math.atan2(dy, dx);
        }
        v.h += ((v.staat === 'heen' ? 60 : 75) - v.h) * Math.min(1, dt * 0.8);
      } else if (v.staat === 'boven') {
        // Twee rondjes laag boven de groep, dan een duik en weer omhoog.
        const doel = v.doel;
        if (!doel || doel.dood) { v.staat = 'terug'; continue; }
        v.tijd += dt;
        v.hoek += 2.2 * dt;
        v.x = doel.x + Math.cos(v.hoek) * 2.2;
        v.y = doel.y + Math.sin(v.hoek) * 2.2;
        const duik = v.tijd > 3 && v.tijd < 4.2 ? Math.sin(((v.tijd - 3) / 1.2) * Math.PI) : 0;
        v.h = 55 - duik * 40;
        if (v.tijd >= 3.6 && !v.gezien) {
          v.gezien = true;
          const n = strijd.valkZiet(doel);
          if (!gemeld) {
            gemeld = true;
            opMelding("A falcon dives over your men. Falconer knows where you are: his guards are coming. Bring down the falcon tower to blind him.");
          } else if (n > 0) opMelding('A falcon has spotted your men. Falconer sends his guards.');
        }
        if (v.tijd > 5) { v.staat = 'terug'; v.gezien = false; }
      } else if (v.staat === 'vlucht') {
        v.x += Math.cos(v.hoek) * 6 * dt;
        v.y += Math.sin(v.hoek) * 6 * dt;
        v.h += 30 * dt;
      }
    }
  }

  // Een valk: lijf, kop, staart en twee vleugels die klappen (of gespreid zweven).
  function tekenValk(ctx, sx, sy, schaal, klap, kijk) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(schaal * kijk, schaal);
    const vleugel = Math.sin(klap) * 5;
    ctx.fillStyle = '#3a332d';
    ctx.strokeStyle = 'rgba(245, 240, 228, 0.85)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();   // vleugels
    ctx.moveTo(-1, 0);
    ctx.quadraticCurveTo(-8, -6 - vleugel, -16, -2 - vleugel * 1.6);
    ctx.quadraticCurveTo(-8, 0, -1, 2);
    ctx.moveTo(1, 0);
    ctx.quadraticCurveTo(8, -6 - vleugel, 16, -2 - vleugel * 1.6);
    ctx.quadraticCurveTo(8, 0, 1, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ece6d8';
    ctx.beginPath();   // lijf
    ctx.ellipse(0, 1, 2.2, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b5f68';
    ctx.beginPath();   // staart
    ctx.moveTo(-1.6, 4.5);
    ctx.lineTo(0, 8.5);
    ctx.lineTo(1.6, 4.5);
    ctx.fill();
    ctx.fillStyle = '#2b2e35';
    ctx.beginPath();   // kop
    ctx.arc(0, -3.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0b040';
    ctx.fillRect(-0.5, -5.6, 1, 1.4);   // snavel
    ctx.restore();
  }

  function teken(ctx, t) {
    for (const v of valken) {
      if (v.h > 600) continue;
      const wx = (v.x - v.y) * HB;
      const wy = (v.x + v.y) * HH;
      // Schaduw op de grond, kleiner en vager als de valk hoog vliegt
      const a = Math.max(0.05, 0.28 - v.h / 900);
      ctx.fillStyle = `rgba(20, 30, 40, ${a})`;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 7, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      const zweeft = v.staat === 'cirkel' && Math.sin(v.fase * 0.7) > 0.2;
      const klap = zweeft ? 0.6 : t / 90 + v.fase * 3;
      const kijk = Math.cos(v.hoek) - Math.sin(v.hoek) >= 0 ? 1 : -1;
      tekenValk(ctx, wx, wy - v.h, 1.8 + Math.min(0.4, (75 - Math.min(75, v.h)) / 120), klap, kijk);
    }
  }

  // Start over: alle valken terug boven de toren, de eerste verkenning weer na 25 seconden.
  function wis() {
    volgende = 25;
    gemeld = false;
    wegGemeld = false;
    valken.forEach((v, i) => Object.assign(v, { x: tx, y: ty, h: 75, hoek: (i / AANTAL) * Math.PI * 2, staat: 'cirkel', doel: null, tijd: 0, gezien: false }));
  }
  const stand = () => ({ volgende: Math.round(volgende), gemeld });
  const herstel = (s) => { if (s && Number.isFinite(s.volgende)) volgende = s.volgende; if (s) gemeld = !!s.gemeld; };
  return { stap, teken, stand, herstel, wis, valken };
}
