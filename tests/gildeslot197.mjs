// 0.197.0: Store-helden pas te koop met de Hall of Heroes (level 8 gewonnen), Store-wonderen pas met het
// Architect Guild (level 10 gewonnen). Op slot: kruis op de kaart, dichte knop, kopen doet niets.
// Wat je al hebt blijft Owned. Units blijven gewoon te koop. node tests/gildeslot197.mjs  (screenshots in UIT)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8397;
const UIT = process.env.UIT || '/home/claude/shots';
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

// Stand zetten: gewonnen levels en bezit, dan herladen en de Store openen.
async function stand(klaar_, bezit) {
  await p.evaluate(([k, bz]) => {
    const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}');
    v.goud = 9000; v.diamanten = 9000; v.bezit = bz; v.gekozen = {};
    localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v));
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k }));
  }, [klaar_, bezit]);
  await p.reload(); await klaar();
  await p.evaluate(() => document.getElementById('titel-winkel').click());
  await p.waitForTimeout(300);
}
async function naarTab(t) {
  await p.evaluate((x) => document.querySelector(`#winkel .winkel-tab[data-tab="${x}"]`).click(), t);
  await p.waitForFunction(() => !document.querySelector('#winkel .winkel-leeg'), null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(300);
}
const kaarten = () => p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].map((k) => {
  const r = k.getBoundingClientRect(), kn = k.querySelector('.winkel-koop');
  return { naam: k.querySelector('.winkel-naam').textContent, dicht: k.classList.contains('dicht'), slot: !!k.querySelector('.winkel-slot'),
    knop: kn.textContent.trim(), uit: kn.disabled, maat: `${Math.round(r.width)}x${Math.round(r.height)} ${Math.round(kn.getBoundingClientRect().top - r.top)}` };
}));
const bezit = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')).bezit);
const tikKnop = async (i) => { for (let n = 0; n < 2; n++) { await p.evaluate((j) => document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart .winkel-koop')[j].click(), i); await p.waitForTimeout(250); } };

// 1. Nog geen level gewonnen, wel al een held gekocht (oude stand): de rest is dicht, Odila blijft Owned.
await stand([], ['held:odila']);
let h = await kaarten();
const odila = h.find((k) => k.naam === 'Sister Odila');
check('zonder Hall of Heroes: gekochte held blijft Owned', odila && !odila.dicht && odila.knop === 'Owned');
const dichtH = h.filter((k) => k.naam !== 'Sister Odila');
check('zonder Hall of Heroes: andere helden dicht met kruis', dichtH.length > 0 && dichtH.every((k) => k.dicht && k.slot && k.uit && /Locked/.test(k.knop)), JSON.stringify(dichtH.map((k) => k.knop)));
check('helden: alle kaarten zelfde maat', new Set(h.map((k) => k.maat)).size === 1, [...new Set(h.map((k) => k.maat))].join(' | '));
await p.screenshot({ path: `${UIT}/197-helden-dicht.png` });
const voor = await bezit();
await tikKnop(h.indexOf(dichtH[0]));
check('dichte held kopen doet niets', (await bezit()).length === voor.length);
await naarTab('wonders');
let w = await kaarten();
check('zonder Architect Guild: wonderen dicht met kruis', w.length > 0 && w.every((k) => k.dicht && k.slot && k.uit), w.length);
check('wonders: alle kaarten zelfde maat', new Set(w.map((k) => k.maat)).size === 1);
await p.screenshot({ path: `${UIT}/197-wonders-dicht.png` });
await p.evaluate(() => document.querySelectorAll('#winkel .draai-binnen')[0].click());
await p.waitForTimeout(800);
const om = await kaarten();
check('omgedraaide dichte kaart zelfde maat', om[0].maat === w[0].maat, om[0].maat);
await p.evaluate(() => document.querySelectorAll('#winkel .draai-binnen')[0].click());
await p.waitForTimeout(700);
await naarTab('troepen');
const t = await kaarten();
check('Units blijven gewoon te koop', t.length > 0 && t.every((k) => !k.dicht), t.length);
await naarTab('helden');

// 2. Level 8 gewonnen: helden open, wonderen nog dicht.
await stand([1, 2, 3, 4, 5, 6, 7, 8], []);
h = await kaarten();
check('met Hall of Heroes: helden te koop', h.every((k) => !k.dicht && !k.uit), JSON.stringify(h.map((k) => k.knop)));
await tikKnop(0);
check('met Hall of Heroes: held kopen werkt', (await bezit()).some((s) => s.startsWith('held:')));
await naarTab('wonders');
w = await kaarten();
check('level 8 maar niet 10: wonderen nog dicht', w.every((k) => k.dicht));
await naarTab('helden');

// 3. Level 10 gewonnen: wonderen open en te koop.
await stand([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], []);
await naarTab('wonders');
w = await kaarten();
check('met Architect Guild: wonderen te koop', w.every((k) => !k.dicht && !k.uit));
await p.screenshot({ path: `${UIT}/197-wonders-open.png` });
await tikKnop(0);
check('met Architect Guild: wonder kopen werkt', (await bezit()).some((s) => s.startsWith('wonder:')));

check('geen fouten', fouten.length === 0, fouten.join('; '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
