// 0.186.0: screenshots van de trappen in Mournkeep (level 10). Print ook de traptegels: [x, y, lift, lift links/rechts/boven/onder].
// Gebruik: node tests/beeld10.mjs [naam] ['[[x,y,zoom,"bestand"],...]']
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
const naam = process.argv[2] || 'l10';
const map = '/home/claude/shots';
mkdirSync(map, { recursive: true });
const poort = 8390 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 }).catch((e) => { console.log('start mislukt', fouten.join(' | ')); throw e; });
await p.goto(`http://localhost:${poort}/?x=` + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(1500);
const zie = async (x, y, zoom, bestand, wachtMs = 1200) => {
  await p.evaluate(() => { const v = document.getElementById('verhaal'); if (v) v.hidden = true; });
  await p.evaluate(async ([x, y, z]) => { const s = window.spel; const iso = await import('/js/iso.js'); s.camera.zetZoom(z); const w = iso.rasterNaarWereld(x + 0.5, y + 0.5); const k = s.kaart; const L = k.lift ? k.lift[Math.floor(y) * k.breedte + Math.floor(x)] || 0 : 0; s.camera.kijkNaar(w.x, w.y - L); }, [x, y, zoom]);   // op een terras ligt alles hoger
  await p.waitForTimeout(wachtMs);
  await p.screenshot({ path: `${map}/${naam}-${bestand}.png` });
};
const info = await p.evaluate(() => { const k = window.spel.kaart; return { B: k.breedte, start: k.start, vijanden: window.spel.strijd.alleVijanden().length, leger: window.spel.leger.lijst.length }; });
console.log(JSON.stringify(info));
const r = info.start[1];
const j = info.start[0];
const traps = await p.evaluate(() => { const k = window.spel.kaart; const u = []; for (let i = 0; i < k.trap.length; i++) if (k.trap[i]) { const x = i % k.breedte, y = (i - x) / k.breedte; u.push([x, y, k.lift[i], k.lift[i-1], k.lift[i+1], k.lift[i-k.breedte], k.lift[i+k.breedte]]); } return u; }); console.log(JSON.stringify(traps)); const shots = JSON.parse(process.argv[3] || '[]');
if (!shots.length) {
  await zie(r.x, r.y, 0.22, 'overzicht');
  await zie(r.x, r.y, 0.45, 'kasteel');
  await zie(r.x + 13, r.y, 1, 'raaftoren');
  await zie(j.x, j.y, 0.6, 'speler');
} else for (const [x, y, z, n] of shots) {
  if (x === 'zon') { await p.evaluate(() => window.spel.tekenaar.zetZon(true)); await p.waitForTimeout(4000); continue; }
  if (x === 'baas') { const b = await p.evaluate(() => { const e = window.spel.strijd.alleVijanden().find((a) => a.baas); return e ? [Math.floor(e.x), Math.floor(e.y)] : null; }); if (b) await zie(b[0], b[1], z, n); continue; }
  await zie(x, y, z, n);
}
console.log('fouten', fouten.length, fouten.slice(0, 5).join(' | '));
srv.kill(); await b.close();
