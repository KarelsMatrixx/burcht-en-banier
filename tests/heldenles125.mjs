// 0.125.0: heldenles in level 9 (Mourngate). Volgorde 0.127.0: eerst de heldenzaal, dan Rutger kopen (gratis), dan Berserker.
// node tests/heldenles125.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';

const POORT = 8351;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0;
let fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
const p = await ctx.newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
const tikOp = async (sel) => { const r = await p.evaluate((s) => { const q = document.querySelector(s).getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel); await p.touchscreen.tap(r.x, r.y); await p.waitForTimeout(350); };
const wachtTot = async (fn, ms = 8000, arg) => { try { await p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };

async function startLevel(n, klaar) {
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  await p.evaluate(([m, k]) => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [n, klaar]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd);
  await wachtTot(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, 20000);
  if (await zichtbaar('#verhaalbeeld-verder')) await tikOp('#verhaalbeeld-verder');
  await wachtTot(() => document.getElementById('verhaalbeeld').hidden, 5000);
  await p.waitForTimeout(400);
  if (await zichtbaar('#missie-begin')) await tikOp('#missie-begin');
  await p.waitForTimeout(500);
  // eventuele berichten van de heer wegtikken
  for (let k = 0; k < 4; k++) { if (await zichtbaar('#verhaal')) { await p.evaluate(() => window.spel.ui.verbergVerhaal()); await p.waitForTimeout(250); } }
}



const kaartOpen = () => wachtTot(() => { const k = document.getElementById('gids-kaart'); return k && !k.hidden; }, 8000);
const kijk = async (pl) => { await p.evaluate(({ x, y }) => { const c = window.spel.camera; c.kijkNaar((x + 0.5 - (y + 0.5)) * 32, (x + 0.5 + y + 0.5) * 16); }, pl); await p.waitForTimeout(500); };
async function kies(sleutel) {
  if (await zichtbaar('#tip-sluit')) await tikOp('#tip-sluit');
  if (!(await zichtbaar('#bouw-knoppen'))) await tikOp('#knop-hamer');
  const groep = await p.evaluate((s) => { const k = document.querySelector(`#bouw-knoppen [data-sleutel="${s}"]`); return k && k.dataset.groep; }, sleutel);
  if (!(await zichtbaar(`#bouw-knoppen [data-sleutel="${sleutel}"]`)) && groep) await tikOp(`#bouw-knoppen [data-open="${groep}"]`);
  await tikOp(`#bouw-knoppen [data-sleutel="${sleutel}"]`);
}
const zin = () => p.evaluate(() => document.getElementById('gids-zin').textContent);
const fase = () => p.evaluate(() => window.spel.heldenLes && window.spel.heldenLes.fase());

await startLevel(9, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
check('kaartje 1 van Bartholt', await kaartOpen());
const k1 = await p.evaluate(() => document.getElementById('gids-kaart').textContent);
check('kaartje: eerst een heldenzaal', /Hall of Heroes/.test(k1), k1.slice(0, 80));
check('geen held bij de start', await p.evaluate(() => !window.spel.leger.held() && !window.spel.leger.heldenStand().length));
const voor = await p.evaluate(() => ({ ...window.spel.economie.voorraad }));
await tikOp('#gids-kaart button');
await p.waitForTimeout(1200);
check('fase zaal', (await fase()) === 'zaal', await fase());
const zaal = await p.evaluate(() => window.spel.heldenLes.zaal());
await kies('heldenzaal');
await kijk(zaal);
await tikOp('#gids-plek');
await tikOp('#knop-hamer');
await p.waitForTimeout(700);
check('zaal gebouwd, fase tikzaal', (await fase()) === 'tikzaal', await fase());
const na = await p.evaluate(() => ({ ...window.spel.economie.voorraad }));
check('zaal kostte de speler niets', na.planken === voor.planken && na.steen === voor.steen, JSON.stringify([voor.planken, na.planken, voor.steen, na.steen]));
await kijk(zaal);
await tikOp('#gids-plek');
await p.waitForTimeout(700);
check('heldenpaneel open, fase koop', (await zichtbaar('.held-kaart')) && (await fase()) === 'koop', await fase());
check('gids: Buy', /Buy/.test(await zin()), await zin());
const koopTekst = await p.evaluate(() => document.getElementById('held-koop').textContent);
check('Buy Rutger gratis', /Buy Rutger · free/.test(koopTekst), koopTekst);
await p.screenshot({ path: '/home/claude/les1.png' });
// een andere held mag nog niet
await tikOp('.held-kaart[data-held="mechteld"]');
await tikOp('#held-koop');
check('Mechteld geweigerd in de les', await p.evaluate(() => !window.spel.leger.held()));
await tikOp('.held-kaart[data-held="rutger"]');
const goud0 = await p.evaluate(() => window.spel.economie.voorraad.goud);
await tikOp('#held-koop');
await p.waitForTimeout(500);
const gekocht = await p.evaluate(() => { const h = window.spel.leger.held(); return h && h.soldaat.sleutel; });
check('Rutger gekocht', gekocht === 'rutger', gekocht);
check('Rutger kostte niets', (await p.evaluate(() => window.spel.economie.voorraad.goud)) === goud0);
check('kaartje: Rutger staat klaar', await kaartOpen());
await tikOp('#gids-kaart button');
await p.waitForTimeout(1400);
check('fase kies', (await fase()) === 'kies', await fase());
await p.evaluate(() => { const r = window.spel.leger.held(); const c = window.spel.camera; c.kijkNaar((r.x - r.y) * 32, (r.x + r.y) * 16); });
await p.waitForTimeout(500);
const rp = await p.evaluate(async () => { const r = window.spel.leger.held(); const c = window.spel.camera; const sc = c.wereldNaarScherm((r.x - r.y) * 32, (r.x + r.y) * 16 - 14); const q = document.querySelector('canvas').getBoundingClientRect(); return { x: q.left + sc.x, y: q.top + sc.y }; });
await p.touchscreen.tap(rp.x, rp.y);
await p.waitForTimeout(700);
check('Rutger gekozen, fase ability', (await fase()) === 'ability', await fase());
check('abilityknop Berserker zichtbaar', await zichtbaar('#knop-held'), await p.evaluate(() => document.getElementById('knop-held').textContent));
await p.screenshot({ path: '/home/claude/les2.png' });
await tikOp('#knop-held');
check('slotkaartje', await kaartOpen());
const kSlot = await p.evaluate(() => document.getElementById('gids-kaart').textContent);
check('slotkaartje: drie minuten, een per spel', /three minutes/.test(kSlot) && /only one/.test(kSlot), kSlot.slice(0, 120));
check('Berserker gebruikt', await p.evaluate(() => window.spel.strijd.heldStand(window.spel.leger.held()).wacht > 0));
await p.screenshot({ path: '/home/claude/les3.png' });
await tikOp('#gids-kaart button');
await p.waitForTimeout(500);
check('les klaar', (await fase()) === 'klaar', await fase());
const bewaard = await (async () => { await p.waitForTimeout(500); return p.evaluate(() => { const s = Object.keys(localStorage).map((k) => localStorage.getItem(k)).find((v) => v && v.includes('"heldenLes"')); return s ? /"heldenLes":true/.test(s) : null; }); })();
check('les gedaan wordt bewaard', bewaard === true, bewaard);
check('geen paginafouten', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
