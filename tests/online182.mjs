// 0.182.0: online lockstep (js/netwerk.js) tegen een testserver die Supabase Realtime nabootst (tests/hulp_relay.mjs).
// Twee pagina's: host (eigenaar 1) en gast (eigenaar 3, de bondgenoot) spelen samen Endless. Elk geeft alleen bevelen
// voor zijn eigen rijk. Ze rekenen allebei zelf; alleen de beurtberichten gaan via de server.
//   Ronde 1: snelle server. Ronde 2: trage server die 10% van de beurtberichten laat zoekraken (opnieuw vragen).
//   Ronde 3: een van de twee verandert stiekem zijn voorraad: de vingerafdruk moet het melden (desync).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8182'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const STAPPEN = Number(process.argv[2]) || 600;

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8182/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', endless: true, samen: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

// In de pagina: de test-bevelen registreren en wachten tot de ander er is (de verbinding zet main.js zelf op, uit modus.online).
async function verbind() {
  const s = window.spel;
  window.__desync = null;
  // test-bevelen: voorraad en leger als bevel, zodat beide kanten ze op dezelfde stap krijgen
  s.bevelen.registreer('proefVoorraad', (bv) => { const ec = bv.eigenaar === 3 ? s.bond.economie : s.economieS; for (const k of ['hout', 'steen', 'goud', 'planken']) if (k in ec.voorraad) ec.voorraad[k] += 300; return true; });
  s.bevelen.registreer('proefLeger', (bv) => { const l = bv.eigenaar === 3 ? s.bond.leger : s.legerS; l.geef('ridder', bv.vak, 8); l.geef('boogschutter', bv.vak + 2, 6); return true; });
  for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
  return { klaar: !!(s.netwerk && s.netwerk.sessie.isKlaar()), eigenaar: s.mijnEigenaar, gast: s.gastKant, paneelNa: s.netwerk ? s.netwerk.paneelOpen() : null };
}

// In de pagina: speel tot stap n, met eigen bevelen, zoals de knoppen ze geven: via de kijklagen (economie, leger, bouwer = MIJN rijk).
async function speel({ n, stiekem }) {
  const s = window.spel; const B = s.kaart.breedte;
  const r = { economie: s.economie, bouwer: s.bouwer, leger: s.leger };
  const mijn = s.mijnEigenaar; const start = s.kaart.start[mijn === 1 ? 0 : 1]; const richting = mijn === 1 ? 1 : -1;
  const vrijVak = (werk, ring) => { for (let d = ring; d < ring + 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue; const x = start.x + dx, y = start.y + dy; if (!r.bouwer.waaromNiet(x, y, s.bouwwerken[werk])) return y * B + x; } return -1; };
  const telling = {}; const geef = (bv) => { telling[bv.soort] = (telling[bv.soort] || 0) + 1; return s.bevelen.voer(bv); };
  const eigenSoldaten = () => r.leger.soldaten().filter((e) => !s.regels.soldaten[e.soldaat.sleutel].koning);
  let kazerne = -1; let vast = 0;
  while (s.bevelen.stap() < n && !(s.netwerk.fout())) {
    const i = s.bevelen.stap();
    if (i === 5 && !telling.proefVoorraad) geef({ soort: 'proefVoorraad' });
    if ((i === 12 || i === 300) && !telling['bouw@' + i]) { telling['bouw@' + i] = 1; for (const werk of ['houthakker', 'steengroeve', 'woning']) { const v = vrijVak(werk, 4); if (v >= 0) geef({ soort: 'bouw', werk, vakken: [v] }); } }
    if (i === 40 && !telling['kazerne']) { telling.kazerne = 1; const v = vrijVak('kazerne', 6); if (v >= 0) { kazerne = v; geef({ soort: 'bouw', werk: 'kazerne', vakken: [v] }); } }
    if (i === 60 && !telling.proefLeger) geef({ soort: 'proefLeger', vak: (start.y + 4) * B + start.x + 4 * richting });
    if (kazerne >= 0 && i % 100 === 70 && !telling['opl' + i]) { telling['opl' + i] = 1; geef({ soort: 'opleiden', sleutel: 'ridder', kazerne, opties: {} }); }
    const sold = eigenSoldaten();
    if (i % 100 === 80 && sold.length && !telling['st' + i]) { telling['st' + i] = 1; geef({ soort: 'stuur', wie: s.bevelen.nrs(sold.slice(0, Math.ceil(sold.length / 2))), x: start.x + 8 * richting, y: start.y + (i % 200 === 80 ? 3 : -3), formatie: i % 200 === 80 ? 'lijn' : 'blok' }); }
    if (stiekem && i === stiekem && !vast) { vast = 1; s.economieS.voorraad.hout += 1; }   // alleen op deze telefoon: desync
    s.stapVoorTest(1);
    if (s.bevelen.stap() === i) await new Promise((res) => setTimeout(res, 2));   // geblokkeerd: even op het net wachten
  }
  const fout = s.netwerk.fout();
  return { telling, stap: s.bevelen.stap(), h: s.vingerafdruk(), desync: fout ? { tekst: fout.titel } : null, wacht: 0, eigenaarsEenheden: [...new Set(r.leger.soldaten().map((e) => e.eigenaar || 1))].join(), log: s.bevelen.logboek().map((l) => `${l.s}:${l.bevel.eigenaar}:${l.bevel.soort}`).join('|'), soldaten: s.legerS.soldaten().length, bond: s.bond.leger.soldaten().length };
}

async function ronde(naam, opties, { stiekem = 0, n = STAPPEN } = {}) {
  const relay = await startRelay({ poort: 8199, ...opties });
  const kamer = 'TESTK';
  const A = await pagina('host', kamer, 8199); const Bp = await pagina('gast', kamer, 8199);
  const [ka, kb] = await Promise.all([A.p.evaluate(verbind), Bp.p.evaluate(verbind)]);
  check(`${naam}: beide kanten klaar (handdruk via de server)`, ka.klaar && kb.klaar, JSON.stringify({ ka, kb }));
  check(`${naam}: de gast bestuurt eigenaar 3, de host eigenaar 1, en het wachtpaneel is dicht`, ka.eigenaar === 1 && !ka.gast && kb.eigenaar === 3 && kb.gast && ka.paneelNa === false && kb.paneelNa === false, JSON.stringify({ ka, kb }));
  let a, c;
  if (ka.klaar && kb.klaar) [a, c] = await Promise.all([A.p.evaluate(speel, { n, stiekem: 0 }), Bp.p.evaluate(speel, { n, stiekem })]);
  await A.p.close(); await Bp.p.close(); relay.sluit();
  return { a, c, A, Bp, relay };
}

// Ronde 1
{
  const { a, c, A, Bp, relay } = await ronde('snel', {});
  if (a && c) {
    console.log('snel A', JSON.stringify({ stap: a.stap, h: a.h, telling: a.telling, wacht: a.wacht, soldaten: a.soldaten, bond: a.bond }));
    console.log('snel B', JSON.stringify({ stap: c.stap, h: c.h, telling: c.telling, wacht: c.wacht, soldaten: c.soldaten, bond: c.bond }));
    check('snel: beide op dezelfde stap', a.stap === c.stap && a.stap >= STAPPEN, `${a.stap} ${c.stap}`);
    check('snel: zelfde eindstand', a.h === c.h, `${a.h} ${c.h}`);
    check('snel: elke kant ziet alleen eigen soldaten in zijn kijklaag (host eigenaar 1, gast eigenaar 3)', a.eigenaarsEenheden === '1' && c.eigenaarsEenheden === '3', `${a.eigenaarsEenheden} ${c.eigenaarsEenheden}`);
    check('snel: bevelen van beide rijken uitgevoerd, in dezelfde volgorde', a.log === c.log && /:1:stuur/.test(a.log) && /:3:stuur/.test(a.log) && /:3:bouw/.test(a.log), a.log.slice(0, 200));
    check('snel: de vingerafdruk-controle zag geen verschil', !a.desync && !c.desync, JSON.stringify([a.desync, c.desync]));
    check('snel: opleiden werd door beide rijken gegeven en uitgevoerd', /:1:opleiden/.test(a.log) && /:3:opleiden/.test(a.log), a.log.slice(0, 200));
  }
  check('snel: geen fouten', !A.fouten.length && !Bp.fouten.length, [...A.fouten, ...Bp.fouten].join(' | '));
}
// Ronde 2: trage server met verlies
{
  const { a, c, A, Bp, relay } = await ronde('trage server met verlies', { vertraagMs: 30, verlies: 0.1 }, { n: Math.min(STAPPEN, 400) });
  if (a && c) {
    console.log('verlies', JSON.stringify({ stapA: a.stap, stapB: c.stap, hA: a.h, hB: c.h, wachtA: a.wacht, wachtB: c.wacht, verloren: relay.stats.verloren, berichten: relay.stats.berichten }));
    check('verlies: er zijn berichten zoekgeraakt', relay.stats.verloren > 3, relay.stats.verloren);
    check('verlies: toch dezelfde eindstand (opnieuw vragen werkt)', a.h === c.h && a.stap === c.stap, `${a.h} ${c.h}`);
    check('verlies: geen desync gemeld', !a.desync && !c.desync, JSON.stringify([a.desync, c.desync]));
  }
  check('verlies: geen fouten', !A.fouten.length && !Bp.fouten.length, [...A.fouten, ...Bp.fouten].join(' | '));
}
// Ronde 3: stiekeme verandering
{
  const { a, c } = await ronde('desync', {}, { stiekem: 130, n: 300 });
  if (a && c) {
    console.log('desync', JSON.stringify({ a: a.desync, c: c.desync, hA: a.h, hB: c.h }));
    check('desync: beide kanten melden het verschil', !!a.desync && !!c.desync, JSON.stringify([a.desync, c.desync]));
    check('desync: het paneel meldt "Out of sync"', a.desync && a.desync.tekst === 'Out of sync' && c.desync.tekst === 'Out of sync', JSON.stringify([a.desync, c.desync]));
    check('desync: gemeld bij de eerste controle na de wijziging (stap 200, de controle is om de 100 stappen)', a.stap >= 200 && a.stap <= 205 && c.stap >= 200 && c.stap <= 205, `${a.stap} ${c.stap}`);
    check('desync: het spel stopt (niet verder dan een paar stappen na de melding)', a.stap < 300 && c.stap < 300, `${a.stap} ${c.stap}`);
  }
}
console.log(`online182: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
