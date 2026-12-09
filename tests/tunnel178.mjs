// 0.178.0: Hugo graaft zijn tunnel onder de grond (2 s per vakje, gouden pijl), daarna gaan soldaten
// bij het ene gat naar beneden en komen bij het andere boven. node tests/tunnel178.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8377;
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
const klaar = async () => { await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(700); };
await p.goto(`http://localhost:${POORT}/`);
await klaar();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: ['held:hugo'] })); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5, 6, 7, 8] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 })); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.beeldGezien', '9'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await klaar();
for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) { await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1')); await p.reload(); await klaar(); }
if (await zichtbaar('#missie-begin')) await p.evaluate(() => document.getElementById('missie-begin').click());
await p.waitForTimeout(800);
await p.evaluate(() => { window.spel.heldenLes && window.spel.heldenLes.sla(); window.spel.ui.verbergVerhaal && window.spel.ui.verbergVerhaal(); });
for (let i = 0; i < 40; i++) {
  const n0 = await p.evaluate(() => window.spel.strijd.stapNr());
  await p.waitForTimeout(250);
  if ((await p.evaluate(() => window.spel.strijd.stapNr())) > n0) break;
  if (await zichtbaar('#missie-begin')) await p.evaluate(() => document.getElementById('missie-begin').click());
}
// Hugo erbij en een rode muur met vrije grond ervoor en erachter
const plek = await p.evaluate(async () => {
  const { leger, kaart, wegvinder, economie, camera, CONFIG } = window.spel;
  const B = kaart.breedte;
  const vrij = (i) => kaart.object[i] === 0 && kaart.grond[i] !== 3 && wegvinder.isVrij(i % B, Math.floor(i / B), 0);
  let plek = null;
  for (let i = 0; i < kaart.object.length && !plek; i++) {
    if (kaart.eigenaar[i] !== 2 || !(kaart.object[i] > 3)) continue;
    const x = i % B, y = Math.floor(i / B);
    for (let af = 2; af <= 4 && !plek; af++) if (x >= af + 1 && x < B - af - 1 && vrij(i - af) && vrij(i + af) && vrij(i - af - 1)) plek = { i, x, y, a: i - af, z: i + af };
  }
  if (!plek) return null;
  economie.voorraad.goud = 9000;
  const naast = [plek.a - 1, plek.a - 2, plek.a - B, plek.a + B].find(vrij);
  for (const m of leger.lijst) if (leger.soorten[m.soldaat.sleutel].held) m.dood = true;
  await new Promise((r) => setTimeout(r, 700));
  leger.vergeetHeld();
  const f = leger.leidOp('hugo', naast ?? plek.a);
  await new Promise((r) => setTimeout(r, 1300));
  const h = leger.held();
  h.x = (plek.a % B) - 0.5; h.y = Math.floor(plek.a / B) + 0.5; h.vorigeX = h.x; h.vorigeY = h.y; if (h.pad) h.pad = null;
  leger.kies([h]);
  const HB = CONFIG.tegel.breedte / 2, HH = CONFIG.tegel.hoogte / 2;
  camera.zoom = 1.2;
  camera.kijkNaar((plek.x - plek.y) * HB, (plek.x + plek.y + 1) * HH);
  plek.f = f;
  return plek;
});
check('rode muur en Hugo', plek && plek.f === '', JSON.stringify(plek));
const scherm = (vak) => p.evaluate((vak) => {
  const { kaart } = window.spel; const B = kaart.breedte; const x = vak % B, y = Math.floor(vak / B);
  const c = document.querySelector('canvas').getBoundingClientRect();
  for (let sy = 4; sy < c.height; sy += 3) for (let sx = 4; sx < c.width; sx += 3) { const g = window.spel.tikDoel(sx, sy).grond; if (g && g.x === x && g.y === y) return { x: c.left + sx + 1, y: c.top + sy + 6 }; }
  return { mis: window.spel.tikDoel(c.width / 2, c.height / 2).grond, x, y };
}, vak);
await p.waitForTimeout(500);
await p.evaluate(() => document.getElementById('knop-held').click());
await p.waitForTimeout(300);

// eerst een echte tik op het scherm (midden): die moet bij de tunnelkeuze terechtkomen
const mid = await p.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + c.width / 2, y: c.top + c.height / 2 }; });
await p.touchscreen.tap(mid.x, mid.y);
await p.waitForTimeout(300);
const na1 = await p.evaluate(() => document.body.innerText.match(/(Not here|Now tap)[^\n]*/g));
check('een tik op de kaart gaat naar de tunnelkeuze', !!na1 && !/tap a spot/.test(na1[0]), JSON.stringify(na1));
await p.evaluate(() => { document.getElementById('knop-held').click(); document.getElementById('knop-held').click(); });
let s;
await p.evaluate((plek) => { const B = window.spel.kaart.breedte; window.spel.tunnelTikVoorTest(plek.a % B, Math.floor(plek.a / B)); }, plek);
await p.waitForTimeout(300);
const m2 = await p.evaluate(() => document.body.innerText.match(/Now tap where the tunnel ends[^\n]*/)?.[0] || '');
check('na het begin: vraag om het eind', /ends/.test(m2), m2);
check('nog geen tunnel na één tik', (await p.evaluate(() => window.spel.strijd.tunnels().length)) === 0);
await p.screenshot({ path: `${UIT}/178-begin.png` });
await p.evaluate((plek) => { const B = window.spel.kaart.breedte; window.spel.tunnelTikVoorTest(plek.z % B, Math.floor(plek.z / B)); }, plek);
await p.waitForTimeout(300);
check('na de tweede tik: nog geen open tunnel, Hugo gaat graven', await p.evaluate(() => window.spel.strijd.tunnels().length === 0 && !!window.spel.strijd.graafVan(window.spel.leger.held())));
// Hugo loopt naar het begin en gaat het gat in
let g = null;
for (let i = 0; i < 40; i++) { await p.waitForTimeout(200); g = await p.evaluate(() => window.spel.strijd.graafVan(window.spel.leger.held())); if (g && g.fase === 'graaf') break; }
check('Hugo is het gat in en graaft', g && g.fase === 'graaf', JSON.stringify(g));
const t0 = await p.evaluate(() => window.spel.strijd.stapNr());
await p.waitForTimeout(2500);
const midden = await p.evaluate((plek) => { const h = window.spel.leger.held(); const g = window.spel.strijd.graafVan(h); return { onder: !!h.onderGrond, deel: g && g.deel, x: h.x, y: h.y }; }, plek);
check('onder de grond tijdens het graven, langzaam vooruit', midden.onder && midden.deel > 0.6 && midden.deel < 2, JSON.stringify(midden));
check('Hugo is onder de grond niet te raken', await p.evaluate(() => { const h = window.spel.leger.held(); const l0 = h.leven; window.spel.strijd.raakVoorTest(h, 1); return h.leven === l0 || h.onderGrond; }));
await p.screenshot({ path: `${UIT}/178-graven.png` });
// klaar met graven: 2 s per vakje
let open = null;
for (let i = 0; i < 120 && !open; i++) { await p.waitForTimeout(250); open = await p.evaluate(() => window.spel.strijd.tunnels()[0] || null); }
const t1 = await p.evaluate(() => window.spel.strijd.stapNr());
const sps = await p.evaluate(() => window.spel.CONFIG.spel.stappenPerSeconde);
const verwacht = (plek.z - plek.a) * 2;
check('graven duurt 2 s per vakje', open && Math.abs((t1 - t0) / sps - verwacht) < 1.5, `${((t1 - t0) / sps).toFixed(1)} s, verwacht ~${verwacht}`);
check('tunnel van begin naar eind, open', open && open.in === plek.a && open.uit === plek.z && await p.evaluate((plek) => window.spel.wegvinder.isTunnel(plek.i, 0), plek), JSON.stringify(open && { in: open.in, uit: open.uit }));
const hz = await p.evaluate(() => { const h = window.spel.leger.held(); return { onder: !!h.onderGrond, vak: Math.floor(h.y) * window.spel.kaart.breedte + Math.floor(h.x) }; });
check('Hugo komt boven bij het eind', !hz.onder && hz.vak === plek.z, JSON.stringify(hz));
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/178-open.png` });
// Een gewone soldaat door de tunnel: hij mag nooit zichtbaar op een vak staan waar je niet kunt lopen
const sol = await p.evaluate((plek) => {
  const { leger, kaart, wegvinder } = window.spel; const B = kaart.breedte;
  const m = leger.geef('ridder', plek.a - 1, 4);
  if (!m) return null;
  m.x = (plek.a % B) - 0.5; m.y = Math.floor(plek.a / B) + 0.5; m.vorigeX = m.x; m.vorigeY = m.y; m.pad = null;
  leger.kies([m]);
  leger.stuur((plek.z % B) + 1, Math.floor(plek.z / B));
  window.__sol = m; window.__log = [];
  window.__tik = setInterval(() => { const v = Math.floor(m.y) * B + Math.floor(m.x); window.__log.push({ v, onder: !!m.onderGrond, vrij: wegvinder.isVrij(v % B, Math.floor(v / B), 0) }); }, 50);
  return m.soldaat.sleutel;
}, plek);
check('een soldaat gevonden', !!sol, String(sol));
let klaar2 = false;
for (let i = 0; i < 80 && !klaar2; i++) { await p.waitForTimeout(250); klaar2 = await p.evaluate((plek) => { const m = window.__sol; return Math.floor(m.x) > plek.z % window.spel.kaart.breedte && !m.onderGrond; }, plek); if (i === 6) await p.screenshot({ path: `${UIT}/178-soldaat.png` }); }
const log = await p.evaluate(() => { clearInterval(window.__tik); return window.__log; });
const eersteOnder = log.find((r) => r.onder);
const zwevend = log.filter((r) => !r.onder && !r.vrij);
check('soldaat gaat bij het begingat naar beneden', eersteOnder && eersteOnder.v === plek.a, JSON.stringify(eersteOnder));
check('soldaat nooit zichtbaar op een muur of gebouw', zwevend.length === 0, JSON.stringify(zwevend.slice(0, 3)));
check('soldaat komt aan de overkant uit', klaar2);
// Zijdelings kan niemand de tunnel in: een route vanaf naast de tunnel gaat via een gat
const zij = await p.evaluate((plek) => { const { wegvinder, kaart } = window.spel; const B = kaart.breedte; const pad = wegvinder.zoekPad((plek.a % B) + 1, Math.floor(plek.a / B) - 1, (plek.z % B) + 1, Math.floor(plek.z / B), 0); if (!pad) return 'geen pad'; const N = B * kaart.hoogte; const i = pad.findIndex((n) => n >= 2 * N); return i < 0 ? 'om' : pad[i] - 2 * N; }, plek);
check('zijdelings in de tunnel gaat niet', zij === 'om' || zij === 'geen pad' || zij === plek.a || zij === plek.z, String(zij));
// dicht: wie erin zit, komt boven
await p.evaluate(() => window.spel.strijd.tunnelsDicht());
await p.waitForTimeout(400);
check('tunnel dicht', await p.evaluate((plek) => window.spel.strijd.tunnels().length === 0 && !window.spel.wegvinder.isTunnel(plek.i, 0), plek));
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
