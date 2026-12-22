import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
import { spawn } from 'child_process'; import fs from 'fs';
const UIT = '/home/user/burcht-en-banier/assets/stijl3d/'; fs.mkdirSync(UIT, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '8952'], { cwd: '/home/user/r3d', stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 600, height: 600 } });
p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('http://localhost:8952/render.html'); await p.waitForFunction(() => window.klaar, null, { timeout: 30000 });
const cos = Math.cos(30 * Math.PI / 180);
const jobs = [];
// eenheden: canvas 156x120 (Z=3), voeten op y=114; per teamkleur vier loopbeelden en twee slagbeelden
const TEAM = { blauw: 0x3f74e0, rood: 0xd0402f };
for (const [team, kleur] of Object.entries(TEAM)) {
  for (const [naam, hoek, ppu, W, H, oy, slag] of [['ridder', 50, 54, 156, 120, 114, true], ['ruiter', 90, 46, 156, 120, 113, true], ['boer', 55, 54, 156, 120, 110, false], ['koning', 58, 66, 228, 192, 170, true]]) {
    if (naam === 'koning' && team === 'rood') continue;   // de rode koning is per level een andere heer
    const opt = (args) => ({ half: H / (2 * ppu), w: W, h: H, kijkY: (oy - H / 2) / (cos * ppu), args, schaal: 3 });
    for (let f = 0; f < 4; f++) jobs.push([naam, hoek, opt([kleur, f]), `${naam}_${team}${f}.png`]);
    if (slag) for (let f = 0; f < 2; f++) jobs.push([naam, hoek, opt([kleur, null, f]), `${naam}_${team}_sla${f}.png`]);
  }
}
// spullen op het erf (Z=2): voet van de ruit onderaan, het midden 16 spelpixels hoger
for (const [naam, H, ppu] of [['put', 112, 40], ['hooiberg', 104, 42], ['tent', 116, 42], ['vaten', 88, 40]]) { const oy = H - 32; jobs.push([naam, 0, { half: H / (2 * ppu), w: 128, h: H, kijkY: (oy - H / 2) / (cos * ppu), schaal: 3 }, `${naam}.png`]); }
// huizen: canvas 140x154 (Z=2), tegelcentrum op (70,120)
const daken = ['#4f6fa8', '#a8573f', '#5b8a4a', '#d0a84e'];
daken.forEach((k, i) => { const ppu = 44, kijkY = (120 - 77) / (cos * ppu); jobs.push(['huis', 0, { half: 154 / (2 * ppu), w: 140, h: 154, kijkY, args: [k], schaal: 3 }, `huis${i}.png`]); });
// bomen
{ const ppu = 34; jobs.push(['berk', 0, { half: 208 / (2 * ppu), w: 152, h: 208, kijkY: (200 - 104) / (cos * ppu), schaal: 3 }, 'berk.png']);
  jobs.push(['dor', 0, { half: 208 / (2 * ppu), w: 152, h: 208, kijkY: (200 - 104) / (cos * ppu), schaal: 3 }, 'dor.png']);
  jobs.push(['struik', 0, { half: 88 / (2 * ppu), w: 128, h: 88, kijkY: (84 - 44) / (cos * ppu), schaal: 3 }, 'struik.png']); }
// burcht: W=1100 H=900 (Z=2), ppu = 78
{ const ppu = 62, W = 1100, H = 900, oy = 640; for (const [t, k, d] of [['blauw', TEAM.blauw, 0x3f5f9a], ['rood', TEAM.rood, 0x9a3f34]]) jobs.push(['burcht', 0, { half: H / (2 * ppu), w: W, h: H, kijkY: (oy - H / 2) / (cos * ppu), args: [k, d], schaal: 5 }, `burcht_${t}.png`]); }
for (const [naam, hoek, opt, uit] of jobs) {
  const url = await p.evaluate(([n, h, o]) => window.renderModel(n, h, o), [naam, hoek, opt]);
  fs.writeFileSync(UIT + uit, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('klaar', jobs.length);
await b.close(); srv.kill();
