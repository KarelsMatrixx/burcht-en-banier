// 0.205.0: Store-tab Fortifications (Spike Pit, Caltrops Field, Cistern, Alarm Bell) en de Moat Digger.
// node tests/vesting205.mjs   (screenshots in UIT, standaard /home/claude/shots)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8405;
const UIT = process.env.UIT || '/home/claude/shots';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const zetSchat = (v) => p.evaluate((x) => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [], ...x })), v);
const ALLES = ['vesting:kuil', 'vesting:kraaienpoot', 'vesting:regenbak', 'vesting:alarmklok', 'troep:grachtgraver'];

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 3 })); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('tipGesloten', '1'); });
await zetSchat({ goud: 5000, diamanten: 0 });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);

// --- Store: tab Fortifications ---
await p.evaluate(() => document.getElementById('titel-winkel') && document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
const tabs = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-tab')].map((t) => t.textContent));
check('tab Fortifications na Units', tabs.indexOf('Fortifications') === tabs.indexOf('Units') + 1, tabs.join(', '));
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="vesting"]').click());
await p.waitForFunction(() => document.querySelectorAll('#winkel .winkel-kaart.vesting').length >= 9, null, { timeout: 8000 });
await p.waitForTimeout(400);
const namen = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].map((k) => (k.querySelector('.draai-voor .winkel-naam') || k.querySelector('.winkel-naam')).textContent));
check('Fortifications: negen onderdelen, geen Moat Digger meer, niets Coming soon', ['Spike Pit', 'Caltrops Field', 'Cistern', 'Alarm Bell', 'Hoarding', 'Drawbridge', 'Iron Portcullis', 'Sally Port', 'Beacon Fire'].every((n) => namen.includes(n)) && !namen.includes('Moat Digger') && !(await p.evaluate(() => /Coming soon/.test(document.querySelector('#winkel').textContent))), namen.join(','));
const beelden = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-kaart.vesting .draai-voor canvas').length);
check('elk onderdeel een plaatje', beelden === 9, String(beelden));
await p.screenshot({ path: `${UIT}/205-fortifications.png` });
await p.evaluate(() => { const ks = document.querySelectorAll('#winkel .winkel-kaart.vesting .draai-binnen'); ks[0].click(); ks[3].click(); });
await p.waitForTimeout(800);
await p.screenshot({ path: `${UIT}/205-fortifications-om.png` });
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')]; k[k.length - 6].scrollIntoView({ block: 'start', inline: 'start' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/205-fortifications-rechts.png` });
const koop = async (naam) => p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].find((x) => (x.querySelector('.draai-voor .winkel-naam') || {}).textContent === n); k.querySelector('.winkel-koop').click(); }, naam);
await koop('Spike Pit'); await p.waitForTimeout(150); await koop('Spike Pit'); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="troepen"]').click()); await p.waitForTimeout(500);
await koop('Moat Digger'); await p.waitForTimeout(150); await koop('Moat Digger'); await p.waitForTimeout(300);
let s = await schat();
check('Spike Pit (1500) en Moat Digger (3500) gekocht', s.bezit.includes('vesting:kuil') && s.bezit.includes('troep:grachtgraver') && s.goud === 0, JSON.stringify(s));

// --- In het spel ---
await zetSchat({ goud: 0, diamanten: 0, bezit: ALLES });
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { if (await p.evaluate((s2) => { const e = document.querySelector(s2); return !!e && !e.closest('[hidden]') && !!e.offsetWidth; }, sel)) { await p.click(sel); await p.waitForTimeout(500); } }
await p.evaluate(() => { const u = window.spel.ui; if (u && u.verbergVerhaal) u.verbergVerhaal(); for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
const balk = await p.evaluate(() => [...document.querySelectorAll('[data-sleutel]')].map((k) => k.dataset.sleutel));
check('gekocht = in de bouwbalk', ['kuil', 'kraaienpoot', 'regenbak', 'alarmklok'].every((k) => balk.includes(k)), balk.filter((k) => ['kuil', 'kraaienpoot', 'regenbak', 'alarmklok'].includes(k)).join(','));
const r = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden, bouwer, bouwwerken, economie } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0];
  for (const k of Object.keys(economie.voorraad)) economie.voorraad[k] = 500;
  // een stuk land van 8 bij 6 bij je burcht, leeg gemaakt (bomen en losse rotsen weg)
  let x0 = -1, y0 = -1;
  for (const [dx, dy] of [[4, -13], [-12, -13], [4, 4], [-12, 4], [5, -6], [-13, -6]]) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + dy;
    if (x < 1 || y < 1 || x + 8 >= B || y + 6 >= kaart.hoogte) continue;
    let ok = true;
    for (let k = 0; k <= 7 && ok; k++) for (let j = 0; j <= 5 && ok; j++) { const v = (y + j) * B + x + k; ok = kaart.grond[v] !== 3 && !kaart.eigenaar[v]; }
    if (!ok) continue;
    for (let k = 0; k <= 7; k++) for (let j = 0; j <= 5; j++) kaart.object[(y + j) * B + x + k] = 0;
    wegvinder.herbereken(); window.spel.tekenaar.kiesPlaatjes();
    if (!bouwer.waaromNiet(x, y, bouwwerken.woning) && !bouwer.waaromNiet(x + 7, y + 5, bouwwerken.woning)) { x0 = x; y0 = y; break; }
  }
  if (x0 < 0) return { fout: 'geen plek' };
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const out = { x0, y0 };
  // Spike Pit
  out.kuil = bouwer.plaats(bouwwerken.kuil, [{ x: x0, y: y0 }]);
  out.kuilLaag = kaart.val[y0 * B + x0] === 73 && kaart.object[y0 * B + x0] === 0;
  out.loopbaar = wegvinder.isVrij(x0, y0, 1);
  stap(12);
  const v1 = strijd.maakHeld('ridder', y0 * B + x0);
  const l0 = v1.leven;
  stap(10);
  out.vast = v1.vastTot > 0;
  out.schade = l0 - v1.leven;
  out.zien = kaart.valZien[y0 * B + x0] === 1;
  v1.leven = 0; v1.dood = true;
  const v2 = strijd.maakHeld('ridder', y0 * B + x0); stap(10); v2.leven = 0; v2.dood = true;
  const v3 = strijd.maakHeld('ridder', y0 * B + x0); stap(10); v3.leven = 0; v3.dood = true;
  out.kuilOp = kaart.val[y0 * B + x0] === 0;
  // max 4
  out.max = bouwer.plaats(bouwwerken.kuil, [1, 2, 3, 4, 5].map((i) => ({ x: x0 + i, y: y0 })));
  for (let i = 1; i <= 5; i++) bouwer.sloop(x0 + i, y0);
  // Caltrops: een ruiter wordt trager, een ridder niet
  out.kraai = bouwer.plaats(bouwwerken.kraaienpoot, [0, 1, 2, 3].map((i) => ({ x: x0 + i, y: y0 + 2 })));
  const ru = strijd.maakHeld('ruiter', (y0 + 2) * B + x0 + 1);
  const ri = strijd.maakHeld('ridder', (y0 + 2) * B + x0 + 2);
  stap(4);
  out.ruiterKeer = ru.loopKeer; out.ridderKeer = ri.loopKeer;
  ru.leven = 0; ru.dood = true; ri.leven = 0; ri.dood = true;
  stap(2);
  // Cistern: brand op een eigen huis gaat uit
  out.huis = bouwer.plaats(bouwwerken.woning, [{ x: x0 + 6, y: y0 + 4 }]);
  out.brand = strijd.brandVoorTest((y0 + 4) * B + x0 + 6);
  stap(25);
  out.brandZonder = strijd.isBrand((y0 + 4) * B + x0 + 6);
  out.bak = bouwer.plaats(bouwwerken.regenbak, [{ x: x0 + 4, y: y0 + 4 }]);
  stap(45);
  out.brandMet = strijd.isBrand((y0 + 4) * B + x0 + 6);
  // Alarm Bell: een vijand in de buurt, een ridder die stilstaat loopt naar de poort
  out.klok = bouwer.plaats(bouwwerken.alarmklok, [{ x: x0 + 2, y: y0 + 5 }]);
  out.maxKlok = bouwer.waaromNiet(x0 + 3, y0 + 5, bouwwerken.alarmklok);
  const meldingen = [];
  const oud = window.spel.ui.toonMelding;
  window.spel.ui.toonMelding = (t, o) => { meldingen.push(t); return oud.call(window.spel.ui, t, o); };
  const vk = strijd.maakHeld('ridder', (y0 + 5) * B + x0 + 7);
  stap(30);
  out.klokLuidt = meldingen.some((t) => /alarm bell rings/.test(t));
  vk.leven = 0; vk.dood = true;
  window.spel.ui.toonMelding = oud;
  return out;
});
console.log(JSON.stringify(r));
check('Spike Pit ligt in de val-laag en je loopt erover', r.kuil === 1 && r.kuilLaag && r.loopbaar, JSON.stringify({ k: r.kuil, l: r.kuilLaag, v: r.loopbaar }));
check('vijand in de kuil: vast en schade', r.vast && r.schade >= 15, JSON.stringify({ v: r.vast, s: r.schade }));
check('gevangen kuil is zichtbaar', r.zien);
check('na 3 vijanden is de kuil op', r.kuilOp);
check('Spike Pit: hoogstens 4 (de eerste is op, dus 4 nieuwe)', r.max === 4, String(r.max));
check('Caltrops: ruiter half zo snel, ridder niet', Math.abs(r.ruiterKeer - 0.5) < 1e-6 && r.ridderKeer === 1, JSON.stringify({ ru: r.ruiterKeer, ri: r.ridderKeer }));
check('Cistern blust brand binnen 6 tegels', r.brand && r.brandZonder && r.bak === 1 && !r.brandMet, JSON.stringify({ b: r.brand, z: r.brandZonder, bak: r.bak, m: r.brandMet }));
check('Alarm Bell: hoogstens 1', r.klok === 1 && /at most 1/.test(r.maxKlok), r.maxKlok);
check('Alarm Bell luidt bij een vijand in de buurt', r.klokLuidt === true);

// --- Moat Digger ---
const g = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden, bouwer, bevelen } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0];
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  // zoek water met een stuk vrij land ernaast (rechte lijn van 5 tegels die bij het water begint)
  let lijn = null;
  for (let y = 2; y < kaart.hoogte - 2 && !lijn; y++) for (let x = 2; x < B - 8 && !lijn; x++) {
    if (kaart.grond[y * B + x] !== 3) continue;
    const tegels = [1, 2, 3, 4, 5].map((i) => (y) * B + x + i);
    if (tegels.every((v) => kaart.grond[v] !== 3 && kaart.object[v] === 0 && wegvinder.isVrij(v % B, y, 0)) && Math.hypot(x - s0.x, y - s0.y) < 40) lijn = { x, y, tegels };
  }
  if (!lijn) return { fout: 'geen water' };
  const gr = leger.zetOp('grachtgraver', lijn.tegels[4] + B);
  const uit = bevelen.voer({ soort: 'gracht', wie: [gr.nr], begin: lijn.tegels[0], eind: lijn.tegels[4] });
  const r = { uit, lijn };
  stap(20 * 6);
  r.na6 = lijn.tegels.filter((v) => kaart.greppel[v]).length;
  stap(20 * 30);
  r.stand = lijn.tegels.map((v) => kaart.greppel[v]);
  r.nat = lijn.tegels.filter((v) => kaart.grond[v] === 3).length;
  r.wegNat = !wegvinder.isVrij(lijn.tegels[2] % B, Math.floor(lijn.tegels[2] / B), 1);
  r.telling = strijd.grachtAantal(1);
  // droge gracht: een losse tegel ver van water
  return r;
});
console.log(JSON.stringify(g));
check('Moat Digger: bevel geeft 5 tegels', g.uit === 5, String(g.uit));
check('na 6 s is er al gegraven', g.na6 >= 1, String(g.na6));
check('gracht aan het water loopt vol', g.nat >= 4 && g.stand.every((v) => v === 2 || v === 3), JSON.stringify(g.stand));
check('natte gracht: niet meer begaanbaar', g.wegNat === true || g.stand[2] === 3);
// Dam-regel: een gracht dwars over de hele kaart mag de twee burchten nooit helemaal scheiden.
const dam = await p.evaluate(() => {
  const { strijd, kaart, eenheden } = window.spel;
  const B = kaart.breedte, [a, c] = kaart.start;
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  let beste = -1, bw = 0;
  for (let y = Math.min(a.y, c.y) + 4; y <= Math.max(a.y, c.y) - 4; y++) {
    let w = 0, eigen = 0;
    for (let x = 0; x < B; x++) { if (kaart.grond[y * B + x] === 3) w++; if (kaart.eigenaar[y * B + x] || (kaart.klif && kaart.klif[y * B + x]) || (kaart.brug && kaart.brug[y * B + x])) eigen++; }
    if (w > 0 && w < B - 4 && !eigen && (beste < 0 || w > bw)) { beste = y; bw = w; }
  }
  if (beste < 0) return { fout: 'geen rij met water' };
  let n = 0;
  for (let x = 0; x < B; x++) {
    const v = beste * B + x;
    if (kaart.grond[v] === 3) continue;
    kaart.object[v] = 0; kaart.greppel[v] = 1; kaart.greppelVan[v] = 1; n++;
  }
  window.spel.wegvinder.herbereken();
  for (const e of window.spel.leger.lijst) if (Math.floor(e.y) === beste && !(e.krijg && e.krijg.def.koning)) { e.leven = 0; e.dood = true; }
  const uitslag0 = strijd.uitslag();
  stap(20 * 45);
  const rij = [...Array(B).keys()].map((x) => kaart.greppel[beste * B + x]);
  return { uitslag0, uitslag: strijd.uitslag(), rij: beste, n, nat: rij.filter((g) => g === 2).length, dammen: rij.filter((g) => g === 3).length, droog: rij.filter((g) => g === 1).length };
});
console.log(JSON.stringify(dam));
check('dam-regel: water stroomt, maar een dam blijft open', dam.nat > 0 && dam.dammen >= 1, JSON.stringify(dam));
// beeld van de gracht en de vallen
await p.evaluate(async () => {
  const { camera } = window.spel;
  const iso = await import('/js/iso.js');
  const g = window.__g;
});
const plek = g.lijn ? { x: (g.lijn.tegels[2] % 64) + 0, y: g.lijn.y } : null;
await p.evaluate(async ({ r, plek }) => {
  const { camera } = window.spel;
  const iso = await import('/js/iso.js');
  const w = iso.rasterNaarWereld(r.x0 + 3, r.y0 + 3);
  camera.zetZoom(2.0); camera.kijkNaar(w.x, w.y);
}, { r, plek });
await p.waitForTimeout(900);
await p.screenshot({ path: `${UIT}/205-spel-vallen.png` });
if (g.lijn) {
  await p.evaluate(async (g) => {
    const { camera, kaart } = window.spel;
    const iso = await import('/js/iso.js');
    const v = g.lijn.tegels[2];
    const w = iso.rasterNaarWereld((v % kaart.breedte) + 0.5, Math.floor(v / kaart.breedte) + 0.5);
    camera.zetZoom(2.0); camera.kijkNaar(w.x, w.y);
  }, g);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${UIT}/205-spel-gracht.png` });
}
check('geen foutmeldingen', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
