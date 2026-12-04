// 0.149.0: op elke kaart kun je uitzoomen tot de hele kaart in beeld is; wind en regen blijven klinken.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8393;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 859, height: 396 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
for (let id = 0; id <= 10; id++) {
  await p.evaluate((id) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: id })); localStorage.setItem('burcht-banier.beeldGezien', String(id)); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, id);
  await p.reload(); await wacht(); await p.waitForTimeout(800);
  if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
  await p.waitForTimeout(500);
  await p.evaluate(() => { const c = window.spel.camera; for (let i = 0; i < 40; i++) c.zoomRond(100, 100, 0.8); });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(async () => {
    const { camera: c, kaart: k, geluid } = window.spel;
    const hoeken = [[0, 0], [k.breedte, 0], [0, k.hoogte], [k.breedte, k.hoogte]].map(([x, y]) => c.wereldNaarScherm((x - y) * 32, (x + y) * 16));
    let beelden = 0; const t = performance.now();
    await new Promise((ok) => { const f = () => { beelden++; if (performance.now() - t < 1000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    const s = geluid.stand();
    return { zoom: c.zoom, in: hoeken.every((h) => h.x >= -1 && h.x <= c.breedte + 1 && h.y >= -1 && h.y <= c.hoogte + 1), beelden, omgeving: s.omgeving, lus: s.lusVolume, muziek: s.muziek };
  });
  console.log('level', id, JSON.stringify(r));
  check(`level ${id}: hele kaart in beeld`, r.in, JSON.stringify(r));
  check(`level ${id}: muziek`, !!r.muziek, r.muziek);
  if (r.omgeving === 'amb_rain' || r.omgeving === 'amb_wind') check(`level ${id}: weer hoorbaar uitgezoomd`, r.lus > 0.15, r.lus);
  if ([0, 7, 9, 10].includes(id)) await p.screenshot({ path: `/tmp/overzicht${id}.png` });
}
check('geen paginafouten', !fouten.length, fouten.join(' | '));
console.log(`overzicht149: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
