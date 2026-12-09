// E (duel): online 1 tegen 1. Host = eigenaar 1 (team 0), gast = eigenaar 2 (team 1, de plek van rood), geen bot.
// Beide telefoons rekenen alles; alleen bevelen gaan via de testserver (tests/hulp_relay.mjs).
// Elk geeft zichzelf een leger en valt de koning van de ander aan. Controle: zelfde stand op beide telefoons,
// er wordt echt gevochten (doden aan beide kanten), en er valt een beslissing (een koning sneuvelt).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8185'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const STAPPEN = Number(process.argv[2]) || 3000;

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8185/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', duel: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

async function verbind() {
  const s = window.spel;
  s.bevelen.registreer('proefLeger', (bv) => {
    const l = bv.eigenaar === 1 ? s.legerS : s.bond.leger;
    for (let i = 0; i < 10; i++) l.geef('ridder', bv.vak); for (let i = 0; i < 6; i++) { l.geef('boogschutter', bv.vak); l.geef('zwaardvechter', bv.vak); } return true;
  });
  for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
  const K = s.kaart; const B = K.breedte;
  const tel = (e) => K.eigenaar.filter((v) => v === e).length;
  return { klaar: !!(s.netwerk && s.netwerk.sessie.isKlaar()), eigenaar: s.mijnEigenaar, gast: s.gastKant,
    tegen: !!s.strijd.tegenLeger(), bots: s.strijd.alleVijanden().length, tegels2: tel(2), tegels3: tel(3), B };
}

async function speel({ n }) {
  const s = window.spel; const B = s.kaart.breedte;
  const mijn = s.mijnEigenaar; const thuis = s.kaart.start[mijn === 1 ? 0 : 1]; const daar = s.kaart.start[mijn === 1 ? 1 : 0];
  const r = s.leger;   // kijklaag: mijn leger
  const gedaan = {};
  const koningVan = (lijst) => lijst.find((e) => !e.dood && s.regels.soldaten[e.soldaat.sleutel].koning);
  const anderLeger = mijn === 1 ? s.bond.leger : s.legerS;
  let doden = { mijn: 0, ander: 0 };
  while (s.bevelen.stap() < n && !s.netwerk.fout() && !s.strijd.uitslag()) {
    const i = s.bevelen.stap();
    if (i === 5 && !gedaan.leger) { gedaan.leger = 1; s.bevelen.voer({ soort: 'proefLeger', vak: (thuis.y + 3 * (mijn === 1 ? 1 : -1)) * B + thuis.x + 3 * (mijn === 1 ? 1 : -1) }); }
    // Midden van de kaart: elkaar tegenkomen; daarna (vanaf 400) de koning van de ander aanvallen.
    if (i === 30 && !gedaan.mars) { gedaan.mars = 1; const sold = r.soldaten().filter((e) => !s.regels.soldaten[e.soldaat.sleutel].koning);
      s.bevelen.voer({ soort: 'stuur', wie: s.bevelen.nrs(sold), x: Math.round((thuis.x + daar.x) / 2), y: Math.round((thuis.y + daar.y) / 2), formatie: 'blok' }); }
    if (i >= 400 && i % 200 === 0 && !gedaan['k' + i]) { gedaan['k' + i] = 1; const k = koningVan(anderLeger.soldaten());
      const sold = r.soldaten().filter((e) => !e.dood && !s.regels.soldaten[e.soldaat.sleutel].koning);
      if (k && sold.length) s.bevelen.voer({ soort: 'valAan', wie: s.bevelen.nrs(sold), doel: k.nr }); }
    s.stapVoorTest(1);
    if (s.bevelen.stap() === i) await new Promise((res) => setTimeout(res, 2));
  }
  const fout = s.netwerk.fout();
  return { stap: s.bevelen.stap(), h: s.vingerafdruk(), desync: fout ? fout.titel : null, uitslag: s.strijd.uitslag() || null,
    host: s.legerS.soldaten().length, gast: s.bond.leger.soldaten().length,
    koningHost: !!koningVan(s.legerS.soldaten()), koningGast: !!koningVan(s.bond.leger.soldaten()),
    log: s.bevelen.logboek().map((l) => `${l.s}:${l.bevel.eigenaar}:${l.bevel.soort}`).join('|') };
}

const relay = await startRelay({ poort: 8186 });
const A = await pagina('host', 'DUELA', 8186); const G = await pagina('gast', 'DUELA', 8186);
const [ka, kg] = await Promise.all([A.p.evaluate(verbind), G.p.evaluate(verbind)]);
console.log('verbind', JSON.stringify({ ka, kg }));
check('duel: beide klaar', ka.klaar && kg.klaar);
check('duel: host eigenaar 1, gast eigenaar 2 (rood)', ka.eigenaar === 1 && kg.eigenaar === 2 && kg.gast);
check('duel: geen bot (geen vijanden van rood), wel een tegenspeler', ka.bots === 0 && kg.bots === 0 && ka.tegen && kg.tegen, JSON.stringify([ka.bots, kg.bots]));
check('duel: de burcht van de gast is van eigenaar 2, niets van eigenaar 3', ka.tegels2 > 0 && ka.tegels3 === 0, JSON.stringify([ka.tegels2, ka.tegels3]));
let a, g;
if (ka.klaar && kg.klaar) [a, g] = await Promise.all([A.p.evaluate(speel, { n: STAPPEN }), G.p.evaluate(speel, { n: STAPPEN })]);
if (a && g) {
  console.log('A', JSON.stringify({ ...a, log: a.log.slice(0, 200) }));
  console.log('G', JSON.stringify({ ...g, log: g.log.slice(0, 200) }));
  check('duel: zelfde stap en zelfde stand op beide telefoons', a.stap === g.stap && a.h === g.h, `${a.stap}/${g.stap} ${a.h}/${g.h}`);
  check('duel: geen desync', !a.desync && !g.desync, JSON.stringify([a.desync, g.desync]));
  check('duel: bevelen van beide kanten in dezelfde volgorde', a.log === g.log && /:1:valAan|:1:stuur/.test(a.log) && /:2:stuur/.test(a.log), a.log.slice(0, 300));
  check('duel: er is gevochten (beide legers kleiner dan 23)', a.host < 23 && a.gast < 23, `${a.host} ${a.gast}`);
  check('duel: een koning is gevallen en er is een uitslag', !!a.uitslag && a.uitslag === g.uitslag && (!a.koningHost || !a.koningGast), JSON.stringify([a.uitslag, a.koningHost, a.koningGast]));
}
check('duel: geen paginafouten', !A.fouten.length && !G.fouten.length, [...A.fouten, ...G.fouten].join(' | ').slice(0, 600));
console.log(`duel184: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
