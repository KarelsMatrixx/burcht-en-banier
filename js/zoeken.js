// MATCHMAKING (0.182.0, stap F): spelers die een tegenstander zoeken, vinden elkaar in een lobby.
//
// De lobby is gewoon een kanaal (maakKanaal uit netwerk.js) met een vaste naam per versie van het spel:
// alleen spelers met dezelfde versie zien elkaar. Er is geen tabel en geen server-logica nodig.
//
// Zo gaat het:
//   - Wie zoekt, roept om de zoveel tijd 'zoek' { id, niveau, sinds } in de lobby.
//   - Hoort een zoeker een ander met een HOGER id (tekstvolgorde) binnen zijn niveaubereik, dan doet hij een
//     voorstel: 'voorstel' { van, naar, kamer }. De kamer is een nieuwe code van 5 tekens.
//   - Wie een voorstel krijgt en vrij is, zegt 'akkoord' en houdt zich even vast (hij doet dan geen andere
//     afspraken). Heeft hij zelf een voorstel uitstaan, dan gaat een voorstel van een lager id voor.
//   - Krijgt de voorsteller dat akkoord terwijl hij nog vrij is, dan zegt hij 'bevestig' en is hij de host;
//     de ander is na 'bevestig' de gast. Zo komen er nooit drie spelers in één afspraak.
//   - Een voorstel of akkoord zonder antwoord vervalt na een paar seconden; dan zoekt hij verder.
// Het bereik groeit met de wachttijd: eerst alleen spelers van ongeveer je niveau, na een tijdje iedereen.
//
// Alles met tijd gaat via nu() en tik(): zo is het in een test zonder echte klok te draaien.

export function maakZoeker({ kanaal, id, niveau = 0, maakKamer, opGevonden = () => {}, nu = () => Date.now(),
  roepElke = 1500, voorstelMs = 4000, bereik = (wachtMs) => (wachtMs < 15000 ? 2 : wachtMs < 30000 ? 5 : Infinity) }) {
  const sinds = nu();
  let klaar = false;
  let laatsteRoep = -Infinity;
  let uit = null;               // { naar, kamer, tot }: mijn voorstel dat nog loopt
  let vast = null;              // { van, kamer, tot }: ik zei akkoord en wacht op 'bevestig'
  const gezien = new Map();     // id -> { niveau, tijd }

  const zend = (e, p) => { if (!klaar) kanaal.zend(e, p); };
  const past = (zijnNiveau) => Math.abs((zijnNiveau || 0) - niveau) <= bereik(nu() - sinds);

  function vind(rol, kamer, tegen) {
    if (klaar) return;
    klaar = true;
    opGevonden({ rol, kamer, tegen });
  }

  function doeVoorstel() {
    if (klaar || uit || vast) return;
    // De laagste id's eerst, zodat iedereen hetzelfde beeld heeft van wie bij wie hoort.
    const kandidaten = [...gezien.entries()]
      .filter(([zijn, g]) => zijn > id && nu() - g.tijd < roepElke * 3 && past(g.niveau))
      .sort((a, b) => (a[0] < b[0] ? -1 : 1));
    if (!kandidaten.length) return;
    const naar = kandidaten[0][0];
    uit = { naar, kamer: maakKamer(), tot: nu() + voorstelMs };
    zend('voorstel', { van: id, naar, kamer: uit.kamer, niveau });
  }

  function opBericht(e, p) {
    if (klaar || !p || p.van === id || p.id === id) return;
    if (e === 'zoek') {
      gezien.set(p.id, { niveau: p.niveau || 0, tijd: nu() });
      doeVoorstel();
    } else if (e === 'voorstel' && p.naar === id) {
      if (vast) return;
      // Vrij, of mijn eigen voorstel gaat naar iemand met een hoger id dan deze voorsteller: dan gaat dit voor.
      if (uit && !(p.van < uit.naar)) return;
      if (!past(p.niveau)) return;
      uit = null;   // mijn eigen voorstel laat ik lopen: komt daar een akkoord op, dan bevestig ik niet
      vast = { van: p.van, kamer: p.kamer, tot: nu() + voorstelMs };
      zend('akkoord', { van: id, naar: p.van, kamer: p.kamer });
    } else if (e === 'akkoord' && p.naar === id && uit && !vast && p.van === uit.naar && p.kamer === uit.kamer) {
      // Drie keer: raakt er een zoek, dan komt de ander toch. Raken ze alle drie zoek, dan ziet de host in de kamer
      // niemand komen en zoekt hij opnieuw (zie main.js).
      for (let i = 0; i < 3; i++) zend('bevestig', { van: id, naar: p.van, kamer: uit.kamer });
      vind('host', uit.kamer, p.van);
    } else if (e === 'bevestig' && p.naar === id && vast && p.van === vast.van && p.kamer === vast.kamer) {
      vind('gast', vast.kamer, p.van);
    } else if (e === 'weg') {
      gezien.delete(p.id);
    }
  }

  function tik() {
    if (klaar) return;
    if (uit && nu() > uit.tot) { gezien.delete(uit.naar); uit = null; }
    if (vast && nu() > vast.tot) { gezien.delete(vast.van); vast = null; }
    if (nu() - laatsteRoep >= roepElke) { laatsteRoep = nu(); zend('zoek', { id, niveau, sinds }); }
    doeVoorstel();
  }

  return {
    opBericht, tik,
    stop() { if (!klaar) { kanaal.zend('weg', { id }); klaar = true; } },
    isKlaar: () => klaar,
    wachtMs: () => nu() - sinds,
    gezien: () => gezien.size,
  };
}

// Een id voor de lobby: willekeurig, zonder persoonsgegevens.
export function maakZoekId() {
  const b = new Uint32Array(2);
  (globalThis.crypto || window.crypto).getRandomValues(b);
  return b[0].toString(36) + b[1].toString(36);
}
