// BOUWEN: de regels voor het plaatsen en slopen van bouwwerken.
//
// Welke bouwwerken er zijn staat in data/bouwwerken.json. Deze module
// beslist of iets ergens mag staan, zet het op de kaart en zorgt dat de
// rest van het spel het weet: looproutes, plaatjes, schaduwen en opslag.
//
// Bouwen kost grondstoffen (zie economie.js). Slopen geeft een deel terug.

import { CONFIG } from './config.js';
import { GROND, OBJECT, binnenKaart, aansluiting, vestingLagen } from './kaart.js';

export const SPELER = 1;   // eigenaar van wat de speler zelf bouwt

// Geeft { bouwwerken, groepen } terug: wat je kunt bouwen, en de groepen
// waarin de bouwbalk is verdeeld.
export async function laadBouwwerken() {
  const antwoord = await fetch('data/bouwwerken.json');
  if (!antwoord.ok) throw new Error('Kan data/bouwwerken.json niet laden');
  const gegevens = await antwoord.json();
  const lijst = gegevens.bouwwerken;
  const soortVan = (naam, bij) => {
    if (OBJECT[naam] === undefined) throw new Error(`bouwwerken.json: onbekend object "${naam}" bij ${bij}`);
    return OBJECT[naam];
  };
  for (const [sleutel, werk] of Object.entries(lijst)) {
    werk.sleutel = sleutel;
    werk.soort = soortVan(werk.object, sleutel);
    werk.stijl = werk.stijl || 0;   // 0.209.0 Walls & Gates: 0 = het gewone bouwwerk, 1+ = een soort uit de Store
    if (werk.dichtbij) werk.dichtbij.soort = soortVan(werk.dichtbij.object, sleutel);
    if (werk.basis) werk.basisSoort = soortVan(werk.basis, sleutel);   // 0.209.0: een onderdeel op een muur, poort of toren
    if (werk.wordt) werk.wordtSoort = soortVan(werk.wordt, sleutel);
    if (!gegevens.groepen[werk.groep]) throw new Error(`bouwwerken.json: onbekende groep "${werk.groep}" bij ${sleutel}`);
  }
  return { bouwwerken: lijst, groepen: gegevens.groepen };
}

// opVerandering wordt aangeroepen na elke keer bouwen of slopen, zodat
// het kasteel bewaard kan worden.
export function maakBouwer({ eigenaar: SPELER = 1, startNr = 0, kaart, wegvinder, tekenaar, eenheden, economie, bouwwerken, opVerandering, bouwStraal = 0, beschikbaar = null }) {
  const B = kaart.breedte;
  // 0.205.0 Fortifications: vallen (Spike Pit, Caltrops) liggen niet in kaart.object maar in een eigen laag,
  // zodat je eroverheen kunt lopen. kaart.val = de soort (OBJECT-nummer), kaart.valVan = de eigenaar.
  vestingLagen(kaart);
  const isVal = (werk) => !!(werk && werk.laag === 'val');
  const isOp = (werk) => !!(werk && werk.laag === 'op');   // 0.209.0: Hoarding, Drawbridge, Iron Portcullis, Sally Port, Beacon Fire
  // Hoeveel heeft deze speler er al van (voor werk.max)?
  function telEigen(werk) {
    let n = 0;
    if (isVal(werk)) { for (let i = 0; i < kaart.val.length; i++) if (kaart.val[i] === werk.soort && kaart.valVan[i] === SPELER) n++; return n; }
    if (isOp(werk)) { for (let i = 0; i < kaart.opbouw.length; i++) if (kaart.opbouw[i] === werk.soort && kaart.opbouwVan[i] === SPELER) n++; return n; }
    for (let i = 0; i < kaart.object.length; i++) if (kaart.object[i] === werk.soort && kaart.eigenaar[i] === SPELER && (kaart.stijl[i] || 0) === (werk.stijl || 0)) n++;
    return n;
  }

  // Bij elke soort op de kaart het bouwwerk uit bouwwerken.json.
  // 0.209.0: een muur, toren of poort uit de Store heeft dezelfde soort maar een eigen stijl (kaart.stijl).
  const werkVan = new Map(Object.values(bouwwerken).filter((werk) => !werk.stijl).map((werk) => [werk.soort, werk]));
  const stijlWerk = new Map(Object.values(bouwwerken).filter((werk) => werk.stijl).map((werk) => [`${werk.soort}:${werk.stijl}`, werk]));
  const werkBij = (i) => (kaart.stijl[i] && stijlWerk.get(`${kaart.object[i]}:${kaart.stijl[i]}`)) || werkVan.get(kaart.object[i]);

  const isVanSpeler = (x, y) => binnenKaart(kaart, x, y) && kaart.eigenaar[y * B + x] === SPELER;

  // Geeft een lege tekst als dit bouwwerk hier mag staan, anders de reden.
  function waaromNiet(x, y, werk) {
    if (!binnenKaart(kaart, x, y)) return 'this is off the map';
    // beschikbaar: het spel kan een bouwwerk nog dicht houden (wonderen uit de Store of van level 10)
    if (werk && beschikbaar) { const nee = beschikbaar(werk); if (nee) return nee; }
    // Staat het erts dat dit werk nodig heeft nergens op de kaart (level 9: geen koper), dan zeggen we dat meteen.
    if (werk && werk.dichtbij && werk.dichtbij.geenOpKaart && !kaart.object.includes(werk.dichtbij.soort)) return werk.dichtbij.geenOpKaart;
    const i = y * B + x;
    // Je bouwt alleen in de buurt van je eigen burcht (bouwStraal in economie.json).
    const thuis = kaart.start[startNr];
    // Greyford: na elke doorbraak (beide poorten van een muur weg) schuift je bouwgebied naar voren (de hamervlag van het leger).
    if (kaart.tolMuren && kaart.tolMuren.length && bouwStraal > 0) {
      let voorY = thuis.y - bouwStraal;
      for (const w of kaart.tolMuren.slice().sort((p, q) => q.rij - p.rij)) {
        const poort = (rij) => kaart.object[rij * B + thuis.x] === OBJECT.POORT;
        if (poort(w.rij) || poort(w.rij + w.lagen - 1)) break;
        voorY = Math.min(voorY, w.rij - bouwStraal);
      }
      if (y < voorY || Math.abs(x - thuis.x) > 24) return 'this is too far from your keep (break the next wall to build further)';
    } else if (bouwStraal > 0 && Math.max(Math.abs(x - thuis.x), Math.abs(y - thuis.y)) > bouwStraal) return 'this is too far from your keep';
    if (kaart.grond[i] === GROND.WATER) return 'this is water';
    if (kaart.brug && kaart.brug[i]) return 'you cannot build on a bridge';
    const staat = kaart.object[i];
    // 0.205.0: een droge gracht (Moat Digger) en een val houden de tegel vrij.
    if (kaart.greppel && kaart.greppel[i]) return 'this is a moat';
    if (isOp(werk)) {
      if (staat !== werk.basisSoort || kaart.eigenaar[i] !== SPELER) return `this must go on ${werk.opTekst}`;
      if (kaart.opbouw[i]) return 'there is already something on this';
      if (werk.max && telEigen(werk) >= werk.max) return `you can have at most ${werk.max} of these`;
      return '';
    }
    if (isVal(werk)) {
      if (staat !== OBJECT.GEEN) return 'something is already here';
      if (kaart.val[i]) return 'there is already a trap here';
      if (werk.max && telEigen(werk) >= werk.max) return `you can have at most ${werk.max} ${werk.max === 1 ? 'of these' : 'tiles of this'}`;
      return '';
    }
    if (kaart.val[i]) return 'there is a trap here';
    if (werk && werk.max && telEigen(werk) >= werk.max) return `you can build at most ${werk.max} of these`;

    if (werk && werk.inMuur) {
      // Een poort komt in een gat tussen twee stukken muur, of in de
      // plaats van een eigen stuk muur.
      const eigenMuur = staat === OBJECT.MUUR && kaart.eigenaar[i] === SPELER;
      if (staat !== OBJECT.GEEN && !eigenMuur) return 'something is already here';
      if (staat === OBJECT.GEEN && eenheden.staatOp(x, y)) return 'someone is standing here';
      const buren = aansluiting(kaart, x, y, OBJECT.MUUR);
      const ene = (buren & 2) && (buren & 8);     // muur aan beide kanten, de ene richting
      const andere = (buren & 1) && (buren & 4);  // of de andere richting
      if (ene && andere) return 'a gate cannot go on a crossing of walls';
      if (!ene && !andere) return 'a gate must stand between two pieces of wall';
      return '';
    }

    if (staat !== OBJECT.GEEN) return 'something is already here';
    if (eenheden.staatOp(x, y)) return 'someone is standing here';
    if (werk && werk.dichtbij && !isDichtbij(x, y, werk.dichtbij)) return werk.dichtbij.reden;
    // aanWater (haven): een van de vier buren is water
    if (werk && werk.aanWater && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => binnenKaart(kaart, x + dx, y + dy) && kaart.grond[(y + dy) * B + x + dx] === GROND.WATER)) return werk.waterReden || 'a port must stand right next to water';
    // vereist (kroeg): eerst een eigen bouwwerk van die soort
    if (werk && werk.vereist && !heeftEigen(OBJECT[werk.vereist])) return werk.vereist === 'HOPVELD' ? 'build a hop farm first' : werk.vereist === 'GILDE' ? 'build the Architect Guild first' : 'you need another building first';
    // uniek (wonderen van het gilde): van elk maar een.
    if (werk && werk.uniek && heeftEigen(werk.soort)) return 'you can build this wonder only once';
    return '';
  }

  function heeftEigen(soort) {
    for (let i = 0; i < kaart.object.length; i++) if (kaart.object[i] === soort && kaart.eigenaar[i] === SPELER) return true;
    return false;
  }

  // Staat er binnen de afstand een object van de gevraagde soort?
  function isDichtbij(x, y, { soort, afstand }) {
    for (let dy = -afstand; dy <= afstand; dy++) {
      for (let dx = -afstand; dx <= afstand; dx++) {
        if (binnenKaart(kaart, x + dx, y + dy) && kaart.object[(y + dy) * B + x + dx] === soort) return true;
      }
    }
    return false;
  }

  // De tegels van een rechte lijn van A naar B. Opeenvolgende tegels
  // raken elkaar altijd met een zijde, zodat een muur dicht is.
  function lijn(ax, ay, bx, by) {
    const dx = Math.abs(bx - ax);
    const dy = Math.abs(by - ay);
    const sx = Math.sign(bx - ax);
    const sy = Math.sign(by - ay);
    const tegels = [{ x: ax, y: ay }];
    let x = ax;
    let y = ay;
    let ix = 0;
    let iy = 0;
    while ((ix < dx || iy < dy) && tegels.length < CONFIG.bouw.langsteLijn) {
      if ((1 + 2 * ix) * dy < (1 + 2 * iy) * dx) {
        x += sx;
        ix++;
      } else {
        y += sy;
        iy++;
      }
      tegels.push({ x, y });
    }
    return tegels;
  }

  // De kaart is veranderd: routes, plaatjes en schaduwen bijwerken.
  function naVerandering(vakken) {
    wegvinder.herbereken();
    tekenaar.kiesPlaatjes();
    eenheden.kaartVeranderd(vakken);
  }

  const bewaar = () => {
    if (opVerandering) opVerandering();
  };

  // Zet het bouwwerk op deze vakken en regelt wat erbij hoort.
  // nieuw = net gebouwd, en niet teruggezet uit de opslag.
  function zetNeer(werk, vakken, nieuw) {
    if (isOp(werk)) {
      for (const i of vakken) {
        kaart.opbouw[i] = werk.soort; kaart.opbouwVan[i] = SPELER;
        if (werk.wordtSoort !== undefined) { kaart.object[i] = werk.wordtSoort; kaart.stijl[i] = 0; }   // Sally Port: de muur wordt een deurtje
      }
      naVerandering(vakken);
      return;
    }
    if (isVal(werk)) {
      for (const i of vakken) { kaart.val[i] = werk.soort; kaart.valVan[i] = SPELER; }
      tekenaar.kiesPlaatjes();
      return;
    }
    for (const i of vakken) {
      kaart.object[i] = werk.soort;
      kaart.eigenaar[i] = SPELER;
      kaart.stijl[i] = werk.stijl || 0;
    }
    naVerandering(vakken);
    if (werk.woont) economie.plekErbij(werk.woont * vakken.size);
    // Een werkplaats krijgt zijn werker pas als de looproutes kloppen.
    if (werk.werker) for (const i of vakken) economie.nieuweWerkplaats(i, werk.werker, nieuw);
  }

  // Zet een bouwwerk op alle tegels waar het mag en betaalt ervoor. Geeft
  // terug hoeveel er geplaatst zijn. Kun je het niet betalen, dan gebeurt
  // er niets.
  function plaats(werk, tegels) {
    const vakken = new Set();
    const ruimte = werk.max ? Math.max(0, werk.max - telEigen(werk)) : Infinity;   // 0.205.0: niet meer dan werk.max
    for (const { x, y } of tegels) {
      if (vakken.size >= ruimte) break;
      if (!waaromNiet(x, y, werk)) vakken.add(y * B + x);
    }
    if (!vakken.size || !economie.betaal(werk.kosten, vakken.size)) return 0;
    zetNeer(werk, vakken, true);
    bewaar();
    return vakken.size;
  }

  // 0.180.0 (naar Karel): de gebouwtjes die bij het begin van een level al rond je burcht staan (huizen, hutten,
  // tenten, hooibergen, putten, vaten: decor zonder eigenaar) kun je ook slopen. Alleen binnen je bouwgebied en
  // dichter bij jouw burcht dan bij die van rood. De burcht zelf, je banier, bomen, rotsen en erts blijven staan.
  // Je krijgt er niets voor terug. Wat je zo sloopt wordt bewaard (sleutel _gesloopt) en komt terug bij Start over.
  const DECOR_SLOOPBAAR = new Set(['HUIS', 'HUT', 'TENT', 'HOOIBERG', 'PUT', 'VATEN', 'VLAGGEN', 'JAGERSTENT', 'KAMPVUUR', 'HOUTSTAPEL', 'WERKBANK', 'KRAAN', 'STEIGER', 'RAMGERAAMTE']
    .filter((naam) => OBJECT[naam] !== undefined).map((naam) => OBJECT[naam]));
  const decorWeg = new Map();   // vak -> het object dat er stond
  function isEigenDecor(x, y) {
    if (!binnenKaart(kaart, x, y)) return false;
    const i = y * B + x;
    if (kaart.eigenaar[i] !== 0 || !DECOR_SLOOPBAAR.has(kaart.object[i])) return false;
    const [thuis, ander] = kaart.start;
    const afstand = (p) => Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
    if (ander && afstand(ander) <= afstand(thuis)) return false;
    // Proloog (bouwStraal 0): alleen rond je eigen burcht, niet in de dorpen verderop.
    if (bouwStraal <= 0) return afstand(thuis) <= 14;
    const reden = waaromNiet(x, y, null);
    return !reden.startsWith('this is too far');   // alleen de afstand telt: er staat hier natuurlijk al iets
  }
  const isEigenVal = (x, y) => binnenKaart(kaart, x, y) && kaart.val[y * B + x] > 0 && kaart.valVan[y * B + x] === SPELER && kaart.object[y * B + x] === OBJECT.GEEN;
  const valWerk = (i) => Object.values(bouwwerken).find((w) => isVal(w) && w.soort === kaart.val[i]) || null;
  const magSlopen = (x, y) => (isVanSpeler(x, y) && !beschermd.has(y * B + x)) || isEigenDecor(x, y) || isEigenVal(x, y);

  // Breekt af wat de speler zelf heeft gebouwd. Je krijgt een deel van
  // de kosten terug. Decor rond je burcht (zie hierboven) kan ook, zonder iets terug.
  // Wat de speler niet mag slopen (de hut van Gesina in level 4).
  const beschermd = new Set();
  function sloop(x, y) {
    const i = y * B + x;
    // 0.209.0: eerst het onderdeel eraf (je krijgt de kosten terug), daarna pas muur, poort of toren.
    if (isVanSpeler(x, y) && kaart.opbouw[i] && kaart.opbouwVan[i] === SPELER && !beschermd.has(i)) {
      const op = Object.values(bouwwerken).find((w) => isOp(w) && w.soort === kaart.opbouw[i]);
      kaart.opbouw[i] = 0; kaart.opbouwVan[i] = 0;
      if (op && op.basisSoort !== undefined) kaart.object[i] = op.basisSoort;
      naVerandering(new Set([i]));
      if (op) economie.geefTerug(op.kosten);
      bewaar();
      return true;
    }
    if (!isVanSpeler(x, y) && isEigenVal(x, y)) {
      const werk = valWerk(i);
      kaart.val[i] = 0;
      kaart.valVan[i] = 0;
      tekenaar.kiesPlaatjes();
      if (werk) economie.geefTerug(werk.kosten);
      bewaar();
      return true;
    }
    if (isEigenDecor(x, y)) {
      decorWeg.set(i, kaart.object[i]);
      kaart.object[i] = OBJECT.GEEN;
      naVerandering(new Set([i]));
      bewaar();
      return true;
    }
    if (!isVanSpeler(x, y) || beschermd.has(i)) return false;
    const werk = werkBij(i);
    kaart.object[i] = OBJECT.GEEN;
    kaart.eigenaar[i] = 0;
    kaart.stijl[i] = 0;
    naVerandering(new Set([i]));
    // Pas nu de looproutes kloppen: de werker van dit gebouw kan elders verder.
    if (werk && werk.werker) economie.werkplaatsWeg(i);
    if (werk && werk.woont) economie.plekErbij(-werk.woont);
    if (werk) economie.geefTerug(werk.kosten);
    bewaar();
    return true;
  }

  // Dit bouwwerk is kapotgeslagen: het is weg en niemand krijgt iets
  // terug. Dat kan iets van de speler zijn (door de vijand) of iets van
  // rood (door jouw soldaten). Geeft het bouwwerk terug dat er stond, of null.
  function verwoest(x, y) {
    if (!binnenKaart(kaart, x, y)) return null;
    const i = y * B + x;
    const van = kaart.eigenaar[i];
    if (!van) return null;
    if (kaart.opbouw[i]) { kaart.opbouw[i] = 0; kaart.opbouwVan[i] = 0; }   // 0.209.0: het onderdeel valt mee
    const werk = werkBij(i) || null;
    kaart.object[i] = OBJECT.GEEN;
    kaart.eigenaar[i] = 0;
    kaart.stijl[i] = 0;
    naVerandering(new Set([i]));
    if (van === SPELER && werk && werk.werker) economie.werkplaatsWeg(i);
    if (van === SPELER && werk && werk.woont) economie.plekErbij(-werk.woont);
    bewaar();
    return werk;
  }

  // Alles wat de speler heeft gebouwd, per bouwwerk een rij getallen:
  // { muur: [x, y, x, y, ...], poort: [x, y] }. Dit is wat er bewaard wordt.
  function eigenBouwwerken() {
    const lijst = {};
    for (let i = 0; i < kaart.eigenaar.length; i++) {
      if (kaart.eigenaar[i] !== SPELER) continue;
      const werk = werkBij(i);
      if (!werk) continue;
      (lijst[werk.sleutel] = lijst[werk.sleutel] || []).push(i % B, Math.floor(i / B));
    }
    for (let i = 0; i < kaart.val.length; i++) {
      if (!kaart.val[i] || kaart.valVan[i] !== SPELER) continue;
      const werk = valWerk(i);
      if (werk) (lijst[werk.sleutel] = lijst[werk.sleutel] || []).push(i % B, Math.floor(i / B));
    }
    // 0.209.0: onderdelen op muren, poorten en torens, als laatste (bij terugzetten staat de ondergrond er dan al).
    for (let i = 0; i < kaart.opbouw.length; i++) {
      if (!kaart.opbouw[i] || kaart.opbouwVan[i] !== SPELER) continue;
      const werk = Object.values(bouwwerken).find((w) => isOp(w) && w.soort === kaart.opbouw[i]);
      if (werk) (lijst[werk.sleutel] = lijst[werk.sleutel] || []).push(i % B, Math.floor(i / B));
    }
    // 0.205.0: grachten van de Moat Digger: [x, y, stand, ...] (1 droog, 2 water, 3 dam).
    const gracht = [];
    for (let i = 0; i < kaart.greppel.length; i++) if (kaart.greppel[i] && kaart.greppelVan[i] === SPELER) gracht.push(i % B, Math.floor(i / B), kaart.greppel[i]);
    if (gracht.length) lijst._gracht = gracht;
    if (decorWeg.size) lijst._gesloopt = [...decorWeg.keys()].flatMap((i) => [i % B, Math.floor(i / B)]);
    return lijst;
  }

  // Zet een bewaard kasteel terug op de kaart, zonder te betalen. Wat
  // niet (meer) past wordt overgeslagen. Geeft terug hoeveel bouwwerken
  // er teruggezet zijn.
  function zetTerug(lijst) {
    let aantal = 0;
    if (!lijst || typeof lijst !== 'object') return 0;
    // Eerst het gesloopte decor weer weg, zodat wat je op die plek bouwde terug kan.
    if (Array.isArray(lijst._gesloopt)) {
      const weg = new Set();
      for (let k = 0; k + 1 < lijst._gesloopt.length; k += 2) {
        const [x, y] = [lijst._gesloopt[k], lijst._gesloopt[k + 1]];
        if (!Number.isInteger(x) || !Number.isInteger(y) || !binnenKaart(kaart, x, y)) continue;
        const i = y * B + x;
        if (kaart.eigenaar[i] !== 0 || !DECOR_SLOOPBAAR.has(kaart.object[i])) continue;
        decorWeg.set(i, kaart.object[i]);
        kaart.object[i] = OBJECT.GEEN;
        weg.add(i);
      }
      if (weg.size) naVerandering(weg);
    }
    if (Array.isArray(lijst._gracht)) {
      const nat = new Set();
      for (let k = 0; k + 2 < lijst._gracht.length; k += 3) {
        const [x, y, stand] = [lijst._gracht[k], lijst._gracht[k + 1], lijst._gracht[k + 2]];
        if (!Number.isInteger(x) || !Number.isInteger(y) || !binnenKaart(kaart, x, y) || ![1, 2, 3].includes(stand)) continue;
        const i = y * B + x;
        if (kaart.object[i] !== OBJECT.GEEN || kaart.grond[i] === GROND.WATER || kaart.greppel[i]) continue;
        kaart.greppel[i] = stand;
        kaart.greppelVan[i] = SPELER;
        if (stand === 2) { kaart.grondVoor[i] = kaart.grond[i] + 1; kaart.grond[i] = GROND.WATER; }
        nat.add(i);
      }
      if (nat.size) naVerandering(nat);
    }
    const opLijst = [];
    for (const [sleutel, plekken] of Object.entries(lijst)) {
      const werk = Object.prototype.hasOwnProperty.call(bouwwerken, sleutel) ? bouwwerken[sleutel] : null;
      if (!werk || !Array.isArray(plekken)) continue;
      if (isOp(werk)) { opLijst.push([werk, plekken]); continue; }
      const vakken = new Set();
      for (let k = 0; k + 1 < plekken.length; k += 2) {
        const x = plekken[k];
        const y = plekken[k + 1];
        if (!Number.isInteger(x) || !Number.isInteger(y) || !binnenKaart(kaart, x, y)) continue;
        const i = y * B + x;
        if (kaart.grond[i] === GROND.WATER || kaart.object[i] !== OBJECT.GEEN) continue;
        if (isVal(werk) && kaart.val[i]) continue;
        vakken.add(i);
      }
      if (vakken.size) zetNeer(werk, vakken, false);
      aantal += vakken.size;
    }
    // 0.209.0: de onderdelen op muren, poorten en torens, nu de ondergrond er staat.
    for (const [werk, plekken] of opLijst) {
      const vakken = new Set();
      const onder = werk.wordtSoort !== undefined ? werk.wordtSoort : werk.basisSoort;
      for (let k = 0; k + 1 < plekken.length; k += 2) {
        const x = plekken[k], y = plekken[k + 1];
        if (!Number.isInteger(x) || !Number.isInteger(y) || !binnenKaart(kaart, x, y)) continue;
        const i = y * B + x;
        if (kaart.object[i] !== onder || kaart.eigenaar[i] !== SPELER || kaart.opbouw[i]) continue;
        if (werk.max && vakken.size + telEigen(werk) >= werk.max) break;
        vakken.add(i);
      }
      if (vakken.size) { for (const i of vakken) { kaart.opbouw[i] = werk.soort; kaart.opbouwVan[i] = SPELER; } aantal += vakken.size; }
    }
    return aantal;
  }

  // Breekt alles af wat de speler heeft gebouwd, zonder iets terug te
  // geven. Voor opnieuw beginnen.
  function sloopAlles() {
    const vakken = new Set();
    for (let i = 0; i < kaart.opbouw.length; i++) if (kaart.opbouwVan[i] === SPELER) { kaart.opbouw[i] = 0; kaart.opbouwVan[i] = 0; }
    for (let i = 0; i < kaart.val.length; i++) if (kaart.valVan[i] === SPELER) { kaart.val[i] = 0; kaart.valVan[i] = 0; kaart.valZien[i] = 0; vakken.add(i); }
    for (let i = 0; i < kaart.greppel.length; i++) {
      if (!kaart.greppel[i] || kaart.greppelVan[i] !== SPELER) continue;
      if (kaart.greppel[i] === 2 && kaart.grondVoor[i]) kaart.grond[i] = kaart.grondVoor[i] - 1;
      kaart.greppel[i] = 0; kaart.greppelVan[i] = 0; kaart.grondVoor[i] = 0;
      vakken.add(i);
    }
    for (let i = 0; i < kaart.eigenaar.length; i++) {
      if (kaart.eigenaar[i] !== SPELER) continue;
      const werk = werkBij(i);
      if (werk && werk.werker) economie.werkplaatsWeg(i);
      kaart.object[i] = OBJECT.GEEN;
      kaart.eigenaar[i] = 0;
      kaart.stijl[i] = 0;
      vakken.add(i);
    }
    // Het gesloopte decor komt terug (net als de bomen bij Start over).
    for (const [i, soort] of decorWeg) {
      if (kaart.object[i] !== OBJECT.GEEN) continue;
      kaart.object[i] = soort;
      vakken.add(i);
    }
    decorWeg.clear();
    if (vakken.size) naVerandering(vakken);
    return vakken.size;
  }

  // Het bouwwerk van de speler op deze tegel, of null.
  const werkOp = (x, y) => (isVanSpeler(x, y) ? werkBij(y * B + x) || null : isEigenVal(x, y) ? valWerk(y * B + x) : null);

  // Een vast bouwwerk van de speler dat niet in het bouwmenu zit (de hut van
  // Gesina): neerzetten zonder te betalen, en niet te slopen.
  function zetVast(vak, object) {
    kaart.object[vak] = object;
    kaart.eigenaar[vak] = SPELER;
    beschermd.add(vak);
    naVerandering(new Set([vak]));
  }
  return { waaromNiet, lijn, plaats, sloop, verwoest, isVanSpeler, magSlopen, isEigenDecor, werkOp, eigenBouwwerken, zetTerug, sloopAlles, zetVast };
}
