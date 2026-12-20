// 0.202.0: een tik op een soldaat in het bouwmenu sluit het en opent het legermenu (Karel); tikken op de grond geven geen bevel.
// Hamer open = keuze los; een tik op een soldaat kiest hem niet; een tik op de grond is geen bevel.
// Ook in een groep (Resources) en na Back. Bouwmenu dicht: tikken kiest weer.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const poort = 8211;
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
await p.evaluate(() => window.spel.leger.zetStand([['ridder', 12, 50, 60, 0]]));
await p.waitForTimeout(300);
const gekozen = () => p.evaluate(() => window.spel.leger.aantalGekozen());
const ridder = () => p.evaluate(() => { const e = window.spel.leger.soldaten().find((s) => s.soldaat.sleutel === 'ridder'); return { x: e.x, y: e.y }; });
// Het scherm-punt van de ridder (midden van zijn lijf), camera op hem gericht
const opRidder = () => p.evaluate(() => {
  const s = window.spel; const e = s.leger.soldaten().find((q) => q.soldaat.sleutel === 'ridder');
  const T = s.CONFIG.tegel; const wx = (e.x - e.y) * (T.breedte / 2), wy = (e.x + e.y) * (T.hoogte / 2) - 16 - e.hoogte;
  s.camera.kijkNaar(wx, wy); const sc = s.camera.wereldNaarScherm(wx, wy);
  const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + sc.x, y: r.top + sc.y };
});
const tikRidder = async () => { const pt = await opRidder(); await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(450); };
const bouwOpen = () => p.evaluate(() => window.spel.ui.bouwMenuOpen());

// 1. Gewoon: tik op de ridder kiest hem
await tikRidder();
check('zonder bouwmenu: tik kiest de ridder', (await gekozen()) === 1, await gekozen());
// 2. Hamer open: keuze los
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
check('bouwmenu open', await bouwOpen());
check('hamer open: niemand gekozen', (await gekozen()) === 0, await gekozen());
// 3. Tik op de ridder in het bouwmenu: bouwmenu dicht, legermenu open, ridder gekozen
await tikRidder();
check('bouwmenu: tik op ridder kiest hem', (await gekozen()) === 1, await gekozen());
check('bouwmenu is dicht', !(await bouwOpen()));
check('legermenu is open', await p.evaluate(() => !document.getElementById('leger-balk').hidden));
// terug naar bouwmenu voor de volgende controles
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
check('bouwmenu weer open, keuze los', (await bouwOpen()) && (await gekozen()) === 0, await gekozen());
// 4. Toch iemand gekozen (bv. via een sneltoets): een tik op de grond is geen bevel
await p.evaluate(() => window.spel.leger.kiesAlles());
const voor = await ridder();
// een punt op de kaart waar geen knop of melding overheen ligt
const grond = await p.evaluate(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect();
  for (const [fx, fy] of [[0.3, 0.6], [0.25, 0.7], [0.7, 0.6], [0.35, 0.5], [0.6, 0.75]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (document.elementFromPoint(x, y) === c) return { x, y }; }
  return null; });
check('vrij punt op de kaart', !!grond);
await p.touchscreen.tap(grond.x, grond.y); await p.waitForTimeout(300);
check('bouwmenu: tik op grond laat keuze los', (await gekozen()) === 0, await gekozen());
await p.evaluate(() => window.spel.stapVoorTest(60));
const na = await ridder();
check('ridder loopt niet weg', Math.hypot(na.x - voor.x, na.y - voor.y) < 0.3, JSON.stringify([voor, na]));
// 5. In een groep (Resources) en na Back: tik gaat ook naar het legermenu
await p.tap('#bouw-knoppen [data-open="grondstof"]'); await p.waitForTimeout(250);
await tikRidder();
check('groep Resources: tik kiest en sluit bouwmenu', (await gekozen()) === 1 && !(await bouwOpen()), await gekozen());
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
await p.tap('#bouw-knoppen [data-open="grondstof"]'); await p.waitForTimeout(250);
await p.tap('#knop-terug'); await p.waitForTimeout(250);
check('na Back nog bouwmenu', await bouwOpen());
await tikRidder();
check('na Back: tik kiest en sluit bouwmenu', (await gekozen()) === 1 && !(await bouwOpen()), await gekozen());
// 6. Dubbeltik in het bouwmenu: ridder gekozen, bouwmenu dicht, geen fouten
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
{ const pt = await opRidder(); await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(80); await p.touchscreen.tap(pt.x, pt.y); await p.waitForTimeout(450); }
check('bouwmenu: dubbeltik kiest en sluit bouwmenu', (await gekozen()) === 1 && !(await bouwOpen()), await gekozen());
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
if (await bouwOpen()) { await p.tap('#knop-hamer'); await p.waitForTimeout(250); }
// 7. Bouwmenu dicht: tikken kiest weer
await p.tap('#knop-hamer'); await p.waitForTimeout(250);
if (await bouwOpen()) { await p.tap('#knop-hamer'); await p.waitForTimeout(250); }
check('bouwmenu dicht', !(await bouwOpen()));
await tikRidder();
check('bouwmenu dicht: tik kiest weer', (await gekozen()) === 1, await gekozen());
// 8. Het legermenu staat vanzelf open (soldaat gekozen); het zwaard sluit het en laat de keuze los (0.231.0)
await p.tap('#knop-zwaard'); await p.waitForTimeout(250);
check('zwaard sluit legermenu: keuze los', (await gekozen()) === 0, await gekozen());
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`bouwmenu211: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
