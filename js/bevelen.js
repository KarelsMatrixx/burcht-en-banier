// BEVELEN (0.178.0): alles wat een speler aan het potje verandert, loopt als bevel via één plek.
//
// Waarom: online (samen Endless, later 1v1) rekenen beide telefoons het hele potje zelf. Alleen de
// bevelen gaan over het net, met de stap waarop ze ingaan. Dan moet elke telefoon dezelfde bevelen
// op dezelfde stap uitvoeren, en mag een bevel niets lokaals gebruiken (zoals wie je nu gekozen hebt).
//
// Een bevel is een plat object dat als JSON over het net kan:
//   { soort: 'stuur', eigenaar: 1, wie: [12, 13], x: 40, y: 22, opMuur: false, formatie: 'lijn' }
// wie = de nummers van de eenheden (eenheden.js geeft elke eenheid een vast nummer).
//
// Zonder net (alleen spelen, nu altijd) voert voer() het bevel meteen uit en geeft de uitkomst terug,
// precies zoals de knoppen dat altijd deden. Het bevel komt wel in het logboek met de stap erbij.
// Zo'n logboek kan een tweede pagina naspelen (speelAf): dezelfde stand = de laag klopt (tests/bevelen178.mjs).
// Met het net (komt in stap C) gaat een bevel eerst in de wachtrij met een paar stappen vertraging.

export function maakBevelen({ eenheden }) {
  const doen = new Map();      // soort -> functie(bevel) die het uitvoert en de uitkomst teruggeeft
  const logboek = [];          // [{ s, bevel }] alles wat is uitgevoerd
  let wachtrij = [];           // [{ s, bevel }] nog uit te voeren (naspelen, of van het net)
  let tel = 0;                 // de rekenstap die nu aan de beurt is
  let schrijven = true;        // logboek bijhouden

  // Een handler per soort; main.js vult ze, want daar zitten economie, bouwer, leger en strijd.
  function registreer(soort, functie) { doen.set(soort, functie); }

  // Nummers naar eenheden. Wie er niet meer is (gesneuveld), valt weg.
  const wie = (nrs) => (nrs || []).map((nr) => eenheden.metNr(nr)).filter((e) => e && !e.dood);
  const nrs = (lijst) => (lijst || []).map((e) => e.nr);

  function voerUit(bevel) {
    const functie = doen.get(bevel.soort);
    if (!functie) throw new Error(`onbekend bevel: ${bevel.soort}`);
    if (schrijven) logboek.push({ s: tel, bevel: JSON.parse(JSON.stringify(bevel)) });
    return functie(bevel);
  }

  // Online (js/netwerk.js maakOnline): een bevel van deze telefoon gaat niet meteen uit, maar in het beurtbericht
  // van over een paar stappen, voor beide telefoons tegelijk. De knop wil toch meteen een antwoord (gelukt of een
  // reden waarom niet), dus geven we een voorlopig antwoord uit de controles van het spel. De echte uitkomst
  // volgt een paar stappen later; mislukt hij dan, dan gebeurt er stil niets.
  let online = null;
  let voorlopig = {};
  const voorlopigStandaard = { bouw: 1, sloop: true, stuur: 1, houd: 1, valAan: 1, valBouwAan: { n: 1, kregen: [] }, ladder: { n: 1, kregen: [] }, klim: true, beman: 1, ballista: 1, mortier: 1, opgeven: true, trebuchet: 1, ontkoppel: { n: 0, sloop: 0 }, held: '', poort: true, opleiden: '', verkoop: '', havenBestel: '' };
  function zetOnline(sessie, eigen = {}) { online = sessie; voorlopig = { ...voorlopigStandaard, ...eigen }; }

  // Een bevel van deze telefoon. Zonder net: meteen, met de uitkomst terug.
  function voer(bevel) {
    if (online) {
      bevel.eigenaar = online.eigenaar;
      const wat = voorlopig[bevel.soort];
      const antwoord = typeof wat === 'function' ? wat(bevel) : wat;
      // Alleen bevelen die door de controle komen (of geen controle hebben) gaan het net op.
      if (antwoord === '' || typeof antwoord !== 'string') online.plak(bevel);
      return antwoord;
    }
    if (!bevel.eigenaar) bevel.eigenaar = 1;
    return voerUit(bevel);
  }

  // Een bevel voor een latere stap (van het net, of om na te spelen).
  function plan(bevel, s) {
    wachtrij.push({ s, bevel });
  }

  // Aan het begin van elke rekenstap: wat voor deze stap gepland staat, in vaste volgorde.
  // Geeft false als deze stap niet mag (online: de ander is er nog niet); dan telt de stap niet mee.
  function voorStap() {
    if (online) {
      const st = online.stap(tel);
      if (!st.ok) return false;
      for (const bevel of st.bevelen) voerUit(bevel);
    }
    if (!wachtrij.length) return true;
    const nu = [];
    const later = [];
    for (const w of wachtrij) (w.s <= tel ? nu : later).push(w);
    wachtrij = later;
    // Eerst op stap, dan eigenaar, dan volgorde van binnenkomst: op elke telefoon gelijk.
    nu.sort((a, b) => a.s - b.s || (a.bevel.eigenaar || 1) - (b.bevel.eigenaar || 1));
    for (const w of nu) voerUit(w.bevel);
    return true;
  }
  function naStap() { if (online) online.naStap(tel); tel++; }

  // Een logboek van een andere pagina naspelen.
  function speelAf(lijst) { for (const { s, bevel } of lijst) plan(bevel, s); }

  return {
    registreer, voer, plan, voorStap, naStap, speelAf, wie, nrs, zetOnline,
    isOnline: () => !!online,
    stap: () => tel,
    logboek: () => logboek,
    zetSchrijven: (aan) => { schrijven = !!aan; },
    wachtend: () => wachtrij.length,
  };
}

// Vingerafdruk van de stand: twee telefoons met hetzelfde getal rekenen hetzelfde potje.
// Voor de controle om de 10 s online (stap C) en voor de tests.
export function vingerafdruk({ eenheden, kaart, economieen = [] }) {
  let h = 2166136261;
  const meng = (v) => { const t = String(v); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } };
  for (const e of eenheden.lijst) { meng(e.nr); meng(Math.round(e.x * 1e4)); meng(Math.round(e.y * 1e4)); meng(e.leven); meng(e.dood ? 1 : 0); }
  for (const v of kaart.object) meng(v);
  for (const v of kaart.eigenaar) meng(v);
  for (const ec of economieen) meng(JSON.stringify(ec.voorraad));
  return (h >>> 0).toString(16);
}
