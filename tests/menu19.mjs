import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8127'], { cwd: '/home/claude/spel', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd);
const zicht = (id) => p.evaluate((id) => !document.getElementById(id).hidden, id);
await p.goto('http://localhost:8127/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await wacht();
check('beginscherm bij openen', await zicht('titelscherm') && await zicht('titel-voorpagina'));
check('0.149.0: geen Continue meer', !(await p.$('#titel-verder')));
const t0 = await p.evaluate(() => JSON.stringify(window.spel.strijd.stand().heer.voorraad));
await p.waitForTimeout(2500);
const t1 = await p.evaluate(() => JSON.stringify(window.spel.strijd.stand().heer.voorraad));
check('spel staat stil achter beginscherm', t0 === t1, `${t0} ${t1}`);
await p.screenshot({ path: '/home/claude/stap19-titel.png' });
await p.tap('#titel-campagne'); await p.tap('.keuze-kaart[data-id="wessel"]');
check('levelkaart open', await zicht('titel-kaart'));
const pt = await p.$$eval('#kaart-doek .punt', (g) => g.map((x) => x.getAttribute('class')));
console.log(pt.join(' | '));
check('11 punten: proloog open, 1 tot 3 dicht (nieuw spel)', pt.length === 11 && /open/.test(pt[0]) && /dicht/.test(pt[1]) && /dicht/.test(pt[2]) && /dicht/.test(pt[3]), pt.join('|'));
await p.screenshot({ path: '/home/claude/stap19-kaart.png' });
// dicht level aantikken: melding, geen start
const bx = async (i) => { const r = await (await p.$$('#kaart-doek .punt .tikvlak'))[i].boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
let [x, y] = await bx(2); await p.touchscreen.tap(x, y);
await p.waitForTimeout(300);   // 0.197.0: eerst het informatiescherm; op slot geen verhaal en Play uit
check('dicht level geeft uitleg', /first/.test(await p.textContent('#li-lore')) && await p.isDisabled('#li-speel'), await p.textContent('#li-lore'));
await p.tap('#li-terug');
// level 1 starten (kan pas na de proloog)
await p.evaluate(() => localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0] }))); await p.reload(); await wacht(); await p.tap('#titel-campagne'); await p.tap('.keuze-kaart[data-id="wessel"]'); await p.waitForTimeout(500);
[x, y] = await bx(1);
await p.touchscreen.tap(x, y);
await p.waitForTimeout(300); await p.tap('#li-speel');   // 0.197.0: Play op het informatiescherm
// 0.145.4: eerst het verhaalbeeld en de briefing (nog op dezelfde pagina, zodat de muziek doorloopt), dan pas herladen.
await p.waitForFunction(() => !document.getElementById('verhaalbeeld').hidden, null, { timeout: 10000 });
check('eerst het verhaalbeeld', await zicht('verhaalbeeld') && !(await zicht('missie')));
await p.waitForTimeout(1500); await p.screenshot({ path: '/home/claude/verhaalbeeld.png' });
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 30000 });
check('daarna de missie-intro', await zicht('missie'));
await Promise.all([p.waitForNavigation(), p.tap('#missie-begin')]); await wacht();
check('na level kiezen geen beginscherm', !(await zicht('titelscherm')));
const m = await p.evaluate(() => window.spel.modus);
check('missie 1 actief', m.soort === 'campagne' && m.missie === 1, JSON.stringify(m));
check('na het herladen geen beeld en geen intro meer', !(await zicht('verhaalbeeld')) && !(await zicht('missie')));

// De rol toont het doel van dit level
await p.tap('#knop-menu');
check('rol opent doel', await zicht('doelpaneel'));
check('doel noemt level en heer', /Level 1/.test(await p.textContent('#doel-titel')) && /Reinout/.test(await p.textContent('#doel-tegen')));
check('rol opent geen levelkaart', !(await zicht('titelscherm')));
await p.evaluate(() => { const g = document.getElementById('gids-kaart'); if (g) g.style.display = 'none'; });   // 0.145.4: de gids start nu bij het laden, niet pas na de tik op Begin
await p.tap('#doel-sluit');
check('doel dicht', !(await zicht('doelpaneel')));
// Tandwiel, Level map opent de kaart; huidige level = nu
await p.tap('#knop-instellingen');
await p.tap('#knop-levels');
check('menu opent levelkaart', await zicht('titel-kaart'));
const pt2 = await p.$$eval('#kaart-doek .punt', (g) => g.map((x) => x.getAttribute('class')));
check('level 1 is nu', /nu/.test(pt2[1]), pt2.join('|'));
const k0 = await p.evaluate(() => JSON.stringify(window.spel.strijd.stand().heer.voorraad)); await p.waitForTimeout(2000);
check('spel stil bij open kaart', k0 === (await p.evaluate(() => JSON.stringify(window.spel.strijd.stand().heer.voorraad))));
[x, y] = await bx(1); await p.touchscreen.tap(x, y);   // nu-level: gewoon verder
check('tik op huidig level sluit kaart', !(await zicht('titelscherm')));
check('tik op huidig level: eerst het verhaalbeeld', await zicht('verhaalbeeld'));
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 30000 });
await p.waitForTimeout(1500);
check('spel loopt weer', (await p.evaluate(() => JSON.stringify(window.spel.strijd.stand().heer.voorraad))) > k0);
// vrij spel via voorpagina na verversen
await p.reload(); await wacht();
check('na verversen weer beginscherm', await zicht('titelscherm') && await zicht('titel-voorpagina'));
// gewonnen level 1 -> level 2 open en getoond als gewonnen
await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1] })); }); await p.reload(); await wacht();
await p.tap('#titel-campagne'); await p.tap('.keuze-kaart[data-id="wessel"]');
const pt3 = await p.$$eval('#kaart-doek .punt', (g) => g.map((x) => x.getAttribute('class')));
check('level 1 gewonnen, 2 open, 3 dicht', /gewonnen/.test(pt3[1]) && /(open|nu)/.test(pt3[2]) && /dicht/.test(pt3[3]), pt3.join('|'));
console.log('fouten', fouten, 'ok', ok, 'fout', fout);
await b.close(); srv.kill();
