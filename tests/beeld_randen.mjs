// Controle: knoppen zonder rand (portret, medaillons) mogen geen schaduwrestant van `button` houden.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { autoVerder } from './hulp_beeld.mjs';
import { spawn } from 'child_process';
const poort = 8397;
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await (await b.newContext({ viewport: { width: 859, height: 396 }, deviceScaleFactor: 3, hasTouch: true, serviceWorkers: 'block' })).newPage();
p.on('pageerror', (e) => console.log(String(e)));
await autoVerder(p);
const wacht = () => p.waitForFunction(() => window.spel && window.spel.strijd, null, { timeout: 30000 });
await p.goto(`http://localhost:${poort}/`); await wacht();
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tipGesloten', '1'); sessionStorage.setItem('burcht-banier.geenTitel', '1'); });
await p.reload(); await wacht(); await p.waitForTimeout(2000);
const dicht = () => p.evaluate(() => { for (const id of ['tip', 'scene', 'doel', 'missie', 'verhaalbeeld']) { const e = document.getElementById(id); if (e) e.hidden = true; } });
const rest = () => p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => { const s = getComputedStyle(e); return e.offsetParent && s.borderTopWidth === '0px' && s.boxShadow.includes('inset'); }).map((e) => e.id || e.className));
await dicht(); console.log('restant spel:', await rest()); await p.screenshot({ path: '/tmp/kijk/randen.png' });
for (const id of ['knop-buidel', 'adviseur']) {
  await p.evaluate((i) => document.getElementById(i).click(), id); await p.waitForTimeout(700);
  console.log('restant', id, await rest()); await p.screenshot({ path: `/tmp/kijk/randen_${id}.png` });
  await p.evaluate((i) => document.getElementById(i).click(), id); await p.waitForTimeout(400);
}
await b.close(); srv.kill();
