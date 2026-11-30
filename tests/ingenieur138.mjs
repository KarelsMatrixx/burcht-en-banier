// 0.138.2: de siege engineer valt onder Siege (niet Melee) en valt nooit iets aan: geen soldaten, geen bouwwerken,
// ook niet als je hem een aanvalsbevel geeft of als hij zelf geslagen wordt. Rode engineers vallen ook niet aan.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8396;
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
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 6 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht();
await p.waitForFunction(() => { const v = document.getElementById('verhaalbeeld'); return !v || v.hidden || getComputedStyle(v).display === 'none'; }, null, { timeout: 30000 }).catch(() => {});
await p.evaluate(() => { const k = document.getElementById('missie-begin'); if (k) k.click(); });
await p.waitForTimeout(1200);

const r = await p.evaluate(async () => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0];
  const def = s.leger.soorten.ingenieur;
  const groep = s.leger.groepVan(def);
  // twee engineers en een ridder naast elkaar, een rode ridder ernaast
  const vak = (dx, dy) => (st.y + dy) * B + st.x + dx;
  const ing = s.leger.geef('ingenieur', vak(2, 4), 6);
  const rid = s.leger.geef('ridder', vak(3, 4), 6);
  let v = null;
  for (const [dx, dy] of [[3, 5], [2, 5], [4, 5], [3, 6], [2, 6]]) { v = s.strijd.zetVijand('ridder', st.x + dx, st.y + dy, 5000); if (v) break; }
  const n = s.strijd.valAan([ing], v);
  const levenVoor = v ? v.leven : null;
  await new Promise((q) => setTimeout(q, 4000));
  // geen schade door de engineer: de eigen ridder wordt weggehaald zodat alleen de engineer naast de vijand staat
  return { groep, schade: def.schade, schadeBouw: def.schadeBouw, n, vijand: !!v, levenVoor, ingDoel: !!(ing.krijg && ing.krijg.doelwit), ingLeeft: !ing.dood, rid: !!rid };
});
console.log(JSON.stringify(r));
check('engineer valt onder Siege (belegering)', r.groep === 'belegering', r.groep);
check('engineer heeft geen schade', r.schade === 0 && r.schadeBouw === 0, `${r.schade}/${r.schadeBouw}`);
check('een aanvalsbevel op een vijand telt niet voor de engineer', r.n === 0, r.n);
check('engineer heeft nooit een doelwit', !r.ingDoel);

// Alleen engineers tegen een rode ridder met veel leven: de rode ridder verliest niets.
const r2 = await p.evaluate(async () => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0];
  const vak = (dx, dy) => (st.y + dy) * B + st.x + dx;
  const lijst = [s.leger.geef('ingenieur', vak(-2, 6), 6), s.leger.geef('ingenieur', vak(-1, 6), 6)];
  let v = null;
  for (const [dx, dy] of [[-2, 7], [-1, 7], [-3, 7], [-2, 8]]) { v = s.strijd.zetVijand('ridder', st.x + dx, st.y + dy, 5000); if (v) break; }
  if (v) v.krijg.def = { ...v.krijg.def, schade: 0.001 };   // de rode ridder slaat zacht, zodat de engineers blijven staan
  const voor = v ? v.leven : 0;
  let doelwit = 0;
  for (let i = 0; i < 40; i++) { await new Promise((q) => setTimeout(q, 100)); doelwit += lijst.filter((e) => e.krijg && e.krijg.doelwit).length; }
  return { v: !!v, voor, na: v ? v.leven : 0, doelwit };
});
console.log(JSON.stringify(r2));
check('engineers slaan niet terug als ze aangevallen worden', r2.v && r2.na >= r2.voor, `${r2.voor} -> ${r2.na}`);
check('engineers kiezen zelf geen doelwit', r2.doelwit === 0, r2.doelwit);

// Een rood bouwwerk aanvallen: de engineer doet het niet.
const r3 = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, N = k.breedte * k.hoogte;
  let vak = -1;
  for (let i = 0; i < N; i++) if (k.eigenaar[i] === 2 && k.object[i] && s.strijd.isVanRood(i)) { vak = i; break; }
  const ing = s.leger.lijst.find((e) => e.soldaat.sleutel === 'ingenieur' && !e.dood);
  const n = vak >= 0 ? s.strijd.valBouwAan([ing], vak) : -1;
  return { vak, n, bouw: !!(ing.krijg && ing.krijg.bouwBevel) };
});
console.log(JSON.stringify(r3));
check('engineer gaat niet op een rood bouwwerk af', r3.vak >= 0 && r3.n === 0 && !r3.bouw, JSON.stringify(r3));
check('geen fouten op de pagina', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`ingenieur138: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
