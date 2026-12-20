// 0.229.0: tik op Place (hamer) zonder genoeg resources geeft een melding met de reden.
// node tests/tekort229.mjs   (iPhone liggend, 844x390)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';

const POORT = 8461;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0;
let fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: 2 });
const p = await ctx.newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
const tikOp = async (sel) => { const r = await p.evaluate((s) => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel); await p.touchscreen.tap(r.x, r.y); await p.waitForTimeout(350); };
const wachtTot = async (fn, ms = 8000, arg) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };

async function startLevel(n, klaar, wis = true) {
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  if (wis) await p.evaluate(([m, k]) => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [n, klaar]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd);
  await wachtTot(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, 20000);
  if (await zichtbaar('#verhaalbeeld-verder')) await tikOp('#verhaalbeeld-verder');
  await wachtTot(() => document.getElementById('verhaalbeeld').hidden, 5000);
  await p.waitForTimeout(400);
  if (await zichtbaar('#missie-begin')) await tikOp('#missie-begin');
  await p.waitForTimeout(500);
  await p.evaluate(() => { const s = window.spel; for (const les of [s.handelLes, s.bouwLes, s.heldenLes, s.legerLes, s.havenLes, s.visLes]) if (les && les.sla) les.sla(); });
  for (let k = 0; k < 4; k++) { if (await zichtbaar('#verhaal')) { await p.evaluate(() => window.spel.ui.verbergVerhaal()); await p.waitForTimeout(250); } }
  if (await zichtbaar('#tip-sluit')) await tikOp('#tip-sluit');
}
const kijk = async (pl) => { await p.evaluate(({ x, y }) => { const c = window.spel.camera; c.kijkNaar((x + 0.5 - (y + 0.5)) * 32, (x + 0.5 + y + 0.5) * 16); }, pl); await p.waitForTimeout(500); };
const tikTegel = async (pl) => {
  await kijk(pl);
  const r = await p.evaluate(({ x, y }) => window.spel.camera.wereldNaarScherm((x + 0.5 - (y + 0.5)) * 32, (x + 0.5 + y + 0.5) * 16), pl);
  await p.touchscreen.tap(r.x, r.y); await p.waitForTimeout(400);
};
async function kies(sleutel) {
  if (!(await zichtbaar('#bouw-knoppen'))) await tikOp('#knop-hamer');
  await p.evaluate((k) => document.querySelector(`#bouw-knoppen [data-sleutel="${k}"]`).click(), sleutel);   // knop zit in een dichte groep
  await p.waitForTimeout(200);
}

await startLevel(2, [0, 1]);
const sleutel = await p.evaluate(() => Object.keys(window.spel.bouwwerken).find((k) => document.querySelector(`#bouw-knoppen [data-sleutel="${k}"]`) && !window.spel.bouwwerken[k].lijn && !window.spel.bouwwerken[k].inMuur && window.spel.bouwwerken[k].kosten));
check('een bouwwerk gevonden', !!sleutel, sleutel);
const plek = await p.evaluate((k) => { const { kaart, bouwer, bouwwerken } = window.spel; const s = kaart.start[0]; for (let d = 2; d < 14; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { if (!bouwer.waaromNiet(s.x + dx, s.y + dy, bouwwerken[k])) return { x: s.x + dx, y: s.y + dy }; } return null; }, sleutel);
check('vrije plek', !!plek, JSON.stringify(plek));
const melding = () => p.evaluate(() => [...document.querySelectorAll('#meldingen .melding')].map((m) => m.textContent));
// Eerst genoeg: Place werkt en er komt geen tekortmelding
await p.evaluate(() => { for (const k of Object.keys(window.spel.economie.voorraad)) window.spel.economie.voorraad[k] = 500; });
await kies(sleutel); await tikTegel(plek);
check('hamer gloeit bij genoeg', await p.evaluate(() => document.getElementById('knop-hamer').classList.contains('plaats')));
// Nu te weinig
await p.evaluate(() => { for (const k of Object.keys(window.spel.economie.voorraad)) window.spel.economie.voorraad[k] = 0; });
await kies(sleutel); await tikTegel(plek);
check('hamer gloeit niet', await p.evaluate(() => !document.getElementById('knop-hamer').classList.contains('plaats')));
await p.evaluate(() => { document.getElementById('meldingen').textContent = ''; });
await tikOp('#knop-hamer'); await p.waitForTimeout(300);
const m = await melding();
check('melding in beeld met reden', m.length === 1 && /Cannot place/.test(m[0]) && /short/.test(m[0]) && /\d+ \w+/.test(m[0]), JSON.stringify(m));
check('bouwen blijft actief', await p.evaluate(() => !!window.spel.bouw.sleutel));
await p.screenshot({ path: '/home/claude/shots/tekort229.png' });
// Zonder gekozen plek: geen tekortmelding, hamer sluit zoals vroeger
await kies(sleutel);
await p.evaluate(() => { document.getElementById('meldingen').textContent = ''; });
await tikOp('#knop-hamer'); await p.waitForTimeout(300);
check('zonder plek geen melding', (await melding()).length === 0);
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
