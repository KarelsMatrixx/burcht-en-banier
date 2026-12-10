// Stap F: Find an opponent via het menu, twee spelers in de lobby (testserver tests/hulp_relay.mjs).
// Beide tikken op Find an opponent; ze moeten elkaar vinden, samen in een duel komen en verbonden zijn.
// Daarnaast: Cancel stopt het zoeken (geen koppeling met wie stopte).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8197'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
const relay = await startRelay({ poort: 8198 });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const zicht = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, id);
async function nieuw(klaar = [0, 1, 2, 3]) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
  await autoVerder(p); p.fouten = []; p.on('pageerror', (e) => p.fouten.push(String(e)));
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  await p.goto('http://localhost:8197/?x=' + Date.now()); await p.waitForFunction(() => window.spel && window.spel.strijd);
  await p.evaluate((klaar) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar })); localStorage.setItem('burcht-banier.onlineUrl', 'http://localhost:8198'); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); }, klaar);
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd);
  return p;
}
const zoek = async (p) => { await p.tap('#titel-battle'); await p.tap('.keuze-kaart[data-id="standard"]'); await p.waitForTimeout(300); await p.tap('.keuze-kaart[data-id="zoek"]'); };
const inDuel = (p) => p.waitForFunction(() => window.spel && window.spel.netwerk && window.spel.netwerk.sessie.isKlaar(), null, { timeout: 60000 }).then(() => true, () => false);

// Cancel
const c = await nieuw();
await zoek(c); await c.waitForTimeout(800);
check('zoeken: paneel Finding an opponent', await zicht(c, 'online-paneel') && /Finding an opponent/.test(await c.evaluate(() => document.getElementById('online-titel').textContent)));
await c.tap('#online-weg'); await c.waitForTimeout(500);
check('Cancel: paneel weg', !(await zicht(c, 'online-paneel')));

// Twee spelers vinden elkaar
const a = await nieuw(); const g = await nieuw();
await Promise.all([zoek(a), zoek(g)]);
const [ka, kg] = await Promise.all([inDuel(a), inDuel(g)]);
check('twee spelers: allebei in een verbonden duel', ka && kg);
if (ka && kg) {
  const [ia, ig] = await Promise.all([a, g].map((p) => p.evaluate(() => ({ kamer: window.spel.netwerk.kamer, ik: window.spel.mijnEigenaar, duel: !!window.spel.strijd.tegenLeger(), veld: window.spel.modus.slagveld }))));
  check('twee spelers: zelfde kamer, de een eigenaar 1, de ander 2, en het is een duel', ia.kamer === ig.kamer && ia.ik + ig.ik === 3 && ia.duel && ig.duel && ia.veld === ig.veld, JSON.stringify([ia, ig]));
}
// wie stopte (c) is niet gekoppeld
check('wie Cancel deed, zit niet in een potje', !(await c.evaluate(() => !!window.spel.netwerk)));
check('geen paginafouten', [a, g, c].every((p) => p.fouten.length === 0), JSON.stringify([a, g, c].map((p) => p.fouten)));
console.log(`zoeken187: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
