// MAIN: zet alle onderdelen in elkaar en start het spel.

import { CONFIG } from './config.js';
import { geluid } from './geluid.js';
import { maakKaart, laadKaarten, laadKastelen, binnenKaart, beschrijfTegel, OBJECT_ASSET, OBJECT } from './kaart.js';
import { rasterNaarWereld, wereldNaarRaster, kaartGrenzen } from './iso.js';
import { maakCamera } from './camera.js';
import { koppelInvoer } from './invoer.js';
import { laadAssets } from './assets.js';
import { maakTekenaar } from './tekenaar.js';
import { maakWegvinder } from './wegvinden.js';
import { maakEenheden } from './eenheden.js';
import { maakSpellus } from './spellus.js';
import { maakBevelen, vingerafdruk } from './bevelen.js';
import { maakKanaal, maakOnline, maakKamerCode, kamerCodeOk } from './netwerk.js';
import { maakZoeker, maakZoekId } from './zoeken.js';
import { maakMeting } from './meting.js';
import { laadEconomie, maakEconomie } from './economie.js';
import { laadBouwwerken, maakBouwer } from './bouwen.js';
import { maakLeger } from './leger.js';
import { maakStrijd } from './strijd.js';
import { maakRood } from './rood.js';
import { maakVeldheer } from './veldheer.js';
import { maakOpslag } from './opslag.js';
import { maakUi } from './ui.js';
import { metLidwoord } from './taal.js';
import { maakVerhaal } from './verhaal.js';
import { maakProloog } from './proloog.js';
import { maakHinderlaag } from './hinderlaag.js';
import { maakReserve } from './reserve.js';
import { maakSluipers } from './sluipers.js';
import { maakPoortwacht } from './poortwacht.js';
import { maakGids } from './gids.js';
import { maakHaven } from './haven.js';
import { maakHavenLes } from './havenles.js';
import { maakVisserij } from './visserij.js';
import { maakVisLes } from './visles.js';
import { maakHandelLes } from './handelles.js';
import { maakLegerLes } from './legerles.js';
import { maakBouwLes } from './bouwles.js';
import { maakHeldenLes } from './heldenles.js';
import { maakGolven } from './golven.js';
import { maakEndless } from './endless.js';
import { maakZeeleven } from './zeeleven.js';
import { maakHeerRoep } from './heerroep.js';
import { maakFiguranten } from './figuranten.js';
import { maakSlachting } from './slachting.js';
import { maakDoel } from './doel.js';
import { maakLoodsen } from './loodsen.js';
import { maakBevrijding } from './bevrijding.js';
import { maakHulp } from './hulp.js';
import { maakGilde } from './gilde.js';
import { maakGevangene } from './gevangene.js';
import { SOORT } from './eenheden.js';
import { maakIjs } from './ijs.js';
import { maakStorm } from './storm.js';
import { maakValken } from './valken.js';
import { maakSporen } from './sporen.js';
import { beloonLevel, berekenBeloning, beloonStandard, heeft as inKist, gekozen as gekozenUit, geef as geefSchat } from './schatkist.js';
import * as winkel from './winkel.js';
import * as profielScherm from './profiel.js';
import * as vrienden from './vrienden.js';
import { rpc } from './account.js';
import { standardGewonnen } from './schatkist.js';
import { duelGewonnen } from './punten.js';
import { laadMissies, leesModus, zetModus, voortgang, missieGewonnen, opslagSleutel, STANDARD, STANDARD_MODUS, ENDLESS, ENDLESS_MODUS, endlessRecords, veldenGewonnen, veldGewonnen, veldDicht as veldIsDicht, profielVan, pasProfielToe, isOpen, eerstWinnen, ontgrendeld, verdiendBuiten } from './modus.js';

// 0.224.0: het geluid meteen koppelen, nog voor het level wordt opgebouwd. Anders is een tik op "Tap to begin"
// (opstart) te vroeg en blijft de muziek stil tijdens het intro.
if (!window.__geluidGekoppeld) { window.__geluidGekoppeld = true; geluid.koppel(); }

// Landschapsprofiel uit data/landschappen.json; zonder naam of bij een fout: null (gewoon groen).
async function laadLandschap(naam) {
  if (!naam) return null;
  try {
    const antwoord = await fetch('data/landschappen.json');
    if (!antwoord.ok) return null;
    const lijst = (await antwoord.json()).landschappen;
    return lijst[naam] ? { sleutel: naam, ...lijst[naam] } : null;
  } catch (fout) {
    return null;
  }
}

const GEEN_TITEL = 'burcht-banier.geenTitel';
const ZOEK_WEER = 'burcht-banier.zoekWeer';   // F: na een mislukte koppeling meteen opnieuw zoeken
// Waar de online server staat (in tests een testserver via localStorage).
function onlineUrl() { try { return window.localStorage.getItem('burcht-banier.onlineUrl') || CONFIG.online.url; } catch (fout) { return CONFIG.online.url; } }
const TOON_BEELD = 'burcht-banier.toonBeeld';   // na het kiezen van een level op de kaart: eerst het verhaalbeeld
const BATTLE_NA = 3;   // 0.149.0: wie level 3 van The Search for Wessel wint, opent Battle (online) en Modes

async function start() {
  const canvas = document.getElementById('spel');
  const ui = maakUi();
  registreerOffline(ui);

  // Vrij spel of een missie: dat bepaalt ook welke kaart je krijgt.
  const missies = await laadMissies();
  const modus = leesModus(missies);
  const missie = modus.soort === 'campagne' ? missies.campagne.find((c) => c.id === modus.missie) : null;
  // 0.154.0: Standard op een slagveld uit data/slagvelden.json (kaartrecept, eigen zaad, landschap).
  const slagveld = !missie && modus.slagveld ? missies.slagvelden.find((v) => v.id === modus.slagveld) : null;
  // 0.158.0: tegen wie je speelt in Standard (data/tegenstanders.json).
  // 0.161.0: Endless: hetzelfde slagveld, maar zonder kasteel en koning van rood; golven vanaf de rand (js/endless.js).
  const endless = !!(slagveld && modus.endless);
  const samen = !!(endless && modus.samen);
  const duel = !!(slagveld && modus.duel && !endless);   // E2: online 1 tegen 1, de gast speelt rood (eigenaar 2, team 1)   // 0.177.0: samen Endless, met een bondgenoot op de plek van rood (nog alleen lokaal en in tests)
  // 0.187.0: het asynchrone Battle (eigen kasteel bouwen, dat van een ander aanvallen, kasteelcodes) is weg (Karel). Battle is nu online.
  const tegenstander = slagveld && !endless && !duel ? missies.tegenstanders.find((t) => t.id === modus.tegenstander) || missies.tegenstanders[0] : null;
  // 0.226.0: is de tegenstander zelf een held (de Beul, de Ravenmagiër), dan IS hij de rode koning: zijn figuur op de plek van de koning, geen tweede koning ernaast.
  const heldIsKoning = !!(tegenstander && tegenstander.koning == null && tegenstander.held);
  const tegenKoning = heldIsKoning ? { uiterlijk: { figuur: tegenstander.held } } : tegenstander && tegenstander.koning != null ? ((missies.campagne.find((c) => c.id === tegenstander.koning) || {}).rood || {}).koning || null : null;

  // 0.149.0: een echt laadscherm. Kies je een level, dan staat het verhaalbeeld er meteen, en daarachter
  // wordt het level opgebouwd. De knop komt na minstens 10 seconden, en niet eerder dan dat alles klaar is.
  let viaKaart = false;
  try { viaKaart = window.sessionStorage.getItem(TOON_BEELD) === '1'; window.sessionStorage.removeItem(TOON_BEELD); } catch (fout) { /* geen beeld */ }
  let meldGeladen = null;
  let vroegBeeld = null;
  if (viaKaart && missie && missie.beeld && missie.verhaal) {
    // De muziek vast koppelen, zodat een tik tijdens het laden hem meteen aanzet.
    if (!window.__geluidGekoppeld) { window.__geluidGekoppeld = true; geluid.koppel(); }
    geluid.zetLevel(missie.id);
    const geladen = new Promise((ok) => { meldGeladen = ok; });
    vroegBeeld = ui.toonVerhaalbeeld({ beeld: missie.beeld, tekst: missie.verhaal, seconden: CONFIG.verhaalbeeldSeconden, wachtOp: geladen });
    const dek = document.getElementById('laden');
    if (dek) dek.remove();
    toonMuziekTip();
    // Eerst het scherm laten tekenen, dan pas het zware werk.
    await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 300); });
  } else if (viaKaart && slagveld) {
    // 0.159.0: Standard (en later Endless): 10 seconden een willekeurig verhaalbeeld, met tegen wie en waar je speelt.
    if (!window.__geluidGekoppeld) { window.__geluidGekoppeld = true; geluid.koppel(); }
    // 0.159.1: het beeld hoort bij de held tegen wie je speelt; zonder lint en tekst (Karel).
    const geladen = new Promise((ok) => { meldGeladen = ok; });
    vroegBeeld = ui.toonVerhaalbeeld({
      beeld: (tegenstander && tegenstander.beeld) || ((endless || duel) && missies.endless.beelden && missies.endless.beelden.length ? missies.endless.beelden[Math.floor(Math.random() * missies.endless.beelden.length)] : 'beelden/verhaal/level10.webp'), reserve: 'beelden/verhaal/level10.webp',
      seconden: modus.online ? 2 : 10, wachtOp: geladen, vanzelf: true, zonderLint: true,
    });
    const dek = document.getElementById('laden');
    if (dek) dek.remove();
    await new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 300); });
  }

  // Het kasteel van rood: in de campagne het ontwerp van het level (stap 33).
  const { kastelen, materialen } = await laadKastelen();
  const ontwerp = missie && missie.kasteel ? kastelen[missie.kasteel] : null;

  if (missie && missie.kasteel && !ontwerp) throw new Error(`campagne.json: level ${missie.id} kent geen kasteel ${missie.kasteel}`);
  // Het materiaal van dat kasteel: eigen plaatjes voor muur, torens, poort en burcht van rood.
  const materiaal = ontwerp && ontwerp.materiaal ? materialen[ontwerp.materiaal] : null;
  const roodKasteel = {};
  if (materiaal) {
    const hoger = ontwerp.hoog ? 1.25 : 1;
    for (const deel of ['muur', 'toren', 'wachttoren', 'moordgatentoren', 'poort']) roodKasteel['rood.' + deel] = { basis: 'kasteel.' + deel, kleur: materiaal.kleur, hoogteFactor: hoger };
    // Een materiaal kan de burcht een andere vorm geven (tentenkamp: de commandotent) en een tweede kleur meegeven.
    // Een materiaal kan de burcht een andere vorm geven. Tentenkamp: de 8 buitenste tegels zijn een laag
    // houten podium (vorm, hoogte, vloer) en de middelste tegel is de commandotent (middenVorm, middenHoogte).
    // Een stijl voor het hoofdkasteel (kunst.js burchtStijl: a hoge donjon, b rotsburcht, c tolpoort, d scheve burcht): uit het ontwerp of het materiaal.
    const burchtStijl = ontwerp.burchtStijl || materiaal.stijl || null;
    const burchtVelden = { ...(burchtStijl ? { stijl: burchtStijl } : {}), kleur: materiaal.burcht || materiaal.kleur, ...(materiaal.vorm ? { vorm: materiaal.vorm } : {}), ...(materiaal.accent ? { accent: materiaal.accent } : {}), ...(materiaal.vloer ? { vloer: materiaal.vloer } : {}), ...(materiaal.hoogte ? { hoogte: materiaal.hoogte } : {}) };
    roodKasteel['rood.burcht'] = { basis: 'kasteel.burcht', ...burchtVelden };
    roodKasteel['rood.banier_rood'] = { basis: 'kasteel.banier_rood', ...burchtVelden, ...(materiaal.middenVorm ? { vorm: materiaal.middenVorm } : {}), ...(materiaal.middenHoogte ? { hoogte: materiaal.middenHoogte } : {}) };
  }

  // Ook zonder eigen materiaal heeft de burcht van rood rode daken (0.234.0); blauw houdt blauwe.
  else for (const deel of ['burcht']) roodKasteel['rood.' + deel] = { basis: 'kasteel.' + deel };

  // De rode koning is in de campagne de heer zelf: zijn kleding en wapen.
  const heerKoning = (missie && missie.rood && missie.rood.koning) || tegenKoning;   // Standard: de koning ziet eruit als de gekozen tegenstander
  // Het landschap van dit level (versie 0.71.0): grondkleuren, bomen, rotsen, weer.
  // Alleen het uiterlijk; het spel zelf verandert niet.
  const landschapProfiel = await laadLandschap(missie ? missie.landschap : slagveld && slagveld.landschap);
  const aanpassingen = heerKoning ? { 'eenheid.koning_rood': heerKoning.uiterlijk || {} } : {};
  if (landschapProfiel) {
    aanpassingen['object.boom'] = { kleur: landschapProfiel.boomKleur, stijl: landschapProfiel.bomen };
    if (landschapProfiel.rotsKleur || landschapProfiel.rotsSneeuw) aanpassingen['object.steen'] = { ...(landschapProfiel.rotsKleur ? { kleur: landschapProfiel.rotsKleur } : {}), sneeuw: !!landschapProfiel.rotsSneeuw };
  }
  // 0.164.0: de uitrusting van jouw koning uit de Store (tab King).
  const uitrusting = gekozenUit('koning');
  if (uitrusting) aanpassingen['eenheid.koning_blauw'] = { uitrusting };
  // 0.167.0: de kleur van je leger uit de Store (tab Army).
  // 0.168.0: de steen van je kasteel uit de Store (tab Castle). Rood houdt zijn eigen steen.
  const steen = winkel.burchtStijl();
  if (steen) {
    const SL = '#ff00ff';
    for (const deel of ['muur', 'toren', 'wachttoren', 'moordgatentoren', 'poort']) aanpassingen['kasteel.' + deel] = steen.effect ? { kleur: SL, legerEffect: steen.effect } : { kleur: steen.kleur };
    for (const deel of ['burcht', 'banier_blauw']) aanpassingen['kasteel.' + deel] = steen.effect ? { kleur: SL, legerEffect: steen.effect } : { kleur: steen.burcht };
    if (!materiaal) for (const deel of ['muur', 'toren', 'wachttoren', 'moordgatentoren', 'poort', 'burcht', 'banier_rood']) roodKasteel['rood.' + deel] = { basis: 'kasteel.' + deel };
  }
  const legerStijl = winkel.legerStijl();
  if (legerStijl) { aanpassingen.legerKleur = legerStijl.kleur; if (legerStijl.effect) aanpassingen.legerEffect = legerStijl.effect; }
  // 0.169.0: jouw eigen banier (profiel) wappert op je burcht. Lukt het plaatje niet, dan het gewone blauwe vlaggetje.
  try { aanpassingen['kasteel.banier_blauw'] = { ...(aanpassingen['kasteel.banier_blauw'] || {}), eigenBanier: await profielScherm.banierBeeld(undefined, 140) }; } catch (fout) { /* gewone vlag */ }
  const assets = await laadAssets(aanpassingen, roodKasteel);
  assets.meldingen.forEach((tekst) => ui.toonMelding(tekst, { soort: 'uitleg' }));
  // In de campagne heb je alleen wat het verhaal al heeft vrijgegeven.
  const magCampagne = ontgrendeld(missies.campagne, missie ? missie.id : null);
  // Wat level 10 geeft en nieuw is (gilde, Otgers vier wonderen, Wessel Young): in vrij spel en Standard pas open na winst van level 10.
  const NA_LEVEL10 = new Set(['gilde', 'valkenspits', 'heldenbanier', 'schildobelisk', 'genezingstempel', 'wesseljong']);
  // 0.181.0: Standard, Endless en Battle (een slagveld): elke beloning pas na winst van het level dat hem geeft
  // (de helden van level 8 en 10, de stal, de haven, enzovoort). Het oude vrij spel zonder slagveld houdt alles open.
  const magBuiten = slagveld ? verdiendBuiten(missies.campagne, voortgang()) : null;
  // De Hall of Heroes (beloning level 8) gaat ook open als je een held in de Store hebt gekocht: die moet je kunnen oproepen.
  const winkelHeld = () => Object.values(regels.soldaten).some((d) => d.held && d.winkel && inKist(d.winkel));
  const mag = (sleutel) => (missie ? magCampagne(sleutel) : magBuiten ? magBuiten(sleutel) || (sleutel === 'heldenzaal' && winkelHeld()) : NA_LEVEL10.has(sleutel) ? voortgang().includes(10) : true);
  // Het Architectengilde en de vier wonderen van Otger krijg je door level 10 te winnen; in vrij spel en Standard
  // gelden ze pas als je level 10 gewonnen hebt. De andere zes wonderen koop je in de Store (js/winkel.js).
  const gildeMag = (sleutel = 'gilde') => mag(sleutel);
  const wonderDicht = (w) => (w.wonder.winkel ? (inKist(`wonder:${w.sleutel}`) ? '' : 'buy it in the Store first') : gildeMag(w.sleutel) ? '' : 'win level 10 first');
  const kaarten = await laadKaarten();
  const kaartNaam = (missie && missie.kaart) || (slagveld && kaarten[slagveld.kaart] ? slagveld.kaart : 'standaard');
  const kaart = maakKaart({ ...(kaarten[kaartNaam] || CONFIG.kaart), ...(slagveld && slagveld.zaad ? { zaad: slagveld.zaad } : {}), ...((slagveld && slagveld.aanpassing) || {}), ...(slagveld ? (samen ? { bondgenoot: true } : duel ? { tegenspeler: true } : endless ? { zonderRood: true } : { roodBouwt: true }) : {}), ...(ontwerp ? { kasteel: ontwerp } : {}) });
  if (duel) kaart.duel = true;   // E3: wegvinden.js: open poorten werken voor beide kanten gelijk
  let titelOpen = false;   // staat het beginscherm of de levelkaart open? Dan staat het spel stil.
  const camera = maakCamera(kaartGrenzen(kaart.breedte, kaart.hoogte));
  // Geluid (stap 46): klinkt zachter naarmate het verder buiten beeld is.
  if (!window.__geluidGekoppeld) { window.__geluidGekoppeld = true; geluid.koppel(); }
  geluid.zetLandschap(missie && missie.proloog ? 'proloog' : (missie ? missie.landschap : slagveld && slagveld.landschap) || 'vrij');
  geluid.zetStil(() => {
    try { return titelOpen || beeldOpen || !document.getElementById('titelscherm').hidden || !document.getElementById('missie').hidden; }
    catch (e) { return true; }   // nog aan het opstarten
  });
  // Muziek (0.144.0): stil tijdens het intro (dat heeft zijn eigen geluid), de soundtrack op het
  // beginscherm, de levelkaart, het verhaalbeeld en na winst of verlies, anders spelmuziek (rust of strijd).
  geluid.zetLevel(missie ? missie.id : null);
  geluid.zetMuziek(() => {
    // Intro: zolang de film loopt de soundtrack zacht eronder; logo en "Tap to begin" stil.
    const intro = document.getElementById('opstart');
    if (intro && !intro.hidden && !intro.classList.contains('uit')) {
      const film = document.getElementById('opstart-film');
      if (!film || film.hidden) return null;
      // 0.145.5: de hele film één nummer, de soundtrack, zacht eronder; hij loopt door op het beginscherm.
      return 'intro';
    }
    try {
      // 0.145.2: ook de briefing (#missie) hoort bij de wachtschermen: soundtrack tot je het level begint.
      if (titelOpen || beeldOpen || !document.getElementById('titelscherm').hidden || !document.getElementById('missie').hidden || strijd.uitslag()) return 'soundtrack';
    } catch (e) { return 'soundtrack'; }   // nog aan het opstarten
    return 'spel';
  });
  geluid.zetPlek((x, y) => { const w = rasterNaarWereld(x, y); const sc = camera.wereldNaarScherm(w.x, w.y); return { sx: sc.x, sy: sc.y, b: camera.breedte, h: camera.hoogte, zoom: camera.zoom }; });
  const tekenaar = maakTekenaar(canvas, kaart, camera, assets, landschapProfiel);
  tekenaar.zetWimpels(!!(ontwerp && ontwerp.wimpels));
  const gevangene = maakGevangene({ kaart, missie });   // level 5: Ludolf in zijn cel
  const wegvinder = maakWegvinder(kaart);
  // Hoe hoog je staat boven op een muur, een toren of een poort.
  const hoogtes = OBJECT_ASSET.map((naam) => (naam ? assets.haal(naam).hoogte || 0 : 0));
  const hoogtesRood = OBJECT_ASSET.map((naam) => (naam && assets.heeft('rood.' + naam.split('.')[1]) ? assets.haal('rood.' + naam.split('.')[1]).hoogte || 0 : 0));
  const hoogteOp = (vak) => (kaart.eigenaar[vak] === 2 && hoogtesRood[kaart.object[vak]]) || hoogtes[kaart.object[vak]] || 0;
  const eenheden = maakEenheden(kaart, wegvinder, assets.haal('kasteel.muur').hoogte, hoogteOp);
  const meting = maakMeting({ kaart, camera, eenheden, ui });
  const { bouwwerken, groepen } = await laadBouwwerken();
  // De naam van een soldaat of gebouw, voor wat je in een level vrijspeelt.
  const naamVan = (sleutel) => (regels.soldaten[sleutel] || bouwwerken[sleutel] || {}).naam;
  // Het verhaal: berichten van de figuren op hun moment (stap 31).
  let proloog = null;   // alleen in de proloog (js/proloog.js)
  let doel = null;      // een level met een eigen doel, zoals de hut in level 4 (js/doel.js)
  // 0.142.0: de rode heer roept in een wolkje boven zijn hoofd (heerroep.js, aangemaakt zodra de strijd er is).
  let heerRoep = null;
  const verhaal = maakVerhaal({
    campagne: missies, missie, toon: (b) => ui.toonVerhaal(b),
    wolk: { kan: () => !!(heerRoep && heerRoep.kan()), roep: (t) => heerRoep && heerRoep.roep(t) },
  });
  const verhaalStand = () => ({ ...strijd.stand(), koning: strijd.koning(0), roodKoning: strijd.koning(1) });

  // Wat er in dit level nieuw is: de beloning van het level ervoor.
  const nieuwHier = () => {
    const vorige = missie ? missies.campagne.find((c) => c.id === missie.id - 1) : null;
    const erbij = vorige ? (vorige.beloning || []).map(naamVan).filter(Boolean) : [];
    return erbij.length ? ` New for you: ${erbij.join(', ')}.` : '';
  };
  const regels = await laadEconomie();
  // Vrij spel of een missie: de regels van die modus over de gewone regels heen.
  // 0.157.0: in Standard is rood een bot met een lijfwacht rond zijn koning (zonder muren is hij anders in het begin te makkelijk).
  const botCfg = slagveld && !endless && !duel ? (missies.slagveldBot[modus.profiel] || missies.slagveldBot.normaal || { inkomen: 1, elke: 24, lijfwacht: 4 }) : null;
  // De tegenstander (0.158.0) legt zijn eigen stijl over het slagveld heen: sterkte en tempo vermenigvuldigen.
  // 0.210.0: de Store-spullen van deze bot (tegenstanders.json uitrusting), minder op Easy (botCfg.uitrusting = het deel dat hij krijgt).
  const deel = (lijst) => (lijst || []).slice(0, Math.max(0, Math.ceil((lijst || []).length * ((botCfg && botCfg.uitrusting) ?? 1))));
  const botUit = tegenstander && tegenstander.uitrusting ? tegenstander.uitrusting : null;
  const uitLeger = () => {
    if (!botUit) return {};
    const uit = {};
    for (const k of deel(Object.keys(botUit.leger || {}))) uit[k] = botUit.leger[k];
    return uit;
  };
  const uitBeleg = () => {
    if (!botUit) return {};
    const uit = {};
    for (const k of deel(Object.keys(botUit.extra_soorten || {}))) uit[k] = botUit.extra_soorten[k];
    return uit;
  };
  const standaardRood = () => {
    const v = slagveld.rood || {}, t = (tegenstander && tegenstander.rood) || {};
    const keer = (a, b) => (Number.isFinite(a) || Number.isFinite(b) ? Math.round(((a ?? 100) * (b ?? 100)) / 100) : undefined);
    const eerste = [v.eersteAanval, t.eersteAanval].filter(Number.isFinite);
    return {
      ...v, ...t,
      ...(botUit ? { leger: { ...(t.leger || v.leger || {}), ...uitLeger() }, extra_soorten: { ...(t.extra_soorten || v.extra_soorten || {}), ...uitBeleg() } } : {}),
      sterkte: keer(v.sterkte, t.sterkte), tempo: keer(v.tempo, t.tempo), eersteAanval: eerste.length ? Math.min(...eerste) : undefined,
      lijfwacht: { soort: 'ridder', aantal: botCfg.lijfwacht },
      ...(tegenKoning ? { koning: tegenKoning } : {}),
      ...(tegenstander && tegenstander.held ? { ...(heldIsKoning ? {} : { helden: [tegenstander.held] }), ringGarnizoen: [] } : {}),
    };
  };
  pasProfielToe(regels, profielVan(missies, modus), missie ? missie.rood : slagveld ? (duel ? {} : endless ? { geenKoning: true, zonderKasteel: true } : standaardRood()) : null);
  if (duel) { regels.strijd.golven = []; regels.strijd.duel = true; }
  if (endless) regels.strijd.golven = [];   // Endless: de golven komen uit js/endless.js, niet uit de strijd zelf   // 0.156.0: latere slagvelden hebben een sterker rood
  if (!missie && tegenstander) regels.strijd.roodHelden = true;   // 0.165.0: in Standard gebruiken de helden van rood hun aura en ability (campagne blijft zoals het was)
  if (missie && missie.begin) pasProfielToe(regels, { begin: missie.begin });   // eigen beginvoorraad van dit level (White Dike: hout voor de haven en voor de rest)
  if (ontwerp && ontwerp.hoog) regels.strijd.roodMuurHoog = true;   // te hoog voor ladders
  // De proloog: geen winst of verlies, geen rode heer in zijn burcht (js/proloog.js).
  if (missie && missie.proloog) regels.strijd.proloog = true;
  if (missie && missie.proloog) regels.legerPerKazerne = 0;   // geen kazerneregel: het garnizoen van Aldervale staat er al
  if (missie && missie.proloog) regels.legerMax = Math.max(regels.legerMax, 120);   // het garnizoen van Aldervale (ongeveer 80) plus wat je traint
  const opslag = maakOpslag(kaart.zaad, opslagSleutel(modus));

  // Bewaren: na elke keer bouwen, slopen, hakken of afleveren.
  let bewaarFoutGemeld = false;
  let bewaren = false;   // pas aan als het spel helemaal is opgebouwd
  let buitUit = false;   // 0.150.0: de buit van dit spel is al uitbetaald (ook na herladen van een gewonnen stand)
  const bewaar = () => {
    if (!bewaren) return;
    const stand = { bouwwerken: bouwerS.eigenBouwwerken(), ...economieS.bewaarStand(), leger: legerS.bewaarStand(), strijd: strijd.bewaarStand(), haven: haven ? haven.stand() : [], havenLes: havenLesKlaar, visLes: visLesKlaar, handelLes: handelLesKlaar, legerLes: legerLesKlaar, bouwLes: bouwLesKlaar, heldenLes: heldenLesKlaar, held: leger.heldenStand(), buitUit };
    if (opslag.bewaar(stand) || bewaarFoutGemeld) return;
    bewaarFoutGemeld = true;
    ui.toonMelding('Saving does not work here. Your progress is lost when you close the game.', { soort: 'uitleg', toon: true });
  };

  // De kaart is veranderd zonder dat er gebouwd is (er is een boom om).
  const kaartGewijzigd = (vakken) => {
    wegvinder.herbereken();
    tekenaar.kiesPlaatjes();
    eenheden.kaartVeranderd(vakken);
  };

  // Level 9: het bevroren meer rond het Valkennest (js/ijs.js).
  const ijs = kaart.ijs || (kaart.ijsMeren && kaart.ijsMeren.length) ? maakIjs({ kaart, eenheden, opKaart: kaartGewijzigd }) : null;

  let haven = null;            // havens (js/haven.js), zodra de economie er is
  let havenLes = null;         // de havenles van level 8 (js/havenles.js)
  let havenTik = 0;            // elke seconde: havens zoeken, het paneel bijwerken
  let havenLesKlaar = false;   // de havenles van level 8 is gedaan (bewaard)
  let visserij = null;         // vissershutten en hun bootjes (js/visserij.js)
  let visLes = null;           // de visles van level 8 (js/visles.js), na de havenles
  let visLesKlaar = false;     // de visles is gedaan (bewaard)
  let handelLes = null;        // de handelles van level 1 (js/handelles.js)
  let handelLesKlaar = false;  // de handelles is gedaan (bewaard)
  let legerLes = null;         // de legerles van level 3 (js/legerles.js): box, groep, formatie, Hold
  let legerLesKlaar = false;   // de legerles is gedaan (bewaard)
  let bouwLes = null;          // de bouwles van level 1 (js/bouwles.js): muur, poort, toren, slopen
  let bouwLesKlaar = false;    // de bouwles is gedaan (bewaard)
  let heldenLes = null;        // de heldenles van level 9 (js/heldenles.js): Rutger, Berserker, de heldenzaal
  let heldenLesKlaar = false;  // de heldenles is gedaan (bewaard)
  // Loopt er een les (haven of handel)? Dan staat de oorlog stil.
  const lesLoopt = () => !!((havenLes && havenLes.actief()) || (visLes && visLes.actief()) || (handelLes && handelLes.actief()) || (legerLes && legerLes.actief()) || (bouwLes && bouwLes.actief()) || (heldenLes && heldenLes.actief()));
  let naVoorraad = () => {};
  let naGeveld = () => {};     // een gevelde boom valt om (beeld); ingevuld als het gevecht er is
  let verversHandel = () => {};   // het paneel van de voorraadkamer, als het openstaat   // wordt verderop ingevuld, als de bouwbalk er is
  // 0.182.0 (online): de rijken heten hier economieS, bouwerS en legerS (S = de rekenkant: eigenaar 1, de host). Daaronder
  // staan 'kijklagen' economie, bouwer en leger: dat is het rijk dat DEZE telefoon bestuurt (host: S, gast: het rijk van eigenaar 3).
  // Alles wat meerekent (strijd, rood, veldheer, de stap) gebruikt altijd de S-rijken en bond, op elke telefoon hetzelfde.
  // Meldingen en cijfers in beeld horen bij het eigen rijk: daarom wisselen de beeld-haken (opVoorraad, opMelding, opLeger) per rol.
  const gastKant = !!(modus.online && modus.online.rol === 'gast' && (samen || duel));
  const economieS = maakEconomie({
    regels, kaart, wegvinder, eenheden,
    opKaart: kaartGewijzigd,
    opVoorraad: () => { if (!gastKant) naVoorraad(); },
    opVerandering: bewaar,
    // Economie: stil in het logboek, behalve als het echt dringend is.
    opMelding: (tekst) => { if (!gastKant) ui.toonMelding(tekst, { soort: 'economie', toon: /food has run out|unhappy/.test(tekst) }); },
    opGeveld: (vak, kant) => naGeveld(vak, kant),
  });
  // Havens (0.106.0): een schip haalt en brengt goederen (data/economie.json "haven").
  haven = maakHaven({ kaart, economie: economieS, regels: regels.haven || { reis: 120, per: 10, koop: {}, verkoop: {} }, grondstoffen: regels.grondstoffen, geluid,
    opMelding: (tekst) => ui.toonMelding(tekst, { soort: 'economie', toon: true }) });
  // Vissershutten (0.120.0): een bootje vist voedsel. Zijn de schepen van rood op zee, dan blijft het aan wal.
  visserij = maakVisserij({ kaart, economie: economieS, regels: regels.visserij || {}, geluid,
    gevaar: () => !!(doel && doel.stand && doel.stand().onderweg > 0),
    opMelding: (tekst) => ui.toonMelding(tekst, { soort: 'economie', toon: true }) });
  let naBouw = () => {};       // wordt hieronder ingevuld, als het gevecht er is
  // Het Architectengilde (js/gilde.js): de wonderen werken in economie, leger en strijd.
  const spelMs = () => { try { return strijd.stapNr() * 1000 / CONFIG.spel.stappenPerSeconde; } catch (fout) { return 0; } };   // 0.171.0: spelklok voor lockstep
  const gilde = maakGilde({ kaart, bouwwerken, klok: spelMs });
  economieS.zetGilde(gilde);
  const bouwerS = maakBouwer({
    kaart, wegvinder, tekenaar, eenheden, economie: economieS, bouwwerken, beschikbaar: (werk) => (werk.wonder ? wonderDicht(werk) : werk.sleutel === 'gilde' && !gildeMag() ? 'you can build this after level 10' : ''), bouwStraal: missie && missie.proloog ? 0 : (missie && missie.bouwStraal) || regels.bouwStraal,   // proloog: bouw waar Bartholt het wijst; een level kan een eigen bouwStraal hebben (level 9: 28)
    opVerandering: () => {
      gilde.ververs(true);
      naBouw();
      bewaar();
    },
  });
  let naLeger = () => {};      // wordt verderop ingevuld, als de knoppen er zijn
  let legerOpen = null;        // legerbalk: welke groep openstaat (null = het begin)
  const legerS = maakLeger({ regels, kaart, wegvinder, eenheden, economie: economieS, opVerandering: bewaar, opLeger: () => { if (!gastKant) naLeger(); } });
  legerS.zetGilde(gilde);
  economieS.zetEters(() => legerS.soldaten().length);   // soldaten eten ook
  // 0.177.0: samen Endless: het rijk van je bondgenoot (eigenaar 3, op kaart.start[1]) met een eigen economie, bouwer en leger.
  // Wie het bestuurt, komt later (bevelen over het net); nu alleen de spelkern. Wordt (nog) niet bewaard.
  // E2: in een duel is dit het rijk van je tegenspeler: eigenaar 2 (de plek van rood) op team 1.
  const bond = samen || duel ? (() => {
    const E2 = duel ? 2 : 3, T2 = duel ? 1 : 0;
    const e2 = maakEconomie({ eigenaar: E2, team: T2, startNr: 1, regels, kaart, wegvinder, eenheden, opKaart: kaartGewijzigd, opVoorraad: () => { if (gastKant) naVoorraad(); }, opVerandering: () => {},
      opMelding: (tekst) => { if (gastKant) ui.toonMelding(tekst, { soort: 'economie', toon: /food has run out|unhappy/.test(tekst) }); }, opGeveld: (vak, kant) => naGeveld(vak, kant) });
    const b2 = maakBouwer({ eigenaar: E2, startNr: 1, kaart, wegvinder, tekenaar, eenheden, economie: e2, bouwwerken, beschikbaar: (werk) => (werk.wonder ? 'not in this mode' : ''), opVerandering: () => {} });
    const l2 = maakLeger({ eigenaar: E2, team: T2, regels, kaart, wegvinder, eenheden, economie: e2, opVerandering: () => {}, opLeger: () => { if (gastKant) naLeger(); } });
    e2.zetEters(() => l2.soldaten().length);
    return { eigenaar: E2, economie: e2, bouwer: b2, leger: l2 };
  })() : null;
  // De kijklagen: het rijk dat deze telefoon bestuurt. Zonder online en op de host zijn het de S-rijken zelf.
  const kijk = (naam, S) => new Proxy({}, { get: (_, sleutel) => (gastKant && bond ? bond[naam] : S)[sleutel] });
  const economie = kijk('economie', economieS);
  const bouwer = kijk('bouwer', bouwerS);
  const leger = kijk('leger', legerS);
  const mijnEigenaar = gastKant ? bond.eigenaar : 1;
  const mijnTeam = gastKant && duel ? 1 : 0;   // E4: de gast in een duel speelt team 1
  tekenaar.zetKijker(mijnTeam === 1 ? 2 : 1);   // 0.205.0: verborgen kuilen zie je alleen van jezelf
  const mijnStart = kaart.start[gastKant ? 1 : 0];
  // Het gevecht: de aanvallen van de rode heer, winnen en verliezen.
  let naStrijd = () => {};     // de cijfers in beeld bijwerken
  let naEinde = () => {};      // gewonnen of verloren
  let naVerwoest = () => {};   // de vijand heeft iets van je vernield
  const strijd = maakStrijd({
    regels, kaart, wegvinder, eenheden, leger: legerS, bouwer: bouwerS, bouwwerken,
    opVerandering: bewaar,
    opStand: () => naStrijd(),
    // Van de vijand of over je eigen leger, te zien aan de zin.
    // Meldingen per speler (duel): strijd.js zegt voor welk team een melding is; je ziet alleen de jouwe.
    opMelding: (tekst, voor = 0) => { if (voor !== mijnTeam) return; ui.toonMelding(tekst, { soort: /^(Red |Attack|Your keep|The enemy)/.test(tekst) ? 'vijand' : 'leger' }); },
    opVerwoest: (werk, van) => naVerwoest(werk, van),
    opKaart: (vakken) => kaartGewijzigd(vakken),
    opEinde: (wat) => naEinde(wat),
    opTerug: (kosten, team = 0) => (team === 1 && duel && bond ? bond.economie : economieS).geefAllesTerug(kosten),   // E5: duel: de gast krijgt zijn eigen kosten terug
  });
  naGeveld = (vak, kant) => {
    const gx = (vak % kaart.breedte) + 0.5;
    const gy = Math.floor(vak / kaart.breedte) + 0.5;
    geluid.speel('tree_fall', { x: gx, y: gy });
    geluid.speel('log_drag', { x: gx, y: gy, wacht: 1100 });
    if (strijd.effecten.length > 400) return;
    strijd.effecten.push({ soort: 'boomval', x: vak % kaart.breedte, y: Math.floor(vak / kaart.breedte), kant: kant < 0 ? -1 : 1, van: performance.now(), duur: 1250 });
  };
  // De veldheer: hoe rood zijn aanvallen aanpakt (timing, doelkeuze, tegenzetten, terugtrekken).
  const veld = (missie && missie.proloog) || duel ? null : maakVeldheer({
    regels, kaart, leger: legerS, strijd,
    perSeconde: CONFIG.spel.stappenPerSeconde,
    opMelding: (tekst) => ui.toonMelding(tekst, { soort: 'vijand' }),
  });
  if (veld) strijd.koppelVeld(veld);
  // De rode heer: eigen voorraad, eigen werken, beslist zelf wanneer hij aanvalt.
  // In de proloog is er nog geen rode heer met een eigen economie.
  const rood = (missie && missie.proloog) || endless || duel ? null : maakRood({
    regels, kaart, bouwwerken, leger: legerS, strijd, eenheden, veld, wegvinder,
    niveau: missie ? missie.id : 3,
    groeiConfig: missie && missie.rood && missie.rood.groei ? missie.rood.groei : null,
    bouwt: botCfg ? { inkomen: botCfg.inkomen, elke: botCfg.elke * ((tegenstander && tegenstander.elke) || 1), plan: (tegenstander && tegenstander.plan) || 'evenwicht', ring: 5,
      // 0.158.1: zijn eigen architectuur en de held die hij uit zijn heldenzaal kiest
      extra: ((tegenstander && tegenstander.bouwstijl && tegenstander.bouwstijl.extra) || []).map((n) => OBJECT[n]).filter(Number.isInteger),
      hoektoren: tegenstander && tegenstander.bouwstijl && OBJECT[tegenstander.bouwstijl.hoektoren],
      uitrusting: botUit ? { muur: botCfg.uitrusting >= 0.5 ? botUit.muur || {} : {}, vesting: deel(botUit.vesting), wonders: deel(botUit.wonders).map((n) => OBJECT[n]).filter(Number.isInteger) } : null,
      helden: ((tegenstander && tegenstander.kiestHelden) || []).slice(0, botCfg.helden || 2), begin: Object.fromEntries(['hout', 'steen', 'goud'].map((k) => [k, (regels.grondstoffen[k] && regels.grondstoffen[k].begin) || 0])) } : null,
    perSeconde: CONFIG.spel.stappenPerSeconde,
    opMelding: (tekst) => ui.toonMelding(tekst, { soort: 'vijand' }),
    opVerandering: bewaar,
  });
  if (rood) strijd.koppelHeer(rood);
  // 0.178.0: de bevelenlaag (js/bevelen.js). Alles wat een speler aan het potje verandert, gaat via bevelen.voer,
  // met de eigenaar erbij (1 = jij, 3 = je bondgenoot in samen Endless) en eenheden als nummer, niet als keuze.
  const bevelen = maakBevelen({ eenheden });
  const rijkVan = (eigenaar) => (bond && eigenaar === bond.eigenaar ? bond : { economie: economieS, bouwer: bouwerS, leger: legerS });
  const naarXY = (vak) => ({ x: vak % kaart.breedte, y: Math.floor(vak / kaart.breedte) });
  {
    const R = bevelen.registreer;
    // Alleen eigen soldaten: een bevel (ook van het net) kan nooit eenheden van een ander rijk sturen.
    const W = (nrs, eigenaar = 1) => bevelen.wie(nrs).filter((e) => e.soldaat && (e.eigenaar || 1) === (eigenaar || 1));
    R('bouw', (b) => (bouwwerken[b.werk] ? rijkVan(b.eigenaar).bouwer.plaats(bouwwerken[b.werk], b.vakken.map(naarXY)) : 0));
    R('sloop', (b) => rijkVan(b.eigenaar).bouwer.sloop(b.x, b.y));
    R('opleiden', (b) => rijkVan(b.eigenaar).leger.leidOp(b.sleutel, b.kazerne, b.opties || {}));
    R('stuur', (b) => { strijd.stopGraaf(W(b.wie, b.eigenaar)); return rijkVan(b.eigenaar).leger.stuur(b.x, b.y, !!b.opMuur, W(b.wie, b.eigenaar), b.formatie); });   // 0.205.0: een nieuw bevel stopt het graven
    R('gracht', (b) => strijd.graafGracht(W(b.wie, b.eigenaar), b.begin, b.eind, b.eigenaar || 1));   // 0.205.0: de Moat Digger
    R('houd', (b) => rijkVan(b.eigenaar).leger.zetHoud(!!b.aan, W(b.wie, b.eigenaar)));
    R('valAan', (b) => strijd.valAan(W(b.wie, b.eigenaar), eenheden.metNr(b.doel)));
    R('valBouwAan', (b) => { const kregen = []; const n = strijd.valBouwAan(W(b.wie, b.eigenaar), b.vak, kregen); return { n, kregen }; });
    R('ladder', (b) => { const kregen = []; const n = strijd.zetLadderBevel(W(b.wie, b.eigenaar), b.vak, kregen); return { n, kregen }; });
    R('klim', (b) => strijd.klimBevel(W(b.wie, b.eigenaar), b.vak));
    R('beman', (b) => strijd.bemanTrebuchet(W(b.wie, b.eigenaar), b.vak));
    R('ballista', (b) => {
      const r = rijkVan(b.eigenaar); const kosten = leger.soorten.ballista.kosten;
      if (r.economie.tekort(kosten)) return 0;
      const uit = strijd.bouwBallista(W(b.wie, b.eigenaar), b.vak, kosten);
      if (uit > 0) r.economie.betaal(kosten);
      return uit;
    });
    R('opgeven', (b) => {   // 0.186.0: Surrender in een online duel. De uitslag telt vanuit de host (team 0).
      if (!duel || strijd.uitslag()) return false;
      opgegeven = b.eigenaar || 1;
      strijd.beslis(opgegeven === 1 ? 'verloren' : 'gewonnen', { staak: true });
      return true;
    });
    R('mortier', (b) => {   // 0.185.0: ook het mortier via een bevel (online: beide telefoons, ook de duelgast)
      const r = rijkVan(b.eigenaar); const kosten = leger.soorten.mortier.kosten;
      if (r.economie.tekort(kosten)) return 0;
      const uit = strijd.bouwMortier(W(b.wie, b.eigenaar), b.vak, kosten);
      if (uit > 0) r.economie.betaal(kosten);
      return uit;
    });
    R('trebuchet', (b) => {
      const r = rijkVan(b.eigenaar); const kosten = leger.soorten.trebuchet.kosten;
      if (r.economie.tekort(kosten)) return 0;
      const uit = strijd.bouwTrebuchet(W(b.wie, b.eigenaar), b.vak, kosten);
      if (uit > 0) r.economie.betaal(kosten);
      return uit;
    });
    R('ontkoppel', (b) => {
      const uit = strijd.ontkoppel(W(b.wie, b.eigenaar));
      if (uit.sloop) for (let i = 0; i < uit.sloop; i++) rijkVan(b.eigenaar).economie.geefTerug(leger.soorten.trebuchet.kosten);
      return uit;
    });
    R('held', (b) => strijd.heldDaad(eenheden.metNr(b.held), b.doel));
    R('poort', (b) => {
      b = { ...b, vakken: (b.vakken || []).filter((v) => kaart.eigenaar[v] === (b.eigenaar || 1)) };   // E3: alleen je eigen poorten
      if (!b.vakken.length) return false;
      wegvinder.zetPoortDicht(b.vakken, !!b.dicht);
      poortwacht.handmatig(b.vakken, !!b.dicht);
      kaartGewijzigd(new Set(b.vakken));
      return true;
    });
    R('belasting', (b) => rijkVan(b.eigenaar).economie.zetBelasting(b.stand));
    R('verkoop', (b) => rijkVan(b.eigenaar).economie.verkoop(b.goed));
    R('reserve', (b) => rijkVan(b.eigenaar).economie.zetReserve(b.beroep, b.n));
    R('havenBestel', (b) => haven.bestel(b.vak, b.modus, b.goed, b.partij));
    R('havenHerhaal', (b) => haven.zetHerhaal(b.vak, b.herhaal));
  }
  // 0.182.0: online spelen. De sessie komt uit js/netwerk.js (maakOnline). Het voorlopige antwoord van een knop
  // komt uit de controles die het spel al heeft; wat hier niet staat, krijgt een standaardantwoord (zie bevelen.js).
  function zetOnline(sessie) { bevelen.zetOnline(sessie, {
    opleiden: (b) => rijkVan(b.eigenaar).leger.waaromNiet(b.sleutel, b.opties || {}) || '',
    verkoop: (b) => (rijkVan(b.eigenaar).economie.voorraad[b.goed] >= (regels.handel ? regels.handel.per : 1) ? '' : 'you do not have enough to sell'),
  }); }
  naBouw = () => {
    strijd.kaartVeranderd();
    legerS.kaartVeranderd();   // wie op een gesloopte muur stond, staat weer op de grond
    if (bond) bond.leger.kaartVeranderd();
  };

  // De stand van de vorige keer terugzetten, voordat de soldaten komen:
  // eerst de omgehakte bomen en de voorraad, dan wat je had gebouwd.
  const bewaard = modus.online ? null : opslag.laad();   // online (0.182.0): niets bewaren en niets terugzetten, anders starten de twee telefoons niet gelijk
  buitUit = !!(bewaard && bewaard.buitUit);
  if (bewaard) {
    const bomenWeg = economieS.zetStand(bewaard);
    if (bomenWeg.size) kaartGewijzigd(bomenWeg);
    const teruggezet = bouwerS.zetTerug(bewaard.bouwwerken);
    haven.laad(bewaard.haven);
    // De havenles begint elke keer dat je het level vanaf de levelkaart start; bij een herlaad midden in het level blijft hij gedaan.
    havenLesKlaar = !!bewaard.havenLes && !viaKaart;
    visLesKlaar = !!bewaard.visLes && !viaKaart;   // de visles net zo
    visserij.zoek();
    handelLesKlaar = !!bewaard.handelLes;
    bouwLesKlaar = !!bewaard.bouwLes;
    heldenLesKlaar = !!bewaard.heldenLes;   // de bouwles net zo
    legerLesKlaar = !!bewaard.legerLes;   // de legerles net zo (de acht man staan al in je bewaarde leger)
    if (teruggezet) ui.toonMelding(`Your castle is back: ${teruggezet} ${teruggezet === 1 ? 'building' : 'buildings'}.`, { soort: 'uitleg' });
    legerS.zetStand(bewaard.leger);
    legerS.zetHeldStand(bewaard.held);   // een held per spel; telt hij nog af, dan komt hij later terug
    strijd.zetStand(bewaard.strijd);
  } else {
    strijd.maakRoodKoning();
    strijd.maakGarnizoen();   // level 4: de soldaten in het tentenkamp
  }
  if (gevangene && strijd.uitslag() === 'gewonnen') gevangene.bevrijd();   // de cel staat open als je het level al won
  // Jouw koning: hij staat altijd bij de burcht als hij er nog niet is.
  const koningVak = (kaart.start[0].y + 2) * kaart.breedte + kaart.start[0].x + 2;   // voor de burcht, zodat je hem ziet
  // Het thuisvak ook onthouden als het level al beslist was (bewaarde winst): zonder dat komt de koning bij
  // "Start over" niet terug en verlies je meteen weer ("Your king fell during attack 0").
  legerS.zetKoningThuis(koningVak);
  if (!strijd.uitslag()) legerS.zetKoning(koningVak);
  if (bond) {   // 0.177.0: de koning van de bondgenoot, en zijn leger vecht mee aan jouw kant
    if (duel) strijd.zetTegenspeler(bond.leger); else strijd.zetBondgenoot(bond.leger);
    const k2 = (kaart.start[1].y - 2) * kaart.breedte + kaart.start[1].x - 2;
    bond.leger.zetKoningThuis(k2);
    if (!strijd.uitslag()) bond.leger.zetKoning(k2);
  }
  // Helden (0.127.0): je begint zonder held; je koopt er een in de heldenzaal (in level 9 is Rutger gratis).
  bewaren = !modus.online;   // online (0.182.0) wordt niets bewaard: twee telefoons beginnen altijd schoon en gelijk

  // --- Online samen Endless (0.182.0, js/netwerk.js) -----------------------------------------------------------------
  // De host opent een kamer en deelt de code, de gast vult die in. Het spel rekent pas als beiden er zijn (zie maakOnline).
  // Het paneel staat over het spel heen tot het zover is, en bij een fout (andere versie, uit de pas gelopen).
  let netwerk = null;
  let opgegeven = 0;
  let duelGeteld = false;   // 0.222.0: een gewonnen duel telt een keer (een Rematch is een nieuw spel)
  let inhalen = null;     // 0.186.0: terug in een lopend online potje: { tot } zolang we narekenen
  let inhaalStand = '';   // de tekst op het paneel tijdens het inhalen   // 0.186.0: wie in een duel opgaf (eigenaar), anders 0
  let duelStijl = null;   // duel: { hostKleur, gastKleur, hostNaam, gastNaam } zodra beide er zijn
  if (modus.online && (samen || duel)) {
    const paneel = document.getElementById('online-paneel');
    const q = (id) => document.getElementById(id);
    const toon = ({ titel, sub = '', code = '', tekst = '', deel = false, spelers = false, begin = null }) => {
      q('online-titel').textContent = titel; q('online-sub').textContent = sub;
      q('online-code').textContent = code; q('online-code').hidden = !code;
      q('online-tekst').textContent = tekst; q('online-deel').hidden = !deel;
      q('online-spelers').hidden = !spelers; if (spelers) toonSpelers();
      q('online-begin').hidden = begin === null; q('online-begin').disabled = !begin;
      paneel.hidden = false;
    };
    const kamer = modus.online.kamer;
    const isHost = modus.online.rol === 'host';
    let kanaalStatus = 'verbinden';
    // 0.187.0: met een code wacht je in een wachtruimte tot de host op Start game tikt. Matchmaking en Rematch beginnen meteen.
    const wachtruimte = !!modus.online.wacht && !modus.online.gezocht && !modus.online.rematch;
    const veldNaam = (missies.slagvelden.find((v) => v.id === modus.slagveld) || {}).naam || '';
    let anderExtra = null;
    let herlaadVeld = false;
    const prof = profielScherm.profiel();
    const mijnStijl = { kleur: legerStijl && !legerStijl.effect ? legerStijl.kleur : null, banier: prof.banier || null, naam: prof.naam || '', veld: modus.slagveld };
    let ernst = null;   // een fout waarbij het potje niet verder kan: { titel, tekst }
    let sluitTot = 0;
    const ververs = () => {
      if (ernst) { toon({ titel: ernst.titel, tekst: ernst.tekst }); return; }
      if (inhaalStand) { toon({ titel: 'Rejoining the battle', sub: duel ? 'Duel, one against one' : 'Endless, together', tekst: inhaalStand }); return; }
      if (netwerk && netwerk.sessie && netwerk.sessie.haaltIn()) { toon({ titel: 'Rejoining the battle', sub: duel ? 'Duel, one against one' : 'Endless, together', tekst: 'The battle is still going. Fetching what happened...' }); return; }
      if (netwerk && netwerk.sessie && netwerk.sessie.isKlaar()) { paneel.hidden = true; return; }
      const zonderNet = kanaalStatus !== 'open' && Date.now() - sluitTot > 10000;
      const soortTekst = `${duel ? 'Standard, one against one' : 'Endless, together'}${veldNaam ? ` · ${veldNaam}` : ''}`;
      const geenNet = 'Cannot reach the server. Check your connection.';
      const wie = duel ? 'rival' : 'ally';
      const er = netwerk && netwerk.sessie && netwerk.sessie.anderEr() && anderExtra;
      // 0.187.0: wachtruimte. Wie er is, met banier en naam; de host tikt op Start game als iedereen er is.
      if (!wachtruimte) {
        if (isHost) toon({ titel: 'Room open', sub: soortTekst, code: kamer, deel: true, tekst: zonderNet ? geenNet : `Send this code to your ${wie}. The battle starts when they join.` });
        else toon({ titel: 'Joining room', sub: soortTekst, code: kamer, tekst: zonderNet ? geenNet : 'Waiting for the host. If nothing happens, ask them for a new code.' });
      } else if (isHost) {
        const zelfdeVeld = er && (!anderExtra.veld || anderExtra.veld === modus.slagveld);
        toon({ titel: 'Waiting room', sub: soortTekst, code: kamer, deel: !er, spelers: true, begin: !!zelfdeVeld,
          tekst: zonderNet ? geenNet : !er ? `Send this code to your ${wie}. You can start when they have joined.` : zelfdeVeld ? `Your ${wie} has joined. Tap Start game when you are ready.` : `Your ${wie} is loading the battlefield...` });
      } else {
        toon({ titel: 'Waiting room', sub: soortTekst, code: kamer, spelers: true,
          tekst: zonderNet ? geenNet : herlaadVeld ? 'Loading the battlefield the host picked...' : er ? 'You are in. Waiting for the host to start the battle.' : 'Looking for the host. If nothing happens, ask them for a new code.' });
      }
    };
    // De spelerskaartjes: host links, gast rechts. Banieren worden een keer getekend en bewaard.
    const banierCache = new Map();
    const banierImg = (b) => {
      const sleutel = JSON.stringify(b || null);
      if (!banierCache.has(sleutel)) {
        banierCache.set(sleutel, null);
        profielScherm.banierBeeld(b && typeof b === 'object' ? { ...profielScherm.STANDAARD_BANIER, ...b } : undefined, 70)
          .then((img) => { banierCache.set(sleutel, img); toonSpelers(); }).catch(() => {});
      }
      return banierCache.get(sleutel);
    };
    const toonSpelers = () => {
      const vak = q('online-spelers');
      const er = netwerk && netwerk.sessie && netwerk.sessie.anderEr() && anderExtra;
      const plekken = [{ stijl: isHost ? mijnStijl : er ? anderExtra : null, ik: isHost, rol: 'Host' }, { stijl: isHost ? (er ? anderExtra : null) : mijnStijl, ik: !isHost, rol: duel ? 'Rival' : 'Ally' }];
      vak.replaceChildren(...plekken.map(({ stijl, ik, rol }) => {
        const d = document.createElement('div');
        d.className = `speler${stijl ? '' : ' leeg'}${ik ? ' ik' : ''}`;
        const vlag = document.createElement('div'); vlag.className = 'vlag';
        const img = stijl ? banierImg(stijl.banier) : null;
        if (img) vlag.append(img.cloneNode());
        else { const w = document.createElement('span'); w.className = 'wacht'; w.textContent = stijl ? '' : '?'; vlag.append(w); }
        const naam = document.createElement('strong'); naam.textContent = stijl ? (String(stijl.naam || '').slice(0, 18) || (ik ? 'You' : rol)) : 'Waiting...';
        const sub = document.createElement('small'); sub.textContent = stijl ? `${rol}${ik ? ' (you)' : ''}` : 'Not joined yet';
        d.append(vlag, naam, sub);
        return d;
      }));
    };
    const kanaal = maakKanaal({ url: onlineUrl(), sleutel: CONFIG.online.sleutel, kamer,
      opBericht: (e, p) => {
        if (e === 'rematch') { rematchVan(p); return; }   // 0.186.0: Rematch na een duel, buiten de bevelen om
        if (netwerk && netwerk.sessie) netwerk.sessie.opBericht(e, p);
      },
      opStatus: (t) => { kanaalStatus = t; if (t !== 'open' && !sluitTot) sluitTot = Date.now(); if (t === 'open') sluitTot = 0; ververs(); } });
    let laatsteWacht = 0;
    // Duel: ieder zijn eigen legerkleur en banier. Ze gaan mee met de groet; als beide er zijn, tekenen we de legers
    // en vlaggen opnieuw: de host in zijn kleur (team 0), de gast in de zijne (team 1). Kiezen ze dezelfde kleur,
    // dan blijft de gast rood. Op beide telefoons ziet het er hetzelfde uit.
    // Eigen kleur en banier per speler (duel en samen Endless). Duel: de gast neemt de plek van rood in (_rood).
    // Samen Endless (0.185.0): de bondgenoot krijgt eigen plaatjes (_bond), gemaakt van de blauwe.
    const pasDuelStijlToe = async (zijn) => {
      const host = (isHost ? mijnStijl : zijn) || {};
      const gast = (isHost ? zijn : mijnStijl) || {};
      const BLAUW = '#2f5fc4', ROOD = '#c23a2e', GROEN = '#2f7d3c', GOUD = '#c8961e';
      const kleurOk = (k) => typeof k === 'string' && /^#[0-9a-f]{6}$/i.test(k);
      const hostKleur = kleurOk(host.kleur) ? host.kleur : BLAUW;
      const anders = duel ? ROOD : (hostKleur.toLowerCase() === GROEN ? GOUD : GROEN);
      const gastKleur = kleurOk(gast.kleur) && gast.kleur.toLowerCase() !== hostKleur.toLowerCase() ? gast.kleur : anders;
      for (const naam of assets.namen()) {
        if (!naam.startsWith('eenheid.')) continue;
        if (naam.endsWith('_blauw') && assets.basisKleur(naam) === BLAUW) {
          assets.herbouw(naam, { kleur: hostKleur, legerEffect: undefined });
          if (!duel) assets.kloon(naam.replace(/_blauw$/, '_bond'), naam, { kleur: gastKleur, legerEffect: undefined });
        } else if (duel && naam.endsWith('_rood') && assets.basisKleur(naam) === ROOD) assets.herbouw(naam, { kleur: gastKleur, legerEffect: undefined });
      }
      const vlag = async (b) => { try { return await profielScherm.banierBeeld(b && typeof b === 'object' ? { ...profielScherm.STANDAARD_BANIER, ...b } : undefined, 140); } catch (fout) { return null; } };
      const [vh, vg] = await Promise.all([vlag(host.banier), vlag(gast.banier)]);
      if (vh) assets.herbouw('kasteel.banier_blauw', { eigenBanier: vh });
      if (vg && duel) { assets.herbouw('kasteel.banier_rood', { eigenBanier: vg }); if (assets.heeft('rood.banier_rood')) assets.herbouw('rood.banier_rood', { eigenBanier: vg }); }
      if (vg && !duel) assets.kloon('kasteel.banier_bond', 'kasteel.banier_blauw', { eigenBanier: vg });
      tekenaar.assetsVernieuwd();
      duelStijl = { hostKleur, gastKleur, hostNaam: String(host.naam || '').slice(0, 18), gastNaam: String(gast.naam || '').slice(0, 18) };
    };
    const sessie = maakOnline({ extra: mijnStijl, kanaal, wachtOpStart: wachtruimte,
      opAnder: (zijn) => {
        const nieuw = !anderExtra;
        anderExtra = zijn || {};
        // De host koos het slagveld. Heeft de gast een ander, dan laadt hij opnieuw met dat van de host (nog voor het begin).
        if (!isHost && zijn && zijn.veld && zijn.veld !== modus.slagveld && missies.slagvelden.some((v) => v.id === zijn.veld)) {
          if (!herlaadVeld) {
            herlaadVeld = true; ververs();
            setTimeout(() => { sessie.sluit(); kanaal.sluit(); startOnline('gast', kamer, duel, !!modus.online.gezocht, zijn.veld, { ...(modus.online.rematch ? { rematch: true } : {}), ...(modus.online.wacht ? { wacht: true } : {}) }); }, 300);
          }
          return false;
        }
        if (nieuw && wachtruimte) geluid.speel('unit_unlocked');
        ververs();
        return true;
      }, rol: modus.online.rol, gastEigenaar: bond.eigenaar, versie: CONFIG.versie + (duel ? ' duel' : ' together'), vertraging: CONFIG.online.vertraging, hashElke: CONFIG.online.hashElke,
      hash: () => vingerafdruk({ eenheden, kaart, economieen: [economieS, bond.economie] }),
      opKlaar: (zijn) => { pasDuelStijlToe(zijn); ververs(); geluid.speel('unit_unlocked'); ui.toonMelding(duel ? (isHost ? 'Your rival has arrived. Take their king!' : 'You entered the duel. Take their king!') : isHost ? 'Your ally has joined. Hold the line together!' : 'You joined the host. Hold the line together!', { soort: 'uitleg', toon: true }); },
      // 0.186.0: doorspelen na wegvallen. Wie verbonden blijft, rekent alleen verder; wie terugkomt, speelt het logboek na.
      soloNa: globalThis.alleenTestSoloNa || CONFIG.online.soloNa || 15000,
      huidigeStap: () => bevelen.stap(),
      opSolo: (aan) => ui.toonMelding(aan ? `Your ${duel ? 'rival' : 'ally'} lost the connection. The battle goes on; their kingdom keeps running and they can come back.` : `Your ${duel ? 'rival' : 'ally'} is back in the battle.`, { soort: 'uitleg', toon: true }),
      opTerug: () => {
        ui.toonMelding(`Your ${duel ? 'rival' : 'ally'} is reconnecting. One moment while their game catches up...`, { soort: 'uitleg', toon: true });
        sessie.stuurInhaal(bevelen.stap(), bevelen.logboek().map(({ s, bevel }) => [s, bevel]));
      },
      opHerlaad: () => { try { window.sessionStorage.setItem(GEEN_TITEL, '1'); } catch (fout) { /* dan eerst het beginscherm */ } window.location.reload(); },
      opInhalen: (tot, log) => inhalenTot(tot, log),
      opWachten: (w) => { if (w && Date.now() - laatsteWacht > 5000) { laatsteWacht = Date.now(); ui.toonMelding(duel ? 'Waiting for your rival...' : 'Waiting for your ally...', { soort: 'uitleg', toon: true }); } },
      opDesync: (st) => { ernst = { titel: 'Out of sync', tekst: `The two games drifted apart at step ${st} and the match was stopped. This should not happen.` }; ververs(); },
      opVersie: (v) => { const zelfde = String(v || '').split(' ')[0] === CONFIG.versie; ernst = zelfde ? { titel: 'Different game', tekst: 'This code belongs to a different kind of game (a duel or Endless together). Ask for the right code, or pick the matching card under Online.' } : { titel: 'Different versions', tekst: `The other player has version ${String(v || 'unknown').split(' ')[0]} and you have ${CONFIG.versie}. Both of you need the newest version: close the app and open it again.` }; ververs(); } });
    // 0.186.0: Rematch. Wie op Rematch tikt, laat het de ander weten; willen beide, dan maakt de host een nieuwe kamer
    // en stuurt de code (drie keer, voor het geval er een bericht zoekraakt). Beide gaan met dezelfde rol die kamer in.
    const rematch = { ik: false, zij: false, weg: false };
    const rematchTekst = () => (rematch.ik && rematch.zij ? 'Preparing the battlefield...' : rematch.ik ? 'Waiting for your rival to accept the rematch...' : rematch.zij ? 'Your rival wants a rematch! Tap Rematch to fight again.' : '');
    const toonRematch = () => { const t = rematchTekst(); if (t) { document.getElementById('einde-erbij').hidden = false; document.getElementById('einde-erbij').textContent = t; } document.getElementById('einde-verder').disabled = rematch.ik; };
    const gaRematch = (nieuw) => { if (rematch.weg) return; rematch.weg = true; sessie.sluit(); setTimeout(() => { kanaal.sluit(); startOnline(modus.online.rol, nieuw, true, false, modus.slagveld, { rematch: true }); }, 300); };
    const rematchVan = (p) => {
      if (!p || !duel) return;
      if (p.kamer && kamerCodeOk(p.kamer) && !isHost) { gaRematch(p.kamer); return; }
      if (!rematch.zij) { rematch.zij = true; geluid.speel('unit_unlocked'); }
      toonRematch(); probeerRematch();
    };
    const probeerRematch = () => {
      if (!rematch.ik || !rematch.zij || !isHost || rematch.weg) return;
      rematch.weg = true;
      const nieuw = maakKamerCode();
      for (let i = 0; i < 3; i++) setTimeout(() => kanaal.zend('rematch', { kamer: nieuw }), i * 250);
      setTimeout(() => { rematch.weg = false; gaRematch(nieuw); }, 900);
    };
    const vraagRematch = () => {
      if (rematch.ik) return;
      rematch.ik = true;
      kanaal.zend('rematch', { wil: true });
      if (rematch.zij && !isHost) setTimeout(() => { if (!rematch.weg) kanaal.zend('rematch', { wil: true }); }, 1500);   // nog eens, voor de host
      geluid.speel('ui_click'); toonRematch(); probeerRematch();
    };
    // Terugkomen in een lopend potje: alles vanaf het begin narekenen met het logboek van de ander, zonder beeld en geluid,
    // in porties zodat de telefoon niet bevriest. Daarna samen verder vanaf die stap.
    const inhalenTot = (tot, log) => {
      if (inhalen) return;
      inhalen = { tot };
      bevelen.zetOnline(null);
      bevelen.speelAf(log.map(([s, bevel]) => ({ s, bevel })));
      const melding = ui.toonMelding, speel = geluid.speel;
      ui.toonMelding = () => {}; geluid.speel = () => {};
      const dt = 1 / CONFIG.spel.stappenPerSeconde;
      const portie = () => {
        const t0 = performance.now();
        while (bevelen.stap() < tot && performance.now() - t0 < 40) { const voor = bevelen.stap(); spelStap(dt); if (bevelen.stap() === voor) break; }
        inhaalStand = `Catching up: ${Math.floor((100 * bevelen.stap()) / Math.max(1, tot))}%`;
        ververs();
        if (bevelen.stap() < tot && !strijd.uitslag()) { setTimeout(portie, 0); return; }
        ui.toonMelding = melding; geluid.speel = speel;
        inhaalStand = '';
        zetOnline(sessie);
        sessie.hervat(bevelen.stap());
        inhalen = null;
        ververs();
        ui.toonMelding('You are back in the battle.', { soort: 'uitleg', toon: true });
      };
      setTimeout(portie, 0);
    };
    netwerk = { kanaal, sessie, kamer, fout: () => ernst, paneelOpen: () => !paneel.hidden, vraagRematch, rematch: () => ({ ...rematch }) };
    zetOnline(sessie);
    q('online-weg').addEventListener('click', () => {
      sessie.sluit(); kanaal.sluit();
      zetModus({ soort: 'vrij', profiel: 'normaal', slagveld: modus.slagveld, endless: true });
      try { window.sessionStorage.removeItem(GEEN_TITEL); } catch (fout) { /* dan blijft het scherm zoals het was */ }
      window.location.reload();
    });
    q('online-begin').addEventListener('click', () => {
      if (!sessie.begin()) return;
      geluid.speel('ui_click'); ververs();
    });
    q('online-deel').addEventListener('click', () => {
      const tekst = duel ? `I challenge you to a duel in Aldervale! Open Multiplayer, then Standard, then Join a friend, and enter the code: ${kamer}` : `Join my game in Aldervale! Open Multiplayer, then Endless, then Join a friend, and enter the code: ${kamer}`;
      if (navigator.share) navigator.share({ text: tekst }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(tekst).then(() => ui.toonMelding(`Copied. Paste it in a message to your ${duel ? 'rival' : 'ally'}.`, { soort: 'uitleg', toon: true })).catch(() => {});
    });
    ververs();
    sessie.start();
    // F: gekoppeld via Find an opponent? Komt de ander niet binnen 20 s (een bevestiging raakte zoek), dan zoeken we opnieuw.
    if (modus.online.gezocht) setTimeout(() => {
      if (sessie.isKlaar() || ernst) return;
      sessie.sluit(); kanaal.sluit();
      zetModus({ soort: 'vrij', profiel: 'normaal', slagveld: modus.slagveld, endless: true });
      try { window.sessionStorage.removeItem(GEEN_TITEL); window.sessionStorage.setItem(ZOEK_WEER, duel ? '1' : '2'); } catch (fout) { /* dan zoek je zelf opnieuw */ }
      window.location.reload();
    }, 20000);
  }

  // Alles wat de tekenlaag moet weten. doel = waar je soldaten heen stuurt
  // (licht kort op), kader = het kader waarmee je soldaten kiest, effecten =
  // pijlen en gevallenen, balken = het leven van beschadigde bouwwerken.
  const staat = {
    gekozen: null, schim: null, eenheden: eenheden.lijst, doel: null, kader: null, nacht: () => (proloog ? proloog.nacht() : 0),
    effecten: strijd.effecten, balken: strijd.balken,
    vissers: visserij,
    schepen: () => [...haven.schepen(), ...visserij.schepen(), ...(doel && doel.schepen ? doel.schepen() : []), ...(zeeleven ? zeeleven.schepen() : [])],
    zee: null,
    heerRoep: null,
    ijs: null,
    storm: null,
    ladders: () => strijd.ladders(),
  };

  // --- Bouwen -------------------------------------------------------------------
  // sleutel = wat je aan het bouwen bent (of 'sloop'), begin en eind zijn
  // de tegels die je hebt aangetikt.
  const bouw = { sleutel: null, begin: null, eind: null };
  const SLOOP = 'sloop';

  // Werkt de schim op de kaart en de tekst in de bouwbalk bij.
  let geenErtsGezegd = false;   // Bartholt over het ontbrekende koper: één keer per spel
  function toonBouw() {
    if (!bouw.sleutel) {
      staat.schim = null;
      ui.zetBouwStand({ actief: null });
      naLeger();
      return;
    }
    const sloop = bouw.sleutel === SLOOP;
    const werk = bouwwerken[bouw.sleutel];
    let tegels = [];
    let hint;
    let betaalbaar = true;
    let tekortUitleg = '';

    if (sloop) {
      if (bouw.begin) tegels = [{ ...bouw.begin, ok: bouwer.magSlopen(bouw.begin.x, bouw.begin.y) }];
      const decor = bouw.begin && bouwer.isEigenDecor(bouw.begin.x, bouw.begin.y);   // 0.180.0: wat er bij het begin al rond je burcht stond
      if (!bouw.begin) hint = 'Tap a building of yours, or an old one near your keep.';
      else if (decor) hint = 'Tap the hammer to clear this away. It gives nothing back.';
      else if (tegels[0].ok) hint = 'Tap the hammer to tear this down. You get half the price back.';
      else hint = 'You cannot demolish this. Only your own buildings and the old ones near your keep.';
    } else {
      const naam = werk.naam.toLowerCase();
      if (bouw.begin) {
        const eind = werk.lijn && bouw.eind ? bouw.eind : bouw.begin;
        tegels = bouwer
          .lijn(bouw.begin.x, bouw.begin.y, eind.x, eind.y)
          .map((t) => ({ ...t, ok: !bouwer.waaromNiet(t.x, t.y, werk) }));
      }
      const goed = tegels.filter((t) => t.ok).length;
      const fout = tegels.length - goed;
      // Kun je het betalen? Zo niet, dan zie je wat je tekortkomt.
      const tekort = goed ? economie.tekort(werk.kosten, goed) : '';
      const kost = economie.kostTekst(werk.kosten, goed);
      betaalbaar = !tekort;
      // 0.229.0: wat je tekortkomt, voor de melding bij een tik op Place.
      if (tekort) {
        const mist = Object.entries(werk.kosten || {})
          .map(([sl, n]) => [sl, n * goed - economie.voorraad[sl]])
          .filter(([, d]) => d > 0)
          .map(([sl, d]) => `${d} ${(regels.grondstoffen[sl] ? regels.grondstoffen[sl].naam : sl).toLowerCase()}`);
        tekortUitleg = `Cannot place the ${naam.toLowerCase()}: not enough resources. You are ${mist.join(' and ')} short (it costs ${kost}).`;
      }
      if (!bouw.begin) {
        if (werk.lijn) hint = `Tap where the ${naam} starts.`;
        else if (werk.inMuur) hint = `Tap the piece of your wall where the ${naam} should go.`;
        else hint = `Tap where the ${naam} should go.`;
        if (werk.tip) hint += ` ${werk.tip}`;
      } else if (!goed && werk.lijn && bouw.eind) {
        hint = 'It fits nowhere here (red). Tap another end point.';
      } else if (!goed) {
        const reden = bouwer.waaromNiet(bouw.begin.x, bouw.begin.y, werk);
        hint = `Not here: ${reden}.`;
        // Geen erts op de hele kaart (level 9: geen koper): Bartholt zegt het één keer per spel.
        if (werk.dichtbij && reden === werk.dichtbij.geenOpKaart && !geenErtsGezegd) {
          geenErtsGezegd = true;
          const b = missies.figuren.bartholt;
          ui.toonVerhaal({ naam: b.naam, portret: b.portret, tekst: 'There is no copper ore in these lands, Sire. Build a harbour on the lake and buy copper from the ships.' });
        }
      } else if (tekort) {
        hint = `Not possible: ${tekort}.`;
        // Wie deze grondstof nog niet binnenkrijgt, heeft een zetje nodig.
        const mist = economie.tekortAan(werk.kosten, goed);
        const bron = Object.values(bouwwerken).find((w) => w.werker && regels.beroepen[w.werker].haalt === mist);
        if (bron && !economie.aantalMetBeroep(bron.werker)) {
          hint += bron === werk ? ' Demolish something: you get half back.' : ` First build ${metLidwoord(bron.naam.toLowerCase())}.`;
        }
      } else if (werk.lijn && !bouw.eind) {
        hint = `Tap where it ends, or tap the hammer to place this one piece for ${kost}.`;
      } else if (werk.lijn) {
        hint = `${goed} ${goed === 1 ? 'piece' : 'pieces'} for ${kost}` + (fout ? `, ${fout} not possible (red)` : '') + '. Tap another end point, or tap the hammer to place it.';
      } else {
        hint = `This costs ${kost}. Tap another spot, or tap the hammer to place it.`;
        // Een werkgebouw zonder boer doet niets: dat wil je vooraf weten.
        if (werk.werker && economie.bevolking().vrij <= 0) hint += ' Note: no peasant is free, the building waits until one arrives.';
      }
    }

    staat.schim = tegels.length ? tekenaar.maakSchim(sloop ? null : werk.soort, tegels, sloop) : null;
    ui.zetBouwStand({
      actief: bouw.sleutel,
      hint,
      bevestigTekst: sloop ? 'Demolish' : 'Place',
      kanBevestigen: betaalbaar && tegels.some((t) => t.ok),
      tekort: tekortUitleg,
    });
    naLeger();
  }

  // Een knop in de bouwbalk. Nog eens tikken op dezelfde knop begint opnieuw.
  function kiesBouw(sleutel) {
    if (meting.isBezig()) return;
    // Proloog: alleen het bouwwerk van de les is te kiezen (de knoppen zijn dan ook dicht).
    if (sleutel && proloog && proloog.bouwSleutel() !== sleutel) return;
    if (sleutel && bouwLes && bouwLes.actief() && bouwLes.bouwSleutel() !== sleutel) return;
    if (sleutel && heldenLes && heldenLes.actief() && heldenLes.bouwSleutel() !== sleutel) return;   // heldenles: idem   // bouwles: idem
    bouw.sleutel = sleutel;
    bouw.begin = null;
    bouw.eind = null;
    staat.gekozen = null;
    ui.toonTegel('');
    toonBouw();
  }

  function stopBouw() {
    kiesBouw(null);
  }

  function bevestigBouw() {
    if (!bouw.sleutel || !staat.schim) return;
    if (bouwLes && bouwLes.actief() && !bouwLes.magBevestig(bouw)) { geluid.speel('ui_denied'); return; }
    if (heldenLes && heldenLes.actief() && !heldenLes.magBevestig(bouw)) { geluid.speel('ui_denied'); return; }   // bouwles: pas als het klopt
    if (bouw.sleutel === SLOOP) geluid.speel(bevelen.voer({ soort: 'sloop', x: bouw.begin.x, y: bouw.begin.y }) ? 'build_demolish' : 'ui_denied');
    else {
      const gelukt = bevelen.voer({ soort: 'bouw', werk: bouw.sleutel, vakken: staat.schim.tegels.filter((t) => t.ok).map((t) => t.y * kaart.breedte + t.x) });
      geluid.speel(gelukt ? 'build_place' : 'ui_denied');
      if (gelukt && bouwwerken[bouw.sleutel].uniek) { ui.toonMelding(`${bouwwerken[bouw.sleutel].naam} stands: ${bouwwerken[bouw.sleutel].wonder.kort}.`, { soort: 'economie', toon: true }); kiesBouw(null); return; }
    }
    bouw.begin = null;
    bouw.eind = null;
    toonBouw();
  }

  // Een tik op de kaart terwijl je bouwt.
  function tikBouw(x, y) {
    if (bouwLes && bouwLes.actief() && !bouwLes.magTik(x, y, bouw)) { geluid.speel('ui_denied'); return; }
    if (heldenLes && heldenLes.actief() && !heldenLes.magTik(x, y, bouw)) { geluid.speel('ui_denied'); return; }   // bouwles: alleen de gouden plek
    const werk = bouwwerken[bouw.sleutel];
    if (werk && werk.lijn && bouw.begin) bouw.eind = { x, y };
    else bouw.begin = { x, y };
    toonBouw();
  }

  ui.maakBouwbalk(
    groepen,
    [
      // 0.205.0: Fortifications uit de Store (werk.winkel) staan alleen in de balk als je ze op deze telefoon hebt gekocht.
      // Bewust hier en niet in bouwer.waaromNiet: online voert de andere telefoon jouw bouwbevel ook uit, met zijn eigen Store.
      ...Object.values(bouwwerken).filter((werk) => werk.groep !== 'gilde' && (werk.sleutel === 'gilde' ? gildeMag() : mag(werk.sleutel)) && (!werk.winkel || inKist(werk.winkel)) && !(missie && (missie.geenBouw || []).includes(werk.sleutel))).map((werk) => ({ sleutel: werk.sleutel, naam: werk.naam, kost: economie.kostTekst(werk.kosten), groep: werk.groep })),
      { sleutel: SLOOP, naam: 'Demolish' },
    ],
    kiesBouw,
    stopBouw
  );
  setInterval(() => {
    metingen.push({ t: Date.now(), v: { ...economie.voorraad } });
    while (metingen.length > 13) metingen.shift();
    naVoorraad();
  }, 5000);
  ui.opBevestig(bevestigBouw);
  ui.opGeweigerd((tekst) => { geluid.speel('ui_denied'); ui.toonMelding(tekst, { soort: 'economie', toon: true }); });
  ui.opKlaar(stopBouw);
  toonBouw();

  // De voorraad in beeld. Verandert die terwijl je bouwt, dan kan iets
  // wat net te duur was nu wel, of andersom.
  // De verandering van de laatste minuut per grondstof: elke 5 seconden een meting.
  // Wat je uitgeeft telt mee, dus een gebouw neerzetten geeft een min.
  const metingen = [];
  const KERN = ['hout', 'steen', 'voedsel', 'goud', 'boeren'];   // altijd in de balk
  naVoorraad = () => {
    const volk = economie.bevolking();
    const stem = economie.stemming();
    // Een grondstof die je (nog) niet hebt en niet maakt, laat de lijst weg. Koper
    // pas als je de kopermijn hebt ontgrendeld. Is hij vol, dan staat hij in het rood.
    const eten = (economie.voorraad.voedsel || 0) + (economie.voorraad.brood || 0) + (economie.voorraad.vis || 0);
    const oudste = metingen.length ? metingen[0] : null;
    const grondstoffen = Object.entries(regels.grondstoffen)
      .filter(([naam, def]) => def.begin > 0 || economie.voorraad[naam] > 0 || (economie.maakt(naam) && (naam !== 'koper' || mag('kopermijn')) && (naam !== 'hop' || mag('hopveld')) && (naam !== 'bier' || mag('kroeg')) && (naam !== 'vis' || mag('vissershut'))))
      .map(([naam, def]) => {
        const max = economie.opslagMax(naam);
        const vol = Number.isFinite(max) && economie.voorraad[naam] >= max;
        // Voedsel in het rood als er minder is dan voor één maaltijdronde.
        const op = naam === 'voedsel' && volk.eters > 0 && eten < volk.nodig;
        const verschil = oudste && oudste.t < Date.now() - 20000 ? Math.round(((economie.voorraad[naam] - oudste.v[naam]) * 60000) / (Date.now() - oudste.t)) : null;
        return { sleutel: naam, naam: def.naam, aantal: economie.voorraad[naam], slecht: vol || op, max: Number.isFinite(max) ? max : null, verschil };
      });
    const boeren = { sleutel: 'boeren', naam: 'Peasants', aantal: `${volk.volk}/${volk.ruimte}` };
    const pop = { sleutel: 'populariteit', naam: 'Popularity', aantal: stem.populariteit, slecht: stem.populariteit < stem.grens };
    // In de balk staat de kern. Iets anders komt erbij zodra het in het rood staat.
    // Vis (0.121.0) staat in de balk zodra je een vissershut hebt of vis in voorraad.
    const balk = [...grondstoffen, boeren, pop].filter((g) => KERN.includes(g.sleutel) || g.slecht || (g.sleutel === 'vis' && (economie.voorraad.vis > 0 || economie.maakt('vis'))));
    ui.toonVoorraad(balk);
    // Het paneel achter de voorraad: alles met naam erbij, en de belasting.
    const plus = (getal) => (getal > 0 ? `+${getal}` : getal < 0 ? `−${-getal}` : '0');
    const wacht = volk.wachtend ? ` ${volk.wachtend} ${volk.wachtend === 1 ? 'building is' : 'buildings are'} waiting for a peasant.` : '';
    ui.toonVolk({
      regels: [
        `Peasants: ${volk.volk}, room for ${volk.ruimte}. ${stem.lopers} without work.${wacht}`,
        `Popularity ${stem.populariteit}. Every half minute ${plus(stem.totaal)}: ` + stem.factoren.filter((f) => f.waarde || f.naam !== 'variety').map((f) => `${f.naam} ${plus(f.waarde)}`).join(', ') + '.',
        `Everyone eats: ${volk.volk} peasants and ${volk.eters - volk.volk} soldiers need ${Math.round(volk.nodig * 60 / regels.bevolking.voedselElke * 10) / 10} food a minute (peasants eat ${regels.bevolking.eetPerPersoon * 60 / regels.bevolking.voedselElke} each, soldiers ${regels.bevolking.eetPerSoldaat * 60 / regels.bevolking.voedselElke}). Each person who cannot eat costs ${regels.bevolking.stemming.hongerPerPersoon} popularity.`,
        `From ${stem.grens} upwards new peasants arrive; below that they leave. From ${regels.bevolking.stemming.snelleGroei.vanaf} popularity ${regels.bevolking.stemming.snelleGroei.aantal} arrive at a time.`,
      ],
      tarieven: stem.tarieven.map((t) => ({ naam: t.naam, uitleg: `${volk.volk * t.goud} gold, ${plus(t.effect)}` })),
      gekozen: stem.belasting,
      voorraad: [...grondstoffen, { sleutel: 'populariteit', naam: 'Popularity', aantal: stem.populariteit, slecht: pop.slecht }],
    });
    // Het paneel van de kazerne rekent met goud en boeren: dat gaat mee.
    naLeger();
    if (bouw.sleutel && bouw.begin) toonBouw();
  };
  naVoorraad();
  ui.opBelasting((stand) => bevelen.voer({ soort: 'belasting', stand }));

  // --- Het leger --------------------------------------------------------------------
  // De kazerne: tik hem aan en leid soldaten op.
  // Siege gear krijgt een bevestiging zodra het zijn opdracht heeft: de ladders worden tegen de
  // muur gezet, de ram gaat de muur doorbreken, de toren wordt geplaatst, de katapult gaat schieten.
  // Gewone soldaten krijgen die melding niet. ontvangen = de eenheden die het bevel echt kregen;
  // doel = wat het bevel aanwees ('wall', 'gate', ...).
  function meldSiege(ontvangen, doel) {
    if (ontvangen.length) geluid.speel('siege_confirm');
    if (ontvangen.some((e) => leger.soorten[e.soldaat.sleutel].vast)) geluid.speel('siege_tower_roll', { wacht: 300 });
    const aantal = {};
    for (const e of ontvangen) {
      const def = leger.soorten[e.soldaat.sleutel];
      const soort = def.vast ? 'toren' : def.ladder ? 'ladder' : def.sleutel === 'katapult' ? 'katapult' : def.sleutel === 'trebuchet' ? 'trebuchet' : def.sabotage ? 'saboteur' : def.alleenBouw ? 'ram' : null;
      if (soort) aantal[soort] = (aantal[soort] || 0) + 1;
    }
    const rood = `the red ${doel || 'wall'}`;
    const tekst = {
      ladder: () => `A ladder is being set against ${rood}.`,
      toren: (n) => `${n > 1 ? 'The siege towers are' : 'The siege tower is'} being placed against ${rood}. Then your soldiers can climb over ${n > 1 ? 'them' : 'it'}.`,
      ram: (n) => `${n > 1 ? 'The battering rams are' : 'The battering ram is'} going to break through ${rood}.`,
      katapult: (n) => `${n > 1 ? 'The catapults are' : 'The catapult is'} going to fire at ${rood}.`,
      trebuchet: (n) => `${n > 1 ? 'The trebuchets are' : 'The trebuchet is'} going to hurl stones at ${rood}.`,
      saboteur: (n) => `${n > 1 ? 'The saboteurs sneak' : 'The saboteur sneaks'} toward ${rood} with a powder keg.`,
    };
    for (const soort of ['ladder', 'toren', 'ram', 'katapult', 'trebuchet']) {
      if (aantal[soort]) ui.toonMelding(tekst[soort](aantal[soort]), { soort: 'leger', toon: true });
    }
  }

  // Wat je ziet als een held zijn ability gebruikt (Engels, na te lezen).
  const HELD_ZIN = {
    tunnel: 'Hugo goes down and digs, 2 seconds per tile. Follow the golden arrow.',
    berserker: 'Rutger roars: Berserker! Double damage, half the pain, for ten seconds.',
    windvlaag: 'Mechteld calls the wind: a volley of arrows falls on the enemy.',
    noodherstel: 'Lambrecht and his hammer: your walls and buildings nearby are mended.',
    vrede: 'Wessel steps forward: the enemy soldiers around him stop fighting.',
    valstrik: 'Brandt springs his snares: the enemies around him are caught.',
    wervelslag: 'The Executioner spins his axe: everyone around him is cut down.',
    bliksemstorm: 'The Raven Mage calls the storm: lightning falls from the sky.',
    schildmuur: 'Aleid raises her shield: nothing gets through the shield wall for eight seconds.',
  };

  let kazerneVak = -1;         // de kazerne waarvan het paneel openstaat
  let kazerneBericht = '';     // wat er het laatst gebeurde
  const toonKazerne = () => {
    const x = kazerneVak % kaart.breedte;
    const y = Math.floor(kazerneVak / kaart.breedte);
    const gebouw = kazerneVak >= 0 ? bouwer.werkOp(x, y) : null;
    if (!gebouw || !gebouw.leidtOp) {
      kazerneVak = -1;
      ui.toonKazerne({ open: false });
      return;
    }
    if (gebouw.leidtOp === 'gilde') {
      ui.toonKazerne({
        open: true,
        kop: { titel: gebouw.naam, chips: [{ icoon: 'goud', tekst: String(economie.voorraad.goud), titel: 'Gold' }] },
        regels: [kazerneBericht || 'Ten wonders, each with a power of its own. Pick one, then place it on the map. Every wonder can be built once. Six of them you buy in the Store.'],
        knoppen: gilde.wonderen.map(wonderKaart),
      });
      return;
    }
    const volk = economie.bevolking();
    const isHeld = gebouw.leidtOp === 'held';
    ui.toonKazerne({
      open: true,
      kop: {
        titel: gebouw.naam,
        chips: isHeld ? [{ icoon: 'goud', tekst: String(economie.voorraad.goud) }]
          : [{ icoon: 'aanval', tekst: `${leger.plekken()}/${leger.max}`, titel: 'Army places' }, { icoon: 'goud', tekst: String(economie.voorraad.goud), titel: 'Gold' }, { icoon: 'boeren', tekst: `${Math.max(0, volk.vrij)} idle`, titel: 'Idle peasants' }],
      },
      regels: [
        gebouw.leidtOp === 'held' ? `${gebouw.naam}. Gold: ${economie.voorraad.goud}. A hero takes no army place and no peasant.` : `${gebouw.naam}. Army places: ${leger.plekken()} of ${leger.max}. Gold: ${economie.voorraad.goud}. Idle peasants: ${Math.max(0, volk.vrij)}.`,
        kazerneBericht || (gebouw.leidtOp === 'held' ? heldenRegel(): gebouw.leidtOp === 'mystiek' ? 'Mystic soldiers cost gold, copper and two idle peasants.' : gebouw.leidtOp === 'belegering' ? 'Siege gear costs gold, planks and one idle peasant. Ladder bearers are trained at the barracks.' : gebouw.leidtOp === 'stal' ? 'A mounted knight costs gold, copper, wheat and one idle peasant. Each stable holds five horses and needs a horse keeper.' : 'A soldier costs gold and one idle peasant.'),
      ],
      knoppen: Object.values(leger.soorten).filter((def) => mag(def.sleutel) && (!def.winkel || inKist(def.winkel)) && (def.kazerne || 'klassiek') === (gebouw.leidtOp === true ? 'klassiek' : gebouw.leidtOp)).map((def) => ({ sleutel: def.sleutel, naam: def.naam, kost: economie.kostTekst(def.kosten), kan: !leger.waaromNiet(def.sleutel, heldOpties(def.sleutel)) && !(def.held && heldenLes && heldenLes.actief() && def.sleutel !== 'rutger'), ...(def.held ? heldKaart(def) : soldaatKaart(def)) })),
    });
  };
  // Level 9 (heldenles): Rutger is gratis. In de les mag alleen Rutger.
  const heldGratis = (sleutel) => !!(missie && missie.heldenLes && sleutel === 'rutger');
  const heldOpties = (sleutel) => ({ gratis: heldGratis(sleutel) });
  // De regel onder de kop van de heldenzaal: wie is er gevallen en wanneer komt hij terug.
  const heldenRegel = () => {
    const weg = leger.heldenStand().filter((h) => h.terug > 0);
    if (weg.length) return `Returning here: ${weg.map((h) => `${leger.soorten[h.sleutel].naam} in ${klok(h.terug)}`).join(', ')}.`;
    return 'Call as many heroes as you can pay for, each of them once. A fallen hero returns here after 3 minutes.';
  };
  // Heldenzaal (0.125.0): wat een kaartje van een held toont (portret, poppetje, uitleg, prijs).
  // Kazerne (0.134.0): het kaartje van een gewone soldaat: poppetje, wat hij kan, stats, kosten en waarom niet.
  const getal = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));
  // 0.135.0: de waarden als balken en de kosten per grondstof (rood als je tekortkomt).
  const rolVan = (def) => (def.held ? 'Hero' : def.kazerne === 'belegering' || def.alleenBouw ? 'Siege' : def.kazerne === 'stal' ? 'Mounted' : def.kazerne === 'mystiek' ? 'Mystic' : !(def.schade > 0) ? 'Support' : (def.bereik || 0) > 2 ? 'Ranged' : 'Melee');
  const waardenVan = (def) => {
    const bouw = def.schadeBouw || 0;
    const schade = def.schade || 0;
    return [
      { naam: 'Life', tekst: def.onkwetsbaar ? 'Cannot die' : getal(def.leven || 0), n: def.leven || 0 },
      def.alleenBouw ? { naam: 'Wall damage', tekst: getal(bouw), n: bouw } : { naam: 'Damage', tekst: schade > 0 ? `${getal(schade)}${bouw && bouw !== schade ? ` (walls ${getal(bouw)})` : ''}` : '0', n: Math.max(schade, bouw) },
      { naam: 'Range', tekst: getal(def.bereik || 0), n: def.bereik || 0 },
      { naam: 'Speed', tekst: getal(def.snelheid || 0), n: def.snelheid || 0 },
    ];
  };
  const kostDelenVan = (def, gratis) => {
    if (gratis) return [{ icoon: 'goud', tekst: 'free' }];
    const delen = Object.entries(def.kosten || {}).map(([g, n]) => ({ icoon: g, tekst: `${n} ${g === 'goud' ? 'gold' : economie.kostTekst({ [g]: n }).replace(/^\d+\s*/, '')}`, kort: (economie.voorraad[g] || 0) < n }));
    if (!def.held) {
      const boeren = leger.boerenVan(def);
      const plekken = leger.plekkenVan(def);
      delen.push({ icoon: 'boeren', tekst: `${boeren} ${boeren === 1 ? 'peasant' : 'peasants'}`, kort: Math.max(0, economie.bevolking().vrij) < boeren });
      delen.push({ icoon: 'aanval', tekst: `${plekken} ${plekken === 1 ? 'place' : 'places'}`, kort: leger.plekken() + plekken > leger.max });
    }
    return delen;
  };
  const soldaatKaart = (def) => {
    let figuur = null;
    try { figuur = tekenaar.figuurVan(SOORT[def.soort]); } catch (fout) { figuur = null; }
    const bouw = def.schadeBouw || 0;
    const schade = def.alleenBouw ? `Damage to walls ${getal(bouw)}` : def.schade > 0 ? `Damage ${getal(def.schade)}${bouw && bouw !== def.schade ? ` (walls ${getal(bouw)})` : ''}` : 'No attack';
    const boeren = leger.boerenVan(def);
    const plekken = leger.plekkenVan(def);
    return {
      figuur,
      kort: def.kosten && def.kosten.goud ? `${def.kosten.goud} gold${Object.keys(def.kosten).length > 1 ? ' +' : ''}` : economie.kostTekst(def.kosten),   // op het kaartje; de volle prijs staat eronder
      tip: def.tip || '',
      stats: `Life ${getal(def.leven)} · ${schade} · Range ${getal(def.bereik)} · Speed ${getal(def.snelheid)}`,
      kosten: `Cost: ${economie.kostTekst(def.kosten)} · ${boeren} ${boeren === 1 ? 'peasant' : 'peasants'} · ${plekken} army ${plekken === 1 ? 'place' : 'places'}`,
      waarom: leger.waaromNiet(def.sleutel),
      rol: rolVan(def),
      waarden: waardenVan(def),
      kostDelen: kostDelenVan(def),
      goudKort: (economie.voorraad.goud || 0) < ((def.kosten && def.kosten.goud) || 0),
      aantal: leger.aantalVan(def.sleutel),
    };
  };
  const heldKaart = (def) => {
    let figuur = null;
    try { figuur = tekenaar.figuurVan(SOORT[def.soort]); } catch (fout) { figuur = null; }
    return {
      held: true,
      portret: `beelden/portretten/${def.portret || def.sleutel}.jpg`,
      figuur,
      ability: def.ability ? `${def.ability.naam} (every ${def.ability.wacht} s)` : '',
      uitleg: def.uitleg || {},
      prijs: heldGratis(def.sleutel) ? 'free' : def.kosten && def.kosten.goud ? `${def.kosten.goud} gold` : economie.kostTekst(def.kosten),
      waarom: heldenLes && heldenLes.actief() && def.sleutel !== 'rutger' ? 'first Rutger, Bartholt says' : leger.waaromNiet(def.sleutel, heldOpties(def.sleutel)),
      rol: rolVan(def),
      waarden: waardenVan(def),
      kostDelen: kostDelenVan(def, heldGratis(def.sleutel)),
      goudKort: !heldGratis(def.sleutel) && (economie.voorraad.goud || 0) < ((def.kosten && def.kosten.goud) || 0),
      tip: def.tip || '',
      aantal: leger.aantalVan(def.sleutel),
    };
  };
  // Architectengilde: het kaartje van een wonder (gebouwd? betaalbaar? wat doet het?).
  const wonderReden = (w) => (wonderDicht(w) ? wonderDicht(w) : gilde.gebouwd(w.sleutel) ? 'it is already built' : economie.tekort(w.kosten) ? `you lack ${economie.tekort(w.kosten)}` : '');
  const wonderKaart = (w) => {
    let figuur = null;
    try { figuur = assets.haal(w.beeld || OBJECT_ASSET[w.soort]).beeld; } catch (fout) { figuur = null; }
    const reden = wonderReden(w);
    const gebouwd = gilde.gebouwd(w.sleutel);
    return {
      sleutel: w.sleutel, naam: w.naam, kost: economie.kostTekst(w.kosten), kan: !reden, figuur,
      kort: `${w.kosten.goud || 0} gold +`, tip: w.tip, rol: w.wonder.rol, waarden: [],
      kostDelen: Object.entries(w.kosten).map(([g, n]) => ({ icoon: g, tekst: `${n} ${g === 'goud' ? 'gold' : economie.kostTekst({ [g]: n }).replace(/^\d+\s*/, '')}`, kort: (economie.voorraad[g] || 0) < n })),
      goudKort: (economie.voorraad.goud || 0) < (w.kosten.goud || 0), aantal: 0, waarom: reden,
      knopTekst: wonderDicht(w) ? (w.wonder.winkel ? 'In the Store' : 'Win level 10') : gebouwd ? `${w.naam} stands` : `Build ${w.naam}`,
    };
  };
  const sluitKazerne = () => {
    kazerneVak = -1;
    kazerneBericht = '';
    ui.toonKazerne({ open: false });
  };
  ui.opKazerneSluit(sluitKazerne);
  ui.opOpleiden((sleutel) => {
    // Architectengilde: een wonder kiezen sluit het paneel en zet je in bouwstand.
    if (bouwwerken[sleutel] && bouwwerken[sleutel].wonder) {
      const reden = wonderReden(bouwwerken[sleutel]);
      if (reden) { geluid.speel('ui_denied'); kazerneBericht = `Not possible: ${reden}.`; toonKazerne(); return; }
      sluitKazerne();
      kiesBouw(sleutel);
      return;
    }
    if (heldenLes && heldenLes.actief() && leger.soorten[sleutel] && leger.soorten[sleutel].held && sleutel !== 'rutger') { geluid.speel('ui_denied'); return; }   // heldenles: eerst Rutger
    const reden = bevelen.voer({ soort: 'opleiden', sleutel, kazerne: kazerneVak, opties: heldOpties(sleutel) });
    if (reden) geluid.speel('ui_denied');
    else {
      const soort = leger.soorten[sleutel];
      geluid.speel({ mystiek: 'mystic_ready', belegering: 'siegeworks_ready', stal: 'horse_neigh' }[soort.kazerne] || 'barracks_ready');
      if (soort.held) { kazerneBericht = `${soort.naam} answers your call. Select your hero and press ${soort.ability ? soort.ability.naam : 'the ability button'}.`; toonKazerne(); naLeger(); return; }
      if (!soort.alleenBouw && soort.kazerne !== 'belegering') geluid.speel('unit_ready_shout', { wacht: 350 });
    }
    kazerneBericht = reden ? `Not possible: ${reden}.` : `${metLidwoord(leger.soorten[sleutel].naam.toLowerCase(), true)} is ready at the ${leger.soorten[sleutel].kazerne === 'stal' ? 'stable' : leger.soorten[sleutel].kazerne === 'belegering' ? 'siege workshop' : 'barracks'}.`;
    toonKazerne();
  });

  // De voorraadkamer: tik hem aan en verkoop wat je over hebt voor goud.
  let handelVak = -1;
  let handelBericht = '';
  let havenModus = 'koop';
  let havenPartij = 1;
  const klok = (s) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };   // 0.140.0: 119.7 s was 1:00, nu 2:00
  // De haven (0.119.0): een bord. Goed, kant en hoeveelheid kies je alleen; pas "Confirm" bestelt.
  let havenGoed = null;
  let havenHerhaal = false;   // Repeat aangezet terwijl het schip aan de kade ligt: geldt voor de volgende bestelling (0.140.0)
  const toonHaven = () => {
    const hr = haven.regels;
    const info = haven.info(handelVak);
    if (!info) { handelVak = -1; ui.toonHandel({ open: false }); return; }
    const o = info.order;
    const koop = havenModus === 'koop';
    const per = hr.per * havenPartij;
    const naam = (n) => regels.grondstoffen[n].naam;
    const klein = (n) => naam(n).toLowerCase();
    const lijst = koop ? hr.koop : hr.verkoop;
    const goederen = Object.keys(lijst).filter((n) => regels.grondstoffen[n] && (n !== 'koper' || mag('kopermijn')) && (n !== 'hop' || mag('hopveld')) && (n !== 'bier' || mag('kroeg')));
    if (havenGoed && !goederen.includes(havenGoed)) havenGoed = null;
    let schip;
    if (o && o.tijd > 0) schip = { tekst: o.soort === 'koop' ? `Ship at sea. Back in ${klok(o.tijd)} with ${o.aantal} ${klein(o.naam)}.` : `Ship at sea. Back in ${klok(o.tijd)} with ${o.goud} gold.`, voortgang: 1 - o.tijd / info.reis };
    else if (o) schip = { tekst: `Ship at the quay: no room for ${o.rest} ${klein(o.naam)}.`, voortgang: 1 };
    else if (info.herhaal && info.herhaalReden) schip = { tekst: `Repeat waits at the quay: ${info.herhaalReden}.`, voortgang: null };
    else schip = { tekst: 'Your ship is at the quay, ready to sail.', voortgang: null };
    if (info.herhaal) {
      const hh = info.herhaal;
      schip.tekst += ` Repeats: ${hh.soort === 'koop' ? 'buy' : 'sell'} ${hh.partijen * hr.per} ${klein(hh.naam)}.`;
    }
    // Wat de bevestigknop en de som laten zien
    let som, bevestig;
    if (!havenGoed) {
      som = { tekst: koop ? 'Choose goods to buy.' : 'Choose goods to sell.', sub: koop ? `You pay now. The ship is back in ${klok(hr.reis)}.` : `The ship takes the goods now. It is back in ${klok(hr.reis)} with the gold.` };
      bevestig = { tekst: koop ? 'Buy' : 'Sell', kan: false, verkoop: !koop };
    } else {
      const goud = Math.round(lijst[havenGoed] * (koop ? 1 : economie.havenKeer()) * havenPartij);
      const reden = haven.waaromNiet(handelVak, havenModus, havenGoed, havenPartij);
      const na = economie.voorraad.goud + (koop ? -goud : 0);
      som = { tekst: `${per} ${klein(havenGoed)}, ${goud} gold`, sub: koop ? `Gold ${economie.voorraad.goud} \u2192 ${na}. Back in ${klok(hr.reis)}.` : `You get ${goud} gold when the ship is back in ${klok(hr.reis)}.` };
      if (reden && !(o && o.tijd > 0)) som.sub = `Not possible: ${reden}.`;
      bevestig = { tekst: o ? 'Ship away' : reden ? (koop ? 'Buy' : 'Sell') : koop ? `Buy for ${goud} gold` : `Sell for ${goud} gold`, kan: !reden, verkoop: !koop };
    }
    if (handelBericht) som.sub = handelBericht;
    ui.toonHaven({
      open: true,
      goud: economie.voorraad.goud,
      schip,
      modi: [
        { sleutel: 'modus:koop', naam: 'Buy', gekozen: koop },
        { sleutel: 'modus:verkoop', naam: 'Sell', gekozen: !koop },
      ],
      partijen: (hr.partijen || [1]).map((p) => ({ sleutel: `partij:${p}`, naam: `${p * hr.per}`, gekozen: havenPartij === p })),
      goederen: goederen.map((n) => {
        const goud = Math.round(lijst[n] * (koop ? 1 : economie.havenKeer()) * havenPartij);
        const kan = !o && (koop ? economie.voorraad.goud >= goud && economie.opslagMax(n) - economie.voorraad[n] >= per : economie.voorraad[n] >= per);
        return { sleutel: `goed:${n}`, n, naam: naam(n), prijs: `${hr.per} for ${Math.round(lijst[n] * (koop ? 1 : economie.havenKeer()))} gold`, voorraad: economie.voorraad[n], gekozen: havenGoed === n, kan };
      }),
      som,
      bevestig,
      herhaal: { aan: !!info.herhaal || (!o && havenHerhaal) },
    }, (sleutel) => {
      const [soort, waarde] = sleutel.split(':');
      if (soort === 'modus') { havenModus = waarde; handelBericht = ''; geluid.speel('ui_click'); }
      else if (soort === 'partij') { havenPartij = +waarde; handelBericht = ''; geluid.speel('ui_click'); }
      else if (soort === 'goed') { havenGoed = waarde; handelBericht = ''; geluid.speel('ui_click'); }
      else if (sleutel === 'herhaal') {
        geluid.speel('ui_click');
        if (info.herhaal) { bevelen.voer({ soort: 'havenHerhaal', vak: handelVak, herhaal: null }); havenHerhaal = false; handelBericht = 'Repeat off. The ship stays at the quay after this trip.'; }
        else if (o) {
          bevelen.voer({ soort: 'havenHerhaal', vak: handelVak, herhaal: { soort: o.soort, naam: o.naam, partijen: o.partijen || Math.max(1, Math.round(o.aantal / hr.per)) } });
          handelBericht = 'Repeat on. When the ship is back, it sails again with the same order.';
        } else {
          havenHerhaal = !havenHerhaal;
          handelBericht = havenHerhaal ? `Repeat on. Press ${koop ? 'Buy' : 'Sell'}: the ship keeps repeating that order.` : '';
        }
      }
      else if (sleutel === 'bevestig') {
        if (!havenGoed) { geluid.speel('ui_denied'); handelBericht = 'Choose goods first.'; }
        else {
          const reden = bevelen.voer({ soort: 'havenBestel', vak: handelVak, modus: havenModus, goed: havenGoed, partij: havenPartij });
          if (reden) geluid.speel('ui_denied');
          else if (havenHerhaal) { bevelen.voer({ soort: 'havenHerhaal', vak: handelVak, herhaal: { soort: havenModus, naam: havenGoed, partijen: havenPartij } }); havenHerhaal = false; }
          handelBericht = reden ? `Not possible: ${reden}.` : '';
        }
      }
      toonHaven();
    });
  };
  const toonHandel = () => {
    const gebouw = handelVak >= 0 ? bouwer.werkOp(handelVak % kaart.breedte, Math.floor(handelVak / kaart.breedte)) : null;
    if (gebouw && gebouw.haven) { toonHaven(); return; }
    if (!gebouw || !gebouw.handel || !regels.handel) {
      handelVak = -1;
      ui.toonHandel({ open: false });
      return;
    }
    const h = regels.handel;
    ui.toonHandel({
      open: true,
      haven: false,
      regels: [`Storehouse. Gold: ${economie.voorraad.goud}. Each storehouse holds ${regels.opslag.voorraadkamer} of every resource.`, handelBericht || `Sell in lots of ${h.per} for gold.`],
      knoppen: Object.keys(h.prijs).filter((n) => regels.grondstoffen[n] && (economie.voorraad[n] > 0 || economie.maakt(n))).map((n) => ({
        sleutel: n,
        naam: `${regels.grondstoffen[n].naam} (${economie.voorraad[n]})`,
        kost: `${h.per} for ${economie.verkoopPrijs(n)} gold`,
        kan: economie.voorraad[n] >= h.per,
      })),
    }, (n) => {
      const reden = bevelen.voer({ soort: 'verkoop', goed: n });
      geluid.speel(reden ? 'ui_denied' : 'coins');
      handelBericht = reden ? `Not possible: ${reden}.` : `Sold: ${h.per} ${regels.grondstoffen[n].naam.toLowerCase()} for ${economie.verkoopPrijs(n)} gold.`;
      toonHandel();
    });
  };
  // De zagerij: tik hem aan en kies vanaf hoeveel hout de zagers planken maken.
  // Die grens geldt voor elke zagerij tegelijk (economie.zetReserve). Gebruikt het paneel van de handel.
  const ZAAG_GRENZEN = [0, 10, 20, 30, 50, 80, 120];
  let zagerVak = -1;
  let zagerBericht = '';
  const toonZagerij = () => {
    const gebouw = zagerVak >= 0 ? bouwer.werkOp(zagerVak % kaart.breedte, Math.floor(zagerVak / kaart.breedte)) : null;
    const grens = economie.reserveVan('zager');
    if (!gebouw || gebouw.werker !== 'zager' || grens === null) {
      zagerVak = -1;
      ui.toonHandel({ open: false });
      return;
    }
    const aantal = economie.aantalMetBeroep('zager');
    ui.toonHandel({
      open: true,
      regels: [
        `Sawmill. Wood: ${economie.voorraad.hout}. Your sawyers (${aantal}) leave ${grens} wood in the stores for building and only saw what is above that.`,
        zagerBericht || 'Choose how much wood to keep. This counts for every sawmill.',
      ],
      knoppen: ZAAG_GRENZEN.map((n) => ({ sleutel: String(n), naam: `Keep ${n}`, kost: n === grens ? 'now' : n === 0 ? 'saw all' : 'wood', kan: true })),
    }, (sleutel) => {
      const n = Number(sleutel);
      bevelen.voer({ soort: 'reserve', beroep: 'zager', n });
      geluid.speel('ui_click');
      zagerBericht = n === 0 ? 'Your sawyers now saw all wood into planks.' : `Your sawyers now keep ${n} wood for building.`;
      toonZagerij();
    });
  };
  verversHandel = () => { if (handelVak >= 0) toonHandel(); else if (zagerVak >= 0) toonZagerij(); };
  ui.opHandelSluit(() => { handelVak = -1; handelBericht = ''; zagerVak = -1; zagerBericht = ''; ui.toonHandel({ open: false }); });
  ui.opHavenSluit(() => { handelVak = -1; handelBericht = ''; havenGoed = null; havenHerhaal = false; ui.toonHandel({ open: false }); });

  // Soldaten kiezen: de knoppen rechts onderin en de uitleg erboven.
  let kaderAan = false;        // staat de knop Kader aan?
  let trebuchetModus = false;  // de speler kiest een plek voor een trebuchet
  let trebuchetPlek = null;    // het voorbeeld: { x, y, ok, doelen } (staat.trebPlek, de tekenlaag tekent de ring)
  let bouwMenu = false;        // het menu van wat een ingenieur kan bouwen staat open
  let ballistaModus = false;   // de speler kiest een stuk muur of toren voor een ballista
  let ballistaPlek = null;     // het voorbeeld voor de ballista (zelfde vorm als trebuchetPlek)
  let mortierModus = false;    // Mortar (Store, 0.182.0): de speler kiest een plek op de grond
  let mortierPlek = null;
  const magMortier = () => !!(leger.soorten.mortier && inKist('troep:mortier'));
  const MORTIERMELDING = 'A mortar needs a free, open spot on the ground. Tap one.';
  const zetMortierPlek = (x, y) => {
    const ok = strijd.mortierPlekOk(y * kaart.breedte + x, mijnTeam);
    mortierPlek = { x, y, ok, doelen: [], bereik: strijd.mortierBereik(), min: leger.soorten.mortier.minBereik || 0 };
    geluid.speel('ui_click');
    if (!ok) ui.toonMelding(MORTIERMELDING, { soort: 'leger' });
    naLeger();
  };
  function bouwMortierHier() {
    const { x, y } = mortierPlek;
    const kosten = leger.soorten.mortier.kosten;
    const mist = economie.tekort(kosten);
    if (mist) {
      geluid.speel('ui_denied');
      ui.toonMelding(`A mortar costs ${economie.kostTekst(kosten)}: ${mist}.`, { soort: 'leger' });
      return;
    }
    const uitkomst = bevelen.voer({ soort: 'mortier', wie: bevelen.nrs(leger.gekozen()), vak: y * kaart.breedte + x });
    if (uitkomst > 0) {
      staat.doel = { x, y, duur: 1400, tot: performance.now() + 1400 };
      geluid.speel('order_move');
      ui.toonMelding(`An engineer is on his way to build the mortar (${economie.kostTekst(kosten)}).`, { soort: 'leger' });
      mortierModus = false;
      bouwMenu = false;
      naLeger();
    } else {
      geluid.speel('ui_denied');
      ui.toonMelding(uitkomst === -2 ? 'No free engineer selected. Pick an engineer who is not busy.' : uitkomst === -1 ? `You can have at most ${leger.soorten.mortier.maxPerLeger || 2} mortars at a time.` : MORTIERMELDING, { soort: 'leger' });
    }
  }
  const BOUWMELDING_MUUR = 'A ballista goes on a piece of your wall or on a tower. Tap one.';
  const zetBallistaPlek = (x, y) => {
    const ok = strijd.ballistaPlekOk(y * kaart.breedte + x, mijnTeam);
    ballistaPlek = { x, y, ok, doelen: [], bereik: strijd.ballistaBereik(), min: 0 };
    geluid.speel('ui_click');
    if (!ok) ui.toonMelding('There is already a ballista here. Pick another piece of wall.', { soort: 'leger' });
    naLeger();
  };
  function bouwBallistaHier() {
    const { x, y } = ballistaPlek;
    const kosten = leger.soorten.ballista.kosten;
    const mist = economie.tekort(kosten);
    if (mist) {
      geluid.speel('ui_denied');
      ui.toonMelding(`A ballista costs ${economie.kostTekst(kosten)}: ${mist}.`, { soort: 'leger' });
      return;
    }
    const uitkomst = bevelen.voer({ soort: 'ballista', wie: bevelen.nrs(leger.gekozen()), vak: y * kaart.breedte + x });
    if (uitkomst > 0) {
      staat.doel = { x, y, duur: 1400, tot: performance.now() + 1400 };
      geluid.speel('order_move');
      ui.toonMelding(`An engineer is on his way to build the ballista (${economie.kostTekst(kosten)}).`, { soort: 'leger' });
      ballistaModus = false;
      bouwMenu = false;
      naLeger();
    } else {
      geluid.speel('ui_denied');
      ui.toonMelding(uitkomst === -2 ? 'No free engineer selected. Pick an engineer who is not busy.' : uitkomst === -1 ? 'You can have at most 4 ballistas at a time.' : uitkomst === -3 ? 'The engineer cannot get up there. Open a gate or stairs to that wall first.' : BOUWMELDING_MUUR, { soort: 'leger' });
    }
  }
  const zetTrebuchetPlek = (x, y) => {
    const ok = strijd.trebuchetPlekOk(y * kaart.breedte + x, mijnTeam);
    trebuchetPlek = { x, y, ok, doelen: ok ? strijd.trebuchetDoelen(x, y, mijnTeam) : [], bereik: leger.soorten.trebuchet.bereik - 1, min: leger.soorten.trebuchet.minBereik };
    staat.trebPlek = trebuchetPlek;
    geluid.speel('ui_click');
    if (!ok) ui.toonMelding('A trebuchet needs a free, open spot on the ground.', { soort: 'leger' });
    naLeger();
  };
  function bouwTrebuchetHier() {
    const { x, y } = trebuchetPlek;
    const kosten = leger.soorten.trebuchet.kosten;
    const mist = economie.tekort(kosten);
    if (mist) {
      geluid.speel('ui_denied');
      ui.toonMelding(`A trebuchet costs ${economie.kostTekst(kosten)}: ${mist}.`, { soort: 'leger' });
      return;
    }
    const uitkomst = bevelen.voer({ soort: 'trebuchet', wie: bevelen.nrs(leger.gekozen()), vak: y * kaart.breedte + x });
    if (uitkomst > 0) {
      staat.doel = { x, y, duur: 1400, tot: performance.now() + 1400 };
      geluid.speel('order_move');
      ui.toonMelding(`Two engineers are on their way to build the trebuchet (${economie.kostTekst(kosten)}).`, { soort: 'leger' });
      trebuchetModus = false;
      naLeger();
    } else {
      geluid.speel('ui_denied');
      ui.toonMelding(uitkomst === -2 ? 'A trebuchet takes two siege engineers. Train another engineer first.' : uitkomst < 0 ? `You can have at most ${strijd.trebuchetStand(mijnTeam).max} trebuchets at a time.` : 'A trebuchet needs a free, open spot on the ground.', { soort: 'leger' });
    }
  }
  ui.opBouw(() => {
    // Build opent of sluit het menu; een bouwmodus die aan staat gaat weer uit.
    bouwMenu = !bouwMenu && !(trebuchetModus || ballistaModus || mortierModus);
    trebuchetModus = false;
    ballistaModus = false;
    mortierModus = false;
    naLeger();
  });
  ui.opMortier(() => {
    if (mortierModus && mortierPlek) { if (mortierPlek.ok) bouwMortierHier(); else { geluid.speel('ui_denied'); ui.toonMelding(MORTIERMELDING, { soort: 'leger' }); } return; }
    mortierModus = !mortierModus;
    if (mortierModus) { trebuchetModus = false; ballistaModus = false; }
    naLeger();
  });
  ui.opBallista(() => {
    if (ballistaModus && ballistaPlek) { if (ballistaPlek.ok) bouwBallistaHier(); else { geluid.speel('ui_denied'); ui.toonMelding(BOUWMELDING_MUUR, { soort: 'leger' }); } return; }
    ballistaModus = !ballistaModus;
    if (ballistaModus) { trebuchetModus = false; mortierModus = false; }
    naLeger();
  });
  ui.opTrebuchet(() => {
    if (trebuchetModus && trebuchetPlek) { if (trebuchetPlek.ok) bouwTrebuchetHier(); else { geluid.speel('ui_denied'); ui.toonMelding('A trebuchet needs a free, open spot on the ground.', { soort: 'leger' }); } return; }
    trebuchetModus = !trebuchetModus;
    if (trebuchetModus) { ballistaModus = false; mortierModus = false; }
    naLeger();
  });
  // 0.205.0 Moat Digger: Dig moat, dan tik je het begin en het eind van een rechte lijn (tot 12 tegels).
  let grachtModus = false;
  let grachtBegin = null;   // { x, y }
  const graverGekozen = () => leger.gekozen().filter((e) => leger.soorten[e.soldaat.sleutel].graaft);
  ui.opGracht(() => {
    grachtModus = !grachtModus;
    grachtBegin = null;
    staat.grachtLijn = null;
    geluid.speel('ui_click');
    naLeger();
  });
  function grachtTik(x, y) {
    if (!binnenKaart(kaart, x, y)) return;
    const vak = y * kaart.breedte + x;
    if (!grachtBegin) {
      grachtBegin = { x, y };
      staat.grachtLijn = strijd.grachtVoorbeeld(vak, vak);
      geluid.speel('ui_click');
      naLeger();
      return;
    }
    const van = grachtBegin.y * kaart.breedte + grachtBegin.x;
    const uit = bevelen.voer({ soort: 'gracht', wie: bevelen.nrs(graverGekozen()), begin: van, eind: vak });
    if (uit === undefined || uit > 0) {
      geluid.speel('order_move');
      staat.doel = { x, y, duur: 1400, tot: performance.now() + 1400 };
      ui.toonMelding(uit > 0 ? `Your moat ${uit === 1 ? 'digger digs 1 tile' : `diggers dig ${uit} tiles`}. A dry moat slows enemies; once it touches water, it fills up.` : 'Your moat diggers set to work.', { soort: 'leger' });
      grachtModus = false;
    } else {
      geluid.speel('ui_denied');
      ui.toonMelding(uit === -1 ? `You can dig at most ${(leger.soorten.grachtgraver.graaft || {}).max || 40} moat tiles.` : uit === -2 ? 'Select a Moat Digger first.' : 'A moat cannot go there: not on water, rock or buildings, and keep 1 tile away from walls.', { soort: 'leger' });
    }
    grachtBegin = null;
    staat.grachtLijn = null;
    naLeger();
  }
  // Formaties en Hold (0.121.0)
  const FORMATIE_NAAM = { vrij: 'Free', lijn: 'Line', schild: 'Shield', blok: 'Block', wijd: 'Wide' };
  const FORMATIE_UITLEG = {
    vrij: 'Formation: Free. They gather as close to the spot as they can.',
    lijn: 'Formation: Line. One wide row, fighters in front, archers behind.',
    schild: 'Formation: Shield. Fighters in front and behind, archers safe in the middle.',
    blok: 'Formation: Block. A tight square, fighters in front, archers behind.',
    wijd: 'Formation: Wide. A loose square with room between the men.',
  };
  ui.opFormatie(() => {
    if (proloog || (legerLes && legerLes.actief() && !legerLes.mag('formatie'))) return;
    const f = leger.volgendeFormatie();
    geluid.speel('order_move');
    ui.toonMelding(FORMATIE_UITLEG[f], { soort: 'leger' });
    naLeger();
  });
  ui.opHoud(() => {
    if (proloog || (legerLes && legerLes.actief() && !legerLes.mag('houd'))) return;
    const t = leger.telling();
    const aan = !(t.houdbaar > 0 && t.houdt === t.houdbaar);
    const n = bevelen.voer({ soort: 'houd', wie: bevelen.nrs(leger.gekozen()), aan });
    geluid.speel(n ? 'order_move' : 'ui_denied');
    if (n) ui.toonMelding(aan ? 'Hold: they stay where they are and only fight what comes close. Archers shoot what is in range.' : 'Hold is off: they fight freely again.', { soort: 'leger' });
    naLeger();
  });
  // De ability van de gekozen held (0.125.0).
  // Meer helden gekozen (0.173.0): de knop hoort bij de eerste die klaar is, anders bij wie het kortst moet wachten.
  // Na een tik schuift hij dus door naar de volgende held.
  const gekozenHelden = () => leger.gekozen().filter((e) => leger.soorten[e.soldaat.sleutel].ability);
  function abilityHeld() {
    let beste = null;
    let kort = Infinity;
    for (const e of gekozenHelden()) {
      const st = strijd.heldStand(e);
      const wacht = !st ? Infinity : st.wacht;
      if (wacht < kort) { beste = e; kort = wacht; }
    }
    return beste;
  }
  function abilityStand() {
    const h = abilityHeld();
    const st = h ? strijd.heldStand(h) : null;
    if (!st || gekozenHelden().length < 2) return st;
    const kort = leger.soorten[h.soldaat.sleutel].naam.replace(/^(Sister|Sir|Master) /, '').split(' ')[0];
    return { ...st, naam: `${kort}\n${st.naam}` };
  }
  // Hugo (0.175.0): de knop Tunnel vraagt twee tikken op de kaart, begin en eind. Nog eens op de knop: stoppen.
  let tunnelKeuze = null;
  function tunnelTik(x, y) {
    const B = kaart.breedte;
    const vak = binnenKaart(kaart, x, y) ? y * B + x : -1;
    const h = tunnelKeuze.held;
    if (!h || h.dood) { tunnelKeuze = null; return; }
    if (tunnelKeuze.begin === null) {
      const reden = vak < 0 ? 'tap a spot on the map' : strijd.tunnelKeur(h, vak, -1);
      if (vak < 0 || /start/.test(reden)) { geluid.speel('ui_denied'); ui.toonMelding(`Not here: ${reden}.`, { soort: 'leger' }); return; }
      tunnelKeuze.begin = vak;
      staat.doel = { x, y, duur: 600000, tot: performance.now() + 600000 };
      geluid.speel('stone_chisel');
      ui.toonMelding('Now tap where the tunnel ends, at most 15 tiles away.', { soort: 'leger' });
      return;
    }
    const reden = bevelen.voer({ soort: 'held', held: h.nr, doel: { begin: tunnelKeuze.begin, eind: vak } });
    if (reden) { geluid.speel('ui_denied'); ui.toonMelding(`Not here: ${reden}.`, { soort: 'leger' }); return; }
    tunnelKeuze = null;
    staat.doel = { x, y, duur: 900, tot: performance.now() + 900 };
    ui.toonMelding(HELD_ZIN.tunnel, { soort: 'leger' });
    naLeger();
  }
  ui.opHeld(() => {
    const h = abilityHeld();
    if (tunnelKeuze) {
      tunnelKeuze = null; staat.doel = null;
      geluid.speel('ui_click');
      ui.toonMelding('No tunnel.', { soort: 'leger' });
      return;
    }
    const st = h ? strijd.heldStand(h) : null;
    if (h && leger.soorten[h.soldaat.sleutel].ability.soort === 'tunnel' && st && !st.wacht) {
      tunnelKeuze = { held: h, begin: null };
      geluid.speel('ui_click');
      ui.toonMelding('Tunnel: tap where it starts. Press the button again to stop.', { soort: 'leger' });
      return;
    }
    const reden = h ? bevelen.voer({ soort: 'held', held: h.nr }) : strijd.heldDaad(h);
    if (reden) {
      geluid.speel('ui_denied');
      ui.toonMelding(`Not now: ${reden}.`, { soort: 'leger' });
    } else {
      const def = leger.soorten[h.soldaat.sleutel];
      ui.toonMelding(HELD_ZIN[def.ability.soort] || `${def.ability.naam}!`, { soort: 'leger' });
      // Rutger: een korte schok van het beeld (0.133.0)
      if (def.ability.soort === 'berserker') { const c = document.querySelector('canvas'); if (c) { c.classList.remove('schok'); void c.offsetWidth; c.classList.add('schok'); setTimeout(() => c.classList.remove('schok'), 320); } }
    }
    naLeger();
  });
  ui.opOntkoppel(() => {
    const { n, sloop } = bevelen.voer({ soort: 'ontkoppel', wie: bevelen.nrs(leger.gekozen()) });
    geluid.speel(n || sloop ? 'order_move' : 'ui_denied');
    ui.toonMelding(sloop ? `The trebuchet is taken apart. You get part of the cost back.` : n ? 'The engineers are free again and the trebuchet stays silent. Press again to take it apart.' : 'This trebuchet has no engineers. Press again on a silent trebuchet to take it apart.', { soort: 'leger' });
    naLeger();
  });
  naLeger = () => {
    const bouwt = !!bouw.sleutel;
    if (bouwt) kaderAan = false;
    const gekozen = leger.aantalGekozen();
    const ingenieur = !bouwt && leger.gekozen().some((e) => leger.soorten[e.soldaat.sleutel].bouwt);
    if (!ingenieur) { trebuchetModus = false; ballistaModus = false; mortierModus = false; bouwMenu = false; }
    const graver = !bouwt && graverGekozen().length > 0;   // 0.205.0
    if (!graver && grachtModus) { grachtModus = false; grachtBegin = null; staat.grachtLijn = null; }
    if (!trebuchetModus) trebuchetPlek = null;
    if (!ballistaModus) ballistaPlek = null;
    if (!mortierModus) mortierPlek = null;
    staat.trebPlek = trebuchetModus ? trebuchetPlek : ballistaModus ? ballistaPlek : mortierModus ? mortierPlek : null;
    const staandGekozen = !bouwt && leger.gekozen().some((e) => leger.staatVast(e.soldaat.sleutel));
    let hint = '';
    if (trebuchetModus && trebuchetPlek) hint = trebuchetPlek.ok ? `The rings show how far it shoots: ${trebuchetPlek.doelen.length} enemy ${trebuchetPlek.doelen.length === 1 ? 'target' : 'targets'} in range. Tap the same spot again or press Build here.` : 'Not here. Tap a free spot on the ground.';
    else if (trebuchetModus) hint = 'Tap a free spot on the ground. Two engineers walk there and build the trebuchet together.';
    else if (ballistaModus && ballistaPlek) hint = ballistaPlek.ok ? 'The ring shows how far the ballista shoots. Tap the same spot again or press Build here. The engineer climbs up and builds it.' : 'Not here. Tap a free piece of your wall or a tower.';
    else if (ballistaModus) hint = 'Tap a piece of your wall or a tower. One engineer climbs up and builds the ballista there.';
    else if (mortierModus && mortierPlek) hint = mortierPlek.ok ? 'The ring shows how far the mortar throws, over walls too. Tap the same spot again or press Build here.' : 'Not here. Tap a free spot on the ground.';
    else if (mortierModus) hint = 'Tap a free spot on the ground. One engineer walks there and builds the mortar.';
    else if (grachtModus && grachtBegin) hint = 'Now tap where the moat ends (a straight line, up to 12 tiles). Green tiles can be dug.';
    else if (grachtModus) hint = 'Tap where the moat starts. Not on water, rock or buildings, and keep 1 tile away from your walls.';
    else if (bouwMenu) hint = magMortier() ? 'Choose what the engineers build. A trebuchet needs two engineers on open ground, a ballista one engineer on your wall, a mortar one engineer on the ground.' : 'Choose what the engineers build. A trebuchet needs two engineers on open ground, a ballista one engineer on your wall.';
    else if (!bouwt && kaderAan) hint = 'Drag a box around your soldiers with one finger.';
    else if (!bouwt && gekozen === 1) hint = '1 soldier selected. Tap where he should go.';
    else if (!bouwt && gekozen > 1) hint = `${gekozen} soldiers selected. Tap where they should go.`;
    // Zijn er vijanden, dan kun je die ook aantikken. Heb je een toren,
    // wachttoren of poort, dan kunnen ze de muur op.
    if (trebuchetModus || ballistaModus || mortierModus || bouwMenu || grachtModus) { /* eigen uitleg, geen extra zin */ }
    else if (hint && gekozen && !kaderAan && strijd.aantalVijanden()) hint = hint.replace(/\.$/, ', or tap an enemy.');
    else if (hint && gekozen && !kaderAan && wegvinder.aantalOpgangen(0)) hint = hint.replace(/\.$/, ', also on top of your wall.');
    // Formatie en Hold (0.121.0): alleen bij een gewoon bevel (niet tijdens bouwen of een bouwmenu van de ingenieur)
    const telG = leger.telling();
    const gewoon = !bouwt && !trebuchetModus && !ballistaModus && !mortierModus && !bouwMenu && !grachtModus && !proloog;   // de proloog heeft zijn eigen Hold
    const formatie = gewoon && telG.houdbaar > 1 ? FORMATIE_NAAM[leger.formatie()] : null;
    const houd = gewoon && telG.houdbaar > 0 ? { aan: telG.houdt === telG.houdbaar } : null;
    if (gewoon && telG.houdbaar > 0 && telG.houdt === telG.houdbaar && hint) hint = hint.replace(' selected.', ' selected (Hold).');
    ui.toonLeger({ held: !bouwt && !proloog ? abilityStand() : null, formatie, houd, zichtbaar: !bouwt && leger.aantal() > 0, hint, kader: kaderAan, gekozen: gekozen > 0, bouw: ingenieur ? { menu: bouwMenu, trebuchet: { actief: trebuchetModus, tekst: trebuchetModus ? (trebuchetPlek && trebuchetPlek.ok ? 'Build here' : 'Cancel') : 'Trebuchet' }, ballista: { actief: ballistaModus, tekst: ballistaModus ? (ballistaPlek && ballistaPlek.ok ? 'Build here' : 'Cancel') : 'Ballista' }, mortier: magMortier() ? { actief: mortierModus, tekst: mortierModus ? (mortierPlek && mortierPlek.ok ? 'Build here' : 'Cancel') : 'Mortar' } : null } : null, ontkoppel: staandGekozen, gracht: graver ? { actief: grachtModus, tekst: grachtModus ? 'Cancel' : 'Dig moat' } : null });
    // Groepen (dichtbij, afstand, belegering) en losse soorten kiezen.
    if (!bouwt && leger.aantal() > 0) {
      const t = leger.telling();
      const namenGroep = { melee: 'Melee', afstand: 'Ranged', belegering: 'Siege' };
      const lijst = [];
      const groepen = Object.keys(namenGroep).filter((g) => t.groepen[g]);
      const vol = (x) => x.gekozen === x.n;
      // Twee lagen, net als de bouwbalk (0.104.0). Laag 1: de groepen, de koning
      // en na een kader de ingeboxte groep. Laag 2 (legerOpen): Back en de
      // soorten van die ene groep.
      const soortenVan = (g) => Object.keys(t.perSoort).filter((sl) => sl !== 'koning' && t.perSoort[sl].groep === g);
      if (legerOpen && soortenVan(legerOpen).length < 2) legerOpen = null;   // groep weg of nog maar één soort
      if (legerOpen) {
        lijst.push({ sleutel: 'b:', tekst: '‹ Back' });
        for (const sl of soortenVan(legerOpen)) lijst.push({ sleutel: 's:' + sl, tekst: `${leger.soorten[sl].naam} ${t.perSoort[sl].n}`, actief: vol(t.perSoort[sl]), klein: true });
      } else {
        if (t.deel && (groepen.length > 1 || Object.keys(t.perSoort).length > 1)) lijst.push({ sleutel: 'd:', tekst: `Group ${t.deel}`, actief: t.deelGekozen === t.deel });
        for (const g of groepen) lijst.push({ sleutel: 'g:' + g, tekst: `${namenGroep[g]} ${t.groepen[g].n}`, actief: vol(t.groepen[g]) });
        if (t.perSoort.koning) lijst.push({ sleutel: 's:koning', tekst: `${leger.soorten.koning.naam} ${t.perSoort.koning.n}`, actief: vol(t.perSoort.koning) });
        // Eén knop is geen keuze: zonder ingeboxte groep en met maar één knop blijft de rij leeg.
        if (lijst.length === 1 && !t.deel && !(lijst[0].sleutel.startsWith('g:') && soortenVan(lijst[0].sleutel.slice(2)).length > 1)) lijst.length = 0;
      }
      ui.toonGroepen(lijst, (sl) => {
        kaderAan = false;
        if (sl === 'b:') legerOpen = null;
        else if (sl === 'd:') leger.kiesDeel();
        else if (sl.startsWith('g:')) {
          leger.kiesGroep(sl.slice(2));
          if (soortenVan(sl.slice(2)).length > 1) legerOpen = sl.slice(2);
        } else leger.kiesSoort(sl.slice(2));
        naLeger();
      });
    }
    if (kazerneVak >= 0) toonKazerne();
    verversHandel();
  };
  ui.opKader(() => {
    kaderAan = !kaderAan;
    naLeger();
  });
  ui.opAlle(() => {
    kaderAan = false;
    leger.kiesAlles();
  });
  ui.opNiets(() => {
    kaderAan = false;
    leger.kiesGeen();
  });
  ui.opLegerBegin(() => { legerOpen = null; naLeger(); });
  ui.opLegerSluit(() => { kaderAan = false; if (leger.aantalGekozen()) leger.kiesGeen(); });
  ui.opBouwOpen(() => { kaderAan = false; if (leger.aantalGekozen()) leger.kiesGeen(); });
  naLeger();

  // Waar staat deze soldaat op het scherm (het midden van zijn lijf)?
  const opScherm = (e) => camera.wereldNaarScherm((e.x - e.y) * (CONFIG.tegel.breedte / 2), (e.x + e.y) * (CONFIG.tegel.hoogte / 2) - 16 - e.hoogte);

  // Het stuk eigen muur onder een punt in de wereld, of null. Een muur is
  // hoog: wie de bovenkant aantikt, raakt op de grond een tegel erachter.
  // Daarom kijken we per hoogte welke tegel er dan onder het punt ligt.
  const muurHoogtes = [...new Set(hoogtes.filter((h) => h > 0))].sort((a, b) => b - a);
  // De vakken van je eigen poort onder de tik (een poort kan meer vakken breed zijn)
  const POORT = OBJECT_ASSET.indexOf('kasteel.poort');
  const isEigenPoort = (x, y) => binnenKaart(kaart, x, y) && kaart.object[y * kaart.breedte + x] === POORT && kaart.eigenaar[y * kaart.breedte + x] === 1;
  const poortOnder = (x, y, wereld) => {
    let p = isEigenPoort(x, y) ? { x, y } : null;
    if (!p) { const m = muurOnder(wereld.x, wereld.y); if (m && isEigenPoort(m.x, m.y)) p = m; }
    if (!p) return null;
    const B = kaart.breedte;
    const vakken = [p.y * B + p.x];
    for (let i = 0; i < vakken.length && vakken.length < 9; i++) {
      const vx = vakken[i] % B, vy = Math.floor(vakken[i] / B);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isEigenPoort(vx + dx, vy + dy) && !vakken.includes((vy + dy) * B + vx + dx)) vakken.push((vy + dy) * B + vx + dx);
    }
    return vakken;
  };
  // 0.137.2: we lopen alle hoogtes af (stap 4), niet alleen de bovenkanten. Eerder telde een tik
  // midden op de romp van een toren niet, want die viel tussen de hoogte van muur en toren in.
  // Terrassen (level 9, kaart.lift): wat op een hoger vak staat, wordt zoveel pixels hoger getekend.
  // Een tik moet daar rekening mee houden, anders zoekt hij op de grond onder het terras.
  const liftOp = (vak) => (kaart.lift ? kaart.lift[vak] || 0 : 0);
  const liftMax = () => { if (!kaart.lift) return 0; let m = 0; for (let i = 0; i < kaart.lift.length; i++) if (kaart.lift[i] > m) m = kaart.lift[i]; return m; };
  // De grondtegel onder een punt. Op een terras ligt het bovenvlak zoveel pixels hoger; van alle tegels
  // die het punt kunnen raken, telt de voorste (die wordt het laatst getekend).
  const grondOnder = (wx, wy) => {
    const plat = wereldNaarRaster(wx, wy);
    let beste = { x: Math.floor(plat.x), y: Math.floor(plat.y) };
    if (!kaart.lift) return beste;
    if (!kaart.liftNiveaus) kaart.liftNiveaus = [...new Set(kaart.lift)].filter((v) => v > 0);
    let besteL = liftOp(beste.y * kaart.breedte + beste.x) === 0 && binnenKaart(kaart, beste.x, beste.y);
    for (const L of kaart.liftNiveaus) {
      const r = wereldNaarRaster(wx, wy + L);
      const x = Math.floor(r.x), y = Math.floor(r.y);
      if (!binnenKaart(kaart, x, y) || liftOp(y * kaart.breedte + x) !== L) continue;
      if (!besteL || x + y > beste.x + beste.y) { beste = { x, y }; besteL = true; }
    }
    return beste;
  };
  const muurOnder = (wx, wy) => {
    let beste = null;
    for (let h = 0; h <= muurHoogtes[0] + liftMax(); h += 4) {
      const r = wereldNaarRaster(wx, wy + h);
      const x = Math.floor(r.x);
      const y = Math.floor(r.y);
      if (!leger.isMuur(x, y)) continue;
      const vak = y * kaart.breedte + x;
      const L = liftOp(vak);
      if (h < L - 4 || h > L + hoogteOp(vak) + 4) continue;
      // Liggen er meer onder je vinger, dan telt de voorste.
      if (!beste || x + y > beste.x + beste.y) beste = { x, y };
    }
    return beste;
  };
  // Het bouwwerk van rood onder een punt in de wereld, of null. Een muur
  // is hoog: je vinger kan de voet, de zijkant of de bovenkant raken. We
  // lopen daarom de hoogtes af en kijken welke tegel er dan onder ligt.
  const hoogste = Math.max(0, ...hoogtes);
  const roodOnder = (wx, wy) => {
    let beste = null;
    for (let h = 0; h <= hoogste + liftMax(); h += 6) {
      const r = wereldNaarRaster(wx, wy + h);
      const x = Math.floor(r.x);
      const y = Math.floor(r.y);
      if (!binnenKaart(kaart, x, y)) continue;
      const vak = y * kaart.breedte + x;
      if (!strijd.isVanTegen(vak, mijnTeam)) continue;   // E4: op de telefoon van de gast (duel) is 'de vijand' eigenaar 1
      const L = liftOp(vak);
      if (h < L - 6 || h > L + hoogteOp(vak) + 6) continue;
      // Liggen er meer onder je vinger, dan telt de voorste.
      if (!beste || x + y > beste.x + beste.y) beste = { x, y, vak };
    }
    return beste;
  };
  const inBeeld = (e) => {
    const p = opScherm(e);
    return p.x >= 0 && p.y >= 0 && p.x <= camera.breedte && p.y <= camera.hoogte;
  };

  // De testfiguren van de prestatietest.
  // Met ?figuren=150 achter het adres start het spel met zoveel testfiguren.
  const gevraagd = Number(new URLSearchParams(window.location.search).get('figuren'));
  let keuze = Math.max(0, CONFIG.proef.aantallen.indexOf(gevraagd));
  const aantal = () => CONFIG.proef.aantallen[keuze];

  // Opnieuw beginnen: alles afbreken wat je hebt gebouwd, de bomen en de
  // beginvoorraad terug, en de bewaarde stand wissen.
  const opnieuw = () => {
    if (meting.isBezig()) return;
    // De proloog begint helemaal opnieuw: met een schone kaart (je kasteel staat er weer).
    if (proloog) {
      bewaren = false;
      opslag.wis();
      proloog.stop();
      proloog.wis();
      verhaal.wis();
      window.location.reload();
      return;
    }
    stopBouw();
    bewaren = false;
    const gevochten = strijd.stand().golf > 0 || !!strijd.uitslag();
    const weg = bouwer.sloopAlles();
    const bomenTerug = economie.herstel();
    if (bomenTerug.size) kaartGewijzigd(bomenTerug);
    leger.herstel();
    leger.zetKoning(koningVak);   // altijd: wat de bewaarde stand ook was, na Start over staat je koning er weer (anders meteen weer Defeat)
    strijd.herstel();
    if (hinderlaag) hinderlaag.wis();   // level 2: de nissen in de rotsen dicht, de hinderlaag komt weer
    if (reserve) reserve.wis();   // level 9: de verborgen reserve staat weer klaar
    if (storm) storm.wis();       // level 9: het weer begint opnieuw (de eerste storm komt weer na 150 s)
    if (valken) valken.wis();
    if (sporen) sporen.wis();
    geenErtsGezegd = false;     // Bartholt mag het ontbrekende koper weer noemen
    if (ijs) ijs.wis();           // de wakken vriezen weer dicht
    if (sluipers) sluipers.wis();   // level 4: alle dertig plekken staan weer klaar
    sluitKazerne();
    ui.toonEinde({ open: false });
    ui.verbergVerhaal();
    verhaal.wis();
    if (proloog) proloog.wis();
    if (doel) doel.wis();
    if (hulp) hulp.wis();   // level 10: de grote aanval komt weer op zijn tijd
    havenLesKlaar = false;   // na Start over begint de havenles weer
    if (havenLes) havenLes.zetOpnieuw();
    visLesKlaar = false;     // de visles ook
    if (visLes) visLes.zetOpnieuw();
    legerLesKlaar = false;   // de legerles ook (het leger is weg)
    if (legerLes) legerLes.zetOpnieuw();
    bouwLesKlaar = false;    // de bouwles ook (de muur is weg)
    if (bouwLes) bouwLes.zetOpnieuw();
    heldenLesKlaar = false;
    if (heldenLes) heldenLes.zetOpnieuw();
    // Wie op de plek van een teruggekomen boom stond, krijgt een nieuwe plek.
    eenheden.zetAantal(aantal(), false);
    opslag.wis();
    bewaren = true;
    if (weg || bomenTerug.size) ui.toonMelding(`Restarted: ${weg} ${weg === 1 ? 'building' : 'buildings'} torn down, the forest is back.`, { soort: 'uitleg', toon: true });
    else ui.toonMelding(gevochten ? 'Restarted: the first attack is still to come.' : 'Nothing had changed yet.', { soort: 'uitleg', toon: true });
  };
  // 0.186.0: online kan niemand opnieuw beginnen (dan lopen de telefoons uit de pas). In een duel is de knop Surrender.
  ui.opOpnieuw(() => { if (!netwerk) { opnieuw(); return; } if (duel && !strijd.uitslag()) bevelen.voer({ soort: 'opgeven' }); });
  if (modus.online && duel) ui.zetOpnieuwNaam('Surrender');
  else if (modus.online && samen) document.getElementById('knop-opnieuw').hidden = true;

  // --- Het gevecht ------------------------------------------------------------------
  const tijd = (seconden) => `${Math.floor(seconden / 60)}:${String(seconden % 60).padStart(2, '0')}`;
  let vijandInBeeld = false;
  const heerNaam = missie ? missie.heer : 'Red';
  // Sneuvelt een held, dan meldt het spel dat hij terugkomt.
  let heldenLeefden = leger.helden().map((e) => e.soldaat.sleutel);
  leger.opHeldTerug = (e) => {
    ui.toonMelding(`${leger.soorten[e.soldaat.sleutel].naam} is back at the Hall of Heroes.`, { soort: 'leger' });
    if (kazerneVak >= 0) toonKazerne();
  };
  naStrijd = () => {
    // Helden (0.125.0): de passieve oogst van Brandt en de aftelling op de abilityknop.
    const leven = leger.helden();
    const nu = leven.map((e) => e.soldaat.sleutel);
    const wachtend = leger.heldenStand().filter((h) => h.terug > 0).map((h) => h.sleutel);
    const gevallen = heldenLeefden.filter((k) => !nu.includes(k) && wachtend.includes(k));
    if (gevallen.length) ui.toonMelding(`${gevallen.map((k) => leger.soorten[k].naam).join(' and ')} ${gevallen.length === 1 ? 'has' : 'have'} fallen and will return at the Hall of Heroes in 3 minutes.`, { soort: 'leger' });
    heldenLeefden = nu;
    const oogster = leven.find((e) => leger.soorten[e.soldaat.sleutel].oogst);
    economie.zetOogst(oogster ? leger.soorten[oogster.soldaat.sleutel].oogst : null);
    ui.toonHeld(abilityStand());
    const s = strijd.stand();
    let kort = '';
    let lang = '';
    const h = s.heer;
    const rij = h ? Object.entries(h.reserve).map(([k, n]) => { const d = regels.soldaten[k]; return `${n} ${(d ? (n === 1 ? d.naam : d.meervoud || d.naam + 's') : k).toLowerCase()}`; }).join(', ') : '';
    if (s.golven === 0) {
      lang = 'Free play without attacks: build, grow your people and train your soldiers.';
    } else if (s.vrede) {
      lang = 'The red keep has fallen. No one else is coming.';
    } else if (h) {
      // Rood verzamelt zelf: je ziet hoe sterk zijn reserve is en wat hij nog verdient.
      const klaar = h.sterkte >= h.doel && h.wacht > 0;
      if (s.vijanden) kort = 'Attack!';
      else if (h.wacht > 3600) kort = '';   // rood valt in dit level niet vanzelf aan: de klok zegt niets
      else if (h.rooster) kort = `${h.rooster.naam} ${tijd(h.rooster.volgende)}`;   // aanvalsrooster: de klok tikt
      else kort = klaar ? tijd(h.wacht) : `Red ${Math.floor(h.sterkte)}/${Math.ceil(h.doel)}`;
      if (h.rooster) {
        lang = (s.vijanden ? `Attack ${s.golf}: ${s.vijanden} ${s.vijanden === 1 ? 'enemy' : 'enemies'} left. ` : '') +
          `Next attack (${s.golf + 1}): ${h.rooster.naam.toLowerCase()} in ${tijd(h.rooster.volgende)}. The stronger you are, the stronger it comes. ` +
          `Workshops still standing: ${h.werken} of ${h.werkenTotaal}.`;
      } else
      lang = (s.vijanden ? `Attack ${s.golf}: ${s.vijanden} ${s.vijanden === 1 ? 'enemy' : 'enemies'} left. ` : `Attack ${s.golf + 1}: `) +
        `${heerNaam} has ${rij || 'no one yet'} in reserve (strength ${Math.round(h.sterkte * 10) / 10} of ${Math.round(h.doel * 10) / 10}). ` +
        `Workshops still standing: ${h.werken} of ${h.werkenTotaal}. Stock: ${h.voorraad.goud} gold, ${h.voorraad.hout} wood, ${h.voorraad.steen} stone.`;
    } else if (s.vijanden) {
      kort = 'Attack!';
      lang = `Attack ${s.golf}: ${s.vijanden} ${s.vijanden === 1 ? 'enemy' : 'enemies'} left. The next one comes in ${tijd(s.klok)}.`;
    } else if (s.golven && !regels.strijd.proloog) {
      kort = tijd(s.klok);
      lang = `Attack ${s.golf + 1} comes in ${tijd(s.klok)}.`;
    }
    // Level 8 (golven van Rutger): bovenin staat de klok en hoeveel golven er geweest zijn. "Attack!" alleen als er
    // echt een golf bezig is, tot de laatste man dood is; dan telt de klok weer.
    if (missie && missie.doel && missie.doel.soort === 'golven' && doel && doel.stand && !s.vrede) {
      const st = doel.stand();
      const totaal = missie.doel.aantal || 10;
      if (st.golfBezig || st.golven >= totaal) {
        kort = `Attack! ${st.golven}/${totaal}`;
        lang = st.golfBezig ? `Wave ${st.golven} of ${totaal}: ${doel.mannenOver()} raiders left. The next wave comes ${tijd(missie.doel.tussen || 100)} after the last one falls.` : `All ${totaal} waves have come. Hold the shore.`;
      } else {
        const nog = Math.max(0, Math.ceil(doel.volgende()));
        kort = `${tijd(nog)} \u00b7 Wave ${st.golven}/${totaal}`;
        lang = `Wave ${st.golven + 1} of ${totaal} lands in ${tijd(nog)}.`;
      }
    }
    if (endless && doel && doel.stand) {
      const st = doel.stand();
      if (st.golfBezig) {
        kort = `Attack! Wave ${st.golven}`;
        lang = `Wave ${st.golven}: ${doel.mannenOver()} enemies left. The next wave comes ${tijd(missies.endless.tussen || 75)} after the last one falls. Record: wave ${st.record}.`;
      } else {
        const nog = Math.max(0, Math.ceil(doel.volgende()));
        kort = `${tijd(nog)} \u00b7 Wave ${st.golven}`;
        lang = `Wave ${st.golven + 1} comes in ${tijd(nog)}. Record: wave ${st.record}.`;
      }
    }
    lang += ` Keep: ${s.burcht} of ${s.burchtMax}.`;
    if (!s.vrede && !regels.strijd.proloog) lang += ' Defeating the red king wins the level.';
    ui.toonStrijd({ kort, lang: lang.trim(), slecht: (missie && missie.doel && missie.doel.soort === 'golven') || endless ? !!(doel && doel.stand && doel.stand().golfBezig) : s.vijanden > 0 });
    // De uitleg bij je soldaten verandert als er vijanden zijn.
    if (vijandInBeeld !== s.vijanden > 0) {
      vijandInBeeld = s.vijanden > 0;
      naLeger();
    }
  };
  naStrijd();

  // De vijand heeft iets vernield. Niet voor elk stuk muur een eigen bericht.
  let laatstVernield = -Infinity;
  let laatstVernieldRood = -Infinity;
  naVerwoest = (werk, van) => {
    naLeger();
    // van: de eigenaar van wat er kapot ging. In een duel is de gast eigenaar 2: voor hem is dat zijn eigen werk.
    const vanMij = duel ? van === mijnEigenaar : van !== 2;
    if (!vanMij) {
      // Jouw soldaten hebben iets van de ander vernield.
      if (performance.now() - laatstVernieldRood < 6000) return;
      laatstVernieldRood = performance.now();
      ui.toonMelding(`Your soldiers destroyed ${duel ? 'an enemy' : 'a red'} ${werk.naam.toLowerCase()}.`, { soort: 'leger' });
      return;
    }
    if (performance.now() - laatstVernield < 6000) return;
    laatstVernield = performance.now();
    ui.toonMelding(`The enemy destroyed your ${werk.naam.toLowerCase()}.`, { soort: 'vijand' });
  };

  // Gewonnen of verloren: het spel staat stil tot je kiest.
  naEinde = (wat, herladen = false) => {
    winkel.toonBeloning(null);
    stopBouw();
    sluitKazerne();
    leger.kiesGeen();
    // Iedereen blijft precies staan waar hij stond.
    for (const e of eenheden.lijst) {
      e.vorigeX = e.x;
      e.vorigeY = e.y;
    }
    const s = strijd.stand();
    if (duel) {   // E6: de uitslag van de strijd is vanuit team 0 (de host); voor de gast is het omgekeerd
      const ik = mijnTeam === 0 ? wat : wat === 'gewonnen' ? 'verloren' : 'gewonnen';
      if (ik === 'gewonnen' && netwerk && !herladen && !duelGeteld) { duelGeteld = true; duelGewonnen(); }   // 0.222.0: punten voor het scorebord (js/punten.js)
      ui.verbergVerhaal();
      const ikGaf = opgegeven && opgegeven === mijnEigenaar, zijGaf = opgegeven && opgegeven !== mijnEigenaar;
      const knoppen = { verder: !!netwerk, verderNaam: 'Rematch', opnieuwNaam: 'Leave' };
      ui.toonEinde(ik === 'gewonnen'
        ? { open: true, ...knoppen, titel: 'Victory!', tekst: zijGaf ? 'Your rival has surrendered. The field is yours.' : 'The enemy king has fallen and yours still lives. Your rival will want a rematch.' }
        : { open: true, ...knoppen, verloren: true, titel: ikGaf ? 'You surrendered' : 'Defeat', tekst: ikGaf ? 'You laid down your banner. Your rival takes the field this time.' : 'Your king has fallen. Your rival takes the field this time.' });
      return;
    }
    if (wat === 'gewonnen') {
      if (doel && doel.klaar) doel.klaar();   // de klok van dit level begint de volgende keer opnieuw
      const na = s.golf ? ` You withstood ${s.golf} ${s.golf === 1 ? 'attack' : 'attacks'}.` : '';
      if (missie) {
        const battleNu = missie.id === BATTLE_NA && !voortgang().includes(BATTLE_NA);   // dit level opent Battle, en dat is nieuw
        missieGewonnen(missie.id);
        const buit = herladen || buitUit ? null : beloonLevel(missie.id);   // 0.150.0: goud en diamanten voor de Store, niet opnieuw na herladen
        if (buit) { buitUit = true; bewaar(); }
        if (gevangene) gevangene.bevrijd();
        const volgende = missies.campagne.find((c) => c.id === missie.id + 1 && c.speelbaar);
        const erbij = (missie.beloning || []).map(naamVan).filter(Boolean);
        ui.verbergVerhaal();
        ui.toonEinde({
          open: true,
          titel: `Victory at ${missie.naam}!`,
          tekst: `${missie.uit}${na}`,
          portret: { naam: missie.heer, portret: missie.portret },
          wessel: missie.wessel || '',
          erbij: [erbij.length ? `Unlocked: ${erbij.join(', ')}.` : '', battleNu ? 'Modes and Battle are now open in the main menu.' : ''].filter(Boolean).join(' '),
          verder: true,
          volgende: !!volgende,
        });
        winkel.toonBeloning(buit);
      } else {
        // 0.156.0: Standard: dit slagveld telt als gewonnen; het volgende in de reeks gaat open.
        const nieuwWon = slagveld && !herladen ? veldGewonnen(slagveld.id) : false;
        // 0.162.0: Crowns (en de eerste keer diamanten) voor de Store; niet opnieuw na herladen.
        const buit = herladen || buitUit || !slagveld ? null : beloonStandard(slagveld.id, modus.profiel);
        if (buit) { buitUit = true; bewaar(); }
        const daarna = slagveld && slagveld.reeks ? missies.slagvelden.find((v) => v.reeks === slagveld.reeks + 1) : null;
        ui.toonEinde({
          open: true, titel: slagveld ? (tegenstander ? `Victory over ${tegenstander.naam}!` : `Victory on ${slagveld.naam}!`) : 'Victory!', tekst: `The enemy king is defeated and yours still lives.${na}`, verder: true,
          erbij: nieuwWon && daarna ? `New battlefield unlocked: ${daarna.naam}.` : '',
        });
        winkel.toonBeloning(buit);
      }
    } else {
      ui.verbergVerhaal();
      const hut = strijd.hut();
      if (endless && doel && doel.stand) {
        const st = doel.stand();
        const w = st.verslagen;
        ui.toonEinde({ open: true, titel: 'Your king has fallen', tekst: `You beat ${w} ${w === 1 ? 'wave' : 'waves'} on ${slagveld.naam}. Your record here: wave ${Math.max(st.record, w)}.${st.goud || st.diamanten ? ` You earned ${st.goud} Crowns${st.diamanten ? ` and ${st.diamanten} ${st.diamanten === 1 ? 'diamond' : 'diamonds'}` : ''} for the Store.` : ''} Start again and go further.`, verloren: true, portret: { naam: 'King Karel', portret: 'karel_rouw' } });
      } else if (hut && hut.gevallen) ui.toonEinde({ open: true, titel: 'Defeat', tekst: "Brandt's hunters broke into Gesina's hut. The Silent Folk will not come now. Start again and try once more.", verloren: true, portret: { naam: 'Mother Gesina', portret: 'gesina' } });
      else ui.toonEinde({ open: true, titel: 'Defeat', tekst: `Your king fell during attack ${s.golf}. Start again and try once more.`, verloren: true, portret: { naam: 'King Karel', portret: 'karel_rouw' } });
    }
  };
  ui.opVerder(() => {
    if (duel && netwerk) { netwerk.vraagRematch(); return; }   // 0.186.0: in een online duel is dit Rematch
    strijd.gaVerder();
    ui.toonEinde({ open: false });
    ui.toonMelding('You play on. No more attacks will come.', { soort: 'uitleg', toon: true });
  });
  ui.opEindeOpnieuw(() => (netwerk ? document.getElementById('online-weg').click() : opnieuw()));   // online: Leave

  // --- Het beginscherm en de levelkaart ---------------------------------------------------
  // (titelOpen staat hierboven bij de spellus.)
  // --- Het menu: de campagne en Modes (0.149.0: vrij spel heet nu Standard, onder Modes) ----
  const modusNaam = missie ? missie.titel : endless ? `Endless: ${slagveld.naam}` : `Standard: ${tegenstander ? `${tegenstander.naam}, ` : ''}${slagveld ? `${slagveld.naam}, ` : ''}${missies.profielen[modus.profiel].naam}`;
  document.getElementById('versie').textContent += ` · ${missie ? 'mission ' + missie.id : missies.profielen[modus.profiel].naam.toLowerCase()}`;
  const gewonnenNu = () => voortgang();   // elke keer opnieuw lezen: na een winst in dit level moet het volgende level meteen open zijn
  // sleutel = 'missie:N' of 'vrij:profiel'; of een modus-object (Standard: { soort: 'vrij', profiel, slagveld }).
  // nieuwStandard: het bewaarde Standard-spel gaat weg, dan begint het potje schoon.
  const kiesModus = (sleutel, { nieuwStandard = false } = {}) => {
    const [soort, waarde] = typeof sleutel === 'string' ? sleutel.split(':') : ['vrij', null];
    const nieuw = typeof sleutel !== 'string' ? sleutel : soort === 'missie' ? { soort: 'campagne', missie: Number(waarde) } : { soort: 'vrij', profiel: waarde };
    if (!zetModus(nieuw)) {
      ui.toonMelding('Choosing does not work here: the browser storage is blocked.', { soort: 'uitleg', toon: true });
      return;
    }
    bewaar();   // wat je nu hebt blijft bewaard bij deze modus
    if (nieuw.slagveld && !nieuw.online) {   // online (0.182.0) raakt je bewaarde Endless niet
      try {
        if (nieuwStandard) { window.localStorage.removeItem(nieuw.endless ? ENDLESS : STANDARD); if (nieuw.endless) window.localStorage.removeItem('burcht-banier.endless.stand'); }
        window.localStorage.setItem(nieuw.endless ? ENDLESS_MODUS : STANDARD_MODUS, JSON.stringify(nieuw));
      } catch (fout) { /* dan gewoon verder */ }
    }
    // 0.159.0: Standard ook een laadscherm
    try { window.sessionStorage.setItem(TOON_BEELD, soort === 'missie' || nieuw.slagveld ? '1' : '0'); } catch (fout) { /* dan geen beeld */ }
    try { window.sessionStorage.setItem(GEEN_TITEL, '1'); } catch (fout) { /* dan zie je het beginscherm nog eens */ }
    geluid.bewaarPlek();   // de soundtrack gaat na het herladen verder waar hij was
    window.location.reload();
  };
  const battleOpen = () => gewonnenNu().includes(BATTLE_NA);
  const toonKaart = () => {
    const open = (c) => isOpen(c, gewonnenNu());
    ui.toonTitel({ open: true, weergave: 'kaart' });
    geluid.speel('ui_map_open');
    ui.toonLevelkaart(missies.campagne.map((c, i) => ({
      id: c.id, naam: c.naam, portret: c.portret,
      x: c.punt ? c.punt.x : 10 + i * 8, y: c.punt ? c.punt.y : 50,
      staat: gewonnenNu().includes(c.id) ? 'gewonnen' : !c.speelbaar ? 'later' : !open(c) ? 'dicht' : modus.soort === 'campagne' && modus.missie === c.id ? 'nu' : 'open',
    })), (id) => {
      const c = missies.campagne.find((m) => m.id === id);
      // 0.197.0: eerst het informatiescherm van het level; Play start het zoals voorheen.
      const speel = () => {
        if (!c.speelbaar || !open(c)) return;
        geluid.speel('ui_confirm');
        if (modus.soort === 'campagne' && modus.missie === id) {
          sluitTitel();
          if (c.beeld && c.verhaal) toonLevelBeeld();   // ook als je verder speelt: eerst het verhaalbeeld
          return;
        }
        kiesModus(`missie:${id}`);   // herladen: het verhaalbeeld is dan het laadscherm (0.149.0)
      };
      geluid.speel('ui_click');
      ui.toonLevelInfo(levelInfo(c), { opSpeel: speel, opTerug: () => geluid.speel('ui_back') });
    }, '', missies.levelkaart);   // 0.152.0: geen vaste uitleg, de plank zou de namen onderin het schilderij afdekken
  };
  // 0.197.0: wat het informatiescherm van een level toont. Op slot: alles behalve het verhaal.
  const MOEITE = ['', 'Easy', 'Fair', 'Tough', 'Hard', 'Brutal'];
  const levelInfo = (c) => {
    const won = gewonnenNu().includes(c.id);
    const dicht = !c.speelbaar ? 'This level is coming later.' : !isOpen(c, gewonnenNu()) ? `Locked. ${eerstWinnen(c.id)} Then you can read the story.` : '';
    const buit = berekenBeloning(c.id);
    const moeite = Math.max(1, Math.min(5, c.moeite || 3));
    const lopend = modus.soort === 'campagne' && modus.missie === c.id;
    return {
      titel: c.titel,
      heer: c.heer || (c.proloog ? 'Tutorial: no enemy yet' : ''),
      portret: c.portret,
      kasteel: c.kasteel && kastelen[c.kasteel] ? kastelen[c.kasteel].naam : c.proloog ? 'Elzendaal' : '',
      moeite, moeiteNaam: MOEITE[moeite],
      lore: c.intro || '',
      dicht,
      goud: buit.goud, diamanten: buit.diamanten, eerste: buit.eerste,
      ontgrendel: (c.beloning || []).map(naamVan).filter(Boolean),
      kaart: c.kaart ? () => tekenMini({ id: `campagne-${c.id}`, kaart: c.kaart, landschap: c.landschap }) : null,
      speelTekst: lopend ? 'Continue' : won ? 'Play again' : 'Play',
    };
  };
  const toonTitel = () => { titelOpen = true; ui.toonTitel({ open: true, weergave: 'voorpagina', battleOpen: battleOpen() }); };
  const sluitTitel = () => { titelOpen = false; ui.toonTitel({ open: false }); };
  // De drie campagnes (0.149.0). Alleen The Search for Wessel is speelbaar; de andere twee komen later.
  const toonCampagnes = () => {
    titelOpen = true;
    keuzeTerugNaar = toonTitel;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    const levels = missies.campagne.filter((c) => c.speelbaar);
    const won = levels.filter((c) => gewonnenNu().includes(c.id)).length;
    ui.toonKeuze({
      kop: 'Campaign',
      kaarten: [
        { id: 'wessel', naam: 'The Search for Wessel', sub: 'Karel Zwart crosses the Vale to win back his stolen son.', beeld: 'beelden/verhaal/level01.webp', beeldPlek: '62% 40%', stand: `${won} of ${levels.length} won` },
        { id: 'leeuw', naam: 'Age of the Lion', sub: 'Jungle and lions. The fall of the house that once ruled the Vale.', beeld: 'beelden/campagnes/leeuw.webp', stand: 'Coming soon', slot: true },
        { id: 'zilver', naam: 'Rivers of Silver', sub: 'Moonlight, silver rivers and dark magic.', beeld: 'beelden/campagnes/zilver.webp', stand: 'Coming soon', slot: true },
      ],
      opKies: (id) => {
        if (id === 'wessel') { toonKaart(); return; }
        geluid.speel('ui_denied');
        ui.zetKeuzeTekst(`${id === 'leeuw' ? 'Age of the Lion' : 'Rivers of Silver'} is still being made. It will arrive soon.`);
      },
    });
  };
  // Modes (0.149.0): Standard (tegen een rode heer, met moeilijkheid) en Endless (komt in de volgende stap).
  const MOEILIJK = ['rustig', 'normaal', 'zwaar'];
  const toonModes = () => {
    titelOpen = true;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    keuzeTerugNaar = toonTitel;
    ui.toonKeuze({
      kop: 'Single player',
      kaarten: [
        { id: 'standard', naam: 'Standard', sub: 'Choose a battlefield and how hard the enemy is.', beeld: 'beelden/modes/standard.webp', stand: standardBewaard() ? 'Game in progress' : '' },
        { id: 'endless', naam: 'Endless', sub: 'Hold out against ever bigger enemy waves. How far can you get?', beeld: 'beelden/modes/endless.webp', stand: endlessBewaard() ? 'Game in progress' : '' },
      ],
      tekst: '',
      opKies: (id) => {
        if (id === 'endless') { toonEndless(); return; }
        toonStandard();
      },
    });
  };
  // Online (0.182.0): samen Endless met een vriend. Een kamer maken geeft een code van 5 tekens; de ander vult hem in.
  // Duel en een tegenstander zoeken (matchmaking) komen hierna: dat is de bedoeling van Online.
  const ONLINE_VELD = () => missies.slagvelden[0].id;
  // Random player: de host kiest een willekeurig slagveld uit de eerste reeks (die heeft iedereen).
  // De kamercode bepaalt het veld: beide telefoons rekenen zo hetzelfde uit, zonder iets te hoeven sturen.
  const willekeurigVeld = (kamer) => { const r = missies.slagvelden.filter((v) => v.reeks); const l = r.length ? r : missies.slagvelden; let h = 0; for (const c of String(kamer)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return l[h % l.length].id; };
  // 0.187.0: de host kiest het slagveld; de gast krijgt het met de groet mee (en laadt zo nodig opnieuw met dat veld).
  const startOnline = (rol, kamer, alsDuel = false, gezocht = false, veld = ONLINE_VELD(), extra = {}) => kiesModus(alsDuel
    ? { soort: 'vrij', profiel: 'normaal', slagveld: veld, duel: true, online: { kamer, rol, t: Date.now(), ...(gezocht ? { gezocht: true } : {}), ...extra } }
    : { soort: 'vrij', profiel: 'normaal', slagveld: veld, endless: true, samen: true, online: { kamer, rol, t: Date.now(), ...(gezocht ? { gezocht: true } : {}), ...extra } }, { nieuwStandard: true });
  // F: Find an opponent. In de lobby (een kanaal per versie) zoeken spelers elkaar; eerst rond je eigen niveau
  // (het aantal gewonnen levels), na een tijdje iedereen. Gevonden: samen een duelkamer in, zoals met een code.
  let zoeker = null;
  const stopZoeken = () => {
    if (zoeker) { zoeker.z.stop(); clearInterval(zoeker.klok); const k = zoeker.kanaal; setTimeout(() => k.sluit(), 300); zoeker = null; }
    document.getElementById('online-paneel').hidden = true;
  };
  const startZoeken = (alsDuel = true) => {   // 0.187.0: ook voor Endless (samen), elk zijn eigen lobby
    stopZoeken();
    const q = (id) => document.getElementById(id);
    let status = 'verbinden';
    const kanaal = maakKanaal({ url: onlineUrl(), sleutel: CONFIG.online.sleutel, kamer: `LOBBY-${CONFIG.versie}${alsDuel ? '' : '-SAMEN'}`,
      opBericht: (e, p) => { if (zoeker) zoeker.z.opBericht(e, p); }, opStatus: (t) => { status = t; } });
    const z = maakZoeker({ kanaal, id: maakZoekId(), niveau: voortgang().length, maakKamer: () => maakKamerCode(),
      opGevonden: ({ rol, kamer }) => {
        clearInterval(zoeker.klok); zoeker = null;
        q('online-titel').textContent = alsDuel ? 'Opponent found!' : 'Ally found!'; q('online-tekst').textContent = 'Preparing the battlefield...';
        geluid.speel('unit_unlocked');
        setTimeout(() => { kanaal.sluit(); startOnline(rol, kamer, alsDuel, true, willekeurigVeld(kamer)); }, 400);   // eerst de bevestiging de deur uit
      } });
    const toonZoek = () => {
      const t = Math.floor(z.wachtMs() / 1000);
      q('online-titel').textContent = alsDuel ? 'Finding an opponent' : 'Finding an ally';
      q('online-sub').textContent = alsDuel ? 'Standard, one against one' : 'Endless, together';
      q('online-tekst').textContent = status === 'open'
        ? `Searching ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}. ${t < 15 ? 'First players close to your level.' : t < 30 ? 'Looking a bit wider.' : 'Anyone who is searching now.'}`
        : status === 'fout' || (status !== 'open' && t > 10) ? 'Cannot reach the server. Check your connection.' : 'Connecting...';
    };
    zoeker = { z, kanaal, klok: setInterval(() => { z.tik(); toonZoek(); }, 250) };
    q('online-code').hidden = true; q('online-deel').hidden = true;
    q('online-weg').textContent = 'Cancel';
    q('online-weg').onclick = () => { geluid.speel('ui_click'); stopZoeken(); };
    toonZoek();
    q('online-paneel').hidden = false;
  };
  // Kamercode invullen in een eigen paneel in de stijl van het spel (geen systeemvenster).
  const vraagCode = (alsDuel) => {
    stopZoeken();
    const q = (id) => document.getElementById(id);
    const invoer = q('online-invoer'), ga = q('online-ga'), weg = q('online-weg');
    const sluit = () => { invoer.hidden = true; ga.hidden = true; ga.onclick = null; invoer.onkeydown = null; invoer.oninput = null; weg.onclick = null; q('online-paneel').hidden = true; };
    q('online-titel').textContent = 'Join a friend';
    q('online-sub').textContent = alsDuel ? 'Standard, one against one' : 'Endless, together';
    q('online-tekst').textContent = 'Enter the 5 letter room code your friend sent you.';
    q('online-code').hidden = true; q('online-deel').hidden = true;
    invoer.value = ''; invoer.classList.remove('fout'); invoer.hidden = false;
    ga.hidden = false; weg.textContent = 'Cancel';
    const probeer = () => {
      const c = invoer.value.replace(/\s+/g, '').toUpperCase();
      if (!kamerCodeOk(c)) {
        geluid.speel('ui_denied');
        invoer.classList.remove('fout'); void invoer.offsetWidth; invoer.classList.add('fout');
        q('online-tekst').textContent = c ? 'That is not a room code. It has 5 letters and numbers.' : 'Enter the 5 letter room code your friend sent you.';
        return;
      }
      geluid.speel('ui_click'); sluit(); startOnline('gast', c, alsDuel, false, ONLINE_VELD(), { wacht: true });
    };
    ga.onclick = probeer;
    invoer.oninput = () => { invoer.classList.remove('fout'); invoer.value = invoer.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); };
    invoer.onkeydown = (ev) => { if (ev.key === 'Enter') probeer(); };
    weg.onclick = () => { geluid.speel('ui_click'); sluit(); };
    q('online-paneel').hidden = false;
    setTimeout(() => invoer.focus(), 50);
  };
  // Standard (0.154.0): kies een slagveld en de moeilijkheid. Het bewaarde potje kun je hervatten.
  const standardBewaard = () => {
    try {
      const m = JSON.parse(window.localStorage.getItem(STANDARD_MODUS) || 'null');
      if (!m || !window.localStorage.getItem(STANDARD) || !missies.slagvelden.some((v) => v.id === m.slagveld) || !missies.profielen[m.profiel]) return null;
      return m;
    } catch (fout) { return null; }
  };
  // Endless (0.161.0): kies een slagveld; dezelfde slotregel als Standard. Elk slagveld heeft zijn eigen record.
  const endlessBewaard = () => {
    try {
      const m = JSON.parse(window.localStorage.getItem(ENDLESS_MODUS) || 'null');
      if (!m || !m.endless || !window.localStorage.getItem(ENDLESS) || !missies.slagvelden.some((v) => v.id === m.slagveld)) return null;
      return m;
    } catch (fout) { return null; }
  };
  const miniKaarten = new Map();   // id -> canvas, één keer getekend
  const tekenMini = async (v) => {
    if (miniKaarten.has(v.id)) return miniKaarten.get(v.id);
    const doek = document.createElement('canvas');
    const r = { ...(kaarten[v.kaart] || kaarten.standaard), ...(v.zaad ? { zaad: v.zaad } : {}), ...(v.aanpassing || {}) };
    const k = maakKaart(r);
    const p = (await laadLandschap(v.landschap)) || {};
    const kl = (c, n) => (Array.isArray(c) ? (Array.isArray(c[0]) ? c[n] || c[0] : c) : null);
    const rgb = (c, val) => (c ? `rgb(${c[0]},${c[1]},${c[2]})` : val);
    const KLEUR = [rgb(kl(p.gras, 0), '#709648'), rgb(kl(p.gras, 1), '#5a7e3a'), rgb(kl(p.zand, 0), '#d0be8a'), rgb(kl(p.water, 1), '#2a587c'), rgb(p.aarde, '#8c7554'), '#b8a050'];
    doek.width = k.breedte; doek.height = k.hoogte;
    const g = doek.getContext('2d');
    for (let y = 0; y < k.hoogte; y++) for (let x = 0; x < k.breedte; x++) {
      const i = y * k.breedte + x;
      const o = k.object[i];
      g.fillStyle = o === OBJECT.BOOM ? (p.boomKleur || '#3f7a36') : o === OBJECT.STEEN ? '#9a968e' : o === OBJECT.IJZER ? '#c07a3c' : KLEUR[k.grond[i]] || KLEUR[0];
      g.fillRect(x, y, 1, 1);
    }
    for (const [n, s] of k.start.entries()) {   // de twee startplekken: blauw en rood
      g.fillStyle = n === 0 ? '#2f6bff' : '#e0302a';
      g.beginPath(); g.arc(s.x, s.y, Math.max(2.5, k.breedte / 22), 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f3d37a'; g.lineWidth = Math.max(1, k.breedte / 64); g.stroke();
    }
    miniKaarten.set(v.id, doek);
    return doek;
  };
  let keuzeVeld = 'midlands', keuzeMoeilijk = 'normaal', keuzeTegen = null;
  const veldDicht = (v) => veldIsDicht(v, missies.slagvelden, gewonnenNu());
  const dichtTekst = (v) => {
    if (v.level != null) return `Win ${v.naam} in The Search for Wessel to unlock this battlefield.`;
    const vorig = missies.slagvelden.find((w) => w.reeks === v.reeks - 1);
    return `Win ${vorig ? vorig.naam : 'the battlefield before it'} to unlock this battlefield.`;
  };
  const toonEndless = () => {
    titelOpen = true;
    keuzeTerugNaar = toonModes;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    const bewaard = endlessBewaard();
    if (bewaard) keuzeVeld = bewaard.slagveld;
    if (missies.slagvelden.some((v) => v.id === keuzeVeld && veldDicht(v))) keuzeVeld = missies.slagvelden.find((v) => !veldDicht(v)).id;
    const naamVeld = (id) => (missies.slagvelden.find((v) => v.id === id) || { naam: 'a random battlefield' }).naam;
    const rec = endlessRecords();
    ui.toonSlagveldKeuze({
      kop: 'Endless',
      velden: [...missies.slagvelden.map((v) => ({ id: v.id, naam: v.naam, teken: () => tekenMini(v), dicht: veldDicht(v) ? dichtTekst(v) : null, record: rec[v.id] ? `Best: wave ${rec[v.id]}` : '' })), { id: 'random', naam: 'Random', willekeurig: true }],
      moeilijk: [], tegenstanders: [], startTekst: 'Start endless',
      veld: keuzeVeld, moeilijkheid: 'normaal',
      verder: bewaard ? `Continue: ${naamVeld(bewaard.slagveld)}` : null,
      opKies: (veld) => { keuzeVeld = veld; },
      opStart: () => {
        const open = missies.slagvelden.filter((v) => !veldDicht(v));
        const veld = keuzeVeld === 'random' ? open[Math.floor(Math.random() * open.length)].id : keuzeVeld;
        kiesModus({ soort: 'vrij', profiel: 'normaal', slagveld: veld, endless: true }, { nieuwStandard: true });
      },
      opVerder: () => {
        const b = endlessBewaard();
        if (!b) return;
        if (!missie && modus.endless && modus.slagveld === b.slagveld) { sluitTitel(); return; }   // dit potje loopt al
        kiesModus(b);
      },
    });
  };
  // 0.162.0: een tegenstander is dicht tot je het level hebt gewonnen (open) en, bij een winkelheld, die held in de Store hebt gekocht (winkel).
  const tegenDicht = (t) => {
    if (t.open != null && !gewonnenNu().includes(t.open)) return `Win ${(missies.campagne.find((c) => c.id === t.open) || {}).naam || `level ${t.open}`} in The Search for Wessel to fight ${t.naam}.`;
    if (t.winkel && !inKist(t.winkel)) return `Buy ${t.naam} in the Store first.`;
    return null;
  };
  const toonStandard = () => {
    titelOpen = true;
    keuzeTerugNaar = toonModes;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    const bewaard = standardBewaard();
    if (bewaard) { keuzeVeld = bewaard.slagveld; keuzeMoeilijk = bewaard.profiel; keuzeTegen = bewaard.tegenstander; }
    if (!missies.tegenstanders.some((t) => t.id === keuzeTegen && !tegenDicht(t))) keuzeTegen = missies.tegenstanders[0].id;   // geen of een dichte keuze: de eerste
    const naamTegen = (id) => (missies.tegenstanders.find((t) => t.id === id) || missies.tegenstanders[0]).naam;
    const naamVeld = (id) => (missies.slagvelden.find((v) => v.id === id) || { naam: 'a random battlefield' }).naam;
    ui.toonSlagveldKeuze({
      kop: 'Standard',
      // 0.155.0: kaarten uit de campagne gaan open als je dat level hebt gewonnen.
      velden: [...missies.slagvelden.map((v) => ({ id: v.id, naam: v.naam, teken: () => tekenMini(v), dicht: veldDicht(v) ? dichtTekst(v) : null, gewonnen: veldenGewonnen().includes(v.id) })), { id: 'random', naam: 'Random', willekeurig: true }],
      moeilijk: MOEILIJK.map((p, i) => ({ id: p, tekst: missies.profielen[p].naam, zwaarden: i + 1 })),
      // 0.158.0: tegen wie: de helden gaan open met de campagne (zelfde level als in de heldenzaal).
      tegenstanders: missies.tegenstanders.map((t) => ({ id: t.id, naam: t.naam, portret: t.portret, stijl: t.stijl,
        dicht: tegenDicht(t) })),
      tegen: keuzeTegen,
      veld: keuzeVeld, moeilijkheid: keuzeMoeilijk,
      verder: bewaard ? `Continue: ${naamTegen(bewaard.tegenstander)}, ${naamVeld(bewaard.slagveld)}, ${missies.profielen[bewaard.profiel].naam}` : null,
      opKies: (veld, moeilijk, tegen) => { keuzeVeld = veld; keuzeMoeilijk = moeilijk; if (tegen) keuzeTegen = tegen; },
      opStart: () => {
        const open = missies.slagvelden.filter((v) => !veldDicht(v));
        const veld = keuzeVeld === 'random' ? open[Math.floor(Math.random() * open.length)].id : keuzeVeld;
        kiesModus({ soort: 'vrij', profiel: keuzeMoeilijk, slagveld: veld, tegenstander: keuzeTegen }, { nieuwStandard: true });
      },
      opVerder: () => {
        const b = standardBewaard();
        if (!b) return;
        if (!missie && modus.slagveld === b.slagveld && modus.profiel === b.profiel && modus.tegenstander === b.tegenstander) { sluitTitel(); return; }   // dit potje loopt al
        kiesModus(b);
      },
    });
  };
  let keuzeTerugNaar = toonTitel;
  const tikBattle = () => {
    if (!battleOpen()) { geluid.speel('ui_denied'); ui.toonTitelMelding('Win the first three levels of The Search for Wessel to unlock Multiplayer.'); return; }
    toonBattle();
  };
  // --- Battle (0.187.0): online. Eerst Standard (1 tegen 1) of Endless (samen tegen de golven), daarna
  // Play a friend (slagveld kiezen, kamer maken), Join a friend (code invullen) of Random player (matchmaking).
  const toonBattle = () => {
    titelOpen = true;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    keuzeTerugNaar = toonTitel;
    ui.toonKeuze({
      kop: 'Multiplayer',
      kaarten: [
        { id: 'standard', naam: 'Standard', sub: 'One against one, online. Take the king of a real opponent.', beeld: 'beelden/modes/standard.webp', stand: '' },
        { id: 'endless', naam: 'Endless', sub: 'Together online against ever bigger waves. How far can you get?', beeld: 'beelden/modes/endless.webp', stand: '' },
      ],
      tekst: 'Online battles. Both players need the same version of the game.',
      opKies: (id) => toonBattleSoort(id === 'standard'),
    });
  };
  const toonBattleSoort = (alsDuel) => {
    titelOpen = true;
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    keuzeTerugNaar = toonBattle;
    const beeld = alsDuel ? 'beelden/modes/standard.webp' : 'beelden/modes/endless.webp';
    ui.toonKeuze({
      kop: alsDuel ? 'Multiplayer: Standard' : 'Multiplayer: Endless',
      kaarten: [
        { id: 'vriend', naam: 'Play a friend', sub: 'Choose a battlefield and get a room code to send to your friend.', beeld, stand: '' },
        { id: 'doe', naam: 'Join a friend', sub: 'Enter the room code your friend sent you.', beeld, stand: '' },
        { id: 'zoek', naam: 'Random player', sub: alsDuel ? 'Fight another player who is searching now, close to your level.' : 'Team up with another player who is searching now.', beeld, stand: '' },
      ],
      tekst: alsDuel ? 'One against one.' : 'Two players together against the waves.',
      opKies: (id) => {
        if (id === 'vriend') { toonOnlineVeld(alsDuel); return; }
        if (id === 'doe') { vraagCode(alsDuel); return; }
        startZoeken(alsDuel);
      },
    });
  };
  let keuzeOnlineVeld = null;
  const toonOnlineVeld = (alsDuel) => {
    titelOpen = true;
    keuzeTerugNaar = () => toonBattleSoort(alsDuel);
    ui.toonTitel({ open: true, weergave: 'keuze', battleOpen: battleOpen() });
    if (!keuzeOnlineVeld || missies.slagvelden.some((v) => v.id === keuzeOnlineVeld && veldDicht(v))) keuzeOnlineVeld = ONLINE_VELD();
    ui.toonSlagveldKeuze({
      kop: 'Play a friend',
      velden: [...missies.slagvelden.map((v) => ({ id: v.id, naam: v.naam, teken: () => tekenMini(v), dicht: veldDicht(v) ? dichtTekst(v) : null })), { id: 'random', naam: 'Random', willekeurig: true }],
      moeilijk: [], tegenstanders: [], startTekst: 'Create room',
      veld: keuzeOnlineVeld, moeilijkheid: 'normaal', verder: null,
      opKies: (veld) => { keuzeOnlineVeld = veld; },
      opStart: () => {
        const open = missies.slagvelden.filter((v) => !veldDicht(v));
        const veld = keuzeOnlineVeld === 'random' ? open[Math.floor(Math.random() * open.length)].id : keuzeOnlineVeld;
        startOnline('host', maakKamerCode(), alsDuel, false, veld, { wacht: true });
      },
      opVerder: () => {},
    });
  };
  const tikModes = () => {   // 0.158.0: Modes pas na level 3, net als Battle
    if (!battleOpen()) { geluid.speel('ui_denied'); ui.toonTitelMelding('Win the first three levels of The Search for Wessel to unlock Single player.'); return; }
    toonModes();
  };
  ui.opTitel({ campagne: toonCampagnes, battle: tikBattle, modes: tikModes, kaartTerug: toonCampagnes, keuzeTerug: () => keuzeTerugNaar() });
  // Het oog: gebouwen en bomen doorzichtig, zodat je ziet wie erachter staat.
  const oog = document.getElementById('knop-oog');
  oog.addEventListener('click', () => {
    tekenaar.zetDoorzicht(!tekenaar.doorzicht());
    oog.classList.toggle('actief', tekenaar.doorzicht());
    oog.setAttribute('aria-pressed', String(tekenaar.doorzicht()));
  });
  ui.opMenuActies({
    opslaan: () => {
      const was = bewaarFoutGemeld;
      bewaar();
      if (bewaarFoutGemeld && !was) return;   // dan staat er al een melding
      ui.toonMelding(bewaren ? 'Game saved. You continue from here next time.' : 'Nothing to save yet.', { soort: 'uitleg', toon: true });
    },
    levels: () => { titelOpen = true; toonKaart(); },
    hoofdmenu: toonTitel,
  });
  // De rol rechtsonder: wat je in dit level moet doen.
  ui.opDoel(() => proloog ? {
    titel: missie.titel,
    tekst: missie.intro,
    taak: proloog.taken().map((t) => `${t.klaar ? '✓' : t.nu ? '▸' : '·'} ${t.taak}`).join('\n'),
    portret: 'bartholt',
  } : missie && missie.doel ? {
    titel: missie.titel,
    tegen: missie.heer ? `Against ${missie.heer}` : '',
    tekst: missie.intro,
    taak: doel.omschrijving ? doel.omschrijving() : doel.fase && doel.fase() === 1
      ? "Your goal: defeat Huntmaster Brandt in his tent camp. The Flameweavers of the Silent Folk are yours: tap them and send them in. If your king falls, you lose."
      : `Your goal: hold Mother Gesina's hut until her ritual is done (${Math.ceil(doel.over() / 60)} min left). If the hut falls, or your king, you lose. Then the Silent Folk come, and you go after Brandt.`,
    portret: doel.omschrijving ? (missie.doel.soort === 'bevrijden' ? 'bartholt' : missie.portret || 'lambrecht') : 'gesina',
  } : missie ? {
    titel: missie.titel,
    tegen: missie.heer ? `Against ${missie.heer}` : '',
    tekst: missie.intro,
    taak: 'Your goal: defeat the red king. Keep your own king alive.',
    portret: missie.portret || null,
  } : {
    titel: modusNaam,
    tekst: 'Build your keep and your village, train an army and hold off the attacks of the enemy.',
    taak: 'Your goal: defeat the enemy king. Keep your own king alive.',
  });
  // Het beginscherm komt bij het openen van de pagina, niet na het kiezen van een level.
  let geenTitel = false;
  try { geenTitel = window.sessionStorage.getItem(GEEN_TITEL) === '1'; window.sessionStorage.removeItem(GEEN_TITEL); } catch (fout) { /* geen geheugen: dan toon je het gewoon */ }
  if (netwerk) geenTitel = true;   // 0.186.0: een lopend online potje (app opnieuw geopend): meteen terug het veld op
  winkel.zetOpBeginscherm();
  // 0.168.0: profiel, banier en Inventory (js/profiel.js). Hier de lijst van wat je hebt, met figuren en campagne.
  {
    const levelVan = new Map();
    for (const c of missies.campagne) for (const sl of c.beloning || []) levelVan.set(sl, c);
    const verdiend = (sl) => { const c = levelVan.get(sl); return !c || voortgang().includes(c.id); };
    const waarom = (sl) => { const c = levelVan.get(sl); return c ? `Win ${c.naam}` : ''; };
    const figuurSoort = (def) => { try { return tekenaar.figuurVan(SOORT[def.soort]); } catch (fout) { return null; } };
    const figuurWerk = (w) => { try { return assets.haal(w.beeld || OBJECT_ASSET[w.soort]).beeld; } catch (fout) { return null; } };
    // Muur en poort hebben geen los plaatje (ze worden per stuk getekend): een eenvoudig icoon.
    const muurIcoon = (sl) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 60 50');
      svg.innerHTML = '<path d="M4 46V14H12V8H20V14H26V8H34V14H40V8H48V14H56V46Z" fill="#cfc4ad" stroke="#5a4a36" stroke-width="2"/><path d="M4 24H56M4 35H56M18 14V24M38 14V24M28 24V35M12 35V46M46 35V46" stroke="#8a7b62" stroke-width="1.5"/>'
        + (sl === 'poort' ? '<path d="M19 46V30A11 11 0 0 1 41 30V46Z" fill="#6b4a2b" stroke="#3a2614" stroke-width="2"/><path d="M24 46V31M30 46V28M36 46V31" stroke="#2a1a0c" stroke-width="2"/>' : '');
      return svg;
    };
    const KAZERNES = new Set(['klassiek', 'belegering', 'mystiek', 'stal']);
    const soldaten = Object.entries(regels.soldaten);
    const werken = Object.entries(bouwwerken);
    const werkItem = ([sl, w]) => {
      const winkelWonder = (w.wonder && w.wonder.winkel) || w.winkel;   // 0.205.0: ook Fortifications uit de Store
      const heeft = w.winkel ? inKist(w.winkel) : winkelWonder ? inKist(`wonder:${sl}`) : verdiend(sl);
      const figuur = figuurWerk(w);
      return { naam: w.naam, figuur, svg: figuur ? null : muurIcoon(sl), heeft, waarom: winkelWonder ? 'In the Store' : waarom(sl) };
    };
    profielScherm.koppel({
      inventaris: () => [
        { kop: 'Soldiers', items: soldaten.filter(([, d]) => KAZERNES.has(d.kazerne)).map(([sl, d]) => ({ naam: d.naam, figuur: figuurSoort(d), heeft: d.winkel ? inKist(d.winkel) : verdiend(sl), waarom: d.winkel ? 'In the Store' : waarom(sl) })) },   // 0.182.0: Store-troepen
        { kop: 'Heroes', items: soldaten.filter(([, d]) => d.held).map(([sl, d]) => ({ naam: d.naam, portret: `beelden/portretten/${d.portret || sl}.jpg`,
          heeft: d.winkel ? inKist(d.winkel) : verdiend(sl), waarom: d.winkel ? 'In the Store' : waarom(sl) })) },
        { kop: 'Castle', items: werken.filter(([, w]) => w.groep === 'kasteel').map(werkItem) },
        { kop: 'Buildings', items: werken.filter(([, w]) => w.groep !== 'kasteel' && w.groep !== 'gilde').map(werkItem) },
        { kop: 'Wonders', items: werken.filter(([, w]) => w.groep === 'gilde').map(werkItem) },
        { kop: 'Army colours', items: winkel.LEGER.map((l) => ({ naam: l.titel + ((gekozenUit('leger') || null) === l.naam ? ' (worn)' : ''), staal: l.kleur || 'linear-gradient(135deg, #f3d37a, #6a3fa8 55%, #1d2f6b)', heeft: !l.naam || inKist(`leger:${l.naam}`), waarom: 'In the Store' })) },
        { kop: 'Castle stone', items: winkel.BURCHT.map((st) => ({ naam: st.titel + ((gekozenUit('burcht') || null) === st.naam ? ' (built)' : ''), staal: st.kleur || 'linear-gradient(135deg, #8fd0ff, #b07ad8 50%, #f3d37a)', heeft: !st.naam || inKist(`burcht:${st.naam}`), waarom: 'In the Store' })) },
        { kop: 'King', items: winkel.koningUitrustingen().map((u) => ({ naam: u.titel + (u.naam === (gekozenUit('koning') || null) ? ' (worn)' : ''), heeft: !u.naam || inKist(`koning:${u.naam}`), waarom: 'In the Store' })) },
      ],
      stats: () => {
        const klaar = voortgang();
        const helden = soldaten.filter(([sl, d]) => d.held && (d.winkel ? inKist(d.winkel) : verdiend(sl))).length;
        const golf = Math.max(0, ...Object.values(endlessRecords()).filter(Number.isFinite));
        return [
          { naam: 'The Search for Wessel', waarde: `${missies.campagne.filter((c) => klaar.includes(c.id)).length} of ${missies.campagne.length} levels won` },
          { naam: 'Standard', waarde: `${standardGewonnen().length} battlefield victories` },
          { naam: 'Endless', waarde: golf ? `best: wave ${golf}` : 'not played yet' },
          { naam: 'Heroes', waarde: `${helden} of ${soldaten.filter(([, d]) => d.held).length}` },
        ];
      },
    });
    profielScherm.zetOpBeginscherm();
    // 0.223.0: vrienden. Knop op het beginscherm, online-status (wat doe je nu) en uitnodigen via een gewone duelkamer.
    vrienden.koppel({
      bezig: () => (titelOpen ? '' : modus.online ? 'duel' : 'spel'),
      opTitel: () => titelOpen,
      magOnline: () => battleOpen(),
      nodigUit: async (code) => {
        if (!battleOpen()) return 'dicht';
        const kamer = maakKamerCode();
        const open = missies.slagvelden.filter((v) => !veldDicht(v));
        const veld = keuzeOnlineVeld && open.some((v) => v.id === keuzeOnlineVeld) ? keuzeOnlineVeld : (open[0] || missies.slagvelden[0]).id;
        const ok = await rpc('vriend_nodig_uit', { code, kamer, duel: true });
        if (!ok) return 'fout';
        profielScherm.sluit();
        startOnline('host', kamer, true, false, veld, { wacht: true });
        return 'ok';
      },
      doeMee: (kamer, duel) => {
        if (!battleOpen()) { geluid.speel('ui_denied'); ui.toonTitelMelding('Win the first three levels of The Search for Wessel to unlock Multiplayer.'); return; }
        if (!kamerCodeOk(kamer)) return;
        profielScherm.sluit();
        startOnline('gast', kamer, duel, false, ONLINE_VELD(), { wacht: true });
      },
    });
  }
  if (!geenTitel) toonTitel();
  // F: de vorige koppeling lukte niet (de ander kwam niet): meteen weer zoeken.
  try { const zw = window.sessionStorage.getItem(ZOEK_WEER); if (zw === '1' || zw === '2') { window.sessionStorage.removeItem(ZOEK_WEER); if (!geenTitel) { toonBattleSoort(zw === '1'); startZoeken(zw === '1'); } } } catch (fout) { /* dan niet */ }
  // De afdekking van het laden weg (index.html): het beginscherm of het spel staat er nu.
  { const laden = document.getElementById('laden'); if (laden) { laden.classList.add('weg'); setTimeout(() => laden.remove(), 400); } }
  ui.opMenuKeuze(kiesModus);
  ui.opVolgende(() => kiesModus(`missie:${missie.id + 1}`));
  // Een missie die nog niet is begonnen opent met zijn intro.
  // De proloog: taken van Bartholt, de nacht en de scène.
  const gids = missie && (missie.proloog || missie.hulp || missie.havenLes || missie.visLes || missie.handelLes || missie.legerLes || missie.bouwLes || missie.heldenLes) ? maakGids({
    // Waar staat een tegel op het scherm, en hoe groot is hij? Voor de gouden ruit op de bouwplek.
    // boven: de bovenkant van het bouwwerk op die plek (een muur), daar tikt de speler om er een soldaat op te zetten
    plekNaarScherm: (x, y, boven = false) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); const h = boven ? hoogteOp(y * kaart.breedte + x) : 0; const sc = camera.wereldNaarScherm(w.x, w.y - h); return { x: sc.x, y: sc.y, zoom: camera.zoom }; },
    tegelMaat: { breedte: CONFIG.tegel.breedte, hoogte: CONFIG.tegel.hoogte },
  }) : null;
  const slachting = maakSlachting({ strijd, economie: economieS, wegvinder, kaart, eenheden, leger: legerS, rood });
  // Level 8: Bartholt leert je de haven (js/havenles.js).
  havenLes = missie && missie.havenLes && !strijd.uitslag() ? maakHavenLes({ gids, haven, bouwer: bouwerS, bouwwerken, kaart, economie: economieS, klaarAl: havenLesKlaar, opKlaar: () => { havenLesKlaar = true; bewaar(); }, sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); } }) : null;
  // Level 8, na de havenles: Bartholt leert je de vissershut (js/visles.js).
  visLes = missie && missie.visLes && mag('vissershut') && !strijd.uitslag() ? maakVisLes({ gids, visserij, bouwer: bouwerS, bouwwerken, kaart, economie: economieS, klaarAl: visLesKlaar,
    wachtOp: () => !havenLes || havenLes.klaar(),
    opKlaar: () => { visLesKlaar = true; bewaar(); },
    glijNaar: (x, y) => { const w = rasterNaarWereld(x, y); camera.glijNaar(w.x, w.y, 900); },
    sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); } }) : null;
  // Level 1: Bartholt leert je verkopen in de voorraadkamer (js/handelles.js).
  handelLes = missie && missie.handelLes && !strijd.uitslag() ? maakHandelLes({ gids, bouwer: bouwerS, bouwwerken, kaart, economie: economieS, regels, klaarAl: handelLesKlaar, opKlaar: () => { handelLesKlaar = true; bewaar(); }, sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); } }) : null;
  // Level 1, na de handelles: Bartholt leert je muur, poort, toren en slopen (js/bouwles.js).
  bouwLes = missie && missie.bouwLes && !strijd.uitslag() ? maakBouwLes({ gids, bouwer: bouwerS, bouwwerken, kaart, economie: economieS, klaarAl: bouwLesKlaar,
    bouwStand: () => bouw,
    wachtOp: () => !handelLes || handelLes.klaar(),
    opKlaar: () => { bouwLesKlaar = true; ui.vrijBouw(); bewaar(); },
    glijNaar: (x, y) => { const w = rasterNaarWereld(x, y); camera.glijNaar(w.x, w.y, 900); },
    sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); } }) : null;
  // Level 9: Bartholt leert je de helden: Rutger, zijn Berserker en de heldenzaal (js/heldenles.js).
  heldenLes = missie && missie.heldenLes && mag('heldenzaal') && !strijd.uitslag() ? maakHeldenLes({ gids, leger: legerS, strijd, bouwer: bouwerS, bouwwerken, kaart, economie: economieS, klaarAl: heldenLesKlaar,
    bouwStand: () => bouw,
    opKlaar: () => { heldenLesKlaar = true; ui.vrijBouw(); naLeger(); bewaar(); },
    glijNaar: (x, y) => { const w = rasterNaarWereld(x, y); camera.glijNaar(w.x, w.y, 900); },
    sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); sluitKazerne(); } }) : null;
  // Level 3: Bartholt leert je het leger besturen: box, groep, formatie en Hold (js/legerles.js).
  legerLes = missie && missie.legerLes && !strijd.uitslag() ? maakLegerLes({ gids, leger: legerS, kaart, wegvinder, klaarAl: legerLesKlaar,
    opKlaar: () => { legerLesKlaar = true; ui.beperkKnoppen(null); ui.vrijBouw(); naLeger(); bewaar(); },
    kaderAan: () => kaderAan,
    glijNaar: (x, y) => { const w = rasterNaarWereld(x, y); camera.glijNaar(w.x, w.y, 900); },
    sluitPanelen: () => { stopBouw(); ui.sluitPaneel(); handelVak = -1; handelBericht = ''; ui.toonHandel({ open: false }); } }) : null;
  const figuranten = missie && missie.proloog ? maakFiguranten({ kaart, eenheden, wegvinder, leger: legerS, strijd }) : null;
  proloog = missie && missie.proloog ? maakProloog({
    soortKoning: SOORT.KONING, kaart, bouwer: bouwerS, bouwwerken, leger: legerS, strijd, wegvinder, eenheden,
    koningSoort: 'koning', gids, figuranten, bevolking: () => economie.bevolking(),
    glijNaar: (x, y, duur) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); camera.glijNaar(w.x, w.y, duur); },
    // Het oog uit: met het oog aan telt een tik als een tik op de grond, dan kom je de muur niet op
    oogUit: () => { tekenaar.zetDoorzicht(false); oog.classList.remove('actief'); oog.setAttribute('aria-pressed', 'false'); },
    geefVoorraad: (naam, n) => { economie.voorraad[naam] = (economie.voorraad[naam] || 0) + n; if (naVoorraad) naVoorraad(); },
    kiesGeen: () => { leger.kiesGeen(); if (naLeger) naLeger(); },
    sluitPanelen: () => { stopBouw(); sluitKazerne(); leger.kiesGeen(); ui.verbergVerhaal(); if (naLeger) naLeger(); },   // ook een open bericht weg: dat verbergt anders de kaartjes van de gids
    stopBouw: () => stopBouw(),
    kijkNaar: (x, y) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); camera.kijkNaar(w.x, w.y); },
    toonVerhaal: (b) => ui.toonVerhaal(b),
    toonTaak: (t, o) => ui.toonTaak(t, o),
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
    logMelding: (t) => ui.toonMelding(t, { soort: 'economie', toon: false, wie: 'Bartholt' }),
    kaartGewijzigd,
    toonScene: (kaarten) => { titelOpen = true; stopBouw(); sluitKazerne(); leger.kiesGeen(); ui.verbergVerhaal(); ui.toonScene(kaarten, () => {
      // Klaar: de proloog telt als gedaan, de stand gaat weg, door naar de levelkaart.
      missieGewonnen(missie.id);
      const buit = beloonLevel(missie.id);   // 0.150.0: de proloog levert ook goud en diamanten op
      bewaren = false;
      opslag.wis();
      proloog.stop();
      proloog.wis();
      verhaal.wis();
      titelOpen = true;
      toonKaart();
      winkel.toonBuit(buit);
    }); },
  }) : null;
  // In de proloog staat je volk stil: populariteit en boeren dalen of stijgen niet door tijd of honger (economie.js bevries).
  if (proloog) economie.bevries(true);
  // Tutorial: alleen de soldaat van de les (overdag) of niet de lijfwacht ('s nachts) is te kiezen
  if (proloog) leger.zetKiesFilter((e) => proloog.magKiezen(e));
  // Een level met een eigen doel (level 4: de hut van Gesina houden).
  doel = missie && missie.doel ? (missie.doel.soort === 'loodsen' ? maakLoodsen : (missie.doel.soort === 'bevrijden' || missie.doel.soort === 'koning') ? maakBevrijding : missie.doel.soort === 'golven' ? maakGolven : maakDoel)({
    missie, kaart, bouwer: bouwerS, strijd, wegvinder,
    toonVerhaal: (b) => ui.toonVerhaal(b),
    toonTaak: (t, o) => ui.toonTaak(t, o),
    toonAanvalKlok: (k) => ui.toonAanvalKlok(k),
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
    leger: legerS,
    kijkNaar: (x, y) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); camera.glijNaar(w.x, w.y, 900); },
    toonKaart: (k, f) => gids.kaart(k, f),   // level 10: gesprek met kaartjes waar je zelf doorheen klikt
    kaartGewijzigd,
    opSlot: (aan) => tekenaar.zetZon(aan),
  }) : null;
  // Endless (0.161.0): de golven van js/endless.js doen dienst als doel.
  if (endless) {
    doel = maakEndless({
      slagveld, instellingen: missies.endless, kaart, strijd, wegvinder,
      toonTaak: (t, o) => ui.toonTaak(t, o),
      toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
      kijkNaar: (x, y) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); camera.kijkNaar(w.x, w.y); },
    });
  }
  // Level 10 (Mournkeep): een gewoon bouwlevel; op een gegeven moment trekt Ottger zijn Zwarte Garde uit en krijg je hulp van drie helden (js/hulp.js).
  const hulp = missie && missie.hulp ? maakHulp({
    missie, kaart, strijd, leger: legerS, geluid,
    toonVerhaal: (b) => ui.toonVerhaal(b),
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
    kijkNaar: (x, y) => { const w = rasterNaarWereld(x + 0.5, y + 0.5); camera.glijNaar(w.x, w.y, 900); },
    toonKaart: (k, f) => gids.kaart(k, f),
    verbergVerhaal: () => ui.verbergVerhaal(),
  }) : null;
  if (missie && missie.geenEconomie) economie.bevries(true);   // level 10: geen volk dat honger krijgt of wegloopt
  if (missie && missie.geenEconomie) for (const id of ['knop-hamer', 'knop-buidel']) { const k = document.getElementById(id); if (k) k.hidden = true; }
  // Zeeleven (0.112.0, White Dike): walvissen, meeuwen, vissersboten, mist, avondlicht, Rutger op de dijk, eilandjes met een kist.
  const zeeleven = missie && missie.zeeleven ? maakZeeleven({
    kaart, economie: economieS, haven,
    melding: (t, toon) => ui.toonMelding(t, { soort: /^Rutger/.test(t) ? 'vijand' : 'uitleg', toon: !!toon }),
    volgendeGolf: () => (doel && doel.volgende ? doel.volgende() : Infinity),
    rutger: () => (doel && doel.rutgerThuis ? doel.rutgerThuis() : null),
    onderweg: () => (doel && doel.stand ? doel.stand().onderweg : 0),
  }) : null;
  staat.zee = zeeleven;
  // De rode heer roept in elk level (niet in de proloog en niet in White Dike: daar roept Rutger al).
  heerRoep = missie && !missie.proloog && !missie.zeeleven ? maakHeerRoep({ koning: () => strijd.koning(1), kreten: missie.kreten || [] }) : null;
  staat.heerRoep = heerRoep;
  staat.ijs = ijs;
  // Je poorten gaan vanzelf dicht als er vijandelijke soldaten dichtbij komen (js/poortwacht.js).
  const poortwacht = maakPoortwacht({
    kaart, wegvinder, vijanden: () => strijd.vijanden(), kaartGewijzigd: (v) => kaartGewijzigd(v),
    melding: (t) => ui.toonMelding(t, { soort: 'leger' }), stappenPerSeconde: CONFIG.spel.stappenPerSeconde,
    uit: () => !!proloog || wegvinder.poortenOpen(),
  });
  // Level 2: boogschutters in de rotsen van de pas (js/hinderlaag.js)
  const hinderlaag = missie && missie.hinderlaag ? maakHinderlaag({
    instelling: missie.hinderlaag, kaart, leger: legerS, strijd, kaartGewijzigd,
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
    toonVerhaal: (tekst) => ui.toonVerhaal({ naam: missie.heer, portret: missie.portret, tekst }),
  }) : null;
  // Level 9: de verborgen reserve van Valkenier (js/reserve.js)
  const reserve = missie && missie.reserve ? maakReserve({
    missie, kaart, strijd, leger: legerS, wegvinder,
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
    toonVerhaal: (tekst) => ui.toonVerhaal({ naam: missie.heer, portret: missie.portret, tekst }),
  }) : null;
  // Level 4: ongeveer dertig plekken waar uit het niets een sluipmoordenaar opduikt (js/sluipers.js)
  const sluipers = missie && missie.sluipers ? maakSluipers({
    missie, kaart, eenheden, leger: legerS, strijd, wegvinder,
    toonMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }),
  }) : null;
  // Level 9: af en toe een sneeuwstorm (js/storm.js); alleen je zieners kijken erdoorheen.
  const storm = missie && missie.storm ? maakStorm(missie.storm, {
    opMelding: (t, wie) => (wie === 'bartholt' ? ui.toonVerhaal({ naam: 'Bartholt', portret: 'bartholt', tekst: t }) : ui.toonMelding(t, { soort: 'uitleg' })),
  }) : null;
  strijd.zetGilde(gilde, maakGilde({ kaart, bouwwerken, eigenaar: 2, klok: spelMs }));
  if (storm) { strijd.zetStorm(storm); staat.storm = storm; }
  // Level 9: de valken van Falconer boven zijn toren (js/valken.js) en sporen in de sneeuw (js/sporen.js).
  const valken = missie && missie.valken ? maakValken({ kaart, strijd, leger: legerS, opMelding: (t) => ui.toonMelding(t, { soort: 'vijand' }) }) : null;
  const sporen = missie && missie.sporen ? maakSporen({ kaart, eenheden, storm }) : null;
  staat.valken = valken;
  staat.sporen = sporen;
  let beeldOpen = false;   // het verhaalbeeld staat in beeld: het spel wacht
  const GEZIEN = 'burcht-banier.beeldGezien';   // welk level zijn verhaalbeeld al heeft gehad: bij heropenen niet nog eens
  const toonLevelBeeld = () => {
    beeldOpen = true;
    try { window.localStorage.setItem(GEZIEN, String(missie.id)); } catch (fout) { /* dan zien we het soms nog eens */ }
    const staatAl = vroegBeeld;   // het laadscherm staat er al (0.149.0)
    vroegBeeld = null;
    return (staatAl || ui.toonVerhaalbeeld({ beeld: missie.beeld, tekst: missie.verhaal, seconden: CONFIG.verhaalbeeldSeconden }))
      .then(() => { beeldOpen = false; });
  };
  const beginLevel = () => { verhaal.start(); if (proloog) proloog.start(); if (hulp) hulp.start(); if (doel) doel.start(); };
  ui.opMissieBegin(() => {
    ui.toonMissie({ open: false }); beginLevel();
  });
  // Is dit een start via de levelkaart (viaKaart, hierboven)? Dan eerst het beeld, ook bij een bewaard spel.
  const heeftBeeld = !!(missie && missie.beeld && missie.verhaal);
  let alGezien = false;
  try { alGezien = window.localStorage.getItem(GEZIEN) === String(missie && missie.id); } catch (fout) { /* niet bekend */ }
  if (vroegBeeld && strijd.uitslag()) { vroegBeeld = null; }
  if (missie && !bewaard && !strijd.uitslag()) {
    const verteller = missies.figuren[missie.verteller || 'bartholt'];
    const toonBriefing = () => ui.toonMissie({
      open: true,
      titel: missie.titel,
      tekst: missie.intro,
      spreker: verteller || null,
      tegen: missie.heer ? { naam: missie.heer, portret: missie.portret } : null,
      extra: [nieuwHier().trim(), kaart.naam ? `Map: ${kaart.naam}.` : ''].filter(Boolean),
    });
    // Eerst het verhaalbeeld, dan de briefing.
    if (heeftBeeld && (viaKaart || !alGezien)) toonLevelBeeld().then(toonBriefing);
    else toonBriefing();
  } else if (heeftBeeld && viaKaart && !strijd.uitslag()) {
    toonLevelBeeld().then(beginLevel);
  } else if (vroegBeeld && slagveld) {
    // Standard: het spel wacht tot het laadscherm vanzelf weggaat.
    beeldOpen = true;
    const b = vroegBeeld; vroegBeeld = null;
    b.then(() => { beeldOpen = false; });
    beginLevel();
  } else {
    beginLevel();
  }
  if (strijd.uitslag()) naEinde(strijd.uitslag(), true);
  else if (strijd.stand().golf === 0 && !strijd.stand().vrede && !proloog && !doel) {
    const hh = strijd.stand().heer;
    ui.toonMelding(hh && slagveld ? 'The enemy starts just like you: he builds his village, his barracks and his walls. Build faster, train soldiers and defeat his king. His bodyguards stay close to him.' : hh ? 'The enemy is gathering an army. Their workshops stand outside their wall: destroy them and they earn less. Build barracks and train soldiers.' : `The enemy attacks in ${tijd(strijd.stand().klok)}. Build barracks and train soldiers.`, { soort: 'uitleg', toon: true });
  }

  const naarStart = () => {
    if (meting.isBezig()) return;
    const s = mijnStart;
    const midden = rasterNaarWereld(s.x + 0.5, s.y + 0.5);
    camera.zetZoom(CONFIG.camera.zoomStart);
    camera.kijkNaar(midden.x, midden.y);
  };

  tekenaar.pasGrootteAan();
  naarStart();
  window.addEventListener('resize', tekenaar.pasGrootteAan);
  window.addEventListener('orientationchange', () => setTimeout(tekenaar.pasGrootteAan, 300));

  // Tijdens een meting doen vingers niets, anders klopt de meting niet.
  const acties = {
    schuif: (dx, dy) => { if (!meting.isBezig()) camera.schuif(dx, dy); },
    zoom: (sx, sy, factor) => { if (!meting.isBezig()) camera.zoomRond(sx, sy, factor); },
    tik: (sx, sy) => {
      if (meting.isBezig()) return;
      const wereld = camera.schermNaarWereld(sx, sy);
      const { x, y } = grondOnder(wereld.x, wereld.y);
      if (bouw.sleutel) {
        if (binnenKaart(kaart, x, y)) tikBouw(x, y);
        return;
      }
      if (tunnelKeuze) { tunnelTik(x, y); return; }
      // Bouwmenu open: dan bestuur je geen soldaten (0.202.0, Karel). Wie toch
      // nog gekozen is, laat je los, zodat een tik op de grond of een vijand
      // geen bevel wordt. Tikt de proloog-les je juist naar een soldaat, dan
      // gaat het bouwmenu dicht en kies je hem.
      const inBouwMenu = ui.bouwMenuOpen();
      if (inBouwMenu && leger.aantalGekozen()) leger.kiesGeen();
      // Een bouwwerk van rood onder je vinger gaat voor op wie erachter
      // staat: die zie je niet, dus die bedoel je ook niet.
      let vanRood = roodOnder(wereld.x, wereld.y);
      const erachter = (e) => !!vanRood && e.hoogte === 0 && e.x + e.y < vanRood.x + vanRood.y + 1;
      // Een eigen soldaat aangetikt: die kies je.
      const soldaat = leger.vind(wereld.x, wereld.y, 8 / camera.zoom);
      // Tutorial: een soldaat die nu niet te kiezen is (niet die van de les, of de poortles) telt niet als tik op een soldaat
      // Ingenieurs gekozen en een eigen trebuchet aangetikt: die ingenieurs gaan de trebuchet bedienen.
      if (soldaat && !erachter(soldaat) && leger.staatVast(soldaat.soldaat.sleutel) && !leger.gekozen().includes(soldaat)
          && leger.gekozen().some((e) => leger.soorten[e.soldaat.sleutel].bouwt)) {
        const gek = leger.gekozen().filter((e) => leger.soorten[e.soldaat.sleutel].bouwt);
        const n = bevelen.voer({ soort: 'beman', wie: bevelen.nrs(gek), vak: Math.floor(soldaat.y) * kaart.breedte + Math.floor(soldaat.x) });
        if (n > 0) {
          staat.doel = { x: soldaat.x, y: soldaat.y, duur: 900, tot: performance.now() + 900 };
          geluid.speel('order_move');
          ui.toonMelding(n === 1 ? 'The engineer goes to operate the trebuchet.' : 'The engineers go to operate the trebuchet.', { soort: 'leger' });
        } else {
          geluid.speel('ui_denied');
          ui.toonMelding(n === -2 ? 'This trebuchet already has two engineers.' : 'These engineers cannot reach that trebuchet.', { soort: 'leger' });
        }
        return;
      }
      if (soldaat && !erachter(soldaat) && inBouwMenu) {
        if (proloog && !proloog.magTikKiezen(soldaat)) return;
        // 0.211.0: bouwmenu dicht, legermenu open, deze soldaat gekozen.
        ui.naarLegerMenu();
      }
      if (soldaat && !erachter(soldaat) && (!proloog || proloog.magTikKiezen(soldaat))) {
        kaderAan = false;
        leger.kies([soldaat]);
        geluid.speel('select_soldier');
        return;
      }
      // Een vijand aangetikt: je gekozen soldaten vallen hem aan.
      const vijand = strijd.vindVijand(wereld.x, wereld.y, 8 / camera.zoom, mijnTeam);
      if (vijand && !erachter(vijand)) {
        if (leger.aantalGekozen()) {
          bevelen.voer({ soort: 'valAan', wie: bevelen.nrs(leger.gekozen()), doel: vijand.nr });
          geluid.speel('order_attack');
          staat.doel = { x: Math.floor(vijand.x), y: Math.floor(vijand.y), duur: 900, tot: performance.now() + 900, aanval: true };
          // Staat die vijand op de muur van rood en heb je een ladderdrager
          // gekozen? Dan bedoel je die muur: de drager zet er een ladder tegen,
          // de anderen vallen de vijand aan.
          const vijandVak = Math.floor(vijand.y) * kaart.breedte + Math.floor(vijand.x);
          const metDrager = leger.gekozen().some((e) => leger.soorten[e.soldaat.sleutel].ladder);
          if (!(metDrager && (vanRood || strijd.isVanTegen(vijandVak, mijnTeam)))) return;
          if (!vanRood) vanRood = { x: Math.floor(vijand.x), y: Math.floor(vijand.y), vak: vijandVak };
        } else {
          staat.gekozen = null;
          ui.toonTegel(`Enemy: ${leger.soorten[vijand.vijand || vijand.soldaat.sleutel].naam.toLowerCase()}, health ${Math.max(0, Math.ceil(vijand.leven))} of ${vijand.levenMax}`);
          return;
        }
      }
      // Zeeleven: de gelukkige walvis en de kist op het eilandje.
      if (zeeleven && zeeleven.tik(x, y)) return;
      // De kazerne aangetikt: daar leid je soldaten op.
      const aangetikt = binnenKaart(kaart, x, y) ? bouwer.werkOp(x, y) : null;
      // Proloog: een gebouw aantikken opent alleen een paneel als de les erom vraagt
      if (aangetikt && proloog && ((aangetikt.handel && !proloog.mag('handel')) || (aangetikt.leidtOp && !proloog.mag('kazerne')))) return;
      if (aangetikt && aangetikt.werker === 'zager' && !proloog) {
        handelVak = -1;
        zagerVak = y * kaart.breedte + x;
        zagerBericht = '';
        staat.gekozen = { x, y };
        toonZagerij();
        return;
      }
      if (aangetikt && (aangetikt.handel || aangetikt.haven)) {
        if (havenLes && havenLes.actief() && havenLes.fase() !== 'tik' && aangetikt.haven) return;   // havenles: pas aantikken als Bartholt erom vraagt
        if (handelLes && handelLes.actief() && handelLes.fase() !== 'tik' && aangetikt.handel) return;   // handelles: idem
        zagerVak = -1;
        handelVak = y * kaart.breedte + x;
        handelBericht = '';
        havenGoed = null;
        staat.gekozen = { x, y };
        toonHandel();
        return;
      }
      if (aangetikt && aangetikt.leidtOp && heldenLes && heldenLes.actief() && !heldenLes.magZaal()) { geluid.speel('ui_denied'); return; }   // heldenles: nog niet
      if (aangetikt && aangetikt.leidtOp) {
        zagerVak = -1;
        kazerneVak = y * kaart.breedte + x;
        kazerneBericht = '';
        staat.gekozen = { x, y };
        toonKazerne();
        return;
      }
      // Een muur van rood aangetikt met een ladderdrager erbij: die zet er
      // een ladder tegen. Staat er al een ladder van jou aan dit stuk muur,
      // dan klimmen je soldaten erop (een stormram beukt).
      if (vanRood && leger.aantalGekozen()) {
        const groep = leger.gekozen();
        const isDrager = (e) => !!leger.soorten[e.soldaat.sleutel].ladder;
        const isRam = (e) => !!leger.soorten[e.soldaat.sleutel].alleenBouw;
        // Sluipmoordenaars klimmen zonder ladder op een gewone muur. Tik je op
        // een toren of de poort, dan kiezen ze het dichtstbijzijnde stuk muur.
        const klimmers = groep.filter((e) => leger.soorten[e.soldaat.sleutel].klimMuur && !e.opMuur);
        if (klimmers.length) {
          const klimVak = strijd.isRodeMuur(vanRood.vak, mijnTeam) ? vanRood.vak : strijd.dichtsteRodeMuur(vanRood.vak, 3, mijnTeam);
          if (klimVak >= 0 && bevelen.voer({ soort: 'klim', wie: bevelen.nrs(klimmers), vak: klimVak })) {
            staat.doel = { x: klimVak % kaart.breedte, y: Math.floor(klimVak / kaart.breedte), duur: 900, tot: performance.now() + 900 };
            ui.toonMelding('Your assassin climbs the red wall.', { soort: 'leger' });
            if (klimmers.length === groep.length) return;
          }
        }
        const draagt = groep.some(isDrager);
        // Tik je op een toren of de poort, dan zoekt de drager zelf het
        // dichtstbijzijnde gewone stuk muur.
        const muurVak = !draagt ? -1 : strijd.isRodeMuurZonderLadder(vanRood.vak, mijnTeam) ? vanRood.vak : strijd.dichtsteRodeMuur(vanRood.vak, 3, mijnTeam);
        if (draagt && muurVak >= 0) {
          if (strijd.muurTeHoog(mijnTeam) && !groep.some((e) => isDrager(e) && leger.soorten[e.soldaat.sleutel].vast)) {
            ui.toonMelding('These walls are too high for ladders. Bring a siege tower.', { soort: 'leger' });
            return;
          }
          const { n: gezet, kregen } = bevelen.voer({ soort: 'ladder', wie: bevelen.nrs(groep.filter(isDrager)), vak: muurVak });
          if (gezet) {
            staat.doel = { x: muurVak % kaart.breedte, y: Math.floor(muurVak / kaart.breedte), duur: 900, tot: performance.now() + 900 };
            meldSiege(kregen, 'wall');
          } else {
            ui.toonMelding('Your ladder bearer cannot reach that wall.', { soort: 'leger' });
          }
          return;
        }
        if (draagt && !groep.some((e) => !isDrager(e))) {
          ui.toonMelding(strijd.isVanTegen(vanRood.vak, mijnTeam) && !strijd.isRodeMuurZonderLadder(vanRood.vak, mijnTeam) ? 'Tap a plain piece of wall without a ladder: the tower or ladder fits there.' : 'There is already a ladder there.', { soort: 'leger' });
          return;
        }
        if (leger.heeftTrap(vanRood.x, vanRood.y) && groep.some((e) => !isRam(e) && !isDrager(e))) {
          const rammen = groep.filter(isRam);
          if (rammen.length) {
            const { n: beukt, kregen } = bevelen.voer({ soort: 'valBouwAan', wie: bevelen.nrs(rammen), vak: vanRood.vak });
            if (beukt) meldSiege(kregen, beschrijfTegel(kaart, vanRood.x, vanRood.y));
          }
          const opWeg = bevelen.voer({ soort: 'stuur', wie: bevelen.nrs(groep.filter((e) => !isRam(e) && !isDrager(e))), x: vanRood.x, y: vanRood.y, opMuur: true, formatie: leger.formatie() });
          if (opWeg) {
            geluid.speel('order_attack');
            geluid.speel('ladder_climb', { wacht: 300 });
            staat.doel = { x: vanRood.x, y: vanRood.y, duur: 900, tot: performance.now() + 900, hoogte: hoogteOp(vanRood.vak) };
            return;
          }
        }
      }
      // Een bouwwerk van rood aangetikt: je gekozen soldaten vallen het aan.
      if (vanRood && leger.aantalGekozen()) {
        const { n: beukt, kregen } = bevelen.voer({ soort: 'valBouwAan', wie: bevelen.nrs(leger.gekozen()), vak: vanRood.vak });
        if (beukt) {
          staat.doel = { x: vanRood.x, y: vanRood.y, duur: 900, tot: performance.now() + 900, aanval: true };
          geluid.speel('order_attack');
          meldSiege(kregen, beschrijfTegel(kaart, vanRood.x, vanRood.y));
        } else {
          ui.toonMelding('Your soldiers cannot reach that. Break through the red gate or wall first.', { soort: 'leger' });
        }
        return;
      }
      if (vanRood) {
        const leven = strijd.levenOp(vanRood.vak);
        staat.gekozen = { x: vanRood.x, y: vanRood.y };
        ui.toonTegel(`Tile ${vanRood.x}, ${vanRood.y}: red ${beschrijfTegel(kaart, vanRood.x, vanRood.y)}, health ${leven.leven} of ${leven.max}`);
        return;
      }
      // Een ingenieur gekozen en Ballista aan: de tik is het stuk muur of de toren voor de ballista.
      if (ballistaModus && leger.aantalGekozen()) {
        const m = muurOnder(wereld.x, wereld.y) || (leger.isMuur(x, y) ? { x, y } : null);
        if (!m) { geluid.speel('ui_denied'); ui.toonMelding(BOUWMELDING_MUUR, { soort: 'leger' }); return; }
        if (ballistaPlek && ballistaPlek.x === m.x && ballistaPlek.y === m.y) {
          if (ballistaPlek.ok) bouwBallistaHier();
          else { geluid.speel('ui_denied'); ui.toonMelding(BOUWMELDING_MUUR, { soort: 'leger' }); }
          return;
        }
        zetBallistaPlek(m.x, m.y);
        return;
      }
      // 0.205.0 Moat Digger: de tik is het begin of het eind van de gracht.
      if (grachtModus && leger.aantalGekozen()) { grachtTik(x, y); return; }
      // Mortar (0.182.0): de tik is de plek op de grond.
      if (mortierModus && leger.aantalGekozen()) {
        if (!binnenKaart(kaart, x, y)) return;
        if (mortierPlek && mortierPlek.x === x && mortierPlek.y === y) {
          if (mortierPlek.ok) bouwMortierHier();
          else { geluid.speel('ui_denied'); ui.toonMelding(MORTIERMELDING, { soort: 'leger' }); }
          return;
        }
        zetMortierPlek(x, y);
        return;
      }
      // Een ingenieur gekozen en de knop Trebuchet aan: de tik is de plek voor de trebuchet.
      if (trebuchetModus && leger.aantalGekozen()) {
        if (!binnenKaart(kaart, x, y)) return;
        // Eerste tik: een voorbeeld met de bereikring. Dezelfde plek nog eens aantikken (of de knop Build here) bouwt.
        if (trebuchetPlek && trebuchetPlek.x === x && trebuchetPlek.y === y) {
          if (trebuchetPlek.ok) bouwTrebuchetHier();
          else { geluid.speel('ui_denied'); ui.toonMelding('A trebuchet needs a free, open spot on the ground.', { soort: 'leger' }); }
          return;
        }
        zetTrebuchetPlek(x, y);
        return;
      }
      // Zijn er soldaten gekozen en tik je je eigen muur aan, dan gaan ze erop.
      // Met het oog aan (muren doorzichtig) telt de grond: alleen een tik op de muur zelf zet ze erop.
      const grondEerst = tekenaar.doorzicht() && !leger.isMuur(x, y);
      const muur = leger.aantalGekozen() && !grondEerst ? muurOnder(wereld.x, wereld.y) : null;
      if (muur) {
        if (bevelen.voer({ soort: 'stuur', wie: bevelen.nrs(leger.gekozen()), x: muur.x, y: muur.y, opMuur: true, formatie: leger.formatie() })) {
          geluid.speel('order_move');
          geluid.speel('steps_stone', { wacht: 250 });
          staat.doel = { x: muur.x, y: muur.y, duur: 900, tot: performance.now() + 900, hoogte: hoogteOp(muur.y * kaart.breedte + muur.x) };
        } else if (!leger.heeftTrap(muur.x, muur.y)) {
          ui.toonMelding('Your soldiers cannot get onto this wall yet. They can only climb up through an open gate: build a gate in this wall, or open it.', { soort: 'leger' });
        } else {
          ui.toonMelding('Your soldiers cannot get there.', { soort: 'leger' });
        }
        return;
      }
      // Zijn er soldaten gekozen, dan stuur je ze naar deze tegel.
      if (leger.aantalGekozen()) {
        if (!binnenKaart(kaart, x, y)) return;
        if (bevelen.voer({ soort: 'stuur', wie: bevelen.nrs(leger.gekozen()), x, y, formatie: leger.formatie() })) { staat.doel = { x, y, duur: 900, tot: performance.now() + 900 }; geluid.speel('order_move'); geluid.speel('steps_grass', { wacht: 250 }); }
        else ui.toonMelding(leger.gekozenHoog() ? 'The siege tower is taller than the gate and cannot pass through it.' : 'Your soldiers cannot get there.', { soort: 'leger' });
        return;
      }
      // Je eigen poort aantikken (geen soldaten gekozen): dicht of open
      const poort = poortOnder(x, y, wereld);
      if (poort && proloog && !proloog.mag('poort')) return;   // overdag in de tutorial geen poorten open of dicht
      if (poort) {
        if (wegvinder.poortenOpen()) { ui.toonMelding('The gate is jammed open. It cannot be closed now.', { soort: 'leger' }); return; }
        const nuDicht = !wegvinder.isPoortDicht(poort[0]);
        bevelen.voer({ soort: 'poort', vakken: [...poort], dicht: nuDicht });
        geluid.speel(nuDicht ? 'gate_close' : 'gate_open', { x: poort[0] % kaart.breedte + 0.5, y: Math.floor(poort[0] / kaart.breedte) + 0.5 });
        ui.toonMelding(nuDicht ? 'Gate closed. Nobody can pass, not even your own men.' : 'Gate open. Your men can pass, the enemy cannot.', { soort: 'leger' });
        return;
      }
      if (binnenKaart(kaart, x, y)) {
        staat.gekozen = { x, y };
        let bezig = economie.beschrijf(y * kaart.breedte + x);
        const gebouw = bouwer.werkOp(x, y);
        if (gebouw && gebouw.woont) bezig = `room for ${gebouw.woont} peasants`;
        if (kaart.object[y * kaart.breedte + x] === OBJECT.VISSERSHUT) { const v = visserij.beschrijf(y * kaart.breedte + x); if (v) bezig = (bezig ? `${bezig}. ` : '') + v.replace(/\.$/, ''); }
        // Is het beschadigd, dan zie je hoeveel het nog kan hebben.
        const leven = strijd.levenOp(y * kaart.breedte + x);
        const heel = leven && leven.leven < leven.max ? `, health ${leven.leven} of ${leven.max}` : '';
        ui.toonTegel(`Tile ${x}, ${y}: ${beschrijfTegel(kaart, x, y)}` + (bezig ? `, ${bezig}` : '') + heel);
      } else {
        staat.gekozen = null;
        ui.toonTegel('');
      }
    },
    // Twee keer tikken op een soldaat kiest alle soldaten van die soort
    // die in beeld zijn.
    // Is het geen soldaat, dan is het gewoon nog een tik.
    dubbeltik: (sx, sy) => {
      if (meting.isBezig()) return;
      const wereld = camera.schermNaarWereld(sx, sy);
      const soldaat = bouw.sleutel || ui.bouwMenuOpen() ? null : leger.vind(wereld.x, wereld.y, 8 / camera.zoom);
      if (!soldaat) {
        acties.tik(sx, sy);
        return;
      }
      kaderAan = false;
      leger.kies(leger.soldaten().filter((e) => e.soldaat.sleutel === soldaat.soldaat.sleutel && inBeeld(e)));
    },
    // Met de knop Kader aan trek je met één vinger een kader om je soldaten.
    kaderActief: () => kaderAan && !bouw.sleutel && !ui.bouwMenuOpen() && !meting.isBezig(),
    kaderBeweeg: (x1, y1, x2, y2) => {
      staat.kader = { x1, y1, x2, y2 };
    },
    kaderKlaar: (x1, y1, x2, y2) => {
      staat.kader = null;
      kaderAan = false;
      const links = Math.min(x1, x2);
      const rechts = Math.max(x1, x2);
      const boven = Math.min(y1, y2);
      const onder = Math.max(y1, y2);
      leger.kiesKader(leger.soldaten().filter((e) => {
        const p = opScherm(e);
        return p.x >= links && p.x <= rechts && p.y >= boven && p.y <= onder;
      }));
      if (legerLes) legerLes.naKader();
    },
    kaderWeg: () => {
      staat.kader = null;
    },
  };
  const aanraak = koppelInvoer(canvas, acties);
  ui.opNaarStart(naarStart);

  // De testfiguren en de knoppen van de prestatietest.
  eenheden.zetAantal(aantal(), false);
  ui.zetAantalKnop(aantal());
  ui.opAantal(() => {
    keuze = (keuze + 1) % CONFIG.proef.aantallen.length;
    eenheden.zetAantal(aantal(), false);
    ui.zetAantalKnop(aantal());
  });
  ui.opMeting(() => {
    stopBouw();
    meting.start(Math.max(CONFIG.proef.aantalMeting, aantal()), aantal());
  });

  // De spellus: rekenen op vaste stappen, tekenen zo vaak als het kan.
  // Elke halve seconde werken we de cijfers in beeld bij.
  const teller = { beelden: 0, tijd: 0, tekenTijd: 0, stappen: 0, rekenTijd: 0 };
  let totBewaren = 0;
  const menuPaneel = document.getElementById('instellingen');   // het menu achter het tandwiel zet het spel stil
  let totStrijd = 0;
  let spelStap = null;   // 0.171.0: voor de lockstepproef (tests/lockstep171.mjs)
  maakSpellus({
    stappenPerSeconde: CONFIG.spel.stappenPerSeconde,
    stap: spelStap = (dt) => {
      // Stilstaan zonder trillen: de tekenaar tekent tussen de vorige en de huidige plek in; zonder rekenstap
      // zou hij blijven heen en weer springen. Dus de vorige plek gelijk aan de huidige.
      const stilzetten = () => { for (const e of eenheden.lijst) { e.vorigeX = e.x; e.vorigeY = e.y; } };
      // Online (0.182.0) staat het spel nooit stil voor een menu: de ander speelt door, dus beide telefoons moeten dezelfde stappen rekenen.
      if (strijd.uitslag() || (!bevelen.isOnline() && !inhalen && (titelOpen || beeldOpen || !menuPaneel.hidden))) { stilzetten(); return; }
      if (inhalen && bevelen.stap() >= inhalen.tot) { stilzetten(); return; }   // 0.186.0: niet verder dan de ander tijdens het inhalen   // gewonnen of verloren, beginscherm of menu open: alles staat stil
      // Proloog: zolang er een kaartje openstaat (Bartholt of een gesprek) lopen de klokken van de tutorial niet.
      // Overdag leeft het dorp gewoon door; bij avond en nacht staat alles stil, ook het leger van Ottger.
      // Level 10: zolang er een gesprek openstaat (de grote aanval, het slot) staat alles stil.
      if (!proloog && gids && gids.kaartOpen()) { stilzetten(); return; }
      const leest = proloog && gids.kaartOpen();
      if (leest && proloog.fase() !== 'bouw') { stilzetten(); return; }
      if (!bevelen.voorStap()) { stilzetten(); return; }   // 0.182.0: bevelen voor deze stap (naspelen, van het net); online wachten tot de ander er is
      eenheden.stap(dt);
      economieS.stap();
      legerS.stap();
      if (bond) { bond.economie.stap(); bond.leger.stap(); }
      // Havenles: zolang Bartholt de haven uitlegt, staat de oorlog stil (geen klok in een les).
      if (!lesLoopt()) strijd.stap();
      if (ijs && !lesLoopt()) ijs.stap(dt);
      haven.stap(dt);
      visserij.stap(dt);
      havenTik += dt;
      if (havenTik >= 1) { havenTik = 0; haven.zoek(); visserij.zoek(); if (handelVak >= 0) verversHandel(); }
      if (legerLes) {
        legerLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
        if (legerLes.actief()) { ui.beperkKnoppen(legerLes.mag); ui.beperkBouw(null); if (kazerneVak >= 0) sluitKazerne(); }
      }
      if (bouwLes) {
        bouwLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
        if (bouwLes.actief()) ui.beperkBouw(bouwLes.bouwSleutel());
      }
      if (heldenLes) {
        heldenLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
        if (heldenLes.actief()) ui.beperkBouw(heldenLes.bouwSleutel());
      }
      if (handelLes) handelLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
      if (havenLes) havenLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
      if (visLes) visLes.stap(dt, !beeldOpen && document.getElementById('missie').hidden && document.getElementById('verhaalbeeld').hidden && document.getElementById('verhaal').hidden);
      poortwacht.stap();
      if (!lesLoopt()) verhaal.stap(dt, verhaalStand);   // havenles: ook de berichten wachten
      if (proloog) { if (!leest) proloog.stap(dt); gids.stap(dt); figuranten.stap(dt, proloog.fase()); ui.beperkBouw(proloog.bouwSleutel()); ui.beperkKnoppen(proloog.mag); if (kazerneVak >= 0 && !proloog.mag('kazerne')) sluitKazerne(); }   // opleidles klaar: het kazernepaneel dicht
      if (doel && !lesLoopt()) doel.stap(dt);   // havenles: de golven wachten
      if (hulp) hulp.stap(dt);
      if (zeeleven) zeeleven.stap(dt);
      if (heerRoep) heerRoep.stap(dt);
      if (hinderlaag && !strijd.uitslag()) hinderlaag.stap(dt);
      if (reserve) reserve.stap(dt);
      if (storm && !lesLoopt() && !strijd.uitslag()) storm.stap(dt);
      if (valken && !lesLoopt() && !strijd.uitslag()) valken.stap(dt);
      if (sporen) sporen.stap(dt);
      if (sluipers) sluipers.stap(dt);
      slachting.stap(dt);
      bevelen.naStap();   // telt de stap en deelt online de vingerafdruk
    },
    teken: (tussenstand) => tekenaar.teken(staat, tussenstand),
    meld: {
      stap: (rekenMs) => {
        teller.stappen++;
        teller.rekenTijd += rekenMs;
        meting.stapGedaan(rekenMs);
      },
      beeld: (verstreken, tekenMs) => {
        meting.beeld(verstreken, tekenMs);
        teller.beelden++;
        teller.tijd += verstreken;
        teller.tekenTijd += tekenMs;
        if (teller.tijd < 500) return;
        ui.toonBeelden(Math.round((teller.beelden * 1000) / teller.tijd));
        ui.toonProef({
          aantal: eenheden.aantalRidders(),
          wachtend: eenheden.aantalWachtend(),
          tekenMs: teller.tekenTijd / teller.beelden,
          rekenMs: teller.stappen ? teller.rekenTijd / teller.stappen : 0,
        });
        teller.beelden = teller.tijd = teller.tekenTijd = teller.stappen = teller.rekenTijd = 0;
        // Om de seconde de cijfers van de rode heer verversen (reserve, voorraad).
        if (++totStrijd >= 2) {
          totStrijd = 0;
          naStrijd();
        }
        // Om de tien seconden bewaren, zodat ook de klok van de aanvallen klopt.
        if (++totBewaren >= 20) {
          totBewaren = 0;
          bewaar();
        }
        // Soldaten lopen door: wat net nog kon, kan nu misschien niet meer.
        if (bouw.sleutel && bouw.begin) toonBouw();
      },
    },
  });

  // Handig bij het zoeken naar fouten.
  // Valhekken: jouw poort is open tenzij je hem dichtdeed; een poort van rood gaat open als er een rode
  // soldaat vlak bij is (zo zie je ze erdoor komen).
  tekenaar.zetHekDoel((i) => {
    if (kaart.eigenaar[i] === 1) return wegvinder.isPoortDicht(i) ? 0 : 1;
    const x = (i % kaart.breedte) + 0.5;
    const y = Math.floor(i / kaart.breedte) + 0.5;
    return eenheden.lijst.some((e) => e.team === 1 && !e.dood && Math.abs(e.x - x) < 1.8 && Math.abs(e.y - y) < 1.8) ? 1 : 0;
  });
  window.spel = { aanraak, get netwerk() { return netwerk; }, get duelStijl() { return duelStijl; }, bond, economieS, bouwerS, legerS, mijnEigenaar, gastKant, bevelen, zetOnline, vingerafdruk: () => vingerafdruk({ eenheden, kaart, economieen: bond ? [economieS, bond.economie] : [economieS] }), stapVoorTest: (n = 1) => { const dt = 1 / CONFIG.spel.stappenPerSeconde; for (let i = 0; i < n; i++) spelStap(dt); }, mag, gilde, hulp, heerRoep, heldenLes, bouwLes, legerLes, zeeleven, haven, havenLes, visserij, visLes, handelLes, gids, hinderlaag, reserve, sluipers, veld, rood, regels, modus, missies, CONFIG, kaart, camera, staat, tekenaar, wegvinder, eenheden, meting, bouwer, bouwwerken, bouw, opslag, economie, leger, strijd, ui, proloog, doel, figuranten, slachting, poortwacht, assets, landschap: landschapProfiel, geluid,
    // voor tests: Hugo's tunnel kiezen zonder op het scherm te zoeken (0.175.0)
    tunnelTikVoorTest: (x, y) => { if (tunnelKeuze) tunnelTik(x, y); return !!tunnelKeuze; },
    // voor tests: welk bouwwerk ligt onder een punt op het scherm
    tikDoel: (sx, sy) => { const w = camera.schermNaarWereld(sx, sy); return { rood: roodOnder(w.x, w.y), muur: muurOnder(w.x, w.y), grond: grondOnder(w.x, w.y) }; } };

  // Het laadscherm (0.149.0): ook de hele kaart voor het uitzoomen vast klaarzetten en een paar beelden
  // laten tekenen (dan zijn de poppetjes gemaakt). Pas dan mag de knop komen.
  const kaartKlaar = tekenaar.maakOverzichtKlaar();
  if (meldGeladen) {
    await kaartKlaar;
    await new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); setTimeout(ok, 500); });
    meldGeladen();
  }
}

// Op de iPhone mag er na het herladen pas geluid komen na een tik. Zeg dat op het laadscherm.
function toonMuziekTip() {
  const scherm = document.getElementById('verhaalbeeld');
  setTimeout(() => {
    if (!scherm || scherm.hidden || !geluid.muziekAan() || geluid.stand().ctx === 'running') return;
    const tip = document.createElement('div');
    tip.id = 'verhaalbeeld-muziek';
    tip.textContent = 'Tap anywhere for music';
    scherm.appendChild(tip);
    window.addEventListener('pointerdown', () => tip.remove(), { once: true, capture: true });
  }, 700);
}

// Zorgt dat het spel ook zonder internet start (zie sw.js) en dat je na
// een nieuwe stap vanzelf de nieuwste versie krijgt.
function registreerOffline(ui) {
  try {
    koppelOffline(ui);
  } catch (fout) {
    /* Op sommige plekken (een ingesloten voorbeeld) mag dit niet. Het spel werkt dan gewoon, alleen niet offline. */
  }
}

function koppelOffline(ui) {
  if (!('serviceWorker' in navigator)) return;
  const hadAlEen = !!navigator.serviceWorker.controller;
  let herladen = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadAlEen || herladen) return;
    herladen = true;
    window.location.reload();   // er staat een nieuwe versie klaar
  });
  navigator.serviceWorker
    .register('./sw.js')
    .then((registratie) => {
      // Elke keer dat je de app weer opent: kijken of er iets nieuws is.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registratie.update().catch(() => {});
      });
    })
    .catch(() => {
      /* zonder https werkt dit niet; het spel zelf werkt dan wel */
    });
  navigator.serviceWorker.ready.then(() => ui.zetOfflineKlaar()).catch(() => {});
}

start();
