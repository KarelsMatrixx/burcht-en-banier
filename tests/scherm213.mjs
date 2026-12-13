// 0.213.0: schermmaat op Android. In een geinstalleerde app (standalone) is screen.width/height de hele
// schermmaat (incl. status- en navigatiebalk); het spel moet het echte venster volgen, niet het scherm.
// iPhone (844x390 als app) blijft zoals het was. Gebruik: node tests/scherm213.mjs [map]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8600 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
let fout = 0;
const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const UA_A = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const UA_I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
// [naam, venster b x h (wat de browser echt geeft), schermmaat zoals screen.*, ua, als app?, verwacht w x h, gedraaid]
const zaken = [
  ['Android app 915x412 (scherm 915x412+balk)', [915, 412], [915, 412 + 48], UA_A, true],
  ['Android app 800x360', [800, 360], [800, 360 + 40], UA_A, true],
  ['Android app 960x432', [960, 432], [960 + 24, 432 + 48], UA_A, true],
  ['Android app 20:9 (2400x1080 @2.625)', [914, 380], [914 + 30, 411], UA_A, true],
  ['Android app 21:9 (2520x1080 @2.625)', [960, 380], [960 + 30, 411], UA_A, true],
  ['Android app, screen.* staand', [915, 412], [412, 915], UA_A, true],
  ['Android browser 915x412', [915, 412], [915, 412 + 80], UA_A, false],
  ['iPhone app 844x390 (scherm 844x390)', [844, 390], [844, 390], UA_I, true],
  ['iPhone app, venster kleiner dan scherm', [844, 340], [844, 390], UA_I, true, [844, 390]],
  ['iPhone Safari 844x390', [844, 390], [844, 390], UA_I, false],
];
for (const [naam, v, sc, ua, app, verw] of zaken) {
  const ctx = await b.newContext({ viewport: { width: v[0], height: v[1] }, userAgent: ua, hasTouch: true, isMobile: true });
  await ctx.addInitScript(([sc, app]) => {
    Object.defineProperty(window.screen, 'width', { get: () => sc[0] });
    Object.defineProperty(window.screen, 'height', { get: () => sc[1] });
    if (app) { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q); }
  }, [sc, app]);
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${poort}/index.html`);
  await p.waitForTimeout(2200);
  const r = await p.evaluate(() => { const c = document.getElementById('spel').getBoundingClientRect(); return { s: window.__scherm, cw: Math.round(c.width), ch: Math.round(c.height), iw: innerWidth, ih: innerHeight }; });
  const w = verw ? verw[0] : v[0], h = verw ? verw[1] : v[1];
  check(`${naam}: spel ${r.cw}x${r.ch}, venster ${r.iw}x${r.ih}`, r.s && r.s.w === w && r.s.h === h && !r.s.gedraaid, JSON.stringify(r));
  await ctx.close();
}
await b.close(); srv.kill();
console.log(fout ? `${fout} FOUT` : 'ALLES OK'); process.exit(fout ? 1 : 0);
