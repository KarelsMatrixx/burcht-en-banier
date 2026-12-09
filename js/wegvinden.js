// WEGVINDEN: zoekt de kortste route over de kaart, om water, bomen en
// rotsen heen. De methode heet A* ("A ster") en is de standaard hiervoor.
//
// Twee dingen houden dit snel:
//   1. Het geheugen voor een zoektocht wordt hergebruikt.
//   2. Vooraf wordt bepaald welke stukken kaart aan elkaar vastzitten.
//      Ligt het doel in een ander stuk, dan zoeken we niet eens.
//
// Later komen hier muren, trappen, ladders en belegeringstorens bij.
// Na elke verandering aan de kaart moet herbereken() worden aangeroepen.

import { GROND, OBJECT } from './kaart.js';

export const BREEK = 2;   // zie hieronder bij "beeld"
// Te hoog voor een poort (belegeringstoren): beeld + HOOG is hetzelfde beeld, maar poorten zijn dan dicht.
export const HOOG = 3;

const SCHUIN = Math.SQRT2;
const TRAP = 2;           // de muur op of af kost zoveel als twee tegels lopen
// De acht richtingen: eerst recht, dan schuin.
const RX = [1, -1, 0, 0, 1, 1, -1, -1];
const RY = [0, 0, 1, -1, 1, -1, 1, -1];

export function maakWegvinder(kaart) {
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const N = B * H;

  // Elk team heeft zijn eigen beeld van de kaart: door je eigen poort kun
  // je lopen, door die van een ander niet. Team 0 is de speler, team 1 de
  // vijand. Beeld 2 (BREEK) is de kaart zoals de vijand hem ziet als hij
  // door de bouwwerken van de speler heen zou breken: zo vindt hij de plek
  // waar hij moet beuken als je burcht helemaal is ommuurd.
  const BEELDEN = 6;   // 0 speler, 1 vijand, 2 breek, 3 tot 5 dezelfde drie voor wie te hoog is voor een poort
  const vrijVan = Array.from({ length: BEELDEN }, () => new Uint8Array(N));       // 1 = hier kun je lopen
  const gebiedVan = Array.from({ length: BEELDEN }, () => new Int32Array(N));     // nummer van het aaneengesloten stuk, 0 = geen
  const grootsteVan = new Array(BEELDEN).fill(0);
  // De muur als tweede verdieping, per team. Over je eigen muren, torens
  // en poorten kun je lopen; omhoog en omlaag gaat via een toren, een
  // wachttoren of een poort (daar zit een trap in).
  const muurVan = [new Uint8Array(N), new Uint8Array(N)];       // 1 = hier kun je over de muur lopen
  const opgangVan = [new Uint8Array(N), new Uint8Array(N)];     // 1 = hier kun je de muur op en af
  const opgangen = [0, 0];
  // Ladders: een team kan een ladder tegen een muur van de ander zetten.
  // Daar kan dat team de muur op en aan beide kanten weer af, en over het
  // stuk muur van de ander dat eraan vastzit lopen.
  const ladderVan = [new Uint8Array(N), new Uint8Array(N)];
  // Tunnels (0.178.0, held Hugo): een derde laag, onder de grond. Knoop 2N + vak is dat vak onder de grond.
  // Je komt er alleen in en uit bij een gat (begin of eind van een tunnel) en loopt onder de grond
  // alleen langs de tunnellijn. Wie boven over dezelfde vakken loopt, merkt er niets van.
  const N2 = N * 2;
  const tunnelLijnen = [[], []];                        // per team: lijsten vakken, van gat tot gat
  const onderBuren = [new Map(), new Map()];             // vak -> buurvakken langs een tunnel
  const gatVan = [new Uint8Array(N), new Uint8Array(N)]; // 1 = hier is een gat: van de grond naar beneden en terug
  const gatLink = [new Map(), new Map()];                // gat -> de andere gaten van dezelfde tunnel (voor de stukken kaart)
  function bouwTunnels(team) {
    const buren = onderBuren[team];
    buren.clear();
    gatVan[team].fill(0);
    gatLink[team].clear();
    const voeg = (a, b) => { if (!buren.has(a)) buren.set(a, []); if (!buren.get(a).includes(b)) buren.get(a).push(b); };
    for (const lijn of tunnelLijnen[team]) {
      if (lijn.length === 1 && !buren.has(lijn[0])) buren.set(lijn[0], []);
      for (let k = 1; k < lijn.length; k++) { voeg(lijn[k - 1], lijn[k]); voeg(lijn[k], lijn[k - 1]); }
      const a = lijn[0];
      const z = lijn[lijn.length - 1];
      gatVan[team][a] = 1;
      gatVan[team][z] = 1;
      for (const [p, q] of [[a, z], [z, a]]) { if (!gatLink[team].has(p)) gatLink[team].set(p, []); gatLink[team].get(p).push(q); }
    }
  }
  let vrij = vrijVan[0];        // het beeld van het team waar we nu voor rekenen
  let gebied = gebiedVan[0];
  let grootsteGebied = 0;
  const kiesTeam = (team) => {
    vrij = vrijVan[team];
    gebied = gebiedVan[team];
    grootsteGebied = grootsteVan[team];
  };

  // Geheugen voor een zoektocht, steeds hergebruikt. Twee keer zo groot als
  // de kaart: vak + N is hetzelfde vak een verdieping hoger, op de muur.
  // Drie keer: vak + 2N is datzelfde vak onder de grond, in een tunnel.
  const kosten = new Float32Array(N * 3);
  const vorige = new Int32Array(N * 3);
  const gezien = new Uint32Array(N * 3);   // in welke zoektocht is dit vak aangeraakt
  const klaar = new Uint32Array(N * 3);    // in welke zoektocht is dit vak afgehandeld
  let zoektocht = 0;

  // Een "hoop": geeft steeds snel het vak met de laagste verwachte kosten.
  const hoopVak = new Int32Array(N * 16);
  const hoopSleutel = new Float32Array(N * 16);
  let hoopAantal = 0;

  function duw(vak, sleutel) {
    let i = hoopAantal++;
    while (i > 0) {
      const ouder = (i - 1) >> 1;
      if (hoopSleutel[ouder] <= sleutel) break;
      hoopVak[i] = hoopVak[ouder];
      hoopSleutel[i] = hoopSleutel[ouder];
      i = ouder;
    }
    hoopVak[i] = vak;
    hoopSleutel[i] = sleutel;
  }

  function pak() {
    const bovenste = hoopVak[0];
    hoopAantal--;
    const vak = hoopVak[hoopAantal];
    const sleutel = hoopSleutel[hoopAantal];
    let i = 0;
    for (;;) {
      let kind = 2 * i + 1;
      if (kind >= hoopAantal) break;
      if (kind + 1 < hoopAantal && hoopSleutel[kind + 1] < hoopSleutel[kind]) kind++;
      if (hoopSleutel[kind] >= sleutel) break;
      hoopVak[i] = hoopVak[kind];
      hoopSleutel[i] = hoopSleutel[kind];
      i = kind;
    }
    hoopVak[i] = vak;
    hoopSleutel[i] = sleutel;
    return bovenste;
  }

  // Schatting van de resterende afstand, als er niets in de weg stond.
  function schat(x, y, dx, dy) {
    const ax = Math.abs(x - dx);
    const ay = Math.abs(y - dy);
    return ax + ay + (SCHUIN - 2) * Math.min(ax, ay);
  }

  const dicht = new Set();   // poorten die de speler heeft dichtgedaan: niemand kan erdoor of erop, ook jouw soldaten niet
  // Bepaalt opnieuw waar je kunt lopen en welke stukken aan elkaar zitten,
  // voor elk team apart.
  function herbereken() {
    for (let beeld = 0; beeld < BEELDEN; beeld++) herberekenVoor(beeld);
    for (let team = 0; team < 2; team++) {
      let aantal = 0;
      const ander = team === 0 ? 2 : 1;
      const stapel = [];
      for (let i = 0; i < N; i++) {
        const soort = kaart.object[i];
        // 0.176.0: eigenaar 3 is een bondgenoot van de speler (samen Endless): zijn muren en poorten zijn ook van team 0.
        const eigen = kaart.eigenaar[i] === team + 1 || (team === 0 && kaart.eigenaar[i] === 3);
        // Het hoofdkasteel kun je ook op: elke tegel van de burcht is een trap (maximaal 5 man, zie leger.js).
        const ix = i % B;
        const iy = (i - ix) / B;
        const eigenKasteel = soort === OBJECT.BURCHT && Math.max(Math.abs(ix - kaart.start[team].x), Math.abs(iy - kaart.start[team].y)) <= 1;
        // Ook het hoofdkasteel van rood kun je op (via zijn deur): daar zit zijn koning als hij onraad voelt.
        const roodKasteel = team === 0 && soort === OBJECT.BURCHT && Math.max(Math.abs(ix - kaart.start[1].x), Math.abs(iy - kaart.start[1].y)) <= 1;
        // Het hoofdkasteel van de speler kan rood ook op (via de deur): daar kan hij je koning vermoorden.
        const spelerKasteel = team === 1 && soort === OBJECT.BURCHT && Math.max(Math.abs(ix - kaart.start[0].x), Math.abs(iy - kaart.start[0].y)) <= 1;
        // Naar boven alleen via een poort die open is (naar Karel). Torens en muren loop je op, maar je klimt er niet op.
        const trap = (soort === OBJECT.POORT && !dicht.has(i)) || eigenKasteel;
        muurVan[team][i] = (eigen && (trap || soort === OBJECT.MUUR || soort === OBJECT.TOREN || soort === OBJECT.WACHTTOREN || soort === OBJECT.MOORDGATENTOREN || soort === OBJECT.POORT)) || eigenKasteel || roodKasteel || spelerKasteel ? 1 : 0;
        // Op het hoofdkasteel kom je alleen via de deur: de tegel midden aan de rechterkant (x + 1).
        const kasteelDeur = (eigenKasteel && ix === kaart.start[team].x + 1 && iy === kaart.start[team].y)
          || (roodKasteel && ix === kaart.start[1].x + 1 && iy === kaart.start[1].y)
          || (spelerKasteel && ix === kaart.start[0].x + 1 && iy === kaart.start[0].y);
        opgangVan[team][i] = (eigen && trap && soort !== OBJECT.BURCHT) || kasteelDeur ? 1 : 0;
        // Een ladder staat alleen zolang de muur van de ander er nog staat.
        if (ladderVan[team][i] && !(kaart.object[i] === OBJECT.MUUR && kaart.eigenaar[i] === ander)) ladderVan[team][i] = 0;
        if (ladderVan[team][i]) {
          muurVan[team][i] = 1;
          opgangVan[team][i] = 1;
          stapel.push(i);
        }
        aantal += opgangVan[team][i];
      }
      // Vanaf een ladder kun je over de muur van de ander lopen, zover die doorloopt.
      while (stapel.length) {
        const vak = stapel.pop();
        const x = vak % B;
        const y = (vak - x) / B;
        for (let r = 0; r < 4; r++) {
          const nx = x + RX[r];
          const ny = y + RY[r];
          if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
          const buur = ny * B + nx;
          if (muurVan[team][buur] || kaart.eigenaar[buur] !== ander) continue;
          const soort = kaart.object[buur];
          if (soort !== OBJECT.MUUR && soort !== OBJECT.TOREN && soort !== OBJECT.WACHTTOREN && soort !== OBJECT.MOORDGATENTOREN && soort !== OBJECT.POORT) continue;
          muurVan[team][buur] = 1;
          stapel.push(buur);
        }
      }
      opgangen[team] = aantal;
    }
  }

  let poortenOpen = false;   // proloog: de poort van de speler staat open voor rood
  function herberekenVoor(beeld) {
    kiesTeam(beeld);
    const hoog = beeld >= HOOG;
    const basis = hoog ? beeld - HOOG : beeld;
    const team = basis === BREEK ? 1 : basis;
    for (let i = 0; i < N; i++) {
      const land = kaart.grond[i] !== GROND.WATER || !!(kaart.ijs && kaart.ijs[i]);   // bevroren meer (level 9): begaanbaar
      // Een poort die open staat is een doorgang, ook voor de vijand: doe je hem niet dicht, dan lopen
      // de soldaten van rood er gewoon doorheen. Een poort die dicht is (dicht) is een muur, voor iedereen.
      // De poorten van rood zelf zijn voor jou geen doorgang.
      // (poortenOpen: in de proloog staat jouw poort vast open voor rood.)
      const eigenPoort = !hoog && kaart.object[i] === OBJECT.POORT && !dicht.has(i) && (kaart.eigenaar[i] === team + 1 || (team === 1 && kaart.eigenaar[i] === 1) || (kaart.duel && team === 0 && kaart.eigenaar[i] === 2));   // E3: in een duel geldt dat ook voor de open poort van de gast
      // Wat de speler heeft gebouwd, kan de vijand kapotmaken.
      const breekbaar = basis === BREEK && kaart.eigenaar[i] === 1 && !(hoog && kaart.object[i] === OBJECT.POORT);
      vrij[i] = (land && !(kaart.klif && kaart.klif[i]) && (kaart.object[i] === OBJECT.GEEN || kaart.object[i] === OBJECT.BOOM || eigenPoort || breekbaar)) ? 1 : 0;
    }
    gebied.fill(0);
    const stapel = new Int32Array(N);
    let nummer = 0;
    let grootste = 0;
    // Een tunnel (0.178.0) verbindt zijn gaten: wat aan de ene kant ligt, hoort bij hetzelfde stuk als de andere kant.
    const links = !hoog && basis !== BREEK && gatLink[team].size ? gatLink[team] : null;
    for (let begin = 0; begin < N; begin++) {
      if (!vrij[begin] || gebied[begin]) continue;
      nummer++;
      let aantal = 0;
      let top = 0;
      stapel[top++] = begin;
      gebied[begin] = nummer;
      while (top > 0) {
        const vak = stapel[--top];
        aantal++;
        const x = vak % B;
        const y = (vak - x) / B;
        for (let r = 0; r < 4; r++) {
          const nx = x + RX[r];
          const ny = y + RY[r];
          if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
          const buur = ny * B + nx;
          if (vrij[buur] && !gebied[buur]) {
            gebied[buur] = nummer;
            stapel[top++] = buur;
          }
        }
        if (links && links.has(vak)) for (const ander of links.get(vak)) if (vrij[ander] && !gebied[ander]) { gebied[ander] = nummer; stapel[top++] = ander; }
      }
      if (aantal > grootste) {
        grootste = aantal;
        grootsteVan[beeld] = nummer;
      }
    }
  }

  // Geeft de route als lijst vakken (zonder het startvak, met het doel),
  // of null als er geen route bestaat.
  // onder: hij staat nu onder de grond, in een tunnel (0.178.0). Een knoop 2N + vak in de route is onder de grond.
  function zoekPad(sx, sy, dx, dy, team = 0, onder = false) {
    kiesTeam(team);
    const tt = team === 0 || team === 1 ? team : -1;
    const buren = tt >= 0 && onderBuren[tt].size ? onderBuren[tt] : null;
    const gat = buren ? gatVan[tt] : null;
    let start = sy * B + sx;
    if (onder && buren && buren.has(start)) start += N2; else onder = false;
    const doel = dy * B + dx;
    if ((!onder && !vrij[start]) || !vrij[doel] || (!onder && gebied[start] !== gebied[doel])) return null;
    if (start === doel) return [];

    zoektocht++;
    hoopAantal = 0;
    kosten[start] = 0;
    gezien[start] = zoektocht;
    duw(start, schat(sx, sy, dx, dy));
    const ga = (naar, nieuw, nx, ny, van) => {
      if (klaar[naar] === zoektocht) return;
      if (gezien[naar] !== zoektocht || nieuw < kosten[naar]) {
        gezien[naar] = zoektocht;
        kosten[naar] = nieuw;
        vorige[naar] = van;
        duw(naar, nieuw + schat(nx, ny, dx, dy));
      }
    };
    let gevonden = false;
    // Level 9: rood kent zijn meer en blijft op de bruggen. Het ijs telt voor hem zwaar; alleen als er
    // echt geen andere weg is, gaat hij eroverheen.
    const ijsZwaar = kaart.ijs && team % HOOG !== 0 ? kaart.ijs : null;

    while (hoopAantal > 0) {
      const vak = pak();
      if (vak === doel) { gevonden = true; break; }
      if (klaar[vak] === zoektocht) continue;
      klaar[vak] = zoektocht;
      const totHier = kosten[vak];
      // Onder de grond: alleen langs de tunnel, en bij een gat weer naar boven.
      if (vak >= N2) {
        const v = vak - N2;
        for (const b of buren.get(v) || []) ga(N2 + b, totHier + 1, b % B, Math.floor(b / B), vak);
        if (gat[v] && vrij[v]) ga(v, totHier + 0.5, v % B, Math.floor(v / B), vak);
        continue;
      }
      const x = vak % B;
      const y = (vak - x) / B;
      if (gat && gat[vak]) ga(N2 + vak, totHier + 0.5, x, y, vak);   // het gat in

      for (let r = 0; r < 8; r++) {
        const nx = x + RX[r];
        const ny = y + RY[r];
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const buur = ny * B + nx;
        if (!vrij[buur] || klaar[buur] === zoektocht) continue;
        // Niet schuin langs de hoek van een obstakel snijden.
        if (r >= 4 && (!vrij[y * B + nx] || !vrij[ny * B + x])) continue;
        const nieuw = totHier + (r >= 4 ? SCHUIN : 1) * (ijsZwaar && ijsZwaar[buur] ? 8 : 1);
        if (gezien[buur] !== zoektocht || nieuw < kosten[buur]) {
          gezien[buur] = zoektocht;
          kosten[buur] = nieuw;
          vorige[buur] = vak;
          duw(buur, nieuw + schat(nx, ny, dx, dy));
        }
      }
    }

    if (!gevonden) return null;
    const pad = [];
    for (let vak = doel; vak !== start; vak = vorige[vak]) pad.push(vak);
    pad.reverse();
    return pad;
  }

  // De route voor wie ook over de muur kan (de soldaten van de speler).
  // van en naar zijn knopen: een vak op de grond, of vak + N voor datzelfde
  // vak boven op de muur. Geeft de route als lijst knopen (zonder het
  // begin, met het doel), of null als er geen route is.
  function zoekPadLagen(van, naar, team = 0) {
    kiesTeam(team);
    // Wie te hoog is voor een poort klimt ook niet: alleen de grond.
    if (team >= HOOG) {
      if (van >= N || naar >= N) return null;
      return zoekPad(van % B, Math.floor(van / B), naar % B, Math.floor(naar / B), team);
    }
    const muur = muurVan[team];
    const opgang = opgangVan[team];
    const tt = team === 0 || team === 1 ? team : -1;
    const buren = tt >= 0 && onderBuren[tt].size ? onderBuren[tt] : null;
    const gat = buren ? gatVan[tt] : null;
    const kan = (knoop) => (knoop >= N2 ? !!buren && buren.has(knoop - N2) : knoop >= N ? muur[knoop - N] === 1 : vrij[knoop] === 1);
    if (van < 0 || naar < 0 || van >= N * 3 || naar >= N * 2 || !kan(van) || !kan(naar)) return null;
    if (van === naar) return [];
    // Zonder een enkele trap is het de gewone zoektocht over de grond (of door een tunnel).
    if (!opgangen[team]) {
      if ((van >= N && van < N2) || naar >= N) return null;
      const v = van % N;
      return zoekPad(v % B, Math.floor(v / B), naar % B, Math.floor(naar / B), team, van >= N2);
    }
    const doelVak = naar % N;
    const dx = doelVak % B;
    const dy = (doelVak - dx) / B;
    const beginVak = van % N;

    zoektocht++;
    hoopAantal = 0;
    kosten[van] = 0;
    gezien[van] = zoektocht;
    duw(van, schat(beginVak % B, Math.floor(beginVak / B), dx, dy));
    let gevonden = false;

    while (hoopAantal > 0) {
      const knoop = pak();
      if (knoop === naar) {
        gevonden = true;
        break;
      }
      if (klaar[knoop] === zoektocht) continue;
      klaar[knoop] = zoektocht;
      const totHier = kosten[knoop];
      // Onder de grond (0.178.0): alleen langs de tunnel, en bij een gat weer naar boven.
      if (knoop >= N2) {
        const v = knoop - N2;
        const extra = [];
        for (const b of buren.get(v) || []) extra.push([N2 + b, 1]);
        if (gat[v] && vrij[v]) extra.push([v, 0.5]);
        for (const [naarKnoop, prijs] of extra) {
          if (klaar[naarKnoop] === zoektocht) continue;
          const nieuw = totHier + prijs;
          if (gezien[naarKnoop] !== zoektocht || nieuw < kosten[naarKnoop]) {
            gezien[naarKnoop] = zoektocht;
            kosten[naarKnoop] = nieuw;
            vorige[naarKnoop] = knoop;
            const w = naarKnoop % N;
            duw(naarKnoop, nieuw + schat(w % B, Math.floor(w / B), dx, dy));
          }
        }
        continue;
      }
      const boven = knoop >= N;
      const vak = boven ? knoop - N : knoop;
      const x = vak % B;
      const y = (vak - x) / B;
      if (!boven && gat && gat[vak]) {
        const naarKnoop = N2 + vak;
        const nieuw = totHier + 0.5;
        if (klaar[naarKnoop] !== zoektocht && (gezien[naarKnoop] !== zoektocht || nieuw < kosten[naarKnoop])) {
          gezien[naarKnoop] = zoektocht;
          kosten[naarKnoop] = nieuw;
          vorige[naarKnoop] = knoop;
          duw(naarKnoop, nieuw + schat(x, y, dx, dy));
        }
      }

      for (let r = 0; r < 8; r++) {
        const nx = x + RX[r];
        const ny = y + RY[r];
        if (nx < 0 || ny < 0 || nx >= B || ny >= H) continue;
        const buur = ny * B + nx;
        // Hooguit twee mogelijkheden per buur: op dezelfde verdieping verder, of de trap.
        let doel1 = -1;
        let prijs1 = 0;
        let doel2 = -1;
        if (!boven) {
          if (vrij[buur] && !(r >= 4 && (!vrij[y * B + nx] || !vrij[ny * B + x]))) {
            doel1 = buur;
            prijs1 = r >= 4 ? SCHUIN : 1;
          }
          if (r < 4 && opgang[buur]) doel2 = N + buur;       // de trap op
        } else if (r < 4) {
          if (muur[buur]) {
            doel1 = N + buur;
            prijs1 = 1;
          }
          if (opgang[vak] && vrij[buur]) doel2 = buur;        // de trap af
        }
        for (let keer = 0; keer < 2; keer++) {
          const naarKnoop = keer ? doel2 : doel1;
          if (naarKnoop < 0 || klaar[naarKnoop] === zoektocht) continue;
          const nieuw = totHier + (keer ? TRAP : prijs1);
          if (gezien[naarKnoop] !== zoektocht || nieuw < kosten[naarKnoop]) {
            gezien[naarKnoop] = zoektocht;
            kosten[naarKnoop] = nieuw;
            vorige[naarKnoop] = knoop;
            duw(naarKnoop, nieuw + schat(nx, ny, dx, dy));
          }
        }
      }
    }
    if (!gevonden) return null;
    const pad = [];
    for (let knoop = naar; knoop !== van; knoop = vorige[knoop]) pad.push(knoop);
    pad.reverse();
    return pad;
  }

  // Een willekeurig vak waar dit team kan lopen, in het grootste stuk kaart.
  // Met midden en straal zoekt hij alleen in de buurt van dat punt.
  function willekeurigVak(toeval, midden, straal, team = 0) {
    kiesTeam(team);
    for (let poging = 0; poging < 200; poging++) {
      let x;
      let y;
      if (midden) {
        x = Math.round(midden.x + (toeval() * 2 - 1) * straal);
        y = Math.round(midden.y + (toeval() * 2 - 1) * straal);
        if (x < 0 || y < 0 || x >= B || y >= H) continue;
      } else {
        x = Math.floor(toeval() * B);
        y = Math.floor(toeval() * H);
      }
      const vak = y * B + x;
      if (vrij[vak] && gebied[vak] === grootsteGebied) return vak;
    }
    return -1;
  }

  herbereken();
  return {
    herbereken,
    // Proloog: de poorten van de speler open voor rood. Daarna herbereken().
    zetPoortenOpen: (aan) => { poortenOpen = !!aan; if (aan) dicht.clear(); },
    poortenOpen: () => poortenOpen,
    // Een poort dicht of open (alle vakken van dezelfde poort). Daarna herbereken().
    zetPoortDicht: (vakken, aan) => { for (const v of vakken) { if (aan) dicht.add(v); else dicht.delete(v); } },
    isPoortDicht: (vak) => dicht.has(vak),
    dichtePoorten: () => [...dicht],
    zoekPad,
    willekeurigVak,
    isVrij: (x, y, team = 0) => x >= 0 && y >= 0 && x < B && y < H && vrijVan[team][y * B + x] === 1,
    zoekPadLagen,
    // Ligt dit vak in het grote open stuk (niet opgesloten achter muren en poorten)? Voor wie een poort ziet als dicht.
    inHetVeld: (vak, team = 0) => vak >= 0 && vak < N && vrijVan[team][vak] === 1 && gebiedVan[team][vak] === grootsteVan[team],
    // Kun je hier over de muur lopen, en kun je hier de muur op en af?
    isMuur: (x, y, team = 0) => x >= 0 && y >= 0 && x < B && y < H && muurVan[team][y * B + x] === 1,
    isOpgang: (x, y, team = 0) => x >= 0 && y >= 0 && x < B && y < H && opgangVan[team][y * B + x] === 1,
    aantalOpgangen: (team = 0) => opgangen[team],
    // Ladders: zet er een (of haal hem weg) en vraag waar ze staan.
    // Daarna herbereken() aanroepen.
    zetLadder: (vak, team, aan = true) => {
      if (vak >= 0 && vak < N) ladderVan[team][vak] = aan ? 1 : 0;
    },
    // Een tunnel van gat tot gat (of weer dicht). Daarna herbereken().
    zetTunnel: (vakken, team, aan = true) => {
      const lijnen = tunnelLijnen[team];
      const zelfde = (l) => l.length === vakken.length && l.every((v, k) => v === vakken[k]);
      const i = lijnen.findIndex(zelfde);
      if (aan && i < 0) lijnen.push(vakken.filter((v) => v >= 0 && v < N));
      if (!aan && i >= 0) lijnen.splice(i, 1);
      bouwTunnels(team);
    },
    isTunnel: (vak, team = 0) => vak >= 0 && vak < N && onderBuren[team].has(vak),
    isGat: (vak, team = 0) => vak >= 0 && vak < N && gatVan[team][vak] === 1,
    isLadder: (vak, team = 0) => vak >= 0 && vak < N && ladderVan[team][vak] === 1,
    ladders: (team = 0) => {
      const lijst = [];
      for (let i = 0; i < N; i++) if (ladderVan[team][i]) lijst.push(i);
      return lijst;
    },
    // Kun je van het ene vak naar het andere lopen? (Zonder de route te zoeken.)
    verbonden: (van, naar, team = 0) =>
      vrijVan[team][van] === 1 && vrijVan[team][naar] === 1 && gebiedVan[team][van] === gebiedVan[team][naar],
  };
}
