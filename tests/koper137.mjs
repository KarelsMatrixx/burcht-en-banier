// 0.137.2: level 9 heeft geen koper. De kopermijn staat in het bouwmenu; probeer je hem te plaatsen, dan zegt Bartholt één keer per spel dat je koper bij de haven koopt. Start over: hij zegt het weer.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8379;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
  localStorage.setItem('burcht-banier.introGezien', '1');
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

const klaar = async () => {
  if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
  await p.waitForTimeout(400);
  await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief && s.heldenLes.actief()) s.heldenLes.sla();
    if (!window.__telt) { window.__telt = 0; const oud = s.ui.toonVerhaal.bind(s.ui); s.ui.toonVerhaal = (b) => { if (/no copper ore/.test(b.tekst)) window.__telt++; return oud(b); }; } });
};
const probeer = async () => {
  await p.evaluate(() => { const k = document.querySelector('#bouw-knoppen [data-sleutel="kopermijn"]'); k.click(); });
  await p.waitForTimeout(200);
  await p.mouse.click(430, 250); await p.waitForTimeout(250);
  await p.mouse.click(470, 280); await p.waitForTimeout(250);
  const r = await p.evaluate(() => ({ n: window.__telt, hint: document.body.innerText.match(/Not here:[^\n]*/)?.[0] || '' }));
  await p.evaluate(() => window.spel.bouw && (window.spel.bouw.sleutel = null));
  return r;
};
await klaar();
const a1 = await probeer();
check('Bartholt zegt het bij de eerste poging', a1.n === 1, JSON.stringify(a1));
await p.waitForTimeout(300);
await p.screenshot({ path: '/home/claude/werk/koper-bartholt.png' });
const a2 = await probeer();
check('bij de tweede poging niet nog eens', a2.n === 1, JSON.stringify(a2));
await p.evaluate(() => { const k = document.getElementById('knop-opnieuw'); k.click(); k.click(); });
await p.waitForTimeout(1500);
await klaar();
const a3 = await probeer();
check('na Start over zegt hij het weer', a3.n === 2, JSON.stringify(a3));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`koper137: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
