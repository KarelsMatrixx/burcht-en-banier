// 0.208.0: Store-tab Walls: acht nieuwe muren, torens en poorten (Palisade ... Fortified Gatehouse).
// node tests/muren208.mjs   (screenshots in UIT, standaard /home/claude/shots)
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
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
const zetSchat = (v) => p.evaluate((x) => localStorage.setItem('burcht-banier.schatkist', JSON.stringify({ goud: 0, diamanten: 0, eerste: [], bezit: [], standard: [], ...x })), v);

await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 3 })); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); localStorage.setItem('tipGesloten', '1'); });
await zetSchat({ goud: 20000, diamanten: 100 });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);

const ALLES = ['muren:palisade', 'muren:spiked_wall', 'muren:reinforced_wall', 'muren:timber_tower', 'muren:lookout_tower', 'muren:bastion_tower', 'muren:reinforced_gate', 'muren:fortified_gatehouse'];
// --- Store: tab Walls ---
await p.evaluate(() => document.getElementById('titel-winkel') && document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
const tabs = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-tab')].map((t) => t.textContent));
check('tab Walls na Fortifications', tabs.indexOf('Walls') === tabs.indexOf('Fortifications') + 1, tabs.join(', '));
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="muren"]').click());
await p.waitForFunction(() => document.querySelectorAll('#winkel .winkel-kaart.vesting').length >= 8, null, { timeout: 8000 });
await p.waitForTimeout(500);
const namen = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].map((k) => k.querySelector('.draai-voor .winkel-naam').textContent));
check('acht kaarten', namen.length === 8, namen.join(', '));
const maten = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].map((k) => Math.round(k.getBoundingClientRect().width) + 'x' + Math.round(k.getBoundingClientRect().height)));
check('alle kaarten even groot', new Set(maten).size === 1, maten.join(' '));
const plaatjes = await p.evaluate(() => document.querySelectorAll('#winkel .winkel-kaart.vesting .draai-voor canvas').length);
check('elke kaart een plaatje', plaatjes === 8, String(plaatjes));
await p.screenshot({ path: `${UIT}/208-walls-1.png` });
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')]; k[4].scrollIntoView({ block: 'start', inline: 'start' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/208-walls-2.png` });
await p.evaluate(() => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')]; k[7].scrollIntoView({ block: 'start', inline: 'end' }); });
await p.waitForTimeout(400);
await p.screenshot({ path: `${UIT}/208-walls-3.png` });
await p.evaluate(() => { const ks = document.querySelectorAll('#winkel .winkel-kaart.vesting .draai-binnen'); ks[6].click(); ks[7].click(); });
await p.waitForTimeout(800);
await p.screenshot({ path: `${UIT}/208-walls-om.png` });
// kopen: goud 20000 genoeg voor 6 goud-items; diamanten 100 voor 2
const koop = async (naam) => p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud .winkel-kaart')].find((x) => x.querySelector('.draai-voor .winkel-naam').textContent === n); k.querySelector('.winkel-koop').click(); }, naam);
for (const n of namen) { await koop(n); await p.waitForTimeout(150); await koop(n); await p.waitForTimeout(250); }
let s = await schat();
check('alle acht gekocht: goud 20000-12000, diamanten 100-65', ALLES.every((k) => s.bezit.includes(k)) && s.goud === 8000 && s.diamanten === 35, JSON.stringify(s));

// --- In het spel ---
await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('burcht-banier.kasteel')).forEach((k) => localStorage.removeItem(k)));
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
for (const sel of ['#verhaalbeeld-verder', '#missie-begin']) { if (await p.evaluate((s2) => { const e = document.querySelector(s2); return !!e && !e.closest('[hidden]') && !!e.offsetWidth; }, sel)) { await p.click(sel); await p.waitForTimeout(500); } }
await p.evaluate(() => { const u = window.spel.ui; if (u && u.verbergVerhaal) u.verbergVerhaal(); for (const id of ['gids-kaart', 'gids-zin', 'gids-ring', 'gids-plek']) { const g = document.getElementById(id); if (g) g.style.display = 'none'; } });
const SL = ['palissade', 'spijkermuur', 'stalen_muur', 'houten_toren', 'uitkijktoren', 'bastion', 'stalen_poort', 'poortgebouw'];
const balk = await p.evaluate(() => [...document.querySelectorAll('[data-sleutel]')].map((k) => k.dataset.sleutel));
check('gekocht = in de bouwbalk', SL.every((k) => balk.includes(k)), SL.filter((k) => !balk.includes(k)).join(','));
const r = await p.evaluate(() => {
  const { strijd, kaart, wegvinder, eenheden, bouwer, bouwwerken, economie } = window.spel;
  const B = kaart.breedte, s0 = kaart.start[0];
  for (const k of Object.keys(economie.voorraad)) economie.voorraad[k] = 900;
  let x0 = -1, y0 = -1;
  for (const [dx, dy] of [[4, -13], [-12, -13], [4, 4], [-12, 4], [5, -6], [-13, -6]]) {
    const x = Math.floor(s0.x) + dx, y = Math.floor(s0.y) + dy;
    if (x < 1 || y < 1 || x + 10 >= B || y + 8 >= kaart.hoogte) continue;
    let ok = true;
    for (let k = 0; k <= 9 && ok; k++) for (let j = 0; j <= 7 && ok; j++) { const v = (y + j) * B + x + k; ok = kaart.grond[v] !== 3 && !kaart.eigenaar[v]; }
    if (!ok) continue;
    for (let k = 0; k <= 9; k++) for (let j = 0; j <= 7; j++) kaart.object[(y + j) * B + x + k] = 0;
    wegvinder.herbereken(); window.spel.tekenaar.kiesPlaatjes();
    x0 = x; y0 = y; break;
  }
  if (x0 < 0) return { fout: 'geen plek' };
  const stap = (n) => { for (let i = 0; i < n; i++) { eenheden.stap(0.05); strijd.stap(); } };
  const out = { x0, y0 };
  const vak = (x, y) => y * B + x;
  const rij = (sl, y, n = 4) => bouwer.plaats(bouwwerken[sl], Array.from({ length: n }, (_, i) => ({ x: x0 + i, y: y0 + y })));
  out.pal = rij('palissade', 0); out.spijk = rij('spijkermuur', 1); out.stalen = rij('stalen_muur', 2);
  out.torens = [bouwer.plaats(bouwwerken.houten_toren, [{ x: x0 + 6, y: y0 }]), bouwer.plaats(bouwwerken.uitkijktoren, [{ x: x0 + 7, y: y0 }]), bouwer.plaats(bouwwerken.bastion, [{ x: x0 + 8, y: y0 }])];
  out.stijlen = [vak(x0, y0), vak(x0, y0 + 1), vak(x0, y0 + 2), vak(x0 + 6, y0), vak(x0 + 7, y0), vak(x0 + 8, y0)].map((v) => kaart.stijl[v]);
  out.objecten = [vak(x0, y0), vak(x0 + 6, y0)].map((v) => kaart.object[v]);
  out.leven = [vak(x0, y0), vak(x0, y0 + 1), vak(x0, y0 + 2), vak(x0 + 6, y0), vak(x0 + 7, y0), vak(x0 + 8, y0)].map((v) => strijd.bouwSchade ? null : null);
  // poorten: in een gat tussen twee eigen stukken muur (rij 3: muur, gat, muur)
  const l3 = [0, 2].map((i) => bouwer.plaats(bouwwerken.muur, [{ x: x0 + i, y: y0 + 4 }]));
  out.gat = bouwer.plaats(bouwwerken.stalen_poort, [{ x: x0 + 1, y: y0 + 4 }]);
  const l4 = [0, 2].map((i) => bouwer.plaats(bouwwerken.muur, [{ x: x0 + i, y: y0 + 6 }]));
  out.gat2 = bouwer.plaats(bouwwerken.poortgebouw, [{ x: x0 + 1, y: y0 + 6 }]);
  out.poortStijl = [kaart.stijl[vak(x0 + 1, y0 + 4)], kaart.stijl[vak(x0 + 1, y0 + 6)]];
  // levens via beschadig (bouwSchade geeft leven na schade): een klap van 1 toont max
  const max = (x, y) => { strijd.beschadig(vak(x, y), 1); const s = strijd.bouwSchade(vak(x, y)); return s ? s.max : null; };
  out.max = { pal: max(x0, y0), spijk: max(x0, y0 + 1), stalen: max(x0, y0 + 2), hout: max(x0 + 6, y0), uitkijk: max(x0 + 7, y0), bastion: max(x0 + 8, y0), sp: max(x0 + 1, y0 + 4), pg: max(x0 + 1, y0 + 6), gewoon: max(x0 + 2, y0 + 4) };
  // demping: een klap van 100 op Reinforced Wall (420 leven, 85%) en op een gewone muur
  strijd.beschadig(vak(x0 + 1, y0 + 2), 100); out.stalenNa = strijd.bouwSchade(vak(x0 + 1, y0 + 2)).leven;
  strijd.beschadig(vak(x0 + 8, y0), 100); out.bastionNa = strijd.bouwSchade(vak(x0 + 8, y0)).leven;
  strijd.beschadig(vak(x0 + 1, y0 + 6), 100); out.poortgebouwNa = strijd.bouwSchade(vak(x0 + 1, y0 + 6)).leven;
  // Spiked Wall: een melee-aanvaller krijgt schade terug
  const aanv = strijd.maakHeld('ridder', vak(x0 + 1, y0 + 1) + 3 * B);
  aanv.team = 1;
  const l0 = aanv.leven;
  strijd.beschadig(vak(x0 + 1, y0 + 1), 10, aanv);
  out.weerslag = l0 - aanv.leven;
  const aanv2 = strijd.maakHeld('ridder', vak(x0 + 1, y0 + 2) + 3 * B);
  aanv2.team = 1;
  const m0 = aanv2.leven;
  strijd.beschadig(vak(x0 + 1, y0 + 2), 10, aanv2);
  out.geenWeerslag = m0 - aanv2.leven;
  // slopen en terugzetten
  const bewaard = JSON.parse(JSON.stringify(bouwer.eigenBouwwerken()));
  out.bewaard = Object.fromEntries(['palissade', 'spijkermuur', 'stalen_muur', 'houten_toren', 'uitkijktoren', 'bastion', 'stalen_poort', 'poortgebouw'].map((k) => [k, (bewaard[k] || []).length / 2]));
  out.sloop = bouwer.sloop(x0, y0);
  out.naSloop = [kaart.object[vak(x0, y0)], kaart.stijl[vak(x0, y0)]];
  bouwer.sloopAlles();
  out.naAlles = kaart.stijl.every((v) => v === 0);
  const terug = bouwer.zetTerug(bewaard);
  out.terug = terug;
  out.stijlTerug = [vak(x0 + 1, y0 + 1), vak(x0 + 8, y0), vak(x0 + 1, y0 + 6)].map((v) => kaart.stijl[v]);
  // 4 palissade-tegels bij het begin: tel
  out.telPal = bouwer.waaromNiet(x0 + 5, y0 + 7, bouwwerken.palissade);
  return out;
});
console.log(JSON.stringify(r));
await p.evaluate(async ({ x, y }) => { const iso = await import('/js/iso.js'); const { camera } = window.spel; camera.zetZoom(1.3); const w = iso.rasterNaarWereld(x + 4.5, y + 3.5); camera.kijkNaar(w.x, w.y); }, { x: r.x0, y: r.y0 });
await p.waitForTimeout(700);
await p.screenshot({ path: `${UIT}/208-in-spel.png` });
check('plek gevonden', !r.fout, r.fout);
check('4 + 4 + 4 muren en 3 torens geplaatst', r.pal === 4 && r.spijk === 4 && r.stalen === 4 && r.torens.every((n) => n === 1), JSON.stringify({ p: r.pal, s: r.spijk, st: r.stalen, t: r.torens }));
check('stijl op de kaart: 1 2 3 voor muren en torens', JSON.stringify(r.stijlen) === JSON.stringify([1, 2, 3, 1, 2, 3]), JSON.stringify(r.stijlen));
check('object blijft gewone muur (4) en wachttoren (10)', r.objecten[0] === 4 && r.objecten[1] === 10, JSON.stringify(r.objecten));
check('poorten in een gat', r.gat === 1 && r.gat2 === 1 && r.poortStijl[0] === 1 && r.poortStijl[1] === 2, JSON.stringify([r.gat, r.gat2, r.poortStijl]));
const M = r.max;
check('levens per soort', M.pal === 90 && M.spijk === 260 && M.stalen === 420 && M.hout === 180 && M.uitkijk === 340 && M.bastion === 700 && M.sp === 500 && M.pg === 850 && M.gewoon === 200, JSON.stringify(M));
check('Reinforced Wall dempt 15%: klap 100 wordt 85', r.stalenNa === 420 - 1 - 85 || r.stalenNa === 420 - 85 || Math.abs(r.stalenNa - (420 - 86)) <= 1, String(r.stalenNa));
check('Bastion dempt 25%', Math.abs(r.bastionNa - (700 - 1 - 75)) <= 1 || Math.abs(r.bastionNa - (700 - 75)) <= 1, String(r.bastionNa));
check('Fortified Gatehouse dempt 30%', Math.abs(r.poortgebouwNa - (850 - 1 - 70)) <= 1 || Math.abs(r.poortgebouwNa - (850 - 70)) <= 1, String(r.poortgebouwNa));
check('Spiked Wall prikt terug (6), Reinforced Wall niet', r.weerslag === 6 && r.geenWeerslag === 0, JSON.stringify([r.weerslag, r.geenWeerslag]));
check('opgeslagen per soort', r.bewaard.palissade === 4 && r.bewaard.spijkermuur === 4 && r.bewaard.stalen_muur === 4 && r.bewaard.houten_toren === 1 && r.bewaard.bastion === 1 && r.bewaard.stalen_poort === 1 && r.bewaard.poortgebouw === 1, JSON.stringify(r.bewaard));
check('slopen zet stijl terug op 0', r.sloop === true && r.naSloop[0] === 0 && r.naSloop[1] === 0, JSON.stringify(r.naSloop));
check('Start over wist alle stijlen', r.naAlles);
check('terugzetten uit de opslag houdt de stijl', r.stijlTerug[0] === 2 && r.stijlTerug[1] === 3 && r.stijlTerug[2] === 2, JSON.stringify(r.stijlTerug));
check('hoogstens: geen limiet op muren', !/at most/.test(r.telPal || ''), r.telPal);
check('geen fouten', fouten.length === 0, fouten.join('; '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
