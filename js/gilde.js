// GILDE: de tien wonderen van het Architectengilde (beloning level 10) en wat ze doen.
//
// Elk wonder is een bouwwerk (data/bouwwerken.json, groep "gilde", veld "wonder"):
//   effect: volk | productie | handel | bereik | schade | bouw | heling | leger
//   keer: de vermenigvuldiger (2 = dubbel; bij "bouw" 0.5 = de helft van de schade; bij "heling" het deel van het leven per seconde)
//   straal: 0 = werkt op de hele kaart, anders zoveel tegels om het wonder
// De rest van het spel vraagt hier alleen naar de vermenigvuldiger op een plek; het wonder
// zelf staat als gewoon object op de kaart (bewaard met de kaart). Alle getallen zijn schattingen
// van Claude en na te lezen.

import { OBJECT } from './kaart.js';
// 0.171.0: afstand met sqrt in plaats van Math.hypot: sqrt is in elke browser exact gelijk, hypot niet (lockstep online).
const vastHypot = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

export function maakGilde({ kaart, bouwwerken, eigenaar = 1, klok = null }) {
  const B = kaart.breedte;
  const wonderen = Object.values(bouwwerken).filter((w) => w.wonder);
  const perObject = new Map(wonderen.map((w) => [w.soort, w]));
  let staan = [];       // { sleutel, x, y, w } van wat er nu staat
  let laatst = -1e9;

  // Opnieuw tellen wat er staat. Hooguit elke halve seconde, tenzij het moet (net gebouwd of gesloopt).
  function ververs(forceer = false) {
    // 0.171.0: de spelklok (ms), niet de echte klok: anders ververst een trage telefoon op een andere stap (lockstep).
    const nu = klok ? klok() : typeof performance !== 'undefined' ? performance.now() : 0;
    if (!forceer && nu - laatst < 500) return;
    laatst = nu;
    const lijst = [];
    const N = kaart.object.length;
    for (let i = 0; i < N; i++) {
      const o = kaart.object[i];
      if (o < OBJECT.HAARDHAL || o > OBJECT.VERZAMELHAL) continue;
      if (kaart.eigenaar[i] !== eigenaar) continue;
      const w = perObject.get(o);
      if (w) lijst.push({ sleutel: w.sleutel, x: (i % B) + 0.5, y: Math.floor(i / B) + 0.5, w });
    }
    staan = lijst;
  }

  // Het product van alle wonderen met dit effect die deze plek (x, y) beslaan.
  const op = (effect, x, y, filter) => {
    ververs();
    let keer = 1;
    for (const s of staan) {
      const e = s.w.wonder;
      if (e.effect !== effect || (filter && !filter(e))) continue;
      if (e.straal > 0 && vastHypot(s.x - x, s.y - y) > e.straal) continue;
      keer *= e.keer;
    }
    return keer;
  };

  return {
    wonderen,
    ververs,
    stand: () => { ververs(true); return staan.map((s) => ({ sleutel: s.sleutel, x: s.x, y: s.y })); },
    gebouwd: (sleutel) => { ververs(); return staan.some((s) => s.sleutel === sleutel); },
    aantal: () => { ververs(); return staan.length; },
    // Wat telt voor de hele kaart: boeren (volk), verkoop (handel), legergrootte (leger).
    keer: (effect) => op(effect, 0, 0),
    // Een werker met dit beroep op de plek van zijn werkplaats.
    productie: (beroep, x, y) => op('productie', x, y, (e) => (e.beroepen || []).includes(beroep)),
    bereik: (x, y) => op('bereik', x, y),
    schade: (x, y) => op('schade', x, y),
    bouw: (x, y) => op('bouw', x, y),
    // Deel van het leven per seconde dat een soldaat hier terugkrijgt.
    heling: (x, y) => {
      ververs();
      let deel = 0;
      for (const s of staan) {
        const e = s.w.wonder;
        if (e.effect === 'heling' && vastHypot(s.x - x, s.y - y) <= e.straal) deel += e.keer;
      }
      return deel;
    },
  };
}
