// 0.193.0: de taak rechtsboven (#taak) vervaagt na een paar seconden en staat ook in de rol.
// Level 10 (Mournkeep): na 3 s staat hij in beeld, na 12 s is hij vervaagd, in de rol staat "Now: ...".
// Gebruik: node tests/taak191.mjs [map van het spel] [voorvoegsel screenshots]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const naam = process.argv[3] || 'taak191';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });
const poort = 8450 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
let goed = 0, fout = 0;
const check = (n, ok, extra = '') => { if (ok) goed++; else fout++; console.log(`${ok ? 'OK ' : 'FOUT'} ${n} ${extra}`); };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto(`http://localhost:${poort}/?x=` + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.evaluate(() => { const v = document.getElementById('verhaal'); if (v) v.hidden = true; });
const stand = () => p.evaluate(() => { const t = document.getElementById('taak'); return { tekst: t.textContent, zichtbaar: !t.hidden && Number(getComputedStyle(t).opacity) > 0.5 }; });
await p.waitForFunction(() => !document.getElementById('taak').hidden, null, { timeout: 20000 }).catch(() => {});
await p.waitForTimeout(2000);
const s1 = await stand();
check('taak in beeld bij begin', s1.zichtbaar, JSON.stringify(s1));
await p.screenshot({ path: `${map}/${naam}-begin.png` });
await p.waitForTimeout(9000);
const s2 = await stand();
check('taak vervaagd na 11 s', !s2.zichtbaar, JSON.stringify(s2));
await p.screenshot({ path: `${map}/${naam}-later.png` });
// Dezelfde zin met andere cijfers haalt hem niet terug, een andere zin wel (rechtstreeks via ui.toonTaak).
const zichtbaar = () => p.evaluate(() => !document.getElementById('taak').classList.contains('vervaagd') && !document.getElementById('taak').hidden);
// Het level zet elke halve seconde zijn eigen zin: zet dat even stil, en roep de echte functie zelf aan.
await p.evaluate(() => { const ui = window.spel.ui; window.echteTaak = ui.toonTaak.bind(ui); ui.toonTaak = () => {}; window.echteTaak('Hold the hut: 3:20 left'); });
check('nieuwe zin komt in beeld', await zichtbaar());
await p.waitForTimeout(8600);
await p.evaluate(() => { window.echteTaak('Hold the hut: 3:11 left'); });
check('alleen andere cijfers: blijft weg', !(await zichtbaar()));
await p.evaluate(() => { window.echteTaak('Defeat Brandt: 12 guards left'); });
check('andere zin: weer in beeld', await zichtbaar());
// Een lopende klok of teller (blijf: true) blijft staan (besluit Karel 11 dec).
await p.evaluate(() => { window.echteTaak('Survive the raids: wave 1 of 5, next in 0:40', { blijf: true }); });
await p.waitForTimeout(8600);
await p.evaluate(() => { window.echteTaak('Survive the raids: wave 1 of 5, next in 0:31', { blijf: true }); });
check('klok met blijf: na 8,6 s nog in beeld', await zichtbaar());
await p.evaluate(() => { window.spel.ui.toonTaak = window.echteTaak; window.echteTaak('Break through the rings and defeat Duke Ottger'); });
await p.click('#knop-menu');
await p.waitForTimeout(500);
const nu = await p.evaluate(() => { const e = document.getElementById('doel-nu'); return e ? { tekst: e.textContent, zichtbaar: !e.hidden } : null; });
check('rol toont de taak van nu', !!nu && nu.zichtbaar && nu.tekst.includes('Ottger'), JSON.stringify(nu));
await p.screenshot({ path: `${map}/${naam}-rol.png` });
console.log('fouten', fouten.length, fouten.slice(0, 5).join(' | '));
console.log(`${goed} goed, ${fout} fout`);
srv.kill(); await b.close();
