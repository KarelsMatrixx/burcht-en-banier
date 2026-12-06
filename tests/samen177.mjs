// 0.177.0: samen Endless (spelkern): tweede burcht op de plek van rood, eigen economie, bouwer, leger en koning.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8177'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const map = process.argv[2] || '/home/claude/shots';
await p.goto('http://localhost:8177/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', endless: true, samen: true })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  const s = window.spel; const { OBJECT } = await import('/js/kaart.js');
  const B = s.kaart.breedte, m = s.kaart.start[1];
  let burcht3 = 0, rood = 0; for (let i = 0; i < s.kaart.eigenaar.length; i++) { if (s.kaart.eigenaar[i] === 3) burcht3++; if (s.kaart.eigenaar[i] === 2) rood++; }
  const k2 = s.bond.leger.lijst.find((e) => s.regels.soldaten[e.soldaat.sleutel].koning);
  const v1 = { ...s.economie.voorraad }, v2 = { ...s.bond.economie.voorraad };
  // de bondgenoot bouwt een huis bij zijn burcht
  let gebouwd = null;
  for (const [dx, dy] of [[-3, 3], [-4, 3], [-3, 4], [3, -3], [-4, -3], [4, 4]]) {
    const x = m.x + dx, y = m.y + dy;
    if (s.bond.bouwer.waaromNiet && s.bond.bouwer.waaromNiet(x, y, s.bouwwerken.houthakker)) continue;
    if (s.bond.bouwer.plaats(s.bouwwerken.houthakker, [{ x, y }])) { gebouwd = { x, y }; break; }
  }
  const huis = gebouwd ? { obj: s.kaart.object[gebouwd.y * B + gebouwd.x] === OBJECT.HOUTHAKKER, eig: s.kaart.eigenaar[gebouwd.y * B + gebouwd.x] } : null;
  const na1 = { ...s.economie.voorraad }, na2 = { ...s.bond.economie.voorraad };
  for (let i = 0; i < 1500; i++) s.stapVoorTest(1);
  return { burcht3, rood, koning2: !!k2, eigK2: k2 && k2.eigenaar, gebouwd, huis, hout1: [v1.hout, na1.hout], hout2: [v2.hout, na2.hout], boeren2: s.bond.economie.bevolking ? s.bond.economie.bevolking() : null, uit: s.strijd.uitslag(), stap: s.strijd.stapNr() };
});
console.log(JSON.stringify(r));
check('burcht van de bondgenoot (eigenaar 3), niets meer van rood', r.burcht3 >= 9 && r.rood === 0, JSON.stringify({ b: r.burcht3, r: r.rood }));
check('koning van de bondgenoot', r.koning2 && r.eigK2 === 3);
check('bondgenoot bouwt een houthakkershut van hem', r.huis && r.huis.obj && r.huis.eig === 3, JSON.stringify(r.huis));
check('hij betaalt zelf, jouw voorraad blijft', r.hout1[0] === r.hout1[1] && r.hout2[1] < r.hout2[0], JSON.stringify({ j: r.hout1, b: r.hout2 }));
check('spel loopt (2,5 minuut) zonder fouten', fouten.length === 0 && r.stap > 1000, fouten.join(' | '));
await p.evaluate(() => { const { kaart, camera } = window.spel; const m = kaart.start[1]; camera.zoom = 1.2; camera.kijkNaar((m.x + 0.5 - (m.y + 0.5)) * 32, (m.x + 0.5 + m.y + 0.5) * 16 - 30); });
await p.waitForTimeout(800);
await p.screenshot({ path: `${map}/60-samen-bondgenoot.png` });
// verloren pas als beide koningen vallen
const v = await p.evaluate(() => { const s = window.spel; const mijn = s.leger.lijst.find((e) => s.regels.soldaten[e.soldaat.sleutel].koning);
  s.strijd.raakVoorTest(mijn, 99999, null); for (let i = 0; i < 5; i++) s.strijd.stap(); const na1 = s.strijd.uitslag();
  const k2 = s.bond.leger.lijst.find((e) => s.regels.soldaten[e.soldaat.sleutel].koning); s.strijd.raakVoorTest(k2, 99999, null); for (let i = 0; i < 5; i++) s.strijd.stap();
  return { na1, na2: s.strijd.uitslag() }; });
check('jouw koning valt: nog niet verloren (bondgenoot leeft)', v.na1 === null, JSON.stringify(v));
check('beide koningen gevallen: verloren', v.na2 === 'verloren', JSON.stringify(v));
console.log(`samen177: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
