// UI: de tekst en knoppen bovenop het spel (gewone HTML, geen canvas).

import { CONFIG } from './config.js';
import { geluid } from './geluid.js';
import { maakVlaggen } from './vlaggen.js';
import { naarSpel } from './scherm.js';

const komma = (getal) => getal.toFixed(1).replace('.', ',');

// Lijniconen voor de knoppen in de bouw- en legerbalk (0.102.0). Getekend in
// goud (currentColor), zodat ze bij de medaillons passen. Later te vervangen
// door plaatjes.
const LIJN = {
  kasteel: '<path d="M4 21V9h3V5h3v4h4V5h3v4h3v12z"/><path d="M10 21v-4a2 2 0 0 1 4 0v4"/>',
  // Grondstof: een houweel. Voedsel: een korenaar (0.121.0, Work gesplitst).
  grondstof: '<g transform="rotate(-40 12 12)"><path d="M3 9.5C7 4.5 17 4.5 21 9.5 16 7.5 8 7.5 3 9.5z"/><path d="M12 7v15"/></g>',
  voedsel: '<path d="M12 21V8"/><path d="M12 8c-2-1-3-3-3-5 2 1 3 3 3 5zM12 8c2-1 3-3 3-5-2 1-3 3-3 5z"/><path d="M12 13c-2-1-4-2-4-5 2 1 4 2 4 5zM12 13c2-1 4-2 4-5-2 1-4 2-4 5z"/><path d="M12 18c-2-1-4-2-4-5 2 1 4 2 4 5zM12 18c2-1 4-2 4-5-2 1-4 2-4 5z"/>',
  dorp: '<path d="M3 11l9-7 9 7v10H3z"/><path d="M10 21v-6h4v6"/>',
  leger: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',
  melee: '<path d="M14 4h6v6L10 20l-6-6z"/><path d="M4 20l3-3"/>',
  afstand: '<path d="M6 3c9 1 14 6 15 15"/><path d="M6 3l15 15"/><path d="M3 21l7-7"/>',
  belegering: '<path d="M3 19h18"/><path d="M7 19l4-9 4 9"/><path d="M6 9l13-5"/><circle cx="19" cy="4" r="1.6"/>',
  koning: '<path d="M3 18h18l1-11-6 4-4-6-4 6-6-4z"/>',
};
function lijnIcoon(naam) {
  const pad = LIJN[naam];
  if (!pad) return null;
  const doos = document.createElement('span');
  doos.innerHTML = `<svg class="knop-lijn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pad}</svg>`;
  return doos.firstChild;
}
// Een rij die je kunt schuiven krijgt rechts een vervaging zolang er meer is.
function volgSchuif(rij) {
  const zet = () => rij.classList.toggle('schuif-rechts', rij.scrollLeft + rij.clientWidth < rij.scrollWidth - 4);
  rij.addEventListener('scroll', zet, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(zet).observe(rij);
  return zet;
}

export function maakUi() {
  let opnieuwNaam = 'Start over';   // de knop Start over in de instellingen (online duel: Surrender)
  const el = (id) => document.getElementById(id);
  const vlaggen = maakVlaggen(el('titelscherm'), el('titel-beeld'));
  let beelden = '';
  let offline = false;

  el('versie').textContent = `step ${CONFIG.stap} · v${CONFIG.versie}`;

  // Alle portretten meteen bij de start laden en uitpakken (0.130.1), zodat
  // Bartholt en de helden direct te zien zijn als een kaartje of de heldenzaal
  // opengaat. De Image-objecten blijven bewaard, dan gooit de browser ze niet weg.
  const PORTRETTEN = ['aleid', 'amara', 'bartholt', 'beul', 'brandt', 'dirk', 'everhard', 'gesina', 'hademar', 'hugo', 'ingeborg', 'karel', 'karel_boos', 'karel_rouw', 'lambrecht', 'ludolf', 'lysbet', 'mechteld', 'morwen', 'odila', 'ottger', 'ottger_boos', 'ottger_verdriet', 'ravenmagier', 'reinout', 'rutger', 'valkenier', 'wessel', 'wessel_bang', 'wessel_blij'];
  const portretVoorraad = PORTRETTEN.map((naam) => {
    const img = new Image();
    img.src = `beelden/portretten/${naam}.jpg`;
    if (img.decode) img.decode().catch(() => {});
    return img;
  });
  window.__portretten = portretVoorraad;

  // Een portret in een <img>: { portret } is de bestandsnaam in beelden/portretten.
  function zetPortret(id, wie) {
    const img = el(id);
    if (!img) return;
    img.hidden = !wie || !wie.portret;
    if (wie && wie.portret) {
      img.src = `beelden/portretten/${wie.portret}.jpg`;
      img.alt = wie.naam || '';
    }
  }

  // De verhaalbalk: één bericht tegelijk, de rest wacht. Een bericht blijft
  // staan zolang je nodig hebt om het te lezen (minstens 6 seconden).
  const verhaalRij = [];
  let verhaalKlok = null;
  // De taak rechtsboven (toonTaak): hoe lang hij in beeld staat, en welke zin er nu staat (cijfers weg).
  const TAAK_ZICHTBAAR = 8000;
  let taakKern = '';
  let taakKlok = null;
  function volgendVerhaal() {
    clearTimeout(verhaalKlok);
    const b = verhaalRij.shift();
    if (!b) { el('verhaal').hidden = true; zetAdviseur(null); return; }
    zetPortret('verhaal-portret', b);
    zetAdviseur(b.portret);
    el('verhaal-wie').textContent = b.naam;
    el('verhaal-tekst').textContent = b.tekst;
    el('verhaal').hidden = false;
    const woorden = b.tekst.split(/\s+/).length;
    verhaalKlok = setTimeout(volgendVerhaal, Math.max(6000, woorden * 400));
  }
  el('verhaal').addEventListener('click', volgendVerhaal);

  const werkStatusBij = () => {
    el('status').textContent = [beelden, offline ? 'offline ready' : 'offline not ready yet']
      .filter(Boolean)
      .join(' · ');
  };
  werkStatusBij();

  // --- De adviseur en het logboek (stap 35) -----------------------------------
  // Elk bericht heeft een soort met een eigen zegel. Alles komt in het logboek;
  // alleen wat dringend is of een antwoord op wat je net deed, komt ook even
  // in beeld (als lint naast de adviseur).
  const SOORTEN = {
    vijand: { naam: 'Enemy', toon: true },
    economie: { naam: 'Economy', toon: false },
    leger: { naam: 'Army', toon: true },
    verhaal: { naam: 'Story', toon: true },
    uitleg: { naam: 'Help', toon: false },
  };
  const logboek = [];             // { tekst, soort, tijd, wie }
  let ongelezen = 0;
  const filter = new Set(Object.keys(SOORTEN));
  const begin = Date.now();
  let speeltijd = () => (Date.now() - begin) / 1000;
  const klok = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const zegel = (soort) => {
    const img = document.createElement('img');
    img.src = `beelden/hud/zegel_${soort}.webp`;
    img.alt = SOORTEN[soort] ? SOORTEN[soort].naam : '';
    img.className = 'zegel';
    return img;
  };

  // Het portret in de adviseur: de verteller, of wie er net praat.
  function zetAdviseur(portret) {
    // Alleen wisselen als het een ander portret is: steeds dezelfde src zetten laat het rondje even leeg.
    const img = el('adviseur-portret');
    const nieuw = `beelden/portretten/${portret || 'bartholt'}.jpg`;
    if (img.getAttribute('src') !== nieuw) img.src = nieuw;
  }
  function zetTeller() {
    el('adviseur-teller').hidden = ongelezen === 0 || !el('logboek').hidden;
    el('adviseur-teller').textContent = ongelezen > 9 ? '9+' : String(ongelezen);
  }
  function tekenLogboek() {
    const lijst = el('logboek-lijst');
    lijst.textContent = '';
    const zichtbaar = logboek.filter((r) => filter.has(r.soort));
    if (!zichtbaar.length) {
      const leeg = document.createElement('div');
      leeg.className = 'log-leeg';
      leeg.textContent = 'No messages yet.';
      lijst.appendChild(leeg);
    }
    for (const r of zichtbaar.slice().reverse()) {
      const regel = document.createElement('div');
      regel.className = `log-regel soort-${r.soort}`;
      regel.appendChild(zegel(r.soort));
      const tekst = document.createElement('span');
      tekst.textContent = r.wie ? `${r.wie}: ${r.tekst}` : r.tekst;
      regel.appendChild(tekst);
      const tijd = document.createElement('small');
      tijd.textContent = klok(r.tijd);
      regel.appendChild(tijd);
      lijst.appendChild(regel);
    }
  }
  // De filters bovenaan het logboek: tik een zegel om die soort aan of uit te zetten.
  for (const soort of Object.keys(SOORTEN)) {
    const knop = document.createElement('button');
    knop.type = 'button';
    knop.className = 'log-filter actief';
    knop.dataset.soort = soort;
    knop.setAttribute('aria-label', SOORTEN[soort].naam);
    knop.appendChild(zegel(soort));
    knop.addEventListener('click', () => {
      if (filter.has(soort) && filter.size === Object.keys(SOORTEN).length) {
        filter.clear();
        filter.add(soort);           // eerste tik: alleen deze soort
      } else if (filter.has(soort)) filter.delete(soort);
      else filter.add(soort);
      if (!filter.size) for (const s of Object.keys(SOORTEN)) filter.add(s);
      for (const k of el('logboek-filters').children) if (k.dataset.soort) k.classList.toggle('actief', filter.has(k.dataset.soort));
      zetFilterTekst();
      tekenLogboek();
    });
    el('logboek-filters').appendChild(knop);
  }
  const filterTekst = document.createElement('span');
  filterTekst.className = 'log-filtertekst';
  el('logboek-filters').appendChild(filterTekst);
  function zetFilterTekst() {
    const alle = filter.size === Object.keys(SOORTEN).length;
    filterTekst.textContent = alle ? 'All messages' : [...filter].map((s) => SOORTEN[s].naam).join(', ');
  }
  zetFilterTekst();
  const klapLogboek = (open) => {
    el('logboek').hidden = !open;
    el('adviseur').classList.toggle('open', open);
    if (open) {
      ongelezen = 0;
      tekenLogboek();
      el('meldingen').textContent = '';
    }
    zetTeller();
  };
  el('adviseur').addEventListener('click', () => { if (!el('adviseur').classList.contains('tut-dicht')) klapLogboek(el('logboek').hidden); });

  // Instellingen achter het tandwiel.
  const klapInstellingen = (open) => {
    el('instellingen').hidden = !open;
    el('knop-instellingen').classList.toggle('actief', open);
  };
  el('knop-instellingen').addEventListener('click', () => klapInstellingen(el('instellingen').hidden));
  el('knop-verder').addEventListener('click', () => klapInstellingen(false));
  el('knop-start').addEventListener('click', () => klapInstellingen(false));
  // Het doel van dit level, achter de rol rechtsonder.
  const klapDoel = (open) => {
    el('doelpaneel').hidden = !open;
    el('knop-menu').classList.toggle('actief', open);
  };
  el('doel-sluit').addEventListener('click', () => klapDoel(false));

  // --- Schuiven met je vinger -------------------------------------------------
  // De pagina staat op touch-action: none (anders zoomt en scrollt Safari mee
  // met de kaart). Daardoor schuift een rij knoppen niet vanzelf: dat doen we
  // hier zelf. Een veeg is geen tik: de knop onder je vinger reageert dan niet.
  function sleepbaar(doos, as = 'x') {
    let start = null;
    let geveegd = false;
    doos.addEventListener('pointerdown', (e) => {
      const v = naarSpel(e.clientX, e.clientY);
      start = { x: v.x, y: v.y, links: doos.scrollLeft, boven: doos.scrollTop, id: e.pointerId };
      geveegd = false;
    });
    doos.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const v = naarSpel(e.clientX, e.clientY);
      const dx = v.x - start.x;
      const dy = v.y - start.y;
      if (!geveegd && Math.abs(as === 'x' ? dx : dy) > 8) {
        geveegd = true;
        try { doos.setPointerCapture(e.pointerId); } catch (fout) { /* niet erg */ }
      }
      if (!geveegd) return;
      if (as === 'x') doos.scrollLeft = start.links - dx;
      else doos.scrollTop = start.boven - dy;
    });
    const los = () => { start = null; };
    doos.addEventListener('pointerup', los);
    doos.addEventListener('pointercancel', los);
    doos.addEventListener('click', (e) => {
      if (!geveegd) return;
      geveegd = false;
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }
  sleepbaar(el('bouw-knoppen'));
  sleepbaar(el('leger-groepen'));
  const schuifBouw = volgSchuif(el('bouw-knoppen'));
  const schuifLeger = volgSchuif(el('leger-groepen'));
  sleepbaar(el('leger-opleiden'));
  sleepbaar(el('logboek-lijst'), 'y');
  sleepbaar(el('menu-lijst'), 'y');

  // --- De bediening rechtsonder ------------------------------------------------
  // Hamer = bouwpaneel, zwaard = legerpaneel. Er staat er hooguit één open.
  // Wat open stond, onthoudt het spel voor deze sessie.
  let paneel = null;
  try { paneel = sessionStorage.getItem('burcht-banier.paneel') || null; } catch (fout) { /* geen opslag */ }
  let bouwtNu = false;
  let knoppenStand = '';   // proloog: welke knoppen nu open zijn (beperkKnoppen)
  let beperktTot;   // proloog: undefined = geen beperking, anders de sleutel van het bouwwerk dat mag (of null)
  let legerStand = { zichtbaar: false };
  // Gaat de bouwbalk open, dan laat je je gekozen soldaten los (0.121.0, Karel):
  // anders loopt een soldaat weg als je daarna op de grond tikt.
  let bijBouwOpen = () => {};
  function zetPaneel(nieuw) {
    if (nieuw === 'bouw' && paneel !== 'bouw') bijBouwOpen();
    paneel = nieuw;
    try { sessionStorage.setItem('burcht-banier.paneel', paneel || ''); } catch (fout) { /* geen opslag */ }
    el('knop-hamer').classList.toggle('actief', paneel === 'bouw');
    el('knop-zwaard').classList.toggle('actief', paneel === 'leger');
    el('bouw-knoppen').hidden = !(paneel === 'bouw' || bouwtNu);
    const leger = paneel === 'leger' && legerStand.zichtbaar;
    el('leger-balk').hidden = !leger;
    el('leger-groepen').hidden = !leger || el('leger-groepen').dataset.leeg === '1';
    el('leger-leeg').hidden = !(paneel === 'leger' && !legerStand.zichtbaar);
  }
  zetPaneel(paneel);
  // De hamer: staat er iets klaar om neer te zetten (of te slopen), dan zet een
  // tik op de hamer het neer. Anders opent en sluit hij de bouwbalk.
  let kanPlaatsen = false;
  const bijPlaatsen = [];
  // 0.229.0: staat er een plek gekozen maar kun je het niet betalen, dan zegt een tik op de hamer waarom (tekortMelding).
  let tekortMelding = '';
  let bijGeweigerd = () => {};
  // Een tik op een medaillon begint dat menu altijd bij het begin (0.103.0):
  // bouwbalk terug naar de groepen, gekozen bouwwerk los, rijen naar links.
  // Sta je al aan het begin van de bouwbalk, dan sluit de hamer hem.
  let bouwTerug = () => {};
  const resetBouw = () => {
    if (bouwtNu) bouwTerug();
    toonGroep(null);
  };
  el('knop-hamer').addEventListener('click', () => {
    if (bouwtNu && kanPlaatsen) { for (const f of bijPlaatsen) f(); return; }
    if (bouwtNu && tekortMelding) { bijGeweigerd(tekortMelding); return; }
    if (paneel === 'bouw' && (openGroep !== null || bouwtNu)) { resetBouw(); return; }
    if (paneel === 'bouw') { zetPaneel(null); return; }
    resetBouw();
    zetPaneel('bouw');
  });
  let legerBegin = () => {};
  // Sluit je het legerpaneel met het zwaard, dan laat je je gekozen soldaten los (0.228.0, Karel).
  let bijLegerSluit = () => {};
  el('knop-zwaard').addEventListener('click', () => {
    if (paneel === 'leger') bijLegerSluit();
    resetBouw();
    legerBegin();
    if (paneel !== 'leger') el('leger-groepen').scrollLeft = 0;
    zetPaneel(paneel === 'leger' ? null : 'leger');
  });

  // Tip om de app op het beginscherm te zetten. Alleen als je nog in
  // Safari zit en de tip niet eerder hebt gesloten.
  const alsApp =
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  let tipGesloten = false;
  try { tipGesloten = localStorage.getItem('tipGesloten') === '1'; } catch (fout) { /* geen opslag */ }
  if (!alsApp && !tipGesloten) el('tip').hidden = false;
  el('tip-sluit').addEventListener('click', () => {
    el('tip').hidden = true;
    try { localStorage.setItem('tipGesloten', '1'); } catch (fout) { /* geen opslag */ }
  });

  el('uitslag-sluit').addEventListener('click', () => {
    el('uitslag').hidden = true;
  });

  // Welke groep van de bouwbalk openstaat (null = het begin, met de groepen).
  let openGroep = null;
  function toonGroep(open) {
    openGroep = open;
    for (const knop of el('bouw-knoppen').children) {
      if (knop.dataset.open) knop.hidden = open !== null;            // een groepknop
      else if (knop.id === 'knop-terug') knop.hidden = open === null;
      else if (knop.dataset.groep) knop.hidden = knop.dataset.groep !== open;
      else knop.hidden = open !== null;                              // Slopen staat bij het begin
    }
    el('bouw-knoppen').scrollLeft = 0;
    requestAnimationFrame(() => schuifBouw());
  }

  // Tik je bovenin op je voorraad, dan klapt het paneel over je volk open.
  // 0.124.6: past de voorraadbalk niet naast adviseur, oog en tandwiel, dan wordt
  // hij kleiner (.krap, dan .krapst) in plaats van naar een tweede rij te zakken.
  const pasBalk = () => {
    const v = el('voorraad');
    if (!v || !v.offsetWidth) return;
    const l = el('voorraad-lijst');
    const teBreed = () => v.scrollWidth > v.clientWidth + 1 || l.scrollWidth > l.clientWidth + 1;
    v.classList.remove('krap', 'krapst');
    if (teBreed()) v.classList.add('krap');
    if (teBreed()) v.classList.add('krapst');
  };
  window.addEventListener('resize', () => requestAnimationFrame(pasBalk));
  const voorraadVorige = new Map();   // vorige getallen, voor de flits in de balk
  const voorraadFlits = new Map();
  let kiesBelasting = () => {};
  let leidOp = () => {};
  let verkoopActie = () => {};
  let havenActie = () => {};
  let handelOpen = -1e9;   // wanneer het handelpaneel openging
  const spookTik = () => performance.now() - handelOpen < 400;
  const klapVolk = (open) => {
    el('volkpaneel').hidden = !open;
    if (open) el('volk-scroll').scrollTop = 0;   // altijd bij het begin
    el('voorraad').classList.toggle('open', open);
  };
  const tikVolk = () => {
    el('legerpaneel').hidden = true;
    el('handelpaneel').hidden = true;
    el('havenpaneel').hidden = true;
    klapVolk(el('volkpaneel').hidden);
    el('knop-buidel').classList.toggle('actief', !el('volkpaneel').hidden);
  };
  el('voorraad').addEventListener('click', (ev) => { if (!el('voorraad').classList.contains('tut-klik')) tikVolk(ev); });
  el('knop-buidel').addEventListener('click', tikVolk);
  el('volk-sluit').addEventListener('click', () => { klapVolk(false); el('knop-buidel').classList.remove('actief'); });

  // De knop Test klapt het paneel van de prestatietest open en dicht.
  el('knop-test').addEventListener('click', () => {
    klapInstellingen(false);
    el('proef').hidden = !el('proef').hidden;
    el('knop-test').classList.toggle('actief', !el('proef').hidden);
  });

  // --- Heldenzaal (0.125.0) ------------------------------------------------------------
  // Bovenaan een kaartje per held (portret, poppetje, naam); tik je er een aan, dan zie je
  // eronder wat hij kan en de knop Buy met de prijs.
  let heldWasWacht = false;   // de abilityknop: was hij aan het aftellen?
  const poppetjes = new Map();   // sleutel -> dataURL van het poppetje (een keer gemaakt)
  function poppetjeVan(k) {
    if (poppetjes.has(k.sleutel)) return poppetjes.get(k.sleutel);
    let url = '';
    try {
      if (k.figuur) {
        const c = document.createElement('canvas');
        c.width = k.figuur.width; c.height = k.figuur.height;
        c.getContext('2d').drawImage(k.figuur, 0, 0);
        url = c.toDataURL();
      }
    } catch (fout) { url = ''; }
    poppetjes.set(k.sleutel, url);
    return url;
  }
  // Spooktik (0.127.0): de tik die het paneel opent, kan als klik op een kaartje of de koopknop belanden. Die negeren we even.
  let heldenSinds = 0;
  const spooktik = () => performance.now() - heldenSinds < 450;
  const keuzes = {};   // per soort paneel (held of soldaat) de laatst gekozen sleutel
  // Kaartjes (0.125.0 heldenzaal, 0.134.0 alle kazernes, 0.135.0 groot paneel in twee kolommen):
  // links een raster met per eenheid een kaartje (rol, aantal, poppetje, naam, prijs),
  // rechts de gekozene groot: wat hij kan, waarden als balken, kosten per grondstof en de knop.
  // Bij gelijke kaartjes worden alleen teksten en klassen bijgewerkt, zodat geen tik verloren gaat.
  const maak = (tag, klas, tekst) => { const d = document.createElement(tag); if (klas) d.className = klas; if (tekst !== undefined) d.textContent = tekst; return d; };
  const icoon = (naam) => maak('i', `icoon icoon-${naam}`);
  const BALK_KLEUR = ['#c0392b', '#c9a24a', '#4a8ab0', '#5d9c4a'];
  function toonKaarten(balk, lijst, held) {
    const paneel = el('legerpaneel');
    if (paneel.dataset.kaartOpen !== '1') heldenSinds = performance.now();
    paneel.dataset.kaartOpen = '1';
    paneel.dataset.heldOpen = held ? '1' : '';
    paneel.classList.add('groot');
    balk.classList.add('helden');
    const soort = held ? 'held' : 'soldaat';
    let keus = keuzes[soort];
    if (!lijst.some((k) => k.sleutel === keus)) keus = keuzes[soort] = (lijst.find((k) => k.kan) || lijst[0]).sleutel;
    const kies = lijst.find((k) => k.sleutel === keus);
    const teken = soort + ':' + lijst.map((k) => k.sleutel).join() + ':' + keus;
    if (balk.dataset.teken !== teken) {
      balk.dataset.teken = teken;
      const rij = maak('div', 'held-rij' + (held ? '' : ' soldaten'));
      for (const k of lijst) {
        const kaart = maak('button', 'held-kaart' + (k.sleutel === keus ? ' actief' : ''));
        kaart.type = 'button';
        if (held) kaart.dataset.held = k.sleutel; else kaart.dataset.soldaat = k.sleutel;
        const beelden = maak('div', 'held-beelden');
        if (k.portret) { const img = maak('img', 'held-portret'); img.src = k.portret; img.alt = ''; beelden.append(img); }
        const pop = poppetjeVan(k);
        if (pop) { const f = maak('img', 'held-figuur'); f.src = pop; f.alt = ''; beelden.append(f); }
        const prijs = maak('small', 'held-prijs');
        kaart.append(maak('span', 'kaart-rol', k.rol || ''), maak('span', 'kaart-aantal'), beelden, maak('span', 'held-naam', k.naam), prijs);
        kaart.addEventListener('click', () => { if (spooktik()) return; keuzes[soort] = k.sleutel; toonKaarten(balk, lijst, held); });
        rij.append(kaart);
      }
      const info = maak('div', 'held-info');
      const kop = maak('div', 'held-kop');
      const groot = maak('div', 'held-groot');
      if (kies.portret) { const img = maak('img', 'held-portret'); img.src = kies.portret; img.alt = ''; groot.append(img); }
      const pop = poppetjeVan(kies);
      if (pop) { const f = maak('img', 'held-figuur'); f.src = pop; f.alt = ''; groot.append(f); }
      const naam = maak('div', 'held-kopnaam');
      naam.append(maak('div', 'held-naamregel', kies.naam), maak('div', 'held-rolregel', kies.rol || ''));
      kop.append(groot, naam);
      const regels = maak('div', 'held-regels');
      const balken = maak('div', 'held-balken');
      const kosten = maak('div', 'held-kosten');
      const koop = maak('button', 'held-koop');
      koop.type = 'button';
      koop.id = held ? 'held-koop' : 'leger-koop';
      koop.addEventListener('click', () => { if (!spooktik()) leidOp(keuzes[soort]); });
      const scroll = maak('div', 'held-scroll');   // alles behalve de knop; schuift als het niet past
      scroll.append(kop, regels, balken, kosten, maak('div', 'held-waarom'));
      info.append(scroll, koop);
      balk.replaceChildren(rij, info);
      const gekozen = rij.querySelectorAll('.held-kaart')[lijst.indexOf(kies)];
      if (gekozen && gekozen.scrollIntoView && !held) gekozen.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    // Teksten en klassen bijwerken
    const kaartjes = balk.querySelectorAll('.held-kaart');
    lijst.forEach((k, i) => {
      const kaart = kaartjes[i];
      if (!kaart) return;
      kaart.classList.toggle('kanniet', !k.kan);
      const prijs = kaart.querySelector('.held-prijs');
      prijs.replaceChildren(icoon('goud'), document.createTextNode(held ? String(k.prijs).replace(/ gold$/, '') : (k.kort || k.kost).replace(/ gold/, '')));
      prijs.classList.toggle('kort', !!k.goudKort);
      const aantal = kaart.querySelector('.kaart-aantal');
      aantal.textContent = k.aantal ? `×${k.aantal}` : '';
      aantal.hidden = !k.aantal;
    });
    // De gekozene: waarden als balken, ten opzichte van de beste in deze kazerne
    const regels = balk.querySelector('.held-regels');
    const zinnen = held
      ? [['held-ability', `Ability: ${kies.ability}. ${kies.uitleg.ability || ''}`], ['held-passief', `Always: ${kies.uitleg.passief || ''}`]]
      : [['held-tip', kies.tip]];
    regels.replaceChildren(...zinnen.filter(([, t]) => t).map(([klas, t]) => maak('div', klas, t)));
    const balken = balk.querySelector('.held-balken');
    const waarden = kies.waarden || [];
    balken.replaceChildren(...waarden.map((w, i) => {
      const max = Math.max(...lijst.map((k) => (k.waarden && k.waarden[i] ? k.waarden[i].n : 0)), 0.0001);
      const d = maak('div', 'held-balk');
      const r = maak('div', 'balk-regel');
      r.append(maak('span', '', w.naam), maak('b', '', w.tekst));
      const bak = maak('div', 'balk-bak');
      const vul = maak('div', 'balk-vul');
      vul.style.width = `${Math.max(3, Math.round((w.n / max) * 100))}%`;
      vul.style.background = BALK_KLEUR[i % BALK_KLEUR.length];
      bak.append(vul);
      d.append(r, bak);
      return d;
    }));
    balken.hidden = !waarden.length;
    const kosten = balk.querySelector('.held-kosten');
    kosten.replaceChildren(...(kies.kostDelen || []).map((k) => { const c = maak('span', 'kost-chip' + (k.kort ? ' kort' : '')); c.append(icoon(k.icoon), document.createTextNode(k.tekst)); return c; }));
    // Oud tekstje met de stats en kosten (nog gebruikt als er geen kostDelen zijn)
    if (!held && !(kies.kostDelen || []).length && kies.kosten) kosten.textContent = kies.kosten;
    const koop = balk.querySelector('.held-koop');
    koop.textContent = held ? `Buy ${kies.naam.replace(/^(Sister|Sir|Master) /, '').split(' ')[0]} · ${kies.prijs}` : (kies.knopTekst || `Train ${kies.naam}`);
    koop.classList.toggle('kanniet', !kies.kan);
    const waarom = balk.querySelector('.held-waarom');
    waarom.textContent = !kies.kan && kies.waarom ? `Not now: ${kies.waarom}.` : '';
    waarom.hidden = !waarom.textContent;
  }

  return {
    toonBeelden(aantal) {
      beelden = `${aantal} fps`;
      werkStatusBij();
    },
    zetOfflineKlaar() {
      offline = true;
      werkStatusBij();
    },
    toonTegel(tekst) {
      el('tegelinfo').textContent = tekst;
      el('tegelinfo').hidden = !tekst;
    },
    // Een bericht. soort = vijand, economie, leger, verhaal of uitleg.
    // toon = true: ook even in beeld, ook als die soort normaal stil is;
    // false: alleen in het logboek.
    toonMelding(tekst, { soort = 'uitleg', toon, wie } = {}) {
      if (!SOORTEN[soort]) soort = 'uitleg';
      logboek.push({ tekst, soort, tijd: speeltijd(), wie: wie || '' });
      if (logboek.length > 60) logboek.shift();
      if (!el('logboek').hidden) tekenLogboek();
      else {
        ongelezen++;
        zetTeller();
      }
      const inBeeld = toon === undefined ? SOORTEN[soort].toon : toon;
      if (!inBeeld || !el('logboek').hidden) return;
      const regel = document.createElement('div');
      regel.className = `melding soort-${soort}`;
      regel.appendChild(zegel(soort));
      const span = document.createElement('span');
      span.textContent = tekst;
      regel.appendChild(span);
      regel.addEventListener('click', () => regel.remove());
      el('meldingen').appendChild(regel);
      // Hooguit twee tegelijk in beeld: anders zie je de kaart niet meer.
      while (el('meldingen').children.length > 2) el('meldingen').firstChild.remove();
      const woorden = tekst.split(/\s+/).length;
      setTimeout(() => regel.remove(), Math.max(3500, woorden * 330));
    },
    // Het logboek, voor de tests: [{ tekst, soort }].
    logboek: () => logboek.map(({ tekst, soort }) => ({ tekst, soort })),
    zetSpeeltijd(functie) { speeltijd = functie; },
    opNaarStart(functie) {
      el('knop-start').addEventListener('click', functie);
    },
    // De voorraad bovenin: een plaatje en een getal per soort. De namen
    // staan in het paneel dat opent als je de voorraad aantikt.
    //   lijst = [{ sleutel, naam, aantal, slecht }]   (slecht = in het rood)
    //   sleutel kiest het plaatje (icoon-hout), naam is de Engelse naam.
    toonVoorraad(lijst) {
      el('voorraad-lijst').textContent = '';
      const nu = performance.now();
      for (const { sleutel, naam, aantal, slecht } of lijst) {
        const vak = document.createElement('span');
        // Een getal dat net veranderde kleurt een seconde groen (erbij) of rood (eraf).
        const sl = sleutel || naam.toLowerCase();
        const voor = voorraadVorige.get(sl);
        if (typeof aantal === 'number' && typeof voor === 'number' && aantal !== voor) voorraadFlits.set(sl, { omhoog: aantal > voor, tot: nu + 1000 });
        if (typeof aantal === 'number') voorraadVorige.set(sl, aantal);
        const flits = voorraadFlits.get(sl);
        const flitst = flits && flits.tot > nu;
        vak.className = 'grondstof' + (slecht ? ' slecht' : '') + (flitst ? (flits.omhoog ? ' omhoog' : ' omlaag') : '');
        if (flitst) setTimeout(() => vak.classList.remove('omhoog', 'omlaag'), flits.tot - nu);
        vak.dataset.naam = naam;
        vak.dataset.sleutel = sleutel || naam.toLowerCase();
        vak.title = naam;
        const icoon = document.createElement('i');
        icoon.className = `icoon icoon-${sleutel || naam.toLowerCase()}`;
        const getal = document.createElement('b');
        getal.textContent = aantal;
        vak.append(icoon, getal);
        el('voorraad-lijst').appendChild(vak);
      }
      el('voorraad').setAttribute('aria-label', lijst.map((g) => `${g.naam} ${g.aantal}`).join(', '));
      pasBalk();
    },
    // Het paneel over je volk. regels = de zinnen, tarieven = de standen
    // van de belasting [{ naam, uitleg }], gekozen = welke stand aanstaat.
    toonVolk({ regels, tarieven, gekozen, voorraad = [] }) {
      // Alle grondstoffen met plaatje, naam, aantal en de verandering van de laatste minuut.
      const rooster = el('volk-grondstoffen');
      rooster.textContent = '';
      for (const g of voorraad) {
        const vak = document.createElement('div');
        vak.className = 'volk-grond' + (g.slecht ? ' slecht' : '');
        const icoon = document.createElement('i');
        icoon.className = `icoon icoon-${g.sleutel}`;
        const naam = document.createElement('span');
        naam.textContent = g.naam;
        const getal = document.createElement('b');
        getal.textContent = g.max ? `${g.aantal}/${g.max}` : g.aantal;
        vak.append(icoon, naam, getal);
        if (g.max) {
          const balk = document.createElement('span');
          balk.className = 'volk-balk';
          const vul = document.createElement('span');
          vul.style.width = `${Math.max(0, Math.min(100, (100 * g.aantal) / g.max))}%`;
          balk.appendChild(vul);
          vak.appendChild(balk);
        }
        if (Number.isFinite(g.verschil)) {
          const v = document.createElement('small');
          v.textContent = g.verschil > 0 ? `+${g.verschil}` : g.verschil < 0 ? `−${-g.verschil}` : '0';
          v.className = g.verschil > 0 ? 'omhoog' : g.verschil < 0 ? 'omlaag' : '';
          vak.append(v);
        }
        rooster.appendChild(vak);
      }
      el('volk-tekst').textContent = '';
      for (const regel of regels) {
        const p = document.createElement('div');
        p.textContent = regel;
        el('volk-tekst').appendChild(p);
      }
      const balk = el('volk-belasting');
      if (!balk.children.length) {
        tarieven.forEach((tarief, stand) => {
          const knop = document.createElement('button');
          knop.type = 'button';
          knop.dataset.stand = stand;
          knop.append(tarief.naam, document.createElement('small'));
          knop.addEventListener('click', () => kiesBelasting(stand));
          balk.appendChild(knop);
        });
      }
      tarieven.forEach((tarief, stand) => {
        balk.children[stand].classList.toggle('actief', stand === gekozen);
        balk.children[stand].lastChild.textContent = tarief.uitleg;
      });
    },
    opBelasting(functie) {
      kiesBelasting = functie;
    },
    // De aanvallen. kort = wat er bovenin achter het vaantje staat (de tijd
    // tot de volgende aanval, of "Aanval!"), lang = de zin in het paneel
    // over je volk, slecht = in het rood.
    toonStrijd({ kort, lang, slecht }) {
      el('strijdinfo').hidden = !kort;
      el('strijdinfo').classList.toggle('slecht', !!slecht);
      el('strijdinfo').title = lang || '';
      if (el('strijd-kort').textContent !== kort) { el('strijd-kort').textContent = kort; pasBalk(); }
      if (el('volk-strijd').textContent !== lang) el('volk-strijd').textContent = lang || '';
    },
    // Het beginscherm. weergave = 'voorpagina' of 'kaart'.
    // weergave = 'voorpagina', 'kaart' (de levelkaart) of 'keuze' (kaarten: campagnes of modes).
    // battleOpen: Battle is vrijgespeeld (de eerste drie levels gewonnen).
    toonTitel({ open, weergave = 'voorpagina', battleOpen = false }) {
      el('titelscherm').hidden = !open;
      if (!open) { vlaggen.zet(false); return; }
      el('titelscherm').classList.toggle('op-kaart', weergave === 'kaart' || weergave === 'keuze');
      el('titel-beeld').hidden = weergave !== 'voorpagina';
      el('titel-voorpagina').hidden = weergave !== 'voorpagina';
      el('titel-kaart').hidden = weergave !== 'kaart';
      el('titel-keuze').hidden = weergave !== 'keuze';
      el('titel-battle').classList.toggle('op-slot', !battleOpen);
      el('titel-battle').setAttribute('aria-label', battleOpen ? 'Multiplayer' : 'Multiplayer (locked)');
      el('titel-modes').classList.toggle('op-slot', !battleOpen);   // 0.158.0: Modes gaat net als Battle open na level 3
      el('titel-modes').setAttribute('aria-label', battleOpen ? 'Single player' : 'Single player (locked)');
      el('titel-melding').hidden = true;
      el('level-info').hidden = true;
      vlaggen.zet(weergave === 'voorpagina');
    },
    // Een korte melding onder de knoppen van het beginscherm (bijv. waarom Battle nog dicht is).
    toonTitelMelding(tekst) {
      const m = el('titel-melding');
      m.textContent = tekst;
      m.hidden = !tekst;
    },
    // Kaarten om uit te kiezen (de campagnes, de modes).
    // kop = tekst op het lint; kaarten = [{ id, naam, sub, beeld, stand, slot, knoppen: [{ id, tekst, nu }] }];
    // opKies(kaartId, knopId) bij een tik op een kaart (knopId null) of op een knop in een kaart.
    toonKeuze({ kop, kaarten, tekst = '', opKies }) {
      el('titel-keuze').dataset.scherm = kop.toLowerCase();
      el('keuze-kop').querySelector('strong').textContent = kop;
      const vak = el('keuze-kaarten');
      vak.replaceChildren();
      vak.classList.remove('slag');
      for (const k of kaarten) {
        const kaart = document.createElement(k.knoppen ? 'div' : 'button');
        if (!k.knoppen) kaart.type = 'button';
        kaart.className = `keuze-kaart${k.slot ? ' op-slot' : ''}`;
        kaart.dataset.id = k.id;
        const beeld = document.createElement('div');
        beeld.className = 'keuze-beeld';
        if (k.beeld) beeld.style.backgroundImage = `url('${k.beeld}')`;
        if (k.beeldPlek) beeld.style.backgroundPosition = k.beeldPlek;
        if (k.slot) { const s = document.createElement('span'); s.className = 'keuze-slot'; beeld.appendChild(s); }
        kaart.appendChild(beeld);
        if (k.stand) { const st = document.createElement('span'); st.className = 'keuze-stand'; st.textContent = k.stand; kaart.appendChild(st); }
        const naam = document.createElement('div'); naam.className = 'keuze-naam'; naam.textContent = k.naam; kaart.appendChild(naam);
        if (k.sub) { const sub = document.createElement('div'); sub.className = 'keuze-sub'; sub.textContent = k.sub; kaart.appendChild(sub); }
        if (k.knoppen) {
          const rij = document.createElement('div');
          rij.className = 'keuze-rij';
          for (const b of k.knoppen) {
            const knop = document.createElement('button');
            knop.type = 'button';
            const woord = document.createElement('span');
            woord.className = 'keuze-woord';
            woord.textContent = b.tekst;
            knop.appendChild(woord);
            if (b.zwaarden) {   // 0.150.1: moeilijkheid als zwaardjes onder het woord
              const rij = document.createElement('span');
              rij.className = 'keuze-zwaarden';
              for (let z = 0; z < 3; z++) { const zw = document.createElement('i'); if (z >= b.zwaarden) zw.className = 'uit'; rij.appendChild(zw); }
              knop.appendChild(rij);
            }
            knop.setAttribute('aria-label', b.tekst);
            knop.dataset.knop = b.id;
            if (b.nu) knop.classList.add('nu');
            rij.appendChild(knop);
          }
          kaart.appendChild(rij);
        }
        kaart.addEventListener('click', (e) => {
          const knop = e.target.closest('[data-knop]');
          opKies(k.id, knop ? knop.dataset.knop : null);
        });
        vak.appendChild(kaart);
      }
      el('keuze-tekst').textContent = tekst;
    },
    zetKeuzeTekst(tekst) { el('keuze-tekst').textContent = tekst; },
    // Standard (0.154.0): links de slagvelden als kleine kaartjes (een minikaart in ruitvorm), rechts de
    // moeilijkheid, Start en eventueel Continue. velden = [{ id, naam, teken: () => Promise<canvas>, willekeurig }].
    toonSlagveldKeuze({ kop, velden, moeilijk, veld, moeilijkheid, verder, opKies, opStart, opVerder, tegenstanders = [], tegen = null, startTekst = 'Start battle' }) {
      el('titel-keuze').dataset.scherm = kop.toLowerCase();
      el('keuze-kop').querySelector('strong').textContent = kop;
      el('keuze-tekst').textContent = '';
      const vak = el('keuze-kaarten');
      vak.replaceChildren();
      vak.classList.add('slag');
      let gekozen = veld, graad = moeilijkheid, wie = tegen;
      // 0.158.0: tegen wie: een rij portretten boven de slagvelden.
      const links = document.createElement('div');
      links.className = 'slag-links';
      const rijTegen = document.createElement('div');
      rijTegen.className = 'slag-tegen';
      const tegenKnoppen = tegenstanders.map((t) => {
        const k = document.createElement('button');
        k.type = 'button';
        k.className = `slag-held${t.dicht ? ' dicht' : ''}`;
        k.dataset.tegen = t.id;
        const rond = document.createElement('span');
        rond.className = 'slag-portret';
        if (t.portret) rond.style.backgroundImage = `url('beelden/portretten/${t.portret}.jpg')`;
        else rond.classList.add('wapen');
        if (t.dicht) { const sl = document.createElement('span'); sl.className = 'keuze-slot'; rond.appendChild(sl); }
        const nm = document.createElement('span');
        nm.className = 'slag-heldnaam';
        nm.textContent = t.naam;
        k.append(rond, nm);
        k.addEventListener('click', () => {
          if (t.dicht) { el('keuze-tekst').textContent = t.dicht; return; }
          el('keuze-tekst').textContent = '';
          wie = t.id; zet(); opKies(gekozen, graad, wie);
        });
        rijTegen.appendChild(k);
        return k;
      });
      const raster = document.createElement('div');
      raster.className = 'slag-raster';
      const tegels = [];
      for (const v of velden) {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'slag-tegel';
        t.dataset.veld = v.id;
        const ruit = document.createElement('div');
        ruit.className = 'slag-ruit';
        if (v.willekeurig) { ruit.classList.add('willekeurig'); ruit.textContent = v.symbool || '?'; }
        else v.teken().then((c) => { c.className = 'slag-mini'; ruit.appendChild(c); }).catch(() => {});
        const naam = document.createElement('span');
        naam.className = 'slag-naam';
        naam.textContent = v.naam;
        t.append(ruit, naam);
        if (v.record) { const rc = document.createElement('span'); rc.className = 'slag-record'; rc.textContent = v.record; t.append(rc); }   // 0.161.0: Endless: je beste golf
        if (v.gewonnen) { const w = document.createElement('span'); w.className = 'slag-gewonnen'; w.setAttribute('aria-label', 'won'); ruit.appendChild(w); }
        if (v.dicht) { t.classList.add('dicht'); const slot = document.createElement('span'); slot.className = 'keuze-slot'; ruit.appendChild(slot); }
        t.addEventListener('click', () => {
          if (v.dicht) { el('keuze-tekst').textContent = v.dicht; return; }
          el('keuze-tekst').textContent = '';
          gekozen = v.id; zet(); opKies(gekozen, graad, wie);
        });
        raster.appendChild(t);
        tegels.push(t);
      }
      const zij = document.createElement('div');
      zij.className = 'slag-zij';
      const kopje = document.createElement('div');
      kopje.className = 'slag-kopje';
      kopje.textContent = 'Difficulty';
      kopje.hidden = !moeilijk.length;   // Endless heeft geen moeilijkheid
      const rij = document.createElement('div');
      rij.className = 'keuze-rij';
      const graadKnoppen = moeilijk.map((b) => {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.dataset.knop = b.id;
        const woord = document.createElement('span'); woord.className = 'keuze-woord'; woord.textContent = b.tekst; knop.appendChild(woord);
        const zw = document.createElement('span'); zw.className = 'keuze-zwaarden';
        for (let z = 0; z < 3; z++) { const i = document.createElement('i'); if (z >= b.zwaarden) i.className = 'uit'; zw.appendChild(i); }
        knop.appendChild(zw);
        knop.addEventListener('click', () => { graad = b.id; zet(); opKies(gekozen, graad, wie); });
        rij.appendChild(knop);
        return knop;
      });
      const start = document.createElement('button');
      start.type = 'button';
      start.id = 'slag-start';
      start.className = 'slag-plank start';
      start.textContent = startTekst;
      start.addEventListener('click', () => opStart(gekozen, graad));
      const stijl = document.createElement('div');
      stijl.className = 'slag-stijl';
      zij.append(stijl, kopje, rij, start);
      if (verder) {
        const door = document.createElement('button');
        door.type = 'button';
        door.id = 'slag-verder';
        door.className = 'slag-plank';
        door.textContent = 'Continue';
        door.title = verder;
        door.addEventListener('click', opVerder);
        const uitleg = document.createElement('div');
        uitleg.className = 'slag-uitleg';
        uitleg.textContent = verder.replace(/^Continue: /, '');
        zij.append(door, uitleg);
      }
      const zet = () => {
        for (const t of tegels) t.classList.toggle('gekozen', t.dataset.veld === gekozen);
        for (const k of graadKnoppen) k.classList.toggle('nu', k.dataset.knop === graad);
        for (const k of tegenKnoppen) k.classList.toggle('gekozen', k.dataset.tegen === wie);
        const t = tegenstanders.find((x) => x.id === wie);
        stijl.innerHTML = '';
        if (t) { const b = document.createElement('strong'); b.textContent = t.naam; stijl.append(b, document.createTextNode(` ${t.stijl || ''}`)); }
      };
      zet();
      if (tegenstanders.length) { links.append(rijTegen, raster); vak.append(links, zij); } else vak.append(raster, zij);
    },
    // De levelkaart: het schilderij met de weg, de brug en de punten erbovenop.
    // levels = [{ id, naam, portret, x, y (procenten van het beeld), staat: 'open'|'gewonnen'|'dicht'|'nu'|'later' }].
    // kaartdata = data/levelkaart.json (beeld, route, brug, pos per level).
    toonLevelkaart(levels, opKies, tekst = '', kaartdata) {
      const NS = 'http://www.w3.org/2000/svg';
      const B = kaartdata.breedte, H = kaartdata.hoogte;   // we tekenen in pixels van het schilderij
      const doek = el('kaart-doek');
      doek.replaceChildren();
      const vlak = document.createElement('div');
      vlak.className = 'kaartvlak';
      vlak.style.aspectRatio = `${B} / ${H}`;
      const beeld = document.createElement('img');
      beeld.className = 'kaartbeeld';
      beeld.src = kaartdata.beeld;
      beeld.alt = '';
      beeld.decoding = 'async';
      vlak.appendChild(beeld);
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      const maak = (naam, attr, tekstInhoud) => {
        const n = document.createElementNS(NS, naam);
        for (const [k, v] of Object.entries(attr)) n.setAttribute(k, v);
        if (tekstInhoud !== undefined) n.textContent = tekstInhoud;
        return n;
      };
      const R = kaartdata.straal || 62;   // straal van een punt
      const KLEUR = { open: '#e0b94a', gewonnen: '#6ea65a', dicht: '#8b8b82', later: '#8b8b82', nu: '#c8372b' };

      // De brug over de kloof: de weg is daar op het schilderij onderbroken.
      // Hij steekt aan beide kanten een stuk over de rand, zodat je hem ook ziet naast het portret.
      // 0.150.0: alleen als de kaart een brug en een route heeft (de nieuwe kaart niet).
      if (kaartdata.brug) {
      const [ax, ay] = [kaartdata.brug.van[0] * B, kaartdata.brug.van[1] * H];
      const [cx, cy] = [kaartdata.brug.naar[0] * B, kaartdata.brug.naar[1] * H];
      const kaal = Math.hypot(cx - ax, cy - ay);
      const [ux, uy] = [(cx - ax) / kaal, (cy - ay) / kaal];
      const OVER = 46;
      const [bx1, by1] = [ax - ux * OVER, ay - uy * OVER];
      const lengte = kaal + 2 * OVER;
      const hoek = (Math.atan2(cy - ay, cx - ax) * 180) / Math.PI;
      const brug = maak('g', { class: 'brug', transform: `translate(${bx1} ${by1}) rotate(${hoek})` });
      brug.appendChild(maak('rect', { x: -6, y: -22, width: lengte + 12, height: 52, rx: 8, class: 'brug-schaduw' }));
      brug.appendChild(maak('rect', { x: 0, y: -26, width: lengte, height: 52, rx: 6, class: 'brug-dek' }));
      for (let k = 18; k < lengte - 6; k += 24) brug.appendChild(maak('line', { x1: k, y1: -26, x2: k, y2: 26, class: 'brug-plank' }));
      brug.appendChild(maak('rect', { x: -10, y: -34, width: lengte + 20, height: 9, rx: 4, class: 'brug-leuning' }));
      brug.appendChild(maak('rect', { x: -10, y: 25, width: lengte + 20, height: 9, rx: 4, class: 'brug-leuning' }));
      for (const [k, y] of [[-10, -34], [lengte + 4, -34], [-10, 25], [lengte + 4, 25]]) brug.appendChild(maak('rect', { x: k, y: y - 5, width: 12, height: 19, rx: 3, class: 'brug-paal' }));
      svg.appendChild(brug);
      }

      // De weg kleurt goud tot het laatst gewonnen level (ook als je de proloog oversloeg).
      if (kaartdata.route) {
      const route = kaartdata.route.map(([x, y]) => `${(x * B).toFixed(1)} ${(y * H).toFixed(1)}`).join(' L ');
      let tot = 0;
      for (let i = 0; i + 1 < levels.length; i++) {
        if (levels[i].staat === 'gewonnen' || (i === 0 && levels[1].staat === 'gewonnen')) tot = kaartdata.pos[String(levels[i + 1].id)] ?? tot;
        else break;
      }
      if (tot > 0) {
        for (const klasse of ['weg-rand', 'weg-goud']) {
          svg.appendChild(maak('path', { d: `M ${route}`, class: klasse, pathLength: 1000, 'stroke-dasharray': `${Math.round(tot * 1000)} 1001` }));
        }
      }
      }

      const defs = maak('defs', {});
      const knip = maak('clipPath', { id: 'rond-portret', clipPathUnits: 'objectBoundingBox' });
      knip.appendChild(maak('circle', { cx: 0.5, cy: 0.5, r: 0.5 }));
      defs.appendChild(knip);
      svg.appendChild(defs);

      for (const l of levels) {
        const x = (l.x / 100) * B, y = (l.y / 100) * H;
        const groep = maak('g', { class: `punt ${l.staat}`, 'data-id': l.id, tabindex: 0 });
        groep.appendChild(maak('circle', { cx: x, cy: y, r: R + 26, class: 'tikvlak' }));
        groep.appendChild(maak('circle', { cx: x, cy: y, r: R + 5, class: 'rand' }));
        groep.appendChild(maak('circle', { cx: x, cy: y, r: R, class: 'rond', stroke: KLEUR[l.staat] || KLEUR.open }));
        if (l.portret) groep.appendChild(maak('image', { href: `beelden/portretten/${l.portret}.jpg`, x: x - (R - 5), y: y - (R - 5), width: 2 * (R - 5), height: 2 * (R - 5), 'clip-path': 'url(#rond-portret)', class: 'gezicht' }));
        // De stand van een punt: een groen zegel met vinkje, of een slot. Geen cijfers.
        if (l.staat === 'gewonnen' || l.staat === 'dicht' || l.staat === 'later') {
          const sx = x + R * 0.74, sy = y + R * 0.74;
          const zegel = maak('g', { class: 'zegel', transform: `translate(${sx} ${sy})` });
          zegel.appendChild(maak('circle', { r: 25, class: 'zegel-rond' }));
          if (l.staat === 'gewonnen') {
            zegel.appendChild(maak('path', { d: 'M -11 1 L -3 9 L 12 -9', class: 'vinkje' }));
          } else {
            zegel.appendChild(maak('path', { d: 'M -6 -2 L -6 -8 A 6 6 0 0 1 6 -8 L 6 -2', class: 'beugel' }));
            zegel.appendChild(maak('rect', { x: -10, y: -3, width: 20, height: 15, rx: 3, class: 'slot' }));
          }
          groep.appendChild(zegel);
        }
        // De naam staat onder het punt; bij Grauwvoort erboven, want onder zit Witte Dijk dichtbij.
        if (kaartdata.namen !== false) groep.appendChild(maak('text', { x, y: l.id === 7 ? y - R - 22 : y + R + 46, class: 'naam' }, l.naam));   // de nieuwe kaart heeft de namen al in het schilderij
        svg.appendChild(groep);
      }
      svg.addEventListener('click', (e) => {
        const g = e.target.closest('.punt');
        if (g) opKies(Number(g.dataset.id));
      });
      vlak.appendChild(svg);
      doek.appendChild(vlak);
      el('kaart-tekst').textContent = tekst;
    },
    // 0.197.0: het informatiescherm van een level op de levelkaart.
    // info = { titel, heer, portret, kasteel, moeite (1-5), moeiteNaam, lore, dicht (tekst als het level op slot zit),
    //          goud, diamanten, eerste, ontgrendel: [naam], kaart: () => Promise<canvas>, speelTekst };
    // opSpeel en opTerug bij een tik op Play en Back. info null = dicht.
    toonLevelInfo(info, { opSpeel, opTerug } = {}) {
      const vak = el('level-info');
      if (!info) { vak.hidden = true; return; }
      el('li-titel').textContent = info.titel;
      const portret = el('li-portret');
      portret.style.backgroundImage = info.portret ? `url('beelden/portretten/${info.portret}.jpg')` : '';
      el('li-heer').textContent = info.heer || '';
      el('li-kasteel').textContent = info.kasteel || '';
      const moeite = el('li-moeite');
      moeite.replaceChildren();
      const rij = document.createElement('span');
      rij.className = 'li-zwaarden';
      for (let z = 0; z < 5; z++) { const i = document.createElement('i'); if (z >= info.moeite) i.className = 'uit'; rij.appendChild(i); }
      const woord = document.createElement('span');
      woord.className = 'li-moeite-naam';
      woord.textContent = info.moeiteNaam || '';
      moeite.append(rij, woord);
      moeite.setAttribute('aria-label', `Difficulty ${info.moeite} of 5: ${info.moeiteNaam || ''}`);
      const lore = el('li-lore');
      lore.classList.toggle('dicht', !!info.dicht);
      lore.textContent = info.dicht ? info.dicht : info.lore || '';
      const kaart = el('li-kaart');
      kaart.replaceChildren();
      kaart.classList.toggle('dicht', !!info.dicht);
      if (info.kaart) info.kaart().then((c) => { if (el('li-titel').textContent !== info.titel) return; const kopie = document.createElement('canvas'); kopie.width = c.width; kopie.height = c.height; kopie.getContext('2d').drawImage(c, 0, 0); kopie.className = 'li-mini'; kaart.replaceChildren(kopie); }).catch(() => {});
      const buit = el('li-buit');
      buit.replaceChildren();
      const bedrag = (soort, n) => { const s = document.createElement('span'); s.className = 'bedrag'; const m = document.createElement('i'); m.className = `munt munt-${soort}`; s.append(m, document.createTextNode(String(n))); return s; };
      if (info.goud) buit.appendChild(bedrag('goud', info.goud));
      if (info.diamanten) buit.appendChild(bedrag('diamant', info.diamanten));
      if (info.eerste === false) { const k = document.createElement('small'); k.textContent = 'won before'; buit.appendChild(k); }
      const ontgrendel = el('li-ontgrendel');
      ontgrendel.replaceChildren();
      for (const n of info.ontgrendel || []) { const c = document.createElement('span'); c.className = 'li-chip'; c.textContent = n; ontgrendel.appendChild(c); }
      const speel = el('li-speel');
      speel.disabled = !!info.dicht;
      speel.textContent = info.dicht ? 'Locked' : info.speelTekst || 'Play';
      speel.onclick = () => { if (!info.dicht && opSpeel) opSpeel(); };
      el('li-terug').onclick = () => { vak.hidden = true; if (opTerug) opTerug(); };
      vak.onclick = (e) => { if (e.target === vak) el('li-terug').click(); };   // naast het paneel tikken = terug
      vak.hidden = false;
    },
    opTitel({ campagne, battle, modes, kaartTerug, keuzeTerug }) {
      el('titel-campagne').addEventListener('click', campagne);
      el('titel-battle').addEventListener('click', battle);
      el('titel-modes').addEventListener('click', modes);
      el('kaart-terug').addEventListener('click', kaartTerug);
      el('keuze-terug').addEventListener('click', keuzeTerug);
    },
    // Het menu. items = [{ groep, naam, tekst, sleutel, nu, kan }] (groep zet een kopje neer
    // als hij verschilt van de vorige), nu = tekst bovenaan.
    toonMenu({ open, nu = '', items = [] }) {
      el('menu').hidden = !open;
      if (!open) return;
      el('menu-nu').textContent = nu;
      el('menu-lijst').replaceChildren();
      let groep = null;
      for (const it of items) {
        if (it.groep !== groep) {
          groep = it.groep;
          const kop = document.createElement('div');
          kop.className = 'groep';
          kop.textContent = groep;
          el('menu-lijst').appendChild(kop);
        }
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.dataset.sleutel = it.sleutel;
        knop.disabled = it.kan === false;
        knop.classList.toggle('nu', !!it.nu);
        knop.textContent = it.naam;
        if (it.tekst) {
          const klein = document.createElement('small');
          klein.textContent = it.tekst;
          knop.appendChild(klein);
        }
        el('menu-lijst').appendChild(knop);
      }
    },
    // De rol rechtsonder: functie() geeft { titel, tegen, tekst, taak, portret }.
    opDoel(functie) {
      el('knop-menu').addEventListener('click', () => {
        if (!el('doelpaneel').hidden) { klapDoel(false); return; }
        const d = functie();
        el('doel-titel').textContent = d.titel || '';
        el('doel-tegen').textContent = d.tegen || '';
        el('doel-tegen').hidden = !d.tegen;
        el('doel-tekst').textContent = d.tekst || '';
        el('doel-taak').textContent = d.taak || '';
        // 0.193.0: de taak van rechtsboven (die na een paar seconden vervaagt) staat hier ook.
        const nu = el('taak').hidden ? '' : el('taak').textContent;
        el('doel-nu').textContent = nu ? `Now: ${nu}` : '';
        el('doel-nu').hidden = !nu;
        el('doel-portret').hidden = !d.portret;
        if (d.portret) el('doel-portret').src = `beelden/portretten/${d.portret}.jpg`;
        klapInstellingen(false);
        klapDoel(true);
      });
    },
    // De klok linksboven onder de adviseur: wanneer de volgende aanval komt (level met een hut om te houden).
    // klok = { seconden, golf, totaal }; null haalt hem weg.
    toonAanvalKlok(klok) {
      const vak = el('aanvalklok');
      if (!klok) { vak.hidden = true; return; }
      // Een golf is nog bezig: laat zien hoeveel mannen er nog zijn (de klok wacht).
      if (klok.over !== undefined) {
        el('aanvalklok-label').textContent = 'Raiders';
        el('aanvalklok-tijd').textContent = `${klok.over} left`;
        el('aanvalklok-golf').textContent = `Wave ${klok.golf} of ${klok.totaal}`;
        vak.classList.remove('dichtbij');
        vak.hidden = false;
        return;
      }
      el('aanvalklok-label').textContent = 'Next attack';
      const m = Math.floor(klok.seconden / 60);
      const sec = String(klok.seconden % 60).padStart(2, '0');
      // De laatste tien seconden tikt de klok.
      if (klok.seconden <= 10 && klok.seconden > 0 && el('aanvalklok-tijd').textContent !== `${m}:${sec}`) geluid.speel('countdown_tick');
      el('aanvalklok-tijd').textContent = `${m}:${sec}`;
      el('aanvalklok-golf').textContent = `Wave ${klok.golf} of ${klok.totaal}`;
      vak.classList.toggle('dichtbij', klok.seconden <= 15);
      vak.hidden = false;
    },
    // De taak van nu, rechtsboven (leeg = weg). 0.193.0: een vaste zin blijft niet de hele tijd staan.
    // Bij een nieuwe taak komt hij in beeld en na TAAK_ZICHTBAAR ms vervaagt hij. Alleen andere cijfers
    // halen hem niet terug; een andere zin wel. Met { blijf: true } (een lopende klok of teller: hut,
    // golven, Endless, loodsen) blijft hij staan (besluit Karel 11 dec). De taak staat ook in de rol.
    toonTaak(tekst, { blijf = false } = {}) {
      const vak = el('taak');
      vak.textContent = tekst || '';
      if (!tekst) { vak.hidden = true; taakKern = ''; clearTimeout(taakKlok); return; }
      if (blijf) { taakKern = ''; clearTimeout(taakKlok); vak.hidden = false; vak.classList.remove('vervaagd'); return; }
      const kern = tekst.replace(/\d+/g, '#');
      if (kern === taakKern && !vak.hidden) return;
      taakKern = kern;
      vak.hidden = false;
      vak.classList.remove('vervaagd');
      clearTimeout(taakKlok);
      taakKlok = setTimeout(() => vak.classList.add('vervaagd'), TAAK_ZICHTBAAR);
    },
    // Proloog: een scène van een paar kaarten [{ naam, portret, tekst }].
    // Tik Next voor de volgende; na de laatste roept hij klaar() aan.
    toonScene(kaarten, klaar) {
      let i = 0;
      const toon = () => {
        const k = kaarten[i];
        el('scene-wie').textContent = k.naam || '';
        el('scene-tekst').textContent = k.tekst || '';
        zetPortret('scene-portret', k.portret ? { naam: k.naam, portret: k.portret } : null);
        el('scene-verder').textContent = i === kaarten.length - 1 ? 'To the map' : 'Next';
      };
      el('scene-verder').onclick = () => {
        if (i < kaarten.length - 1) { i++; toon(); return; }
        el('scene').hidden = true;
        klaar();
      };
      toon();
      el('meldingen').textContent = '';   // de scène staat alleen in beeld
      el('scene').hidden = false;
    },
    // De knoppen achter het tandwiel. Na een keuze gaat het menu dicht.
    opMenuActies({ opslaan, levels, hoofdmenu }) {
      el('knop-opslaan').addEventListener('click', () => { klapInstellingen(false); opslaan(); });
      el('knop-levels').addEventListener('click', () => { klapInstellingen(false); levels(); });
      el('knop-hoofdmenu').addEventListener('click', () => { klapInstellingen(false); hoofdmenu(); });
    },
    opMenu(functie) {
      el('knop-levels').addEventListener('click', functie);
      el('menu-sluit').addEventListener('click', () => (el('menu').hidden = true));
    },
    opMenuKeuze(functie) {
      el('menu-lijst').addEventListener('click', (e) => {
        const knop = e.target.closest('button');
        if (knop && !knop.disabled) functie(knop.dataset.sleutel);
      });
    },
    // Het verhaalbeeld voor een level: een schilderij met onderin de tekst.
    // Het blijft eerst altijd zoveel seconden staan (geen overslaan). Daarna
    // verschijnt de knop "Continue to level": wie nog niet klaar is met lezen,
    // tikt pas als hij zover is. Dan pas geeft de belofte terug.
    // Ontbreekt het beeld, dan blijft de tekst op donker.
    // vanzelf (0.159.0, Standard en Endless): geen knop; na de seconden (en het laden) gaat het scherm zelf weg.
    // reserve: dit beeld als beeld ontbreekt. zonderLint: geen blauw lint en geen tekst (Standard, Endless).
    toonVerhaalbeeld({ beeld = '', tekst = '', seconden = 10, wachtOp = null, vanzelf = false, reserve = '', zonderLint = false }) {
      return new Promise((klaar) => {
        const plaat = el('verhaalbeeld-plaat');
        const verder = el('verhaalbeeld-verder');
        // Eerst los laden: een ontbrekend bestand mag de foutmelding niet oproepen.
        plaat.hidden = true;
        if (beeld) {
          const proef = new Image();
          proef.onload = () => { plaat.src = proef.src; plaat.hidden = false; };
          if (reserve) proef.onerror = () => { proef.onerror = null; proef.src = reserve; };
          proef.src = beeld;
        }
        el('verhaalbeeld-tekst').textContent = tekst;
        const balk = el('verhaalbeeld-balk').firstElementChild;
        balk.style.animation = 'none';
        void balk.offsetWidth;
        balk.style.animation = `verhaalbalk ${seconden}s linear forwards`;
        verder.hidden = true;
        el('verhaalbeeld').classList.remove('klaar');
        el('verhaalbeeld').classList.toggle('zonder-lint', zonderLint);
        el('verhaalbeeld').hidden = false;
        geluid.speel('hourglass');
        const sluit = () => {
          verder.removeEventListener('click', sluit);
          verder.hidden = true;
          el('verhaalbeeld').hidden = true;
          klaar();
        };
        // 0.149.0: minstens zoveel seconden, en langer als het level nog niet klaar is (wachtOp).
        Promise.all([new Promise((ok) => setTimeout(ok, seconden * 1000)), wachtOp]).then(() => {
          // Het laden is "klaar": zandloper stil, balk weg, knop erbij.
          el('verhaalbeeld').classList.add('klaar');
          if (vanzelf) { sluit(); return; }
          verder.hidden = false;
          verder.addEventListener('click', sluit);
        });
      });
    },
    // De intro van een missie.
    // De briefing voor een level. spreker = { naam, portret } van wie vertelt,
    // tegen = { naam, portret } van de heer, extra = regels onder de tekst.
    toonMissie({ open, titel = '', tekst = '', spreker = null, tegen = null, extra = [] }) {
      el('missie').hidden = !open;
      if (!open) return;
      el('missie-titel').textContent = titel;
      el('missie-tekst').textContent = tekst;
      zetPortret('missie-portret', spreker);
      el('missie-wie').textContent = spreker ? spreker.naam : '';
      zetPortret('missie-heer', tegen);
      el('missie-heer-naam').textContent = tegen ? tegen.naam : '';
      el('missie-tegen').hidden = !tegen;
      const lijst = el('missie-extra');
      lijst.textContent = '';
      for (const r of extra) {
        const regel = document.createElement('div');
        regel.textContent = r;
        lijst.appendChild(regel);
      }
    },
    // Een bericht in de verhaalbalk: portret, naam en tekst. Komen er meer
    // tegelijk, dan wachten ze op hun beurt. Tik om het weg te halen.
    toonVerhaal({ naam, portret, tekst }) {
      geluid.speel('dialogue_blip');
      logboek.push({ tekst, soort: 'verhaal', tijd: speeltijd(), wie: naam });
      if (!el('logboek').hidden) tekenLogboek();
      else { ongelezen++; zetTeller(); }
      verhaalRij.push({ naam, portret, tekst });
      if (el('verhaal').hidden) volgendVerhaal();
    },
    verbergVerhaal() {
      verhaalRij.length = 0;
      clearTimeout(verhaalKlok);
      el('verhaal').hidden = true;
      zetAdviseur(null);
    },
    opMissieBegin(functie) {
      el('missie-begin').addEventListener('click', functie);
    },
    opVolgende(functie) {
      el('einde-volgende').addEventListener('click', functie);
    },
    // Het venster bij winst of verlies. verder = de knop "Verder spelen" tonen.
    // portret = { naam, portret } bij de terugblik; wessel = het voorwerp van
    // Wessel (tekst); erbij = wat je vrijspeelt (tekst).
    toonEinde({ open, titel = '', tekst = '', verder = false, verloren = false, volgende = false, portret = null, wessel = '', erbij = '', verderNaam = 'Keep playing', opnieuwNaam = 'Start over', verderUit = false }) {
      el('einde').hidden = !open;
      if (!open) return;
      if (erbij && !verloren) geluid.speel('unit_unlocked', { wacht: 600 });
      el('einde').classList.toggle('verloren', verloren);
      el('einde-titel').textContent = titel;
      el('einde-tekst').textContent = tekst;
      zetPortret('einde-portret', portret);
      el('einde-wessel').hidden = !wessel;
      el('einde-wessel-tekst').textContent = wessel;
      el('einde-erbij').hidden = !erbij;
      el('einde-erbij').textContent = erbij;
      el('einde-verder').hidden = !verder;
      el('einde-verder').textContent = verderNaam;   // 0.186.0: duel: Rematch en Leave
      el('einde-verder').disabled = !!verderUit;
      el('einde-opnieuw').textContent = opnieuwNaam;
      el('einde-volgende').hidden = !volgende;
    },
    opVerder(functie) {
      el('einde-verder').addEventListener('click', functie);
    },
    opEindeOpnieuw(functie) {
      el('einde-opnieuw').addEventListener('click', functie);
    },
    // Het paneel van de kazerne. open = laten zien, regels = de zinnen,
    // knoppen = [{ sleutel, naam, kost, kan }] (kan = false: dof).
    toonKazerne({ open, regels = [], knoppen = [], kop = null }) {
      el('legerpaneel').hidden = !open;
      if (!open) { el('legerpaneel').dataset.heldOpen = ''; el('legerpaneel').dataset.kaartOpen = ''; el('legerpaneel').classList.remove('groot'); return; }
      el('leger-titel').textContent = kop ? kop.titel : '';
      el('leger-chips').replaceChildren(...(kop ? kop.chips : []).map((c) => { const d = document.createElement('span'); d.className = 'leger-chip'; if (c.titel) d.title = c.titel; d.append(icoon(c.icoon), document.createTextNode(c.tekst)); return d; }));
      klapVolk(false);
      el('handelpaneel').hidden = true;
      el('havenpaneel').hidden = true;
      el('leger-tekst').textContent = '';
      for (const regel of regels) {
        const p = document.createElement('div');
        p.textContent = regel;
        el('leger-tekst').appendChild(p);
      }
      const balk = el('leger-opleiden');
      // Alle kazernes (0.134.0): kaartjes met poppetje, daaronder wat hij kan, stats en de knop Train (of Buy).
      if (knoppen.length) toonKaarten(balk, knoppen, !!knoppen[0].held);
      else { balk.classList.remove('helden'); balk.dataset.teken = ''; balk.replaceChildren(); el('legerpaneel').classList.remove('groot'); el('legerpaneel').dataset.kaartOpen = ''; }
    },
    // Het paneel van de voorraadkamer: verkopen voor goud.
    //   knoppen = [{ sleutel, naam, kost, kan }]
    // Het bouw- of legerpaneel rechtsonder dicht (de havenles, na het bouwen).
    sluitPaneel() { zetPaneel(null); },
    // 0.211.0: een tik op een soldaat sluit het bouwmenu (ook een bouwwerk dat klaarstaat) en opent het legermenu.
    naarLegerMenu() { resetBouw(); legerBegin(); el('leger-groepen').scrollLeft = 0; zetPaneel('leger'); },
    // Staat de bouwbalk open (of zet je net iets neer)? Dan stuur je geen soldaten (0.202.0, Karel).
    bouwMenuOpen() { return paneel === 'bouw' || bouwtNu; },
    toonHandel({ open, regels = [], knoppen = [], haven = false }, opVerkoop) {
      // Net geopend door een tik op de kaart? Dan geen 'spooktik': de klik die de browser na
      // die tik stuurt mag niet op Close of een verkoopknop landen die nu onder de vinger ligt.
      if (open && el('handelpaneel').hidden) handelOpen = performance.now();
      el('handelpaneel').hidden = !open;
      el('havenpaneel').hidden = true;
      if (!open) return;
      el('handelpaneel').classList.toggle('haven', haven);
      klapVolk(false);
      el('legerpaneel').hidden = true;
      el('handel-tekst').replaceChildren(...regels.map((r) => { const p = document.createElement('div'); p.textContent = r; return p; }));
      const balk = el('handel-knoppen');
      // Dezelfde knoppen bijwerken in plaats van vervangen: anders mis je een
      // tik als de voorraad net verandert terwijl je drukt.
      const teken = knoppen.map((k) => k.sleutel).join();
      if (balk.dataset.teken !== teken) {
        balk.dataset.teken = teken;
        balk.replaceChildren(...knoppen.map((k) => {
          const knop = document.createElement('button');
          knop.type = 'button';
          knop.dataset.verkoop = k.sleutel;
          knop.append(document.createElement('span'), document.createElement('small'));
          knop.addEventListener('click', () => { if (!spookTik()) verkoopActie(k.sleutel); });
          return knop;
        }));
      }
      verkoopActie = opVerkoop;
      knoppen.forEach((k, i) => {
        const knop = balk.children[i];
        knop.firstChild.textContent = k.naam;
        knop.lastChild.textContent = k.kost;
        knop.classList.toggle('kanniet', !k.kan);
        knop.classList.toggle('gekozen', !!k.gekozen);
        knop.lastChild.hidden = !k.kost;
      });
    },
    // De haven (0.119.0): een handelsbord. Tikken op een goed of een hoeveelheid kiest alleen;
    // pas de bevestigknop voert de bestelling uit.
    //   schip = { tekst, voortgang (0..1 of null) }, modi/partijen/goederen = knoppen met sleutel
    //   som = { tekst, sub }, bevestig = { tekst, kan }, herhaal = { aan } (0.140.0: knop Repeat)
    toonHaven({ open, goud = 0, schip = {}, modi = [], partijen = [], goederen = [], som = {}, bevestig = {}, herhaal = {} }, opActie) {
      const paneel = el('havenpaneel');
      if (open && paneel.hidden) handelOpen = performance.now();
      paneel.hidden = !open;
      if (!open) return;
      el('handelpaneel').hidden = true;
      klapVolk(false);
      el('legerpaneel').hidden = true;
      havenActie = opActie;
      el('haven-schip-tekst').textContent = schip.tekst || '';
      el('haven-goud').lastChild.textContent = goud;
      const reis = el('haven-reis');
      reis.hidden = schip.voortgang == null;
      if (schip.voortgang != null) reis.firstChild.style.width = `${Math.round(100 * schip.voortgang)}%`;
      // Dezelfde knoppen bijwerken in plaats van vervangen (een tik gaat anders verloren).
      const vul = (doel, lijst, maak) => {
        const teken = lijst.map((k) => k.sleutel).join();
        if (doel.dataset.teken !== teken) {
          doel.dataset.teken = teken;
          doel.replaceChildren(...lijst.map((k) => {
            const knop = maak(k);
            knop.type = 'button';
            knop.dataset.haven = k.sleutel;
            knop.addEventListener('click', () => { if (!spookTik()) havenActie(k.sleutel); });
            return knop;
          }));
        }
        lijst.forEach((k, i) => {
          const knop = doel.children[i];
          knop.classList.toggle('gekozen', !!k.gekozen);
          knop.classList.toggle('kanniet', k.kan === false);
          const tekst = knop.querySelector('.t');
          if (tekst) tekst.textContent = k.naam;
          const prijs = knop.querySelector('.p');
          if (prijs) prijs.textContent = k.prijs || '';
          const voorraad = knop.querySelector('.v');
          if (voorraad) voorraad.textContent = k.voorraad == null ? '' : `Have ${k.voorraad}`;
        });
      };
      const tekstKnop = (k) => { const b = document.createElement('button'); const t = document.createElement('span'); t.className = 't'; b.append(t); return b; };
      vul(el('haven-modus'), modi, tekstKnop);
      vul(el('haven-partij'), partijen, tekstKnop);
      vul(el('haven-goederen'), goederen, (k) => {
        const b = document.createElement('button');
        const i = document.createElement('i');
        i.className = `icoon icoon-${k.n}`;
        const t = document.createElement('span'); t.className = 't';
        const p = document.createElement('small'); p.className = 'p';
        const v = document.createElement('small'); v.className = 'v';
        b.append(i, t, p, v);
        return b;
      });
      el('haven-som').firstChild.textContent = som.tekst || '';
      el('haven-som').lastChild.textContent = som.sub || '';
      const ok = el('haven-bevestig');
      ok.textContent = bevestig.tekst || '';
      ok.classList.toggle('kanniet', !bevestig.kan);
      ok.classList.toggle('verkoop', !!bevestig.verkoop);
      if (!ok.dataset.gebonden) {
        ok.dataset.gebonden = '1';
        ok.addEventListener('click', () => { if (!spookTik()) havenActie('bevestig'); });
      }
      const rep = el('haven-herhaal');
      rep.classList.toggle('gekozen', !!herhaal.aan);
      rep.textContent = herhaal.aan ? 'Repeat: on' : 'Repeat';
      if (!rep.dataset.gebonden) {
        rep.dataset.gebonden = '1';
        rep.addEventListener('click', () => { if (!spookTik()) havenActie('herhaal'); });
      }
    },
    opHavenSluit(functie) {
      el('haven-sluit').addEventListener('click', (ev) => { if (!spookTik()) functie(ev); });
    },
    opHandelSluit(functie) {
      el('handel-sluit').addEventListener('click', (ev) => { if (!spookTik()) functie(ev); });
    },
    opOpleiden(functie) {
      leidOp = functie;
    },
    opKazerneSluit(functie) {
      el('leger-sluit').addEventListener('click', functie);
    },
    // De knoppen en de uitleg voor je soldaten.
    //   zichtbaar = de knoppen tonen, hint = de zin erboven,
    //   kader = de knop Kader staat aan, gekozen = er is iemand gekozen
    toonLeger({ zichtbaar, hint, kader, gekozen, bouw = null, ontkoppel = false, formatie = null, houd = null, held = null, gracht = null }) {
      this.toonHeld(held);
      // Kies je soldaten op de kaart, dan gaat het zwaard vanzelf open.
      if (gekozen && !legerStand.gekozen && paneel !== 'bouw') paneel = 'leger';
      legerStand = { zichtbaar, gekozen };
      zetPaneel(paneel);
      el('legerhint').textContent = hint || '';
      el('legerhint').hidden = !hint;
      el('knop-kader').classList.toggle('actief', !!kader);
      el('knop-niets').hidden = !gekozen;
      // Formatie (0.121.0): de knop toont de formatie die het volgende bevel krijgt; Hold is aan als alle gekozenen vasthouden.
      el('knop-formatie').hidden = !formatie;
      if (formatie) el('knop-formatie').querySelector('span').textContent = formatie;
      el('knop-formatie').setAttribute('aria-label', formatie ? `Formation: ${formatie}` : 'Formation');
      el('knop-houd').hidden = !houd;
      el('knop-houd').classList.toggle('actief', !!(houd && houd.aan));
      // De knop Build verschijnt als er een ingenieur gekozen is; die opent het menu met wat hij kan bouwen.
      // bouw = { menu, trebuchet: { actief, tekst }, ballista: { actief, tekst } }
      el('knop-bouw').hidden = !bouw;
      el('knop-bouw').classList.toggle('actief', !!(bouw && bouw.menu));
      for (const naam of ['trebuchet', 'ballista', 'mortier']) {
        const knop = el(`knop-${naam}`);
        const b = bouw && bouw.menu ? bouw[naam] : null;
        knop.hidden = !b;
        knop.classList.toggle('actief', !!(b && b.actief));
        if (b) knop.textContent = b.tekst;
      }
      // 0.205.0: Dig moat verschijnt als er een Moat Digger gekozen is. gracht = { actief, tekst } of null.
      el('knop-gracht').hidden = !gracht;
      el('knop-gracht').classList.toggle('actief', !!(gracht && gracht.actief));
      if (gracht) el('knop-gracht').textContent = gracht.tekst;
      // De knop Release crew verschijnt als er een trebuchet of ballista gekozen is.
      el('knop-ontkoppel').hidden = !ontkoppel;
    },
    opFormatie(functie) {
      el('knop-formatie').addEventListener('click', functie);
    },
    opHoud(functie) {
      el('knop-houd').addEventListener('click', functie);
    },
    // De abilityknop van de gekozen held (0.125.0): stand = { naam, wacht (seconden), actief } of null.
    toonHeld(stand) {
      const knop = el('knop-held');
      knop.hidden = !stand;
      if (!stand) { heldWasWacht = false; return; }
      // Weer klaar (0.133.0): een korte ting en de knop pulseert even.
      const klaar = !stand.actief && !(stand.wacht > 0);
      if (klaar && heldWasWacht) { geluid.speel('unit_unlocked'); knop.classList.remove('klaar'); void knop.offsetWidth; knop.classList.add('klaar'); }
      heldWasWacht = stand.actief || stand.wacht > 0;
      if (stand.actief && !knop.classList.contains('actief')) { knop.classList.remove('gebruikt'); void knop.offsetWidth; knop.classList.add('gebruikt'); }
      knop.textContent = stand.actief ? `${stand.naam}!` : stand.wacht > 0 ? `${stand.naam} ${stand.wacht}s` : stand.naam;
      knop.classList.toggle('actief', !!stand.actief);
      knop.classList.toggle('wacht', !stand.actief && stand.wacht > 0);
    },
    opHeld(functie) {
      el('knop-held').addEventListener('click', functie);
    },
    opOntkoppel(functie) {
      el('knop-ontkoppel').addEventListener('click', functie);
    },
    opBouw(functie) {
      el('knop-bouw').addEventListener('click', functie);
    },
    opTrebuchet(functie) {
      el('knop-trebuchet').addEventListener('click', functie);
    },
    opBallista(functie) {
      el('knop-ballista').addEventListener('click', functie);
    },
    opMortier(functie) {
      el('knop-mortier').addEventListener('click', functie);
    },
    opGracht(functie) {
      el('knop-gracht').addEventListener('click', functie);
    },
    // De knoppen om een groep of soort te kiezen. lijst = [{ tekst, sleutel, actief }].
    toonGroepen(lijst, opKies) {
      const doos = el('leger-groepen');
      const teken = lijst.map((k) => `${k.sleutel}|${k.tekst}|${k.actief ? 1 : 0}`).join(';');
      if (doos.dataset.teken === teken) return;
      doos.dataset.teken = teken;
      doos.dataset.leeg = lijst.length === 0 ? '1' : '0';
      doos.hidden = lijst.length === 0 || paneel !== 'leger' || !legerStand.zichtbaar;
      doos.textContent = '';
      // Naar een andere laag (groepen of soorten): de rij begint weer links.
      const eerste = lijst.length ? lijst[0].sleutel : '';
      if (doos.dataset.eerste !== eerste) doos.scrollLeft = 0;
      doos.dataset.eerste = eerste;
      for (const k of lijst) {
        const knop = document.createElement('button');
        knop.type = 'button';
        // "Ranged 41": de naam op de plank, het aantal in een rood zegel.
        const deel = /^(.*\S)\s+(\d+)$/.exec(k.tekst);
        const icoon = lijnIcoon(k.sleutel.startsWith('g:') ? k.sleutel.slice(2) : k.sleutel === 's:koning' ? 'koning' : '');
        if (icoon) knop.appendChild(icoon);
        knop.append(deel ? deel[1] + ' ' : k.tekst);   // de spatie houdt textContent gelijk ("Melee 3")
        if (deel) {
          const zegel = document.createElement('span');
          zegel.className = 'telzegel';
          zegel.textContent = deel[2];
          knop.appendChild(zegel);
        }
        knop.setAttribute('aria-label', k.tekst);
        if (k.actief) knop.classList.add('actief');
        if (k.klein) knop.classList.add('klein');
        knop.addEventListener('click', () => opKies(k.sleutel));
        doos.appendChild(knop);
      }
      requestAnimationFrame(() => schuifLeger());
    },
    // Het zwaard zet de legerbalk terug naar de groepen.
    opBouwOpen(functie) {
      bijBouwOpen = functie;
    },
    opLegerSluit(functie) {
      bijLegerSluit = functie;
    },
    opLegerBegin(functie) {
      legerBegin = functie;
    },
    opKader(functie) {
      el('knop-kader').addEventListener('click', functie);
    },
    opAlle(functie) {
      el('knop-alle').addEventListener('click', functie);
    },
    opNiets(functie) {
      el('knop-niets').addEventListener('click', functie);
    },

    // --- De prestatietest ---------------------------------------------------
    toonProef({ aantal, wachtend, tekenMs, rekenMs }) {
      el('proef-cijfers').textContent =
        `${aantal} figures · drawing ${komma(tekenMs)} ms · logic ${komma(rekenMs)} ms` +
        (wachtend ? ` · ${wachtend} waiting for a route` : '');
    },
    zetAantalKnop(aantal) {
      el('knop-aantal').textContent = `Figures: ${aantal}`;
    },
    opAantal(functie) {
      el('knop-aantal').addEventListener('click', functie);
    },
    opMeting(functie) {
      el('knop-meting').addEventListener('click', functie);
    },
    toonVoortgang(tekst) {
      el('voortgang').textContent = tekst;
      el('voortgang').hidden = !tekst;
      el('knop-meting').disabled = !!tekst;
      el('knop-aantal').disabled = !!tekst;
      el('knop-opnieuw').disabled = !!tekst;
      // Tijdens een meting kun je niet bouwen.
      for (const knop of el('bouw-knoppen').children) knop.disabled = !!tekst;
    },
    toonUitslag(tekst) {
      el('uitslag-tekst').textContent = tekst;
      el('uitslag').hidden = false;
    },

    // --- Bouwen ---------------------------------------------------------------
    // Bouwt de bouwbalk op. Eerst zie je de groepen (Kasteel, Werk) en
    // Slopen. Tik je een groep aan, dan zie je wat daarin zit, met een
    // knop om terug te gaan. Zo past de balk altijd op het scherm.
    //   groepen = { sleutel: naam }, knoppen = [{ sleutel, naam, kost, groep }]
    // kost is de prijs als tekst ("2 steen") en staat klein onder de naam.
    maakBouwbalk(groepen, knoppen, opKies, opTerug) {
      const balk = el('bouw-knoppen');
      const maak = (tekst, klik) => {
        const knop = document.createElement('button');
        knop.type = 'button';
        knop.textContent = tekst;
        knop.addEventListener('click', klik);
        balk.appendChild(knop);
        return knop;
      };
      for (const [groep, naam] of Object.entries(groepen)) {
        // Een groep zonder iets dat je al mag bouwen laat je weg.
        if (!knoppen.some((k) => k.groep === groep)) continue;
        const knop = maak(naam, () => toonGroep(groep));
        knop.dataset.open = groep;
        const icoon = lijnIcoon(groep);
        if (icoon) knop.prepend(icoon);
      }
      bouwTerug = opTerug;
      const terug = maak('‹ Back', () => {
        toonGroep(null);
        opTerug();
      });
      terug.id = 'knop-terug';
      for (const { sleutel, naam, kost, groep } of knoppen) {
        const knop = maak(naam, () => opKies(sleutel));
        if (kost) {
          const prijs = document.createElement('small');
          prijs.textContent = kost;
          knop.appendChild(prijs);
        }
        knop.dataset.sleutel = sleutel;
        if (groep) knop.dataset.groep = groep;
        if (sleutel === 'sloop') {
          const img = document.createElement('img');
          img.src = 'beelden/hud/slopen.webp';
          img.alt = '';
          img.className = 'knop-ikoon';
          knop.prepend(img);
        }
      }
      toonGroep(null);
      zetPaneel(paneel);
    },
    // Laat zien waar je mee bezig bent: welke knop actief is, de uitleg
    // erboven, en of je kunt neerzetten.
    zetBouwStand({ actief, hint, bevestigTekst, kanBevestigen, tekort }) {
      tekortMelding = actief && !kanBevestigen && tekort ? tekort : '';
      for (const knop of el('bouw-knoppen').children) {
        const isActief = !!actief && knop.dataset.sleutel === actief;
        knop.classList.toggle('actief', isActief);
        // Zit wat je bouwt in een andere groep dan er openstaat, dan gaat die open.
        if (isActief && knop.hidden) toonGroep(knop.dataset.groep || null);
      }
      el('bouwhint').textContent = hint || '';
      el('bouwhint').hidden = !hint;
      el('bouw-acties').hidden = !actief;
      bouwtNu = !!actief;
      zetPaneel(paneel);
      el('knop-bevestig').textContent = bevestigTekst || 'Place';
      el('knop-bevestig').disabled = !kanBevestigen;
      // De hamer gloeit als je hem kunt aantikken om neer te zetten.
      kanPlaatsen = !!actief && !!kanBevestigen;
      el('knop-hamer').classList.toggle('plaats', kanPlaatsen);
      el('knop-hamer').classList.toggle('sloop', kanPlaatsen && actief === 'sloop');
      el('hamer-label').textContent = kanPlaatsen ? (bevestigTekst || 'Place') : '';
      el('hamer-label').hidden = !kanPlaatsen;
      el('knop-hamer').setAttribute('aria-label', kanPlaatsen ? (bevestigTekst || 'Place') : 'Build');
      el('knop-bevestig').classList.toggle('gevaar', actief === 'sloop');
      // Tijdens het bouwen is de ruimte onderin nodig voor de uitleg.
      el('tip').classList.toggle('weg', !!actief);
    },
    // Proloog: knoppen die niet bij de les horen zijn grijs en doen niets (mag = proloog.mag).
    beperkKnoppen(mag) {
      const stand = mag ? ['zwaard', 'volk', 'logboek', 'oog', 'alle', 'kader'].map((w) => mag(w)).join() : '';
      if (stand === knoppenStand) return;
      knoppenStand = stand;
      const zet = (id, open) => { const k = el(id); if (!k) return; k.classList.toggle('tut-dicht', !open); if ('disabled' in k && k.tagName === 'BUTTON') k.disabled = !open; };
      zet('knop-zwaard', !mag || mag('zwaard'));
      zet('knop-buidel', !mag || mag('volk'));
      // De voorraadbalk niet grijs maken (naar Karel: hij werd doorzichtig), alleen de tik blokkeren
      el('voorraad').classList.toggle('tut-klik', !!mag && !mag('volk'));
      zet('adviseur', !mag || mag('logboek'));
      zet('knop-oog', !mag || mag('oog'));
      // Kiesles in de proloog: alleen de groep en soort die de gids aanwijst, niet All of Box
      zet('knop-alle', !mag || mag('alle'));
      zet('knop-kader', !mag || mag('kader'));
      if (mag && !mag('zwaard') && paneel === 'leger') zetPaneel(null);
    },
    // Proloog: alleen het bouwwerk van de les is te kiezen (sleutel), of niets (null).
    // De rest van de bouwbalk, Slopen en zo nodig de hamer zijn dan dicht.
    beperkBouw(sleutel) {
      if (sleutel === beperktTot) return;
      beperktTot = sleutel;
      const balk = el('bouw-knoppen');
      const doel = sleutel ? balk.querySelector(`[data-sleutel="${sleutel}"]`) : null;
      const groep = doel ? doel.dataset.groep || null : null;
      for (const knop of balk.children) {
        if (knop.id === 'knop-terug') continue;
        const dicht = knop.dataset.open ? knop.dataset.open !== groep : knop.dataset.sleutel !== sleutel;
        knop.disabled = dicht;
        knop.classList.toggle('tut-dicht', dicht);
      }
      const hamerDicht = !sleutel && !bouwtNu;
      el('knop-hamer').disabled = hamerDicht;
      el('knop-hamer').classList.toggle('tut-dicht', hamerDicht);
      // Geen les om te bouwen: de bouwbalk gaat dicht
      if (hamerDicht && paneel === 'bouw') { zetPaneel(null); toonGroep(null); }
    },
    // Na een les buiten de proloog (de legerles): de bouwbalk weer helemaal open.
    vrijBouw() {
      if (beperktTot === undefined) return;
      beperktTot = undefined;
      for (const knop of el('bouw-knoppen').children) { knop.disabled = false; knop.classList.remove('tut-dicht'); }
      el('knop-hamer').disabled = false;
      el('knop-hamer').classList.remove('tut-dicht');
    },
    // Tik op Place terwijl je het niet kunt betalen: functie(tekst) laat zien waarom.
    opGeweigerd(functie) { bijGeweigerd = functie; },
    opBevestig(functie) {
      el('knop-bevestig').addEventListener('click', functie);
      bijPlaatsen.push(functie);
    },
    opKlaar(functie) {
      el('knop-klaar').addEventListener('click', functie);
    },
    // Opnieuw beginnen vraagt om een tweede tik, zodat je niet per ongeluk
    // je kasteel kwijtraakt.
    // 0.186.0: in een online duel heet de knop Surrender (zetOpnieuwNaam).
    zetOpnieuwNaam(naam) { opnieuwNaam = naam; el('knop-opnieuw').textContent = naam; },
    opOpnieuw(functie) {
      const knop = el('knop-opnieuw');
      let zeker = null;
      const rust = () => {
        clearTimeout(zeker);
        zeker = null;
        knop.textContent = opnieuwNaam;
        knop.classList.remove('gevaar');
      };
      knop.addEventListener('click', () => {
        if (zeker) {
          rust();
          klapInstellingen(false);
          functie();
          return;
        }
        knop.textContent = 'Are you sure? Tap again';
        knop.classList.add('gevaar');
        zeker = setTimeout(rust, 4000);
      });
    },
  };
}
