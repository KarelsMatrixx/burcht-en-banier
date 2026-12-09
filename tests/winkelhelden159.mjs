// 0.159.0: winkelhelden Amara (leeuw, Roar), Lysbet (Disguise, Backstab) en Hugo (Tunnel).
// node tests/winkelhelden159.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8359;
const UIT = process.env.UIT || '/home/claude';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: ['held:amara', 'held:lysbet', 'held:hugo'] })); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 })); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.beeldGezien', '9'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) {   // soms herlaadt het spel nog een keer en staat het beginscherm er
  await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(800);
}
if (await zichtbaar('#missie-begin')) await p.evaluate(() => document.getElementById('missie-begin').click());
await p.waitForTimeout(800);
await p.evaluate(() => { window.spel.heldenLes && window.spel.heldenLes.sla(); window.spel.ui.verbergVerhaal && window.spel.ui.verbergVerhaal(); });
// Wacht tot het spel echt loopt (soms staat de briefing er nog).
for (let i = 0; i < 40; i++) {
  const n0 = await p.evaluate(() => window.spel.strijd.stapNr());
  await p.waitForTimeout(250);
  if ((await p.evaluate(() => window.spel.strijd.stapNr())) > n0) break;
  if (await zichtbaar('#missie-begin')) await p.evaluate(() => document.getElementById('missie-begin').click());
}
await p.screenshot({ path: `${UIT}/159-start.png` });
console.log('DBG', await p.evaluate(() => ({ n: window.spel.strijd.stapNr(), zichtbaar: [...document.querySelectorAll('body > div, body > section')].filter((d) => !d.hidden && d.offsetWidth > 300).map((d) => d.id) })));
const startVak = await p.evaluate(() => {
  const { kaart, wegvinder } = window.spel;
  const s = kaart.start[0], B = kaart.breedte;
  for (let d = 6; d < 30; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
    const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
    if (kaart.object[y * B + x] === 0 && wegvinder.inHetVeld(y * B + x, 0)) return y * B + x;
  }
  return -1;
});

// --- Amara en haar leeuw ---
const amara = await p.evaluate(async (vak) => {
  const { leger, strijd, economie, kaart } = window.spel;
  economie.voorraad.goud = 9000;
  const plek0 = leger.plekken();
  const f = leger.leidOp('amara', vak);
  for (let i = 0; i < 20 && !leger.lijst.some((m) => !m.dood && m.soldaat.sleutel === 'leeuw'); i++) await new Promise((r) => setTimeout(r, 250));
  await new Promise((r) => setTimeout(r, 300));
  const h = leger.held();
  const leeuw = leger.lijst.find((m) => !m.dood && m.soldaat.sleutel === 'leeuw');
  if (!leeuw) return { f, held: h && h.soldaat.sleutel, vak, hx: h && h.x, hy: h && h.y, geenLeeuw: true };
  const plek1 = leger.plekken();
  const B = kaart.breedte;
  const hv = Math.floor(h.y) * B + Math.floor(h.x);
  const leeg = strijd.heldDaad(h);
  const vijanden = [];
  for (const d of [3, -3, 3 * B]) { const v = strijd.maakVijand('ridder', hv + d); if (v) { v.leven = 9999; vijanden.push(v); } }
  const r = strijd.heldDaad(h);
  const vast = vijanden.every((v) => v.vastTot > 0);
  // de leeuw sneuvelt: na 60 s een nieuwe (we zetten de klok niet vooruit; we kijken of hij als dood telt en of hij terugkomt)
  leeuw.dood = true;
  await new Promise((r) => setTimeout(r, 1200));
  const nieuw = leger.lijst.find((m) => !m.dood && m.soldaat.sleutel === 'leeuw');
  // Amara sneuvelt: de leeuw gaat mee
  h.leeuwTerug = 1;
  await new Promise((r) => setTimeout(r, 1200));
  const terug = leger.lijst.find((m) => !m.dood && m.soldaat.sleutel === 'leeuw');
  h.dood = true;
  await new Promise((r) => setTimeout(r, 600));
  return { f, leeuw: !!leeuw, afstand: leeuw ? Math.hypot(leeuw.x - h.x, leeuw.y - h.y) : null, plek0, plek1, leeg, r, vast, nieuwMeteen: !!nieuw, terug: !!terug, leeuwNaDood: terug ? terug.dood : null };
}, startVak);
check('Amara opgeroepen met leeuw naast haar', amara.f === '' && amara.leeuw && amara.afstand < 4, JSON.stringify(amara));
check('leeuw neemt geen legerplek', amara.plek0 === amara.plek1, JSON.stringify(amara));
check('Roar zonder vijand geweigerd', /no enemy/.test(amara.leeg), amara.leeg);
check('Roar: vijanden verstijfd', amara.r === '' && amara.vast, JSON.stringify(amara));
check('leeuw dood: niet meteen een nieuwe', !amara.nieuwMeteen, JSON.stringify(amara));
check('na de wachttijd een nieuwe leeuw', amara.terug, JSON.stringify(amara));
check('Amara dood: leeuw ook weg', amara.leeuwNaDood === true, JSON.stringify(amara));

// --- Lysbet ---
const lys = await p.evaluate(async (vak) => {
  const { leger, strijd, economie, kaart } = window.spel;
  for (const m of leger.lijst) if (leger.soorten[m.soldaat.sleutel].held) m.dood = true;
  await new Promise((r) => setTimeout(r, 700));
  leger.vergeetHeld();
  economie.voorraad.goud = 9000;
  const f = leger.leidOp('lysbet', vak);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  const B = kaart.breedte;
  const hv = Math.floor(h.y) * B + Math.floor(h.x);
  const r = strijd.heldDaad(h);
  await new Promise((res) => setTimeout(res, 200));
  const vermomd = h.vermomd;
  // een vijandelijke ridder naast haar valt haar niet aan
  let v = null;
  for (const d of [1, -1, B, -B, 2]) { v = strijd.maakVijand('ridder', hv + d); if (v) break; }
  v.leven = 9999;
  const l0 = h.leven;
  await new Promise((res) => setTimeout(res, 2500));
  const naRust = h.leven;
  const nog = strijd.heldDaad(h);
  // bevel: val de ridder aan
  v.vastTot = 1e9;   // de ridder blijft staan
  v.x = h.x + 1; v.y = h.y; v.vorigeX = v.x; v.vorigeY = v.y; if (v.pad) v.pad = null;
  h.krijg.bevel = v;
  h.krijg.doelwit = v;
  await new Promise((res) => setTimeout(res, 150));
  const dbg = { doel: h.krijg.doelwit === v, bevel: h.krijg.bevel === v, d: Math.hypot(v.x - h.x, v.y - h.y), vt: h.vermomdTot, nu: strijd.stapNr() };
  await new Promise((res) => setTimeout(res, 250));
  const naBevel = { vermomd: h.vermomd, stil: h.stilTot > 0 };
  const vl0 = v.leven;
  await new Promise((res) => setTimeout(res, 1500));
  const tijdensStil = v.leven;
  await new Promise((res) => setTimeout(res, 2600));
  const naStil = v.leven;
  return { f, r, vermomd, dbg, l0, naRust, nog, naBevel, vl0, tijdensStil, naStil, schade: leger.soorten.lysbet.schade };
}, startVak);
check('Lysbet opgeroepen en vermomd', lys.f === '' && lys.r === '' && lys.vermomd, JSON.stringify(lys));
check('vermomd: vijand naast haar valt niet aan', lys.naRust >= lys.l0, JSON.stringify(lys));
check('vermomd: niet nog eens vermommen', /already|not ready/.test(lys.nog), lys.nog);
check('aanvalsbevel: vermomming valt, ze staat stil', !lys.naBevel.vermomd && lys.naBevel.stil, JSON.stringify(lys));
check('drie tellen geen klap', lys.tijdensStil === lys.vl0, JSON.stringify(lys));
check('daarna de Backstab (driedubbel)', lys.vl0 - lys.naStil >= lys.schade * 3 - 2, JSON.stringify(lys));
await p.screenshot({ path: `${UIT}/159-lysbet.png` });

// --- Hugo (0.175.0, 0.177.0): tunnel van begin naar eind, hoogstens 15 vakjes, onder een rode muur door; eerst graven ---
const hugo = await p.evaluate(async (vak) => {
  const { leger, strijd, economie, kaart, wegvinder } = window.spel;
  for (const m of leger.lijst) if (leger.soorten[m.soldaat.sleutel].held) m.dood = true;
  await new Promise((r) => setTimeout(r, 700));
  leger.vergeetHeld();
  economie.voorraad.goud = 9000;
  const f = leger.leidOp('hugo', vak);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  const B = kaart.breedte;
  const zonder = strijd.heldDaad(h);   // zonder begin en eind
  const vrij = (i) => kaart.object[i] === 0 && kaart.grond[i] !== 3 && wegvinder.isVrij(i % B, Math.floor(i / B), 0);
  // een rode muurtegel met vrije grond twee vakjes ervoor en erachter (x-richting)
  let plek = null;
  for (let i = 0; i < kaart.object.length && !plek; i++) {
    if (kaart.eigenaar[i] !== 2 || !(kaart.object[i] > 0)) continue;
    const x = i % B, y = Math.floor(i / B);
    const a = y * B + x - 2, z = y * B + x + 2;
    if (x < 2 || x > B - 3 || !vrij(a) || !vrij(z) || kaart.object[y * B + x - 1] !== 0) continue;
    if (wegvinder.zoekPad(x - 2, y, x + 2, y, 0) && wegvinder.zoekPad(x - 2, y, x + 2, y, 0).length < 8) continue;   // er is al een korte weg
    plek = { i, x, y, a, z };
  }
  if (!plek) return { f, zonder, geenMuur: true };
  let ver = -1;
  for (let k = 16; k < 40 && ver < 0; k++) { if (plek.x - 2 + k < B && vrij(plek.a + k)) ver = plek.a + k; if (ver < 0 && plek.x - 2 - k >= 0 && vrij(plek.a - k)) ver = plek.a - k; }
  const teVer = strijd.heldDaad(h, { begin: plek.a, eind: ver });
  const opMuur = strijd.heldDaad(h, { begin: plek.a, eind: plek.i });
  const voor = wegvinder.zoekPad(plek.x - 2, plek.y, plek.x + 2, plek.y, 0);
  h.x = (plek.a % B) + 0.5; h.y = plek.y + 0.5; h.vorigeX = h.x; h.vorigeY = h.y; if (h.pad) h.pad = null;
  const r = strijd.heldDaad(h, { begin: plek.a, eind: plek.z });
  // Hugo is het gat in en graaft (2 s per vakje); daarna slaan we het graven over (de tijd zelf: tests/tunnel177.mjs)
  for (let i = 0; i < 40 && !(strijd.graafVan(h) && strijd.graafVan(h).fase === 'graaf'); i++) await new Promise((r) => setTimeout(r, 250));
  strijd.graafBijnaKlaar(h);
  for (let i = 0; i < 60 && !strijd.tunnels().length; i++) await new Promise((r) => setTimeout(r, 250));
  const t = strijd.tunnels()[0];
  const open = wegvinder.isTunnel(plek.i, 0);
  const pad = wegvinder.zoekPad(plek.x - 2, plek.y, plek.x + 2, plek.y, 0);
  const N = B * kaart.hoogte;
  const padOnder = !!pad && pad.some((n) => n >= 2 * N);
  const roodPad = wegvinder.isTunnel(plek.i, 1);
  // een soldaat onder de muur, in de tunnel
  h.x = plek.x + 0.5; h.y = plek.y + 0.5; h.vorigeX = h.x; h.vorigeY = h.y; if (h.pad) h.pad = null; h.onderGrond = true;
  const onder = padOnder;
  const duur = t ? Math.round((t.tot - window.spel.strijd.stapNr?.() || 0)) : null;
  strijd.tunnelsDicht();
  await new Promise((r) => setTimeout(r, 600));
  const dicht = !wegvinder.isTunnel(plek.i, 0);
  const eruit = { x: Math.floor(h.x), y: Math.floor(h.y), onder: !!h.onderGrond };
  return { f, zonder, plek, teVer, opMuur, voorLengte: voor ? voor.length : null, r, open, padLengte: pad ? pad.filter((n) => n < 2 * N).length + (pad.filter((n) => n >= 2 * N).length - 2) : null, roodPad, onder, dicht, eruit, uit: [plek.z % B, Math.floor(plek.z / B)] };
}, startVak);
check('Hugo opgeroepen', hugo.f === '', JSON.stringify(hugo));
check('Tunnel zonder begin geweigerd', /starts/.test(hugo.zonder), hugo.zonder);
check('rode muur gevonden', !hugo.geenMuur, JSON.stringify(hugo));
check('langer dan 15 vakjes geweigerd', /at most 15/.test(hugo.teVer), hugo.teVer);
check('eind op een muur geweigerd', /open ground/.test(hugo.opMuur), hugo.opMuur);
check('tunnel open: onder de muur door', hugo.r === '' && hugo.open && hugo.padLengte !== null && hugo.padLengte <= 6, JSON.stringify(hugo));
check('tunnel alleen voor jou, niet voor rood', hugo.roodPad === false, JSON.stringify(hugo));
check('de route onder de muur gaat onder de grond', hugo.onder, JSON.stringify(hugo));
check('dicht: wie erin zat komt aan het eind uit', hugo.dicht && hugo.eruit.x === hugo.uit[0] && hugo.eruit.y === hugo.uit[1] && !hugo.eruit.onder, JSON.stringify(hugo));
await p.screenshot({ path: `${UIT}/159-hugo.png` });

// Figuren los, groot
await p.evaluate(async () => {
  const heren = await import('/js/heren.js');
  const doek = document.createElement('canvas');
  doek.width = 844; doek.height = 390;
  doek.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#6b7a4a';
  document.body.append(doek);
  const ctx = doek.getContext('2d');
  const rijen = ['amara', 'leeuw', 'lysbet', 'hugo'];
  rijen.forEach((s, ri) => {
    let x = 10;
    for (const [h, bd, sp] of [['lopen', 0, false], ['lopen', 1, false], ['hoog', 0, false], ['slag', 0, false], ['lopen', 0, true]]) {
      const r = heren.maakHeer(s, h, bd, sp, { accent: '#2f5fc4' });
      ctx.drawImage(r.doek, x, 4 + ri * 95, r.doek.width * 0.62, r.doek.height * 0.62);
      x += 80;
    }
  });
});
await p.screenshot({ path: `${UIT}/159-figuren.png` });
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
