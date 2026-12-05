// 0.167.0: kleuren voor je leger in de Store (tab Army): kopen, dragen, in het spel.
// node tests/leger167.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8367;
const UIT = process.env.UIT || '/home/claude';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const klaar = async () => { await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(700); };
await p.goto(`http://localhost:${POORT}/`);
await klaar();
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); v.goud = 2500; v.diamanten = 100; v.bezit = []; v.gekozen = {}; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); });
await p.reload(); await klaar();
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="leger"]').click());
await p.waitForTimeout(500);
const kaarten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.leger')].map((k) => ({ naam: k.querySelector('.winkel-naam').textContent, doeken: k.querySelectorAll('canvas').length, knop: k.querySelector('.winkel-koop').textContent })));
check('acht kleuren met drie soldaten', kaarten.length === 8 && kaarten.every((k) => k.doeken === 3), JSON.stringify(kaarten));
check('Royal Blue gedragen', kaarten[0].knop === 'Worn');
await p.screenshot({ path: `${UIT}/167-leger.png` });
await p.evaluate(() => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = 3000; });
await p.waitForTimeout(200);
await p.screenshot({ path: `${UIT}/167-leger-rechts.png` });
await p.evaluate(() => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = 0; });
const knop = (i) => `#winkel .winkel-kaart.leger:nth-child(${i}) .winkel-koop`;
// Forest Watch (2000) kopen met twee tikken
await p.evaluate((s) => document.querySelector(s).click(), knop(3));
check('eerste tik koopt nog niet', !(await schat()).bezit.includes('leger:groen'));
await p.evaluate((s) => document.querySelector(s).click(), knop(3));
await p.waitForTimeout(300);
let v = await schat();
check('Forest Watch gekocht en gedragen', v.goud === 500 && v.bezit.includes('leger:groen') && v.gekozen.leger === 'groen', JSON.stringify(v));
// Night Legion te duur (120 diamanten)
await p.evaluate((s) => document.querySelector(s).click(), knop(7));
await p.waitForTimeout(200);
check('Night Legion te duur', !(await schat()).bezit.includes('leger:nacht') && /more diamonds/.test(await p.textContent('#winkel .winkel-melding')));
// in het spel
await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands' })); localStorage.removeItem('burcht-banier.standard'); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await klaar();
for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) { await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1')); await p.reload(); await klaar(); }
const kleur = await p.evaluate(async () => (await import('/js/winkel.js')).legerKleur());
check('legerKleur geeft groen', kleur === '#2f7d3c', String(kleur));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${UIT}/167-spel.png` });
// alle kleuren groot naast elkaar, naast een rode soldaat
await p.evaluate(async () => {
  const { teken } = await import('/js/soldaten.js');
  const { LEGER } = await import('/js/winkel.js');
  const doek = document.createElement('canvas'); doek.width = 844; doek.height = 390;
  doek.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#6b7a4a';
  document.body.append(doek);
  const ctx = doek.getContext('2d');
  [...LEGER.map((l) => l.kleur), '#c23a2e'].forEach((k, i) => {
    ['zwaardvechter', 'boogschutter', 'ridder', 'kruisboogschutter'].forEach((vorm, j) => {
      const c = teken(vorm, { kleur: k }).rechts[0];
      ctx.drawImage(c, 8 + i * 92, 10 + j * 92, c.width * 0.5, c.height * 0.5);
    });
  });
});
await p.screenshot({ path: `${UIT}/167-kleuren.png` });
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
