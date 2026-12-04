// Screenshots van het gilde en de wonderen (geen controles).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8328;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1,2,3,4,5,6,7,8,9,10] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(1500);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) if (await zichtbaar(sel)) await p.click(sel);
await p.waitForTimeout(800);
const plaats = (sleutel, vanaf = 5) => p.evaluate(([sl, v]) => { const { kaart, bouwer, bouwwerken, economie } = window.spel; const werk = bouwwerken[sl];
  for (const g of Object.keys(werk.kosten)) economie.voorraad[g] = Math.max(economie.voorraad[g] || 0, werk.kosten[g] + 50);
  const s = kaart.start[0];
  for (let d = v; d < 16; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
    if (!bouwer.waaromNiet(x, y, werk)) { const ok = bouwer.plaats(werk, [{ x, y }]); if (ok) return { x, y, vak: y * kaart.breedte + x }; } }
  return null; }, [sleutel, vanaf]);
const gl = await plaats('gilde');
// 1. paneel zonder wonders, met genoeg grondstoffen, Falcon Spire gekozen
await p.evaluate(() => { const e = window.spel.economie; for (const g of ['hout','planken','steen','koper','voedsel','goud']) e.voorraad[g] = 500; });
const tik = async (ox, oy) => { const punt = await p.evaluate(async ([z, ox, oy]) => { const iso = await import('/js/iso.js'); const s = window.spel; const w = iso.rasterNaarWereld(z.x + ox, z.y + oy); s.camera.zetZoom(1.4); s.camera.kijkNaar(w.x, w.y);
    const sc = s.camera.wereldNaarScherm(w.x, w.y); const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + sc.x, y: r.top + sc.y }; }, [gl, ox, oy]);
  await p.waitForTimeout(300); await p.touchscreen.tap(punt.x, punt.y); await p.waitForTimeout(600); };
for (const [ox, oy] of [[0.5, 0.5], [0.5, 0.2], [0.3, 0.5], [0.5, 0.8]]) { await tik(ox, oy); if (await zichtbaar('.held-kaart')) break; }
await p.click('.held-kaart[data-soldaat="valkenspits"]'); await p.waitForTimeout(400);
await p.screenshot({ path: '/home/claude/shots/gilde_valkenspits.png' });
// 2. alle wonderen bouwen en op de kaart laten zien
await p.click('#leger-sluit'); await p.waitForTimeout(400);
const spreid = (sleutel, gebruikt) => p.evaluate(([sl, gebr]) => { const { kaart, bouwer, bouwwerken } = window.spel; const werk = bouwwerken[sl]; const s = kaart.start[0];
  for (let d = 6; d < 22; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue; const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
    if (gebr.some((g) => Math.hypot(g.x - x, g.y - y) < 4.5)) continue;
    if (!bouwer.waaromNiet(x, y, werk) && bouwer.plaats(werk, [{ x, y }])) return { x, y }; }
  return null; }, [sleutel, gebruikt]);
const wd = {};
const gebruikt = [{ x: gl.x, y: gl.y }];
for (const sl of ['haardhal', 'houtkathedraal', 'steencolossus', 'korenschuur', 'beurs', 'valkenspits', 'heldenbanier', 'schildobelisk', 'genezingstempel', 'verzamelhal']) { wd[sl] = await spreid(sl, gebruikt); if (wd[sl]) gebruikt.push(wd[sl]); }
await p.evaluate(async (gl) => { const iso = await import('/js/iso.js'); const s = window.spel; s.camera.zetZoom(1.3); const w = iso.rasterNaarWereld(gl.x, gl.y); s.camera.zetZoom(0.62); s.camera.kijkNaar(w.x, w.y); for (const id of ['verhaal', 'melding', 'doel']) { const v = document.getElementById(id); if (v) v.hidden = true; } }, gl);
await p.waitForTimeout(700);
await p.screenshot({ path: '/home/claude/shots/gilde_kaart.png' });
await b.close(); srv.kill();
