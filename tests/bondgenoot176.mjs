// 0.176.0: een tweede leger aan jouw kant (bondgenoot, eigenaar 3) vecht mee, wordt aangevallen en sneuvelt in zijn eigen lijst.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8176'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
await p.goto('http://localhost:8176/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3] }));
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', endless: true })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  const s = window.spel; const { maakLeger } = await import('/js/leger.js');
  const bond = maakLeger({ eigenaar: 3, regels: s.regels, kaart: s.kaart, wegvinder: s.wegvinder, eenheden: s.eenheden, economie: s.economie, opVerandering() {}, opLeger() {} });
  s.strijd.zetBondgenoot(bond);
  const B = s.kaart.breedte, m = s.kaart.start[0];
  const plek = (dx, dy) => (m.y + dy) * B + m.x + dx;
  for (let i = 0; i < 6; i++) bond.geef('ridder', plek(8, i - 3), 0);
  const eersteEigenaar = bond.lijst[0] && bond.lijst[0].eigenaar;
  const vijanden = []; for (let i = 0; i < 4; i++) vijanden.push(s.strijd.maakVijand('ridder', plek(11, i - 2)));
  const leven0 = bond.lijst.reduce((t, e) => t + e.leven, 0);
  for (let i = 0; i < 600; i++) { s.eenheden.stap(0.1); s.economie.stap(); s.leger.stap(); bond.stap(); s.strijd.stap(); }
  return { bond0: 6, bondNu: bond.lijst.length, eersteEigenaar, verloren: leven0 - bond.lijst.reduce((t, e) => t + e.leven, 0), vijandenDood: vijanden.filter((e) => e.dood).length, inSpelers: s.strijd.bondgenoten().length, eigen: s.leger.lijst.filter((e) => e.eigenaar === 3).length };
});
console.log(JSON.stringify(r));
check('soldaten van de bondgenoot hebben eigenaar 3', r.eersteEigenaar === 3);
check('bondgenoot doodt vijanden', r.vijandenDood >= 2, r.vijandenDood);
check('vijanden vallen de bondgenoot aan', r.verloren > 0 || r.bondNu < r.bond0);
check('jouw leger blijft apart', r.eigen === 0);
check('geen fouten', fouten.length === 0, fouten.join(' | '));
console.log(`bondgenoot176: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
