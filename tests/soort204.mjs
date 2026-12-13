// 0.204.0: troepen in de Store per soort gekleurd (Normal groen, Magic paars, Siege rood) met label. node tests/soort204.mjs  (screenshots in UIT)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8388;
const UIT = process.env.UIT || '/home/claude/shots';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const klaar = async () => { await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 }); await p.waitForTimeout(700); };
await p.goto(`http://localhost:${POORT}/`); await klaar();
await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'); v.goud = 2860; v.diamanten = 8644; v.bezit = ['troep:trommelaar', 'troep:ijsmaagd']; v.gekozen = {}; localStorage.setItem('burcht-banier.schatkist', JSON.stringify(v)); });
await p.reload(); await klaar();
await p.evaluate(() => document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('#winkel .winkel-tab[data-tab="troepen"]').click());
await p.waitForFunction(() => !document.querySelector('#winkel .winkel-leeg'), null, { timeout: 10000 });
await p.waitForTimeout(400);
const rij = () => p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].map((k) => ({
  naam: k.querySelector('.winkel-naam').textContent, soort: (k.className.match(/soort-kaart-(\w+)/) || [])[1],
  lint: [...k.querySelectorAll('.soort-lint')].map((l) => l.textContent), bg: getComputedStyle(k.querySelector('.draai-voor')).backgroundImage,
  bezit: k.classList.contains('bezit') })));
const kaarten = await rij();
const verwacht = { Mortar: 'siege', 'Moat Digger': 'siege', 'Bridge Cart': 'siege', 'Smoke Wagon': 'siege', 'Bolt Wagon': 'siege', 'Field Forge': 'siege', 'Frost Maiden': 'magic', 'Venom Doll': 'magic', Illusionist: 'magic', 'Thorn Witch': 'magic', Wardweaver: 'magic', 'Spirit Caller': 'magic', Drummer: 'normal', 'Horse Archer': 'normal', Longbowman: 'normal', Duelist: 'normal', 'Heavy Lancer': 'normal', 'Scout Rider': 'normal', 'Shadow Rider': 'magic' };
check('24 troepen (met de Moat Digger en de drie ruiters van 0.220.0)', kaarten.length === 24, String(kaarten.length));
for (const [n, s] of Object.entries(verwacht)) { const k = kaarten.find((x) => x.naam === n); check(`${n} = ${s}`, k && k.soort === s, k && k.soort); }
check('label voor en achter, juiste woord', kaarten.every((k) => k.lint.length === 2 && k.lint.every((t) => t.toLowerCase() === k.soort)));
const kl = (s) => { const k = kaarten.find((x) => x.soort === s); const m = k.bg.match(/rgba\((\d+), (\d+), (\d+)/); return m.slice(1).map(Number); };
const [gr, gg, gb] = kl('normal'), [mr, mg, mb] = kl('magic'), [sr, sg, sb] = kl('siege');
check('normal is groen', gg > gr && gg > gb); check('magic is paars', mr > mg && mb > mg); check('siege is rood', sr > sg + 40 && sr > sb + 40);
check('gekochte kaart houdt zijn kleur en toont bezit', kaarten.filter((k) => k.bezit).length === 2 && kaarten.find((k) => k.naam === 'Frost Maiden').soort === 'magic', String(kaarten.filter((k) => k.bezit).map((k) => k.naam)));
await p.screenshot({ path: `${UIT}/204-units-normal.png` });
for (const naam of ['Frost Maiden', 'Mortar']) {
  await p.evaluate((n) => { const k = [...document.querySelectorAll('#winkel .winkel-inhoud > .winkel-kaart')].find((x) => x.querySelector('.winkel-naam').textContent === n); k.scrollIntoView({ inline: 'start' }); }, naam);
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${UIT}/204-units-${naam === 'Mortar' ? 'siege' : 'magic'}.png` });
}
await p.evaluate(() => document.querySelectorAll('#winkel .draai-binnen').forEach((d) => d.click()));
await p.waitForTimeout(900);
await p.screenshot({ path: `${UIT}/204-units-om.png` });
check('geen fouten', fouten.length === 0, fouten.join('; '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
