// 0.128.0: level 9, het bevroren meer rond het Valkennest. Soldaten lopen over het ijs, een ram en een
// belegeringstoren zakken erdoor (wak blijft open), rood blijft op de bruggen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8366;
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

const r1 = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, w = s.wegvinder, m = k.start[1], sp = k.start[0];
  if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla();
  let n = 0; for (let i = 0; i < k.ijs.length; i++) n += k.ijs[i];
  const vk = (t) => w.willekeurigVak(Math.random, sp, 12, t);
  const a = vk(1), c = vk(0);
  const rood = w.zoekPad(m.x - 14, m.y, a % B, Math.floor(a / B), 1);
  const speler = w.zoekPad(c % B, Math.floor(c / B), m.x - 19, m.y + 12, 0);
  const zet = (sl, x, y) => { const e = s.leger.geef(sl, y * B + x, 2); if (!e) return null; e.x = x + 0.5; e.y = y + 0.5; e.vorigeX = e.x; e.vorigeY = e.y; return e; };
  const ga = (e, x, y) => { if (!e) return; e.pad = w.zoekPad(Math.floor(e.x), Math.floor(e.y), x, y, 0); e.stap = 0; };
  const ram = zet('ram', m.x - 25, m.y + 17), tor = zet('toren', m.x - 27, m.y + 14), man = zet('ridder', m.x - 24, m.y + 18);
  window.__ijsTest = { ram, tor, man, ga, m };
  return { n, rood: rood && rood.filter((v) => k.ijs[v]).length, roodLen: rood && rood.length, speler: speler && speler.filter((v) => k.ijs[v]).length, ram: !!ram, tor: !!tor, man: !!man };
});
check('er is ijs', r1.n > 200, r1.n);
check('rood vindt een route', r1.roodLen > 0, r1.roodLen);
check('rood blijft van het ijs', r1.rood === 0, r1.rood);
check('jouw route mag over het ijs', r1.speler > 0, r1.speler);
check('tuig en soldaat geplaatst', r1.ram && r1.tor && r1.man);
await p.waitForTimeout(500);
await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); const { ram, tor, man, ga, m } = window.__ijsTest; ga(ram, m.x - 18, m.y + 12); ga(tor, m.x - 21, m.y + 9); ga(man, m.x - 16, m.y + 15); });
await p.waitForTimeout(12000);
const r2 = await p.evaluate(() => {
  const s = window.spel, k = s.kaart, B = k.breedte, { ram, tor, man } = window.__ijsTest;
  let n = 0; for (let i = 0; i < k.ijs.length; i++) n += k.ijs[i];
  const wakVrij = s.wegvinder.isVrij(Math.floor(ram.x), Math.floor(ram.y), 0);
  return { les: ['havenLes','visLes','handelLes','legerLes','bouwLes','heldenLes'].filter(n2=>s[n2]&&s[n2].actief()), pos: [ram.x, ram.y, man.x, man.y], uitslag: s.strijd.uitslag(), n, ram: ram.verdronken, tor: tor.verdronken, man: !man.dood, manOpIjs: !!k.ijs[Math.floor(man.y) * B + Math.floor(man.x)], wakVrij, inLeger: s.leger.lijst.includes(ram) };
});
check('ram verdronken', r2.ram === true);
check('toren verdronken', r2.tor === true);
check('ram uit het leger', !r2.inLeger);
check('soldaat leeft op het ijs', r2.man && r2.manOpIjs, JSON.stringify(r2));
check('wak is gemaakt', r2.n < r1.n, `${r1.n} -> ${r2.n}`);
check('wak is niet begaanbaar', !r2.wakVrij);
check('geen fouten', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`ijs128: ${ok} goed, ${fout} fouten`);
srv.kill(); await b.close();
process.exit(fout ? 1 : 0);
