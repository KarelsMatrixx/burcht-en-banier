// HULP: level 10 (Mournkeep, de Rouwburcht). Een gewoon bouwlevel met één grote beproeving.
//
// Je bouwt je burcht, je economie en je leger zoals in elk level. Op een vaste tijd trekt Ottger zijn hele
// Zwarte Garde uit de Rouwburcht: veel te veel om met alleen je eigen leger te houden. De mannen komen uit het
// garnizoen (het kasteel blijft daarna dunner bezet) en marcheren op jouw burcht af.
//
// 0.178.0: op ditzelfde moment komt de hulp, in een scène. Eerst kijkt de camera naar de poort van Mournkeep
// (Bartholt waarschuwt, Ottger spreekt), dan naar de westrand: daar staan Rutger (de Viking), Mechteld
// (de boogvrouw) en Aleid (de zwaardvrouw) met een groot leger. Je klikt zelf door de kaartjes (gids.kaart);
// zolang een kaartje openstaat staat alles stil. Daarna marcheert de hulp naar je burcht.
// Heb je een van de helden al gekocht in de heldenzaal, dan komt die niet nog eens: je krijgt de anderen.
// Zij zijn gasthelden (leger.js, e.gast): ze tellen niet als jouw ene gekochte held, en keren niet terug als ze
// sneuvelen. Het gastleger telt niet mee voor je legerplekken.
//
// In data/campagne.json bij het level:
//   hulp: { eerste: seconden tot de aanval, aanval: { min, max, keer, extra, aanvulling } (aantal = soldaten van jou x keer + extra, tussen min en max;
//           aanvulling = { soort: aandeel }: heeft het garnizoen te weinig vrije mannen, dan komt de rest als verse Zwarte Garde
//           uit de poort, in deze verhouding. 0.192.0: de aanval is drie keer zo groot als eerst, meer dan het garnizoen kan missen),
//           helden: [sleutels], leger: { soort: aantal } (het leger dat met de helden meekomt), max: (hoogstens zoveel helden, optioneel),
//           rand: [x, y] (deel van de kaart waar ze binnenkomen),
//           teksten: { waarschuwing, ottger, aankomst, melding, hulp, komst: { held: { naam, portret, tekst } } } }
// De stand staat in localStorage, zodat herladen verder gaat. Start over begint alles opnieuw (wis).

const SLEUTEL = 'burcht-banier.hulp.';

export function maakHulp({ missie, kaart, strijd, leger, toonVerhaal, toonMelding, geluid, kijkNaar, toonKaart = null, verbergVerhaal = () => {} }) {
  const h = missie.hulp || {};
  const A = h.aanval || {};
  const T = h.teksten || {};
  const geheugen = SLEUTEL + missie.id;
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const nieuw = () => ({ tijd: 0, gestuurd: false, stuurTijd: -1, aantal: 0, geroepen: false, helden: [], soldaten: 0 });
  let s = { ...nieuw(), ...(lees() || {}) };
  let loopt = false;
  let kijk = 0;
  const rij = [];   // dingen die even moeten wachten: { na (tijd in s.tijd), doe }

  function lees() { try { return JSON.parse(localStorage.getItem(geheugen) || 'null'); } catch (e) { return null; } }
  function bewaar() { try { localStorage.setItem(geheugen, JSON.stringify(s)); } catch (e) { /* niet erg */ } }

  const vak = ([fx, fy]) => Math.round(fy * (H - 1)) * B + Math.round(fx * (B - 1));
  const jij = () => kaart.start[0];
  const wacht = (seconden, doe) => rij.push({ na: s.tijd + seconden, doe });

  // Een soldaat van jou (geen held, geen koning).
  const mijnSoldaten = () => leger.lijst.filter((e) => {
    const def = leger.soorten[e.soldaat.sleutel];
    return !e.dood && def && !def.held && !def.koning;
  });
  const levend = (sleutel) => leger.lijst.some((e) => !e.dood && e.soldaat.sleutel === sleutel);

  // De grote aanval: zoveel mannen dat je het niet alleen redt.
  function groteAanval() {
    const n = Math.round(mijnSoldaten().length * (A.keer || 2.2) + (A.extra || 40));
    return Math.max(A.min || 70, Math.min(A.max || 140, n));
  }

  // Een gesprek van kaartjes waar je zelf doorheen klikt. Elk kaartje kan de camera ergens heen sturen (kijk).
  function gesprek(kaartjes, klaar) {
    const lijst = kaartjes.filter(Boolean);
    const toon = (i) => {
      const k = lijst[i];
      if (!k) { if (klaar) klaar(); return; }
      if (k.kijk && kijkNaar) kijkNaar(k.kijk.x, k.kijk.y);
      if (!toonKaart) { toonVerhaal(k); toon(i + 1); return; }
      toonKaart({ naam: k.naam, portret: k.portret, tekst: k.tekst, knop: i < lijst.length - 1 ? '›' : 'Continue' }, () => toon(i + 1));
    };
    verbergVerhaal();
    toon(0);
  }

  // Verse Zwarte Garde erbij, verdeeld volgens aanval.aanvulling. Geeft het aantal mannen dat er echt kwam.
  function vulAan(n) {
    const aandeel = A.aanvulling || {};
    const soorten = Object.keys(aandeel).filter((k) => aandeel[k] > 0);
    if (!soorten.length || !strijd.stuurLeger) return 0;
    const som = soorten.reduce((t, k) => t + aandeel[k], 0);
    const inhoud = {};
    let over = n;
    soorten.forEach((k, i) => {
      const m = i === soorten.length - 1 ? over : Math.round((n * aandeel[k]) / som);
      inhoud[k] = Math.max(0, Math.min(over, m));
      over -= inhoud[k];
    });
    // Buiten de buitenste ring en de gracht, aan jouw kant: het kasteel zelf staat te vol voor nieuwe mannen.
    // Lukt het daar niet (water, rots), dan een stukje verder van de burcht af.
    const rood = kaart.start[1];
    const jij = kaart.start[0];
    const d = Math.hypot(jij.x - rood.x, jij.y - rood.y) || 1;
    let kwam = 0;
    for (const ver of [10, 14, 18, 24]) {
      const afstand = Math.min(d * 0.6, (kaart.omvang || 20) + ver);
      const rond = { x: Math.round(rood.x + ((jij.x - rood.x) / d) * afstand), y: Math.round(rood.y + ((jij.y - rood.y) / d) * afstand) };
      for (const k of Object.keys(inhoud)) {
        const kregen = strijd.stuurLeger({ [k]: inhoud[k] }, false, { rond, straal: 7, boven: inhoud[k] });
        inhoud[k] -= kregen;
        kwam += kregen;
      }
      if (Object.values(inhoud).every((v) => v <= 0)) break;
    }
    return kwam;
  }

  function lanceer() {
    if (s.gestuurd) return 0;
    s.gestuurd = true;
    s.stuurTijd = s.tijd;
    const wil = groteAanval();
    const uit = strijd.stuurUitGarnizoen(wil);
    // Te weinig vrije mannen in het garnizoen: de rest komt als verse Zwarte Garde uit de poort (alleen als er al een aanval is).
    const erbij = uit.length && uit.length < wil ? vulAan(wil - uit.length) : 0;
    s.aantal = uit.length + erbij;
    if (!uit.length) { s.geroepen = true; bewaar(); return 0; }   // het kasteel is al leeg gemaakt: geen aanval, geen hulp nodig
    if (geluid) { geluid.speel('church_bell'); geluid.speel('horn_attack', { wacht: 900 }); }
    toonMelding((T.melding || 'Ottger sends the Black Guard against your keep! {n} soldiers are on the march.').replace('{n}', s.aantal));
    bewaar();
    // Deel 1: de camera naar de poort van Mournkeep, waar de kolom uitmarcheert. Daarna komt de hulp.
    const r = kaart.start[1];
    const kijk = { x: r.x, y: r.y };
    gesprek([T.waarschuwing && { ...T.waarschuwing, kijk }, T.ottger && { ...T.ottger, kijk }], roepHulp);
    return s.aantal;
  }

  // Wie van de drie helden komt? Wie je al hebt (gekocht, ook als hij nu is gevallen en terugkomt), niet.
  function wieKomt() {
    const eigen = leger.heldenStand ? leger.heldenStand().map((x) => x.sleutel) : [];
    let lijst = (h.helden || []).filter((k) => !eigen.includes(k) && !levend(k) && leger.soorten[k]);
    if (h.max) lijst = lijst.slice(0, h.max);
    return lijst;
  }

  // Een soldaat of held loopt naar een vak bij je burcht (of zo dicht mogelijk erbij). n spreidt ze een beetje uit.
  function naarBurcht(e, n = 0) {
    const doel = jij();
    for (let r = 3 + (n % 6); r <= 14; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (leger.wandel && leger.wandel(e, doel.x + dx, doel.y + dy)) return true;
        }
      }
    }
    return false;
  }

  // De hulp: de drie helden en een groot leger komen tegelijk binnen aan de westrand, met een gesprek.
  function roepHulp() {
    if (s.geroepen) return [];
    s.geroepen = true;
    const komen = wieKomt();
    const rand = vak(h.rand || [0.02, 0.86]);
    const randX = rand % B;
    const randY = Math.floor(rand / B);
    const nu = [];
    const gasten = [];
    komen.forEach((sleutel) => {
      const e = leger.geef(sleutel, rand, 16, true);   // true: gastheld
      if (!e) return;
      nu.push(sleutel);
      s.helden.push(sleutel);
      gasten.push(e);
    });
    // Het leger dat meekomt: gastsoldaten, ze tellen niet mee voor je legerplekken.
    let soldaten = 0;
    for (const [sleutel, aantal] of Object.entries(h.leger || {})) {
      for (let i = 0; i < aantal; i++) {
        const e = leger.geef(sleutel, rand, 18, true);
        if (!e) continue;
        soldaten++;
        gasten.push(e);
      }
    }
    s.soldaten = soldaten;
    bewaar();
    if (!nu.length && !soldaten) return nu;
    if (geluid) geluid.speel('horn_attack');
    toonMelding(T.hulp || 'Help is coming for your keep!');
    const kijk = { x: randX, y: randY };
    // Deel 2: de camera naar de westrand. De helden praten, daarna marcheert iedereen naar je burcht.
    const kaartjes = [T.aankomst && { ...T.aankomst, kijk }, ...nu.map((sleutel) => (T.komst && T.komst[sleutel] ? { ...T.komst[sleutel], kijk } : null))];
    gesprek(kaartjes, () => {
      gasten.forEach((e, i) => naarBurcht(e, i));
      const p = jij();
      if (kijkNaar) kijkNaar(p.x, p.y);
    });
    return nu;
  }

  return {
    start() { loopt = true; },
    stap(dt) {
      if (!loopt || strijd.uitslag()) return;
      s.tijd += dt;
      for (let i = rij.length - 1; i >= 0; i--) {
        if (s.tijd >= rij[i].na) { const w = rij.splice(i, 1)[0]; w.doe(); }
      }
      kijk += dt;
      if (kijk < 0.5) return;
      kijk = 0;
      if (!s.gestuurd) {
        if (s.tijd >= (h.eerste || 600)) lanceer();
        else if (Math.round(s.tijd) % 10 === 0) bewaar();
        return;
      }
      // Na herladen midden in de aanval: de hulp alsnog laten komen.
      if (!s.geroepen) roepHulp();
    },
    // Opnieuw beginnen: strijd.herstel en leger.herstel hebben alles al weggehaald.
    wis() {
      try { localStorage.removeItem(geheugen); } catch (e) { /* niet erg */ }
      s = nieuw();
      rij.length = 0;
    },
    // Voor de tests
    stand: () => ({ ...s, wachtend: rij.length }),
    lanceer,
    roepHulp,
    wieKomt,
    vulAan,
  };
}
