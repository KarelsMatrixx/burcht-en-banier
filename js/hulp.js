// HULP: level 10 (Mournkeep, de Rouwburcht). Een gewoon bouwlevel met één grote beproeving.
//
// Je bouwt je burcht, je economie en je leger zoals in elk level. Op een vaste tijd trekt Ottger zijn hele
// Zwarte Garde uit de Rouwburcht: veel te veel om met alleen je eigen leger te houden. De mannen komen uit het
// garnizoen (het kasteel blijft daarna dunner bezet) en marcheren op jouw burcht af. Zodra ze dichtbij komen,
// krijg je hulp van drie helden: Rutger (de Viking), Mechteld (de boogvrouw) en Aleid (de zwaardvrouw).
// Heb je een van hen al gekocht in de heldenzaal, dan komt die niet nog eens: je krijgt de anderen.
// Zij zijn gasthelden (leger.js, e.gast): ze tellen niet als jouw ene gekochte held en keren niet terug als ze sneuvelen.
//
// In data/campagne.json bij het level:
//   hulp: { eerste: seconden tot de aanval, aanval: { min, max, keer, extra } (aantal = soldaten van jou x keer + extra, tussen min en max),
//           helden: [sleutels], max: (hoogstens zoveel helden, optioneel), rand: [x, y] (deel van de kaart waar ze binnenkomen),
//           afstand: (tegels van je burcht waarop de voorste aanvaller de hulp roept), uiterlijk: (seconden na het begin van de aanval),
//           teksten: { waarschuwing, ottger, melding, hulp, komst: { held: { naam, portret, tekst } } } }
// De stand staat in localStorage, zodat herladen verder gaat. Start over begint alles opnieuw (wis).

const SLEUTEL = 'burcht-banier.hulp.';

export function maakHulp({ missie, kaart, strijd, leger, toonVerhaal, toonMelding, geluid, kijkNaar }) {
  const h = missie.hulp || {};
  const A = h.aanval || {};
  const T = h.teksten || {};
  const geheugen = SLEUTEL + missie.id;
  const B = kaart.breedte;
  const H = kaart.hoogte;
  const nieuw = () => ({ tijd: 0, gestuurd: false, stuurTijd: -1, aantal: 0, geroepen: false, helden: [] });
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

  function lanceer() {
    if (s.gestuurd) return 0;
    s.gestuurd = true;
    s.stuurTijd = s.tijd;
    const uit = strijd.stuurUitGarnizoen(groteAanval());
    s.aantal = uit.length;
    if (!uit.length) { s.geroepen = true; bewaar(); return 0; }   // het kasteel is al leeg gemaakt: geen aanval, geen hulp nodig
    if (geluid) { geluid.speel('church_bell'); geluid.speel('horn_attack', { wacht: 900 }); }
    if (T.waarschuwing) toonVerhaal(T.waarschuwing);
    toonMelding((T.melding || 'Ottger sends the Black Guard against your keep! {n} soldiers are on the march.').replace('{n}', uit.length));
    if (T.ottger) wacht(7, () => toonVerhaal(T.ottger));
    bewaar();
    return uit.length;
  }

  // Wie van de drie helden komt? Wie je al hebt (gekocht, ook als hij nu is gevallen en terugkomt), niet.
  function wieKomt() {
    const stand = leger.heldStand ? leger.heldStand() : null;
    const eigen = stand ? stand.sleutel : null;
    let lijst = (h.helden || []).filter((k) => k !== eigen && !levend(k) && leger.soorten[k]);
    if (h.max) lijst = lijst.slice(0, h.max);
    return lijst;
  }

  // Een held loopt naar het vak naast je burcht (of zo dicht mogelijk erbij).
  function naarBurcht(e) {
    const doel = jij();
    for (let r = 2; r <= 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (leger.wandel && leger.wandel(e, doel.x + dx, doel.y + dy)) return true;
        }
      }
    }
    return false;
  }

  function roepHulp() {
    if (s.geroepen) return [];
    s.geroepen = true;
    const komen = wieKomt();
    const rand = vak(h.rand || [0.02, 0.86]);
    const nu = [];
    komen.forEach((sleutel, i) => {
      const e = leger.geef(sleutel, rand, 16, true);   // true: gastheld
      if (!e) return;
      nu.push(sleutel);
      s.helden.push(sleutel);
      naarBurcht(e);
      const t = T.komst && T.komst[sleutel];
      if (t) wacht(1.5 + i * 4.5, () => toonVerhaal(t));
    });
    if (nu.length) {
      if (geluid) geluid.speel('horn_attack');
      toonMelding(T.hulp || 'Help is coming for your keep!');
      if (kijkNaar) { const p = jij(); kijkNaar(p.x, p.y); }
    }
    bewaar();
    return nu;
  }

  // Hoe ver is de voorste aanvaller nog van je burcht? (tegels)
  function voorsteAfstand() {
    const p = jij();
    let min = Infinity;
    for (const e of strijd.alleVijanden()) {
      if (e.dood || !e.aanvalGestuurd) continue;
      min = Math.min(min, Math.hypot(e.x - p.x, e.y - p.y));
    }
    return min;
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
      if (!s.geroepen) {
        const dichtbij = voorsteAfstand() <= (h.afstand || 50);
        if (dichtbij || s.tijd - s.stuurTijd >= (h.uiterlijk || 70)) roepHulp();
      }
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
  };
}
