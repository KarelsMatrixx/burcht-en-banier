// 0.148.1: geen donder (level 10) op het beginscherm; in het level wel.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8391;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
const st = () => p.evaluate(() => window.spel.geluid.stand());

await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); });
await p.reload(); await wacht(); await p.waitForTimeout(500);
await p.mouse.click(5, 5); await p.waitForTimeout(40000);   // ruim twee flitsen (elke 17 s)
let s = await st();
check('geluid staat aan', s.ctx === 'running', s.ctx);
check('beginscherm: geen donder', !s.gehoord.includes('thunder'), JSON.stringify(s.gehoord));
check('beginscherm: geen kerkklok', !s.gehoord.includes('church_bell'), JSON.stringify(s.gehoord));

await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.reload(); await wacht(); await p.waitForTimeout(500);
await p.waitForTimeout(500);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(40000);
s = await st();
check('in level 10: wel donder', s.gehoord.includes('thunder'), JSON.stringify(s.gehoord));
check('geen paginafouten', !fouten.length, fouten.join(' | '));
console.log(`${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
