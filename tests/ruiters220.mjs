// 0.220.0: drie nieuwe Store-ruiters: Heavy Lancer (zwarelansier), Scout Rider (verkenner), Shadow Rider (schaduwruiter).
// node tests/ruiters220.mjs   (screenshots in UIT, standaard /tmp/ruiters220)
// Alle getallen zijn startwaarden voor een testronde, niet gespeeld.
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
let chromium;
try { ({ chromium } = await import('/home/claude/.npm-global/lib/node_modules/playwright/index.mjs')); } catch (e) { const { createRequire } = await import('module'); ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); }
const POORT = 8420;
const UIT = process.env.UIT || '/tmp/ruiters220';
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

  // --- Gegevens ---
  const def = await p.evaluate(() => { const s = window.spel.regels.soldaten; const g = (k) => s[k]; return { l: g('zwarelansier'), v: g('verkenner'), s: g('schaduwruiter'), mk: g('ruiter') }; });
  check('Heavy Lancer: charge 400% (Mounted Knight 250%), traag, 3 plekken', def.l.charge.keer === 4 && def.mk.charge.keer === 2.5 && def.l.snelheid < def.mk.snelheid && def.l.legerPlekken === 3 && def.l.kazerne === 'stal', JSON.stringify(def.l));
  check('Scout Rider: snelste, minste leven, groot zicht', def.v.snelheid > def.mk.snelheid && def.v.leven < 40 && def.v.zicht >= 12 && def.v.doorzien >= 8 && def.v.kazerne === 'stal', JSON.stringify(def.v));
  check('Shadow Rider: stal, verborgen, eerste klap 300%, in bos', def.s.kazerne === 'stal' && def.s.eersteSlag === 3 && def.s.verborgen > 0 && def.s.schaduw === true, JSON.stringify(def.s));
  check('Alle drie: tarwe als voer, perStal 5, geen limiet van 2 of 4', [def.l, def.v, def.s].every((d) => d.kosten.tarwe > 0 && d.perStal === 5 && d.maxPerLeger >= 1000));

  // --- Store ---
  await p.evaluate(() => document.getElementById('titel-winkel') && document.getElementById('titel-winkel').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="troepen"]').click());
  await p.waitForFunction(() => document.querySelectorAll('#winkel .winkel-kaart.troep').length >= 5, null, { timeout: 8000 });
  await p.waitForTimeout(300);
  const kaarten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.troep')].map((k) => ({ naam: k.querySelector('.draai-voor .winkel-naam').textContent, soort: [...k.classList].find((c) => c.startsWith('soort-kaart-')), prijs: (k.querySelector('.winkel-koop') || {}).textContent, doek: !!k.querySelector('canvas.troep-doek') })));
  const kl = (n) => kaarten.find((k) => k.naam === n) || {};
  check('Store: drie nieuwe kaarten met figuur', ['Heavy Lancer', 'Scout Rider', 'Shadow Rider'].every((n) => kl(n).doek), JSON.stringify(['Heavy Lancer', 'Scout Rider', 'Shadow Rider'].map(kl)));
  check('Store: kleur Heavy Lancer en Scout Rider normal (groen), Shadow Rider magic (paars)', kl('Heavy Lancer').soort === 'soort-kaart-normal' && kl('Scout Rider').soort === 'soort-kaart-normal' && kl('Shadow Rider').soort === 'soort-kaart-magic', JSON.stringify([kl('Heavy Lancer').soort, kl('Scout Rider').soort, kl('Shadow Rider').soort]));
  const scrollNaar = (n) => p.evaluate((nm) => { const k = [...document.querySelectorAll('#winkel .winkel-kaart.troep')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === nm); k.scrollIntoView({ block: 'start', inline: 'center' }); }, n);
  await scrollNaar('Scout Rider'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${UIT}/220-store-voor.png` });
  await p.evaluate(() => { for (const nm of ['Heavy Lancer', 'Scout Rider', 'Shadow Rider']) [...document.querySelectorAll('#winkel .winkel-kaart.troep')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === nm).querySelector('.draai-binnen').click(); });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${UIT}/220-store-achter.png` });
  const koop = (naam) => p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-kaart.troep')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === n); k.querySelector('.winkel-koop').click(); }, naam);
  for (const n of ['Heavy Lancer', 'Scout Rider', 'Shadow Rider']) { await koop(n); await p.waitForTimeout(200); await koop(n); await p.waitForTimeout(300); }
  const s = await schat();
  check('Store: kopen kost 3500 Crowns, 2500 Crowns en 55 diamanten', ['troep:zwarelansier', 'troep:verkenner', 'troep:schaduwruiter'].every((x) => (s.bezit || []).includes(x)) && s.goud === 9000 - 3500 - 2500 && s.diamanten === 200 - 55, JSON.stringify(s));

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
    const { OBJECT } = await import('/js/kaart.js');
    const B = kaart.breedte, H = kaart.hoogte, s0 = kaart.start[0];
    const vrij = (x, y) => x > 1 && y > 1 && x < B - 2 && y < H - 2 && wegvinder.isVrij(x, y, 0);
    const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
    const uit = {};
    // vrije rij van 14 tegels
    let rij = null;
    for (let d = 4; d < 30 && !rij; d++) for (let dx = -d; dx <= d && !rij; dx++) {
      const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d;
      if (Array.from({ length: 14 }, (_, k) => k).every((k) => vrij(x + k, y) && vrij(x + k, y + 1))) rij = { x, y };
    }
    if (!rij) return { fout: 'geen rij' };
    const vak = (dx, dy = 0) => (rij.y + dy) * B + rij.x + dx;
    // 1. Heavy Lancer: eerst echt een rit van 9 tegels op bevel, dan pas een tegenstander vlak voor hem (charge telt gelopen tegels)
    const lans = leger.zetOp('zwarelansier', vak(0));
    lans.leven = 5000; lans.levenMax = 5000;
    leger.kies([lans]); leger.stuur(rij.x + 9, rij.y);
    stap(20 * 8);
    uit.lansAfgelegd = lans.krijg ? lans.krijg.afgelegd : null;
    if (lans.soldaat) lans.soldaat.doel = -1;   // de rit is klaar: hij mag weer vechten
    if (lans.pad) lans.pad = null;
    const dummy = strijd.maakHeld('ridder', Math.round(lans.y - 0.5) * B + Math.round(lans.x - 0.5) + 3);
    dummy.leven = 5000; dummy.levenMax = 5000;
    let eerste = 0, v0 = dummy.leven;
    for (let i = 0; i < 20 * 20 && !eerste; i++) { stap(1); if (dummy.leven < v0) eerste = v0 - dummy.leven; }
    uit.lansEerste = eerste;
    uit.lansKwetsbaar = lans.kwetsbaarTot > 0 && lans.kwetsbaarKeer;
    stap(2);
    uit.lansTraag = lans.loopKeer;
    // incasseren: een klap van 10 doet 15 zolang hij kwetsbaar is
    const l1 = lans.leven; strijd.raak(lans, 10, dummy); uit.lansSchadeKwetsbaar = l1 - lans.leven;
    stap(20 * 6);
    uit.lansWeerNormaal = lans.loopKeer;
    const l2 = lans.leven; strijd.raak(lans, 10, dummy); uit.lansSchadeNormaal = l2 - lans.leven;
    // tweede klap: gewone schade (geen aanloop)
    uit.lansTweede = 0; { const v1 = dummy.leven; for (let i = 0; i < 40 && !uit.lansTweede; i++) { stap(1); if (dummy.leven < v1) uit.lansTweede = v1 - dummy.leven; } }
    lans.dood = true; lans.leven = 0; dummy.dood = true; dummy.leven = 0;
    stap(3);
    // 2. Scout Rider ontmaskert een sluipmoordenaar en een vermomde Lysbet
    const sluip = strijd.maakHeld('sluipmoordenaar', vak(12));
    sluip.leven = 5000;
    const eigen = leger.zetOp('zwaardvechter', vak(12, 1));
    eigen.leven = 5000;
    stap(40);
    uit.sluipZonder = !!sluip.gezienDoorZiener;
    const sc = leger.zetOp('verkenner', vak(6, 1));
    stap(40);
    uit.sluipMet = !!sluip.gezienDoorZiener;
    uit.scoutSnelheid = sc.krijg ? sc.krijg.def.snelheid : null;
    sluip.dood = true; sluip.leven = 0;
    // vermomde Lysbet van rood
    const lys = strijd.maakHeld('lysbet', vak(11));
    if (lys) {
      lys.vermomdTot = 1e9;
      stap(40);
      uit.lysOntmaskerd = !(lys.vermomdTot > 1e8);
      lys.dood = true; lys.leven = 0;
    }
    sc.dood = true; sc.leven = 0; eigen.dood = true; eigen.leven = 0;
    stap(3);
    // 3. Shadow Rider: onzichtbaar in het bos, zichtbaar in het open, eerste klap 300%
    let boom = null;
    for (let y = 3; y < H - 3 && !boom; y++) for (let x = 3; x < B - 3 && !boom; x++) {
      if (kaart.object[y * B + x] !== OBJECT.BOOM) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vrij(x + dx, y + dy)) { boom = { x: x + dx, y: y + dy }; break; }
    }
    uit.boom = !!boom;
    if (boom) {
      const sr = leger.zetOp('schaduwruiter', boom.y * B + boom.x);
      stap(5);
      uit.schaduwBos = { inBos: sr.inBos, verborgen: sr.verborgen };
      sr.dood = true; sr.leven = 0;
      stap(2);
    }
    const sr2 = leger.zetOp('schaduwruiter', vak(0));
    stap(5);
    uit.schaduwOpen = { inBos: sr2.inBos, verborgen: sr2.verborgen };
    sr2.dood = true; sr2.leven = 0;
    stap(2);
    // eerste klap 300%: tegen een dummy zonder boom in de buurt (open rij)
    const dm = strijd.maakHeld('ridder', vak(2));
    dm.leven = 5000; dm.levenMax = 5000;
    const sr3 = leger.zetOp('schaduwruiter', vak(0));
    sr3.leven = 5000; sr3.levenMax = 5000;
    let h1 = 0, h2 = 0; let l = dm.leven;
    for (let i = 0; i < 20 * 10 && !h2; i++) { stap(1); if (dm.leven < l) { const d = l - dm.leven; if (!h1) h1 = d; else h2 = d; l = dm.leven; } }
    uit.schaduwKlappen = [h1, h2];
    return uit;
  });
  console.log(JSON.stringify(r));
  check('Heavy Lancer: eerste klap na aanloop is minstens 3x een gewone klap', r.lansEerste >= 3 * Math.max(1, r.lansTweede), JSON.stringify([r.lansAfgelegd, r.lansEerste, r.lansTweede]));
  check('Heavy Lancer: na de klap kwetsbaar (1,5x) en traag (0,4x)', r.lansKwetsbaar === 1.5 && Math.abs(r.lansTraag - 0.4) < 0.01 && r.lansSchadeKwetsbaar >= 14, JSON.stringify([r.lansKwetsbaar, r.lansTraag, r.lansSchadeKwetsbaar]));
  check('Heavy Lancer: na 4 s weer normaal', Math.abs(r.lansWeerNormaal - 1) < 0.01 && r.lansSchadeNormaal === 10, JSON.stringify([r.lansWeerNormaal, r.lansSchadeNormaal]));
  check('Scout Rider onthult de Assassin binnen 9 tegels (zonder hem niet)', r.sluipZonder === false && r.sluipMet === true, JSON.stringify([r.sluipZonder, r.sluipMet]));
  check('Scout Rider doorziet de vermomming van Lysbet', r.lysOntmaskerd === true, String(r.lysOntmaskerd));
  check('Shadow Rider: in het bos verborgen', r.boom && r.schaduwBos && r.schaduwBos.inBos === true && r.schaduwBos.verborgen === true, JSON.stringify(r.schaduwBos));
  check('Shadow Rider: in het open niet verborgen', r.schaduwOpen && r.schaduwOpen.verborgen === false, JSON.stringify(r.schaduwOpen));
  check('Shadow Rider: eerste klap 300%, tweede gewoon', r.schaduwKlappen && r.schaduwKlappen[0] >= r.schaduwKlappen[1] * 2.5, JSON.stringify(r.schaduwKlappen));

  // --- Beeld in het spel: een rijtje van de drie, blauw en rood ---
  await p.evaluate(async () => {
    const { leger, kaart, wegvinder, camera, strijd } = window.spel;
    const B = kaart.breedte, s0 = kaart.start[0];
    let x0 = -1, y0 = -1;
    for (let d = 4; d < 20 && x0 < 0; d++) for (let dx = -d; dx <= d && x0 < 0; dx++) { const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + d; if ([0, 1, 2, 3, 4, 5].every((k) => wegvinder.isVrij(x + k, y, 0) && wegvinder.isVrij(x + k, y + 2, 0))) { x0 = x; y0 = y; } }
    ['zwarelansier', 'verkenner', 'schaduwruiter'].forEach((sl, i) => { const e = leger.zetOp(sl, y0 * B + x0 + i * 2); if (e) { e.leven = e.levenMax = 5000; } });
    ['zwarelansier', 'verkenner', 'schaduwruiter'].forEach((sl, i) => { const e = strijd.maakHeld(sl, (y0 + 2) * B + x0 + i * 2); if (e) e.leven = e.levenMax = 5000; });
    const iso = await import('/js/iso.js');
    const w = iso.rasterNaarWereld(x0 + 3, y0 + 1);
    for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; }
    camera.zetZoom(2.2); camera.kijkNaar(w.x, w.y);
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${UIT}/220-spel.png` });
} catch (e) { console.log('FOUT uitzondering', e.stack || e.message); fout++; }
check('geen pagina-fouten', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
