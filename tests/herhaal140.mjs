// 0.140.0: knop Repeat in het havenbord. Het schip bestelt dezelfde order opnieuw zodra het terug is.
// node tests/herhaal140.mjs
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';

const POORT = 8340;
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

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 8 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); sessionStorage.setItem('burcht-banier.tipGesloten', '1'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd);
await wachtTot(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, 20000);
if (await zichtbaar('#verhaalbeeld-verder')) await tikOp('#verhaalbeeld-verder');
await wachtTot(() => document.getElementById('verhaalbeeld').hidden, 5000);
await p.waitForTimeout(400);
if (await zichtbaar('#missie-begin')) await tikOp('#missie-begin');
await p.waitForTimeout(500);
for (let k = 0; k < 4; k++) { if (await zichtbaar('#verhaal')) { await p.evaluate(() => window.spel.ui.verbergVerhaal()); await p.waitForTimeout(250); } }
await p.evaluate(() => { const s = window.spel; s.heldenLes && s.heldenLes.sla(); s.havenLes && s.havenLes.sla(); s.visLes && s.visLes.sla(); });
await p.waitForTimeout(300);

// Een eigen haven neerzetten aan het water bij de burcht
const vak = await p.evaluate(() => {
  const s = window.spel; const K = s.kaart; const B = K.breedte; const st = K.start[0];
  s.economie.lever('hout', 60); s.economie.lever('planken', 30);
  for (let r = 2; r < 16; r++) for (let y = st.y - r; y <= st.y + r; y++) for (let x = st.x - r; x <= st.x + r; x++) {
    if (x < 1 || y < 1 || x >= B - 1 || y >= K.hoogte - 1) continue;
    const i = y * B + x;
    if (K.grond[i] === 3 || K.object[i]) continue;
    const water = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => K.grond[(y + dy) * B + x + dx] === 3);
    if (!water) continue;
    if (!s.bouwer.plaats(s.bouwwerken.haven, [{ x, y }])) continue;
    s.haven.zoek();
    if (s.haven.havens().some((h) => h.vak === i)) return i;
  }
  return -1;
});
check('eigen haven staat', vak >= 0, String(vak));
await p.evaluate(() => { const e = window.spel.economie; e.lever('goud', 500 - e.voorraad.goud); e.neem('hout', e.voorraad.hout); });

// 1. Repeat aan terwijl het schip aan de kade ligt, dan kopen
const r1 = await p.evaluate((vak) => {
  const s = window.spel; const e = s.economie;
  s.haven.bestel(vak, 'koop', 'hout', 1);
  const o = s.haven.info(vak).order;
  s.haven.zetHerhaal(vak, o);
  const g0 = e.voorraad.goud;
  s.haven.stap(121);   // terug: lossen en meteen weer weg
  const na = s.haven.info(vak);
  return { hout: e.voorraad.hout, goudWeg: g0 - e.voorraad.goud, order: na.order, herhaal: na.herhaal };
}, vak);
check('schip terug: hout gelost', r1.hout === 10, JSON.stringify(r1));
check('herhaling: schip meteen weer weg met dezelfde order', r1.order && r1.order.soort === 'koop' && r1.order.naam === 'hout' && r1.order.tijd > 100, JSON.stringify(r1));
check('herhaling: opnieuw betaald', r1.goudWeg === 6, String(r1.goudWeg));

// 2. Te weinig goud: herhaling wacht aan de kade, gaat weer als er goud is
const r2 = await p.evaluate((vak) => {
  const s = window.spel; const e = s.economie;
  e.neem('goud', e.voorraad.goud);
  s.haven.stap(121);
  const wacht = s.haven.info(vak);
  e.lever('goud', 50);
  s.haven.stap(0.1);
  const weer = s.haven.info(vak);
  return { wachtOrder: wacht.order, reden: wacht.herhaalReden, weerOrder: weer.order, herhaal: weer.herhaal };
}, vak);
check('zonder goud: geen order, wel een reden', !r2.wachtOrder && /gold/.test(r2.reden), JSON.stringify(r2));
check('met goud: herhaling vaart weer uit', r2.weerOrder && r2.weerOrder.naam === 'hout' && !!r2.herhaal, JSON.stringify(r2));

// 3. Opslaan en laden houdt Repeat vast
const r3 = await p.evaluate((vak) => { const st = window.spel.haven.stand(); return st.find((x) => x.vak === vak); }, vak);
check('stand bewaart herhaal', r3 && r3.herhaal && r3.herhaal.naam === 'hout', JSON.stringify(r3));

// 4. Het havenbord: knop Repeat zichtbaar en aan; uitzetten via de knop
const pt = await p.evaluate(async (vak) => { const { rasterNaarWereld } = await import('/js/iso.js'); const s = window.spel; const K = s.kaart; const x = vak % K.breedte; const y = Math.floor(vak / K.breedte); const w = rasterNaarWereld(x + 0.5, y + 0.5); s.camera.kijkNaar(w.x, w.y); const sc = s.camera.wereldNaarScherm(w.x, w.y); return { x: sc.x, y: sc.y }; }, vak);
await p.touchscreen.tap(pt.x, pt.y);
await p.waitForTimeout(1300);
const bordOpen = await zichtbaar('#havenpaneel');
check('havenbord open', bordOpen);
if (bordOpen) {
  check('knop Repeat staat aan', await p.evaluate(() => { const k = document.getElementById('haven-herhaal'); return k.classList.contains('gekozen') && /on/.test(k.textContent); }));
  check('schiptekst noemt de herhaling', await p.evaluate(() => /Repeats: buy 10 wood/i.test(document.getElementById('haven-schip-tekst').textContent)), await p.evaluate(() => document.getElementById('haven-schip-tekst').textContent));
  await p.screenshot({ path: '/home/claude/haven_repeat_aan.png' });
  await tikOp('#haven-herhaal');
  check('Repeat uit via de knop', await p.evaluate((vak) => !window.spel.haven.info(vak).herhaal && !document.getElementById('haven-herhaal').classList.contains('gekozen'), vak));
  // Repeat aan aan de kade, dan Buy: herhaling staat op de nieuwe order
  await p.evaluate((vak) => window.spel.haven.stap(121), vak);
  await p.waitForTimeout(1200);
  await tikOp('#haven-goederen [data-haven="goed:steen"]');
  await tikOp('#haven-herhaal');
  check('Repeat aan de kade: knop aan, nog geen order', await p.evaluate((vak) => document.getElementById('haven-herhaal').classList.contains('gekozen') && !window.spel.haven.info(vak).order, vak));
  await tikOp('#haven-bevestig');
  const r4 = await p.evaluate((vak) => window.spel.haven.info(vak), vak);
  check('Buy met Repeat: order en herhaling steen', r4.order && r4.order.naam === 'steen' && r4.herhaal && r4.herhaal.naam === 'steen', JSON.stringify(r4));
  await p.screenshot({ path: '/home/claude/haven_repeat_kade.png' });
}
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
