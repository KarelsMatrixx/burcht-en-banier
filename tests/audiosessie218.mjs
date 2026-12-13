// 0.218.0: het spel zet navigator.audioSession.type op 'ambient' (geen mediaspeler-eiland op iPhone).
// Gebruik: node tests/audiosessie218.mjs [map]
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import { spawn } from 'child_process';
const wortel = process.argv[2] || '/home/claude/burcht-en-banier';
const poort = 9000 + Math.floor(Math.random() * 50);
const srv = spawn('python3', ['-m', 'http.server', String(poort)], { cwd: wortel, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }); } catch (e) {} });
const p = await ctx.newPage();
await p.goto(`http://localhost:${poort}/index.html`);
await p.waitForTimeout(1500);
for (let i = 0; i < 3; i++) { await p.touchscreen.tap(400, 200); await p.waitForTimeout(500); }
const t = await p.evaluate(() => navigator.audioSession.type);
console.log(t === 'ambient' ? 'OK   audioSession.type = ambient' : 'FOUT audioSession.type = ' + t);
await b.close(); srv.kill(); process.exit(t === 'ambient' ? 0 : 1);
