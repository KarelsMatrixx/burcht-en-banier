// 0.185.0: Store-troepen in een duel. Host en gast krijgen gespiegeld dezelfde Store-troepen en vechten midden op de kaart.
// Controle: beide telefoons gelijk, en de bijzondere krachten (honden, spiegelbeelden, trom, schild, geesten, mortier)
// werken voor de gast net zo als voor de host.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { startRelay } from './hulp_relay.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8205'], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };

async function pagina(rol, kamer, poort) {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await autoVerder(p);
  await p.addInitScript(() => { globalThis.alleenTestStappen = true; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
  await p.goto('http://localhost:8205/'); await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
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
  const mx = Math.floor(B / 2), my = Math.floor(K.hoogte / 2);
  const legerVan = (eig) => (eig === 1 ? s.legerS : s.bond.leger);
  const kant = (eig) => (eig === 1 ? -1 : 1);
  s.bevelen.registreer('proefVoorraad', (bv) => { const ec = bv.eigenaar === 1 ? s.economieS : s.bond.economie; for (const k of ['hout', 'steen', 'goud', 'planken', 'ijzer']) if (k in ec.voorraad) ec.voorraad[k] += 900; return true; });
  s.bevelen.registreer('proefTroepen', (bv) => {
    const l = legerVan(bv.eigenaar); const k = kant(bv.eigenaar);
    const v = (dx, dy = 0) => (my + dy) * B + mx + k * dx;
    for (const [sl, dx, dy] of [['pavese', 4, -1], ['trommelaar', 6, 0], ['hondenmeester', 6, 2], ['illusionist', 7, -2], ['schildweefster', 7, 1], ['geestroeper', 8, 0], ['doornheks', 7, 3], ['gifpop', 6, -3]]) l.geef(sl, v(dx, dy), 3);
    for (let i = 0; i < 6; i++) l.geef('ridder', v(4, i - 3), 1);
    for (let i = 0; i < 4; i++) l.geef('boogschutter', v(8, i - 2), 1);
    l.geef('ingenieur', v(14, 6), 1);
    return true;
  });
  for (let i = 0; i < 400 && !(s.netwerk && s.netwerk.sessie.isKlaar()); i++) await new Promise((r) => setTimeout(r, 25));
  const ik = s.mijnEigenaar; const gedaan = {};
  const piek = { 1: {}, 2: {} };
  const meet = (eig) => { const p = piek[eig]; const lijst = legerVan(eig).soldaten().filter((e) => !e.dood);
    const tel = (f) => lijst.filter(f).length; const stap = s.strijd.stapNr ? s.strijd.stapNr() : 0;
    const zet = (k, w) => { p[k] = Math.max(p[k] || 0, w); };
    zet('honden', tel((e) => e.soldaat.sleutel === s.regels.soldaten.hondenmeester.honden.sleutel));
    zet('schijn', tel((e) => e.schijn)); zet('geest', tel((e) => e.geest)); zet('ward', tel((e) => e.wardHp > 0));
    zet('trom', tel((e) => e.tromTot > 0)); zet('pavese', tel((e) => e.paveseTot > 0)); zet('mortier', tel((e) => e.soldaat.sleutel === 'mortier'));
    const ww = lijst.find((e) => e.soldaat.sleutel === 'schildweefster'); if (ww && !p.wwPos) p.wwPos = [Math.round(ww.x), Math.round(ww.y), mx, my]; zet('wwLeeft', ww ? 1 : 0);
    zet('vreemd', tel((e) => (e.eigenaar || 1) !== eig)); };
  const mortierVak = (eig) => { const k = kant(eig); for (let d = 12; d < 20; d++) for (let dy = 3; dy <= 9; dy++) { const v = (my + dy) * B + mx + k * d; if (s.strijd.mortierPlekOk(v, eig === 1 ? 0 : 1)) return v; } return -1; };
  while (s.bevelen.stap() < n && !s.netwerk.fout()) {
    const i = s.bevelen.stap();
    if (i === 3 && !gedaan.v) { gedaan.v = 1; s.bevelen.voer({ soort: 'proefVoorraad' }); }
    if (i === 6 && !gedaan.t) { gedaan.t = 1; s.bevelen.voer({ soort: 'proefTroepen' }); }
    if (i === 20 && !gedaan.m) { gedaan.m = 1; const ing = legerVan(ik).soldaten().filter((e) => !e.dood && e.soldaat.sleutel === 'ingenieur');
      window.__mortier = s.bevelen.voer({ soort: 'mortier', wie: s.bevelen.nrs(ing), vak: mortierVak(ik) }); }
    if (i === 30 && !gedaan.a) { gedaan.a = 1; const wie = legerVan(ik).soldaten().filter((e) => !e.dood && /ridder|hondenmeester|pavese|gifpop/.test(e.soldaat.sleutel));
      s.bevelen.voer({ soort: 'stuur', wie: s.bevelen.nrs(wie), x: mx - kant(ik) * 3, y: my, opMuur: false, formatie: 'blok' }); }
    s.stapVoorTest(1);
    if (i % 5 === 0) { meet(1); meet(2); }
    if (s.bevelen.stap() === i) await new Promise((res) => setTimeout(res, 2));
  }
  return { stap: s.bevelen.stap(), h: s.vingerafdruk(), desync: s.netwerk.fout() ? s.netwerk.fout().titel : null, piek, mortierAntwoord: window.__mortier === undefined ? null : window.__mortier,
    meldingen: s.ui.logboek().map((m) => m.tekst) };
}

const relay = await startRelay({ poort: 8206 });
const A = await pagina('host', 'TRPEN', 8206); const G = await pagina('gast', 'TRPEN', 8206);
const [a, g] = await Promise.all([A.p.evaluate(speel, { n: 700 }), G.p.evaluate(speel, { n: 700 })]);
console.log('A', JSON.stringify(a.piek), a.mortierAntwoord, '| G', g.mortierAntwoord);
check('troepen: beide telefoons gelijk', a.h === g.h && a.stap === g.stap && !a.desync && !g.desync, `${a.h} ${g.h} ${a.desync} ${g.desync}`);
check('troepen: piekwaarden gelijk op beide telefoons', JSON.stringify(a.piek) === JSON.stringify(g.piek), JSON.stringify([a.piek, g.piek]));
const H = a.piek[1], Gp = a.piek[2];
for (const k of ['honden', 'schijn', 'trom', 'pavese', 'ward', 'mortier']) check(`troepen: ${k} werkt voor de host`, H[k] > 0, JSON.stringify(H));
for (const k of ['honden', 'schijn', 'trom', 'pavese', 'ward', 'mortier']) check(`troepen: ${k} werkt voor de gast`, Gp[k] > 0, JSON.stringify(Gp));
check('troepen: geesten van de Spirit Caller aan beide kanten (of niemand gesneuveld bij een caller)', (H.geest > 0) === (Gp.geest > 0), JSON.stringify([H.geest, Gp.geest]));
check('troepen: geen soldaten van de ander in een leger', !H.vreemd && !Gp.vreemd, JSON.stringify([H.vreemd, Gp.vreemd]));
check('troepen: geen paginafouten', A.fouten.length === 0 && G.fouten.length === 0, JSON.stringify([A.fouten, G.fouten]));
console.log(`duel_troepen188: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill(); relay.sluit(); process.exit(fout ? 1 : 0);
