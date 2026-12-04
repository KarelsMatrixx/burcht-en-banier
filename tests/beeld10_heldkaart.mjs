// 0.125.0: de heldenzaal (Hall of Heroes) met vier helden en hun abilities.
// 0.127.0: geen gratis held bij de start; een held per spel; gesneuveld = na 3 minuten terug.
// node tests/helden125.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8326;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' })).newPage();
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

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1,2,3,4,5,6,7,8,9,10] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal' })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(1500);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) if (await zichtbaar(sel)) await p.click(sel);
await p.waitForTimeout(800);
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
const paneel = await p.evaluate(() => [...document.querySelectorAll('#leger-opleiden .held-kaart')].map((k) => ({ naam: k.querySelector('.held-naam').textContent, portret: k.querySelector('.held-portret').naturalWidth, figuur: k.querySelector('.held-figuur') ? k.querySelector('.held-figuur').naturalWidth : 0, kost: k.querySelector('small').textContent })));

const namen = await p.evaluate(() => [...document.querySelectorAll('#leger-opleiden .held-kaart')].map((k) => k.dataset.held));
console.log('kaarten', namen.join());
for (const n of ['beul', 'ravenmagier']) { if (namen.includes(n)) { await p.click(`.held-kaart[data-held="${n}"]`); await p.waitForTimeout(400); await p.screenshot({ path: `/home/claude/shots/heldkaart_${n}.png` }); } }
await b.close(); srv.kill();
