// 0.180.0: de gebouwtjes die bij het begin van een level al rond je burcht staan (hutten, huizen, tenten...) kun je slopen.
// node tests/sloopdecor180.mjs   (iPhone liggend, 844x390)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';

const POORT = 8458;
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
  await tikOp(`#bouw-knoppen [data-sleutel="${sleutel}"]`);
}
// Decor op de kaart: [{x, y, soort}] van het gevraagde object rond jouw burcht
const zoek = (naam) => p.evaluate(async (naam) => {
  const { OBJECT } = await import('/js/kaart.js');
  const { kaart } = window.spel; const B = kaart.breedte; const s = kaart.start[0]; const uit = [];
  for (let i = 0; i < kaart.object.length; i++) {
    if (kaart.object[i] !== OBJECT[naam]) continue;
    const x = i % B, y = Math.floor(i / B);
    uit.push({ x, y, eigenaar: kaart.eigenaar[i], d: Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) });
  }
  return uit.sort((a, b) => a.d - b.d);
}, naam);
const objectOp = (pl) => p.evaluate(({ x, y }) => window.spel.kaart.object[y * window.spel.kaart.breedte + x], pl);

await startLevel(2, [0, 1]);
check('geen fouten bij start', fouten.length === 0, fouten.join(' | '));
const hutten = (await zoek('HUT')).filter((h) => h.eigenaar === 0);
const hut = hutten[0];
check('hut rond je burcht', hut && hut.d <= 14, JSON.stringify(hut));
check('magSlopen hut', await p.evaluate(({ x, y }) => window.spel.bouwer.magSlopen(x, y), hut));
const burcht = (await zoek('BURCHT'))[0];
check('burcht niet te slopen', !(await p.evaluate(({ x, y }) => window.spel.bouwer.magSlopen(x, y), burcht)));
const banier = (await zoek('BANIER_BLAUW'))[0];
check('banier niet te slopen', !(await p.evaluate(({ x, y }) => window.spel.bouwer.magSlopen(x, y), banier)));
const boom = (await zoek('BOOM'))[0];
check('boom niet te slopen', !(await p.evaluate(({ x, y }) => window.spel.bouwer.magSlopen(x, y), boom)));
const roodHut = (await zoek('HUT')).filter((h) => h.eigenaar === 0).slice(-1)[0];
check('hut bij rood niet te slopen', !(await p.evaluate(({ x, y }) => window.spel.bouwer.magSlopen(x, y), roodHut)), JSON.stringify(roodHut));

// Via de bouwbalk, zoals Karel het doet
const voor = await p.evaluate(() => ({ ...window.spel.economie.voorraad }));
await kies('sloop');
await tikTegel(hut);
const hint = await p.evaluate(() => document.getElementById('bouwhint').textContent);
check('hint: opruimen', /clear this away/.test(hint), hint);
check('bevestigknop aan', await p.evaluate(() => !document.getElementById('knop-bevestig').disabled));
await p.screenshot({ path: '/home/claude/shots/sloopdecor180_voor.png' });
await tikOp((await zichtbaar('#knop-bevestig')) ? '#knop-bevestig' : '#knop-hamer');   // de hamer rechtsonder bevestigt
check('hut weg', (await objectOp(hut)) === 0, String(await objectOp(hut)));
const na = await p.evaluate(() => ({ ...window.spel.economie.voorraad }));
check('niets terug', JSON.stringify(voor) === JSON.stringify(na), JSON.stringify([voor, na]));
await p.screenshot({ path: '/home/claude/shots/sloopdecor180_na.png' });
// Burcht aantikken: niet mogelijk
await tikTegel(burcht);
const hint2 = await p.evaluate(() => document.getElementById('bouwhint').textContent);
check('burcht: kan niet', /cannot demolish/.test(hint2), hint2);
check('bevestigknop uit bij burcht', await p.evaluate(() => document.getElementById('knop-bevestig').disabled));

// Op de vrijgekomen plek bouwen en herladen: de hut blijft weg en je woning staat er weer
const gebouwd = await p.evaluate(({ x, y }) => { const s = window.spel; s.economie.voorraad.planken += 50; return s.bouwer.plaats(s.bouwwerken.woning, [{ x, y }]); }, hut);
check('woning op de plek van de hut', gebouwd === 1);
await p.waitForTimeout(300);
await startLevel(2, [0, 1], false);
check('na herladen: woning staat', (await p.evaluate(({ x, y }) => window.spel.kaart.eigenaar[y * window.spel.kaart.breedte + x], hut)) === 1);
const tent = (await zoek('TENT')).filter((h) => h.eigenaar === 0)[0];
await p.evaluate(({ x, y }) => window.spel.bouwer.sloop(x, y), tent);
await p.waitForTimeout(300);
await startLevel(2, [0, 1], false);
check('na herladen: tent blijft weg', (await objectOp(tent)) === 0, String(await objectOp(tent)));
// Start over: het decor komt terug
await p.evaluate(() => window.spel.bouwer.sloopAlles());
check('Start over: tent terug', (await objectOp(tent)) !== 0);
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`sloopdecor180: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
