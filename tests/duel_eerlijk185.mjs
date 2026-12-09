// E5: is het duel eerlijk? Twee gelijke legers op gespiegelde plekken in het open veld, zonder bevelen: ze zien elkaar
// en vechten. Daarna dezelfde proef met de plekken omgedraaid. Wint steeds dezelfde KANT (team), dan is er een voordeel
// in de code; wint steeds dezelfde PLEK, dan is het het terrein.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8189'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8189/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', duel: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

async function proef({ wissel, n, soort }) {
  const s = window.spel; const B = s.kaart.breedte; const H = s.kaart.hoogte;
  s.bevelen.registreer('proefSpiegel', (bv) => {
    // Zoek een open rechthoek in het midden: beide groepen 5 tegels van het midden, links en rechts.
    const mx = Math.floor(B / 2), my = Math.floor(H / 2);
    const plek = (dx) => (my) * B + mx + dx;
    const links = plek(-3), rechts = plek(3);
    const [p1, p2] = bv.wissel ? [rechts, links] : [links, rechts];
    for (let i = 0; i < bv.n; i++) { s.legerS.geef(bv.eenheid, p1, 4); s.bond.leger.geef(bv.eenheid, p2, 4); }
    return true;
  });
  for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
  const telLeven = (l) => l.soldaten().filter((e) => !e.dood && !s.regels.soldaten[e.soldaat.sleutel].koning);
  while (s.bevelen.stap() < 700 && !s.netwerk.fout()) {
    const i = s.bevelen.stap();
    if (i === 5 && s.mijnEigenaar === 1 && !window.__gezet) { window.__gezet = 1; s.bevelen.voer({ soort: 'proefSpiegel', wissel, n, eenheid: soort }); }
    s.stapVoorTest(1);
    if (s.bevelen.stap() === i) await new Promise((res) => setTimeout(res, 2));
  }
  const h = telLeven(s.legerS), g = telLeven(s.bond.leger);
  return { h: h.length, g: g.length, hl: Math.round(h.reduce((a, e) => a + e.leven, 0)), gl: Math.round(g.reduce((a, e) => a + e.leven, 0)), hash: s.vingerafdruk() };
}

const uit = [];
let poort = 8190;
for (const soort of ['ridder', 'boogschutter']) for (const wissel of [false, true]) {
  const relay = await startRelay({ poort });
  const kamer = 'EERL' + (uit.length + 2);
  const A = await pagina('host', kamer, poort); const G = await pagina('gast', kamer, poort);
  const [a, g] = await Promise.all([A.p.evaluate(proef, { wissel, n: 12, soort }), G.p.evaluate(proef, { wissel, n: 12, soort })]);
  console.log(soort, wissel ? 'host rechts' : 'host links', JSON.stringify(a));
  check(`${soort} ${wissel}: beide telefoons gelijk`, a.hash === g.hash);
  uit.push({ soort, wissel, ...a });
  await A.p.close(); await G.p.close(); relay.sluit(); poort++;
}
// Eerlijk: per soort scheelt de overmacht van de host niet structureel met die van de gast (in beide opstellingen dezelfde winnaar-kant is verdacht).
for (const soort of ['ridder', 'boogschutter']) {
  const [x, y] = uit.filter((u) => u.soort === soort);
  const voorHost = (u) => (u.h - u.g);
  console.log(soort, 'voordeel host (links, rechts):', voorHost(x), voorHost(y));
  check(`${soort}: geen vaste winnaar-kant (host wint niet in beide opstellingen ruim, gast ook niet)`, !(voorHost(x) >= 3 && voorHost(y) >= 3) && !(voorHost(x) <= -3 && voorHost(y) <= -3), `${voorHost(x)} ${voorHost(y)}`);
}
console.log(`duel_eerlijk185: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
