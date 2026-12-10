// MODUS: vrij spel of een missie van de campagne.
//
// De gekozen modus staat in het geheugen van de browser (los van de
// bewaarde stand van het spel). Kies je een andere modus, dan laadt de
// pagina opnieuw: zo begint alles schoon met de regels van die modus.
// Elke modus heeft zijn eigen bewaarde stand, zodat je tussen missies kunt
// wisselen zonder iets kwijt te raken. Vrij spel op Normaal gebruikt de
// bewaarde stand van vóór stap 17.

import { kamerCodeOk } from './netwerk.js';

const MODUS = 'burcht-banier.modus';
const VOORTGANG = 'burcht-banier.campagne';
export const STANDARD = 'burcht-banier.standard';             // het bewaarde Standard-spel (0.154.0)
export const STANDARD_MODUS = 'burcht-banier.standardModus';  // bij welk slagveld en welke moeilijkheid dat spel hoort
export const ENDLESS = 'burcht-banier.endless';               // het bewaarde Endless-spel (0.161.0)
export const ENDLESS_MODUS = 'burcht-banier.endlessModus';    // bij welk slagveld dat spel hoort
const ENDLESS_RECORD = 'burcht-banier.endlessRecord';          // { slagveld: hoogste aantal verslagen golven }
export function endlessRecords() {
  try { const r = JSON.parse(window.localStorage.getItem(ENDLESS_RECORD) || '{}'); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; } catch (fout) { return {}; }
}
// Zet een nieuw record als het hoger is. Geeft terug of het een nieuw record was.
export function endlessRecordZet(veld, golven) {
  const r = endlessRecords();
  if (!(golven > (r[veld] || 0))) return false;
  try { window.localStorage.setItem(ENDLESS_RECORD, JSON.stringify({ ...r, [veld]: golven })); } catch (fout) { return false; }
  return true;
}
const VELDEN_GEWONNEN = 'burcht-banier.veldenGewonnen';     // slagvelden die je in Standard hebt gewonnen (0.156.0)
export function veldenGewonnen() {
  try { const l = JSON.parse(window.localStorage.getItem(VELDEN_GEWONNEN) || '[]'); return Array.isArray(l) ? l : []; } catch (fout) { return []; }
}
export function veldGewonnen(id) {
  const l = veldenGewonnen();
  if (l.includes(id)) return false;
  try { window.localStorage.setItem(VELDEN_GEWONNEN, JSON.stringify([...l, id])); } catch (fout) { /* dan niet bewaard */ }
  return true;
}
// Is dit slagveld nog dicht? Campagnekaarten: tot je dat level wint. Eigen velden: één voor één (reeks),
// tot je het vorige in de reeks hebt gewonnen.
export function veldDicht(v, slagvelden, gewonnenLevels) {
  if (v.level != null) return !gewonnenLevels.includes(v.level);
  if (!v.reeks || v.reeks <= 1) return false;
  const vorig = slagvelden.find((w) => w.reeks === v.reeks - 1);
  return !!vorig && !veldenGewonnen().includes(vorig.id);
}

export async function laadMissies() {
  const antwoord = await fetch('data/missies.json');
  if (!antwoord.ok) throw new Error('Kon data/missies.json niet laden.');
  const m = await antwoord.json();
  for (const [sleutel, p] of Object.entries(m.profielen)) {
    if (!p.naam) throw new Error(`missies.json: profiel ${sleutel} mist een naam`);
  }
  for (const v of m.vrij) if (!m.profielen[v.profiel]) throw new Error(`missies.json: vrij spel verwijst naar onbekend profiel ${v.profiel}`);
  const ca = await fetch('data/campagne.json');
  if (!ca.ok) throw new Error('Kon data/campagne.json niet laden.');
  const cj = await ca.json();
  m.campagne = cj.levels;
  m.figuren = cj.figuren || {};
  m.berichtenAltijd = cj.berichtenAltijd || [];
  m.eersteBericht = cj.eersteBericht || null;   // Bartholts raad over de eerste gebouwen, als eerste bericht in elk level (niet de proloog)
  for (const c of m.campagne) if (!m.profielen[c.profiel]) throw new Error(`campagne.json: level ${c.id} verwijst naar onbekend profiel ${c.profiel}`);
  // De weg en de brug op het schilderij van de levelkaart.
  const lk = await fetch('data/levelkaart.json');
  if (!lk.ok) throw new Error('Kon data/levelkaart.json niet laden.');
  m.levelkaart = await lk.json();
  // De slagvelden van Modes > Standard (0.154.0).
  const sv = await fetch('data/slagvelden.json');
  if (!sv.ok) throw new Error('Kon data/slagvelden.json niet laden.');
  const svData = await sv.json();
  m.slagvelden = svData.slagvelden;
  m.slagveldBot = svData.bot || {};   // 0.157.0: de bot van Standard per moeilijkheid
  // De tegenstanders van Standard (0.158.0): de helden, elk met een eigen stijl.
  const tg = await fetch('data/tegenstanders.json');
  if (!tg.ok) throw new Error('Kon data/tegenstanders.json niet laden.');
  m.tegenstanders = (await tg.json()).tegenstanders;
  // Endless (0.161.0): hoe de golven groeien.
  const en = await fetch('data/endless.json');
  if (!en.ok) throw new Error('Kon data/endless.json niet laden.');
  m.endless = await en.json();
  const ba = await fetch('data/battle.json');   // 0.174.0: Battle, asynchroon (js/battle.js)
  if (!ba.ok) throw new Error('Kon data/battle.json niet laden.');
  m.battle = await ba.json();
  return m;
}

// Is dit level open? De proloog altijd; elk volgend level pas als het vorige gewonnen is
// (level 1 dus pas na de proloog).
export const isOpen = (c, gewonnen) => c.id <= 0 || gewonnen.includes(c.id - 1);
// Wat er staat als een level nog dicht is.
export const eerstWinnen = (id) => (id <= 1 ? 'Finish the prologue first.' : `Win level ${id - 1} first.`);

// Wat je in een level mag gebruiken. Elk level heeft een beloning: soldaten en
// gebouwen die je krijgt als je het wint (vaak iets van de heer die je versloeg).
// In level n heb je de beloningen van alle levels ervoor. Wat in geen enkele
// beloning staat, heb je altijd. In vrij spel (levelId null) heb je alles.
export function ontgrendeld(campagne, levelId) {
  if (levelId === null || levelId === undefined) return () => true;
  const ergens = new Set(campagne.flatMap((c) => c.beloning || []));
  const al = new Set(campagne.filter((c) => c.id < levelId).flatMap((c) => c.beloning || []));
  return (sleutel) => !ergens.has(sleutel) || al.has(sleutel);
}

// 0.181.0: buiten de campagne (Standard, Endless, Battle) krijg je een beloning pas als je
// het level dat hem geeft hebt gewonnen (gewonnen: lijst levelnummers, zie voortgang()).
// Wat in geen enkele beloning staat, heb je altijd. Zelfde regel als de Inventory in het profiel.
export function verdiendBuiten(campagne, gewonnen) {
  const levelVan = new Map();
  for (const c of campagne) for (const sl of c.beloning || []) if (!levelVan.has(sl)) levelVan.set(sl, c.id);
  return (sleutel) => !levelVan.has(sleutel) || gewonnen.includes(levelVan.get(sleutel));
}

const lees = (sleutel) => {
  try {
    return JSON.parse(window.localStorage.getItem(sleutel) || 'null');
  } catch (fout) {
    return null;
  }
};
const schrijf = (sleutel, waarde) => {
  try {
    window.localStorage.setItem(sleutel, JSON.stringify(waarde));
    return true;
  } catch (fout) {
    return false;
  }
};

// De huidige modus: { soort: 'vrij', profiel } of { soort: 'campagne', missie }.
// Wat niet klopt wordt vrij spel op Normaal.
export function leesModus(missies) {
  const m = lees(MODUS);
  if (m && m.soort === 'campagne' && missies.campagne.some((c) => c.id === m.missie && c.speelbaar)) return { soort: 'campagne', missie: m.missie };
  if (m && m.soort === 'vrij' && missies.profielen[m.profiel]) {
    // 0.154.0: Standard op een gekozen slagveld; zonder slagveld het oude vrij spel (oude opslag blijft werken).
    if (m.slagveld && (missies.slagvelden || []).some((s) => s.id === m.slagveld)) {
      // 0.182.0: online samen Endless: { kamer, rol, t }. Een oude kamer (ouder dan twee uur) is dood: dan gewoon Endless.
      const on = (m.samen || m.duel) && m.online && kamerCodeOk(m.online.kamer) && (m.online.rol === 'host' || m.online.rol === 'gast') && Date.now() - Number(m.online.t) < 2 * 3600 * 1000 ? { kamer: m.online.kamer, rol: m.online.rol, t: m.online.t, ...(m.online.gezocht ? { gezocht: true } : {}) } : null;
      if (m.endless) return { soort: 'vrij', profiel: m.profiel, slagveld: m.slagveld, endless: true, ...(m.samen ? { samen: true } : {}), ...(on ? { online: on } : {}) };
      // E2: online duel: twee spelers, elk een burcht, geen bot.
      if (m.duel && on) return { soort: 'vrij', profiel: 'normaal', slagveld: m.slagveld, duel: true, online: on };
      // 0.174.0: Battle: je eigen kasteel bouwen (bouw) of het kasteel van een ander aanvallen (aanval, met de code van het kasteel).
      if (m.battle === 'bouw') return { soort: 'vrij', profiel: 'normaal', slagveld: m.slagveld, battle: 'bouw' };
      if (m.battle === 'aanval' && typeof m.doel === 'string') return { soort: 'vrij', profiel: 'normaal', slagveld: m.slagveld, battle: 'aanval', doel: m.doel };   // 0.161.0: Endless, zonder tegenstander
      const tegen = (missies.tegenstanders || []).some((t) => t.id === m.tegenstander) ? m.tegenstander : missies.tegenstanders[0].id;
      return { soort: 'vrij', profiel: m.profiel, slagveld: m.slagveld, tegenstander: tegen };
    }
    return { soort: 'vrij', profiel: m.profiel };
  }
  return { soort: 'vrij', profiel: 'normaal' };
}

export const zetModus = (modus) => schrijf(MODUS, modus);

// Welke missies je hebt gewonnen: een lijst nummers.
export function voortgang() {
  const v = lees(VOORTGANG);
  return v && Array.isArray(v.klaar) ? v.klaar.filter(Number.isInteger) : [];
}

export function missieGewonnen(id) {
  const klaar = new Set(voortgang());
  klaar.add(id);
  schrijf(VOORTGANG, { klaar: [...klaar] });
}

// Waar de bewaarde stand van deze modus staat.
export function opslagSleutel(modus) {
  if (modus.soort === 'campagne') return `burcht-banier.missie.${modus.missie}`;
  if (modus.battle) return modus.battle === 'bouw' ? 'burcht-banier.battle.bouw' : 'burcht-banier.battle.aanval';   // 0.174.0
  if (modus.samen) return 'burcht-banier.samen';   // 0.177.0: samen Endless heeft een eigen plek
  if (modus.endless) return ENDLESS;   // Endless heeft ook één bewaard spel
  if (modus.slagveld) return STANDARD;   // Standard heeft één bewaard spel; een nieuw potje begint schoon
  return modus.profiel === 'normaal' ? 'burcht-banier.kasteel.1' : `burcht-banier.vrij.${modus.profiel}`;
}

export function profielVan(missies, modus) {
  if (modus.soort === 'campagne') return missies.profielen[missies.campagne.find((c) => c.id === modus.missie).profiel];
  return missies.profielen[modus.profiel];
}

// De regels van het profiel over economie.json heen leggen. Alleen de
// onderdelen die het profiel noemt veranderen.
//
// rood (stap 32, uit campagne.json per level) komt daar nog overheen:
//   sterkte       procent: doel van zijn reserve, leven van zijn burcht, goud uit zijn burcht
//   eersteAanval  seconden tot zijn eerste aanval
//   tempo         procent: 150 = anderhalf keer zo vaak aanvallen
//   begin         grondstoffen van rood bij de start, bijvoorbeeld { goud: 150 }
//   doelBegin, doelPerAanval, doelMax: hoe groot zijn aanvallen zijn (gewichten, ridder = 1); komt na sterkte
//   leger, extra_soorten, rammenVanaf, wachters: zoals in een profiel
//   aanval        veldheer: niveau (1 tot 5), max, stijgElke, flank en meer, zie js/veldheer.js
//   legerMax      hoeveel soldaten jij in dit level hoogstens mag hebben (en ook: legerPerKazerne in economie.json, 40 per kazerne)
//   koning.leven  procent van het leven van de rode koning
export function pasProfielToe(regels, profiel, rood = null) {
  regels.heer = { ...regels.heer, ...(profiel.heer || {}) };
  if (profiel.heer && profiel.heer.begin) regels.heer.begin = { ...regels.heer.begin, ...profiel.heer.begin };
  if (profiel.heer && profiel.heer.extra_soorten) regels.heer.extra_soorten = { ...profiel.heer.extra_soorten };
  if (profiel.heer && profiel.heer.leger) regels.heer.leger = { ...profiel.heer.leger };
  regels.strijd = { ...regels.strijd, ...(profiel.strijd || {}) };
  for (const [k, n] of Object.entries(profiel.begin || {})) {
    if (regels.grondstoffen[k] && Number.isFinite(n)) regels.grondstoffen[k] = { ...regels.grondstoffen[k], begin: n };
  }
  if (rood) pasRoodToe(regels, rood);
}

function pasRoodToe(regels, rood) {
  const h = regels.heer;
  if (Number.isFinite(rood.sterkte)) {
    const f = rood.sterkte / 100;
    h.doelBegin *= f;
    h.doelPerAanval *= f;
    h.doelMax = Math.round(h.doelMax * f);
    h.burchtGoud *= f;
    if (Number.isFinite(regels.strijd.roodBurchtLeven)) regels.strijd.roodBurchtLeven = Math.round(regels.strijd.roodBurchtLeven * f);
    else if (Number.isFinite(regels.strijd.burchtLeven)) regels.strijd.roodBurchtLeven = Math.round(regels.strijd.burchtLeven * f);
  }
  // Muren, torens en poorten van rood: muur in procenten (stap 33, kastelenontwerp).
  if (Number.isFinite(rood.muur)) regels.strijd.roodMuurFactor = rood.muur / 100;
  // hoog: ladders passen niet, alleen een belegeringstoren.
  if (rood.hoog) regels.strijd.roodMuurHoog = true;
  if (Number.isFinite(rood.eersteAanval)) h.eersteAanval = rood.eersteAanval;
  if (rood.zonderKasteel) regels.strijd.zonderRood = true;   // Endless: geen kasteel van rood, zijn burcht telt niet mee (js/endless.js)
  if (rood.geenKoning) regels.strijd.geenRoodKoning = true;   // White Dike: geen rode koning, de golven beslissen (js/golven.js)
  if (rood.geenHerbouw) h.geenHerbouw = true;   // rood herstelt zijn gesneuvelde muren en werken niet (Greyford)
  // begin: extra grondstoffen voor rood bij de start (bijvoorbeeld goud: een groter eerste leger).
  if (rood.begin) h.begin = { ...h.begin, ...rood.begin };
  // rooster: vaste aanvalsklok in plaats van sparen (veldheer, 0.96.0); zie rood.js en veldheer.js.
  if (rood.rooster) h.rooster = { ...rood.rooster };
  // Hoe groot zijn aanvallen zijn, in gewichten van economie.json (een ridder telt 1): absolute waarden.
  for (const veld of ['doelBegin', 'doelPerAanval', 'doelMax']) if (Number.isFinite(rood[veld])) h[veld] = rood[veld];
  if (rood.doelVanaf && Number.isFinite(rood.doelVanaf.aanval) && Number.isFinite(rood.doelVanaf.factor)) h.doelVanaf = { ...rood.doelVanaf };
  if (Number.isFinite(rood.tempo) && rood.tempo > 0) h.tussen = Math.round((h.tussen * 100) / rood.tempo);
  if (rood.leger) h.leger = { ...rood.leger };
  if (rood.extra_soorten) h.extra_soorten = { ...rood.extra_soorten };
  if (Number.isFinite(rood.rammenVanaf)) h.rammenVanaf = rood.rammenVanaf;
  // aanval (veldheer, stap 38): niveau 1 tot 5 en wat het level zelf vastlegt, zie js/veldheer.js.
  if (rood.aanval && typeof rood.aanval === 'object') h.aanval = { ...(h.aanval || {}), ...rood.aanval };
  if (Number.isFinite(rood.wachters)) regels.strijd.wachters = rood.wachters;
  // legerMax: zoveel soldaten kan de speler in dit level hoogstens hebben (standaard economie.json).
  if (Number.isFinite(rood.legerMax) && rood.legerMax > 0) regels.legerMax = Math.round(rood.legerMax);
  // lijfwacht: { soort, aantal }: soldaten die achter de rode heer aan lopen en hem verdedigen.
  if (rood.lijfwacht && rood.lijfwacht.soort) regels.strijd.lijfwacht = { soort: rood.lijfwacht.soort, aantal: Math.max(0, Math.min(6, rood.lijfwacht.aantal | 0)) };
  // garnizoen: { soort: aantal }: soldaten die in het kamp van rood blijven staan en het verdedigen (level 4).
  if (rood.garnizoen && typeof rood.garnizoen === 'object') {
    regels.strijd.garnizoen = {};
    for (const [soort, aantal] of Object.entries(rood.garnizoen)) if (Number.isFinite(aantal) && aantal > 0) regels.strijd.garnizoen[soort] = Math.min(60, Math.round(aantal));
  }
  // ringGarnizoen en muurPosten (level 10, Mournkeep): soldaten per strook tussen de ringen en vaste mannen op de muren (js/strijd.js).
  const leger = (l) => Object.fromEntries(Object.entries(l || {}).filter(([, n]) => Number.isFinite(n) && n > 0).map(([s, n]) => [s, Math.min(120, Math.round(n))]));
  if (Array.isArray(rood.ringGarnizoen)) regels.strijd.ringGarnizoen = rood.ringGarnizoen.filter((b) => b && Number.isFinite(b.van) && Number.isFinite(b.tot)).map((b) => ({ van: b.van, tot: b.tot, bij: b.bij, leger: leger(b.leger) }));
  if (Array.isArray(rood.helden)) regels.strijd.helden = rood.helden.filter((s) => typeof s === 'string').slice(0, 3);   // level 10: Ottgers Beul en Ravenmagiër
  if (Array.isArray(rood.muurPosten)) regels.strijd.muurPosten = rood.muurPosten.filter((p) => p && Number.isFinite(p.ring)).map((p) => ({ ring: p.ring, leger: leger(p.leger) }));
  // slotGarnizoen: { soort: aantal }: soldaten op het erf van het grote kasteel (level 6).
  if (rood.slotGarnizoen && typeof rood.slotGarnizoen === 'object') {
    regels.strijd.slotGarnizoen = {};
    for (const [soort, aantal] of Object.entries(rood.slotGarnizoen)) if (Number.isFinite(aantal) && aantal > 0) regels.strijd.slotGarnizoen[soort] = Math.min(40, Math.round(aantal));
  }
  // vuurGarnizoen: { soort: aantal }: per kampvuur (kaart.kampvuren, level 9) een groepje dat zich warmt en het fort bewaakt.
  if (rood.vuurGarnizoen && typeof rood.vuurGarnizoen === 'object') {
    regels.strijd.vuurGarnizoen = {};
    for (const [soort, aantal] of Object.entries(rood.vuurGarnizoen)) if (Number.isFinite(aantal) && aantal > 0) regels.strijd.vuurGarnizoen[soort] = Math.min(8, Math.round(aantal));
  }
  // ruiterReserve: { aantallen: [per stal], bewaking, bereik }: ruiters in een stal binnen een muur (Greyford) die jagen op slecht bewaakte trebuchets en ingenieurs.
  if (rood.ruiterReserve && Array.isArray(rood.ruiterReserve.aantallen)) {
    regels.strijd.ruiterReserve = {
      aantallen: rood.ruiterReserve.aantallen.map((n) => Math.max(0, Math.min(20, Math.round(Number(n) || 0)))),
      bewaking: Number.isFinite(rood.ruiterReserve.bewaking) ? rood.ruiterReserve.bewaking : 3,
      bereik: Number.isFinite(rood.ruiterReserve.bereik) ? rood.ruiterReserve.bereik : 45,
    };
  }
  // tegenbatterij: aantal (0 tot 4): zoveel vaste trebuchets van rood, elk met twee ingenieurs, achter de muren van Greyford (kaart.batterijPlekken).
  if (rood.tegenbatterij && Number.isFinite(rood.tegenbatterij.aantal)) regels.strijd.tegenbatterij = Math.max(0, Math.min(4, Math.round(rood.tegenbatterij.aantal)));
  // torens: { ballista: deel, kruisboog: deel }: welk deel van de rode torens een ballista of een kruisboogschutter krijgt (0 tot 1).
  if (rood.torens && typeof rood.torens === 'object') {
    regels.strijd.torens = {
      ballista: Math.max(0, Math.min(1, Number(rood.torens.ballista) || 0)),
      kruisboog: Math.max(0, Math.min(1, Number(rood.torens.kruisboog) || 0)),
      bereik: Number.isFinite(rood.torens.bereik) ? Math.max(2, Math.min(12, rood.torens.bereik)) : undefined,
      schade: Number.isFinite(rood.torens.schade) ? Math.max(0.1, Math.min(2, rood.torens.schade)) : undefined,
    };
  }
  // postGarnizoen: { soort: aantal }: soldaten in elke buitenpost van rood (level 6, ontwerp.posten).
  if (rood.postGarnizoen && typeof rood.postGarnizoen === 'object') {
    regels.strijd.postGarnizoen = {};
    for (const [soort, aantal] of Object.entries(rood.postGarnizoen)) if (Number.isFinite(aantal) && aantal > 0) regels.strijd.postGarnizoen[soort] = Math.min(30, Math.round(aantal));
  }
  if (rood.koning && Number.isFinite(rood.koning.leven)) regels.strijd.roodKoningLeven = rood.koning.leven / 100;
  // schiet: { bereik, schade, slagTijd } maakt van de rode koning een schutter.
  if (rood.koning && rood.koning.schiet) regels.strijd.roodKoningSchiet = { ...rood.koning.schiet };
}
