// DE STORE (0.150.0): goud en diamanten uitgeven. Het Store-goud heet in het spel Crowns (0.162.0), met een eigen kroonicoon.
// - Tellers met goud en diamanten op het beginscherm, met de knop Store.
// - Het Store-scherm met tabbladen. Heroes is te koop voor diamanten; King, Banners,
//   Army en Castle tonen wat er komt; Treasury toont pakketten voor echt geld (werkt nog niet).
// - De beloning in het venster na een gewonnen level, met optellende munten.
// Alle Engelse teksten, namen en prijzen zijn voorstellen van Claude: na te lezen.
// Ontwerp: claude/winkelhelden-ontwerp.md en claude/plan-winkel-goud-diamanten.md.
import * as schatkist from './schatkist.js';
import { geluid } from './geluid.js';
import { tekenWonder, tekenToren, tekenMuur, tekenWachttoren, tekenPoort, tekenKuil, tekenKraaienpoot, tekenRegenbak, tekenAlarmklok, tekenDak, tekenOphaalbrug, tekenValhek, tekenUitval, tekenBaken } from './kunst.js';
import { maakHeer } from './heren.js';
import { teken as tekenSoldaat } from './soldaten.js';
import { MACHINES } from './machines.js';
import { SLEUTEL, effectOpDoek } from './legereffect.js';
import { voortgang } from './modus.js';
import { stijlBeeld, stijlLos, losDoek } from './stijl.js';

// De zes winkelhelden. Ze zijn nu te koop; in de Hall of Heroes komen ze in een volgende versie.
// beeld: true zodra beelden/winkel/<naam>_kaart.webp er staat (Gemini, Karel).
export const WINKELHELDEN = [
  { sleutel: 'held:odila', speelbaar: true, naam: 'Sister Odila', bij: 'of the Lantern', rol: 'Healer', diamanten: 50, beeld: true, kleur: '#d9a63a',
    passief: 'Your soldiers near her slowly heal.', ability: 'Sanctuary', abilityTekst: 'Heals all your soldiers around her.' },
  { sleutel: 'held:dirk', speelbaar: true, naam: 'Sir Dirk', bij: 'Stormhoof', rol: 'Cavalry hero', diamanten: 70, beeld: true, kleur: '#7d8790',
    passief: 'The fastest hero. Riders near him move faster.', ability: 'Thunder Charge', abilityTekst: 'Charges his target and knocks down enemies around it.' },
  { sleutel: 'held:morwen', speelbaar: true, naam: 'Morwen', bij: 'Silverwake', rol: 'Moon witch', diamanten: 90, beeld: true, kleur: '#4a5fa8',
    passief: 'Enemies near her move slower.', ability: 'Moonveil', abilityTekst: 'Archers cannot hit your soldiers around her for a while.' },
  { sleutel: 'held:amara', speelbaar: true, naam: 'Amara', bij: 'of the Golden Mane', rol: 'Lion tamer', diamanten: 200, beeld: true, kleur: '#c98a1e',
    passief: 'Her lion walks beside her and attacks her target.', ability: 'Roar', abilityTekst: 'Amara and her lion freeze nearby enemies with fear.' },
  { sleutel: 'held:lysbet', speelbaar: true, naam: 'Lysbet', bij: 'the Grey', rol: 'Spy', diamanten: 150, beeld: true, kleur: '#8a8f96',
    passief: 'Her first strike after a disguise deals triple damage.', ability: 'Disguise', abilityTekst: 'Looks like an enemy soldier for 60 seconds.' },
  { sleutel: 'held:hugo', speelbaar: true, naam: 'Master Hugo', bij: 'Delver', rol: 'Tunnel digger', diamanten: 150, beeld: true, kleur: '#9a6a2c',
    passief: 'Strong against gates and walls.', ability: 'Tunnel', abilityTekst: 'Digs a tunnel of up to 15 tiles (2 seconds per tile), then open for 1:30, under walls, buildings and water.' },
];

// Wat later komt: alleen te zien, nog niet te koop.
const BINNENKORT = {
  koning: [],   // 0.164.0: echt te koop, zie KONING hieronder

  banieren: [
    { naam: 'Swallowtail', tekst: 'A new banner shape.', goud: 100 },
    { naam: 'Royal Colours', tekst: 'Purple, crimson and gold.', goud: 200 },
    { naam: 'Lion Sign', tekst: 'A lion for your banner.', goud: 300 },
    { naam: 'Living Banner', tekst: 'Legendary: glows and moves.', diamanten: 40 },
  ],
};

// 0.164.0: uitrustingen voor jouw koning. Alleen de figuur in het spel verandert; portretten en verhaalbeelden blijven.
const KONING = [
  { naam: null, titel: 'Royal Blue', tekst: 'The armour he wore when Wessel was taken.' },
  { naam: 'zwartijzer', titel: 'Black Iron', tekst: 'A horned helm with a burning visor, spiked plate and a black blade.', goud: 2000 },
  { naam: 'verguld', titel: 'Gilded Guard', tekst: 'A winged golden helm and a white cloak with a golden sun.', goud: 3000 },
  { naam: 'winterbont', titel: 'Winter Fur', tekst: 'A wolf\'s head as his hood, furs and an ice-blue blade.', goud: 4000 },
  { naam: 'stormkroon', titel: 'Stormcrown', tekst: 'Legendary: a floating crown, glowing eyes and lightning.', diamanten: 150 },
  { naam: 'drakenschub', titel: 'Dragonscale', tekst: 'Legendary: a dragon-skull helm, a cape like a dragon wing and a flaming blade.', diamanten: 250 },
  { naam: 'schimkoning', titel: 'Wraith King', tekst: 'Legendary: a faceless hood with green eyes, a ghostly body and rising wisps.', diamanten: 250 },
  { naam: 'zonnekeizer', titel: 'Sun Emperor', tekst: 'Legendary: a blazing sun behind his head, white and gold, a radiant blade.', diamanten: 250 },
  { naam: 'lavaheer', titel: 'Molten King', tekst: 'Legendary: black rock with glowing cracks, a molten blade, smoke and embers.', diamanten: 300 },
  { naam: 'sterrenhemel', titel: 'Starforged', tekst: 'Legendary: a cape of the night sky, a crown of floating stars and a blade of starlight.', diamanten: 350 },
];
// 0.167.0: kleuren voor je hele leger. Geen rood en geen oranje: rood blijft de vijand.
export const LEGER = [
  { naam: null, titel: 'Royal Blue', kleur: '#2f5fc4', tekst: 'The blue of Aldervale.' },
  { naam: 'grijs', titel: 'Ash Grey', kleur: '#7a7f88', tekst: 'Grey cloaks, like a hard winter.', goud: 1500 },
  { naam: 'groen', titel: 'Forest Watch', kleur: '#2f7d3c', tekst: 'Green as the woods they guard.', goud: 2000 },
  { naam: 'zee', titel: 'Sea Wardens', kleur: '#1d8a8c', tekst: 'Teal of the northern sea.', goud: 2500 },
  { naam: 'paars', titel: 'Royal Purple', kleur: '#6a3fa8', tekst: 'The colour of old kings.', goud: 3000 },
  { naam: 'goud', titel: 'Golden Host', kleur: '#c99a22', tekst: 'Every soldier dressed in gold.', goud: 4000 },
  { naam: 'nacht', titel: 'Night Legion', kleur: '#2a2c3a', tekst: 'Black as a moonless night.', goud: 5000 },
  { naam: 'sneeuw', titel: 'White Wolves', kleur: '#e2e6ee', tekst: 'White as fresh snow.', goud: 5000 },
  // Legendarisch: een patroon in plaats van een kleur, met gloed en deeltjes (js/legereffect.js).
  { naam: 'doornen', titel: 'Thornwood', effect: 'doornen', tekst: 'Legendary: living leaves and vines, with falling leaves.', diamanten: 200 },
  { naam: 'vorst', titel: 'Frostborn', effect: 'vorst', tekst: 'Legendary: armour of ice crystals in a cloud of snow.', diamanten: 250 },
  { naam: 'schim', titel: 'Spectral Host', effect: 'schim', tekst: 'Legendary: a ghostly army, half seen, trailing green wisps.', diamanten: 250 },
  { naam: 'zielvuur', titel: 'Soulfire', effect: 'zielvuur', tekst: 'Legendary: black cloth burning with cold blue fire.', diamanten: 300 },
  { naam: 'zon', titel: 'Sunforged', effect: 'zon', tekst: 'Legendary: shining gold with light that sweeps across it.', diamanten: 300 },
  { naam: 'sterren', titel: 'Starforged', effect: 'sterren', tekst: 'Legendary: cloth of the night sky, full of twinkling stars.', diamanten: 350 },
];
// De gekozen stijl voor het spel: { kleur } of { kleur, effect }; null bij Royal Blue.
export function legerStijl() {
  const nu = schatkist.gekozen('leger');
  const k = nu && LEGER.find((l) => l.naam === nu);
  if (!k || !schatkist.heeft(`leger:${nu}`)) return null;
  return k.effect ? { kleur: SLEUTEL, effect: k.effect } : { kleur: k.kleur };
}
export const legerKleur = () => { const s = legerStijl(); return s ? s.kleur : null; };

// 0.168.0: steen voor je kasteel: muren, torens, poort en burcht. Legendarisch = patroon (js/legereffect.js).
export const BURCHT = [
  { naam: null, titel: 'Old Stone', kleur: '#b9ad94', burcht: '#c4b89a', tekst: 'The grey-brown stone of Aldervale.' },
  { naam: 'sneeuw', titel: 'Snowstone', kleur: '#ddd7c8', burcht: '#e8e2d3', tekst: 'Pale walls, bright as an abbey.', goud: 1500 },
  { naam: 'zand', titel: 'Sandstone', kleur: '#d0b07a', burcht: '#dbbd88', tekst: 'Warm yellow stone from the south.', goud: 1500 },
  { naam: 'graniet', titel: 'Grey Granite', kleur: '#879099', burcht: '#949ca5', tekst: 'Cold blue-grey stone that never cracks.', goud: 2000 },
  { naam: 'basalt', titel: 'Black Basalt', kleur: '#55555d', burcht: '#62626a', tekst: 'Dark walls like Mournkeep.', goud: 2500 },
  { naam: 'groenhart', titel: 'Elderwood Keep', effect: 'groenhart', tekst: 'Legendary: old stone overgrown with moss, vines and flowers.', diamanten: 200 },
  { naam: 'ijs', titel: 'Frost Palace', effect: 'ijs', tekst: 'Legendary: walls of clear blue ice that sparkle.', diamanten: 250 },
  { naam: 'amethist', titel: 'Amethyst Spire', effect: 'amethist', tekst: 'Legendary: towers cut from purple crystal.', diamanten: 250 },
  { naam: 'obsidiaan', titel: 'Obsidian Forge', effect: 'obsidiaan', tekst: 'Legendary: black glass stone with glowing lava cracks.', diamanten: 300 },
  { naam: 'goudsteen', titel: 'Golden Citadel', effect: 'goudsteen', tekst: 'Legendary: blocks of solid gold that shine.', diamanten: 300 },
  { naam: 'hemelsteen', titel: 'Celestial Keep', effect: 'hemelsteen', tekst: 'Legendary: stone of the night sky, full of stars.', diamanten: 350 },
];
// De gekozen steen voor het spel: { kleur, burcht } of { effect }; null bij Old Stone.
export function burchtStijl() {
  const nu = schatkist.gekozen('burcht');
  const k = nu && BURCHT.find((l) => l.naam === nu);
  if (!k || !schatkist.heeft(`burcht:${nu}`)) return null;
  return k.effect ? { effect: k.effect } : { kleur: k.kleur, burcht: k.burcht };
}

// 0.168.0: voor de Inventory (js/profiel.js via main.js): alle uitrustingen met naam.
export const koningUitrustingen = () => KONING.map((u) => ({ naam: u.naam, titel: u.titel }));
// Echt geld: alleen de knoppen. Bedragen zijn voorbeelden, er wordt niets afgeschreven.
const SCHATKAMER = [
  { naam: 'Purse of Crowns', goud: 1000, prijs: '€0.99' },
  { naam: 'Chest of Crowns', goud: 5500, prijs: '€4.99' },
  { naam: 'Vault of Crowns', goud: 12000, prijs: '€9.99' },
  { naam: 'Handful of Diamonds', diamanten: 50, prijs: '€1.99' },
  { naam: 'Pouch of Diamonds', diamanten: 160, prijs: '€4.99' },
  { naam: 'Casket of Diamonds', diamanten: 350, prijs: '€9.99' },
];

const TABS = [
  { sleutel: 'helden', naam: 'Heroes' },
  { sleutel: 'troepen', naam: 'Units' },
  { sleutel: 'vesting', naam: 'Fortifications' },   // 0.205.0
  { sleutel: 'muren', naam: 'Walls' },   // 0.208.0 Walls & Gates
  { sleutel: 'wonders', naam: 'Wonders' },
  { sleutel: 'skins', naam: 'Skins' },
  { sleutel: 'banieren', naam: 'Banners' },
  { sleutel: 'schatkamer', naam: 'Treasury' },
];

const maak = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; };
const munt = (soort) => maak('i', `munt munt-${soort}`);
const getal = (n) => n.toLocaleString('en-US');
const bedrag = (soort, n) => { const s = maak('span', 'bedrag'); s.append(munt(soort), document.createTextNode(getal(n))); return s; };

// Tellers: goud en diamanten naast elkaar.
export function maakTellers() {
  const t = maak('div', 'schat-tellers');
  const g = maak('span', 'schat-teller'); g.append(munt('goud'), maak('b'));
  const d = maak('span', 'schat-teller'); d.append(munt('diamant'), maak('b'));
  t.append(g, d);
  const zet = ({ goud, diamanten }) => { g.querySelector('b').textContent = getal(goud); d.querySelector('b').textContent = getal(diamanten); };
  zet(schatkist.stand());
  schatkist.opVerandering(zet);
  return t;
}

// Een portret van een held: het Gemini-beeld als het er is, anders een medaillon met een letter.
function heldBeeld(h) {
  const vak = maak('div', 'winkel-beeld');
  vak.style.setProperty('--heldkleur', h.kleur);
  const letter = maak('span', 'winkel-letter', h.naam.replace(/^(Sister|Sir|Master) /, '')[0]);
  vak.append(letter);
  // Alleen laden als het beeld er echt is (h.beeld = true): een ontbrekend bestand geeft anders de foutmelding van het spel.
  if (h.beeld) {
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.onload = () => { vak.classList.add('met-beeld'); };
    img.src = `beelden/winkel/${h.sleutel.slice(5)}_kaart.webp`;
    vak.append(img);
  }
  return vak;
}

// 0.198.0 (Karel 11 dec): Store-helden en Store-wonderen zijn pas te koop als je het gilde hebt dat ze nodig heeft.
// Helden: de Hall of Heroes (beloning level 8). Wonderen: het Architect Guild (beloning level 10).
// "Hebben" = het level gewonnen (voortgang), in elke modus hetzelfde. Bewust niet via een gekochte held
// (main.js opent de Hall of Heroes buiten de campagne ook bij een gekochte held): anders kun je nooit beginnen.
// Wat je al bezit blijft van jou.
export const GILDE_VOOR = {
  helden: { sleutel: 'heldenzaal', naam: 'Hall of Heroes', level: 8 },
  wonders: { sleutel: 'gilde', naam: 'Architect Guild', level: 10 },
};
export const heeftGilde = (soort) => voortgang().includes(GILDE_VOOR[soort].level);
// Slot over de voorkant van de kaart en een dichte knop op de vaste plek.
function sluitKaart(kaart, knop, soort) {
  const g = GILDE_VOOR[soort];
  kaart.classList.add('dicht');
  const slot = maak('div', 'winkel-slot');
  slot.append(maak('span', 'winkel-kruis', '✕'), maak('strong', '', `Needs the ${g.naam}`), maak('small', '', `Win level ${g.level} to get it.`));
  kaart.querySelector('.draai-voor').append(slot);
  knop.classList.add('dicht');
  knop.disabled = true;
  knop.replaceChildren(maak('span', 'slotje'), document.createTextNode('Locked'));
}

let scherm = null;
let tab = 'helden';
let bevestig = null;   // { sleutel, tot }: de knop vraagt eerst "Confirm?"

function melding(tekst) {
  const m = scherm.querySelector('.winkel-melding');
  m.textContent = tekst;
  m.classList.remove('aan'); void m.offsetWidth; m.classList.add('aan');
}

function tekenHelden(inhoud) {
  if (!spelData) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    laadSpelData().then(() => { if (scherm && !scherm.hidden && tab === 'helden') teken(); });
    return;
  }
  for (const h of WINKELHELDEN) {
    const heeft = schatkist.heeft(h.sleutel);
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', h.naam), maak('small', 'winkel-bij', `${h.bij} · ${h.rol}`));
    tekst.append(maak('p', 'winkel-passief', h.passief));
    const ab = maak('p', 'winkel-ability'); ab.append(maak('b', '', `${h.ability}: `), document.createTextNode(h.abilityTekst));
    tekst.append(ab);
    const voor = [heldBeeld(h), tekst];
    if (heeft) voor.push(maak('div', 'winkel-later', h.speelbaar ? 'Ready in your Hall of Heroes.' : 'Joins your Hall of Heroes in a coming update.'));
    // Achterkant (0.182.0): de held zoals in het spel, met de stats uit data/economie.json.
    const sl = h.sleutel.slice(5);
    const d = spelData.soldaten[sl] || {};
    const stats = maak('div', 'winkel-stats');
    stats.append(statRij('Life', String(d.leven || '-')), statRij('Damage', d.schade ? `${d.schade} every ${d.slagTijd} s` : '-'));
    stats.append(statRij('Range', String(d.bereik || '-')), statRij('Speed', String(d.snelheid || '-')));
    if (d.ability) stats.append(statRij(d.ability.naam || h.ability, `every ${d.ability.wacht} s`));
    if (d.kosten && d.kosten.goud) stats.append(statRij('Call in battle', `${d.kosten.goud} gold`));
    const achter = [heldFiguur(sl, h.kleur), maak('strong', 'winkel-naam', h.naam), stats];
    const kaart = draaiKaart(h.sleutel, voor, achter, 'held');
    if (heeft) kaart.classList.add('bezit');
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = 'Owned';
      knop.disabled = true;
    } else if (!heeftGilde('helden')) {
      sluitKaart(kaart, knop, 'helden');
    } else {
      prijsKnop(knop, h.sleutel, 'diamant', h.diamanten);
      knop.addEventListener('click', () => koopHeld(h));
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

// Eén of twee figuren op een kaart, op dezelfde schaal en zonder dat hoofd of wapen buiten het vak valt.
// verhouding = breedte van het vak gedeeld door de hoogte.
function opKaart(vak, doeken, klasse, verhouding) {
  const lijst = [];
  const schaal = () => {   // pas als alle plaatjes binnen zijn
    if (lijst.length < doeken.length || lijst.some((c) => c.width < 2)) return;
    const f = Math.min(94 / Math.max(...lijst.map((c) => c.height)), (doeken.length > 1 ? 50 : 88) * verhouding / Math.max(...lijst.map((c) => c.width))); for (const c of lijst) { c.style.height = `${f * c.height}%`; c.style.bottom = '3%'; }
  };
  doeken.forEach((doek, i) => { const c = losDoek(doek, { naBeeld: schaal }); c.className = `${klasse} ${klasse}-${i}`; vak.append(c); lijst.push(c); });
  schaal();
}

// De held zoals in het spel (js/heren.js): staand en in de slag, in blauw.
const heldFiguren = new Map();
function heldFiguur(sl, kleur) {
  const vak = maak('div', 'winkel-beeld troep-beeld groot held-figuur');
  vak.style.setProperty('--heldkleur', kleur);
  try {
    if (!heldFiguren.has(sl)) {
      const a = (spelData.assets[`eenheid.${sl}_blauw`] || {});
      const figuur = a.figuur || sl;
      const nieuw = ['lopen', 'sla'].map((houding) => stijlBeeld(`eenheid.${sl}_blauw`, { vorm: 'koning', figuur: sl, ...a, kleur: a.kleur || '#2f5fc4' }, { houding }));
      heldFiguren.set(sl, nieuw[0] ? nieuw : ['lopen', 'slag'].map((hd) => maakHeer(figuur, hd, 0, false, { kleur: a.kleur || '#2f5fc4', accent: a.accent || '#2f5fc4' }).doek));
    }
    opKaart(vak, heldFiguren.get(sl), 'troep-doek', 1.66);
  } catch { /* geen figuur */ }
  return vak;
}

// Gegevens uit het spel voor de achterkant van de kaarten: soldaten, gebouwen, plaatjes. Eenmalig gelezen.
let spelData = null;
async function laadSpelData() {
  if (spelData) return spelData;
  try {
    const [e, b, a] = await Promise.all(['economie', 'bouwwerken', 'assets'].map((n) => fetch(`data/${n}.json`).then((r) => r.json())));
    spelData = { soldaten: e.soldaten || {}, bouwwerken: b.bouwwerken || {}, assets: a.assets || {} };
  } catch { spelData = { soldaten: {}, bouwwerken: {}, assets: {} }; }
  return spelData;
}

// WONDERS (0.156.0): de zes wonderen van het Architectengilde die je koopt met Store-goud.
// De vier wonderen die Otger in level 10 gebruikt krijg je door dat level te winnen; die staan hier niet.
// De gegevens (namen, effect, prijs) staan in data/bouwwerken.json (veld wonder.winkel) en worden hier eenmalig gelezen.
let wonderData = null;
async function laadWonderData() {
  if (wonderData) return wonderData;
  try {
    const [b, a] = await Promise.all([fetch('data/bouwwerken.json').then((r) => r.json()), fetch('data/assets.json').then((r) => r.json())]);
    wonderData = Object.entries(b.bouwwerken).filter(([, w]) => w.wonder && w.wonder.winkel).map(([sleutel, w]) => ({ sleutel, w, def: (a.assets || {})[`wonder.${sleutel}`] }));
  } catch { wonderData = []; }
  return wonderData;
}

// Wonderkaarten (0.182.0): de voorkant krijgt een plaatje van Karel (Gemini, beelden/winkel/wonder_<sleutel>.webp).
// Zet de sleutel hier in zodra het bestand er staat; zonder plaatje staat er een medaillon met de beginletter.
const WONDER_BEELD = new Set(['haardhal', 'houtkathedraal', 'steencolossus', 'korenschuur', 'beurs', 'verzamelhal']);
function tekenWonderen(inhoud) {
  if (!wonderData) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    laadWonderData().then(() => { if (scherm && !scherm.hidden && tab === 'wonders') teken(); });
    return;
  }
  for (const { sleutel, w, def } of wonderData) {
    const sl = `wonder:${sleutel}`;
    const heeft = schatkist.heeft(sl);
    const voorBeeld = maak('div', 'winkel-beeld wonder-kunst');
    voorBeeld.style.setProperty('--heldkleur', (def && def.kleur) || '#d4a83a');
    if (WONDER_BEELD.has(sleutel)) {
      const img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = `beelden/winkel/wonder_${sleutel}.webp`;
      voorBeeld.append(img);
    } else voorBeeld.append(maak('span', 'winkel-letter', w.naam[0]));
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', w.naam), maak('small', 'winkel-bij', `Wonder · ${w.wonder.rol}`));
    tekst.append(maak('p', 'winkel-passief', w.wonder.kort));
    const voor = [voorBeeld, tekst];
    if (heeft) voor.push(maak('div', 'winkel-later', 'Build it at your Architect Guild.'));
    // achterkant: zo staat het in je dorp
    const spelBeeld = maak('div', 'winkel-beeld wonder-spel');
    spelBeeld.style.setProperty('--heldkleur', (def && def.kleur) || '#d4a83a');
    try { if (def) { const t = losDoek(stijlBeeld(`wonder.${sleutel}`, def) || tekenWonder(sleutel, def).beeld); t.className = 'winkel-wonder-beeld'; spelBeeld.append(t); } } catch { /* zonder plaatje */ }
    const stats = maak('div', 'winkel-stats');
    stats.append(statRij('Effect', w.wonder.kort));
    stats.append(statRij('Reach', w.wonder.straal ? `${w.wonder.straal} tiles` : 'whole map'));
    stats.append(statRij('Build cost', kostTekst(w.kosten)));
    stats.append(statRij('Needs', 'Architect Guild'));
    const achter = [spelBeeld, maak('strong', 'winkel-naam', w.naam), stats];
    const kaart = draaiKaart(sl, voor, achter, 'wonder');
    if (heeft) kaart.classList.add('bezit');
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = 'Owned';
      knop.disabled = true;
    } else if (!heeftGilde('wonders')) {
      sluitKaart(kaart, knop, 'wonders');
    } else {
      prijsKnop(knop, sl, 'goud', w.wonder.winkel);
      knop.addEventListener('click', () => koopWonder(sl, w));
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

function koopWonder(sl, w) {
  if (!heeftGilde('wonders')) return;
  koopKronen(sl, w.wonder.winkel, w.naam, () => melding(`${w.naam} is yours. Build it at your Architect Guild.`));
}

// ---------------------------------------------------------------- Crowns aanvullen met diamanten (0.182.0)
// Heb je te weinig Crowns, dan vraagt de knop of de rest van je diamanten mag (schatkist.KROONKOERS per diamant).
// De knop: prijs, of "Confirm" met de prijs, of bij te weinig Crowns "Confirm" met de diamanten voor de rest.
function prijsKnop(knop, sl, munt, prijs) {
  const st = schatkist.stand();
  const heb = munt === 'diamant' ? st.diamanten : st.goud;
  const wacht = bevestig && bevestig.sleutel === sl && bevestig.tot > performance.now();
  const rest = munt === 'goud' ? schatkist.aanvulling(prijs - heb) : 0;
  if (wacht && rest) { knop.classList.add('bevestig'); knop.append(bedrag('goud', st.goud), document.createTextNode(' + '), bedrag('diamant', rest)); }
  else if (wacht) { knop.classList.add('bevestig'); knop.append(document.createTextNode('Confirm '), bedrag(munt, prijs)); }
  else knop.append(bedrag(munt, prijs));
  if (heb < prijs && !(rest && st.diamanten >= rest)) knop.classList.add('te-weinig');
}

function wachtOpBevestig(sl) {
  geluid.speel('ui_click');
  bevestig = { sleutel: sl, tot: performance.now() + 3500 };
  teken();
  setTimeout(() => { if (bevestig && bevestig.sleutel === sl && bevestig.tot <= performance.now() + 50) { bevestig = null; if (scherm && !scherm.hidden) teken(); } }, 3600);
}

// Kopen voor Crowns. naKoop() zet de melding (en kiest eventueel een skin).
function koopKronen(sl, prijs, naam, naKoop) {
  const st = schatkist.stand();
  const rest = schatkist.aanvulling(prijs - st.goud);
  if (rest && st.diamanten < rest) {
    geluid.speel('ui_denied');
    melding(`You need ${prijs - st.goud} more Crowns for ${naam} (or ${rest} diamonds). Win battles to earn them.`);
    return;
  }
  if (!bevestig || bevestig.sleutel !== sl || bevestig.tot < performance.now()) {
    wachtOpBevestig(sl);
    if (rest) melding(`You are ${prijs - st.goud} Crowns short. Tap again to pay the rest with ${rest} diamonds.`);
    return;
  }
  bevestig = null;
  if (rest ? schatkist.koopAangevuld(sl, prijs) : schatkist.koop(sl, { goud: prijs })) {
    geluid.speel('unit_unlocked');
    naKoop();
  }
  teken();
}

// ---------------------------------------------------------------- Kaart die omdraait (0.182.0)
// Voorkant en achterkant; een tik op de kaart (niet op de knop) draait hem om, met een animatie.
// De koopknop staat onder de kaart en draait niet mee.
const omgedraaid = new Set();
function draaiKaart(sleutel, voor, achter, klas = '') {
  const kaart = maak('div', `winkel-kaart draai ${klas}`.trim());
  const binnen = maak('div', 'draai-binnen');
  const v = maak('div', 'draai-kant draai-voor');
  const a = maak('div', 'draai-kant draai-achter');
  v.append(...voor);
  a.append(...achter);
  binnen.append(v, a);
  kaart.append(binnen);
  if (omgedraaid.has(sleutel)) kaart.classList.add('om');
  binnen.addEventListener('click', () => {
    geluid.speel('ui_click');
    const om = kaart.classList.toggle('om');
    if (om) omgedraaid.add(sleutel); else omgedraaid.delete(sleutel);
  });
  const hint = maak('div', 'draai-hint', '↻');
  kaart.append(hint);
  return kaart;
}
// Een rij met een waarde op de achterkant.
function statRij(naam, waarde) {
  const r = maak('div', 'stat-rij');
  r.append(maak('span', '', naam), maak('b', '', waarde));
  return r;
}

// ---------------------------------------------------------------- UNITS (0.182.0)
// Nieuwe soldaten voor je kazerne. De gegevens staan in data/economie.json: elke soldaat met winkel "troep:..."
// en een winkelPrijs ({ goud } of { diamanten }). Gekocht = voor altijd open, in elk level en elke modus.
let troepData = null;
async function laadTroepData() {
  if (troepData) return troepData;
  try {
    const [e, a] = await Promise.all([fetch('data/economie.json').then((r) => r.json()), fetch('data/assets.json').then((r) => r.json())]);
    troepData = Object.entries(e.soldaten).filter(([, d]) => d.winkel && d.winkel.startsWith('troep:') && d.winkelPrijs)
      .map(([sleutel, d]) => ({ sleutel, d, vorm: ((a.assets || {})[`eenheid.${d.soort.toLowerCase()}_blauw`] || {}).vorm || sleutel }));
  } catch { troepData = []; }
  return troepData;
}
const KAZERNE_NAAM = { klassiek: 'Barracks', mystiek: 'Mystic Lodge', belegering: 'Siege Workshop', stal: 'Stable' };
const ROL = (d) => (d.belegering || d.geschut || d.alleenBouw || d.ladder || d.bouwt ? 'Siege' : d.steun ? 'Support' : d.bereik > 2 ? 'Ranged' : 'Melee');
// 0.204.0: soort voor de kleur van de kaart. Mystiek = Magic (paars), belegering/geschut/bouwen = Siege (rood), de rest Normal (groen).
export const TROEP_SOORT = (d) => (d.belegering || d.geschut || d.alleenBouw || d.ladder || d.bouwt ? 'siege' : d.winkelSoort || (d.kazerne === 'mystiek' ? 'magic' : 'normal'));
const SOORT_NAAM = { normal: 'Normal', magic: 'Magic', siege: 'Siege' };
const WAAR = (d) => d.winkelNoot || KAZERNE_NAAM[d.kazerne] || 'Barracks';
const troepBeelden = new Map();
function troepFiguur(t, groot) {
  const vak = maak('div', `winkel-beeld troep-beeld${groot ? ' groot' : ''}`);
  try {
    const sl = `${t.vorm}:${groot ? 'g' : 'k'}`;
    if (!troepBeelden.has(sl)) {
      const def = { vorm: t.vorm, kleur: '#2f5fc4' }, n = `eenheid.${t.vorm}_blauw`, schiet = stijlBeeld(n, def, { houding: 'schiet' });
      if (schiet) { troepBeelden.set(sl, groot ? [stijlBeeld(n, def), stijlBeeld(n, def, { houding: 'schiet', beeld: t.vorm === 'trebuchet' ? 9 : 1 })] : [stijlBeeld(n, def)]); } else {
        const p = MACHINES[t.vorm] ? MACHINES[t.vorm](t.vorm, { kleur: '#2f5fc4' }) : tekenSoldaat(t.vorm, { kleur: '#2f5fc4' });
        const h = p.houdingen && (p.houdingen.schiet || p.houdingen.sla);
        troepBeelden.set(sl, groot ? [p.rechts[0], h ? h.rechts[h.rechts.length - 1] : p.rechts[2]] : [p.rechts[0]]);
      }
    }
    opKaart(vak, troepBeelden.get(sl), 'troep-doek', groot ? 2.25 : 1.6);
  } catch { /* geen figuur */ }
  return vak;
}
const kostTekst = (k) => Object.entries(k || {}).map(([n, v]) => `${v} ${n === 'goud' ? 'gold' : n === 'planken' ? 'planks' : n === 'steen' ? 'stone' : n === 'koper' ? 'copper' : n === 'hout' ? 'wood' : n === 'brood' ? 'bread' : n === 'tarwe' ? 'wheat' : n === 'voedsel' ? 'food' : n}`).join(', ') || 'free';
function tekenTroepen(inhoud) {
  if (!troepData) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    laadTroepData().then(() => { if (scherm && !scherm.hidden && tab === 'troepen') teken(); });
    return;
  }
  for (const t of troepData) inhoud.append(troepKaart(t));
}
// Een kaart voor een Store-troep (ook in Fortifications: de Moat Digger).
function troepKaart(t) {
  {
    const { d } = t;
    const sl = d.winkel;
    const heeft = schatkist.heeft(sl);
    const voor = [troepFiguur(t, false)];
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', d.naam), maak('small', 'winkel-bij', `${ROL(d)} · ${WAAR(d)}`), maak('p', 'winkel-passief', d.tip || ''));
    voor.push(tekst);
    const stats = maak('div', 'winkel-stats');
    stats.append(statRij('Life', String(d.leven)));
    if (d.schade > 0) stats.append(statRij('Damage', `${d.schade} every ${d.slagTijd} s`));
    else stats.append(statRij('Damage', 'does not fight'));
    stats.append(statRij('Range', String(d.bereik)), statRij('Speed', d.geschut ? 'stands fast' : String(d.snelheid)));
    stats.append(statRij('Cost in battle', kostTekst(d.kosten)));
    const boeren = d.boeren === 0 || d.winkelNoot ? 0 : d.boeren || 1;
    stats.append(statRij('Peasants', String(boeren)), statRij('Max in army', String(d.maxPerLeger || '-')));
    const achter = [troepFiguur(t, true), maak('strong', 'winkel-naam', d.naam), stats];
    const soort = TROEP_SOORT(d);
    voor.push(maak('span', `soort-lint soort-${soort}`, SOORT_NAAM[soort]));
    achter.push(maak('span', `soort-lint soort-${soort}`, SOORT_NAAM[soort]));
    const kaart = draaiKaart(sl, voor, achter, `troep soort-kaart-${soort}`);
    if (heeft) kaart.classList.add('bezit');
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = 'Owned';
      knop.disabled = true;
    } else {
      const munt = d.winkelPrijs.diamanten ? 'diamant' : 'goud', prijs = d.winkelPrijs.diamanten || d.winkelPrijs.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => {
        const klaar = () => melding(d.winkelNoot ? `${d.naam} is yours. Your Siege Engineers can now build it: select one and press Build.` : d.belegering ? `${d.naam} is yours. Build it at your ${WAAR(d)}.` : `${d.naam} is yours. Train him at your ${WAAR(d)}.`);
        if (munt === 'goud') koopKronen(sl, prijs, d.naam, klaar);
        else koopDiamanten(sl, prijs, d.naam, klaar);
      });
    }
    kaart.append(knop);
    return kaart;
  }
}

// ---------------------------------------------------------------- FORTIFICATIONS (0.205.0)
// Verdediging voor je kasteel. De gegevens staan in data/bouwwerken.json: elk bouwwerk met winkel "vesting:..."
// en een winkelPrijs. Gekocht = voor altijd in je bouwbalk (Castle), in elk level en elke modus. Daarvoor de Moat Digger
// (een troep uit data/economie.json) en daarna wat nog komt.
const VESTING_TEKEN = { kuil: tekenKuil, kraaienpoot: tekenKraaienpoot, regenbak: tekenRegenbak, alarmklok: tekenAlarmklok, dak: tekenDak, ophaalbrug: tekenOphaalbrug, valhek: tekenValhek, uitval: tekenUitval, baken: tekenBaken };
const VESTING_ROL = { kuil: 'Trap', kraaienpoot: 'Trap', regenbak: 'Against fire', alarmklok: 'Warning', dak: 'Cover', ophaalbrug: 'Gate', valhek: 'Gate', uitval: 'Door', baken: 'Lookout' };
// 0.209.0: de onderdelen die op een muur, poort of toren zitten hebben een groot leeg doek: snij bij en vergroot ze voor de kaart.
const OP_TEKEN = new Set(['dak', 'ophaalbrug', 'valhek', 'uitval', 'baken']);
function bijsnijden(doek) {
  const d = doek.getContext('2d').getImageData(0, 0, doek.width, doek.height).data;
  let x0 = doek.width, y0 = doek.height, x1 = 0, y1 = 0;
  for (let y = 0; y < doek.height; y++) for (let x = 0; x < doek.width; x++) if (d[(y * doek.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return doek;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, f = Math.min(3, 110 / h, 150 / w);
  const nieuw = document.createElement('canvas');
  nieuw.width = Math.round(w * f); nieuw.height = Math.round(h * f);
  const c = nieuw.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(doek, x0, y0, w, h, 0, 0, nieuw.width, nieuw.height);
  return nieuw;
}
function vestingBeeld(sleutel, def) {
  const vak = maak('div', 'winkel-beeld wonder-spel vesting-beeld');
  try { const n = def && stijlBeeld(`vesting.${sleutel}`, def); if (n) { const t = losDoek(n); t.className = 'winkel-wonder-beeld'; vak.append(t); } else if (def && VESTING_TEKEN[sleutel]) { let t = VESTING_TEKEN[sleutel](sleutel, def).beeld; if (OP_TEKEN.has(sleutel)) t = bijsnijden(t); t.className = 'winkel-wonder-beeld'; vak.append(t); } } catch { /* zonder plaatje */ }
  return vak;
}
function tekenVesting(inhoud) {
  if (!spelData || !troepData) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    Promise.all([laadSpelData(), laadTroepData()]).then(() => { if (scherm && !scherm.hidden && tab === 'vesting') teken(); });
    return;
  }
  for (const [sleutel, w] of Object.entries(spelData.bouwwerken).filter(([, w]) => w.winkel && w.winkel.startsWith('vesting:'))) {
    const sl = w.winkel;
    const heeft = schatkist.heeft(sl);
    const def = spelData.assets[`vesting.${sleutel}`];
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', w.naam), maak('small', 'winkel-bij', `${VESTING_ROL[sleutel] || 'Defence'} · Castle`), maak('p', 'winkel-passief', w.tip || ''));
    const voor = [vestingBeeld(sleutel, def), tekst];
    if (heeft) voor.push(maak('div', 'winkel-later', 'In your build bar under Castle.'));
    const stats = maak('div', 'winkel-stats');
    stats.append(statRij('Build cost', kostTekst(w.kosten) + (w.laag === 'val' && w.lijn ? ' a tile' : '')));
    stats.append(statRij('You can have', w.laag === 'val' && w.lijn ? `${w.max} tiles` : String(w.max || '-')));
    if (w.leven) stats.append(statRij('Life', String(w.leven)));
    if (w.val && w.val.vast) stats.append(statRij('Stuck', `${w.val.vast} s, ${w.val.schade} damage, ${w.val.keer} enemies`));
    if (w.val && w.val.ruiterTraag) stats.append(statRij('Riders', `${Math.round((1 - w.val.ruiterTraag) * 100)}% slower, ${w.val.schade} damage a second`));
    if (w.laag === 'op') stats.append(statRij('Goes on', w.opTekst.replace(/^(a piece of |one of )?your own /, '')));
    if (w.dak) stats.append(statRij('Arrow damage', `${Math.round(w.dak.minder * 100)}% less`));
    if (w.sterker) stats.append(statRij('Damage taken', `${Math.round(w.sterker * 100)}%`));
    if (w.baken) stats.append(statRij('Shows hidden enemies', `${w.baken.straal} tiles`));
    if (w.blus) stats.append(statRij('Reach', `${w.blus.straal} tiles`));
    if (w.klok) stats.append(statRij('Sees', `${w.klok.zicht} tiles`), statRij('Calls', `soldiers within ${w.klok.roep} tiles`));
    stats.append(statRij('Hidden', sleutel === 'kuil' ? 'yes, until it catches someone' : 'no'));
    const achter = [vestingBeeld(sleutel, def), maak('strong', 'winkel-naam', w.naam), stats];
    const kaart = draaiKaart(sl, voor, achter, 'wonder vesting');
    if (heeft) kaart.classList.add('bezit');
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = 'Owned';
      knop.disabled = true;
    } else {
      const munt = w.winkelPrijs.diamanten ? 'diamant' : 'goud', prijs = w.winkelPrijs.diamanten || w.winkelPrijs.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => {
        const klaar = () => melding(`${w.naam} is yours. Build it from your build bar, under Castle.`);
        if (munt === 'goud') koopKronen(sl, prijs, w.naam, klaar);
        else koopDiamanten(sl, prijs, w.naam, klaar);
      });
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}
// ---------------------------------------------------------------- WALLS, TOWERS EN GATES (0.208.0)
// Andere soorten muur, toren en poort. De gegevens staan in data/bouwwerken.json: elk bouwwerk met winkel "muren:..."
// en een winkelPrijs. Gekocht = voor altijd in je bouwbalk (Castle), in elk level en elke modus.
const MUREN_TEKEN = { MUUR: tekenMuur, WACHTTOREN: tekenWachttoren, POORT: tekenPoort };
const MUREN_ROL = { MUUR: 'Wall', WACHTTOREN: 'Tower', POORT: 'Gate' };
function murenBeeld(w) {
  const vak = maak('div', 'winkel-beeld wonder-spel vesting-beeld');
  try {
    const def = spelData.assets[w.beeld];
    const oud = () => { const a = MUREN_TEKEN[w.object](w.beeld, def); return (a.varianten ? a.varianten[a.kies === 'masker' ? 5 : 0] : a).beeld; };   // een muurstuk met twee buren
    const c = losDoek(stijlBeeld(w.beeld, def, { beeld: w.object === 'MUUR' ? 5 : 0 }) || oud());
    c.className = 'winkel-wonder-beeld';
    vak.append(c);
  } catch { /* zonder plaatje */ }
  return vak;
}
function tekenMuren(inhoud) {
  if (!spelData) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    laadSpelData().then(() => { if (scherm && !scherm.hidden && tab === 'muren') teken(); });
    return;
  }
  for (const w of Object.values(spelData.bouwwerken).filter((b) => b.winkel && b.winkel.startsWith('muren:'))) {
    const sl = w.winkel;
    const heeft = schatkist.heeft(sl);
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', w.naam), maak('small', 'winkel-bij', `${MUREN_ROL[w.object]} · Castle`), maak('p', 'winkel-passief', w.tip || ''));
    const voor = [murenBeeld(w), tekst];
    if (heeft) voor.push(maak('div', 'winkel-later', 'In your build bar under Castle.'));
    const stats = maak('div', 'winkel-stats');
    stats.append(statRij('Build cost', kostTekst(w.kosten) + (w.lijn ? ' a tile' : '')), statRij('Life', String(w.leven)));
    if (w.demping) stats.append(statRij('Damage taken', `${Math.round(w.demping * 100)}%`));
    if (w.weerslag) stats.append(statRij('Hits back', `${w.weerslag} damage`));
    if (w.bereik) stats.append(statRij('Archers on top', `+${w.bereik} range`));
    const achter = [murenBeeld(w), maak('strong', 'winkel-naam', w.naam), stats];
    const kaart = draaiKaart(sl, voor, achter, 'wonder vesting');
    if (heeft) kaart.classList.add('bezit');
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = 'Owned';
      knop.disabled = true;
    } else {
      const munt = w.winkelPrijs.diamanten ? 'diamant' : 'goud', prijs = w.winkelPrijs.diamanten || w.winkelPrijs.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => {
        const klaar = () => melding(`${w.naam} is yours. Build it from your build bar, under Castle.`);
        if (munt === 'goud') koopKronen(sl, prijs, w.naam, klaar);
        else koopDiamanten(sl, prijs, w.naam, klaar);
      });
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}
function koopDiamanten(sl, prijs, naam, naKoop) {
  const { diamanten } = schatkist.stand();
  if (diamanten < prijs) {
    geluid.speel('ui_denied');
    melding(`You need ${prijs - diamanten} more diamonds for ${naam}. Win battles to earn them.`);
    return;
  }
  if (!bevestig || bevestig.sleutel !== sl || bevestig.tot < performance.now()) { wachtOpBevestig(sl); return; }
  bevestig = null;
  if (schatkist.koop(sl, { diamanten: prijs })) { geluid.speel('unit_unlocked'); naKoop(); }
  teken();
}

function koopHeld(h) {
  if (!heeftGilde('helden')) return;
  koopDiamanten(h.sleutel, h.diamanten, h.naam, () => melding(`${h.naam} ${h.bij} joins your cause.`));
}

function koningVoorbeeld(naam) {
  const vak = maak('div', 'winkel-beeld koning-beeld');
  try {
    const stijl = legerStijl();
    const nieuw = stijlBeeld('eenheid.koning_blauw', { vorm: 'koning', figuur: 'koning', kleur: (stijl && stijl.kleur) || '#2f5fc4', legerEffect: stijl && stijl.effect, uitrusting: naam || undefined });
    if (nieuw) { const c = losDoek(nieuw); c.className = 'koning-doek'; c.style.height = '94%'; c.style.bottom = '3%'; vak.append(c); return vak; }
    const r = maakHeer('koning', 'hoog', 0, false, { kleur: (stijl && stijl.kleur) || '#2f5fc4', wapen: '#e3c04a', rouwband: true, uitrusting: naam || undefined });
    const c = stijl && stijl.effect ? effectOpDoek(r.doek, stijl.effect, 0) : r.doek;
    c.className = 'koning-doek';
    vak.append(c);
  } catch { /* geen voorbeeld */ }
  return vak;
}

function tekenKoning(inhoud) {
  const st = schatkist.stand();
  const nu = schatkist.gekozen('koning');
  for (const u of KONING) {
    const sl = u.naam ? `koning:${u.naam}` : null;
    const heeft = !sl || schatkist.heeft(sl);
    const draagt = (u.naam || null) === (nu || null);
    const kaart = maak('div', 'winkel-kaart held koning');
    kaart.dataset.n = String(KONING.indexOf(u) + 1);   // 0.182.0: voor de tests (Skins heeft kopjes ertussen)
    if (draagt) kaart.classList.add('bezit');
    kaart.append(koningVoorbeeld(u.naam));
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', u.titel), maak('p', 'winkel-passief', u.tekst));
    kaart.append(tekst);
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = draagt ? 'Worn' : 'Wear';
      knop.disabled = draagt;
      if (!draagt) knop.addEventListener('click', () => { schatkist.kies('koning', u.naam); geluid.speel('ui_click'); melding(`Your king wears ${u.titel} from your next battle.`); teken(); });
    } else {
      const munt = u.diamanten ? 'diamant' : 'goud', prijs = u.diamanten || u.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => koopUitrusting(u, sl, munt, prijs, 'koning'));
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

// Drie soldaten in de gekozen kleur als voorbeeld. Bewaard per kleur: elk pakket is een stapel doekjes.
const legerBeelden = new Map();
function legerVoorbeeld(u) {
  const vak = maak('div', 'winkel-beeld leger-beeld');
  const sl = u.effect || u.kleur;
  if (u.effect) vak.classList.add('legendarisch');
  try {
    if (!legerBeelden.has(sl)) {
      legerBeelden.set(sl, ['boogschutter', 'ridder', 'zwaardvechter'].map((vorm, i) => {
        const nieuw = stijlBeeld(`eenheid.${vorm}_blauw`, { vorm, kleur: u.kleur || '#2f5fc4', legerEffect: u.effect }, { links: i === 0, beeld: i === 1 ? 1 : 0 });
        if (nieuw) return nieuw;
        const p = tekenSoldaat(vorm, { kleur: u.effect ? SLEUTEL : u.kleur });
        const doek = (i === 0 ? p.links : p.rechts)[i === 1 ? 1 : 0];
        return u.effect ? effectOpDoek(doek, u.effect, i) : doek;
      }));
    }
    legerBeelden.get(sl).forEach((doek, i) => {
      const c = losDoek(doek);
      c.className = `leger-doek leger-doek-${i}`;
      vak.append(c);
    });
  } catch { /* geen voorbeeld */ }
  return vak;
}

function tekenLeger(inhoud) {
  const st = schatkist.stand();
  const nu = legerStijl() ? schatkist.gekozen('leger') : null;
  for (const u of LEGER) {
    const sl = u.naam ? `leger:${u.naam}` : null;
    const heeft = !sl || schatkist.heeft(sl);
    const draagt = (u.naam || null) === (nu || null);
    const kaart = maak('div', 'winkel-kaart held leger');
    kaart.dataset.n = String(LEGER.indexOf(u) + 1);   // 0.182.0: voor de tests (Skins heeft kopjes ertussen)
    if (draagt) kaart.classList.add('bezit');
    kaart.append(legerVoorbeeld(u));
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', u.titel), maak('p', 'winkel-passief', u.tekst));
    kaart.append(tekst);
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = draagt ? 'Worn' : 'Wear';
      knop.disabled = draagt;
      if (!draagt) knop.addEventListener('click', () => { schatkist.kies('leger', u.naam); geluid.speel('ui_click'); melding(`Your army wears ${u.titel} from your next battle.`); teken(); });
    } else {
      const munt = u.diamanten ? 'diamant' : 'goud', prijs = u.diamanten || u.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => koopUitrusting(u, sl, munt, prijs, 'leger'));
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

// Toren, poort en toren in de gekozen steen. Bewaard per steen.
const burchtBeelden = new Map();
function burchtVoorbeeld(u) {
  const vak = maak('div', 'winkel-beeld burcht-beeld');
  const sl = u.naam || 'oud';
  if (u.effect) vak.classList.add('legendarisch');
  try {
    if (!burchtBeelden.has(sl)) {
      const kl = u.effect ? SLEUTEL : u.kleur;
      const blok = (vorm, hoogte) => stijlBeeld('kasteel.' + vorm, { vorm, hoogte, kleur: u.kleur || kl, legerEffect: u.effect });
      const nieuw = [blok('toren', 78), blok('poort', 58), blok('toren', 78)];
      if (nieuw[0]) burchtBeelden.set(sl, nieuw);
      const stukken = nieuw[0] ? [] : [tekenToren('winkel.t1', { kleur: kl, hoogte: 78 }).beeld, tekenPoort('winkel.p', { kleur: kl, hoogte: 58 }).varianten[0].beeld, tekenToren('winkel.t2', { kleur: kl, hoogte: 78 }).beeld];
      if (!nieuw[0]) burchtBeelden.set(sl, stukken.map((d, i) => (u.effect ? effectOpDoek(d, u.effect, i) : d)));
    }
    burchtBeelden.get(sl).forEach((doek, i) => {
      const c = losDoek(doek);
      c.className = `burcht-doek burcht-doek-${i}`;
      vak.append(c);
    });
  } catch { /* geen voorbeeld */ }
  return vak;
}

function tekenBurchtTab(inhoud) {
  const st = schatkist.stand();
  const nu = burchtStijl() ? schatkist.gekozen('burcht') : null;
  for (const u of BURCHT) {
    const sl = u.naam ? `burcht:${u.naam}` : null;
    const heeft = !sl || schatkist.heeft(sl);
    const draagt = (u.naam || null) === (nu || null);
    const kaart = maak('div', 'winkel-kaart held burcht');
    kaart.dataset.n = String(BURCHT.indexOf(u) + 1);   // 0.182.0: voor de tests (Skins heeft kopjes ertussen)
    if (draagt) kaart.classList.add('bezit');
    kaart.append(burchtVoorbeeld(u));
    const tekst = maak('div', 'winkel-tekst');
    tekst.append(maak('strong', 'winkel-naam', u.titel), maak('p', 'winkel-passief', u.tekst));
    kaart.append(tekst);
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    if (heeft) {
      knop.textContent = draagt ? 'Built' : 'Build';
      knop.disabled = draagt;
      if (!draagt) knop.addEventListener('click', () => { schatkist.kies('burcht', u.naam); geluid.speel('ui_click'); melding(`Your castle is built of ${u.titel} from your next battle.`); teken(); });
    } else {
      const munt = u.diamanten ? 'diamant' : 'goud', prijs = u.diamanten || u.goud;
      prijsKnop(knop, sl, munt, prijs);
      knop.addEventListener('click', () => koopUitrusting(u, sl, munt, prijs, 'burcht'));
    }
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

function koopUitrusting(u, sl, munt, prijs, soort) {
  const klaar = () => {
    schatkist.kies(soort, u.naam);
    melding(soort === 'leger' ? `${u.titel} is yours. Your army wears it from your next battle.` : soort === 'burcht' ? `${u.titel} is yours. Your castle is built of it from your next battle.` : `${u.titel} is yours. Your king wears it from your next battle.`);
  };
  if (munt === 'goud') { koopKronen(sl, prijs, u.titel, klaar); return; }
  const st = schatkist.stand();
  const heb = munt === 'diamant' ? st.diamanten : st.goud;
  if (heb < prijs) {
    geluid.speel('ui_denied');
    melding(`You need ${prijs - heb} more ${munt === 'diamant' ? 'diamonds' : 'Crowns'} for ${u.titel}.`);
    return;
  }
  if (!bevestig || bevestig.sleutel !== sl || bevestig.tot < performance.now()) {
    geluid.speel('ui_click');
    bevestig = { sleutel: sl, tot: performance.now() + 3500 };
    teken();
    setTimeout(() => { if (bevestig && bevestig.sleutel === sl && bevestig.tot <= performance.now() + 50) { bevestig = null; if (scherm && !scherm.hidden) teken(); } }, 3600);
    return;
  }
  bevestig = null;
  if (schatkist.koop(sl, munt === 'diamant' ? { diamanten: prijs } : { goud: prijs })) {
    schatkist.kies(soort, u.naam);
    geluid.speel('unit_unlocked');
    melding(soort === 'leger' ? `${u.titel} is yours. Your army wears it from your next battle.` : soort === 'burcht' ? `${u.titel} is yours. Your castle is built of it from your next battle.` : `${u.titel} is yours. Your king wears it from your next battle.`);
  }
  teken();
}

// 0.182.0: Skins: de uitrusting van je koning, de kleuren van je leger en de steen van je kasteel, elk onder een kopje.
function skinKop(inhoud, tekst) { inhoud.append(maak('div', 'winkel-kopje', tekst)); }
function tekenSkins(inhoud) {
  skinKop(inhoud, 'King');
  tekenKoning(inhoud);
  skinKop(inhoud, 'Army');
  tekenLeger(inhoud);
  skinKop(inhoud, 'Castle');
  tekenBurchtTab(inhoud);
}

// Banieren (0.168.0 in de banierontwerper; 0.182.0 ook hier te koop). Eerst de ontwerper, dan elk onderdeel
// dat geld kost, met een voorbeeld: jouw banier met dat onderdeel erop. Gekocht: knop Use (zet het op je banier).
let profielMod = null;
function tekenBanieren(inhoud) {
  if (!profielMod) {
    inhoud.append(maak('div', 'winkel-leeg', 'Loading...'));
    import('./profiel.js').then((m) => { profielMod = m; if (scherm && !scherm.hidden && tab === 'banieren') teken(); });
    return;
  }
  const P = profielMod;
  const kaart = maak('div', 'winkel-kaart klein');
  const vak = maak('div', 'winkel-banier winkel-beeld');
  vak.append(P.banierSvg(undefined, { maat: 120 }));
  kaart.append(vak, maak('strong', 'winkel-naam', 'Your banner'), maak('p', 'winkel-passief', 'Mix everything you own in the designer.'));
  const knop = maak('button', 'winkel-koop', 'Design banner');
  knop.type = 'button';
  knop.addEventListener('click', () => { geluid.speel('ui_click'); P.open('banier', () => { if (scherm && !scherm.hidden) teken(); }); });
  kaart.append(knop);
  inhoud.append(kaart);
  const nu = P.profiel().banier || P.STANDAARD_BANIER;
  const gezien = new Set();
  for (const deel of P.DELEN) {
    for (const item of deel.lijst) {
      if (!item.goud && !item.diamanten) continue;
      const sl = P.koopSleutel(deel, item);
      if (gezien.has(sl)) continue;   // een kleur staat er maar een keer (je kunt hem overal gebruiken)
      gezien.add(sl);
      const heeft = schatkist.heeft(sl);
      const k = maak('div', 'winkel-kaart klein banier-deel');
      if (heeft) k.classList.add('bezit');
      const v = maak('div', 'winkel-banier winkel-beeld');
      v.append(P.banierSvg({ ...nu, [deel.sleutel]: item.id }, { maat: 120 }));
      k.append(v, maak('strong', 'winkel-naam', item.naam), maak('small', 'winkel-bij', deel.kleur ? 'Colour' : deel.naam));
      const kn = maak('button', 'winkel-koop');
      kn.type = 'button';
      if (heeft) {
        const draagt = nu[deel.sleutel] === item.id;
        kn.textContent = draagt ? 'On your banner' : 'Use';
        kn.disabled = draagt;
        if (!draagt) kn.addEventListener('click', () => { P.zetDeel(deel.sleutel, item.id); geluid.speel('ui_click'); melding(`${item.naam} is on your banner.`); teken(); });
      } else {
        const munt = item.diamanten ? 'diamant' : 'goud', prijs = item.diamanten || item.goud;
        prijsKnop(kn, sl, munt, prijs);
        kn.addEventListener('click', () => {
          const klaar = () => { P.zetDeel(deel.sleutel, item.id); melding(`${item.naam} is yours and on your banner.`); };
          if (munt === 'goud') koopKronen(sl, prijs, item.naam, klaar); else koopDiamanten(sl, prijs, item.naam, klaar);
        });
      }
      k.append(kn);
      inhoud.append(k);
    }
  }
}

function tekenBinnenkort(inhoud, lijst) {
  for (const w of lijst) {
    const kaart = maak('div', 'winkel-kaart klein binnenkort');
    kaart.append(maak('strong', 'winkel-naam', w.naam), maak('p', 'winkel-passief', w.tekst));
    const prijs = maak('div', 'winkel-prijs');
    prijs.append(w.diamanten ? bedrag('diamant', w.diamanten) : bedrag('goud', w.goud));
    kaart.append(prijs, maak('div', 'winkel-lint', 'Coming soon'));
    inhoud.append(kaart);
  }
}

// 0.235.0: elke aanbieding heeft een eigen 3D-beeld, van een handvol tot een volle kist (tools/stijl3d/schat.js).
function buitBeeld(nummer, munten) {
  const vak = maak('div', 'winkel-beeld buit-beeld' + (munten === 'diamant' ? ' diamant' : '')), v = stijlLos('x_buit', nummer);
  if (v) { const c = losDoek(v.beeld); c.className = 'buit-doek'; vak.append(c); } else { const g = maak('div', 'winkel-stapel'); g.append(munt(munten)); vak.append(g); }
  return vak;
}
function tekenSchatkamer(inhoud) {
  // 0.182.0: Crowns voor diamanten, dat werkt al wel.
  const st = schatkist.stand();
  for (const w of schatkist.WISSEL) {
    const sl = `wissel:${w.diamanten}`;
    const kaart = maak('div', 'winkel-kaart klein pakket wissel');
    const groot = buitBeeld(schatkist.WISSEL.indexOf(w), 'goud');
    kaart.append(groot, maak('strong', 'winkel-naam', `${getal(w.goud)} Crowns`));
    const bonus = w.goud - w.diamanten * schatkist.KROONKOERS;
    if (bonus > 0) kaart.append(maak('div', 'winkel-lint', `+${Math.round((bonus / (w.diamanten * schatkist.KROONKOERS)) * 100)}%`));
    const knop = maak('button', 'winkel-koop');
    knop.type = 'button';
    const wacht = bevestig && bevestig.sleutel === sl && bevestig.tot > performance.now();
    if (wacht) { knop.classList.add('bevestig'); knop.append(document.createTextNode('Confirm '), bedrag('diamant', w.diamanten)); }
    else knop.append(bedrag('diamant', w.diamanten));
    if (st.diamanten < w.diamanten) knop.classList.add('te-weinig');
    knop.addEventListener('click', () => {
      if (schatkist.stand().diamanten < w.diamanten) { geluid.speel('ui_denied'); melding(`You need ${w.diamanten - schatkist.stand().diamanten} more diamonds.`); return; }
      if (!bevestig || bevestig.sleutel !== sl || bevestig.tot < performance.now()) { wachtOpBevestig(sl); return; }
      bevestig = null;
      if (schatkist.wissel(w.diamanten, w.goud)) { geluid.speel('unit_unlocked'); melding(`${getal(w.goud)} Crowns added to your purse.`); }
      teken();
    });
    kaart.append(knop);
    inhoud.append(kaart);
  }
  for (const p of SCHATKAMER) {
    const kaart = maak('div', 'winkel-kaart klein pakket');
    const groot = buitBeeld(schatkist.WISSEL.length + SCHATKAMER.indexOf(p), p.goud ? 'goud' : 'diamant');
    kaart.append(groot, maak('strong', 'winkel-naam', p.naam));
    const hoeveel = maak('div', 'winkel-prijs');
    hoeveel.append(p.goud ? bedrag('goud', p.goud) : bedrag('diamant', p.diamanten));
    kaart.append(hoeveel);
    const knop = maak('button', 'winkel-koop', p.prijs);
    knop.type = 'button';
    knop.addEventListener('click', () => { geluid.speel('ui_denied'); melding('The Treasury is not open yet. Real purchases come in a later update.'); });
    kaart.append(knop);
    inhoud.append(kaart);
  }
}

function teken() {
  if (!scherm) return;
  for (const k of scherm.querySelectorAll('.winkel-tab')) k.classList.toggle('actief', k.dataset.tab === tab);
  const inhoud = scherm.querySelector('.winkel-inhoud');
  const scroll = inhoud.scrollLeft;
  inhoud.replaceChildren();
  inhoud.dataset.tab = tab;
  if (tab === 'helden') tekenHelden(inhoud);
  else if (tab === 'wonders') tekenWonderen(inhoud);
  else if (tab === 'troepen') tekenTroepen(inhoud);
  else if (tab === 'vesting') tekenVesting(inhoud);
  else if (tab === 'muren') tekenMuren(inhoud);
  else if (tab === 'schatkamer') tekenSchatkamer(inhoud);
  else if (tab === 'skins') tekenSkins(inhoud);
  else if (tab === 'koning') tekenKoning(inhoud);
  else if (tab === 'leger') tekenLeger(inhoud);
  else if (tab === 'burcht') tekenBurchtTab(inhoud);
  else if (tab === 'banieren') tekenBanieren(inhoud);
  else tekenBinnenkort(inhoud, BINNENKORT[tab]);
  inhoud.scrollLeft = scroll;
  const uitleg = {
    helden: 'New heroes for diamonds. Tap a card to see the hero in battle.',
    troepen: 'New soldiers for your barracks. Tap a card to see him in battle.',
    vesting: 'Traps and defences for your castle. Once bought, they are in your build bar under Castle.',
    muren: 'New walls, towers and gates. Once bought, find them under Castle.',
    wonders: 'Wonders for your Architect Guild. Tap a card to see it in your town.',
    skins: 'Looks for your king, your army and your castle.',
    koning: 'Armour for your king. Only his figure in battle changes.',
    banieren: 'Shapes, colours, signs and effects for your banner. Tap Use to put it on.',
    leger: 'Colours for your whole army, your king included.',
    burcht: 'Stone for your walls, towers, gate and keep.',
    schatkamer: 'Trade diamonds for Crowns. Real money comes later.',
  }[tab];
  scherm.querySelector('.winkel-uitleg').textContent = uitleg;
}

function bouwScherm() {
  scherm = maak('div');
  scherm.id = 'winkel';
  scherm.hidden = true;
  const terug = maak('button', 'winkel-terug');
  terug.type = 'button';
  terug.setAttribute('aria-label', 'Back');
  terug.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L4 12l7 7v-4.2h9V9.2h-9z"/></svg>';
  terug.addEventListener('click', () => { geluid.speel('ui_click'); sluit(); });
  const kop = maak('div', 'winkel-kop');
  kop.append(maak('strong', 'winkel-titel', 'Store'), maak('span', 'winkel-uitleg'));
  const tabs = maak('div', 'winkel-tabs');
  for (const t of TABS) {
    const k = maak('button', 'winkel-tab', t.naam);
    k.type = 'button';
    k.dataset.tab = t.sleutel;
    k.addEventListener('click', () => { if (tab === t.sleutel) return; geluid.speel('ui_click'); tab = t.sleutel; bevestig = null; scherm.querySelector('.winkel-inhoud').scrollLeft = 0; teken(); });
    tabs.append(k);
  }
  const inhoud = maak('div', 'winkel-inhoud');
  scherm.append(terug, kop, maakTellers(), tabs, inhoud, maak('div', 'winkel-melding'));
  document.body.append(scherm);
  schatkist.opVerandering(() => { if (!scherm.hidden) teken(); });
}

let naSluiten = null;
export function open(tabNaam = 'helden', opSluit = null) {
  if (!scherm) bouwScherm();
  tab = ['koning', 'leger', 'burcht'].includes(tabNaam) ? 'skins' : tabNaam;   // 0.182.0: samen in Skins
  bevestig = null;
  naSluiten = opSluit;
  scherm.hidden = false;
  teken();
}
export function sluit() {
  if (!scherm || scherm.hidden) return;
  scherm.hidden = true;
  const f = naSluiten; naSluiten = null;
  if (f) f();
}
export const isOpen = () => !!scherm && !scherm.hidden;

// Op het beginscherm: tellers rechtsboven en de knop Store.
export function zetOpBeginscherm() {
  const titel = document.getElementById('titelscherm');
  if (!titel || document.getElementById('titel-schat')) return;
  const vak = maak('div');
  vak.id = 'titel-schat';
  const knop = maak('button', 'winkel-open', 'Store');
  knop.type = 'button';
  knop.id = 'titel-winkel';
  knop.addEventListener('click', () => { geluid.speel('ui_click'); open(); });
  vak.append(maakTellers(), knop);
  titel.append(vak);
}

// In het venster na een gewonnen level: wat je verdiende, de munten tellen op.
// beloning = { goud, diamanten, eerste, campagneUit } of null (dan weg).
export function toonBeloning(beloning) {
  const einde = document.getElementById('einde');
  if (!einde) return;
  let regel = document.getElementById('einde-schat');
  if (!regel) {
    regel = maak('div');
    regel.id = 'einde-schat';
    const knoppen = einde.querySelector('.knoppen');
    einde.insertBefore(regel, knoppen);
  }
  if (!beloning) { regel.hidden = true; return; }
  regel.hidden = false;
  regel.replaceChildren();
  const g = bedrag('goud', 0), d = bedrag('diamant', 0);
  const rij = maak('div', 'einde-schat-rij');
  rij.append(maak('small', '', beloning.eerste ? 'Spoils of war' : 'Spoils (won before)'), g);
  if (beloning.diamanten) rij.append(d);
  regel.append(rij);
  if (beloning.campagneUit) regel.append(maak('div', 'einde-schat-extra', `The campaign is won: ${BELONING_UIT} bonus diamonds.`));
  const doelG = beloning.goud, doelD = beloning.diamanten;
  const start = performance.now(), duur = 1400;
  const stap = (nu) => {
    const f = Math.min(1, (nu - start) / duur);
    const e = 1 - (1 - f) ** 3;
    g.lastChild.textContent = getal(Math.round(doelG * e));
    d.lastChild.textContent = getal(Math.round(doelD * e));
    if (f < 1) requestAnimationFrame(stap);
  };
  setTimeout(() => { geluid.speel('coins'); requestAnimationFrame(stap); }, 500);
}
const BELONING_UIT = schatkist.BELONING.campagneUit.diamanten;

// Een korte melding bovenin, bijvoorbeeld na de proloog op de levelkaart.
export function toonBuit(beloning) {
  if (!beloning || (!beloning.goud && !beloning.diamanten)) return;
  const m = maak('div', 'schat-buit');
  m.append(maak('small', '', 'Spoils of war'), bedrag('goud', beloning.goud));
  if (beloning.diamanten) m.append(bedrag('diamant', beloning.diamanten));
  document.body.append(m);
  geluid.speel('coins', { wacht: 300 });
  setTimeout(() => m.classList.add('weg'), 3800);
  setTimeout(() => m.remove(), 4600);
}
