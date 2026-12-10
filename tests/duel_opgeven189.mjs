// 0.186.0: Surrender en Rematch in een online duel. De gast geeft op: de host wint, de gast ziet 'You surrendered'.
// Daarna tikken beide op Rematch en komen ze samen in een nieuwe kamer, met dezelfde rollen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8207'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: process.env.UIT ? 2 : 1 })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8207/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', duel: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

async function tot(p, stap) {
  return p.evaluate(async (n) => { const s = window.spel;
    for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
    let wacht = 0;
    while (s.bevelen.stap() < n && !s.netwerk.fout() && wacht < 4000) { const i = s.bevelen.stap(); s.stapVoorTest(1); if (s.bevelen.stap() === i) { wacht++; await new Promise((r) => setTimeout(r, 2)); } }
    return { stap: s.bevelen.stap(), knop: document.getElementById('knop-opnieuw').textContent, uitslag: s.strijd.uitslag(), h: s.vingerafdruk() }; }, stap);
}
const relay = await startRelay({ poort: 8208 });
const A = await pagina('host', 'GEVEN', 8208); const G = await pagina('gast', 'GEVEN', 8208);
const [a0, g0] = await Promise.all([tot(A.p, 30), tot(G.p, 30)]);
check('duel: de knop in de instellingen heet Surrender', a0.knop === 'Surrender' && g0.knop === 'Surrender', JSON.stringify([a0.knop, g0.knop]));
await G.p.evaluate(() => window.spel.bevelen.voer({ soort: 'opgeven' }));
const [a1, g1] = await Promise.all([tot(A.p, 80), tot(G.p, 80)]);
check('opgeven: zelfde uitslag op beide telefoons (host wint)', a1.uitslag === 'gewonnen' && g1.uitslag === 'gewonnen' && a1.h === g1.h, JSON.stringify([a1, g1]));
const einde = (p) => p.evaluate(() => ({ open: !document.getElementById('einde').hidden, titel: document.getElementById('einde-titel').textContent, tekst: document.getElementById('einde-tekst').textContent, verder: document.getElementById('einde-verder').textContent, verderZicht: !document.getElementById('einde-verder').hidden, opnieuw: document.getElementById('einde-opnieuw').textContent }));
const ea = await einde(A.p), eg = await einde(G.p);
check('host ziet Victory: de ander gaf op', ea.open && ea.titel === 'Victory!' && /surrendered/.test(ea.tekst), JSON.stringify(ea));
check('gast ziet You surrendered', eg.open && eg.titel === 'You surrendered', JSON.stringify(eg));
check('knoppen Rematch en Leave', [ea, eg].every((e) => e.verder === 'Rematch' && e.verderZicht && e.opnieuw === 'Leave'), JSON.stringify([ea, eg]));
// Rematch: eerst de gast, dan de host.
await G.p.click('#einde-verder');
await A.p.waitForFunction(() => /wants a rematch/.test(document.getElementById('einde-erbij').textContent), null, { timeout: 10000 }).catch(() => {});
if (process.env.UIT) { await A.p.screenshot({ path: `${process.env.UIT}/189_host_rematch.png` }); await G.p.screenshot({ path: `${process.env.UIT}/189_gast_opgegeven.png` }); }
check('host hoort dat de gast een rematch wil', /wants a rematch/.test(await A.p.evaluate(() => document.getElementById('einde-erbij').textContent)));
await A.p.click('#einde-verder');
const nieuw = async (p) => { for (let k = 0; k < 120; k++) { const r = await p.evaluate(() => { try { const m = JSON.parse(localStorage.getItem('burcht-banier.modus')); return window.spel && window.spel.bevelen && window.spel.strijd && window.spel.netwerk && m.online && m.online.kamer !== 'GEVEN' && window.spel.netwerk.sessie.isKlaar() ? m.online : null; } catch (e) { return null; } }).catch(() => null); if (r) return r; await p.waitForTimeout(500); } return null; };
const [na, ng] = await Promise.all([nieuw(A.p), nieuw(G.p)]);
check('rematch: beide in dezelfde nieuwe kamer, rollen gelijk', na && ng && na.kamer === ng.kamer && na.rol === 'host' && ng.rol === 'gast', JSON.stringify([na, ng]));
const [a2, g2] = await Promise.all([tot(A.p, 40), tot(G.p, 40)]);
check('rematch: nieuw potje loopt, geen uitslag, gelijk', !a2.uitslag && !g2.uitslag && a2.h === g2.h && a2.stap >= 40, JSON.stringify([a2, g2]));
check('geen paginafouten', !A.fouten.length && !G.fouten.length, [...A.fouten, ...G.fouten].join(' | ').slice(0, 500));
console.log(`duel_opgeven189: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
