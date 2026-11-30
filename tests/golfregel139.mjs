// 0.139.0: in elk level telt de klok naar de volgende aanval pas als de laatste man van de vorige aanval dood is.
// node tests/golfregel139.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8339;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
async function startLevel(n) {
  const klaar = Array.from({ length: n }, (_, i) => i);
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  await p.evaluate(([m, k]) => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('tipGesloten', '1'); }, [n, klaar]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForFunction(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, null, { timeout: 20000 });
  if (await zichtbaar('#verhaalbeeld-verder')) await p.click('#verhaalbeeld-verder');
  await p.waitForTimeout(500);
  if (await zichtbaar('#missie-begin')) await p.click('#missie-begin');
  await p.waitForTimeout(800);
  await p.evaluate(() => {
    const s = window.spel;
    for (const les of [s.heldenLes, s.bouwLes, s.legerLes, s.havenLes, s.visLes, s.handelLes]) if (les && les.sla) les.sla();
  });
}
// Stuur een aanval van 3 ridders, kijk of de klok stilstaat, dood ze, kijk of hij weer loopt.
async function meet(leesKlok) {
  return p.evaluate(async (lees) => {
    const s = window.spel;
    const klok = new Function('s', `return (${lees})(s);`);
    const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
    s.strijd.stuurLeger({ ridder: 3 }, true);
    await wacht(300);
    const mannen = s.strijd.golfMannen().length;
    const k0 = klok(s);
    await wacht(3000);
    const k1 = klok(s);
    const bezig = s.strijd.stand().golfBezig;
    for (const e of s.strijd.golfMannen()) { e.leven = 0; e.dood = true; }
    await wacht(1500);
    const k2 = klok(s);
    await wacht(3000);
    const k3 = klok(s);
    return { mannen, k0, k1, bezig, k2, k3, over: s.strijd.golfOver() };
  }, leesKlok.toString());
}

// Level 1: de rode heer (rood.js), klok = seconden tot hij weer mag
await startLevel(1);
let r = await meet((s) => s.strijd.stand().heer.wacht);
console.log('level 1', JSON.stringify(r));
check('level 1: de aanval telt 3 mannen', r.mannen === 3, JSON.stringify(r));
check('level 1: klok staat stil tijdens de aanval', r.k1 === r.k0 && r.bezig === 3, JSON.stringify(r));
check('level 1: klok loopt weer als de laatste man dood is', r.over && r.k3 < r.k2, JSON.stringify(r));

// Level 7 (Greyford): het aanvalsrooster
await startLevel(7);
r = await meet((s) => s.strijd.stand().heer.rooster.volgende);
console.log('level 7', JSON.stringify(r));
check('level 7: roosterklok staat stil tijdens de aanval', r.k1 === r.k0, JSON.stringify(r));
check('level 7: roosterklok loopt weer daarna', r.k3 < r.k2, JSON.stringify(r));

// Level 4 (The Fen): de golven op de hut
await startLevel(4);
const fen = await p.evaluate(async () => {
  const s = window.spel, d = s.doel;
  const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
  d.zetTijd(239.5);
  await wacht(1500);
  const golven = d.stand().golven;
  const bezig = d.golfBezig();
  const klokTekst = document.getElementById('aanvalklok-label').textContent;
  const t0 = d.stand().tijd;
  d.zetTijd(t0 + 200);   // ver voorbij het oude moment van golf 2 (360): toch geen nieuwe golf zolang er mannen leven
  await wacht(1500);
  const golvenNa = d.stand().golven;
  for (const e of s.strijd.golfMannen()) { e.leven = 0; e.dood = true; }
  await wacht(1500);
  const st = d.stand();
  return { golven, bezig, klokTekst, golvenNa, volgende: st.volgende, tijd: st.tijd, nog: d.volgende() };
});
console.log('level 4', JSON.stringify(fen));
check('level 4: golf 1 kwam', fen.golven === 1 && fen.bezig, JSON.stringify(fen));
check('level 4: de klok toont de raiders die nog over zijn', fen.klokTekst === 'Raiders', fen.klokTekst);
check('level 4: geen nieuwe golf zolang er mannen leven', fen.golvenNa === 1);
check('level 4: na de laatste man 60 s tot de volgende', fen.volgende !== null && fen.nog > 55 && fen.nog <= 60, JSON.stringify(fen));

// Level 6 (Giant's Spine): de golven bij de loodsen
await startLevel(6);
const reus = await p.evaluate(async () => {
  const s = window.spel, d = s.doel;
  const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
  d.zetTijd(1000);
  await wacht(1500);
  const golven = d.stand().golven;
  const volgende = d.stand().volgende;
  d.zetTijd(5000);
  await wacht(1500);
  const golvenNa = d.stand().golven;
  for (const e of s.strijd.golfMannen()) { e.leven = 0; e.dood = true; }
  await wacht(1500);
  return { golven, volgende, golvenNa, volgendeNa: d.stand().volgende, tijd: d.stand().tijd };
});
console.log('level 6', JSON.stringify(reus));
check('level 6: golf 1 kwam en de klok wacht', reus.golven === 1 && reus.volgende === -1, JSON.stringify(reus));
check('level 6: geen nieuwe golf zolang er mannen leven', reus.golvenNa === 1);
check('level 6: na de laatste man loopt de klok', reus.volgendeNa > reus.tijd, JSON.stringify(reus));

check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`golfregel139: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
