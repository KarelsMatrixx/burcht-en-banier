// 0.126.0: opstart met het logo van de studio, de eerste keer "Tap to begin" en het intro met Skip.
// node tests/opstart126.mjs   (schermafbeeldingen in /home/claude/opstart-*.png)
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const POORT = 8395;
const srv = spawn('python3', ['-m', 'http.server', String(POORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
let goed = 0, fout = 0;
const check = (naam, ok, extra = '') => { console.log(`${ok ? 'GOED' : 'FOUT'} ${naam} ${extra}`); ok ? goed++ : fout++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const zichtbaar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !e.closest('[hidden]') && !!(e.offsetWidth || e.offsetHeight); }, sel);
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
// Tests slaan de opstart over (navigator.webdriver); hier doen we alsof het een gewone browser is.
await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
const p = await ctx.newPage();
await p.goto(`http://localhost:${POORT}/`);
await p.waitForTimeout(1500);
check('logo van de studio staat (echt plaatje)', await zichtbaar(p, '#opstart-logo'));
check('met Tap to begin eronder', await zichtbaar(p, '#opstart-tik'));
await p.waitForTimeout(1200);
await p.screenshot({ path: '/home/claude/opstart-1-logo.png' });
check('beginscherm ligt eronder klaar', await p.evaluate(() => !document.getElementById('titelscherm').hidden));
await p.mouse.click(420, 200);
await p.waitForTimeout(1500);
check('film speelt vanaf 1 s, met geluid', await p.evaluate(() => { const v = document.getElementById('opstart-video'); return !v.paused && v.currentTime > 1.2 && !v.muted; }));
await p.screenshot({ path: '/home/claude/opstart-2-mist.png' });
await p.waitForTimeout(1500);
check('Skip staat er', await zichtbaar(p, '#opstart-skip'));
await p.screenshot({ path: '/home/claude/opstart-3-film.png' });
await p.evaluate(() => { document.getElementById('opstart-video').currentTime = 19; });
await p.waitForTimeout(1200);
await p.screenshot({ path: '/home/claude/opstart-4-film.png' });
await p.click('#opstart-skip');
await p.waitForTimeout(1000);
check('na Skip is de opstart weg', await p.evaluate(() => !document.getElementById('opstart')));
check('beginscherm zichtbaar en Campaign te tikken', await zichtbaar(p, '#titel-campagne'));
await p.screenshot({ path: '/home/claude/opstart-5-titel.png' });
check('intro gemarkeerd als gezien', await p.evaluate(() => localStorage.getItem('burcht-banier.introGezien') === '1'));
// Tweede keer: logo, dan meteen het beginscherm.
await p.reload();
await p.waitForTimeout(1200);
await p.waitForFunction(() => { const l = document.getElementById('opstart-logo'); return l && !l.hidden; }, null, { timeout: 1500 }).catch(() => {});
check('tweede keer: weer het logo', await zichtbaar(p, '#opstart-logo'));
check('tweede keer: geen Tap to begin', !(await zichtbaar(p, '#opstart-tik')));
await p.waitForTimeout(2600);
check('tweede keer: daarna het beginscherm', await p.evaluate(() => !document.getElementById('opstart')) && await zichtbaar(p, '#titel-campagne'));
// Een tik op het logo slaat het over.
await p.reload();
await p.waitForTimeout(900);
await p.mouse.click(420, 200);
await p.waitForTimeout(1500);
check('tik op het logo slaat het over', await p.evaluate(() => !document.getElementById('opstart')));
// Met een echte webdriver (alle andere tests) komt de opstart niet.
const p2 = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' })).newPage();
await p2.goto(`http://localhost:${POORT}/`);
await p2.waitForTimeout(800);
check('in tests geen opstart', await p2.evaluate(() => !document.getElementById('opstart')));
await b.close(); srv.kill();
console.log(`\n${goed} goed, ${fout} fout`);
process.exit(fout ? 1 : 0);
