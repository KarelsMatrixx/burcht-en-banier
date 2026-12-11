// DE RODE HEER: rood heeft zijn eigen economie en beslist zelf wanneer hij aanvalt.
//
// Tot stap 14 kwamen de aanvallen op de klok. Nu niet meer:
//   - Rood heeft een voorraad (hout, steen, goud). Zijn burcht geeft wat goud,
//     en elk werk van rood dat nog staat (houthakkershut, steengroeve,
//     boomgaard) geeft meer. Sloop je die werken, dan verdient hij minder.
//   - Hij koopt soldaten en houdt ze in zijn burcht (de reserve). Rammen en
//     ladders koopt hij pas vanaf zijn vierde aanval, een katapult vanaf
//     zijn zesde en een belegeringstoren vanaf zijn zevende.
//   - Hij valt aan als zijn reserve sterk genoeg is. Elke aanval is wat
//     sterker eisend dan de vorige, en er zit een minimale tijd tussen.
//   - Zijn muren en werken herstelt hij zelf, als hij de grondstoffen heeft
//     en er geen soldaat van jou in de buurt staat.
//   - Komen jouw soldaten dicht bij zijn burcht, dan doet hij een uitval met
//     zijn hele reserve.
//
// Alle getallen staan in data/economie.json onder "heer".

import { OBJECT, GROND } from './kaart.js';
import { maakGroei } from './roodgroei.js';
// 0.171.0: afstand met sqrt in plaats van Math.hypot: sqrt is in elke browser exact gelijk, hypot niet (lockstep online).
const vastHypot = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

const GRONDSTOFFEN = ['hout', 'steen', 'goud'];

// Muren, torens en poorten bouwt rood nooit terug: wat jij sloopt blijft weg. Alleen zijn werken (hout, steen, voedsel) herstelt hij.
const VERDEDIGING = new Set([OBJECT.MUUR, OBJECT.TOREN, OBJECT.POORT, OBJECT.WACHTTOREN, OBJECT.MOORDGATENTOREN, OBJECT.IJZERPOORT]);

// BOUWT (0.157.0, Standard): rood is een bot die net als jij van niets begint. bouwt = { inkomen, elke, ring }:
//   inkomen  factor op al zijn inkomen (moeilijkheid: Easy 0,75, Normal 1, Hard 2)
//   elke     seconden tussen twee bouwstappen (hij bouwt alleen als hij het kan betalen)
//   ring     afstand van zijn muurring tot zijn burcht (zoals het proefkasteel: 5)
// Hij volgt een bouwplan: eerst werken (hout, steen, goud) en woningen, dan een kazerne (pas daarna
// koopt hij soldaten; zijn aanvallen komen uit de kazerne), dan stuk voor stuk een muurring met poort
// en torens, daarna meer werken en wachttorens. Zonder bouwt: de rode heer van de campagne.
export function maakRood({ regels, kaart, bouwwerken, leger, strijd, eenheden, wegvinder, niveau = 3, groeiConfig = null, perSeconde, opMelding, opVerandering, veld = null, bouwt = null }) {
  const H = regels.heer;
  if (!H) return null;
  const dt = 1 / perSeconde;
  const soorten = regels.soldaten;
  const B = kaart.breedte;

  // Hoe zwaar een soort telt voor de sterkte van de reserve.
  const gewicht = H.gewicht;
  const sterkteVan = (reserve) => Object.entries(reserve).reduce((som, [k, n]) => som + (gewicht[k] || 1) * n, 0);

  // Kosten van opnieuw bouwen, per soort object.
  const kostenVan = new Map();
  for (const werk of Object.values(bouwwerken)) {
    if (Number.isInteger(werk.soort)) kostenVan.set(werk.soort, werk.kosten || {});
  }
  const bouwKosten = (soort) => kostenVan.get(soort) || { hout: 10 };

  // Welke vakken geven inkomen: de werken van rood op de kaart.
  const werken = [];
  for (let i = 0; i < B * kaart.hoogte; i++) {
    if (kaart.eigenaar[i] !== 2) continue;
    const geeft = H.werken[Object.keys(OBJECT).find((s) => OBJECT[s] === kaart.object[i])];
    if (geeft) werken.push({ vak: i, soort: kaart.object[i], geeft });
  }

  const werkenBasis = werken.length;
  // Groei: hoe langer je wacht, hoe meer gebouwen, burgers, wachters en hoe groter zijn aanvallen (js/roodgroei.js).
  const groei = wegvinder && !bouwt ? maakGroei({
    kaart, strijd, eenheden, wegvinder, niveau, config: groeiConfig, opMelding,
    opWerk: (w) => werken.push(w),
  }) : null;

  // --- Het bouwplan van de bot (bouwt) ----------------------------------------------------
  const M = kaart.start[1];
  const RING = (bouwt && bouwt.ring) || 5;
  const ringVak = (dx, dy) => (M.y + dy) * B + M.x + dx;
  // De ring zoals het proefkasteel, gespiegeld: de poort wijst naar jou (links, -RING).
  function ringDeel(soort) {
    const uit = [];
    for (let dy = -RING; dy <= RING; dy++) for (let dx = -RING; dx <= RING; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== RING) continue;
      const hoek = Math.abs(dx) === RING && Math.abs(dy) === RING;
      const mid = dx === 0 || dy === 0;
      const poort = dx === -RING && dy === 0;
      const s = hoek ? OBJECT.TOREN : poort ? OBJECT.POORT : mid ? OBJECT.WACHTTOREN : OBJECT.MUUR;
      if (s === soort) uit.push(ringVak(dx, dy));
    }
    // muren rond, beginnend bij de poort (zodat de voorkant eerst dicht gaat)
    if (soort === OBJECT.MUUR) uit.sort((a, b) => Math.atan2(Math.floor(a / B) - M.y, -((a % B) - M.x)) ** 2 - Math.atan2(Math.floor(b / B) - M.y, -((b % B) - M.x)) ** 2);
    return uit;
  }
  const W = (soort, n = 1) => Array.from({ length: n }, () => ({ soort }));
  const R = (soort) => ({ soort, ring: true });
  // De bouwvolgorde per stijl (0.158.0): evenwicht, snel (vroeg een kazerne, muren later), muren (eerst de ring), bouwer (ring en veel werken).
  const PLANNEN = {
    evenwicht: [
      ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.WONING),
      ...W(OBJECT.KAZERNE), ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.BOOMGAARD),
      R(OBJECT.POORT), R(OBJECT.TOREN), R(OBJECT.MUUR), R(OBJECT.MUUR), ...W(OBJECT.STEENGROEVE), R(OBJECT.MUUR), R(OBJECT.MUUR),
      ...W(OBJECT.WONING), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.WACHTTOREN), ...W(OBJECT.BOOMGAARD), R(OBJECT.MUUR), R(OBJECT.MUUR),
      ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.KAZERNE), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.WONING),
    ],
    snel: [
      ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.KAZERNE), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.BOOMGAARD),
      ...W(OBJECT.KAZERNE), ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.WONING), ...W(OBJECT.BOOMGAARD),
      R(OBJECT.POORT), R(OBJECT.TOREN), R(OBJECT.MUUR), R(OBJECT.MUUR), ...W(OBJECT.KAZERNE), R(OBJECT.MUUR), R(OBJECT.MUUR),
      ...W(OBJECT.STEENGROEVE), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.WACHTTOREN), ...W(OBJECT.WONING),
    ],
    muren: [
      ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.STEENGROEVE), R(OBJECT.POORT), R(OBJECT.TOREN),
      R(OBJECT.MUUR), R(OBJECT.MUUR), ...W(OBJECT.BOOMGAARD), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR),
      ...W(OBJECT.KAZERNE), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.WACHTTOREN), ...W(OBJECT.WONING), ...W(OBJECT.HOUTHAKKER),
      ...W(OBJECT.BOOMGAARD), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.KAZERNE), ...W(OBJECT.WONING),
    ],
    bouwer: [
      ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.BOOMGAARD),
      R(OBJECT.POORT), R(OBJECT.TOREN), R(OBJECT.MUUR), R(OBJECT.MUUR), ...W(OBJECT.KAZERNE), R(OBJECT.MUUR), R(OBJECT.MUUR),
      R(OBJECT.WACHTTOREN), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR), R(OBJECT.MUUR), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.STEENGROEVE),
      ...W(OBJECT.WONING), ...W(OBJECT.HOUTHAKKER), ...W(OBJECT.KAZERNE), ...W(OBJECT.BOOMGAARD), ...W(OBJECT.STEENGROEVE), ...W(OBJECT.WONING),
    ],
  };
  // Eigen bouwstijl (0.158.1): extra gebouwen van die heer tussen het plan door (na de eerste kazerne om de drie stappen),
  // een heldenzaal (voor zijn helden, zie stuur), en eventueel een eigen hoektoren.
  const HOEK = bouwt && Number.isInteger(bouwt.hoektoren) ? bouwt.hoektoren : OBJECT.TOREN;
  const PLAN = (() => {
    if (!bouwt) return [];
    const basis = (PLANNEN[bouwt.plan] || PLANNEN.evenwicht).slice();
    const extra = [...(bouwt.helden && bouwt.helden.length ? [OBJECT.HELDENZAAL] : []), ...(bouwt.extra || []).filter(Number.isInteger)];
    const kz = basis.findIndex((p) => p.soort === OBJECT.KAZERNE);
    const uit = [];
    let e = 0;
    basis.forEach((p, i) => { uit.push(p); if (i > kz && (i - kz) % 3 === 0 && e < extra.length) uit.push({ soort: extra[e++] }); });
    while (e < extra.length) uit.push({ soort: extra[e++] });
    // 0.210.0: wat hij uit de Store heeft (data/tegenstanders.json uitrusting): eerst zijn vesting, dan zijn wonderen.
    const U = bouwt.uitrusting || {};
    for (const naam of U.vesting || []) uit.push({ vest: naam });
    for (const w of U.wonders || []) if (Number.isInteger(w)) uit.push({ soort: w, wonder: true });
    return uit;
  })();
  const geplaatst = [];   // [vak, soort]: wat de bot heeft gebouwd (bewaard)
  let planStap = 0;
  let heldKlok = 0;   // seconden tot zijn helden weer mee mogen (na een aanval met helden)
  let heldRitten = 0;   // hoe vaak zijn helden al meereden
  let bouwKlok = bouwt ? bouwt.elke * 0.5 : Infinity;
  const kazernes = () => geplaatst.filter(([v, s]) => s === OBJECT.KAZERNE && kaart.object[v] === OBJECT.KAZERNE && kaart.eigenaar[v] === 2).map(([v]) => v);
  let rngB = (kaart.zaad * 7 + 13) >>> 0;
  const toevalB = () => { rngB = (rngB * 1664525 + 1013904223) >>> 0; return rngB / 4294967296; };
  const onbezet = (vak) => ![...strijd.vijanden(), ...strijd.wachters(), ...leger.lijst].some((e) => Math.floor(e.y) * B + Math.floor(e.x) === vak);
  // Een plek voor een werk of woning: buiten de ring, niet op de wegen uit zijn poort, rondom vrij.
  function kiesPlek() {
    let beste = -1, besteScore = Infinity;
    for (let dy = -(RING + 9); dy <= RING + 9; dy++) for (let dx = -(RING + 9); dx <= RING + 9; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      if (d < RING + 2 || dy === 0 || dx === 0) continue;
      if (dx < 0 && Math.abs(dy) <= 2) continue;   // de weg naar jou
      const x = M.x + dx, y = M.y + dy;
      if (x < 2 || y < 2 || x >= B - 2 || y >= kaart.hoogte - 2) continue;
      const i = y * B + x;
      if (kaart.object[i] !== OBJECT.GEEN || kaart.grond[i] === GROND.WATER || kaart.eigenaar[i] !== 0) continue;
      let vrij = true;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (y + ay) * B + x + ax;
        if ((kaart.object[j] !== OBJECT.GEEN && kaart.object[j] !== OBJECT.BOOM) || kaart.grond[j] === GROND.WATER) vrij = false;
      }
      if (!vrij || !onbezet(i)) continue;
      // dicht bij wat er al staat, met wat toeval; liever achter en naast zijn burcht dan naar jou toe
      let naast = d;
      for (const [v] of geplaatst) naast = Math.min(naast, vastHypot((v % B) - x, Math.floor(v / B) - y) + 1.5);
      const score = naast + (dx < -RING ? 3 : 0) + toevalB() * 2.5;
      if (score < besteScore) { besteScore = score; beste = i; }
    }
    return beste;
  }
  // Zet één stuk neer (ook bij het terugzetten van een bewaard spel: dan gratis en zonder melding).
  // 0.210.0: stijl = een Store-muur, -toren of -poort (kaart.stijl); laag 'op' = een onderdeel op een muur, poort of toren; laag 'val' = een val op de grond.
  function zetNeer(vak, soort, stijl = 0, laag = '') {
    if (laag === 'op') { if (!strijd.zetRoodOp(vak, soort)) return false; geplaatst.push([vak, soort, 0, 'op']); return true; }
    if (laag === 'val') { if (!strijd.zetRoodVal(vak, soort)) return false; geplaatst.push([vak, soort, 0, 'val']); return true; }
    if (!strijd.zetRoodBouw(vak, soort, stijl)) return false;
    geplaatst.push(stijl ? [vak, soort, stijl] : [vak, soort]);
    const naam = Object.keys(OBJECT).find((k) => OBJECT[k] === soort);
    if (H.werken[naam]) werken.push({ vak, soort, geeft: H.werken[naam] });
    return true;
  }
  // Komt hij hout of steen tekort, dan koopt hij het met goud (zoals jij op de markt): 2 goud per stuk.
  function ruil(kosten) {
    for (const [k, n] of Object.entries(omzet(kosten))) {
      if (k === 'goud') continue;
      const tekort = n - (voorraad[k] || 0);
      if (tekort > 0 && voorraad.goud >= tekort * 2) { voorraad.goud -= tekort * 2; voorraad[k] += tekort; }
    }
  }
  // Zijn vesting uit de Store (0.210.0): vallen in de weg naar zijn poort, onderdelen op zijn muur, poort en toren, en losse gebouwen.
  const WONDER_KORTING = 0.4;   // een bot betaalt 40% van de prijs van een wonder (hij heeft maar een kleine schatkist)
  // Een wonder kost de bot 40% van de gewone prijs, en nooit meer dan zijn schatkist kan houden (anders spaart hij eeuwig).
  function wonderKosten(soort) {
    let f = WONDER_KORTING;
    const maak = () => Object.fromEntries(Object.entries(bouwKosten(soort)).map(([k, n]) => [k, Math.ceil(n * f)]));
    for (let i = 0; i < 40 && Object.values(omzet(maak())).some((n) => n > H.voorraadMax * 0.85); i++) f *= 0.9;
    return maak();
  }
  function vestStap(naam) {
    const werk = bouwwerken[naam];
    if (!werk) { planStap++; return true; }
    const kosten = werk.kosten || {};
    ruil(kosten);
    if (!kanBetalen(kosten)) return false;   // sparen
    const aantal = naam === 'kraaienpoot' ? 5 : naam === 'kuil' ? 3 : naam === 'dak' ? 3 : naam === 'valhek' ? 1 : naam === 'ophaalbrug' ? 1 : naam === 'baken' ? 2 : 1;
    let gezet = 0;
    const betaalEn = (vak, soort, laag) => { if (!kanBetalen(kosten)) return false; if (!zetNeer(vak, soort, 0, laag)) return false; betaal(kosten); gezet++; return true; };
    if (werk.laag === 'val') {
      // op de weg uit zijn poort, een stukje voor zijn muur
      const rij = [];
      for (let k = RING + 2; k <= RING + 9; k++) for (const dy of naam === 'kuil' ? [0, 1, -1] : [0]) rij.push(ringVak(-k, dy));
      for (const v of rij) { if (gezet >= aantal) break; if (kaart.object[v] === OBJECT.GEEN && kaart.grond[v] !== GROND.WATER && !kaart.val[v]) betaalEn(v, werk.soort, 'val'); }
    } else if (werk.laag === 'op') {
      const basis = Number.isInteger(werk.basis) ? werk.basis : OBJECT[werk.basis];
      const kand = [];
      for (let dy = -RING; dy <= RING; dy++) for (let dx = -RING; dx <= RING; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== RING) continue;
        const v = ringVak(dx, dy);
        if (kaart.object[v] === basis && kaart.eigenaar[v] === 2 && !kaart.opbouw[v]) kand.push([dx, v]);
      }
      kand.sort((a, b) => a[0] - b[0]);   // de kant naar jou toe eerst
      for (const [, v] of kand) { if (gezet >= aantal) break; betaalEn(v, werk.soort, 'op'); }
    } else {
      for (let t = 0; t < aantal; t++) {
        const vak = kiesPlek();
        if (vak < 0) break;
        if (kanBetalen(kosten) && zetNeer(vak, werk.soort)) { betaal(kosten); gezet++; }
      }
    }
    planStap++;
    return true;
  }
  function bouwStap() {
    if (planStap >= PLAN.length) return true;   // klaar: niets meer te doen
    const p = PLAN[planStap];
    if (p.vest) return vestStap(p.vest);
    const plaats = p.ring && p.soort === OBJECT.TOREN ? HOEK : p.soort;   // de hoektorens in zijn eigen stijl
    // 0.210.0: een muur, wachttoren of poort uit de Store (bouwt.uitrusting.muur: stijlnummers), met de kosten en het leven van dat bouwwerk.
    const stijl = p.ring ? ((bouwt.uitrusting && bouwt.uitrusting.muur) || {})[plaats === OBJECT.MUUR ? 'muur' : plaats === OBJECT.WACHTTOREN ? 'wacht' : plaats === OBJECT.POORT ? 'poort' : ''] || 0 : 0;
    const stijlWerk = stijl ? Object.values(bouwwerken).find((w) => w.stijl === stijl && w.soort === plaats) : null;
    const kosten = stijlWerk ? stijlWerk.kosten : p.wonder ? wonderKosten(plaats) : bouwKosten(plaats);
    ruil(p.ring && p.soort === OBJECT.MUUR ? Object.fromEntries(Object.entries(kosten).map(([k, n]) => [k, n * 4])) : kosten);
    if (!kanBetalen(kosten)) return false;   // sparen
    let vakken;
    if (p.ring) {
      // ring: een poort, de vier hoektorens, vier wachttorens, of vier stukken muur tegelijk
      const vrij = ringDeel(p.soort).filter((v) => kaart.object[v] === OBJECT.GEEN && kaart.grond[v] !== GROND.WATER && onbezet(v));
      vakken = vrij.slice(0, p.soort === OBJECT.MUUR ? 4 : p.soort === OBJECT.POORT ? 1 : 4);
      if (!vakken.length) { planStap++; return true; }
      // betaal per stuk wat hij kan
      let gezet = 0;
      for (const v of vakken) { if (!kanBetalen(kosten)) break; if (zetNeer(v, plaats, stijlWerk ? stijl : 0)) { betaal(kosten); gezet++; } }
      if (gezet === vakken.length || !vrij.length) planStap++;
      return gezet > 0;
    }
    const vak = kiesPlek();
    if (vak < 0) { planStap++; return true; }
    if (zetNeer(vak, p.soort)) betaal(kosten);
    planStap++;
    if (p.soort === OBJECT.KAZERNE && kazernes().length === 1) opMelding('The enemy has built barracks. Soon he will train soldiers.');
    return true;
  }

  // --- De stand van de heer ---------------------------------------------------------------
  let voorraad;
  let reserve;
  let sinds;            // seconden sinds de laatste aanval (of sinds het begin)
  let aanvallen;        // hoeveel aanvallen er gestuurd zijn
  let kooptKlok;
  let herbouwKlok;
  let uitvalKlok;
  // Aanvalsrooster (veldheer, 0.96.0): geen sparen, een vaste klok.
  const RO = H.rooster || null;
  let roosterKlok = Infinity;   // seconden tot de volgende aanval
  let roosterSoort = null;
  let gewaarschuwd = false;
  let zijPlek = null;

  function begin() {
    if (groei) groei.wis();
    for (const [v] of geplaatst.splice(0)) strijd.haalRoodBouwWeg(v);
    planStap = 0;
    bouwKlok = bouwt ? bouwt.elke * 0.5 : Infinity;
    werken.length = werkenBasis;
    voorraad = { hout: 0, steen: 0, goud: 0, ...H.begin, ...(bouwt && bouwt.begin ? bouwt.begin : {}) };   // de bot begint met wat jij krijgt
    reserve = {};
    sinds = 0;
    aanvallen = 0;
    kooptKlok = H.kooptElke;
    herbouwKlok = H.herbouwElke;
    uitvalKlok = 0;
    roosterKlok = RO ? RO.eerste ?? H.eersteAanval : Infinity;
    // Schilden in de opmars en instortende torens (alleen met een aanvalsrooster, Greyford).
    if (strijd.zetSchild) strijd.zetSchild(RO ? RO.schild : 1, RO ? RO.instort : 0, RO ? RO.katapultBereik : 0);
    roosterSoort = null;
    gewaarschuwd = false;
  }
  begin();

  const staand = () => werken.filter((w) => kaart.eigenaar[w.vak] === 2 && kaart.object[w.vak] === w.soort);
  // Elke derde aanval is een piek (veldheer, niveau 3): dan is zijn doel hoger, en daarna rust hij langer.
  const piek = () => (veld ? veld.piek(aanvallen + 1) : 1);
  // Per level kan een vaste verzwaring gelden (heer.doelVanaf): vanaf aanval X is zijn doel zoveel keer zo groot.
  const zwaarder = () => (H.doelVanaf && aanvallen + 1 >= H.doelVanaf.aanval ? H.doelVanaf.factor : 1);
  // Sinds 0.81.0 meet rood ook jouw sterkte (veldheer): zijn aanval is minstens zoveel keer jouw leger
  // als het niveau zegt (aanpas), begrensd. Zo blijft het spannend als jouw kasteel groeit.
  const basisDoel = () => Math.max(Math.min(H.doelMax, H.doelBegin + H.doelPerAanval * aanvallen), veld ? veld.sterkteDoel(aanvallen + 1) : 0);
  // Met een rooster koopt hij alleen nog een kleine reserve voor uitvallen.
  const doel = () => (RO ? RO.uitvalReserve ?? 8 : basisDoel() * piek() * zwaarder() + (groei ? groei.doelBonus() : 0));
  const wachtTijd = () => (aanvallen === 0 ? H.eersteAanval : H.tussen * (veld ? veld.rust(aanvallen) : 1));
  const sterkte = () => sterkteVan(reserve);
  const aantal = () => Object.values(reserve).reduce((a, b) => a + b, 0);
  const opdracht = () => Math.max(wachtTijd(), 0) - sinds;

  // Inkomen per seconde, als geheel.
  function inkomen() {
    const uit = { hout: 0, steen: 0, goud: 0 };
    if (strijd.rood().leven > 0) uit.goud += H.burchtGoud;
    for (const w of staand()) for (const [k, v] of Object.entries(w.geeft)) uit[k] += v;
    if (bouwt) for (const k of GRONDSTOFFEN) uit[k] *= bouwt.inkomen;
    return uit;
  }

  // Rood maakt geen planken: wat planken kost, betaalt hij met hout.
  // Eén plank kost hem twee hout, net als de verhouding in de bouwkosten.
  // Koper heeft hij ook niet: dat betaalt hij met goud (koperPrijs per stuk).
  // Brood en tarwe heeft hij ook niet (de heler kost brood, de ruiter tarwe): dat betaalt hij met goud (broodPrijs, tarwePrijs per stuk).
  const g = (k) => (k === 'planken' ? 'hout' : k === 'koper' || k === 'brood' || k === 'tarwe' ? 'goud' : k);
  const keer = (k) => (k === 'planken' ? 2 : k === 'koper' ? H.koperPrijs || 2 : k === 'brood' ? H.broodPrijs || 1 : k === 'tarwe' ? H.tarwePrijs || 1 : 1);
  const omzet = (kosten) => {
    const u = {};
    for (const [k, n] of Object.entries(kosten || {})) u[g(k)] = (u[g(k)] || 0) + n * keer(k);
    return u;
  };
  const kanBetalen = (kosten) => Object.entries(omzet(kosten)).every(([k, n]) => (voorraad[k] || 0) >= n);
  function betaal(kosten) {
    for (const [k, n] of Object.entries(omzet(kosten))) voorraad[k] -= n;
  }

  // Wat koopt hij nu? Rammen en ladders pas na de derde aanval. Wil hij een
  // ram en mist hij alleen nog goud, dan spaart hij ervoor in plaats van
  // goedkopere soldaten te kopen (anders komt hij er nooit aan toe).
  function kiesKoop() {
    const tel = (k) => reserve[k] || 0;
    // Zwaarder materieel (katapult, belegeringstoren) komt later in het spel.
    for (const [soort, w] of Object.entries(H.extra_soorten || {})) {
      // Belegering (veldheer, niveau 4): een katapult komt eerder.
      const vanaf = soort === 'katapult' && veld ? Math.min(w.vanaf, veld.katapultVanaf(aanvallen + 1)) : w.vanaf;
      if (aanvallen < vanaf || tel(soort) >= w.max) continue;
      const kosten = soorten[soort].kosten;
      if (kanBetalen(kosten)) return soort;
      if (Object.entries(omzet(kosten)).every(([k, n]) => k === 'goud' || (voorraad[k] || 0) >= n)) return null;   // sparen
    }
    if (aanvallen >= H.rammenVanaf) {
      const max = Math.min(H.rammenMax + (veld ? veld.extraRam(aanvallen + 1) : 0), aanvallen - H.rammenVanaf + 1);
      for (const soort of ['ram', 'ladder']) {
        if (tel(soort) >= max) continue;
        const kosten = soorten[soort].kosten;
        if (kanBetalen(kosten)) return soort;
        const alleenGoud = Object.entries(omzet(kosten)).every(([k, n]) => k === 'goud' || (voorraad[k] || 0) >= n);
        if (alleenGoud) return null;   // sparen
      }
    }
    // Zijn gewone mannen: een mengsel volgens heer.leger (aandeel per soort,
    // en vanaf welke aanval hij die soort kent). Hij koopt de soort die het
    // verst achterloopt op zijn aandeel.
    const leger = H.leger || { ridder: { aandeel: H.ridderPerSchutter || 2 }, boogschutter: { aandeel: 1 } };
    // Veldheer, niveau 4: hij kijkt naar jouw leger en past zijn mengsel daarop aan.
    const kandidaten = Object.entries(leger)
      .filter(([soort, w]) => soorten[soort] && aanvallen >= (w.vanaf || 0) && w.aandeel > 0)
      .map(([soort, w]) => [soort, { ...w, aandeel: w.aandeel * (veld ? veld.tegenFactor(soort, aanvallen + 1) : 1) }]);
    if (!kandidaten.length) return null;
    const totaal = kandidaten.reduce((som, [, w]) => som + w.aandeel, 0);
    const aantal = kandidaten.reduce((som, [soort]) => som + tel(soort), 0) + 1;
    kandidaten.sort((a, b) => tel(a[0]) / aantal - a[1].aandeel / totaal - (tel(b[0]) / aantal - b[1].aandeel / totaal));
    const soort = kandidaten[0][0];
    if (kanBetalen(soorten[soort].kosten)) return soort;
    // Mist hij alleen goud voor een duurdere soort, dan spaart hij; anders
    // neemt hij een ridder als hij die wel kan betalen.
    if (soort !== 'ridder' && Object.entries(omzet(soorten[soort].kosten)).every(([k, n]) => k === 'goud' || (voorraad[k] || 0) >= n)) return null;
    return kanBetalen(soorten.ridder.kosten) ? 'ridder' : null;
  }

  // Belegering (veldheer, 0.82.0): ontbrekend hout voor een ram of ladder betaalt hij met goud
  // (twee goud per hout), zodat hij ook zonder houthakkers belegeringstuig heeft.
  function belegPrijs(kosten) {
    const o = omzet(kosten);
    const tekort = Math.max(0, (o.hout || 0) - (voorraad.hout || 0));
    return { hout: (o.hout || 0) - tekort, goud: (o.goud || 0) + tekort * 2 };
  }
  const belegNu = () => (veld ? veld.belegNodig(reserve, aanvallen + 1) : null);

  function koop() {
    // Eerst het belegeringstuig en de schutters die bij een aanval op muren horen (bovenop zijn doel).
    const beleg = RO ? null : belegNu();
    if (beleg) {
      const prijs = belegPrijs(soorten[beleg].kosten);
      if ((voorraad.goud || 0) >= prijs.goud && (voorraad.hout || 0) >= prijs.hout) {
        voorraad.goud -= prijs.goud;
        voorraad.hout -= prijs.hout;
        reserve[beleg] = (reserve[beleg] || 0) + 1;
      }
      return;   // anders spaart hij ervoor
    }
    // Hij koopt niet veel meer dan hij nodig heeft voor de volgende aanval.
    if (sterkte() >= doel() + H.extra) return;
    const soort = kiesKoop();
    if (!soort) return;
    betaal(soorten[soort].kosten);
    reserve[soort] = (reserve[soort] || 0) + 1;
  }

  // Zijn mannen vertrekken. Geeft het aantal dat echt op de kaart kwam.
  function stuur(melding, telAls) {
    const inhoud = { ...reserve };
    // Een deel van de mannen blijft thuis (veldheer, niveau 2): voor een uitval en de volgende aanval.
    const thuis = telAls && veld ? veld.behoud(inhoud, aanvallen + 1) : {};
    // Zijn helden uit de heldenzaal gaan mee met een aanval als de zaal staat (0.173.0: meer tegelijk).
    // Ze rijden samen uit: de eerste keer een, daarna steeds een meer, tot het aantal van de moeilijkheid.
    const veldVan = (sleutel) => strijd.alleVijanden().some((e) => e.vijand === sleutel && !e.dood && !e.garnizoen);
    let mee = [];
    if (bouwt && bouwt.helden && telAls && heldKlok <= 0
      && geplaatst.some(([v, s]) => s === OBJECT.HELDENZAAL && kaart.object[v] === OBJECT.HELDENZAAL && kaart.eigenaar[v] === 2)) {
      mee = bouwt.helden.filter((k) => soorten[k] && !veldVan(k)).slice(0, heldRitten + 1);
    }
    // De helden eerst, zodat er altijd plek voor ze is.
    const groep = { ...Object.fromEntries(mee.map((k) => [k, 1])), ...inhoud };
    for (const k of mee) groep[k] = 1;
    // De bot: zijn mannen komen uit zijn kazerne (0.157.0).
    const kz = bouwt ? kazernes() : [];
    const n = kz.length ? strijd.stuurLeger(groep, telAls, { rond: { x: kz[0] % B, y: Math.floor(kz[0] / B) }, straal: 3 }) : strijd.stuurLeger(groep, telAls);
    reserve = thuis;
    if (telAls) {
      aanvallen++;
      sinds = 0;
    }
    if (melding && n) opMelding(melding(n));
    const gekomen = mee.filter(veldVan);
    if (gekomen.length) {
      heldKlok = bouwt.heldPauze || 240;
      heldRitten++;
      const namen = gekomen.map((k) => soorten[k].naam || 'A hero');
      const rij = namen.length > 1 ? `${namen.slice(0, -1).join(', ')} and ${namen[namen.length - 1]} ride` : `${namen[0]} rides`;
      opMelding(`${rij} with this attack!`);
    }
    return n;
  }

  // Zijn herstel: één stuk per keer, het nuttigste eerst. Geen muren, torens of poorten (VERDEDIGING).
  function herbouw() {
    if (H.geenHerbouw) return;   // level-instelling: wat sneuvelt blijft weg
    const weg = strijd.roodWeg();
    if (!weg.length) return;
    const soldaten = leger.lijst;
    const veilig = (vak) => {
      const x = vak % B + 0.5;
      const y = Math.floor(vak / B) + 0.5;
      for (const e of soldaten) if (Math.abs(e.x - x) + Math.abs(e.y - y) < H.herbouwVrij) return false;
      for (const e of strijd.vijanden()) if (Math.abs(e.x - x) < 0.9 && Math.abs(e.y - y) < 0.9) return false;
      for (const e of strijd.wachters()) if (Math.abs(e.x - x) < 0.9 && Math.abs(e.y - y) < 0.9) return false;
      return true;
    };
    const kandidaten = weg
      .map((vak) => {
        const soort = strijd.origineelVan(vak);
        const werk = werken.some((w) => w.vak === vak);
        return { vak, soort, werk, kosten: bouwKosten(soort) };
      })
      .filter((c) => c.soort !== undefined && !VERDEDIGING.has(c.soort) && kanBetalen(c.kosten) && veilig(c.vak))
      // Eerst de werken (daar verdient hij aan), dan wat het goedkoopst is.
      .sort((a, b) => (b.werk ? 1 : 0) - (a.werk ? 1 : 0) || Object.values(a.kosten).reduce((s, n) => s + n, 0) - Object.values(b.kosten).reduce((s, n) => s + n, 0));
    if (!kandidaten.length) return;
    const k = kandidaten[0];
    betaal(k.kosten);
    strijd.herbouwVak(k.vak);
  }

  // Staan er soldaten van jou vlak bij zijn burcht?
  function bedreigd() {
    const r = strijd.rood();
    if (r.leven <= 0) return false;
    return leger.lijst.some((e) => Math.abs(e.x - r.x) + Math.abs(e.y - r.y) <= H.uitvalAfstand);
  }

  // Eén rekenstap, vanuit strijd.stap().
  function stap() {
    // De klok naar zijn volgende aanval telt pas als de laatste man van zijn vorige aanval dood is (0.139.0).
    const golfVoorbij = strijd.golfOver ? strijd.golfOver() : true;
    if (golfVoorbij) sinds += dt;
    if (groei) groei.stap(dt);
    const uit = inkomen();
    for (const k of GRONDSTOFFEN) voorraad[k] = Math.min(H.voorraadMax, voorraad[k] + uit[k] * dt);

    // Kan hij zijn aanval niet betalen terwijl het tijd is, dan krijgt hij hulp (veldheer: goud
    // van zijn bondgenoten). Zonder die hulp zou een sterke speler nooit meer aangevallen worden.
    if (RO) roosterStap();
    if (!RO && veld && sinds >= wachtTijd() && (sterkte() < doel() || belegNu())) voorraad.goud = Math.min(H.voorraadMax, voorraad.goud + veld.hulp(aanvallen + 1) * dt);
    if (heldKlok > 0) heldKlok -= dt;
    if (bouwt && (bouwKlok -= dt) <= 0) {
      if (bouwStap()) bouwKlok += bouwt.elke; else bouwKlok += 2;   // kan hij het niet betalen, dan probeert hij het straks weer
    }
    if ((kooptKlok -= dt) <= 0) {
      kooptKlok += H.kooptElke;
      if (!bouwt || kazernes().length) koop();   // de bot koopt pas soldaten als hij een kazerne heeft
    }
    if ((herbouwKlok -= dt) <= 0) {
      herbouwKlok += H.herbouwElke;
      herbouw();
    }
    if (uitvalKlok > 0) uitvalKlok -= dt;
    if (uitvalKlok <= 0 && aantal() > 0 && bedreigd()) {
      uitvalKlok = H.uitvalPauze;
      stuur((n) => `The red lord makes a sally with ${n} ${n === 1 ? 'man' : 'men'}!`, false);
      return;
    }
    // Uitval bij de muren (rooster): staan jouw belegeraars vlak bij een muur van rood, dan valt zijn
    // reserve daar uit, aan zijn kant van de muur.
    if (RO && veld && uitvalKlok <= 0 && aantal() >= 3 && (uitvalKijk -= dt) <= 0) {
      uitvalKijk = 2;
      const p = veld.uitvalPunt();
      if (p) {
        uitvalKlok = H.uitvalPauze;
        const inhoud = { ...reserve };
        reserve = {};
        const n = strijd.stuurLeger(inhoud, false, { rond: { x: p.x, y: p.y }, straal: 3, uitval: p.doel });
        if (n) opMelding(`Red sallies out against your siege with ${n} ${n === 1 ? 'man' : 'men'}!`);
      }
    }
    if (RO) return;
    // Mist hij nog belegeringstuig, dan wacht hij daar hooguit 40 s extra op.
    if (golfVoorbij && sinds >= wachtTijd() && sterkte() >= doel() && (!belegNu() || sinds >= wachtTijd() + 40)) {
      stuur((n) => `Attack ${aanvallen + 1}! ${n} ${n === 1 ? 'enemy is' : 'enemies are'} coming at you from ${bouwt ? 'the enemy barracks' : 'the red keep'}.`, true);
      opVerandering();
    }
  }

  let uitvalKijk = 2;
  // Het rooster: waarschuwen, en op tijd de aanval sturen (samengesteld op het moment zelf).
  function roosterStap() {
    if (strijd.golfOver && !strijd.golfOver()) return;   // eerst moet de vorige aanval verslagen zijn (0.139.0)
    roosterKlok -= dt;
    if (!roosterSoort) roosterSoort = veld.kiesSoort(aanvallen + 1);
    if (!gewaarschuwd && roosterKlok <= 40) {
      gewaarschuwd = true;
      zijPlek = roosterSoort === 'overval' || roosterSoort === 'koningsmoord' ? veld.zijIngang(veld.zijAfstand(roosterSoort)) : null;
      opMelding(veld.waarschuwing(roosterSoort, zijPlek));
    }
    if (roosterKlok > 0) return;
    const nr = aanvallen + 1;
    const gewicht = veld.aanvalsGrootte(nr);
    const inhoud = veld.samenstelling(roosterSoort, gewicht, nr);
    veld.zetSoort(roosterSoort);
    const zij = roosterSoort === 'overval' || roosterSoort === 'koningsmoord' ? zijPlek || veld.zijIngang(veld.zijAfstand(roosterSoort)) : null;
    zijPlek = null;
    const n = strijd.stuurLeger(inhoud, true, zij ? { rond: zij, straal: 3, plan: true } : undefined);
    if (n) opMelding(`Attack ${nr} (${veld.naam(roosterSoort).toLowerCase()})! ${n} ${n === 1 ? 'enemy is' : 'enemies are'} coming at you${zij ? ' along the cliffs' : ' from the red keep'}.`);
    aanvallen++;
    sinds = 0;
    roosterKlok = Math.max(RO.minTussen ?? 75, (RO.tussen ?? 150) * Math.pow(RO.krimp ?? 0.95, aanvallen - 1));
    roosterSoort = null;
    gewaarschuwd = false;
    opVerandering();
  }

  // Voor de cijfers in beeld.
  function stand() {
    const rest = Math.max(0, Math.ceil(wachtTijd() - sinds));
    return {
      voorraad: { hout: Math.floor(voorraad.hout), steen: Math.floor(voorraad.steen), goud: Math.floor(voorraad.goud) },
      reserve: { ...reserve },
      aantal: aantal(),
      sterkte: Math.round(sterkte() * 10) / 10,
      doel: doel(),
      wacht: RO ? Math.max(0, Math.ceil(roosterKlok)) : rest,   // seconden tot hij ten vroegste weer mag
      rooster: RO ? { volgende: Math.max(0, Math.ceil(roosterKlok)), soort: roosterSoort, naam: roosterSoort ? veld.naam(roosterSoort) : 'Attack' } : null,
      werken: staand().length,
      bot: bouwt ? { stap: planStap, van: PLAN.length, gebouwd: geplaatst.length, kazernes: kazernes().length } : null,
      werkenTotaal: werken.length,
      inkomen: inkomen(),
      aanvallen,
    };
  }

  const bewaar = () => ({
    v: Object.fromEntries(GRONDSTOFFEN.map((k) => [k, Math.round(voorraad[k] * 10) / 10])),
    r: { ...reserve },
    s: Math.round(sinds),
    a: aanvallen,
    g: groei ? groei.stappen() : 0,
    k: RO ? Math.round(roosterKlok) : undefined,   // seconden tot de volgende aanval (rooster)
    b: bouwt ? { p: planStap, g: geplaatst.map((r) => r.slice()) } : undefined,   // de bot: zijn plan en wat hij bouwde
  });

  function zet(s) {
    begin();
    if (!s || typeof s !== 'object') return;
    if (s.v && typeof s.v === 'object') {
      for (const k of GRONDSTOFFEN) if (Number.isFinite(s.v[k])) voorraad[k] = Math.min(H.voorraadMax, Math.max(0, s.v[k]));
    }
    if (s.r && typeof s.r === 'object') {
      for (const [k, n] of Object.entries(s.r)) {
        if (Object.prototype.hasOwnProperty.call(soorten, k) && Number.isInteger(n) && n > 0 && n <= 60) reserve[k] = n;
      }
    }
    if (Number.isInteger(s.a) && s.a >= 0 && s.a < 9999) aanvallen = s.a;
    if (Number.isFinite(s.s) && s.s >= 0) sinds = Math.min(s.s, 3600);
    if (groei && Number.isInteger(s.g) && s.g > 0) groei.herstelNaar(s.g);
    if (RO && Number.isFinite(s.k) && s.k >= 0) roosterKlok = Math.min(s.k, 3600);
    if (bouwt && s.b && Array.isArray(s.b.g)) {
      for (const r of s.b.g) if (Array.isArray(r) && Number.isInteger(r[0]) && Number.isInteger(r[1]) && (kaart.object[r[0]] === OBJECT.GEEN || r[3] === 'op')) zetNeer(r[0], r[1], r[2] || 0, r[3] === 'op' || r[3] === 'val' ? r[3] : '');
      if (Number.isInteger(s.b.p) && s.b.p >= 0) planStap = Math.min(s.b.p, PLAN.length);
    }
  }

  return {
    stap, stand, bewaar, zet, herstel: begin,
    // Voor het testen.
    zetVoorraad(k, n) { voorraad[k] = n; },
    zetReserve(r) { reserve = { ...r }; },
    zetSinds(s) { sinds = s; },
    werken: () => werken.map((w) => w.vak),
    groei,
  };
}
