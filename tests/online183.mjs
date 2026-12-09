// 0.182.0 stap D: menu Modes, Online, kamer maken en deelnemen; paneel met code; Leave; Duel en Find op slot.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8183'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
const relay = startRelay({ poort: 8184 });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const zicht = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, id);
async function nieuw() {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage();
  await autoVerder(p); p.fouten = []; p.on('pageerror', (e) => p.fouten.push(String(e)));
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  await p.goto('http://localhost:8183/?x=' + Date.now()); await p.waitForFunction(() => window.spel && window.spel.strijd);
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.onlineUrl', 'http://localhost:8184'); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd);
  return p;
}
const naarOnline = async (p) => { await p.tap('#titel-modes'); await p.tap('.keuze-kaart[data-id="online"]'); await p.waitForTimeout(300); };
const wachtSpel = (p) => p.waitForFunction(() => window.spel && window.spel.strijd && window.spel.netwerk, null, { timeout: 60000 });

const h = await nieuw();
await naarOnline(h);
check('Online toont vier kaarten', (await h.$$('.keuze-kaart')).length === 4);
await h.tap('.keuze-kaart[data-id="duel"]');
check('Duel zit op slot', !(await h.evaluate(() => !!window.spel.netwerk)));
await h.tap('.keuze-kaart[data-id="zoek"]');
check('Find zit op slot', !(await h.evaluate(() => !!window.spel.netwerk)));
await h.tap('.keuze-kaart[data-id="maak"]');
await wachtSpel(h);
const info = await h.evaluate(() => ({ rol: window.spel.netwerk.sessie.rol, code: window.spel.netwerk.kamer, bewaard: localStorage.getItem('burcht-banier.endlessModus') }));
check('host in kamer met geldige code', info.rol === 'host' && /^[A-HJ-NP-Z2-9]{5}$/.test(info.code), JSON.stringify(info));
check('bewaarde Endless blijft onaangeroerd', info.bewaard === null, info.bewaard);
check('paneel zichtbaar met code', await zicht(h, 'online-paneel') && (await h.evaluate(() => document.getElementById('online-code').textContent)).trim() === info.code);

// gast via de menukaart Join a room (prompt met de code)
const g = await nieuw();
await g.evaluate((c) => { window.prompt = () => c; }, info.code);
await naarOnline(g);
await g.tap('.keuze-kaart[data-id="doe"]');
await wachtSpel(g);
for (let i = 0; i < 200; i++) { if (await h.evaluate(() => window.spel.netwerk.sessie.isKlaar()) && await g.evaluate(() => window.spel.netwerk.sessie.isKlaar())) break; await h.waitForTimeout(50); }
check('host en gast verbonden', await h.evaluate(() => window.spel.netwerk.sessie.isKlaar()) && await g.evaluate(() => window.spel.netwerk.sessie.isKlaar()));
check('gast bestuurt eigenaar 3', (await g.evaluate(() => window.spel.mijnEigenaar)) === 3 && (await h.evaluate(() => window.spel.mijnEigenaar)) === 1);

// Leave: een kamer zonder gast; terug naar gewoon Endless, geen online meer
const l = await nieuw();
await naarOnline(l); await l.tap('.keuze-kaart[data-id="maak"]'); await wachtSpel(l);
await l.tap('#online-weg'); await l.waitForTimeout(500);
await l.waitForFunction(() => window.spel && window.spel.strijd);
check('Leave: geen netwerk meer', !(await l.evaluate(() => !!window.spel.netwerk)));
check('paneel verborgen als beide er zijn', !(await zicht(h, 'online-paneel')));

// slechte code bij Join
const s = await nieuw();
await s.evaluate(() => { window.prompt = () => 'abc'; });
await naarOnline(s); await s.tap('.keuze-kaart[data-id="doe"]'); await s.waitForTimeout(300);
check('slechte code wordt afgewezen', !(await s.evaluate(() => !!window.spel.netwerk)) && /room code/i.test(await s.evaluate(() => document.getElementById('titel-melding').textContent)));

check('geen paginafouten', [h, g, l, s].every((p) => p.fouten.length === 0), JSON.stringify([h, g, l, s].map((p) => p.fouten)));
console.log(`online183: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); if (relay && relay.sluit) relay.sluit(); process.exit(fout ? 1 : 0);
