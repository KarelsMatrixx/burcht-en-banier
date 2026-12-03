// 0.145.2: de soundtrack loopt door van het hoofdmenu naar de wachtschermen (verhaalbeeld en briefing),
// ook na het herladen bij het kiezen van een level; pas bij het begin van het level komt de rustmuziek.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8345;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
const st = () => p.evaluate(() => window.spel.geluid.stand());
const nr = (s, n) => s.nummers.find((x) => x.naam === n) || {};
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(500);
await p.mouse.click(5, 5); await p.waitForTimeout(8000);
let s = await st();
const voor = nr(s, 'soundtrack').tijd;
check('hoofdmenu: soundtrack speelt', s.muziek === 'soundtrack' && voor >= 5, JSON.stringify(s.nummers));
// Level kiezen zoals de levelkaart: modus zetten, plek bewaren, herladen met verhaalbeeld.
await p.evaluate(() => {
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 2 }));
  sessionStorage.setItem('burcht-banier.toonBeeld', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1');
  window.spel.geluid.bewaarPlek();
});
await p.reload(); await wacht();
await p.waitForTimeout(2500);
s = await st();
check('verhaalbeeld staat', await p.evaluate(() => !document.getElementById('verhaalbeeld').hidden));
check('verhaalbeeld: soundtrack', s.muziek === 'soundtrack' && nr(s, 'soundtrack').speelt, JSON.stringify(s.nummers));
check('soundtrack gaat verder (niet vanaf 0)', nr(s, 'soundtrack').tijd >= voor, JSON.stringify([voor, s.nummers]));
// Verhaalbeeld weg: briefing, nog steeds soundtrack.
await p.waitForFunction(() => [...document.querySelectorAll('#verhaalbeeld button')].some((k) => !k.hidden && k.offsetWidth), null, { timeout: 20000 });
await p.evaluate(() => [...document.querySelectorAll('#verhaalbeeld button')].find((k) => !k.hidden && k.offsetWidth).click());
await p.waitForFunction(() => !document.getElementById('missie').hidden, null, { timeout: 20000 }).catch(() => {});
await p.waitForTimeout(1500);
s = await st();
check('briefing staat', await p.evaluate(() => !document.getElementById('missie').hidden));
check('briefing: soundtrack', s.muziek === 'soundtrack', JSON.stringify(s.nummers));
// Level begint: rustmuziek.
await p.tap('#missie-begin'); await p.waitForTimeout(5000);
s = await st();
check('level: rust', s.muziek === 'rust' && nr(s, 'rust').volume > 0.3 && nr(s, 'soundtrack').volume < 0.1, JSON.stringify(s.nummers));
// Vikinglevel (8): rust is viking, bij gevecht de strijdmuziek.
await p.evaluate(() => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 8 })); localStorage.setItem('burcht-banier.beeldGezien', '8'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.tap('#missie-begin'); await p.waitForTimeout(3500);
s = await st();
check('level 8: viking', s.muziek === 'viking', JSON.stringify(s.nummers));
await p.evaluate(async () => { const g = window.spel.geluid; for (let i = 0; i < 4; i++) { g.speel('sword_hit', { x: 300, y: 300 }); await new Promise((r) => setTimeout(r, 300)); } });
await p.waitForTimeout(3500);
s = await st();
check('level 8 gevecht: strijdmuziek', s.muziek === 'strijd' && nr(s, 'strijd').volume > 0.4 && nr(s, 'viking').volume < 0.2, JSON.stringify(s.nummers));
await p.waitForTimeout(13500);
s = await st();
check('level 8 na gevecht: terug naar viking', s.muziek === 'viking', JSON.stringify(s.nummers));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`wachtmuziek145: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
