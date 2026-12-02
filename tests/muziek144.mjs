// Muziek (0.144.0): soundtrack op het beginscherm, rust tijdens het spelen, strijd bij een gevecht,
// terug naar rust na een stille periode, muziek uit = stil, de nummers bestaan en lussen.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8344;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' })).newPage();
await autoVerder(p);
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
let ok = 0, fout = 0; const check = (n, w, x = '') => { if (w) ok++; else { fout++; console.log('FOUT:', n, x); } };
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 20000 });
const st = () => p.evaluate(() => window.spel.geluid.stand());
const speelt = (s, naam) => (s.nummers.find((n) => n.naam === naam) || {}).speelt;

// De bestanden zijn er.
for (const n of ['soundtrack', 'rust', 'strijd', 'viking']) {
  const r = await fetch(`http://localhost:${poort}/muziek/${n}.mp3`);
  check(`bestand ${n}.mp3`, r.ok && Number(r.headers.get('content-length')) > 300000, r.status);
}

// Beginscherm: soundtrack.
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tipGesloten', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(500);
await p.mouse.click(5, 5); await p.waitForTimeout(2500);
let s = await st();
check('beginscherm: soundtrack', s.muziek === 'soundtrack' && speelt(s, 'soundtrack'), JSON.stringify(s.nummers));
check('beginscherm: soundtrack hoorbaar', (s.nummers.find((n) => n.naam === 'soundtrack') || {}).volume > 0.3, JSON.stringify(s.nummers));

// Level 1: rust.
await p.evaluate(() => {
  localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 1 }));
  sessionStorage.setItem('burcht-banier.geenTitel', '1');
});
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.tap('#missie-begin'); await p.waitForTimeout(3500);
s = await st();
check('in het level: rust', s.muziek === 'rust' && speelt(s, 'rust'), JSON.stringify([s.muziek, s.nummers]));
check('soundtrack niet aan in het level', !speelt(s, 'soundtrack') || (s.nummers.find((n) => n.naam === 'soundtrack') || {}).volume < 0.05, JSON.stringify(s.nummers));

// Twee losse klappen: nog geen strijd. Een echt gevecht (ook buiten beeld): strijd.
await p.evaluate(() => { const g = window.spel.geluid; g.speel('sword_hit', { x: 300, y: 300 }); g.speel('sword_hit', { x: 300, y: 300 }); });
await p.waitForTimeout(600);
s = await st();
check('twee klappen: nog rust', s.muziek === 'rust', s.muziek);
await p.evaluate(async () => { const g = window.spel.geluid; for (let i = 0; i < 4; i++) { g.speel('death_soldier', { x: 300, y: 300 }); await new Promise((r) => setTimeout(r, 300)); } });
await p.waitForTimeout(3500);
s = await st();
check('gevecht: strijdmuziek', s.muziek === 'strijd' && s.inStrijd && speelt(s, 'strijd'), JSON.stringify([s.muziek, s.nummers]));
check('gevecht: strijd hoorbaar, rust weg', (s.nummers.find((n) => n.naam === 'strijd') || {}).volume > 0.4 && (s.nummers.find((n) => n.naam === 'rust') || {}).volume < 0.2, JSON.stringify(s.nummers));
// Na 12 s zonder gevecht terug naar rust; de rust gaat verder waar hij was.
await p.waitForTimeout(13500);
s = await st();
check('na het gevecht: terug naar rust', s.muziek === 'rust' && !s.inStrijd, JSON.stringify([s.muziek, s.nummers]));
check('rust loopt verder (niet opnieuw vanaf 0)', (s.nummers.find((n) => n.naam === 'rust') || {}).tijd > 5, JSON.stringify(s.nummers));

// Menu: muziek uit = stil, aan = weer rust. Volumeschuif bestaat.
const knop = await p.evaluate(() => [!!document.getElementById('knop-muziek'), !!document.getElementById('muziek-volume'), document.getElementById('knop-muziek').textContent]);
check('menu heeft muziekknop en schuif', knop[0] && knop[1] && knop[2] === 'Music: on', JSON.stringify(knop));
await p.evaluate(() => document.getElementById('knop-muziek').click());
await p.waitForTimeout(5500);
s = await st();
check('muziek uit: niets speelt', s.muziek === null && !s.muziekAan && s.nummers.every((n) => !n.speelt), JSON.stringify(s.nummers));
check('knop zegt Music: off', await p.evaluate(() => document.getElementById('knop-muziek').textContent) === 'Music: off');
await p.evaluate(() => document.getElementById('knop-muziek').click());
await p.waitForTimeout(1500);
s = await st();
check('muziek weer aan: rust', s.muziek === 'rust' && speelt(s, 'rust'), JSON.stringify(s.nummers));
check('keuze bewaard', await p.evaluate(() => JSON.parse(localStorage.getItem('aldervale.geluid')).muziek === true));

// Gewonnen of verloren: soundtrack.
await p.evaluate(() => { const s = window.spel.strijd; s.uitslag = () => 'gewonnen'; });
await p.waitForTimeout(1000);
s = await st();
check('na de uitslag: soundtrack', s.muziek === 'soundtrack', s.muziek);

// Level 8 (White Dike): viking in plaats van rust.
await p.evaluate(() => { localStorage.setItem('burcht-banier.modus', JSON.stringify({ soort: 'campagne', missie: 8 })); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(300);
await p.tap('#missie-begin'); await p.waitForTimeout(3500);
s = await st();
check('level 8: viking', s.muziek === 'viking' && speelt(s, 'viking') && !speelt(s, 'rust'), JSON.stringify([s.muziek, s.nummers]));

check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`muziek144: ${ok} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
