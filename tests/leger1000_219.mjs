// 0.219.0: leger tot 1000 en geen Store-limiet van 2 of 4. Meet ook tijd per tick en fps met N soldaten.
// node tests/leger1000_219.mjs [aantal=1000]   (alleen meten, geen screenshots)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8419, N = Number(process.argv[2] || 1000);
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(e.message));
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(700);
const uit = await p.evaluate(async (N) => {
  const { leger, kaart, wegvinder, eenheden, strijd, regels, camera } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0], r = { N, legerMaxRegel: regels.legerMax, soorten: {} };
  for (const k of ['slinger', 'trommelaar', 'ijsmaagd', 'mortier', 'veldsmidse']) r.soorten[k] = leger.soorten[k] && leger.soorten[k].maxPerLeger;
  // vrije vakken rond de start verzamelen
  const vakken = [];
  for (let d = 2; d < 60 && vakken.length < N; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + dy;
    if (x > 0 && y > 0 && x < B - 1 && y < kaart.hoogte - 1 && wegvinder.isVrij(x, y, 0)) vakken.push(y * B + x);
  }
  const mix = ['zwaardvechter', 'boogschutter', 'slinger', 'trommelaar', 'ijsmaagd', 'speerwerper'].filter((k) => leger.soorten[k]);
  const lijst = [];
  for (let i = 0; i < Math.min(N, vakken.length); i++) lijst.push(leger.zetOp(mix[i % mix.length], vakken[i]));
  r.gezet = lijst.length; r.mix = mix;
  const stap = () => { eenheden.stap(0.05); leger.stap(); strijd.stap(); };
  const meet = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) stap(); return (performance.now() - t) / n; };
  r.tickStil = meet(40);
  leger.kies(lijst); const dx = Math.floor(s0.x) + 25, dy = Math.floor(s0.y) + 25;
  leger.stuur(Math.min(B - 3, dx), Math.min(kaart.hoogte - 3, dy));
  r.tickLopend = meet(60);
  let max = 0, som = 0; for (let i = 0; i < 100; i++) { const t = performance.now(); stap(); const d = performance.now() - t; max = Math.max(max, d); som += d; }
  r.tickLopend100 = som / 100; r.tickMax = max;
  // echte fps (render + sim) over 4 s, uitgezoomd en dichtbij
  const fps = (ms) => new Promise((ok) => { let f = 0; const t0 = performance.now(); const lus = () => { f++; if (performance.now() - t0 < ms) requestAnimationFrame(lus); else ok(f / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(lus); });
  r.fpsNu = await fps(4000);
  try { camera.zetZoom(0.6); } catch (e) {}
  r.fpsUitgezoomd = await fps(4000);
  // 12 vijanden tegelijk op ze af: gevecht
  r.legerNa = leger.lijst.length;
  return r;
}, N);
console.log(JSON.stringify(uit, null, 1));
check('maxPerLeger Store-troepen >= 1000', Object.values(uit.soorten).every((v) => v === undefined || v >= 1000), JSON.stringify(uit.soorten));
check('legerMax >= 1000', uit.legerMaxRegel >= 1000, String(uit.legerMaxRegel));
check(`${N} soldaten gezet`, uit.gezet >= N * 0.95, String(uit.gezet));
check('geen paginafouten', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
