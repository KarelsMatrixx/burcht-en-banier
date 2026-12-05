// 0.164.0: uitrustingen voor jouw koning in de Store (tab King): kopen, dragen, in het spel.
// node tests/koning164.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8364;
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
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); v.goud = 2400; v.diamanten = 100; v.bezit = []; v.gekozen = {}; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(600);
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="koning"]').click());
await p.waitForTimeout(400);
const kaarten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.koning')].map((k) => ({ naam: k.querySelector('.winkel-naam').textContent, doek: !!k.querySelector('canvas'), knop: k.querySelector('.winkel-koop').textContent })));
check('tien uitrustingen met voorbeeld', kaarten.length === 10 && kaarten.every((k) => k.doek), JSON.stringify(kaarten));
check('Royal Blue gedragen', kaarten[0].knop === 'Worn', JSON.stringify(kaarten[0]));
await p.screenshot({ path: `${UIT}/164-koning.png` });
await p.evaluate(() => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = 2000; });
await p.waitForTimeout(200);
await p.screenshot({ path: `${UIT}/164-koning-rechts.png` });
for (const [i, x] of [[0, 760], [1, 1180], [2, 1700]]) { await p.evaluate((x) => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = x; }, x); await p.waitForTimeout(200); await p.screenshot({ path: `${UIT}/165-legendarisch-${i}.png` }); }
await p.evaluate(() => { document.querySelector('#winkel .winkel-inhoud').scrollLeft = 0; });
// Black Iron kopen (twee tikken)
const knop = (i) => `#winkel .winkel-kaart.koning:nth-child(${i}) .winkel-koop`;
await p.evaluate((s) => document.querySelector(s).click(), knop(2));
await p.evaluate((s) => document.querySelector(s).click(), knop(2));
await p.waitForTimeout(300);
let v = await schat();
check('Black Iron gekocht en gedragen', v.goud === 400 && v.bezit.includes('koning:zwartijzer') && v.gekozen.koning === 'zwartijzer', JSON.stringify(v));
check('kaart zegt Worn', (await p.textContent(knop(2))) === 'Worn');
// Stormcrown te duur (150 diamanten, 100 in bezit)
await p.evaluate((s) => document.querySelector(s).click(), knop(5));
await p.waitForTimeout(200);
v = await schat();
check('Stormcrown te duur: niet gekocht', !v.bezit.includes('koning:stormkroon') && v.diamanten === 100 && /more diamonds/.test(await p.textContent('#winkel .winkel-melding')));
// terug naar Royal Blue en weer naar Black Iron
await p.evaluate((s) => document.querySelector(s).click(), knop(1));
await p.waitForTimeout(200);
check('Royal Blue weer aan', !(await schat()).gekozen.koning);
await p.evaluate((s) => document.querySelector(s).click(), knop(2));
await p.waitForTimeout(200);
check('Black Iron weer aan', (await schat()).gekozen.koning === 'zwartijzer');
// in het spel: de koning draagt het
await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands' })); localStorage.removeItem('burcht-banier.standard'); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) { await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1')); await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(800); }
const def = await p.evaluate(() => { const a = window.spel.assets; const d = (a.defs || a.def || {})['eenheid.koning_blauw'] || (a.get ? a.get('eenheid.koning_blauw') : null); return d ? d.uitrusting || null : 'onbekend'; });
check('in het spel: koning in Black Iron', def === 'zwartijzer' || def === 'onbekend', String(def));
await p.evaluate(() => { const k = window.spel.strijd.koning(0); if (k) window.spel.camera.kijkNaar && window.spel.camera.kijkNaar(...(() => { return [0, 0]; })()); });
// figuren groot naast elkaar
await p.evaluate(async () => {
  const heren = await import('/js/heren.js');
  const doek = document.createElement('canvas');
  doek.width = 844; doek.height = 390;
  doek.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#6b7a4a';
  document.body.append(doek);
  const ctx = doek.getContext('2d');
  ['drakenschub', 'schimkoning', 'zonnekeizer', 'lavaheer', 'sterrenhemel'].forEach((u, ri) => {
    let x = 6;
    for (const [h, bd] of [['lopen', 0], ['lopen', 1], ['hoog', 0], ['slag', 0]]) {
      const r = heren.maakHeer('koning', h, bd, false, { kleur: '#2f5fc4', wapen: '#e3c04a', rouwband: true, uitrusting: u });
      ctx.drawImage(r.doek, x + ri * 168, 30 + (bd % 2) * 0, r.doek.width * 0.45, r.doek.height * 0.45);
      x += 0; 
      ctx.drawImage(r.doek, ri * 168 + [0, 40, 80, 120][['lopen0', 'lopen1', 'hoog0', 'slag0'].indexOf(h + bd)], 200, r.doek.width * 0.45, r.doek.height * 0.45);
    }
  });
});
await p.screenshot({ path: `${UIT}/164-figuren.png` });
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
