// 0.128.1: level 9, de sneeuwstorm. In de storm zie je rood alleen bij je eigen mannen en rond je zieners;
// wat je niet ziet, kun je niet aantikken. Valt de valkentoren, dan is ook rood blind.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8367;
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

const a = await p.evaluate(() => {
  const s = window.spel, k = s.kaart;
  if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla();
  const bijStart = s.leger.soldaten().filter((e) => e.soldaat.sleutel === 'ziener').length;
  // 0.137.2: je krijgt in level 9 geen zieners meer; voor de proef zetten we er zelf twee neer.
  const st = k.start[0]; s.leger.geef('ziener', st.y * k.breedte + st.x); s.leger.geef('ziener', st.y * k.breedte + st.x);
  const zieners = s.leger.soldaten().filter((e) => e.soldaat.sleutel === 'ziener');
  // Eén ziener op het ijs, vlak bij het fort; de andere blijft thuis.
  const z = zieners[0];
  z.x = 44.5; z.y = 27.5; z.vorigeX = z.x; z.vorigeY = z.y; z.pad = null;
  window.__z = z;
  s.staat.storm.zetVolgende(0.1);
  return { storm: !!s.staat.storm, bijStart, zieners: zieners.length, valk: k.object.indexOf(60), sterkte: s.staat.storm.sterkte() };
});
check('level 9 heeft een storm', a.storm);
check('geen zieners bij de start van level 9', a.bijStart === 0, a.bijStart);
check('twee proefzieners', a.zieners === 2, a.zieners);
check('er staat een valkentoren', a.valk >= 0);
check('nog geen storm', a.sterkte === 0, a.sterkte);
await p.waitForTimeout(9000);
const b1 = await p.evaluate(() => {
  const s = window.spel, z = window.__z;
  const rood = s.eenheden.lijst.filter((e) => e.team === 1 && !e.dood);
  const bijZiener = rood.filter((e) => Math.hypot(e.x - z.x, e.y - z.y) <= 9);
  const ver = rood.filter((e) => Math.hypot(e.x - z.x, e.y - z.y) > 11 && s.leger.lijst.every((a) => Math.hypot(a.x - e.x, a.y - e.y) > 4));
  // Aantikken van een verborgen man: niets
  const v = ver[0];
  const HB = 32, HH = 16;
  const tik = v ? s.strijd.vindVijand((v.x - v.y) * HB, (v.x + v.y) * HH - 16) : null;
  return { blind: s.staat.storm.blind(), bijZiener: bijZiener.length, bijZienerZicht: bijZiener.filter((e) => !e.stormVerborgen).length, ver: ver.length, verVerborgen: ver.filter((e) => e.stormVerborgen).length, tik: tik === v && !!v, eigenVerborgen: s.leger.lijst.filter((e) => e.stormVerborgen).length };
});
check('storm is er', b1.blind);
check('rood ver weg is verborgen', b1.ver > 0 && b1.verVerborgen === b1.ver, JSON.stringify(b1));
check('de ziener ziet door de storm', b1.bijZiener === 0 || b1.bijZienerZicht === b1.bijZiener, JSON.stringify(b1));
check('een verborgen man is niet aan te tikken', !b1.tik, JSON.stringify(b1));
check('met de valken ziet rood jou wel', b1.eigenVerborgen === 0, JSON.stringify(b1));
// De valkentoren valt (gesimuleerd): nu is rood ook blind
const b2 = await p.evaluate(async () => {
  const s = window.spel, v = s.kaart.object.indexOf(60);
  s.kaart.object[v] = 0;
  await new Promise((r) => setTimeout(r, 1500));
  return { eigenVerborgen: s.leger.lijst.filter((e) => e.stormVerborgen).length, eigen: s.leger.lijst.length };
});
check('zonder valken is rood blind', b2.eigenVerborgen > 0, JSON.stringify(b2));
// 0.137.2: geen zieners meer in level 9, dus ook geen meldingen over zieners
const b3 = await p.evaluate(async () => {
  const z = window.__z; z.leven = 0; z.dood = true;
  await new Promise((r) => setTimeout(r, 1200));
  return [...document.querySelectorAll('*')].some((el) => el.children.length === 0 && /seer/i.test(el.textContent));
});
check('geen melding meer over zieners', !b3);
check('geen fouten', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`storm128: ${ok} goed, ${fout} fouten`);
srv.kill(); await b.close();
process.exit(fout ? 1 : 0);
