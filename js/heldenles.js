// De heldenles (0.125.0, volgorde 0.127.0): aan het begin van level 9 (Mourngate) leert Bartholt je de helden.
// Je begint zonder held. Zelfde opzet als de bouwles (js/bouwles.js): stap voor stap met de gids, zonder klok;
// zolang de les loopt staat de oorlog stil. Alleen wat de les vraagt mag.
//   1. kaartje: de verslagen heren dienen je als held; eerst een heldenzaal. Bartholt brengt planken en steen
//   2. de heldenzaal bouwen op de gouden plek
//   3. de heldenzaal aantikken
//   4. Rutger kopen (in level 9 gratis): eerst zijn kaartje, dan Buy
//   5. kaartje: Rutger staat klaar
//   6. Rutger aantikken (de gouden plek volgt hem)
//   7. de abilityknop Berserker
//   8. kaartje: een held per spel; sneuvelt hij, dan komt hij na 3 minuten terug. Klaar.
// Is de les al gedaan (bewaard), dan begint hij niet.
import { OBJECT } from './kaart.js';

const BARTHOLT = { naam: 'Bartholt', portret: 'bartholt' };
const el = (id) => document.getElementById(id);
const zichtbaar = (e) => !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]');

export function maakHeldenLes({ gids, leger, strijd, bouwer, bouwwerken, kaart, economie, bouwStand, klaarAl = false, opKlaar = () => {}, sluitPanelen = () => {}, glijNaar = () => {} }) {
  const B = kaart.breedte;
  let fase = klaarAl ? 'klaar' : 'wacht';
  let zaal = null;   // de gouden plek voor de heldenzaal
  const werk = bouwwerken.heldenzaal;
  const rutger = () => leger.lijst.find((e) => !e.dood && e.soldaat.sleutel === 'rutger') || null;
  const zelfde = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
  const zaalStaat = () => !!zaal && kaart.object[zaal.y * B + zaal.x] === OBJECT.HELDENZAAL && kaart.eigenaar[zaal.y * B + zaal.x] === 1;

  // Een vrije tegel 6 tot 12 tegels van je burcht, zo dicht mogelijk bij 8.
  function kiesZaal() {
    const thuis = kaart.start[0];
    let beste = null;
    for (let y = 2; y < kaart.hoogte - 2; y++) {
      for (let x = 2; x < B - 2; x++) {
        const d = Math.hypot(x - thuis.x, y - thuis.y);
        if (d < 6 || d > 12 || bouwer.waaromNiet(x, y, werk)) continue;
        const score = Math.abs(d - 8);
        if (!beste || score < beste.score) beste = { score, x, y };
      }
    }
    zaal = beste ? { x: beste.x, y: beste.y } : null;
    return !!zaal;
  }

  function naarKaart(tekst, knop, daarna) {
    gids.stop();
    sluitPanelen();
    fase = 'kaart';
    gids.kaart({ ...BARTHOLT, tekst, knop }, daarna);
  }

  function start() {
    if (!werk || !leger.soorten.rutger || leger.heldenStand().length || !kiesZaal()) { fase = 'klaar'; opKlaar(); return; }   // al een held of geen plek: dan geen les
    fase = 'kaart1';
    sluitPanelen();
    leger.kies([]);
    gids.kaart({ ...BARTHOLT, tekst: 'Every lord you defeated, Sire, is ready to serve you as a hero: far stronger than any soldier, each with a special ability. To call one you need a Hall of Heroes. I brought planks and stone: let us build one.', knop: 'Build it ›' }, () => {
      for (const [g, a] of Object.entries(werk.kosten || {})) economie.lever(g, a);
      glijNaar(zaal.x + 0.5, zaal.y + 0.5);
      fase = 'zaal';
      gids.richt({ soort: 'bouw', sleutel: 'heldenzaal', plek: zaal, plekTekst: 'Hall of Heroes here' });
    });
  }

  // Rutger kopen in het open zaalpaneel: eerst zijn kaartje, dan Buy.
  function naarKoop() {
    fase = 'koop';
    gids.richt({
      soort: 'eigen',
      eigen: () => {
        const kaartje = document.querySelector('#leger-opleiden .held-kaart[data-held="rutger"]');
        if (kaartje && !kaartje.classList.contains('actief')) return { e: kaartje, tekst: 'These are your heroes. Tap Rutger the Mad.' };
        return { e: el('held-koop'), tekst: 'In this battle Rutger costs you nothing. Tap Buy.' };
      },
    });
  }

  function naarRutgerKaart() {
    naarKaart('Rutger answers your call. He takes no place in your army and needs no peasant. Let us see what he can do.', 'Show me ›', () => {
      const r = rutger();
      if (!r) { fase = 'klaar'; opKlaar(); return; }
      glijNaar(r.x, r.y);
      naarKies();
    });
  }

  // Rutger aantikken: de gouden plek staat op hem en loopt met hem mee.
  function naarKies() {
    fase = 'kies';
    gids.richt({
      soort: 'eigen',
      volg: () => { const r = rutger(); return r ? { x: Math.floor(r.x), y: Math.floor(r.y) } : null; },
      plekTekst: 'Tap Rutger',
      eigen: () => ({ e: null, tekst: 'Tap Rutger to choose him.' }),
    });
  }

  function naarAbility() {
    fase = 'ability';
    gids.richt({
      soort: 'eigen',
      eigen: () => {
        const r = rutger();
        if (r && !r.gekozen) return { e: null, tekst: 'Rutger is no longer chosen. Tap him again.' };
        return { e: el('knop-held'), tekst: 'This golden button is his ability. Tap Berserker: for 10 seconds Rutger deals double damage and takes only half.' };
      },
      volg: () => { const r = rutger(); return r && !r.gekozen ? { x: Math.floor(r.x), y: Math.floor(r.y) } : null; },
      plekTekst: 'Tap Rutger',
    });
  }

  function naarSlot() {
    naarKaart('Then he waits a while before he can do it again: the button counts down. Choose your hero well: you can call only one per battle. If he falls, he returns to the Hall of Heroes after three minutes.', 'Got it', () => {
      fase = 'klaar';
      opKlaar();
    });
  }

  function naarTikZaal() {
    fase = 'tikzaal';
    sluitPanelen();   // de bouwbalk dicht, anders telt een tik op de zaal als nog een keer bouwen
    leger.kies([]);
    gids.richt({
      soort: 'eigen', plek: zaal, plekTekst: 'Tap the hall',
      eigen: () => ({ e: null, tekst: 'Your Hall of Heroes stands. Tap it to see who will fight for you.' }),
    });
  }

  return {
    actief: () => fase !== 'klaar' && fase !== 'wacht',
    klaar: () => fase === 'klaar',
    fase: () => fase,
    zaal: () => zaal,
    // Wat mag er in de bouwbalk (main.js kiesBouw, ui.beperkBouw)? null = niets.
    bouwSleutel: () => (fase === 'zaal' ? 'heldenzaal' : null),
    magTik: (x, y) => fase === 'zaal' && zelfde({ x, y }, zaal),
    magBevestig: () => fase === 'zaal',
    // Mag de speler de heldenzaal openen? Alleen in de stap waarin dat de bedoeling is (en daarna).
    magZaal: () => fase === 'tikzaal' || fase === 'koop' || fase === 'klaar',
    sla() { gids.stop(); gids.verbergKaart(); fase = 'klaar'; opKlaar(); },   // voor tests
    zetOpnieuw() { gids.stop(); gids.verbergKaart(); sluitPanelen(); fase = 'wacht'; },   // Start over: de les begint weer
    stap(dt, magBegin) {
      if (fase === 'wacht') { if (magBegin) start(); return; }
      if (fase === 'klaar') return;
      if (fase === 'kies' || fase === 'ability') {
        const r = rutger();
        if (!r) { gids.stop(); fase = 'klaar'; opKlaar(); return; }
        if (fase === 'kies' && r.gekozen) naarAbility();
        else if (fase === 'ability') { const st = strijd.heldStand(r); if (st && (st.actief || st.wacht > 0)) naarSlot(); }
      } else if (fase === 'zaal' && zaalStaat()) naarTikZaal();
      else if (fase === 'tikzaal' && zichtbaar(el('legerpaneel')) && document.querySelector('#leger-opleiden .held-kaart')) naarKoop();
      else if (fase === 'koop') {
        if (rutger()) { gids.stop(); naarRutgerKaart(); return; }
        if (!zichtbaar(el('legerpaneel'))) naarTikZaal();   // paneel dicht zonder te kopen: tik de zaal opnieuw
      }
      if (fase !== 'klaar' && fase !== 'kaart' && fase !== 'kaart1') gids.stap(dt);
    },
  };
}
