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
check('Units: vijf troepen', ['Pavise Bearer', 'Longbowman', 'Drummer', 'Sellsword', 'Slinger'].every((n) => namen.includes(n)), namen.join(', '));
const figuren = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-kaart.troep .draai-voor canvas.troep-doek').length);
check('Units: elke kaart een figuur', figuren >= 5, String(figuren));
await p.screenshot({ path: `${UIT}/182-units.png` });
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
await zetSchat({ goud: 0, diamanten: 0, bezit: ['troep:pavese', 'troep:langboog', 'troep:trommelaar', 'troep:huurling', 'troep:slinger'] });
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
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
  for (let d = 4; d < 16 && x0 < 0; d++) for (let dx = -d; dx <= d && x0 < 0; dx++) { const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d; if ([0, 1, 2, 3, 4].every((k) => wegvinder.isVrij(x + k, y, 0) && wegvinder.isVrij(x + k, y + 1, 0))) { x0 = x; y0 = y; } }
  ['pavese', 'langboog', 'trommelaar', 'huurling', 'slinger'].forEach((sl, i) => { leger.zetOp(sl, y0 * B + x0 + i); leger.zetOp(sl, (y0 + 1) * B + x0 + i); });
  const iso = await import('/js/iso.js');
  const w = iso.rasterNaarWereld(x0 + 2.5, y0 + 1);
  camera.zetZoom(2.4); camera.kijkNaar(w.x, w.y);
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
check('maximum 4 per leger', /at most 4/.test(uit.maxReden || ''), uit.maxReden);
// figuren in het spel
const figuren2 = await p.evaluate(() => { const t = window.spel.tekenaar; const S = { PAVESE: 61, LANGBOOG: 62, TROMMEL: 63, HUURLING: 64, SLINGER: 65 }; try { return Object.values(S).map((n) => !!t.figuurVan(n)).every(Boolean); } catch (e) { return e.message; } });
check('figuren in het spel', figuren2 === true, String(figuren2));
check('geen scriptfouten', fouten.length === 0, fouten.join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
