// E5: belegering door de gast in een duel. De host bouwt een stuk muur; de gast (team 1) zet er een ladder tegen,
// stuurt soldaten de muur op en laat een ram op een ander stuk beuken. Beide telefoons moeten gelijk blijven.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8195'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8195/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate(({ rol, kamer, poort }) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.onlineUrl', `http://localhost:${poort}`);
    localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', duel: true, online: { kamer, rol, t: Date.now() } }));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, { rol, kamer, poort });
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

async function speel({ n }) {
  const s = window.spel; const K = s.kaart; const B = K.breedte;
  const st = K.start[0];
  // De muur van de host: een rechte lijn van 7 stukken, 5 tegels oostelijk van zijn burcht.
  const mx = st.x + 5;
  const muur = []; for (let dy = -3; dy <= 3; dy++) muur.push({ x: mx, y: st.y + dy });
  s.bevelen.registreer('proefVoorraad', (bv) => { const ec = bv.eigenaar === 1 ? s.economieS : s.bond.economie; for (const k of ['hout', 'steen', 'goud', 'planken']) if (k in ec.voorraad) ec.voorraad[k] += 500; return true; });
  s.bevelen.registreer('proefBeleg', (bv) => {
    const l = s.bond.leger; const v = (st.y) * B + mx + 4;
    l.geef('ladder', v, 4); l.geef('ram', v + 2 * B, 4); l.geef('ingenieur', v + 6, 3); l.geef('ingenieur', v + 6, 3); for (let i = 0; i < 6; i++) l.geef('ridder', v, 5); return true;
  });
  for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
  const ik = s.mijnEigenaar; const gedaan = {};
  const sold = (sl) => s.bond.leger.soldaten().filter((e) => !e.dood && e.soldaat.sleutel === sl);
  const ladderVak = (st.y - 1) * B + mx, ramVak = (st.y + 2) * B + mx;
  while (s.bevelen.stap() < n && !s.netwerk.fout()) {
    const i = s.bevelen.stap();
    if (i === 3 && !gedaan.v) { gedaan.v = 1; s.bevelen.voer({ soort: 'proefVoorraad' }); }
    if (ik === 1 && i === 10 && !gedaan.m) { gedaan.m = 1; s.bevelen.voer({ soort: 'bouw', werk: 'muur', vakken: muur.map((t) => t.y * B + t.x) }); }
    if (ik === 2 && i === 15 && !gedaan.b) { gedaan.b = 1; s.bevelen.voer({ soort: 'proefBeleg' }); }
    if (ik === 2 && i === 40 && !gedaan.l) { gedaan.l = 1;
      s.bevelen.voer({ soort: 'ladder', wie: s.bevelen.nrs(sold('ladder')), vak: ladderVak });
      s.bevelen.voer({ soort: 'valBouwAan', wie: s.bevelen.nrs(sold('ram')), vak: ramVak }); }
    if (ik === 2 && i === 60 && !gedaan.t) { gedaan.t = 1;
      let tv = -1; for (let d = 9; d < 14 && tv < 0; d++) for (let dy = -2; dy <= 2 && tv < 0; dy++) { const v = (st.y + dy) * B + mx + d; if (s.strijd.trebuchetPlekOk(v, 1)) tv = v; }
      window.__treb = s.bevelen.voer({ soort: 'trebuchet', wie: s.bevelen.nrs(sold('ingenieur')), vak: tv }); }
    if (ik === 2 && i >= 200 && i % 50 === 0 && !gedaan['s' + i] && s.strijd.ladders().some((l) => l.team === 1 && l.vak === ladderVak)) { gedaan['s' + i] = 1;
      s.bevelen.voer({ soort: 'stuur', wie: s.bevelen.nrs(sold('ridder')), x: mx, y: st.y - 1, opMuur: true, formatie: 'blok' }); }
    s.stapVoorTest(1);
    if (s.bevelen.stap() === i) await new Promise((res) => setTimeout(res, 2));
  }
  const muurNu = muur.filter((t) => K.object[t.y * B + t.x] !== 0 && K.eigenaar[t.y * B + t.x] === 1).length;
  const ram = s.strijd.levenOp(ramVak);
  return { stap: s.bevelen.stap(), h: s.vingerafdruk(), desync: s.netwerk.fout() ? s.netwerk.fout().titel : null, muurNu,
    ladder: s.strijd.ladders().filter((l) => l.team === 1).map((l) => l.vak), ladderVak,
    opMuur: s.bond.leger.soldaten().filter((e) => !e.dood && e.opMuur && K.eigenaar[Math.floor(e.y) * B + Math.floor(e.x)] === 1).length,
    meldingen: s.ui.logboek().map((m) => m.tekst), stijl: s.duelStijl,
    treb: s.strijd.trebuchetStand(1).n, trebAntwoord: window.__treb === undefined ? null : window.__treb,
    ramDoel: ram ? `${ram.leven}/${ram.max}` : 'weg', ramObject: K.object[ramVak] };
}

const relay = await startRelay({ poort: 8196 });
const A = await pagina('host', 'BELEG', 8196); const G = await pagina('gast', 'BELEG', 8196);
const [a, g] = await Promise.all([A.p.evaluate(speel, { n: 900 }), G.p.evaluate(speel, { n: 900 })]);
console.log('A', JSON.stringify(a));
check('beleg: beide telefoons gelijk', a.h === g.h && a.stap === g.stap && !a.desync && !g.desync, `${a.h} ${g.h}`);
check('beleg: de host heeft een muur gebouwd', a.muurNu >= 5 || a.ramObject === 0, a.muurNu);
check('beleg: de gast zette een ladder tegen de muur van de host', a.ladder.includes(a.ladderVak), JSON.stringify(a.ladder));
check('beleg: soldaten van de gast staan op de muur van de host', a.opMuur > 0, a.opMuur);
check('beleg: de ram van de gast beschadigt of sloopt een stuk muur', a.ramDoel === 'weg' || a.ramObject === 0 || Number(a.ramDoel.split('/')[0]) < Number(a.ramDoel.split('/')[1]), a.ramDoel);
check('beleg: de ingenieurs van de gast bouwden een trebuchet', a.treb >= 1 || g.treb >= 1, JSON.stringify([a.treb, g.treb, g.trebAntwoord]));
check('meldingen: de gast hoort dat zijn ladder staat, de host niet', g.meldingen.some((t) => /ladder stands against the enemy's wall/.test(t)) && !a.meldingen.some((t) => /ladder stands against/.test(t)), JSON.stringify([a.meldingen.slice(-8), g.meldingen.slice(-8)]));
check('meldingen: de host hoort dat de vijand een ladder tegen zijn muur zet, de gast niet', a.meldingen.some((t) => /enemy is setting a ladder against your wall/.test(t)) && !g.meldingen.some((t) => /setting a ladder against your wall/.test(t)));
check('meldingen: niemand ziet "red" in een duel', ![...a.meldingen, ...g.meldingen].some((t) => /\bred\b/i.test(t)), JSON.stringify([...a.meldingen, ...g.meldingen].filter((t) => /\bred\b/i.test(t))));
check('stijl: beide telefoons dezelfde kleuren, host blauw en gast rood (niets gekocht)', a.stijl && g.stijl && JSON.stringify(a.stijl) === JSON.stringify(g.stijl) && a.stijl.hostKleur === '#2f5fc4' && a.stijl.gastKleur === '#c23a2e', JSON.stringify([a.stijl, g.stijl]));
check('beleg: geen paginafouten', !A.fouten.length && !G.fouten.length, [...A.fouten, ...G.fouten].join(' | ').slice(0, 500));
console.log(`duel_beleg186: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
