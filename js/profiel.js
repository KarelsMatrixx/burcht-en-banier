// PROFIEL, BANIER EN INVENTORY (0.168.0)
// - Profiel: naam, je banier, voortgang. Alleen op deze telefoon (localStorage); online accounts komen met Battle.
// - Banierontwerper: vorm, verdeling, kleuren, teken, rand en effect. Basisonderdelen gratis, de rest te koop
//   met Crowns of diamanten (zelfde schatkist als de Store, sleutel banier:<deel>:<id>).
// - Inventory: alles wat je hebt aan eenheden, helden, kasteel, gebouwen, wonderen en uitrusting.
//   De lijst zelf komt uit main.js (koppel), want daar staan de figuren en de campagne.
// Ontwerp: claude/plan-menu-modes-online.md. Alle Engelse namen, prijzen en kleuren zijn voorstellen van Claude.
import * as schatkist from './schatkist.js';
import { geluid } from './geluid.js';
import { maakTellers } from './winkel.js';
import { profielBlok, haalScorebord, ingelogd, loginGoogle, inAppBrowser } from './account.js';
import { mijnPunten, PUNTEN } from './punten.js';
import { tekenVrienden, wachtend as vriendenWachtend, opVerandering2 as opVriendenVerandering } from './vrienden.js';

const SLEUTEL = 'burcht-banier.profiel';
const NS = 'http://www.w3.org/2000/svg';

// ---------- De onderdelen van een banier ----------
export const KLEUREN = [
  { id: 'blauw', naam: 'Royal Blue', kleur: '#2f5fc4' },
  { id: 'marine', naam: 'Navy', kleur: '#1d2f6b' },
  { id: 'wit', naam: 'White', kleur: '#ece6d6' },
  { id: 'goud', naam: 'Gold', kleur: '#d9a63a' },
  { id: 'groen', naam: 'Green', kleur: '#2f6b3a' },
  { id: 'zwart', naam: 'Black', kleur: '#1d1d22' },
  { id: 'zilver', naam: 'Silver', kleur: '#9aa3ad' },
  { id: 'bruin', naam: 'Brown', kleur: '#6b4a2b' },
  { id: 'paars', naam: 'Royal Purple', kleur: '#6a3a8a', goud: 200 },
  { id: 'teal', naam: 'Sea Teal', kleur: '#1f7f86', goud: 200 },
  { id: 'koper', naam: 'Copper', kleur: '#b5652b', goud: 200 },
  { id: 'hemel', naam: 'Sky', kleur: '#7fb2e5', goud: 200 },
];
// Rood ontbreekt met opzet: rood is de vijand (net als bij de legerkleuren).

const VORMEN = [
  { id: 'punt', naam: 'Point', pad: 'M10 12H90V110L50 132L10 110Z' },
  { id: 'recht', naam: 'Square', pad: 'M10 12H90V130H10Z' },
  { id: 'schild', naam: 'Shield', pad: 'M10 12H90V72C90 106 70 121 50 132C30 121 10 106 10 72Z' },
  { id: 'zwaluw', naam: 'Swallowtail', pad: 'M10 12H90V132L50 106L10 132Z', goud: 100 },
  { id: 'tongen', naam: 'Tongues', pad: 'M10 12H90V130L77 114L63 130L50 114L37 130L23 114L10 130Z', goud: 200 },
];

const VERDELINGEN = [
  { id: 'effen', naam: 'Plain', vlak: '' },
  { id: 'gedeeld', naam: 'Halves', vlak: '<rect x="50" y="0" width="50" height="140"/>' },
  { id: 'doorsneden', naam: 'Fess', vlak: '<rect x="0" y="70" width="100" height="70"/>' },
  { id: 'kwartier', naam: 'Quarters', vlak: '<rect x="50" y="0" width="50" height="70"/><rect x="0" y="70" width="50" height="70"/>' },
  { id: 'schuin', naam: 'Bend', vlak: '<polygon points="0,4 18,0 100,104 100,140 82,140 0,36"/>' },
  { id: 'keper', naam: 'Chevron', vlak: '<polygon points="0,98 50,58 100,98 100,124 50,84 0,124"/>', goud: 150 },
  { id: 'kruis', naam: 'Saltire', vlak: '<polygon points="0,0 16,0 100,124 100,140 84,140 0,16"/><polygon points="100,0 84,0 0,124 0,140 16,140 100,16"/>', goud: 150 },
  { id: 'golven', naam: 'Waves', vlak: '<path d="M0 70Q12.5 58 25 70T50 70T75 70T100 70V140H0Z"/>', goud: 250 },
  { id: 'schaak', naam: 'Checky', vlak: (() => { let s = ''; for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) s += `<rect x="${x * 20}" y="${y * 20}" width="20" height="20"/>`; return s; })(), diamanten: 20 },
];

// Tekens: getekend rond (0,0), ongeveer van -20 tot 20.
const ster = (n, r1, r2) => { const p = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1; const h = (Math.PI * i) / n - Math.PI / 2; p.push(`${(Math.cos(h) * r).toFixed(1)},${(Math.sin(h) * r).toFixed(1)}`); } return p.join(' '); };
const TEKENS = [
  { id: 'geen', naam: 'None', svg: '' },
  { id: 'toren', naam: 'Tower', svg: '<path d="M-12 20V-6H-14V-17H-9V-12H-4V-17H4V-12H9V-17H14V-6H12V20Z"/><path class="donker" d="M-4 20V10A4 4 0 0 1 4 10V20Z"/><rect class="donker" x="-2" y="-4" width="4" height="6"/>' },
  { id: 'zwaard', naam: 'Sword', svg: '<path d="M0 -23L3.5 -17V8H-3.5V-17Z"/><rect x="-11" y="8" width="22" height="4" rx="1.5"/><rect x="-2" y="12" width="4" height="7"/><circle cx="0" cy="21.5" r="3"/>' },
  { id: 'kroon', naam: 'Crown', svg: '<path d="M-17 9L-19 -11L-9 -1L0 -15L9 -1L19 -11L17 9Z"/><rect x="-17" y="9" width="34" height="7" rx="1"/><circle cx="-19" cy="-12" r="2.6"/><circle cx="0" cy="-16" r="2.6"/><circle cx="19" cy="-12" r="2.6"/><circle class="donker" cx="0" cy="12.5" r="2"/>' },
  { id: 'ster', naam: 'Star', svg: `<polygon points="${ster(5, 21, 8.5)}"/>` },
  { id: 'maan', naam: 'Moon', svg: '<path d="M7 -19A20 20 0 1 0 7 19A15 15 0 1 1 7 -19Z"/>' },
  { id: 'kruis', naam: 'Cross', svg: '<path d="M-4 -20H4V-6H18V2H4V20H-4V2H-18V-6H-4Z"/>' },
  { id: 'boom', naam: 'Oak', svg: '<rect x="-3" y="4" width="6" height="17"/><circle cx="0" cy="-7" r="11"/><circle cx="-11" cy="-1" r="8"/><circle cx="11" cy="-1" r="8"/><circle cx="0" cy="-17" r="7"/>', goud: 200 },
  { id: 'adelaar', naam: 'Eagle', svg: '<path d="M-2 -4L-21 -15L-18 -8L-22 -4L-16 0L-20 4L-11 4L-4 9Z"/><path d="M2 -4L21 -15L18 -8L22 -4L16 0L20 4L11 4L4 9Z"/><ellipse cx="0" cy="3" rx="5" ry="11"/><circle cx="0" cy="-12" r="4.5"/><path d="M3 -12L7 -10L3 -9Z"/><path d="M-6 12L0 22L6 12Z"/><circle class="donker" cx="1.2" cy="-13" r="1"/>', goud: 300 },
  { id: 'leeuw', naam: 'Lion', svg: `<polygon points="${ster(14, 21, 15)}"/><circle cx="0" cy="1" r="12" class="vlak"/><circle class="donker" cx="-4.5" cy="-2" r="1.6"/><circle class="donker" cx="4.5" cy="-2" r="1.6"/><path class="donker" d="M-3 3H3L0 7Z"/><path class="lijn" d="M0 7V9M-4 10Q0 13 4 10"/><path d="M-11 -9L-8 -14L-5 -10Z"/><path d="M11 -9L8 -14L5 -10Z"/>`, goud: 300 },
];

const RANDEN = [
  { id: 'geen', naam: 'None' },
  { id: 'goud', naam: 'Gold', kleur: '#e0b94a' },
  { id: 'zilver', naam: 'Silver', kleur: '#c8ccd2' },
  { id: 'zwart', naam: 'Black', kleur: '#141418' },
  { id: 'gekarteld', naam: 'Notched Gold', kleur: '#e0b94a', streep: true, goud: 150 },
];

// Effecten: alleen in het menu te zien (profiel, ontwerper, knop op het beginscherm). Diamanten: echt bijzonder.
const EFFECTEN = [
  { id: 'geen', naam: 'None' },
  { id: 'wapper', naam: 'Living Banner', tekst: 'It waves in the wind.', diamanten: 40 },
  { id: 'gloed', naam: 'Golden Glow', tekst: 'A warm golden light around it.', diamanten: 60 },
  { id: 'sterren', naam: 'Starlight', tekst: 'Sparkling stars on the cloth.', diamanten: 80 },
];

export const DELEN = [
  { sleutel: 'vorm', naam: 'Shape', lijst: VORMEN },
  { sleutel: 'verdeling', naam: 'Pattern', lijst: VERDELINGEN },
  { sleutel: 'kleur1', naam: 'Colour', lijst: KLEUREN, kleur: true },
  { sleutel: 'kleur2', naam: 'Second colour', lijst: KLEUREN, kleur: true },
  { sleutel: 'teken', naam: 'Sign', lijst: TEKENS },
  { sleutel: 'tekenKleur', naam: 'Sign colour', lijst: KLEUREN, kleur: true },
  { sleutel: 'rand', naam: 'Border', lijst: RANDEN },
  { sleutel: 'effect', naam: 'Effect', lijst: EFFECTEN },
];
// De koopsleutel: kleuren delen er één, ongeacht waar je ze gebruikt.
export const koopSleutel = (deel, item) => `banier:${deel.kleur ? 'kleur' : deel.sleutel}:${item.id}`;
const isGratis = (item) => !item.goud && !item.diamanten;
const bezitDeel = (deel, item) => isGratis(item) || schatkist.heeft(koopSleutel(deel, item));

export const STANDAARD_BANIER = { vorm: 'punt', verdeling: 'effen', kleur1: 'blauw', kleur2: 'goud', teken: 'toren', tekenKleur: 'goud', rand: 'goud', effect: 'geen' };

// ---------- Opslag ----------
function lees() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(SLEUTEL)); } catch { v = null; }
  const naam = v && typeof v.naam === 'string' ? v.naam.slice(0, 18) : '';
  const banier = { ...STANDAARD_BANIER };
  if (v && v.banier && typeof v.banier === 'object') {
    for (const deel of DELEN) {
      const item = deel.lijst.find((i) => i.id === v.banier[deel.sleutel]);
      if (item && bezitDeel(deel, item)) banier[deel.sleutel] = item.id;   // alleen wat je bezit
    }
  }
  return { naam, banier };
}
function schrijf(v) {
  try { localStorage.setItem(SLEUTEL, JSON.stringify(v)); } catch { /* vol of geblokkeerd */ }
  for (const f of luisteraars) { try { f(v); } catch { /* verder */ } }
}
const luisteraars = new Set();
export const profiel = () => lees();
export function zetNaam(naam) { const v = lees(); v.naam = String(naam || '').replace(/\s+/g, ' ').trim().slice(0, 18); schrijf(v); }
export function zetDeel(sleutel, id) {
  const deel = DELEN.find((d) => d.sleutel === sleutel);
  const item = deel && deel.lijst.find((i) => i.id === id);
  if (!item || !bezitDeel(deel, item)) return false;
  const v = lees(); v.banier[sleutel] = id; schrijf(v);
  return true;
}

// ---------- Tekenen ----------
const vind = (lijst, id) => lijst.find((i) => i.id === id) || lijst[0];
let teller = 0;
// Een banier als <svg>. maat = hoogte in pixels. effect: false om het effect weg te laten (kleine plaatjes).
export function banierSvg(b = lees().banier, { maat = 140, effect = true } = {}) {
  const id = `ban${++teller}`;
  const vorm = vind(VORMEN, b.vorm), verd = vind(VERDELINGEN, b.verdeling);
  const k1 = vind(KLEUREN, b.kleur1).kleur, k2 = vind(KLEUREN, b.kleur2).kleur, kt = vind(KLEUREN, b.tekenKleur).kleur;
  const teken = vind(TEKENS, b.teken), rand = vind(RANDEN, b.rand), eff = effect ? vind(EFFECTEN, b.effect) : EFFECTEN[0];
  let sterren = '';
  if (eff.id === 'sterren') for (let i = 0; i < 9; i++) sterren += `<polygon class="fonkel" style="animation-delay:${(i * 0.37).toFixed(2)}s" transform="translate(${18 + ((i * 37) % 66)} ${22 + ((i * 53) % 96)}) scale(0.18)" points="${ster(4, 20, 5)}"/>`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 140');
  svg.setAttribute('class', `banier effect-${eff.id}`);
  svg.setAttribute('height', String(maat));
  svg.setAttribute('width', String(Math.round(maat * 100 / 140)));
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <defs><clipPath id="${id}"><path d="${vorm.pad}"/></clipPath>
      <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>
    <g class="doek">
      <g clip-path="url(#${id})">
        <rect width="100" height="140" fill="${k1}"/>
        <g fill="${k2}">${verd.vlak}</g>
        <g transform="translate(50 62) scale(1.05)" fill="${kt}" stroke="rgba(0,0,0,.35)" stroke-width="0.9" style="--vlak:${k1}">${teken.svg}</g>
        <g fill="#fff8d8">${sterren}</g>
        <rect width="100" height="140" fill="url(#${id}l)"/>
      </g>
      ${rand.kleur ? `<path d="${vorm.pad}" fill="none" stroke="${rand.kleur}" stroke-width="${rand.streep ? 5 : 3.5}" ${rand.streep ? 'stroke-dasharray="4 3"' : ''} stroke-linejoin="round"/>` : ''}
    </g>
    <rect x="4" y="6" width="92" height="6" rx="3" fill="#7a5532" stroke="#2a1706" stroke-width="1"/>
    <circle cx="4" cy="9" r="4" fill="#e0b94a" stroke="#2a1706" stroke-width="1"/><circle cx="96" cy="9" r="4" fill="#e0b94a" stroke="#2a1706" stroke-width="1"/>`;
  return svg;
}

// 0.169.0: de banier als plaatje voor het spel (de burcht). Zonder effect, met de stijl ingebakken
// (de klassen .donker en .lijn staan anders alleen in stijl.css). Geeft een Promise met een <img>.
export function banierBeeld(b = lees().banier, hoogte = 140) {
  const svg = banierSvg(b, { maat: hoogte, effect: false });
  svg.setAttribute('xmlns', NS);
  const stijl = document.createElementNS(NS, 'style');
  stijl.textContent = '.donker{fill:rgba(0,0,0,.55);stroke:none}.lijn{fill:none;stroke:rgba(0,0,0,.6);stroke-width:1.2;stroke-linecap:round}';
  svg.prepend(stijl);
  const tekst = new XMLSerializer().serializeToString(svg);
  const img = new Image();
  img.width = Math.round(hoogte * 100 / 140);
  img.height = hoogte;
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(tekst);
  return (img.decode ? img.decode() : new Promise((ok, mis) => { img.onload = ok; img.onerror = mis; })).then(() => img);
}

// Een klein voorbeeld van één onderdeel voor de knoppen van de ontwerper.
function voorbeeld(deel, item, b) {
  if (deel.kleur) { const s = document.createElement('i'); s.className = 'ban-staal'; s.style.background = item.kleur; return s; }
  if (deel.sleutel === 'effect') {
    const s = document.createElement('i'); s.className = `ban-effect effect-${item.id}`;
    s.textContent = { geen: '–', wapper: '≋', gloed: '☀', sterren: '✦' }[item.id];
    return s;
  }
  const probeer = { ...b, [deel.sleutel]: item.id };
  if (deel.sleutel === 'verdeling' && item.id !== 'effen' && b.kleur1 === b.kleur2) probeer.kleur2 = b.kleur1 === 'goud' ? 'wit' : 'goud';   // anders zie je het patroon niet
  return banierSvg(probeer, { maat: 54, effect: false });
}

// ---------- De knop op het beginscherm ----------
export function zetOpBeginscherm(opInventaris) {
  const vak = document.getElementById('titel-schat');
  if (!vak || document.getElementById('titel-profiel')) return;
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.id = 'titel-profiel';
  knop.className = 'profiel-knop';
  const zet = () => {
    const v = lees();
    knop.replaceChildren(banierSvg(v.banier, { maat: 38, effect: false }), Object.assign(document.createElement('span'), { textContent: v.naam || 'Profile' }));
    const n = vriendenWachtend();
    if (n) { const t = document.createElement('b'); t.className = 'vriend-teller'; t.textContent = String(n); knop.append(t); }
  };
  zet();
  luisteraars.add(zet);
  opVriendenVerandering(zet);
  // Wacht er een vriendverzoek of uitnodiging, dan opent het profiel meteen op Friends.
  knop.addEventListener('click', () => { geluid.speel('ui_click'); open(vriendenWachtend() ? 'vrienden' : 'profiel'); });
  vak.prepend(knop);
  // 0.224.0: Inventory, Scoreboard en Friends zitten als tabs in het profiel; geen eigen knoppen meer.
  // Het rode getal (vriendverzoeken en uitnodigingen) staat nu op de Profile-knop.
  void opInventaris;
}

// ---------- Het scherm ----------
let scherm = null;
let tab = 'profiel';
let bevestig = null;     // { sleutel, tot }
let deelOpen = 'vorm';   // welk onderdeel in de ontwerper
let bron = { inventaris: () => [], stats: () => [] };
let naSluiten = null;
export function koppel(b) { bron = { ...bron, ...b }; }

const maak = (tag, klas, tekst) => { const e = document.createElement(tag); if (klas) e.className = klas; if (tekst !== undefined) e.textContent = tekst; return e; };
const getal = (n) => n.toLocaleString('en-US');
const munt = (soort) => maak('i', `munt munt-${soort}`);
const bedrag = (soort, n) => { const s = maak('span', 'bedrag'); s.append(munt(soort), document.createTextNode(getal(n))); return s; };
function melding(tekst) {
  const m = scherm.querySelector('.winkel-melding');
  m.textContent = tekst;
  m.classList.remove('aan'); void m.offsetWidth; m.classList.add('aan');
}

const TABS = [
  { sleutel: 'profiel', naam: 'Profile', uitleg: 'Your name, your banner and how far you have come.' },
  { sleutel: 'banier', naam: 'Banner', uitleg: 'Design your banner. Basic parts are free; the rest you buy here.' },
  { sleutel: 'inventaris', naam: 'Inventory', uitleg: 'Everything you have: soldiers, heroes, castle, buildings and more.' },
  { sleutel: 'scorebord', naam: 'Scoreboard', uitleg: 'Who has the most points? Win battles to climb.' },
  { sleutel: 'vrienden', naam: 'Friends', uitleg: 'Find friends, see who is online and invite them to a duel.' },
];

function tekenProfiel(inhoud) {
  const v = lees();
  const links = maak('div', 'prof-banier');
  links.append(banierSvg(v.banier, { maat: 230 }));
  const bewerk = maak('button', 'prof-bewerk', 'Edit banner');
  bewerk.type = 'button';
  bewerk.addEventListener('click', () => { geluid.speel('ui_click'); tab = 'banier'; teken(); });
  links.append(bewerk);
  const rechts = maak('div', 'prof-gegevens');
  const label = maak('label', 'prof-naam');
  label.append(maak('small', '', 'Your name'));
  const invoer = maak('input');
  invoer.type = 'text';
  invoer.maxLength = 18;
  invoer.placeholder = 'Choose a name';
  invoer.value = v.naam;
  invoer.autocomplete = 'off';
  invoer.spellcheck = false;
  invoer.addEventListener('change', () => { zetNaam(invoer.value); invoer.value = lees().naam; });
  invoer.addEventListener('keydown', (e) => { if (e.key === 'Enter') invoer.blur(); });
  label.append(invoer);
  rechts.append(label);
  const lijst = maak('dl', 'prof-stats');
  for (const s of bron.stats()) { lijst.append(maak('dt', '', s.naam), maak('dd', '', s.waarde)); }
  rechts.append(lijst);
  rechts.append(profielBlok());   // 0.206.0: account en cloudsave (js/account.js)
  const inv = maak('button', 'prof-bewerk', 'Inventory');
  inv.type = 'button';
  inv.addEventListener('click', () => { geluid.speel('ui_click'); tab = 'inventaris'; teken(); });
  rechts.append(inv);
  inhoud.append(links, rechts);
}

function kies(deel, item) {
  const sl = koopSleutel(deel, item);
  if (bezitDeel(deel, item)) {
    if (lees().banier[deel.sleutel] !== item.id) { zetDeel(deel.sleutel, item.id); geluid.speel('ui_click'); }
    bevestig = null;
    teken();
    return;
  }
  const munt = item.diamanten ? 'diamant' : 'goud';
  const prijs = item.diamanten || item.goud;
  const st = schatkist.stand();
  const heb = munt === 'diamant' ? st.diamanten : st.goud;
  if (heb < prijs) {
    geluid.speel('ui_denied');
    melding(`You need ${getal(prijs - heb)} more ${munt === 'diamant' ? 'diamonds' : 'Crowns'} for ${item.naam}.`);
    return;
  }
  if (!bevestig || bevestig.sleutel !== sl || bevestig.tot < performance.now()) {
    geluid.speel('ui_click');
    bevestig = { sleutel: sl, tot: performance.now() + 3500 };
    melding(`Tap again to buy ${item.naam}.`);
    teken();
    return;
  }
  bevestig = null;
  if (schatkist.koop(sl, munt === 'diamant' ? { diamanten: prijs } : { goud: prijs })) {
    zetDeel(deel.sleutel, item.id);
    geluid.speel('unit_unlocked');
    melding(`${item.naam} is yours.`);
  }
  teken();
}

function tekenBanier(inhoud) {
  const v = lees();
  const links = maak('div', 'prof-banier');
  links.append(banierSvg(v.banier, { maat: 230 }));
  const rechts = maak('div', 'ban-ontwerp');
  const delen = maak('div', 'ban-delen');
  for (const d of DELEN) {
    const k = maak('button', 'ban-deel', d.naam);
    k.type = 'button';
    k.dataset.deel = d.sleutel;
    if (d.sleutel === deelOpen) k.classList.add('actief');
    k.addEventListener('click', () => { if (deelOpen === d.sleutel) return; geluid.speel('ui_click'); deelOpen = d.sleutel; bevestig = null; teken(); });
    delen.append(k);
  }
  const deel = DELEN.find((d) => d.sleutel === deelOpen);
  const keuzes = maak('div', 'ban-keuzes');
  for (const item of deel.lijst) {
    const k = maak('button', 'ban-keuze');
    k.type = 'button';
    k.dataset.id = item.id;
    const heeft = bezitDeel(deel, item);
    if (v.banier[deel.sleutel] === item.id) k.classList.add('gekozen');
    if (!heeft) k.classList.add('dicht');
    if (bevestig && bevestig.sleutel === koopSleutel(deel, item)) k.classList.add('bevestig');
    k.append(voorbeeld(deel, item, v.banier), maak('span', 'ban-naam', item.naam));
    if (!heeft) {
      const prijs = maak('span', 'ban-prijs');
      prijs.append(item.diamanten ? bedrag('diamant', item.diamanten) : bedrag('goud', item.goud));
      k.append(prijs);
    }
    k.addEventListener('click', () => kies(deel, item));
    keuzes.append(k);
  }
  rechts.append(delen, keuzes);
  inhoud.append(links, rechts);
}

function tekenInventaris(inhoud) {
  const lijst = maak('div', 'inv-lijst');
  for (const groep of bron.inventaris()) {
    const heb = groep.items.filter((i) => i.heeft).length;
    const kop = maak('div', 'inv-kop');
    kop.append(maak('strong', '', groep.kop), maak('small', '', `${heb} of ${groep.items.length}`));
    const rij = maak('div', 'inv-rij');
    for (const i of groep.items) {
      const kaart = maak('div', `inv-item${i.heeft ? '' : ' dicht'}`);
      kaart.title = i.heeft ? i.naam : `${i.naam}: ${i.waarom || 'not yet yours'}`;
      const beeld = maak('div', 'inv-beeld');
      if (i.figuur) {
        const c = document.createElement('canvas');
        c.width = i.figuur.width; c.height = i.figuur.height;
        try { c.getContext('2d').drawImage(i.figuur, 0, 0); } catch { /* geen figuur */ }
        beeld.append(c);
      } else if (i.svg) beeld.append(i.svg);
      else if (i.portret) { const img = maak('img'); img.src = i.portret; img.alt = ''; img.decoding = 'async'; beeld.append(img); }
      else if (i.staal) { const s = maak('i', 'ban-staal'); s.style.background = i.staal; beeld.append(s); }
      else beeld.append(maak('span', 'inv-letter', (i.naam || '?')[0]));
      kaart.append(beeld, maak('span', 'inv-naam', i.naam));
      if (!i.heeft) kaart.append(maak('span', 'inv-waarom', i.waarom || ''));
      rij.append(kaart);
    }
    lijst.append(kop, rij);
  }
  // Banieronderdelen die je hebt gekocht
  const gekocht = [];
  for (const d of DELEN) for (const item of d.lijst) if (!isGratis(item) && (!d.kleur || d.sleutel === 'kleur1')) gekocht.push({ d, item });
  const kop = maak('div', 'inv-kop');
  kop.append(maak('strong', '', 'Banner parts'), maak('small', '', `${gekocht.filter(({ d, item }) => bezitDeel(d, item)).length} of ${gekocht.length}`));
  const rij = maak('div', 'inv-rij');
  for (const { d, item } of gekocht) {
    const heeft = bezitDeel(d, item);
    const kaart = maak('div', `inv-item${heeft ? '' : ' dicht'}`);
    const beeld = maak('div', 'inv-beeld');
    beeld.append(voorbeeld(d, item, lees().banier));
    kaart.append(beeld, maak('span', 'inv-naam', item.naam));
    if (!heeft) kaart.append(maak('span', 'inv-waarom', 'In the Banner tab'));
    rij.append(kaart);
  }
  lijst.append(kop, rij);
  inhoud.append(lijst);
}

// ---------- Scorebord (0.222.0) ----------
// Links je eigen punten (van deze telefoon), rechts het bord van de server (js/punten.js, tools/scorebord.sql).
let bord = { rijen: null, fout: '', tijd: 0, laadt: false };
function laadBord(dwing = false) {
  if (bord.laadt || (!dwing && bord.rijen && performance.now() - bord.tijd < 30000)) return;
  bord.laadt = true;
  haalScorebord(50)
    .then((rijen) => { bord = { rijen: Array.isArray(rijen) ? rijen : [], fout: '', tijd: performance.now(), laadt: false }; })
    .catch(() => { bord = { ...bord, fout: 'Could not reach the scoreboard. Check your internet and try again.', laadt: false }; })
    .finally(() => { if (scherm && !scherm.hidden && tab === 'scorebord') teken(); });
}
function tekenScorebord(inhoud) {
  const mijn = mijnPunten();
  const links = maak('div', 'score-mijn');
  links.append(maak('small', '', 'Your points'), maak('strong', 'score-totaal', getal(mijn.totaal)));
  const lijst = maak('dl', 'score-delen');
  for (const d of mijn.delen) {
    const regel = maak('dt', '', d.naam);
    regel.append(maak('small', '', ` ${getal(d.aantal)} x ${PUNTEN[d.sleutel]}`));
    lijst.append(regel, maak('dd', '', getal(d.punten)));
  }
  links.append(lijst);
  if (!ingelogd()) {
    links.append(maak('p', 'score-let', 'Guests are not on the scoreboard. Sign in to join with your name and banner.'));
    if (!inAppBrowser()) links.append(knop('Sign in with Google', () => loginGoogle()));
  } else if (!lees().naam) {
    const k = knop('Choose your name', () => { tab = 'profiel'; teken(); });
    links.append(maak('p', 'score-let', 'You are on the board as "Nameless knight". Choose a name in your profile.'), k);
  }
  const rechts = maak('div', 'score-bord');
  const kop = maak('div', 'score-kop');
  kop.append(maak('span', '', '#'), maak('span', '', 'Player'), maak('span', '', 'Points'));
  rechts.append(kop);
  const rijen = maak('ol', 'score-rijen');
  if (bord.rijen) {
    for (const r of bord.rijen) {
      const li = maak('li', `score-rij${r.ik ? ' ik' : ''}${r.plaats <= 3 ? ` top${r.plaats}` : ''}`);
      const ban = maak('span', 'score-banier');
      ban.append(banierSvg({ ...STANDAARD_BANIER, ...(r.banier && typeof r.banier === 'object' ? r.banier : {}) }, { maat: 30, effect: false }));
      const naam = maak('span', 'score-naam', r.ik ? `${r.naam} (you)` : r.naam);
      li.append(maak('span', 'score-plaats', String(r.plaats)), ban, naam, maak('span', 'score-punten', getal(r.punten || 0)));
      rijen.append(li);
    }
    if (!bord.rijen.length) rijen.append(maak('li', 'score-leeg', 'Nobody has points yet. Be the first!'));
  } else if (!bord.fout) rijen.append(maak('li', 'score-leeg', 'Loading the scoreboard...'));
  if (bord.fout) rijen.append(maak('li', 'score-leeg score-fout', bord.fout));
  rechts.append(rijen);
  const ververs = knop('Refresh', () => { bord.fout = ''; laadBord(true); teken(); });
  ververs.classList.add('score-ververs');
  rechts.append(ververs);
  inhoud.append(links, rechts);
  laadBord();
}
function knop(tekst, f) {
  const k = maak('button', 'prof-bewerk', tekst);
  k.type = 'button';
  k.addEventListener('click', () => { geluid.speel('ui_click'); f(); });
  return k;
}

function teken() {
  if (!scherm) return;
  for (const k of scherm.querySelectorAll('.winkel-tab')) k.classList.toggle('actief', k.dataset.tab === tab);
  const t = TABS.find((x) => x.sleutel === tab);
  scherm.querySelector('.winkel-titel').textContent = t.naam;
  scherm.querySelector('.winkel-uitleg').textContent = t.uitleg;
  const inhoud = scherm.querySelector('.prof-inhoud');
  const scroll = inhoud.querySelector('.ban-keuzes, .inv-lijst, .score-rijen, .vriend-rijen');
  const pos = scroll ? scroll.scrollTop : 0;
  inhoud.replaceChildren();
  inhoud.dataset.tab = tab;
  if (tab === 'profiel') tekenProfiel(inhoud);
  else if (tab === 'banier') tekenBanier(inhoud);
  else if (tab === 'scorebord') tekenScorebord(inhoud);
  else if (tab === 'vrienden') tekenVrienden(inhoud, teken);   // 0.223.0
  else tekenInventaris(inhoud);
  const nieuw = inhoud.querySelector('.ban-keuzes, .inv-lijst, .score-rijen, .vriend-rijen');
  if (nieuw && scroll && scroll.className === nieuw.className) nieuw.scrollTop = pos;
}

function bouwScherm() {
  scherm = maak('div');
  scherm.id = 'profiel';
  scherm.hidden = true;
  const terug = maak('button', 'winkel-terug');
  terug.type = 'button';
  terug.setAttribute('aria-label', 'Back');
  terug.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L4 12l7 7v-4.2h9V9.2h-9z"/></svg>';
  terug.addEventListener('click', () => { geluid.speel('ui_click'); sluit(); });
  const kop = maak('div', 'winkel-kop');
  kop.append(maak('strong', 'winkel-titel', 'Profile'), maak('span', 'winkel-uitleg'));
  const tabs = maak('div', 'winkel-tabs');
  for (const t of TABS) {
    const k = maak('button', 'winkel-tab', t.naam);
    k.type = 'button';
    if (t.sleutel === 'vrienden') { const zetT = () => { const n = vriendenWachtend(); k.replaceChildren(document.createTextNode(t.naam)); if (n) k.append(maak('b', 'vriend-teller', String(n))); }; zetT(); opVriendenVerandering(zetT); }
    k.dataset.tab = t.sleutel;
    k.addEventListener('click', () => { if (tab === t.sleutel) return; geluid.speel('ui_click'); tab = t.sleutel; bevestig = null; teken(); });
    tabs.append(k);
  }
  scherm.append(terug, kop, maakTellers(), tabs, maak('div', 'prof-inhoud'), maak('div', 'winkel-melding'));
  document.body.append(scherm);
  schatkist.opVerandering(() => { if (!scherm.hidden) teken(); });
  // 0.223.0: nieuwe vriendenlijst van de server. Niet tekenen terwijl iemand typt (dan zou het invoerveld verspringen).
  opVriendenVerandering(() => { if (!scherm.hidden && tab === 'vrienden' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.vriend-toevoegen'))) teken(); });
}

export function open(tabNaam = 'profiel', opSluit = null) {
  if (!scherm) bouwScherm();
  tab = TABS.some((t) => t.sleutel === tabNaam) ? tabNaam : 'profiel';
  bevestig = null;
  naSluiten = opSluit;
  scherm.hidden = false;
  teken();
}
export function sluit() {
  if (!scherm || scherm.hidden) return;
  const invoer = scherm.querySelector('.prof-naam input');
  if (invoer && invoer.value !== lees().naam) zetNaam(invoer.value);   // naam bewaren, ook zonder Enter
  scherm.hidden = true;
  const f = naSluiten; naSluiten = null;
  if (f) f();
}
export const isOpen = () => !!scherm && !scherm.hidden;
