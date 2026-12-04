// 0.156.0: winkelhelden Odila, Dirk en Morwen speelbaar in de Hall of Heroes (alleen als gekocht in de Store).
// node tests/winkelhelden156.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8356;
const UIT = process.env.UIT || '/home/claude';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
async function startLevel(n, klaar, bezit) {
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  await p.evaluate(([m, k, bz]) => { localStorage.clear(); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: bz })); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.beeldGezien', String(m)); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [n, klaar, bezit]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) {   // soms herlaadt het spel nog een keer en staat het beginscherm er
    await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
    await p.reload();
    await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
    await p.waitForTimeout(800);
  }
  if (await zichtbaar('#missie-begin')) await p.evaluate(() => document.getElementById('missie-begin').click());
  await p.waitForTimeout(800);
  await p.evaluate(() => window.spel.heldenLes && window.spel.heldenLes.sla());
  await p.evaluate(() => window.spel.ui.verbergVerhaal && window.spel.ui.verbergVerhaal());
}
async function zaalOpen() {
  const zaal = await p.evaluate(() => {
    const { kaart, bouwer, bouwwerken, economie } = window.spel;
    const werk = bouwwerken.find ? bouwwerken.find((w) => w.sleutel === 'heldenzaal') : Object.values(bouwwerken).find((w) => w.sleutel === 'heldenzaal');
    economie.voorraad.planken += 100; economie.voorraad.steen += 100;
    const s = kaart.start[0];
    for (let d = 6; d < 13; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      const x = Math.floor(s.x) + dx, y = Math.floor(s.y) + dy;
      const vak = y * kaart.breedte + x;
      if (!bouwer.waaromNiet(x, y, werk)) { bouwer.plaats(werk, [{ x, y }]); if (kaart.object[vak] === 59) return { vak, x, y }; }
    }
    return null;
  });
  await p.evaluate(() => { document.querySelectorAll('button').forEach((k) => { if (k.textContent.trim() === 'Close' && k.offsetWidth && !k.closest('#legerpaneel')) k.click(); }); window.spel.leger.kies([]); });
  await p.waitForTimeout(1500);
  for (const [ox, oy] of [[0.5, 0.5], [0.5, 0.2], [0.3, 0.5], [0.5, 0.8], [0.5, 0.5], [0.4, 0.4], [0.6, 0.6]]) {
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
  return zaal;
}
const helden = () => p.evaluate(() => [...document.querySelectorAll('#leger-opleiden .held-kaart')].map((k) => ({ sleutel: k.dataset.held, portret: k.querySelector('.held-portret').naturalWidth, figuur: k.querySelector('.held-figuur') ? k.querySelector('.held-figuur').naturalWidth : 0 })));

// Niets gekocht: alleen de vier campagnehelden
await startLevel(9, [0, 1, 2, 3, 4, 5, 6, 7, 8], []);
await zaalOpen();
const zonder = await helden();
if (!zonder.length) { await p.screenshot({ path: `${UIT}/156-fout.png` }); console.log('DBG', await p.evaluate(() => ({ titel: !document.getElementById('titelscherm').hidden, kaart: document.getElementById('titelscherm').className, missie: !!document.getElementById('missie-begin') && !document.getElementById('missie-begin').closest('[hidden]') }))); }
check('niets gekocht: geen winkelhelden in de zaal', zonder.length === 4 && !zonder.some((h) => ['odila', 'dirk', 'morwen'].includes(h.sleutel)), JSON.stringify(zonder.map((h) => h.sleutel)));

// Drie gekocht: zeven helden met portret en poppetje
await startLevel(9, [0, 1, 2, 3, 4, 5, 6, 7, 8], ['held:odila', 'held:dirk', 'held:morwen']);
const zaal = await zaalOpen();
const met = await helden();
check('gekocht: Odila, Dirk en Morwen in de zaal', ['odila', 'dirk', 'morwen'].every((s) => met.some((h) => h.sleutel === s)) && met.length === 7, JSON.stringify(met.map((h) => h.sleutel)));
check('winkelhelden: portret en poppetje', met.filter((h) => ['odila', 'dirk', 'morwen'].includes(h.sleutel)).every((h) => h.portret > 0 && h.figuur > 0), JSON.stringify(met));
await p.click('.held-kaart[data-held="dirk"]');
await p.waitForTimeout(300);
await p.screenshot({ path: `${UIT}/156-zaal.png` });

// Odila: aura en Sanctuary
const odila = await p.evaluate(async (z) => {
  const { leger, strijd, economie, kaart } = window.spel;
  economie.voorraad.goud = 9000;
  const f = leger.leidOp('odila', z.vak);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  const vak = Math.floor(h.y) * kaart.breedte + Math.floor(h.x);
  const r1 = strijd.heldDaad(h);   // niemand gewond
  const m = leger.geef('ridder', vak, 1);
  const max = m.levenMax || leger.soorten.ridder.leven;
  m.leven = Math.round(max * 0.4);
  const voor = m.leven;
  await new Promise((r) => setTimeout(r, 2500));
  const naAura = m.leven;
  const r2 = strijd.heldDaad(h);
  return { f, sleutel: h.soldaat.sleutel, r1, r2, voor, naAura, naDaad: m.leven, max, goud: economie.voorraad.goud };
}, zaal);
check('Odila opgeroepen voor 1000 goud', odila.f === '' && odila.sleutel === 'odila' && odila.goud === 8000, JSON.stringify(odila));
check('Sanctuary zonder gewonden geweigerd', /wounded/.test(odila.r1), odila.r1);
check('aura: soldaat geneest langzaam', odila.naAura > odila.voor, JSON.stringify(odila));
check('Sanctuary: soldaat geneest een flink stuk', odila.r2 === '' && odila.naDaad >= Math.min(odila.max, odila.naAura + Math.ceil(odila.max * 0.3) - 1), JSON.stringify(odila));
await p.evaluate(() => window.spel.camera.kijkNaar && null);
await p.screenshot({ path: `${UIT}/156-odila.png` });

// Dirk: Thunder Charge
const dirk = await p.evaluate(async (z) => {
  const { leger, strijd, economie, kaart } = window.spel;
  leger.held().dood = true;
  await new Promise((r) => setTimeout(r, 600));
  leger.vergeetHeld();
  economie.voorraad.goud = 9000;
  const f = leger.leidOp('dirk', z.vak);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  const leeg = strijd.heldDaad(h);
  const B = kaart.breedte;
  const vak = Math.floor(h.y) * B + Math.floor(h.x);
  let doel = null;
  for (const d of [5, -5, 5 * B, -5 * B, 4, -4]) { doel = strijd.maakVijand('ridder', vak + d); if (doel) break; }
  const buur = doel ? strijd.maakVijand('ridder', Math.floor(doel.y) * B + Math.floor(doel.x) + 1) : null;
  const l0 = doel && doel.leven, d0 = doel && Math.hypot(doel.x - h.x, doel.y - h.y);
  const r = strijd.heldDaad(h);
  await new Promise((res) => setTimeout(res, 900));
  const d1 = Math.hypot(doel.x - h.x, doel.y - h.y);
  // ruiter in de buurt rijdt sneller
  const ruiter = leger.geef('ruiter', Math.floor(h.y) * B + Math.floor(h.x), 1);
  await new Promise((res) => setTimeout(res, 1200));
  return { f, leeg, r, d0, d1, geraakt: doel.dood || doel.leven < l0, vast: doel.dood || doel.vastTot > 0, buurVast: !buur || buur.dood || buur.vastTot > 0, ruiterSnel: ruiter ? ruiter.loopKeer : null };
}, zaal);
check('Dirk opgeroepen', dirk.f === '', JSON.stringify(dirk));
check('Thunder Charge zonder vijand geweigerd', /no enemy/.test(dirk.leeg), dirk.leeg);
check('Thunder Charge: Dirk stormt naar zijn doel', dirk.r === '' && dirk.d1 < 2 && dirk.d0 > 3, JSON.stringify(dirk));
check('Thunder Charge: doel geraakt en omver', dirk.geraakt && dirk.vast && dirk.buurVast, JSON.stringify(dirk));
check('aura: ruiter 15% sneller', Math.abs((dirk.ruiterSnel || 0) - 1.15) < 0.001, JSON.stringify(dirk));
await p.screenshot({ path: `${UIT}/156-dirk.png` });

// Morwen: trager makende aura en Moonveil
const morwen = await p.evaluate(async (z) => {
  const { leger, strijd, economie, kaart } = window.spel;
  leger.held().dood = true;
  await new Promise((r) => setTimeout(r, 600));
  leger.vergeetHeld();
  economie.voorraad.goud = 9000;
  const f = leger.leidOp('morwen', z.vak);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  const B = kaart.breedte;
  const vak = Math.floor(h.y) * B + Math.floor(h.x);
  let v = null;
  for (const d of [3, -3, 3 * B, -3 * B]) { v = strijd.maakVijand('boogschutter', vak + d); if (v) break; }
  v.leven = 99999;   // blijft leven, zodat we de vertraging kunnen meten
  await new Promise((res) => setTimeout(res, 1100));
  const traag = v.loopKeer; const dbg = { d: Math.hypot(v.x - h.x, v.y - h.y), dood: v.dood, tt: v.traagTot, nu: strijd.stapNr() };
  const maat = leger.geef('ridder', vak, 1);
  const r = strijd.heldDaad(h);
  const l0 = maat.leven;
  strijd.raakVoorTest(maat, 20, v);   // een pijl van een vijandelijke schutter
  const naPijl = maat.leven;
  const ridder = strijd.maakVijand('ridder', vak + 2);
  strijd.raakVoorTest(maat, 5, ridder);   // een zwaardslag telt wel
  return { f, traag, dbg, r, l0, naPijl, naSlag: maat.leven, sluier: maat.sluierTot > 0 };
}, zaal);
check('Morwen opgeroepen', morwen.f === '', JSON.stringify(morwen));
check('aura: vijand 15% trager', Math.abs((morwen.traag || 0) - 0.85) < 0.001, JSON.stringify(morwen));
check('Moonveil: pijl doet niets', morwen.r === '' && morwen.sluier && morwen.naPijl === morwen.l0, JSON.stringify(morwen));
check('Moonveil: zwaardslag wel', morwen.naSlag < morwen.naPijl, JSON.stringify(morwen));
await p.screenshot({ path: `${UIT}/156-morwen.png` });

// Figuren los, groot, voor de controle
await p.evaluate(async () => {
  const heren = await import('/js/heren.js');
  const doek = document.createElement('canvas');
  doek.id = 'proef'; doek.width = 844; doek.height = 390;
  doek.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#6b7a4a';
  document.body.append(doek);
  const ctx = doek.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let x = 10;
  for (const s of ['odila', 'dirk', 'morwen']) {
    for (const [h, bd, sp] of [['lopen', 0, false], ['lopen', 1, false], ['hoog', 0, false], ['slag', 0, false], ['lopen', 0, true]]) {
      const r = heren.maakHeer(s, h, bd, sp, { accent: '#2f5fc4' });
      ctx.drawImage(r.doek, x, 20 + ['odila', 'dirk', 'morwen'].indexOf(s) * 120, r.doek.width * 0.75, r.doek.height * 0.75);
      x += 82;
      if (x > 780) x = 10;
    }
    x = 10;
  }
});
await p.screenshot({ path: `${UIT}/156-figuren.png` });

check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
