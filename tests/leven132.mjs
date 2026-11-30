// 0.132.0: level 9 levendiger: grotere kaart, kampvuren met wachten en vaandeldragers, valken, ijsvissers, zeehonden, sporen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8373;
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
  localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 9 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.waitForSelector('#verhaalbeeld-verder:not([hidden])', { timeout: 8000 }).catch(() => {});
if (await p.isVisible('#verhaalbeeld-verder')) await p.tap('#verhaalbeeld-verder');
await p.waitForTimeout(600);
if (await p.isVisible('#missie-begin')) await p.tap('#missie-begin');
await p.waitForTimeout(2500);

await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
await p.addStyleTag({ content: '#gids-kaart { display: none !important; }' });
const foto = async (naam, x, y, zoom = 1) => {
  if (await p.isVisible('#missie-begin')) { await p.tap('#missie-begin'); await p.waitForTimeout(400); }
  await p.evaluate(() => { const s = window.spel; if (s.heldenLes && s.heldenLes.actief()) s.heldenLes.sla(); });
  await p.evaluate(({ x, y, zoom }) => { const s = window.spel; s.camera.zetZoom(zoom); s.camera.kijkNaar((x - y) * 32, (x + y) * 16); }, { x, y, zoom });
  await p.waitForTimeout(700);
  await p.screenshot({ path: `/home/claude/werk/${naam}.png` });
};
const r = await p.evaluate(() => {
  const s = window.spel, K = s.kaart, rood = s.eenheden.lijst.filter((e) => e.team !== 0 && !e.dood);
  return { B: K.breedte, vuren: K.kampvuren.length, bijVuur: rood.filter((e) => e.vuur).length, vaandel: rood.filter((e) => e.vijand === 'banierdrager').length,
    valken: s.staat.valken ? s.staat.valken.valken.length : 0, vissers: s.staat.ijs.vissers.length, zeehonden: s.staat.ijs.zeehonden.length, toren: s.strijd.valkToren() };
});
check('kaart 113 breed', r.B === 113, r.B);
check('minstens 7 kampvuren', r.vuren >= 7, r.vuren);
check('soldaten bij de vuren', r.bijVuur >= r.vuren * 4, r.bijVuur);
check('vaandeldragers', r.vaandel >= 8, r.vaandel);
check('vier valken', r.valken === 4, r.valken);
check('ijsvissers', r.vissers >= 3, r.vissers);
check('zeehonden', r.zeehonden >= 2, r.zeehonden);
const tor = { x: r.toren % r.B + 0.5, y: Math.floor(r.toren / r.B) + 0.5 };
await foto('valken-toren', tor.x - 4, tor.y - 4, 1);
const v0 = await p.evaluate(() => { const v = window.spel.staat.ijs.vissers[0]; return { x: v.x, y: v.y }; });
await foto('ijsvisser', v0.x, v0.y, 1.4);
const z0 = await p.evaluate(() => { const z = window.spel.staat.ijs.zeehonden[0]; return { x: z.x, y: z.y }; });
await foto('zeehond', z0.x, z0.y, 1.4);
// Een groep van jou op 20 tegels van de toren, dicht bij een kampvuur: de valk komt kijken en het vuur komt eraf.
const groep = await p.evaluate(() => {
  const s = window.spel, K = s.kaart, B = K.breedte, v = K.kampvuren[K.kampvuren.length - 1];
  const mannen = [];
  for (let k = 0; k < 6; k++) { const e = s.leger.geef('ridder', (v.y + 8) * B + v.x + 6, 6); if (e) mannen.push(e); }
  s.staat.valken.herstel({ volgende: 0, gemeld: false });
  return { n: mannen.length, x: mannen[0].x, y: mannen[0].y };
});
check('groep geplaatst', groep.n === 6, groep.n);
await p.waitForTimeout(3200);
await foto('valk-boven-groep', groep.x, groep.y, 1.2);
await p.waitForTimeout(4000);
const na = await p.evaluate(() => {
  const s = window.spel, rood = s.eenheden.lijst.filter((e) => e.team !== 0 && !e.dood && e.vuur);
  return { melding: s.staat.valken.stand().gemeld, staten: s.staat.valken.valken.map((v) => v.staat).join(','), weg: rood.filter((e) => e.pad || Math.hypot(e.x - e.post % s.kaart.breedte, e.y - Math.floor(e.post / s.kaart.breedte)) > 2).length };
});
check('melding over de valk', na.melding, JSON.stringify(na));
check('wachters komen in beweging', na.weg > 0, JSON.stringify(na));
// Sporen: laat een paar mannen lopen
const sp = await p.evaluate(async () => {
  const s = window.spel, st = s.kaart.start[0], B = s.kaart.breedte;
  const lopers = [];
  for (let k = 0; k < 4; k++) { const e = s.leger.geef('ridder', (st.y - 9) * B + st.x + 9 + k, 3); if (e) lopers.push(e); }
  for (let t = 0; t < 40; t++) { for (const e of lopers) { e.x += 0.12; e.y -= 0.06; } await new Promise((r) => setTimeout(r, 60)); }
  return { lopers: lopers.length, x: lopers[0] ? lopers[0].x : 0, y: lopers[0] ? lopers[0].y : 0 };
});
check('lopers voor sporen', sp.lopers > 0, JSON.stringify(sp));
check('sporen in de sneeuw', await p.evaluate(() => window.spel.staat.sporen.aantal()) > 20, await p.evaluate(() => window.spel.staat.sporen.aantal()));
await foto('sporen', sp.x - 2, sp.y + 1, 1.6);
// 0.136.1: laat mannen over de grijze aarde lopen; daar mag geen enkele afdruk komen
const aarde = await p.evaluate(async () => {
  const s = window.spel, k = s.kaart, B = k.breedte;
  const vakken = [];
  for (let i = 0; i < k.grond.length; i++) if (k.grond[i] === 4 && !(k.lift && k.lift[i])) vakken.push(i);
  const lopers = [];
  for (let n = 0; n < 6 && n < vakken.length; n++) {
    const v = vakken[Math.floor(n * vakken.length / 6)];
    const e = s.leger.geef('ridder', v, 1); if (e) { e.pad = null; lopers.push(e); }
  }
  for (let t = 0; t < 40; t++) { for (const e of lopers) { e.x += (t % 2 ? 0.15 : -0.15); e.y += 0.02; } await new Promise((r) => setTimeout(r, 60)); }
  const fout = s.staat.sporen.plekken().filter((q) => { const i = Math.floor(q.y) * B + Math.floor(q.x); const g = k.grond[i]; return !(g === 0 || g === 1 || (g === 3 && k.ijs && k.ijs[i])); });
  return { aardeVakken: vakken.length, lopers: lopers.length, fout: fout.length, totaal: s.staat.sporen.aantal() };
});
await p.evaluate(() => { const s = window.spel, st = s.kaart.start[0]; });
{ const st = await p.evaluate(() => { const s = window.spel, k = s.kaart, B = k.breedte, st = k.start[0];
    const ls = []; for (let n = 0; n < 5; n++) { const e = s.leger.geef('ridder', (st.y + 3) * B + st.x - 4 + n * 2, 1); if (e) { e.pad = null; ls.push(e); } }
    window.__l = ls; return { x: st.x, y: st.y }; });
  for (let t = 0; t < 50; t++) await p.evaluate((t) => { for (const e of window.__l) { e.x += 0.1; e.y += (t % 2 ? 0.08 : 0.02); } }, t), await p.waitForTimeout(50);
  await foto('sporen-erf', st.x, st.y + 5, 1.4); }
check('sporen alleen in sneeuw', aarde.aardeVakken > 0 && aarde.fout === 0, JSON.stringify(aarde));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`leven132: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
