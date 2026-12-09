// 0.178.0: proef voor de bevelenlaag. Pagina A speelt een potje en geeft alles via bevelen.voer
// (bouwen, opleiden, sturen, Hold, aanvallen, belasting). Pagina B laadt hetzelfde potje en speelt alleen
// het logboek van A na. Gelijke vingerafdruk op elk tussenpunt = de bevelen dragen alles wat telt.
// Twee rondes: Standard tegen de bot (jij, eigenaar 1) en samen Endless (jij en je bondgenoot, eigenaar 3).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8178'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const STAPPEN = Number(process.argv[2]) || 4000;
const KEER = Number(process.argv[3]) || 1;   // zoveel keer herhalen (wisselvalligheid opsporen)

async function pagina(modus) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });   // alleen de test rekent: geen stap van de echte spellus ertussen
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8178/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  await p.evaluate((modus) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1');
    localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0,1,2,3,4,5,6,7,8,9,10] }));
    localStorage.setItem('burcht-banier.modus', JSON.stringify(modus));
    sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, modus);
  await p.reload(); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
  return { p, fouten };
}

// In de pagina: de proefbevelen. 'proefVoorraad' en 'proefLeger' zijn alleen voor de test (een rijk een startkapitaal
// en een leger geven), ook als bevel, zodat B ze op dezelfde stap krijgt.
function zetProef() {
  const s = window.spel;
  s.bevelen.registreer('proefVoorraad', (b) => { const ec = b.eigenaar === 3 ? s.bond.economie : s.economie; for (const k of ['hout', 'steen', 'goud', 'planken']) if (k in ec.voorraad) ec.voorraad[k] += 300; return true; });
  s.bevelen.registreer('proefLeger', (b) => { const l = b.eigenaar === 3 ? s.bond.leger : s.leger; l.geef('ridder', b.vak, 8); l.geef('boogschutter', b.vak + 2, 6); return true; });
}

const SPEEL = function (n) {
  const s = window.spel;
  const B = s.kaart.breedte;
  const tel0 = s.bevelen.stap();
  const rijken = [{ eig: 1, r: s, start: s.kaart.start[0], richting: 1 }];
  if (s.bond) rijken.push({ eig: 3, r: s.bond, start: s.kaart.start[1], richting: -1 });
  const vrijVak = (r, werk, start, ring) => {
    for (let d = ring; d < ring + 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      const x = start.x + dx, y = start.y + dy;
      if (!r.bouwer.waaromNiet(x, y, s.bouwwerken[werk])) return y * B + x;
    }
    return -1;
  };
  const tussen = [];
  const telling = {};
  const geef = (bevel) => { telling[bevel.soort] = (telling[bevel.soort] || 0) + 1; return s.bevelen.voer(bevel); };
  for (let i = 0; i < n; i++) {
    for (const { eig, r, start, richting } of rijken) {
      if (i === 5) geef({ soort: 'proefVoorraad', eigenaar: eig });
      if (i === 10) geef({ soort: 'belasting', eigenaar: eig, stand: 1 });
      if (i === 20 || i === 400) for (const werk of ['houthakker', 'steengroeve', 'boomgaard', 'woning']) { const v = vrijVak(r, werk, start, 4); if (v >= 0) geef({ soort: 'bouw', eigenaar: eig, werk, vakken: [v] }); }
      if (i === 60) { const v = vrijVak(r, 'kazerne', start, 6); if (v >= 0) { geef({ soort: 'bouw', eigenaar: eig, werk: 'kazerne', vakken: [v] }); r.proefKazerne = v; } }
      if (i === 200) geef({ soort: 'proefLeger', eigenaar: eig, vak: (start.y + 4) * B + start.x + 4 * richting });
      if (r.proefKazerne >= 0 && i % 300 === 250) geef({ soort: 'opleiden', eigenaar: eig, sleutel: 'ridder', kazerne: r.proefKazerne, opties: {} });
      const soldaten = r.leger.soldaten().filter((e) => !s.regels.soldaten[e.soldaat.sleutel].koning);
      if (i % 500 === 300 && soldaten.length) {
        const helft = soldaten.slice(0, Math.ceil(soldaten.length / 2));
        geef({ soort: 'stuur', eigenaar: eig, wie: s.bevelen.nrs(helft), x: start.x + 8 * richting, y: start.y + (i % 1000 === 300 ? 3 : -3), formatie: i % 1000 === 300 ? 'lijn' : 'blok' });
        geef({ soort: 'houd', eigenaar: eig, wie: s.bevelen.nrs(soldaten.slice(-3)), aan: i % 1000 === 300 });
      }
      if (i % 400 === 350 && soldaten.length) {
        const v = s.strijd.vijanden ? s.strijd.vijanden().find((e) => !e.dood) : null;
        if (v) geef({ soort: 'valAan', eigenaar: eig, wie: s.bevelen.nrs(soldaten), doel: v.nr });
      }
    }
    s.stapVoorTest(1);
    if (i % 500 === 499) tussen.push(s.vingerafdruk());
  }
  return { tel0, h: s.vingerafdruk(), tussen, telling, log: s.bevelen.logboek(), stapNr: s.strijd.stapNr(), soldaten: s.leger.soldaten().length, bond: s.bond ? s.bond.leger.soldaten().length : null, uitslag: s.strijd.uitslag() };
};

const NASPEEL = function ({ n, log, tel0A }) {
  const s = window.spel;
  const schuif = s.bevelen.stap() - tel0A;
  s.bevelen.zetSchrijven(false);
  s.bevelen.speelAf(log.map(({ s: st, bevel }) => ({ s: st + schuif, bevel })));
  const tussen = [];
  for (let i = 0; i < n; i++) { s.stapVoorTest(1); if (i % 500 === 499) tussen.push(s.vingerafdruk()); }
  return { h: s.vingerafdruk(), tussen, over: s.bevelen.wachtend(), soldaten: s.leger.soldaten().length, bond: s.bond ? s.bond.leger.soldaten().length : null };
};

for (let keer = 0; keer < KEER; keer++) for (const [naam, modus] of [
  ['Standard', { soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', tegenstander: 'mechteld' }],
  ['samen Endless', { soort: 'vrij', profiel: 'normaal', slagveld: 'midlands', endless: true, samen: true }],
]) {
  const A = await pagina(modus);
  await A.p.evaluate(zetProef);
  const a = await A.p.evaluate(SPEEL, STAPPEN);
  const Bp = await pagina(modus);
  await Bp.p.evaluate(zetProef);
  const c = await Bp.p.evaluate(NASPEEL, { n: STAPPEN, log: a.log, tel0A: a.tel0 });
  console.log(naam, 'A', JSON.stringify({ h: a.h, tussen: a.tussen, telling: a.telling, bevelen: a.log.length, soldaten: a.soldaten, bond: a.bond, uitslag: a.uitslag }));
  console.log(naam, 'B', JSON.stringify({ h: c.h, tussen: c.tussen, over: c.over, soldaten: c.soldaten, bond: c.bond }));
  check(`${naam}: begint op dezelfde stap`, a.tel0 === 0, a.tel0);
  check(`${naam}: bevelen gegeven (bouw, opleiden, stuur, houd)`, a.telling.bouw > 3 && a.telling.opleiden > 0 && a.telling.stuur > 0 && a.telling.houd > 0, JSON.stringify(a.telling));
  if (modus.samen) check(`${naam}: ook bevelen van de bondgenoot`, a.log.some((l) => l.bevel.eigenaar === 3 && l.bevel.soort === 'stuur'), '');
  check(`${naam}: alle bevelen nagespeeld`, c.over === 0, c.over);
  check(`${naam}: elk tussenpunt gelijk`, JSON.stringify(a.tussen) === JSON.stringify(c.tussen), `${a.tussen} vs ${c.tussen}`);
  check(`${naam}: zelfde eindstand`, a.h === c.h, `${a.h} vs ${c.h}`);
  check(`${naam}: geen fouten`, !A.fouten.length && !Bp.fouten.length, [...A.fouten, ...Bp.fouten].join(' | '));
  await A.p.close(); await Bp.p.close();
}
console.log(`bevelen178: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); process.exit(fout ? 1 : 0);
