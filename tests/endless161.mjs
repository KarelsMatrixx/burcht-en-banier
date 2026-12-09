// 0.161.0: Modes > Endless: slagveld kiezen, geen kasteel en koning van rood, golven van de rand, record.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8161'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8161/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); }); await p.reload(); await wacht();
await p.tap('#titel-modes');
check('Endless staat niet meer op slot', await p.evaluate(() => { const k = document.querySelector('.keuze-kaart[data-id="endless"]'); return !!k && !k.classList.contains('dicht') && !/Coming soon/.test(k.textContent); }), await p.evaluate(() => document.querySelector('.keuze-kaart[data-id="endless"]').textContent));
await p.tap('.keuze-kaart[data-id="endless"]');
check('keuzescherm: 21 tegels, geen held, geen moeilijkheid, eigen startknop', await p.evaluate(() => document.querySelectorAll('.slag-tegel').length === 21 && !document.querySelector('.slag-held') && !document.querySelector('.slag-zij .keuze-rij button') && document.getElementById('slag-start').textContent === 'Start endless' && document.querySelector('.slag-kopje').hidden));
check('zelfde slotregel als Standard (16 dicht na level 3)', (await p.$$('.slag-tegel.dicht')).length === 16, (await p.$$('.slag-tegel.dicht')).length);
await p.evaluate(() => localStorage.setItem('burcht-banier.endlessRecord', JSON.stringify({ midlands: 4 })));
await p.tap('#keuze-terug'); await p.tap('.keuze-kaart[data-id="endless"]'); await p.waitForTimeout(300);
check('record onder het slagveld', /Best: wave 4/.test(await p.evaluate(() => document.querySelector('.slag-tegel[data-veld="midlands"]').textContent)), await p.evaluate(() => document.querySelector('.slag-tegel[data-veld="midlands"]').textContent));
await p.waitForTimeout(3000);
await p.screenshot({ path: `${map}/20-endless-keuze.png` });
await p.tap('.slag-tegel[data-veld="midlands"]');
await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
await p.waitForTimeout(600);
const laad = await p.evaluate(() => ({ open: !document.getElementById('verhaalbeeld').hidden, lint: getComputedStyle(document.getElementById('verhaalbeeld-lint')).display, beeld: document.getElementById('verhaalbeeld-plaat').getAttribute('src') || document.getElementById('verhaalbeeld-plaat').src }));
check('laadscherm: een verhaalbeeld, geen lint', laad.open && laad.lint === 'none' && /verhaal\/level\d\d\.webp/.test(laad.beeld), JSON.stringify(laad));
await p.waitForTimeout(800); await p.screenshot({ path: `${map}/21-endless-laden.png` });
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 20000 });
// De modus en de kaart
const st = await p.evaluate(() => {
  const s = window.spel; const k = s.kaart;
  let rood = 0; for (let i = 0; i < k.breedte * k.hoogte; i++) if (k.eigenaar[i] === 2) rood++;
  return { endless: s.modus.endless === true, doel: !!s.doel, roodModule: s.rood === null, roodVakken: rood, roodLeven: s.strijd.rood().leven, roodKoning: s.strijd.koning(1), golven: s.strijd.stand().golven, plekken: s.doel.plekken(), b: k.breedte, h: k.hoogte, uitslag: s.strijd.uitslag() };
});
check('modus Endless op Midlands', st.endless && st.doel);
check('geen kasteel en geen koning van rood', st.roodModule && st.roodVakken === 0 && st.roodLeven === 0 && !st.roodKoning, JSON.stringify([st.roodModule, st.roodVakken, st.roodLeven, st.roodKoning]));
check('geen aanvallen van de strijd zelf', st.golven === 0 && !st.uitslag);
check('startplekken langs de rand', st.plekken.length >= 1 && st.plekken.every((q) => Math.min(q.x, q.y, st.b - 1 - q.x, st.h - 1 - q.y) <= 3), JSON.stringify(st.plekken));
// De golven groeien
const gr = await p.evaluate(() => { const d = window.spel.doel; const tot = (n) => Object.values(d.inhoudVan(n)).reduce((a, c) => a + c, 0); return { eerste: d.inhoudVan(0), g0: tot(0), g5: tot(5), g8: tot(8), g9: tot(9), g20: tot(20), g60: tot(60), g14: d.inhoudVan(14) }; });
check('eerste golf: vijf ridders', gr.g0 === 5 && Object.keys(gr.eerste).join() === 'ridder', JSON.stringify(gr.eerste));
check('golven groeien, zware golf elke tiende', gr.g5 > gr.g0 && gr.g8 > gr.g5 && gr.g9 > gr.g8 * 1.3, JSON.stringify(gr));
check('er is een maximum', gr.g60 <= 70 + 30, gr.g60);
check('later komen er meer soorten en belegering', Object.keys(gr.g14).length >= 5 && (gr.g14.ram || 0) > 0, JSON.stringify(gr.g14));
// Een golf sturen
const w1 = await p.evaluate(() => { const d = window.spel.doel; d.zetTijd(0); d.stap(0.6); return { golven: d.stand().golven, bezig: d.stand().golfBezig, mannen: d.golfMannen().length, vijanden: window.spel.strijd.alleVijanden().length }; });
check('golf 1: vijf vijanden, geen koning', w1.golven === 1 && w1.bezig && w1.mannen === 5 && w1.vijanden === 5, JSON.stringify(w1));
const ver = await p.evaluate(() => { const k = window.spel.kaart; return window.spel.strijd.alleVijanden().every((e) => Math.min(e.x, e.y, k.breedte - e.x, k.hoogte - e.y) <= 9); });
check('de vijanden staan bij de rand', ver);
// Verslagen: record
const w2 = await p.evaluate(() => { const d = window.spel.doel; for (const e of window.spel.strijd.alleVijanden()) { e.leven = 0; e.dood = true; } d.stap(0.6); return { st: d.stand(), rec: JSON.parse(localStorage.getItem('burcht-banier.endlessRecord')) }; });
check('golf voorbij, nog geen nieuw record (4 is hoger)', !w2.st.golfBezig && w2.st.verslagen === 1 && w2.rec.midlands === 4, JSON.stringify(w2));
const w3 = await p.evaluate(() => {
  const d = window.spel.doel; const uit = [];
  for (let i = 0; i < 5; i++) { d.zetTijd(0); d.stap(0.6); for (const e of window.spel.strijd.alleVijanden()) { e.leven = 0; e.dood = true; } d.stap(0.6); uit.push(d.stand().verslagen); }
  return { uit, rec: JSON.parse(localStorage.getItem('burcht-banier.endlessRecord')), plekkenTijdens: 0 };
});
check('record gaat omhoog bij elke verslagen golf', w3.uit.join() === '2,3,4,5,6' && w3.rec.midlands === 6, JSON.stringify(w3));
// Beloning: 10 goud per golf; record 10 geeft een diamant
const bel = await p.evaluate(() => { const d = window.spel.doel; const voor = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); for (let i = 0; i < 4; i++) { d.zetTijd(0); d.stap(0.6); for (const e of window.spel.strijd.alleVijanden()) { e.leven = 0; e.dood = true; } d.stap(0.6); } const na = JSON.parse(localStorage.getItem('burcht-banier.schatkist')); return { dGoud: na.goud - (voor.goud || 0), dDia: na.diamanten - (voor.diamanten || 0), v: d.stand().verslagen }; });
check('beloning: 40 goud voor 4 golven, een diamant bij golf 10', bel.v === 10 && bel.dGoud === 40 && bel.dDia === 1, JSON.stringify(bel));
// De HUD
// 0.178.0: eerst een rekenstap, zodat de gedode vijanden van golf 1 tot 10 worden opgeruimd (anders zit de grens van het
// aantal vijanden vol en komt golf 11 niet: dat hing af van of de echte spellus toevallig net een stap had gezet)
await p.evaluate(() => { window.spel.stapVoorTest(1); const d = window.spel.doel; d.zetTijd(0); d.stap(0.6); });
await p.waitForTimeout(1200);
const hud = await p.evaluate(() => document.body.innerText);
check('bovenin: Attack! en het golfnummer', /Attack! Wave 11/.test(hud), hud.slice(0, 300));
await p.screenshot({ path: `${map}/22-endless-golf.png` });
// Verloren: jouw koning valt
await p.evaluate(() => window.spel.strijd.beslis('verloren'));
await p.waitForTimeout(600);
const eind = await p.evaluate(() => ({ titel: document.getElementById('einde-titel').textContent, tekst: document.getElementById('einde-tekst').textContent }));
check('eindscherm: koning gevallen met record', /Your king has fallen/.test(eind.titel) && /beat 10 waves on The Midlands/.test(eind.tekst) && /record here: wave 10/.test(eind.tekst) && /earned 100 Crowns and 1 diamond/.test(eind.tekst), JSON.stringify(eind));
await p.screenshot({ path: `${map}/23-endless-einde.png` });
// Opnieuw: een schone golfteller
await p.tap('#einde-opnieuw'); await p.waitForTimeout(1500);
const nieuw = await p.evaluate(() => ({ g: window.spel.doel.stand().golven, v: window.spel.doel.stand().verslagen, rec: JSON.parse(localStorage.getItem('burcht-banier.endlessRecord')).midlands }));
check('opnieuw: teller terug op nul, record blijft', nieuw.g === 0 && nieuw.v === 0 && nieuw.rec === 10, JSON.stringify(nieuw));
// Herladen midden in een potje: de stand blijft
await p.evaluate(() => { const d = window.spel.doel; d.zetTijd(0); d.stap(0.6); for (const e of window.spel.strijd.alleVijanden()) { e.leven = 0; e.dood = true; } d.stap(0.6); window.spel.opslag && window.spel.opslag.bewaar && 0; });
await p.waitForTimeout(6000);
await p.reload(); await wacht(); await p.waitForTimeout(600);
const herl = await p.evaluate(() => ({ g: window.spel.doel.stand().golven, v: window.spel.doel.stand().verslagen, endless: window.spel.modus.endless }));
check('na herladen telt het verder', herl.endless && herl.g === 1 && herl.v === 1, JSON.stringify(herl));
// Het Standard-spel blijft los daarvan
check('Standard heeft nog zijn eigen opslag', await p.evaluate(() => localStorage.getItem('burcht-banier.standardModus') === null || !JSON.parse(localStorage.getItem('burcht-banier.standardModus')).endless));
check('geen fouten in de console', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`endless161: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
