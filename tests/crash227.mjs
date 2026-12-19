// 0.227.0: crashscherm. Gebruik: node tests/crash227.mjs [map van het spel]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const wortel = process.argv[2] || process.cwd();
const poort = 8700 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
let fout = 0;
const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
await p.goto(`http://localhost:${poort}/index.html`);
await p.waitForTimeout(2500);
const zichtbaar = () => p.evaluate(() => !!document.getElementById('crash'));
check('geen scherm bij normaal laden', !(await zichtbaar()));
// Ruis: geen scherm
await p.evaluate(() => {
  window.dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.', filename: location.href }));
  window.dispatchEvent(new ErrorEvent('error', { message: 'Iets van een extensie', filename: 'chrome-extension://abc/x.js' }));
  Promise.reject(new TypeError('Failed to fetch'));
});
await p.waitForTimeout(200);
check('ruis geeft geen scherm', !(await zichtbaar()));
// Echte fout in eigen code (asynchroon, zoals een spelloop)
await p.evaluate(() => { setTimeout(() => { null.kapot; }, 0); });
await p.waitForTimeout(300);
check('echte fout toont scherm', await zichtbaar());
const tekst = await p.evaluate(() => document.getElementById('crash-tekst').textContent);
check('tekst bevat versie', /spelversie: 0\.227\.0/.test(tekst), tekst);
check('tekst bevat fout en toestel', /fout: .*null/.test(tekst) && /toestel: /.test(tekst) && /modus: /.test(tekst), tekst);
check('geen e-mail/kamer in tekst', !/@|kamer/i.test(tekst), tekst);
await p.screenshot({ path: '/tmp/crash227.png' });
// Zelfde fout nog een keer: niet dubbel
await p.evaluate(() => { window.crashMelding.sluit(); });
await p.evaluate(() => { setTimeout(() => { null.kapot; }, 0); });
await p.waitForTimeout(300);
check('zelfde fout niet opnieuw getoond', !(await zichtbaar()));
// Beloofte die faalt met eigen fout, andere melding
await p.evaluate(() => { Promise.reject(new Error('Eigen beloftefout')); });
await p.waitForTimeout(300);
check('andere fout wel getoond', await zichtbaar());
// Delen: navigator.share
await p.evaluate(() => { window.__gedeeld = null; navigator.share = (d) => { window.__gedeeld = d; return Promise.resolve(); }; });
await p.click('#crash-stuur');
await p.waitForTimeout(200);
const gedeeld = await p.evaluate(() => window.__gedeeld);
check('deelmenu gebruikt met tekst', gedeeld && /Eigen beloftefout/.test(gedeeld.text), JSON.stringify(gedeeld));
check('status na delen', /gedeeld/.test(await p.textContent('#crash-status')));
// Terugval: geen share -> klembord
await p.evaluate(() => { navigator.share = undefined; window.__klem = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__klem = t; return Promise.resolve(); } }, configurable: true }); });
await p.click('#crash-stuur');
await p.waitForTimeout(200);
check('terugval klembord', /Eigen beloftefout/.test(await p.evaluate(() => window.__klem) || ''));
// Share geweigerd (niet Abort) -> kopieren
await p.evaluate(() => { navigator.share = () => Promise.reject(new DOMException('x', 'NotAllowedError')); window.__klem = null; });
await p.click('#crash-stuur');
await p.waitForTimeout(300);
check('share mislukt -> kopieren', /Eigen beloftefout/.test(await p.evaluate(() => window.__klem) || ''));
// Verder spelen sluit
await p.click('#crash-verder');
check('verder spelen sluit scherm', !(await zichtbaar()));
// Maximaal drie schermen
for (const n of ['a', 'b', 'c', 'd']) {
  await p.evaluate((n) => { window.crashMelding.meld(new Error('fout ' + n)); window.crashMelding.sluit(); }, n);
}
check('hoogstens 3 schermen', !(await zichtbaar()) );
// Herstart laadt opnieuw
await p.evaluate(() => { window.crashMelding.sluit(); });
await b.close(); srv.kill();
console.log(fout ? `${fout} fout(en)` : 'alles goed');
process.exit(fout ? 1 : 0);
