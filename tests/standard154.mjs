// 0.154.0: Modes > Standard: slagveld en moeilijkheid kiezen, starten, hervatten; elk slagveld laadt.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8154'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const zicht = (id) => p.evaluate((id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, id);
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8154/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); }); await p.reload(); await wacht();   // 0.158.0: Modes pas na level 3
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]');
check('keuzescherm Standard', (await p.$$('.slag-tegel')).length === 21 && !!(await p.$('#slag-start')) && !(await p.$('#slag-verder')));
await p.waitForTimeout(4000);
check('minikaarten getekend', (await p.$$('.slag-mini')).length === 20, (await p.$$('.slag-mini')).length);
check('na level 3: The Midlands open (eigen reeks 9 dicht, campagne 7 dicht)', (await p.$$('.slag-tegel.dicht')).length === 16, (await p.$$('.slag-tegel.dicht')).length);
await p.tap('.slag-tegel[data-veld="meadows"]');
check('volgende in de reeks: win de vorige', /Win The Midlands/.test(await p.evaluate(() => document.getElementById('keuze-tekst').textContent)));
// zeven velden gewonnen: Frozen Fields (8) open, Ashen Wastes (9) nog dicht
await p.evaluate(() => localStorage.setItem('burcht-banier.veldenGewonnen', JSON.stringify(['midlands', 'meadows', 'twolakes', 'borderland', 'coalmarsh', 'windpass', 'ridge'])));
await p.tap('#keuze-terug'); await p.tap('.keuze-kaart[data-id="standard"]'); await p.waitForTimeout(300);
check('na zeven winsten: Frozen Fields open, Ashen Wastes dicht', await p.evaluate(() => !document.querySelector('.slag-tegel[data-veld="frost"]').classList.contains('dicht') && document.querySelector('.slag-tegel[data-veld="ashen"]').classList.contains('dicht')));
check('gewonnen velden hebben een zegel', (await p.$$('.slag-gewonnen')).length === 7);
await p.tap('.slag-tegel[data-veld="level4"]');
check('dichte kaart zegt hoe je hem opent', /Win The Fen/.test(await p.evaluate(() => document.getElementById('keuze-tekst').textContent)) && await p.evaluate(() => document.querySelector('.slag-tegel.gekozen').dataset.veld !== 'level4'));
await p.tap('.slag-tegel[data-veld="frost"]'); await p.tap('.slag-zij .keuze-rij button[data-knop="zwaar"]');
check('keuze zichtbaar', await p.evaluate(() => document.querySelector('.slag-tegel.gekozen').dataset.veld === 'frost' && document.querySelector('.slag-zij .keuze-rij .nu').dataset.knop === 'zwaar'));
await p.screenshot({ path: `${map}/9-standard.png` });
await p.tap('#keuze-terug');
check('terug naar Modes', await p.evaluate(() => document.querySelectorAll('.keuze-kaart').length === 3));
await p.tap('.keuze-kaart[data-id="standard"]');
await p.tap('.slag-tegel[data-veld="frost"]'); await p.tap('.slag-zij .keuze-rij button[data-knop="zwaar"]');
await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
// 0.159.0: eerst 10 seconden een laadscherm met een willekeurig verhaalbeeld en tegen wie je speelt
await p.waitForTimeout(600);
const laad = await p.evaluate(() => ({ open: !document.getElementById('verhaalbeeld').hidden, lint: getComputedStyle(document.getElementById('verhaalbeeld-lint')).display, beeld: document.getElementById('verhaalbeeld-plaat').getAttribute('src') || '' }));
check('laadscherm: beeld van de held (Mechteld: level 2), geen lint', laad.open && laad.lint === 'none' && /level02/.test(laad.beeld), JSON.stringify(laad));
await p.waitForTimeout(800); await p.screenshot({ path: `${map}/14-laadscherm.png` });
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 20000 });
check('laadscherm gaat vanzelf weg', true);
let s = await p.evaluate(() => ({ m: window.spel.modus, l: window.spel.landschap && window.spel.landschap.sleutel, z: window.spel.kaart.zaad, titel: !document.getElementById('titelscherm').hidden }));
check('Frozen Fields op Hard gestart', s.m.slagveld === 'frost' && s.m.profiel === 'zwaar' && s.l === 'sneeuw' && s.z === 44021 && !s.titel, JSON.stringify(s));
await p.waitForTimeout(1500);
await p.screenshot({ path: `${map}/10-frost.png` });
await p.evaluate(() => document.getElementById('knop-opslaan').click());
check('bewaard als Standard', await p.evaluate(() => !!localStorage.getItem('burcht-banier.standard') && JSON.parse(localStorage.getItem('burcht-banier.standardModus')).slagveld === 'frost'));
// naar een level en terug via Continue
await p.evaluate(() => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 0 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }); await p.reload(); await wacht();
await p.evaluate(() => { sessionStorage.clear(); }); await p.reload(); await wacht();
await p.tap('#titel-modes');
check('Modes zegt: spel bezig', /progress/i.test(await p.evaluate(() => document.querySelector('.keuze-kaart[data-id="standard"]').textContent)));
await p.tap('.keuze-kaart[data-id="standard"]');
check('Continue zichtbaar', await zicht('slag-verder'));
await p.tap('#slag-verder'); await p.waitForLoadState('load'); await wacht();
s = await p.evaluate(() => ({ m: window.spel.modus, z: window.spel.kaart.zaad }));
check('verder op Frozen Fields', s.m.slagveld === 'frost' && s.z === 44021, JSON.stringify(s));
// na winst van level 3 is Ironmarsh open
await p.evaluate(() => { localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); sessionStorage.clear(); }); await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]'); await p.waitForTimeout(300);
check('na winst level 3: drie campagnekaarten open', (await p.$$('.slag-tegel.dicht')).length === 9, (await p.$$('.slag-tegel.dicht')).length);
await p.tap('.slag-tegel[data-veld="level3"]');
check('Ironmarsh te kiezen', await p.evaluate(() => document.querySelector('.slag-tegel.gekozen').dataset.veld === 'level3'));
await p.screenshot({ path: `${map}/11-standard-campagne.png` });
// elk slagveld laadt zonder fouten
const velden = await p.evaluate(() => window.spel.missies.slagvelden.map((v) => v.id));
for (const v of velden) {
  const voor = fouten.length;
  await p.evaluate((v) => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: v })); localStorage.removeItem('burcht-banier.standard'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, v);
  await p.reload(); await wacht();
  const r = await p.evaluate(() => { const s = window.spel; for (let i = 0; i < 600; i++) s.strijd.stap(); const st = s.strijd.stand(); return { m: s.modus.slagveld, rood: st.rood, koningen: [s.strijd.koning(0), s.strijd.koning(1)].filter(Boolean).length, w: s.kaart.breedte, verbonden: s.kaart.verbonden, pad: (() => {
    const w = s.wegvinder; const vrij = (st) => { for (let r = 1; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (w.isVrij(st.x + dx, st.y + dy, 1)) return { x: st.x + dx, y: st.y + dy }; return null; };
    const a = vrij(s.kaart.start[1]), b = vrij(s.kaart.start[0]); return !!(a && b && w.zoekPad(a.x, a.y, b.x, b.y, 1)); })() }; });
  check(`slagveld ${v} laadt`, r.m === v && r.koningen === 2 && fouten.length === voor, JSON.stringify(r) + fouten.slice(voor).join('|'));
  check(`slagveld ${v}: weg tussen de twee burchten`, r.pad, JSON.stringify(r));
  await p.screenshot({ path: `${map}/veld-${v}.png` });
}
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`standard154: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
