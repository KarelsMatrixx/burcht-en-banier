// 0.137.2: soldaat kiezen en op je eigen toren tikken. Overal op de toren (bovenkant, romp, voet) moet hij erop gaan.
// Eerder telde een tik midden op de romp niet (muurOnder keek alleen naar vaste hoogtes).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8382;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => {
  localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1');
  localStorage.setItem('burcht-banier.introGezien', '1');
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 3 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.sla) s.heldenLes.sla(); for (const id of ['gids-kaart', 'verhaal', 'meldingen']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
const opzet = await p.evaluate(async () => {
  const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0], w = s.bouwwerken;
  Object.assign(s.economie.voorraad, { hout: 9999, steen: 9999, planken: 9999, goud: 9999 });
  const y = st.y + 6, x0 = st.x - 3;
  const r = [];
  for (let x = x0; x < x0 + 6; x++) r.push(s.bouwer.waaromNiet(x, y, x === x0 + 2 ? w.poort : (x === x0 + 5 ? w.toren : w.muur)) || 'ok');
  s.bouwer.plaats(w.muur, [0, 1, 3, 4].map((d) => ({ x: x0 + d, y })));
  s.bouwer.plaats(w.poort, [{ x: x0 + 2, y }]);
  s.bouwer.plaats(w.toren, [{ x: x0 + 5, y }]);
  await new Promise((q) => setTimeout(q, 300));
  const obj = [0, 1, 2, 3, 4, 5].map((d) => k.object[y * B + x0 + d]);
  const sol = s.leger.geef('ridder', (y + 3) * B + x0 + 4);
  s.camera.zetZoom(1.2); const tx = x0 + 5; s.camera.kijkNaar((tx - y) * 32, (tx + y) * 16 - 30);
  return { r, obj, toren: { x: x0 + 5, y }, sol: !!sol };
});
console.log(JSON.stringify(opzet));
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(500);
await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.sla) s.heldenLes.sla(); for (const id of ['gids-kaart', 'verhaal']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
await p.screenshot({ path: '/home/claude/werk/toren-proef.png' });
const tik = async (x, y) => { const cv = await p.$('canvas'); const bx = await cv.boundingBox(); await p.mouse.click(bx.x + x * bx.width / 844, bx.y + y * bx.height / 390); };
const raak = [];
const T = opzet.toren;
const basis = await p.evaluate(({ x, y }) => window.spel.camera.wereldNaarScherm((x - y) * 32, (x + y + 1) * 16), T);
for (let dy = -110; dy <= 10; dy += 15) for (let dx = -30; dx <= 30; dx += 15) {
  const sp = await p.evaluate((T) => { const s = window.spel; const e = s.leger.soldaten().find((q) => q.soldaat.sleutel === 'ridder' && !q.dood); e.x = T.x - 0.5; e.y = T.y + 5.5; e.vorigeX = e.x; e.vorigeY = e.y; e.pad = null; e.opMuur = false; window.__e = e; s.staat.doel = null; return s.camera.wereldNaarScherm((e.x - e.y) * 32, (e.x + e.y) * 16 - 10); }, T);
  await tik(sp.x, sp.y); await p.waitForTimeout(120);
  const gek = await p.evaluate(() => window.spel.leger.aantalGekozen());
  await tik(basis.x + dx, basis.y + dy); await p.waitForTimeout(150);
  const d = await p.evaluate(() => { const q = window.spel.staat.doel; return q ? (q.hoogte !== undefined ? `M${q.x},${q.y}` : 'G') : '-'; });
  raak.push(`${dx},${dy}:${gek ? '' : '!'}${d}`);
}
console.log(raak.join(' '));
const romp = raak.filter((r) => { const [dx, dy] = r.split(':')[0].split(',').map(Number); return Math.abs(dx) <= 15 && dy >= -95 && dy <= -5; });
check('elke tik op de toren zet de soldaat erop', romp.every((r) => r.endsWith(`M${T.x},${T.y}`)), romp.filter((r) => !r.endsWith(`M${T.x},${T.y}`)).join(' '));
// een muurstuk (twee tegels links van de toren): bovenkant en voorkant
const muurRaak = [];
const mb = await p.evaluate(({ x, y }) => window.spel.camera.wereldNaarScherm((x - 2 - y) * 32, (x - 2 + y + 1) * 16), T);
for (const dy of [-55, -40, -25, -10]) {
  const sp = await p.evaluate((T) => { const s = window.spel; const e = s.leger.soldaten().find((q) => q.soldaat.sleutel === 'ridder' && !q.dood); e.x = T.x - 0.5; e.y = T.y + 5.5; e.vorigeX = e.x; e.vorigeY = e.y; e.pad = null; e.opMuur = false; window.__e = e; s.staat.doel = null; return s.camera.wereldNaarScherm((e.x - e.y) * 32, (e.x + e.y) * 16 - 10); }, T);
  await tik(sp.x, sp.y); await p.waitForTimeout(120);
  await tik(mb.x, mb.y + dy); await p.waitForTimeout(150);
  muurRaak.push(await p.evaluate(() => { const q = window.spel.staat.doel; return q ? (q.hoogte !== undefined ? 'M' : 'G') : '-'; }));
}
check('een tik op een muurstuk zet de soldaat erop', muurRaak.every((r) => r === 'M'), muurRaak.join(','));
check('een tik naast de toren is gewoon de grond', raak.find((r) => r.startsWith('30,10:')).endsWith('G'));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`torentik137: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
