// 0.182.0: Store-troepen ronde 1 (Pavise Bearer, Longbowman, Drummer, Sellsword, Slinger), de tab Units met
// omdraaiende kaarten, en Crowns kopen met diamanten (pakketten en "rest met diamanten").
// node tests/troepen182.mjs   (screenshots in UIT, standaard /home/claude/shots)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8382;
const UIT = process.env.UIT || '/home/claude/shots';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const zetSchat = (v) => p.evaluate((x) => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [], ...x })), v);

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 3 })); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('tipGesloten', '1'); });
await zetSchat({ goud: 1800, diamanten: 30 });
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);

// --- Store: tab Units ---
await p.evaluate(() => document.getElementById('titel-winkel') && document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="troepen"]').click());
await p.waitForFunction(() => document.querySelectorAll('#winkel .winkel-kaart.troep').length >= 5, null, { timeout: 8000 });
await p.waitForTimeout(300);
const namen = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.troep .draai-voor .winkel-naam')].map((n) => n.textContent));
check('Units: alle troepen', ['Pavise Bearer', 'Longbowman', 'Drummer', 'Sellsword', 'Slinger', 'Horse Archer', 'Javelineer', 'Houndmaster', 'Frost Maiden', 'Duelist', 'Venom Doll', 'Illusionist', 'Thorn Witch', 'Wardweaver', 'Spirit Caller', 'Mortar', 'Bridge Cart', 'Smoke Wagon', 'Bolt Wagon', 'Field Forge'].every((n) => namen.includes(n)) && !namen.includes('War Hound'), namen.join(', '));
const figuren = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-kaart.troep .draai-voor canvas.troep-doek').length);
check('Units: elke kaart een figuur', figuren >= 5, String(figuren));
await p.screenshot({ path: `${UIT}/182-units.png` });
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-kaart.troep')]; k[k.length - 5].scrollIntoView({ block: 'start', inline: 'start' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/182-units-siege.png` });
await p.evaluate(() => { const k = document.querySelector('#winkel .winkel-kaart.troep'); k.scrollIntoView({ block: 'start', inline: 'start' }); });
await p.waitForTimeout(300);
// omdraaien
await p.evaluate(() => document.querySelector('#winkel .winkel-kaart.troep .draai-binnen').click());
await p.waitForTimeout(700);
const om = await p.evaluate(() => { const k = document.querySelector('#winkel .winkel-kaart.troep'); return { om: k.classList.contains('om'), stats: k.querySelectorAll('.draai-achter .stat-rij').length, t: getComputedStyle(k.querySelector('.draai-binnen')).transform }; });
check('kaart draait om en toont stats', om.om && om.stats >= 6 && om.t !== 'none', JSON.stringify(om));
await p.evaluate(() => { const ks = document.querySelectorAll('#winkel .winkel-kaart.troep .draai-binnen'); ks[2].click(); });
await p.waitForTimeout(700);
await p.screenshot({ path: `${UIT}/182-units-om.png` });

// kopen: Slinger 1500 met genoeg Crowns
const koop = async (naam) => p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-kaart.troep')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === n); k.querySelector('.winkel-koop').click(); }, naam);
await koop('Slinger'); await p.waitForTimeout(150); await koop('Slinger'); await p.waitForTimeout(300);
let s = await schat();
check('Slinger gekocht voor 1500 Crowns', s.bezit.includes('troep:slinger') && s.goud === 300, JSON.stringify(s));
// Pavise 2000: 300 Crowns + rest 1700 / 25 = 68 diamanten, heb 30: lukt niet
await koop('Pavise Bearer'); await p.waitForTimeout(300);
s = await schat();
check('te weinig Crowns en diamanten: niet gekocht', !s.bezit.includes('troep:pavese') && s.goud === 300, JSON.stringify(s));
// meer diamanten: 300 + 68*25 = 2000 precies
await zetSchat({ goud: 300, diamanten: 70, bezit: ['troep:slinger'] });
await p.waitForTimeout(300);
await koop('Pavise Bearer'); await p.waitForTimeout(150);
const knopTekst = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.troep')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === 'Pavise Bearer').querySelector('.winkel-koop').textContent);
check('bevestigknop toont Crowns + diamanten', /300/.test(knopTekst) && /68/.test(knopTekst), knopTekst);
await p.screenshot({ path: `${UIT}/182-aanvullen.png` });
await koop('Pavise Bearer'); await p.waitForTimeout(300);
s = await schat();
check('Pavise gekocht met de rest in diamanten', s.bezit.includes('troep:pavese') && s.goud === 0 && s.diamanten === 2, JSON.stringify(s));
// Treasury: 10 diamanten -> 250 Crowns
await zetSchat({ goud: 0, diamanten: 50 });
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="schatkamer"]').click());
await p.waitForTimeout(300);
await p.screenshot({ path: `${UIT}/182-schatkamer.png` });
await p.evaluate(() => { const k = document.querySelector('#winkel .winkel-kaart.wissel .winkel-koop'); k.click(); });
await p.waitForTimeout(100);
await p.evaluate(() => { const k = document.querySelector('#winkel .winkel-kaart.wissel .winkel-koop'); k.click(); });
await p.waitForTimeout(300);
s = await schat();
check('Treasury: 10 diamanten worden 250 Crowns', s.goud === 250 && s.diamanten === 40, JSON.stringify(s));

// --- In het spel ---
await zetSchat({ goud: 0, diamanten: 0, bezit: ['troep:pavese', 'troep:langboog', 'troep:trommelaar', 'troep:huurling', 'troep:slinger', 'troep:boogruiter', 'troep:speerwerper', 'troep:hondenmeester', 'troep:ijsmaagd', 'troep:duelist'] });
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { if (await p.evaluate((s2) => { const e = document.querySelector(s2); return !!e && !e.closest('[hidden]') && !!e.offsetWidth; }, sel)) { await p.click(sel); await p.waitForTimeout(500); } }
await p.evaluate(() => { const u = window.spel.ui; if (u && u.verbergVerhaal) u.verbergVerhaal(); });
const regels = await p.evaluate(() => { const r = window.spel.regels.soldaten; return { boer: window.spel.leger.boerenVan(r.huurling), trom: r.trommelaar.trom, pav: r.pavese.pavese }; });
check('Sellsword kost geen boer', regels.boer === 0, JSON.stringify(regels));
// beeld in het spel: een rijtje van elke soort
await p.evaluate(async () => {
  const { leger, kaart, wegvinder, camera } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0];
  let x0 = -1, y0 = -1;
  for (let d = 4; d < 16 && x0 < 0; d++) for (let dx = -d; dx <= d && x0 < 0; dx++) { const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d; if ([0, 1, 2, 3, 4].every((k) => wegvinder.isVrij(x + k, y, 0) && wegvinder.isVrij(x + k, y + 1, 0) && wegvinder.isVrij(x + k, y + 2, 0) && wegvinder.isVrij(x + k, y + 4, 0) && wegvinder.isVrij(x + k, y + 6, 0))) { x0 = x; y0 = y; } }
  ['pavese', 'langboog', 'trommelaar', 'huurling', 'slinger'].forEach((sl, i) => { leger.zetOp(sl, y0 * B + x0 + i); }); ['boogruiter', 'speerwerper', 'hondenmeester', 'ijsmaagd', 'duelist'].forEach((sl, i) => { leger.zetOp(sl, (y0 + 1) * B + x0 + i); }); ['gifpop', 'illusionist', 'doornheks', 'schildweefster', 'geestroeper'].forEach((sl, i) => { leger.zetOp(sl, (y0 + 2) * B + x0 + i); }); ['brugwagen', 'rookwagen', 'schichtwagen'].forEach((sl, i) => { leger.zetOp(sl, (y0 + 4) * B + x0 + i * 2); }); ['veldsmidse', 'mortier'].forEach((sl, i) => { leger.zetOp(sl, (y0 + 6) * B + x0 + 1 + i * 2); });
  const iso = await import('/js/iso.js');
  const w = iso.rasterNaarWereld(x0 + 2.5, y0 + 3);
  for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; }
  camera.zetZoom(2.0); camera.kijkNaar(w.x, w.y);
});
await p.waitForTimeout(800);
await p.screenshot({ path: `${UIT}/182-spel.png` });
const uit = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden } = window.spel;
  const B = kaart.breedte;
  const s0 = kaart.start[0];
  let vak = -1;
  for (let d = 3; d < 14 && vak < 0; d++) for (let dx = -d; dx <= d && vak < 0; dx++) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
    if ([0, 1, 2].every((k) => wegvinder.isVrij(x + k, y, 0))) vak = y * B + x;
  }
  if (vak < 0) return { fout: 'geen plek' };
  const trom = leger.zetOp('trommelaar', vak);
  const ridder = leger.zetOp('ridder', vak + 1);
  const pav = leger.zetOp('pavese', vak + 2);
  const huur = leger.zetOp('huurling', vak + B);
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  stap(30);
  const r = { snel: ridder.loopKeer, pavese: ridder.paveseTot > 0, zelfPav: !!pav.paveseTot, huurDood0: huur.dood };
  stap(20 * 200);
  r.huurWeg = huur.dood || !leger.lijst.includes(huur);
  r.ridderLeeft = !ridder.dood;
  // maximum per leger
  for (let i = 0; i < 4; i++) leger.zetOp('slinger', vak);
  r.maxReden = leger.waaromNiet('slinger', { gratis: true });
  return r;
});
console.log(JSON.stringify(uit));
check('Drummer: ridder loopt 25% sneller', Math.abs((uit.snel || 0) - 1.25) < 1e-6, String(uit.snel));
check('Pavise beschermt de ridder ernaast', uit.pavese === true);
check('Sellsword vertrekt na 3 minuten', !uit.huurDood0 && uit.huurWeg === true);
check('0.219.0: geen limiet van 4 meer (5e Slinger kan)', !/at most/.test(uit.maxReden || ''), uit.maxReden);
// --- Ronde 2: Horse Archer, Javelineer, Houndmaster (+ honden), Frost Maiden, Duelist ---
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
const r2 = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden } = window.spel;
  const B = kaart.breedte;
  const s0 = kaart.start[0];
  let vak = -1;
  for (let d = 4; d < 16 && vak < 0; d++) for (let dx = -d; dx <= d && vak < 0; dx++) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
    let ok = true;
    for (let k = -4; k <= 6 && ok; k++) for (let j = -3; j <= 3 && ok; j++) ok = wegvinder.isVrij(x + k, y + j, 0);
    if (ok) vak = y * B + x;
  }
  if (vak < 0) return { fout: 'geen plek' };
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const r = {};
  // Houndmaster krijgt twee honden
  const hm = leger.zetOp('hondenmeester', vak - 3 * B);
  stap(30);
  r.honden = leger.lijst.filter((e) => !e.dood && e.soldaat.sleutel === 'hond').length;
  r.plekken = leger.lijst.filter((e) => !e.dood && e.soldaat.sleutel === 'hond').every((h) => h.baasHeld === hm);
  // Frost Maiden vertraagt
  const ij = leger.zetOp('ijsmaagd', vak);
  const doel = strijd.maakHeld('ridder', vak + 5);
  for (let i = 0; i < 200 && !(doel.traagTot > 0); i++) stap(1);
  r.traag = doel.traagKeer;
  doel.leven = 0; doel.dood = true; ij.leven = 0; ij.dood = true;
  stap(5);
  // Javelineer: na 3 speren melee
  const sp = leger.zetOp('speerwerper', vak + 2 * B);
  const d2 = strijd.maakHeld('steenwachter', vak + 2 * B + 3);
  stap(20 * 12);
  r.speerBereik = sp.krijg && sp.krijg.def.bereik;
  r.worpen = sp.krijg && sp.krijg.worpen;
  d2.leven = 0; d2.dood = true; sp.leven = 0; sp.dood = true;
  stap(5);
  // Horse Archer wijkt voor een ridder
  const br = leger.zetOp('boogruiter', vak + 1);
  const d3 = strijd.maakHeld('ridder', vak + 3);
  const a0 = Math.hypot(br.x - d3.x, br.y - d3.y);
  let amax = a0;
  for (let i = 0; i < 40; i++) { stap(1); amax = Math.max(amax, Math.hypot(br.x - d3.x, br.y - d3.y)); }
  r.wijk = { a0, amax, tot: br.wijkTot || 0 };
  d3.leven = 0; d3.dood = true; br.leven = 0; br.dood = true;
  stap(5);
  // Duelist ontwijkt klappen
  const du = leger.zetOp('duelist', vak - B);
  du.leven = 5000; du.levenMax = 5000;
  const d4 = strijd.maakHeld('ridder', vak - B + 1);
  d4.leven = 5000;
  const n0 = strijd.effecten.length;
  let dodge = 0;
  const gezien = new Set();
  for (let i = 0; i < 20 * 40; i++) { stap(1); for (const f of strijd.effecten) if (f.tekst === 'Dodge' && !gezien.has(f)) { gezien.add(f); dodge++; } }
  r.dodge = dodge;
  r.duVerlies = 5000 - du.leven;
  return r;
});
console.log(JSON.stringify(r2));
check('Houndmaster heeft twee honden', r2.honden === 2 && r2.plekken, JSON.stringify(r2));
check('Frost Maiden vertraagt (40%)', Math.abs((r2.traag || 0) - 0.6) < 1e-6, String(r2.traag));
check('Javelineer vecht na 3 speren van dichtbij', r2.speerBereik === 1.5 && r2.worpen >= 3, JSON.stringify([r2.speerBereik, r2.worpen]));
check('Horse Archer wijkt uit', r2.wijk && r2.wijk.tot > 0 && r2.wijk.amax >= r2.wijk.a0 + 1, JSON.stringify(r2.wijk));
check('Duelist ontwijkt klappen', r2.dodge >= 3, String(r2.dodge));
// --- Ronde 3: Venom Doll, Illusionist, Thorn Witch, Wardweaver, Spirit Caller ---
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
const r3 = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden } = window.spel;
  const B = kaart.breedte;
  const s0 = kaart.start[0];
  let vak = -1;
  for (let d = 4; d < 16 && vak < 0; d++) for (let dx = -d; dx <= d && vak < 0; dx++) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
    let ok = true;
    for (let k = -4; k <= 6 && ok; k++) for (let j = -3; j <= 3 && ok; j++) ok = wegvinder.isVrij(x + k, y + j, 0);
    if (ok) vak = y * B + x;
  }
  if (vak < 0) return { fout: 'geen plek' };
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const levend = (sl) => leger.lijst.filter((e) => !e.dood && e.soldaat.sleutel === sl);
  const r = {};
  // Venom Doll vergiftigt
  const gp = leger.zetOp('gifpop', vak);
  gp.leven = gp.levenMax = 5000;
  const d1 = strijd.maakHeld('steenwachter', vak + 1);
  d1.leven = 5000;
  let gif = 0;
  for (let i = 0; i < 20 * 10 && !gif; i++) { stap(1); gif = (d1.krijg && d1.krijg.gif) || 0; }
  r.gif = gif;
  d1.leven = 0; d1.dood = true; gp.leven = 0; gp.dood = true;
  stap(10);
  // Wardweaver: schild om een gewonde ridder
  const ww = leger.zetOp('schildweefster', vak + B);
  const rd = leger.zetOp('ridder', vak + B + 1);
  rd.leven = Math.round((rd.levenMax || rd.leven) / 2);
  stap(20 * 2);
  r.ward = rd.wardHp || 0;
  // Illusionist: spiegelbeelden van de ridder zodra er een vijand is
  const il = leger.zetOp('illusionist', vak + B + 2);
  const d2 = strijd.maakHeld('ridder', vak + 6);
  d2.leven = 5000;
  stap(20 * 2);
  r.schijn = leger.lijst.filter((e) => !e.dood && e.schijn).length;
  d2.leven = 0; d2.dood = true;
  stap(10);
  // Spirit Caller: een gevallen ridder staat op als geest
  const gr = leger.zetOp('geestroeper', vak + 2 * B);
  const rd2 = leger.zetOp('ridder', vak + 2 * B + 1);
  stap(5);
  rd2.leven = 0; rd2.dood = true;
  stap(20 * 2);
  r.geest = leger.lijst.filter((e) => !e.dood && e.geest).length;
  // Thorn Witch: haag vertraagt een vijand
  const dh = leger.zetOp('doornheks', vak - 2 * B);
  const d3 = strijd.maakHeld('steenwachter', vak - 2 * B + 5);
  d3.leven = 5000;
  let traag = 0;
  for (let i = 0; i < 20 * 10 && !traag; i++) { stap(1); if (d3.traagTot > 0 && d3.traagKeer <= 0.25 + 1e-9) traag = d3.traagKeer; }
  r.doorn = traag;
  r.namen = [gp, ww, il, gr, dh].map((e) => e.soldaat.sleutel).join(',');
  return r;
});
console.log(JSON.stringify(r3));
check('Venom Doll vergiftigt', r3.gif > 0, JSON.stringify(r3));
check('Wardweaver geeft een schild', r3.ward > 0, String(r3.ward));
check('Illusionist maakt spiegelbeelden', r3.schijn >= 2, String(r3.schijn));
check('Spirit Caller: gevallene staat op als geest', r3.geest >= 1, String(r3.geest));
check('Thorn Witch: doornhaag vertraagt', r3.doorn > 0, String(r3.doorn));
// --- Ronde 4: Mortar, Bridge Cart, Smoke Wagon, Bolt Wagon, Field Forge ---
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
const r4 = await p.evaluate(() => {
  const { strijd, leger, kaart, wegvinder, eenheden } = window.spel;
  const B = kaart.breedte, H = kaart.hoogte;
  const s0 = kaart.start[0];
  let vak = -1;
  for (let d = 4; d < 16 && vak < 0; d++) for (let dx = -d; dx <= d && vak < 0; dx++) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
    let ok = true;
    for (let k = -4; k <= 9 && ok; k++) for (let j = -3; j <= 3 && ok; j++) ok = wegvinder.isVrij(x + k, y + j, 0);
    if (ok) vak = y * B + x;
  }
  if (vak < 0) return { fout: 'geen plek' };
  for (const a of leger.lijst) if (a.soldaat && a.soldaat.sleutel === 'koning') { a.leven = a.levenMax = 1e6; }   // de koning mag niet vallen in deze proef
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const weg = (...l) => { for (const a of l) { a.leven = 0; a.dood = true; } stap(10); };
  const r = {};
  // Bolt Wagon: een waaier raakt meerdere vijanden tegelijk
  const bw = leger.zetOp('schichtwagen', vak);
  const doelen = [0, 1, 2, 3].map((i) => { const d = strijd.maakHeld('steenwachter', vak + 6 + (i % 2) + (i > 1 ? B : 0)); d.leven = d.levenMax = 5000; return d; });
  let geraakt = 0;
  for (let i = 0; i < 20 * 8 && geraakt < 3; i++) { stap(1); geraakt = doelen.filter((d) => d.leven < 5000).length; }
  r.waaier = geraakt;
  r.uitNaWaaier = strijd.uitslag ? strijd.uitslag() : '?';
  weg(bw, ...doelen);
  // Field Forge: een beschadigde ram wordt hersteld
  const ram = leger.zetOp('ram', vak + B);
  const max = ram.levenMax || leger.soorten.ram.leven;
  ram.leven = Math.round(max / 2);
  const vs = leger.zetOp('veldsmidse', vak + B + 1);
  stap(20 * 10);
  r.smidse = [Math.round(max / 2), ram.leven, max];
  r.uitNaSmidse = strijd.uitslag ? strijd.uitslag() : '?';
  weg(ram, vs);
  // Smoke Wagon: rook op een vijandelijke schutter
  const rw = leger.zetOp('rookwagen', vak - B);
  const bs = strijd.maakHeld('boogschutter', vak - B + 5);
  bs.leven = bs.levenMax = 5000;
  let rook = 0;
  for (let i = 0; i < 20 * 5 && !rook; i++) { stap(1); if (bs.rookTot > 0) rook = bs.rookZicht; }
  r.rook = rook;
  weg(rw, bs);
  // Mortar: een ingenieur bouwt hem op de grond, daarna gooit hij over afstand op een groep
  localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: ['troep:mortier'], standard: [] }));
  const ing = leger.zetOp('ingenieur', vak - 2 * B);
  stap(5);
  r.bouw = strijd.bouwMortier([ing], vak - 2 * B + 2, { hout: 40, steen: 30 });
  let mo = null;
  for (let i = 0; i < 20 * 40 && !mo; i++) { stap(1); mo = leger.lijst.find((a) => !a.dood && a.soldaat.sleutel === 'mortier'); }
  r.mortier = !!mo;
  if (mo) {
    const groep = [0, 1, 2].map((i) => { const d = strijd.maakHeld('steenwachter', vak - 2 * B + 9 + (i === 2 ? B : i)); d.leven = d.levenMax = 5000; return d; });
    let n = 0;
    for (let i = 0; i < 20 * 14 && n < 2; i++) { stap(1); n = groep.filter((d) => d.leven < 5000).length; }
    r.mortierRaak = n;
    weg(...groep);
  }
  // Bridge Cart: aan het water legt hij een brug
  let plek = -1, nb = -1;
  for (let y = 2; y < H - 2 && plek < 0; y++) for (let x = 2; x < B - 2 && plek < 0; x++) {
    const i = y * B + x;
    if (!wegvinder.isVrij(x, y, 0) || kaart.grond[i] === 3) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const j = (y + dy) * B + x + dx;
      if (kaart.grond[j] !== 3 || (kaart.brug && kaart.brug[j]) || (kaart.ijs && kaart.ijs[j])) continue;
      const k2 = (y + 2 * dy) * B + x + 2 * dx;
      if (kaart.grond[k2] === 3 || wegvinder.isVrij(x + 2 * dx, y + 2 * dy, 0)) { plek = i; nb = j; break; }
    }
  }
  r.waterPlek = plek >= 0;
  if (plek >= 0) {
    const bc = leger.zetOp('brugwagen', plek);
    stap(20 * 2);
    r.brug = { grond: kaart.grond[nb], brug: kaart.brug ? kaart.brug[nb] : 0, vrij: wegvinder.isVrij(nb % B, Math.floor(nb / B), 0), op: bc.dood || !leger.lijst.includes(bc) };
    r.bewaard = (strijd.bewaarStand().bruggen || []).length;
    r.brugXY = [nb % B, Math.floor(nb / B)];
  }
  return r;
});
console.log(JSON.stringify(r4));
if (r4.brugXY) {
  await p.evaluate(async ([x, y]) => { const iso = await import('/js/iso.js'); const w = iso.rasterNaarWereld(x + 0.5, y + 0.5); window.spel.camera.zetZoom(2.2); window.spel.camera.kijkNaar(w.x, w.y); for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek', 'titelscherm']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } }, r4.brugXY);
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${UIT}/182-brug.png` });
}
check('Bolt Wagon raakt een waaier (3+ doelen)', r4.waaier >= 3, JSON.stringify(r4));
check('Field Forge herstelt een ram', r4.smidse && r4.smidse[1] > r4.smidse[0], JSON.stringify(r4.smidse));
check('Smoke Wagon: schutter ziet maar 2 tegels', r4.rook === 2, String(r4.rook));
check('Mortar: ingenieur bouwt hem', r4.bouw === 1 && r4.mortier, JSON.stringify([r4.bouw, r4.mortier]));
check('Mortar raakt meerdere soldaten', r4.mortierRaak >= 2, String(r4.mortierRaak));
check('Bridge Cart legt een begaanbare brug', !r4.waterPlek || (r4.brug && r4.brug.brug > 0 && r4.brug.vrij && r4.brug.op && r4.bewaard > 0), JSON.stringify(r4.brug));
// figuren in het spel
const figuren2 = await p.evaluate(() => { const t = window.spel.tekenaar; const S = { PAVESE: 61, LANGBOOG: 62, TROMMEL: 63, HUURLING: 64, SLINGER: 65, BOOGRUITER: 66, SPEERWERPER: 67, HONDENMEESTER: 68, HOND: 69, IJSMAAGD: 70, DUELIST: 71, GIFPOP: 72, ILLUSIONIST: 73, DOORNHEKS: 74, WARD: 75, GEESTROEPER: 76, MORTIER: 77, BRUGWAGEN: 78, ROOKWAGEN: 79, SCHICHTWAGEN: 80, VELDSMIDSE: 81 }; try { return Object.values(S).map((n) => !!t.figuurVan(n)).every(Boolean); } catch (e) { return e.message; } });
check('figuren in het spel', figuren2 === true, String(figuren2));
check('geen scriptfouten', fouten.length === 0, fouten.join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
