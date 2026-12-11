// 0.207.0: eigen toetsenbord op een staande telefoon (js/toetsenbord.js) en smalle notchrand links.
// Gebruik: node tests/toetsenbord207.mjs [map van het spel] [map screenshots]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import http from 'http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'fs';
import { join, extname } from 'path';
const wortel = process.argv[2] || process.cwd();
const map = process.argv[3] || '/home/user/shots';
mkdirSync(map, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4' };
const srv = http.createServer((req, res) => {
  let f = join(wortel, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
  if (!existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((r) => srv.listen(0, r));
const basis = `http://localhost:${srv.address().port}`;
let fout = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FOUT'} ${n}${ok ? '' : ' ' + d}`); if (!ok) fout++; };
const b = await chromium.launch();
async function open(w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('tipGesloten', '1'); });
  const p = await ctx.newPage();
  await p.goto(basis + '/'); await p.waitForFunction(() => window.spel, null, { timeout: 60000 }); await p.waitForTimeout(800);
  await p.waitForSelector('#titel-profiel', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.getElementById('titel-profiel').click());
  await p.waitForSelector('.prof-naam input', { timeout: 10000 });
  return p;
}
// Staand: eigen toetsenbord
let p = await open(390, 844);
check('spel draait gedraaid', await p.evaluate(() => window.__scherm.gedraaid));
await p.tap('.prof-naam input');
await p.waitForTimeout(300);
check('toetsenbord zichtbaar', await p.evaluate(() => { const t = document.getElementById('toetsenbord'); return !!t && !t.hidden; }));
check('systeemtoetsenbord uit', await p.evaluate(() => document.querySelector('.prof-naam input').getAttribute('inputmode') === 'none'));
await p.evaluate(() => { document.querySelector('.prof-naam input').value = ''; });
for (const t of ['k', 'a', 'r']) await p.locator('.tb-toets', { hasText: new RegExp('^' + t + '$') }).first().tap();
await p.locator('.tb-toets', { hasText: '⇧' }).tap();
await p.locator('.tb-toets', { hasText: /^E$/ }).tap();
check('tekst getypt', await p.evaluate(() => document.querySelector('.prof-naam input').value) === 'karE', await p.evaluate(() => document.querySelector('.prof-naam input').value));
await p.screenshot({ path: `${map}/toetsenbord207-staand.png` });
await p.locator('.tb-klaar').tap();
await p.waitForTimeout(300);
check('toetsenbord dicht na Done', await p.evaluate(() => document.getElementById('toetsenbord').hidden));
check('naam bewaard', await p.evaluate(() => JSON.stringify(localStorage).includes('karE')));
// Notchrand links
check('rand links klein', await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;width:var(--sa-left)'; document.body.append(d); const w = d.getBoundingClientRect().width; d.remove(); return w <= 12.5; }));
// Liggend: gewoon toetsenbord, geen eigen
const l = await open(844, 390);
await l.tap('.prof-naam input'); await l.waitForTimeout(300);
check('liggend: geen eigen toetsenbord', await l.evaluate(() => { const t = document.getElementById('toetsenbord'); return !t || t.hidden; }));
await l.screenshot({ path: `${map}/toetsenbord207-liggend.png` });
await b.close(); srv.close();
console.log(fout ? `${fout} fout` : 'alles goed'); process.exit(fout ? 1 : 0);
