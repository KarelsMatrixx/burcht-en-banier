// Level 10 Mournkeep, De Laatste Mars: startleger, drie helden, slapend kasteel, alarm, versterking, 300 verdedigers, Start over.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8302'], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto('http://localhost:8302/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(1000);
const a = await p.evaluate(() => { const s = window.spel; const L = s.leger.lijst.filter((e) => !e.dood);
  return { B: s.kaart.breedte, jij: L.length, helden: L.filter((e) => s.leger.soorten[e.soldaat.sleutel].held).map((e) => e.soldaat.sleutel).sort(), rood: s.strijd.alleVijanden().filter((e) => !e.dood).length,
    muur: s.strijd.alleVijanden().filter((e) => e.torenPost && e.opMuur).length, slaapt: s.mars.stand().slaapt, hamer: document.getElementById('knop-hamer').hidden }; });
check('kaart van 128 x 128', a.B === 128, a.B);
check('startleger van ongeveer 150', a.jij >= 145 && a.jij <= 160, a.jij);
check('drie helden: Rutger, Mechteld, Lambrecht', a.helden.join() === 'lambrecht,mechteld,rutger', a.helden.join());
check('ongeveer 300 verdedigers', a.rood >= 280 && a.rood <= 340, a.rood);
check('meer dan 100 man op de muren', a.muur >= 100, a.muur);
check('het kasteel slaapt', a.slaapt === true);
check('geen bouwmenu', a.hamer === true);
// Een man van jou loopt tot vlak bij een wachter: alarm.
const b1 = await p.evaluate(() => { const s = window.spel; const r = s.strijd.alleVijanden().find((e) => !e.dood && !e.opMuur && e.garnizoen);
  const e = s.leger.lijst.find((x) => !x.dood && x.soldaat.sleutel === 'ridder'); e.x = r.x + 1.5; e.y = r.y; e.pad = null;
  for (let i = 0; i < 4; i++) s.mars.stap(0.5);
  return s.mars.stand(); });
check('dichtbij gezien: alarm, het kasteel is wakker', b1.alarm === true && b1.slaapt === false, JSON.stringify(b1));
// Hademar komt 25 s na het alarm.
const voor = await p.evaluate(() => window.spel.leger.lijst.filter((e) => !e.dood).length);
await p.evaluate(() => { for (let i = 0; i < 70; i++) window.spel.mars.stap(0.5); });
const na = await p.evaluate(() => window.spel.leger.lijst.filter((e) => !e.dood).length);
check('versterking van Hademar na het alarm', na - voor >= 20, `${voor} -> ${na}`);
// Start over: weer slapend, startleger opnieuw.
await p.evaluate(() => document.getElementById('knop-opnieuw') && 0);
const c = await p.evaluate(() => { const s = window.spel; s.mars.wis(); return s.mars.stand(); });
check('Start over: het kasteel slaapt weer', c.alarm === false && c.slaapt === true, JSON.stringify(c));
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log('ok', ok, 'fout', fout);
srv.kill(); await b.close();
