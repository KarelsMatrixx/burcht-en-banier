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
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="standard"]');
check('keuzescherm Standard', (await p.$$('.slag-tegel')).length === 9 && !!(await p.$('#slag-start')) && !(await p.$('#slag-verder')));
await p.waitForTimeout(1500);
check('minikaarten getekend', (await p.$$('.slag-mini')).length === 8);
await p.tap('.slag-tegel[data-veld="frost"]'); await p.tap('.slag-zij .keuze-rij button[data-knop="zwaar"]');
check('keuze zichtbaar', await p.evaluate(() => document.querySelector('.slag-tegel.gekozen').dataset.veld === 'frost' && document.querySelector('.slag-zij .keuze-rij .nu').dataset.knop === 'zwaar'));
await p.screenshot({ path: `${map}/9-standard.png` });
await p.tap('#keuze-terug');
check('terug naar Modes', await p.evaluate(() => document.querySelectorAll('.keuze-kaart').length === 2));
await p.tap('.keuze-kaart[data-id="standard"]');
await p.tap('.slag-tegel[data-veld="frost"]'); await p.tap('.slag-zij .keuze-rij button[data-knop="zwaar"]');
await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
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
// elk slagveld laadt zonder fouten
const velden = await p.evaluate(() => window.spel.missies.slagvelden.map((v) => v.id));
for (const v of velden) {
  const voor = fouten.length;
  await p.evaluate((v) => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: v })); localStorage.removeItem('burcht-banier.standard'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, v);
  await p.reload(); await wacht();
  const r = await p.evaluate(() => { const s = window.spel; for (let i = 0; i < 600; i++) s.strijd.stap(); const st = s.strijd.stand(); return { m: s.modus.slagveld, rood: st.rood, koningen: [s.strijd.koning(0), s.strijd.koning(1)].filter(Boolean).length, w: s.kaart.breedte }; });
  check(`slagveld ${v} laadt`, r.m === v && r.koningen === 2 && fouten.length === voor, JSON.stringify(r) + fouten.slice(voor).join('|'));
  await p.screenshot({ path: `${map}/veld-${v}.png` });
}
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`standard154: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
