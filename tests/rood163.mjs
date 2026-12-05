// 0.163.0: helden van rood: aura voor zijn eigen mannen en de bot zet zijn ability in.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8163'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto('http://localhost:8163/'); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: 'dirk' })); }); await p.reload(); await wacht();
const r = await p.evaluate(() => {
  const { strijd, leger, kaart } = window.spel; const B = kaart.breedte;
  const k = strijd.koning ? strijd.koning(0) : null;
  const midden = Math.floor(kaart.hoogte / 2) * B + Math.floor(B / 2);
  const rood = (soort, d) => strijd.maakVijand(soort, midden + d);
  const uit = {};
  // Dirk (rood) tegen twee soldaten van jou: Thunder Charge
  const dirk = rood('dirk', 0); const m1 = leger.geef('ridder', midden + 4, 1); leger.geef('ridder', midden + 5, 1);
  for (let i = 0; i < 40; i++) strijd.stap();
  uit.dirkKlaar = dirk && dirk.heldKlaar > strijd.stapNr();
  // Odila (rood) geneest rode soldaten, niet de jouwe
  const odila = rood('odila', 12 * B); const rs = rood('ridder', 12 * B + 2); const mijn = leger.geef('ridder', midden + 12 * B + 3, 1);
  const max = rs.levenMax || rs.leven; rs.leven = Math.floor(max / 2); mijn.leven = Math.floor((mijn.levenMax || mijn.leven) / 2);
  const l0 = rs.leven, m0 = mijn.leven;
  for (let i = 0; i < 80; i++) strijd.stap();
  uit.odilaRood = rs.dood || rs.leven > l0; uit.odilaMijn = mijn.leven <= m0;
  // Morwen (rood) vertraagt jouw soldaat
  const mor = rood('morwen', -12 * B); const doel = leger.geef('ridder', midden - 12 * B + 2, 1);
  for (let i = 0; i < 30; i++) strijd.stap();
  uit.morwenTraag = doel.traagKeer > 0 && doel.traagKeer < 1;
  return uit;
});
check('rode Dirk gebruikt Thunder Charge', r.dirkKlaar, JSON.stringify(r));
check('rode Odila geneest rode soldaten', r.odilaRood, JSON.stringify(r));
check('rode Odila geneest jouw soldaten niet', r.odilaMijn, JSON.stringify(r));
check('rode Morwen vertraagt jouw soldaat', r.morwenTraag, JSON.stringify(r));
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`rood163: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
