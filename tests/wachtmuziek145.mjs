// 0.145.2: de soundtrack loopt door van het hoofdmenu naar de wachtschermen (verhaalbeeld en briefing),
// ook na het herladen bij het kiezen van een level; pas bij het begin van het level komt de rustmuziek.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8345;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=document-user-activation-required'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
await autoVerder(p);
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
// 0.145.4: een echt level kiezen op de levelkaart. Beeld en briefing komen VOOR het herladen (zelfde pagina,
// dus zonder tik na een herlaadbeurt, zoals op de iPhone), en de soundtrack loopt daar ononderbroken door.
await p.evaluate(() => { window.__zelfdePagina = 1; });
await p.tap('#titel-campagne'); await p.waitForTimeout(800);
await p.evaluate(() => document.querySelector('.punt[data-id="0"]').dispatchEvent(new MouseEvent('click', { bubbles: true })));
await p.waitForFunction(() => !document.getElementById('verhaalbeeld').hidden, null, { timeout: 10000 });
await p.waitForTimeout(1500);
s = await st();
check('verhaalbeeld staat (nog zelfde pagina)', await p.evaluate(() => window.__zelfdePagina === 1));
check('verhaalbeeld: soundtrack', s.muziek === 'soundtrack' && nr(s, 'soundtrack').speelt, JSON.stringify(s.nummers));
const t1 = nr(s, 'soundtrack').tijd;
await p.waitForFunction(() => !document.getElementById('missie').hidden, null, { timeout: 30000 });
await p.waitForTimeout(1500);
s = await st();
check('briefing staat (nog zelfde pagina)', await p.evaluate(() => window.__zelfdePagina === 1));
check('briefing: soundtrack loopt door', s.muziek === 'soundtrack' && nr(s, 'soundtrack').tijd > t1 - 0.01 || nr(s, 'soundtrack').tijd < t1, JSON.stringify(s.nummers));
check('briefing: titel gevuld', (await p.textContent('#missie-titel')).length > 2);
// Begin: herladen naar het level, zonder beeld of briefing opnieuw.
await Promise.all([p.waitForNavigation({ timeout: 20000 }), p.tap('#missie-begin')]);
await wacht(); await p.waitForTimeout(1500);
check('na herladen: geen beeld en geen briefing', await p.evaluate(() => document.getElementById('verhaalbeeld').hidden && document.getElementById('missie').hidden));
await p.mouse.click(5, 5); await p.waitForTimeout(5000);
s = await st();
check('level: rust', s.muziek === 'rust' && nr(s, 'rust').volume > 0.3, JSON.stringify(s.nummers));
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
