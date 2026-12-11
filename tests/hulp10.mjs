// Level 10 Mournkeep: gewoon bouwlevel, 300 verdedigers, de grote aanval van Ottger, hulp van drie helden (ook als je er al een kocht), Aleid, Start over.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const srv = spawn('python3', ['-m', 'http.server', '8302'], { cwd: '/home/claude/burcht-en-banier', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0;
const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
await p.goto('http://localhost:8302/?x=' + Date.now()); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8, 9] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 10 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht();
await p.waitForFunction(() => document.getElementById('verhaalbeeld').hidden, null, { timeout: 60000 }).catch(() => {});
if (await p.isVisible('#missie-begin')) await p.click('#missie-begin');
await p.waitForTimeout(1000);
const a = await p.evaluate(() => { const s = window.spel; const L = s.leger.lijst.filter((e) => !e.dood);
  return { B: s.kaart.breedte, jij: L.length, rood: s.strijd.alleVijanden().filter((e) => !e.dood).length,
    muur: s.strijd.alleVijanden().filter((e) => e.torenPost && e.opMuur).length, slaapt: s.strijd.slaapt(), hamer: document.getElementById('knop-hamer').hidden }; });
check('kaart van 128 x 128', a.B === 128, a.B);
check('je begint met alleen je koning: geen startleger', a.jij <= 2, a.jij);
check('gewoon bouwlevel: het bouwmenu is er', a.hamer === false);
check('ongeveer 220 verdedigers (0.178.0: lichter dan 300)', a.rood >= 200 && a.rood <= 260, a.rood);
check('zestig man of meer op de muren', a.muur >= 55, a.muur);
check('het kasteel is wakker (geen slaapstand)', a.slaapt === false);
const n = await p.evaluate(() => { const t = {}; for (const e of window.spel.strijd.alleVijanden()) if (!e.dood) t[e.vijand] = (t[e.vijand] || 0) + 1; return t; });
check('Beul en Ravenmagiër alleen als held: elk precies één bij rood', n.beul === 1 && n.ravenmagier === 1, JSON.stringify(n));
const helden = await p.evaluate(() => { const s = window.spel; const m = s.kaart.start[1]; return s.strijd.alleVijanden().filter((e) => e.baas).map((e) => ({ s: e.vijand, d: Math.hypot(e.x - m.x, e.y - m.y), leven: e.leven })); });
check('beide helden staan naast Ottger en zijn taai', helden.length === 2 && helden.every((h) => h.d < 6 && h.leven >= 1400), JSON.stringify(helden));
const exe = await p.evaluate(() => { const s = window.spel; const r = s.strijd.alleVijanden().find((e) => !e.dood && !e.opMuur && e.garnizoen && !e.baas); const B = s.kaart.breedte;
  const b = s.leger.geef('beul', Math.floor(r.y) * B + Math.floor(r.x) + 1, 3); if (!b) return { geen: true };
  b.x = r.x + 1; b.y = r.y; b.pad = null;
  const buren = s.strijd.alleVijanden().filter((e) => !e.dood && !e.baas && !e.opMuur && Math.hypot(e.x - b.x, e.y - b.y) <= 2.4); buren.forEach((e) => { e.leven = e.levenMax; });
  const voor = buren.map((e) => e.leven);
  const fout = s.strijd.heldDaad(b);
  const tweede = s.strijd.heldDaad(b);
  for (let i = 0; i < 40; i++) s.strijd.stap();
  const gewond = buren.filter((e, i) => e.dood || e.leven < voor[i]).length;
  return { fout, tweede, n: buren.length, gewond }; });
check('Wervelslag raakt meerdere vijanden om de Beul heen', exe.fout === '' && exe.n >= 2 && exe.gewond >= 2 && /not ready/.test(exe.tweede), JSON.stringify(exe));
// Kettingbliksem: een ravenmagiër van jou schiet op een groepje van rood; meer dan één man raakt gewond.
const keten = await p.evaluate(() => { const s = window.spel; const r = s.strijd.alleVijanden().filter((e) => !e.dood && !e.opMuur && e.garnizoen && !e.baas);
  const doel = r[0]; const groep = r.slice(1, 4); const B = s.kaart.breedte;
  groep.forEach((g, i) => { g.x = doel.x + 0.8 * (i + 1) * (i % 2 ? 1 : -1); g.y = doel.y + 0.3; g.pad = null; });
  const m = s.leger.geef('ravenmagier', Math.floor(doel.y) * B + Math.floor(doel.x) + 5, 4); if (!m) return { geen: true };
  for (const g of s.strijd.alleVijanden()) { g.leven = g.levenMax; }
  let effecten = 0; for (let i = 0; i < 60; i++) { s.strijd.stap(); effecten = Math.max(effecten, s.strijd.effecten.filter((f) => f.soort === 'bliksem').length); }
  return { gewond: s.strijd.alleVijanden().filter((g) => g.dood || g.leven < g.levenMax).length, effecten }; });
check('kettingbliksem raakt meer dan één man', keten.gewond >= 2 && keten.effecten >= 2, JSON.stringify(keten));

// De grote aanval en de hulp.
const h0 = await p.evaluate(() => window.spel.hulp.stand());
check('voor de tijd: nog geen aanval', h0.gestuurd === false && h0.geroepen === false, JSON.stringify(h0));
const w1 = await p.evaluate(() => window.spel.hulp.wieKomt());
check('zonder gekochte held komen alle drie: Rutger, Mechteld en Aleid', w1.join() === 'rutger,mechteld,aleid', w1.join());
const g = await p.evaluate(() => { const s = window.spel; const al = new Set(s.strijd.alleVijanden()); const voor = s.strijd.garnizoen().length; const n = s.hulp.lanceer(); const na = s.strijd.garnizoen().length;
  const uit = s.strijd.alleVijanden().filter((e) => e.aanvalGestuurd && !e.dood).length; window.__vers = s.strijd.alleVijanden().filter((e) => !al.has(e)); return { voor, na, n, uit, vers: window.__vers.length, stand: s.hulp.stand() }; });
check('de grote aanval (0.201.0: drie keer zo groot): 120 tot 240 man, het kasteel wordt dunner', g.n >= 120 && g.n <= 240 && g.voor - g.na >= 100 && g.uit + g.vers === g.n && g.stand.gestuurd && g.stand.aantal === g.n, JSON.stringify(g));
// Je hebt Rutger al gekocht (heldenzaal): dan komen alleen Mechteld en Aleid. Rutger blijft jouw held.
const k = await p.evaluate(() => { const s = window.spel; const st = s.kaart.start[0]; const plek = st.y * s.kaart.breedte + st.x;
  s.leger.geef('rutger', plek, 6);   // geeft hij als gekochte held (zoals de heldenzaal)
  const komt = s.hulp.wieKomt();
  const nu = s.hulp.roepHulp();
  const L = s.leger.lijst.filter((e) => !e.dood);
  const gasten = L.filter((e) => e.gast && s.leger.soorten[e.soldaat.sleutel].held).map((e) => e.soldaat.sleutel).sort();
  const eigen = s.leger.heldenStand().map((x) => x.sleutel).find((x) => x === 'rutger');
  const held = !!s.leger.held() && !s.leger.held().gast;   // (in deze test lopen er ook nog een Beul en Ravenmagiër van de vorige checks rond)
  return { komt, nu, gasten, eigen, held, rutgers: L.filter((e) => e.soldaat.sleutel === 'rutger').length }; });
check('al een held gekocht: de andere twee komen', k.komt.join() === 'mechteld,aleid' && k.nu.join() === 'mechteld,aleid', JSON.stringify(k));
check('de gasthelden zijn gasten: Rutger blijft jouw held', k.gasten.join() === 'aleid,mechteld' && k.eigen === 'rutger' && k.held === true && k.rutgers === 1, JSON.stringify(k));
// Aleid: Schildmuur, en haar aura.
const al = await p.evaluate(() => { const s = window.spel; const a = s.leger.lijst.find((e) => !e.dood && e.soldaat.sleutel === 'aleid'); const m = s.leger.lijst.find((e) => !e.dood && e.soldaat.sleutel === 'mechteld');
  m.x = a.x + 1; m.y = a.y; const r = s.strijd.heldDaad(a); const tweede = s.strijd.heldDaad(a);
  for (let i = 0; i < 12; i++) s.strijd.stap();
  return { r, tweede, schild: m.schildTot > 0, auraTot: m.auraTot > 0 }; });
check('Aleid: Shield Wall beschermt de mannen naast haar', al.r === '' && /not ready/.test(al.tweede) && al.schild, JSON.stringify(al));
check('Aleid: haar aura beschermt (tot een seconde)', al.auraTot === true, JSON.stringify(al));
const vers = await p.evaluate(() => { const s = window.spel; const j = s.kaart.start[0]; const nieuw = window.__vers;
  const klik = () => { for (let i = 0; i < 12 && s.gids.kaartOpen(); i++) document.querySelector('#gids-kaart button').click(); };   // door de gesprekken heen klikken
  const d0 = nieuw.map((e) => Math.hypot(e.x - j.x, e.y - j.y)); for (let i = 0; i < 60; i++) { klik(); s.stapVoorTest(10); }
  const nader = nieuw.filter((e, i) => Math.hypot(e.x - j.x, e.y - j.y) < d0[i] - 1).length; return { n: nieuw.length, nader, dood: nieuw.filter((e) => e.dood).length, d0: d0.map(Math.round).join(), d1: nieuw.map((e) => Math.round(Math.hypot(e.x - j.x, e.y - j.y))).join() }; });
check('verse Zwarte Garde vult de aanval aan en marcheert op je burcht af', vers.n >= 10 && vers.nader >= vers.n * 0.6, JSON.stringify(vers));
// Zonder gekochte held en met tijd erbij: de hulp komt vanzelf als de aanvallers dichtbij zijn.
await p.evaluate(() => { window.spel.hulp.wis(); });
const w = await p.evaluate(() => window.spel.hulp.stand());
check('Start over: de grote aanval komt weer op zijn tijd', w.gestuurd === false && w.geroepen === false && w.helden.length === 0, JSON.stringify(w));
check('geen scriptfouten', fouten.length === 0, fouten.join('|'));
console.log('ok', ok, 'fout', fout);
srv.kill(); await b.close();
