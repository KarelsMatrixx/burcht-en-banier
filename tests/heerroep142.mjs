// 0.142.0: de rode heer roept in een wolkje boven zijn hoofd, in elk level (niet proloog, niet White Dike).
// node tests/heerroep142.mjs   (schermafdrukken in /home/claude/heerroep-N.png)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8241;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = [];
p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const url = `http://localhost:${poort}/`;
const levels = process.argv[2] ? process.argv[2].split(',').map(Number) : [1, 2, 3, 4, 5, 6, 7, 9, 10];
await p.goto(url);
for (const n of [...levels, 8]) {
  await p.evaluate((n) => {
    localStorage.clear();
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }));
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: n }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1');
  }, n);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  if (await p.isVisible('#missie-begin').catch(() => false)) await p.tap('#missie-begin');
  await p.waitForFunction(() => { const v = document.getElementById('verhaalbeeld'); return !v || v.hidden || getComputedStyle(v).display === 'none'; }, null, { timeout: 25000 }).catch(() => {});
  if (await p.isVisible('#missie-begin').catch(() => false)) await p.tap('#missie-begin');
  await p.waitForTimeout(800);
  await p.evaluate(() => { const v = document.getElementById('verhaal'); if (v && !v.hidden) v.click(); });
  const r = await p.evaluate(() => {
    const s = window.spel;
    if (!s.heerRoep) return { geen: true };
    const k = s.strijd.koning(1);
    return { kan: s.heerRoep.kan(), koning: !!k, x: k && k.x, y: k && k.y };
  });
  if (n === 8) { check('White Dike: geen heerroep (Rutger roept al)', r.geen, JSON.stringify(r)); continue; }
  check(`level ${n}: heer staat op de kaart en kan roepen`, r.kan, JSON.stringify(r));
  if (!r.kan) continue;
  await p.evaluate(() => {
    const s = window.spel; const k = s.strijd.koning(1);
    s.camera.kijkNaar((k.x - k.y) * s.CONFIG.tegel.breedte / 2, (k.x + k.y) * s.CONFIG.tegel.hoogte / 2 - 40);
    const z = s.missies.campagne.find((c) => c.id === s.modus.missie);
    const zin = (z.berichten || []).find((b) => b.bubbel);
    s.heerRoep.roep(zin.tekst);
  });
  await p.waitForTimeout(700);
  check(`level ${n}: wolkje staat er`, await p.evaluate(() => !!window.spel.heerRoep.wolk()));
  await p.screenshot({ path: `/home/claude/heerroep-${n}.png` });
  // de zin van de heer staat niet in de verhaalbalk
  const balk = (await p.isVisible('#verhaal')) ? await p.textContent('#verhaal-wie') : '';
  check(`level ${n}: heer niet in de balk`, !/Lord|Lady|Count|Huntmaster|Commander|Master|Governor|Marshal|Duke/.test(balk), balk);
}
console.log('fouten', fouten.slice(0, 3), 'ok', ok, 'fout', fout);
await b.close(); srv.kill();
process.exit(fout || fouten.length ? 1 : 0);
