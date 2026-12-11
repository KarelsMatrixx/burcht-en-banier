// 0.192.0: een 'los' van een vinger die nooit aankomt (iOS veeg, app wissel, menu)
// mag het knijpen niet blijvend kapotmaken. Vroeger bleef zo'n spookvinger staan:
// dan zoomde één vinger en deden twee vingers niets meer.
// Gebruik: node tests/vingers192.mjs [map van het spel]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8500 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
const p = await ctx.newPage();
await autoVerder(p);
await p.addInitScript(() => { try { sessionStorage.setItem('burcht-banier.geenTitel', '1'); } catch (e) {} });
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
let goed = 0, fout = 0;
const check = (n, w, x = '') => { if (w) goed++; else { fout++; console.log('FOUT:', n, x); } };
await p.goto(`http://localhost:${poort}/?x=${Date.now()}`);
await p.waitForFunction(() => window.spel && window.spel.camera, null, { timeout: 20000 });
await p.waitForTimeout(500);

// Zet de camera midden in het zoombereik en geef helpers voor nep-vingers.
await p.evaluate(() => {
  const c = window.spel.camera; c.zoom = 1.2; c.x = 0; c.y = 600; c.begrens && c.begrens();
  const el = document.getElementById('spel');
  window.__v = (soort, id, x, y, primair) => el.dispatchEvent(new PointerEvent(soort, {
    pointerId: id, pointerType: 'touch', isPrimary: primair, clientX: x, clientY: y, bubbles: true, cancelable: true,
  }));
  window.__cam = () => ({ zoom: window.spel.camera.zoom, x: window.spel.camera.x, y: window.spel.camera.y });
});
const cam = () => p.evaluate(() => window.__cam());
const vingers = () => p.evaluate(() => window.spel.aanraak ? window.spel.aanraak.aantalVingers() : -1);

// 1. Spookvinger: vinger 1 gaat neer en zijn 'los' raakt zoek.
await p.evaluate(() => { window.__v('pointerdown', 1, 300, 200, true); window.__v('pointermove', 1, 320, 200, true); });
// Nieuwe aanraking met één vinger: moet schuiven, niet zoomen.
let c0 = await cam();
await p.evaluate(() => {
  window.__v('pointerdown', 2, 400, 200, true);
  for (let i = 1; i <= 10; i++) window.__v('pointermove', 2, 400 + i * 15, 200, true);
});
let c1 = await cam();
check('één vinger na spookvinger zoomt niet', Math.abs(c1.zoom - c0.zoom) < 1e-6, JSON.stringify([c0, c1]));
check('één vinger na spookvinger schuift', Math.abs(c1.x - c0.x) > 1, JSON.stringify([c0, c1]));
// Tweede vinger erbij en uit elkaar: moet zoomen.
await p.evaluate(() => {
  window.__v('pointerdown', 3, 300, 200, false);
  for (let i = 1; i <= 10; i++) window.__v('pointermove', 3, 300 - i * 10, 200, false);
});
let c2 = await cam();
check('twee vingers na spookvinger zoomen', c2.zoom > c1.zoom + 0.05, JSON.stringify([c1, c2]));
await p.evaluate(() => { window.__v('pointerup', 3, 200, 200, false); window.__v('pointerup', 2, 550, 200, true); });
check('na loslaten geen vingers meer onthouden', (await vingers()) === 0, await vingers());

// 2. Vangnet touchend zonder vingers: onthouden vingers worden opgeruimd.
await p.evaluate(() => {
  window.__v('pointerdown', 7, 300, 200, true);
  window.__v('pointerdown', 8, 400, 200, false);
  document.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
});
await p.waitForTimeout(250);
check('touchend zonder vingers ruimt op', (await vingers()) === 0, await vingers());

// 3. App wisselen / scherm weg (blur): alles los.
await p.evaluate(() => { window.__v('pointerdown', 9, 300, 200, true); window.dispatchEvent(new Event('blur')); });
check('blur ruimt op', (await vingers()) === 0, await vingers());

// 4. Afgebroken vinger (pointercancel) en kwijtgeraakte vangst.
await p.evaluate(() => { window.__v('pointerdown', 10, 300, 200, true); window.__v('pointercancel', 10, 300, 200, true); });
check('pointercancel ruimt op', (await vingers()) === 0, await vingers());

// 5. Echt knijpen met twee aanraakpunten (CDP) werkt nog.
const cdp = await ctx.newCDPSession(p);
c0 = await cam();
const punt = (x, y, id) => ({ x, y, id });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punt(380, 200, 1), punt(460, 200, 2)] });
for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [punt(380 - i * 10, 200, 1), punt(460 + i * 10, 200, 2)] });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await p.waitForTimeout(200);
c1 = await cam();
check('echt knijpen zoomt in', c1.zoom > c0.zoom + 0.05, JSON.stringify([c0, c1]));
check('na echt knijpen geen vingers over', (await vingers()) === 0, await vingers());
// Daarna één echte vinger: schuift, zoomt niet.
c0 = await cam();
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punt(400, 200, 3)] });
for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [punt(400 + i * 15, 210, 3)] });
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
c1 = await cam();
check('één echte vinger schuift zonder zoom', Math.abs(c1.zoom - c0.zoom) < 1e-6 && Math.abs(c1.x - c0.x) > 1, JSON.stringify([c0, c1]));

check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`vingers192: ${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
