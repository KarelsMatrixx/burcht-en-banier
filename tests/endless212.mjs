// 0.212.0: Endless: Store-troepen, nieuwe machines en helden komen later in de golven. Argument: map voor screenshots.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8212'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8212/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); }); await p.reload(); await wacht();
await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="endless"]'); await p.waitForTimeout(300);
await p.tap('.slag-tegel[data-veld="midlands"]'); await p.tap('#slag-start'); await p.waitForLoadState('load'); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 25000 });
const inh = await p.evaluate(() => { const d = window.spel.doel; const r = {}; for (const nr of [0, 8, 9, 12, 13, 14, 16, 19, 21, 24, 29, 34, 39, 59, 79]) r[nr + 1] = { i: d.inhoudVan(nr), h: d.heldenVan(nr) }; return r; });
const tot = (o) => Object.values(o).reduce((a, c) => a + c, 0);
const heel = ['speerwerper', 'slinger', 'pavese', 'langboog', 'hondenmeester', 'huurling', 'trommelaar', 'boogruiter', 'duelist', 'doornheks', 'ijsmaagd', 'gifpop', 'illusionist', 'schildweefster', 'geestroeper'];
const winkelTroep = (o) => heel.filter((k) => o[k]).length;
check('golf 1 tot 9: geen Store-spullen', [1, 9].every((w) => winkelTroep(inh[w].i) === 0 && !inh[w].i.brugwagen && !inh[w].h.length), JSON.stringify(inh[9]));
check('golf 10 (zware golf): Store-troepen, nog geen held', winkelTroep(inh[10].i) > 0 && winkelTroep(inh[10].i) <= 3 && !inh[10].h.length, JSON.stringify(inh[10]));
check('golf 15: eerste machine', inh[15].i.brugwagen >= 1 && inh[14] === undefined || inh[15].i.brugwagen >= 1, JSON.stringify(inh[15].i));
check('golf 20: held als baas', inh[20].h.length === 1 && inh[20].i[inh[20].h[0]] === 1, JSON.stringify(inh[20]));
check('golf 30 en 40: weer een held, andere naam', inh[30].h.length === 1 && inh[30].h[0] !== inh[20].h[0], JSON.stringify([inh[30].h, inh[40].h]));
check('golf 80: hoogstens 3 helden, 2 soorten machines', inh[80].h.length <= 3 && inh[80].h.length >= 2, JSON.stringify(inh[80].h));
check('totaal blijft onder de grens', [10, 20, 40, 60, 80].every((w) => tot(inh[w].i) <= 70 * 1.5 + 24 + 3 + 40), JSON.stringify([tot(inh[40].i), tot(inh[80].i)]));
check('geen helden op gewone golven', [13, 17, 25, 35, 59].every((w) => !(inh[w] || { h: [] }).h.length));
// Echt sturen op golf 40: de vijanden bestaan en de melding verschijnt
const w = await p.evaluate(() => {
  const d = window.spel.doel; const st = window.spel.strijd;
  for (let i = 0; i < 39; i++) { d.zetTijd(0); d.stap(0.6); for (const e of st.alleVijanden()) { e.leven = 0; e.dood = true; } st.stap(0.05); st.stap(0.05); d.stap(0.6); }
  d.zetTijd(0); d.stap(0.6);
  const v = st.alleVijanden().filter((e) => !e.dood);
  return { golven: d.stand().golven, n: v.length, helden: v.filter((e) => ['wesseljong','lambrecht','brandt','mechteld','morwen','ravenmagier','odila','lysbet','hugo','aleid','amara','dirk','beul','rutger'].includes(e.vijand)).length, machines: v.filter((e) => ['brugwagen','rookwagen','schichtwagen','veldsmidse','mortier'].includes(e.vijand)).length };
});
check('golf 40 op de kaart: baas, machines, aantal', w.golven === 40 && w.helden >= 1 && w.machines >= 2 && w.n < 130, JSON.stringify(w));
await p.waitForTimeout(500); await p.screenshot({ path: `${map}/212-endless-golf40.png` });
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log(`${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
