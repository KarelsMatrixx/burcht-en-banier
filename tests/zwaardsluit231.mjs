// 0.231.0: zwaard sluit het legermenu en laat de gekozen soldaten los.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const poort = 8231;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
await p.addInitScript(() => { try { sessionStorage.setItem('burcht-banier.geenTitel', '1'); localStorage.setItem('tipGesloten', '1'); } catch (e) {} });
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/?x=${Date.now()}`); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); sessionStorage.removeItem('burcht-banier.paneel'); });
await p.reload(); await wacht(); await p.waitForTimeout(500);
await p.evaluate(() => { const m = document.getElementById('melding'); if (m) m.hidden = true; });
await p.evaluate(() => window.spel.leger.zetStand([['ridder', 12, 50, 60, 0], ['ridder', 13, 50, 60, 0]]));
await p.waitForTimeout(300);
const gekozen = () => p.evaluate(() => window.spel.leger.aantalGekozen());
// zwaard open, alles kiezen, zwaard dicht: niemand gekozen
await p.tap('#knop-zwaard'); await p.waitForTimeout(250);
await p.evaluate(() => window.spel.leger.kiesAlles());
check('twee gekozen', (await gekozen()) === 2, await gekozen());
await p.tap('#knop-zwaard'); await p.waitForTimeout(250);
check('zwaard dicht: niemand gekozen', (await gekozen()) === 0, await gekozen());
// keuze maken terwijl het menu dicht is, dan het zwaard openen: keuze blijft
await p.evaluate(() => window.spel.leger.kiesAlles()); await p.waitForTimeout(250);
const open = await p.evaluate(() => document.getElementById('knop-zwaard').classList.contains('actief'));
if (!open) { await p.tap('#knop-zwaard'); await p.waitForTimeout(250); }
check('zwaard open: keuze blijft', (await gekozen()) === 2, await gekozen());
check('geen paginafouten', fouten.length === 0, fouten.join('|'));
console.log(`${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
