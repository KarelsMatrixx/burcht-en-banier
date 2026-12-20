// 0.228.0: een koning met een opdracht (aanvallen) voert die uit en vlucht niet; zonder opdracht vlucht hij nog steeds naar het dak.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8328'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto('http://localhost:8328/'); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.setItem('burcht-banier.geenTitel', '1'); localStorage.setItem('tipGesloten', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(300);
const speel = (opdracht) => p.evaluate((opdracht) => {
  const s = window.spel, K = s.kaart, B = K.breedte, hs = K.start[0];
  s.strijd.pauzeer(true);
  const sim = (n) => { for (let i = 0; i < n; i++) { s.eenheden.stap(0.1); s.leger.stap(); s.strijd.stap(); s.poortwacht.stap(); } };
  s.regels.strijd.burchtSchiet = false;
  const koning = s.leger.soldaten().find((e) => e.soldaat.sleutel === 'koning');
  koning.leven = koning.levenMax = 9000;
  koning.x = hs.x + 3.5; koning.y = hs.y + 3.5; koning.opMuur = false; koning.pad = null;
  for (const e of s.leger.soldaten()) if (e !== koning) s.leger.sneuvel(e);
  const rode = [];
  for (let r = 4; r < 7 && rode.length < 2; r++) for (let dy = -r; dy <= r && rode.length < 2; dy++) for (let dx = -r; dx <= r && rode.length < 2; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = hs.x + dx, y = hs.y + dy;
    if (x > 1 && y > 1 && x < B - 2 && y < K.hoogte - 2) { const v = s.strijd.zetVijand('ridder', x, y, 200); if (v) rode.push(v); }
  }
  const doel = rode[0];
  if (opdracht) s.strijd.valAan([koning], doel);
  const dak = () => koning.opMuur && K.object[Math.floor(koning.y) * B + Math.floor(koning.x)] === 7;
  let opDak = false, geraakt = false; const l0 = doel.leven;
  for (let i = 0; i < 40 && !s.strijd.uitslag() && !(opdracht && doel.dood); i++) { sim(10); if (dak()) opDak = true; if (doel.leven < l0 || doel.dood) geraakt = true; }
  return { rode: rode.length, opDak, geraakt, doelDood: !!doel.dood };
}, opdracht);
const zonder = await speel(false); console.log('zonder', JSON.stringify(zonder));
await p.reload(); await wacht(); await p.waitForTimeout(300);
const met = await speel(true); console.log('met', JSON.stringify(met));
check('rode soldaten gezet', zonder.rode >= 1 && met.rode >= 1);
check('zonder opdracht vlucht de koning naar het dak', zonder.opDak === true, JSON.stringify(zonder));
check('met aanvalsopdracht vlucht de koning niet', met.opDak === false, JSON.stringify(met));
check('met aanvalsopdracht raakt de koning de vijand', met.geraakt === true, JSON.stringify(met));
check('geen scriptfouten', fouten.length === 0, fouten.join(' | '));
console.log(`OK ${ok}, FOUT ${fout}`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
