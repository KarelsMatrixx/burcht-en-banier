// 0.162.0: Crowns (Store-goud met kroonicoon) en de beloning na winst in Standard.
// node tests/winkel162.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8362;
const UIT = process.env.UIT || '/home/claude';
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
const fouten = [];
p.on('pageerror', (e) => fouten.push(e.message));
const zichtbaar = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!(e.offsetWidth || e.offsetHeight) && !e.closest('[hidden]'); }, sel);
const schat = () => p.evaluate(() => JSON.parse(localStorage.getItem('burcht-banier.schatkist') || '{}'));
async function laad(modus, wis) {
  await p.evaluate(([m, w]) => { if (w) localStorage.removeItem('burcht-banier.standard'); localStorage.setItem('burcht-banier.modus', JSON.stringify(m)); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [modus, wis]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  for (let i = 0; i < 3 && await zichtbaar('#titelscherm'); i++) {
    await p.evaluate(() => sessionStorage.setItem('burcht-banier.geenTitel', '1'));
    await p.reload();
    await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
    await p.waitForTimeout(800);
  }
}
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel);
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [0, 1, 2, 3] })); });
// testgeschenk (0.160.0) uitzetten als dat bestaat: we willen bij 0 beginnen
await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/geschenk/i.test(k)) localStorage.removeItem(k); });

// Beginscherm: kroonicoon
await laad({ soort: 'campagne', missie: 0 }, true);
await p.evaluate(() => { sessionStorage.removeItem('burcht-banier.geenTitel'); });
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.waitForTimeout(800);
const icoon = await p.evaluate(() => { const m = document.querySelector('#titel-schat .munt-goud'); return m ? getComputedStyle(m).backgroundImage : ''; });
check('Store-goud heeft het kroonicoon', /kroon\.svg/.test(icoon), icoon);
await p.screenshot({ path: `${UIT}/162-begin.png` });
await p.evaluate(() => document.getElementById('titel-winkel') && document.getElementById('titel-winkel').click());
await p.waitForTimeout(300);
await p.evaluate(() => { const t = document.querySelector('#winkel .winkel-tab[data-tab="schatkamer"]'); t && t.click(); });
await p.waitForTimeout(300);
const pakket = await p.evaluate(() => [...document.querySelectorAll('#winkel .winkel-kaart.pakket .winkel-naam')].map((n) => n.textContent));
check('Treasury: Purse of Crowns', pakket.includes('Purse of Crowns') && !pakket.some((n) => /Gold/.test(n)), pakket.join(', '));
await p.screenshot({ path: `${UIT}/162-schatkamer.png` });

// Standard op Normal winnen: 200 Crowns en 2 diamanten
const veld = await p.evaluate(() => window.spel.missies.slagvelden.find((v) => !v.level).id);
const g0 = await schat();
await laad({ soort: 'vrij', profiel: 'normaal', slagveld: veld }, true);
await p.evaluate(() => window.spel.strijd.beslis('gewonnen'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 8000 });
await p.waitForTimeout(2200);
const g1 = await schat();
check('Standard Normal eerste winst: +200 Crowns +2 diamanten', (g1.goud || 0) - (g0.goud || 0) === 200 && (g1.diamanten || 0) - (g0.diamanten || 0) === 2, JSON.stringify([g0, g1]));
check('eindvenster toont de buit', await zichtbaar('#einde-schat') && /200/.test(await p.textContent('#einde-schat')));
await p.screenshot({ path: `${UIT}/162-standard.png` });

// herladen: niet nog eens
await laad({ soort: 'vrij', profiel: 'normaal', slagveld: veld }, false);
await p.waitForTimeout(1200);
const g2 = await schat();
check('herladen: geen tweede buit', g2.goud === g1.goud && g2.diamanten === g1.diamanten, JSON.stringify(g2));

// nog eens winnen op hetzelfde veld en Normal: alleen Crowns
await laad({ soort: 'vrij', profiel: 'normaal', slagveld: veld }, true);
await p.evaluate(() => window.spel.strijd.beslis('gewonnen'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 8000 });
await p.waitForTimeout(500);
const g3 = await schat();
check('opnieuw gewonnen: +200 Crowns, geen diamanten', g3.goud - g2.goud === 200 && g3.diamanten === g2.diamanten, JSON.stringify(g3));

// Hard op hetzelfde veld: eerste keer op Hard, dus 300 en 3
await laad({ soort: 'vrij', profiel: 'zwaar', slagveld: veld }, true);
await p.evaluate(() => window.spel.strijd.beslis('gewonnen'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 8000 });
await p.waitForTimeout(500);
const g4 = await schat();
check('Hard eerste winst: +300 Crowns +3 diamanten', g4.goud - g3.goud === 300 && g4.diamanten - g3.diamanten === 3, JSON.stringify(g4));

// verloren: niets
await laad({ soort: 'vrij', profiel: 'rustig', slagveld: veld }, true);
await p.evaluate(() => window.spel.strijd.beslis('verloren'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 8000 });
const g5 = await schat();
check('verloren: geen buit', g5.goud === g4.goud && g5.diamanten === g4.diamanten && !(await zichtbaar('#einde-schat')));

check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
