// STRIJD: vechten, de aanvallen van de rode heer, winnen en verliezen.
//
// Wie vecht heet hier een krijger: een soldaat van de speler (gemaakt in
// leger.js) of een vijand (hier gemaakt). Elke krijger heeft leven en
// kiest een paar keer per seconde wat hij doet:
//   - Ziet hij een tegenstander, dan valt hij die aan. Een ridder loopt
//     erheen, een boogschutter schiet van afstand.
//   - Een vijand zonder tegenstander loopt naar je burcht en beukt erop.
//     Is je burcht helemaal ommuurd, dan breekt hij door wat in de weg staat.
//   - Wie op de muur staat, blijft daar staan. Een boogschutter schiet van
//     de muur verder en is half zo goed te raken; een ridder op de grond
//     kan er niet bij.
// De rode heer stuurt zijn mannen in golven, steeds opnieuw. Je wint door
// zijn burcht te laten vallen: breek door zijn poort of zijn muur en beuk
// op zijn burcht. Op zijn muren lopen wachters die schieten, en zijn
// burcht schiet terug. Valt jouw burcht, dan heb je verloren.
// Alle getallen staan in data/economie.json (soldaten en strijd) en
// data/bouwwerken.json (leven).

import { geluid } from './geluid.js';
import { CONFIG } from './config.js';
import { OBJECT, GROND, vestingLagen } from './kaart.js';
import { SOORT } from './eenheden.js';
import { BREEK, HOOG } from './wegvinden.js';
import { maakToeval } from './toeval.js';
// 0.171.0: afstand met sqrt in plaats van Math.hypot: sqrt is in elke browser exact gelijk, hypot niet (lockstep online).
const vastHypot = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

const SPELER = 0;
const VIJAND = 1;
const DENK = 5;             // om de zoveel rekenstappen kiest een krijger opnieuw wat hij doet
const MAX_EFFECTEN = 260;    // pijlen en gevallenen die tegelijk in beeld kunnen zijn
const MAX_VIJANDEN = 130;   // aanvallers (en het garnizoen van het tentenkamp, level 4)
const MAX_VIJANDEN_PROLOOG = 200;   // de overmacht van de proloog: 80 ineens (naar Karel)
const WRAAK_VER = 12;       // zo ver loopt iemand achter een schutter aan die hem raakte

const ROOD = 2;              // eigenaar van wat de rode heer heeft gebouwd

// opVerandering(): tijd om te bewaren. opStand(): de cijfers in beeld moeten
// mee. opMelding(tekst): een bericht voor de speler. opVerwoest(werk, van):
// er is een bouwwerk vernield (van = 1: van jou, 2: van rood).
// opKaart(vakken): de kaart is veranderd zonder dat er gebouwd is.
// opEinde('gewonnen' of 'verloren').
export function maakStrijd({ regels, kaart, wegvinder, eenheden, leger, bouwer, bouwwerken, opVerandering, opStand, opMelding, opVerwoest, opKaart, opEinde, opTerug = () => {} }) {
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const HB = CONFIG.tegel.breedte / 2;
  const HH = CONFIG.tegel.hoogte / 2;
  const perSeconde = CONFIG.spel.stappenPerSeconde;
  const stappen = (seconden) => Math.max(1, Math.round(seconden * perSeconde));
  const soorten = regels.soldaten;
  const R = regels.strijd;
  const golven = R.golven;
  const herstelNa = stappen(R.herstelNa);
  const herstelElke = stappen(R.herstelElke);
  const toeval = maakToeval(kaart.zaad + 77);
  const ontwijkToeval = maakToeval(kaart.zaad + 313);   // 0.182.0: de Duelist, los van het andere toeval

  for (const [nummer, golfje] of golven.entries()) {
    for (const sleutel of Object.keys(golfje)) {
      if (!soorten[sleutel]) throw new Error(`economie.json: onbekende soldaat "${sleutel}" in golf ${nummer + 1}`);
    }
  }
  for (const [sleutel, def] of Object.entries(soorten)) {
    // Een stormram vecht niet (schade 0), een ladderdrager vecht niet en beukt niet.
    const nodig = ['leven', 'slagTijd', 'bereik', 'zicht'];
    // Een banierdrager en een heler (steun) vechten ook niet.
    // Een siege engineer (bouwt) vecht nooit: geen schade, ook niet aan bouwwerken (0.138.2).
    if (!def.alleenBouw && !def.ladder && !def.steun && !def.bouwt && !def.geenSchade) nodig.push('schade');
    if (!def.ladder && !def.steun && !def.bouwt && !def.geenSchade) nodig.push('schadeBouw');
    for (const kolom of nodig) {
      if (!(def[kolom] > 0)) throw new Error(`economie.json: soldaat ${sleutel} mist een goed getal bij ${kolom}`);
    }
  }

  // --- De stand ---------------------------------------------------------------------
  const vijanden = [];
  const effecten = [];          // voor de tekenlaag: pijlen en wie er valt
  const vluchten = [];          // stenen van een trebuchet onderweg: de schade komt pas als de steen er is
  const balken = [];            // voor de tekenlaag: het leven van beschadigde bouwwerken
  const schade = new Map();     // vak -> { leven, soort } van een beschadigd bouwwerk
  let stapNr = 0;
  let golf = 0;                 // hoeveel golven er al gestuurd zijn
  let klok = stappen(R.eersteGolf);   // rekenstappen tot de volgende golf
  // De mannen van de laatste aanval (0.139.0). De klok naar de volgende aanval telt in elk level pas
  // als de laatste van hen dood is (Karels regel, eerst alleen in level 8: golven.js).
  let golfMannen = [];
  let laatstenTijd = 0;         // seconden dat er nog maar een paar over zijn (zie golfStap)
  let vrede = golven.length === 0 && !R.geenVrede;    // gewonnen en verder gespeeld: er komt niemand meer (0.174.0: Battle-aanval: geen golven, toch geen vrede)
  let uitslag = null;           // 'gewonnen' of 'verloren': het spel staat stil
  let koningBeschermd = false;   // level 8: de rode koning kan nog niet vallen
  let gestaakt = false;          // level 10: het gevecht is gestaakt (Wessel op de muur); niemand beweegt nog
  let stil = false;             // de test kan de klok van de golven stilzetten
  let burchtGemeld = false;
  let heer = null;              // de rode heer met eigen economie (js/rood.js); die bepaalt dan wanneer er wordt aangevallen
  let veld = null;              // de veldheer van rood (js/veldheer.js): timing, doelkeuze, terugtrekken
  let teller = 0;

  // Elke heer heeft een burcht: drie bij drie tegels rond zijn beginpunt.
  // plekken = de tegels er recht naast: daar staat wie hem aanvalt.
  const isBurcht = (soort) => soort === OBJECT.BURCHT || soort === OBJECT.BANIER_BLAUW || soort === OBJECT.BANIER_ROOD;
  function maakBurcht(team, leven) {
    const m = kaart.start[team];
    const plekken = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = m.x + dx;
        const y = m.y + dy;
        if (!isBurcht(kaart.object[y * B + x])) continue;
        for (const [rx, ry] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const buur = (y + ry) * B + x + rx;
          if (x + rx < 0 || y + ry < 0 || x + rx >= B || y + ry >= H) continue;
          if (Math.abs(x + rx - m.x) <= 1 && Math.abs(y + ry - m.y) <= 1) continue;
          if (!plekken.includes(buur)) plekken.push(buur);
        }
      }
    }
    const x = m.x + 0.5;
    const y = m.y + 0.5;
    return { team, vx: m.x, vy: m.y, vak: m.y * B + m.x, x, y, leven, max: leven, afkoel: 0, rust: 0, plekken, doel: { burcht: true, team, x, y, straal: 1.5 } };
  }
  const burchten = [maakBurcht(SPELER, R.burchtLeven), maakBurcht(VIJAND, R.zonderRood ? 0 : R.roodBurchtLeven || R.burchtLeven)];   // 0.161.0: Endless (R.zonderRood) heeft geen burcht van rood
  const burcht = burchten[SPELER];   // die van jou
  const rood = burchten[VIJAND];     // die van de rode heer
  const thuis = kaart.start[SPELER];
  const thuisVak = burcht.vak;
  const burchtDoel = burcht.doel;
  // --- Doeltype B (level 4): een bouwwerk van jou dat je moet houden ------------------
  // De vijand gaat er eerst op af; valt het, dan heb je verloren.
  let hutVak = -1;
  let hutGevallen = false;
  const hutStaat = () => hutVak >= 0 && kaart.eigenaar[hutVak] === 1 && kaart.object[hutVak] !== OBJECT.GEEN;
  // --- De koningen ------------------------------------------------------------------
  // Eén voor jou (in je leger) en één voor rood. Valt jouw koning, dan heb je
  // verloren; valt die van rood, dan heb je gewonnen.
  const koningSleutel = Object.keys(soorten).find((s) => soorten[s].koning) || null;
  let roodKoning = null;
  // 0.176.0: bondgenoten (samen Endless): meer legers aan de kant van de speler, elk met een eigen eigenaar (3, ...).
  const bondgenoten = [];
  const alleLegers = () => (bondgenoten.length ? [leger, ...bondgenoten] : [leger]);
  const spelers = () => (bondgenoten.length ? alleLegers().flatMap((l) => l.lijst) : leger.lijst);
  const legerVan = (e) => (e && e.eigenaar && e.eigenaar !== 1 && ((tegenLeger && tegenLeger.eigenaar === e.eigenaar && tegenLeger) || bondgenoten.find((l) => l.eigenaar === e.eigenaar))) || leger;
  // E2/E3 (duel): het leger van je tegenspeler, op team 1 (eigenaar 2). Zijn soldaten zijn 'soldaten' (e.soldaat), geen bot.
  let tegenLeger = null;
  const isBot = (e) => e.team === VIJAND && !e.soldaat;
  // Store-troepen (0.185.0): alle lijsten, per rijk apart (host, bondgenoot, tegenspeler) en de bots als laatste.
  const alleLijsten = () => [...alleLegers().map((l) => l.lijst), ...(tegenLeger ? [tegenLeger.lijst] : []), vijanden];   // E3: rood als bot (vijand), niet het leger van een tegenspeler
  const roden = () => (tegenLeger ? vijanden.concat(tegenLeger.lijst) : vijanden);
  const koningVan = (team) => (team === SPELER ? spelers().find((e) => e.soldaat && soorten[e.soldaat.sleutel].koning && !e.dood) || null
    : tegenLeger ? tegenLeger.lijst.find((e) => e.soldaat && soorten[e.soldaat.sleutel].koning && !e.dood) || null
    : roodKoning && !roodKoning.dood ? roodKoning : null);
  const bijThuis = (e, r) => vastHypot(e.x - burchten[e.team].x, e.y - burchten[e.team].y) <= r;
  function maakRoodKoning(leven) {
    if (!koningSleutel || roodKoning || R.proloog || R.geenRoodKoning || R.duel) return;   // duel: de koning van rood is die van je tegenspeler   // in de proloog is er nog geen rode heer; White Dike (golven): Rutger is een held, geen koning
    // Aan de voorkant van de burcht (de kant naar de camera), anders staat de
    // heer achter zijn eigen toren en zie je hem niet.
    const voorkant = [...rood.plekken].sort((a, b) => ((b % B) + Math.floor(b / B)) - ((a % B) + Math.floor(a / B)));
    for (const vak of voorkant) {
      if (!wegvinder.isVrij(vak % B, Math.floor(vak / B), VIJAND)) continue;
      roodKoning = maakVijand(koningSleutel, vak, leven);
      roodKoning.koning = true;
      // Een heer met een boog (Mechteld) schiet pijlen in plaats van te slaan.
      if (R.roodKoningSchiet) roodKoning.krijg.def = { ...roodKoning.krijg.def, ...R.roodKoningSchiet, zwaai: 0, zwaaiAantal: 0 };
      // In de campagne heeft elke heer zijn eigen kracht (stap 32).
      const f = R.roodKoningLeven || 1;
      if (f !== 1) {
        roodKoning.levenMax = Math.max(1, Math.round(soorten[koningSleutel].leven * f));
        roodKoning.leven = Number.isFinite(leven) ? klem(Math.round(leven), 1, roodKoning.levenMax) : roodKoning.levenMax;
      }
      maakLijfwachten(vak);
      return;
    }
  }
  // Lijfwachten (level 5): soldaten die vlak bij de rode heer blijven en hem verdedigen.
  function maakLijfwachten(koningVak) {
    const lw = R.lijfwacht;
    if (!lw || !soorten[lw.soort]) return;
    const x0 = koningVak % B;
    const y0 = Math.floor(koningVak / B);
    let gemaakt = 0;
    for (let r = 1; r <= 4 && gemaakt < lw.aantal; r++) {
      for (let dy = -r; dy <= r && gemaakt < lw.aantal; dy++) {
        for (let dx = -r; dx <= r && gemaakt < lw.aantal; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const vak = (y0 + dy) * B + x0 + dx;
          if (!wegvinder.isVrij(x0 + dx, y0 + dy, VIJAND) || vijanden.some((a) => !a.dood && vakVan(a) === vak)) continue;
          const g = maakVijand(lw.soort, vak);
          g.lijfwacht = true;
          gemaakt++;
        }
      }
    }
  }
  // --- Het garnizoen van rood (level 4: het tentenkamp) -------------------------------
  // Soldaten die in het kamp blijven staan. Komt er iets van jou in zicht, dan gaan ze erop af,
  // maar niet ver van hun post; is het voorbij, dan lopen ze terug. Het garnizoen telt niet
  // mee als aanvaller en komt dus ook niet op je burcht af.
  const GARNIZOEN_KETTING = 9;   // zo ver gaan ze van hun post om iets aan te vallen
  const GARNIZOEN_SLENTER = 3;   // zo ver slenteren ze rond bij hun post
  function maakGarnizoen(lijst) {
    if (R.proloog || !koningSleutel) return 0;
    const nieuwMaken = !Array.isArray(lijst);
    const m = kaart.start[VIJAND];
    let gemaakt = 0;
    if (!nieuwMaken) {
      for (const regel of lijst) {
        if (!Array.isArray(regel)) continue;
        const [sleutel, x, y, leven, post] = regel;
        if (!Object.prototype.hasOwnProperty.call(soorten, sleutel) || !Number.isInteger(x) || !Number.isInteger(y)) continue;
        const vak = vrijBij(y * B + x);
        if (vak < 0) continue;
        const e = maakVijand(sleutel, vak, leven);
        if (soorten[sleutel].held) pasBaasToe(e, leven);   // level 10: de helden van Ottger
        e.garnizoen = true;
        e.post = Number.isInteger(post) && post >= 0 && post < B * H ? post : vak;
        gemaakt++;
      }
      return gemaakt;
    }
    // 0.174.0 (Battle): het garnizoen uit het bouwplan van de verdediger, op vaste plekken.
    if (Array.isArray(R.ontwerpGarnizoen)) return maakGarnizoen(R.ontwerpGarnizoen) + maakExtraGarnizoen();
    const wens = R.garnizoen;
    if (!wens) return maakExtraGarnizoen();
    const sleutels = [];
    for (const [sleutel, aantal] of Object.entries(wens)) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
    if (!sleutels.length) return maakExtraGarnizoen();
    // Alle vrije vakken in het kamp die te voet bereikbaar zijn vanaf de ingang van de commandotent.
    const ingang = vrijBij(m.y * B + m.x + 2);
    const plekken = [];
    for (let ver = 8; ver <= 14 && plekken.length < sleutels.length * 2; ver += 3) {
      plekken.length = 0;
      for (let dy = -ver; dy <= ver; dy++) {
        for (let dx = -ver; dx <= ver; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 2) continue;
          const x = m.x + dx;
          const y = m.y + dy;
          if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
          if (ingang >= 0 && !wegvinder.verbonden(ingang, y * B + x, VIJAND)) continue;
          plekken.push(y * B + x);
        }
      }
    }
    const schud = (rij) => { for (let i = rij.length - 1; i > 0; i--) { const j = Math.floor(toeval() * (i + 1)); [rij[i], rij[j]] = [rij[j], rij[i]]; } return rij; };
    schud(plekken);
    schud(sleutels);
    for (let i = 0; i < sleutels.length && i < plekken.length; i++) {
      const e = maakVijand(sleutels[i], plekken[i]);
      e.garnizoen = true;
      e.post = plekken[i];
      gemaakt++;
    }
    opStand();
    return gemaakt + maakExtraGarnizoen();
  }
  // Het garnizoen van de buitenposten (kaart.posten, level 6): per post dezelfde samenstelling
  // (rood.postGarnizoen: { soort: aantal }). Wie dicht bij de poort staat, vecht met het zwaard;
  // schutters staan verder naar achteren op het erf, en wie er geen plek meer heeft staat voor de poort.
  const MELEE = new Set(['ridder', 'zwaardvechter', 'bijlridder', 'steenwachter', 'banierdrager', 'hellebaardier']);
  function maakPostGarnizoen() {
    const wens = R.postGarnizoen;
    const posten = kaart.posten || [];
    if (R.proloog || !wens || !posten.length) return 0;
    const sleutels = [];
    for (const [sleutel, aantal] of Object.entries(wens)) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
    if (!sleutels.length) return 0;
    sleutels.sort((a, b) => (MELEE.has(b) ? 1 : 0) - (MELEE.has(a) ? 1 : 0));   // eerst het zwaardvolk
    let gemaakt = 0;
    for (const p of posten) {
      const M = p.maat;
      const tegels = [];
      for (let dy = -M - 2; dy <= M + 2; dy++) {
        for (let dx = -M - 2; dx <= M + 2; dx++) {
          const rand = Math.max(Math.abs(dx), Math.abs(dy));
          const x = p.x + dx;
          const y = p.y + dy;
          if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || rand === M || (dx === 0 && dy === 0)) continue;
          // Buiten de muur alleen het stuk vlak voor de poort.
          if (rand > M && vastHypot(x - p.poort.x, y - p.poort.y) > 3.2) continue;
          if (!wegvinder.isVrij(x, y, VIJAND)) continue;
          const naarPoort = vastHypot(x - p.poort.x, y - p.poort.y);
          tegels.push({ vak: y * B + x, binnen: rand < M, afstand: naarPoort });
        }
      }
      // Eerst het erf (dichtbij de poort het eerst), dan pas het stuk buiten de poort.
      tegels.sort((a, b) => (a.binnen === b.binnen ? a.afstand - b.afstand : a.binnen ? -1 : 1));
      for (let i = 0; i < sleutels.length && i < tegels.length; i++) {
        const e = maakVijand(sleutels[i], tegels[i].vak);
        e.garnizoen = true;
        e.post = tegels[i].vak;
        gemaakt++;
      }
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // Het slotplein (level 6): soldaten op het erf van het grote kasteel (rood.slotGarnizoen: { soort: aantal }).
  // Ze staan tussen de binnenmuur en het slot en gedragen zich als het garnizoen van het kamp.
  function maakSlotGarnizoen() {
    const wens = R.slotGarnizoen;
    if (R.proloog || !wens || !koningSleutel) return 0;
    const sleutels = [];
    for (const [sleutel, aantal] of Object.entries(wens)) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
    if (!sleutels.length) return 0;
    sleutels.sort((a, b) => (MELEE.has(b) ? 1 : 0) - (MELEE.has(a) ? 1 : 0));   // zwaardvolk dichtbij de poort, schutters naar het slot
    const m = kaart.start[VIJAND];
    const binnen = (kaart.ringen && kaart.ringen.length ? Math.min(...kaart.ringen.map((r) => r.maat)) : 6) - 1;
    const tegels = [];
    for (let dy = -binnen; dy <= binnen; dy++) {
      for (let dx = -binnen; dx <= binnen; dx++) {
        const rand = vastHypot(dx, dy);
        if (rand < 2.4 || rand > binnen + 0.2) continue;
        const x = m.x + dx;
        const y = m.y + dy;
        if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
        tegels.push(y * B + x);
      }
    }
    // Gelijkmatig over het erf verspreid: om en om uit de gesorteerde lijst, zodat ze niet in een hoop staan.
    tegels.sort((a, b) => Math.atan2(Math.floor(a / B) - m.y, (a % B) - m.x) - Math.atan2(Math.floor(b / B) - m.y, (b % B) - m.x));
    const stap = Math.max(1, Math.floor(tegels.length / sleutels.length));
    let gemaakt = 0;
    for (let i = 0; i < sleutels.length && i * stap < tegels.length; i++) {
      const vak = tegels[i * stap];
      if (vijanden.some((a) => !a.dood && vakVan(a) === vak)) continue;
      const e = maakVijand(sleutels[i], vak);
      e.garnizoen = true;
      e.post = vak;
      gemaakt++;
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // De torens van rood (level 6): op de helft een ballista, op een kwart een kruisboogschutter.
  // rood.torens: { ballista: deel, kruisboog: deel } (delen tussen 0 en 1). Ze staan vast op hun toren,
  // schieten alleen op wat binnen bereik komt en hebben geen ingenieur nodig. Valt de toren, dan vallen zij ook.
  // Een schutter of ballista op een rode toren richt minder schade aan dan zijn soortgenoot op de grond (schatting van Claude, na te lezen).
  const TOREN_SCHADE = R.torens && Number.isFinite(R.torens.schade) ? R.torens.schade : 0.6;
  function roodTorenVakken() {
    const m = kaart.start[VIJAND];
    const lijst = [];
    for (let i = 0; i < kaart.object.length; i++) {
      if (kaart.eigenaar[i] !== ROOD || roodWeg.has(i)) continue;
      if (kaart.object[i] !== OBJECT.TOREN && kaart.object[i] !== OBJECT.WACHTTOREN) continue;
      lijst.push(i);
    }
    // Rond het slot gesorteerd, buitenste ring eerst bij gelijke hoek: zo wisselen ze netjes af.
    lijst.sort((a, b) => Math.atan2(Math.floor(a / B) - m.y, (a % B) - m.x) - Math.atan2(Math.floor(b / B) - m.y, (b % B) - m.x));
    return lijst;
  }
  function zetTorenPost(sleutel, vak, leven) {
    const e = maakVijand(sleutel, vak, leven);
    e.torenPost = true;
    e.lagen = false;
    e.opMuur = true;
    e.hoogte = eenheden.hoogteOp(vak);
    e.snelheid = 0;
    return e;
  }
  function maakTorenPosten() {
    const w = R.torens;
    if (R.proloog || !w || typeof w !== 'object' || !koningSleutel) return 0;
    let torens = roodTorenVakken();
    let gemaakt = 0;
    // De torens op het rotseiland (Greyford) hebben altijd bezetting: de eerste een ballista, de tweede een kruisboogschutter, en afwisselend verder.
    const eiland = torens.filter((v) => eilandVakken.has(v));
    eiland.forEach((vak, k) => {
      const sleutel = k % 2 === 0 ? 'ballista' : 'kruisboog';
      if (!soorten[sleutel]) return;
      zetTorenPost(sleutel, vak);
      gemaakt++;
    });
    torens = torens.filter((v) => !eilandVakken.has(v));
    const deelBallista = soorten.ballista ? klem(Number(w.ballista) || 0, 0, 1) : 0;
    const deelKruisboog = soorten.kruisboog ? klem(Number(w.kruisboog) || 0, 0, 1) : 0;
    let balans = 0;
    let balansK = 0;
    for (const vak of torens) {
      balans += deelBallista;
      if (balans >= 1 - 1e-9) {
        balans -= 1;
        zetTorenPost('ballista', vak);
        gemaakt++;
        continue;
      }
      balansK += deelKruisboog / Math.max(0.01, 1 - deelBallista);
      if (balansK >= 1 - 1e-9) {
        balansK -= 1;
        zetTorenPost('kruisboog', vak);
        gemaakt++;
      }
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // De ruiterreserve (Greyford): rood.ruiterReserve is een lijst met aantallen, een per plek in kaart.reservePlekken.
  // Zij staan bij hun stal binnen een muur en jagen op een trebuchet, een katapult of een ingenieur die slecht bewaakt wordt
  // (rood.ruiterReserve.bewaking: hoeveel eigen soldaten er hoogstens binnen 7 tegels mogen staan, standaard 3). Daarna gaan ze terug.
  const RESERVE = R.ruiterReserve || null;
  function maakRuiterReserve() {
    const aantallen = RESERVE && Array.isArray(RESERVE.aantallen) ? RESERVE.aantallen : null;
    const plekken = kaart.reservePlekken || [];
    if (R.proloog || !aantallen || !plekken.length || !soorten.ruiter) return 0;
    let gemaakt = 0;
    plekken.forEach((vak0, n) => {
      const x0 = vak0 % B;
      const y0 = Math.floor(vak0 / B);
      let over = aantallen[n] || 0;
      for (let rad = 0; rad <= 5 && over > 0; rad++) {
        for (let dy = -rad; dy <= rad && over > 0; dy++) {
          for (let dx = -rad; dx <= rad && over > 0; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
            const x = x0 + dx;
            const y = y0 + dy;
            if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
            const vak = y * B + x;
            if (vijanden.some((a) => !a.dood && vakVan(a) === vak)) continue;
            const e = maakVijand('ruiter', vak);
            e.garnizoen = true;
            e.post = vak;
            e.jager = true;
            gemaakt++;
            over--;
          }
        }
      }
    });
    if (gemaakt) opStand();
    return gemaakt;
  }
  // Tegenbatterij (Greyford): vaste trebuchets van rood achter muur 2 en 3, elk bediend door twee ingenieurs.
  // Ze beschieten jouw bouwwerken binnen bereik; alleen de ingenieurs doden (ruiters, boogschutters) legt ze stil.
  function maakTegenbatterij() {
    const n = R.tegenbatterij || 0;
    const plekken = kaart.batterijPlekken || [];
    if (R.proloog || !n || !plekken.length || !soorten.trebuchet || !soorten.ingenieur) return 0;
    let gemaakt = 0;
    for (const vak of plekken.slice(0, n)) {
      if (!wegvinder.isVrij(vak % B, Math.floor(vak / B), VIJAND) || staandOp(vak)) continue;
      const t = maakVijand('trebuchet', vak);
      t.garnizoen = true;
      t.post = vak;
      let nodig = 2;
      for (let rad = 1; rad <= 3 && nodig > 0; rad++) {
        for (let dy = -rad; dy <= rad && nodig > 0; dy++) {
          for (let dx = -rad; dx <= rad && nodig > 0; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== rad) continue;
            const x = (vak % B) + dx;
            const y = Math.floor(vak / B) + dy;
            if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
            const v2 = y * B + x;
            if (vijanden.some((a) => !a.dood && vakVan(a) === v2)) continue;
            const ing = maakVijand('ingenieur', v2);
            ing.garnizoen = true;
            ing.post = v2;
            krijgVan(ing).ing = { fase: 'bedien', treb: t };
            nodig--;
          }
        }
      }
      gemaakt++;
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // Elke seconde: welke doelen van de speler zijn slecht bewaakt?
  let jagerDoelen = [];
  function jagerStap() {
    if (stapNr % stappen(1) !== 0) return;
    const max = Number.isFinite(RESERVE && RESERVE.bewaking) ? RESERVE.bewaking : 3;
    jagerDoelen = [];
    for (const a of spelers()) {
      if (a.dood) continue;
      const sl = a.soldaat && a.soldaat.sleutel;
      if (sl !== 'ingenieur' && sl !== 'trebuchet' && sl !== 'katapult') continue;
      let bewaker = 0;
      for (const b of spelers()) {
        if (b.dood || b === a || !b.soldaat) continue;
        const bs = b.soldaat.sleutel;
        if (bs === 'ingenieur' || bs === 'trebuchet' || bs === 'katapult' || bs === 'ladder' || bs === 'ram') continue;
        if (vastHypot(b.x - a.x, b.y - a.y) <= 7) bewaker++;
      }
      if (bewaker <= max) jagerDoelen.push(a);
    }
  }
  function jagerProoi(e) {
    const bereik = (RESERVE && RESERVE.bereik) || 45;
    let beste = null;
    let bestAfstand = bereik;
    for (const a of jagerDoelen) {
      if (a.dood) continue;
      const d = vastHypot(a.x - e.x, a.y - e.y);
      // een ingenieur gaat voor: zonder hem schiet de trebuchet niet meer
      const score = a.soldaat && a.soldaat.sleutel === 'ingenieur' ? d * 0.6 : d;
      if (score < bestAfstand) { beste = a; bestAfstand = score; }
    }
    return beste;
  }
  // De kampvuren (kaart.kampvuren, level 9): bij elk vuur een groepje (rood.vuurGarnizoen: { soort: aantal })
  // in een kring om het vuur. Ze slenteren niet weg: ze warmen zich (e.slenter = 0.6).
  function maakVuurGarnizoen() {
    const wens = R.vuurGarnizoen;
    const vuren = kaart.kampvuren || [];
    if (R.proloog || !wens || !vuren.length) return 0;
    const sleutels = [];
    for (const [sleutel, aantal] of Object.entries(wens)) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
    let gemaakt = 0;
    for (const v of vuren) {
      const rond = [];
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = vastHypot(dx, dy);
        const x = v.x + dx;
        const y = v.y + dy;
        if (d < 0.9 || d > 2.3 || x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
        rond.push({ vak: y * B + x, hoek: Math.atan2(dy, dx) });
      }
      rond.sort((a, b) => a.hoek - b.hoek);
      const stap = Math.max(1, rond.length / sleutels.length);
      for (let i = 0; i < sleutels.length && Math.floor(i * stap) < rond.length; i++) {
        const vak = rond[Math.floor(i * stap)].vak;
        const e = maakVijand(sleutels[i], vak);
        e.garnizoen = true;
        e.post = vak;
        e.slenter = 0.6;
        e.vuur = v;
        gemaakt++;
      }
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // Level 10 (Mournkeep): het garnizoen per strook tussen de ringen en de mannen op de muren.
  // rood.ringGarnizoen: [{ van, tot, leger: { soort: aantal } }]: van en tot zijn afstanden (in tegels, als vierkant) tot het midden.
  // rood.muurPosten: [{ ring: maat, leger: { soort: aantal } }]: vaste mannen op de muur van die ring, gelijk verdeeld.
  // Het zwaardvolk staat het dichtst bij de poorten, de schutters verderop.
  function maakRingGarnizoen() {
    if (R.proloog || !koningSleutel || !Array.isArray(R.ringGarnizoen)) return 0;
    const m = kaart.start[VIJAND];
    let gemaakt = 0;
    for (const band of R.ringGarnizoen) {
      const sleutels = [];
      for (const [sleutel, aantal] of Object.entries(band.leger || {})) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
      if (!sleutels.length) continue;
      const tegels = [];
      // band.bij = 'raaftoren': rond de Raaftoren in plaats van rond het midden (de wacht van de toren, met de grote Beul).
      const torenVak = band.bij === 'raaftoren' ? kaart.object.indexOf(OBJECT.RAAFTOREN) : -1;
      const c = torenVak >= 0 ? { x: torenVak % B, y: Math.floor(torenVak / B) } : m;
      for (let dy = -band.tot; dy <= band.tot; dy++) {
        for (let dx = -band.tot; dx <= band.tot; dx++) {
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (d < band.van || d > band.tot) continue;
          const x = c.x + dx;
          const y = c.y + dy;
          if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || !wegvinder.isVrij(x, y, VIJAND)) continue;
          tegels.push(y * B + x);
        }
      }
      // Om de hoek rond het midden gesorteerd en gelijk verdeeld: geen hopen, overal wachters.
      tegels.sort((a, b) => Math.atan2(Math.floor(a / B) - c.y, (a % B) - c.x) - Math.atan2(Math.floor(b / B) - c.y, (b % B) - c.x));
      const schud = (rij) => { for (let i = rij.length - 1; i > 0; i--) { const j = Math.floor(toeval() * (i + 1)); [rij[i], rij[j]] = [rij[j], rij[i]]; } return rij; };
      schud(sleutels);
      const stap = tegels.length / sleutels.length;
      for (let i = 0; i < sleutels.length && stap >= 1; i++) {
        const vak = tegels[Math.floor(i * stap)];
        const e = maakVijand(sleutels[i], vak);
        e.garnizoen = true;
        e.post = vak;
        e.slenter = 2;
        gemaakt++;
      }
    }
    // De helden van rood (level 10: de Beul en de Ravenmagiër naast Ottger): vlak bij zijn burcht, als baas (def.baas).
    for (const sleutel of Array.isArray(R.helden) ? R.helden : []) {
      if (!soorten[sleutel]) continue;
      let vak = -1;
      let min = Infinity;
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 2) continue;
          const x = m.x + dx;
          const y = m.y + dy;
          const v = y * B + x;
          if (!wegvinder.isVrij(x, y, VIJAND) || vijanden.some((a) => !a.dood && vakVan(a) === v)) continue;
          const [px, py] = sleutel === R.helden[0] ? [3, -1] : [3, 1];   // aan weerskanten van het pad naar de binnenpoort, aan de kant die je ziet
          const d = vastHypot(dx - px, dy - py);
          if (d < min) { min = d; vak = v; }
        }
      }
      if (vak < 0) continue;
      const e = maakVijand(sleutel, vak);
      pasBaasToe(e);
      e.garnizoen = true;
      e.post = vak;
      e.slenter = 0;
      gemaakt++;
    }
    for (const post of Array.isArray(R.muurPosten) ? R.muurPosten : []) {
      const sleutels = [];
      for (const [sleutel, aantal] of Object.entries(post.leger || {})) if (soorten[sleutel]) for (let i = 0; i < aantal; i++) sleutels.push(sleutel);
      if (!sleutels.length) continue;
      const muren = [];
      for (let dy = -post.ring; dy <= post.ring; dy++) {
        for (let dx = -post.ring; dx <= post.ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== post.ring) continue;
          const vak = (m.y + dy) * B + m.x + dx;
          if (vak >= 0 && vak < B * H && kaart.object[vak] === OBJECT.MUUR && kaart.eigenaar[vak] === ROOD) muren.push(vak);
        }
      }
      muren.sort((a, b) => Math.atan2(Math.floor(a / B) - m.y, (a % B) - m.x) - Math.atan2(Math.floor(b / B) - m.y, (b % B) - m.x));
      const schud = (rij) => { for (let i = rij.length - 1; i > 0; i--) { const j = Math.floor(toeval() * (i + 1)); [rij[i], rij[j]] = [rij[j], rij[i]]; } return rij; };
      schud(sleutels);
      const stap = muren.length / sleutels.length;
      for (let i = 0; i < sleutels.length && stap >= 1; i++) {
        const vak = muren[Math.floor(i * stap)];
        if (vijanden.some((a) => !a.dood && a.opMuur && vakVan(a) === vak)) continue;
        zetTorenPost(sleutels[i], vak);
        gemaakt++;
      }
    }
    if (gemaakt) opStand();
    return gemaakt;
  }
  // Een held van rood als eindbaas houdt zijn oude kracht (def.baas), ook na herladen.
  function pasBaasToe(e, leven) {
    const baas = soorten[e.vijand] && soorten[e.vijand].baas;
    e.baas = true;
    if (!baas) return e;
    e.krijg.def = { ...e.krijg.def, ...baas };
    if (baas.leven) { e.levenMax = baas.leven; e.leven = Number.isFinite(leven) ? klem(Math.round(leven), 1, baas.leven) : baas.leven; }
    return e;
  }
  // Level 10: zolang het kasteel slaapt (voor het alarm) zien de mannen van rood alleen wat vlak bij ze staat.
  let slaapZicht = 0;
  const maakExtraGarnizoen = () => maakVuurGarnizoen() + maakSlotGarnizoen() + maakPostGarnizoen() + maakTorenPosten() + maakRingGarnizoen() + maakRuiterReserve() + maakTegenbatterij();
  const garnizoenLijst = () => vijanden.filter((e) => e.garnizoen && !e.dood);
  // Een man van het garnizoen: vecht wat in zicht komt, binnen de ketting, en gaat daarna naar zijn post.
  function garnizoenDenk(e, k, anderen) {
    const px = (e.post % B) + 0.5;
    const py = Math.floor(e.post / B) + 0.5;
    const ver = vastHypot(e.x - px, e.y - py);
    if (e.jager) {
      const prooi = jagerProoi(e);
      if (prooi) {
        k.doelwit = prooi;
        if (vastHypot(prooi.x - e.x, prooi.y - e.y) <= bereikVan(e, k) && kanRaken(e, k, prooi)) return;
        jaag(e, k);
        return;
      }
    }
    k.doelwit = kiesDoelwit(e, k, anderen);
    if (k.doelwit) {
      const d = vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y);
      if (d <= bereikVan(e, k) && kanRaken(e, k, k.doelwit)) return;   // binnen bereik: slaan of schieten
      if (ver <= (stapNr < (e.alarmTot || 0) ? ALARM_KETTING : GARNIZOEN_KETTING)) { jaag(e, k); return; }
      k.doelwit = null;
    }
    if (e.pad) return;
    if (ver > (e.slenter ?? GARNIZOEN_SLENTER) + 1) {   // te ver van zijn post (na een gevecht): terug
      const pad = zoekPad(e, e.post);
      if (pad) zetPad(e, pad);
      return;
    }
    if (e.vuur) { const dv = (e.vuur.x + 0.5 - e.x) - (e.vuur.y + 0.5 - e.y); if (Math.abs(dv) > 0.05) e.kijkt = dv > 0 ? 1 : -1; return; }   // bij het kampvuur: blijven staan, gezicht naar het vuur
    // Rustig heen en weer: om de paar seconden slentert een deel van de soldaten naar een
    // ander plekje bij zijn post en blijft daar even staan. Zo is het kamp levendig.
    if (stapNr < (k.rondNa || 0)) return;
    k.rondNa = stapNr + stappen(2 + toeval() * 6);
    if (toeval() > 0.65) return;
    for (let poging = 0; poging < 8; poging++) {
      const x = Math.round(px - 0.5 + (toeval() * 2 - 1) * GARNIZOEN_SLENTER);
      const y = Math.round(py - 0.5 + (toeval() * 2 - 1) * GARNIZOEN_SLENTER);
      if (x < 1 || y < 1 || x >= B - 1 || y >= H - 1 || (x === Math.floor(e.x) && y === Math.floor(e.y))) continue;
      const vak = y * B + x;
      if (!wegvinder.isVrij(x, y, e.team) || bezetDoorVriend(vak, e)) continue;
      const pad = zoekPad(e, vak);
      if (pad && pad.length && pad.length <= 8) { zetPad(e, pad); return; }
    }
  }
  const inBurcht = (vak, b) => Math.abs((vak % B) - b.vx) <= 1 && Math.abs(Math.floor(vak / B) - b.vy) <= 1 && isBurcht(kaart.object[vak]);

  // Het kasteel van rood zoals het er aan het begin staat, om het bij
  // opnieuw beginnen terug te kunnen zetten. roodWeg = wat er vernield is.
  const roodOrigineel = new Map();
  const roodStijl = new Map();   // 0.210.0: de Store-stijl van een muur, toren of poort van de bot (vak -> stijl), zodat hij die houdt als hij terugkomt
  for (let i = 0; i < B * H; i++) if (kaart.eigenaar[i] === ROOD) roodOrigineel.set(i, kaart.object[i]);
  const roodWeg = new Set();
  const isRodeMuur = (vak) => {
    const soort = kaart.object[vak];
    return kaart.eigenaar[vak] === ROOD && (soort === OBJECT.MUUR || soort === OBJECT.TOREN || soort === OBJECT.WACHTTOREN || soort === OBJECT.MOORDGATENTOREN || soort === OBJECT.POORT);
  };
  // De stukken muur waar een wachter loopt: zoveel als er in economie.json
  // staat (wachters), één per stuk, te beginnen bij de vier halve muren.
  const alleRoutes = (kaart.kastelen[VIJAND] && kaart.kastelen[VIJAND].routes) || [];
  const routes = alleRoutes.slice(0, Number.isInteger(R.wachters) && R.wachters >= 0 ? R.wachters : alleRoutes.length);
  const wachterSoort = soorten[R.wachter] ? R.wachter : null;

  // Hoeveel een bouwwerk kan hebben.
  // 0.209.0 Walls & Gates: een muur, toren of poort uit de Store heeft dezelfde soort maar een eigen stijl (kaart.stijl).
  const werkVan = new Map(Object.values(bouwwerken).filter((werk) => !werk.stijl).map((werk) => [werk.soort, werk]));
  const stijlWerk = new Map(Object.values(bouwwerken).filter((werk) => werk.stijl).map((werk) => [`${werk.soort}:${werk.stijl}`, werk]));
  const werkBij = (soort, vak) => (vak !== undefined && kaart.stijl && kaart.stijl[vak] && stijlWerk.get(`${soort}:${kaart.stijl[vak]}`)) || werkVan.get(soort);
  // van = 2: van rood. In de campagne zijn zijn muren sterker of zwakker (stap 33).
  // Greyford (kaart.tolMuren): elke volgende muur is sterker (sterkte per muur), en de torens op het rotseiland zijn extra taai.
  const eilandVakken = new Set(kaart.eilandTorens || []);
  const tolSterkte = (vak) => {
    if (vak === undefined) return 1;
    if (eilandVakken.has(vak)) return kaart.eilandSterkte || 1;
    const y = Math.floor(vak / B);
    for (const w of kaart.tolMuren || []) if (y >= w.rij && y < w.rij + w.lagen) return w.sterkte || 1;
    return 1;
  };
  const maxLeven = (soort, van = 0, vak) => {
    const werk = werkBij(soort, vak);
    const basis = (werk && werk.leven) || R.gebouwLeven;
    const m = van === 2 && R.roodMuurFactor ? Math.round(basis * R.roodMuurFactor) : basis;
    return van === 2 ? Math.round(m * tolSterkte(vak)) : m;
  };

  // --- Hulpjes ----------------------------------------------------------------------
  const vakVan = (e) => Math.floor(e.y) * B + Math.floor(e.x);
  const vrijVoor = (vak, team) => wegvinder.isVrij(vak % B, Math.floor(vak / B), team);
  const lijstVan = (team) => (team === SPELER ? spelers() : roden());
  const houdingVan = (def) => (def.bereik > 2 ? 'schiet' : 'sla');
  const isSchutter = (k) => k.def.bereik > 2;
  // Hoe ver iemand raakt: een schutter op de muur komt verder.
  // Een ballista op een rode toren reikt korter dan die van jou (R.torens.bereik, schatting van Claude, na te lezen): anders bestrijken 15 ballista's heel de omgeving van het kasteel.
  // Smoke Wagon (Store, 0.182.0): wie in de rook staat, schiet niet verder dan hij ziet.
  // 0.209.0 Lookout Tower (Store): wie erop staat schiet verder.
  const torenBonus = (e) => { const v = Math.floor(e.y) * B + Math.floor(e.x); const w = kaart.stijl && kaart.stijl[v] ? werkBij(kaart.object[v], v) : null; return (w && w.bereik) || 0; };
  const bereikVan = (e, k) => (e.rookTot > stapNr && isSchutter(k) ? Math.min(e.rookZicht || 2, bereikVan0(e, k)) : bereikVan0(e, k));
  const bereikVan0 = (e, k) => (e.bereikKeer && isSchutter(k) ? e.bereikKeer : 1) * (e.torenPost && k.def.geschut && R.torens && Number.isFinite(R.torens.bereik) ? Math.min(k.def.bereik, R.torens.bereik) : k.def.bereik) + ((e.opMuur || e.hinderlaag) && isSchutter(k) ? R.muurBereik : 0) + (e.opMuur && isSchutter(k) ? torenBonus(e) : 0);   // hoog in de rotsen schiet ook verder
  // Een ridder kan alleen iemand raken die op dezelfde hoogte staat.
  const kanRaken = (e, k, a) => isSchutter(k) || !!a.opMuur === !!e.opMuur;
  // Een soldaat van de speler op de grond mag een vijand op het dak van zijn hoofdkasteel als doel houden: hij klimt erheen.
  const klimtNaar = (e, k, a) => !isSchutter(k) && !k.def.alleenBouw && !k.def.ladder && !!a.opMuur && !e.opMuur && a.team !== e.team && kaart.object[vakVan(a)] === OBJECT.BURCHT;
  const klem = (getal, laag, hoog) => Math.max(laag, Math.min(hoog, getal));
  const verVan = (e, vak) => vastHypot((vak % B) + 0.5 - e.x, Math.floor(vak / B) + 0.5 - e.y);
  // Het vak waar iemand staat, of waar hij naar op weg is.
  const staVak = (a) => (a.pad && a.pad.length ? a.pad[a.pad.length - 1] % (B * H) : vakVan(a));
  // Een stormram en een ladderdrager vechten niet met soldaten. Een siege engineer vecht nooit (0.138.2).
  const vreedzaam = (k) => !!(k.def.alleenBouw || k.def.ladder || k.def.steun || k.def.bouwt);
  // Hoeveel van een pijl er doorkomt: een stormram heeft een dak.
  // Schilden (aanvalsrooster, Greyford): wie van rood in de opmars, op het verzamelpunt of achter
  // een pavese staat (dekking), houdt zijn schild omhoog en krijgt maar een deel van een pijl.
  let schildDeel = 1;
  let instortDeel = 0;   // valt een toren of muur, dan krijgt wie erop stond dit deel van zijn leven als schade
  let katapultExtra = 0;   // zoveel tegels verder gooit een katapult van rood (aanvalsrooster): buiten bereik van je torens
  const bouwBereik = (e, k) => k.def.bereik + (katapultExtra && e.team === VIJAND && k.def.soort === 'KATAPULT' ? katapultExtra : 0);
  const dekkingVan = (doel) => {
    const d = doel.krijg && doel.krijg.def.pijlDekking;
    let f = d > 0 && d < 1 ? d : 1;
    // Pavise Bearer (Store, 0.182.0): wie vlak bij hem staat, krijgt maar een deel van een pijl. Stapelt niet met een eigen schild.
    if (doel.paveseTot > stapNr) f = Math.min(f, doel.paveseDeel || 0.5);
    // 0.209.0 Hoarding: een houten dak op de muur, schutters eronder krijgen minder pijlschade.
    if (doel.opMuur && kaart.opbouw) {
      const hv = vakVan(doel);
      if (kaart.opbouw[hv] === OBJECT.DAK && teamVanEigenaar(kaart.opbouwVan[hv]) === doel.team) f *= 1 - ((bouwwerken && bouwwerken.dak && bouwwerken.dak.dak && bouwwerken.dak.dak.minder) || 0.4);
    }
    const t = doel.team === VIJAND && doel.krijg && doel.krijg.tak;
    if (schildDeel < 1 && t && (t.mars || t.verzamel >= 0 || t.rem)) f *= schildDeel;
    return f;
  };
  // Een sluipmoordenaar die al even niet heeft geslagen, zie je pas van dichtbij.
  const verborgenVoor = (a, d) => {
    if (a.onzichtbaar) return true;   // de verborgen reserve van rood (level 9)
    if (a.onderGrond) return true;   // in Hugo's tunnel (0.175.0)
    if (a.gezienBaken > stapNr) return false;   // 0.209.0: het Beacon Fire van de andere kant laat hem zien
    if (a.gezienDoorZiener) return false;   // een ziener of Scout Rider van de andere kant ziet hem (ook Lysbet in vermomming, 0.220.0)
    if (a.vermomdTot > stapNr) return true;   // Lysbet (Store, 0.159.0): vermomd als soldaat van de tegenstander
    if (a.stormVerborgen && d > 1.6) return true;   // in de sneeuwstorm (level 9): niet gezien, alleen van vlakbij te raken
    if (a.gezienDoorZiener) return false;   // een ziener van de andere kant ziet hem
    const ka = krijgVan(a);
    return !!(ka && ka.def.verborgen && (!ka.def.schaduw || a.inBos) && stapNr >= (ka.gezienTot || 0) && d > ka.def.verborgen);
  };
  // Shadow Rider (Store, 0.220.0): in het bos, dus op of naast een boom, valt hij weg tussen de stammen.
  const inBosVak = (e) => {
    const x = Math.floor(e.x), y = Math.floor(e.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < B && ny < H && kaart.object[ny * B + nx] === OBJECT.BOOM) return true;
    }
    return false;
  };
  const N = B * H;
  const knoopVan = (e) => vakVan(e) + (e.opMuur ? N : 0);
  // De ladders: vak -> [dx, dy], de kant van de muur waar hij tegenaan staat.
  const ladderKant = new Map();
  const vasteLadders = new Set();   // vakken waar een belegeringstoren zijn ladder zette: die valt niet zo makkelijk om
  const isMuurVan = (vak, team) => vak >= 0 && vak < N && kaart.object[vak] === OBJECT.MUUR && kaart.eigenaar[vak] === team + 1;

  function krijgVan(e, def) {
    if (!e.krijg) {
      e.krijg = {
        def: def || soorten[e.soldaat.sleutel],
        afkoel: 0,                       // rekenstappen tot de volgende klap
        denk: (teller++ % DENK) + 1,     // rekenstappen tot hij opnieuw kiest
        doelwit: null,                   // de tegenstander die hij aanvalt
        bevel: null,                     // de vijand die de speler heeft aangewezen
        wraak: null,                     // wie hem van ver heeft geraakt
        bouw: null,                      // het bouwwerk waar hij op beukt
        bouwBevel: null,                 // het bouwwerk van rood dat de speler heeft aangewezen
        doelVak: -1,                     // waar zijn doelwit stond toen hij de route zocht
        rust: 0,                         // rekenstappen sinds zijn laatste gevecht
        schuif: false,                   // hij stapt opzij voor een ander
        pose: 0,
        negeer: null, negeerTot: 0,      // bij wie hij net niet kon komen
        ladder: -1,                      // het stuk muur waar hij een ladder tegen zet
        klim: -1,                        // het stuk muur waar een sluipmoordenaar op klimt
        ladderKlok: 0,
        duw: 0,                          // hoe lang hij al aan een ladder van rood duwt
        tak: null,                       // het plan van de veldheer van rood (js/veldheer.js)
      };
    }
    return e.krijg;
  }

  // fysiek = alleen wie er nu echt staat telt, niet wie er nog naartoe loopt.
  function bezetDoorVriend(vak, e, fysiek = false) {
    const lijst = lijstVan(e.team);
    for (let i = 0; i < lijst.length; i++) {
      const a = lijst[i];
      if (a === e || a.dood) continue;
      if (fysiek ? vakVan(a) === vak : staVak(a) === vak) return true;
    }
    return false;
  }

  // Te hoog voor een poort (de belegeringstoren): hij ziet elke poort als dicht.
  const hoogBeeld = (e, beeld) => (e.krijg && e.krijg.def.hoog ? beeld + HOOG : beeld);
  function zoekPad(e, naar, beeld = e.team) {
    const van = vakVan(e);
    return wegvinder.zoekPad(van % B, Math.floor(van / B), naar % B, Math.floor(naar / B), hoogBeeld(e, beeld), !!e.onderGrond);
  }

  function zetPad(e, pad) {
    e.pad = pad && pad.length ? pad : null;
    e.stap = 0;
  }

  // Op het scherm loopt x naar rechtsonder en y naar linksonder.
  function kijkNaar(e, x, y) {
    const d = (x - e.x) - (y - e.y);
    if (Math.abs(d) > 0.01) e.kijkt = d > 0 ? 1 : -1;
  }

  function zetHouding(e, houding) {
    if (e.houding === houding) return;
    e.houding = houding;
    if (!houding) e.pose = 0;
  }

  // Het vrije vak op r tegels rond een vak dat het dichtst bij deze krijger
  // ligt en waar hij kan komen, of -1.
  function plekRond(e, vak, r, fysiek = false, buiten = null, voor = false, achter = null) {
    const x = vak % B;
    const y = Math.floor(vak / B);
    const hier = vakVan(e);
    let beste = -1;
    let min = Infinity;
    // achter: een punt van de tegenstander; liefst sta je aan de andere kant van het vak (achter je machine)
    let ax = 0;
    let ay = 0;
    if (achter) {
      ax = x - (achter.x || 0);
      ay = y - (achter.y || 0);
      const l = vastHypot(ax, ay) || 1;
      ax /= l;
      ay /= l;
    }
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const kandidaat = ny * B + nx;
        if ((buiten && buiten.includes(kandidaat)) || !wegvinder.verbonden(hier, kandidaat, e.team) || bezetDoorVriend(kandidaat, e, fysiek)) continue;
        const d = verVan(e, kandidaat) - (voor ? 3 * (dx + dy) : 0) - (achter ? 8 * (dx * ax + dy * ay) : 0);   // voor: aan de voorkant; achter: aan de kant van de machine die van de tegenstander af ligt
        if (d < min) {
          min = d;
          beste = kandidaat;
        }
      }
    }
    return beste;
  }

  // Kan deze krijger naast die ander komen?
  function kanBij(e, a) {
    const hier = vakVan(e);
    const x = Math.floor(a.x);
    const y = Math.floor(a.y);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (x + dx < 0 || y + dy < 0 || x + dx >= B || y + dy >= H) continue;
        if (wegvinder.verbonden(hier, (y + dy) * B + x + dx, e.team)) return true;
      }
    }
    return false;
  }

  // --- Wat je ziet: pijlen, gevallenen en de balkjes boven bouwwerken ------------------
  function effect(wat) {
    if (effecten.length >= MAX_EFFECTEN) { const i = effecten.findIndex((f) => f.soort !== 'ruiter' && f.soort !== 'wervel' && f.soort !== 'tunnel' && f.soort !== 'tunnellijn' && f.soort !== 'graaf'); effecten.splice(Math.max(0, i), 1); }
    wat.van = performance.now();
    effecten.push(wat);
  }
  const pijl = (x1, y1, h1, x2, y2, h2, steen = false) =>
    effect({ soort: 'pijl', steen, x1, y1, h1, x2, y2, h2, duur: (steen ? 400 : 130) + 45 * vastHypot(x2 - x1, y2 - y1) });
  const val = (e) => e.verdronken ? null : effect({ soort: 'val', x: e.x, y: e.y, team: e.team, duur: 1500 });
  // Een rookwolkje (Bartholt verschijnt of verdwijnt)
  const rook = (x, y) => effect({ soort: 'rook', x, y, duur: 800 });
  // Een ruiter galoppeert langs een route (lijst van [x, y]) en draagt Wessel weg (proloog)
  const ruiter = (route, duur) => effect({ soort: 'ruiter', route, duur });

  function balkenBij() {
    balken.length = 0;
    for (const [vak, s] of schade) {
      balken.push({ x: vak % B, y: Math.floor(vak / B), deel: klem(s.leven / (s.max || maxLeven(s.soort, s.van, vak)), 0, 1) });
    }
    for (const b of burchten) {
      if (b.leven < b.max) balken.push({ x: b.vx, y: b.vy, deel: klem(b.leven / b.max, 0, 1), groot: true });
    }
  }

  // Er is gebouwd of gesloopt: schade aan wat er niet meer staat vervalt.
  function kaartVeranderd() {
    let weg = false;
    for (const [vak, s] of schade) {
      if (kaart.eigenaar[vak] === s.van && kaart.object[vak] === s.soort) continue;
      schade.delete(vak);
      weg = true;
    }
    if (weg) balkenBij();
    // Wat er van het kasteel van rood verdwenen is, onthouden we.
    for (const vak of roodOrigineel.keys()) {
      if (kaart.eigenaar[vak] !== ROOD) roodWeg.add(vak);
    }
    // Een wachter van rood wiens muur weg is, staat op de grond en doet
    // voortaan mee met de aanval. Is alleen zijn route korter geworden,
    // dan loopt hij het stuk dat er nog staat.
    for (const e of vijanden) {
      if (e.torenPost && !e.dood && !isRodeMuur(vakVan(e))) {
        delete e.torenPost;   // zijn toren is weg: hij staat op de grond
        e.snelheid = e.krijg.def.snelheid;
      }
      if (e.wachter === undefined && e.opMuur && !e.dood && !wegvinder.isMuur(Math.floor(e.x), Math.floor(e.y), VIJAND)) {
        // Hij stond op jouw muur en die is weg (of zijn ladder): hij staat weer op de grond.
        e.opMuur = false;
        e.klimt = false;
        e.hoogte = 0;
        e.pad = null;
        e.krijg.bouw = null;
        e.krijg.denk = 1;
      }
      if (e.wachter === undefined || e.dood) continue;
      if (!isRodeMuur(vakVan(e))) {
        delete e.wachter;
        e.opMuur = false;
        e.hoogte = 0;
        e.ronde = null;
        e.pad = null;
        e.snelheid = e.krijg.def.snelheid;
        e.krijg.denk = 1;
      } else if (e.ronde && !e.ronde.every(isRodeMuur)) {
        zetRonde(e, e.ronde);
      }
    }
  }

  // Zet een wachter op het stuk van zijn route dat er nog staat, rond de
  // plek waar hij nu is. Is dat nog maar één tegel, dan blijft hij staan.
  function zetRonde(e, ronde) {
    let bij = 0;
    let min = Infinity;
    for (let i = 0; i < ronde.length; i++) {
      const d = verVan(e, ronde[i]);
      if (d < min) {
        min = d;
        bij = i;
      }
    }
    let a = bij;
    let b = bij;
    while (a > 0 && isRodeMuur(ronde[a - 1])) a--;
    while (b < ronde.length - 1 && isRodeMuur(ronde[b + 1])) b++;
    const stuk = ronde.slice(a, b + 1);
    if (stuk.length < 2 || !isRodeMuur(ronde[bij])) {
      e.ronde = null;
      e.pad = null;
      return;
    }
    e.ronde = stuk;
    e.pad = stuk;
    e.stap = bij - a;
  }

  // --- Raken ------------------------------------------------------------------------
  // Het geluid van een klap of schot, naar het wapen (js/geluid.js).
  const PIJL_GELUID = { kruisboog: 'crossbow_shot' };
  const KLAP_GELUID = { bijlridder: 'axe_hit', steenwachter: 'axe_hit', sluipmoordenaar: 'assassin_stab', saboteur: 'assassin_stab' };
  function klapGeluid(e, k, doel) {
    const sl = k.def.sleutel || '';
    const plek = { x: doel.x, y: doel.y };
    if (k.def.gebied !== undefined) return geluid.speel('fire_cast', { x: e.x, y: e.y });
    if (k.def.windstoot) return;
    if (sl === 'katapult' || sl === 'trebuchet') {   // de trebuchet klinkt als een katapult
      geluid.speel('catapult_launch', { x: e.x, y: e.y });
      return geluid.speel('catapult_impact', { x: doel.x, y: doel.y, wacht: (k.def.staand ? 650 : 400) + (k.def.staand ? 85 : 45) * vastHypot(doel.x - e.x, doel.y - e.y) });
    }
    if (sl === 'ram') return geluid.speel('ram_hit', plek);
    if (k.def.alleenBouw && !KLAP_GELUID[sl]) return;
    if (isSchutter(k)) return geluid.speel(PIJL_GELUID[sl] || 'arrow_release', { x: e.x, y: e.y });
    // Een zwaard of bijl op een muur of gebouw klinkt als een klap op hout en steen.
    if ((doel.vak !== undefined || doel.burcht) && !KLAP_GELUID[sl]) return geluid.speel('building_hit', plek);
    if (k.def.koning && e.team === SPELER) return geluid.speel('sword_heavy', plek);
    geluid.speel(KLAP_GELUID[sl] || 'sword_hit', plek);
  }
  // Een pijl komt aan: het geluid klinkt pas als hij er is.
  function inslagGeluid(doel, naam, vanX, vanY) {
    const wacht = 130 + 45 * vastHypot(doel.x - vanX, doel.y - vanY);
    geluid.speel(naam, { x: doel.x, y: doel.y, wacht });
  }

  function slaToe(e, k) {
    k.afkoel = stappen(k.def.slagTijd);
    k.pose = 3;
    e.pose = 1;
    e.schotTijd = performance.now();   // de tekenlaag laat de arm van een trebuchet doorzwaaien
    k.schotStap = stapNr;              // en de ingenieurs halen hem daarna met de windas terug
    k.rust = 0;
  }

  // door = wie de klap uitdeelde (null: de wacht op de burcht).
  // Bloed: rode spettertjes bij een treffer, groter bij een dode, met een plas die blijft liggen.
  function bloed(x, y, h, groot) {
    effect({ soort: 'bloed', x, y, h: h || 0, groot: !!groot, duur: groot ? 800 : 520 });
    if (groot) effect({ soort: 'plas', x, y, duur: 24000 });
  }
  // Een burger of soldaat vermoord: bloed, een plas en een lijk dat een tijdje blijft liggen.
  function vermoord(x, y, kleur) {
    geluid.speel('death_civilian', { x, y });
    bloed(x, y, 6, true);
    effect({ soort: 'lijk', x, y, kleur: kleur || '#8a6a4a', duur: 24000 });
  }

  function raak(doel, hoeveel, door) {
    // Wessel Young: kan niet dood (onkwetsbaar) en doet zelf geen schade (geenSchade).
    if (doel.soldaat && soorten[doel.soldaat.sleutel] && soorten[doel.soldaat.sleutel].onkwetsbaar) return;
    if (door && door.soldaat && soorten[door.soldaat.sleutel] && soorten[door.soldaat.sleutel].geenSchade) return;
    // 0.182.0: een schijnbeeld (Illusionist) doet niets, een geest (Spirit Caller) de helft.
    if (door && door.schijn) return;
    if (door && door.geest && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * (door.geestDeel || 0.5)));
    // Banner of Valor: soldaten van jou dichtbij het wonder slaan harder.
    if (gilde && door && door.team === SPELER && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * gilde.schade(door.x, door.y)));
    // Level 10: Otgers eigen Banner of Valor werkt ook voor zijn soldaten.
    if (roodGilde && door && door.team === VIJAND && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * roodGilde.schade(door.x, door.y)));
    // Wessel Young: vijanden dichtbij hem doen minder schade (aura vijandMinder).
    if (door && door.zwakTot > stapNr && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * (1 - (door.zwakMinder || 0.5))));
    // Held Rutger in Berserker (0.125.0): dubbele schade uitdelen, de helft incasseren.
    if (door && door.berserkTot > stapNr) hoeveel *= 2;
    if (doel.berserkTot > stapNr) hoeveel = Math.max(1, Math.round(hoeveel / 2));
    // Aleid (level 10, ook als held te koop): Schildmuur laat bijna alles afketsen, haar aura haalt een deel van de klap eraf.
    // Lysbet (0.159.0): wie haar raakt (een gebiedsaanval), ziet wie ze is.
    if (doel.vermomdTot > stapNr && hoeveel > 0) ontmasker(doel, false);
    // Morwen (Store, 0.156.0): Moonveil, schutters van de tegenstander kunnen niemand onder de sluier raken.
    if (doel.sluierTot > stapNr && door && hoeveel > 0 && isSchutter(krijgVan(door))) return;
    // Duelist (Store, 0.182.0): ontwijkt een deel van de klappen van dichtbij (niet van pijlen of gebiedsaanvallen zonder dader).
    const ow = doel.soldaat && soorten[doel.soldaat.sleutel] && soorten[doel.soldaat.sleutel].ontwijk;
    if (ow && door && hoeveel > 0 && !isSchutter(krijgVan(door)) && ontwijkToeval() < ow) {
      effect({ soort: 'heldtekst', e: doel, h: doel.hoogte || 0, tekst: 'Dodge', kleur: '#e8ecf0', duur: 700 });
      return;
    }
    if (doel.kwetsbaarTot > stapNr && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * (doel.kwetsbaarKeer || 1)));   // 0.220.0: Heavy Lancer na zijn klap
    if (doel.schildTot > stapNr) hoeveel = Math.max(1, Math.round(hoeveel * (1 - (doel.schildMinder || 0.9))));
    else if (doel.auraTot > stapNr && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * (1 - (doel.auraMinder || 0.2))));
    // Wardweaver (0.182.0): het schild vangt de klap eerst op.
    if (doel.wardHp > 0 && hoeveel > 0) {
      const op = Math.min(doel.wardHp, hoeveel);
      doel.wardHp -= op;
      hoeveel -= op;
      if (hoeveel <= 0) { effect({ soort: 'heel', kleur: '140, 180, 255', x: doel.x, y: doel.y, h: doel.hoogte || 0, duur: 400 }); return; }
    }
    doel.leven -= hoeveel;
    if (hoeveel > 0) doel.geraaktStap = stapNr;   // voor het herstel van helden: wanneer kreeg hij de laatste klap
    if (hoeveel > 0) {
      bloed(doel.x, doel.y, (doel.hoogte || 0) + 8, doel.leven <= 0);
      // Een klap van dichtbij: een lichtflits bij het wapen
      if (door && vastHypot(door.x - doel.x, door.y - doel.y) < 2.6) effect({ soort: 'klap', x: (door.x + doel.x) / 2, y: (door.y + doel.y) / 2, h: (doel.hoogte || 0) + 10, duur: 150 });
    }
    // In de proloog sneuvelt geen koning: het verhaal gaat door.
    if (R.proloog && krijgVan(doel).def.koning && doel.team === SPELER) doel.leven = Math.max(doel.leven, Math.ceil(doel.levenMax / 2));   // naar Karel: niet onder de helft
    // Level 8: zolang de sluis staat, kan de rode koning niet sneuvelen (js/loodsen.js, daarna: 'koning').
    if (koningBeschermd && doel.team === VIJAND && krijgVan(doel).def.koning) doel.leven = Math.max(doel.leven, 1);
    // Een onsterfelijke (Rutger in White Dike, js/golven.js): op 1 leven is hij verslagen, niet dood.
    if (doel.onsterfelijk && doel.leven <= 1) { doel.leven = 1; if (!doel.verslagen) { doel.verslagen = true; geluid.speel('king_falls', { x: doel.x, y: doel.y }); } return; }
    const kd = krijgVan(doel);
    kd.rust = 0;
    if (doel.leven <= 0) {
      if (!doel.dood) geluid.speel(kd.def.koning ? 'king_falls' : 'death_soldier', { x: doel.x, y: doel.y });
      doel.dood = true;
      return;
    }
    if (hoeveel > 0) geluid.speel('blood_splat', { x: doel.x, y: doel.y, volume: 0.8 });
    // Wie van ver wordt geraakt en niets te doen heeft, gaat erop af.
    if (door && !kd.doelwit && !kd.wraak) {
      kd.wraak = door;
      kd.denk = 1;
    }
  }

  const bouwDoel = (vak) => ({ vak, soort: kaart.object[vak], van: kaart.eigenaar[vak], x: (vak % B) + 0.5, y: Math.floor(vak / B) + 0.5, straal: 0.5 });
  const staatNog = (b) => (b.burcht ? burchten[b.team].leven > 0 : b.van !== 0 && kaart.eigenaar[b.vak] === b.van && kaart.object[b.vak] === b.soort);

  const STEEN_GELUID = new Set(['MUUR', 'TOREN', 'POORT', 'WACHTTOREN', 'MOORDGATENTOREN'].map((n) => OBJECT[n]).filter((n) => n !== undefined));
  // Wordt een bouwwerk van rood bij een buitenpost geraakt (rood.postGarnizoen, level 6), dan slaat het
  // garnizoen alarm: het rukt tot 16 tegels van zijn post uit op wie het deed (een katapult buiten hun zicht
  // blijft dus niet ongestraft schieten). Na een half minuutje gaan ze weer terug naar hun post.
  const ALARM_KETTING = 16;
  function alarmPost(b, door) {
    if (!R.postGarnizoen || !door || door.dood || door.team !== SPELER) return;
    for (const g of vijanden) {
      if (!g.garnizoen || g.dood || g.post === undefined) continue;
      if (vastHypot((g.post % B) - b.x, Math.floor(g.post / B) - b.y) > 12) continue;
      krijgVan(g).wraak = door;
      g.alarmTot = stapNr + stappen(30);
    }
  }
  function raakBouw(b, hoeveel, door = null) {
    if (door && door.soldaat && soorten[door.soldaat.sleutel] && soorten[door.soldaat.sleutel].geenSchade) return;
    // 0.209.0: Drawbridge (rammen kunnen er niet bij), Iron Portcullis en Sally Port (de helft van de schade).
    if (!b.burcht && kaart.opbouw && hoeveel > 0 && kaart.opbouw[b.vak] && kaart.opbouwVan[b.vak] === kaart.eigenaar[b.vak]) {
      const op = kaart.opbouw[b.vak];
      if (op === OBJECT.OPHAALBRUG && door && door.krijg && door.krijg.def && door.krijg.def.soort === 'RAM') return;
      if (op === OBJECT.VALHEK || op === OBJECT.UITVAL) hoeveel = Math.max(1, Math.round(hoeveel * 0.5));
    }
    // Bulwark Obelisk: bouwwerken van jou dichtbij het wonder krijgen minder schade.
    if (gilde && !b.burcht && b.van === SPELER && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * gilde.bouw(b.x, b.y)));
    // Otgers Bulwark Obelisk beschermt zijn muren en torens (alleen de burcht zelf niet; die valt niet door schade).
    if (roodGilde && !b.burcht && b.van === ROOD && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * roodGilde.bouw(b.x, b.y)));
    // De torens op het rotseiland (Greyford) vallen alleen voor katapulten en trebuchets: soldaten, pijlen en ballista's krassen niet.
    if (!b.burcht && eilandVakken.has(b.vak)) {
      const sk = door && door.krijg && door.krijg.def && door.krijg.def.soort;
      if (sk !== 'KATAPULT' && sk !== 'TREBUCHET') return;
    }
    if (b.burcht) {
      const doel = burchten[b.team];
      // In de proloog valt de burcht van rood niet en de jouwe niet helemaal.
      if (R.proloog && b.team !== SPELER) return;
      // Een hoofdkasteel krijgt nooit schade (jouw kasteel ook niet): het gaat altijd om de koning.
      if (koningSleutel) return;
      doel.leven = Math.max(R.proloog ? 1 : 0, doel.leven - hoeveel);
      doel.rust = 0;
      if (b.team === SPELER && !burchtGemeld) {
        burchtGemeld = true;
        opMelding('Your keep is under attack! Send your soldiers there.', SPELER);
      }
      balkenBij();
      opStand();
      return;
    }
    // 0.209.0 Walls & Gates: sterke muren en poorten dempen de klap, een muur met spijkers prikt terug.
    const stijlDef = !b.burcht && b.vak !== undefined && kaart.stijl && kaart.stijl[b.vak] ? werkBij(b.soort, b.vak) : null;
    if (stijlDef && stijlDef.stijl) {
      if (stijlDef.demping && hoeveel > 0) hoeveel = Math.max(1, Math.round(hoeveel * stijlDef.demping));
      if (stijlDef.weerslag && door && door.krijg && !door.dood && door.team !== teamVanEigenaar(b.van) && door.krijg.def.bereik <= 2) raak(door, stijlDef.weerslag, null);
    }
    let s = schade.get(b.vak);
    if (!s || s.soort !== b.soort) {
      s = { leven: maxLeven(b.soort, b.van, b.vak), soort: b.soort, van: b.van };
      schade.set(b.vak, s);
    }
    s.leven -= hoeveel;
    if (b.van === ROOD && door) alarmPost(b, door);
    if (s.leven <= 0) {
      geluid.speel(b.soort === OBJECT.POORT ? 'gate_break' : STEEN_GELUID.has(b.soort) ? 'wall_collapse' : 'build_demolish', { x: b.x, y: b.y });
      schade.delete(b.vak);
      if (b.van === ROOD && roodOrigineel.has(b.vak)) roodWeg.add(b.vak);   // een bouwloods komt niet terug
      // Stort een toren of muur in, dan vallen de mannen erop naar beneden.
      if (instortDeel > 0 && SPERWERK.has(b.soort)) {
        const wie = b.van === 1 ? lijstVan(SPELER) : lijstVan(VIJAND);
        let n = 0;
        for (const a of wie) if (!a.dood && a.opMuur && vakVan(a) === b.vak) { raak(a, Math.max(1, Math.round((a.levenMax || a.leven) * instortDeel)), door); n++; }
        if (n >= 3 && (b.van === 1 || (tegenLeger && b.van === ROOD))) opMelding(`Your tower collapses: ${n} soldiers fall from it!`, b.van === 1 ? SPELER : VIJAND);
      }
      const werk = bouwer.verwoest(b.vak % B, Math.floor(b.vak / B));
      if (werk) opVerwoest(werk, b.van);
    }
    balkenBij();
  }

  // Staat deze krijger dicht genoeg bij het bouwwerk om het te raken?
  function bijBouw(e, k) {
    const b = k.bouw;
    const dx = Math.abs(e.x - b.x);
    const dy = Math.abs(e.y - b.y);
    if (k.def.bereik > 2) {
      const ver = vastHypot(Math.max(0, dx - b.straal), Math.max(0, dy - b.straal));
      if (k.def.minBereik && ver < k.def.minBereik) return false;   // een trebuchet raakt niets dichtbij (dode zone)
      return ver <= bouwBereik(e, k) - 1;
    }
    return Math.max(dx, dy) <= b.straal + 1.2;
  }

  // Dicht genoeg: hij loopt nog door tot het midden van de volgende tegel
  // en blijft daar staan, tenzij daar al een maat van hem staat.
  function stopBijVolgende(e) {
    const stop = e.pad[e.stap];
    if (stop !== undefined && e.pad.length > e.stap + 1 && !bezetDoorVriend(stop, e)) e.pad.length = e.stap + 1;
  }

  // --- Kiezen wie je aanvalt ------------------------------------------------------------
  // Een vijand in de opmars (proloog) die buiten de muren wacht: hij vecht niet en niemand vecht met hem,
  // tot de opmars wordt losgelaten (laatOpmarsLos).
  // Ook een vijand op de aftocht (proloog, na de ontvoering) vecht niet meer en wordt niet meer aangevallen.
  // 0.228.0: wie onkwetsbaar is (Wessel Young) wordt door niemand gekozen als doelwit: geen aanval, geen pijlen, geen wraak.
  const onkwetsbaarDoel = (a) => !!(a.soldaat && soorten[a.soldaat.sleutel] && soorten[a.soldaat.sleutel].onkwetsbaar);
  const wachtBuiten = (a) => onkwetsbaarDoel(a) || !!(a.krijg && a.krijg.tak && (a.krijg.tak.houd || a.krijg.tak.aftocht >= 0));
  function kiesDoelwit(e, k, anderen) {
    if (vreedzaam(k)) return null;
    if (k.tak && (k.tak.houd || k.tak.aftocht >= 0)) { k.wraak = null; return null; }
    if (k.bevel && wachtBuiten(k.bevel)) k.bevel = null;
    const schutter = isSchutter(k);
    const bereik = bereikVan(e, k);
    // Een schutter van de speler blijft staan waar je hem neerzet: hij
    // schiet op wat binnen bereik komt en loopt er niet achteraan. Wie op
    // de muur staat, blijft daar ook.
    const blijft = !!e.opMuur || !!e.hinderlaag || (!isBot(e) && schutter);
    if (k.bevel) {
      if (k.bevel.dood || (!kanRaken(e, k, k.bevel) && !klimtNaar(e, k, k.bevel))) k.bevel = null;
      else if (!e.opMuur || vastHypot(k.bevel.x - e.x, k.bevel.y - e.y) <= bereik) return k.bevel;
    }
    if (e.vermomdTot > stapNr) return null;   // vermomd valt Lysbet alleen aan wat jij haar opdraagt
    // De verborgen reserve verraadt zich niet: hij vecht alleen met wie vlak bij hem komt.
    const ver0 = e.reserveWacht ? Math.min(2.5, bereik + 1) : blijft ? bereik : k.def.zicht;
    let ver = slaapZicht > 0 && e.team === VIJAND && !k.wraak ? Math.min(ver0, slaapZicht) : ver0;   // level 10: het kasteel slaapt nog
    if (e.rookTot > stapNr) ver = Math.min(ver, e.rookZicht || 2);   // in de rook van een Smoke Wagon
    let beste = null;
    let min = ver + 0.001;
    for (let i = 0; i < anderen.length; i++) {
      const a = anderen[i];
      if (a.dood || a.klimt || (a === k.negeer && stapNr < k.negeerTot) || wachtBuiten(a)) continue;
      if (k.def.geschut && a.krijg && a.krijg.def.staand) continue;   // een ballista reikt niet tot een trebuchet
      if (k.def.mortier && vastHypot(a.x - e.x, a.y - e.y) < (k.def.minBereik || 0)) continue;   // te dichtbij voor een mortier
      if (!kanRaken(e, k, a) && !klimtNaar(e, k, a)) continue;
      const d = vastHypot(a.x - e.x, a.y - e.y);
      // De windzanger kiest het liefst iemand boven op een muur of toren (die blaast ze eraf).
      // Rode schutters (0.82.0) mikken liefst op jouw schutters op de muur: die houden de aanval tegen.
      const muurSchutter = e.team === VIJAND && schutter && a.opMuur && d <= bereik && a.krijg && a.krijg.def && a.krijg.def.bereik > 2;
      const score = k.def.windstoot && a.opMuur && d <= bereik ? d - 5 : muurSchutter ? d - 3 : d;
      if (score >= min || d > ver + 0.001 || verborgenVoor(a, d)) continue;
      if (d > bereik && !kanBij(e, a)) continue;   // hij kan er niet bij en niet op schieten
      min = score;
      beste = a;
    }
    if (beste) return beste;
    if (k.wraak) {
      const w = k.wraak;
      const d = w.dood || onkwetsbaarDoel(w) || !kanRaken(e, k, w) ? Infinity : vastHypot(w.x - e.x, w.y - e.y);
      if (d <= bereik || (!blijft && d <= WRAAK_VER && !(w === k.negeer && stapNr < k.negeerTot) && kanBij(e, w))) return w;
      k.wraak = null;
    }
    return null;
  }

  // Loop naar je doelwit toe: een ridder naar een vrije tegel ernaast, een
  // schutter tot hij binnen bereik is.
  // Staat het doelwit boven op een muur of op het dak van een kasteel, dan gaat wie van dichtbij vecht
  // er via de trap naartoe: de kortste route naar een muurtegel naast het doelwit. Of null.
  function padNaarDoelOpMuur(e, doel) {
    const dv = vakVan(doel);
    const x0 = dv % B;
    const y0 = Math.floor(dv / B);
    const van = vakVan(e) + (e.opMuur ? N : 0);
    let beste = null;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x0 + dx;
        const ny = y0 + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H || !wegvinder.isMuur(nx, ny, e.team)) continue;
        const knoop = N + ny * B + nx;
        if (bezetDoorVriend(knoop, e)) continue;
        const pad = wegvinder.zoekPadLagen(van, knoop, e.team);
        if (pad && (!beste || pad.length < beste.length)) beste = pad;
      }
    }
    return beste;
  }

  function jaag(e, k) {
    const doel = k.doelwit;
    const dv = vakVan(doel);
    if (e.pad && k.doelVak === dv) return;   // hij is al op weg naar waar het doelwit staat
    if (doel.opMuur && !isSchutter(k) && !k.def.alleenBouw && !k.def.ladder) {
      const padOmhoog = padNaarDoelOpMuur(e, doel);
      if (padOmhoog) {
        zetPad(e, padOmhoog);
        k.doelVak = dv;
        k.schuif = false;
        return;
      }
    }
    let naar;
    if (isSchutter(k)) {
      naar = wegvinder.verbonden(vakVan(e), dv, e.team) ? dv : plekRond(e, dv, 1);
    } else {
      naar = plekRond(e, dv, 1);
      if (naar < 0) naar = plekRond(e, dv, 2);
    }
    const pad = naar < 0 ? null : zoekPad(e, naar);
    if (!pad) {
      // Hij kan er niet komen: even iemand anders zoeken.
      k.negeer = doel;
      k.negeerTot = stapNr + 30;
      if (k.bevel === doel) k.bevel = null;
      if (k.wraak === doel) k.wraak = null;
      k.doelwit = null;
      return;
    }
    zetPad(e, pad);
    k.doelVak = dv;
    k.schuif = false;
  }

  function vecht(e, k) {
    const doel = k.doelwit;
    // Horse Archer (Store, 0.182.0): komt een vechter van dichtbij te dicht, dan rijdt hij eerst 3 tegels terug.
    if (k.def.wijk && !e.opMuur && !(e.wijkTot > stapNr) && wijkUit(e, k)) return;
    if (vastHypot(doel.x - e.x, doel.y - e.y) > bereikVan(e, k) || !kanRaken(e, k, doel)) {
      zetHouding(e, null);   // nog onderweg
      return;
    }
    if (e.pad && !k.schuif && !e.ronde) stopBijVolgende(e);
    kijkNaar(e, doel.x, doel.y);
    zetHouding(e, houdingVan(k.def));
    k.rust = 0;
    if (k.afkoel > 0) return;
    slaToe(e, k);
    klapGeluid(e, k, doel);
    let schade = k.def.schade;
    // Wie slaat, laat zich zien.
    if (k.def.verborgen) k.gezienTot = stapNr + stappen(3);
    // De eerste slag op een nieuw doelwit (de sluipmoordenaar).
    if (k.def.eersteSlag && k.laatsteDoel !== doel) schade *= k.def.eersteSlag;
    // Lysbet (0.159.0): de eerste klap na haar vermomming is de Backstab.
    if (k.dolkStoot) { schade *= k.dolkStoot; k.dolkStoot = 0; effect({ soort: 'heldtekst', e, h: e.hoogte || 0, tekst: 'Backstab!', kleur: '#ff8a6a', duur: 1200 }); bloed(doel.x, doel.y, (doel.hoogte || 0) + 10, false); }
    k.laatsteDoel = doel;
    // Charge (de ruiter): na een loop van genoeg tegels doet de eerste klap veel meer schade.
    if (k.def.charge) {
      if ((k.afgelegd || 0) >= k.def.charge.tegels) {
        schade *= k.def.charge.keer;
        rook(doel.x, doel.y);
        geluid.speel('cavalry_charge', { x: e.x, y: e.y });
        // Heavy Lancer (0.220.0): na de klap zit hij vast in het gedrang, kwetsbaar en traag.
        if (k.def.naKlap) {
          e.kwetsbaarTot = stapNr + stappen(k.def.naKlap.tijd);
          e.kwetsbaarKeer = k.def.naKlap.kwetsbaar;
          e.kwetsbaarTraag = k.def.naKlap.traag;
          effect({ soort: 'heldtekst', e, h: e.hoogte || 0, tekst: 'Lance spent!', kleur: '#ffd27a', duur: 900 });
        }
      }
      k.afgelegd = 0;
    }
    schade = Math.max(1, Math.round(schade * sterkteVan(e, k) * (e.torenPost ? TOREN_SCHADE : 1)));
    // Sommige wapens doen extra schade tegen een bepaalde soort (bijl tegen steen).
    if (k.def.bonusTegen) {
      const sl = doel.soldaat ? doel.soldaat.sleutel : doel.vijand;
      if (sl && k.def.bonusTegen[sl]) schade = Math.max(1, Math.round(schade * k.def.bonusTegen[sl]));
    }
    if (k.def.windstoot) {
      // De windzanger: een windvlaag. Wie op een muur of toren staat, waait eraf.
      const ver = vastHypot(doel.x - e.x, doel.y - e.y);
      effect({ soort: 'pijl', wind: true, x1: e.x, y1: e.y, h1: 22 + (e.hoogte || 0), x2: doel.x, y2: doel.y, h2: 16 + (doel.hoogte || 0), duur: 250 + 40 * ver });
      // Geen vrije grond naast de muur (een gracht): hij blijft staan, maar de vlaag smijt hem tegen de kantelen.
      if (doel.opMuur && !doel.klimt) {
        blaasVanMuur(doel, e, k.def.windstoot);
        raak(doel, Math.max(1, Math.round(k.def.windstoot.val * sterkteVan(e, k))), e);
        return;
      }
      raak(doel, schade, e);
      return;
    }
    if (k.def.maan) {
      // Morwen (Store, 0.156.0): een straal maanlicht uit haar staf.
      effect({ soort: 'pijl', wind: true, x1: e.x, y1: e.y, h1: 26 + (e.hoogte || 0), x2: doel.x, y2: doel.y, h2: 12 + (doel.hoogte || 0), duur: 200 + 35 * vastHypot(doel.x - e.x, doel.y - e.y) });
      raak(doel, schade, e);
      return;
    }
    if (k.def.ijs) {
      // Frost Maiden (Store, 0.182.0): een ijsschicht. Het doel en wie vlak bij hem staat lopen even trager.
      const ij = k.def.ijs;
      effect({ soort: 'pijl', wind: true, x1: e.x, y1: e.y, h1: 24 + (e.hoogte || 0), x2: doel.x, y2: doel.y, h2: 14 + (doel.hoogte || 0), duur: 200 + 35 * vastHypot(doel.x - e.x, doel.y - e.y) });
      if (doel.opMuur) schade = Math.max(1, Math.round(schade * R.muurDekking));
      raak(doel, schade, e);
      for (const a of lijstVan(doel.team)) {
        if (a.dood || vastHypot(a.x - doel.x, a.y - doel.y) > ij.straal) continue;
        a.traagTot = stapNr + stappen(ij.duur);
        a.traagKeer = Math.min(a.traagTot > stapNr ? (a.traagKeer || 1) : 1, ij.keer);
        effect({ soort: 'heel', x: a.x, y: a.y, h: a.hoogte || 0, duur: 500 });
      }
      return;
    }
    if (k.def.keten) {
      // De ravenmagiër (level 10): bliksem uit zijn staf, die overspringt op wie vlak bij het doelwit staat.
      // Elke sprong doet minder schade (keten.deel). Kantelen helpen niet tegen bliksem.
      const kt = k.def.keten;
      const geraakt = [doel];
      let van = { x: e.x, y: e.y, h: 30 + (e.hoogte || 0) };
      let naar = doel;
      let s = schade;
      for (let i = 0; i <= (kt.aantal || 3) && naar; i++) {
        effect({ soort: 'bliksem', x1: van.x, y1: van.y, h1: van.h, x2: naar.x, y2: naar.y, h2: 14 + (naar.hoogte || 0), duur: 260 + i * 70, wacht: i * 70 });
        raak(naar, Math.max(1, Math.round(s)), e);
        s *= kt.deel || 0.6;
        van = { x: naar.x, y: naar.y, h: 14 + (naar.hoogte || 0) };
        let beste = null;
        let min = (kt.sprong || 2.4) + 0.001;
        for (const a of lijstVan(doel.team)) {
          if (a.dood || geraakt.includes(a)) continue;
          const d = vastHypot(a.x - naar.x, a.y - naar.y);
          if (d < min) { min = d; beste = a; }
        }
        naar = beste;
        if (beste) geraakt.push(beste);
      }
      geluid.speel('thunder', { x: e.x, y: e.y, volume: 0.35 });
      return;
    }
    if (k.def.gebied !== undefined) {
      vuurbal(e, doel.x, doel.y, 16 + (doel.hoogte || 0));
      if (doel.opMuur) schade = Math.max(1, Math.round(schade * R.muurDekking));
      raak(doel, schade, e);
      steekAan(doel, k.def);
      for (const a of lijstVan(doel.team)) {
        if (a === doel || a.dood || vastHypot(a.x - doel.x, a.y - doel.y) > 1.5) continue;
        raak(a, Math.max(1, Math.round(k.def.schade * k.def.gebied)), e);
        steekAan(a, k.def);
      }
      return;
    }
    if (k.def.mortier) {
      // Mortar (Store, 0.182.0): een kei in een hoge boog, over de muur heen. Raakt wie er vlak bij staat.
      const m = k.def.mortier;
      const ms = 500 + 70 * vastHypot(doel.x - e.x, doel.y - e.y);
      effect({ soort: 'pijl', steen: true, x1: e.x, y1: e.y, h1: 26, x2: doel.x, y2: doel.y, h2: 6 + (doel.hoogte || 0), duur: ms });
      effect({ soort: 'klap', x: doel.x, y: doel.y, h: doel.hoogte || 0, duur: 320, wacht: ms });
      geluid.speel('catapult_launch', { x: e.x, y: e.y });
      raak(doel, doel.opMuur ? Math.max(1, Math.round(schade * R.muurDekking)) : schade, e);
      const rest = Math.max(1, Math.round(schade * m.deel));
      for (const a of lijstVan(doel.team)) {
        if (a === doel || a.dood || a.klimt || vastHypot(a.x - doel.x, a.y - doel.y) > m.straal) continue;
        raak(a, a.opMuur ? Math.max(1, Math.round(rest * R.muurDekking)) : rest, e);
      }
      return;
    }
    if (k.def.waaier) {
      // Bolt Wagon (Store, 0.182.0): een waaier van schichten op het doel en wie er vlak bij staat.
      const w = k.def.waaier;
      const naast = lijstVan(doel.team).filter((a) => a !== doel && !a.dood && !a.klimt && !a.onderGrond && vastHypot(a.x - doel.x, a.y - doel.y) <= w.straal)
        .sort((p, q) => vastHypot(p.x - doel.x, p.y - doel.y) - vastHypot(q.x - doel.x, q.y - doel.y));
      for (const a of [doel, ...naast.slice(0, w.aantal - 1)]) {
        pijl(e.x, e.y, 18 + (e.hoogte || 0), a.x, a.y, 16 + (a.hoogte || 0));
        let sa = schade;
        if (a.opMuur) sa = Math.max(1, Math.round(sa * R.muurDekking));
        sa = Math.max(1, Math.round(sa * dekkingVan(a)));
        raak(a, sa, e);
      }
      inslagGeluid(doel, 'arrow_hit_flesh', e.x, e.y);
      return;
    }
    // Venom Doll (0.182.0): zo klein dat een deel van de pijlen mist.
    const kd0 = doel.soldaat && soorten[doel.soldaat.sleutel];
    if (isSchutter(k) && kd0 && kd0.klein && ontwijkToeval() < kd0.klein) {
      pijl(e.x, e.y, 20 + (e.hoogte || 0), doel.x + 0.6, doel.y + 0.4, 0);
      return;
    }
    if (isSchutter(k)) {
      pijl(e.x, e.y, 20 + (e.hoogte || 0), doel.x, doel.y, 16 + (doel.hoogte || 0));
      inslagGeluid(doel, doel.opMuur || dekkingVan(doel) < 1 ? 'arrow_hit_shield' : 'arrow_hit_flesh', e.x, e.y);
      // Wie op de muur staat, heeft dekking van de kantelen.
      if (doel.opMuur) schade = Math.max(1, Math.round(schade * R.muurDekking));
      if (!k.def.doorboort) schade = Math.max(1, Math.round(schade * dekkingVan(doel)));
    }
    raak(doel, schade, e);
    // Venom Doll (0.182.0): een steek vergiftigt. Nog een steek begint het gif opnieuw.
    if (k.def.gif && !doel.dood) { const kd = krijgVan(doel); kd.gif = k.def.gif.duur; kd.gifPer = k.def.gif.per; kd.gifDoor = e; }
    // Javelineer (Store, 0.182.0): na zijn laatste speer vecht hij van dichtbij.
    if (k.def.speren) {
      k.worpen = (k.worpen || 0) + 1;
      if (k.worpen >= k.def.speren.aantal) {
        const sp = k.def.speren;
        k.def = { ...k.def, bereik: sp.bereik, schade: sp.schade, slagTijd: sp.slagTijd, speren: null };
        zetHouding(e, null);
      }
    }
    // Een zwaaiende bijl raakt ook iemand die vlak naast het doelwit staat.
    if (k.def.zwaai > 0) {
      const naast = lijstVan(doel.team).filter((a) => a !== doel && !a.dood && !!a.opMuur === !!doel.opMuur && vastHypot(a.x - doel.x, a.y - doel.y) <= 1.3);
      for (const a of naast.slice(0, k.def.zwaaiAantal || 1)) raak(a, Math.max(1, Math.round(k.def.schade * k.def.zwaai * sterkteVan(e, k))), e);
    }
  }

  // Blaas een soldaat van de muur naar een vrije tegel op de grond ernaast, aan de kant
  // van de windzanger af. Niet van het dak van een hoofdkasteel (daar staat de koning).
  // Geeft true als het lukte.
  function blaasVanMuur(a, door, stoot) {
    const vx = Math.floor(a.x);
    const vy = Math.floor(a.y);
    if (kaart.object[vy * B + vx] === OBJECT.BURCHT) return false;
    const rx = a.x - door.x;
    const ry = a.y - door.y;
    const lang = vastHypot(rx, ry) || 1;
    const plekken = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const x = vx + dx;
        const y = vy + dy;
        if (x < 0 || y < 0 || x >= B || y >= H) continue;
        if (wegvinder.isMuur(x, y, a.team) || wegvinder.isMuur(x, y, door.team)) continue;
        if (!wegvinder.isVrij(x, y, a.team) && !wegvinder.isVrij(x, y, door.team)) continue;
        plekken.push({ x, y, s: (dx * rx + dy * ry) / lang / vastHypot(dx, dy) });
      }
    }
    if (!plekken.length) return false;
    plekken.sort((p, q) => q.s - p.s);
    const p = plekken[0];
    a.x = p.x + 0.5;
    a.y = p.y + 0.5;
    a.opMuur = false;
    a.klimt = false;
    a.hoogte = 0;
    a.pad = null;
    a.ronde = null;
    const ka = krijgVan(a);
    if (a.wachter !== undefined) {
      delete a.wachter;
      a.snelheid = ka.def.snelheid;
    }
    ka.bouw = null;
    ka.doelwit = null;
    ka.afkoel = Math.max(ka.afkoel || 0, stappen(stoot.verdoofd || 2));
    ka.denk = stappen(stoot.verdoofd || 2);
    rook(a.x, a.y);
    return true;
  }

  // --- De vijand en je burcht -----------------------------------------------------------
  function beuk(e, k) {
    const b = k.bouw;
    if (!staatNog(b)) {
      k.bouw = null;
      k.denk = 1;
      zetHouding(e, null);
      return;
    }
    if (!bijBouw(e, k) || (e.opMuur && !isSchutter(k)) || e.klimt) {
      zetHouding(e, null);
      return;
    }
    if (e.pad && !k.schuif) stopBijVolgende(e);
    kijkNaar(e, b.x, b.y);
    zetHouding(e, houdingVan(k.def));
    k.rust = 0;
    if (k.afkoel > 0) return;
    slaToe(e, k);
    klapGeluid(e, k, b);
    if (k.def.bereik > 2 && k.def.gebied === undefined && !k.def.alleenBouw) inslagGeluid(b, 'arrow_hit_stone', e.x, e.y);
    if (k.def.verborgen) k.gezienTot = stapNr + stappen(3);
    if (k.def.staand) {
      // Een trebuchet gooit een grote steen in een hoge boog; de schade komt pas als hij landt.
      const ms = 650 + 85 * vastHypot(b.x - e.x, b.y - e.y);
      effect({ soort: 'pijl', steen: true, groot: true, x1: e.x, y1: e.y, h1: 46, x2: b.x, y2: b.y, h2: b.burcht ? 44 : 24, duur: ms });
      vluchten.push({ tot: stapNr + stappen(ms / 1000), b, schade: k.def.schadeBouw * bouwKeer(k.def, b), door: e });
      return;
    }
    if (k.def.gebied !== undefined) {
      vuurbal(e, b.x, b.y, b.burcht ? 44 : 24);
      if (k.def.brand && !b.burcht && HOUT.has(b.soort)) zetBrand(b, k.def.brand);
    } else if (k.def.bereik > 2) pijl(e.x, e.y, 20, b.x, b.y, b.burcht ? 44 : 24, !!k.def.alleenBouw);
    // De saboteur blaast zichzelf op (0.124.3) en sneuvelt erbij. Sinds 0.137.2: ontploffing is een deel van het eigen
    // leven van wat hij raakt; 1 = een muur, toren, poort of sluis is in één klap weg. Tegen een hoofdkasteel
    // (alleen in levels zonder koning) blijft het de gewone slag.
    if (k.def.sabotage && k.def.ontploffing && !b.burcht) {
      const schadeNu = Math.ceil(k.def.ontploffing * maxLeven(b.soort, b.van, b.vak)) + 1;
      effect({ soort: 'vuur', x: b.x, y: b.y, duur: 900 });
      effect({ soort: 'klap', x: e.x, y: e.y, h: 14, duur: 260 });
      geluid.speel('wall_collapse', { x: b.x, y: b.y });
      e.leven = 0;
      e.dood = true;
      zetHouding(e, null);
      raakBouw(b, schadeNu, e);
      return;
    }
    raakBouw(b, k.def.schadeBouw * bouwKeer(k.def, b), e);
  }
  // --- De heler: geneest elke seconde de zwaarst gewonde soldaat bij hem in de buurt.
  // --- De Moordgatentoren (level 7): kokende olie op alles binnen een paar tegels van de toren.
  //     Een toren van rood treft jouw soldaten, een toren van jou treft die van rood. Belegeringstuig krijgt extra.
  //     Geen bereik; de toren hoeft geen bemanning (de ketel staat altijd te koken). Schade is een schatting van Claude.
  const MG = regels_moordgaten();
  function regels_moordgaten() {
    const m = (regels && regels.moordgaten) || {};
    return { straal: m.straal || 2, tijd: m.tijd || 1.5, schade: m.schade || 6, belegering: m.belegering || 1.5 };
  }
  let moordVakken = [];
  function moordStap() {
    if (stapNr % stappen(2) === 0) {
      moordVakken = [];
      for (let i = 0; i < kaart.object.length; i++) {
        if (kaart.object[i] === OBJECT.MOORDGATENTOREN && kaart.eigenaar[i] && !(kaart.eigenaar[i] === ROOD && roodWeg.has(i))) moordVakken.push(i);
      }
    }
    if (!moordVakken.length || stapNr % stappen(MG.tijd) !== 0) return;
    for (const vak of moordVakken) {
      if (kaart.object[vak] !== OBJECT.MOORDGATENTOREN) continue;
      const tx = (vak % B) + 0.5;
      const ty = Math.floor(vak / B) + 0.5;
      const doelen = kaart.eigenaar[vak] === ROOD ? spelers() : roden();
      let gebruikt = false;
      for (const d of doelen) {
        if (d.dood || d.opMuur) continue;
        if (vastHypot(d.x - tx, d.y - ty) > MG.straal + 0.5) continue;
        const kd = krijgVan(d);
        const zwaar = kd.def.alleenBouw || kd.def.soort === 'LADDER' || kd.def.soort === 'TOREN';
        raak(d, MG.schade * (zwaar ? MG.belegering : 1), null);
        effect({ soort: 'olie', x: d.x, y: d.y, duur: 1300 });
        gebruikt = true;
      }
      if (gebruikt) rook(tx, ty);
    }
  }
  // Venom Doll (0.182.0): gif doet elke seconde schade, tot het op is.
  function gifStap() {
    for (const lijst of alleLijsten()) {
      for (const a of lijst) {
        const ka = a.krijg;
        if (!ka || !(ka.gif > 0) || a.dood) continue;
        ka.gif -= 1;
        effect({ soort: 'heel', kleur: '120, 200, 80', x: a.x, y: a.y, h: a.hoogte || 0, duur: 600 });
        raak(a, ka.gifPer || 3, null);
      }
    }
  }
  function helerStap() {
    for (const lijst of [spelers(), roden()]) {
      for (const h of lijst) {
        const hl = !h.dood && h.krijg && h.krijg.def.heelt;
        if (!hl) continue;
        let beste = null;
        let deel = 1;
        for (const a of lijst) {
          if (a === h || a.dood || !a.levenMax || a.leven >= a.levenMax) continue;
          if (vastHypot(a.x - h.x, a.y - h.y) > hl.bereik) continue;
          const d = a.leven / a.levenMax;
          if (d < deel) { deel = d; beste = a; }
        }
        if (!beste) continue;
        beste.leven = Math.min(beste.levenMax, beste.leven + Math.max(1, Math.round(beste.levenMax * hl.perSeconde)));
        effect({ soort: 'heel', x: beste.x, y: beste.y, h: beste.hoogte || 0, duur: 700 });
        geluid.speel('heal', { x: beste.x, y: beste.y });
      }
    }
  }

  // --- Vuur: de vlammenwever ---------------------------------------------------------
  // Wat van hout is: de poort en de werken. Dat gaat in brand.
  const HOUT = new Set(['POORT', 'HOUTHAKKER', 'BOOMGAARD', 'ZAGERIJ', 'TARWEVELD', 'STEENGROEVE', 'VOORRAADKAMER', 'WONING', 'KAZERNE', 'STAL', 'BAKKERIJ', 'KOPERMIJN', 'BELEGERINGSWERKPLAATS'].map((n) => OBJECT[n]));
  const branden = new Map();   // vak -> { b, tot, per }
  function vuurbal(e, x, y, h) {
    effect({ soort: 'pijl', vuur: true, x1: e.x, y1: e.y, h1: 22 + (e.hoogte || 0), x2: x, y2: y, h2: h, duur: 300 + 50 * vastHypot(x - e.x, y - e.y) });
    effect({ soort: 'vuur', x, y, duur: 700 + 50 * vastHypot(x - e.x, y - e.y), wacht: 300 + 50 * vastHypot(x - e.x, y - e.y) });
  }
  // Een houten belegeringsmachine (ram, ladder, toren, katapult) vat vlam.
  function steekAan(a, def) {
    const ka = krijgVan(a);
    if (!def.brand || !(ka.def.alleenBouw || ka.def.ladder)) return;
    ka.brand = stappen(def.brand.duur);
    ka.brandPer = def.brand.perSeconde;
    ka.brandDoor = null;
  }
  function zetBrand(b, brand) {
    branden.set(b.vak, { b, tot: stapNr + stappen(brand.duur), per: brand.perSeconde });
    geluid.speel('fire_burning', { x: b.x, y: b.y });
    effect({ soort: 'brand', x: b.x, y: b.y, duur: brand.duur * 1000 });
  }
  function brandStap() {
    if (stapNr % perSeconde !== 0) return;
    for (const [vak, br] of branden) {
      if (stapNr > br.tot || !staatNog(br.b)) { branden.delete(vak); continue; }
      if (bakken.length && geblust(br.b)) { branden.delete(vak); continue; }   // 0.205.0: Cistern
      raakBouw(br.b, br.per);
    }
    for (const lijst of [roden(), spelers()]) {
      for (const a of lijst) {
        const ka = a.krijg;
        if (!ka || !(ka.brand > 0) || a.dood) continue;
        ka.brand -= perSeconde;
        effect({ soort: 'brand', x: a.x, y: a.y, duur: 1000 });
        raak(a, ka.brandPer, null);
      }
    }
  }

  // Hoe sterk iemand slaat: een koning zonder burcht is zwakker, en een
  // soldaat bij zijn koning doet iets meer (het koninklijk vaandel).
  function sterkteVan(e, k) {
    if (k.def.koning) return burchten[e.team].leven > 0 ? 1 : k.def.zwak || 1;
    // Een vaandel in de buurt (de koning, een banierdrager): de sterkste telt, ze stapelen niet.
    let extra = 0;
    for (const a of lijstVan(e.team)) {
      if (a.dood || a === e) continue;
      const v = a.krijg && a.krijg.def.vaandel;
      if (!v || v.extra <= extra) continue;
      if (vastHypot(a.x - e.x, a.y - e.y) <= v.bereik) extra = v.extra;
    }
    return 1 + extra;
  }

  // Een bijl doet meer schade aan hout: poorten en houten gebouwen.
  function bouwKeer(def, b) {
    const bonus = def.bouwBonus;
    if (!bonus || b.burcht) return 1;
    return bonus.objecten.some((naam) => OBJECT[naam] === b.soort) ? bonus.keer : 1;
  }

  // De tegels naast een burcht, de dichtstbijzijnde eerst.
  const plekkenBij = (e, b = burcht) => b.plekken.slice().sort((p, q) => verVan(e, p) - verVan(e, q));

  // Voor wie van verre schiet: de verste bereikbare plek waar het doel nog
  // binnen bereik ligt. Zo kan een katapult ook op een gebouw schieten dat
  // achter de muur staat, zonder dat er een weg naartoe is.
  function padOpAfstand(e, k, doel) {
    const straal = doel.straal || 0;
    const reik = bouwBereik(e, k) - 1.5;   // iets binnen het bereik, voor de zekerheid
    const mx = Math.floor(doel.x);
    const my = Math.floor(doel.y);
    const hier = vakVan(e);
    const lijst = [];
    const w = Math.ceil(reik + straal);
    for (let dy = -w; dy <= w; dy++) {
      for (let dx = -w; dx <= w; dx++) {
        const nx = mx + dx;
        const ny = my + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const ver = vastHypot(Math.max(0, Math.abs(nx + 0.5 - doel.x) - straal), Math.max(0, Math.abs(ny + 0.5 - doel.y) - straal));
        if (ver > reik) continue;
        const vak = ny * B + nx;
        if (!wegvinder.verbonden(hier, vak, e.team) || bezetDoorVriend(vak, e)) continue;
        lijst.push({ vak, ver, loop: verVan(e, vak) });
      }
    }
    // Liefst in de buitenste band van het bereik, en daarvan de dichtstbijzijnde.
    const buiten = lijst.filter((c) => c.ver >= reik - 2).sort((p, q) => p.loop - q.loop);
    const binnen = lijst.filter((c) => c.ver < reik - 2).sort((p, q) => q.ver - p.ver || p.loop - q.loop);
    for (const c of buiten.concat(binnen).slice(0, 6)) {
      const pad = zoekPad(e, c.vak);
      if (pad) return pad;
    }
    return null;
  }

  // Een soldaat van de speler gaat op een bouwwerk van rood af. Geeft
  // terug of hij erbij kan (of er al bij staat).
  function gaNaarBouw(e, k, doel) {
    k.bouw = doel;
    if (e.klimt) return true;   // even wachten tot hij boven of beneden is
    if (bijBouw(e, k) && (!e.opMuur || isSchutter(k))) return true;
    if (!k.def.schadeBouw) {
      k.bouw = null;   // een ladderdrager beukt niet
      return false;
    }
    const hier = vakVan(e);
    let pad = null;
    if (!e.opMuur) {
      if (doel.burcht && k.def.bereik > 2) {
        pad = padOpAfstand(e, k, doel);
      } else if (doel.burcht) {
        for (const vak of plekkenBij(e, burchten[doel.team])) {
          if (!wegvinder.verbonden(hier, vak, e.team) || bezetDoorVriend(vak, e)) continue;
          pad = zoekPad(e, vak);
          if (pad) break;
        }
      } else {
        // Een ridder moet ernaast staan; wie van verre schiet, blijft zo ver
        // mogelijk weg (binnen zijn bereik).
        if (k.def.bereik > 2) pad = padOpAfstand(e, k, doel);
        else {
          for (let r = 1; r <= 2 && !pad; r++) {
            const sta = plekRond(e, doel.vak, r);
            if (sta >= 0) pad = zoekPad(e, sta);
          }
        }
      }
    }
    // Over de grond kan het niet: misschien wel via een ladder over de muur.
    // Een stormram kan geen ladder op.
    if (!pad && !isBot(e) && !k.def.alleenBouw && !k.def.ladder && wegvinder.aantalOpgangen(e.team) > 0) {
      const kandidaten = [];
      const vakken = doel.burcht ? burchten[doel.team].plekken : ringVakken(doel.vak, 1);
      for (const vak of vakken) {
        if (vrijVoor(vak, e.team) && !bezetDoorVriend(vak, e)) kandidaten.push(vak);
      }
      kandidaten.sort((p, q) => verVan(e, p) - verVan(e, q));
      const van = knoopVan(e);
      for (let i = 0; i < kandidaten.length && i < 4 && !pad; i++) {
        pad = wegvinder.zoekPadLagen(van, kandidaten[i], e.team);
      }
    }
    if (!pad) {
      k.bouw = null;
      return false;
    }
    zetPad(e, pad);
    k.schuif = false;
    return true;
  }

  // De vakken op precies r tegels rond een vak.
  function ringVakken(vak, r) {
    const x = vak % B;
    const y = Math.floor(vak / B);
    const lijst = [];
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (x + dx < 0 || y + dy < 0 || x + dx >= B || y + dy >= H) continue;
        lijst.push((y + dy) * B + x + dx);
      }
    }
    return lijst;
  }

  // --- Ladders ------------------------------------------------------------------------------
  // Een ladderdrager loopt naar de muur, zet de ladder op en blijft daar staan.
  function ladderStap(e, k) {
    const vak = k.ladder;
    const ander = e.team === SPELER ? VIJAND : SPELER;
    if (!isMuurVan(vak, ander) || wegvinder.isLadder(vak, e.team)) {
      k.ladder = -1;
      zetHouding(e, null);
      return;
    }
    const mx = (vak % B) + 0.5;
    const my = Math.floor(vak / B) + 0.5;
    const ver = Math.max(Math.abs(e.x - mx), Math.abs(e.y - my));
    if (ver > 1.3 || e.opMuur) {
      zetHouding(e, null);
      k.ladderKlok = stappen(k.def.slagTijd);
      if (e.pad) return;
      const sta = plekRond(e, vak, 1, true);
      const pad = sta < 0 ? null : zoekPad(e, sta);
      if (!pad) {
        k.ladder = -1;
        if (!isBot(e)) opMelding(k.def.vast ? 'Your siege tower cannot reach that wall. Try another piece of wall.' : 'Your ladder bearer cannot reach that wall. Try another piece of wall.', e.team);
        return;
      }
      zetPad(e, pad);
      return;
    }
    if (e.pad) return;   // hij loopt nog naar het midden van zijn tegel
    kijkNaar(e, mx, my);
    zetHouding(e, 'sla');
    e.pose = k.ladderKlok < stappen(k.def.slagTijd) / 2 ? 1 : 0;
    if (--k.ladderKlok > 0) return;
    // De ladder staat: aan de kant waar de drager staat.
    const dx = e.x - mx;
    const dy = e.y - my;
    const kant = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1];
    zetLadder(vak, e.team, kant, !!k.def.vast);
    k.ladder = -1;
    zetHouding(e, null);
    // Duel: de een krijgt 'jouw ladder staat', de ander 'de vijand zet een ladder tegen jouw muur'.
    const zij = tegenLeger ? 'the enemy' : 'red';
    const Zij = tegenLeger ? 'The enemy' : 'Red';
    if (!isBot(e)) opMelding(k.def.vast ? `The siege tower stands against ${zij === 'red' ? 'the red' : "the enemy's"} wall. Select soldiers and tap that wall: they will climb onto it.` : `The ladder stands against ${zij === 'red' ? 'the red' : "the enemy's"} wall. Select soldiers and tap that wall: they will climb onto it.`, e.team);
    if (isBot(e) || tegenLeger) opMelding(k.def.vast ? `${Zij} is rolling a siege tower against your wall! Put soldiers on that piece of wall: it takes them a long time to push it over.` : `${Zij} is setting a ladder against your wall! Put soldiers on that piece of wall: they will push it over.`, 1 - e.team);
    opVerandering();
  }

  // Een sluipmoordenaar loopt naar de muur, klimt erop (klimMuur seconden)
  // en staat dan boven, zonder ladder.
  function klimStap(e, k) {
    const vak = k.klim;
    const ander = e.team === SPELER ? VIJAND : SPELER;
    const mx = (vak % B) + 0.5;
    const my = Math.floor(vak / B) + 0.5;
    if (!isMuurVan(vak, ander) || e.opMuur) {
      k.klim = -1;
      zetHouding(e, null);
      return;
    }
    const ver = Math.max(Math.abs(e.x - mx), Math.abs(e.y - my));
    if (ver > 1.3) {
      zetHouding(e, null);
      k.klimKlok = stappen(k.def.klimMuur);
      if (e.pad) return;
      const sta = plekRond(e, vak, 1);
      const pad = sta < 0 ? null : zoekPad(e, sta);
      if (!pad) {
        k.klim = -1;
        if (!isBot(e)) opMelding('Your assassin cannot reach that piece of wall.', e.team);
        return;
      }
      zetPad(e, pad);
      return;
    }
    if (e.pad) return;
    kijkNaar(e, mx, my);
    zetHouding(e, 'sla');
    e.pose = k.klimKlok % 4 < 2 ? 1 : 0;
    if (--k.klimKlok > 0) return;
    // Boven: staat er al iemand van zijn eigen kant, dan wacht hij nog even.
    if (lijstVan(e.team).some((a) => a !== e && a.opMuur && vakVan(a) === vak)) {
      k.klimKlok = 2;
      return;
    }
    e.x = e.vorigeX = mx;
    e.y = e.vorigeY = my;
    e.opMuur = true;
    e.hoogte = eenheden.hoogteOp(vak);
    e.pad = null;
    k.klim = -1;
    zetHouding(e, null);
    opVerandering();
  }

  // Deze sluipmoordenaars klimmen op de muur van rood op dat vak.
  function klimBevel(lijst, vak) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;   // E5: ook de gast in een duel (team 1)
    if (!isMuurVan(vak, 1 - T)) return 0;
    let aantal = 0;
    for (const e of lijst) {
      const k = krijgVan(e);
      if (!k.def.klimMuur || e.opMuur || e.klimt) continue;
      if (plekRond(e, vak, 1) < 0) continue;
      e.soldaat.doel = -1;
      if (e.pad) e.pad.length = Math.min(e.pad.length, e.stap + 1);
      k.klim = vak;
      k.ladder = -1;
      k.bevel = null;
      k.doelwit = null;
      k.bouw = null;
      k.bouwBevel = null;
      aantal++;
    }
    return aantal;
  }

  function haalLadderWeg(vak, team) {
    if (wegvinder.isLadder(vak, team)) geluid.speel('ladder_push', { x: (vak % B) + 0.5, y: Math.floor(vak / B) + 0.5 });
    wegvinder.zetLadder(vak, team, false);
    ladderKant.delete(vak);
    vasteLadders.delete(vak);
    opKaart(new Set([vak]));
    alleLegers().forEach((l) => l.kaartVeranderd());
    kaartVeranderd();
    opVerandering();
  }

  function zetLadder(vak, team, kant, vast = false) {
    geluid.speel('ladder_place', { x: (vak % B) + 0.5, y: Math.floor(vak / B) + 0.5 });
    wegvinder.zetLadder(vak, team, true);
    ladderKant.set(vak, kant);
    if (vast) vasteLadders.add(vak);
    else vasteLadders.delete(vak);
    opKaart(new Set([vak]));
    alleLegers().forEach((l) => l.kaartVeranderd());
  }

  // Deze ladderdragers zetten een ladder tegen de muur van rood op dat vak.
  // Geeft terug hoeveel er gaan. uit (mag ontbreken): hier komen de eenheden in die het bevel kregen.
  function zetLadderBevel(lijst, vak, uit = null) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;   // E5: ook de gast in een duel (team 1)
    if (!isMuurVan(vak, 1 - T) || wegvinder.isLadder(vak, T)) return 0;
    let aantal = 0;
    for (const e of lijst) {
      const k = krijgVan(e);
      if (!k.def.ladder || e.opMuur || e.klimt) continue;
      if (R.roodMuurHoog && T === SPELER && !k.def.vast) continue;   // te hoog voor een ladder: alleen de belegeringstoren
      if (plekRond(e, vak, 1) < 0) continue;
      e.soldaat.doel = -1;
      if (e.pad) e.pad.length = Math.min(e.pad.length, e.stap + 1);
      k.ladder = vak;
      k.ladderKlok = stappen(k.def.slagTijd);
      k.bevel = null;
      k.bouwBevel = null;
      k.bouw = null;
      k.doelwit = null;
      aantal++;
      if (uit) uit.push(e);
      break;   // één ladder is genoeg
    }
    return aantal;
  }

  // Waar de ladders staan, voor de tekenlaag: [{ vak, x, y, dx, dy, team }].
  function ladders() {
    const lijst = [];
    for (let team = 0; team < 2; team++) {
      for (const vak of wegvinder.ladders(team)) {
        const [dx, dy] = ladderKant.get(vak) || [1, 0];
        lijst.push({ vak, x: vak % B, y: Math.floor(vak / B), dx, dy, team, vast: vasteLadders.has(vak) });
      }
    }
    return lijst;
  }

  // --- De tactiek van rood (js/veldheer.js) ----------------------------------------------
  // Elke vijand kan een plan hebben (k.tak): wachten tot een tijdstip, eerst langs
  // een omweg (via), een bouwwerk van jou aanvallen (doel) of terug naar huis.
  function tak(e) {
    const k = krijgVan(e);
    if (!k.tak) k.tak = { houdTot: 0, doel: null, via: -1, terug: false, groep: 0, ladderPoging: 0, aftocht: -1 };
    return k.tak;
  }

  // Alle vrije vakken die vanaf deze zaden te voet bereikbaar zijn voor rood.
  function bereikbaar(zaden) {
    const gezien = new Set();
    const rij = [];
    for (const z of zaden) if (z >= 0 && !gezien.has(z)) { gezien.add(z); rij.push(z); }
    for (let i = 0; i < rij.length; i++) {
      const v = rij[i];
      const x = v % B;
      const y = Math.floor(v / B);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const w = ny * B + nx;
        if (gezien.has(w) || !wegvinder.isVrij(nx, ny, VIJAND)) continue;
        // Een poort van de speler gaat dicht zodra rood nadert: voor de veldheer is die dicht (0.82.0).
        if (kaart.eigenaar[w] === SPELER + 1 && kaart.object[w] === OBJECT.POORT) continue;
        gezien.add(w);
        rij.push(w);
      }
    }
    return gezien;
  }

  // Hoe lang de route van het ene vak naar het andere is voor rood, alsof jouw
  // bouwwerken er niet stonden (zoals bij het doorbreken). null als er geen route is.
  function routeLengte(van, naar) {
    const pad = wegvinder.zoekPad(van % B, Math.floor(van / B), naar % B, Math.floor(naar / B), BREEK);
    if (!pad) return null;
    let som = 0;
    let vx = van % B;
    let vy = Math.floor(van / B);
    for (const v of pad) {
      const w = v % N;
      const x = w % B;
      const y = Math.floor(w / B);
      som += vastHypot(x - vx, y - vy);   // schuin lopen is langer dan recht
      vx = x;
      vy = y;
    }
    return som;
  }

  // Naar huis: een vrij vak vlak bij de burcht van rood, en daar uitrusten.
  function terugStap(e, k, t) {
    k.doelwit = null;
    k.bouw = null;
    k.ladder = -1;
    if (bijThuis(e, 5)) {
      if (e.pad) e.pad = null;
      zetHouding(e, null);
      return;
    }
    if (e.pad) return;
    for (const r of [3, 4, 2, 5]) {
      const sta = plekRond(e, rood.vak, r);
      if (sta < 0) continue;
      const pad = zoekPad(e, sta);
      if (pad) { zetPad(e, pad); return; }
    }
    t.terug = false;   // er is geen weg naar huis: hij vecht verder
  }

  // Het plan van de veldheer uitvoeren. Geeft terug of de krijger daarmee bezig is
  // (anders gaat hij op de gewone manier naar jouw burcht).
  function tactiek(e, k) {
    const t = k.tak;
    if (!t) return false;
    // Aftocht (proloog): rennen naar het verzamelvak buiten de poort en daar blijven; niet meer vechten.
    if (t.aftocht >= 0) {
      k.doelwit = null; k.bouw = null; k.bevel = null; k.ladder = -1;
      zetHouding(e, null);
      if (verVan(e, t.aftocht) <= 2.5) { if (e.pad) e.pad = null; return true; }
      if (!e.pad && !t.geenWeg) {
        const pad = zoekPad(e, t.aftocht, VIJAND);
        if (pad) zetPad(e, pad);
        else t.geenWeg = true;   // geen weg (bijvoorbeeld op een muur): hij blijft staan en vecht niet meer
      }
      return true;
    }
    // Opmars (proloog): eerst naar zijn plek buiten de muren, dan wachten tot de poort opengaat.
    if (t.houd) {
      if (t.via >= 0) {
        if (verVan(e, t.via) <= 1.6) t.via = -1;
        else {
          if (!e.pad) {
            const pad = zoekPad(e, t.via);
            if (pad) zetPad(e, pad);
            else t.via = -1;
          }
        }
      }
      return true;
    }
    // Uitval (veldheer): wie niets te bevechten heeft, gaat terug naar zijn plek achter de muur.
    if (t.uitval >= 0) {
      // Eerst 30 s op jouw belegeraars af, daarna terug naar zijn plek.
      if (t.uitvalTot === undefined) t.uitvalTot = stapNr + stappen(30);
      const heen = t.uitvalDoel && stapNr < t.uitvalTot ? Math.floor(t.uitvalDoel.y) * B + Math.floor(t.uitvalDoel.x) : t.uitval;
      if (verVan(e, heen) > 1.5) {
        if (!e.pad || e.pad !== k.marsPad || k.marsNaar !== heen) {
          const pad = zoekPad(e, heen) || (heen !== t.uitval ? zoekPad(e, t.uitval) : null);
          if (pad) { zetPad(e, pad); k.marsPad = e.pad; k.marsNaar = heen; } else t.uitval = -1;
        }
      } else if (e.pad) zetPad(e, null);
      return true;
    }
    // Verzamelen (veldheer): naar zijn plek op het verzamelpunt en daar wachten.
    if (t.verzamel >= 0) {
      if (verVan(e, t.verzamel) > 1.2) {
        if (!e.pad || e.pad !== k.marsPad) {
          const pad = zoekPad(e, t.verzamel);
          if (pad) {
            zetPad(e, pad);
            k.marsPad = e.pad;
          } else t.verzamel = -1;
        }
      } else if (e.pad) zetPad(e, null);
      return true;
    }
    // Opmars (veldheer): even stilstaan om in de pas te blijven.
    if (t.rem) {
      if (e.pad) zetPad(e, null);
      return true;
    }
    if (t.houdTot > stapNr) return true;   // wacht op de rest van zijn groep
    if (t.via >= 0) {
      if (verVan(e, t.via) <= 1.6) t.via = -1;
      else {
        if (!e.pad) {
          const pad = zoekPad(e, t.via);
          if (pad) zetPad(e, pad);
          else t.via = -1;
        }
        return true;
      }
    }
    if (!t.doel) return false;
    if (!staatNog(t.doel)) {   // de bres is geslagen: nu naar de burcht
      t.doel = null;
      k.bouw = null;
      return false;
    }
    // Staat er al een ladder van rood, dan klimmen de gewone soldaten daarlangs.
    if (!vreedzaam(k) && e.lagen && wegvinder.ladders(VIJAND).length) return false;
    if (k.def.ladder) {
      // Een ladderdrager of toren zet zijn ladder tegen een gewoon stuk muur bij de bres.
      if (k.ladder >= 0 || t.ladderPoging >= 3) return true;
      let vak = isMuurVan(t.doel.vak, SPELER) ? t.doel.vak : -1;
      for (let r = 1; r <= 4 && vak < 0; r++) {
        for (const c of ringVakken(t.doel.vak, r)) if (isMuurVan(c, SPELER) && !wegvinder.isLadder(c, VIJAND)) { vak = c; break; }
      }
      if (vak < 0 || wegvinder.isLadder(vak, VIJAND)) return false;
      t.ladderPoging++;
      k.ladder = vak;
      k.ladderKlok = stappen(k.def.slagTijd);
      return true;
    }
    if (k.bouw !== t.doel || (!e.pad && !bijBouw(e, k))) {
      if (!gaNaarBouw(e, k, t.doel)) {
        t.doel = null;
        return false;
      }
    }
    return true;
  }

  // De bouwwerken van jou die een machine van rood mag aanvallen. De burcht hoort er niet bij.
  const SPERWERK = new Set([OBJECT.MUUR, OBJECT.POORT, OBJECT.TOREN, OBJECT.WACHTTOREN, OBJECT.MOORDGATENTOREN]);
  const ANDERWERK = new Set([OBJECT.HOUTHAKKER, OBJECT.STEENGROEVE, OBJECT.BOOMGAARD, OBJECT.WONING, OBJECT.KAZERNE, OBJECT.STAL, OBJECT.VOORRAADKAMER, OBJECT.ZAGERIJ, OBJECT.TARWEVELD, OBJECT.BAKKERIJ, OBJECT.KOPERMIJN, OBJECT.MAGIERTOREN, OBJECT.BELEGERINGSWERKPLAATS, OBJECT.HELDENZAAL]);
  function kiesBelegerDoel(e, k) {
    // Eerst op weg naar de burcht: het eerste wat in de weg staat (muur, poort, toren) gaat eraan.
    if (!e.opMuur && !e.klimt) {
      breekDoor(e, k, vakVan(e), plekkenBij(e), null);
      if (k.bouw && isBurcht(k.bouw.soort)) k.bouw = null;
      if (k.bouw || e.pad) return;
    }
    // De weg is vrij (of er is geen route): de overige bouwwerken van jou, de dichtstbijzijnde eerst.
    const kandidaten = [];
    for (let vak = 0; vak < N; vak++) {
      if (kaart.eigenaar[vak] !== SPELER + 1) continue;
      const soort = kaart.object[vak];
      const eerst = SPERWERK.has(soort);
      if (!eerst && !ANDERWERK.has(soort)) continue;
      if (inBurcht(vak, burcht)) continue;
      kandidaten.push({ vak, rang: (eerst ? 0 : 1000) + verVan(e, vak) });
    }
    kandidaten.sort((p, q) => p.rang - q.rang);
    for (const c of kandidaten.slice(0, 6)) {
      if (gaNaarBouw(e, k, bouwDoel(c.vak))) return;
    }
    k.bouw = null;   // niets bereikbaar: hij wacht
  }

  function naarBurcht(e, k) {
    // Rood gaat op je koning af (ook als hij op het dak van je hoofdkasteel staat): dat beslist het level.
    if (koningSleutel && !R.proloog && !vreedzaam(k) && !isSchutter(k) && !hutStaat() && stapNr >= (k.koningPoging || 0)) {
      const ks = koningVan(SPELER);
      if (ks && !ks.dood) {
        k.doelwit = ks;
        jaag(e, k);
        if (k.doelwit === ks) { k.bouw = null; return; }
        k.negeer = null;
        k.koningPoging = stapNr + 20;   // er is nog geen weg: eerst de muren door
      }
    }
    // Een stormram of katapult van rood slaat nooit op het hoofdkasteel zelf: eerst wat
    // de weg versperrt (muur, poort, toren), daarna de overige bouwwerken. Is er niets meer, dan wacht hij.
    if (k.def.alleenBouw && !hutStaat()) {
      if (k.bouw && !k.bouw.burcht && staatNog(k.bouw) && (e.pad || bijBouw(e, k))) return;   // onderweg of bezig
      k.bouw = null;
      k.doelVak = -1;
      k.schuif = false;
      kiesBelegerDoel(e, k);
      return;
    }
    if (k.bouw && staatNog(k.bouw) && (e.pad || bijBouw(e, k))) return;   // onderweg of bezig
    k.bouw = null;
    k.doelVak = -1;
    k.schuif = false;
    const hier = vakVan(e);
    // Level 4: zolang de hut van Gesina staat, gaan ze daarop af.
    if (hutStaat()) {
      const doel = bouwDoel(hutVak);
      const rond = [1, -1, B, -B].map((d) => hutVak + d).filter((v) => v >= 0 && v < B * H).sort((p, q) => verVan(e, p) - verVan(e, q));
      for (const vak of rond) {
        if (!wegvinder.verbonden(hier, vak, VIJAND) || bezetDoorVriend(vak, e)) continue;
        const pad = zoekPad(e, vak);
        if (!pad) continue;
        k.bouw = doel;
        zetPad(e, pad);
        return;
      }
      if (rond.some((v) => vakVan(e) === v)) { k.bouw = doel; return; }
      breekDoor(e, k, hier, rond, doel, hutVak);
      return;
    }
    const plekken = plekkenBij(e);
    if (!e.opMuur) {
      for (const vak of plekken) {
        if (!wegvinder.verbonden(hier, vak, VIJAND) || bezetDoorVriend(vak, e)) continue;
        const pad = zoekPad(e, vak);
        if (!pad) continue;
        k.bouw = burchtDoel;
        zetPad(e, pad);
        return;
      }
    }
    // Staat er een ladder van rood tegen jouw muur, dan gaat hij daarlangs.
    // Een stormram en een ladderdrager klimmen niet.
    if (e.lagen && !vreedzaam(k) && wegvinder.ladders(VIJAND).length) {
      const van = knoopVan(e);
      for (let i = 0; i < plekken.length && i < 3; i++) {
        if (bezetDoorVriend(plekken[i], e)) continue;
        const pad = wegvinder.zoekPadLagen(van, plekken[i], VIJAND);
        if (!pad) continue;
        k.bouw = burchtDoel;
        zetPad(e, pad);
        return;
      }
    }
    if (e.opMuur || e.klimt) return;   // boven op de muur: wachten tot er een weg is
    breekDoor(e, k, hier, plekken);
  }

  // Er is geen vrije weg naar de burcht. Zoek de route alsof de bouwwerken
  // van de speler er niet stonden: het eerste dat in de weg staat gaat eraan.
  function breekDoor(e, k, hier, plekken, doelB = burchtDoel, wachtBij = thuisVak) {   // doelB null: een machine van rood (geen burcht als doel)
    let pad = null;
    for (const vak of plekken) {
      if (!wegvinder.verbonden(hier, vak, hoogBeeld(e, BREEK))) continue;
      pad = zoekPad(e, vak, BREEK);
      if (pad) break;
    }
    if (!pad) return;   // er is geen doorkomen aan: hij wacht
    let j = 0;
    while (j < pad.length && vrijVoor(pad[j], VIJAND)) j++;
    if (j >= pad.length) {
      if (!doelB) {   // een machine van rood: de burcht is geen doel, dus hier valt niets te breken
        k.bouw = null;
        return;
      }
      // De weg is vrij, maar naast de burcht is geen plek meer: wacht vlakbij.
      k.bouw = doelB;
      // 0.201.0: bij een heel grote aanval (level 10) is ook die kring vol: dan wat verder weg, tot 8 tegels.
      let wacht = -1;
      for (let r = 3; r <= 8 && wacht < 0; r++) wacht = plekRond(e, wachtBij, r);
      if (wacht >= 0 && wacht !== hier) zetPad(e, zoekPad(e, wacht));
      return;
    }
    const inDeWeg = pad[j];
    if (k.def.ladder) {
      // Een ladderdrager van rood zet een ladder tegen de muur die in de weg staat.
      if (isMuurVan(inDeWeg, SPELER) && !wegvinder.isLadder(inDeWeg, VIJAND)) {
        k.ladder = inDeWeg;
        k.ladderKlok = stappen(k.def.slagTijd);
      }
      return;
    }
    k.bouw = bouwDoel(inDeWeg);
    // Ga ervoor staan: het liefst op de tegel waar de route langs komt.
    let sta = j > 0 ? pad[j - 1] : hier;
    if (sta !== hier && bezetDoorVriend(sta, e)) {
      sta = plekRond(e, inDeWeg, 1);
      if (sta < 0) sta = plekRond(e, inDeWeg, 2);
      if (sta < 0) return;
    }
    if (sta !== hier) zetPad(e, zoekPad(e, sta) || pad.slice(0, j));
  }

  // --- Opzij stappen ----------------------------------------------------------------------
  // Staan er twee op dezelfde tegel, dan stapt de tweede opzij.
  function schuifOp(e, k) {
    if (e.pad || e.opMuur || e.klimt) return;
    const hier = vakVan(e);
    const lijst = lijstVan(e.team);
    let dubbel = false;
    for (let i = 0; i < lijst.length; i++) {
      const a = lijst[i];
      if (a === e) break;
      if (!a.dood && !a.pad && vakVan(a) === hier) {
        dubbel = true;
        break;
      }
    }
    if (!dubbel) return;
    let naar = k.doelwit && k.def.bereik <= 2 ? plekRond(e, vakVan(k.doelwit), 1) : -1;
    if (naar < 0) naar = plekRond(e, hier, 1);
    if (naar < 0) naar = plekRond(e, hier, 2);
    if (naar < 0) return;
    const pad = zoekPad(e, naar);
    if (!pad || !pad.length) return;
    zetPad(e, pad);
    k.schuif = true;
  }

  // De koning van rood zwerft over de kaart (zwerfStraal). Hij valt aan wie dicht bij
  // zijn burcht komt en gaat terug naar zijn hoofdkasteel zodra er onraad is.
  function koningDenk(e, k, anderen) {
    const thuis = burchten[e.team];
    const r = k.def.thuisBereik || 7;
    const dichtbij = anderen.filter((a) => vastHypot(a.x - thuis.x, a.y - thuis.y) <= r);
    k.doelwit = dichtbij.length ? kiesDoelwit(e, k, dichtbij) : null;
    // Is er onraad? Dan gaat hij terug naar zijn hoofdkasteel: jouw soldaten dichtbij
    // zijn burcht of dichtbij hemzelf, een beschadigde burcht, of hijzelf gewond.
    const zwerfStraal = k.def.zwerfStraal || 0;
    const alarm = k.def.alarmAfstand || 9;
    const bedreigd = thuis.leven < thuis.max || (e.leven < e.levenMax && !bijThuis(e, 4))
      || anderen.some((a) => vastHypot(a.x - thuis.x, a.y - thuis.y) <= alarm || vastHypot(a.x - e.x, a.y - e.y) <= alarm);
    // Een route voor de koning: over de grond, en waar nodig over de muur of het kasteel.
    const knoopVan = () => vakVan(e) + (e.opMuur ? N : 0);
    const padNaar = (knoop) => wegvinder.zoekPadLagen(knoopVan(), knoop, e.team);
    const naarHuis = () => {
      for (const vak of plekkenBij(e, thuis)) {
        if (bezetDoorVriend(vak, e)) continue;
        const pad = padNaar(vak);
        if (pad && pad.length) { zetPad(e, pad); return; }
      }
    };
    // Onraad: hij vlucht naar het dak van zijn hoofdkasteel (via de deur), achter zijn binnenmuren.
    // Daar blijft hij en slaat alleen wie binnen zijn bereik komt (naar Karel: niet buiten te vangen).
    const st = kaart.start[e.team];
    const opDak = e.opMuur && kaart.object[vakVan(e)] === OBJECT.BURCHT;
    const naarDak = () => {
      const tegels = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) tegels.push((st.y + dy) * B + st.x + dx);
      tegels.sort((a, b) => vastHypot((a % B) - e.x, Math.floor(a / B) - e.y) - vastHypot((b % B) - e.x, Math.floor(b / B) - e.y));
      for (const vak of tegels) {
        if (kaart.object[vak] !== OBJECT.BURCHT || bezetDoorVriend(N + vak, e)) continue;
        const pad = padNaar(N + vak);
        if (pad && pad.length) { zetPad(e, pad); return true; }
      }
      return false;
    };
    if (bedreigd) k.schuilTot = stapNr + stappen(25);   // na het gevaar blijft hij nog even binnen
    const schuilt = bedreigd || stapNr < (k.schuilTot || 0);
    if (schuilt && !opDak) {
      k.zwerft = false;
      if (!k.vlucht || !e.pad) {
        k.vlucht = true;
        if (!naarDak()) naarHuis();
      }
      // Onderweg slaat hij alleen terug als iemand hem al raakt (binnen bereik), hij gaat er niet achteraan.
      if (k.doelwit && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k)) k.doelwit = null;
      return;
    }
    if (opDak) {
      k.vlucht = false;
      k.zwerft = false;
      if (schuilt) {
        // Op het dak: alleen slaan wat binnen bereik is
        const binnen = anderen.filter((a) => vastHypot(a.x - e.x, a.y - e.y) <= bereikVan(e, k));
        k.doelwit = binnen.length ? kiesDoelwit(e, k, binnen) : null;
        e.pad = null;
        return;
      }
    }
    k.vlucht = false;
    // Staat hij op een muur en moet hij vechten, dan eerst naar beneden.
    if (e.opMuur && !opDak && k.doelwit && !e.klimt) {
      k.zwerft = false;
      if (!e.pad) naarHuis();
      return;
    }
    if (k.doelwit) {
      if (vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k)) jaag(e, k);
      return;
    }
    if (e.pad) return;
    if (bijThuis(e, 4.5)) k.zwerft = false;
    // Hij zwerft: om de paar seconden een nieuw doel op de kaart, ver van zijn kasteel,
    // om zijn kasteel heen, op zijn eigen muren en soms even terug over zijn binnenplein.
    if (zwerfStraal > 0 && !bedreigd) {
      if (stapNr < (k.rondNa || 0)) return;
      k.rondNa = stapNr + stappen(4 + toeval() * 7);
      if (bijThuis(e, 4.5) || e.opMuur || toeval() < 0.85) {
        const opMuur = toeval() < (e.opMuur ? 0.4 : 0.25);   // af en toe een stuk muur, toren of het dak van zijn kasteel
        for (let poging = 0; poging < 20; poging++) {
          const hoek = toeval() * Math.PI * 2;
          const ver = (opMuur ? 3 : 5) + toeval() * (zwerfStraal - (opMuur ? 3 : 5));
          const x = Math.round(thuis.vx + Math.cos(hoek) * ver);
          const y = Math.round(thuis.vy + Math.sin(hoek) * ver);
          if (x < 2 || y < 2 || x >= B - 2 || y >= H - 2) continue;
          const vak = y * B + x;
          if (opMuur ? !wegvinder.isMuur(x, y, e.team) : (!wegvinder.isVrij(x, y, e.team) || bezetDoorVriend(vak, e))) continue;
          const pad = padNaar(opMuur ? N + vak : vak);
          if (pad && pad.length) { k.zwerft = true; zetPad(e, pad); return; }
        }
      }
    }
    // Thuis loopt hij rond over zijn binnenplein: om de paar seconden een
    // ander plekje vlak bij zijn burcht.
    if (bijThuis(e, 4.5)) {
      if (stapNr < (k.rondNa || 0)) return;
      k.rondNa = stapNr + stappen(4 + toeval() * 5);
      const plekken = [];
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          if (ring < 2) continue;
          const x = thuis.vx + dx;
          const y = thuis.vy + dy;
          const vak = y * B + x;
          if (!wegvinder.isVrij(x, y, e.team) || bezetDoorVriend(vak, e) || vak === vakVan(e)) continue;
          if (!wegvinder.verbonden(vakVan(e), vak, e.team)) continue;
          plekken.push(vak);
        }
      }
      if (!plekken.length) return;
      const pad = zoekPad(e, plekken[Math.floor(toeval() * plekken.length)]);
      if (pad) zetPad(e, pad);
      return;
    }
    naarHuis();
  }

  // Een lijfwacht blijft vlak bij de heer en slaat toe wie dichtbij komt; is de heer gevallen,
  // dan verdedigt hij de burcht zoals de heer dat deed.
  // De lijfwacht van Karel (proloog): elke man heeft een vaste post rond de koning. Hij vecht alleen
  // met wie binnen 2,5 tegels van zijn post komt en loopt daarna terug naar zijn post.
  let lijfwachtLos = false;   // proloog: zodra Karel zelf aanvalt, vecht zijn hele lijfwacht vrij
  function karelWachtDenk(e, k, anderen) {
    const post = e.karelWacht !== undefined ? e.karelWacht : e.post;   // lijfwacht van Karel, of een soldaat met een vaste post (proloog)
    // Lijfwacht (niet Karel zelf) zolang Karel niet vecht: blijft staan, slaat alleen wie binnen zijn bereik staat
    if (e.karelWacht !== undefined && !(k.def && k.def.koning) && !lijfwachtLos) {
      k.wraak = null;
      k.bevel = null;
      const bereik = bereikVan(e, k);
      const naast = anderen.filter((a) => vastHypot(a.x - e.x, a.y - e.y) <= bereik + 0.2);
      k.doelwit = naast.length ? kiesDoelwit(e, k, naast) : null;
      if (e.pad) e.pad = null;
      if (!k.doelwit) zetHouding(e, null);
      return;
    }
    const px = (post % B) + 0.5;
    const py = Math.floor(post / B) + 0.5;
    // Geen wraak en geen bevelen: hij laat zich niet weglokken van zijn post (naar Karel)
    k.wraak = null;
    k.bevel = null;
    const vanPost = vastHypot(px - e.x, py - e.y);
    // Hold (0.121.0): een schutter schiet ook verder, zo ver als hij reikt (wel zonder van zijn post te lopen)
    const straal = e.houdt ? Math.max(2.5, bereikVan(e, k) + 0.2) : 2.5;
    const dichtbij = anderen.filter((a) => vastHypot(a.x - px, a.y - py) <= straal);
    k.doelwit = dichtbij.length && vanPost <= 3 ? kiesDoelwit(e, k, dichtbij) : null;
    if (k.doelwit && vastHypot(k.doelwit.x - px, k.doelwit.y - py) > Math.max(3, straal)) k.doelwit = null;
    if (k.doelwit && e.houdt && bereikVan(e, k) > 2 && (vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k) || !kanRaken(e, k, k.doelwit))) k.doelwit = null;   // een schutter loopt er niet naartoe
    if (k.doelwit) {
      e.karelTerug = false;
      if (k.def && k.def.koning && e.karelWacht !== undefined) lijfwachtLos = true;   // Karel valt aan: de lijfwacht gaat los
      if (vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k)) jaag(e, k);
      return;
    }
    if (vanPost <= 0.7) { if (e.pad) e.pad = null; e.karelTerug = false; zetHouding(e, null); return; }
    // Terug naar de post; een lopende achtervolging eerst afbreken
    if (!e.karelTerug) { e.pad = null; e.karelTerug = true; }
    if (!e.pad) { const pad = zoekPad(e, post); if (pad) zetPad(e, pad); }
  }

  function lijfwachtDenk(e, k, anderen) {
    const heer = roodKoning && !roodKoning.dood ? roodKoning : null;
    const thuis = burchten[e.team];
    const midden = heer || thuis;
    const r = 7;
    const dichtbij = anderen.filter((a) => vastHypot(a.x - midden.x, a.y - midden.y) <= r);
    k.doelwit = dichtbij.length ? kiesDoelwit(e, k, dichtbij) : null;
    if (k.doelwit) {
      if (vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k)) jaag(e, k);
      return;
    }
    if (!heer) return;
    const afstandHeer = vastHypot(heer.x - e.x, heer.y - e.y);
    if (afstandHeer <= 2.2 || (e.pad && afstandHeer <= 5)) return;   // is hij ver weg, dan een nieuwe route, ook onderweg
    const hx = Math.floor(heer.x);
    const hy = Math.floor(heer.y);
    let best = -1;
    let bestD = Infinity;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 1) continue;
        const vak = (hy + dy) * B + hx + dx;
        if (!wegvinder.isVrij(hx + dx, hy + dy, e.team) || bezetDoorVriend(vak, e) || vak === vakVan(roodKoning)) continue;
        if (!wegvinder.verbonden(vakVan(e), vak, e.team)) continue;
        const d = vastHypot(hx + dx + 0.5 - e.x, hy + dy + 0.5 - e.y);
        if (d < bestD) { bestD = d; best = vak; }
      }
    }
    if (best < 0) return;
    const pad = zoekPad(e, best);
    if (pad) zetPad(e, pad);
  }

  // Jouw koning gaat bij gevaar altijd naar het dak van je hoofdkasteel (net als de koning van rood):
  // zodra er een aanvaller dichtbij je kasteel of dichtbij hemzelf is. Daar slaat hij alleen wat binnen
  // zijn bereik komt. Is het gevaar weg, dan blijft hij nog even binnen.
  function spelerKoningDenk(e, k, anderen) {
    if (R.proloog) return false;
    // 0.228.0: heeft de speler de koning een opdracht gegeven (aanvallen, bouwwerk beuken, klimmen, ladder),
    // dan voert hij die uit en vlucht hij niet. Alleen zonder opdracht is vluchten zijn eerste actie.
    if (k.bevel || k.bouwBevel || k.ladder >= 0 || k.klim >= 0 || k.gracht) { k.vlucht = false; return false; }
    const thuis = burchten[e.team];   // E3: ook de koning van je tegenspeler (duel)
    const alarm = k.def.alarmAfstand || 9;
    const bedreigd = anderen.some((a) => !a.dood && (vastHypot(a.x - thuis.x, a.y - thuis.y) <= alarm || vastHypot(a.x - e.x, a.y - e.y) <= alarm));
    if (bedreigd) k.schuilTot = stapNr + stappen(15);
    if (!bedreigd && stapNr >= (k.schuilTot || 0)) return false;
    const opDak = e.opMuur && kaart.object[vakVan(e)] === OBJECT.BURCHT;
    if (opDak) {
      k.vlucht = false;
      const binnen = anderen.filter((a) => !a.dood && vastHypot(a.x - e.x, a.y - e.y) <= bereikVan(e, k) && kanRaken(e, k, a));
      k.doelwit = binnen.length ? kiesDoelwit(e, k, binnen) : null;
      if (!e.klimt) e.pad = null;
      return true;
    }
    if (!k.vlucht || !e.pad) {
      k.vlucht = true;
      const st = kaart.start[e.team];
      const tegels = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) tegels.push((st.y + dy) * B + st.x + dx);
      tegels.sort((a, b) => vastHypot((a % B) - e.x, Math.floor(a / B) - e.y) - vastHypot((b % B) - e.x, Math.floor(b / B) - e.y));
      const van = vakVan(e) + (e.opMuur ? N : 0);
      for (const vak of tegels) {
        if (kaart.object[vak] !== OBJECT.BURCHT || bezetDoorVriend(N + vak, e)) continue;
        const pad = wegvinder.zoekPadLagen(van, N + vak, e.team);
        if (pad && pad.length) { zetPad(e, pad); break; }
      }
    }
    // Onderweg slaat hij alleen terug als iemand hem al raakt.
    k.doelwit = null;
    return true;
  }

  // --- Eén krijger, één rekenstap -----------------------------------------------------------
  // --- Ingenieur en trebuchet (level 6) ----------------------------------------------------
  // Een ingenieur bouwt op een vrij vak een trebuchet en blijft er naast staan om hem te bedienen.
  // De trebuchet staat daarna vast: hij schiet alleen op bouwwerken, tussen minBereik en bereik
  // tegels ver, en alleen zolang er een levende ingenieur van zijn team bij staat.
  const STAAND_MAX = () => R.trebuchetMax || 2;
  const staandVan = (a) => !a.dood && a.krijg && a.krijg.def.staand;
  const aantalStaand = (team) => (team === SPELER ? spelers() : roden()).filter(staandVan).length;
  const staandOp = (vak) => [...spelers(), ...roden()].some((a) => staandVan(a) && vakVan(a) === vak);
  // Een ballista (geschut) staat op een stuk muur of toren van de speler, en schiet op soldaten en belegeringsmachines.
  const geschutVan = (a) => !a.dood && a.krijg && a.krijg.def.geschut;
  const lijstTeam = (team) => (team === SPELER ? spelers() : roden());
  const aantalGeschut = (team) => lijstTeam(team).filter((a) => geschutVan(a) && !a.krijg.def.mortier).length;
  // Mortar (Store, 0.182.0): ook geschut, maar op de grond en met een eigen maximum.
  const aantalMortier = (team) => lijstTeam(team).filter((a) => geschutVan(a) && a.krijg.def.mortier).length;
  const MORTIER_MAX = () => (soorten.mortier && soorten.mortier.maxPerLeger) || 2;
  const geschutOpGrond = (vak) => [...spelers(), ...roden()].some((a) => geschutVan(a) && !a.opMuur && vakVan(a) === vak);
  const geschutOp = (vak) => [...spelers(), ...roden()].some((a) => geschutVan(a) && vakVan(a) === vak);
  const GESCHUT_MAX = () => R.ballistaMax || 4;
  const binnenBereik = (e, k, b) => {
    const was = k.bouw;
    k.bouw = b;
    const r = bijBouw(e, k);
    k.bouw = was;
    return r;
  };
  // Hoeveel ingenieurs hem bedienen (of ernaartoe lopen).
  const bedienerAantal = (t) => {
    const eigen = t.team === SPELER ? spelers() : roden();
    let n = 0;
    for (const a of eigen) {
      if (a.dood || a === t || !(a.soldaat || a.vijand)) continue;
      const ka = a.krijg;
      if (ka && ka.def.bouwt && ka.ing && ka.ing.treb === t) n++;
    }
    return n;
  };
  // Bediend wordt hij door de ingenieurs die aan hem gekoppeld zijn (ze bouwden hem, en je maakte ze niet los).
  const heeftBediener = (e) => {
    const eigen = e.team === SPELER ? spelers() : roden();
    for (const a of eigen) {
      if (a.dood || a === e || !(a.soldaat || a.vijand)) continue;
      const ka = krijgVan(a);
      if (ka.def.bouwt && ka.ing && ka.ing.treb === e) return true;
    }
    return false;
  };
  // Het beste bouwwerk van de tegenstander om te raken: eerst muren en torens, dan de rest, het kasteel als laatste.
  function kiesStaandDoel(e, k) {
    const min = k.def.minBereik || 0;
    const max = k.def.bereik - 1;
    const eigVijand = e.team === SPELER ? ROOD : SPELER + 1;
    const vijandBurcht = e.team === SPELER ? rood : burcht;
    const w = Math.ceil(max);
    const mx = Math.floor(e.x);
    const my = Math.floor(e.y);
    let beste = null;
    let rang = Infinity;
    const probeer = (b, extra) => {
      if (!staatNog(b)) return;
      const ver = vastHypot(Math.max(0, Math.abs(e.x - b.x) - b.straal), Math.max(0, Math.abs(e.y - b.y) - b.straal));
      if (ver < min || ver > max) return;
      if (ver + extra < rang) {
        rang = ver + extra;
        beste = b;
      }
    };
    for (let dy = -w; dy <= w; dy++) {
      for (let dx = -w; dx <= w; dx++) {
        const nx = mx + dx;
        const ny = my + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const vak = ny * B + nx;
        if (kaart.eigenaar[vak] !== eigVijand || inBurcht(vak, vijandBurcht)) continue;
        const soort = kaart.object[vak];
        const eerst = SPERWERK.has(soort);
        if (!eerst && !ANDERWERK.has(soort)) continue;
        probeer(bouwDoel(vak), eerst ? 0 : 1000);
      }
    }
    if (vijandBurcht.leven > 0) probeer(vijandBurcht.doel, 2000);
    return beste;
  }
  function staandDenk(e, k) {
    if (e.pad) zetPad(e, null);
    k.doelwit = null;
    k.bevel = null;
    if (!heeftBediener(e)) {
      k.bouw = null;
      k.bouwBevel = null;
      zetHouding(e, null);
      return;
    }
    if (k.bouwBevel && staatNog(k.bouwBevel) && binnenBereik(e, k, k.bouwBevel)) {
      k.bouw = k.bouwBevel;
      return;
    }
    k.bouwBevel = null;
    if (k.bouw && staatNog(k.bouw) && binnenBereik(e, k, k.bouw)) return;
    k.bouw = kiesStaandDoel(e, k);
  }
  // Een plek voor een trebuchet van rood: dicht bij de ingenieur, vrij, bereikbaar, en met een bouwwerk van jou
  // op de goede afstand (niet te dicht: de dode zone, niet te ver).
  function kiesTrebuchetPlek(e, k) {
    const treb = soorten[k.def.bouwt];
    const min = treb.minBereik + 1;
    const max = treb.bereik - 2;
    const w = Math.ceil(treb.bereik) + 8;
    const mx = Math.floor(e.x);
    const my = Math.floor(e.y);
    const doelen = [];
    for (let dy = -w; dy <= w; dy++) {
      for (let dx = -w; dx <= w; dx++) {
        const nx = mx + dx;
        const ny = my + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const vak = ny * B + nx;
        if (kaart.eigenaar[vak] !== SPELER + 1 || inBurcht(vak, burcht)) continue;
        const soort = kaart.object[vak];
        if (SPERWERK.has(soort) || ANDERWERK.has(soort)) doelen.push(bouwDoel(vak));
      }
    }
    if (burcht.leven > 0) doelen.push(burchtDoel);
    if (!doelen.length) return null;
    const kandidaten = [];
    const r = 8;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = mx + dx;
        const ny = my + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const vak = ny * B + nx;
        if (!vrijVoor(vak, VIJAND) || staandOp(vak) || bezetDoorVriend(vak, e)) continue;
        const x = nx + 0.5;
        const y = ny + 0.5;
        let n = 0;
        for (const d of doelen) {
          const ver = vastHypot(Math.max(0, Math.abs(x - d.x) - d.straal), Math.max(0, Math.abs(y - d.y) - d.straal));
          if (ver >= min && ver <= max) n++;
        }
        if (n) kandidaten.push({ vak, rang: vastHypot(x - e.x, y - e.y) - Math.min(n, 6) * 0.5 });
      }
    }
    kandidaten.sort((p, q) => p.rang - q.rang);
    for (const c of kandidaten.slice(0, 4)) {
      const sta = plekRond(e, c.vak, 1);
      if (sta >= 0 && zoekPad(e, sta)) return { vak: c.vak, sta, fase: 'loop', tot: 0, treb: null };
    }
    return null;
  }
  // Een trebuchet bouwen doen twee ingenieurs samen: allebei lopen naar de plek (elk naast het vak),
  // en pas als ze er allebei zijn begint het hameren. Valt er eentje uit of krijgt hij een ander bevel,
  // dan stopt de bouw en krijgt de speler de grondstoffen terug. Daarna blijft er een naast de trebuchet
  // staan om hem te bedienen; de ander is weer vrij.
  const projecten = [];
  const lidGeldig = (l, p) => !l.dood && krijgVan(l).ing && krijgVan(l).ing.proj === p;
  function stopProject(p, melding = true) {
    if (p.klaar || p.gestopt) return;
    p.gestopt = true;
    for (const l of p.leden) {
      const kl = l.krijg;
      if (kl && kl.ing && kl.ing.proj === p) {
        kl.ing = null;
        if (!l.dood) zetHouding(l, null);
      }
    }
    if (p.team === SPELER || (tegenLeger && p.team === VIJAND && p.kosten)) {   // E5: in een duel krijgt de gast zijn kosten ook terug
      opTerug(p.kosten, p.team);
      if (melding) opMelding(`The ${((soorten[p.soort] && soorten[p.soort].naam) || 'trebuchet').toLowerCase()} could not be built. Your wood and stone are returned.`, p.team);
    }
  }
  function projectenStap() {
    for (let i = projecten.length - 1; i >= 0; i--) {
      const p = projecten[i];
      if (p.klaar || p.gestopt) {
        projecten.splice(i, 1);
        continue;
      }
      if (!p.leden.every((l) => lidGeldig(l, p))) {
        stopProject(p);
        projecten.splice(i, 1);
      }
    }
  }
  function nieuwProject(team, vak, leden, kosten, soort = null, muur = false) {
    const p = { team, vak, leden, kosten, tot: 0, treb: null, klaar: false, gestopt: false, soort: soort || krijgVan(leden[0]).def.bouwt, muur };
    const gebruikt = [];
    for (const l of leden) {
      const kl = krijgVan(l);
      // Op de muur bouwt hij op zijn eigen plek. Op de grond staan de ingenieurs achter de trebuchet: van de vijand af.
      const vijandVak = burchten[1 - team].vak;
      const sta = muur ? vak : plekRond(l, vak, 1, false, gebruikt, false, { x: (vijandVak % B) + 0.5, y: Math.floor(vijandVak / B) + 0.5 });
      if (sta < 0) return null;
      gebruikt.push(sta);
      l.__sta = sta;
    }
    for (const l of leden) {
      const kl = krijgVan(l);
      kl.ing = { proj: p, vak, sta: l.__sta, fase: 'loop', muur, wachtTot: muur ? stapNr + stappen(45) : 0 };
      delete l.__sta;
      kl.denk = 1;
      kl.doelwit = null;
      kl.bevel = null;
      kl.bouw = null;
      kl.bouwBevel = null;
      kl.ladder = -1;
      if (l.soldaat) l.soldaat.doel = -1;
      if (l.pad) zetPad(l, null);
    }
    projecten.push(p);
    return p;
  }
  // Voor rood: een maat voor de ingenieur, vrij en niet te ver weg.
  function vindMaat(e, k) {
    const eigen = e.team === SPELER ? spelers() : roden();
    let beste = null;
    let min = 14;
    for (const a of eigen) {
      if (a === e || a.dood || !(a.soldaat || a.vijand)) continue;
      const ka = krijgVan(a);
      if (!ka.def.bouwt) continue;
      if (ka.ing || a.garnizoen || (ka.tak && ka.tak.verzamel >= 0)) continue;
      const d = verVan(e, vakVan(a));
      if (d < min) {
        min = d;
        beste = a;
      }
    }
    return beste;
  }
  // Geeft true als de ingenieur hiermee bezig is (dan doet hij verder niets), false als hij gewoon meedoet.
  function ingenieurDenk(e, k) {
    let ing = k.ing;
    if (!ing && isBot(e) && !(k.tak && k.tak.verzamel >= 0) && !e.garnizoen && aantalStaand(VIJAND) < STAAND_MAX() && stapNr >= (k.ingZoek || 0)) {
      k.ingZoek = stapNr + stappen(2);
      const maat = vindMaat(e, k);
      const plek = maat ? kiesTrebuchetPlek(e, k) : null;
      if (plek && maat) {
        const p = nieuwProject(VIJAND, plek.vak, [e, maat], null);
        ing = k.ing;
        if (!p) ing = null;
      }
    }
    if (!ing) return false;
    if (ing.bemanning) {
      // Op weg naar een trebuchet zonder bedieners: aangekomen, dan bedient hij hem mee.
      if (!ing.treb || ing.treb.dood || (ing.treb.krijg && ing.treb.krijg.stil)) { k.ing = null; if (e.pad) zetPad(e, null); return false; }
      if (ing.fase === 'loop') {
        if (verVan(e, ing.sta) <= 0.9) {
          ing.fase = 'bedien';
          if (e.pad) zetPad(e, null);
        } else {
          if (!e.pad) {
            const pad = zoekPad(e, ing.sta);
            if (!pad) { k.ing = null; return false; }
            zetPad(e, pad);
          }
          return true;
        }
      }
    }
    const p = ing.proj;
    k.doelwit = null;
    k.bouw = null;
    k.bevel = null;
    if (ing.fase === 'loop' && ing.muur) {
      // Naar de muur: het pad is gezet door leger.naarMuur; hij is er als hij op dat stuk muur staat.
      if (e.opMuur && !e.klimt && !e.pad && vakVan(e) === ing.sta) ing.fase = 'wacht';
      else {
        if (!e.pad && !e.klimt && !legerVan(e).naarMuur(e, ing.sta)) { stopProject(p); return false; }
        if (stapNr > ing.wachtTot) { stopProject(p); return false; }
        return true;
      }
    }
    if (ing.fase === 'loop') {
      if (verVan(e, ing.sta) <= 0.9) {
        ing.fase = 'wacht';
        if (e.pad) zetPad(e, null);
      } else {
        if (!e.pad) {
          const pad = zoekPad(e, ing.sta);
          if (!pad) {
            stopProject(p);
            return false;
          }
          zetPad(e, pad);
        }
        return true;
      }
    }
    if (ing.fase === 'wacht') {
      kijkNaar(e, (ing.vak % B) + 0.5, Math.floor(ing.vak / B) + 0.5);
      const allebei = p.leden.every((l) => krijgVan(l).ing && krijgVan(l).ing.fase !== 'loop' && krijgVan(l).ing.fase !== undefined && verVan(l, krijgVan(l).ing.sta) <= 1.2);
      if (!allebei) return true;
      if (!p.tot) p.tot = stapNr + stappen(k.def.bouwTijd || 20);
      ing.fase = 'bouw';
    }
    if (ing.fase === 'bouw') {
      kijkNaar(e, (ing.vak % B) + 0.5, Math.floor(ing.vak / B) + 0.5);
      zetHouding(e, 'sla');
      if (!p.tot || stapNr < p.tot) return true;
      zetHouding(e, null);
      if (!p.treb) {
        if (p.klaar) return true;
        const mortier = p.soort === 'mortier';
        if (p.muur ? (geschutOp(ing.vak) || aantalGeschut(e.team) >= GESCHUT_MAX()) : mortier ? (!vrijVoor(ing.vak, e.team) || staandOp(ing.vak) || geschutOpGrond(ing.vak) || aantalMortier(e.team) >= MORTIER_MAX()) : (!vrijVoor(ing.vak, e.team) || staandOp(ing.vak) || aantalStaand(e.team) >= STAAND_MAX())) {
          stopProject(p);
          return false;
        }
        p.treb = p.muur ? legerVan(e).zetOp(p.soort, ing.vak, true) : !isBot(e) ? legerVan(e).zetOp(p.soort, ing.vak) : maakVijand(p.soort, ing.vak);
        p.klaar = true;
        opMelding(mortier ? 'Your mortar is ready. It lobs stones over walls onto the soldiers behind them, as long as its engineer stays with it.' : p.muur ? 'Your ballista is ready. It fires giant bolts at soldiers and siege machines, as long as its engineer stays with it.' : !isBot(e) ? 'Your trebuchet is ready. It stands fast and hits walls and towers from far away.' : (tegenLeger ? 'The enemy engineers have raised a trebuchet! Kill both engineers and it falls silent.' : 'The duke\'s engineers have raised a trebuchet! Kill both engineers and it falls silent.'), isBot(e) ? SPELER : e.team);
        if (tegenLeger && !isBot(e) && !p.muur && !mortier) opMelding('The enemy engineers have raised a trebuchet! Kill both engineers and it falls silent.', 1 - e.team);   // duel: de ander hoort het ook
      }
      ing.treb = p.treb;
      // Allebei blijven ze bij de trebuchet en bedienen hem samen.
      ing.fase = 'bedien';
      return true;
    }
    // bedienen: hij blijft naast zijn trebuchet staan en draait aan de windas zodra die schiet
    const t = ing.treb;
    if (!t || t.dood || vastHypot(e.x - t.x, e.y - t.y) > 4) {
      zetHouding(e, null);
      k.ing = null;
      return false;
    }
    kijkNaar(e, t.x, t.y);
    const kt = t.krijg;
    // Wat ze doen (0.81.1), gelijk met de arm in de tekenlaag (10 stappen per seconde):
    //   1,8 tot 5,8 s na het schot: samen aan de windas draaien tot de arm weer beneden is;
    //   daarna, met een doel: een nieuwe steen in de slinger leggen (rustiger tempo);
    //   zonder doel: af en toe onderhoud (een paar tikken met de hamer), daartussen even rondkijken.
    const sinds = kt && kt.schotStap !== undefined ? stapNr - kt.schotStap : Infinity;
    const wie = (Math.floor(e.x) + Math.floor(e.y)) % 2;   // de twee ingenieurs werken niet precies tegelijk
    let werk = false;
    let tempo = 4;
    if (sinds >= 18 && sinds < 58) werk = true;
    else if (kt && kt.bouw && heeftBediener(t)) { werk = true; tempo = 7; }
    else {
      const ronde = (stapNr + wie * 37) % 90;
      werk = ronde < 22;
      tempo = 5;
      if (!werk && ronde % 30 === 0) kijkNaar(e, e.x + (wie ? 1 : -1), e.y);
    }
    zetHouding(e, werk ? 'sla' : null);
    if (werk) e.pose = Math.floor((stapNr + wie * 2) / tempo) % 2;
    return true;
  }
  // Een ingenieur die nog vrij is: niet bezig met een bouw en niet aan een trebuchet gekoppeld.
  const vrijeIngenieur = (e) => !e.dood && (e.soldaat || e.vijand) && krijgVan(e).def.bouwt && !krijgVan(e).ing;
  // Het bevel van de speler: een of twee gekozen ingenieurs bouwen op dit vak; is er maar een gekozen, dan helpt de
  // dichtstbijzijnde andere vrije ingenieur van je leger vanzelf mee.
  // 0: kan niet op dit vak, -1: maximum bereikt, -2: er zijn geen twee vrije ingenieurs.
  // Door de speler gekozen ingenieurs op een eigen trebuchet zetten (tik op de trebuchet). Max 2 bedieners per trebuchet.
  function bemanTrebuchet(lijst, vak) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;   // E5: ook de gast in een duel (team 1)
    const t = lijstVan(T).find((a) => staandVan(a) && vakVan(a) === vak);
    if (!t || t.team !== T || t.dood || (t.krijg && t.krijg.stil)) return -1;
    let vrij = 2 - bedienerAantal(t);
    if (vrij <= 0) return -2;
    let n = 0;
    for (const e of lijst) {
      if (vrij <= 0) break;
      const k = e.krijg;
      if (!k || !k.def || !k.def.bouwt || e.team !== T || e.dood || e.opMuur || e.klimt) continue;
      if (k.ing && k.ing.treb === t) continue;
      const vijandVak = burchten[1 - T].vak;
      const sta = plekRond(e, vakVan(t), 1, false, [], false, { x: (vijandVak % B) + 0.5, y: Math.floor(vijandVak / B) + 0.5 });
      if (sta < 0) continue;
      k.ing = { treb: t, vak: vakVan(t), sta, fase: 'loop', muur: false, wachtTot: 0, bemanning: true };
      k.denk = 1; k.doelwit = null; k.bevel = null; k.bouw = null; k.bouwBevel = null;
      if (e.pad) zetPad(e, null);
      if (e.soldaat) e.soldaat.doel = -1;
      n++; vrij--;
    }
    return n;
  }

  function bouwTrebuchet(lijst, vak, kosten = null) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;
    const gekozen = lijst.filter(vrijeIngenieur);
    if (vak < 0 || vak >= N || !vrijVoor(vak, T) || staandOp(vak)) return gekozen.length ? 0 : -2;
    if (aantalStaand(T) + projecten.filter((p) => p.team === T && !p.klaar && !p.gestopt).length >= STAAND_MAX()) return -1;   // het maximum is bereikt
    gekozen.sort((p, q) => verVan(p, vak) - verVan(q, vak));
    const leden = gekozen.slice(0, 2);
    if (leden.length < 2) {
      const rest = lijstVan(T).filter((e) => !leden.includes(e) && vrijeIngenieur(e) && (e.eigenaar || 1) === (leden[0] ? leden[0].eigenaar || 1 : 1)).sort((p, q) => verVan(p, vak) - verVan(q, vak));
      leden.push(...rest.slice(0, 2 - leden.length));
    }
    if (leden.length < 2) return -2;
    return nieuwProject(T, vak, leden, kosten) ? 1 : 0;
  }
  // Mortar (Store, 0.182.0): een ingenieur bouwt hem alleen, op een vrij vak op de grond. 1 gelukt, 0 kan hier niet,
  // -1 maximum bereikt, -2 geen vrije ingenieur.
  const mortierPlekOk = (vak, team = SPELER) => vak >= 0 && vak < N && vrijVoor(vak, team) && !staandOp(vak) && !geschutOpGrond(vak);   // 0.185.0: team (duelgast)
  function bouwMortier(lijst, vak, kosten = null) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;
    if (!mortierPlekOk(vak, T)) return 0;
    const vrij = lijst.filter(vrijeIngenieur);
    if (!vrij.length) return -2;
    if (aantalMortier(T) + projecten.filter((p) => p.team === T && p.soort === 'mortier' && !p.klaar && !p.gestopt).length >= MORTIER_MAX()) return -1;
    vrij.sort((p, q) => verVan(p, vak) - verVan(q, vak));
    return nieuwProject(T, vak, [vrij[0]], kosten, 'mortier', false) ? 1 : 0;
  }
  // Een ballista bouwt een ingenieur alleen, op een stuk muur of toren van jou. Staat hij daar nog niet, dan loopt hij erheen
  // (hij klimt via een open poort of trap, net als je soldaten). Ook weer: 1 gelukt, 0 kan hier niet, -1 maximum bereikt,
  // -2 geen vrije ingenieur, -3 hij kan er niet komen.
  function bouwBallista(lijst, vak, kosten = null) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;
    if (vak < 0 || vak >= N || !wegvinder.isMuur(vak % B, Math.floor(vak / B), T) || geschutOp(vak)) return 0;
    const vrij = lijst.filter(vrijeIngenieur);
    if (!vrij.length) return -2;
    if (aantalGeschut(T) + projecten.filter((p) => p.team === T && p.muur && !p.klaar && !p.gestopt).length >= GESCHUT_MAX()) return -1;
    vrij.sort((p, q) => (q.opMuur && vakVan(q) === vak) - (p.opMuur && vakVan(p) === vak) || verVan(p, vak) - verVan(q, vak));
    const e = vrij[0];
    const p = nieuwProject(T, vak, [e], kosten, 'ballista', true);
    if (!p) return 0;
    const er = e.opMuur && vakVan(e) === vak;
    if (!er && !legerVan(e).naarMuur(e, vak)) {
      // Niet bereikbaar: het project weer ongedaan maken, zonder terugbetaling (er is nog niet betaald).
      p.gestopt = true;
      const ke = krijgVan(e);
      ke.ing = null;
      projecten.splice(projecten.indexOf(p), 1);
      return -3;
    }
    return 1;
  }
  // De ingenieurs van een gekozen trebuchet weer losmaken: ze lopen vrij rond en de trebuchet zwijgt.
  // Eerste keer: de bedieners worden losgemaakt en de trebuchet blijft stil (geen ingenieur neemt hem nog over).
  // Is hij al stil en heeft hij geen bedieners, dan wordt hij afgebroken: dat geeft true terug in sloop.
  function ontkoppel(lijst) {
    let n = 0;
    let sloop = 0;
    for (const t of [...lijst]) {
      if (t.dood || !(staandVan(t) || geschutVan(t))) continue;
      const kt = t.krijg;
      if (staandVan(t) && kt && kt.stil && bedienerAantal(t) === 0) {
        legerVan(t).sneuvel(t);
        sloop++;
        continue;
      }
      for (const a of lijstVan(t.team)) {
        const ka = a.krijg;
        if (a.dood || !ka || !ka.ing || ka.ing.treb !== t) continue;
        ka.ing = null;
        zetHouding(a, null);
        n++;
      }
      if (kt) { kt.bouw = null; kt.bouwBevel = null; if (staandVan(t)) kt.stil = true; zetHouding(t, null); }
    }
    return { n, sloop };
  }
  // Voor de bereikring bij het plaatsen: welke bouwwerken van rood kan een trebuchet op dit vak raken?
  function trebuchetDoelen(px, py, team = SPELER) {   // E5: team = wie bouwt (duel: de gast is team 1)
    const zijn = burchten[1 - team];
    const def = soorten.trebuchet;
    const min = def.minBereik || 0;
    const max = def.bereik - 1;
    const x0 = px + 0.5;
    const y0 = py + 0.5;
    const w = Math.ceil(max) + 1;
    const uit = [];
    const probeer = (b) => {
      if (!staatNog(b)) return;
      const ver = vastHypot(Math.max(0, Math.abs(x0 - b.x) - b.straal), Math.max(0, Math.abs(y0 - b.y) - b.straal));
      if (ver >= min && ver <= max) uit.push({ x: Math.floor(b.x), y: Math.floor(b.y), burcht: !!b.burcht });
    };
    for (let dy = -w; dy <= w; dy++) {
      for (let dx = -w; dx <= w; dx++) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const vak = ny * B + nx;
        if (kaart.eigenaar[vak] !== (team === SPELER ? ROOD : SPELER + 1) || inBurcht(vak, zijn)) continue;
        const soort = kaart.object[vak];
        if (SPERWERK.has(soort) || ANDERWERK.has(soort)) probeer(bouwDoel(vak));
      }
    }
    if (zijn.leven > 0) probeer(zijn.doel);
    return uit;
  }
  const trebuchetStand = (team = SPELER) => ({ n: aantalStaand(team), max: STAAND_MAX() });

  function denk(e, k, anderen) {
    // Verslagen maar niet dood (Rutger, js/golven.js): hij vecht niet meer.
    if (e.verslagen) { k.doelwit = null; k.bevel = null; if (e.pad) zetPad(e, null); return; }
    if (k.def.geschut && !e.torenPost && !heeftBediener(e)) {
      // Een ballista schiet alleen zolang zijn ingenieur erbij is.
      k.doelwit = null;
      k.bevel = null;
      if (e.pad) zetPad(e, null);
      zetHouding(e, null);
      return;
    }
    if (k.def.staand) {
      staandDenk(e, k);
      return;
    }
    if (k.def.bouwt && ingenieurDenk(e, k)) {
      schuifOp(e, k);
      return;
    }
    if (e.lijfwacht && isBot(e)) {
      lijfwachtDenk(e, k, anderen);
      schuifOp(e, k);
      return;
    }
    if (e.torenPost && isBot(e)) {
      // Een schutter of ballista op een rode toren: nooit lopen, alleen raken wat binnen bereik komt.
      k.bevel = null;
      if (e.pad) zetPad(e, null);
      const bereik = bereikVan(e, k);
      const binnen = anderen.filter((a) => vastHypot(a.x - e.x, a.y - e.y) <= bereik + 0.2);
      k.doelwit = binnen.length ? kiesDoelwit(e, k, binnen) : null;
      if (!k.doelwit) zetHouding(e, null);
      return;
    }
    if (e.garnizoen && isBot(e)) {
      garnizoenDenk(e, k, anderen);
      schuifOp(e, k);
      return;
    }
    if (e.koning && isBot(e)) {
      koningDenk(e, k, anderen);
      schuifOp(e, k);
      return;
    }
    // Vaste post (proloog: kruisboogschutters op de binnenmuur): nooit lopen, alleen raken wat binnen bereik is
    if (e.team === SPELER && e.vastePost) {
      k.wraak = null;
      k.bevel = null;
      const bereik = bereikVan(e, k);
      const binnen = anderen.filter((a) => vastHypot(a.x - e.x, a.y - e.y) <= bereik + 0.2);
      k.doelwit = binnen.length ? kiesDoelwit(e, k, binnen) : null;
      if (e.pad) e.pad = null;
      if (!k.doelwit) zetHouding(e, null);
      return;
    }
    // Lijfwacht van Karel die los is (Karel vecht zelf): gewone soldatenlogica, ze gaan vechten
    const losWacht = e.karelWacht !== undefined && lijfwachtLos && !(k.def && k.def.koning);
    if (e.team === SPELER && !losWacht && (e.karelWacht !== undefined || (e.post !== undefined && !e.opMuur))) {
      karelWachtDenk(e, k, anderen);
      schuifOp(e, k);
      return;
    }
    if (!isBot(e) && koningSleutel && k.def.koning && spelerKoningDenk(e, k, anderen)) {
      schuifOp(e, k);
      return;
    }
    if (isBot(e) && k.tak && k.tak.terug) {
      terugStap(e, k, k.tak);
      schuifOp(e, k);
      return;
    }
    k.doelwit = kiesDoelwit(e, k, anderen);
    // Tijdens verzamelen en opmars jaagt rood niemand ver na: hij blijft bij zijn leger.
    if (k.doelwit && isBot(e) && k.tak && (k.tak.mars || k.tak.verzamel >= 0) && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > Math.max(bereikVan(e, k), 1.5) + 1.5) k.doelwit = null;
    // Een uitvaller jaagt niemand verder dan 12 tegels van zijn plek achter de muur.
    if (k.doelwit && isBot(e) && k.tak && k.tak.uitval >= 0) {
      const hx = k.tak.uitval % B + 0.5, hy = Math.floor(k.tak.uitval / B) + 0.5;
      if (vastHypot(k.doelwit.x - hx, k.doelwit.y - hy) > 12) k.doelwit = null;
    }
    // Koningsjager (veldheer): na de opmars rent hij naar jouw koning zodra daar een weg is
    // (bres, open poort, ladder). Elke 2 seconden kijkt hij opnieuw.
    if (isBot(e) && k.tak && k.tak.jager && !k.tak.mars && !(k.tak.verzamel >= 0) && !k.tak.rem && !k.tak.terug && koningSleutel) {
      const ks = koningVan(SPELER);
      if (ks && !ks.dood) {
        if (k.jaagtKoning && k.doelwit !== ks && stapNr < (k.jagerKijk || 0)) k.doelwit = ks;
        else if (stapNr >= (k.jagerKijk || 0)) {
          k.jagerKijk = stapNr + 20;
          const oud = k.doelwit;
          k.doelwit = ks;
          jaag(e, k);
          k.jaagtKoning = k.doelwit === ks && !!e.pad;
          if (k.jaagtKoning) { if (veld) veld.jagerDoor(e); } else k.doelwit = oud;
        }
      } else k.jaagtKoning = false;
    }
    if (k.doelwit) {
      k.bouw = null;
      if (vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) > bereikVan(e, k) || !kanRaken(e, k, k.doelwit)) {
        if (e.opMuur || e.hinderlaag) k.doelwit = null;   // van de muur (of uit de rotsen) gaat hij er niet achteraan
        else jaag(e, k);
      }
    } else if (isBot(e)) {
      if (!e.opMuur || e.wachter === undefined) {
        if (!tactiek(e, k)) naarBurcht(e, k);
      }
    } else if (k.bouwBevel) {
      // Terug naar het bouwwerk van rood dat de speler heeft aangewezen.
      if (!staatNog(k.bouwBevel)) {
        k.bouwBevel = null;
        k.bouw = null;
      } else if (k.bouw !== k.bouwBevel || (!e.pad && (!bijBouw(e, k) || (e.opMuur && !isSchutter(k))))) {
        gaNaarBouw(e, k, k.bouwBevel);
      }
    }
    schuifOp(e, k);
  }

  // Wie in deze stap dodelijk geraakt is, slaat zelf nog één keer terug:
  // zo hangt de afloop van een tweegevecht niet af van wie er eerst rekent.
  function krijgerStap(e, anderen) {
    const k = krijgVan(e);
    if (k.afkoel > 0) k.afkoel--;
    if (k.pose > 0 && --k.pose === 0) e.pose = 0;
    if (!e.pad) k.schuif = false;
    k.rust++;
    // Gevangen in een valstrik van held Brandt (0.125.0): niet lopen, niet vechten.
    if (e.vastTot > stapNr) {
      k.doelwit = null;
      k.bevel = null;
      if (e.pad) zetPad(e, null);
      zetHouding(e, null);
      return;
    }
    // Winkelhelden (0.159.0): de leeuw volgt Amara; is zij weg, dan gaat hij ook.
    if (e.baasHeld && (e.baasHeld.dood || e.baasHeld.verslagen)) { e.dood = true; return; }
    // Lysbet: vermomd (de tekenaar laat dan een soldaat van de tegenstander zien). Staat ze binnen bereik van
    // haar doel, dan valt de vermomming: drie tellen stil, dan de Backstab.
    e.vermomd = e.vermomdTot > stapNr;
    if (e.vermomd && k.doelwit && !k.doelwit.dood && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) <= bereikVan(e, k) + 0.3) ontmasker(e, true);
    if (e.stilTot > stapNr) {
      if (e.pad) zetPad(e, null);
      zetHouding(e, null);
      if (k.doelwit) kijkNaar(e, k.doelwit.x, k.doelwit.y);
      return;
    }
    // Hugo graaft (0.178.0): hij vecht niet en luistert alleen naar zijn tunnel. Wie onder de grond loopt, vecht niet.
    if (e.graaf) { graafBeurt(e); return; }
    if (e.onderGrond) { k.doelwit = null; return; }
    // Winkelhelden (0.156.0): Morwen maakt vijanden trager, Dirk zijn ruiters sneller (gelezen in eenheden.js).
    e.loopKeer = (e.traagTot > stapNr ? (e.traagKeer || 1) : 1) * (e.snelTot > stapNr ? (e.snelKeer || 1) : 1) * (e.tromTot > stapNr ? (e.tromKeer || 1) : 1) * (e.kwetsbaarTot > stapNr ? (e.kwetsbaarTraag || 1) : 1);   // 0.182.0: de Drummer; 0.220.0: de Heavy Lancer na zijn klap
    if (heeftVesting) e.loopKeer *= vestingTraag(e);   // 0.205.0: droge gracht en kraaienpoten
    if (k.gracht && graverDenk(e, k)) return;   // 0.205.0: de Moat Digger graaft
    // Een ruiter telt hoeveel tegels hij loopt: na genoeg tegels doet zijn eerste klap veel meer schade (charge).
    if (k.def.charge) {
      const afstand = vastHypot(e.x - (k.lx === undefined ? e.x : k.lx), e.y - (k.ly === undefined ? e.y : k.ly));
      if (afstand < 2) k.afgelegd = (k.afgelegd || 0) + afstand;   // een sprong (neergezet) telt niet mee
      k.lx = e.x;
      k.ly = e.y;
    }
    // Soldaten van de speler komen na een gevecht langzaam weer op krachten.
    if (k.def.koning) {
      // Een koning geneest alleen bij zijn eigen burcht, en alleen als die nog staat.
      if (e.leven < e.levenMax && burchten[e.team].leven > 0 && bijThuis(e, 4) && k.rust > herstelNa && stapNr % Math.max(1, Math.floor(herstelElke / 3)) === 0) e.leven++;
    } else if (!isBot(e) && e.leven < e.levenMax && k.rust > herstelNa && stapNr % herstelElke === 0) e.leven++;
    // Wie zich heeft teruggetrokken, rust bij zijn burcht uit (sneller dan jouw soldaten).
    else if (e.team === VIJAND && k.tak && k.tak.terug && e.leven < e.levenMax && bijThuis(e, 6) && stapNr % Math.max(1, Math.floor(herstelElke / 2)) === 0) e.leven++;
    // Een soldaat die op jouw bevel ergens heen loopt, vecht onderweg niet.
    if (e.soldaat && e.soldaat.doel >= 0) {
      k.ladder = -1;
      k.klim = -1;
      k.doelwit = null;
      k.bevel = null;
      k.bouw = null;
      k.bouwBevel = null;
      k.ing = null;
      zetHouding(e, null);
      return;
    }
    if (k.def.schaduw) e.inBos = inBosVak(e);   // 0.220.0: de Shadow Rider
    if (k.def.verborgen) e.verborgen = stapNr >= (k.gezienTot || 0) && (!k.def.schaduw || e.inBos);
    if (k.ladder >= 0) {
      // In de opmars (veldheer) wacht ook een ladderdrager op de rest; hij is zijn plek niet kwijt.
      if (e.team === VIJAND && k.tak && (k.tak.rem || k.tak.verzamel >= 0) && !e.klimt) {
        if (e.pad) zetPad(e, null);
        if (k.tak.verzamel >= 0) k.ladder = -1;
        return;
      }
      ladderStap(e, k);
      return;
    }
    if (k.klim >= 0) {
      klimStap(e, k);
      return;
    }
    // Een soldaat van jou die op een stuk muur staat waar een ladder van
    // rood tegen staat, duwt die om (als hij niet hoeft te vechten).
    if (!isBot(e) && e.opMuur && !e.pad && !e.klimt && !k.doelwit && wegvinder.isLadder(vakVan(e), 1 - e.team)) {
      zetHouding(e, 'sla');
      if (++k.duw >= stappen(vasteLadders.has(vakVan(e)) ? (R.omduwenVast || 10) : (R.omduwen || 3))) {
        k.duw = 0;
        haalLadderWeg(vakVan(e), 1 - e.team);
        opMelding(tegenLeger ? 'Your soldiers pushed over an enemy ladder.' : 'Your soldiers pushed over a red ladder.', e.team);
      }
    } else {
      k.duw = 0;
    }
    if (k.doelwit && (k.doelwit.dood || verborgenVoor(k.doelwit, vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y)))) k.doelwit = null;
    if ((k.def.sprong || k.spr) && springStap(e, k, anderen)) return;
    if (--k.denk <= 0) {
      k.denk = DENK;
      denk(e, k, anderen);
    }
    // Een wachter staat stil om te schieten en loopt daarna zijn ronde verder.
    if (e.ronde) {
      if (k.doelwit) e.pad = null;
      else if (!e.pad) zetRonde(e, e.ronde);
    }
    if (k.def.bouwt) {
      // Een siege engineer valt niets aan, ook niet als rood of een bevel hem een bouwwerk als doel geeft (0.138.2).
      k.doelwit = null;
      k.bouwBevel = null;
      k.bouw = null;
    }
    if (k.doelwit) vecht(e, k);
    else if (k.bouw) beuk(e, k);
    else if (k.ing && (k.ing.fase === 'bouw' || k.ing.fase === 'bedien')) { /* de houding komt uit ingenieurDenk: hameren of aan de windas draaien */ }
    else zetHouding(e, null);
  }

  // De sprong van de berserker (0.110.0): vanaf een afstand springt hij op zijn doelwit.
  // Hij landt vlak voor hem, doet sprongschade (met een stoot om hem heen) en slaat daarna gewoon door.
  // Geeft true zolang hij in de lucht is (dan doet hij niets anders).
  function springStap(e, k, anderen) {
    const p = k.spr;
    const s = (p && p.s) || k.def.sprong;   // 0.156.0: Dirks Thunder Charge geeft zijn eigen sprong mee
    if (p) {
      p.t++;
      const f = Math.min(1, p.t / p.duur);
      e.x = p.x0 + (p.x1 - p.x0) * f;
      e.y = p.y0 + (p.y1 - p.y0) * f;
      e.vorigeX = e.x;
      e.vorigeY = e.y;
      e.sprongH = Math.sin(f * Math.PI) * s.hoogte;
      if (f < 1) return true;
      // geland
      k.spr = null;
      e.sprongH = 0;
      const doel = p.doel;
      kijkNaar(e, doel.x, doel.y);
      slaToe(e, k);
      zetHouding(e, houdingVan(k.def));
      rook(e.x, e.y);
      geluid.speel('axe_hit', { x: e.x, y: e.y });
      const sterkte = sterkteVan(e, k);
      const slachtoffers = [doel, ...anderen.filter((a) => a !== doel && !a.dood && vastHypot(a.x - e.x, a.y - e.y) <= s.stoot)];
      for (const a of slachtoffers.slice(0, 1 + (s.stootAantal || 3))) {
        if (a.dood) continue;
        raak(a, Math.max(1, Math.round(s.schade * sterkte * (a === doel ? 1 : 0.5))), e);
        if (s.omver && !a.dood) { a.vastTot = stapNr + stappen(s.omver); effect({ soort: 'klap', x: a.x, y: a.y, h: (a.hoogte || 0) + 4, duur: 300 }); }
      }
      if (s.omver) geluid.speel('cavalry_charge', { x: e.x, y: e.y });
      if (!p.s) k.sprongKlaar = stapNr + stappen(s.wacht);
      return false;
    }
    if (!s) return false;
    const doel = k.doelwit;
    if (!doel || doel.dood || !(doel.soldaat || doel.vijand) || e.opMuur || e.klimt || doel.opMuur || doel.hoogte || stapNr < (k.sprongKlaar || 0)) return false;
    if (e.soldaat && e.soldaat.doel >= 0) return false;   // op bevel onderweg: niet springen
    const ver = vastHypot(doel.x - e.x, doel.y - e.y);
    if (ver < s.min || ver > s.max) return false;
    // landing vlak voor het doelwit, op een vrij vak
    for (const af of [1.2, 0.9, 1.6]) {
      const x1 = doel.x - (doel.x - e.x) / ver * af;
      const y1 = doel.y - (doel.y - e.y) / ver * af;
      const vx = Math.floor(x1), vy = Math.floor(y1);
      if (wegvinder.isMuur(vx, vy, e.team) || !wegvinder.isVrij(vx, vy, e.team)) continue;
      if (e.pad) zetPad(e, null);
      kijkNaar(e, x1, y1);
      zetHouding(e, 'sla');
      e.pose = 0;
      k.spr = { x0: e.x, y0: e.y, x1, y1, t: 0, duur: Math.max(2, stappen(s.tijd)), doel };
      geluid.speel('cavalry_charge', { x: e.x, y: e.y });
      return true;
    }
    return false;
  }

  // De wacht op een burcht schiet op de dichtstbijzijnde tegenstander. Na
  // een tijd zonder aanval wordt de burcht langzaam hersteld.
  function burchtStap(b, doelen) {
    if (b.leven <= 0) return;
    b.rust++;
    if (b.afkoel > 0) {
      b.afkoel--;
    } else if (R.burchtSchiet && doelen.length) {
      let beste = null;
      let min = R.burchtBereik + 1.5;
      for (let i = 0; i < doelen.length; i++) {
        const a = doelen[i];
        if (a.dood || a.klimt || wachtBuiten(a)) continue;
        const d = vastHypot(a.x - b.x, a.y - b.y);
        if (d < min && !verborgenVoor(a, d)) {
          min = d;
          beste = a;
        }
      }
      if (beste) {
        b.afkoel = stappen(R.burchtSlagTijd);
        pijl(b.x, b.y, 72, beste.x, beste.y, 16 + (beste.hoogte || 0));
        raak(beste, Math.max(1, Math.round(R.burchtSchade * dekkingVan(beste))), null);
      }
    }
    if (b.leven < b.max && b.rust > herstelNa && stapNr % herstelElke === 0) {
      b.leven++;
      balkenBij();
    }
  }

  // --- Vijanden en golven ----------------------------------------------------------------------
  function maakVijand(sleutel, vak, leven) {
    const def = soorten[sleutel];
    const e = eenheden.maakWerker(vak, VIJAND, SOORT[def.soort], def.snelheid);
    e.vijand = sleutel;
    e.lagen = !def.nietKlimmen;   // via een ladder kan hij jouw muur op (een reus niet)
    e.levenMax = def.leven;
    e.leven = Number.isFinite(leven) ? klem(Math.round(leven), 1, def.leven) : def.leven;
    krijgVan(e, def);
    vijanden.push(e);
    return e;
  }

  // Een wachter van rood: een schutter die op zijn muur heen en weer loopt.
  function maakWachter(nummer, leven) {
    // Nummers vanaf routes.length zijn extra wachters die rood in de loop van het level erbij krijgt
    // (js/roodgroei.js): dezelfde muur, maar vanaf de andere kant.
    const extra = nummer >= routes.length;
    const route = routes.length ? routes[nummer % routes.length] : null;
    if (!wachterSoort || !route || !route.length) return null;
    const ronde = (nummer % 2 === 1) !== extra ? route.slice().reverse() : route.slice();
    const begin = ronde.find(isRodeMuur);
    if (begin === undefined) return null;   // zijn muur is er niet meer
    const e = maakVijand(wachterSoort, begin, leven);
    e.wachter = nummer;
    e.lagen = false;   // een wachter loopt een vaste ronde over vakken
    e.opMuur = true;
    e.hoogte = eenheden.hoogteOp(begin);
    e.snelheid = CONFIG.proef.snelheidWachter;
    zetRonde(e, ronde);
    return e;
  }

  function zetWachters(lijst) {
    for (let i = vijanden.length - 1; i >= 0; i--) {
      if (vijanden[i].wachter === undefined) continue;
      eenheden.verwijder(vijanden[i]);
      vijanden.splice(i, 1);
    }
    if (lijst) {
      const gehad = new Set();
      for (const regel of lijst) {
        if (!Array.isArray(regel)) continue;
        const [nummer, leven] = regel;
        if (!Number.isInteger(nummer) || nummer < 0 || nummer >= routes.length || gehad.has(nummer)) continue;
        gehad.add(nummer);
        maakWachter(nummer, leven);
      }
    } else {
      for (let nummer = 0; nummer < routes.length; nummer++) maakWachter(nummer);
    }
  }

  // Wie er op je af komt: alle vijanden behalve de wachters op de muur van rood.
  const aanvallers = () => vijanden.filter((e) => e.wachter === undefined && !e.koning && !e.lijfwacht && !e.garnizoen && !e.torenPost && !e.reserveWacht);
  function aantalAanvallers() {
    let n = 0;
    for (let i = 0; i < vijanden.length; i++) if (vijanden[i].wachter === undefined && !vijanden[i].koning && !vijanden[i].lijfwacht && !vijanden[i].garnizoen && !vijanden[i].torenPost && !vijanden[i].reserveWacht && !staandVan(vijanden[i])) n++;
    return n;
  }

  // De volgende golf vertrekt bij de rode burcht. Na de laatste golf uit de
  // lijst blijft die laatste terugkomen.
  function stuurGolf() {
    if (!golven.length) return 0;
    const n = stuurLeger(golven[Math.min(golf, golven.length - 1)], true);
    klok = stappen(R.tussenGolven);
    return n;
  }

  // Zet een groep vijanden bij de rode burcht neer. telAls: telt dit als een
  // aanval (golf + 1) of is het een uitval van de rode heer?
  // rond en straal: waar ze verschijnen (standaard bij de burcht van rood).
  // binnen: niet dichter dan zoveel tegels bij rond (proloog: niet op de burcht zelf).
  const maxVijanden = () => (R.proloog ? MAX_VIJANDEN_PROLOOG : MAX_VIJANDEN);
  function stuurLeger(inhoud, telAls = true, { rond = kaart.start[VIJAND], straal = 8, binnen = 0, houd = null, traag = 1, plan = false, uitval = null, boven = 0 } = {}) {
    const bezet = new Set(vijanden.map(vakVan));
    const nieuw = [];
    let aantal = 0;
    const eigenStart = rond !== kaart.start[VIJAND];
    // 0.178.0: het garnizoen telt niet mee voor de grens. In level 10 stonden er 330 man in het kasteel en dus
    // kwam er nooit een aanval bij (de grens was 130 in totaal).
    let garnizoen = 0;
    for (const e of vijanden) if (!e.dood && (e.garnizoen || e.torenPost || e.opMuur || e.lijfwacht || e.baas || e.koning)) garnizoen++;
    // boven: zoveel mannen mogen er altijd bij, ook boven de grens (level 10: Ottgers grote aanval, 0.201.0).
    const grens = Math.max(maxVijanden() + garnizoen, vijanden.length + boven);
    // En in level 10 is het kasteel zo vol (ringen vol garnizoen) dat er geen vrij vak voor een aanval is: die komt
    // dan buiten de buitenste ring, aan de kant van jou, uit de poort.
    if (!eigenStart && !uitval && garnizoen > 150 && kaart.omvang && Array.isArray(R.ringGarnizoen) && R.ringGarnizoen.length) {
      const rood = kaart.start[VIJAND];
      const jij = kaart.start[SPELER];
      const d = Math.hypot(jij.x - rood.x, jij.y - rood.y) || 1;
      rond = { x: Math.round(rood.x + ((jij.x - rood.x) / d) * (kaart.omvang + 5)), y: Math.round(rood.y + ((jij.y - rood.y) / d) * (kaart.omvang + 5)) };
      straal = 6;
    }
    for (const [sleutel, hoeveel] of Object.entries(inhoud)) {
      if (!soorten[sleutel]) continue;
      for (let i = 0; i < hoeveel && vijanden.length < grens; i++) {
        let vak = -1;
        for (let poging = 0; poging < 6; poging++) {
          // Een toren is te hoog voor een poort: hij komt buiten de muren te staan, in het open veld.
          const hoog = !!soorten[sleutel].hoog;
          vak = wegvinder.willekeurigVak(toeval, rond, hoog ? straal + 8 : straal, hoog ? VIJAND + HOOG : VIJAND);
          const ver = vak < 0 ? 0 : Math.max(Math.abs((vak % B) - rond.x), Math.abs(Math.floor(vak / B) - rond.y));
          if (vak >= 0 && !bezet.has(vak) && ver >= binnen) break;
          vak = -1;
        }
        if (vak < 0) continue;
        bezet.add(vak);
        const man = maakVijand(sleutel, vak);
        // Opmars: marcheer naar een plek bij `houd` en wacht daar
        if (houd) {
          const t = tak(man);
          t.houd = true;
          t.via = wegvinder.willekeurigVak(toeval, houd, houd.straal, VIJAND);
          t.snelheid = man.snelheid;
          man.snelheid *= traag;   // langzaam aanmarcheren
        }
        // Uitval (veldheer, 0.96.0): verdedigt het stuk voor zijn muur en keert daarna terug.
        if (uitval) {
          const t = tak(man);
          t.uitval = Math.floor(rond.y) * B + Math.floor(rond.x);
          t.uitvalDoel = uitval;
        }
        nieuw.push(man);
        aantal++;
      }
    }
    if (telAls) {
      if (aantal) geluid.speel('horn_attack');
      golfMannen = golfMannen.filter((e) => !e.dood && e.leven > 0).concat(nieuw);
      laatstenTijd = 0;
      golf++;
      burchtGemeld = false;
      if (!heer && !R.proloog && !R.zonderRood) opMelding(`Attack ${golf}! ${aantal} ${aantal === 1 ? 'enemy is' : 'enemies are'} coming at you from the red keep.`);
    }
    // De veldheer maakt er een aanval van: groepen, timing, doelkeuze (alleen bij een echte aanval).
    if (veld && telAls && nieuw.length && (!eigenStart || plan) && !R.proloog && (heer || hutVak >= 0)) veld.plan(nieuw, { golf, hut: hutVak });
    opVerandering();
    opStand();
    return aantal;
  }

  // Een hinderlaag: een vijand op een vaste plek (bijvoorbeeld een nis in de rotsen) die blijft staan en schiet.
  function hinderlaag(sleutel, vak) {
    if (!soorten[sleutel] || vak < 0) return null;
    const e = maakVijand(sleutel, vak);
    e.hinderlaag = true;
    const t = tak(e);
    t.houd = true;
    t.via = -1;
    opVerandering();
    opStand();
    return e;
  }

  // Een vijand die uit het niets opduikt (level 4, js/sluipers.js): gewoon een aanvaller, geen vaste post.
  function duikOp(sleutel, vak) {
    if (!soorten[sleutel] || vak < 0) return null;
    const e = maakVijand(sleutel, vak);
    opVerandering();
    opStand();
    return e;
  }

  // De verborgen reserve van rood (level 9, js/reserve.js): wacht onzichtbaar op een vaste plek.
  // Je ziet ze pas van heel dichtbij, of als er een ziener van jou in de buurt is.
  function reserveSoldaat(sleutel, vak) {
    if (!soorten[sleutel] || vak < 0) return null;
    const e = maakVijand(sleutel, vak);
    e.reserveWacht = true;
    e.onzichtbaar = true;
    const t = tak(e);
    t.houd = true;
    t.via = -1;
    opVerandering();
    opStand();
    return e;
  }
  // Wie kan de reserve zien? Een soldaat van jou heel dichtbij, of een ziener binnen zijn zicht.
  function reserveZicht() {
    const zieners = spelers().filter((a) => !a.dood && krijgVan(a).def.ziener);
    for (const e of vijanden) {
      if (!e.reserveWacht || e.dood) continue;
      let gezien = false;
      for (const z of zieners) if (vastHypot(z.x - e.x, z.y - e.y) <= krijgVan(z).def.ziener) { gezien = true; break; }
      if (!gezien) for (const a of spelers()) if (!a.dood && vastHypot(a.x - e.x, a.y - e.y) <= 2.2) { gezien = true; break; }
      e.onzichtbaar = !gezien;
    }
  }
  // De ziener (beloning van level 9): een sluipmoordenaar of saboteur van de andere kant
  // binnen zijn zicht kan zich niet meer verbergen.
  // --- Sneeuwstorm (level 9, js/storm.js) ---------------------------------------------------
  // Tijdens de storm ziet de speler een man van rood alleen binnen het zicht van een eigen soldaat,
  // of binnen het zienerbereik van een ziener. Rood ziet wel (de valken van Falconer).
  // Haal je zijn valkentoren neer, dan is Falconer net zo blind: dan ziet hij jouw mannen alleen nog vlak bij de zijne.
  let storm = null;
  const valkVak = kaart.object.indexOf(OBJECT.VALKENTOREN);
  let valkenWeg = valkVak < 0;
  function zichtbaarVoor(e, ogen, zicht) {
    for (const a of ogen) {
      const r = krijgVan(a).def.ziener || zicht;
      if (Math.abs(a.x - e.x) <= r && Math.abs(a.y - e.y) <= r && vastHypot(a.x - e.x, a.y - e.y) <= r) return true;
    }
    return false;
  }
  function stormZicht() {
    const blind = !!(storm && storm.blind());
    const zicht = storm ? storm.zicht() : 0;
    if (!valkenWeg && kaart.object[valkVak] !== OBJECT.VALKENTOREN) {
      valkenWeg = true;
      opMelding("The falcon tower falls and Falconer's falcons scatter. In the storm he is now as blind as you.");
    }
    const mijnOgen = blind ? spelers().filter((a) => !a.dood) : null;
    for (const e of vijanden) e.stormVerborgen = blind && !e.dood && !zichtbaarVoor(e, mijnOgen, zicht);
    const roodBlind = blind && valkenWeg;
    const zijnOgen = roodBlind ? vijanden.filter((a) => !a.dood) : null;
    for (const e of spelers()) e.stormVerborgen = roodBlind && !e.dood && !zichtbaarVoor(e, zijnOgen, zicht);
  }

  // Een valk van Falconer duikt op een groep van jou (js/valken.js): wie van rood in de buurt is (garnizoen,
  // kampvuren, het erf) slaat alarm en gaat erop af, tot 16 tegels van zijn post, een halve minuut lang.
  function valkZiet(doel) {
    if (!doel || doel.dood || valkenWeg) return 0;
    let n = 0;
    for (const g of vijanden) {
      if (g.dood || !g.garnizoen) continue;
      const px = g.post !== undefined ? (g.post % B) : g.x;
      const py = g.post !== undefined ? Math.floor(g.post / B) : g.y;
      if (vastHypot(px - doel.x, py - doel.y) > 18) continue;
      krijgVan(g).wraak = doel;
      g.alarmTot = stapNr + stappen(30);
      n++;
    }
    return n;
  }

  function zienerZicht() {
    for (const [mijn, ander] of [[spelers(), roden()], [roden(), spelers()]]) {
      // Een ziener (level 9) of Scout Rider (Store, 0.220.0, 'doorzien') maakt wie zich verbergt zichtbaar in zijn bereik.
      // Alleen de Scout Rider ontmaskert ook een vermomde Lysbet.
      const zieners = mijn.filter((a) => { if (a.dood) return false; const d = krijgVan(a).def; return d.ziener || d.doorzien; });
      for (const e of ander) {
        if (e.dood) continue;
        const verbergt = !!krijgVan(e).def.verborgen;
        const vermomd = e.vermomdTot > stapNr;
        if (!verbergt && !vermomd) { if (e.gezienDoorZiener) e.gezienDoorZiener = false; continue; }
        e.gezienDoorZiener = zieners.some((z) => {
          const d = krijgVan(z).def;
          const r = vermomd && !verbergt ? (d.doorzien || 0) : (d.ziener || d.doorzien || 0);
          return r > 0 && vastHypot(z.x - e.x, z.y - e.y) <= r;
        });
        if (vermomd && e.gezienDoorZiener) ontmasker(e, false);   // de verkenner doorziet de vermomming
      }
    }
  }

  // De reserve valt aan: iedereen zichtbaar en op weg naar jou.
  function laatReserveLos() {
    let n = 0;
    for (const e of vijanden) {
      if (!e.reserveWacht || e.dood) continue;
      e.reserveWacht = false;
      e.onzichtbaar = false;
      const k = krijgVan(e);
      if (k.tak) k.tak.houd = false;
      e.pad = null;
      k.denk = 1;
      n++;
    }
    return n;
  }

  // Level 10, de grote aanval van Ottger: het garnizoen stuurt er een deel op uit. De mannen die het dichtst bij de
  // voorkant van de burcht (de kant van jou) staan, op de grond en niet de lijfwacht of een held, gaan op weg
  // naar jouw burcht. Het kasteel blijft daarna dunner bezet. Geeft de mannen terug.
  function stuurUitGarnizoen(aantal) {
    const rood = kaart.start[VIJAND];
    const jij = kaart.start[SPELER];
    const hoek = Math.atan2(jij.y - rood.y, jij.x - rood.x);
    const kandidaten = vijanden.filter((e) => e.garnizoen && !e.dood && !e.baas && !e.lijfwacht && !e.koning && !e.torenPost && !e.opMuur && !krijgVan(e).def.held && !krijgVan(e).def.koning);
    // Wie het meest naar jou toe staat, gaat het eerst: de punt van de kolom.
    const voor = (e) => (e.x - rood.x) * Math.cos(hoek) + (e.y - rood.y) * Math.sin(hoek);
    kandidaten.sort((a, b) => voor(b) - voor(a));
    const uit = kandidaten.slice(0, aantal);
    for (const e of uit) {
      e.garnizoen = false;
      e.post = undefined;
      e.slenter = 0;
      e.alarmTot = 0;
      const k = krijgVan(e);
      if (k.tak) { k.tak.houd = false; k.tak.via = -1; }
      e.pad = null;
      k.denk = 1;
      e.aanvalGestuurd = true;
    }
    if (uit.length) { opVerandering(); opStand(); }
    return uit;
  }

  // De opmars is klaar: iedereen die wachtte, gaat naar de burcht.
  function laatOpmarsLos() {
    let n = 0;
    for (const e of vijanden) {
      const k = krijgVan(e);
      if (!k.tak || !k.tak.houd) continue;
      k.tak.houd = false;
      k.tak.via = -1;
      if (k.tak.snelheid) e.snelheid = k.tak.snelheid;   // weer op gewone snelheid
      e.pad = null;
      n++;
    }
    return n;
  }
  // Voor tests: iedereen van de opmars staat meteen op zijn wachtplek
  function opmarsDirect() {
    for (const e of vijanden) {
      const k = krijgVan(e);
      if (!k.tak || !k.tak.houd || k.tak.via < 0) continue;
      e.x = (k.tak.via % B) + 0.5;
      e.y = Math.floor(k.tak.via / B) + 0.5;
      e.pad = null;
      k.tak.via = -1;
    }
  }
  // Hoeveel mannen staan er klaar (aangekomen) en hoeveel zijn er in totaal onderweg of klaar?
  function opmarsStand() {
    let totaal = 0;
    let klaar = 0;
    for (const e of vijanden) {
      if (e.dood) continue;
      const k = krijgVan(e);
      if (!k.tak || !k.tak.houd) continue;
      totaal++;
      if (k.tak.via < 0) klaar++;
    }
    return { totaal, klaar };
  }

  // Wie gevallen is, verdwijnt van de kaart.
  function ruimOp() {
    let iets = false;
    for (let i = vijanden.length - 1; i >= 0; i--) {
      const e = vijanden[i];
      if (!e.dood) continue;
      vijanden.splice(i, 1);
      eenheden.verwijder(e);
      val(e);
      iets = true;
    }
    const eigen = tegenLeger ? spelers().concat(tegenLeger.lijst) : spelers();   // E3: ook de gevallenen van je tegenspeler
    const opstaan = [];
    for (let i = eigen.length - 1; i >= 0; i--) {
      const e = eigen[i];
      if (!e.dood) continue;
      if (!e.schijn && !e.geest) { const r = geestRoeper(e); if (r) opstaan.push([e.soldaat.sleutel, vakVan(e), r, legerVan(e)]); }
      val(e);
      legerVan(e).sneuvel(e);
      iets = true;
    }
    // Spirit Caller (0.182.0): de gevallene staat even op als geest.
    for (const [sl, vak, r, l] of opstaan) {
      const g = l.geef(sl, vak, 2, true);
      if (!g) continue;
      const info = krijgVan(r).def.geest;
      g.geest = true;
      g.geestDeel = info.deel;
      g.schijnTot = stapNr + stappen(info.duur);
      effect({ soort: 'heel', kleur: '190, 230, 255', x: g.x, y: g.y, h: 0, duur: 1200 });
    }
    if (iets) {
      opVerandering();
      opStand();
    }
  }

  function geestRoeper(e) {
    const d = soorten[e.soldaat.sleutel];
    if (!kanSpiegelen(d) && !(d && d.steun && !d.held)) return null;
    for (const r of legerVan(e).lijst) {   // duel: alleen een Spirit Caller van dezelfde kant
      if (r.dood || r === e) continue;
      const g = krijgVan(r).def.geest;
      if (!g || r.geestKlaar > stapNr || vastHypot(r.x - e.x, r.y - e.y) > g.bereik) continue;
      r.geestKlaar = stapNr + stappen(g.wacht);
      return r;
    }
    return null;
  }

  function einde(wat) {
    uitslag = wat;
    opVerandering();
    opStand();
    opEinde(wat);
  }

  // Eén rekenstap van het hele gevecht.
  // --- Helden (0.125.0, js/helden.js) ------------------------------------------------
  // Een held is een soldaat met def.held. Hij heeft een passief effect (aura) en een ability
  // met een wachttijd (e.heldKlaar, in stappen). Je kunt er meer tegelijk hebben (leger.js).
  const heldVan = (team = SPELER) => lijstVan(team).find((e) => !e.dood && krijgVan(e).def.held && !e.verslagen) || null;
  const vijandenBinnen = (x, y, r, team = SPELER) => lijstVan(team === SPELER ? VIJAND : SPELER).filter((a) => !a.dood && !a.verslagen && vastHypot(a.x - x, a.y - y) <= r);
  // Alle bouwwerken van eigenaar van (1 = speler, ROOD = rood; geen burcht) met schade binnen r tegels.
  function beschadigdBinnen(x, y, r, van) {
    const uit = [];
    for (const [vak, s] of schade) {
      if (s.van !== van || kaart.eigenaar[vak] !== van || kaart.object[vak] !== s.soort) continue;
      const max = maxLeven(s.soort, s.van, vak);
      if (s.leven >= max) continue;
      if (vastHypot((vak % B) + 0.5 - x, Math.floor(vak / B) + 0.5 - y) > r) continue;
      uit.push({ vak, s, max });
    }
    return uit;
  }
  // Beuls in Wervelslag: elke tik schade aan iedereen binnen de straal, tot de tijd om is.
  const wervelaars = new Set();
  function wervelStap() {
    for (const e of wervelaars) {
      if (e.dood || !(e.wervelTot > stapNr)) { wervelaars.delete(e); continue; }
      if (stapNr < e.wervelVolgend) continue;
      const a = krijgVan(e).def.ability;
      e.wervelVolgend = stapNr + stappen(a.tik);
      for (const v of vijandenBinnen(e.x, e.y, a.straal, e.team)) raak(v, a.schade, e);
      geluid.speel('axe_hit', { x: e.x, y: e.y });
    }
  }
  // Het gilde (js/gilde.js): Falcon Spire (bereik), Banner of Valor (schade), Bulwark Obelisk (bouwschade), Sanctuary of Mercy (heling).
  let gilde = null;
  let roodGilde = null;   // dezelfde wonderen, maar die van Otger (eigenaar ROOD, level 10)
  // 0.165.0: de ability van een rode held. Geen spelerknop: hij gaat af als er genoeg vijanden binnen bereik zijn
  // (de ability zelf kijkt of hij nuttig is en geeft anders een reden, dan loopt de wachttijd niet).
  // Lysbet (vermomming) en Hugo (tunnel) vragen sturing van de speler en blijven voor de bot uit.
  function roodAbility(e) {
    const a = krijgVan(e).def.ability;
    if (!a || a.soort === 'vermomming' || a.soort === 'tunnel' || e.heldKlaar > stapNr) return;
    const dichtbij = vijandenBinnen(e.x, e.y, Math.max(a.straal || 2, a.bereik || 0, 4) + 1, e.team).length;
    const nodig = a.soort === 'heiligdom' || a.soort === 'schildmuur' || a.soort === 'maansluier' || a.soort === 'noodherstel' ? 3 : a.soort === 'berserker' ? 2 : 1;
    if (dichtbij < nodig) return;
    heldDaad(e);
  }
  function heldStap() {
    // Aura van Mechteld: eigen schutters dichtbij schieten verder. Elke halve seconde opnieuw.
    for (const e of spelers()) e.bereikKeer = 0;
    if (tegenLeger) for (const e of tegenLeger.lijst) e.bereikKeer = 0;
    // Level 10: er kunnen drie helden tegelijk rondlopen (de gasthelden), elk met zijn eigen aura.
    for (const held of lijstVan(SPELER)) if (!held.dood && !held.verslagen && krijgVan(held).def.held) heldBeurt(held);
    if (tegenLeger) for (const held of tegenLeger.lijst) if (!held.dood && !held.verslagen && krijgVan(held).def.held) heldBeurt(held);   // duel: de helden van de gast
    // 0.165.0: ook de helden van rood: hun aura werkt voor hun eigen mannen en de bot zet zijn ability in.
    if (R.roodHelden) for (const held of vijanden) if (!held.dood && !held.verslagen && krijgVan(held).def.held) { heldBeurt(held); roodAbility(held); }
    steunStap();
    if (gilde) {
      for (const e of spelers()) {
        if (e.dood) continue;
        const k = krijgVan(e);
        if (isSchutter(k)) { const keer = gilde.bereik(e.x, e.y); if (keer > 1) e.bereikKeer = Math.max(e.bereikKeer || 0, keer); }
        const deel = k.def.koning ? 0 : gilde.heling(e.x, e.y);
        const max = e.levenMax || k.def.leven || 0;
        if (deel > 0 && max && e.leven > 0 && e.leven < max) {
          e.gildeHerstel = (e.gildeHerstel || 0) + max * deel * 0.5;
          const erbij = Math.floor(e.gildeHerstel);
          if (erbij > 0) { e.gildeHerstel -= erbij; e.leven = Math.min(max, e.leven + erbij); }
        }
      }
    }
    if (roodGilde && roodGilde.aantal() > 0) {
      for (const e of vijanden) {
        if (e.dood || e.verslagen || e.torenPost) continue;
        const k = krijgVan(e);
        if (isSchutter(k)) { const keer = roodGilde.bereik(e.x, e.y); if (keer > 1) e.bereikKeer = Math.max(e.bereikKeer || 0, keer); }
        const deel = k.def.koning ? 0 : roodGilde.heling(e.x, e.y);
        const max = e.levenMax || k.def.leven || 0;
        if (deel > 0 && max && e.leven > 0 && e.leven < max) {
          e.gildeHerstel = (e.gildeHerstel || 0) + max * deel * 0.5;
          const erbij = Math.floor(e.gildeHerstel);
          if (erbij > 0) { e.gildeHerstel -= erbij; e.leven = Math.min(max, e.leven + erbij); }
        }
      }
    }
  }
  // Store-troepen (0.182.0), elke halve seconde, voor beide kanten. Drummer: eigen soldaten in de buurt lopen sneller
  // (de sterkste trom telt, ze stapelen niet). Pavise Bearer: eigen soldaten in de buurt krijgen minder van een pijl.
  // Sellsword: vertrekt na def.huur seconden (de klok begint bij de eerste beurt na het opleiden).
  function steunStap() {
    const opgebruikt = [];
    if (wolken.length) wolkenStap();
    for (const lijst of alleLijsten()) {
      for (const a of lijst) {
        if (a.dood) continue;
        const def = krijgVan(a).def;
        if (def.huur) {
          if (!(a.huurTot > 0)) a.huurTot = stapNr + stappen(def.huur);
          else if (stapNr >= a.huurTot) { a.leven = 0; a.dood = true; rook(a.x, a.y); continue; }
        }
        if (a.schijnTot && stapNr >= a.schijnTot) { a.leven = 0; a.dood = true; rook(a.x, a.y); continue; }
        const speler = lijst !== vijanden;   // een echte speler (host, bondgenoot of duelgast), geen bot
        if (def.honden && speler) hondenBeurt(a, def.honden);
        if (def.schijn && speler) schijnBeurt(a, def.schijn);
        if (def.ward) wardBeurt(a, def.ward, lijst);
        if (def.doorn && speler) doornBeurt(a, def.doorn);
        if (def.brug && speler && brugBeurt(a, def.brug)) { opgebruikt.push(a); continue; }
        if (def.rook) rookBeurt(a, def.rook);
        if (def.smidse) smidseBeurt(a, def.smidse, lijst);
        const t = def.trom, p = def.pavese;
        if (!t && !p) continue;
        for (const m of lijst) {
          if (m.dood || m === a) continue;
          const d = vastHypot(m.x - a.x, m.y - a.y);
          if (t && d <= t.bereik && (!(m.tromTot > stapNr) || t.keer >= (m.tromKeer || 1))) { m.tromTot = stapNr + stappen(1); m.tromKeer = t.keer; }
          if (p && d <= p.bereik && !!m.opMuur === !!a.opMuur) { m.paveseTot = stapNr + stappen(1); m.paveseDeel = p.deel; }
        }
      }
    }
    for (const a of opgebruikt) legerVan(a).sneuvel(a);
    if (opgebruikt.length) { opVerandering(); opStand(); }
  }
  // Bridge Cart (Store, 0.182.0): staat hij stil aan het water, dan legt hij een houten brug van info.lengte tegels
  // (de kortste oversteek gaat voor) en is hij op. Een brug is een vak aarde met een laag houten dek (kaart.brug, kaart.lift).
  const bruggen = [];   // [vak, richting]: voor bewaren en terugzetten
  function zetBrugVak(vak, richting) {
    if (!kaart.brug) kaart.brug = new Uint8Array(N);
    if (!kaart.lift) kaart.lift = new Uint8Array(N);
    kaart.grond[vak] = GROND.AARDE;
    kaart.object[vak] = OBJECT.GEEN;
    kaart.lift[vak] = 3;
    kaart.brug[vak] = richting;
    kaart.liftNiveaus = null;
  }
  const isOpenWater = (x, y) => x >= 0 && y >= 0 && x < B && y < H && kaart.grond[y * B + x] === GROND.WATER && !(kaart.ijs && kaart.ijs[y * B + x]) && !(kaart.brug && kaart.brug[y * B + x]);
  function brugBeurt(a, info) {
    if (a.pad || a.opMuur || a.klimt) return false;
    const x0 = Math.floor(a.x), y0 = Math.floor(a.y);
    let beste = null;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      if (!isOpenWater(x0 + dx, y0 + dy)) continue;
      let n = 0;
      while (n < info.lengte && isOpenWater(x0 + dx * (n + 1), y0 + dy * (n + 1))) n++;
      const ex = x0 + dx * (n + 1), ey = y0 + dy * (n + 1);
      const over = ex >= 0 && ey >= 0 && ex < B && ey < H && !isOpenWater(ex, ey);
      const score = over ? 100 - n : n;
      if (!beste || score > beste.score) beste = { dx, dy, n, score };
    }
    if (!beste) return false;
    const vakken = new Set();
    for (let i = 1; i <= beste.n; i++) {
      const vak = (y0 + beste.dy * i) * B + x0 + beste.dx * i;
      const richting = beste.dx ? 1 : 2;   // 1: je steekt over langs x, 2: langs y
      zetBrugVak(vak, richting);
      bruggen.push([vak, richting]);
      vakken.add(vak);
    }
    rook(a.x, a.y);
    geluid.speel('build_place', { x: a.x, y: a.y });
    opKaart(vakken);
    opMelding('Your bridge cart has laid a bridge.', a.team);
    return true;
  }
  // ---------------------------------------------------------------- Fortifications en de Moat Digger (0.205.0)
  // Alles werkt voor beide kanten: een val of klok van eigenaar 2 (rood, of de gast in een duel) treft team 0, en andersom.
  vestingLagen(kaart);
  const teamVanEigenaar = (o) => (o === ROOD ? VIJAND : SPELER);
  const isRuiter = (a) => { const d = krijgVan(a).def; return d.kazerne === 'stal' || d.soort === 'RUITER' || d.soort === 'BOOGRUITER'; };
  const VAL_KUIL = (bouwwerken && bouwwerken.kuil && bouwwerken.kuil.val) || { vast: 5, schade: 15, keer: 3 };
  const VAL_KRAAI = (bouwwerken && bouwwerken.kraaienpoot && bouwwerken.kraaienpoot.val) || { ruiterTraag: 0.5, schade: 2 };
  const GRAAF = (soorten.grachtgraver && soorten.grachtgraver.graaft) || { perTegel: 3, lijn: 12, max: 40, traag: 0.5 };
  // Hoe snel loopt iemand hier (krijgerStap): droge gracht en kraaienpoten.
  function vestingTraag(e) {
    if (e.opMuur || e.onderGrond) return 1;
    const v = vakVan(e);
    if (v < 0 || v >= N) return 1;
    let keer = kaart.greppel[v] === 1 ? GRAAF.traag : 1;
    if (kaart.val[v] === OBJECT.KRAAIENPOOT && teamVanEigenaar(kaart.valVan[v]) !== e.team && isRuiter(e)) keer *= VAL_KRAAI.ruiterTraag;
    return keer;
  }
  // Spike Pit en Caltrops Field, elke kwart seconde.
  const kuilTel = new Map();   // vak -> hoeveel vijanden erin zijn gevallen
  function valStap() {
    const elkeSeconde = stapNr % stappen(1) === 0;
    let weg = null;
    for (const lijst of alleLijsten()) {
      for (const a of lijst) {
        if (a.dood || a.opMuur || a.klimt || a.onderGrond) continue;
        const v = vakVan(a);
        const soort = v >= 0 && v < N ? kaart.val[v] : 0;
        if (!soort) continue;
        const team = teamVanEigenaar(kaart.valVan[v]);
        if (a.team === team) continue;
        if (soort === OBJECT.KUIL) {
          if (a.kuilVak === v) continue;   // niet twee keer in dezelfde kuil
          a.kuilVak = v;
          a.vastTot = stapNr + stappen(VAL_KUIL.vast);
          effect({ soort: 'klap', x: a.x, y: a.y, h: 2, duur: 320 });
          geluid.speel('axe_hit', { x: a.x, y: a.y });
          raak(a, VAL_KUIL.schade, null);
          kaart.valZien[v] = 1;
          const n = (kuilTel.get(v) || 0) + 1;
          kuilTel.set(v, n);
          if (n === 1) opMelding('Your spike pit caught an enemy!', team);
          if (n >= VAL_KUIL.keer) {
            kaart.val[v] = 0; kaart.valVan[v] = 0; kaart.valZien[v] = 0;
            kuilTel.delete(v);
            (weg = weg || new Set()).add(v);
            opMelding(`A spike pit caught ${VAL_KUIL.keer} enemies and is used up. Build a new one if you like.`, team);
          }
        } else if (soort === OBJECT.KRAAIENPOOT && elkeSeconde && isRuiter(a)) {
          raak(a, VAL_KRAAI.schade, null);
        }
      }
    }
    if (weg) { opKaart(weg); opVerandering(); }
  }
  // Cistern: wat binnen het bereik van een eigen regenbak brandt, gaat meteen uit.
  let bakken = [];   // [{ vak, x, y, van }]
  const BLUS = (bouwwerken && bouwwerken.regenbak && bouwwerken.regenbak.blus) || { straal: 6 };
  function zoekBakken() {
    bakken = [];
    for (let i = 0; i < N; i++) if (kaart.object[i] === OBJECT.REGENBAK && kaart.eigenaar[i]) bakken.push({ vak: i, x: (i % B) + 0.5, y: Math.floor(i / B) + 0.5, van: teamVanEigenaar(kaart.eigenaar[i]) });
  }
  function geblust(b) {
    const van = teamVanEigenaar(kaart.eigenaar[b.vak]);
    const bak = bakken.find((k) => k.van === van && kaart.object[k.vak] === OBJECT.REGENBAK && vastHypot(k.x - b.x, k.y - b.y) <= BLUS.straal + 0.5);
    if (!bak) return false;
    for (let i = effecten.length - 1; i >= 0; i--) { const f = effecten[i]; if (f.soort === 'brand' && f.x === b.x && f.y === b.y) effecten.splice(i, 1); }   // de vlammen weg
    effect({ soort: 'heel', kleur: '90, 160, 230', x: b.x, y: b.y, h: 6, duur: 900 });
    opMelding('Your cistern put out a fire.', van);
    return true;
  }
  // Alarm Bell: ziet de klok vijanden, dan luidt hij en lopen je soldaten die stilstaan naar de poort die het dichtst bij de vijand ligt.
  const KLOK = (bouwwerken && bouwwerken.alarmklok && bouwwerken.alarmklok.klok) || { zicht: 12, roep: 10, rust: 30 };
  const klokRust = new Map();   // vak -> stapNr tot hij weer mag luiden
  function klokStap() {
    for (let i = 0; i < N; i++) {
      if (kaart.object[i] !== OBJECT.ALARMKLOK || !kaart.eigenaar[i]) continue;
      if ((klokRust.get(i) || 0) > stapNr) continue;
      const team = teamVanEigenaar(kaart.eigenaar[i]);
      const kx = (i % B) + 0.5, ky = Math.floor(i / B) + 0.5;
      let vijand = null, min = KLOK.zicht + 0.001;
      for (const v of vijandenBinnen(kx, ky, KLOK.zicht, team)) {
        if (v.onderGrond || v.vermomd || v.stormVerborgen) continue;
        const d = vastHypot(v.x - kx, v.y - ky);
        if (d < min) { min = d; vijand = v; }
      }
      if (!vijand) continue;
      klokRust.set(i, stapNr + stappen(KLOK.rust));
      geluid.speel('church_bell', { x: kx, y: ky });
      effect({ soort: 'heel', kleur: '240, 200, 90', x: kx, y: ky, h: 30, duur: 1400 });
      // de eigen poort die het dichtst bij de vijand ligt
      let poort = -1, pd = Infinity;
      for (let j = 0; j < N; j++) {
        if (kaart.object[j] !== OBJECT.POORT || teamVanEigenaar(kaart.eigenaar[j]) !== team || !kaart.eigenaar[j]) continue;
        const d = vastHypot((j % B) + 0.5 - vijand.x, Math.floor(j / B) + 0.5 - vijand.y);
        if (d < pd) { pd = d; poort = j; }
      }
      let n = 0;
      if (poort >= 0) {
        for (const a of lijstTeam(team)) {
          const k = krijgVan(a);
          if (a.dood || a.opMuur || a.klimt || a.onderGrond || a.pad || k.doelwit || k.bevel || k.gracht || k.ing) continue;
          if (k.def.steun || k.def.geschut || k.def.alleenBouw || k.def.koning || k.def.held || !(k.def.schade > 0)) continue;
          if (vastHypot(a.x - kx, a.y - ky) > KLOK.roep) continue;
          const pad = zoekPad(a, poort);
          if (!pad) continue;
          zetPad(a, pad);
          n++;
        }
      }
      opMelding(n ? `The alarm bell rings: enemies are coming! ${n} ${n === 1 ? 'soldier runs' : 'soldiers run'} to the gate.` : 'The alarm bell rings: enemies are coming!', team);
    }
  }
  // De Moat Digger. graafGracht zet een klus klaar: de tegels van een rechte lijn. De gravers lopen erheen en
  // graven tegel voor tegel. Een gegraven tegel is een droge gracht (kaart.greppel 1).
  const graafKlussen = [];   // { team, eigenaar, todo: [vak], bezig: Map(vak -> graver), gravers: [e] }
  const gegravenDoor = new Map();   // vak -> de klus die hem groef (het water wacht tot die klaar is)
  const VESTING = new Set(['MUUR', 'POORT', 'TOREN', 'WACHTTOREN', 'MOORDGATENTOREN', 'BURCHT', 'BANIER_BLAUW', 'BANIER_ROOD'].map((n) => OBJECT[n]));
  function grachtLijn(van, naar) {
    const ax = van % B, ay = Math.floor(van / B), bx = naar % B, by = Math.floor(naar / B);
    const dx = Math.abs(bx - ax), dy = Math.abs(by - ay), sx = Math.sign(bx - ax), sy = Math.sign(by - ay);
    const uit = [ay * B + ax];
    let x = ax, y = ay, ix = 0, iy = 0;
    while ((ix < dx || iy < dy) && uit.length < 64) {
      if ((1 + 2 * ix) * dy < (1 + 2 * iy) * dx) { x += sx; ix++; } else { y += sy; iy++; }
      uit.push(y * B + x);
    }
    return uit;
  }
  // Waarom hier geen gracht kan ('' = het kan).
  function grachtReden(vak) {
    if (vak < 0 || vak >= N) return 'off the map';
    if (kaart.grond[vak] === GROND.WATER) return 'this is water';
    if ((kaart.klif && kaart.klif[vak]) || (kaart.brug && kaart.brug[vak]) || (kaart.lift && kaart.lift[vak])) return 'the ground is too hard here';
    if (kaart.object[vak] !== OBJECT.GEEN) return 'something stands here';
    if (kaart.val[vak]) return 'there is a trap here';
    if (kaart.greppel[vak]) return 'this is already dug';
    const x = vak % B, y = Math.floor(vak / B);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        if (VESTING.has(kaart.object[ny * B + nx])) return 'too close to a wall (keep 1 tile free)';
      }
    }
    return '';
  }
  const grachtTelling = (eigenaar) => {
    let n = 0;
    for (let i = 0; i < N; i++) if (kaart.greppel[i] && kaart.greppelVan[i] === eigenaar) n++;
    for (const k of graafKlussen) if (k.eigenaar === eigenaar) n += k.todo.length;
    return n;
  };
  // Voor het voorbeeld in beeld: de tegels van de lijn, met ok of niet.
  function grachtVoorbeeld(van, naar) {
    return grachtLijn(van, naar).slice(0, GRAAF.lijn).map((v) => ({ x: v % B, y: Math.floor(v / B), ok: !grachtReden(v) }));
  }
  // Geeft het aantal tegels dat gegraven gaat worden, of 0 (past nergens), -1 (maximum bereikt), -2 (geen graver).
  function graafGracht(wie, van, naar, eigenaar = 1) {
    const gravers = (wie || []).filter((e) => !e.dood && krijgVan(e).def.graaft);
    if (!gravers.length) return -2;
    let tegels = grachtLijn(van, naar).slice(0, GRAAF.lijn).filter((v) => !grachtReden(v));
    for (const k of graafKlussen) tegels = tegels.filter((v) => !k.todo.includes(v));
    if (!tegels.length) return 0;
    const ruimte = GRAAF.max - grachtTelling(eigenaar);
    if (ruimte <= 0) return -1;
    tegels = tegels.slice(0, ruimte);
    stopGraaf(gravers);
    const klus = { team: gravers[0].team, eigenaar, todo: tegels, bezig: new Map(), gravers };
    graafKlussen.push(klus);
    for (const e of gravers) {
      const k = krijgVan(e);
      k.gracht = klus; k.graafVak = -1; k.graafTot = 0; k.bevel = null; k.doelwit = null;
      if (e.pad) zetPad(e, null);
    }
    return tegels.length;
  }
  function stopGraaf(wie) {
    for (const e of wie || []) {
      const k = krijgVan(e);
      if (!k.gracht) continue;
      if (k.graafVak >= 0) k.gracht.bezig.delete(k.graafVak);
      k.gracht.gravers = k.gracht.gravers.filter((g) => g !== e);
      k.gracht = null; k.graafVak = -1; k.graafTot = 0;
      zetHouding(e, null);
    }
  }
  function graverDenk(e, k) {
    const klus = k.gracht;
    if (!(k.graafVak >= 0)) {
      let beste = -1, min = Infinity;
      for (const v of klus.todo) {
        if (klus.bezig.has(v)) continue;
        const d = verVan(e, v);
        if (d < min) { min = d; beste = v; }
      }
      if (beste < 0) {
        stopGraaf([e]);
        // Klaar: stap uit de gracht, anders kan het water er niet in.
        const hier = vakVan(e);
        if (kaart.greppel[hier] && !e.pad) {
          const hx = hier % B, hy = Math.floor(hier / B);
          let uit = -1;
          for (let r = 1; r <= 3 && uit < 0; r++) for (let dy = -r; dy <= r && uit < 0; dy++) for (let dx = -r; dx <= r && uit < 0; dx++) {
            const w = (hy + dy) * B + hx + dx;
            if (hx + dx >= 0 && hy + dy >= 0 && hx + dx < B && hy + dy < H && !kaart.greppel[w] && wegvinder.isVrij(hx + dx, hy + dy, e.team)) uit = w;
          }
          if (uit >= 0) { const pad = zoekPad(e, uit); if (pad) zetPad(e, pad); }
        }
        if (!klus.todo.length) {
          const i = graafKlussen.indexOf(klus);
          if (i >= 0) { graafKlussen.splice(i, 1); opMelding('Your moat digger is done. A dry moat slows enemies down; once it touches water, it fills up.', e.team); }
        }
        return false;
      }
      if (grachtReden(beste)) { klus.todo = klus.todo.filter((v) => v !== beste); return true; }
      k.graafVak = beste; k.graafTot = 0;
      klus.bezig.set(beste, e);
    }
    const v = k.graafVak;
    if (verVan(e, v) > 0.7) {
      if (!e.pad) {
        const pad = zoekPad(e, v);
        if (!pad) { klus.todo = klus.todo.filter((t) => t !== v); klus.bezig.delete(v); k.graafVak = -1; return true; }
        zetPad(e, pad);
      }
      return true;
    }
    if (e.pad) zetPad(e, null);
    if (!k.graafTot) k.graafTot = stapNr + stappen(GRAAF.perTegel);
    zetHouding(e, 'sla');
    if (stapNr % stappen(0.75) === 0) effect({ soort: 'klap', x: e.x + 0.3, y: e.y + 0.2, h: 0, duur: 260 });
    if (stapNr < k.graafTot) return true;
    zetHouding(e, null);
    klus.todo = klus.todo.filter((t) => t !== v);
    klus.bezig.delete(v);
    k.graafVak = -1; k.graafTot = 0;
    if (!grachtReden(v)) {
      kaart.greppel[v] = 1;
      kaart.greppelVan[v] = klus.eigenaar;
      gegravenDoor.set(v, klus);
      geluid.speel('build_working', { x: e.x, y: e.y });
      opKaart(new Set([v]));
      opVerandering();
    }
    return true;
  }
  // Water: een droge gracht die aan water grenst, loopt vol (elke halve seconde een tegel verder).
  // Behalve als de tegenstander dan nergens meer bij je burcht kan komen (of jij niet bij de zijne):
  // dan blijft die tegel een dam van aarde (kaart.greppel 3). Zo kan een gracht een potje nooit vastzetten.
  const isNat = (v) => kaart.grond[v] === GROND.WATER && !(kaart.ijs && kaart.ijs[v]) && !(kaart.brug && kaart.brug[v]);
  const damGemeld = new Set();
  function blijftBereikbaar(nat) {
    const [a, b] = kaart.start || [];
    if (!a || !b) return true;
    const begin = a.y * B + a.x, doel = b.y * B + b.x;
    const gezien = new Uint8Array(N);
    const stapel = [begin];
    gezien[begin] = 1;
    while (stapel.length) {
      const v = stapel.pop();
      if (v === doel) return true;
      const x = v % B, y = (v - x) / B;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const w = ny * B + nx;
        if (gezien[w] || nat.has(w) || isNat(w) || (kaart.klif && kaart.klif[w])) continue;
        const o = kaart.object[w];
        if (o === OBJECT.STEEN || o === OBJECT.IJZER) continue;
        gezien[w] = 1;
        stapel.push(w);
      }
    }
    return false;
  }
  const iemandOp = (v) => alleLijsten().some((l) => l.some((a) => !a.dood && !a.opMuur && !a.onderGrond && vakVan(a) === v));
  function waterStap() {
    for (let i = graafKlussen.length - 1; i >= 0; i--) {
      const k = graafKlussen[i];
      k.gravers = k.gravers.filter((g) => !g.dood && krijgVan(g).gracht === k);
      if (!k.gravers.length) graafKlussen.splice(i, 1);
    }
    const kandidaten = [];
    // Zolang er aan een lijn nog gegraven wordt, wacht het water in die lijn: anders sluit de gracht de graver zelf in.
    // Is de lijn klaar, dan stroomt het water erin door.
    for (let v = 0; v < N; v++) {
      if (kaart.greppel[v] !== 1) continue;
      const klus = gegravenDoor.get(v);
      if (klus && graafKlussen.includes(klus)) continue;
      const x = v % B, y = (v - x) / B;
      if ((x > 0 && isNat(v - 1)) || (x < B - 1 && isNat(v + 1)) || (y > 0 && isNat(v - B)) || (y < H - 1 && isNat(v + B))) kandidaten.push(v);
    }
    if (!kandidaten.length) return;
    const nat = new Set();
    const veranderd = new Set();
    for (const v of kandidaten) {
      if (iemandOp(v)) continue;
      if (!blijftBereikbaar(new Set([...nat, v]))) {
        kaart.greppel[v] = 3;
        veranderd.add(v);
        const van = kaart.greppelVan[v];
        if (!damGemeld.has(van)) { damGemeld.add(van); opMelding('The water stops at a dam of earth: one dry crossing always stays open, or nobody could ever reach the other keep.', teamVanEigenaar(van)); }
        continue;
      }
      nat.add(v);
    }
    for (const v of nat) {
      kaart.grondVoor[v] = kaart.grond[v] + 1;
      kaart.grond[v] = GROND.WATER;
      kaart.greppel[v] = 2;
      veranderd.add(v);
    }
    if (nat.size) geluid.speel('ram_hit', { x: (kandidaten[0] % B) + 0.5, y: Math.floor(kandidaten[0] / B) + 0.5, volume: 0.3 });
    if (veranderd.size) { opKaart(veranderd); opVerandering(); }
  }
  let heeftVesting = false;   // staat er iets van Fortifications of een gracht? Anders slaan we de stappen over.
  function zoekVesting() {
    zoekBakken();
    heeftVesting = graafKlussen.length > 0 || bakken.length > 0 || kaart.val.some((v) => v > 0) || kaart.greppel.some((v) => v > 0) || kaart.opbouw.some((v) => v > 0) || kaart.object.includes(OBJECT.ALARMKLOK);
  }
  // 0.209.0 Beacon Fire: wie binnen 8 tegels van een baken op een eigen toren staat, is te zien, ook een sluipmoordenaar of Lysbet.
  function bakenStap() {
    const straal = (bouwwerken && bouwwerken.baken && bouwwerken.baken.baken && bouwwerken.baken.baken.straal) || 8;
    for (let i = 0; i < N; i++) {
      if (kaart.opbouw[i] !== OBJECT.BAKEN || kaart.object[i] !== OBJECT.TOREN) continue;
      const team = teamVanEigenaar(kaart.opbouwVan[i]);
      const bx = (i % B) + 0.5, by = Math.floor(i / B) + 0.5;
      for (const v of vijandenBinnen(bx, by, straal, team)) v.gezienBaken = stapNr + stappen(1.5);
    }
  }
  // 0.209.0 Drawbridge: de gracht in een rechte lijn van de ophaalbrug af (tot 4 tegels) blijft een droge dam, zodat je erover kunt.
  function brugStap() {
    const veranderd = new Set();
    for (let i = 0; i < N; i++) {
      if (kaart.opbouw[i] !== OBJECT.OPHAALBRUG || kaart.object[i] !== OBJECT.POORT) continue;
      const x = i % B, y = (i - x) / B;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (let k = 1; k <= 4; k++) {
          const nx = x + dx * k, ny = y + dy * k;
          if (nx < 0 || ny < 0 || nx >= B || ny >= H) break;
          const v = ny * B + nx;
          if (!kaart.greppel[v]) break;
          if (kaart.greppel[v] === 3) continue;
          if (kaart.greppel[v] === 2 && kaart.grondVoor[v]) kaart.grond[v] = kaart.grondVoor[v] - 1;
          kaart.grondVoor[v] = 0;
          kaart.greppel[v] = 3;
          veranderd.add(v);
        }
      }
    }
    if (veranderd.size) { opKaart(veranderd); opVerandering(); }
  }
  function vestingStap() {
    if (stapNr % stappen(0.5) === 0) zoekVesting();
    if (!heeftVesting) return;
    if (stapNr % stappen(0.25) === 0) valStap();
    if (stapNr % stappen(0.5) === 0) { klokStap(); brugStap(); waterStap(); bakenStap(); }
  }
  // Smoke Wagon (Store, 0.182.0): een rookwolk op de dichtstbijzijnde vijandelijke schutters. Wie erin staat, ziet en schiet niet ver.
  const wolken = [];   // { x, y, straal, tot, team, zicht }
  function rookBeurt(a, info) {
    if (a.rookKlaar > stapNr) return;
    let doel = null, min = info.bereik + 0.001;
    for (const v of vijandenBinnen(a.x, a.y, info.bereik, a.team)) {
      const kv = krijgVan(v);
      if (!isSchutter(kv) || kv.def.staand) continue;
      const d = vastHypot(v.x - a.x, v.y - a.y);
      if (d < min) { min = d; doel = v; }
    }
    if (!doel) return;
    wolken.push({ x: doel.x, y: doel.y, straal: info.straal, tot: stapNr + stappen(info.duur), team: a.team, zicht: info.zicht });
    effect({ soort: 'rookwolk', x: doel.x, y: doel.y, straal: info.straal, duur: info.duur * 1000 });
    a.rookKlaar = stapNr + stappen(info.elke);
  }
  function wolkenStap() {
    for (let i = wolken.length - 1; i >= 0; i--) {
      const w = wolken[i];
      if (stapNr >= w.tot) { wolken.splice(i, 1); continue; }
      for (const v of vijandenBinnen(w.x, w.y, w.straal, w.team)) { v.rookTot = stapNr + stappen(0.6); v.rookZicht = w.zicht; }
    }
  }
  // Field Forge (Store, 0.182.0): herstelt eigen belegeringstuig in de buurt, info.per van het leven per seconde.
  const isTuig = (d) => !!(d && (d.alleenBouw || d.ladder || d.staand || d.geschut || d.belegering));
  function smidseBeurt(a, info, lijst) {
    for (const m of lijst) {
      if (m.dood || m === a) continue;
      const dm = krijgVan(m).def;
      if (!isTuig(dm) || vastHypot(m.x - a.x, m.y - a.y) > info.bereik) continue;
      const max = m.levenMax || dm.leven;
      if (!(m.leven < max)) continue;
      m.smidseRest = (m.smidseRest || 0) + max * info.per * 0.5;
      const erbij = Math.floor(m.smidseRest);
      if (erbij > 0) { m.smidseRest -= erbij; m.leven = Math.min(max, m.leven + erbij); effect({ soort: 'heel', kleur: '255, 190, 110', x: m.x, y: m.y, h: m.hoogte || 0, duur: 500 }); }
    }
  }
  function heldBeurt(held) {
    if (held.berserkActief && !(held.berserkTot > stapNr)) held.berserkActief = false;   // de rode gloed gaat uit
    // Een held krijgt langzaam zijn leven terug: weinig midden in een gevecht, meer als hij even
    // geen klap heeft gehad (CONFIG.held). Elke halve seconde; hele punten, de rest spaart hij op.
    if (held.levenMax && held.leven > 0 && held.leven < held.levenMax) {
      const H = CONFIG.held;
      const rust = !(held.geraaktStap > stapNr - stappen(H.rustNa));
      held.herstelRest = (held.herstelRest || 0) + held.levenMax * (rust ? H.herstel : H.herstelInGevecht) * 0.5;
      const erbij = Math.floor(held.herstelRest);
      if (erbij > 0) { held.herstelRest -= erbij; held.leven = Math.min(held.levenMax, held.leven + erbij); }
    }
    const def = krijgVan(held).def;
    const aura = def.aura;
    if (def.leeuw && !isBot(held)) leeuwBeurt(held, def.leeuw);
    if (aura && aura.schutterBereik) {
      for (const e of lijstVan(held.team)) {
        if (e.dood || e === held || !isSchutter(krijgVan(e))) continue;
        if (vastHypot(e.x - held.x, e.y - held.y) <= aura.bereik) e.bereikKeer = aura.schutterBereik;
      }
    }
    // Aleid: de soldaten om haar heen incasseren minder schade. Elke halve seconde opnieuw, een seconde geldig.
    if (aura && aura.minderSchade) {
      for (const e of lijstVan(held.team)) {
        if (e.dood || e === held) continue;
        if (vastHypot(e.x - held.x, e.y - held.y) <= aura.bereik) e.auraTot = stapNr + stappen(1);
      }
      held.auraMinder = aura.minderSchade;
    }
    // Wessel Young: vijanden dichtbij hem doen de helft van de schade. Elke halve seconde opnieuw, een seconde geldig.
    if (aura && aura.vijandMinder) {
      for (const v of vijandenBinnen(held.x, held.y, aura.bereik, held.team)) { v.zwakTot = stapNr + stappen(1); v.zwakMinder = aura.vijandMinder; }
    }
    // Lambrecht: beschadigde eigen bouwwerken in de buurt worden langzaam hersteld.
    if (aura && aura.herstelPerSeconde) {
      for (const { s, max } of beschadigdBinnen(held.x, held.y, aura.bereik, 1)) s.leven = Math.min(max, s.leven + max * aura.herstelPerSeconde * 0.5);
      balkenBij();
    }
    // Winkelhelden (0.156.0). Odila: eigen soldaten in de buurt genezen langzaam.
    if (aura && aura.helingSoldaten) {
      for (const m of lijstVan(held.team)) {
        if (m.dood || m === held) continue;
        const max = m.levenMax || krijgVan(m).def.leven || 0;
        if (!max || m.leven >= max || vastHypot(m.x - held.x, m.y - held.y) > aura.bereik) continue;
        m.odilaRest = (m.odilaRest || 0) + max * aura.helingSoldaten * 0.5;
        const erbij = Math.floor(m.odilaRest);
        if (erbij > 0) { m.odilaRest -= erbij; m.leven = Math.min(max, m.leven + erbij); }
      }
    }
    // Dirk: eigen ruiters in de buurt rijden sneller. Morwen: vijanden in de buurt lopen trager. Een seconde geldig.
    if (aura && aura.ruiterSnelheid) {
      for (const m of lijstVan(held.team)) if (!m.dood && m !== held && krijgVan(m).def.kazerne === 'stal' && vastHypot(m.x - held.x, m.y - held.y) <= aura.bereik) { m.snelTot = stapNr + stappen(1); m.snelKeer = aura.ruiterSnelheid; }
    }
    if (aura && aura.vijandTraag) {
      for (const v of vijandenBinnen(held.x, held.y, aura.bereik, held.team)) { v.traagTot = stapNr + stappen(1); v.traagKeer = aura.vijandTraag; }
    }
  }
  // Lysbet (0.159.0): de vermomming valt af. aanval: zij begint (drie tellen stil, dan de Backstab).
  function ontmasker(e, aanval) {
    e.vermomdTot = 0;
    e.vermomd = false;
    rook(e.x, e.y);
    const a = krijgVan(e).def.ability || {};
    if (aanval) { e.stilTot = stapNr + stappen(a.stil || 3); krijgVan(e).dolkStoot = a.dolk || 3; }
    e.heldKlaar = stapNr + stappen(a.wacht || 120);   // de wachttijd telt vanaf het einde van de vermomming
    geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
  }
  // Hugo (0.175.0, 0.178.0): de speler tikt een begin- en een eindpunt aan, hoogstens 15 vakjes uit elkaar.
  // Hugo loopt naar het begin, gaat het gat in en graaft onder de grond naar het eind: 2 seconden per vakje
  // (a.graaf). Een gouden pijl laat zien waar hij is. Komt hij boven, dan is de tunnel anderhalve minuut open,
  // alleen voor Hugo's team. Wie erdoor gaat, gaat bij het ene gat naar beneden en komt bij het andere boven;
  // onder de grond is hij niet te zien en niet te raken (wegvinden.js: knoop 2N + vak).
  const tunnels = [];
  const vrijeGrond = (vak) => kaart.grond[vak] !== GROND.WATER && !(kaart.klif && kaart.klif[vak]) && (kaart.object[vak] === OBJECT.GEEN || kaart.object[vak] === OBJECT.BOOM);
  const vakMidden = (v) => ({ x: (v % B) + 0.5, y: Math.floor(v / B) + 0.5 });
  function tunnelLijn(begin, eind) {
    let x = begin % B, y = Math.floor(begin / B);
    const ex = eind % B, ey = Math.floor(eind / B);
    const vakken = [begin];
    const dx = Math.abs(ex - x), dy = Math.abs(ey - y);
    const sx = Math.sign(ex - x), sy = Math.sign(ey - y);
    let fout = 0;
    // afwisselend een stap in x en in y, zodat de lijn recht blijft maar nooit schuin over een hoek gaat
    while (x !== ex || y !== ey) {
      if (y === ey || (x !== ex && fout + dy <= dx - fout)) { x += sx; fout += dy; }
      else { y += sy; fout -= dx; }
      vakken.push(y * B + x);
    }
    return vakken;
  }
  function tunnelKeur(e, begin, eind, a) {
    if (!(begin >= 0 && begin < B * H) || !(eind >= 0 && eind < B * H)) return 'tap a spot on the map';
    if (!vrijeGrond(begin)) return 'the tunnel must start on open ground';
    if (eind === begin) return 'the end must be somewhere else';
    if (!vrijeGrond(eind)) return 'the tunnel must end on open ground';
    const lengte = Math.hypot((eind % B) - (begin % B), Math.floor(eind / B) - Math.floor(begin / B));
    if (lengte > (a.lengte || 15) + 0.01) return `a tunnel is at most ${a.lengte || 15} tiles long`;
    return '';
  }
  // Een gat in de grond: een effect dat blijft staan zolang het gat er is (tunnelStap houdt het in leven).
  function maakGat(v, ms) {
    const m = vakMidden(v);
    const f = { soort: 'tunnel', x: m.x, y: m.y, duur: ms };
    effect(f);
    rook(m.x, m.y);
    return f;
  }
  const houdGat = (f, ms) => { if (f) f.duur = performance.now() - f.van + ms; };
  function openTunnel(e, begin, eind, a, gatIn = null, vakken = tunnelLijn(begin, eind)) {
    const t = { vakken, team: e.team, tot: stapNr + stappen(a.open), in: begin, uit: eind, gaten: [] };
    tunnels.push(t);
    wegvinder.zetTunnel(vakken, t.team, true);
    wegvinder.herbereken();
    const ms = a.open * 1000;
    t.gaten.push(gatIn || maakGat(begin, ms), maakGat(eind, ms));
    houdGat(t.gaten[0], ms);
    // een stippellijn van aarde over de tunnel, zodat je ziet waar hij loopt
    t.lijn = { soort: 'tunnellijn', vakken, duur: ms };
    effect(t.lijn);
    geluid.speel('wall_collapse', { x: (eind % B) + 0.5, y: Math.floor(eind / B) + 0.5, volume: 0.6 });
    return t;
  }
  // Hugo graaft. Fase 'loop': hij loopt naar het begin. Fase 'graaf': onder de grond, a.graaf seconden per vakje.
  function begraaf(e, begin, eind, a) {
    const vakken = tunnelLijn(begin, eind);
    e.graaf = { begin, eind, vakken, a, fase: 'loop', deel: 0, gat: null, pijl: null, pogingen: 0 };
    krijgVan(e).doelwit = null;
    krijgVan(e).bevel = null;
    if (e.soldaat) e.soldaat.doel = -1;
    if (vakVan(e) !== begin) zetPad(e, zoekPad(e, begin));
  }
  function stopGraaf(e, terug) {
    const g = e.graaf;
    if (!g) return;
    e.graaf = null;
    if (g.pijl) g.pijl.duur = 0;
    if (g.gat) g.gat.duur = 0;
    if (terug) e.heldKlaar = stapNr;   // niet gegraven: de ability is meteen weer klaar
  }
  function graafBeurt(e) {
    const g = e.graaf;
    const k = krijgVan(e);
    k.doelwit = null;
    if (g.fase === 'loop') {
      const hier = vakVan(e);
      if (e.pad) {
        // Een ander bevel van de speler (de route gaat ergens anders heen): dan graaft hij niet.
        if (e.pad[e.pad.length - 1] !== g.begin) stopGraaf(e, true);
        return;
      }
      if (hier !== g.begin || e.onderGrond) {
        if (e.soldaat && e.soldaat.doel >= 0 && e.soldaat.doel !== g.begin) { stopGraaf(e, true); return; }
        const pad = ++g.pogingen <= 3 ? zoekPad(e, g.begin) : null;
        if (pad && pad.length) zetPad(e, pad);
        else if (g.pogingen > 3) stopGraaf(e, true);
        return;
      }
      // Hij staat bij het begin: het gat in.
      g.fase = 'graaf';
      g.deel = 0;
      const m = vakMidden(g.begin);
      e.x = m.x; e.y = m.y; e.vorigeX = e.x; e.vorigeY = e.y;
      e.onderGrond = true;
      g.gat = maakGat(g.begin, 60000);
      g.pijl = { soort: 'graaf', e, vakken: g.vakken, g, duur: 60000 };
      effect(g.pijl);
      geluid.speel('stone_chisel', { x: e.x, y: e.y });
      return;
    }
    // Onder de grond: een vakje per a.graaf seconden.
    if (e.pad) zetPad(e, null);
    if (e.soldaat) e.soldaat.doel = -1;
    e.onderGrond = true;
    const laatste = g.vakken.length - 1;
    g.deel = Math.min(laatste, g.deel + 1 / (perSeconde * (g.a.graaf || 2)));
    const i = Math.min(laatste - 1, Math.floor(g.deel));
    const u = g.deel - i;
    const p = vakMidden(g.vakken[i]);
    const q = vakMidden(g.vakken[Math.min(laatste, i + 1)]);
    const nx = p.x + (q.x - p.x) * u;
    const ny = p.y + (q.y - p.y) * u;
    if (Math.abs((nx - e.x) - (ny - e.y)) > 0.001) e.kijkt = (nx - e.x) - (ny - e.y) > 0 ? 1 : -1;
    e.x = nx; e.y = ny;
    houdGat(g.gat, 60000);
    houdGat(g.pijl, 60000);
    if (stapNr % stappen(1) === 0) geluid.speel('stone_chisel', { x: e.x, y: e.y, volume: 0.5 });
    if (g.deel < laatste) return;
    // Erdoor: de tunnel gaat open en Hugo komt boven bij het eind.
    const m = vakMidden(g.eind);
    e.x = m.x; e.y = m.y; e.vorigeX = e.x; e.vorigeY = e.y;
    e.onderGrond = false;
    g.pijl.duur = 0;
    openTunnel(e, g.begin, g.eind, g.a, g.gat, g.vakken);
    e.graaf = null;
    effect({ soort: 'heldtekst', e, h: 0, tekst: 'Through!', kleur: '#f3d37a', duur: 1600 });
  }
  function tunnelStap() {
    for (let i = tunnels.length - 1; i >= 0; i--) {
      const t = tunnels[i];
      if (stapNr < t.tot) {
        const ms = ((t.tot - stapNr) / perSeconde) * 1000;
        for (const f of t.gaten) houdGat(f, ms);
        houdGat(t.lijn, ms);
        continue;
      }
      tunnels.splice(i, 1);
      for (const f of t.gaten) f.duur = 0;
      if (t.lijn) t.lijn.duur = 0;
      wegvinder.zetTunnel(t.vakken, t.team, false);
      wegvinder.herbereken();
      // Wie nog in de tunnel zit, komt er bij het dichtstbijzijnde gat uit.
      for (const m of lijstVan(t.team)) {
        if (m.dood || !m.onderGrond || m.graaf) continue;
        const hier = vakVan(m);
        if (wegvinder.isTunnel(hier, t.team)) continue;   // een andere tunnel over dezelfde vakken is nog open
        const k = t.vakken.indexOf(hier);
        const uit = vakMidden(k >= 0 && k < (t.vakken.length - 1) / 2 ? t.in : t.uit);
        m.x = uit.x; m.y = uit.y; m.vorigeX = m.x; m.vorigeY = m.y; m.onderGrond = false;
        zetPad(m, null);
        rook(m.x, m.y);
      }
      // Wie nog op weg was door deze tunnel, zoekt een nieuwe route.
      for (const m of lijstVan(t.team)) if (!m.dood && m.pad && m.pad.some((n) => n >= 2 * B * H)) zetPad(m, null);
    }
  }
  // Wie onder de grond stilstaat (zijn route viel weg), loopt naar het dichtstbijzijnde gat.
  function onderGrondStap() {
    for (const m of spelers()) {
      if (m.dood || !m.onderGrond || m.pad || m.graaf) continue;
      const hier = vakVan(m);
      const t = tunnels.find((o) => o.team === m.team && o.vakken.includes(hier));
      if (!t) { m.onderGrond = false; continue; }
      const k = t.vakken.indexOf(hier);
      const gat = k < (t.vakken.length - 1) / 2 ? t.in : t.uit;
      const pad = gat === hier ? [hier] : zoekPad(m, gat);
      if (pad && pad.length) zetPad(m, pad);
    }
  }
  // Amara (0.159.0): haar leeuw. Er is er een; sneuvelt hij, dan komt er na een minuut een nieuwe.
  function wijkUit(e, k) {
    let dichtst = null, min = k.def.wijk;
    for (const v of vijandenBinnen(e.x, e.y, k.def.wijk, e.team)) {
      if (v.dood || isSchutter(krijgVan(v)) || vreedzaam(krijgVan(v))) continue;
      const d = vastHypot(v.x - e.x, v.y - e.y);
      if (d <= min) { min = d; dichtst = v; }
    }
    if (!dichtst) return false;
    const dx = e.x - dichtst.x, dy = e.y - dichtst.y, l = vastHypot(dx, dy) || 1;
    for (const ver of [3.5, 2.5, 1.5]) {
      const tx = Math.floor(e.x + (dx / l) * ver), ty = Math.floor(e.y + (dy / l) * ver);
      if (tx < 0 || ty < 0 || tx >= B || ty >= H || !vrijVoor(ty * B + tx, e.team)) continue;
      const pad = zoekPad(e, ty * B + tx);
      if (!pad) continue;
      zetPad(e, pad);
      zetHouding(e, null);
      e.wijkTot = stapNr + stappen(1.5);
      return true;
    }
    return false;
  }
  // Houndmaster (Store, 0.182.0): zijn honden. Zolang hij leeft komt een gevallen hond na info.terug seconden terug.
  // Ze vallen aan wat hij aanvalt; anders blijven ze bij hem.
  // Illusionist (0.182.0): spiegelbeelden van een soldaat in de buurt, alleen als er vijanden zijn.
  const kanSpiegelen = (d) => d && !d.held && !d.koning && !d.metgezel && !d.alleenBouw && !d.ladder && !d.bouwt && !d.steun && !d.staand && !d.geschut;
  function schijnBeurt(a, info) {
    if (a.schijnKlaar > stapNr || !vijandenBinnen(a.x, a.y, 10, a.team).length) return;
    let bron = null, min = info.bereik;
    const l = legerVan(a);
    for (const m of l.lijst) {
      if (m.dood || m === a || m.schijn || m.geest || m.opMuur || !kanSpiegelen(soorten[m.soldaat.sleutel])) continue;
      const d = vastHypot(m.x - a.x, m.y - a.y);
      if (d <= min) { min = d; bron = m; }
    }
    if (!bron) return;
    for (let i = 0; i < info.aantal; i++) {
      const c = l.geef(bron.soldaat.sleutel, vakVan(bron), 2, true);
      if (!c) break;
      c.schijn = true;
      c.leven = c.levenMax = info.leven;
      c.schijnTot = stapNr + stappen(info.duur);
      rook(c.x, c.y);
    }
    a.schijnKlaar = stapNr + stappen(info.elke);
  }
  // Wardweaver (0.182.0): een schild om de zwaarst gewonde soldaat in de buurt die er nog geen heeft.
  function wardBeurt(a, info, lijst) {
    if (a.wardKlaar > stapNr) return;
    let beste = null, deel = 2;
    for (const m of lijst) {
      if (m.dood || m === a || m.wardHp > 0 || m.schijn) continue;
      if (vastHypot(m.x - a.x, m.y - a.y) > info.bereik) continue;
      const max = m.levenMax || krijgVan(m).def.leven || 1;
      const d = m.leven / max;
      if (d < deel) { deel = d; beste = m; }
    }
    if (!beste) return;
    beste.wardHp = info.hp;
    effect({ soort: 'heel', kleur: '140, 180, 255', x: beste.x, y: beste.y, h: beste.hoogte || 0, duur: 900 });
    a.wardKlaar = stapNr + stappen(info.elke);
  }
  // Thorn Witch (0.182.0): een doornhaag van info.lengte tegels dwars voor de dichtstbijzijnde vijand.
  // Wie erin staat loopt bijna niet (traag) en krijgt schrammen. Het blokkeert de weg niet echt (geen kaartobject).
  const hagen = [];   // { vakken: Set, tot, info, team }
  function doornBeurt(a, info) {
    if (a.doornKlaar > stapNr) return;
    let doel = null, min = info.bereik;
    for (const v of vijandenBinnen(a.x, a.y, info.bereik, a.team)) {
      if (v.opMuur) continue;
      const d = vastHypot(v.x - a.x, v.y - a.y);
      if (d < min) { min = d; doel = v; }
    }
    if (!doel) return;
    // dwars op de lijn heks-vijand, door de vijand heen
    const dx = doel.x - a.x, dy = doel.y - a.y, l = vastHypot(dx, dy) || 1;
    const px = -dy / l, py = dx / l;
    const vakken = new Set();
    const half = Math.floor(info.lengte / 2);
    for (let i = -half; i <= info.lengte - 1 - half; i++) {
      const x = Math.floor(doel.x + px * i), y = Math.floor(doel.y + py * i);
      if (x < 0 || y < 0 || x >= B || y >= H) continue;
      const v = y * B + x;
      if (!vrijVoor(v, doel.team)) continue;
      vakken.add(v);
      effect({ soort: 'doorn', x: x + 0.5, y: y + 0.5, duur: info.duur * 1000 });
    }
    if (!vakken.size) return;
    hagen.push({ vakken, tot: stapNr + stappen(info.duur), info, team: a.team });
    geluid.speel('heal', { x: doel.x, y: doel.y });
    a.doornKlaar = stapNr + stappen(info.elke);
  }
  function hagenStap() {
    for (let i = hagen.length - 1; i >= 0; i--) {
      const h = hagen[i];
      if (stapNr >= h.tot) { hagen.splice(i, 1); continue; }
      for (const v of lijstVan(h.team === SPELER ? VIJAND : SPELER)) {
        if (v.dood || v.opMuur || !h.vakken.has(vakVan(v))) continue;
        v.traagTot = stapNr + stappen(0.6);
        v.traagKeer = Math.min(v.traagKeer && v.traagTot > stapNr ? v.traagKeer : 1, h.info.traag);
        if (stapNr % stappen(1) === 0) raak(v, h.info.per, null);
      }
    }
  }
  function hondenBeurt(m, info) {
    if (!m.honden) m.honden = legerVan(m).lijst.filter((h) => !h.dood && h.soldaat && h.soldaat.sleutel === info.sleutel && !h.baasHeld).slice(0, info.aantal);   // na herladen
    m.honden = m.honden.filter((h) => !h.dood);
    if (m.honden.length < info.aantal) {
      if (!m.hondTerug) m.hondTerug = m.hondenEerst ? stapNr + stappen(info.terug || 45) : stapNr;
      if (stapNr >= m.hondTerug) {
        const h = legerVan(m).geef(info.sleutel, vakVan(m), 3, true);
        if (h) { m.honden.push(h); rook(h.x, h.y); }
        m.hondTerug = 0;
        if (m.honden.length >= info.aantal) m.hondenEerst = true;
      }
    }
    const km = krijgVan(m);
    for (const h of m.honden) {
      h.baasHeld = m;
      const kh = krijgVan(h);
      if (km.doelwit && !km.doelwit.dood) { kh.bevel = km.doelwit; continue; }
      if (!kh.doelwit && !h.pad && vastHypot(h.x - m.x, h.y - m.y) > 2.5) zetPad(h, zoekPad(h, vakVan(m)));
    }
  }
  function leeuwBeurt(held, info) {
    let l = held.leeuw;
    if (!l) l = legerVan(held).lijst.find((m) => !m.dood && m.soldaat && m.soldaat.sleutel === info.sleutel && (!m.baasHeld || m.baasHeld === held));   // na herladen
    if (l && l.dood) {
      if (!held.leeuwTerug) held.leeuwTerug = stapNr + stappen(info.terug || 60);
      l = null;
    }
    if (!l && (!held.leeuwTerug || stapNr >= held.leeuwTerug)) {
      l = legerVan(held).geef(info.sleutel, vakVan(held), 3, true);
      held.leeuwTerug = 0;
      if (l) { rook(l.x, l.y); geluid.speel('unit_ready_shout', { x: l.x, y: l.y }); }
    }
    held.leeuw = l || null;
    if (!l) return;
    l.baasHeld = held;
    const kl = krijgVan(l);
    const kh = krijgVan(held);
    if (kh.doelwit && !kh.doelwit.dood) { kl.bevel = kh.doelwit; return; }
    if (!kl.doelwit && vastHypot(l.x - held.x, l.y - held.y) > 2.5) zetPad(l, zoekPad(l, vakVan(held)));
  }
  // De ability van een held. Geeft een lege tekst als het lukte, anders de reden (de wachttijd loopt dan niet).
  function heldDaad(e, doel) {
    if (!e || e.dood) return 'your hero has fallen';
    const k = krijgVan(e);
    const a = k.def.ability;
    if (!a) return 'this soldier has no ability';
    if (e.heldKlaar > stapNr) return `${a.naam} is not ready yet`;
    if (a.soort === 'berserker') {
      e.berserkTot = stapNr + stappen(a.duur);
      e.berserkActief = true;
      bloed(e.x, e.y, (e.hoogte || 0) + 10, false);
      effect({ soort: 'gloed', e, h: e.hoogte || 0, duur: a.duur * 4000 });
      geluid.speel('horn_attack', { x: e.x, y: e.y });
      geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
    } else if (a.soort === 'windvlaag') {
      // Op haar doelwit, anders de dichtstbijzijnde vijand binnen haar bereik.
      const r = bereikVan(e, k) + 1;
      let doel = k.doelwit && !k.doelwit.dood && k.doelwit.team !== e.team && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) <= r ? k.doelwit : null;
      if (!doel) {
        let min = Infinity;
        for (const v of vijandenBinnen(e.x, e.y, r, e.team)) { const d = vastHypot(v.x - e.x, v.y - e.y); if (d < min) { min = d; doel = v; } }
      }
      if (!doel) return 'no enemy within her range';
      const geraakt = vijandenBinnen(doel.x, doel.y, a.straal, e.team);
      // Eerst een windvlaag naar het doel, dan de pijlenregen in een boog, en een cirkel waar hij inslaat.
      effect({ soort: 'pijl', wind: true, x1: e.x, y1: e.y, h1: (e.hoogte || 0) + 14, x2: doel.x, y2: doel.y, h2: (doel.hoogte || 0) + 8, duur: 160 + 45 * vastHypot(doel.x - e.x, doel.y - e.y) });
      for (let i = 0; i < 9; i++) {
        const hoek = i * 2.4;
        const r = (i % 3) * 0.8;
        effect({ soort: 'pijl', x1: e.x, y1: e.y, h1: (e.hoogte || 0) + 14, x2: doel.x + Math.cos(hoek) * r, y2: doel.y + Math.sin(hoek) * r, h2: (doel.hoogte || 0) + 2, duur: 420 + i * 40 + 45 * vastHypot(doel.x - e.x, doel.y - e.y) });
      }
      effect({ soort: 'inslag', x: doel.x, y: doel.y, h: doel.hoogte || 0, straal: a.straal, duur: 900 });
      geraakt.forEach((v) => raak(v, Math.max(1, Math.round(a.schade * dekkingVan(v))), e));
      geluid.speel('amb_wind', { x: e.x, y: e.y, duur: 1500, volume: 2.5 });
      for (let i = 0; i < 4; i++) setTimeout(() => geluid.speel('arrow_release', { x: e.x, y: e.y }), i * 110);
    } else if (a.soort === 'schildmuur') {
      // Aleid: iedereen van jou binnen de straal (zijzelf ook) incasseert acht seconden bijna niets.
      const maten = spelers().filter((m) => !m.dood && vastHypot(m.x - e.x, m.y - e.y) <= a.straal);
      for (const m of maten) { m.schildTot = stapNr + stappen(a.duur); m.schildMinder = a.minder; }
      maten.slice(0, 14).forEach((m) => effect({ soort: 'vonken', x: m.x, y: m.y, h: 14, duur: 900 }));
      geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
      geluid.speel('arrow_hit_shield', { x: e.x, y: e.y });
    } else if (a.soort === 'noodherstel') {
      const lijst = beschadigdBinnen(e.x, e.y, a.straal, 1);
      if (!lijst.length) return 'nothing of yours nearby is damaged';
      for (const { s, max } of lijst) {
        s.leven = Math.min(max, s.leven + max * a.deel);
      }
      for (const { vak } of lijst) {
        effect({ soort: 'vonken', x: (vak % B) + 0.5, y: Math.floor(vak / B) + 0.5, h: 18, duur: 1200 });
      }
      balkenBij();
      geluid.speel('stone_chisel', { x: e.x, y: e.y });
      setTimeout(() => geluid.speel('stone_chisel', { x: e.x, y: e.y }), 300);
      geluid.speel('heal', { x: e.x, y: e.y });
    } else if (a.soort === 'vrede') {
      // Wessel Young: vijandelijke soldaten binnen de straal stoppen tien seconden met vechten (ze blijven staan).
      const lijst = vijandenBinnen(e.x, e.y, a.straal, e.team).filter((v) => !v.torenPost);
      if (!lijst.length) return 'no enemy close enough';
      for (const v of lijst) {
        v.vastTot = stapNr + stappen(a.duur);
        effect({ soort: 'vonken', x: v.x, y: v.y, h: (v.hoogte || 0) + 14, duur: 900 });
      }
      effect({ soort: 'inslag', x: e.x, y: e.y, h: e.hoogte || 0, straal: a.straal, duur: 1200 });
      geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
      geluid.speel('heal', { x: e.x, y: e.y });
    } else if (a.soort === 'valstrik') {
      const lijst = vijandenBinnen(e.x, e.y, a.straal, e.team);
      if (!lijst.length) return 'no enemy close enough';
      for (const v of lijst) {
        v.vastTot = stapNr + stappen(a.duur);
        effect({ soort: 'klap', x: v.x, y: v.y, h: (v.hoogte || 0) + 4, duur: 300 });
        effect({ soort: 'strik', x: v.x, y: v.y, h: v.hoogte || 0, duur: a.duur * 1000 });
      }
      geluid.speel('ladder_place', { x: e.x, y: e.y });   // voorlopig: een knallend touw bestaat nog niet
      geluid.speel('hay_fork', { x: e.x, y: e.y });
    } else if (a.soort === 'wervelslag') {
      // De Beul (level 10): drie seconden rondtollen met zijn bijl. Elke tik raakt iedereen binnen de straal.
      // Zonder vijand dichtbij gebeurt er niets en loopt de wachttijd niet.
      if (!vijandenBinnen(e.x, e.y, a.straal, e.team).length) return 'no enemy close enough';
      e.wervelTot = stapNr + stappen(a.duur);
      e.wervelVolgend = stapNr;
      wervelaars.add(e);
      effect({ soort: 'wervel', e, h: e.hoogte || 0, straal: a.straal, duur: a.duur * 1000 });
      geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
    } else if (a.soort === 'brul') {
      // Amara en haar leeuw brullen: wie dichtbij een van beiden staat, verstijft van schrik.
      const bronnen = [e, e.leeuw].filter((b) => b && !b.dood);
      const lijst = new Set();
      for (const b of bronnen) for (const v of vijandenBinnen(b.x, b.y, b === e ? a.straal : a.straal / 2, e.team)) lijst.add(v);
      if (!lijst.size) return 'no enemy close enough';
      for (const v of lijst) {
        v.vastTot = stapNr + stappen(a.duur);
        effect({ soort: 'klap', x: v.x, y: v.y, h: (v.hoogte || 0) + 6, duur: 300 });
      }
      if (e.leeuw && !e.leeuw.dood) { zetHouding(e.leeuw, 'sla'); effect({ soort: 'heldring', e: e.leeuw, h: 0, straal: a.straal / 2, duur: 900 }); }
      geluid.speel('horn_attack', { x: e.x, y: e.y });
      geluid.speel('unit_ready_shout', { x: e.x, y: e.y });
    } else if (a.soort === 'vermomming') {
      if (e.vermomdTot > stapNr) return 'she is already in disguise';
      e.vermomdTot = stapNr + stappen(a.duur);
      e.vermomd = true;
      e.stilTot = 0;
      krijgVan(e).doelwit = null;
      krijgVan(e).bevel = null;
      rook(e.x, e.y);
      geluid.speel('ui_click', { x: e.x, y: e.y });
      effect({ soort: 'heldtekst', e, h: e.hoogte || 0, tekst: 'Disguise!', kleur: '#d0d4dc', duur: 1600 });
      e.heldKlaar = e.vermomdTot + stappen(a.wacht);   // nooit tijdens de vermomming; ontmasker() zet hem goed
      return '';
    } else if (a.soort === 'tunnel') {
      // Begin en eind komen van de speler (twee tikken op de kaart, main.js). Hugo loopt naar het begin en graaft.
      if (!doel) return 'tap where the tunnel starts';
      const reden = tunnelKeur(e, doel.begin, doel.eind, a);
      if (reden) return reden;
      if (e.graaf) return 'Hugo is already digging';
      if (vakVan(e) !== doel.begin && !e.onderGrond && !zoekPad(e, doel.begin)) return 'Hugo cannot reach that spot';
      begraaf(e, doel.begin, doel.eind, a);
    } else if (a.soort === 'heiligdom') {
      // Odila (Store, 0.156.0): iedereen van jou binnen de straal geneest een deel van zijn leven.
      const maten = lijstVan(e.team).filter((m) => !m.dood && vastHypot(m.x - e.x, m.y - e.y) <= a.straal);
      const gewond = maten.filter((m) => m.leven < (m.levenMax || krijgVan(m).def.leven || 0));
      if (!gewond.length) return 'nobody nearby is wounded';
      for (const m of gewond) { const max = m.levenMax || krijgVan(m).def.leven; m.leven = Math.min(max, m.leven + Math.ceil(max * a.deel)); }
      gewond.slice(0, 14).forEach((m) => effect({ soort: 'vonken', x: m.x, y: m.y, h: 14, duur: 1000 }));
      geluid.speel('heal', { x: e.x, y: e.y });
    } else if (a.soort === 'donderstoot') {
      // Dirk (Store, 0.156.0): hij stormt op zijn doel af (de sprong van de berserker, laag over de grond)
      // en wie bij de landing binnen de straal staat, gaat even omver.
      if (e.opMuur || e.klimt || k.spr) return 'he cannot charge from here';
      let doel = k.doelwit && !k.doelwit.dood && k.doelwit.team !== e.team && !k.doelwit.opMuur && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) <= a.bereik ? k.doelwit : null;
      if (!doel) {
        let min = Infinity;
        for (const v of vijandenBinnen(e.x, e.y, a.bereik, e.team)) { if (v.opMuur || v.hoogte) continue; const d = vastHypot(v.x - e.x, v.y - e.y); if (d < min) { min = d; doel = v; } }
      }
      if (!doel) return 'no enemy within reach';
      const ver = Math.max(0.01, vastHypot(doel.x - e.x, doel.y - e.y));
      let gelukt = false;
      for (const af of [1.1, 0.8, 1.6]) {
        const x1 = doel.x - (doel.x - e.x) / ver * af;
        const y1 = doel.y - (doel.y - e.y) / ver * af;
        const vx = Math.floor(x1), vy = Math.floor(y1);
        if (wegvinder.isMuur(vx, vy, e.team) || !wegvinder.isVrij(vx, vy, e.team)) continue;
        if (e.pad) zetPad(e, null);
        kijkNaar(e, x1, y1);
        zetHouding(e, 'sla');
        e.pose = 0;
        k.doelwit = doel;
        k.spr = { x0: e.x, y0: e.y, x1, y1, t: 0, duur: Math.max(2, stappen(0.15 + ver * 0.06)), doel, s: { schade: a.schade, hoogte: 3, stoot: a.straal, stootAantal: 12, omver: a.duur } };
        rook(e.x, e.y);
        geluid.speel('cavalry_charge', { x: e.x, y: e.y });
        gelukt = true;
        break;
      }
      if (!gelukt) return 'no room to charge';
    } else if (a.soort === 'maansluier') {
      // Morwen (Store, 0.156.0): schutters van de tegenstander kunnen een paar seconden niemand van jou in de buurt raken.
      const maten = lijstVan(e.team).filter((m) => !m.dood && vastHypot(m.x - e.x, m.y - e.y) <= a.straal);
      for (const m of maten) m.sluierTot = stapNr + stappen(a.duur);
      effect({ soort: 'inslag', x: e.x, y: e.y, h: e.hoogte || 0, straal: a.straal, duur: 1200 });
      maten.slice(0, 14).forEach((m) => effect({ soort: 'vonken', x: m.x, y: m.y, h: 18, duur: a.duur * 1000 }));
      geluid.speel('heal', { x: e.x, y: e.y });
    } else if (a.soort === 'bliksemstorm') {
      // De Ravenmagiër (level 10): bliksem uit de lucht op zijn doelwit en iedereen binnen de straal.
      const r = bereikVan(e, k) + 1;
      let doel = k.doelwit && !k.doelwit.dood && k.doelwit.team !== e.team && vastHypot(k.doelwit.x - e.x, k.doelwit.y - e.y) <= r ? k.doelwit : null;
      if (!doel) {
        let min = Infinity;
        for (const v of vijandenBinnen(e.x, e.y, r, e.team)) { const d = vastHypot(v.x - e.x, v.y - e.y); if (d < min) { min = d; doel = v; } }
      }
      if (!doel) return 'no enemy within his range';
      const geraakt = vijandenBinnen(doel.x, doel.y, a.straal, e.team);
      geraakt.forEach((v, i) => {
        effect({ soort: 'bliksem', x1: v.x + 0.6, y1: v.y - 0.6, h1: 260, x2: v.x, y2: v.y, h2: (v.hoogte || 0) + 4, duur: 360 + (i % 6) * 60, wacht: (i % 6) * 60 });
        raak(v, a.schade, e);
      });
      effect({ soort: 'inslag', x: doel.x, y: doel.y, h: doel.hoogte || 0, straal: a.straal, duur: 900 });
      geluid.speel('thunder', { x: e.x, y: e.y });
    } else return 'unknown ability';
    e.heldKlaar = stapNr + stappen(a.wacht);
    // Voor elke held: een gouden ring en de naam van de ability boven zijn hoofd.
    effect({ soort: 'heldring', e, h: e.hoogte || 0, straal: a.straal || 2.5, duur: 900 });
    effect({ soort: 'heldtekst', e, h: e.hoogte || 0, tekst: `${a.naam}!`, kleur: a.soort === 'berserker' ? '#ff8a6a' : '#f3d37a', duur: 1600 });
    return '';
  }
  // Voor de knop: naam, seconden tot klaar, en of hij nu werkt (Berserker).
  function heldStand(e) {
    if (!e || e.dood) return null;
    const a = krijgVan(e).def.ability;
    if (!a) return null;
    return { naam: a.naam, wacht: Math.max(0, Math.ceil(((e.heldKlaar || 0) - stapNr) / perSeconde)), actief: e.berserkTot > stapNr || e.wervelTot > stapNr };
  }

  // Leeft er nog een man van de laatste aanval? Wie niet meer op de kaart staat telt niet mee.
  function golfOver() {
    if (golfMannen.length) {
      const levend = new Set(vijanden);
      golfMannen = golfMannen.filter((e) => !e.dood && e.leven > 0 && levend.has(e));
    }
    return golfMannen.length;
  }
  // Een laatste man die nergens heen gaat (vast, verstopt, onbereikbaar) houdt de aanval niet eeuwig open:
  // zijn er 60 seconden lang niet meer dan drie over, dan geven ze het op (zoals in level 8, 0.124.3).
  function golfStap() {
    const n = golfOver();
    if (n > 0 && n <= 3) {
      laatstenTijd += 0.5;
      if (laatstenTijd >= 60) {
        for (const e of golfMannen) { e.leven = 0; e.dood = true; rook(e.x, e.y); }
        golfMannen = [];
        laatstenTijd = 0;
        opMelding('The last attackers lose heart and flee.');
      }
    } else laatstenTijd = 0;
  }

  function stap() {
    if (uitslag) return;
    stapNr++;
    if (gestaakt) return;
    if (!R.proloog && stapNr % stappen(0.5) === 0) golfStap();
    if (!stil && !vrede && golven.length && !R.proloog) {
      if (heer) {
        if (rood.leven > 0) heer.stap();
      } else if (golfOver() === 0 && --klok <= 0) {
        stuurGolf();
      }
    }
    if (veld && !R.proloog) veld.stap();
    // Stenen van een trebuchet die aankomen
    projectenStap();
    for (let i = vluchten.length - 1; i >= 0; i--) {
      const v = vluchten[i];
      if (stapNr < v.tot) continue;
      vluchten.splice(i, 1);
      if (staatNog(v.b)) raakBouw(v.b, v.schade, v.door);
    }
    const eigen = spelers();
    const rd = roden();
    for (let i = 0; i < rd.length; i++) krijgerStap(rd[i], eigen);
    for (let i = 0; i < eigen.length; i++) krijgerStap(eigen[i], rd);
    burchtStap(burcht, roden());
    if (!R.proloog) burchtStap(rood, eigen);
    if (stapNr % stappen(1) === 0) helerStap();
    if (stapNr % stappen(1) === 0) gifStap();
    if (hagen.length && stapNr % stappen(0.5) === 0) hagenStap();
    if (wervelaars.size) wervelStap();
    if (stapNr % stappen(0.5) === 0) heldStap();
    moordStap();
    vestingStap();   // 0.205.0 Fortifications en de Moat Digger
    if (tunnels.length) tunnelStap();
    if (tunnels.length || leger.lijst.some((m) => m.onderGrond)) onderGrondStap();
    jagerStap();
    if (stapNr % stappen(0.5) === 0 && vijanden.some((e) => e.reserveWacht)) reserveZicht();
    if (stapNr % stappen(0.5) === 0) zienerZicht();
    if (storm && stapNr % stappen(0.5) === 0) stormZicht();   // in de proloog staat er geen kasteel van rood
    brandStap();
    ruimOp();
    if (R.proloog) {
      // De proloog heeft geen winst of verlies: het verhaal beslist (js/proloog.js).
    } else if (hutVak >= 0 && !hutStaat()) {
      hutGevallen = true;
      einde('verloren');
      return;
    } else if (koningSleutel ? !koningVan(SPELER) : burcht.leven <= 0) {
      einde('verloren');
      return;
    }
    if (!R.proloog && !vrede && !R.geenRoodKoning && (koningSleutel ? !koningVan(VIJAND) : rood.leven <= 0)) {
      // De rode heer is verslagen: zijn mannen geven het op.
      for (const e of vijanden) e.dood = true;
      ruimOp();
      einde('gewonnen');
      return;
    }
    // Een burcht die net is gevallen: dat merkt de koning.
    for (const b of burchten) {
      if (b.leven > 0 || b.gemeldKapot || (R.zonderRood && b.team === VIJAND)) continue;
      b.gemeldKapot = true;
      if (koningSleutel) {
        opMelding('Your keep is destroyed! Your king is weaker now and no longer heals. Protect him.', b.team);
        opMelding(tegenLeger ? 'The enemy keep is destroyed: their king is weaker. Defeat him!' : 'The red keep is destroyed: their king is weaker. Defeat him!', 1 - b.team);
      }
    }
    if (stapNr % perSeconde === 0) opStand();
  }

  // Na de winst verder spelen: er komen geen aanvallen meer.
  function gaVerder() {
    if (uitslag !== 'gewonnen') return;
    uitslag = null;
    vrede = true;
    opVerandering();
    opStand();
  }

  // --- Bevelen van de speler -------------------------------------------------------------------
  // De vijand onder een punt in de wereld (in pixels), of null.
  function vindVijand(wx, wy, marge = 0, team = SPELER) {   // E3: team = wie tikt (duel: de gast is team 1)
    let beste = null;
    let afstand = Infinity;
    for (const e of lijstVan(1 - team)) {
      if (e.stormVerborgen) continue;   // in de storm niet te zien, dus ook niet aan te tikken
      const dx = Math.abs(wx - (e.x - e.y) * HB);
      const dy = wy - ((e.x + e.y) * HH - 16 - (e.hoogte || 0));
      if (dx > 12 + marge || dy < -22 - marge || dy > 20 + marge) continue;
      if (dx + Math.abs(dy) < afstand) {
        afstand = dx + Math.abs(dy);
        beste = e;
      }
    }
    return beste;
  }

  // Is dit vak een bouwwerk van rood dat je kunt aanvallen?
  // Het hoofdkasteel van rood hoort er niet bij: dat kun je niet aanvallen, alleen op klimmen. Winnen doe je door zijn koning te verslaan.
  const isVanRood = (vak) => vak >= 0 && vak < B * H && kaart.eigenaar[vak] === ROOD && !inBurcht(vak, rood);

  // Deze soldaten vallen het bouwwerk van rood op dat vak aan: zijn muur,
  // zijn poort of zijn burcht. Geeft terug hoeveel er gaan. uit (mag ontbreken): hier komen de eenheden in die het bevel kregen.
  // E3: in een duel kan ook team 1 (de gast) dit bevel geven: dan is het doel een bouwwerk van eigenaar 1.
  const isVanTegen = (vak, team) => (team === SPELER ? isVanRood(vak) : vak >= 0 && vak < B * H && kaart.eigenaar[vak] === SPELER + 1 && !inBurcht(vak, burcht));
  function valBouwAan(lijst, vak, uit = null) {
    const T = lijst.length && lijst[0] ? lijst[0].team : SPELER;
    if (!isVanTegen(vak, T)) return 0;
    const zijn = burchten[1 - T];
    const doel = inBurcht(vak, zijn) ? zijn.doel : bouwDoel(vak);
    let aantal = 0;
    for (const e of lijst) {
      const k = krijgVan(e);
      if (k.def.geschut) continue;   // een ballista schiet alleen op soldaten en machines
      if (k.def.staand) {
        // Een trebuchet loopt niet: hij schiet alleen als het bouwwerk binnen zijn bereik ligt.
        if (!heeftBediener(e) || !binnenBereik(e, k, doel)) continue;
        k.bouwBevel = doel;
        k.bouw = doel;
        aantal++;
        if (uit) uit.push(e);
        continue;
      }
      if (!k.def.schadeBouw) continue;   // een ladderdrager beukt niet
      const was = e.pad;
      if (!gaNaarBouw(e, k, doel)) continue;
      // Hij was ergens heen op weg: dat bevel vervalt.
      if (e.pad === was && e.pad) e.pad.length = Math.min(e.pad.length, e.stap + 1);
      e.soldaat.doel = -1;
      k.bouwBevel = doel;
      k.bevel = null;
      k.doelwit = null;
      k.denk = DENK;
      k.ladder = -1;
      aantal++;
      if (uit) uit.push(e);
    }
    return aantal;
  }

  // Deze soldaten vallen die vijand aan. Geeft terug hoeveel er gaan.
  function valAan(lijst, doel) {
    if (!doel || doel.dood) return 0;
    for (const e of lijst) {
      const k = krijgVan(e);
      if (vreedzaam(k)) continue;
      if (k.def.geschut && doel.krijg && doel.krijg.def.staand) continue;   // een ballista reikt niet tot een trebuchet
      k.ladder = -1;
      e.soldaat.doel = -1;
      if (e.pad) e.pad.length = Math.min(e.pad.length, e.stap + 1);
      if (e.houdt && !isBot(e)) { e.houdt = false; delete e.post; e.karelTerug = false; }   // Hold (0.121.0): een aanval heft het op
      k.bevel = doel;
      k.bouw = null;
      k.bouwBevel = null;
      k.doelwit = doel;
      k.doelVak = -1;
      k.negeer = null;
      k.denk = 1;
    }
    return lijst.filter((e) => !vreedzaam(krijgVan(e))).length;
  }

  // Het leven van wat er op dit vak staat: { leven, max, van }, of null.
  // van = 1: van jou, 2: van rood.
  function levenOp(vak) {
    for (const b of burchten) {
      if (inBurcht(vak, b)) return { leven: Math.ceil(b.leven), max: b.max, van: b.team + 1 };
    }
    const van = kaart.eigenaar[vak];
    if (!van) return null;
    const max = maxLeven(kaart.object[vak], van, vak);
    const s = schade.get(vak);
    return { leven: s && s.soort === kaart.object[vak] ? Math.ceil(s.leven) : max, max, van };
  }

  // Voor de cijfers in beeld.
  const stand = () => ({
    golf,
    golven: golven.length,
    klok: Math.ceil(klok / perSeconde),
    golfBezig: golfOver(),   // mannen van de laatste aanval die nog leven; de klok staat stil zolang dit > 0 is
    heer: heer ? heer.stand() : null,
    vijanden: aantalAanvallers(),
    wachters: vijanden.length - aantalAanvallers(),
    burcht: Math.ceil(burcht.leven),
    burchtMax: burcht.max,
    rood: Math.ceil(rood.leven),
    roodMax: rood.max,
    vrede,
    uitslag,
  });

  // --- Bewaren en terugzetten ---------------------------------------------------------------------
  const bewaarStand = () => ({
    golf,
    klok: Math.ceil(klok / perSeconde),
    burcht: Math.round(burcht.leven),
    vrede: vrede ? 1 : 0,
    heer: heer ? heer.bewaar() : undefined,
    koningRood: koningSleutel ? (koningVan(VIJAND) ? Math.max(1, Math.round(roodKoning.leven)) : 0) : undefined,
    schade: [...schade].map(([vak, s]) => [vak, Math.max(1, Math.round(s.leven))]),
    vijanden: aanvallers().map((e) => [e.vijand, Math.floor(e.x), Math.floor(e.y), Math.max(1, Math.round(e.leven))]),
    golfBezig: golfOver() ? 1 : 0,
    torenPosten: vijanden.filter((e) => e.torenPost && !e.dood).map((e) => [e.vijand, vakVan(e), Math.max(1, Math.round(e.leven))]),
    garnizoen: garnizoenLijst().map((e) => [e.vijand, Math.floor(e.x), Math.floor(e.y), Math.max(1, Math.round(e.leven)), e.post]),
    // Het kasteel van rood: zijn burcht, wat er vernield is en wie er nog op de muur loopt.
    rood: {
      burcht: Math.round(rood.leven),
      weg: [...roodWeg],
      wachters: vijanden.filter((e) => e.wachter !== undefined).map((e) => [e.wachter, Math.max(1, Math.round(e.leven))]),
    },
    // Jouw ladders tegen de muur van rood: [vak, dx, dy].
    // De ladders tegen een muur: [vak, dx, dy, team] (team 1 = van rood, tegen jouw muur).
    bruggen: bruggen.map(([vak, r]) => [vak, r]),
    ladders: [SPELER, VIJAND].flatMap((team) => wegvinder.ladders(team).map((vak) => [vak, ...(ladderKant.get(vak) || [1, 0]), team, vasteLadders.has(vak) ? 1 : 0])),
  });

  // Zet een bewaarde stand terug (na de bouwwerken). Wat niet klopt wordt
  // overgeslagen.
  function zetStand(s) {
    if (!s || typeof s !== 'object') return;
    if (Number.isInteger(s.golf)) golf = klem(s.golf, 0, 9999);
    // Bruggen van de Bridge Cart (0.182.0)
    if (Array.isArray(s.bruggen)) {
      const vakken = new Set();
      for (const b of s.bruggen) {
        if (!Array.isArray(b) || !Number.isInteger(b[0]) || b[0] < 0 || b[0] >= N || kaart.grond[b[0]] !== GROND.WATER) continue;
        const r = b[1] === 2 ? 2 : 1;
        zetBrugVak(b[0], r);
        bruggen.push([b[0], r]);
        vakken.add(b[0]);
      }
      if (vakken.size) opKaart(vakken);
    }
    // Eerst het kasteel van rood: wat vernield was is weer weg.
    const r = s.rood && typeof s.rood === 'object' ? s.rood : null;
    if (r) {
      const weg = new Set();
      for (const vak of Array.isArray(r.weg) ? r.weg : []) {
        if (!Number.isInteger(vak) || vak < 0 || vak >= B * H || kaart.eigenaar[vak] !== ROOD || inBurcht(vak, rood)) continue;
        kaart.object[vak] = OBJECT.GEEN;
        kaart.eigenaar[vak] = 0;
        roodWeg.add(vak);
        weg.add(vak);
      }
      if (weg.size) opKaart(weg);
      if (Number.isFinite(r.burcht)) rood.leven = klem(Math.round(r.burcht), 0, rood.max);
      zetWachters(Array.isArray(r.wachters) ? r.wachters : null);
    }
    if (Array.isArray(s.ladders)) {
      const gezet = new Set();
      for (const regel of s.ladders) {
        if (!Array.isArray(regel)) continue;
        const [vak, dx, dy, van, vast] = regel;
        const team = van === VIJAND ? VIJAND : SPELER;
        if (!Number.isInteger(vak) || !isMuurVan(vak, team === SPELER ? VIJAND : SPELER)) continue;
        const kant = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => a === dx && b === dy) || [1, 0];
        wegvinder.zetLadder(vak, team, true);
        ladderKant.set(vak, kant);
        if (vast === 1) vasteLadders.add(vak);
        gezet.add(vak);
      }
      if (gezet.size) {
        opKaart(gezet);
        alleLegers().forEach((l) => l.kaartVeranderd());
      }
    }
    if (Number.isFinite(s.klok) && s.klok > 0) klok = Math.min(stappen(s.klok), stappen(Math.max(R.eersteGolf, R.tussenGolven)));
    if (heer) heer.zet(s.heer);
    if (Number.isFinite(s.burcht)) burcht.leven = klem(Math.round(s.burcht), 0, burcht.max);
    vrede = (golven.length === 0 && !R.geenVrede) || s.vrede === 1 || s.vrede === true;
    if (Array.isArray(s.schade)) {
      for (const regel of s.schade) {
        if (!Array.isArray(regel)) continue;
        const [vak, leven] = regel;
        if (!Number.isInteger(vak) || vak < 0 || vak >= B * H || !kaart.eigenaar[vak]) continue;
        if (inBurcht(vak, burcht) || inBurcht(vak, rood)) continue;
        const max = maxLeven(kaart.object[vak], kaart.eigenaar[vak], vak);
        if (!Number.isFinite(leven) || leven <= 0 || leven >= max) continue;
        schade.set(vak, { leven: Math.round(leven), soort: kaart.object[vak], van: kaart.eigenaar[vak] });
      }
    }
    if (Array.isArray(s.vijanden)) {
      for (const regel of s.vijanden) {
        if (vijanden.length >= maxVijanden()) break;
        if (!Array.isArray(regel)) continue;
        const [sleutel, x, y, leven] = regel;
        if (!Object.prototype.hasOwnProperty.call(soorten, sleutel)) continue;
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= B || y >= H) continue;
        const vak = vrijBij(y * B + x);
        if (vak >= 0) maakVijand(sleutel, vak, leven);
      }
    }
    // Was er een aanval bezig, dan tellen na het laden alle aanvallers mee (wie bij de golf hoorde is niet bewaard).
    golfMannen = s.golfBezig === 1 ? aanvallers().slice() : [];
    laatstenTijd = 0;
    // Het garnizoen van het kamp: zoals bewaard (ook als het al is verslagen), of nieuw bij een oudere bewaarde stand.
    if (Array.isArray(s.torenPosten)) {
      for (const regel of s.torenPosten) {
        if (!Array.isArray(regel)) continue;
        const [sleutel, vak, leven] = regel;
        if (!Object.prototype.hasOwnProperty.call(soorten, sleutel) || !Number.isInteger(vak) || vak < 0 || vak >= N || !isRodeMuur(vak)) continue;
        zetTorenPost(sleutel, vak, leven);
      }
    }
    if (Array.isArray(s.garnizoen)) maakGarnizoen(s.garnizoen);
    else if (!(s.vrede === 1 || s.vrede === true) && s.koningRood !== 0) maakGarnizoen();
    balkenBij();
    opStand();
    // De koning van rood: met zijn bewaarde leven, of nieuw.
    if (koningSleutel) {
      const rk = s.koningRood;
      if (rk !== 0 && !R.proloog) maakRoodKoning(Number.isFinite(rk) ? rk : undefined);
    }
    if (R.proloog) return;
    if (!R.geenRoodKoning && (koningSleutel ? s.koningRood === 0 && !vrede : rood.leven <= 0 && !vrede)) einde('gewonnen');
    else if (!koningSleutel && burcht.leven <= 0) einde('verloren');
  }

  // Het dichtstbijzijnde vak waar een vijand kan staan, of -1.
  function vrijBij(vak) {
    const x = vak % B;
    const y = Math.floor(vak / B);
    for (let r = 0; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (wegvinder.isVrij(x + dx, y + dy, VIJAND)) return (y + dy) * B + x + dx;
        }
      }
    }
    return -1;
  }

  // Opnieuw beginnen: geen vijanden, de burcht heel, de eerste golf moet nog komen.
  function herstel() {
    gestaakt = false;
    vluchten.length = 0;
    projecten.length = 0;
    koningBeschermd = false;
    for (const e of vijanden) eenheden.verwijder(e);
    vijanden.length = 0;
    roodKoning = null;
    effecten.length = 0;
    schade.clear();
    branden.clear();
    golf = 0;
    klok = stappen(R.eersteGolf);
    golfMannen = [];
    laatstenTijd = 0;
    if (heer) heer.herstel();
    if (veld) veld.herstel();
    maakRoodKoning();
    maakGarnizoen();
    for (const b of burchten) {
      b.leven = b.max;
      b.gemeldKapot = false;
      b.afkoel = 0;
      b.rust = 0;
    }
    burchtGemeld = false;
    for (let team = 0; team < 2; team++) for (const vak of wegvinder.ladders(team)) wegvinder.zetLadder(vak, team, false);
    ladderKant.clear();
    vasteLadders.clear();
    // Het kasteel van rood staat er weer, met een wachter op elk stuk muur.
    if (roodWeg.size) {
      for (const vak of roodWeg) {
        kaart.object[vak] = roodOrigineel.get(vak);
        kaart.eigenaar[vak] = ROOD;
        kaart.stijl[vak] = roodStijl.get(vak) || 0;
      }
      const terug = new Set(roodWeg);
      roodWeg.clear();
      valkenWeg = valkVak < 0;   // level 9: de valkentoren staat er weer
      opKaart(terug);
    } else {
      opKaart(new Set());
    }
    zetWachters(null);
    vrede = golven.length === 0 && !R.geenVrede;
    uitslag = null;
    balkenBij();
    opStand();
  }

  zetWachters(null);   // rood begint met een wachter op elk stuk muur

  return {
    zetBondgenoot(l) { if (l && !bondgenoten.includes(l)) bondgenoten.push(l); },   // 0.176.0
    zetTegenspeler(l) { tegenLeger = l || null; },   // E2: duel
    tegenLeger: () => tegenLeger,
    bondgenoten: () => bondgenoten.slice(),
    raak,
    zetGilde: (g, rg) => { gilde = g; roodGilde = rg || null; },
    zetStorm: (s) => { storm = s; },
    valkZiet,
    valkenWeg: () => valkenWeg || (valkVak >= 0 && kaart.object[valkVak] !== OBJECT.VALKENTOREN),
    valkToren: () => valkVak,
    zetSchild: (schild, instort, katapult = 0) => { schildDeel = schild > 0 && schild < 1 ? schild : 1; instortDeel = instort > 0 ? Math.min(1, instort) : 0; katapultExtra = katapult > 0 ? Math.min(6, katapult) : 0; },
    beschermKoning: (aan) => { koningBeschermd = !!aan; },
    // Level 10: het gevecht staken. Iedereen blijft staan waar hij staat, niemand vecht nog.
    // Proloog: het hele leger van rood trekt zich terug naar een vak buiten de poort (de ruiter heeft Wessel).
    trekTerug(vak) {
      for (const e of eenheden.lijst) {
        if (e.dood || e.team !== VIJAND || e.wachter !== undefined || !e.krijg) continue;   // alleen krijgers (geen werktuigen)
        const t = tak(e);
        t.houd = false; t.terug = false; t.doel = null; t.via = -1;
        t.aftocht = vak;
        e.pad = null;
        const k = krijgVan(e);
        k.doelwit = null; k.wraak = null; k.bevel = null;
      }
    },
    lijfwachtLos: () => lijfwachtLos,
    staak() {
      gestaakt = true;
      for (const e of [...roden(), ...spelers()]) {
        e.pad = null;
        const k = krijgVan(e);
        k.doelwit = null;
        k.bouw = null;
        k.bevel = null;
        zetHouding(e, null);
      }
    },
    gestaakt: () => gestaakt,
    reserveSoldaat, laatReserveLos, reserveZicht, stuurUitGarnizoen,
    reserve: () => vijanden.filter((e) => e.reserveWacht && !e.dood),
    koningBeschermd: () => koningBeschermd,
    stap, stand, effecten, balken, kaartVeranderd, bloed, vermoord, rook, ruiter, laatOpmarsLos, opmarsDirect, opmarsStand, hinderlaag, duikOp,
    projectenAantal: () => projecten.length, vindVijand, valAan, valBouwAan, isVanRood, isVanTegen, levenOp, gaVerder, bemanTrebuchet, bouwTrebuchet, bouwBallista, ontkoppel, trebuchetDoelen, trebuchetPlekOk: (vak, team = SPELER) => vak >= 0 && vak < N && vrijVoor(vak, team) && !staandOp(vak), ballistaPlekOk: (vak, team = SPELER) => vak >= 0 && vak < N && wegvinder.isMuur(vak % B, Math.floor(vak / B), team) && !geschutOp(vak), ballistaBereik: () => soorten.ballista.bereik + R.muurBereik, geschutStand: (team = SPELER) => ({ n: aantalGeschut(team), max: GESCHUT_MAX() }), trebuchetStand,
    // Voor de tests: hoeveel harder deze soldaat slaat (vaandel van koning of banierdrager).
    sterkteVan: (e) => sterkteVan(e, krijgVan(e)),
    heldDaad, heldStand, raakVoorTest: (doel, n, door) => raak(doel, n, door), tunnels: () => tunnels.map((t) => ({ ...t, gaten: undefined, lijn: undefined })), graafBijnaKlaar: (e) => { if (e && e.graaf && e.graaf.fase === 'graaf') e.graaf.deel = e.graaf.vakken.length - 1.05; }, graafVan: (e) => (e && e.graaf ? { fase: e.graaf.fase, deel: e.graaf.deel, vakken: e.graaf.vakken.length } : null), tunnelKeur: (e, begin, eind) => tunnelKeur(e, begin, eind, krijgVan(e).def.ability), tunnelsDicht: () => { for (const t of tunnels) t.tot = 0; }, heldVan: () => heldVan(SPELER), beschadig: (vak, n, door) => raakBouw(bouwDoel(vak), n, door),   // beschadig: voor de tests
    bouwSchade: (vak) => { const s = schade.get(vak); return s ? { leven: s.leven, max: maxLeven(s.soort, s.van, vak) } : null; },
    bereikVan: (e) => bereikVan(e, krijgVan(e)),
    maakVijand,   // voor de tests (saboteur, 0.124.3)
    zetLadderBevel, ladders,
    zetLadderVoor: (vak, team, dx = 1, dy = 0, vast = false) => zetLadder(vak, team, [dx, dy], vast),
    klimBevel,
    isRodeMuur: (vak, team = SPELER) => isMuurVan(vak, 1 - team),   // E5: team = wie kijkt (duel: de gast is team 1)
    muurTeHoog: (team = SPELER) => team === SPELER && !!R.roodMuurHoog,
    isRodeMuurZonderLadder: (vak, team = SPELER) => isMuurVan(vak, 1 - team) && !wegvinder.isLadder(vak, team),
    // Het dichtstbijzijnde stuk gewone muur van rood zonder ladder, binnen r tegels.
    dichtsteRodeMuur(vak, r = 3, team = SPELER) {
      const x = vak % B;
      const y = Math.floor(vak / B);
      let beste = -1;
      let min = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
          const v = ny * B + nx;
          if (!isMuurVan(v, 1 - team) || wegvinder.isLadder(v, team)) continue;
          const d = dx * dx + dy * dy;
          if (d < min) { min = d; beste = v; }
        }
      }
      return beste;
    },
    bewaarStand, zetStand, herstel,
    bouwMortier, mortierPlekOk,
    brandVoorTest: (vak, duur = 10, per = 5) => { zetBrand(bouwDoel(vak), { duur, perSeconde: per }); return branden.has(vak); }, isBrand: (vak) => branden.has(vak),
    // 0.209.0: voor tests (Hoarding, Drawbridge, Portcullis, Sally Port)
    dekkingTest: (a) => dekkingVan(a),
    bouwSchadeTest: (vak, hoeveel, door) => { raakBouw(bouwDoel(vak), hoeveel, door); const s = schade.get(vak); return s ? s.leven : -1; },   // 0.205.0: voor tests (Cistern)
    graafGracht, stopGraaf, grachtVoorbeeld: (van, naar) => grachtVoorbeeld(van, naar), grachtAantal: (eigenaar = 1) => grachtTelling(eigenaar),   // 0.205.0 Moat Digger
    mortierBereik: () => (soorten.mortier ? soorten.mortier.bereik - 1 : 11),
    uitslag: () => uitslag,
    aantalVijanden: aantalAanvallers,
    vijanden: aanvallers,
    alleVijanden: () => vijanden,
    // Een held van rood op een plek, ook als het leger van rood vol is (Rutger, js/golven.js).
    maakHeld(sleutel, vak) {
      if (!soorten[sleutel] || vak < 0) return null;
      const e = maakVijand(sleutel, vak);
      // Als eindbaas (Rutger in level 8) houdt een held zijn oude kracht (0.133.0, def.baas).
      const baas = soorten[sleutel].baas;
      if (e && baas) { e.krijg.def = { ...e.krijg.def, ...baas }; if (baas.leven) { e.levenMax = baas.leven; e.leven = baas.leven; } }
      opVerandering(); opStand(); return e;
    },
    wachters: () => vijanden.filter((e) => e.wachter !== undefined),
    // Level 10 (js/mars.js): het kasteel slaapt (zicht in tegels, 0 = wakker) en het alarm.
    zetSlaap(zicht) { slaapZicht = Number.isFinite(zicht) && zicht > 0 ? zicht : 0; },
    slaapt: () => slaapZicht > 0,
    alarmAlles(seconden = 60) { for (const g of vijanden) if (g.garnizoen && !g.dood) g.alarmTot = stapNr + stappen(seconden); },
    torenPosten: () => vijanden.filter((e) => e.torenPost && !e.dood),
    lijfwachten: () => vijanden.filter((e) => e.lijfwacht && !e.dood),
    roodKoning: () => roodKoning,
    rood: () => ({ leven: rood.leven, max: rood.max, x: rood.vx, y: rood.vy, plekken: rood.plekken.slice(), weg: [...roodWeg] }),
    koning: (team = SPELER) => koningVan(team),
    maakRoodKoning,
    zetRood(leven) {
      rood.leven = klem(leven, 0, rood.max);
      balkenBij();
      opStand();
    },
    // De rode heer met eigen economie (js/rood.js).
    koppelHeer(h) {
      heer = h;
      opStand();
    },
    stuurLeger,
    // De veldheer van rood (js/veldheer.js) en wat hij nodig heeft.
    koppelVeld(v) { veld = v; },
    tak, bereikbaar, routeLengte,
    thuisPlekken: () => burcht.plekken.slice(),
    bouwDoelOp: bouwDoel,
    golfNr: () => golf,
    golfOver: () => golfOver() === 0,   // is de laatste aanval helemaal verslagen? (0.139.0)
    golfMannen: () => (golfOver(), golfMannen.slice()),   // voor de tests
    hutVakNr: () => hutVak,
    stappenVan: stappen,
    roodWeg: () => [...roodWeg].filter((vak) => !inBurcht(vak, rood)),
    origineelVan: (vak) => roodOrigineel.get(vak),
    // Rood zet een stuk van zijn kasteel terug. Lukt niet als er iets staat.
    // Rood bouwt erbij (groei): een nieuw gebouw van rood op een lege tegel, dat hij later ook herbouwt.
    zetRoodBouw(vak, soort, stijl = 0) {
      if (!Number.isInteger(vak) || vak < 0 || vak >= B * H || kaart.object[vak] !== OBJECT.GEEN || kaart.grond[vak] === GROND.WATER) return false;
      kaart.object[vak] = soort;
      kaart.eigenaar[vak] = ROOD;
      kaart.stijl[vak] = stijl;
      if (stijl) roodStijl.set(vak, stijl); else roodStijl.delete(vak);
      roodOrigineel.set(vak, soort);
      opKaart(new Set([vak]));
      alleLegers().forEach((l) => l.kaartVeranderd());
      kaartVeranderd();
      return true;
    },
    // En weg bij opnieuw beginnen.
    // 0.210.0: de bot legt een Store-onderdeel op zijn eigen muur, poort of toren (Hoarding, Drawbridge, Portcullis, Beacon).
    zetRoodOp(vak, soort) {
      if (!Number.isInteger(vak) || vak < 0 || vak >= B * H || kaart.eigenaar[vak] !== ROOD || kaart.opbouw[vak]) return false;
      kaart.opbouw[vak] = soort; kaart.opbouwVan[vak] = ROOD;
      opKaart(new Set([vak]));
      alleLegers().forEach((l) => l.kaartVeranderd());
      kaartVeranderd();
      return true;
    },
    // 0.210.0: de bot legt een Spike Pit of Caltrops Field op een lege tegel.
    zetRoodVal(vak, soort) {
      if (!Number.isInteger(vak) || vak < 0 || vak >= B * H || kaart.object[vak] !== OBJECT.GEEN || kaart.grond[vak] === GROND.WATER || kaart.val[vak]) return false;
      kaart.val[vak] = soort; kaart.valVan[vak] = ROOD;
      opKaart(new Set([vak]));
      return true;
    },
    haalRoodBouwWeg(vak) {
      roodOrigineel.delete(vak);
      roodStijl.delete(vak);
      kaart.stijl[vak] = 0;
      if (kaart.opbouwVan[vak] === ROOD) { kaart.opbouw[vak] = 0; kaart.opbouwVan[vak] = 0; }
      if (kaart.valVan[vak] === ROOD) { kaart.val[vak] = 0; kaart.valVan[vak] = 0; kaart.valZien[vak] = 0; }
      roodWeg.delete(vak);
      if (kaart.eigenaar[vak] === ROOD && kaart.object[vak] !== OBJECT.GEEN) {
        kaart.object[vak] = OBJECT.GEEN;
        kaart.eigenaar[vak] = 0;
        opKaart(new Set([vak]));
      }
    },
    // Extra wachters op de muur van rood (groei).
    aantalExtraWachters: () => vijanden.filter((e) => e.wachter !== undefined && e.wachter >= routes.length).length,
    maxExtraWachters: () => routes.length,
    voegExtraWachterToe() {
      if (!routes.length) return null;
      const gebruikt = new Set(vijanden.filter((e) => e.wachter !== undefined).map((e) => e.wachter));
      for (let n = routes.length; n < routes.length * 2; n++) {
        if (!gebruikt.has(n)) return maakWachter(n);
      }
      return null;
    },
    herbouwVak(vak) {
      if (!roodWeg.has(vak) || inBurcht(vak, rood) || kaart.object[vak] !== OBJECT.GEEN || roodOrigineel.get(vak) === OBJECT.VALKENTOREN) return false;   // de valken komen niet terug
      kaart.object[vak] = roodOrigineel.get(vak);
      kaart.stijl[vak] = roodStijl.get(vak) || 0;
      kaart.eigenaar[vak] = ROOD;
      roodWeg.delete(vak);
      schade.delete(vak);
      opKaart(new Set([vak]));
      alleLegers().forEach((l) => l.kaartVeranderd());
      balkenBij();
      opVerandering();
      return true;
    },
    // Voor het testen.
    stuurGolf,
    pauzeer(stilte) {
      stil = !!stilte;
    },
    spoel(seconden) {
      klok = Math.max(1, klok - stappen(seconden));
    },
    zetVijand(sleutel, x, y, leven) {
      if (!soorten[sleutel] || !wegvinder.isVrij(x, y, VIJAND)) return null;
      const e = maakVijand(sleutel, y * B + x, leven);
      opStand();
      return e;
    },
    // Level 4: dit vak is de hut die je moet houden, met zoveel leven.
    // Stond er al schade (bewaarde stand), dan blijft die.
    zetHut(vak, max) {
      hutVak = vak;
      hutGevallen = false;
      const s = schade.get(vak);
      if (s && s.soort === kaart.object[vak]) s.max = max;
      else schade.set(vak, { leven: max, max, soort: kaart.object[vak], van: kaart.eigenaar[vak] });
      balkenBij();
    },
    // Een doelgebouw (bouwloods) krijgt zijn eigen leven; stond er al schade, dan blijft die.
    zetLeven(vak, max, leven = max) {
      schade.set(vak, { leven: klem(Math.round(leven), 1, max), max, soort: kaart.object[vak], van: kaart.eigenaar[vak] });
      balkenBij();
    },
    hut: () => (hutVak < 0 ? null : { vak: hutVak, staat: hutStaat(), gevallen: hutGevallen, leven: hutStaat() ? Math.max(0, Math.round((schade.get(hutVak) || {}).leven || 0)) : 0, max: (schade.get(hutVak) || {}).max || 0 }),
    // Het doel van het level is gehaald (de hut gehouden): gewonnen.
    beslis(wat, opties = {}) {
      if (uitslag) return;
      if (wat === 'gewonnen' && !opties.staak) for (const e of vijanden) e.dood = true;
      ruimOp();
      einde(wat);
    },
    // Level 4: het ritueel van Gesina is af. De hut hoeft niet meer te blijven staan en de jagers
    // gaan niet meer op de hut af; de rode heer verslaan is nu het doel.
    hutVrij() { hutVak = -1; hutGevallen = false; },
    maakGarnizoen,
    garnizoen: garnizoenLijst,
    zetBurcht(leven) {
      burcht.leven = klem(leven, 0, burcht.max);
      balkenBij();
      opStand();
    },
    burcht: () => ({ leven: burcht.leven, max: burcht.max, x: thuis.x, y: thuis.y }),
    stappen: () => stapNr,
    stapNr: () => stapNr,
    schadeOp: (vak) => (schade.has(vak) ? schade.get(vak).leven : null),
  };
}
