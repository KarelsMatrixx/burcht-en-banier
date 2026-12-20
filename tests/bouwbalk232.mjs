// 0.232.0: staande iPhone (gedraaid): de bouwbalk schuift op voor de iOS-statusbalk, zodat Back te tikken is.
// Zonder notch (desktop-viewport) blijft de balk waar hij was.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
const poort = 8232;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
await p.addInitScript(() => { try { sessionStorage.setItem('burcht-banier.geenTitel', '1'); localStorage.setItem('tipGesloten', '1'); } catch (e) {} });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
await p.goto(`http://localhost:${poort}/?x=${Date.now()}`);
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); });
await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd); await p.waitForTimeout(500);
const css = readFileSync(new URL('../css/stijl.css', import.meta.url), 'utf8');
check('regel staat in stijl.css', /html\.gedraaid #bouwbalk \{ padding-left: max\(0px, calc\(env\(safe-area-inset-top\) - 12px\)\)/.test(css));
const links = () => p.evaluate(() => document.getElementById('bouwbalk').getBoundingClientRect().left);
// Zonder notch: geen verschuiving, ook niet met klasse gedraaid
await p.evaluate(() => document.documentElement.classList.add('gedraaid'));
check('padding 0 zonder notch', (await p.evaluate(() => getComputedStyle(document.getElementById('bouwbalk')).paddingLeft)) === '0px');
await p.evaluate(() => document.documentElement.classList.remove('gedraaid'));
// Back blijft tikbaar
await p.tap('#knop-hamer'); await p.waitForTimeout(300);
await (await p.$('#bouw-knoppen button:not([hidden])')).tap(); await p.waitForTimeout(300);
const boven = await p.evaluate(() => { const t = document.getElementById('knop-terug'); const r = t.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).id; });
check('Back is bovenste laag', boven === 'knop-terug', boven);
console.log(`${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
