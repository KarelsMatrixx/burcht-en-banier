// 0.150.0: goud en diamanten (js/schatkist.js) en de Store (js/winkel.js).
// node tests/winkel150.mjs   (screenshots in UIT, standaard /home/claude)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8350;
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
const geef = (g, d) => p.evaluate(([g, d]) => import('./js/schatkist.js').then((m) => m.geef({ goud: g, diamanten: d })), [g, d]);

// --- Beloningen rekenen ---
await p.goto(`http://localhost:${POORT}/?x=${Date.now()}`);
await p.waitForFunction(() => window.spel && window.spel.strijd);
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('burcht-banier.geschenk.0.160', '1'); });   // 0.182.0: zonder testgeschenk
await p.reload();
await p.waitForFunction(() => window.spel && window.spel.strijd);
const reken = await p.evaluate(() => import('./js/schatkist.js').then((m) => ({ p: m.berekenBeloning(0), l1: m.berekenBeloning(1), l9: m.berekenBeloning(9), l10: m.berekenBeloning(10) })));
check('proloog 100 goud 2 diamanten', reken.p.goud === 100 && reken.p.diamanten === 2, JSON.stringify(reken.p));
check('level 1 200 goud 3 diamanten', reken.l1.goud === 200 && reken.l1.diamanten === 3, JSON.stringify(reken.l1));
check('level 9 600 goud', reken.l9.goud === 600, JSON.stringify(reken.l9));
check('level 10 met campagnebonus 40 diamanten', reken.l10.goud === 1000 && reken.l10.diamanten === 40 && reken.l10.campagneUit, JSON.stringify(reken.l10));

// --- Beginscherm: tellers en Store ---
check('beginscherm: tellers en Store zichtbaar', await zichtbaar('#titel-schat') && await zichtbaar('#titel-winkel'));
const tel0 = await p.$$eval('#titel-schat .schat-teller b', (b) => b.map((x) => x.textContent));
check('tellers beginnen op 0', tel0.join() === '0,0', tel0.join());
await geef(300, 120);
const tel1 = await p.$$eval('#titel-schat .schat-teller b', (b) => b.map((x) => x.textContent));
check('tellers volgen de schatkist', tel1.join() === '300,120', tel1.join());
const knoppenVrij = await p.evaluate(() => { const a = document.getElementById('titel-schat').getBoundingClientRect(); return [...document.querySelectorAll('#titel-knoppen button, #titel-logo')].every((k) => { const r = k.getBoundingClientRect(); return r.right < a.left || r.left > a.right || r.bottom < a.top || r.top > a.bottom; }); });
check('tellers liggen niet over logo of knoppen', knoppenVrij);
await p.screenshot({ path: `${UIT}/winkel150_begin.png` });

await p.evaluate(() => localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: [1, 2, 3, 4, 5, 6, 7, 8] })));   // 0.197.0: helden pas met de Hall of Heroes
await p.tap('#titel-winkel');
await p.waitForTimeout(300);
check('Store open', await zichtbaar('#winkel'));
const kaarten = await p.$$eval('#winkel .winkel-kaart.held', (k) => k.map((x) => x.querySelector('.winkel-naam').textContent));
check('zes helden', kaarten.length === 6, kaarten.join(', '));
await p.screenshot({ path: `${UIT}/winkel150_helden.png` });

// Odila kopen: eerst bevestigen
const odila = '#winkel .winkel-kaart.held:nth-child(1) .winkel-koop';
await p.tap(odila);
check('eerste tik vraagt bevestiging', await p.evaluate((s) => document.querySelector(s).classList.contains('bevestig'), odila));
check('nog niets afgeschreven', (await schat()).diamanten === 120);
await p.screenshot({ path: `${UIT}/winkel150_bevestig.png` });
await p.tap(odila);
await p.waitForTimeout(200);
const na = await schat();
check('Odila gekocht: 70 diamanten over', na.diamanten === 70 && na.bezit.includes('held:odila'), JSON.stringify(na));
check('kaart toont Owned', await p.evaluate((s) => document.querySelector(s).textContent === 'Owned' && document.querySelector(s).disabled, odila));

// Amara is te duur
const amara = '#winkel .winkel-kaart.held:nth-child(4) .winkel-koop';
check('Amara te duur: vaag', await p.evaluate((s) => document.querySelector(s).classList.contains('te-weinig'), amara));
await p.tap(amara);
await p.waitForTimeout(200);
check('Amara niet gekocht, melding', (await schat()).diamanten === 70 && /more diamonds/.test(await p.textContent('#winkel .winkel-melding')));
for (let i = 0; i < 4; i++) await p.evaluate(() => { document.querySelector('#winkel .winkel-inhoud').scrollLeft += 400; });
await p.waitForTimeout(200);
await p.screenshot({ path: `${UIT}/winkel150_helden_rechts.png` });

// Andere tabs
await p.tap('#winkel .winkel-tab[data-tab="skins"]');
await p.waitForTimeout(200);
check('Skins: King, Army en Castle onder kopjes', (await p.$$eval('#winkel .winkel-kopje', (k) => k.map((x) => x.textContent).join())) === 'King,Army,Castle');   // 0.182.0: samen in Skins
await p.screenshot({ path: `${UIT}/winkel150_koning.png` });
await p.tap('#winkel .winkel-tab[data-tab="schatkamer"]');
await p.waitForTimeout(200);
const pakketten = await p.$$('#winkel .winkel-kaart.pakket:not(.wissel)');
check('Treasury: zes pakketten voor echt geld', pakketten.length === 6);
await p.tap('#winkel .winkel-kaart.pakket:not(.wissel) .winkel-koop');
await p.waitForTimeout(200);
const s2 = await schat();
check('Treasury doet niets met geld', s2.goud === 300 && s2.diamanten === 70 && /not open yet/.test(await p.textContent('#winkel .winkel-melding')));
await p.screenshot({ path: `${UIT}/winkel150_schatkamer.png` });
await p.tap('#winkel .winkel-terug');
await p.waitForTimeout(200);
check('terug: Store dicht, beginscherm', !(await zichtbaar('#winkel')) && await zichtbaar('#titel-voorpagina'));

// --- Beloning na een gewonnen level ---
async function startLevel(n, klaar, wis = true) {
  await p.evaluate(([m, k, w]) => { if (w) { localStorage.removeItem(`burcht-banier.missie.${m}`); } localStorage.setItem('burcht-banier.campagne', JSON.stringify({ klaar: k })); localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: m })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); }, [n, klaar, wis]);
  await p.reload();
  await p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
  await p.waitForFunction(() => { const v = document.getElementById('verhaalbeeld-verder'); return document.getElementById('verhaalbeeld').hidden || (v && !v.hidden); }, null, { timeout: 20000 });
  if (await zichtbaar('#verhaalbeeld-verder')) await p.click('#verhaalbeeld-verder');
  await p.waitForTimeout(500);
  if (await zichtbaar('#missie-begin')) await p.click('#missie-begin');
  await p.waitForTimeout(600);
}
await startLevel(1, [0]);
const voor = await schat();
await p.evaluate(() => window.spel.strijd.beslis('gewonnen'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 6000 });
await p.waitForTimeout(2200);
const na1 = await schat();
check('level 1 gewonnen: +200 goud +3 diamanten', na1.goud - voor.goud === 200 && na1.diamanten - voor.diamanten === 3, `${voor.goud}/${voor.diamanten} -> ${na1.goud}/${na1.diamanten}`);
check('eindvenster toont de buit', await zichtbaar('#einde-schat') && /200/.test(await p.textContent('#einde-schat')), await p.textContent('#einde-schat'));
const pastOp = await p.evaluate(() => { const e = document.getElementById('einde'); return e.scrollHeight <= e.clientHeight + 2; });
check('eindvenster past zonder scrollen', pastOp);
await p.screenshot({ path: `${UIT}/winkel150_einde.png` });

// Herladen met het gewonnen level: geen dubbele beloning
await startLevel(1, [0, 1], false);
await p.waitForTimeout(1500);
const na2 = await schat();
check('herladen: stand is nog gewonnen', (await p.evaluate(() => window.spel.strijd.uitslag())) === 'gewonnen');
check('herladen: geen tweede beloning', na2.goud === na1.goud && na2.diamanten === na1.diamanten, `${na2.goud}/${na2.diamanten}`);

// Nog eens winnen (nieuw spel): een kwart van het goud, geen diamanten
await startLevel(1, [0, 1], true);
await p.evaluate(() => window.spel.strijd.beslis('gewonnen'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 6000 });
await p.waitForTimeout(400);
const na3 = await schat();
check('opnieuw gewonnen: +50 goud, 0 diamanten', na3.goud - na2.goud === 50 && na3.diamanten === na2.diamanten, `${na3.goud}/${na3.diamanten}`);
check('eindvenster zegt won before', /won before/.test(await p.textContent('#einde-schat')));

// Verloren: geen buit in het venster
await startLevel(2, [0, 1], true);
await p.evaluate(() => window.spel.strijd.beslis('verloren'));
await p.waitForFunction(() => !document.getElementById('einde').hidden, null, { timeout: 6000 });
check('verloren: geen buit', !(await zichtbaar('#einde-schat')));

check('geen fouten op de pagina', fouten.length === 0, fouten.join(' | '));
console.log(`\n${goed} goed, ${fout} fout`);
await b.close();
srv.kill();
process.exit(fout ? 1 : 0);
