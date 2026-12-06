// 0.173.0: Battle asynchroon: kasteel bouwen en opslaan, deelcode, aanvallen (eigen en van een ander), winst en tijd op.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8173'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
p.on('dialog', async (d) => { await d.accept(globalThis.__code || ''); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8173/'); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, bezit: [] }));
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] }));
  localStorage.setItem('burcht-banier.profiel', JSON.stringify({ naam: 'Karel', banier: { vorm: 'punt', verdeling: 'effen', kleur1: 'blauw', kleur2: 'goud', teken: 'toren', tekenKleur: 'goud', rand: 'goud', effect: 'geen' } })); });
await p.reload(); await wacht(); await p.waitForTimeout(600);
await p.tap('#titel-battle');
check('Battle-menu met drie kaarten', (await p.$$('#keuze-kaarten .keuze-kaart')).length === 3);
await p.screenshot({ path: `${map}/50-battle-menu.png` });
await p.tap('.keuze-kaart[data-id="bouw"]');
await p.waitForLoadState('load'); await wacht(); await p.waitForTimeout(800);
const bouw = await p.evaluate(() => ({ modus: window.spel.modus, rood: !!window.spel.rood, koningRood: !!window.spel.strijd.koning(1), knop: !!document.getElementById('battle-opslaan'), hout: window.spel.economie.voorraad.hout }));
check('bouwmodus: geen bot, geen rode koning, knop Save castle', bouw.modus.battle === 'bouw' && !bouw.rood && !bouw.koningRood && bouw.knop, JSON.stringify(bouw));
check('bouwmodus: oorlogskas', bouw.hout >= 600, bouw.hout);
// Een kasteel: ringmuur op afstand 5 met poort en hoektorens, een kazerne, en soldaten.
const gebouwd = await p.evaluate(async () => {
  const { kaart, leger } = window.spel; const { OBJECT } = await import('/js/kaart.js');
  const B = kaart.breedte, m = kaart.start[0]; let n = 0;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== 5) continue;
    const i = (m.y + dy) * B + m.x + dx;
    kaart.object[i] = Math.abs(dx) === 5 && Math.abs(dy) === 5 ? OBJECT.TOREN : dx === 5 && dy === 0 ? OBJECT.POORT : OBJECT.MUUR;
    kaart.eigenaar[i] = 1; n++;
  }
  const k = (m.y + 3) * B + m.x - 3; kaart.object[k] = OBJECT.KAZERNE; kaart.eigenaar[k] = 1; n++;
  leger.geef('boogschutter', (m.y + 3) * B + m.x + 2, 3); leger.geef('ridder', (m.y - 3) * B + m.x + 2, 3); leger.geef('zwaardvechter', (m.y + 2) * B + m.x + 3, 3);
  return { n, soldaten: leger.soldaten().length };
});
await p.tap('#battle-opslaan');
const eigen = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.battle.eigen')));
check('kasteel opgeslagen met alle stukken', eigen && eigen.stukken.length === gebouwd.n, JSON.stringify({ n: gebouwd.n, opgeslagen: eigen && eigen.stukken.length }));
check('soldaten in het garnizoen', eigen && eigen.leger.length === gebouwd.soldaten && eigen.leger.length > 0, JSON.stringify({ s: gebouwd.soldaten, l: eigen && eigen.leger.length }));
check('naam uit het profiel', eigen && eigen.naam === 'Karel');
await p.waitForTimeout(400);
await p.screenshot({ path: `${map}/51-battle-bouw.png` });
// Deelcode heen en terug
const code = await p.evaluate(async () => { const bm = await import('/js/battle.js'); const o = bm.eigen(); const c = bm.naarCode(o); const t = bm.uitCode('Hier: ' + c + ' !', window.spel.regels ? window.spel.regels.soldaten : null); return { c, gelijk: JSON.stringify(t) === JSON.stringify(bm.schoon(o, null)), lengte: c.length, kapot: bm.uitCode('AV1-zzzz', null) }; });
check('deelcode heen en terug gelijk, kapotte code geweigerd', code.gelijk && code.kapot === null, JSON.stringify({ g: code.gelijk, k: code.kapot }));
console.log('codelengte', code.lengte);
// Aanval op je eigen kasteel (oefenen)
await p.evaluate(() => { document.getElementById('menu-knop') ; });
await p.evaluate(async () => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', battle: 'aanval', doel: 'eigen' })); localStorage.removeItem('burcht-banier.battle.aanval'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(800);
const aanval = await p.evaluate(async () => {
  const { kaart, strijd } = window.spel; const { OBJECT } = await import('/js/kaart.js');
  const B = kaart.breedte, m = kaart.start[1]; const o = JSON.parse(localStorage.getItem('burcht-banier.battle.eigen'));
  let klopt = 0; for (const [n, dx, dy] of o.stukken) { const i = (m.y - dy) * B + m.x - dx; if (kaart.object[i] === OBJECT[n] && kaart.eigenaar[i] === 2) klopt++; }
  return { klopt, totaal: o.stukken.length, koning: !!strijd.koning(1), garnizoen: strijd.garnizoen().length, leger: o.leger.length, rood: !!window.spel.rood, modus: window.spel.modus.battle };
});
check('rood kasteel = jouw bouwplan, gespiegeld', aanval.klopt === aanval.totaal, JSON.stringify(aanval));
check('rode koning, geen bot', aanval.koning && !aanval.rood && aanval.modus === 'aanval', JSON.stringify(aanval));
check('garnizoen uit je soldaten', aanval.garnizoen >= aanval.leger - 1 && aanval.garnizoen > 0, JSON.stringify(aanval));
await p.evaluate(() => { const { kaart, camera } = window.spel; const m = kaart.start[1]; camera.zoom = 1.3; camera.kijkNaar((m.x + 0.5 - (m.y + 0.5)) * 32, (m.x + 0.5 + m.y + 0.5) * 16 - 30); });
await p.waitForTimeout(800);
await p.screenshot({ path: `${map}/52-battle-aanval.png` });
const kort = await p.evaluate(() => document.body.innerText.match(/\d+:\d\d left/));
check('klok in de balk', !!kort, '');
// Koning van rood valt: gewonnen, oefenen geeft geen Crowns
const g0 = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')).goud);
await p.evaluate(() => { const k = window.spel.strijd.koning(1); k.leven = 0; window.spel.strijd.raakVoorTest(k, 99999, null); for (let i = 0; i < 5; i++) window.spel.strijd.stap(); });
await p.waitForTimeout(800);
const win = await p.evaluate(() => ({ uit: window.spel.strijd.uitslag(), titel: document.getElementById('einde') && document.getElementById('einde').innerText.slice(0, 80), goud: JSON.parse(localStorage.getItem('burcht-banier.schatkist')).goud }));
check('eigen kasteel genomen: gewonnen, geen Crowns', win.uit === 'gewonnen' && /castle has fallen/i.test(win.titel) && win.goud === g0, JSON.stringify(win));
// Kasteel van een vriend via een code: Crowns en de eerste keer diamanten
const vriend = await p.evaluate(async () => { const bm = await import('/js/battle.js'); const o = { ...bm.eigen(), naam: 'Marly' }; return bm.voegToe(bm.schoon(o, null)); });
await p.evaluate((code) => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', battle: 'aanval', doel: code })); localStorage.removeItem('burcht-banier.battle.aanval'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, vriend);
await p.reload(); await wacht(); await p.waitForTimeout(600);
const s0 = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')));
await p.evaluate(() => { const k = window.spel.strijd.koning(1); window.spel.strijd.raakVoorTest(k, 99999, null); for (let i = 0; i < 5; i++) window.spel.strijd.stap(); });
await p.waitForTimeout(600);
const s1 = await p.evaluate(() => ({ s: JSON.parse(localStorage.getItem('burcht-banier.schatkist')), lijst: JSON.parse(localStorage.getItem('burcht-banier.battle.lijst')), titel: document.getElementById('einde').innerText.slice(0, 60) }));
check('kasteel van Marly genomen: 150 Crowns en 3 diamanten', s1.s.goud - s0.goud === 150 && s1.s.diamanten - s0.diamanten === 3 && /Marly/.test(s1.titel), JSON.stringify({ g: s1.s.goud - s0.goud, d: s1.s.diamanten - s0.diamanten, t: s1.titel }));
check('als gewonnen gemarkeerd', s1.lijst[0].gewonnen === true);
// Tijd op: verloren
await p.evaluate((code) => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', battle: 'aanval', doel: code })); localStorage.removeItem('burcht-banier.battle.aanval'); localStorage.setItem('burcht-banier.battle.klok', String(15 * 60 - 1)); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, vriend);
await p.reload(); await wacht(); await p.waitForTimeout(600);
await p.evaluate(() => { for (let i = 0; i < 30; i++) { window.spel.doel ? window.spel.doel.stap(0.1) : null; } }); await p.waitForTimeout(500);
const tijd = await p.evaluate(() => ({ uit: window.spel.strijd.uitslag(), t: document.getElementById('einde').innerText.slice(0, 80) }));
check('tijd op: verloren', tijd.uit === 'verloren' && /Time is up/.test(tijd.t), JSON.stringify(tijd));
// Menu Attack: tegels voor eigen kasteel, Marly en Enter a code
await p.evaluate(() => { document.getElementById('einde').hidden = true; });
await p.evaluate(() => { sessionStorage.clear(); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); }); await p.reload(); await wacht(); await p.waitForTimeout(600);
await p.tap('#titel-battle'); await p.tap('.keuze-kaart[data-id="aanval"]'); await p.waitForTimeout(600);
const tegels = await p.evaluate(() => [...document.querySelectorAll('.slag-tegel .slag-naam')].map((e) => e.textContent));
check('Attack: eigen, Marly, Enter a code', tegels.length === 3 && tegels.includes("Marly's castle") && tegels.includes('Enter a code'), JSON.stringify(tegels));
await p.screenshot({ path: `${map}/53-battle-attack.png` });
globalThis.__code = 'AV1-onzin';
await p.tap('.slag-tegel[data-veld="code"]'); await p.waitForTimeout(300);
check('ongeldige code geweigerd', (await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.battle.lijst')).length)) === 1);
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`battle173: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
