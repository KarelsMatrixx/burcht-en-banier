// Architectengilde (0.149.0): gilde, tien wonderen, effecten en paneel.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8327;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1,2,3,4,5,6,7,8,9,10] })); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: ['wonder:haardhal', 'wonder:houtkathedraal', 'wonder:steencolossus', 'wonder:korenschuur', 'wonder:beurs', 'wonder:verzamelhal'] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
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
const reden0 = await p.evaluate(() => { const { bouwer, bouwwerken, kaart } = window.spel; const s = kaart.start[0]; return bouwer.waaromNiet(Math.floor(s.x) + 7, Math.floor(s.y) + 7, bouwwerken.haardhal); });
check('zonder gilde geen wonder', /Architect Guild/.test(reden0) || /something is already/.test(reden0), reden0);
const gl = await plaats('gilde');
check('gilde geplaatst', !!gl, JSON.stringify(gl));
const wd = {};
for (const sl of ['haardhal', 'houtkathedraal', 'steencolossus', 'korenschuur', 'beurs', 'valkenspits', 'heldenbanier', 'schildobelisk', 'genezingstempel', 'verzamelhal']) wd[sl] = await plaats(sl, 3);
check('alle tien wonderen te plaatsen', Object.values(wd).every((v) => !!v), JSON.stringify(wd));
const dubbel = await p.evaluate(() => { const { bouwer, bouwwerken, kaart } = window.spel; const s = kaart.start[0]; for (let d = 3; d < 14; d++) for (let dx = -d; dx <= d; dx++) { const r = bouwer.waaromNiet(Math.floor(s.x) + dx, Math.floor(s.y) + d, bouwwerken.beurs); if (/only once/.test(r)) return r; } return ''; });
check('elk wonder maar een keer', /only once/.test(dubbel), dubbel);
const e = await p.evaluate((wd) => { const s = window.spel; const g = s.gilde; g.ververs(true); const pos = (k) => wd[k];
  const bij = (k) => ({ x: pos(k).x + 0.5, y: pos(k).y + 0.5 }); const ver = { x: pos('houtkathedraal').x + 40, y: pos('houtkathedraal').y + 40 };
  const hout = bij('houtkathedraal'); const steen = bij('steencolossus'); const koren = bij('korenschuur');
  const eg = s.economie; const was = eg.verkoopPrijs('hout');
  return { aantal: g.aantal(), volk: g.keer('volk'), handel: g.keer('handel'), leger: g.keer('leger'),
    hout: g.productie('houthakker', hout.x + 1, hout.y), houtVer: g.productie('houthakker', ver.x, ver.y), zager: g.productie('zager', hout.x, hout.y), steen: g.productie('mijnwerker', steen.x, steen.y), koren: g.productie('bakker', koren.x, koren.y), geenKoren: g.productie('houthakker', koren.x, koren.y) >= 1,
    bereik: g.bereik(bij('valkenspits').x, bij('valkenspits').y), schade: g.schade(bij('heldenbanier').x, bij('heldenbanier').y), bouw: g.bouw(bij('schildobelisk').x, bij('schildobelisk').y), heling: g.heling(bij('genezingstempel').x, bij('genezingstempel').y),
    prijs: eg.verkoopPrijs('hout'), prijsBasis: s.regels.handel.prijs.hout, max: s.leger.max }; }, wd);
check('tien wonderen staan', e.aantal === 10, e.aantal);
const window_havenKeer = await p.evaluate(() => window.spel.economie.havenKeer());
check('Hearth Hall: boeren 2x, Exchange: haven 2x (voorraadkamer niet), Muster Hall: leger 1.5x', e.volk === 2 && e.handel === 2 && e.leger === 1.5 && e.prijs === e.prijsBasis && window_havenKeer === 2, JSON.stringify(e));
check('productie 2x in de buurt, 1x ver weg; per beroep', e.hout === 2 && e.houtVer === 1 && e.zager === 2 && e.steen === 2 && e.koren === 2, JSON.stringify(e));
check('Falcon 2x, Banner 1.5x, Obelisk 0.5x, Sanctuary 3%', e.bereik === 2 && e.schade === 1.5 && e.bouw === 0.5 && Math.abs(e.heling - 0.03) < 1e-9, JSON.stringify(e));
const v = await p.evaluate((wd) => { const s = window.spel; const w = wd.valkenspits; const vak = w.vak + 1; const sch = s.leger.geef('boogschutter', vak, 4); const veraf = s.leger.geef('boogschutter', s.kaart.start[0].y * s.kaart.breedte + s.kaart.start[0].x, 4);
  const t = wd.genezingstempel; const sol = s.leger.geef('ridder', t.vak + 1, 4); sol.x = t.x + 1.5; sol.y = t.y + 0.5; sol.leven = Math.max(1, Math.floor(sol.leven / 4)); const voor = sol.leven;
  sch.x = w.x + 1.5; sch.y = w.y + 0.5; veraf.x = w.x + 60; veraf.y = w.y; for (let i = 0; i < 80; i++) s.strijd.stap();
  return { bereikKeer: sch.bereikKeer, verKeer: veraf.bereikKeer || 0, voor, na: sol.leven }; }, wd);
check('boogschutter bij Falcon Spire schiet 2x zo ver, elders niet', v.bereikKeer === 2 && v.verKeer === 0, JSON.stringify(v));
check('soldaat bij Sanctuary geneest', v.na > v.voor, JSON.stringify(v));
const gk = await p.evaluate((wd) => { const s = window.spel; const g = s.gilde; const w = wd.haardhal; const voor = s.economie.voorraad.goud; s.economie.voorraad.hout = 200; const r = s.economie.verkoop('hout'); return { r, plus: s.economie.voorraad.goud - voor, basis: s.regels.handel.prijs.hout }; }, wd);
check('voorraadkamer: verkopen blijft gewone prijs', gk.r === '' && gk.plus === gk.basis, JSON.stringify(gk));
// Het paneel: tik op het gilde
await p.evaluate(() => { document.querySelectorAll('button').forEach((k) => { if (k.textContent.trim() === 'Close' && k.offsetWidth && !k.closest('#legerpaneel')) k.click(); }); window.spel.leger.kies([]); });
for (const [ox, oy] of [[0.5, 0.5], [0.5, 0.2], [0.3, 0.5], [0.5, 0.8], [0.5, 0.5], [0.5, 0.3], [0.4, 0.6], [0.6, 0.4]]) {
  const punt = await p.evaluate(async ([z, ox, oy]) => { const iso = await import('/js/iso.js'); const s = window.spel; const w = iso.rasterNaarWereld(z.x + ox, z.y + oy); s.camera.kijkNaar(w.x, w.y);
    const sc = s.camera.wereldNaarScherm(w.x, w.y); const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.left + sc.x, y: r.top + sc.y }; }, [gl, ox, oy]);
  await p.waitForTimeout(300); await p.touchscreen.tap(punt.x, punt.y); await p.waitForTimeout(600);
  if (await zichtbaar('.held-kaart')) break;
}
const kaarten = await p.evaluate(() => [...document.querySelectorAll('#leger-opleiden .held-kaart')].map((k) => ({ s: k.dataset.soldaat, naam: k.querySelector('.held-naam').textContent, fig: (k.querySelector('.held-figuur') || {}).naturalWidth || 0 })));
if (kaarten.length === 0) await p.screenshot({ path: '/home/claude/shots/gilde_fout.png' });
check('gilde-paneel: tien kaartjes met plaatje', kaarten.length === 10 && kaarten.every((k) => k.fig > 0), JSON.stringify(kaarten));
await p.screenshot({ path: '/home/claude/shots/gilde_paneel.png' });
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log(`gilde10: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
