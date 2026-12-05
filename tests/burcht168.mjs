// 0.168.0: steen voor je kasteel in de Store (tab Castle): kopen, bouwen, in het spel. Rood houdt zijn steen.
// node tests/burcht168.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8368;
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
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const klaar = async () => { await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(700); };
await p.goto(`http://localhost:${POORT}/`);
await klaar();
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); v.goud = 2000; v.diamanten = 260; v.bezit = []; v.gekozen = {}; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); });
await p.reload(); await klaar();
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="burcht"]').click());
await p.waitForTimeout(600);
const kaarten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.burcht')].map((k) => ({ naam: k.querySelector('.winkel-naam').textContent, doeken: k.querySelectorAll('canvas').length, knop: k.querySelector('.winkel-koop').textContent })));
check('elf stenen met drie stukken', kaarten.length === 11 && kaarten.every((k) => k.doeken === 3), JSON.stringify(kaarten));
check('Old Stone gebouwd', kaarten[0].knop === 'Built');
await p.screenshot({ path: `${UIT}/168-burcht.png` });
const knop = (i) => `#winkel .winkel-kaart.burcht:nth-child(${i}) .winkel-koop`;
await p.evaluate((s) => document.querySelector(s).click(), knop(3));
await p.evaluate((s) => document.querySelector(s).click(), knop(3));
await p.waitForTimeout(300);
let v = await schat();
check('Sandstone gekocht en gebouwd', v.goud === 500 && v.gekozen.burcht === 'zand', JSON.stringify(v));
await p.evaluate((s) => document.querySelector(s).click(), knop(11));
await p.waitForTimeout(200);
check('Celestial Keep te duur', !(await schat()).bezit.includes('burcht:hemelsteen') && /more diamonds/.test(await p.textContent('#winkel .winkel-melding')));
await p.evaluate((s) => document.querySelector(s).click(), knop(7));
await p.evaluate((s) => document.querySelector(s).click(), knop(7));
await p.waitForTimeout(300);
v = await schat();
check('Frost Palace gekocht en gebouwd', v.diamanten === 10 && v.gekozen.burcht === 'ijs', JSON.stringify(v));
for (const [i, x] of [[0, 1800], [1, 3200], [2, 5000]]) { await p.evaluate((x) => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = x; }, x); await p.waitForTimeout(200); await p.screenshot({ path: `${UIT}/168-legendarisch-${i}.png` }); }
// in het spel (Frost Palace), vrij spel: rood houdt Old Stone
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist'));  localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands' })); localStorage.removeItem('burcht-banier.standard'); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await klaar();
for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) { await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1')); await p.reload(); await klaar(); }
const rood = await p.evaluate(() => window.spel.assets.heeft('rood.muur') && window.spel.assets.heeft('rood.burcht'));
check('rood heeft eigen muur en burcht', rood);
await p.waitForTimeout(1200);
await p.screenshot({ path: `${UIT}/168-spel.png` });
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
