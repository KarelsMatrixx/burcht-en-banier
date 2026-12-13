// 0.214.0: op Android vraagt het spel bij de eerste tik volledig scherm (weg met statusbalk, navigatiebalk en
// zwarte rand bij de camera-uitsnede); iPhone en ingesloten blijven ongemoeid. Gebruik: node tests/volledig214.mjs [map]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
import { readFileSync } from 'fs';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 8700 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox'] });
let fout = 0;
const check = (n, ok, x = '') => { console.log((ok ? 'OK  ' : 'FOUT') + ' ' + n + (ok ? '' : ' ' + x)); if (!ok) fout++; };
const man = JSON.parse(readFileSync(wortel + '/manifest.webmanifest', 'utf8'));
check('manifest: display standalone (iOS leest alleen dit), Android krijgt fullscreen via display_override', man.display === 'standalone' && man.display_override.join() === 'fullscreen,standalone', JSON.stringify(man.display_override));
const UA_A = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const UA_I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
for (const [naam, ua, verwacht] of [['Android', UA_A, 1], ['iPhone', UA_I, 0]]) {
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, userAgent: ua, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.addInitScript(() => { window.__fs = 0; Element.prototype.requestFullscreen = function () { window.__fs++; return Promise.resolve(); }; });
  const fouten = []; p.on('pageerror', (e) => fouten.push(e.message));
  await p.goto(`http://localhost:${poort}/index.html`);
  await p.waitForTimeout(1500);
  await p.touchscreen.tap(400, 200); await p.waitForTimeout(300);
  const n = await p.evaluate(() => window.__fs);
  check(`${naam}: ${verwacht} volledig-scherm-verzoek(en) na een tik (kreeg ${n})`, n === verwacht);
  check(`${naam}: geen fouten`, fouten.length === 0, fouten.join('|'));
  await ctx.close();
}
await b.close(); srv.kill();
console.log(fout ? `${fout} FOUT` : 'ALLES OK'); process.exit(fout ? 1 : 0);
