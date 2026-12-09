// Store: wonderen kopen en de poort in het gilde (0.156.0).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8350;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
const start = (klaar, goud) => p.evaluate(([k, g]) => { localStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: g, diamanten: 0, eerste: [], bezit: [] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); localStorage.setItem('tipGesloten', '1'); }, [klaar, goud]);
const opstart = async () => { await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { const z = await p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!e.offsetWidth; }, sel); if (z) await p.click(sel); } await p.waitForTimeout(800); };
const reden = (sl) => p.evaluate((sl) => { const { bouwer, bouwwerken, kaart } = window.spel; const s = kaart.start[0]; return bouwer.waaromNiet(Math.floor(s.x) + 7, Math.floor(s.y) + 7, bouwwerken[sl]); }, sl);
// 1. Level 10 niet gewonnen (Standard/vrij spel): gilde dicht.
await start([1, 2, 3], 3000); await opstart();
check('zonder level 10: het gilde is dicht', /after level 10/.test(await reden('gilde')), await reden('gilde'));
check('zonder level 10: Otgers wonder is dicht', /win level 10/.test(await reden('valkenspits')), await reden('valkenspits'));
// 2. Level 10 gewonnen, niets gekocht.
await start([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3000); await opstart();
check('na level 10: gilde open', !/after level 10/.test(await reden('gilde')), await reden('gilde'));
check('na level 10: Otgers wonder niet dicht', !/win level 10|Store/.test(await reden('valkenspits')), await reden('valkenspits'));
check('Store-wonder is dicht zonder aankoop', /buy it in the Store/.test(await reden('haardhal')), await reden('haardhal'));
// 3. De Store: zes kaarten, kopen met bevestiging.
await p.evaluate(async () => { const w = await import('/js/winkel.js'); w.open('wonders'); });
await p.waitForTimeout(800);
const n = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-kaart.wonder').length);
check('Store toont zes wonderen', n === 6, n);
const beeld = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-wonder-beeld').length);
check('elk wonder heeft een plaatje', beeld === 6, beeld);
const eerste = '#winkel .winkel-kaart.wonder:nth-child(1) .winkel-koop';
await p.screenshot({ path: '/home/claude/shots/winkel_wonders.png' });
await p.click(eerste); await p.waitForTimeout(200);
const mid = await p.evaluate(() => ({ goud: JSON.parse(localStorage.getItem('burcht-banier.schatkist')).goud, bev: document.querySelector('#winkel .winkel-kaart.wonder .winkel-koop').classList.contains('bevestig') }));
check('eerste tik vraagt om bevestiging, nog niet betaald', mid.bev && mid.goud === 3000, JSON.stringify(mid));
await p.click(eerste); await p.waitForTimeout(300);
const na = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')));
check('tweede tik koopt het wonder', na.bezit.includes('wonder:haardhal') && na.goud === 2000, JSON.stringify(na));
check('gekocht wonder is niet langer dicht', !/Store/.test(await reden('haardhal')), await reden('haardhal'));
// 4. Te weinig goud
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('burcht-banier.schatkist')); s.goud = 10; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(s)); });
await p.evaluate(async () => { const w = await import('/js/winkel.js'); w.sluit(); w.open('wonders'); });
await p.waitForTimeout(400);
await p.click('#winkel .winkel-kaart.wonder:nth-child(2) .winkel-koop'); await p.waitForTimeout(200);
const arm = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')));
check('te weinig goud: niet gekocht', !arm.bezit.includes('wonder:houtkathedraal') && arm.goud === 10, JSON.stringify(arm));
check('geen paginafouten', fouten.length === 0, fouten.join('|'));
console.log(`winkel156: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
