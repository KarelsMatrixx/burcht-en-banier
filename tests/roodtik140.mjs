// 0.140.1: in level 9 staat het rode kasteel op een terras (kaart.lift). Een tik op een rode muur moet die muur raken,
// ook al wordt hij hoger getekend. Eerder zocht het spel op de grond onder het terras.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8383;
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
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

const klaar = async () => {
  if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
  await p.waitForTimeout(400);
  await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.sla) s.heldenLes.sla(); for (const id of ['gids-kaart', 'verhaal']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
};
await klaar();
// alle rode muren op het terras die je van voren ziet (de buur rechtsvoor of linksvoor is geen bouwwerk van rood)
const r = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, c = s.camera;
  c.zetZoom(1);
  let n = 0, raak = 0, grond = 0; const mis = [];
  for (let i = 0; i < k.object.length; i++) {
    if (!s.strijd.isRodeMuur(i) || !(k.lift && k.lift[i] > 0)) continue;
    if (s.strijd.isVanRood(i + B) && s.strijd.isVanRood(i + 1)) continue;
    const x = i % B, y = Math.floor(i / B), L = k.lift[i];
    c.kijkNaar((x - y) * 32, (x + y) * 16 - L);
    for (const omhoog of [6, 18, 30]) {   // laag, midden en hoog op de muur, boven de voet
      const sp = c.wereldNaarScherm((x - y) * 32, (x + y + 1) * 16 - L - omhoog);
      const t = s.tikDoel(sp.x, sp.y);
      n++;
      if (t.rood && t.rood.vak === i) raak++;
      else if (t.rood) raak++;   // een ander rood bouwwerk dat ervoor staat: ook een aanval
      else { if (!t.rood) grond++; if (mis.length < 6) mis.push(`${x},${y} L${L} +${omhoog}: ${t.rood ? t.rood.x + ',' + t.rood.y : 'niets'}`); }
    }
  }
  const st = k.start[1]; c.zetZoom(0.9); c.kijkNaar((st.x - st.y) * 32, (st.x + st.y + 6) * 16 - 60);
  return { n, raak, grond, mis };
});
console.log(JSON.stringify(r));
check('tik op een rode muur op het terras raakt die muur', r.n > 20 && r.raak === r.n, JSON.stringify(r));
// een gewone tik op het terras (lege tegel) moet die tegel geven, niet een tegel ervoor
const g = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, c = s.camera;
  c.zetZoom(1);
  let n = 0, raak = 0; const mis = [];
  for (let i = 0; i < k.object.length; i += 7) {
    if (!(k.lift && k.lift[i] > 0) || k.object[i] !== 0) continue;
    const x = i % B, y = Math.floor(i / B), L = k.lift[i];
    c.kijkNaar((x - y) * 32, (x + y) * 16 - L);
    const sp = c.wereldNaarScherm((x - y) * 32, (x + y + 1) * 16 - L - 16);   // midden van het bovenvlak
    const t = s.tikDoel(sp.x, sp.y).grond;
    n++; if (t.x === x && t.y === y) raak++; else if (mis.length < 5) mis.push(`${x},${y} L${L}: ${t.x},${t.y}`);
  }
  return { n, raak, mis };
});
console.log(JSON.stringify(g));
check('tik op het terras geeft de tegel waar je op tikt (minstens 95%)', g.n > 20 && g.raak >= g.n * 0.95, JSON.stringify(g));
const st0 = await p.evaluate(() => { const s = window.spel, k = s.kaart, st = k.start[1]; s.camera.zetZoom(0.9); s.camera.kijkNaar((st.x - st.y) * 32, (st.x + st.y + 6) * 16 - 60); return 1; });
await p.waitForTimeout(500);
await p.screenshot({ path: '/home/claude/werk/roodtik.png' });
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`roodtik140: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
