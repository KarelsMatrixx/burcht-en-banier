// ASSETS: levert voor elke naam (bijvoorbeeld "object.boom") een plaatje.
//
// Welke plaatjes er zijn en hoe ze eruitzien staat in data/assets.json.
// Zolang er geen sprite is ingevuld, tekent kunst.js het plaatje met code.
// Vul je bij "sprite" een bestandsnaam in en staat dat bestand in
// assets/sprites/, dan gebruikt het spel dat plaatje. De rest van de code
// merkt geen verschil.
//
// Ankerpunt: bij grond, bomen, rotsen en kasteeldelen de ONDERSTE punt van
// de tegelruit; bij soldaten de plek van de voeten.

import {
  tekenGrond, tekenBoom, tekenRots, tekenRidder, tekenBoogschutter, tekenRam, tekenLadderdrager, tekenKatapult, tekenBelegeringstoren,
  tekenMuur, tekenToren, tekenWachttoren, tekenMoordgatentoren, tekenPoort, tekenBurcht,
  tekenHuis, tekenTent, tekenVlaggen, tekenHooiberg, tekenPut, tekenVaten,
  tekenWerker, tekenHouthakker, tekenSteengroeve, tekenBoomgaard, tekenTarweveld, tekenBakkerij, tekenKopermijn, tekenMijngang, tekenJagerstent, tekenKampvuur, tekenKraan, tekenHamervlag, tekenSteiger, tekenWerkbank, tekenHoutstapel, tekenRamgeraamte, tekenKampBurcht, tekenKampVloer, tekenSteenhouwer, tekenCel, tekenKerk, tekenBijlridder, tekenKruisboogschutter, tekenSluipmoordenaar, tekenVlammenwever, tekenMagiertoren, tekenKoning, tekenKazerne, tekenStal, tekenZagerij, tekenPakhuis, tekenBelegeringswerkplaats, tekenGraf, tekenSluis, tekenRaaftoren, tekenValkentoren, tekenValkbeeld, tekenArchieftoren, tekenHaven, tekenSchip, tekenHopveld, tekenKroeg, tekenJarlshal, tekenLanghuis, tekenRunensteen, tekenDijk, tekenErf, tekenVissershut, tekenVisboot,
  tekenWonder, tekenKuil, tekenKraaienpoot, tekenRegenbak, tekenAlarmklok, tekenDak, tekenOphaalbrug, tekenValhek, tekenUitval, tekenBaken
} from './kunst.js';
import { SOLDATEN, teken as tekenNieuw } from './soldaten.js';
import { MACHINES } from './machines.js';
import { SLEUTEL, effectOpPakket } from './legereffect.js';
import { stijlAsset, stijlKlaar, nieuweStijl } from './stijl.js';

const VORMEN = {
  wonder: tekenWonder,
  kuil: tekenKuil, kraaienpoot: tekenKraaienpoot, regenbak: tekenRegenbak, alarmklok: tekenAlarmklok, dak: tekenDak, ophaalbrug: tekenOphaalbrug, valhek: tekenValhek, uitval: tekenUitval, baken: tekenBaken,   // 0.205.0 Fortifications
  grond: tekenGrond,
  boom: tekenBoom,
  rots: tekenRots,
  ridder: tekenRidder,
  boogschutter: tekenBoogschutter,
  bijlridder: tekenBijlridder,
  kruisboogschutter: tekenKruisboogschutter,
  sluipmoordenaar: tekenSluipmoordenaar,
  vlammenwever: tekenVlammenwever,
  magiertoren: tekenMagiertoren,
  koning: tekenKoning,
  ram: tekenRam,
  ladderdrager: tekenLadderdrager,
  katapult: tekenKatapult,
  belegeringstoren: tekenBelegeringstoren,
  muur: tekenMuur,
  toren: tekenToren,
  wachttoren: tekenWachttoren,
  moordgatentoren: tekenMoordgatentoren,
  poort: tekenPoort,
  burcht: tekenBurcht,
  huis: tekenHuis,
  tent: tekenTent,
  vlaggen: tekenVlaggen,
  hooiberg: tekenHooiberg,
  put: tekenPut,
  vaten: tekenVaten,
  werker: tekenWerker,
  houthakker: tekenHouthakker,
  steengroeve: tekenSteengroeve,
  boomgaard: tekenBoomgaard,
  tarweveld: tekenTarweveld,
  bakkerij: tekenBakkerij,
  zagerij: tekenZagerij,
  pakhuis: tekenPakhuis,
  kopermijn: tekenKopermijn,
  mijngang: tekenMijngang,
  jagerstent: tekenJagerstent,
  kampvuur: tekenKampvuur,
  kraan: tekenKraan,
  hamervlag: tekenHamervlag,
  steiger: tekenSteiger,
  werkbank: tekenWerkbank,
  houtstapel: tekenHoutstapel,
  ramgeraamte: tekenRamgeraamte,
  graf: tekenGraf,
  sluis: tekenSluis,
  haven: tekenHaven,
  schip: tekenSchip,
  vissershut: tekenVissershut,
  visboot: tekenVisboot,
  hopveld: tekenHopveld,
  kroeg: tekenKroeg,
  jarlshal: tekenJarlshal,
  langhuis: tekenLanghuis,
  runensteen: tekenRunensteen,
  dijk: tekenDijk,
  erf: tekenErf,
  raaftoren: tekenRaaftoren,
  valkentoren: tekenValkentoren,
  valkbeeld: tekenValkbeeld,
  archieftoren: tekenArchieftoren,
  kampburcht: tekenKampBurcht,
  kampvloer: tekenKampVloer,
  steenhouwer: tekenSteenhouwer,
  cel: tekenCel,
  kerk: tekenKerk,
  kazerne: tekenKazerne,
  stal: tekenStal,
  belegeringswerkplaats: tekenBelegeringswerkplaats,
};

// Stap 33: soldaten en werkers in de nieuwe stijl (soldaten.js).
for (const vorm of [...Object.keys(SOLDATEN), 'werker']) VORMEN[vorm] = (naam, def) => tekenNieuw(vorm, def, naam);
Object.assign(VORMEN, MACHINES);   // ram, katapult, belegeringstoren met omlijning
// Deze vormen worden pas getekend bij de eerste haal() (0.138.2, canvasgeheugen iPhone).
// 0.173.1: ook de heren en helden ('koning'): vooraf tekenen kostte ruim 30 MB, een potje gebruikt er maar een paar.
const LUI = new Set([...Object.keys(SOLDATEN), 'werker', 'koning', ...Object.keys(MACHINES)]);

// 0.234.0: eerst het 3D-plaatje (js/stijl.js); bestaat dat niet, dan tekent kunst.js het onderdeel.
function tekenOnderdeel(naam, def) {
  let a = stijlAsset(naam, def);
  if (a) a.stijl3d = true;
  else { a = VORMEN[def.vorm](naam, def); if (def.legerEffect) effectOpPakket(a, def.legerEffect); }
  a.spreiding = def.spreiding || 0;
  a.hoogte = def.hoogte || 0;
  return a;
}

async function laadSprite(pad) {
  const plaatje = new Image();
  plaatje.src = pad;
  await plaatje.decode();
  return plaatje;
}

// aanpassing: per naam velden die over assets.json heen gaan (stap 32: de
// rode koning krijgt per level de kleding en het wapen van de heer).
// extra: nieuwe namen als kopie van een bestaande, { naam: { basis, ...velden } }
// (stap 33: het materiaal van het kasteel van rood).
export async function laadAssets(aanpassing = {}, extra = {}) {
  const antwoord = await fetch('data/assets.json');
  if (!antwoord.ok) throw new Error('Kan data/assets.json niet laden');
  const lijst = { ...(await antwoord.json()).assets };
  for (const [naam, { basis, ...velden }] of Object.entries(extra)) {
    if (lijst[basis]) lijst[naam] = { ...lijst[basis], ...velden };
  }

  const tabel = new Map();
  const uitgesteld = new Map();   // naam -> bouw(): nog niet getekend
  const defs = new Map();         // naam -> def (voor herbouw)
  const origineel = new Map();    // naam -> kleur uit assets.json (voor er een legerkleur overheen ging)
  const meldingen = [];

  for (const [naam, basis] of Object.entries(lijst)) {
    // 0.167.0: legerkleur uit de Store (tab Army): alle blauwe eenheden krijgen die kleur.
    // Legendarisch (diamanten): tekenen in de sleutelkleur, daarna het patroon erover (js/legereffect.js).
    const vanLeger = aanpassing.legerKleur && naam.startsWith('eenheid.') && basis.kleur === '#2f5fc4';
    const leger = vanLeger ? (aanpassing.legerEffect ? { kleur: SLEUTEL, legerEffect: aanpassing.legerEffect } : { kleur: aanpassing.legerKleur }) : {};
    const def = { ...basis, ...leger, ...(aanpassing[naam] || {}) };
    if (def.hoogteFactor) def.hoogte = Math.round((def.hoogte || 0) * def.hoogteFactor);
    const maak = VORMEN[def.vorm];
    if (!maak) throw new Error(`assets.json: onbekende vorm "${def.vorm}" bij ${naam}`);
    defs.set(naam, def);
    origineel.set(naam, basis.kleur);
    const bouw = () => {
      return tekenOnderdeel(naam, def);
    };
    // 0.138.2: poppetjes en machines pas tekenen als het spel ze voor het eerst nodig heeft.
    // Alles vooraf tekenen kostte ruim 150 MB canvasgeheugen; Safari op de iPhone kapt rond
    // 224 MB af en dan worden stukken beeld zwart. Een level gebruikt maar een paar soorten.
    if (!def.sprite && LUI.has(def.vorm)) { uitgesteld.set(naam, bouw); continue; }
    const asset = bouw();

    // Een eigen plaatje vervangt de getekende versie. Dit werkt nu voor
    // onderdelen met één plaatje; varianten en loopbeelden volgen later.
    if (def.sprite && !asset.stijl3d) {
      if (asset.varianten || asset.rechts) {
        meldingen.push(`${naam}: a custom image for this part is not supported yet.`);
      } else {
        try {
          const plaatje = await laadSprite('assets/sprites/' + def.sprite);
          const schaal = def.schaal || 1;
          asset.beeld = plaatje;
          asset.b = plaatje.naturalWidth / schaal;
          asset.h = plaatje.naturalHeight / schaal;
          asset.ax = def.anker ? def.anker[0] : asset.b / 2;
          asset.ay = def.anker ? def.anker[1] : asset.h;
        } catch (fout) {
          meldingen.push(`Image ${def.sprite} not found. Using the drawn version for ${naam}.`);
        }
      }
    }
    tabel.set(naam, asset);
  }
  // De 3D-plaatjes komen asynchroon binnen; de schaduwen op de kaart hebben ze klaar nodig.
  if (nieuweStijl()) await stijlKlaar();

  return {
    meldingen,
    heeft: (naam) => tabel.has(naam) || uitgesteld.has(naam),
    namen: () => [...defs.keys()],
    basisKleur: (naam) => origineel.get(naam),
    // Duel (0.182.0): een onderdeel opnieuw tekenen met andere velden (de kleur of banier van je tegenspeler).
    // Plaatjes (sprite) blijven zoals ze zijn. Wie het al getekend had (tekenaar), moet het opnieuw halen.
    // 0.185.0: een afgeleid plaatje onder een nieuwe naam (samen Endless: de bondgenoot in zijn eigen kleur).
    kloon(naam, van, velden) {
      const oud = defs.get(van);
      if (!oud || oud.sprite) return false;
      defs.set(naam, { ...oud });
      origineel.set(naam, origineel.get(van));
      return this.herbouw(naam, velden);
    },
    herbouw(naam, velden) {
      const oud = defs.get(naam);
      if (!oud || oud.sprite) return false;
      const def = { ...oud, ...velden };
      defs.set(naam, def);
      const bouw = () => {
        return tekenOnderdeel(naam, def);
      };
      if (LUI.has(def.vorm)) { tabel.delete(naam); uitgesteld.set(naam, bouw); } else tabel.set(naam, bouw());
      return true;
    },
    haal(naam) {
      let asset = tabel.get(naam);
      if (!asset && uitgesteld.has(naam)) {
        asset = uitgesteld.get(naam)();
        uitgesteld.delete(naam);
        tabel.set(naam, asset);
      }
      if (!asset) throw new Error(`Asset "${naam}" staat niet in data/assets.json`);
      return asset;
    },
  };
}
