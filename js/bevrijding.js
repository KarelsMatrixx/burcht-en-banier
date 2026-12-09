// OTGER: het doel van level 10 (Mournkeep), doeltype D uit het campagneplan.
//
// Je breekt door de drie ringen en verslaat hertog Ottger. Wessel zit in de Raaftoren, hoog boven de ringen,
// en komt vrij als Ottger valt. Ottger kan pas echt sneuvelen in de slotscène: zodra zijn leven bijna op is
// (de koning van rood blijft op 1 leven staan, strijd.beschermKoning) stopt het gevecht, wordt het zonnig,
// en volgt een gesprek met kaartjes waar je zelf doorheen klikt (gids.kaart). Daarna het winstscherm met
// de epiloog (campagne.json: uit).
//
// In data/campagne.json bij het level:
//   doel: { soort: 'koning', slot: [ { naam, portret, tekst, kijk: 'koning' | 'toren' } ], teksten: { begin, taak } }
// (Het bestand heet nog bevrijding.js; de eerste versie liet je een soldaat bij de deur van de toren houden.)

import { OBJECT } from './kaart.js';

export function maakBevrijding({ missie, kaart, strijd, toonVerhaal, toonTaak, kijkNaar, toonKaart = null, opSlot = () => {} }) {
  const d = missie.doel;
  const T = d.teksten || {};
  const B = kaart.breedte;
  const torenVak = kaart.object.indexOf(OBJECT.RAAFTOREN);
  const tx = torenVak >= 0 ? (torenVak % B) + 0.5 : 0;
  const ty = torenVak >= 0 ? Math.floor(torenVak / B) + 0.5 : 0;
  let loopt = false;
  let slot = -1;          // -1: nog bezig; daarna het nummer van het kaartje
  let begonnen = false;
  let kijk = 0;

  function begin() {
    if (begonnen) return;
    begonnen = true;
    strijd.beschermKoning(true);   // hij valt pas in de slotscène
    if (T.begin) toonVerhaal({ naam: 'Reinout', portret: 'reinout', tekst: T.begin });
  }

  const koningLeven = () => {
    const k = strijd.koning(1);
    return k && !k.dood ? k.leven : 0;
  };

  function startSlot() {
    slot = 0;
    toonTaak('');
    strijd.staak();
    opSlot(true);   // de regen stopt, de zon breekt door
    toonSlot();
  }

  // Een kaartje van het slot: de camera kijkt naar Ottger of naar de toren, de speler klikt door.
  function toonSlot() {
    const kaartje = (d.slot || [])[slot];
    if (!kaartje) {
      strijd.beslis('gewonnen', { staak: true });
      return;
    }
    const k = strijd.koning(1);
    if (kijkNaar) {
      if (kaartje.kijk === 'toren' && torenVak >= 0) kijkNaar(Math.floor(tx), Math.floor(ty));
      else if (k) kijkNaar(Math.floor(k.x), Math.floor(k.y));
    }
    const laatste = slot === (d.slot || []).length - 1;
    if (toonKaart) toonKaart({ naam: kaartje.naam, portret: kaartje.portret, tekst: kaartje.tekst, knop: laatste ? 'Continue' : '›' }, () => { slot++; toonSlot(); });
    else toonVerhaal({ naam: kaartje.naam, portret: kaartje.portret, tekst: kaartje.tekst });
  }

  return {
    start() { loopt = true; begin(); },
    stap(dt) {
      if (!loopt || slot >= 0 || strijd.uitslag()) return;
      kijk += dt;
      if (kijk < 0.5) return;
      kijk = 0;
      // Zijn leven is op (hij blijft op 1 staan), of hij is er niet meer: nu valt Ottger.
      const k = strijd.koning(1);
      if (!k || k.dood || k.leven <= 2) { startSlot(); return; }
      toonTaak(T.taak || 'Break through the rings and defeat Duke Ottger');
    },
    wis() {
      opSlot(false);
      slot = -1;
      begonnen = false;
      kijk = 0;
      if (loopt) begin();
    },
    omschrijving: () => 'Your goal: break through the three rings of Mournkeep and defeat Duke Ottger. Wessel is held in the Raven Tower, high above the rings, and is freed when Ottger falls. When Ottger sends out the Black Guard, his keep stands thin: that is the moment to strike. If your king falls, you lose.',
    // Voor de tests
    toren: () => ({ vak: torenVak, x: tx, y: ty }),
    slot: () => slot,
    koningLeven,
  };
}
