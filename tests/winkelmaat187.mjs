// 0.187.0: alle Store-kaarten even groot, in elke tab, voor- en achterkant. De knop staat overal op dezelfde plek
// en geen tekst loopt uit de kaart. node tests/winkelmaat187.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8387;
const UIT = process.env.UIT || '/home/claude';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const klaar = async () => { await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(700); };
await p.goto(`http://localhost:${POORT}/`);
await klaar();
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); v.goud = 2860; v.diamanten = 8644; v.bezit = ['troep:drummer']; v.gekozen = {}; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); });
await p.reload(); await klaar();
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
const maten = () => p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].map((k) => {
  const r = k.getBoundingClientRect(), kn = k.querySelector('.winkel-koop').getBoundingClientRect();
  return `${Math.round(r.width)}x${Math.round(r.height)} knop ${Math.round(kn.top - r.top)}/${Math.round(kn.width)}`;
}));
const uitgelopen = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.scrollHeight > e.clientHeight + 1).map((e) => e.closest('.winkel-kaart').querySelector('.winkel-naam').textContent), sel);
const alle = new Set();
for (const tab of ['helden', 'troepen', 'wonders', 'skins', 'banieren', 'schatkamer']) {
  await p.evaluate((t) => document.querySelector(`#winkel .winkel-tab[data-tab="${t}"]`).click(), tab);
  await p.waitForFunction(() => !document.querySelector('#winkel .winkel-leeg'), null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(300);
  const m = await maten();
  m.forEach((x) => alle.add(x));
  check(`${tab}: ${m.length} kaarten, een maat`, m.length > 0 && new Set(m).size === 1, [...new Set(m)].join(' | '));
  check(`${tab}: geen tekst uit de kaart`, (await uitgelopen('#winkel .winkel-kaart .winkel-tekst, #winkel .draai-kant')).length === 0);
  await p.screenshot({ path: `${UIT}/187-${tab}.png` });
  if (['helden', 'troepen', 'wonders'].includes(tab)) {
    await p.evaluate(() => document.querySelectorAll('#winkel .draai-binnen').forEach((d) => d.click()));
    await p.waitForTimeout(800);
    const om = await maten();
    check(`${tab}: omgedraaid dezelfde maat`, om.every((x) => x === m[0]), [...new Set(om)].join(' | '));
    const kant = await p.evaluate(() => { const k = document.querySelector('#winkel .winkel-kaart.draai'); const a = k.querySelector('.draai-achter').getBoundingClientRect(), r = k.getBoundingClientRect(); return Math.round(a.height) === Math.round(r.height); });
    check(`${tab}: achterkant zo groot als de kaart`, kant);
    await p.screenshot({ path: `${UIT}/187-${tab}-om.png` });
    await p.evaluate(() => document.querySelectorAll('#winkel .draai-binnen').forEach((d) => d.click()));
    await p.waitForTimeout(700);
  }
}
check('alle tabs dezelfde maat', alle.size === 1, [...alle].join(' | '));
check('geen fouten', fouten.length === 0, fouten.join('; '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
