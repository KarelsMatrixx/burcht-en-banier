// 0.197.0: het informatiescherm van een level op de levelkaart.
// Tik op een level: eerst het scherm met vijand, moeilijkheid, verhaal, minikaart en beloning; Play start het level.
// Op slot: wel beloning, moeilijkheid, kaart en vijand, geen verhaal, Play uit.
// Gebruik: node tests/levelinfo197.mjs [map van het spel]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import { existsSync, readFileSync } from 'fs';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8550 + Math.floor(Math.random() * 40);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const chrome = '/usr/bin/google-chrome';
const b = await chromium.launch(existsSync(chrome) ? { executablePath: chrome, args: ['--no-sandbox'] } : {});
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2 })).newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let fout = 0; const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const campagne = JSON.parse(readFileSync(`${wortel}/data/campagne.json`, 'utf8')).levels;
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 60000 });
const naarKaart = async (klaar) => {
  await p.evaluate((k) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); }, klaar);
  await p.reload(); await wacht();
  await p.tap('#titel-campagne'); await p.waitForTimeout(300);
  await p.tap('#keuze-kaarten [data-id="wessel"]'); await p.waitForTimeout(500);
};
const tik = async (i) => { const r = await (await p.$$('#kaart-doek .punt .tikvlak'))[i].boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(500); };
const lees = () => p.evaluate(() => {
  const q = (id) => document.getElementById(id);
  return {
    open: !q('level-info').hidden, titel: q('li-titel').textContent, heer: q('li-heer').textContent, lore: q('li-lore').textContent,
    loreDicht: q('li-lore').classList.contains('dicht'), zwaarden: q('li-moeite').querySelectorAll('i:not(.uit)').length,
    portret: q('li-portret').style.backgroundImage, kaart: !!q('li-kaart').querySelector('canvas'),
    buit: q('li-buit').textContent, chips: [...q('li-ontgrendel').children].map((c) => c.textContent),
    speelUit: q('li-speel').disabled, speel: q('li-speel').textContent,
  };
});
await p.goto(`http://localhost:${poort}/?x=${Date.now()}`); await wacht();

// Alleen de proloog gewonnen: level 1 open, level 3 op slot.
await naarKaart([0]);
await tik(1);
let r = await lees();
check('level 1: scherm open', r.open);
check('level 1: titel', r.titel === campagne[1].titel, r.titel);
check('level 1: vijand', r.heer === campagne[1].heer && r.portret.includes('reinout'), r.heer + r.portret);
check('level 1: verhaal zichtbaar', r.lore === campagne[1].intro && !r.loreDicht, r.lore);
check('level 1: moeilijkheid', r.zwaarden === campagne[1].moeite, r.zwaarden);
check('level 1: beloning 200 Crowns en 3 diamanten', /200/.test(r.buit) && /3/.test(r.buit), r.buit);
check('level 1: ontgrendelt Siege Tower', r.chips.includes('Siege Tower'), r.chips.join());
check('level 1: Play aan', !r.speelUit && r.speel === 'Play', r.speel);
await p.waitForTimeout(800);
check('level 1: minikaart getekend', (await lees()).kaart);
await p.screenshot({ path: '/home/claude/shots/levelinfo197_open.png' });
await p.tap('#li-terug');
check('Back sluit het scherm', !(await lees()).open);
check('Back: levelkaart nog open', await p.isVisible('#kaart-doek'));

await tik(3);
r = await lees();
check('level 3 op slot: scherm open', r.open && r.titel === campagne[3].titel, r.titel);
check('level 3 op slot: geen verhaal', r.loreDicht && !r.lore.includes(campagne[3].intro.slice(0, 20)) && /Win level 2 first/.test(r.lore), r.lore);
check('level 3 op slot: wel vijand en beloning', r.heer === campagne[3].heer && r.chips.includes('Axe Knight') && /300/.test(r.buit), r.heer + r.chips + r.buit);
check('level 3 op slot: Play uit', r.speelUit && r.speel === 'Locked', r.speel);
await p.waitForTimeout(800);
check('level 3 op slot: wel minikaart', (await lees()).kaart);
await p.screenshot({ path: '/home/claude/shots/levelinfo197_slot.png' });
await p.tap('#li-speel', { force: true });
await p.waitForTimeout(500);
check('Play op slot doet niets', (await lees()).open && (await p.evaluate(() => window.spel.modus.soort)) !== 'campagne');
// naast het paneel tikken = terug
await p.mouse.click(6, 200);
check('naast het paneel tikken sluit', !(await lees()).open);

// Level 10 en de proloog: alle namen goed, lange titel past.
await tik(10);
r = await lees();
check('level 10: Ottger', /Ottger/.test(r.heer) && r.zwaarden === 5, r.heer + r.zwaarden);
const past = await p.evaluate(() => { const s = document.querySelector('#li-kop strong'); return s.scrollWidth <= s.clientWidth + 1; });
check('lange titel past op het lint', past);
const paneel = await p.evaluate(() => { const r = document.getElementById('li-paneel').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
check('paneel past op het scherm', paneel);
await p.waitForTimeout(600);
await p.screenshot({ path: '/home/claude/shots/levelinfo197_level10.png' });
await p.tap('#li-terug');

// Play start het level (het verhaalbeeld of de briefing komt).
await tik(1);
await Promise.all([p.waitForNavigation({ timeout: 30000 }), p.tap('#li-speel')]);
await wacht();
const m = await p.evaluate(() => window.spel.modus);
check('Play start level 1', m.soort === 'campagne' && m.missie === 1, JSON.stringify(m));

check('geen fouten', fouten.length === 0, fouten.join('; '));
await b.close(); srv.kill();
console.log(fout ? `${fout} FOUT` : 'alles goed');
process.exit(fout ? 1 : 0);
