// 0.137.0: level 9 heeft een bouwgebied van 28 tegels rond je burcht (was 14), want de kaart is twee keer zo groot.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8378;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
  localStorage.setItem('burcht-banier.introGezien', '1');
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.sla) s.heldenLes.sla(); const g = document.getElementById('gids-kaart'); if (g) g.style.display = 'none'; });
const r = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0];
  const werk = s.bouwwerken.houthakker || Object.values(s.bouwwerken)[0];
  // zoek per afstand een vrij vak op de sneeuw en vraag waarom het niet mag
  const op = (d) => {
    const reden = [];
    for (let a = -d; a <= d; a++) for (const [x, y] of [[st.x + a, st.y - d], [st.x + d, st.y + a], [st.x + a, st.y + d], [st.x - d, st.y + a]]) {
      if (x < 1 || y < 1 || x >= B - 1 || y >= k.hoogte - 1) continue;
      const i = y * B + x; if (k.grond[i] === 3 || k.object[i]) continue;
      reden.push(s.bouwer.waaromNiet(x, y, werk) || '');
    }
    return { vakken: reden.length, ver: reden.filter((r) => /too far/.test(r)).length, mag: reden.filter((r) => !r).length };
  };
  return { d20: op(20), d27: op(27), d30: op(30), straal: s.missies.levels ? null : null };
});
check('op 20 tegels mag je bouwen', r.d20.mag > 0 && r.d20.ver === 0, JSON.stringify(r.d20));
check('op 27 tegels mag je bouwen', r.d27.mag > 0 && r.d27.ver === 0, JSON.stringify(r.d27));
check('op 30 tegels is het te ver', r.d30.vakken > 0 && r.d30.ver === r.d30.vakken, JSON.stringify(r.d30));
const pl = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0];
  const huis = s.bouwwerken.huis || s.bouwwerken.houthakker;
  const gezet = [];
  for (const [dx, dy] of [[25, -6], [24, -24], [6, -25], [20, -14]]) {
    let klaar = false;
    for (let a = 0; a < 6 && !klaar; a++) for (let b2 = 0; b2 < 6 && !klaar; b2++) {
      const x = st.x + dx - a, y = st.y + dy + b2;
      if (!s.bouwer.waaromNiet(x, y, huis)) { s.bouwer.plaats(huis, [{ x, y }]); gezet.push([x, y]); klaar = true; }
    }
  }
  s.camera.zetZoom(0.5); s.camera.kijkNaar((st.x + 13 - st.y + 13) * 32, (st.x + 13 + st.y - 13) * 16);
  return gezet;
});
check('huizen ver weg geplaatst', pl.length >= 3, JSON.stringify(pl));
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.sla) s.heldenLes.sla(); const g = document.getElementById('gids-kaart'); if (g) g.style.display = 'none'; const st = s.kaart.start[0]; s.camera.zetZoom(0.5); s.camera.kijkNaar((st.x - st.y + 26) * 32, (st.x + st.y) * 16); });
await p.waitForTimeout(800);
await p.screenshot({ path: '/home/claude/werk/bouwgebied.png' });
// steen ligt verder van je burcht, naar boven op het scherm (dx -19, dy -19)
const steen = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0], STEEN = 2;
  let dichtbij = 0, ver = 0, mag = 0;
  const groeve = s.bouwwerken.steengroeve;
  for (let i = 0; i < k.object.length; i++) if (k.object[i] === STEEN) {
    const x = i % B, y = Math.floor(i / B), d = Math.max(Math.abs(x - st.x), Math.abs(y - st.y));
    if (d <= 12) dichtbij++; if (Math.abs(x - (st.x - 19)) <= 4 && Math.abs(y - (st.y - 19)) <= 4) ver++;
  }
  if (groeve) for (let y = st.y - 25; y <= st.y - 13; y++) for (let x = st.x - 25; x <= st.x - 13; x++) if (!s.bouwer.waaromNiet(x, y, groeve)) mag++;
  s.camera.zetZoom(1); s.camera.kijkNaar((st.x - st.y) * 32, (st.x + st.y - 30) * 16);
  return { dichtbij, ver, mag, groeve: !!groeve };
});
check('steen ligt niet meer vlak bij de burcht', steen.dichtbij === 0, JSON.stringify(steen));
check('steen ligt verder naar boven', steen.ver >= 8, JSON.stringify(steen));
check('steengroeve kan bij het steen', steen.groeve && steen.mag > 0, JSON.stringify(steen));
await p.waitForTimeout(700);
await p.evaluate(() => { for (const e of document.querySelectorAll('#meldingen, #verhaal')) e.style.display = 'none'; });
await p.screenshot({ path: '/home/claude/werk/steen-boven.png' });
const lessen = await p.evaluate(() => JSON.stringify(window.spel.missies).includes('mind the lake'));
check('Bartholt waarschuwt niet meer voor het ijs', !lessen);
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`bouwgebied137: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
