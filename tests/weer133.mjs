// 0.133.1: Start over in level 9 zet het weer terug: storm, valken, sporen en het ijs.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8374;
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

await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
const voor = await p.evaluate(() => {
  const s = window.spel, K = s.kaart;
  s.staat.storm.zetVolgende(0);
  for (let i = 0; i < 40; i++) s.staat.storm.stap(0.5);   // midden in de storm
  let i0 = -1; for (let i = 0; i < K.ijs.length; i++) if (K.ijs[i]) { i0 = i; break; }
  let j = -1; for (let i = K.ijs.length - 1; i > 0; i--) if (K.ijs[i] && K.ijs[i - 1] && K.ijs[i + 1] && K.ijs[i - K.breedte] && K.ijs[i + K.breedte]) { j = i; break; }
  s.staat.ijs.breek({ x: j % K.breedte + 0.5, y: Math.floor(j / K.breedte) + 0.5, soort: -1 });
  s.staat.valken.herstel({ volgende: 3, gemeld: true });
  let n = 0; for (let i = 0; i < K.ijs.length; i++) n += K.ijs[i];
  return { blind: s.staat.storm.blind(), ijs: n, i0 };
});
check('storm is bezig', voor.blind, JSON.stringify(voor));
await p.evaluate(() => { const k = document.getElementById('knop-opnieuw'); k.click(); k.click(); });
await p.waitForTimeout(1200);
const na = await p.evaluate(() => {
  const s = window.spel, K = s.kaart;
  let n = 0; for (let i = 0; i < K.ijs.length; i++) n += K.ijs[i];
  return { sterkte: s.staat.storm.sterkte(), stand: s.staat.storm.stand(), valk: s.staat.valken.stand(), sporen: s.staat.sporen.aantal(), ijs: n };
});
check('storm weg na Start over', na.sterkte === 0, JSON.stringify(na.stand));
check('eerste storm weer na ongeveer 150 s', na.stand.volgende - na.stand.klok > 140, JSON.stringify(na.stand));
check('valken weer vanaf het begin', na.valk.volgende > 20 && !na.valk.gemeld, JSON.stringify(na.valk));
check('ijs weer heel', na.ijs > voor.ijs, `${voor.ijs} -> ${na.ijs}`);
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`weer133: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
