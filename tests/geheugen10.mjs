// Kopie van geheugen138 met MISSIE als omgevingsvariabele (level 10: MISSIE=10).
// 0.138.2: zwarte vlakken met witte lijnen op de iPhone. Oorzaak: weggegooide grondstukken (en tijdelijke
// doeken van de poppetjes) hielden hun canvasgeheugen vast tot de opruimer kwam; ver uitgezoomd werden
// er elk beeld stukken gemaakt en weer weggegooid. Deze test zoomt helemaal uit, schuift lang over de kaart
// en telt het geheugen van alle doeken die nog een maat hebben.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8391;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctxB = await b.newContext({ viewport: { width: 859, height: 396 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
await ctxB.addInitScript(() => {
  const alle = [];
  window.__doeken = alle;
  const orig = Document.prototype.createElement;
  Document.prototype.createElement = function (naam, ...rest) {
    const el = orig.call(this, naam, ...rest);
    if (String(naam).toLowerCase() === 'canvas') alle.push(el);
    return el;
  };
  window.__geheugenMB = () => alle.reduce((t, c) => t + c.width * c.height * 4, 0) / 1048576;
});
const p = await ctxB.newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate((MISSIE) => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
  localStorage.setItem('burcht-banier.introGezien', '1');
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: MISSIE }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
}, Number(process.env.MISSIE || 3));
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);
const voor = await p.evaluate(() => window.__geheugenMB());
// Helemaal uitzoomen en in een grote lus over de kaart schuiven.
const kaartMaat = await p.evaluate(() => ({ b: window.spel.kaart.breedte, h: window.spel.kaart.hoogte }));
let piek = 0;
for (let ronde = 0; ronde < 3; ronde++) {
  for (let i = 0; i < 40; i++) {
    const hoek = (i / 40) * Math.PI * 2;
    await p.evaluate(({ hoek, m }) => {
      const s = window.spel; s.camera.zetZoom(0.01);
      const gx = m.b / 2 + Math.cos(hoek) * m.b * 0.35, gy = m.h / 2 + Math.sin(hoek) * m.h * 0.35;
      s.camera.kijkNaar((gx - gy) * 32, (gx + gy) * 16);
    }, { hoek, m: kaartMaat });
    await p.waitForTimeout(60);
    piek = Math.max(piek, await p.evaluate(() => window.__geheugenMB()));
  }
}
const na = await p.evaluate(() => window.__geheugenMB());
console.log(`canvasgeheugen: start ${voor.toFixed(0)} MB, piek ${piek.toFixed(0)} MB, eind ${na.toFixed(0)} MB, doeken ${await p.evaluate(() => window.__doeken.length)}`);
check('canvasgeheugen bij de start onder 150 MB (was 224)', voor < 150, voor.toFixed(0));
check('canvasgeheugen groeit niet door met schuiven (eind < start + 60 MB)', na < voor + 60, `${voor.toFixed(0)} -> ${na.toFixed(0)}`);
check('piek blijft onder 180 MB', piek < 180, piek.toFixed(0));
check('geen fouten op de pagina', fouten.length === 0, fouten.slice(0, 3).join(' | '));
await p.screenshot({ path: '/home/claude/werk/geheugen138.png' });
console.log(`geheugen138: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
