// DE SCHATKIST (0.150.0): goud en diamanten buiten de levels. In het spel heet dit goud Crowns (0.162.0);
// in de code blijft het `goud`.
// Dit goud staat los van het goud in een level (de voorraad van je burcht).
// Je verdient het door levels te winnen en geeft het uit in de Store (js/winkel.js).
// Alles staat in localStorage, dus alleen op deze telefoon. Voor echt geld is later
// een server nodig (zie claude/plan-winkel-goud-diamanten.md).

const SLEUTEL = 'burcht-banier.schatkist';

// Beloning per campagnelevel. Startwaarden van Claude, na te lezen en af te stellen.
export const BELONING = {
  proloog: { goud: 100, diamanten: 2 },
  level: (id) => ({ goud: 150 + 50 * id, diamanten: 3 }),   // level 1 t/m 9
  laatste: { goud: 1000, diamanten: 15 },                     // level 10
  campagneUit: { goud: 0, diamanten: 25 },                    // eenmalig, bij het winnen van het laatste level
  opnieuw: 0.25,                                              // een gewonnen level nog eens winnen: een kwart van het goud, geen diamanten
};
export const LAATSTE_LEVEL = 10;

const leeg = () => ({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [] });

function lees() {
  try {
    const v = JSON.parse(localStorage.getItem(SLEUTEL));
    if (!v || typeof v !== 'object') return leeg();
    return {
      goud: Number.isFinite(v.goud) ? Math.max(0, Math.floor(v.goud)) : 0,
      diamanten: Number.isFinite(v.diamanten) ? Math.max(0, Math.floor(v.diamanten)) : 0,
      eerste: Array.isArray(v.eerste) ? v.eerste.filter(Number.isInteger) : [],
      bezit: Array.isArray(v.bezit) ? v.bezit.filter((s) => typeof s === 'string') : [],
      standard: Array.isArray(v.standard) ? v.standard.filter((s) => typeof s === 'string') : [],
      gekozen: v.gekozen && typeof v.gekozen === 'object' ? v.gekozen : {},
    };
  } catch { return leeg(); }
}

function schrijf(v) {
  try { localStorage.setItem(SLEUTEL, JSON.stringify(v)); } catch { /* vol of geblokkeerd: dan maar niet bewaard */ }
  for (const f of luisteraars) { try { f(stand()); } catch { /* een kapotte luisteraar mag de rest niet stoppen */ } }
}

const luisteraars = new Set();
// Een functie die elke keer wordt aangeroepen als goud of diamanten veranderen.
export function opVerandering(f) { luisteraars.add(f); return () => luisteraars.delete(f); }

export function stand() { const v = lees(); return { goud: v.goud, diamanten: v.diamanten }; }
export const heeft = (sleutel) => lees().bezit.includes(sleutel);
export const bezit = () => lees().bezit.slice();
export const standardGewonnen = () => lees().standard.slice();   // 0.168.0: slagveld:moeilijkheid, voor het profiel

// Wat een gewonnen level oplevert, zonder iets te veranderen.
export function berekenBeloning(id) {
  const v = lees();
  const eerste = !v.eerste.includes(id);
  const basis = id === 0 ? BELONING.proloog : id >= LAATSTE_LEVEL ? BELONING.laatste : BELONING.level(id);
  if (!eerste) return { goud: Math.max(5, Math.round(basis.goud * BELONING.opnieuw / 5) * 5), diamanten: 0, eerste: false, campagneUit: false };
  const uit = id >= LAATSTE_LEVEL;
  return {
    goud: basis.goud + (uit ? BELONING.campagneUit.goud : 0),
    diamanten: basis.diamanten + (uit ? BELONING.campagneUit.diamanten : 0),
    eerste: true,
    campagneUit: uit,
  };
}

// Een level gewonnen: de beloning gaat in de schatkist. Geeft terug wat erbij kwam.
export function beloonLevel(id) {
  const b = berekenBeloning(id);
  const v = lees();
  v.goud += b.goud;
  v.diamanten += b.diamanten;
  if (b.eerste) v.eerste.push(id);
  schrijf(v);
  return b;
}

// Kopen in de Store. prijs = { goud } of { diamanten }. Geeft true als het lukte.
export function koop(sleutel, prijs) {
  const v = lees();
  if (v.bezit.includes(sleutel)) return false;
  const g = prijs.goud || 0, d = prijs.diamanten || 0;
  if (v.goud < g || v.diamanten < d) return false;
  v.goud -= g;
  v.diamanten -= d;
  v.bezit.push(sleutel);
  schrijf(v);
  return true;
}

// Crowns kopen met diamanten (0.182.0, Karel 9 december). Alleen diamanten naar Crowns, nooit andersom.
// De koers ligt bewust onder de Treasury (ongeveer 34 Crowns per diamant): omwisselen is nooit voordeliger dan direct Crowns kopen.
export const KROONKOERS = 25;
export const WISSEL = [
  { diamanten: 10, goud: 250 },
  { diamanten: 40, goud: 1100 },    // +10%
  { diamanten: 100, goud: 3000 },   // +20%
];
// Zoveel diamanten kost een tekort aan Crowns, naar boven afgerond.
export const aanvulling = (tekort) => (tekort > 0 ? Math.ceil(tekort / KROONKOERS) : 0);
export function wissel(diamanten, goud) {
  const v = lees();
  if (!(diamanten > 0) || !(goud > 0) || v.diamanten < diamanten) return false;
  v.diamanten -= diamanten;
  v.goud += goud;
  schrijf(v);
  return true;
}
// Kopen voor Crowns; is er te weinig, dan gaat de rest van de diamanten (tegen KROONKOERS). Alles of niets.
export function koopAangevuld(sleutel, goudPrijs) {
  const v = lees();
  if (v.bezit.includes(sleutel)) return false;
  const d = aanvulling(goudPrijs - v.goud);
  if (v.diamanten < d) return false;
  v.diamanten -= d;
  v.goud = v.goud + d * KROONKOERS - goudPrijs;
  v.bezit.push(sleutel);
  schrijf(v);
  return true;
}

// Voor tests en later de Treasury: munten erbij (of eraf, met een negatief getal).
export function geef({ goud = 0, diamanten = 0 }) {
  const v = lees();
  v.goud = Math.max(0, v.goud + Math.floor(goud));
  v.diamanten = Math.max(0, v.diamanten + Math.floor(diamanten));
  schrijf(v);
}

// 0.160.1: eenmalig testgeschenk, 10.000 goud en 10.000 diamanten, per opslag dankzij de eigen sleutel.
// 0.206.0: alleen nog in tests (navigator.webdriver). Echte spelers krijgen hun geschenk van de server bij
// het inloggen (js/account.js: haal_geschenk), en alleen Karel de grote som.
const GESCHENK = 'burcht-banier.geschenk.0.160';
try {
  if (navigator.webdriver && !localStorage.getItem(GESCHENK)) {
    localStorage.setItem(GESCHENK, '1');
    geef({ goud: 10000, diamanten: 10000 });
  }
} catch { /* geen opslag: dan geen geschenk */ }

// 0.162.0: Standard gewonnen. Crowns naar moeilijkheid; de eerste winst op een slagveld met die moeilijkheid
// geeft ook diamanten. Startwaarden van Claude, na te lezen.
export const STANDARD = { rustig: { goud: 100, diamanten: 1 }, normaal: { goud: 200, diamanten: 2 }, zwaar: { goud: 300, diamanten: 3 } };
export function beloonStandard(slagveld, profiel) {
  const v = lees();
  const b = STANDARD[profiel] || STANDARD.normaal;
  const sleutel = `${slagveld}:${profiel}`;
  const eerste = !!slagveld && !v.standard.includes(sleutel);
  const buit = { goud: b.goud, diamanten: eerste ? b.diamanten : 0, eerste, campagneUit: false };
  v.goud += buit.goud;
  v.diamanten += buit.diamanten;
  if (eerste) v.standard.push(sleutel);
  schrijf(v);
  return buit;
}

// 0.164.0: wat je draagt (bijvoorbeeld de uitrusting van je koning). Alleen iets wat je bezit, of niets (standaard).
export function gekozen(soort) {
  try { const g = JSON.parse(localStorage.getItem(SLEUTEL) || '{}').gekozen || {}; return typeof g[soort] === 'string' ? g[soort] : null; } catch { return null; }
}
export function kies(soort, naam) {
  const v = lees();
  if (naam && !v.bezit.includes(`${soort}:${naam}`)) return false;
  let ruw = {};
  try { ruw = JSON.parse(localStorage.getItem(SLEUTEL) || '{}') || {}; } catch { ruw = {}; }
  const gekozen = { ...(ruw.gekozen || {}) };
  if (naam) gekozen[soort] = naam; else delete gekozen[soort];
  schrijf({ ...v, gekozen });
  return true;
}
