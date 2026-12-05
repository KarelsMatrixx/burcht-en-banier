// 0.169.1: Bartholts "Build these first" alleen in level 1 t/m 3; level 10 zonder het verhaal van de open achterpoort.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8271;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
const start = async (missie) => {
  await p.goto(`http://localhost:${poort}/`); await wacht();
  await p.evaluate((m) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, missie);
  await p.reload(); await wacht(); await p.waitForTimeout(300);
  await p.tap('#missie-begin'); await p.waitForTimeout(1500);
};
const camp = await (await fetch(`http://localhost:${poort}/data/campagne.json`)).json();
const tekst = JSON.stringify(camp.levels.filter((l) => l.id === 9 || l.id === 10));
check('data: geen verhaal meer over de open achterpoort', !/back gate|gap in the outer|stands open|Reinout.s gap|kept a promise/.test(tekst), tekst.match(/back gate|gap in the outer|stands open|kept a promise/g));
check('data: eersteBericht loopt tot level 3', camp.eersteBericht.totLevel === 3);
for (const m of [4, 10]) {
  await start(m);
  await p.waitForTimeout(9000);
  const log = await p.evaluate(() => window.spel.ui.logboek().map((r) => r.tekst || '').join(' | '));
  check(`level ${m}: geen "Build these first"`, !/Build these first/.test(log), log.slice(0, 200));
}
check('geen scriptfouten', fouten.length === 0, fouten.join('\n'));
console.log(`eerste3_171: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
