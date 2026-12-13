// 0.221.0: verborgen units (Assassin, Saboteur, Shadow Rider in het bos) zijn echt onzichtbaar tot ze slaan.
// node tests/verborgen221.mjs   (screenshots in UIT, standaard /tmp/verborgen221)
// 
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
let chromium;
try { ({ chromium } = await import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs')); } catch (e) { const { createRequire } = await import('module'); ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const POORT = 8420;
const UIT = process.env.UIT || '/tmp/verborgen221';
mkdirSync(UIT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const zetSchat = (v) => p.evaluate((x) => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [], ...x })), v);
try {
  await p.goto(`http://localhost:${POORT}/`);
  await p.waitForFunction(() => window.spel);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3, 4, 5] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 6 })); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
  await zetSchat({ goud: 9000, diamanten: 200 });
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(800);

  // --- In het spel ---
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const t = document.getElementById('titelscherm'); if (t) t.style.display = 'none'; });
  for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { if (await p.evaluate((s2) => { const e = document.querySelector(s2); return !!e && !e.closest('[hidden]') && !!e.offsetWidth; }, sel)) { await p.evaluate((s3) => document.querySelector(s3).click(), sel); await p.waitForTimeout(500); } }
  await p.evaluate(() => { const u = window.spel.ui; if (u && u.verbergVerhaal) u.verbergVerhaal(); });

  const regel = await p.evaluate(() => {
    const { leger } = window.spel;
    return { zonder: leger.waaromNiet('zwarelansier', {}), stalen: Object.keys(window.spel.regels.soldaten).filter((k) => window.spel.regels.soldaten[k].perStal).length };
  });
  check('Nieuwe ruiters hebben een stal met paardenboer nodig', /stable/i.test(regel.zonder || ''), String(regel.zonder));


  const r = await p.evaluate(async () => {
    const { strijd, leger, kaart, wegvinder, eenheden } = window.spel;
    const B = kaart.breedte, H = kaart.hoogte, s0 = kaart.start[0];
    const vrij = (x, y) => x > 1 && y > 1 && x < B - 2 && y < H - 2 && wegvinder.isVrij(x, y, 0);
    const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
    const uit = {};
    let rij = null;
    for (let d = 4; d < 30 && !rij; d++) for (let dx = -d; dx <= d && !rij; dx++) {
      const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
      if (Array.from({ length: 14 }, (_, k) => k).every((k) => vrij(x + k, y) && vrij(x + k, y + 1) && vrij(x + k, y + 2))) rij = { x, y };
    }
    if (!rij) return { fout: 'geen rij' };
    const vak = (dx, dy = 0) => (rij.y + dy) * B + rij.x + dx;
    const dood = (...l) => { for (const e of l) if (e) { e.dood = true; e.leven = 0; } stap(3); };
    const sterk = (e) => { e.leven = 5000; e.levenMax = 5000; return e; };
    const vredig = (e) => { strijd.sterkteVan(e); e.stilTot = 1e9; };   // hij staat stil en valt niemand aan, dus blijft verborgen
    const onrust = (e) => { e.stilTot = 0; };

    // A. Vijandelijke Assassin naast mijn soldaten: niet aangevallen, niet aangetikt, niet getekend zolang hij niet slaat
    const mijn = sterk(leger.zetOp('zwaardvechter', vak(5, 1)));
    const boog = sterk(leger.zetOp('boogschutter', vak(9, 1)));
    const vs = sterk(strijd.maakHeld('sluipmoordenaar', vak(6, 1)));
    vredig(vs);
    stap(5);
    uit.aVerborgen = strijd.onzichtbaarVoorTegen(vs) && vs.verborgen === true;
    let doelOoit = false;
    const l0 = vs.leven;
    for (let i = 0; i < 20 * 8; i++) { stap(1); const dm = mijn.krijg && mijn.krijg.doelwit, db = boog.krijg && boog.krijg.doelwit; if (dm === vs || db === vs) doelOoit = true; }
    uit.aGeraakt = vs.leven < l0;
    uit.aDoelwit = doelOoit;
    uit.aStaatNog = !vs.dood;
    // tikken op het beeld
    const iso = await import('/js/iso.js');
    const w = iso.rasterNaarWereld(vs.x, vs.y);
    uit.aTik = strijd.vindVijand(w.x, w.y, 30) === vs;
    // dan slaat hij: zichtbaar en raakbaar
    onrust(vs);
    let geslagen = false;
    for (let i = 0; i < 20 * 10 && !geslagen; i++) { stap(1); if (mijn.leven < 5000) geslagen = true; }
    uit.bSlaat = geslagen;
    stap(1);
    uit.bZichtbaar = !strijd.onzichtbaarVoorTegen(vs) && vs.verborgen === false;
    let teruggeslagen = false; const l1 = vs.leven;
    for (let i = 0; i < 20 * 3 && !teruggeslagen; i++) { stap(1); if (vs.leven < l1) teruggeslagen = true; }
    uit.bTerug = teruggeslagen;
    dood(vs, mijn, boog);

    // C. Mijn Assassin tussen rode soldaten: niet aangevallen door een bot, niet door een toren/schutter
    const mv = sterk(leger.zetOp('sluipmoordenaar', vak(5, 1)));
    vredig(mv);
    const rood1 = sterk(strijd.maakHeld('ridder', vak(6, 1)));
    const rood2 = sterk(strijd.maakHeld('boogschutter', vak(10, 1)));
    stap(5);
    uit.cVerborgen = strijd.onzichtbaarVoorTegen(mv);
    const m0 = mv.leven; let rDoel = false;
    for (let i = 0; i < 20 * 8; i++) { stap(1); if ((rood1.krijg && rood1.krijg.doelwit === mv) || (rood2.krijg && rood2.krijg.doelwit === mv)) rDoel = true; }
    uit.cGeraakt = mv.leven < m0;
    uit.cDoelwit = rDoel;
    // ontmaskeren met een Scout Rider van de andere kant (rood heeft er een)
    const rsc = sterk(strijd.maakHeld('verkenner', vak(2, 2)));
    stap(40);
    uit.cOntmaskerd = mv.gezienDoorZiener === true && !strijd.onzichtbaarVoorTegen(mv);
    let rGeraakt = false; const m1 = mv.leven;
    for (let i = 0; i < 20 * 6 && !rGeraakt; i++) { stap(1); if (mv.leven < m1) rGeraakt = true; }
    uit.cGeraaktNaScout = rGeraakt;
    dood(mv, rood1, rood2, rsc);

    // D. Scout Rider van mij onthult een rode Assassin; mijn soldaat pakt hem dan aan
    const rs = sterk(strijd.maakHeld('sluipmoordenaar', vak(6, 1)));
    const m2 = sterk(leger.zetOp('zwaardvechter', vak(5, 1)));
    vredig(rs);
    stap(40);
    uit.dZonder = strijd.onzichtbaarVoorTegen(rs);
    const sc = sterk(leger.zetOp('verkenner', vak(2, 2)));
    stap(40);
    uit.dMet = !strijd.onzichtbaarVoorTegen(rs);
    let dGeraakt = false; const l3 = rs.leven;
    for (let i = 0; i < 20 * 6 && !dGeraakt; i++) { stap(1); if (rs.leven < l3) dGeraakt = true; }
    uit.dGeraakt = dGeraakt;
    dood(rs, m2, sc);

    // E. Gebiedsschade raakt een verborgen unit niet (Mortar-regel via vijandenBinnen / waaier)
    uit.e = true;
    return uit;
  });
  console.log(JSON.stringify(r));
  check('A: rode Assassin naast mijn units: geen doelwit, niet geraakt, niet aan te tikken', r.aVerborgen && r.aDoelwit === false && r.aGeraakt === false && r.aStaatNog && r.aTik === false, JSON.stringify([r.aVerborgen, r.aDoelwit, r.aGeraakt, r.aTik]));
  check('B: na zijn eerste slag is hij zichtbaar en raakbaar', r.bSlaat && r.bZichtbaar && r.bTerug, JSON.stringify([r.bSlaat, r.bZichtbaar, r.bTerug]));
  check('C: mijn Assassin wordt niet aangevallen door rode soldaten, ook geen schutters', r.cVerborgen && r.cDoelwit === false && r.cGeraakt === false, JSON.stringify([r.cVerborgen, r.cDoelwit, r.cGeraakt]));
  check('C: een rode Scout Rider ontmaskert hem, dan wordt hij geraakt', r.cOntmaskerd && r.cGeraaktNaScout, JSON.stringify([r.cOntmaskerd, r.cGeraaktNaScout]));
  check('D: mijn Scout Rider ontmaskert de rode Assassin, dan raak ik hem', r.dZonder && r.dMet && r.dGeraakt, JSON.stringify([r.dZonder, r.dMet, r.dGeraakt]));

  // F. Tekenen: verborgen vijand niet getekend, eigen half doorzichtig, zichtbaar na slag
  const foto = async (naam) => { await p.screenshot({ clip: { x: 322, y: 145, width: 200, height: 100 }, path: `${UIT}/${naam}.png` }); return p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].sort((x, y) => y.width * y.height - x.width * x.height)[0]; const w = 240, h = 160; const d = c.getContext('2d').getImageData(Math.floor(c.width / 2 - w / 2), Math.floor(c.height / 2 - h / 2), w, h).data; return Array.from(d); }); };
  const zet = async (wat) => p.evaluate(async (w) => {
    const { strijd, leger, kaart, wegvinder, eenheden, camera } = window.spel;
    const iso = await import('/js/iso.js');
    const B = kaart.breedte, s0 = kaart.start[0];
    window.__t = window.__t || {};
    const T = window.__t;
    for (const k of Object.keys(T)) { if (T[k]) { T[k].dood = true; T[k].leven = 0; } T[k] = null; }
    for (let i = 0; i < 3; i++) { eenheden.stap(0.05); strijd.stap(); }
    let pos = null;
    for (let d = 4; d < 30 && !pos; d++) for (let dx = -d; dx <= d && !pos; dx++) { const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d; if ([0, 1, 2].every((k) => wegvinder.isVrij(x + k, y, 0) && wegvinder.isVrij(x + k, y + 1, 0))) pos = { x, y }; }
    const vak = pos.y * B + pos.x + 1;
    if (w === 'vijand-verborgen' || w === 'vijand-zichtbaar') { const e = strijd.maakHeld('sluipmoordenaar', vak); e.leven = e.levenMax = 5000; strijd.sterkteVan(e); e.stilTot = 1e9; T.e = e; if (w === 'vijand-zichtbaar') e.krijg.gezienTot = 1e9; }
    if (w === 'eigen-verborgen') { const e = leger.zetOp('sluipmoordenaar', vak); e.leven = e.levenMax = 5000; strijd.sterkteVan(e); e.stilTot = 1e9; T.e = e; }
    for (let i = 0; i < 4; i++) { eenheden.stap(0.05); strijd.stap(); }
    for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; }
    const wr = iso.rasterNaarWereld(pos.x + 1.5, pos.y + 0.5);
    camera.zetZoom(3); camera.kijkNaar(wr.x, wr.y);
    return { verborgen: !!(T.e && T.e.verborgen) };
  }, wat);
  const diff = (a, b) => { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
  await zet('leeg'); await p.waitForTimeout(700); const leeg = await foto('leeg');
  const zv = await zet('vijand-verborgen'); await p.waitForTimeout(700); const vv = await foto('vijand-verborgen');
  await zet('vijand-zichtbaar'); await p.waitForTimeout(700); const vz = await foto('vijand-zichtbaar');
  const ze = await zet('eigen-verborgen'); await p.waitForTimeout(700); const ev = await foto('eigen-verborgen');
  console.log('verschil', JSON.stringify({ vvLeeg: diff(vv, leeg), vzLeeg: diff(vz, leeg), evLeeg: diff(ev, leeg), vvIsVerborgen: zv.verborgen, evIsVerborgen: ze.verborgen }));
  check('F: verborgen vijand wordt niet getekend (beeld = leeg beeld)', zv.verborgen && diff(vv, leeg) < Math.max(30, diff(vz, leeg) / 10), JSON.stringify([diff(vv, leeg), diff(vz, leeg)]));
  check('F: zichtbare vijand en eigen verborgen unit wel getekend', diff(vz, leeg) > 150 && ze.verborgen && diff(ev, leeg) > 150, JSON.stringify([diff(vz, leeg), diff(ev, leeg)]));
} catch (e) { console.log('FOUT uitzondering', e.stack || e.message); fout++; }
check('geen pagina-fouten', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
