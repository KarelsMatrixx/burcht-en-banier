// BATTLE, ASYNCHROON (0.174.0)
// Je bouwt je eigen kasteel en slaat het op als bouwplan. Een ander valt het aan terwijl de bot het verdedigt;
// jij valt het kasteel van een ander aan. Delen gaat (nog zonder server) met een deelcode die je kopieert en
// verstuurt, bijvoorbeeld via WhatsApp. Later komen dezelfde bouwplannen op een server (claude/plan-online-battle.md).
//
// Een bouwplan: { v: 1, naam, banier, stukken: [[OBJECTNAAM, dx, dy]], leger: [[sleutel, dx, dy]] }
// dx en dy zijn vanaf het midden van de eigen burcht, gezien vanaf de eigen kant. js/kaart.js spiegelt het naar rood.
import { OBJECT } from './kaart.js';

export const EIGEN = 'burcht-banier.battle.eigen';      // jouw opgeslagen kasteel
export const LIJST = 'burcht-banier.battle.lijst';      // kastelen van anderen (via een code): [{ code, ontwerp, gewonnen }]
export const BOUW = 'burcht-banier.battle.bouw';        // het bewaarde spel waarin je je kasteel bouwt
export const AANVAL = 'burcht-banier.battle.aanval';    // het bewaarde spel van een aanval
export const MODUS = 'burcht-banier.battle.modus';      // welke Battle-modus erbij hoort

// Wat mag in een bouwplan. Alles wat een speler zelf kan bouwen, behalve wonderen (die zijn per speler gekocht).
const MAG = new Set(['MUUR', 'POORT', 'WACHTTOREN', 'TOREN', 'MOORDGATENTOREN', 'HOUTHAKKER', 'ZAGERIJ', 'STEENGROEVE', 'KOPERMIJN', 'TARWEVELD',
  'BAKKERIJ', 'BOOMGAARD', 'WONING', 'VOORRAADKAMER', 'KAZERNE', 'STAL', 'BELEGERINGSWERKPLAATS', 'MAGIERTOREN', 'HOPVELD', 'KROEG']);
const NAAM_VAN = new Map(Object.entries(OBJECT).map(([naam, nr]) => [nr, naam]));
export const GRENS = { straal: 14, stukken: 260, leger: 60 };   // startwaarden van Claude

const lees = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// Leg je eigen kasteel vast vanuit het lopende spel: alles van jou (eigenaar 1) binnen de straal rond je burcht,
// en je soldaten daar (geen helden, geen belegering die niet kan verdedigen).
export function legVast({ kaart, leger, soorten, naam = '', banier = null }) {
  const B = kaart.breedte;
  const m = kaart.start[0];
  const stukken = [];
  const R = GRENS.straal;
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) continue;
      const x = m.x + dx, y = m.y + dy;
      if (x < 0 || y < 0 || x >= B || y >= kaart.hoogte) continue;
      const i = y * B + x;
      if (kaart.eigenaar[i] !== 1) continue;
      const n = NAAM_VAN.get(kaart.object[i]);
      if (n && MAG.has(n)) stukken.push([n, dx, dy]);
    }
  }
  const mannen = [];
  for (const e of leger.soldaten()) {
    const def = soorten[e.soldaat.sleutel] || {};
    if (def.held || def.alleenBouw || def.kazerne === 'belegering' || def.metgezel) continue;
    const dx = Math.floor(e.x) - m.x, dy = Math.floor(e.y) - m.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > R) continue;
    mannen.push([e.soldaat.sleutel, dx, dy]);
  }
  return schoon({ v: 1, naam, banier, stukken: stukken.slice(0, GRENS.stukken), leger: mannen.slice(0, GRENS.leger) }, soorten);
}

// Alleen wat klopt blijft over (ook voor een code van een ander: nooit zomaar vertrouwen).
export function schoon(o, soorten) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const R = GRENS.straal;
  const getal = (n) => Number.isInteger(n) && Math.abs(n) <= R;
  const gezien = new Set();
  const stukken = (Array.isArray(o.stukken) ? o.stukken : []).filter((s) => Array.isArray(s) && MAG.has(s[0]) && getal(s[1]) && getal(s[2])
    && !(Math.abs(s[1]) <= 1 && Math.abs(s[2]) <= 1) && !gezien.has(`${s[1]},${s[2]}`) && gezien.add(`${s[1]},${s[2]}`)).slice(0, GRENS.stukken).map((s) => [s[0], s[1], s[2]]);
  const leger = (Array.isArray(o.leger) ? o.leger : []).filter((s) => Array.isArray(s) && typeof s[0] === 'string' && (!soorten || (soorten[s[0]] && !soorten[s[0]].held)) && getal(s[1]) && getal(s[2]))
    .slice(0, GRENS.leger).map((s) => [s[0], s[1], s[2]]);
  const naam = typeof o.naam === 'string' ? o.naam.replace(/[^\p{L}\p{N} '.-]/gu, '').slice(0, 18) : '';
  const banier = o.banier && typeof o.banier === 'object' ? Object.fromEntries(Object.entries(o.banier).filter(([k, v]) => typeof k === 'string' && typeof v === 'string' && k.length < 16 && v.length < 16)) : null;
  return { v: 1, naam, banier, stukken, leger };
}

// Deelcode: "AV1-" + base64 van de JSON (url-veilig). Kort genoeg voor een bericht.
export function naarCode(o) {
  const tekst = JSON.stringify(o);
  const b = btoa(unescape(encodeURIComponent(tekst))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `AV1-${b}`;
}
export function uitCode(code, soorten) {
  try {
    const c = String(code || '').trim().replace(/\s+/g, '');
    const m = /AV1-([A-Za-z0-9_-]+)/.exec(c);
    if (!m) return null;
    const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const tekst = decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4))));
    return schoon(JSON.parse(tekst), soorten);
  } catch { return null; }
}

export const eigen = () => lees(EIGEN);
export const zetEigen = (o) => schrijf(EIGEN, o);
export const lijst = () => { const l = lees(LIJST); return Array.isArray(l) ? l : []; };
export function voegToe(o) {
  const code = naarCode(o);
  const l = lijst().filter((x) => x.code !== code);
  l.unshift({ code, ontwerp: o, gewonnen: false });
  schrijf(LIJST, l.slice(0, 20));
  return code;
}
export function markeerGewonnen(code) {
  const l = lijst();
  const x = l.find((y) => y.code === code);
  if (!x || x.gewonnen) return false;
  x.gewonnen = true;
  schrijf(LIJST, l);
  return true;
}
export function ontwerpVan(code, soorten) {
  const o = code === 'eigen' ? eigen() : (lijst().find((x) => x.code === code) || {}).ontwerp;
  return o ? schoon(o, soorten) : null;
}

// Het kasteelrecept voor js/kaart.js: geen ringmuur (kamp), een vrij erf zo groot als het plan, en de stukken.
export function kasteelRecept(o) {
  const ver = Math.max(3, ...o.stukken.map((s) => Math.max(Math.abs(s[1]), Math.abs(s[2]))));
  return { naam: o.naam ? `${o.naam}'s castle` : 'Castle', kamp: true, ringen: [{ maat: ver, poorten: [] }], vrij: o.stukken };
}
// Het garnizoen voor js/strijd.js (R.ontwerpGarnizoen): absolute plekken bij de burcht van rood (gespiegeld).
export function garnizoen(o, kaart) {
  const m = kaart.start[1];
  return o.leger.map(([sleutel, dx, dy]) => [sleutel, m.x - dx, m.y - dy]);
}
// Hoeveel van elk: voor de kaartjes in het menu.
export function telling(o) {
  const t = { muren: 0, torens: 0, poorten: 0, gebouwen: 0, soldaten: o.leger.length };
  for (const [n] of o.stukken) {
    if (n === 'MUUR') t.muren++;
    else if (n === 'POORT') t.poorten++;
    else if (/TOREN/.test(n)) t.torens++;
    else t.gebouwen++;
  }
  return t;
}

// De klok van een aanval: na `minuten` heb je verloren. Doel-module zoals js/endless.js.
export function maakAanvalKlok({ minuten = 15, strijd, toonTaak = () => {}, opslagSleutel = 'burcht-banier.battle.klok' }) {
  let tijd = 0;
  try { const t = Number(localStorage.getItem(opslagSleutel)); if (Number.isFinite(t) && t > 0) tijd = t; } catch { /* nieuw */ }
  const totaal = minuten * 60;
  let laatstGetoond = -1;
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return {
    start() { toonTaak(`Defeat the enemy king within ${minuten} minutes.`); },
    stap(dt) {
      if (strijd.uitslag()) return;
      tijd += dt;
      const over = Math.max(0, totaal - tijd);
      if (Math.floor(tijd) !== laatstGetoond) {
        laatstGetoond = Math.floor(tijd);
        if (laatstGetoond % 5 === 0) { try { localStorage.setItem(opslagSleutel, String(tijd)); } catch { /* geen opslag */ } }
      }
      if (over <= 0) strijd.beslis('verloren', { staak: true });
    },
    wis() { tijd = 0; try { localStorage.removeItem(opslagSleutel); } catch { /* */ } },
    klaar() { try { localStorage.removeItem(opslagSleutel); } catch { /* */ } },
    stand: () => ({ tijd, over: Math.max(0, totaal - tijd), tekst: mmss(Math.max(0, totaal - tijd)) }),
    omschrijving: () => `Time left: ${mmss(Math.max(0, totaal - tijd))}`,
  };
}
