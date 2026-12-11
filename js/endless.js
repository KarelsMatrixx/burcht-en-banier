// ENDLESS (0.161.0): geen kasteel en geen koning van rood. Vanaf de randen van de kaart komen golven
// vijanden op je af, steeds groter en met steeds meer soorten. Valt jouw koning, dan is het voorbij; je
// record is het aantal golven dat je hebt verslagen. Elk slagveld heeft zijn eigen record.
//
// Opzet naar js/golven.js (level 8): een doel-module met start(), stap(dt), wis(), klaar() en stand().
// De getallen staan in data/endless.json (schattingen van Claude, afstelwerk na spelen).
//
// De stand staat in localStorage, zodat herladen verder telt. Was een golf onderweg, dan komt hij opnieuw.

import { endlessRecordZet, endlessRecords } from './modus.js';
import { geef } from './schatkist.js';
// 0.171.0: afstand met sqrt in plaats van Math.hypot: sqrt is in elke browser exact gelijk, hypot niet (lockstep online).
const vastHypot = (dx, dy) => Math.sqrt(dx * dx + dy * dy);

const SLEUTEL = 'burcht-banier.endless.stand';
const VIJAND = 1;

export function maakEndless({ slagveld, instellingen, kaart, strijd, wegvinder, toonTaak, toonMelding, kijkNaar }) {
  const d = instellingen;
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const jij = kaart.start[0];
  let s = { ...nieuw(), ...(lees() || {}) };
  let loopt = false;
  let kijk = 0;
  let golfMannen = [];   // de mannen van de golf die nu bezig is (niet bewaard)
  let laatsten = 0;      // seconden dat er nog hooguit drie mannen over zijn
  let zwaar = false;

  function nieuw() { return { tijd: 0, aftel: null, golfBezig: false, golven: 0, verslagen: 0, goud: 0, diamanten: 0, gemeld: {} }; }
  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL) || 'null'); } catch (e) { return null; } }
  function bewaar() { try { localStorage.setItem(SLEUTEL, JSON.stringify({ ...s, veld: slagveld.id })); } catch (e) { /* niet erg */ } }
  // Een bewaarde stand van een ander slagveld hoort hier niet.
  if (s.veld && s.veld !== slagveld.id) s = nieuw();
  const klok = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  // --- Waar ze vandaan komen: plekken langs de rand, die over land met jouw burcht verbonden zijn ------
  const thuisVak = (() => {
    for (let r = 2; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (wegvinder.isVrij(jij.x + dx, jij.y + dy, VIJAND)) return (jij.y + dy) * B + jij.x + dx;
    return -1;
  })();
  const plekken = [];
  {
    const kandidaten = [];
    const RAND = 3;
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < B - 1; x++) {
        if (x > RAND && y > RAND && x < B - 1 - RAND && y < H - 1 - RAND) continue;   // alleen vlak langs de rand
        if (!wegvinder.isVrij(x, y, VIJAND)) continue;
        if (thuisVak >= 0 && wegvinder.verbonden && !wegvinder.verbonden(y * B + x, thuisVak, VIJAND)) continue;
        // Liefst ver van jou: een golf die naast je burcht begint is geen golf.
        kandidaten.push({ x, y, d: vastHypot(x - jij.x, y - jij.y) });
      }
    }
    // De ver gelegen helft, daaruit zo gespreid mogelijk (elk volgend punt zo ver mogelijk van de vorige).
    kandidaten.sort((a, b) => b.d - a.d);
    const ver = kandidaten.slice(0, Math.max(8, Math.floor(kandidaten.length / 2)));
    if (ver.length) {
      plekken.push(ver[0]);
      while (plekken.length < Math.max(1, d.kanten || 4) && plekken.length < ver.length) {
        let beste = null; let besteD = -1;
        for (const k of ver) {
          const dichtst = Math.min(...plekken.map((p) => vastHypot(p.x - k.x, p.y - k.y)));
          if (dichtst > besteD) { besteD = dichtst; beste = k; }
        }
        if (!beste || besteD < 12) break;
        plekken.push(beste);
      }
    }
    // Een kaart zonder bereikbare rand: dan komen ze gewoon van ver weg op de kaart.
    if (!plekken.length) plekken.push({ x: Math.max(2, Math.min(B - 3, B - 1 - jij.x)), y: Math.max(2, Math.min(H - 3, H - 1 - jij.y)), d: 0 });
  }

  // --- Een golf --------------------------------------------------------------------------------
  // Golf 0 is de eerste. Elke zwaarElke golven is een zware golf.
  const isZwaar = (nr) => !!d.zwaarElke && (nr + 1) % d.zwaarElke === 0;
  function inhoudVan(nr) {
    let n = Math.min(d.max || 70, Math.round((d.begin || 6) + (d.erbij || 2) * nr));
    if (isZwaar(nr)) n = Math.round(n * (d.zwaarFactor || 1.5));
    const leger = {};
    for (const [k, w] of Object.entries(d.leger || { ridder: 1 })) {
      const aandeel = typeof w === 'number' ? w : w.aandeel;
      const vanaf = typeof w === 'number' ? 0 : w.vanaf || 0;
      if (nr >= vanaf && aandeel > 0) leger[k] = aandeel;
    }
    const som = Object.values(leger).reduce((a, b) => a + b, 0) || 1;
    const inhoud = {};
    let over = n;
    const soorten = Object.entries(leger);
    soorten.forEach(([k, a], i) => {
      const hier = i === soorten.length - 1 ? over : Math.round((n * a) / som);
      inhoud[k] = Math.max(0, Math.min(over, hier));
      over -= inhoud[k];
    });
    for (const [k, b] of Object.entries(d.belegering || {})) {
      if (nr < (b.vanaf || 0)) continue;
      const aantal = Math.min(b.max || 99, Math.round((b.begin || 1) + (b.erbij || 0) * (nr - (b.vanaf || 0))));
      if (aantal > 0) inhoud[k] = (inhoud[k] || 0) + aantal;
    }
    return inhoud;
  }
  const totaalVan = (inhoud) => Object.values(inhoud).reduce((a, b) => a + b, 0);

  function stuurGolf() {
    const nr = s.golven;   // 0 = de eerste
    const inhoud = inhoudVan(nr);
    const totaal = totaalVan(inhoud);
    // Hoe verder, hoe meer kanten tegelijk: golf 1 tot 4 een kant, dan om de plekkenPer golven een erbij.
    const kanten = Math.max(1, Math.min(plekken.length, 1 + Math.floor(nr / (d.plekkenPer || 4))));
    const delen = Array.from({ length: kanten }, () => ({}));
    let k = 0;
    for (const [soort, n] of Object.entries(inhoud)) for (let i = 0; i < n; i++) { const l = delen[k++ % kanten]; l[soort] = (l[soort] || 0) + 1; }
    const voor = new Set(strijd.alleVijanden());
    delen.forEach((deel, i) => {
      const plek = plekken[(nr + i) % plekken.length];
      strijd.stuurLeger(deel, i === 0, { rond: { x: plek.x, y: plek.y }, straal: 4, plan: true });
    });
    for (const e of strijd.alleVijanden()) if (!voor.has(e)) golfMannen.push(e);
    zwaar = isZwaar(nr);
    s.golven++;
    s.golfBezig = golfMannen.length > 0;
    s.aftel = d.tussen || 75;
    bewaar();
    toonMelding(`${zwaar ? 'A heavy wave! ' : ''}Wave ${s.golven}: ${totaal} enemies are coming${kanten > 1 ? ` from ${kanten} sides` : ''}.`);
  }

  const eersteAftel = () => d.eerste || 150;
  if (s.aftel === null || s.aftel === undefined) s.aftel = eersteAftel();
  const mannenOver = () => {
    const levend = new Set(strijd.alleVijanden());
    golfMannen = golfMannen.filter((e) => !e.dood && e.leven > 0 && levend.has(e));
    return golfMannen.length;
  };
  const record = () => endlessRecords()[slagveld.id] || 0;

  function golfVoorbij() {
    s.golfBezig = false;
    s.verslagen = Math.max(s.verslagen, s.golven);
    const nieuwRecord = endlessRecordZet(slagveld.id, s.verslagen);
    // Beloning voor de Store (schatkist.js): goud per golf, een diamant bij een nieuw record op een veelvoud van tien.
    const bel = d.beloning || {};
    const goud = bel.goudPerGolf || 0;
    const diamant = nieuwRecord && bel.diamantElkeGolven && s.verslagen % bel.diamantElkeGolven === 0 ? 1 : 0;
    if (goud || diamant) { geef({ goud, diamanten: diamant }); s.goud += goud; s.diamanten += diamant; }
    bewaar();
    toonMelding(`Wave ${s.golven} is beaten. +${goud} Crowns${diamant ? ' and 1 diamond for your new record' : ''}.${nieuwRecord && s.verslagen > 1 && !diamant ? ' New record!' : ''} The next wave comes in ${klok(s.aftel)}.`);
  }

  return {
    start() {
      loopt = true;
      // Was een golf bezig toen je herlaadde, dan kennen we de mannen niet meer: die golf telt als gehaald.
      if (s.golfBezig) { s.golfBezig = false; s.verslagen = Math.max(s.verslagen, s.golven); endlessRecordZet(slagveld.id, s.verslagen); s.aftel = Math.min(s.aftel, d.tussen || 75); }
      if (!s.gemeld.begin) {
        s.gemeld.begin = true;
        toonMelding(`Endless: enemy waves come from the edge of the map and keep growing. The first wave comes in ${klok(s.aftel)}. Build your defences!`);
        bewaar();
      }
    },
    stap(dt) {
      if (!loopt) return;
      if (strijd.uitslag()) return;
      s.tijd += dt;
      if (!s.golfBezig) s.aftel -= dt;
      kijk += dt;
      if (kijk < 0.5) return;
      kijk = 0;
      // Een laatste man die nergens heen gaat houdt de golf niet eeuwig open: 60 seconden lang hooguit drie over.
      const nog = mannenOver();
      if (s.golfBezig && nog > 0 && nog <= 3) {
        laatsten += 0.5;
        if (laatsten >= 60) {
          for (const e of golfMannen) { e.leven = 0; e.dood = true; if (strijd.rook) strijd.rook(e.x, e.y); }
          golfMannen = [];
          laatsten = 0;
          toonMelding('The last attackers lose heart and flee.');
        }
      } else laatsten = 0;
      if (s.golfBezig && mannenOver() === 0) golfVoorbij();
      if (!s.golfBezig && s.aftel <= 0) stuurGolf();
      if (!s.gemeld.waarschuw && s.golven === 0 && s.aftel < 30) { s.gemeld.waarschuw = true; toonMelding('The first wave is almost here. Man your walls!'); }
      toonTaak(`Endless: wave ${s.golven}${s.golfBezig ? `, ${mannenOver()} enemies left` : `, next in ${klok(Math.max(0, s.aftel))}`}. Record: ${Math.max(record(), s.verslagen)}.`, { blijf: true });
      if (Math.round(s.tijd) % 5 === 0) bewaar();
    },
    wis() {
      s = nieuw();
      s.aftel = eersteAftel();
      golfMannen = [];
      laatsten = 0;
      try { localStorage.removeItem(SLEUTEL); } catch (e) { /* niet erg */ }
      if (loopt) { loopt = false; this.start(); }
    },
    omschrijving: () => 'Your goal: hold out as long as you can. Enemy waves come from the edge of the map and grow every time. If your king falls, it is over. Your record is the number of waves you beat.',
    klaar() { try { localStorage.removeItem(SLEUTEL); } catch (e) { /* niet erg */ } },
    stand: () => ({ ...s, onderweg: 0, mannenOver: mannenOver(), plekken: plekken.length, record: record(), zwaar }),
    volgende: () => (s.golfBezig ? Infinity : s.aftel),
    mannenOver,
    plekken: () => plekken.map((p) => ({ x: p.x, y: p.y })),
    inhoudVan,                                          // voor de tests
    zetTijd(t) { s.tijd = t; s.aftel = 0; s.golfBezig = false; golfMannen = []; },   // voor tests: de volgende golf komt nu
    golfMannen: () => golfMannen,                       // voor de tests
  };
}
