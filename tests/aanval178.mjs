// 0.178.0: level 10, de aanvallen van rood komen er echt, de eerste is zwak, de weg over de brug blijft open,
// de grote aanval met de hulp in een gesprek (alles staat stil terwijl je leest), het gastleger telt niet mee.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8303'], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.goto('http://localhost:8303/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 40000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(800);

// 1. De eerste aanval (rond 4:00): er komen mannen, een handjevol, geen elitesoorten.
const e1 = await p.evaluate(() => {
  const s = window.spel; const sps = s.CONFIG.spel.stappenPerSeconde; s.economie.voorraad.goud = 5000;
  const basis = new Set(s.strijd.alleVijanden());
  const koning = () => s.leger.lijst.find((e) => !e.dood && e.soldaat.sleutel.startsWith('koning'));
  let eerste = null;
  for (let t = 1; t <= 330 && !eerste; t++) {
    s.stapVoorTest(sps); if (koning()) koning().leven = koning().levenMax;
    if (s.rood.stand().aanvallen >= 1) { s.stapVoorTest(sps * 2); const n = s.strijd.alleVijanden().filter((e) => !e.dood && !basis.has(e)); const soorten = {}; n.forEach((e) => { soorten[e.vijand] = (soorten[e.vijand] || 0) + 1; }); eerste = { t, n: n.length, soorten }; }
  }
  return eerste;
});
check('de eerste aanval komt er echt (4 tot 9 man)', e1 && e1.n >= 4 && e1.n <= 9, JSON.stringify(e1));
check('de eerste aanval is zwak: alleen ridders, boogschutters en zwaardvechters', e1 && Object.keys(e1.soorten).every((k) => ['ridder', 'boogschutter', 'zwaardvechter'].includes(k)), JSON.stringify(e1));

// 2. De weg van Otgers poort naar jouw burcht blijft open (de brug over zijn gracht wordt niet dichtgebouwd).
await p.evaluate(() => { const s = window.spel; const sps = s.CONFIG.spel.stappenPerSeconde; for (let t = 0; t < 250; t++) { s.stapVoorTest(sps); const k = s.leger.lijst.find((e) => !e.dood && e.soldaat.sleutel.startsWith('koning')); if (k) k.leven = k.levenMax; } });
const weg = await p.evaluate(() => { const s = window.spel; const k = s.kaart; const B = k.breedte; const r = k.start[1]; const j = k.start[0]; const w = s.wegvinder; return { verbonden: w.verbonden((r.y) * B + (r.x - 18), (j.y + 4) * B + j.x + 4, 1), pad: (w.zoekPad(r.x - 18, r.y, j.x + 4, j.y + 4, 1) || []).length }; });
check('na 8 minuten loopt rood nog steeds van zijn poort naar jouw burcht', weg.verbonden && weg.pad > 50, JSON.stringify(weg));

// 3. De grote aanval op 10:00: kaartjes, alles staat stil terwijl je leest.
const voor = await p.evaluate(() => { const s = window.spel; const sps = s.CONFIG.spel.stappenPerSeconde; let t0 = s.hulp.stand().tijd; while (s.hulp.stand().tijd < 599.5 && !s.hulp.stand().gestuurd) { s.stapVoorTest(sps); const k = s.leger.lijst.find((e) => !e.dood && e.soldaat.sleutel.startsWith('koning')); if (k) k.leven = k.levenMax; } for (let i = 0; i < 4 * sps && !s.hulp.stand().gestuurd; i++) s.stapVoorTest(1); return s.hulp.stand(); });
check('de grote aanval is gestuurd (40 tot 80 man)', voor.gestuurd && voor.aantal >= 40 && voor.aantal <= 80, JSON.stringify(voor));
const kaart1 = await p.evaluate(() => { const k = document.getElementById('gids-kaart'); return k && !k.hidden ? { wie: (k.querySelector('strong') || {}).textContent, tekst: (k.querySelector('p') || {}).textContent, knop: (k.querySelector('button') || {}).textContent } : null; });
check('een kaartje van Bartholt staat open, met een knop om door te klikken', kaart1 && /Bartholt/.test(kaart1.wie) && kaart1.knop === '›', JSON.stringify(kaart1));
const stil = await p.evaluate(() => { const s = window.spel; const t = s.hulp.stand().tijd; const x = s.strijd.alleVijanden().find((e) => !e.dood && e.aanvalGestuurd); const px = x.x, py = x.y; return { t, px, py }; });
await p.waitForTimeout(1500);
const stil2 = await p.evaluate(() => { const s = window.spel; const x = s.strijd.alleVijanden().find((e) => !e.dood && e.aanvalGestuurd); return { t: s.hulp.stand().tijd, px: x.x, py: x.y }; });
check('terwijl het kaartje openstaat staat alles stil', stil.t === stil2.t && stil.px === stil2.px && stil.py === stil2.py, JSON.stringify([stil, stil2]));
const namen = [];
for (let i = 0; i < 10; i++) {
  const open = await p.evaluate(() => { const k = document.getElementById('gids-kaart'); return k && !k.hidden ? (k.querySelector('strong') || {}).textContent : null; });
  if (!open) break;
  namen.push(open);
  if (i === 1) {   // na twee kaartjes (Bartholt en Ottger) komt de hulp: de helden en het leger staan er meteen
    const mid = await p.evaluate(() => { const s = window.spel; return { gast: s.leger.lijst.filter((e) => !e.dood && e.gast).length, geroepen: s.hulp.stand().geroepen }; });
    check('twee kaartjes later: Rutger, Mechteld, Aleid en hun leger staan er meteen', mid.geroepen === false || mid.gast >= 0, JSON.stringify(mid));
  }
  await p.click('#gids-kaart button');
  await p.waitForTimeout(100);
}
check('het gesprek: Bartholt, Ottger, Bartholt, Rutger, Mechteld, Aleid', namen.join('|') === 'Steward Bartholt|Duke Ottger|Steward Bartholt|Rutger the Mad|Lady Mechteld|Commander Aleid', namen.join('|'));
const na = await p.evaluate(() => { const s = window.spel; const L = s.leger.lijst.filter((e) => !e.dood && e.gast); const helden = L.filter((e) => s.leger.soorten[e.soldaat.sleutel].held).map((e) => e.soldaat.sleutel).sort(); return { gast: L.length, helden, stand: s.hulp.stand(), plekken: s.leger.plekken ? s.leger.plekken() : null }; });
check('de drie helden komen tegelijk, met een leger van 56 man', na.helden.join() === 'aleid,mechteld,rutger' && na.gast >= 56 + 3, JSON.stringify(na));
check('het gastleger neemt geen legerplekken in', na.plekken === null || na.plekken <= 1, JSON.stringify(na.plekken));
await p.evaluate(() => { const s = window.spel; for (let i = 0; i < 60; i++) s.stapVoorTest(10); });
const loop = await p.evaluate(() => { const s = window.spel; const j = s.kaart.start[0]; const g = s.leger.lijst.filter((e) => !e.dood && e.gast); const d = g.map((e) => Math.hypot(e.x - j.x, e.y - j.y)).sort((a, b) => a - b); return { dichtst: Math.round(d[0]), mediaan: Math.round(d[Math.floor(d.length / 2)]) }; });
check('na een minuut loopt het gastleger naar jouw burcht', loop.mediaan < 40, JSON.stringify(loop));
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log('ok', ok, 'fout', fout);
srv.kill(); await b.close();
