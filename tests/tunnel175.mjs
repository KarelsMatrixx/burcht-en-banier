// 0.175.0: Hugo's tunnel met twee tikken: knop Tunnel, begin aantikken, eind aantikken (hoogstens 15 vakjes).
// De tunnel is 1:30 open. node tests/tunnel175.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8375;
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
await p.screenshot({ path: `${UIT}/175-begin.png` });
await p.evaluate((plek) => { const B = window.spel.kaart.breedte; window.spel.tunnelTikVoorTest(plek.z % B, Math.floor(plek.z / B)); }, plek);
await p.waitForTimeout(400);
const t = await p.evaluate((plek) => { const { strijd, wegvinder, kaart } = window.spel; const t = strijd.tunnels()[0]; return t ? { in: t.in, uit: t.uit, open: wegvinder.isTunnel(plek.i, 0), sec: null } : null; }, plek);
check('tunnel van begin naar eind', t && t.in === plek.a && t.uit === plek.z && t.open, JSON.stringify(t));
const sec = await p.evaluate(() => { const { strijd, CONFIG } = window.spel; const t = strijd.tunnels()[0]; return t ? (t.tot - strijd.stapNr()) / CONFIG.spel.stappenPerSeconde : null; });
check('open voor 1:30', sec > 88 && sec <= 90.01, String(sec));
// Hugo door de tunnel naar de overkant sturen
await p.evaluate((plek) => { const { leger, strijd, kaart } = window.spel; const B = kaart.breedte; leger.stuur((plek.z % B) + 1, Math.floor(plek.z / B)); }, plek);
let onder = false;
for (let i = 0; i < 40 && !onder; i++) { await p.waitForTimeout(200); onder = await p.evaluate(() => !!window.spel.leger.held().onderGrond); }
check('Hugo loopt onder de muur door (onder de grond)', onder);
await p.screenshot({ path: `${UIT}/175-tunnel.png` });
let over = false;
for (let i = 0; i < 60 && !over; i++) { await p.waitForTimeout(250); over = await p.evaluate((plek) => { const h = window.spel.leger.held(); const B = window.spel.kaart.breedte; return Math.floor(h.x) > plek.x && !h.onderGrond; }, plek); }
check('Hugo komt er aan de overkant uit', over);
await p.screenshot({ path: `${UIT}/175-overkant.png` });
check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
