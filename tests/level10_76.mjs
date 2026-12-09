// Level 10 Mournkeep (versie 0.178.0): Raaftoren met de cel van Wessel, Otger verslaan, het slot met kaartjes.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8301'], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
const start = async (missie, klaar) => {
  await p.goto('http://localhost:8301/?x=' + Date.now()); await wacht();
  await p.evaluate(([m, k]) => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [missie, klaar]);
  await p.reload(); await wacht();
  await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 40000 }).catch(() => {});
  if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
  await p.waitForTimeout(800);
};
await start(10, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
const a = await p.evaluate(() => { const s = window.spel; const k = s.kaart; const B = k.breedte; const tel = {}; k.object.forEach((o) => { tel[o] = (tel[o] || 0) + 1; });
  const t = s.doel.toren(); const v = s.economie.voorraad;
  // de buitenste ring heeft geen gat meer: alleen de poort aan de voorkant
  const r = k.start[1]; let poorten = 0; for (let i = 0; i < k.object.length; i++) if (k.object[i] === 6 && k.eigenaar[i] === 2) poorten++;
  return { modus: s.modus, toren: tel[43] || 0, eigenaar: k.eigenaar[t.vak], kerk: tel[32] || 0, graf: tel[41] || 0, beschermd: s.strijd.koningBeschermd(), landschap: s.landschap && s.landschap.sleutel, reserve: s.strijd.reserve().length, poorten, voorraad: { hout: v.hout, planken: v.planken, steen: v.steen, voedsel: v.voedsel, goud: v.goud }, taak: document.getElementById('taak').textContent, doelSoort: s.missies ? null : null }; });
check('level 10 geladen', a.modus.missie === 10, JSON.stringify(a.modus));
check('een Raaftoren, van niemand (onkwetsbaar)', a.toren === 1 && a.eigenaar === 0, JSON.stringify(a));
check('kapel met het graf van Ingeborg in de middenring', a.kerk === 1 && a.graf >= 6, JSON.stringify(a));
check('geen achterpoort meer: drie poorten (een per ring)', a.poorten === 3, a.poorten);
check('Ottger is beschermd tot de slotscène', a.beschermd === true);
check('landschap rouw', a.landschap === 'rouw');
check('verborgen reserve van Ottger', a.reserve === 24, a.reserve);
check('beginvoorraad twee keer zo groot (80 hout, 20 planken, 40 steen, 40 voedsel, 40 goud)', a.voorraad.hout === 80 && a.voorraad.planken === 20 && a.voorraad.steen === 40 && a.voorraad.voedsel === 40 && a.voorraad.goud === 40, JSON.stringify(a.voorraad));
await p.waitForTimeout(800);
const taak = await p.evaluate(() => document.getElementById('taak').textContent);
check('taak: Ottger verslaan', /defeat Duke Ottger/i.test(taak), taak);
// Het slot: Ottger valt (zijn leven is op), het gevecht staakt, vier kaartjes waar je doorheen klikt, dan gewonnen.
const sl = await p.evaluate(() => { const s = window.spel; const k = s.strijd.koning(1); if (!k) return { geen: true }; k.leven = 1; for (let i = 0; i < 12; i++) s.doel.stap(0.5); return { slot: s.doel.slot(), gestaakt: s.strijd.gestaakt(), uitslag: s.strijd.uitslag(), kaart: !document.getElementById('gids-kaart').hidden }; });
check('Ottger valt: het slot begint, het gevecht staakt, een kaartje staat open', sl.slot >= 0 && sl.gestaakt === true && sl.kaart === true && !sl.uitslag, JSON.stringify(sl));
const namen = [];
for (let i = 0; i < 6; i++) {
  const open = await p.evaluate(() => { const k = document.getElementById('gids-kaart'); return k && !k.hidden ? (k.querySelector('strong') || {}).textContent : null; });
  if (!open) break;
  namen.push(open);
  await p.click('#gids-kaart button');
  await p.waitForTimeout(100);
}
check('vier kaartjes: Ottger, Ottger, Bartholt, Wessel', namen.join('|') === 'Duke Ottger|Duke Ottger|Steward Bartholt|Wessel', namen.join('|'));
const na = await p.evaluate(() => window.spel.strijd.uitslag());
check('na het laatste kaartje: gewonnen', na === 'gewonnen', na);
await p.waitForTimeout(600);
const eind = await p.evaluate(() => { const el = document.getElementById('einde') || document.querySelector('[id*=einde]'); return el ? el.innerText.slice(0, 400) : ''; });
check('winstscherm met de epiloog (Ottger valt, Wessel komt uit de toren)', /Ottger falls/i.test(eind) && /Raven Tower/i.test(eind), eind);
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log('ok', ok, 'fout', fout);
srv.kill(); await b.close();
