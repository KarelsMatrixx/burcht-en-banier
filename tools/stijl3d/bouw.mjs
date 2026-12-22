import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { spawn } from 'child_process'; import fs from 'fs';
const UIT = '/home/user/burcht-en-banier/assets/stijl3d/'; fs.mkdirSync(UIT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8952'], { cwd: '/home/user/r3d', stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 600, height: 600 } });
await p.goto('http://localhost:8952/render.html'); await p.waitForFunction(() => window.klaar, null, { timeout: 30000 });
const cos = Math.cos(30 * Math.PI / 180);
const jobs = [];
// eenheden: canvas 156x120 (Z=3), voeten op (78,108)
for (let f = 0; f < 4; f++) {
  const ppu = 54, kijkY = (108 - 60) / (cos * ppu);
  jobs.push(['ridder', 90, { half: 120 / (2 * ppu), w: 156, h: 120, kijkY, args: [0x2f5fc4, f], schaal: 3 }, `ridder${f}.png`]);
  const ppu2 = 46, kijkY2 = (108 - 60) / (cos * ppu2);
  jobs.push(['ruiter', 90, { half: 120 / (2 * ppu2), w: 156, h: 120, kijkY: kijkY2, args: [0x2f5fc4, f], schaal: 3 }, `ruiter${f}.png`]);
}
// huizen: canvas 140x154 (Z=2), tegelcentrum op (70,120)
const daken = ['#4f6fa8', '#a8573f', '#5b8a4a'];
daken.forEach((k, i) => { const ppu = 44, kijkY = (120 - 77) / (cos * ppu); jobs.push(['huis', 0, { half: 154 / (2 * ppu), w: 140, h: 154, kijkY, args: [k], schaal: 3 }, `huis${i}.png`]); });
// bomen
{ const ppu = 34; jobs.push(['berk', 0, { half: 208 / (2 * ppu), w: 152, h: 208, kijkY: (200 - 104) / (cos * ppu), schaal: 3 }, 'berk.png']);
  jobs.push(['dor', 0, { half: 208 / (2 * ppu), w: 152, h: 208, kijkY: (200 - 104) / (cos * ppu), schaal: 3 }, 'dor.png']);
  jobs.push(['struik', 0, { half: 88 / (2 * ppu), w: 128, h: 88, kijkY: (84 - 44) / (cos * ppu), schaal: 3 }, 'struik.png']); }
// burcht: W=1100 H=900 (Z=2), ppu = 78
{ const ppu = 62, W = 1100, H = 900, oy = 640; jobs.push(['burcht', 0, { half: H / (2 * ppu), w: W, h: H, kijkY: (oy - H / 2) / (cos * ppu), schaal: 5 }, 'burcht.png']); }
for (const [naam, hoek, opt, uit] of jobs) {
  const url = await p.evaluate(([n, h, o]) => window.renderModel(n, h, o), [naam, hoek, opt]);
  fs.writeFileSync(UIT + uit, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('klaar', jobs.length);
await b.close(); srv.kill();
