// Prestaties van level 10 Mournkeep (De Laatste Mars): ~320 man van rood en ~150 van jou op een kaart van 128 x 128.
// Meet rekentijd per stap en tekentijd per beeld (cijfers uit #proef-cijfers), eerst rustig en dan in een grote veldslag.
// Ter vergelijking ook level 4 (The Fen), dat Karel op zijn iPhone goed speelde. Geen controles: alleen cijfers.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8450 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
async function start(missie) {
  await p.goto(`http://localhost:${poort}/?x=` + Date.now()); await wacht();
  await p.evaluate((m) => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, missie);
  await p.reload(); await wacht();
  await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
  if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
  await p.waitForTimeout(1500);
}
async function meet(label, seconden = 8) {
  const rij = [];
  for (let i = 0; i < seconden * 2; i++) {
    await p.waitForTimeout(500);
    const t = await p.evaluate(() => document.getElementById('proef-cijfers').textContent);
    const m = t.match(/(\d+) figures · drawing ([\d,]+) ms · logic ([\d,]+) ms/);
    if (m) rij.push([+m[1], parseFloat(m[2].replace(',', '.')), parseFloat(m[3].replace(',', '.'))]);
  }
  const gem = (k) => (rij.reduce((a, r) => a + r[k], 0) / Math.max(1, rij.length)).toFixed(1);
  const max = (k) => Math.max(...rij.map((r) => r[k])).toFixed(1);
  const fig = rij.length ? rij[rij.length - 1][0] : 0;
  console.log(`${label}: ${fig} figuren, tekenen ${gem(1)} ms (max ${max(1)}), logica ${gem(2)} ms (max ${max(2)})`);
}
const camera = (x, y, z) => p.evaluate(async ([x, y, z]) => { const s = window.spel; const iso = await import('/js/iso.js'); s.camera.zetZoom(z); const w = iso.rasterNaarWereld(x + 0.5, y + 0.5); s.camera.kijkNaar(w.x, w.y); }, [x, y, z]);

await start(9);
const k9 = await p.evaluate(() => window.spel.kaart.start[1]);
await camera(k9.x, k9.y, 0.45);
await meet('level 9 (113 x 113) ver uitgezoomd, ter vergelijking');

await start(10);
const k = await p.evaluate(() => ({ r: window.spel.kaart.start[1], j: window.spel.kaart.start[0], v: window.spel.strijd.alleVijanden().length, l: window.spel.leger.lijst.length }));
console.log('level 10:', k.v, 'van rood,', k.l, 'van jou');
await camera(k.r.x, k.r.y, 0.45);
await meet('level 10 slapend kasteel, ver uitgezoomd');
await camera(k.r.x, k.r.y, 1.2);
await meet('level 10 slapend kasteel, ingezoomd');
// Alarm, en het hele leger stormt naar de buitenste ring.
await p.evaluate(() => {
  const s = window.spel; const st0 = s.kaart.start[0]; const plek0 = st0.y * s.kaart.breedte + st0.x; for (const [sl, n] of Object.entries({ ridder: 30, zwaardvechter: 20, boogschutter: 30, kruisboog: 20, bijlridder: 20, hellebaardier: 10 })) for (let i = 0; i < n; i++) s.leger.geef(sl, plek0, 24);
  const r = s.kaart.start[1]; const B = s.kaart.breedte;
  for (const e of s.leger.lijst) { if (e.dood) continue; s.leger.wandel(e, r.x - 18 - Math.floor(Math.random() * 5), r.y - 2 + Math.floor(Math.random() * 5)); }
});
await p.waitForTimeout(50000);
await camera(k.r.x - 17, k.r.y, 0.8);
await meet('level 10 grote veldslag', 12);
console.log('gesneuveld:', await p.evaluate(() => ({ rood: window.spel.strijd.alleVijanden().filter((e) => e.dood).length + 316 - window.spel.strijd.alleVijanden().length, jij: 154 - window.spel.leger.lijst.filter((e) => !e.dood).length })));
await p.screenshot({ path: '/home/claude/shots/veldslag.png' });
console.log('bij de poort:', await p.evaluate(() => { const r = window.spel.kaart.start[1]; return window.spel.leger.lijst.filter((e) => !e.dood && Math.hypot(e.x - r.x + 19, e.y - r.y) < 8).length; }));
console.log('fouten', fouten.length, fouten.slice(0, 3).join(' | '));
srv.kill(); await b.close();
