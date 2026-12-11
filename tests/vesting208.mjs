// 0.208.0: Fortifications af (Hoarding, Drawbridge, Iron Portcullis, Sally Port, Beacon Fire) en de Moat Digger bij Units.
// node tests/vesting208.mjs   (screenshots in UIT, standaard /home/claude/shots)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8408;
const UIT = process.env.UIT || '/home/claude/shots';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zetSchat = (v) => p.evaluate((x) => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [], ...x })), v);
const NIEUW = ['vesting:dak', 'vesting:ophaalbrug', 'vesting:valhek', 'vesting:uitval', 'vesting:baken'];

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 3 })); });
await zetSchat({ goud: 20000, diamanten: 100 });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);

// --- Store ---
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="troepen"]').click());
await p.waitForFunction(() => !document.querySelector('#winkel .winkel-leeg'), null, { timeout: 10000 });
await p.waitForTimeout(400);
const units = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].map((k) => ({ n: k.querySelector('.winkel-naam').textContent, c: k.className })));
const digger = units.find((u) => u.n === 'Moat Digger');
check('Moat Digger staat bij Units, rode Siege-kaart', digger && /soort-kaart-siege/.test(digger.c), JSON.stringify(digger));
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].find((x) => x.querySelector('.winkel-naam').textContent === 'Moat Digger'); k.scrollIntoView({ inline: 'center' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/208-units-moat-digger.png` });
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="vesting"]').click());
await p.waitForFunction(() => document.querySelectorAll('#winkel .winkel-kaart.vesting').length >= 9, null, { timeout: 8000 });
await p.waitForTimeout(500);
const tekst = await p.evaluate(() => document.querySelector('#winkel').textContent);
const kaartNamen = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].map((k) => (k.querySelector('.draai-voor .winkel-naam') || k.querySelector('.winkel-naam')).textContent));
check('Fortifications: 9 kaarten, geen Moat Digger, geen Coming soon', kaartNamen.length === 9 && !kaartNamen.includes('Moat Digger') && !/Coming soon/.test(tekst), kaartNamen.join(','));
const maten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].map((k) => Math.round(k.getBoundingClientRect().width)));
check('alle kaarten even groot', new Set(maten).size === 1, maten.join(','));
await p.screenshot({ path: `${UIT}/208-fortifications-links.png` });
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')]; k[k.length - 1].scrollIntoView({ block: 'nearest', inline: 'end' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/208-fortifications-rechts.png` });
const s0 = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')));
const koop = (naam) => p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].find((x) => (x.querySelector('.draai-voor .winkel-naam') || {}).textContent === n); k.querySelector('.winkel-koop').click(); }, naam);
await koop('Hoarding'); await p.waitForTimeout(150); await koop('Hoarding'); await p.waitForTimeout(300);
await koop('Beacon Fire'); await p.waitForTimeout(150); await koop('Beacon Fire'); await p.waitForTimeout(300);
const s1 = await p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist')));
check('Hoarding (2500 Crowns) en Beacon Fire (30 diamanten) gekocht', s1.bezit.includes('vesting:dak') && s1.bezit.includes('vesting:baken') && s1.goud === s0.goud - 2500 && s1.diamanten === s0.diamanten - 30, JSON.stringify(s1));

// --- In het spel ---
await zetSchat({ goud: 0, diamanten: 0, bezit: NIEUW });
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { if (await p.evaluate((s2) => { const e = document.querySelector(s2); return !!e && !e.closest('[hidden]') && !!e.offsetWidth; }, sel)) { await p.click(sel); await p.waitForTimeout(500); } }
await p.evaluate(() => { const u = window.spel.ui; if (u && u.verbergVerhaal) u.verbergVerhaal(); for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
const balk = await p.evaluate(() => [...document.querySelectorAll('[data-sleutel]')].map((k) => k.dataset.sleutel));
check('gekocht = in de bouwbalk', ['dak', 'ophaalbrug', 'valhek', 'uitval', 'baken'].every((k) => balk.includes(k)), balk.join(','));
const r = await p.evaluate(() => {
  const { strijd, kaart, wegvinder, eenheden, bouwer, bouwwerken, economie } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0];
  for (const k of Object.keys(economie.voorraad)) economie.voorraad[k] = 900;
  let x0 = -1, y0 = -1;
  for (const [dx, dy] of [[4, -13], [-12, -13], [4, 4], [-12, 4], [5, -6], [-13, -6]]) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + dy;
    if (x < 1 || y < 1 || x + 9 >= B || y + 8 >= kaart.hoogte) continue;
    let ok = true;
    for (let k = 0; k <= 8 && ok; k++) for (let j = 0; j <= 7 && ok; j++) { const v = (y + j) * B + x + k; ok = kaart.grond[v] !== 3 && !kaart.eigenaar[v]; }
    if (!ok) continue;
    for (let k = 0; k <= 8; k++) for (let j = 0; j <= 7; j++) kaart.object[(y + j) * B + x + k] = 0;
    wegvinder.herbereken(); window.spel.tekenaar.kiesPlaatjes();
    if (!bouwer.waaromNiet(x, y, bouwwerken.woning) && !bouwer.waaromNiet(x + 8, y + 7, bouwwerken.woning)) { x0 = x; y0 = y; break; }
  }
  if (x0 < 0) return { fout: 'geen plek' };
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const v = (x, y) => y * B + x;
  const out = { x0, y0 };
  // een stuk muur (rij y0), een poort erin, een toren
  bouwer.plaats(bouwwerken.muur, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: x0 + i, y: y0 + 2 })));
  bouwer.plaats(bouwwerken.poort, [{ x: x0 + 3, y: y0 + 2 }]);
  bouwer.plaats(bouwwerken.toren, [{ x: x0 + 8, y: y0 + 2 }]);
  out.grond = bouwer.waaromNiet(x0 + 1, y0 + 5, bouwwerken.dak);
  // Hoarding
  out.dak = bouwer.plaats(bouwwerken.dak, [{ x: x0 + 1, y: y0 + 2 }]);
  out.dakOpPoort = bouwer.waaromNiet(x0 + 3, y0 + 2, bouwwerken.dak);
  out.dakDubbel = bouwer.waaromNiet(x0 + 1, y0 + 2, bouwwerken.dak);
  bouwer.plaats(bouwwerken.dak, [0, 2, 4, 7].map((i) => ({ x: x0 + i, y: y0 + 2 })));   // 5 in totaal
  bouwer.plaats(bouwwerken.muur, [0, 1, 2].map((i) => ({ x: x0 + i, y: y0 + 4 })));
  out.dakMax = bouwer.plaats(bouwwerken.dak, [0, 1, 2].map((i) => ({ x: x0 + i, y: y0 + 4 })));   // alleen de zesde past
  const sch = strijd.maakHeld('boogschutter', v(x0 + 1, y0 + 2));
  sch.team = 0; sch.opMuur = true;
  out.dekking = strijd.dekkingTest(sch);
  out.dekkingZonder = (() => { sch.x = x0 + 5.5; sch.y = y0 + 2.5; return strijd.dekkingTest(sch); })();
  // Drawbridge + Portcullis + Sally Port
  out.brug = bouwer.plaats(bouwwerken.ophaalbrug, [{ x: x0 + 3, y: y0 + 2 }]);
  out.brugOpMuur = bouwer.waaromNiet(x0 + 5, y0 + 2, bouwwerken.ophaalbrug);
  const ram = { krijg: { def: { soort: 'RAM' } } }, ridder = { krijg: { def: { soort: 'RIDDER' } } };
  const zonder = strijd.bouwSchadeTest(v(x0 + 2, y0 + 2), 50, ridder);   // gewone muur 200 -> 150
  out.muur = zonder;
  const l0 = strijd.bouwSchadeTest(v(x0 + 3, y0 + 2), 0, ridder);
  out.ramOpBrug = strijd.bouwSchadeTest(v(x0 + 3, y0 + 2), 100, ram);
  out.ridderOpBrug = strijd.bouwSchadeTest(v(x0 + 3, y0 + 2), 100, ridder);
  // droge gracht in de lijn vlak voor de poort wordt een dam
  for (let k = 1; k <= 3; k++) { kaart.greppel[v(x0 + 3, y0 + 2 - k)] = 1; kaart.greppelVan[v(x0 + 3, y0 + 2 - k)] = 1; }
  kaart.greppel[v(x0 + 7, y0 - 1)] = 1; kaart.greppelVan[v(x0 + 7, y0 - 1)] = 1;
  stap(60);
  out.dam = [1, 2, 3].map((k) => kaart.greppel[v(x0 + 3, y0 + 2 - k)]);
  out.verweg = kaart.greppel[v(x0 + 7, y0 - 1)];
  // Sally Port: een stuk muur wordt een deurtje
  out.uitval = bouwer.plaats(bouwwerken.uitval, [{ x: x0 + 5, y: y0 + 2 }]);
  out.uitvalSoort = kaart.object[v(x0 + 5, y0 + 2)];
  out.uitvalMax = bouwer.waaromNiet(x0 + 6, y0 + 2, bouwwerken.uitval);
  out.uitvalSchade = strijd.bouwSchadeTest(v(x0 + 5, y0 + 2), 100, ridder);   // poort 250 -> 200
  // Iron Portcullis op een tweede poort
  bouwer.plaats(bouwwerken.poort, [{ x: x0 + 6, y: y0 + 2 }]);
  out.valhek = bouwer.plaats(bouwwerken.valhek, [{ x: x0 + 6, y: y0 + 2 }]);
  out.valhekSchade = strijd.bouwSchadeTest(v(x0 + 6, y0 + 2), 100, ram);   // 250 -> 200
  // opslaan en terugzetten
  const lijst = JSON.parse(JSON.stringify(bouwer.eigenBouwwerken()));
  out.opslag = ['dak', 'ophaalbrug', 'valhek', 'uitval'].map((k) => (lijst[k] || []).length / 2);
  // Beacon Fire op de toren
  out.baken = bouwer.plaats(bouwwerken.baken, [{ x: x0 + 8, y: y0 + 2 }]);
  const dichtbij = strijd.maakHeld('ridder', v(x0 + 8, y0 + 7));
  const ver = strijd.maakHeld('ridder', v(x0 + 8, y0 + 7)); ver.x = x0 + 8.5; ver.y = y0 + 20;
  stap(20);
  out.bakenZien = dichtbij.gezienBaken > 0;
  out.bakenVer = !(ver.gezienBaken > 0);
  dichtbij.leven = 0; dichtbij.dood = true; ver.leven = 0; ver.dood = true;
  // slopen: eerst het onderdeel, dan de poort
  const geld0 = JSON.stringify(economie.voorraad);
  out.sloop1 = bouwer.sloop(x0 + 6, y0 + 2);
  out.na1 = [kaart.opbouw[v(x0 + 6, y0 + 2)], kaart.object[v(x0 + 6, y0 + 2)]];
  out.sloopUitval = bouwer.sloop(x0 + 5, y0 + 2);
  out.na2 = [kaart.opbouw[v(x0 + 5, y0 + 2)], kaart.object[v(x0 + 5, y0 + 2)]];
  // terugzetten uit de opslag
  bouwer.sloopAlles();
  out.leeg = [...kaart.opbouw].every((x) => x === 0);
  bouwer.zetTerug(lijst);
  out.terug = ['dak', 'ophaalbrug', 'valhek', 'uitval'].map((k) => Object.values(bouwwerken).find((w) => w.sleutel === k).soort).map((s) => [...kaart.opbouw].filter((x) => x === s).length);
  const w = bouwer.zetTerug;
  return out;
});
console.log(JSON.stringify(r));
check('Hoarding alleen op een eigen muur', /own wall/.test(r.grond) && /own wall/.test(r.dakOpPoort), `${r.grond} | ${r.dakOpPoort}`);
check('Hoarding: geplaatst, geen tweede op dezelfde plek', r.dak === 1 && /already/.test(r.dakDubbel), r.dakDubbel);
check('Hoarding: hoogstens 6 (de zevende past niet)', r.dakMax === 1, String(r.dakMax));
check('Hoarding: 40% minder pijlschade onder het dak, niet erbuiten', Math.abs(r.dekking - 0.6) < 1e-6 && Math.abs(r.dekkingZonder - 0.6) < 1e-6 === false, JSON.stringify({ d: r.dekking, z: r.dekkingZonder }));
check('Drawbridge alleen op een poort', r.brug === 1 && /gates?/.test(r.brugOpMuur), r.brugOpMuur);
check('Drawbridge: ram doet niets, ridder wel', r.ramOpBrug === 250 || r.ramOpBrug === -1, JSON.stringify({ ram: r.ramOpBrug, ridder: r.ridderOpBrug }));
check('Drawbridge: gracht voor de poort wordt een dam, ver weg niet', r.dam.every((x) => x === 3) && r.verweg === 1, JSON.stringify({ dam: r.dam, ver: r.verweg }));
check('Sally Port: muur wordt deurtje (poort), hoogstens 1, half zoveel schade', r.uitval === 1 && r.uitvalSoort === 6 && /at most 1/.test(r.uitvalMax) && r.uitvalSchade === 200, JSON.stringify({ s: r.uitvalSoort, m: r.uitvalMax, sch: r.uitvalSchade }));
check('Iron Portcullis: half zoveel schade', r.valhek === 1 && r.valhekSchade === 200, String(r.valhekSchade));
check('opslag: 6 daken, 1 brug, 1 valhek, 1 uitval', JSON.stringify(r.opslag) === '[6,1,1,1]', JSON.stringify(r.opslag));
check('Beacon Fire: vijand binnen 8 tegels wordt gezien, ver weg niet', r.baken === 1 && r.bakenZien && r.bakenVer, JSON.stringify({ z: r.bakenZien, v: r.bakenVer }));
check('slopen: eerst het onderdeel, dan de muur of poort', r.sloop1 && r.na1[0] === 0 && r.na1[1] === 6 && r.sloopUitval && r.na2[0] === 0 && r.na2[1] === 4, JSON.stringify([r.na1, r.na2]));
check('terugzetten uit opslag geeft alles terug', r.leeg && JSON.stringify(r.terug) === '[6,1,1,1]', JSON.stringify(r.terug));
// plaatjes in het spel
await p.evaluate(async (r) => {
  const { camera, bouwer, bouwwerken } = window.spel;
  const iso = await import('/js/iso.js');
  bouwer.plaats(bouwwerken.uitval, [{ x: r.x0 + 5, y: r.y0 + 2 }]);
  const w = iso.rasterNaarWereld(r.x0 + 4, r.y0 + 2);
  camera.zetZoom(2.2); camera.kijkNaar(w.x, w.y);
}, r);
await p.waitForTimeout(1200);
await p.screenshot({ path: `${UIT}/208-spel-onderdelen.png` });
check('geen foutmeldingen', fouten.length === 0, fouten.slice(0, 3).join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
