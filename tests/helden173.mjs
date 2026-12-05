// 0.173.0: zoveel helden als je wilt, iedere held een keer.
// node tests/helden173.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8373;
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
await p.evaluate(() => { window.spel.ui.verbergVerhaal(); });
// De heldenzaal bouwen en aantikken: het paneel toont de vier helden
const zaal = await p.evaluate(() => {
  const { kaart, bouwer, bouwwerken, economie, wegvinder } = window.spel;
  const werk = bouwwerken.find ? bouwwerken.find((w) => w.sleutel === 'heldenzaal') : Object.values(bouwwerken).find((w) => w.sleutel === 'heldenzaal');
  economie.voorraad.planken += 100; economie.voorraad.steen += 100;
  const s = kaart.start[0];
  for (let d = 6; d < 13; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
    const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
    const vak = y * kaart.breedte + x;
    if (!bouwer.waaromNiet(x, y, werk)) {
      bouwer.plaats(werk, [{ x, y }]);
      if (kaart.object[vak] === 59) return { vak, x, y };
    }
  }
  return null;
});
check('heldenzaal geplaatst (object 59)', !!zaal, JSON.stringify(zaal));

// Heldenzaal aantikken: vier knoppen met portret en naam
await p.evaluate(() => { document.querySelectorAll('button').forEach((k) => { if (k.textContent.trim() === 'Close' && k.offsetWidth && !k.closest('#legerpaneel')) k.click(); }); window.spel.leger.kies([]); });
for (const [ox, oy] of [[0.5, 0.5], [0.5, 0.2], [0.3, 0.5], [0.5, 0.8]]) {
  const punt = await p.evaluate(async ([z, ox, oy]) => {
    const iso = await import('/js/iso.js');
    const s = window.spel;
    const w = iso.rasterNaarWereld(z.x + ox, z.y + oy);
    s.camera.kijkNaar(w.x, w.y);
    const sc = s.camera.wereldNaarScherm(w.x, w.y);
    const r = document.querySelector('canvas').getBoundingClientRect();
    return { x: r.left + sc.x, y: r.top + sc.y };
  }, [zaal, ox, oy]);
  await p.waitForTimeout(300);
  await p.touchscreen.tap(punt.x, punt.y);
  await p.waitForTimeout(600);
  if (await zichtbaar('.held-kaart')) break;
}
const koop = await p.evaluate((z) => {
  const { leger, economie } = window.spel;
  economie.voorraad.goud = 20000;
  const r = ['rutger', 'mechteld', 'lambrecht', 'brandt'].map((k) => leger.leidOp(k, z.vak));
  return { r, helden: leger.helden().map((e) => e.soldaat.sleutel), dubbel: leger.waaromNiet('rutger'), goud: economie.voorraad.goud };
}, zaal);
check('vier helden tegelijk', koop.helden.length === 4 && koop.r.every((x) => x === ''), JSON.stringify(koop));
check('dezelfde held niet twee keer', /already in your army/.test(koop.dubbel), koop.dubbel);
await p.waitForTimeout(600);
await p.screenshot({ path: '/home/claude/173-zaal.png' });
await p.evaluate(() => document.getElementById('leger-sluit').click());
await p.waitForTimeout(500);
await p.evaluate(() => { const { leger } = window.spel; leger.kies(leger.helden()); });
await p.waitForTimeout(1300);
const k1 = await p.evaluate(() => document.getElementById('knop-held').textContent);
await p.screenshot({ path: '/home/claude/173-knop.png' });
await p.click('#knop-held');
await p.waitForTimeout(1300);
const k2 = await p.evaluate(() => document.getElementById('knop-held').textContent);
check('abilityknop schuift door', /\n/.test(k1) && /\n/.test(k2) && k1 !== k2, `${k1} -> ${k2}`);
const dood = await p.evaluate(async () => {
  const { leger } = window.spel;
  for (const e of leger.helden().slice(0, 2)) e.dood = true;
  await new Promise((r) => setTimeout(r, 800));
  return { leeft: leger.helden().length, stand: leger.heldenStand() };
});
check('twee gevallen, ieder een eigen klok', dood.leeft === 2 && dood.stand.filter((h) => h.terug > 170).length === 2, JSON.stringify(dood));
await p.waitForTimeout(11000);   // het spel bewaart elke 10 s
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(1500);
if (await zichtbaar('#verhaalbeeld-verder')) await p.click('#verhaalbeeld-verder');
await p.waitForTimeout(500);
if (await zichtbaar('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(800);
const geladen = await p.evaluate(() => ({ leeft: window.spel.leger.helden().length, stand: window.spel.leger.heldenStand() }));
check('na herladen bewaard', geladen.leeft === 2 && geladen.stand.length === 4, JSON.stringify(geladen));
await p.evaluate(() => { window.spel.heldenLes && window.spel.heldenLes.sla(); window.spel.ui.verbergVerhaal(); });
await p.waitForTimeout(500);
await p.screenshot({ path: '/home/claude/173-herladen.png' });
const terug = await p.evaluate(async () => {
  const { leger } = window.spel;
  leger.zetHeldStand(leger.heldenStand().map((h) => ({ sleutel: h.sleutel, terug: h.terug ? 1 : 0 })));
  await new Promise((r) => setTimeout(r, 6000));
  window.__na = { stand: leger.heldenStand(), tijd: window.spel.strijd.stand().klok };
  return leger.helden().length;
});
check('beide terug', terug === 4, `${terug} ${JSON.stringify(await p.evaluate(() => window.__na))}`);
const oud = await p.evaluate(() => { const { leger } = window.spel; leger.herstel(); leger.zetHeldStand({ sleutel: 'brandt', terug: 50 }); return leger.heldenStand(); });
check('oud bewaard potje (een held) laadt', oud.length === 1 && oud[0].sleutel === 'brandt', JSON.stringify(oud));
check('geen paginafouten', !fouten.length, fouten.join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
