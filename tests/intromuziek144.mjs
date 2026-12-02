// 0.144.4: tijdens de introfilm speelt de soundtrack zacht mee; logo stil; daarna op vol volume door.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8396;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { if (ok) goed++; else { fout++; console.log('FOUT', naam, extra); } };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const p = await ctx.newPage();
const fouten = []; p.on('pageerror', (e) => fouten.push(String(e)));
const st = () => p.evaluate(() => window.spel && window.spel.geluid ? window.spel.geluid.stand() : null);
const vol = (s, n) => ((s && s.nummers.find((x) => x.naam === n)) || {}).volume || 0;
await p.goto(`http://localhost:${POORT}/`);
await p.waitForFunction(() => window.spel && window.spel.geluid, null, { timeout: 20000 });
await p.waitForTimeout(800);
let s = await st();
check('logo: geen muziek', !s.nummers.some((n) => n.speelt), JSON.stringify(s));
await p.mouse.click(420, 200);
await p.waitForTimeout(4000);
s = await st();
const filmVol = vol(s, 'soundtrack');
check('film: soundtrack speelt', s.muziek === 'soundtrack' && s.nummers.find((n) => n.naam === 'soundtrack').speelt, JSON.stringify(s.nummers));
check('film: zacht (ongeveer de helft)', filmVol > 0.25 && filmVol < 0.5, filmVol);
check('film zelf speelt nog met geluid', await p.evaluate(() => { const v = document.getElementById('opstart-video'); return !v.paused && !v.muted; }));
// Oorlogsbeelden: strijdmuziek, zacht.
// (De testserver kan niet door de film springen: in echte tijd afspelen.)
await p.waitForFunction(() => document.getElementById('opstart-video').currentTime > 17, null, { timeout: 45000 });
s = await st();
check('oorlogsbeelden: strijdmuziek', s.muziek === 'strijd' && vol(s, 'strijd') > 0.25 && vol(s, 'strijd') < 0.45, JSON.stringify(s.nummers));
check('oorlogsbeelden: soundtrack weggedraaid', vol(s, 'soundtrack') < 0.1, JSON.stringify(s.nummers));
// Einde: weer rustig.
await p.waitForFunction(() => document.getElementById('opstart-video').currentTime > 39.5, null, { timeout: 45000 });
s = await st();
check('einde film: weer de soundtrack', s.muziek === 'soundtrack' && vol(s, 'soundtrack') > 0.25 && vol(s, 'strijd') < 0.1, JSON.stringify(s.nummers));
const tijd = s.nummers.find((n) => n.naam === 'soundtrack').tijd;
await p.click('#opstart-skip');
await p.waitForTimeout(3500);
s = await st();
check('beginscherm: soundtrack op vol volume', vol(s, 'soundtrack') > 0.65, JSON.stringify(s.nummers));
check('zelfde nummer loopt door (niet opnieuw)', s.nummers.find((n) => n.naam === 'soundtrack').tijd >= tijd + 2, JSON.stringify([tijd, s.nummers]));
check('geen paginafouten', fouten.length === 0, fouten.join(' | '));
console.log(`intromuziek144: ${goed} goed, ${fout} fout`);
await b.close(); srv.kill();
process.exit(fout ? 1 : 0);
