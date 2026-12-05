// 0.162.0: winkelhelden en Wessel Young als tegenstander in Standard; de winkelhelden gaan open met de Store.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8162'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8162/'); await wacht();
const alles = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
await p.evaluate((alles) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: alles })); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, bezit: ['held:dirk'] })); }, alles); await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]');
const dicht = (id) => p.evaluate((id) => !!document.querySelector(`.slag-held[data-tegen="${id}"]`)?.classList.contains('dicht'), id);
check('Dirk (gekocht) is open', !(await dicht('dirk')));
check('Odila (niet gekocht) is dicht', await dicht('odila'));
check('Wessel Young open na level 10', !(await dicht('wesseljong')));
await p.tap('.slag-held[data-tegen="odila"]');
check('dichte winkelheld zegt: koop in de Store', /Store/.test(await p.evaluate(() => document.getElementById('keuze-tekst').textContent)));
await p.tap('.slag-held[data-tegen="dirk"]');
check('stijl van Dirk zichtbaar', /cavalry/.test(await p.evaluate(() => document.querySelector('.slag-stijl').textContent)));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${map}/30-tegenstanders-winkel.png` });
await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
check('gestart tegen Dirk', await p.evaluate(() => window.spel.modus.tegenstander === 'dirk'));
// zijn held rijdt mee en is rood
const r = await p.evaluate(() => { const s = window.spel; let gezien = false;
  for (let i = 0; i < 6000; i++) { s.strijd.stap(); for (const e of s.strijd.alleVijanden()) if (e.vijand === 'dirk' && !e.dood) gezien = true;
    if (i % 300 === 299) for (const e of s.strijd.alleVijanden()) if (!e.lijfwacht && !e.koning && !e.garnizoen && e.vijand !== 'dirk') e.dood = true; }
  return gezien; });
check('Dirk rijdt zelf mee met zijn aanval', r);
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`tegen162: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
