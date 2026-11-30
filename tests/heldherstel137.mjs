// 0.137.2: een held krijgt langzaam zijn leven terug; in een gevecht minder snel.
// node tests/heldherstel137.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8326;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
async function startLevel(n, klaar) {
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  await p.evaluate(([m, k]) => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [n, klaar]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForFunction(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, null, { timeout: 20000 });
  if (await zichtbaar('#verhaalbeeld-verder')) await p.click('#verhaalbeeld-verder');
  await p.waitForTimeout(500);
  if (await zichtbaar('#missie-begin')) await p.click('#missie-begin');
  await p.waitForTimeout(800);
  await p.evaluate(() => window.spel.heldenLes && window.spel.heldenLes.sla());   // heldenles (0.125.0) overslaan
}

await startLevel(9, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
const r = await p.evaluate(async () => {
  const s = window.spel, k = s.kaart, st = k.start[0];
  const h = s.leger.geef('mechteld', st.y * k.breedte + st.x + 3);
  if (!h) return { fout: 'geen held' };
  h.pad = null;
  h.leven = Math.round(h.levenMax * 0.4);
  const begin = h.leven;
  await new Promise((r) => setTimeout(r, 4000));
  const naRust = h.leven;
  // nu "in gevecht": hij wordt steeds net geraakt (zonder schade), dan gaat het langzamer
  const tik = setInterval(() => { h.geraaktStap = s.strijd.stapNr ? s.strijd.stapNr() : 1e9; }, 100);
  const voor = h.leven;
  await new Promise((r) => setTimeout(r, 4000));
  clearInterval(tik);
  return { max: h.levenMax, begin, naRust, voor, naGevecht: h.leven };
});
console.log(JSON.stringify(r));
check('held herstelt in rust', r.naRust > r.begin, JSON.stringify(r));
check('in een gevecht herstelt hij trager', (r.naGevecht - r.voor) < (r.naRust - r.begin), JSON.stringify(r));
check('nooit boven zijn maximum', r.naGevecht <= r.max);
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`heldherstel137: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
