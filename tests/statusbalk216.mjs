// 0.216.0: iPhone-app staand: statusbalk effen zwart (black); het spel volgt het venster dat eronder begint.
// Gebruik: node tests/statusbalk216.mjs [map]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8900 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
let fout = 0;
const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const html = readFileSync(wortel + '/index.html', 'utf8');
check('statusbalkstijl black', /status-bar-style" content="black"/.test(html));
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// [naam, venster, scherm, verwacht {w,h,gedraaid}]
const zaken = [
  ['staand, venster onder statusbalk 393x793', [393, 793], [393, 852], { w: 393, h: 793, g: true }],
  ['staand, venster = scherm 393x852', [393, 852], [393, 852], { w: 393, h: 852, g: true }],
  ['staand, venster veel te klein (opstartfout) 393x700', [393, 700], [393, 852], { w: 393, h: 852, g: true }],
  ['liggend 844x390 ongewijzigd', [844, 390], [393, 852], { w: 852, h: 393, g: false }],
  ['liggend, venster kleiner dan scherm', [844, 340], [393, 852], { w: 852, h: 393, g: false }],
];
for (const [naam, v, sc, e] of zaken) {
  const ctx = await b.newContext({ viewport: { width: v[0], height: v[1] }, userAgent: UA, hasTouch: true, isMobile: true });
  await ctx.addInitScript((sc) => { Object.defineProperty(window.screen, 'width', { get: () => sc[0] }); Object.defineProperty(window.screen, 'height', { get: () => sc[1] }); Object.defineProperty(navigator, 'standalone', { get: () => true }); }, sc);
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${poort}/index.html`);
  await p.waitForTimeout(1800);
  const s = await p.evaluate(() => window.__scherm);
  check(naam + ' ' + JSON.stringify(s), s && s.w === e.w && s.h === e.h && s.gedraaid === e.g);
  await ctx.close();
}
await b.close(); srv.kill();
console.log(fout ? `${fout} FOUT` : 'ALLES OK'); process.exit(fout ? 1 : 0);
